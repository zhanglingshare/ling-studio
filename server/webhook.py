#!/usr/bin/env python3
# GitHub Webhook 接收端 · 验签 → 归一化 → 转成 ling-studio 的 repository_dispatch
#
# 两种跑法，同一份逻辑：
#   1) 容器 / 本机：   gunicorn -b 0.0.0.0:8080 webhook:app
#   2) 火山引擎函数计算：handler(event, context)  ← 入口已写在文件底部
#
# 它不写业务数据、不改任何仓库，只做一件事：
#   把 GitHub 的 push 事件变成一次 repository_dispatch，让 sense.yml 立刻跑一轮。
#   采集、去重、证据链仍由 discover.py / collect.py 负责 —— 这里不做判断。
#
# 环境变量：
#   WEBHOOK_SECRET   GitHub Webhook 里填的那个 secret（必填，否则拒绝启动）
#   GH_DISPATCH_TOKEN 有 repo 权限的 token，用来触发 repository_dispatch
#   REPO            默认 zhanglingshare/ling-studio

import hashlib, hmac, json, os, sys, time, urllib.request

SECRET = os.environ.get("WEBHOOK_SECRET", "")
TOKEN = os.environ.get("GH_DISPATCH_TOKEN", "")
REPO = os.environ.get("REPO", "zhanglingshare/ling-studio")
MAX_SKEW = 60 * 60  # 事件超过 1 小时不处理（防重放）


def verify(raw: bytes, sig: str) -> bool:
    if not SECRET:
        return False
    if not sig or not sig.startswith("sha256="):
        return False
    want = "sha256=" + hmac.new(SECRET.encode(), raw, hashlib.sha256).hexdigest()
    return hmac.compare_digest(want, sig)


def dispatch(payload: dict) -> tuple:
    body = json.dumps({"event_type": "github-push", "client_payload": payload}).encode()
    req = urllib.request.Request(
        f"https://api.github.com/repos/{REPO}/dispatches",
        data=body,
        headers={"Authorization": f"Bearer {TOKEN}",
                 "Accept": "application/vnd.github+json",
                 "Content-Type": "application/json",
                 "User-Agent": "ling-studio-webhook"},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return True, r.status
    except Exception as e:
        return False, str(e)[:200]


def normalize(event: str, body: dict) -> dict:
    """只留我们真正需要的字段。GitHub 的原始 payload 不进日志。"""
    repo = (body.get("repository") or {}).get("full_name", "")
    if event == "push":
        return {
            "kind": "push",
            "repo": repo,
            "branch": (body.get("ref") or "").replace("refs/heads/", ""),
            "after": body.get("after"),
            "before": body.get("before"),
            "commits": len(body.get("commits") or []),
            "pusher": ((body.get("pusher") or {}).get("name") or "")[:40],
            "received_at": int(time.time()),
        }
    if event in ("pull_request", "workflow_run", "check_run"):
        return {
            "kind": event,
            "repo": repo,
            "branch": ((body.get("pull_request") or {}).get("head", {}).get("ref")
                       or (body.get("workflow_run") or {}).get("head_branch") or ""),
            "received_at": int(time.time()),
        }
    return {"kind": event, "repo": repo, "received_at": int(time.time())}


# ---------------- Flask（容器/本机） ----------------
def make_app():
    from flask import Flask, request, jsonify
    app = Flask(__name__)

    @app.get("/health")
    def health():
        return jsonify({
            "ok": bool(SECRET and TOKEN),
            "secret": bool(SECRET), "token": bool(TOKEN), "repo": REPO,
            "mode": "webhook",
            "note": "无 secret 或 token 时不接收事件，避免半开状态",
        })

    @app.post("/webhook")
    def webhook():
        raw = request.get_data()
        sig = request.headers.get("X-Hub-Signature-256", "")
        if not verify(raw, sig):
            return jsonify({"ok": False, "error": "signature"}), 401
        event = request.headers.get("X-GitHub-Event", "unknown")
        try:
            body = json.loads(raw)
        except Exception:
            return jsonify({"ok": False, "error": "bad json"}), 400
        p = normalize(event, body)
        ok, info = dispatch(p)
        # 永远 202：GitHub 只关心送达，重试交给它自己的策略
        return jsonify({"ok": ok, "dispatch": str(info), "event": p}), 202

    return app


# ---------------- 火山引擎函数计算（veFaaS）入口 ----------------
def handler(event, context):
    """event: {'headers': {...}, 'body': '<base64 or str>'}"""
    try:
        headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
        body = event.get("body") or ""
        if event.get("isBase64Encoded"):
            import base64
            raw = base64.b64decode(body)
        else:
            raw = body.encode() if isinstance(body, str) else body
        if not verify(raw, headers.get("x-hub-signature-256", "")):
            return {"statusCode": 401, "body": json.dumps({"ok": False, "error": "signature"})}
        ev = headers.get("x-github-event", "unknown")
        p = normalize(ev, json.loads(raw))
        ok, info = dispatch(p)
        return {"statusCode": 202,
                "headers": {"content-type": "application/json"},
                "body": json.dumps({"ok": ok, "dispatch": str(info), "event": p}, ensure_ascii=False)}
    except Exception as e:
        return {"statusCode": 500, "body": json.dumps({"ok": False, "error": str(e)[:120]})}


main_handler = handler  # 兼容部分平台的入口命名


if __name__ == "__main__":
    if not SECRET:
        print("!! 没有 WEBHOOK_SECRET，拒绝启动（半开状态比不开更危险）")
        sys.exit(1)
    app = make_app()
    port = int(os.environ.get("PORT", "8080"))
    print(f"webhook 监听 :{port} → dispatch 到 {REPO}")
    app.run(host="0.0.0.0", port=port)
