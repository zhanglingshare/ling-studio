#!/usr/bin/env python3
"""05 快照构建器（v1）

raw 采集 → 机器去重 → 合并人工归因（证据补丁）→ data/needs05.json

用法：
  python3 needs05_build.py \
    --raw needs05_raw.json \
    --base ../data/needs05.json \
    --evidence needs05_evidence.2026-12-13.json \
    --out ../data/needs05.json \
    --date 2026-12-13
"""
import argparse
import datetime as dt
import json
import re
from collections import Counter
from zoneinfo import ZoneInfo


def norm(s):
    s = (s or "").lower()
    s = s.replace("’", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", s).strip()


def kind(src):
    if src.startswith("App Store"):
        return "review"
    if src.startswith("Hacker News"):
        return "comment"
    if src.startswith("StackExchange"):
        return "question"
    if src.startswith("GitHub"):
        return "issue"
    return "other"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", required=True)
    ap.add_argument("--base", required=True)
    ap.add_argument("--evidence", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--date", required=True)
    ap.add_argument("--window", default="近 10 天")
    args = ap.parse_args()

    raw = json.load(open(args.raw, encoding="utf-8"))
    base = json.load(open(args.base, encoding="utf-8"))
    patch = json.load(open(args.evidence, encoding="utf-8"))

    seen, rows = set(), []
    for r in raw:
        key = (r.get("src", ""), norm(r.get("title"))[:80], norm(r.get("text"))[:140])
        if key in seen:
            continue
        seen.add(key)
        rows.append(r)

    by_id = {n["id"]: n for n in base.get("needs", [])}
    for nid, evs in patch.items():
        if nid not in by_id:
            raise SystemExit(f"归因补丁里的 {nid} 不在底稿 needs 中")
        if not isinstance(evs, list) or not evs:
            raise SystemExit(f"{nid} 的证据必须是非空数组")
        by_id[nid]["evidence"] = evs

    # 证据校验：除 historical 外，原话必须能在今日 raw 里找到
    for n in base.get("needs", []):
        if n.get("stage") != "evidence":
            continue
        if not n.get("evidence"):
            raise SystemExit(f"{n['id']} 是实心需求，但没有原话")
        for e in n["evidence"]:
            if e.get("historical"):
                continue
            q = norm(e.get("q"))[:56]
            hit = any(q and q in norm(r.get("title", "") + " " + r.get("text", "")) for r in rows)
            if not hit:
                raise SystemExit(f"{n['id']} 的原话在今日 raw 里找不到：{e.get('q')[:60]}")

    counts = Counter(kind(r.get("src", "")) for r in rows)
    base["date"] = args.date
    base["generated_at"] = dt.datetime.now(ZoneInfo("Asia/Shanghai")).isoformat(timespec="minutes")
    base["build"] = "v2 · 今日重采 + 人工归因复核（实心需求逐条核原话）"
    base["window"] = args.window
    base["corpus"] = {
        "raw": len(raw),
        "unique": len(rows),
        "review": counts.get("review", 0),
        "comment": counts.get("comment", 0),
        "question": counts.get("question", 0),
        "issue": counts.get("issue", 0),
    }
    pipe = base.get("pipeline") or []
    for p in pipe:
        if p.get("id") == "collect":
            p["out"] = f"{len(raw)} 条原始语料"
            p["meta"] = f"{args.window} · {len(counts)} 个源"
        if p.get("id") == "clean":
            p["in"] = f"{len(raw)} 条"
            p["out"] = f"{len(rows)} 条独立信号"
            p["meta"] = f"采集器已按 URL+标题去重 · 构建器复核 {len(raw) - len(rows)} 条完全重复"
        if p.get("id") == "axis":
            p["in"] = f"{len(rows)} 条信号"
    base["pipeline"] = pipe

    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(base, f, ensure_ascii=False, indent=1)
    print("wrote", args.out, "raw", len(raw), "unique", len(rows), "sources", dict(counts))


if __name__ == "__main__":
    main()
