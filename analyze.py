#!/usr/bin/env python3
# 凌哥开发工作台 · 认知层（火山方舟）
# 原则：
#   1. 只在有真实变化时调用；没变化 = 不花钱、不产出分析。
#   2. 免费额度按「模型 × 天」独立 → 先用最强的，用尽/报错自动换下一个，不省。
#   3. 每次调用记 model / in-out token / 日期，写进 ark_usage.json，形成额度账本（上限未知时不猜）。
#   4. 模型输出是「分析判断」，永不与 GitHub 事实混为一栏，页面分开标注。
#   5. 失败的调用如实记录 error，不伪造分析。
import json, os, subprocess, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
TZ = timezone(timedelta(hours=8))
NOW = datetime.now(TZ)
OWNER = "zhanglingshare"
USAGE_PATH = os.path.join(HERE, "ark_usage.json")

SKIP_IDS = {"studio", "profile"}   # 自指与个人主页：只观测，不调用模型
MODELS = [m for m in os.environ.get("ARK_MODELS", "").split(",") if m] or [
    "deepseek-v4-pro-ga-260813",          # 最强，先用
    "doubao-seed-2-1-lite-260915",        # 便宜、稳
    "deepseek-v4-1-flash-261017",
    "glm-5-3-flash-260828",
    "deepseek-v4-flash-ga-260731",
    "deepseek-v4-1-flash-economy-261017",
]
MAX_ITEMS = int(os.environ.get("ARK_MAX_ITEMS", "6"))


def load_env():
    p = os.path.expanduser("~/.config/ling-studio/ark.env")
    if os.path.exists(p):
        for line in open(p, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k, v)


load_env()
KEY = os.environ.get("ARK_API_KEY")
BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3")


def gh(path):
    p = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    if p.returncode != 0:
        return None
    try:
        return json.loads(p.stdout)
    except Exception:
        return None


def call_ark(system, user, tries=3):
    """按模型池顺序尝试；额度用尽/报错就换下一个模型。"""
    last = {"ok": False, "error": "unknown"}
    for model in MODELS:
        body = {"model": model,
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
                "temperature": 0.2, "max_tokens": 900}
        req = urllib.request.Request(
            f"{BASE}/chat/completions",
            data=json.dumps(body).encode(),
            headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
            method="POST")
        last = {"ok": False, "error": "unknown", "model": model}
        for n in range(tries):
            try:
                with urllib.request.urlopen(req, timeout=90) as r:
                    d = json.loads(r.read())
                text = (d.get("choices") or [{}])[0].get("message", {}).get("content", "") or ""
                if not text.strip():
                    # 200 但 content 为空（推理模型把 max_tokens 吃光）→ 视为失败，换下一个模型
                    last = {"ok": False, "model": model, "code": 0,
                            "error": "empty content (reasoning consumed max_tokens)"}
                    break
                return {"ok": True, "text": text, "model": d.get("model") or model,
                        "usage": d.get("usage") or {}}
            except urllib.error.HTTPError as e:
                try:
                    err = json.loads(e.read()).get("error", {})
                except Exception:
                    err = {}
                last = {"ok": False, "model": model,
                        "error": f"HTTP {e.code} {err.get('code','')} {err.get('message','')[:150]}",
                        "code": e.code}
                if e.code in (429, 500, 502, 503, 504) and n < tries - 1:
                    time.sleep(2 + n * 4)
                    continue
                break   # 换下一个模型
            except Exception as e:
                last = {"ok": False, "model": model, "error": str(e)[:200], "code": 0}
                if n < tries - 1:
                    time.sleep(2 + n * 4)
                    continue
                break
        if last.get("ok"):
            return last
    return last


SYSTEM = """你是"凌哥开发工作台"里的项目分析员。你的任务不是夸奖，是帮凌哥快速判断：这次提交意味着什么、风险在哪、他需不需要亲自看。
严格规则：
- 只根据给你的提交信息和改动文件做判断，不得编造功能、用户数据或测试结果。
- 你分不清的地方直说"无法从提交判断"。
- 提交 ≠ 部署成功 ≠ 功能合格，不要暗示已验证。
- 输出严格 JSON，不要任何额外文字，字段：
{"what":"这次改了什么（一句话，具体）","impact":"影响哪些部分/子项目","risk":"可能的风险或未验证点；没有则写'未见明显风险'","look":"凌哥要不要亲自看，以及看什么（一句话）","confidence":"high|medium|low"}
中文，每项不超过 60 字。"""


def build_prompt(pid, item):
    commits = item.get("new_commits") or []
    msgs, files = [], []
    for c in commits[:3]:
        msgs.append(f"- {c['date']} {c['sha']}: {c['msg']}")
        d = gh(f"repos/{OWNER}/{item['repo']}/commits/{c['sha']}")
        for f in ((d or {}).get("files") or [])[:12]:
            files.append(f"{f.get('status','?')} {f.get('filename','')} (+{f.get('additions',0)}/-{f.get('deletions',0)})")
    return f"""项目：{pid}（仓库 {item['repo']}，路径 {item.get('path') or '仓库根'}）
新提交：
{chr(10).join(msgs) or '- 无提交信息'}
改动文件：
{chr(10).join(files[:20]) or '- 未取到文件列表'}"""


def build_changed():
    if "--recent" in sys.argv:
        hours = 24
        for a in sys.argv:
            if a.startswith("--since="):
                hours = int(a.split("=")[1])
        d = open(os.path.join(HERE, "data.js"), encoding="utf-8").read()
        obj = json.loads(d[len("window.LING_DATA="):].rstrip().rstrip(";"))
        now_ts, out = NOW.timestamp(), []
        for pid, lst in (obj.get("recent") or {}).items():
            items = [c for c in lst if now_ts - c["ts"] <= hours * 3600]
            snap = (obj.get("snapshot") or {}).get(pid) or {}
            if items and snap.get("repo"):
                out.append({"project_id": pid, "repo": snap["repo"], "path": snap.get("path"),
                            "new_commits": [{"date": c["date"], "sha": c["sha"], "msg": c["msg"]} for c in items]})
        print(f"--recent：{hours}h 内 {len(out)} 个项目有真实提交")
        return out
    return json.load(open(os.path.join(HERE, "changes.json"), encoding="utf-8")).get("changed", [])


def main():
    changed = [c for c in build_changed() if c.get("project_id") not in SKIP_IDS]
    if not changed:
        print("无变化 → 不调用模型，不产生分析（这是设计，不是失败）")
        return
    if not KEY:
        print("缺少 ARK_API_KEY → 跳过认知层")
        return
    usage = {}
    if os.path.exists(USAGE_PATH):
        try:
            usage = json.load(open(USAGE_PATH, encoding="utf-8"))
        except Exception:
            usage = {}
    day = NOW.strftime("%Y-%m-%d")
    usage.setdefault(day, {})

    results, tot_in, tot_out = [], 0, 0
    for item in changed[:MAX_ITEMS]:
        pid = item["project_id"]
        r = call_ark(SYSTEM, build_prompt(pid, item))
        rec = {"project_id": pid, "repo": item["repo"], "path": item.get("path"),
               "commits": (item.get("new_commits") or [])[:3],
               "analyzed_at": NOW.strftime("%Y-%m-%d %H:%M"), "kind": "analysis", "simulated": False,
               "model": r.get("model")}
        if r.get("ok"):
            raw = (r.get("text") or "").strip()
            if raw.startswith("```"):
                raw = raw.split("```")[1].replace("json", "", 1).strip()
            try:
                rec["result"] = json.loads(raw)
            except Exception:
                rec["result"] = None
                rec["raw"] = raw[:400]
            u = r.get("usage") or {}
            rec["usage"] = {"prompt_tokens": u.get("prompt_tokens"),
                            "completion_tokens": u.get("completion_tokens"),
                            "total_tokens": u.get("total_tokens"), "cost": "unknown"}
            tot_in += u.get("prompt_tokens") or 0
            tot_out += u.get("completion_tokens") or 0
            m = r.get("model") or "unknown"
            slot = usage[day].setdefault(m, {"calls": 0, "prompt_tokens": 0, "completion_tokens": 0})
            slot["calls"] += 1
            slot["prompt_tokens"] += u.get("prompt_tokens") or 0
            slot["completion_tokens"] += u.get("completion_tokens") or 0
        else:
            rec["error"] = r.get("error")
        results.append(rec)

    out = {"schema": "ling-studio.analysis.v1", "generated_at": NOW.strftime("%Y-%m-%d %H:%M"),
           "models": MODELS, "tokens": {"in": tot_in, "out": tot_out, "cost": "unknown"},
           "note": "模型分析属判断，不是事实；事实以 GitHub 提交为准。免费额度按模型/天独立，故优先用强模型。",
           "items": results}
    json.dump(out, open(os.path.join(HERE, "analyses.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump(usage, open(USAGE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    dj = os.path.join(HERE, "data.js")
    d = open(dj, encoding="utf-8").read()
    obj = json.loads(d[len("window.LING_DATA="):].rstrip().rstrip(";"))
    obj["analysis"] = out
    obj["usage_today"] = usage.get(day, {})
    open(dj, "w", encoding="utf-8").write("window.LING_DATA=" + json.dumps(obj, ensure_ascii=False) + ";\n")

    okc = sum(1 for r in results if r.get("result"))
    print(f"分析 {okc}/{len(results)} 项 · token in={tot_in} out={tot_out}")
    for r in results:
        tag = ("OK " + ((r.get("result") or {}).get("what", "")[:46])) if r.get("result") else ("FAIL " + (r.get("error") or "")[:70])
        print(f"  {r['project_id']:<10} {(r.get('model') or '-'):<34} {tag}")
    print("今日额度账本：" + json.dumps(usage.get(day, {}), ensure_ascii=False))


if __name__ == "__main__":
    main()
