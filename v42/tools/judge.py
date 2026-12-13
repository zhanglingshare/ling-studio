#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
05 页 · 判定层校准 v1
=========================================
只做判定，不接数据源、不调模型、不改图表。

四条口径（按凌哥 2026-12-13 指令）：
1. 来源数量分三层记录：平台 / 产品评论页 / 独立个体。
   - 平台：appstore / hn / internal
   - 产品评论页：itunes?id=xxx 或 hn?id=xxx
   - 独立个体：现有数据无用户标识，一律 unknown，不猜测
2. 支付深度：缺证据 = unknown；用户自述已付费 = claimed；有交易凭证 = verified。
   不默认「没提付费」等于「没付费」。
3. 页首声明不改写为「付费用户」，只陈述采样偏向。
4. 不做强中弱评级。判定只有三值：通过双源 / 待验证 / 未验证。

输出：覆写 data/needs05.json，并把同一份 JSON 注入 needs05.html 的
      <script id="DATA"> 块，保证两处永不漂移。
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "needs05.json"
HTML = ROOT / "needs05.html"

# ---- 人工核过的支付证据（只有原文明确出现才登记） ----
PAY_CLAIMED = {
    "N-03": "原话「I already pay for the subscription」——自述已在订阅",
    "N-04": "原话「I purchased a yearly Notion Plus subscription for $119.99」——自述已购年费",
}

VERSION = "v3 · 判定层校准（来源分层 / 支付未知 / 撤销无据推翻）"


def platform_of(url: str) -> str:
    if not url:
        return "unknown"
    if url.startswith("#"):
        return "internal"
    host = urlparse(url).netloc.lower()
    if "itunes.apple.com" in host or "apps.apple.com" in host:
        return "appstore"
    if "news.ycombinator.com" in host:
        return "hn"
    if "stackexchange.com" in host or "stackoverflow.com" in host:
        return "stackexchange"
    if "github.com" in host:
        return "github"
    return host or "unknown"


def page_of(url: str) -> str:
    """产品评论页 / 帖子页 的稳定标识，用于判断「是不是同一页」"""
    if not url or url.startswith("#"):
        return "internal"
    p = urlparse(url)
    q = parse_qs(p.query)
    host = p.netloc.lower()
    if "itunes.apple.com" in host or "apps.apple.com" in host:
        return "itunes:" + (q.get("id", ["?"])[0])
    if "news.ycombinator.com" in host:
        return "hn:" + (q.get("id", ["?"])[0])
    return host + p.path


def main() -> int:
    doc = json.loads(DATA.read_text(encoding="utf-8"))

    coverage = {}   # page_id -> [need ids]
    rows = []

    for n in doc["needs"]:
        urls = [e.get("url", "") for e in n.get("evidence", [])]
        platforms = sorted({platform_of(u) for u in urls if u})
        pages = sorted({page_of(u) for u in urls if u})
        nid = n["id"]

        # 判定：X 系列 = 未验证（撤销「已推翻」，证据不足）
        if nid.startswith("X-"):
            verdict = "未验证"
            stage = "unverified"
        else:
            verdict = "待验证"
            stage = "hypothesis"

        # 通过双源：至少 2 个不同产品评论页
        if len(pages) >= 2:
            verdict = "通过双源"
            stage = "evidence"

        depth, depth_basis = "unknown", "语料中无支付行为证据"
        if nid in PAY_CLAIMED:
            depth, depth_basis = "claimed", PAY_CLAIMED[nid]

        n["stage"] = stage
        n["indep"] = len(pages)            # 语义改为「来源页数」，页面文案同步改
        n["judge"] = {
            "platforms": platforms,
            "page_ids": pages,
            "page_count": len(pages),
            "individuals": "unknown",       # 无用户标识，不猜测
            "individuals_note": "现有语料无发布者标识，同一人多条评论无法归并",
            "depth": depth,
            "depth_basis": depth_basis,
            "verdict": verdict,
            "basis": (
                "证据 %d 条，落在 %d 个产品评论页（%s）"
                % (len(urls), len(pages), "、".join(pages))
            ),
        }

        if nid.startswith("X-"):
            n["kill"] = "未验证：现有证据不足以支持或否定，需留存数据或厂商口径"

        for p in pages:
            coverage.setdefault(p, []).append(nid)

        rows.append((nid, len(urls), len(platforms), len(pages), depth, verdict))

    # ---- 全局口径 ----
    doc["build"] = VERSION
    doc["judge_rules"] = {
        "version": "1.0",
        "calibrated_at": "2026-12-13",
        "source_layers": ["平台", "产品评论页", "独立个体"],
        "individuals": "unknown",
        "individuals_note": "现有语料没有发布者标识，独立个体数不可判定，不做推测",
        "depth_scale": ["unknown", "claimed", "verified"],
        "depth_note": "缺支付证据一律记为 unknown，不默认用户没有付费",
        "verdict_scale": ["通过双源", "待验证", "未验证"],
        "rating": "本版不做强中弱评级：尚无明确、可复核的优先级规则",
        "dual_source_rule": "至少两个不同产品评论页（不同 itunes id / 不同帖子）",
    }

    doc["corpus"]["note"] = (
        "review 指应用商店产品评论；120 条是否全部来自 App Store 未逐条核验"
    )

    doc["honesty"] = {
        "assumptions": 14,
        "verified": 0,
        "overturned": 0,
        "unverified": sum(1 for n in doc["needs"] if n["id"].startswith("X-")),
        "pending": sum(1 for n in doc["needs"] if not n["id"].startswith("X-")),
        "days_since_verified": None,
        "sample_bias": (
            "165 条语料中 120 条（72.7%）为应用商店评论；"
            "14 条需求中 10 条来自两个产品评论页"
        ),
    }

    doc["kpi"] = {
        "new_needs": 12,
        "structural": 3,
        "reactivated": 8,
        "overturned": 0,
        "unverified": 2,
        "pending": 12,
        "to_interview": 3,
        "dual_source": 0,
    }

    doc["audits"] = [
        {
            "n": 1,
            "stage": "组织机制",
            "claim": "05 页需要增加六个智能体与认知碰撞机制",
            "fix": "遗漏了输入数据是否可靠；在数据不成立时增加角色只会放大错误",
            "by": "外部审查 · 2026-12-12",
        },
        {
            "n": 2,
            "stage": "现状诊断",
            "claim": "应该推倒重来，重建 05 页",
            "fix": "现有页面已具备四段结构与可视化，问题不在框架，在数据",
            "by": "外部审查 · 2026-12-13",
        },
        {
            "n": 3,
            "stage": "数据输入",
            "claim": "仅靠联网搜索与科技网站即可覆盖人类需求",
            "fix": "采样语言与人群都存在偏差：应先用人类语言找问题，再判断 AI 是否介入",
            "by": "外部审查 · 2026-12-13",
        },
        {
            "n": 4,
            "stage": "判定机制",
            "claim": "先扩大采集规模，再谈判定规则",
            "fix": "顺序反了：尺子不准时，采得越多，错得越多",
            "by": "审查回应 · 2026-12-13",
        },
        {
            "n": 5,
            "stage": "独立性判定本身",
            "claim": "三份 AI 审查报告可以算三个独立来源",
            "fix": "同一观察者、同一批输入、存在观点传递；按本页规则只能算 1 个个体。审查者在这一步判错了，与本页把同一产品三条评论算成三源是同一个错",
            "by": "本页自查 · 2026-12-13",
        },
    ]

    # pipeline 只改结论步，不改结构
    for step in doc["pipeline"]:
        if step["id"] == "counter":
            step["out"] = "40 条质疑 · 0 条推翻 · 2 条未验证"
            step["meta"] = "撤销无证据支撑的「已推翻」"
        elif step["id"] == "value":
            step["out"] = "14 条（0 通过双源 / 12 待验证 / 2 未验证）"
            step["meta"] = "判定层校准后重算"

    DATA.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    # ---- 注入 HTML ----
    html = HTML.read_text(encoding="utf-8")
    packed = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    pattern = re.compile(
        r'(<script id="DATA" type="application/json">).*?(</script>)', re.S
    )
    if not pattern.search(html):
        print("ERROR: needs05.html 中未找到 <script id=\"DATA\"> 块", file=sys.stderr)
        return 2
    html = pattern.sub(lambda m: m.group(1) + packed + m.group(2), html, count=1)
    HTML.write_text(html, encoding="utf-8")

    # ---- 报告 ----
    print("=== 判定层校准结果 ===")
    print(f"{'需求':6} {'证据':>4} {'平台':>4} {'评论页':>5}  {'支付深度':10} 判定")
    for nid, ev, pf, pg, dp, vd in rows:
        print(f"{nid:6} {ev:>4} {pf:>4} {pg:>5}  {dp:10} {vd}")

    print("\n=== 评论页覆盖 ===")
    for page, ids in sorted(coverage.items(), key=lambda kv: -len(kv[1])):
        print(f"{page:24} {len(ids):2} 条  {', '.join(ids)}")

    total_needs = len(doc["needs"])
    dual = sum(1 for n in doc["needs"] if n["judge"]["verdict"] == "通过双源")
    print("\n=== 汇总 ===")
    print(f"需求总数 {total_needs} · 通过双源 {dual} · 待验证 {total_needs - dual - 2} · 未验证 2")
    print(f"覆盖页数 {len(coverage)} · 单页覆盖最多 {max(len(v) for v in coverage.values())} 条")
    print(f"已写入 {DATA.relative_to(ROOT)} 与 {HTML.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
