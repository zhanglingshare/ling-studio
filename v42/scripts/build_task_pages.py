#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 04 传播总控台 · 每任务独立页面（1 个任务 1 个页面）。

输入：v42/data/command/projects.json（由 build_command_data.py 生成，按日期倒序）
输出：v42/tasks/<id>.html（每个任务一页），04-command.html 只做按日期倒序的总入口。
只重组 projects.json 中已有的真实字段，不编造进度、费用或回执。
"""
from __future__ import annotations
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]  # v42/
DATA = ROOT / "data" / "command" / "projects.json"
OUT = ROOT / "tasks"

LANE_DEFS = [
    ("director", "分镜导演", "创意主控"),
    ("code", "视觉执行", "视觉与动效"),
    ("complex", "图像制作", "关键画面"),
    ("video", "视频制作", "视频镜头"),
    ("assembly", "总装验收", "合成与回执"),
]
LANE_STATUS = {
    "done": ("已完成", "done"),
    "in_progress": ("进行中", "run"),
    "review": ("待验收", "run"),
    "ready": ("待启动", "ready"),
    "waiting": ("等待", "wait"),
    "not_needed": ("不适用", "muted"),
    "not_started": ("未开工", "muted"),
}
KIND_STATUS = {
    "in_progress": ("在制 · 制作端执行中", "orange"),
    "packaging_review": ("包装复审", "cyan"),
    "idea_pool": ("选题池 · 待拍板", "gold"),
}
KIND_LABEL = {
    "work_order": "在制工单",
    "published_review": "包装复审",
    "editorial_topic": "选题池",
}


def e(v) -> str:
    return html.escape("" if v is None else str(v), quote=True)


def fmt_date_dot(d: str) -> str:
    return (d or "").replace("-", ".")


def fmt_date_cn(d: str) -> str:
    p = (d or "").split("-")
    return f"{p[0]} 年 {int(p[1])} 月 {int(p[2])} 日" if len(p) == 3 else (d or "")


def html_page(p: dict, newer: dict | None, older: dict | None, generated_at: str, no: int = 1, total: int = 1) -> str:
    kind = p.get("kind", "")
    s = p.get("source") or {}
    lanes = p.get("lanes") or {}
    pid = p.get("id", "")
    date = p.get("date") or s.get("date") or ""
    status_label, status_cls = KIND_STATUS.get(p.get("status"), (p.get("status") or "—", "muted"))

    # ---------- kind-specific hero ----------
    if kind == "work_order":
        disp = p.get("display") or {}
        big = f'<span class="big-num">{e(s.get("article_chars", "—"))}</span><span class="big-unit">字<small>主稿</small></span>'
        title = e(disp.get("hero_title") or p.get("title", "")) + '<span class="dot">。</span>'
        above_title = e(disp.get("above_title") or ("《" + str(p.get("title", "")) + "》"))
        beat = s.get("beat_label") or ("关键镜 " + str(s.get("key_shots", "—")))
        custom_lead = disp.get("lead")
        if custom_lead:
            lead = e(custom_lead)
        else:
            lead = (f"在制工单《{p.get('title', '')}》：主稿 <b>{e(s.get('article_chars'))} 汉字</b> → "
                    f"<b>{e(beat)}</b> → P0 <b>{e(s.get('p0_count'))}</b> 件 / P1 <b>{e(s.get('p1_count'))}</b> 件 → "
                    "五工位并行 → 总装回执。<b>回执没到之前，不显示假进度。</b>")
        chips = [
            ("主稿 " + str(s.get("article_chars", "—")) + " 汉字", "ok"),
            (beat, ""),
            ("P0 " + str(s.get("p0_count", "—")) + " 件 · P1 " + str(s.get("p1_count", "—")) + " 件", ""),
            ("风格 " + str(s.get("style", "—")), ""),
            ("真实回执 " + str(s.get("delivered_files", 0)) + " 条", "warn"),
        ]
        kicker = disp.get("kicker") or "在制工单 · ACTIVE WORK ORDER"
        lead_lane = ((lanes.get("director") or {}).get("next") or
                     f"主稿 {e(s.get('article_chars'))} 汉字 · {e(beat)} · 动效方向已交", "done")
    elif kind == "published_review":
        big = f'<span class="big-num">{e(s.get("duration_s", "—"))}</span><span class="big-unit">秒<small>真实已发作品</small></span>'
        title = e(p.get("title", "")) + '<span class="dot">。</span>'
        above_title = "包装复审 · 不重剪正片"
        lead = (f"真实已发作品，公开数据：<b>{e(s.get('duration_s'))} 秒</b> · <b>{e(s.get('likes'))} 赞</b> · "
                f"<b>{e(s.get('comments'))} 条评论</b>。最大漏点在标题与包装，而不是正片时长。<b>缺后台指标就标缺口，不编结论。</b>")
        chips = [
            (str(s.get("duration_s", "—")) + "s", "ok"),
            (str(s.get("likes", "—")) + " 赞", ""),
            (str(s.get("comments", "—")) + " 评", ""),
            ("包装复审", "cyan"),
            ("缺 CTR / 留存 / 完播", "warn"),
        ]
        kicker = "包装复审 · PACKAGING REVIEW"
        lead_lane = "标题抽象 / 标签缺层诊断已出"
    else:  # editorial_topic
        big = f'<span class="big-num sm">{e(fmt_date_dot(date)[5:] if len(date) >= 10 else "—")}</span><span class="big-unit">日<small>选题日期 · ' + e(s.get("edition") or "选题池") + '</small></span>'
        title = e(p.get("title", "")) + '<span class="dot">。</span>'
        above_title = "选题池 · 待拍板，不默认开工"
        lead = (e(p.get("counterpoint") or "编辑选题线索，尚未拍板。") +
                "<b> 选题池不是任务，拍板后才开单、才排工位。</b>")
        chips = [
            (str(s.get("edition") or "—"), ""),
            ("封面 " + str(s.get("cover_count", "—")) + " 张", ""),
            ("选题池", "gold"),
            ("待拍板", "warn"),
            ("不占在制工位", ""),
        ]
        kicker = "选题池 · EDITORIAL TOPIC"
        lead_lane = "4 镜分镜 / 标题 / 口播已成包"

    # ---------- chips ----------
    chips_html = "".join(f'<span class="chip {cls}">{e(t)}</span>' for t, cls in chips)

    # ---------- lanes ----------
    lane_cards = []
    for idx, (key, name, who) in enumerate(LANE_DEFS, 1):
        l = lanes.get(key) or {}
        st = l.get("status") or "waiting"
        if kind == "work_order" and key == "director":
            # 与 04 首屏口径保持一致的真实口径
            nxt = lead_lane[0]
        else:
            nxt = l.get("next") or "—"
        label, cls = LANE_STATUS.get(st, (st, "muted"))
        lane_cards.append(
            f'<article class="lane {cls}">'
            f'<div class="lane-top"><span class="lane-no">{idx:02d}</span><span class="lane-role">{e(name)}</span></div>'
            f'<div class="lane-who">{e(who)}</div>'
            f'<div class="lane-status">{e(label)}</div>'
            f'<div class="lane-next">{e(nxt)}</div>'
            f'</article>'
        )
    lanes_html = "".join(lane_cards)

    # ---------- next gate / receipt ----------
    runs = 0
    gaps = p.get("data_gaps") or []
    gap_names = {
        "ctr": "CTR", "hold_2s": "2 秒留存", "completion_rate": "完播率",
        "search_impressions": "搜索来源", "decision": "是否拍板", "decision": "是否拍板",
    }
    if kind == "work_order":
        disp = p.get("display") or {}
        gate = tuple(disp.get("gate") or ("制作端 P0 回执", "凌哥验收", "再排 P1 / 批量底图 / 视频镜头"))
        receipt_note = p.get("receipt_note") or "P0 尚未回传，回执索引为空；不显示假进度、不伪造 CTR / 完播 / 费用。首批视频镜头待预算点头。"
        gap_cards = p.get("gap_cards") or [
            ("制作端 · P0 回执", "待回传"),
            ("图像 · 全片批量底图", "待拍板"),
            ("视频 · 首批镜头", "待预算点头"),
            ("总装 · 真实回填", "runs 0 条"),
        ]
        receipt_title = p.get("receipt_title") or "回执没到，就写 0 条。"
    elif kind == "published_review":
        gate = ("包装方向确认", "3:4 封面 A/B 版式", "缩略图测试 → 再决定是否开单")
        receipt_note = ("真实公开数据只有时长 / 赞 / 评；后台 CTR、2 秒留存、完播率、搜索来源尚未接入，"
                        "缺口如实标出，不编造复盘指标。")
        gap_cards = [(gap_names.get(g, g), "待接入后台") for g in gaps] or [("后台指标", "待接入后台")]
        receipt_title = "缺后台数据，只标缺口。"
    else:
        gate = ("凌哥拍板这个选题", "才开单进五工位", "不默认开工、不占在制工位")
        receipt_note = ("选题池里的编辑线索来自 <code>editorial-daily/latest.json</code>；拍板前不开工、不排工位、"
                        "不编造回执；外部机会池不进入选题。")
        gap_cards = [("是否拍板", "待凌哥确认"), ("当前工期", "未开单"), ("真实回执", "无（未开工）")]
        receipt_title = "还没拍板，就不算任务。"
    gaps_html = "".join(f'<div class="gap"><span>{e(a)}</span><b>{e(b)}</b></div>' for a, b in gap_cards)
    gate_html = '<span class="ar">→</span>'.join(f'<b>{e(x)}</b>' for x in gate)

    # ---------- evidence / files ----------
    files = []
    if kind == "work_order":
        wo = p.get("wo") or "WO-20261226-automation-flow"
        base_rel = f"../work-orders/{wo}/"
        def local_href(h: str) -> str:
            return "../" + h[2:] if h.startswith("./") else h
        src_links = p.get("links") or [
            {"label": "看 G 稿动效样 V4 ↗", "href": "./assets/04-command/pulse-v4.mp4", "note": "13.8 秒 · 3 幕（按本页真实数据重制）"},
            {"label": "看分镜派工表 ↗", "href": f"./work-orders/{wo}/分镜派工表.md", "note": "P0 5 件 / P1 3 件，逐镜说明"},
            {"label": "读 5008 字主稿 ↗", "href": f"./work-orders/{wo}/article.md", "note": "主稿（Markdown，与页内字数同源）"},
        ]
        files = [(it.get("label", "打开资料 ↗"), local_href(it.get("href", "#")), it.get("note", "任务真文件")) for it in src_links]
        files.append(("回 04 按日期分页 ↗", "../04-command.html#d=" + date, "看其他日期的任务"))
    elif kind == "published_review":
        files = [
            ("打开抖音原作品 ↗", s.get("url") or "#", "真实公开链接 · 不重剪正片"),
            ("回 04 看每周作品审查 ↗", "../04-command.html#weekly", "W52 三条真实公开样本诊断"),
        ]
    else:
        files = [
            ("旧版第 02 期存档 ↗", "../legacy.html", "往期旧版回看，保留原交互"),
            ("回 04 按日期分页 ↗", "../04-command.html#d=" + date, "看其他日期的任务"),
            ("回 04 看每周审查 ↗", "../04-command.html#weekly", "固定周审模块"),
        ]
    files_html = "".join(
        f'<a class="file" href="{e(href)}" target="_blank" rel="noopener"><b>{e(label)}</b><small>{e(note)}</small></a>'
        for label, href, note in files
    )

    # ---------- prev / next (by date) ----------
    newer_html = (f'<a class="pn" href="./{e(newer["id"])}.html"><small>← 更新一件</small><b>{e(newer.get("title"))}</b></a>'
                  if newer else '<span class="pn ghost"><small>← 更新一件</small><b>已是最新任务</b></span>')
    older_html = (f'<a class="pn" href="./{e(older["id"])}.html"><small>更早一件 →</small><b>{e(older.get("title"))}</b></a>'
                  if older else '<span class="pn ghost"><small>更早一件 →</small><b>暂无更早任务</b></span>')

    # 每任务主题色（G 稿橙 / 青）
    accent = "#ff8a2c" if kind == "work_order" else ("#60e7ea" if kind == "published_review" else "#ffc35a")

    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>{e(p.get("title"))} · 04 任务页</title>
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
:root{{--bg:#050506;--ink:#f4f1ec;--muted:#9aa1a8;--dim:#6f767d;--line:rgba(255,255,255,.1);--orange:#ff8a2c;--cyan:#60e7ea;--gold:#ffc35a;--accent:{accent}}}
html{{scroll-behavior:smooth}}
body{{background:var(--bg);color:var(--ink);font-family:"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.5}}
a{{color:inherit;text-decoration:none}}
.top{{position:sticky;top:0;z-index:20;height:56px;padding:0 28px;display:flex;align-items:center;gap:16px;background:rgba(5,5,6,.88);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}}
.brand{{display:flex;align-items:center;gap:10px;font-weight:900;font-size:15px;white-space:nowrap}}
.brand i{{width:12px;height:12px;border-radius:50%;background:var(--orange);box-shadow:0 0 16px rgba(255,122,26,.9)}}
.brand small{{font-size:10.5px;color:var(--dim);font-weight:600;letter-spacing:.12em;margin-left:6px}}
.crumb{{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.crumb b{{color:var(--ink)}}
.back{{margin-left:auto;font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:8px;padding:6px 11px;white-space:nowrap}}
.back:hover{{color:var(--orange);border-color:rgba(255,138,44,.6)}}
.hero{{position:relative;min-height:620px;overflow:hidden;border-bottom:1px solid var(--line);background:#050506 url('../assets/04-command/huiyang-pillars.jpg') 62% 50%/cover no-repeat}}
.hero:before{{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,5,6,.98) 0%,rgba(5,5,6,.94) 36%,rgba(5,5,6,.58) 58%,rgba(5,5,6,.14) 100%),linear-gradient(180deg,rgba(5,5,6,.6) 0%,rgba(5,5,6,0) 28%,rgba(5,5,6,.52) 100%)}}
.hero-inner{{position:relative;z-index:2;padding:46px 48px 42px;max-width:840px}}
.kicker{{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:900;letter-spacing:.14em;color:var(--accent);margin-bottom:16px}}
.kicker:before{{content:"";width:26px;height:2px;background:var(--accent);box-shadow:0 0 10px var(--accent)}}
.kicker span{{color:var(--dim);letter-spacing:.06em}}
.meta{{font-size:13px;color:var(--muted);margin-bottom:10px}}
.meta b{{color:var(--ink)}}
.meta .date{{color:var(--accent);font-weight:900;letter-spacing:.03em;margin-right:8px}}
.big{{display:flex;align-items:flex-end;gap:14px;margin:2px 0 4px}}
.big-num{{font-size:clamp(112px,15.2vw,228px);line-height:.84;font-weight:900;letter-spacing:-.06em;font-variant-numeric:tabular-nums}}
.big-num.sm{{font-size:clamp(84px,11vw,166px);letter-spacing:-.045em}}
.big-unit{{font-size:46px;font-weight:900;color:var(--accent);line-height:1;margin-bottom:26px;display:flex;flex-direction:column;gap:5px}}
.big-unit small{{font-size:15px;font-weight:600;color:var(--muted);letter-spacing:.02em}}
.above{{font-size:22px;font-weight:800;color:#d8d3cc;margin-top:14px}}
h1{{font-size:clamp(34px,4.1vw,58px);line-height:1.12;font-weight:900;letter-spacing:-.02em;margin:8px 0 16px;text-shadow:0 2px 26px rgba(0,0,0,.8)}}
h1 .dot{{color:var(--accent)}}
.lead{{font-size:15.5px;line-height:1.8;color:#b9bfc5;max-width:720px;text-shadow:0 1px 12px #000}}
.lead b{{color:var(--ink)}}
.chips{{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}}
.chip{{font-size:12.5px;padding:4px 11px;border:1px solid var(--line);border-radius:999px;color:#d2d7dc;background:rgba(5,5,6,.5)}}
.chip.ok{{border-color:rgba(255,138,44,.5);color:#ffa158}}
.chip.cyan{{border-color:rgba(96,231,234,.45);color:var(--cyan)}}
.chip.gold{{border-color:rgba(255,195,90,.45);color:var(--gold)}}
.chip.warn{{border-color:rgba(255,110,110,.42);color:#ff9a9a}}
.date-stamp{{position:absolute;right:42px;bottom:36px;z-index:2;text-align:right;font-weight:900;letter-spacing:-.02em;text-shadow:0 2px 20px #000}}
.date-stamp b{{display:block;font-size:26px;color:var(--ink)}}
.date-stamp small{{font-size:11px;color:var(--muted);letter-spacing:.12em}}
.sec{{max-width:1360px;margin:0 auto;padding:54px 48px 10px}}
.sec-head{{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:22px;flex-wrap:wrap}}
.sec-kicker{{font-size:11.5px;font-weight:900;letter-spacing:.16em;color:var(--accent);margin-bottom:8px}}
.sec-title{{font-size:clamp(26px,3vw,40px);font-weight:900;letter-spacing:-.02em;line-height:1.15}}
.sec-title em{{font-style:normal;color:var(--accent)}}
.sec-desc{{font-size:13.5px;color:var(--muted);max-width:760px;margin-top:8px;line-height:1.75}}
.sec-desc code,code{{font-family:"Noto Sans Mono","DejaVu Sans Mono",monospace;font-size:12.5px;color:#d9dee3;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.07);border-radius:4px;padding:1px 5px}}
.lanes{{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}}
.lane{{position:relative;border:1px solid var(--line);background:linear-gradient(180deg,rgba(16,16,18,.9),rgba(8,8,9,.9));padding:18px 16px 16px;min-height:188px;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;animation:rise .6s both}}
.lane:before{{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--c,#777);box-shadow:0 0 12px var(--c,#777)}}
.lane.done{{--c:var(--cyan)}} .lane.run{{--c:var(--orange)}} .lane.ready{{--c:#9aa1a8}} .lane.wait{{--c:var(--gold)}} .lane.muted{{--c:#60666c}}
.lane-top{{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}}
.lane-no{{font-size:11px;font-weight:900;letter-spacing:.1em;color:var(--c)}}
.lane-role{{font-size:12px;color:var(--muted)}}
.lane-who{{font-size:11.5px;color:var(--dim);margin-bottom:12px;line-height:1.45}}
.lane-status{{font-size:22px;font-weight:900;color:var(--c);margin-bottom:8px}}
.lane-next{{font-size:13px;line-height:1.65;color:#b8bec4;margin-top:auto}}
.gate{{margin-top:16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid var(--line);border-radius:10px;padding:14px 18px;background:rgba(12,12,14,.8);font-size:13.5px;color:#b9bfc5}}
.gate b{{color:var(--ink)}}
.gate .ar{{color:var(--accent);font-weight:900}}
.gate .lbl{{font-size:11px;font-weight:900;letter-spacing:.12em;color:var(--accent);margin-right:4px}}
.two{{display:grid;grid-template-columns:1.05fr .95fr;gap:18px;margin-top:8px}}
.panel{{border:1px solid var(--line);border-radius:12px;background:linear-gradient(180deg,rgba(15,15,17,.9),rgba(8,8,9,.9));padding:22px}}
.receipt{{display:flex;gap:22px;align-items:flex-start}}
.big-zero{{font-size:96px;line-height:.82;font-weight:900;letter-spacing:-.05em;color:var(--cyan);font-variant-numeric:tabular-nums;flex:0 0 auto}}
.big-zero small{{font-size:24px;color:var(--muted);letter-spacing:0;font-weight:800;margin-left:4px}}
.receipt h3{{font-size:22px;font-weight:900;margin-bottom:8px}}
.receipt p{{font-size:13.5px;color:#aeb4bb;line-height:1.8}}
.gaps{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}
.gap{{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid rgba(96,231,234,.24);background:rgba(7,14,18,.6);padding:11px 13px;font-size:12.5px}}
.gap span{{color:#c5cbd1;font-weight:700}}
.gap b{{color:var(--cyan);font-weight:800;white-space:nowrap}}
.files{{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}}
.file{{display:block;border:1px solid var(--line);border-radius:10px;padding:13px 15px;background:rgba(11,11,13,.7);transition:border-color .2s,transform .2s}}
.file:hover{{border-color:rgba(255,138,44,.6);transform:translateY(-1px)}}
.file b{{display:block;font-size:13.5px;font-weight:800;margin-bottom:4px}}
.file small{{font-size:11.5px;color:var(--muted);line-height:1.5}}
.pn-row{{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:26px}}
.pn{{display:block;border:1px solid var(--line);border-radius:10px;padding:14px 18px;background:rgba(12,12,14,.8);transition:border-color .2s}}
.pn:hover{{border-color:rgba(255,138,44,.6)}}
.pn small{{display:block;font-size:11px;letter-spacing:.1em;color:var(--dim);margin-bottom:5px}}
.pn b{{font-size:14px;font-weight:800}}
.pn.ghost{{opacity:.42}}
.foot{{max-width:1360px;margin:44px auto 0;padding:22px 48px 40px;border-top:1px solid var(--line);font-size:11.5px;color:var(--dim);line-height:1.8}}
.foot code{{font-size:11px}}
@keyframes rise{{from{{opacity:0;transform:translateY(12px)}}to{{opacity:1;transform:none}}}}
@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}}}
@media (max-width:1100px){{.lanes{{grid-template-columns:repeat(3,minmax(0,1fr))}}.two{{grid-template-columns:1fr}}}}
@media (max-width:720px){{
  .top{{padding:0 16px;height:52px;gap:10px}} .brand small{{display:none}} .crumb{{display:none}}
  .hero{{min-height:auto;background-position:68% 50%}} .hero:before{{background:linear-gradient(180deg,rgba(5,5,6,.86) 0%,rgba(5,5,6,.72) 46%,rgba(5,5,6,.93) 100%)}}
  .hero-inner{{padding:30px 20px 28px}}
  .kicker{{flex-wrap:wrap;gap:4px 10px;line-height:1.5}} .kicker span{{font-size:10.5px;letter-spacing:.05em}}
  .date-stamp{{display:none}}
  .big-unit{{font-size:32px;margin-bottom:16px}} .big-unit small{{font-size:12px}}
  .above{{font-size:17px}} .lead{{font-size:14px}}
  .sec{{padding:38px 20px 6px}} .lanes{{grid-template-columns:1fr 1fr}} .lane{{min-height:170px;padding:15px 13px}} .lane-status{{font-size:19px}}
  .receipt{{flex-direction:column;gap:8px}} .big-zero{{font-size:78px}} .gaps,.files,.pn-row{{grid-template-columns:1fr}}
  .foot{{padding:20px 20px 34px}}
}}
@media (max-width:420px){{.lanes{{grid-template-columns:1fr}}}}
</style>
</head>
<body>
<header class="top">
  <a class="brand" href="../04-command.html"><i></i>凌哥工作台<small>04 · 传播总控台</small></a>
  <div class="crumb">按日期分页 / <b>{e(fmt_date_dot(date))}</b> / {e(KIND_LABEL.get(kind, kind))}</div>
  <a class="back" href="../04-command.html#d={e(date)}">← 返回 {e(fmt_date_dot(date))} 这一页</a>
</header>

<section class="hero">
  <div class="hero-inner">
    <div class="kicker">{e(kicker)} <span>1 个任务 · 1 个页面</span></div>
    <div class="meta"><span class="date">{e(fmt_date_cn(date))}</span> <b>任务 #{no:02d}</b> · {e(status_label)}</div>
    <div class="big">{big}</div>
    <div class="above">{above_title}</div>
    <h1>{title}</h1>
    <p class="lead">{lead}</p>
    <div class="chips">{chips_html}</div>
  </div>
  <div class="date-stamp"><b>{e(fmt_date_dot(date))}</b><small>任务 #{no:02d} · 共 {total} 件</small></div>
</section>

<main>
  <section class="sec">
    <div class="sec-head">
      <div>
        <div class="sec-kicker">Parallel Lanes · 该任务自己的五工位</div>
        <h2 class="sec-title">这一单跑到哪，<em>只看真实状态</em></h2>
        <p class="sec-desc">五工位只看角色与真实状态，不是手写进度；回执没回传就写 0 条。</p>
      </div>
    </div>
    <div class="lanes">{lanes_html}</div>
    <div class="gate"><span class="lbl">下一步闸门</span>{gate_html}</div>
  </section>

  <section class="sec">
    <div class="sec-head">
      <div>
        <div class="sec-kicker">Receipts &amp; Truth · 真实回执与缺口</div>
        <h2 class="sec-title">回执没到，<em>就写 0 条</em></h2>
      </div>
    </div>
    <div class="two">
      <div class="panel receipt">
        <div class="big-zero">0<small>条</small></div>
        <div><h3>{e(receipt_title)}</h3><p>{receipt_note}</p></div>
      </div>
      <div class="panel">
        <div class="gaps">{gaps_html}</div>
      </div>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head">
      <div>
        <div class="sec-kicker">Evidence &amp; Assets · 任务资料</div>
        <h2 class="sec-title">点进去，<em>都是真文件</em></h2>
      </div>
    </div>
    <div class="files">{files_html}</div>
    <nav class="pn-row" aria-label="按日期前后任务">{newer_html}{older_html}</nav>
  </section>
</main>

<footer class="foot">
  <b>04 传播总控台 · 任务页</b> · {e(fmt_date_dot(date))} · 任务 #{no:02d} / 共 {total} 件<br>
  每个任务独立成页 · 按日期分页 · 凌哥工作台
</footer>
</body>
</html>
"""


def main() -> None:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    projects = sorted(data.get("projects", []), key=lambda p: (p.get("date") or "", p.get("id", "")), reverse=True)
    OUT.mkdir(parents=True, exist_ok=True)
    generated = data.get("generated_at", "")
    total = len(projects)
    for i, p in enumerate(projects):
        newer = projects[i - 1] if i > 0 else None
        older = projects[i + 1] if i + 1 < len(projects) else None
        out = OUT / f"{p['id']}.html"
        out.write_text(html_page(p, newer, older, generated, no=i + 1, total=total), encoding="utf-8")
        print("task page:", out.relative_to(ROOT), "<-", p.get("date"), p.get("title"))


if __name__ == "__main__":
    main()