#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把一份 case.json 渲染为标准全链路案卷页（通用模板）
用法：
  python scripts/evidence_render_case.py evidence/<id>/case.json
  python scripts/evidence_render_case.py evidence/<id>/case.json --out evidence/<id>/preview.html
默认按 case.json 的 page 字段（相对 evidence 根）输出；只写页面，不碰账本。
"""
import argparse
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "evidence"
TEMPLATE = EVIDENCE / "_template" / "case.html"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("case_json")
    ap.add_argument("--out", default=None)
    ap.add_argument("--force", action="store_true", help="允许覆盖旗舰页（默认拒绝覆盖 page_type=flagship）")
    args = ap.parse_args()

    case_path = Path(args.case_json).resolve()
    case = json.loads(case_path.read_text(encoding="utf-8"))
    if case.get("page_type") == "flagship" and not args.force and not args.out:
        raise SystemExit("[refuse] page_type=flagship 保留专属定制页；如需覆盖请显式加 --force")

    if args.out:
        out = Path(args.out).resolve()
    else:
        out = (EVIDENCE / str(case.get("page") or f"{case['id']}/index.html").lstrip("./")).resolve()
        try:
            out.relative_to(EVIDENCE.resolve())
        except ValueError:
            raise SystemExit("[error] page must stay under evidence/")

    if not TEMPLATE.exists():
        raise SystemExit(f"[error] missing case template: {TEMPLATE}")
    tpl = TEMPLATE.read_text(encoding="utf-8")
    inline = json.dumps(case, ensure_ascii=False).replace("</", "<\\/")
    title = html.escape(str(case.get("title") or case.get("id") or "全链路案卷"))
    page = tpl.replace("__EVIDENCE_CASE_JSON__", inline).replace("__TITLE__", title)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print(json.dumps({"ok": True, "case": case.get("id"), "out": str(out)}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
