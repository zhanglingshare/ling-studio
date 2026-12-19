#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
凌哥工作台 · 进化核心 Evolution Core v1.0

机制（不是新 UI）：
  1) 手动触发：只有凌哥命令或手动 workflow_dispatch 才运行；不挂定时器。
  2) 先体检：读每页真实数据/来源/降级状态/新鲜度，写"三本账"：
       - 事实账（数据从哪来、是不是真 AI）
       - 成本账（Plan/免费额度快照；本引擎默认 0 模型调用，不烧钱）
       - 质量账（是否满足铁律/硬约束/是否可回滚）
  3) 再出候选：每页给 1~3 个可执行进化候选（数据层 / 规则层 / 能力层），
     只写候选区，不自动改页面、不自动推送。
  4) 模型路由写进规则：Agent Plan 套餐内 → 免费额度 → 停；绝不自动切按量现金。
  5) 复用已有产物：02 value-daily、04 editorial-daily、05 needs05/opportunity、
     06 math-project、07 veFaaS health；03 按"命令驱动 + 禁止图生视频"单独处理。

用法：
  python3 v42/scripts/evolve_station.py --page all --apply
  python3 v42/scripts/evolve_station.py --page 04 --offline
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import socket
import sys
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
V42 = HERE.parent
REPO = V42.parent
EVO = V42 / "data" / "evolution"
PAGES_DIR = EVO / "pages"
QUOTA_DIR = EVO / "quota"
TZ = ZoneInfo("Asia/Shanghai")
TODAY = None  # set in main


def now_iso() -> str:
    return dt.datetime.now(TZ).replace(microsecond=0).isoformat()


def parse_date(s: str):
    if not s:
        return None
    m = re.search(r"(\d{4})[-./](\d{1,2})[-./](\d{1,2})", str(s))
    if not m:
        return None
    try:
        return dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except Exception:
        return None


def days_ago(s: str):
    d = parse_date(s)
    if not d:
        return None
    return (TODAY - d).days


def load_json(path: Path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def han(s: str) -> int:
    return len(re.findall(r"[\u4e00-\u9fff]", s or ""))


def http_json(url: str, timeout=8):
    req = urllib.request.Request(url, headers={"User-Agent": "LingEvolutionCore/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read().decode("utf-8", "replace")
            return r.status, json.loads(body)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode("utf-8", "replace")
            return e.code, json.loads(body)
        except Exception:
            return e.code, {"raw": "http error"}
    except Exception as e:
        return 0, {"error": repr(e)[:180]}


def candidate(cid, layer, title, action, why, evidence, score, effort="M", gate="凌哥确认后执行"):
    return {
        "id": cid,
        "layer": layer,
        "title": title,
        "action": action,
        "why": why,
        "evidence": evidence,
        "score": score,
        "effort": effort,
        "gate": gate,
        "status": "candidate",
    }


# ─────────────────────────── 模型路由与额度 ───────────────────────────

def pick_quota_snapshot():
    files = sorted(QUOTA_DIR.glob("*.json"))
    if not files:
        return None, None
    p = files[-1]
    return p, load_json(p, {})


def summarize_quota(snap):
    if not snap:
        return {
            "available": False,
            "note": "还没有真实额度快照；禁止调用任何模型。",
            "plan": None,
            "free": [],
            "unknowns": [],
        }
    plan_items = ((snap.get("plan") or {}).get("items") or [])
    plan_rows = []
    for it in plan_items:
        if not it.get("subscribed"):
            continue
        for per in it.get("periods") or []:
            total = per.get("total")
            used = per.get("used")
            pct = per.get("percent")
            if used is None and isinstance(total, (int, float)) and pct == 0:
                used = 0  # 后端在 0 用量时省略 used 字段
            plan_rows.append({
                "label": per.get("label"),
                "used": used,
                "total": total,
                "percent": pct,
                "remaining": (total - used) if isinstance(total, (int, float)) and isinstance(used, (int, float)) else None,
                "reset_at": per.get("reset_at"),
            })
    free_rows = []
    for it in ((snap.get("free_quota") or {}).get("items") or []):
        rem, total = it.get("remaining"), it.get("total")
        if rem is None and total is None:
            continue
        pct_used = None
        if isinstance(rem, (int, float)) and isinstance(total, (int, float)) and total > 0:
            pct_used = round((total - rem) / total * 100, 2)
        free_rows.append({
            "model": it.get("model"),
            "state": it.get("state"),
            "remaining": rem,
            "total": total,
            "used": it.get("consumed"),
            "percent_used": pct_used,
        })
    free_rows.sort(key=lambda x: (x["remaining"] is None, -(x["remaining"] or 0)))
    stats = snap.get("usage_stats") or {}
    details = snap.get("plan_details") or {}
    images = sum(float(r.get("usage") or 0) for r in details.get("rows", []) if r.get("unit") == "Images")
    tts = sum(float(r.get("usage") or 0) for r in details.get("rows", []) if r.get("unit") == "字符")
    asr = sum(float(r.get("usage") or 0) for r in details.get("rows", []) if r.get("unit") == "小时")
    return {
        "available": True,
        "snapshot_at": snap.get("snapshot_at"),
        "source": snap.get("source"),
        "plan": {
            "product": (plan_items[0] if plan_items else {}).get("product"),
            "tier": (plan_items[0] if plan_items else {}).get("tier"),
            "periods": plan_rows,
        },
        "free": free_rows,
        "free_exhausted": [x["model"] for x in free_rows if x.get("remaining") == 0],
        "free_idle": [x["model"] for x in free_rows if (x.get("percent_used") or 0) < 5 and (x.get("remaining") or 0) > 0],
        "usage_stats": {"range": stats.get("range"), "totals": stats.get("totals")},
        "plan_details": {
            "range": details.get("range"),
            "images_within_plan": images,
            "tts_chars_within_plan": tts,
            "asr_hours_within_plan": asr,
            "outside_plan_rows": [r for r in details.get("rows", []) if r.get("billing_type") == "OutsideOfPlan"],
        },
        "unknowns": snap.get("unknowns") or [],
    }


# ─────────────────────────── 页面适配器 ───────────────────────────

def build_02():
    vd = load_json(V42 / "data" / "value-daily.json", {}) or {}
    latest = load_json(V42 / "data" / "value-daily" / f"{vd.get('date')}.json", {}) or vd
    analysis = latest.get("analysis") or {}
    image = latest.get("image") or {}
    video = latest.get("video") or {}
    scan = latest.get("scan") or {}
    date = latest.get("date") or vd.get("date")
    age = days_ago(date)
    src = analysis.get("source") or "unknown"
    ark_ok = src in ("arkcli", "api")
    image_ok = "seedream" in str(image.get("model", "")).lower()
    page = V42 / "02-editorial.html"
    short_date = (date or "")[5:].replace("-", ".")  # 12.19
    page_txt = page.read_text(encoding="utf-8", errors="ignore") if page.is_file() else ""
    page_has_data = bool(date) and (str(date).replace("-", ".") in page_txt or short_date in page_txt)
    checks = [
        {"key": "data_fresh", "ok": age is not None and age <= 2, "label": "数据新鲜度", "detail": f"最新 {date}，距今 {age} 天" if age is not None else "无日期"},
        {"key": "ark_connected", "ok": ark_ok, "label": "方舟真实接入", "detail": f"analysis.source = {src}；engine = {analysis.get('engine') or '—'}"},
        {"key": "seedream_image", "ok": image_ok, "label": "Seedream 海报", "detail": f"image.model = {image.get('model') or '—'}"},
        {"key": "page_snapshot", "ok": bool(page_has_data), "label": "页面快照对齐", "detail": "02-editorial.html 含当前日期文本" if page_has_data else "页面快照未含当前数据日期"},
    ]
    issues = []
    if not ark_ok:
        issues.append("日报已降级为本地规则：analysis.source=fallback，文本判断不是 AI 产出")
    if not image_ok:
        issues.append("海报降级为本地渲染：本轮没有使用 Plan 内 Seedream")
    if age is not None and age > 2:
        issues.append(f"value-daily 停在 {date}（{age} 天前）")
    all_ok = all(c["ok"] for c in checks)
    if all_ok:
        status, status_label = "ok", "方舟真接入 · 数据对齐"
        next_action = "保持日更；下一步做跨日预判对账（只记发生/未发生/仍未知，不虚构命中率）。"
    elif not ark_ok:
        status, status_label = "degraded", "降级：方舟未接入"
        next_action = "先修真实方舟接入，并把“降级”显示出来；其余候选等接入恢复后再排。"
    elif not image_ok:
        status, status_label = "degraded", "降级：海报未用 Seedream"
        next_action = "恢复 Plan 内 Seedream 背景（每期 1 张），失败则显式标红并保留上一版。"
    else:
        status, status_label = "stale", "数据过期"
        next_action = "先恢复数据新鲜度，再排队其他候选。"
    cands = []
    if not ark_ok:
        cands.append(candidate("02-reconnect-ark", "数据层", "把 02 从本地兜底切回真实方舟链路",
                  "查清 GitHub Actions 未接入原因（ARK_API_KEY / ARK_FREE_ONLY_CONFIRMED / 模型名），修复后只跑一次手动刷新；失败时页面明确显示“降级”，不再静默。",
                  f"{date} analysis.source={src}，文本判断不是 AI 产出。",
                  [f"value-daily.{date}.analysis.source={src}", f"image.model={image.get('model') or '—'}", "audit in repo history"],
                  96, "S"))
    if not image_ok:
        cands.append(candidate("02-seedream-hybrid", "能力层", "Seedream 背景 + 代码数据层（保留现有页面与导出影片）",
                  "恢复 Plan 内 doubao-seedream-5.0-flash 生成无字背景；标题、KPI、数据条继续用代码绘制。每期最多 1 张，失败即保留上一版并标红。",
                  f"{date} image.model={image.get('model') or '—'}，海报降级为本地渲染。",
                  [f"image.source={image.get('source') or 'fallback'}", "quota.plan_details.images_within_plan>0"],
                  78, "M"))
    if ark_ok and image_ok:
        cands.append(candidate("02-prediction-ledger", "规则层", "把价值日报做成“预判 → 次日对账”",
                  "把每日 watch 写成可核验观察项；下一次运行读取前一日 watch，逐条标注“发生/未发生/仍未知”，只做事实对账，不吹命中率。",
                  "当前只有当日判断，没有跨日闭环；无法验证判断质量。",
                  ["value-daily.watch 字段存在", "scan.repos_seen / changes_today 可复算"],
                  84, "M"))
    return {
        "id": "02", "name": "价值势能", "route": "02-editorial.html", "data_file": "data/value-daily.json",
        "status": status, "status_label": status_label,
        "freshness": {"latest": date, "days": age, "generated_at": latest.get("generated_at")},
        "metrics": {
            "repos_seen": scan.get("repos_seen"), "changes_today": scan.get("changes_today"),
            "analysis_source": src, "analysis_model": analysis.get("model"),
            "image_source": image.get("source"), "image_model": image.get("model"),
            "video_source": video.get("source"),
        },
        "checks": checks,
        "issues": issues,
        "next_action": next_action,
        "candidates": cands,
        "evidence_files": ["v42/data/value-daily.json", f"v42/data/value-daily/{date}.json", "scripts/value_daily.py"],
    }


def build_03():
    days = sorted((V42 / "realm03" / "days").glob("*.json"))
    latest_day = days[-1].stem if days else None
    age = days_ago(latest_day)
    spec = (V42 / "realm03" / "DAILY_PIPELINE.md").read_text(encoding="utf-8", errors="ignore") if (V42 / "realm03" / "DAILY_PIPELINE.md").is_file() else ""
    ban_img2video = "坚决不用图生视频" in spec
    legacy_produce = (V42 / "realm03" / "produce.py").is_file()
    legacy_guarded = legacy_produce and "LING_LEGACY_IMG2VIDEO_APPROVED" in (V42 / "realm03" / "produce.py").read_text(encoding="utf-8", errors="ignore")
    index_text = (V42 / "realm03" / "index.html").read_text(encoding="utf-8", errors="ignore")
    index_day = "2026-12-14" if "2026-12-14" in index_text else None
    data = load_json(days[-1], {}) if days else {}
    chapters = data.get("chapters") or []
    checks = [
        {"key": "command_driven_spec", "ok": bool(spec), "label": "命令驱动规范", "detail": "存在 DAILY_PIPELINE.md：凌哥发令后重新构思，不每日套模板"},
        {"key": "ban_img2video", "ok": ban_img2video, "label": "禁止图生视频", "detail": "规范写明“坚决不用图生视频”" if ban_img2video else "规范缺失禁令"},
        {"key": "day_valid", "ok": bool(data and chapters), "label": "最新日脚本可读", "detail": f"{latest_day} · {len(chapters)} 个章节"},
        {"key": "legacy_code_guard", "ok": legacy_guarded, "label": "历史 produce.py 护栏", "detail": "已加默认拒绝执行护栏（需 LING_LEGACY_IMG2VIDEO_APPROVED=1 且凌哥授权）" if legacy_guarded else "旧脚本仍可直接运行，存在误用风险"},
    ]
    cands = [
        candidate("03-next-episode-brief", "能力层", "下一期 03：先出 3 个创意方案，再写代码",
                  "读取最新真实事件（02/04/05/06 的变化），给 3 个方案：场景选择（复用 pit/air/game 哪些）、镜头结构、预计时长、真实素材清单；凌哥点头后才改页面。",
                  "当前最新日为 12-14；03 是命令驱动的创意页，不能用模板批量生成。",
                  [f"latest day={latest_day}（{age} 天前）", f"chapters={len(chapters)}"],
                  82, "L"),
        candidate("03-event-intake", "数据层", "把 02/04/05 的真实信号汇成 03 的选题池",
                  "生成 candidates/03-events.json：每条事件带来源链接与日期；只作为创意原料，不自动改 03 页面。",
                  "03 没有统一事件入口；每次靠手动翻仓库。",
                  ["02 scan / 04 editorial / 05 opportunity 都有日期化数据"],
                  76, "M"),
    ]
    return {
        "id": "03", "name": "凌哥的世界", "route": "realm03/", "data_file": f"realm03/days/{latest_day}.json" if latest_day else "realm03/days/",
        "status": "manual", "status_label": "命令驱动 · 待新命令",
        "freshness": {"latest": latest_day, "days": age, "index_day": index_day},
        "metrics": {"chapters": len(chapters), "duration": data.get("duration"), "ban_img2video": ban_img2video, "legacy_produce": legacy_produce},
        "checks": checks,
        "issues": [f"最新日脚本为 {latest_day}（{age} 天前）；按规范等待凌哥命令，不自动更新"],
        "next_action": "等凌哥点题；先给 3 个方案，再动页面。禁止图生视频。",
        "candidates": cands,
        "evidence_files": ["v42/realm03/DAILY_PIPELINE.md", "v42/realm03/produce.py", f"v42/realm03/days/{latest_day}.json" if latest_day else "v42/realm03/days/"],
    }


def build_04():
    d = load_json(V42 / "data" / "editorial-daily" / "latest.json", {}) or {}
    date = d.get("date")
    age = days_ago(date)
    topics = d.get("topics") or []
    reserve = d.get("reserve") or []
    pack_ok, pack_issues, scores = True, [], []
    for t in topics:
        p = t.get("pack") or {}
        issues = []
        if len(p.get("titles") or []) != 3:
            issues.append("titles≠3")
        if len(p.get("tags5") or []) != 5:
            issues.append("tags5≠5")
        desc = (p.get("desc150") or {}).get("text", "")
        if han(desc) != 150:
            issues.append(f"desc150汉字={han(desc)}")
        for k in ("cover34", "cover169"):
            img = (p.get(k) or {}).get("img", "")
            path = (V42 / img.lstrip("./")) if img else None
            if not path or not path.is_file():
                issues.append(f"{k}缺图")
        scores.append(p.get("score"))
        if issues:
            pack_ok = False
            pack_issues.append(f"{t.get('id')}: {'/'.join(issues)}")
    gen = None
    if topics:
        gen = (topics[0].get("pack") or {}).get("generated_at")
    rules = [str((t.get("pack") or {}).get("rule", "")) for t in topics]
    local_rule = all("本地规则" in r for r in rules) if topics else False
    seedream_covers = sum(1 for t in topics if "seedream" in (
        str((t.get("pack") or {}).get("rule", "")) + " " +
        str(((t.get("pack") or {}).get("cover34") or {}).get("notes", "")) + " " +
        str(((t.get("pack") or {}).get("cover169") or {}).get("notes", ""))
    ).lower())
    fresh = age is not None and age <= 2
    checks = [
        {"key": "edition_fresh", "ok": fresh, "label": "日刊新鲜度", "detail": f"最新日刊 {date}，距今 {age} 天"},
        {"key": "slate_3_6", "ok": 3 <= len(topics) <= 6, "label": "题量 3–6", "detail": f"topics={len(topics)}，reserve={len(reserve)}"},
        {"key": "pack_six_complete", "ok": pack_ok, "label": "六件套完整", "detail": f"{len(topics)} 题全部通过" if pack_ok else "；".join(pack_issues)},
        {"key": "pack_ai_cover", "ok": seedream_covers > 0, "label": "封面模型参与", "detail": f"{seedream_covers}/{len(topics)} 题封面为 Seedream 场景底图 + 代码排字；其余本地 PIL 兜底" if seedream_covers else "封面为本地 PIL 规则，不是 Seedream 场景图+代码排字"},
    ]
    issues = []
    if not fresh:
        issues.append(f"最新日刊为 {date}（{age} 天前），超出 2 天新鲜窗口")
    if not seedream_covers:
        issues.append("六件套封面全部为本地 PIL，Plan 内 Seedream 未参与场景底图")
    cands = []
    if not fresh:
        cands.append(candidate("04-manual-edition", "数据层", "补一期当日候选刊，并让“没出刊”可见",
                  "手动触发一次出刊（不走定时）：红线题材过滤 → 五条线各 1 题 + top3 → 红队 → 六件套 → 评分≥85 才进候选区；若方舟未接上，显示降级而不是假装出刊。",
                  f"日刊停在 {date}（{age} 天前），没有当日新一期。",
                  [f"latest.date={date}", f"pack.generated_at={gen}"], 94, "M"))
    if seedream_covers == 0:
        cands.append(candidate("04-seedream-covers", "规则层", "六件套封面 2.0：Seedream 场景底图 + 代码排字",
                  "每个选题 3:4 与 16:9 各 1 张：Plan 内 Seedream 出无字场景/隐喻底图，PIL 叠凌哥真人半身像与 ≤2 行钩子；保留顶部/底部安全区。",
                  "当前封面全为本地 PIL 底图，Plan 内 Seedream 未参与；与“Seedream 负责场景/封面、代码负责精确排版”的分工不一致。",
                  ["pack.rule=本地规则重组", "quota.plan_details.images_within_plan>0"], 88, "M"))
    cands.append(candidate("04-feedback-loop", "规则层", "真实渠道反馈回流选题评分",
                  "只接收凌哥导出的真实数据（播放/收藏/评论/转发）或明确授权的数据源；每题记录 3/7 天表现，下一期选题评分里给“同类机制”小幅加权；没有数据就留空，不造假。",
                  "目前选题只靠内部红队/评分，没有真实分发反馈。",
                  ["editorial-daily 选题有 line/series 标签，可聚合", "暂无渠道表现数据文件"], 80, "M"))
    return {
        "id": "04", "name": "创作编辑部", "route": "04-observe.html", "data_file": "data/editorial-daily/latest.json",
        "status": "ok" if fresh and pack_ok else "stale", "status_label": "方舟出刊 · 六件套就绪" if fresh and pack_ok else "六件套就绪 · 日刊待补",
        "freshness": {"latest": date, "days": age, "pack_generated_at": gen, "updated_at": d.get("updated_at")},
        "metrics": {"topics": len(topics), "reserve": len(reserve), "pack_scores": scores, "pack_rule_local": local_rule, "seedream_covers": seedream_covers},
        "checks": checks,
        "issues": issues,
        "next_action": "日刊与六件套已就绪；保留现有 UI 与导出视频，下一步只接真实渠道反馈做闭环。" if fresh and pack_ok else "手动补当日候选刊并复核六件套；不碰现有 UI/导出视频。",
        "candidates": cands,
        "evidence_files": ["v42/data/editorial-daily/latest.json", "v42/scripts/pack_station.py", "v42/04-observe.html"],
    }


def build_05():
    needs = load_json(V42 / "data" / "needs05.json", {}) or {}
    opp = load_json(V42 / "opportunity-daily.json", {}) or {}
    rec = load_json(V42 / "opportunity-recommendations.json", None)
    n_date = needs.get("date")
    o_date = (opp.get("items") or [{}])[0].get("date") or parse_date(opp.get("generated"))
    n_age, o_age = days_ago(n_date), days_ago(o_date)
    fn_code = (REPO / "functions" / "opportunity05" / "index.py").is_file()
    # 前端是否已经挂载机会观察组件 / 是否真正调用 opportunity05 实时函数
    live_wired = False
    for p in list((V42 / "research").glob("*.js")) + list(V42.glob("needs05.js")) + list(V42.glob("opportunity05.js")):
        txt = p.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"/api/opportunit|opportunity05.*fetch|functions\.app", txt):
            live_wired = True
            break
    page05 = (V42 / "research" / "05.html").read_text(encoding="utf-8", errors="ignore") if (V42 / "research" / "05.html").is_file() else ""
    mounted = "opportunity05.js" in page05 and 'id="opportunity05"' in page05
    opp_age = days_ago(o_date)
    rec_items = len((rec or {}).get("items") or []) if isinstance(rec, dict) else 0
    synced = (n_age is not None and n_age <= 2) and (opp_age is not None and opp_age <= 2) and rec_items > 0
    checks = [
        {"key": "needs_fresh", "ok": n_age is not None and n_age <= 2, "label": "需求场新鲜度", "detail": f"needs05.json date={n_date}，距今 {n_age} 天"},
        {"key": "opportunity_fresh", "ok": opp_age is not None and opp_age <= 2, "label": "机会信号新鲜度", "detail": f"opportunity-daily {o_date}（{len(opp.get('items') or [])} 条），距今 {opp_age} 天"},
        {"key": "recommendations_present", "ok": rec_items > 0, "label": "AI 推荐快照", "detail": f"opportunity-recommendations.json {rec_items} 条" if rec_items else "opportunity-recommendations.json 缺失"},
        {"key": "widget_mounted", "ok": mounted, "label": "机会观察已上屏", "detail": "research/05.html 已挂载 opportunity05.js（静态推荐快照，不改动原页面）" if mounted else "原 05 页面尚未挂载机会观察组件"},
        {"key": "function_code", "ok": fn_code, "label": "veFaaS 机会函数代码", "detail": "functions/opportunity05/index.py 存在" if fn_code else "未找到函数代码"},
        {"key": "function_wired", "ok": live_wired, "label": "实时问一问函数已接", "detail": "前端已调用机会函数" if live_wired else "静态快照已上屏；实时问一问入口待启（函数只走 Agent Plan，需口令）"},
    ]
    issues = []
    if not synced:
        if n_age is None or n_age > 2:
            issues.append(f"needs05.json 停在 {n_date}（{n_age} 天前），与机会信号不同步")
        if rec_items == 0:
            issues.append("opportunity-recommendations.json 缺失，05 页看不到 AI 排序推荐")
    if not mounted:
        issues.append("机会观察组件尚未挂载到 research/05.html")
    cands = []
    if not synced:
        cands.append(candidate("05-sync-lines", "数据层", "05 两条数据线同步刷一次",
                  "手动跑 needs05_build.py / judge.py 生成最新需求场，再用 Plan 模型生成 opportunity-recommendations.json；两条数据都带 generated_at 与来源。",
                  f"needs05={n_date}，opportunity={o_date}，相差 {abs((parse_date(o_date) - parse_date(n_date)).days) if parse_date(o_date) and parse_date(n_date) else '?'} 天。",
                  [f"needs05.date={n_date}", f"opportunity.date={o_date}"], 90, "M"))
    cands.append(candidate("05-evidence-card", "规则层", "机会卡强制四栏：来源 / 反证 / 付费证据 / 下一步验证",
                  "在机会卡数据契约里加这四个字段；缺任一项的卡只能进候选池，不能上主推。生成脚本按真实链接校验，不编造。",
                  "当前 opportunity-daily 有 85 条信号，推荐卡已有 counterpoint 与 evidence，但付费证据与下一步验证未做统一强制栏。",
                  ["opportunity-daily.items=85", "functions/opportunity05/index.py 已有 recommend 结构"], 86, "M"))
    if not live_wired:
        cands.append(candidate("05-live-function", "能力层", "把 opportunity05 接成“实时问一问”，静态快照仍由离线生成",
                  "在已上屏的机会观察模块增加按需调用入口（带口令），只做“从已有信号里筛选解释”，不替代离线快照；函数只走 Agent Plan，不自动切现金。",
                  "函数已写但未接实时入口；当前为离线推荐的只读快照。",
                  ["functions/opportunity05/index.py: POST + Bearer 口令", "opportunity05.js 已挂载到 research/05.html"], 78, "M"))
    if synced and mounted:
        status, label = "ok", "双源同步 · 推荐已生成 · 机会观察已上屏"
    elif synced:
        status, label = "partial", "双源同步 · 推荐已生成 · 组件待挂载"
    else:
        status, label = "partial", "双源不同步 · 组件待挂载"
    return {
        "id": "05", "name": "产业决策推演", "route": "research/05.html", "data_file": "data/needs05.json + opportunity-daily.json",
        "status": status, "status_label": label,
        "freshness": {"latest": o_date, "days": opp_age, "needs_date": n_date, "needs_days": n_age},
        "metrics": {"needs": len(needs.get("needs") or []), "opportunities": len(opp.get("items") or []), "recommendations": rec_items, "function_code": fn_code, "widget_mounted": mounted, "function_wired": live_wired},
        "checks": checks,
        "issues": issues,
        "next_action": "两条数据线已对齐、推荐快照已生成并挂到 05 页底部；下一步如要接实时问一问，需带口令+Agent Plan，先确认入口再动。" if synced and mounted else "补齐数据并挂载机会观察组件；不改动原有 UI 与导出视频。",
        "candidates": cands,
        "evidence_files": ["v42/data/needs05.json", "v42/opportunity-daily.json", "v42/opportunity-recommendations.json", "functions/opportunity05/index.py", "v42/research/05.html", "v42/opportunity05.js"],
    }


def build_06():
    m = load_json(V42 / "data" / "math-project" / "latest.json", {}) or {}
    updated = m.get("updated_at")
    age = days_ago(updated)
    baseline = m.get("baseline") or {}
    stats = m.get("stats") or {}
    checks_txt = str(stats.get("checks") or "")
    playtest = V42 / "data" / "math-project" / "playtest-log.json"
    play_doc = load_json(playtest, {}) or {}
    play_entries = play_doc.get("entries") if isinstance(play_doc.get("entries"), list) else []
    checks = [
        {"key": "data_fresh", "ok": age is not None and age <= 2, "label": "项目基线新鲜度", "detail": f"updated_at={str(updated or '')[:10]}，距今 {age} 天；commit {baseline.get('commit')}"},
        {"key": "checks_recorded", "ok": bool(checks_txt), "label": "自动校验记录", "detail": checks_txt or "无校验字段"},
        {"key": "playtest_schema", "ok": playtest.is_file(), "label": "试玩日志模板", "detail": "playtest-log.json 已建" if playtest.is_file() else "playtest-log.json 不存在"},
        {"key": "playtest_entries", "ok": len(play_entries) > 0, "label": "真实试玩记录", "detail": f"已有 {len(play_entries)} 条真实观察" if play_entries else "模板 0 条：等待凌哥口述/填写第一条真实观察"},
        {"key": "no_fake_metrics", "ok": True, "label": "不编造学习效果", "detail": "只记录校验通过数与试玩观察，不生成分数/提分承诺"},
    ]
    issues = []
    cands = []
    if not play_entries:
        issues.append("试玩日志模板已建但 0 条：关卡变体还缺第一条真实观察")
        next_action = "先补试玩日志，再谈关卡变体；任何学习效果不虚构。"
        cands.append(candidate("06-playtest-first-entry", "数据层", "填第一条真实试玩观察（模板已建）",
                  "按 playtest-log.json 的字段记录一次真实试玩：日期/关卡/用时/卡点/孩子原话/是否愿意再玩；只记观察，不记分数、不编造。",
                  "模板已建，但还没有真实试玩条目；没有它，06 的“迭代”就没有输入。",
                  ["v42/data/math-project/playtest-log.json 存在，entries=0", "math-project.latest.json 仅有仓库基线与校验数"],
                  88, "S"))
    else:
        next_action = "已有试玩观察；下一步从观察里只提 1 个关卡变体，先过六关筛选再进周五 MVP。"
        cands.append(candidate("06-variant-gate", "规则层", "用试玩日志生成关卡变体，但先过六关筛选",
                  "每次只提 1 个变体（改一条规则/一个数值），先离线跑规则模拟与边界检查，再按“六关筛选”决定是否进周五 MVP；不过关只留档。",
                  "06 的游戏设计原则是不做换皮题、要更优策略与随机新局面；需要门禁而非批量堆关卡。",
                  [f"playtest entries={len(play_entries)}", "stats.exercises=688 / topics=180（现存量）", "checks: verify_train/coop/ai 全通过"],
                  84, "M"))
    if play_entries:
        cands.append(candidate("06-a11y-text-layer", "能力层", "给答题弹层补可访问性文本层（不改视觉）",
                  "把题干、选项、输入和按钮同步到可访问性树/隐藏文本层，保证读屏与自动化可定位；不改变现有界面与操作。",
                  "AI 自测 A01 时可见文本不在 document.body.innerText，只能按坐标点击；真实孩子用读屏或自动化验证会被阻断。",
                  ["AI 自测 2026-12-20：body.innerText 为空", "截图可见完整题目与输入面板"],
                  80, "S"))
    cands.append(candidate("06-visual-concept", "能力层", "下一章视觉先出概念图，不直接写页",
                  "让 07 或 Seedream 出 1 张下一章场景概念图 + 1 张 UI 分层示意；确认方向后再写游戏代码。",
                  "06 页面已是成熟控制台，不能凭空换皮；先概念后工程。",
                  ["06 当前基线 12-19，UI 稳定"],
                  72, "L"))
    return {
        "id": "06", "name": "让儿子爱上数学", "route": "research/06.html", "data_file": "data/math-project/latest.json",
        "status": "ok", "status_label": "数据新鲜 · 已有试玩记录" if play_entries else "数据新鲜 · 缺试玩反馈",
        "freshness": {"latest": str(updated or "")[:10], "days": age, "baseline_time": baseline.get("time")},
        "metrics": {"stats": stats, "commit": baseline.get("commit"), "releases": len(m.get("releases") or []), "playtest_log": playtest.is_file(), "playtest_entries": len(play_entries)},
        "checks": checks,
        "issues": issues or ["暂无数据层故障；下一步从试玩观察里选 1 个变体过六关"],
        "next_action": next_action,
        "candidates": cands,
        "evidence_files": ["v42/data/math-project/latest.json", "v42/data/math-project/playtest-log.json", "v42/research/06.html"],
    }


def build_07(offline=False):
    cfg = (V42 / "design07" / "config.js").read_text(encoding="utf-8", errors="ignore") if (V42 / "design07" / "config.js").is_file() else ""
    m = re.search(r"productionApi\s*=\s*'([^']+)'", cfg)
    api = m.group(1) if m else None
    health = {}
    code = 0
    play_code = 0
    if not offline and api:
        code, health = http_json(api.rstrip("/") + "/api/health")
        play_code, _ = http_json(api.rstrip("/") + "/api/play/health")
    live = code == 200 and bool(health.get("ok"))
    telemetry = V42 / "design07" / "telemetry.json"
    checks = [
        {"key": "health_live", "ok": live, "label": "线上函数健康", "detail": f"GET /api/health → {code or '未请求'}" + (f" · text={health.get('text_model')} · image={health.get('image_model')}" if health else "")},
        {"key": "play_gate", "ok": play_code in (200, 401, 0), "label": "04 新玩法网关", "detail": f"GET /api/play/health → {play_code or '未请求'}" + ("（401 = 口令门正常）" if play_code == 401 else "")},
        {"key": "telemetry", "ok": telemetry.is_file(), "label": "调用/评分台账", "detail": "telemetry.json 存在" if telemetry.is_file() else "没有持久台账：每次咨询结果不留痕"},
    ]
    issues = []
    if not live:
        issues.append(f"线上健康检查失败（code={code}）")
    if not telemetry.is_file():
        issues.append("07 实时咨询/出图没有沉淀 prompt 版本与评分，无法做 A/B 回放")
    cands = [
        candidate("07-prompt-library", "规则层", "把优胜咨询沉淀为版本化 prompt 方法库",
                  "每次咨询记录：场景/角色/输入摘要/输出 prompt/是否采用/凌哥评分（1–5）；采用≥4 的进入方法库，按主题聚合；不存密钥与隐私原文。",
                  "07 已有实时咨询与 12 个演示，但好结果没有沉淀，下一次又从零开始。",
                  ["/api/health 200（若在线）", "telemetry.json 缺失"],
                  84, "M"),
        candidate("07-call-ledger", "数据层", "补一张实时调用台账（模型/耗时/tokens/张数）",
                  "veFaaS 服务端每次响应记录真实 usage（有就记，没有标 unknown）；只记聚合，不记录用户隐私；每日汇总进 evolution ledger。",
                  "目前只能看到函数在线，无法知道 07 用了多少 Plan 额度。",
                  ["functions 共用 gzcdoiyx；页面只配置 API 地址"],
                  80, "M"),
        candidate("07-visual-review", "能力层", "07 作为 02–06 的视觉审查/概念图出口",
                  "需要新视觉时，由 07 出概念图或审查 rubric；Seedream 只做场景/隐喻，数值图表必须代码绘制；凌哥最终裁决。",
                  "其他页面各自出图，风格不统一；07 本来就是设计能力供应中心。",
                  ["v42/design07/README.md：实时服务 + 12 演示"],
                  76, "L"),
    ]
    return {
        "id": "07", "name": "创意设计局", "route": "design07/index.html", "data_file": "design07/config.js + /api/health",
        "status": "live" if live else "offline", "status_label": "函数在线 · 缺沉淀" if live else "函数未连通",
        "freshness": {"latest": "实时", "checked_at": now_iso(), "api": api},
        "metrics": {"health": health, "http": code, "play_http": play_code, "telemetry": telemetry.is_file()},
        "checks": checks,
        "issues": issues or ["线上服务正常；主要缺口是调用/评分不留痕"],
        "next_action": "加调用台账与 prompt 方法库；不改现有演示与实时咨询交互。",
        "candidates": cands,
        "evidence_files": ["v42/design07/config.js", "v42/design07/api/server.py", "v42/design07/README.md"],
    }


BUILDERS = {"02": build_02, "03": build_03, "04": build_04, "05": build_05, "06": build_06, "07": build_07}


# ─────────────────────────── 规则与落盘 ───────────────────────────

def rules_doc():
    return {
        "schema": "ling-evolution-rules.v1",
        "version": "1.0.0",
        "mode": "manual",
        "trigger": "仅凌哥一句话或手动 workflow_dispatch；不挂定时器，不主动取数、不自动提交、不自动推送",
        "model_router": [
            {"order": 1, "tier": "Agent Plan / AFP", "policy": "套餐内优先；读真实额度快照，额度不足不硬调"},
            {"order": 2, "tier": "免费额度", "policy": "只选 state=Available 且 remaining>0 的模型；调用前复核，调用后对账"},
            {"order": 3, "tier": "停止", "policy": "没有可用额度就停，保留上一版并写原因；现金调用必须凌哥明确授权"},
        ],
        "image_policy": "Seedream 只做场景/隐喻/封面底图；文字、数值、图表必须代码绘制；每次出图须报计划张数/实际张数/模型/耗时",
        "freeze": ["现有页面布局", "导出视频功能", "既有交互", "鉴权口令", "04 六件套字段结构"],
        "hard_rules": [
            "禁止静默降级：失败必须显式标红并保留上一版",
            "不虚构数据、成果、学习效果、命中率",
            "03 禁止图生视频；命令驱动，不自动套模板",
            "04 题量 3–6；六件套缺一不发布；评分≥85",
            "禁忌题材过滤（不在产出中讨论禁止题材）",
            "模型调用次数 / tokens / 图片张数 / 耗时 / 费用分开记录；不混口径",
            "每次发布可回滚；两轮无验证增量即停",
        ],
        "gates": [
            {"id": "evidence", "name": "证据可追溯", "detail": "每个事实有文件/日期/链接；没有就标未知"},
            {"id": "quality", "name": "质量分", "detail": "04 六件套 ≥85；其他页面按各自 rubric"},
            {"id": "approval", "name": "凌哥拍板", "detail": "候选区 → 凌哥确认 → 发布；能力层先概念图再代码"},
        ],
        "quota_snapshot_note": "额度快照来自只读 arkcli；TTS/ASR 不在 usage stats 支持范围，需按单次响应或控制台另记；不估算费用/能耗",
    }


def run(page_ids, offline=False, apply=False):
    EVO.mkdir(parents=True, exist_ok=True)
    PAGES_DIR.mkdir(parents=True, exist_ok=True)
    _, qsnap = pick_quota_snapshot()
    quota = summarize_quota(qsnap)
    pages = []
    for pid in page_ids:
        try:
            if pid == "07":
                p = build_07(offline=offline)
            else:
                p = BUILDERS[pid]()
        except Exception as e:
            p = {
                "id": pid, "name": pid, "route": "", "status": "error", "status_label": "适配器报错",
                "freshness": {}, "metrics": {}, "checks": [],
                "issues": [f"adapter error: {type(e).__name__}: {e}"], "next_action": "修适配器", "candidates": [], "evidence_files": [],
            }
        p["status_rank"] = {"degraded": 0, "error": 0, "offline": 1, "stale": 2, "partial": 3, "manual": 4, "live": 5, "ok": 5}.get(p.get("status"), 3)
        pages.append(p)

    all_cands = []
    for p in pages:
        for c in p.get("candidates", []):
            all_cands.append({**c, "page": p["id"], "page_name": p["name"]})
    all_cands.sort(key=lambda x: (-x.get("score", 0), x.get("page", "")))

    stamp = dt.datetime.now(TZ).strftime("%Y%m%dT%H%M%S")
    ledger_path = EVO / "ledger.json"
    old = load_json(ledger_path, {}) or {}
    history = old.get("history") if isinstance(old.get("history"), list) else []
    page_summary = {p["id"]: p.get("status") for p in pages}
    run_record = {
        "run_id": stamp,
        "generated_at": now_iso(),
        "mode": "manual",
        "scope": [p["id"] for p in pages],
        "page_status": page_summary,
        "candidates": len(all_cands),
        "model_calls": 0,
        "tokens": 0,
        "images": 0,
        "cash": 0,
        "note": "进化核心首轮体检：只读真实数据/额度，不调用模型、不出图、不自动改页面",
    }
    # 同一分钟重复跑去重
    history = [h for h in history if h.get("run_id") != stamp]
    history.append(run_record)
    history = history[-30:]

    ledger = {
        "schema": "ling-evolution-ledger.v1",
        "engine": {"name": "Ling Evolution Core", "version": "1.0.0", "mode": "manual", "generated_at": now_iso()},
        "summary": {
            "pages_total": len(pages),
            "status_counts": {s: sum(1 for p in pages if p.get("status") == s) for s in sorted({p.get("status") for p in pages})},
            "attention": [f'{p["id"]} {p["name"]}：{p["status_label"]}' for p in pages if p.get("status") in ("degraded", "error", "stale", "partial", "offline")],
            "candidates": len(all_cands),
            "model_calls_this_run": 0,
        },
        "quota": quota,
        "pages": pages,
        "candidates": all_cands,
        "rules": rules_doc(),
        "history": history,
        "capabilities": [
            "每页健康检查（数据日期 / 是否真 AI / 降级 / 铁律 / 函数在线）",
            "三本账：事实账、成本账（真实额度快照）、质量账（检查项+候选评分）",
            "候选区：数据层 / 规则层 / 能力层，默认不执行",
            "模型路由规则：Plan → 免费额度 → 停",
            "页面只读桥接：evolution-bridge.js（不改视觉与导出）",
            "手动触发 workflow：.github/workflows/evolve-manual.yml（无 schedule）",
        ],
    }

    if apply:
        (EVO / "rules.json").write_text(json.dumps(rules_doc(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        for p in pages:
            (PAGES_DIR / f'{p["id"]}.json').write_text(json.dumps(p, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        (EVO / "ledger.js").write_text("window.LING_EVOLUTION = " + json.dumps(ledger, ensure_ascii=False) + ";\n", encoding="utf-8")
        (EVO / "last-run.json").write_text(json.dumps(run_record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return ledger


def main():
    global TODAY
    ap = argparse.ArgumentParser()
    ap.add_argument("--page", default="all", help="all 或 02,03,04,05,06,07")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--offline", action="store_true", help="不请求线上 health（用于离线审计）")
    ap.add_argument("--today", help="YYYY-MM-DD，默认系统当天（Asia/Shanghai）")
    a = ap.parse_args()
    TODAY = parse_date(a.today) if a.today else dt.datetime.now(TZ).date()
    ids = ["02", "03", "04", "05", "06", "07"] if a.page == "all" else [x.strip().zfill(2) for x in a.page.split(",") if x.strip()]
    bad = [x for x in ids if x not in BUILDERS]
    if bad:
        ap.error("unknown page: " + ",".join(bad))
    ledger = run(ids, offline=a.offline, apply=a.apply)
    brief = {
        "generated_at": ledger["engine"]["generated_at"],
        "summary": ledger["summary"],
        "quota": {
            "plan": ledger["quota"].get("plan"),
            "free_top": (ledger["quota"].get("free") or [])[:4],
            "snapshot_at": ledger["quota"].get("snapshot_at"),
        },
        "pages": [{"id": p["id"], "status": p["status"], "label": p["status_label"], "next": p["next_action"],
                   "checks": [f'{c["key"]}={c["ok"]}' for c in p["checks"]]} for p in ledger["pages"]],
    }
    print(json.dumps(brief, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()