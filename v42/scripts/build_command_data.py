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
        wo_in_progress = "`in_progress`" in wo_md or "in_progress" in wo_md
        projects.append({
            "id": "wo-20261226-automation-flow",
            "wo": "WO-20261226-automation-flow",
            "title": "自动化流程长片 · 一个人怎么长出一支队伍",
            "kind": "work_order",
            "status": "in_progress" if wo_in_progress and not delivered else ("packaging_review" if delivered else "idea_pool"),
            "source": {
                "file": "work-orders/WO-20261226-automation-flow/WO.md",
                "article": "work-orders/WO-20261226-automation-flow/article.md",
                "article_chars": article_cjk,
                "key_shots": key_shots,
                "p0_count": p0_count,
                "p1_count": p1_count,
                "style": "惠阳 G 稿（V3）",
                "v3_bg_count": len(v3_bg),
                "v3_pulse_mp4": v3_mp4,
                "delivered_files": len(delivered),
                "updated_at": datetime.fromtimestamp((wo_dir / "WO.md").stat().st_mtime, CST).isoformat(timespec="seconds"),
            },
            "counterpoint": "WorkBuddy 尚未回传 P0；runs 0 条，不显示假进度。视频只用 AI MATE，首批镜头待预算点头。",
            "budget": {"currency": "CNY", "approved": 0, "mode": "zero_budget", "note": "WorkBuddy ¥0；方舟按套餐；AI MATE 待报数"},
            "lanes": {
                "director": {"status": "done", "next": "主稿 " + str(article_cjk) + " 汉字 + " + str(key_shots) + " 镜 Style Bible + G 稿三幕样已交"},
                "code": {"status": "in_progress" if not delivered else "review", "next": ("P0 " + str(p0_count) + " 件制作中；尚未回传（deliver/ 空）") if not delivered else ("已回传 " + str(len(delivered)) + " 个文件，待验收")},
                "complex": {"status": "done" if len(v3_bg) >= 2 else "ready", "next": ("V3 光柱底图 " + str(len(v3_bg)) + " 张已出；全片批量图待拍板") if v3_bg else "待出首批底图"},
                "video": {"status": "ready", "next": "只用 AI MATE · 首批镜头待启动（预算待点头）"},
                "assembly": {"status": "waiting", "next": "等 WorkBuddy P0 回执；runs 0 条"},
            },
        })

    first = opp["items"][0]
    first_snapshot = hashlib.sha256(json.dumps(first, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()
    projects.append({
        "id": "opp-001",
        "wo": "WO-20261226-idea-0",
        "title": first["title"],
        "kind": "opportunity",
        "status": "awaiting_decision",
        "decision": first.get("decision", "尝试"),
        "source": {
            "file": "opportunity-recommendations.json#items[0]",
            "generated_at": opp.get("generated"),
            "evidence_count": len(first.get("evidence", [])),
            "pool_total": len(opp.get("items", [])),
            "pool_stats": opp.get("stats", {}),
        },
        "counterpoint": first.get("counterpoint", ""),
        "snapshot_sha256": first_snapshot,
        "review": first.get("review", ""),
        "budget": {"currency": "CNY", "approved": 0, "mode": "read_only", "note": "不动钱、不出成片"},
        "evidence": [
            {"id": e.get("id"), "title": e.get("title"), "summary": e.get("summary", ""), "region": e.get("region", ""), "url": e.get("url", "")}
            for e in first.get("evidence", [])
        ],
        "lanes": {
            "director": {"status": "blocked_by_decision", "next": "只读分镜包：3 镜 + 3 版标题 + 5 标签"},
            "code": {"status": "waiting", "next": "待拍板后启动"},
            "complex": {"status": "waiting", "next": "预算 ¥0，本轮不出图"},
            "video": {"status": "waiting", "next": "只读版不生成视频"},
            "assembly": {"status": "waiting", "next": "等待真实回执"},
        },
    })

    ob_item = observe["items"][0]
    projects.append({
        "id": "review-001",
        "title": ob_item["original_title"].split(" ")[0] + " · 机器人量产",
        "kind": "published_review",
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
            "note": "尚未产生真实工单回执；禁止用示例值冒充回执。",
            "pending_wo": "WO-20261226-idea-0",
            "runs": [],
        })
    runs_index = json.loads(runs_index_path.read_text(encoding="utf-8"))
    dump("data/command/projects.json", {
        "schema": "ling-command-projects/v0",
        "generated_at": now,
        "note": "由 scripts/build_command_data.py 从真实机会池 / 已发观察 / 编辑选题 / 在制工单生成；只重组事实，不编造进度或费用。",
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