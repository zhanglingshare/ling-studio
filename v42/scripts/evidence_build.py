#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""凌哥工作台 · 全链路档案生成器
读取 v42/evidence/*/case.json，生成：
  - v42/data/evidence/index.json      全部案卷索引（只读投影）
  - v42/data/evidence/index.js        给本地 file:// 页面用的同一份数据
  - v42/data/evidence/daily/<date>.json  当日聚合
  - v42/evidence/index.html           全链路档案页（模板渲染）
不写账本，不改规则；只读 case.json 与已有页面。
"""
import argparse
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence"
DATA = ROOT / "data" / "evidence"
TEMPLATE = EVIDENCE / "_template" / "archive.html"

INDEX_FIELDS = [
    "id", "date", "project", "project_label", "title", "subtitle", "summary",
    "status", "status_label", "decision_state", "decision_count", "owner",
    "receipt", "updated_at", "page", "page_type", "tags", "kpis", "decisions",
]


def load_cases():
    cases = []
    for path in sorted(EVIDENCE.glob("*/case.json")):
        if path.parent.name.startswith("_"):
            continue
        try:
            c = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise SystemExit(f"[error] {path}: invalid JSON: {exc}")
        for key in ("id", "date", "project", "title", "status", "page"):
            if not c.get(key):
                raise SystemExit(f"[error] {path}: missing required field '{key}'")
        page = (EVIDENCE / str(c["page"]).lstrip("./")).resolve()
        try:
            page.relative_to(EVIDENCE.resolve())
        except ValueError:
            raise SystemExit(f"[error] {path}: page must stay under evidence/: {c['page']}")
        if not page.exists():
            raise SystemExit(f"[error] {path}: page not found: {c['page']}")
        c["_case_json"] = str(path.relative_to(ROOT)).replace("\\", "/")
        cases.append(c)
    cases.sort(key=lambda c: (c.get("date", ""), c.get("updated_at", ""), c.get("id", "")), reverse=True)
    return cases


def summary(c):
    return {k: c.get(k) for k in INDEX_FIELDS if k in c}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="只校验 case.json 与页面是否存在")
    args = ap.parse_args()

    cases = load_cases()
    if args.check:
        print(json.dumps({"ok": True, "cases": [c["id"] for c in cases]}, ensure_ascii=False))
        return

    DATA.mkdir(parents=True, exist_ok=True)
    (DATA / "daily").mkdir(parents=True, exist_ok=True)

    now = dt.datetime.now().astimezone().isoformat(timespec="seconds")
    dates = sorted({c["date"] for c in cases if c.get("date")})
    latest_date = dates[-1] if dates else None
    summaries = [summary(c) for c in cases]

    index = {
        "schema": "ling-evidence-index/v1",
        "generated_at": now,
        "latest_date": latest_date,
        "today_count": len([c for c in cases if c.get("date") == latest_date]) if latest_date else 0,
        "count": len(cases),
        "cases": summaries,
    }
    idx_json = json.dumps(index, ensure_ascii=False, indent=2) + "\n"
    (DATA / "index.json").write_text(idx_json, encoding="utf-8")
    (DATA / "index.js").write_text("window.EVIDENCE_INDEX = " + json.dumps(index, ensure_ascii=False) + ";\n", encoding="utf-8")

    by_date = {}
    for c in cases:
        by_date.setdefault(c.get("date") or "undated", []).append(c)
    for day, items in by_date.items():
        daily = {
            "schema": "ling-evidence-daily/v1",
            "date": day,
            "generated_at": now,
            "count": len(items),
            "decision_count": sum(int(c.get("decision_count") or 0) for c in items),
            "status_counts": {},
            "cases": [summary(c) for c in items],
        }
        for c in items:
            st = c.get("status") or "unknown"
            daily["status_counts"][st] = daily["status_counts"].get(st, 0) + 1
        (DATA / "daily" / f"{day}.json").write_text(json.dumps(daily, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    if not TEMPLATE.exists():
        raise SystemExit(f"[error] missing archive template: {TEMPLATE}")
    inline = json.dumps(index, ensure_ascii=False).replace("</", "<\\/")
    html = TEMPLATE.read_text(encoding="utf-8").replace("__EVIDENCE_INDEX_JSON__", inline)
    (EVIDENCE / "index.html").write_text(html, encoding="utf-8")

    print(json.dumps({
        "ok": True,
        "count": len(cases),
        "latest_date": latest_date,
        "archive": str((EVIDENCE / "index.html").relative_to(ROOT)).replace("\\", "/"),
        "index": str((DATA / "index.json").relative_to(ROOT)).replace("\\", "/"),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
