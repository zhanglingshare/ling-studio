#!/usr/bin/env python3
"""Build real data for 04-command.html from existing editorial/observe/opportunity files.

No fabricated metrics: only re-packages what is actually present in v42 data files.
"""
from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone, timedelta
from pathlib import Path

V42 = Path(__file__).resolve().parents[1]
DATA = V42 / "data"
CST = timezone(timedelta(hours=8))


def load(rel: str):
    return json.loads((V42 / rel).read_text(encoding="utf-8"))


def dump(rel: str, obj):
    path = V42 / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    now = datetime.now(CST).isoformat(timespec="seconds")
    opp = load("opportunity-recommendations.json")
    editorial = load("data/editorial-daily/latest.json")
    observe = load("data/observe-daily/latest.json")
    play_runs_path = DATA / "editorial-play" / "runs.json"
    play_runs = json.loads(play_runs_path.read_text(encoding="utf-8")) if play_runs_path.exists() else {"runs": []}

    # ---------- projects ----------
    projects = []

    # 真实在制工单：自动化流程长片（WorkBuddy 已领单；回执未回前不写假进度）
    wo_dir = V42 / "work-orders" / "WO-20261226-automation-flow"
    if wo_dir.exists():
        wo_md = (wo_dir / "WO.md").read_text(encoding="utf-8")
        article_txt = (wo_dir / "article.md").read_text(encoding="utf-8")
        article_cjk = len(re.findall(r"[\u4e00-\u9fff]", article_txt))
        dispatch_md = (wo_dir / "WorkBuddy-分镜派工表.md").read_text(encoding="utf-8")
        p0_part, _, p1_part = dispatch_md.partition("## 三、P1")
        p0_count = len(re.findall(r"^### WB-\d+", p0_part, re.M))
        p1_count = len(re.findall(r"^### WB-\d+", p1_part, re.M))
        style_md = (wo_dir / "storyboard-style.md").read_text(encoding="utf-8")
        key_shots = len(re.findall(r"^\| S\d{2}-\d", style_md, re.M))
        deliver_dir = wo_dir / "deliver"
        delivered = sorted([x.name for x in deliver_dir.iterdir() if x.is_file()]) if deliver_dir.exists() else []
        v3_dir = wo_dir / "assets" / "ark-styleframes" / "v3"
        v3_bg = sorted([x.name for x in v3_dir.glob("V3-0*-bg.png")]) if v3_dir.exists() else []
        v3_mp4 = (v3_dir / "V3-04-command-pulse.mp4").exists()
        v4_dir = wo_dir / "assets" / "ark-styleframes" / "v4"
        v4_mp4 = (v4_dir / "V4-04-command-pulse.mp4").exists()
        pulse_rel = "assets/04-command/pulse-v4.mp4" if v4_mp4 else "work-orders/WO-20261226-automation-flow/assets/ark-styleframes/v3/V3-04-command-pulse.mp4"
        wo_dt = datetime.fromtimestamp((wo_dir / "WO.md").stat().st_mtime, CST)
        wo_in_progress = "`in_progress`" in wo_md or "in_progress" in wo_md
        projects.append({
            "id": "wo-20261226-automation-flow",
            "wo": "WO-20261226-automation-flow",
            "title": "自动化流程长片 · 一个人怎么长出一支队伍",
            "kind": "work_order",
            "date": wo_dt.strftime("%Y-%m-%d"),
            "task_page": "tasks/wo-20261226-automation-flow.html",
            "status": "in_progress" if wo_in_progress and not delivered else ("packaging_review" if delivered else "idea_pool"),
            "source": {
                "file": "work-orders/WO-20261226-automation-flow/WO.md",
                "article": "work-orders/WO-20261226-automation-flow/article.md",
                "article_chars": article_cjk,
                "key_shots": key_shots,
                "p0_count": p0_count,
                "p1_count": p1_count,
                "style": "惠阳 G 稿",
                "v3_bg_count": len(v3_bg),
                "v3_pulse_mp4": v3_mp4,
                "v4_pulse_mp4": v4_mp4,
                "pulse_version": "V4" if v4_mp4 else "V3",
                "pulse_mp4": pulse_rel,
                "delivered_files": len(delivered),
                "updated_at": wo_dt.isoformat(timespec="seconds"),
            },
            "display": {
                "above_title": "《我把工作拆成了一条河》",
                "card_title": "《我把工作拆成了一条河》",
                "hero_title": "一个人，怎么长出一支队伍",
                "subtitle": "自动化流程长片",
                "kicker": "在制工单 · ACTIVE WORK ORDER",
                "lead": (
                    f"在制工单《我把工作拆成了一条河》：主稿 {article_cjk} 汉字 → {key_shots} 个关键镜 → "
                    f"P0 {p0_count} 件 / P1 {p1_count} 件 → 底图 → 视频镜头 → 总装回执。回执没到之前，不显示假进度。"
                ),
                "next_step": "制作端 P0 回执 → 凌哥验收 → 再排 P1 / 批量底图 / 视频镜头",
                "gate": ["制作端 P0 回执", "凌哥验收", "再排 P1 / 批量底图 / 视频镜头"],
            },
            "links": [
                {"label": "看 G 稿动效样 V4 ↗", "href": "./assets/04-command/pulse-v4.mp4"},
                {"label": "看分镜派工表 ↗", "href": "./work-orders/WO-20261226-automation-flow/分镜派工表.md"},
                {"label": "读 5008 字主稿 ↗", "href": "./work-orders/WO-20261226-automation-flow/article.md"},
            ],
            "counterpoint": "制作端尚未回传 P0；真实回执 0 条，不显示假进度。首批视频镜头待预算点头。",
            "budget": {"currency": "CNY", "approved": 0, "mode": "zero_budget", "note": "制作执行 ¥0；图像按套餐；视频制作待报数"},
            "lanes": {
                "director": {"status": "done", "next": "主稿 " + str(article_cjk) + " 汉字 + " + str(key_shots) + " 镜分镜 + 动效方向已交"},
                "code": {"status": "in_progress" if not delivered else "review", "next": ("P0 " + str(p0_count) + " 件制作中；尚未回传") if not delivered else ("已回传 " + str(len(delivered)) + " 件，待验收")},
                "complex": {"status": "done" if len(v3_bg) >= 2 else "ready", "next": ("G 稿光柱底图 " + str(len(v3_bg)) + " 张已出；全片批量图待拍板") if v3_bg else "待出首批底图"},
                "video": {"status": "ready", "next": "首批镜头待启动（预算待点头）"},
                "assembly": {"status": "waiting", "next": "等 P0 回执；真实回执 0 条"},
            },
        })

    # 真实在制工单：数据成链长片（WO-20261226-data-chain）
    dc_dir = V42 / "work-orders" / "WO-20261226-data-chain"
    if dc_dir.exists():
        dc_md = (dc_dir / "WO.md").read_text(encoding="utf-8")
        dc_article = (dc_dir / "article.md").read_text(encoding="utf-8")
        dc_body = "\n".join(line for line in dc_article.splitlines() if not line.startswith("#"))
        dc_chars = len(re.findall(r"[\u4e00-\u9fff]", dc_body))
        dc_manifest = json.loads((dc_dir / "manifest.json").read_text(encoding="utf-8"))
        dc_full = dc_manifest.get("full") or {}
        dc_segments = dc_manifest.get("segments") or []
        dc_chapters = dc_manifest.get("chapters") or []
        dc_duration = int(round(float(dc_full.get("duration_s") or 0)))
        dc_mmss = f"{dc_duration // 60}:{dc_duration % 60:02d}" if dc_duration else "—"
        dc_deliver = dc_dir / "deliver"
        dc_delivered = sorted([x.name for x in dc_deliver.iterdir() if x.is_file()]) if dc_deliver.exists() else []
        dc_dt = datetime.fromtimestamp((dc_dir / "WO.md").stat().st_mtime, CST)
        dc_in_progress = "`in_progress`" in dc_md or "in_progress" in dc_md
        projects.append({
            "id": "wo-20261226-data-chain",
            "wo": "WO-20261226-data-chain",
            "title": "数据成链长片 · 数据成链，判断才有根",
            "kind": "work_order",
            "date": "2026-12-26",
            "task_page": "tasks/wo-20261226-data-chain.html",
            "status": "in_progress" if dc_in_progress and not dc_delivered else ("packaging_review" if dc_delivered else "idea_pool"),
            "source": {
                "file": "work-orders/WO-20261226-data-chain/WO.md",
                "package": "work-orders/WO-20261226-data-chain/WorkBuddy任务包.md",
                "article": "work-orders/WO-20261226-data-chain/article.md",
                "article_chars": dc_chars,
                "key_shots": len(dc_chapters),
                "beat_label": f"{len(dc_chapters)} 章 · {len(dc_segments)} 段配音 · {dc_mmss}",
                "p0_count": 3,
                "p1_count": 3,
                "style": "深色现代数据风",
                "duration_s": dc_duration,
                "voice_segments": len(dc_segments),
                "chapters": len(dc_chapters),
                "delivered_files": len(dc_delivered),
                "updated_at": dc_dt.isoformat(timespec="seconds"),
            },
            "display": {
                "above_title": "《数据成链，判断才有根》",
                "card_title": "《数据成链，判断才有根》",
                "hero_title": "数据成链，判断才有根",
                "subtitle": "宇泰董事长工作台 20 分钟口播长片",
                "kicker": "在制工单 · 数据成链长片",
                "lead": (
                    f"宇泰董事长工作台 20 分钟口播长片：{dc_chars} 字定稿 → {len(dc_chapters)} 章 / {len(dc_segments)} 段配音 / {dc_mmss} → "
                    "WorkBuddy 负责 HTML 编程生图、代码动画、录屏包装与拼装；豆包用火山引擎/方舟做字幕与关键场景图，AI MATE 做动态镜头。"
                    "两段凌哥真人视频必须用。回执没到，不写假进度。"
                ),
                "next_step": "WorkBuddy 领单 → P0 三张 HTML 样张 → 凌哥验收 → P1 三个动画样板 → 批量生产",
                "gate": ["制作端 P0 三张 HTML 样张回执", "凌哥验收视觉方向", "再排 P1 动画样板 / 批量生产"],
            },
            "counterpoint": "两段凌哥真人视频必须用；真实录屏与 AI 场景图严格区分；不伪造界面与数字；回执未到写 0 条。",
            "receipt_title": "回执没到，就写 0 条。",
            "receipt_note": (
                "WorkBuddy 侧预算 ¥0；P0 三张 HTML 样张尚未回传，回执索引为空；"
                "方舟 Seedream 关键图与 AI MATE 视频由豆包导演线按预算单独确认。"
            ),
            "gap_cards": [
                ["制作端 · P0 样张", "待回传"],
                ["动画 · 3 个样板", "待启动"],
                ["凌哥素材 · 2 段", "已入清单"],
                ["总装 · 真实回填", "runs 0 条"],
            ],
            "links": [
                {"label": "读 WorkBuddy 任务包 ↗", "href": "./work-orders/WO-20261226-data-chain/WorkBuddy任务包.md", "note": "派工总表 · 单 A/B/C/D 与验收门槛"},
                {"label": "读 6021 字口播文案 ↗", "href": "./work-orders/WO-20261226-data-chain/article.md", "note": "6021 字定稿文案（不含标题）"},
                {"label": "看素材选用清单 ↗", "href": "./work-orders/WO-20261226-data-chain/素材选用清单.md", "note": "8 段工作台 + 2 段凌哥视频用法"},
                {"label": "读工单总则 ↗", "href": "./work-orders/WO-20261226-data-chain/WO.md", "note": "边界、验收与接单口令"},
            ],
            "budget": {"currency": "CNY", "approved": 0, "mode": "zero_budget", "note": "WorkBuddy 执行 ¥0；方舟 Seedream 按套餐；AI MATE 视频按预算单独确认"},
            "lanes": {
                "director": {"status": "done", "next": f"{dc_chars} 字口播 + {len(dc_segments)} 段配音 {dc_mmss} 已定稿；派工已入 04"},
                "code": {"status": "ready", "next": "待领单：P0 三张 HTML 样张（章节牌 / 金句卡 / 五道分工）"},
                "complex": {"status": "waiting", "next": "待分镜锁定后由豆包/方舟出 8–10 张关键场景图"},
                "video": {"status": "waiting", "next": "AI MATE 关键镜头待预算点头；不用 Seedance"},
                "assembly": {"status": "waiting", "next": "等 P0 回执与素材齐；两段凌哥真人与 8 段录屏待投递"},
            },
        })

    # 外部机会池（opportunity-recommendations.json，来自 HN 讨论）只是灵感线索，
    # 不是凌哥的编辑选题；不进入 04 待拍板/项目表，避免把外部候选当今日首单。

    ob_item = observe["items"][0]
    projects.append({
        "id": "review-001",
        "title": ob_item["original_title"].split(" ")[0] + " · 机器人量产",
        "kind": "published_review",
        "date": ob_item.get("date") or "",
        "task_page": "tasks/review-001.html",
        "status": "packaging_review",
        "source": {
            "file": "data/observe-daily/latest.json#items[0]",
            "date": ob_item.get("date"),
            "duration_s": ob_item.get("duration_s"),
            "likes": ob_item.get("likes"),
            "comments": ob_item.get("comments"),
            "url": ob_item.get("url", ""),
        },
        "counterpoint": ob_item.get("diagnosis", ""),
        "data_gaps": ["ctr", "hold_2s", "completion_rate", "search_impressions"],
        "lanes": {
            "director": {"status": "done", "next": "标题抽象 / 标签缺层诊断已出"},
            "code": {"status": "ready", "next": "3:4 封面 A/B 版式 + 缩略图测试"},
            "complex": {"status": "waiting", "next": "包装方向确认后再开单"},
            "video": {"status": "not_needed", "next": "先修包装，不重剪正片"},
            "assembly": {"status": "waiting", "next": "缺后台指标，先记假设"},
        },
    })

    if editorial.get("topics"):
        t = editorial["topics"][0]
        covers = t.get("covers") or {}
        projects.append({
            "id": "editorial-001",
            "title": t.get("title", ""),
            "kind": "editorial_topic",
            "date": editorial.get("date") or "",
            "task_page": "tasks/editorial-001.html",
            "status": "idea_pool",
            "source": {
                "file": "data/editorial-daily/latest.json#topics[0]",
                "date": editorial.get("date"),
                "edition": editorial.get("edition"),
                "cover_count": sum(len(v or []) for v in covers.values()),
            },
            "counterpoint": t.get("core_thesis", ""),
            "data_gaps": ["decision"],
            "lanes": {
                "director": {"status": "done", "next": "4 镜分镜 / 标题 / 口播已成包"},
                "code": {"status": "not_started", "next": "待拍板后决定是否开工"},
                "complex": {"status": "done", "next": "已有 3:4 & 16:9 封面"},
                "video": {"status": "not_started", "next": "未开工"},
                "assembly": {"status": "not_started", "next": "无回执"},
            },
        })

    runs_index_path = DATA / "command" / "runs-index.json"
    if not runs_index_path.exists():
        dump("data/command/runs-index.json", {
            "schema": "ling-runs-index/v0",
            "generated_at": now,
            "note": "尚未产生真实工单回执；制作端 P0 进行中，回传 0 件；禁止用示例值冒充回执。",
            "pending_wo": "WO-20261226-automation-flow",
            "runs": [],
        })
    runs_index = json.loads(runs_index_path.read_text(encoding="utf-8"))
    runs_index["pending_wo"] = "WO-20261226-data-chain" if dc_dir.exists() else "WO-20261226-automation-flow"
    runs_index["note"] = "尚未产生真实工单回执；当前主工单 WO-20261226-data-chain 待 P0 回传；禁止用示例值冒充回执。"
    dump("data/command/runs-index.json", runs_index)
    # 1 个任务 1 个页面：总入口按日期倒序（最新在前）排
    projects.sort(key=lambda p: (p.get("date") or "", p.get("id", "")), reverse=True)
    dump("data/command/projects.json", {
        "schema": "ling-command-projects/v0",
        "generated_at": now,
        "note": "按日期倒序的真实任务清单；只记录事实，不编造进度或费用。",
        "projects": projects,
        "runs_index": runs_index,
    })

    # ---------- weekly review ----------
    short_titles = {
        "7721552702077029673": "《谁来买单？》机器人量产",
        "7721444006172871946": "《俄数学博士登英国富豪榜》",
        "7721088976924891569": "《AI 越用越顺手，人越废越快》",
    }
    works = []
    for it in observe.get("items", []):
        title = short_titles.get(str(it.get("id")), it.get("original_title", "").split("，")[0][:26])
        desc = it.get("original_desc", "")
        tags_observed = re.findall(r"#([^\s#]+)", desc)
        cover = (it.get("cover_image") or "").lstrip("./")
        if not tags_observed:
            tag_gap = "原始记录未保留标签，待补。"
        elif len(tags_observed) < 5:
            tag_gap = "描述里仅见 " + " ".join("#" + x for x in tags_observed) + "；按四层结构缺‘场景/人群词’与‘长尾意图/争议词’，需查真实搜索词后补。"
        else:
            tag_gap = "描述里已有 5 个标签（" + " ".join("#" + x for x in tags_observed) + "）；但尚未接入搜索来源数据，暂不判断标签效果。"
        works.append({
            "id": it.get("id"),
            "date": it.get("date"),
            "title": title,
            "duration_s": it.get("duration_s"),
            "likes": it.get("likes"),
            "comments": it.get("comments"),
            "original_title": it.get("original_title"),
            "diagnosis": it.get("diagnosis"),
            "recommended_title": it.get("recommended_title"),
            "alt_titles": it.get("alt_titles", []),
            "tags_observed": tags_observed,
            "tag_gap": tag_gap,
            "cover_image": cover,
            "cover_text": it.get("cover_text", {}),
            "url": it.get("url", ""),
        })

    week = "2026-W52"
    weekly = {
        "schema": "ling-weekly-review/v0",
        "week": week,
        "generated_at": now,
        "data_cutoff": observe.get("date"),
        "basis": [
            "data/observe-daily/latest.json",
            "data/editorial-daily/latest.json",
            "data/editorial-play/runs.json",
        ],
        "data_gaps": ["ctr", "hold_2s", "hold_5s", "avg_view", "completion_rate", "search_impressions", "tag_search_terms"],
        "verdict": "公开样本 3/3 条的最大漏点都在标题：抽象、行话过载、没有具体后果；封面与标签缺少 A/B 和搜索数据，先不下结论。",
        "verdict_short": "3/3 条最大漏点都在标题：抽象、行话、没后果",
        "works": works,
        "experiments_next_week": [
            {"id": "exp-title-01", "variable": "title", "hypothesis": "把抽象结论换成具体对象 + 代价/后果，可提升 2 秒留存与 CTR", "metric": ["ctr", "hold_2s"], "threshold": "待接入后台数据后，由凌哥锁定阈值", "status": "blocked_by_data"},
            {"id": "exp-cover-01", "variable": "cover", "hypothesis": "同标题下，复杂场景 + 两行冲突字 优于 对象特写 + 提问（待验证）", "metric": ["ctr", "hold_2s"], "threshold": "待接入后台数据后锁定", "status": "blocked_by_data"},
            {"id": "exp-tag-01", "variable": "tags", "hypothesis": "补齐四层标签并保持语义对齐，可提升搜索入口占比", "metric": ["search_impressions", "search_share"], "threshold": "待接入后台数据后锁定", "status": "blocked_by_data"},
        ],
        "asset_candidates": [
            "标题：具象对象 + 代价/后果（连续两周复现才入长期库）",
            "封面：复杂场景 + 两行冲突字（待 A/B）",
            "标签：1 核心 + 2 主题 + 1 场景人群 + 1 长尾争议（待真实搜索词验证）",
        ],
        "public_runs_count": len(play_runs.get("runs", [])),
    }
    dump("data/reviews/weekly/latest.json", weekly)
    dump("data/reviews/weekly/index.json", {
        "schema": "ling-weekly-review-index/v0",
        "generated_at": now,
        "latest": week,
        "weeks": [{"week": week, "file": "latest.json", "data_cutoff": observe.get("date")}],
    })
    print("built: data/command/projects.json, data/reviews/weekly/latest.json")


if __name__ == "__main__":
    main()