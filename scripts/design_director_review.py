#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""07 创意设计局 · 每日双总监观察生成器。

读取当天确定性巡检结果 audit-daily.json + 真实双端截图，
调用线上 07 方舟视觉接口 /api/director-review，生成 director-review.json。
不伪造：接口失败时保留旧文件并返回非零退出码，由工作流 continue-on-error 保证巡检结果仍可提交。
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_API = "https://submvbje5gbsmunmfopf1.apigateway-cn-beijing.volceapi.com"
MAX_IMAGES = 4
PRESETS = [("07", "desktop"), ("00", "mobile"), ("04", "desktop"), ("06", "desktop")]
VIEWPORT_CN = {"desktop": "桌面 1440×900", "mobile": "手机 390×844"}


def pick_shots(audit):
    pages = {str(p.get("id")): p for p in audit.get("pages") or [] if isinstance(p, dict)}
    chosen = []

    def add(pid, vp):
        p = pages.get(str(pid))
        if not p:
            return
        rel = (p.get("shots") or {}).get(vp)
        if not rel or any(x["rel"] == rel for x in chosen):
            return
        if not (ROOT / "v42" / "design07" / rel).is_file():
            return
        chosen.append({
            "rel": rel,
            "page": str(pid),
            "viewport": vp,
            "desc": "%s %s" % (p.get("id"), p.get("name") or "页面"),
        })

    for pid, vp in PRESETS:
        if len(chosen) >= MAX_IMAGES:
            break
        add(pid, vp)

    # 预设页缺失时，用当天 P1 证据截图补足（仍然来自真实巡检）
    if len(chosen) < 3:
        sev = {"P0": 0, "P1": 1, "P2": 2}
        ordered = sorted(audit.get("findings") or [], key=lambda f: (sev.get(f.get("severity"), 9), str(f.get("id") or "")))
        for f in ordered:
            if len(chosen) >= MAX_IMAGES:
                break
            rel = f.get("screenshot")
            if not rel or any(x["rel"] == rel for x in chosen):
                continue
            if not (ROOT / "v42" / "design07" / rel).is_file():
                continue
            vp = "mobile" if "mobile" in str(f.get("viewport") or "").lower() else "desktop"
            chosen.append({
                "rel": rel,
                "page": str(f.get("page_id") or ""),
                "viewport": vp,
                "desc": "%s %s" % (f.get("page_id") or "", f.get("page_name") or "页面"),
            })
    for i, item in enumerate(chosen):
        item["label"] = chr(65 + i)
    return chosen


def build_payload(audit, shots):
    images = []
    for s in shots:
        raw = (ROOT / "v42" / "design07" / s["rel"]).read_bytes()
        images.append({
            "label": s["label"],
            "page": s["page"],
            "viewport": s["viewport"],
            "desc": "%s · %s" % (s["desc"], VIEWPORT_CN.get(s["viewport"], s["viewport"])),
            "data_url": "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii"),
        })
    return {"audit": audit, "images": images, "force": True}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audit", default=str(ROOT / "v42" / "design07" / "audit-daily.json"))
    ap.add_argument("--out", default=str(ROOT / "v42" / "design07" / "director-review.json"))
    ap.add_argument("--api-base", default=os.environ.get("DESIGN07_API_BASE") or DEFAULT_API)
    ap.add_argument("--timeout", type=int, default=170)
    args = ap.parse_args()

    audit = json.loads(Path(args.audit).read_text(encoding="utf-8"))
    shots = pick_shots(audit)
    if not shots:
        print("没有可用的巡检截图，跳过双总监观察。", file=sys.stderr)
        return 1
    base = args.api_base.rstrip("/")

    def post_json(path, payload, timeout):
        req = urllib.request.Request(
            base + path,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={"Content-Type": "application/json", "User-Agent": "LingStudioDesign07Review/1.0"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            detail = ""
            try:
                detail = e.read().decode("utf-8", "ignore")[:500]
            except Exception:
                pass
            raise RuntimeError("接口 %s 返回 HTTP %s：%s" % (path, e.code, detail))
        except Exception as e:
            raise RuntimeError("接口 %s 调用失败：%s" % (path, e))

    t0 = time.time()
    try:
        vresp = post_json("/api/director-review/vision", build_payload(audit, shots), min(args.timeout, 60))
        vdata = vresp.get("data") if isinstance(vresp, dict) else None
        if not vresp.get("ok") or not isinstance(vdata, dict) or not vdata.get("vision"):
            raise RuntimeError("读图接口返回结构不完整：%s" % str(vresp)[:300])
        rresp = post_json("/api/director-review/roles", {
            "audit": vdata.get("audit"),
            "vision": vdata.get("vision"),
            "images": vdata.get("images"),
            "force": True,
        }, 60)
    except Exception as e:
        print("双总监接口调用失败：%s" % e, file=sys.stderr)
        return 1
    resp = rresp
    data = resp.get("data") if isinstance(resp, dict) else None
    if not resp.get("ok") or not isinstance(data, dict) or not isinstance(data.get("directors"), dict):
        print("双总监接口返回结构不完整：%s" % str(resp)[:400], file=sys.stderr)
        return 1
    if data.get("date") != audit.get("date"):
        print("双总监结果日期与巡检不一致：%s != %s" % (data.get("date"), audit.get("date")), file=sys.stderr)
        return 1
    for role in ("art", "motion"):
        d = data["directors"].get(role)
        if not isinstance(d, dict) or not d.get("headline") or not d.get("observation") or not d.get("suggestions"):
            print("双总监结果缺少字段：%s" % role, file=sys.stderr)
            return 1
    data["generator"] = "scripts/design_director_review.py"
    data["images_used"] = [{"label": s["label"], "page": s["page"], "viewport": s["viewport"], "desc": s["desc"], "file": s["rel"]} for s in shots]
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(out.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(out)
    print("双总监观察已写入 %s（%d 张图，用时 %.1fs）" % (out, len(shots), time.time() - t0))
    print("美术总监：%s" % data["directors"]["art"].get("headline"))
    print("交互总监：%s" % data["directors"]["motion"].get("headline"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
