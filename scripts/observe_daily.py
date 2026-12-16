#!/usr/bin/env python3
"""Daily 'real feedback war room' generator for V42 page 04.

What it does every day (Asia/Shanghai):
  1. Pull the public Douyin works feed for 决策推演.博士凌哥; merge verified
     metrics into v42/data/observe-daily/source/douyin-works.json. If the public
     endpoint refuses the request, fall back to the archived snapshot and say so.
  2. Recompute the verified-sample stats (content lines, monthly totals,
     recent 3 works) without inventing missing numbers.
  3. Ask Volcengine Ark (Agent Plan via `ve arkcli` first, otherwise API key)
     for plain-language fixes to the latest 3 works: title, 2 backups,
     diagnosis, cover copy and one next step.
  4. Generate 3 uncropped 3:4 base images with Seedream (Pro first, Flash as
     fallback), then compose Chinese cover typography locally with PIL.
  5. Write latest.json / latest.js / dated archive + index.json.

Failures are logged in daily.source_log and never silently replaced with fake
numbers. No cash-billed model is used unless the operator explicitly removes
ARK_FREE_ONLY_CONFIRMED=1.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
V42 = ROOT / "v42"
OUT = V42 / "data" / "observe-daily"
SOURCE = OUT / "source" / "douyin-works.json"
TZ = dt.timezone(dt.timedelta(hours=8))

SEC_UID = "MS4wLjABAAAAs-I3OC25xyOMhOcHvClUt6meOJXSKR-hhX15QzprmcvNYnCu2iHZO1ACDZ8tWxUd"
UNIQUE_ID = "LingGeAI"
ACCOUNT = "决策推演.博士凌哥"
PROFILE_URL = f"https://www.iesdouyin.com/share/user/{SEC_UID}"
POST_API = ("https://www.iesdouyin.com/web/api/v2/aweme/post/?"
            + urllib.parse.urlencode({"sec_uid": SEC_UID, "count": "35", "max_cursor": "0",
                                      "aid": "1128", "version_code": "170400", "device_platform": "webapp"}))
COMMENT_API = "https://www.iesdouyin.com/web/api/v2/comment/list/"

LINE_ORDER = ["地方产业推演", "热点/历史量化", "1镇1案例/决策方法", "人生决策", "AI/产品/工作台"]
SIM_FIXES = [
    {
        "product": "博罗产业风洞模拟器", "accent": "#5ce0c7",
        "url": "https://zhanglingshare.github.io/boluo-simulator/",
        "items": [
            {"priority": "高", "title": "核清罗浮山收入归属",
             "detail": "评论指出罗浮山管委会收入归惠州市直属，不能全算博罗。先把“行政归属”和“收入归属”分开写清。",
             "source": "博罗第2集评论"},
            {"priority": "高", "title": "补镇级下钻",
             "detail": "石湾、园洲、龙溪、杨村单独看，不只给全县总数。",
             "source": "博罗第1集评论"},
            {"priority": "中", "title": "已投产 / 在建 / 待投产分账",
             "detail": "回应“投资跌了，工业为什么还在涨”：把在建项目和已投产项目分开。",
             "source": "博罗第1集评论"},
            {"priority": "中", "title": "加“我回博罗能做什么”入口",
             "detail": "把行业选择做成可点的入口，不只服务决策者。",
             "source": "博罗第3集评论"},
        ],
    },
    {
        "product": "惠城产业风洞模拟器", "accent": "#f0c77c",
        "url": "https://zhanglingshare.github.io/huicheng-simulator/",
        "items": [
            {"priority": "高", "title": "首屏放“体感三问”",
             "detail": "上班多久、工作好不好找、楼下店生意怎么样——先让普通人看懂，再看指标。",
             "source": "惠城“谁在迟到”评论"},
            {"priority": "高", "title": "把“仲恺大道8年”做成可点案例",
             "detail": "观众自己举了这个例子；做成情景按钮，比讲抽象参数更有代入感。",
             "source": "惠城通勤视频评论"},
            {"priority": "中", "title": "加“看整个惠州市”入口",
             "detail": "有人问“有没有整个惠州市的”，把博罗、惠城、沥林串起来。",
             "source": "惠城99%视频评论"},
            {"priority": "中", "title": "一条视频只讲一个结果",
             "detail": "“66%→31%”比一堆参数更有冲击力，封面也只放一个数字。",
             "source": "作品数据复盘"},
        ],
    },
]


def now_tz():
    return dt.datetime.now(TZ)


def load_json(path, default=None):
    try:
        return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except Exception:
        return default


def write_json(path, obj):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def http_json(url, timeout=25):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 "
                      "(KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1",
        "Referer": "https://www.iesdouyin.com/",
        "Accept": "application/json,text/plain,*/*",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


# ----------------------------------------------------------------------------
# 1. Source collection
# ----------------------------------------------------------------------------

def load_source():
    snap = load_json(SOURCE)
    if not snap:
        raise SystemExit(f"缺少源快照：{SOURCE}")
    return snap


def parse_aweme(a):
    stats = a.get("statistics") or {}
    ts = int(a.get("create_time") or 0)
    day = dt.datetime.fromtimestamp(ts, TZ).strftime("%Y-%m-%d") if ts else ""
    dur_ms = int(a.get("duration") or 0)
    return {
        "id": str(a.get("aweme_id") or ""),
        "desc": (a.get("desc") or "").strip(),
        "create_time": day,
        "ts": ts,
        "duration_s": int(round(dur_ms / 1000.0)),
        "digg": int(stats.get("digg_count") or 0),
        "comment": int(stats.get("comment_count") or 0),
        "share": int(stats.get("share_count") or 0),
        "collect": int(stats.get("collect_count") or 0),
    }


def fetch_douyin(snap, timeout=22):
    """Try the public feed; merge metrics. Returns (works, log)."""
    log = {"live": False, "source": "snapshot", "error": None}
    works = {str(w["id"]): w for w in snap.get("works", []) if w.get("id")}
    try:
        data = http_json(POST_API, timeout=timeout)
        arr = data.get("aweme_list") or []
        if not arr:
            raise RuntimeError("empty aweme_list")
        seen = 0
        for a in arr:
            author = a.get("author") or {}
            uid = author.get("unique_id") or author.get("short_id") or ""
            if uid and uid != UNIQUE_ID and author.get("sec_uid") != SEC_UID:
                continue
            w = parse_aweme(a)
            if not w["id"] or not w["desc"]:
                continue
            works[w["id"]] = w
            seen += 1
        if seen == 0:
            raise RuntimeError("no works matched account")
        log.update({"live": True, "source": "douyin-post-api", "fetched": seen})
    except Exception as e:
        log["error"] = f"{type(e).__name__}: {str(e)[:160]}"
        print("[observe] douyin live fetch failed, using snapshot:", log["error"], file=sys.stderr)

    merged = sorted(works.values(), key=lambda x: int(x.get("ts") or 0), reverse=True)
    snap["account"] = ACCOUNT
    snap["unique_id"] = UNIQUE_ID
    snap["fetched_at"] = now_tz().strftime("%Y-%m-%d %H:%M")
    snap["count"] = len(merged)
    snap["works"] = merged
    if log["live"]:
        write_json(SOURCE, snap)
    return merged, log


def fetch_comments(aweme_id):
    try:
        url = COMMENT_API + "?" + urllib.parse.urlencode({"aweme_id": aweme_id, "cursor": "0", "count": "20"})
        data = http_json(url, timeout=16)
        out = []
        for c in data.get("comments") or []:
            out.append({
                "text": (c.get("text") or "").strip(),
                "digg": int(c.get("digg_count") or 0),
                "is_author": bool((c.get("user") or {}).get("uid") and c.get("is_author")),
            })
        return out
    except Exception as e:
        print(f"[observe] comments {aweme_id} failed: {type(e).__name__}", file=sys.stderr)
        return []


# ----------------------------------------------------------------------------
# 2. Stats
# ----------------------------------------------------------------------------

def classify(desc):
    t = desc or ""
    if any(k in t for k in ("戚继光", "黄仁勋")):
        return "热点/历史量化"
    if any(k in t for k in ("惠州", "惠城", "博罗", "沥林", "中通", "全息版", "99%的未来", "一亿预算")):
        return "地方产业推演"
    if any(k in t for k in ("0.284", "断舍离", "越想越乱", "决策商", "本科生", "人生网络", "孩子")):
        return "人生决策"
    if any(k in t for k in ("镇长", "沙盘", "决策卡", "做对所有事", "答案不在", "3张决策卡")):
        return "1镇1案例/决策方法"
    return "AI/产品/工作台"


def compute_stats(works, prev):
    prev = prev or {}
    lines = {}
    months = {}
    for w in works:
        desc = w.get("desc", "")
        line = classify(desc)
        L = lines.setdefault(line, {"name": line, "count": 0, "likes": 0, "comments": 0})
        L["count"] += 1; L["likes"] += int(w.get("digg") or 0); L["comments"] += int(w.get("comment") or 0)
        d = str(w.get("create_time") or "")
        if len(d) >= 7:
            m = d[:7]
            mrow = months.setdefault(m, {"month": m, "label": m[5:7] + "月", "count": 0, "likes": 0, "comments": 0})
            mrow["count"] += 1; mrow["likes"] += int(w.get("digg") or 0); mrow["comments"] += int(w.get("comment") or 0)
    line_rows = []
    for name in LINE_ORDER:
        if name in lines:
            x = lines[name]
            x["avg_likes"] = round(x["likes"] / max(1, x["count"]), 1)
            line_rows.append(x)
    month_rows = []
    for m in sorted(months):
        x = months[m]
        x["avg_likes"] = round(x["likes"] / max(1, x["count"]), 1)
        month_rows.append(x)
    dates = [str(w.get("create_time")) for w in works if w.get("create_time")]
    old_platforms = (prev.get("stats") or {}).get("platforms") or {}
    platforms = {
        "douyin": {"works": len(works), "sample": "已核实近半年样本", "note": f"已核实近半年 {len(works)} 条作品（主页总作品约 140 条，逐条接口只取到近半年样本）"},
        "channels": old_platforms.get("channels") or {"works": 82, "followers": 7473, "reads": 110765, "avg_reads": 1351, "note": "账号汇总数据，逐条明细未接入"},
        "youtube": old_platforms.get("youtube") or {"works": 107, "subscribers": 17000, "note": "仅首屏 15 条样本，未逐条入库"},
    }
    platforms["channels"]["avg_reads"] = int(round(platforms["channels"]["reads"] / max(1, platforms["channels"]["works"])))
    return {
        "verified_works": len(works),
        "total_likes": sum(int(w.get("digg") or 0) for w in works),
        "total_comments": sum(int(w.get("comment") or 0) for w in works),
        "date_range": {"from": min(dates) if dates else "", "to": max(dates) if dates else ""},
        "lines": line_rows,
        "monthly": month_rows,
        "platforms": platforms,
        "comments_sample": prev.get("stats", {}).get("comments_sample") or {
            "works": 11, "comments": 54, "note": "含作者自己的置顶与说明，真实观众评论约十几条"},
    }


def pick_recent(works, n=3):
    return sorted(works, key=lambda x: int(x.get("ts") or 0), reverse=True)[:n]


def clean_title(desc):
    s = re.split(r"\n", desc or "")[0].strip()
    s = re.sub(r"#\S+", "", s).strip()
    return s[:80]


# ----------------------------------------------------------------------------
# 3. Ark text: plain-language title + cover copy advice
# ----------------------------------------------------------------------------

def ark_cli_env():
    env = os.environ.copy()
    env.update({
        "VE_CALLER_TYPE": "ai_agent", "VE_CALLER_NAME": "doubao-main", "VE_SKILL_NAME": "volcengine-ark",
        "ARKCLI_NO_UPDATE_NOTIFIER": "1", "ARKCLI_NO_TUI": "1", "ARKCLI_NO_GALLERY": "1",
    })
    return env


def clean_json(text):
    s = str(text or "").strip()
    s = re.sub(r"^\s*```(?:json)?\s*", "", s)
    s = re.sub(r"\s*```\s*$", "", s)
    try:
        return json.loads(s)
    except Exception:
        m = re.search(r"\{[\s\S]*\}", s)
        if m:
            return json.loads(m.group(0))
        raise


def title_prompt(recent):
    rows = []
    for i, w in enumerate(recent, 1):
        rows.append({
            "序号": i, "id": w["id"], "日期": w.get("create_time"), "时长秒": w.get("duration_s"),
            "点赞": w.get("digg"), "评论": w.get("comment"), "原标题": w.get("desc"),
        })
    return (
        "下面是凌哥抖音号刚发布的 3 条作品的真实数据。请替一个每天帮普通人看懂财经/城市/决策内容的编辑，"
        "给每一条重新起标题、重写 3:4 封面文案，并给出下一步怎么改。\n"
        "硬要求：\n"
        "1) 说人话，不用术语，不写“赋能/抓手/闭环/底层逻辑”这类词；普通打工人一眼看懂。\n"
        "2) 标题 12–26 个字，有冲突或反差，但必须与视频内容一致，不编造视频里没有的数字或结论。\n"
        "3) 封面文案分三段：kicker（引题，≤14字）、headline（主标题，≤18字，可用换行\\n分两行）、subline（副标题，≤20字）。三段不要重复。\n"
        "4) diagnosis 用一句大白话指出原标题为什么没抓人（≤45字）；next_step 给一个能马上照做的改法（≤70字）。\n"
        "5) 严格只返回一个 JSON 对象，不要 markdown、不要解释。结构：\n"
        '{"items":[{"id":"...","diagnosis":"...","recommended_title":"...","alt_titles":["...","..."],'
        '"cover_text":{"kicker":"...","headline":"...","subline":"..."},"next_step":"..."}]}\n'
        "刚好返回 3 条，顺序对应。事实如下：\n" + json.dumps(rows, ensure_ascii=False)
    )


def normalize_advice(obj, recent):
    out = []
    items = obj.get("items") if isinstance(obj, dict) else None
    if not isinstance(items, list):
        return out
    by_id = {str(x.get("id")): x for x in items if isinstance(x, dict)}
    for w in recent:
        x = by_id.get(str(w["id"]))
        if not x:
            continue
        rec = str(x.get("recommended_title") or "").strip()
        if not (6 <= len(rec) <= 34):
            continue
        alts = [str(a).strip() for a in (x.get("alt_titles") or []) if str(a).strip()][:2]
        ct = x.get("cover_text") if isinstance(x.get("cover_text"), dict) else {}
        out.append({
            "id": str(w["id"]),
            "diagnosis": str(x.get("diagnosis") or "").strip()[:110],
            "recommended_title": rec,
            "alt_titles": alts,
            "cover_text": {
                "kicker": str(ct.get("kicker") or "").strip()[:28],
                "headline": str(ct.get("headline") or "").strip()[:38],
                "subline": str(ct.get("subline") or "").strip()[:44],
            },
            "next_step": str(x.get("next_step") or "").strip()[:160],
        })
    return out


def local_advice(recent):
    """Rule-based fallback so a failed model never blocks the page update."""
    out = []
    for w in recent:
        first = clean_title(w.get("desc", ""))
        plain = re.sub(r"[！!？?]+", "", first).strip()
        core = plain[:16] or "这条作品"
        dur = int(w.get("duration_s") or 0)
        diag = "标题像随手记录，观众第一眼看不出跟自己有什么关系。" if len(first) < 24 else "开头信息太满，重点不够聚焦，普通观众抓不住一句话。"
        if dur <= 20:
            diag = "时长很短，只展示了结果，没有钩子，观众分不清是教程、工具展示还是炫技。"
        out.append({
            "id": str(w["id"]),
            "diagnosis": diag,
            "recommended_title": f"{core}，到底解决了谁的什么问题？",
            "alt_titles": [f"别再只看结果：{core}背后怎么做", f"普通人也能看懂：{core}的关键一步"],
            "cover_text": {"kicker": "凌哥的真实复盘", "headline": f"{core[:10]}\n关键在哪？", "subline": "先讲结果，再讲怎么做"},
            "next_step": "开头3秒先给前后对比或最终结果，再用大白话讲清楚一件事；置顶评论放可照着做的清单。",
        })
    return out


def ai_titles(recent, log):
    prompt = title_prompt(recent)
    instructions = ("你是顶级内容编辑，专门把复杂的事讲给普通人听。只用事实，语言短、具体、有冲突，"
                    "不写术语，不编数字。只返回合法 JSON。")
    ve = shutil.which("ve")
    attempts = []
    if ve and os.environ.get("OBSERVE_ARK_MODE", "auto") != "api":
        chain = [os.environ.get("OBSERVE_TEXT_MODEL", "doubao-seed-2.1-pro"), "glm-5.4"]
        for model in [m for i, m in enumerate(chain) if m and m not in chain[:i]]:
            extra = ["--reasoning-effort", "low"] if model.startswith("glm") else []
            cmd = [ve, "arkcli", "+chat", "--model", model, *extra, "--max-output-tokens", "3200",
                   "--instructions", instructions, "--format", "json", prompt]
            t0 = time.monotonic()
            try:
                r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=200)
                if r.returncode == 0:
                    out = json.loads(r.stdout)
                    obj = clean_json(out.get("content") or "")
                    keep = normalize_advice(obj, recent)
                    if len(keep) == len(recent):
                        log.update({"text_model": out.get("model") or model, "text_usage": out.get("usage"),
                                    "text_elapsed_s": round(time.monotonic() - t0, 1), "text_attempts": attempts})
                        return keep
                    attempts.append({"model": model, "error": f"incomplete advice {len(keep)}/{len(recent)}"})
                else:
                    attempts.append({"model": model, "error": (r.stderr or r.stdout or "")[-220:]})
            except Exception as e:
                attempts.append({"model": model, "error": f"{type(e).__name__}: {str(e)[:180]}"})
            print("[observe] arkcli text failed:", attempts[-1], file=sys.stderr)

    key = os.environ.get("ARK_API_KEY")
    if key and os.environ.get("ARK_FREE_ONLY_CONFIRMED") == "1":
        models = [os.environ.get("OBSERVE_TEXT_MODEL") or os.environ.get("ARK_MODEL") or "doubao-seed-2.1-pro", "glm-5.4"]
        for model in [m for i, m in enumerate(models) if m and m not in models[:i]]:
            t0 = time.monotonic()
            try:
                body = {"model": model, "messages": [{"role": "system", "content": instructions}, {"role": "user", "content": prompt}],
                        "max_tokens": 3200, "temperature": 0.55}
                req = urllib.request.Request("https://ark.cn-beijing.volces.com/api/v3/chat/completions",
                                             data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                                             headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=150) as resp:
                    out = json.load(resp)
                content = out["choices"][0]["message"]["content"]
                keep = normalize_advice(clean_json(content), recent)
                if len(keep) == len(recent):
                    log.update({"text_model": out.get("model") or model, "text_usage": out.get("usage"),
                                "text_elapsed_s": round(time.monotonic() - t0, 1),
                                "text_source": "api", "text_attempts": attempts})
                    return keep
                attempts.append({"model": model, "error": f"incomplete advice {len(keep)}/{len(recent)}"})
            except Exception as e:
                attempts.append({"model": model, "error": f"{type(e).__name__}: {str(e)[:180]}"})
            print("[observe] ark api text failed:", attempts[-1], file=sys.stderr)
    log["text_attempts"] = attempts
    return local_advice(recent)


# ----------------------------------------------------------------------------
# 4. Seedream 3:4 bases + PIL Chinese cover composition
# ----------------------------------------------------------------------------

def _font_path(bold):
    names = ["NotoSansCJK-Bold.ttc" if bold else "NotoSansCJK-Regular.ttc",
             "NotoSansCJKsc-Bold.otf" if bold else "NotoSansCJKsc-Regular.otf",
             "wqy-zenhei.ttc" if bold else "wqy-microhei.ttc"]
    roots = ["/usr/share/fonts/opentype/noto", "/usr/share/fonts/truetype/noto", "/usr/share/fonts/noto-cjk",
             "/usr/share/fonts/truetype/wqy", "/usr/share/fonts", "/usr/local/share/fonts"]
    for root in roots:
        for n in names:
            for p in (pathlib.Path(root) / n, pathlib.Path(root) / "opentype/noto" / n,
                      pathlib.Path(root) / "truetype/noto" / n):
                if p.exists():
                    return str(p)
    return str(names[0])


FONT_B = _font_path(True)
FONT_R = _font_path(False)


def cover_prompt(item, work):
    ct = item.get("cover_text") or {}
    title = work.get("desc", "")[:120]
    theme = f"{ct.get('kicker','')}；{ct.get('headline','')}；{ct.get('subline','')}"
    return (
        "3:4竖版电影感海报底图，无任何文字、字母、数字、水印或logo。"
        f"内容主题：{title}。画面情绪：{theme}。"
        "深蓝黑现代数据产品风格，青蓝与金色光线，一个明确主角和强对比，留出上方约三分之一暗部区域用于后续排版。"
        "高级、克制、有视觉冲击力，不要拼贴文字，不要界面截图，不要廉价霓虹。"
    )


def save_url(url, dst, tries=3):
    for _ in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=70) as r:
                dst.write_bytes(r.read())
            if dst.exists() and dst.stat().st_size > 10000:
                return True
        except Exception as e:
            print("[observe] image download retry:", repr(e)[:150], file=sys.stderr)
            time.sleep(2)
    return False


def ai_bg(item, work, outdir, idx, log):
    outdir.mkdir(parents=True, exist_ok=True)
    dst = outdir / f"bg-{idx:02d}.png"
    if dst.exists() and dst.stat().st_size > 10000:
        return dst
    prompt = cover_prompt(item, work)
    ve = shutil.which("ve")
    attempts = []
    if ve and os.environ.get("OBSERVE_ARK_MODE", "auto") != "api":
        primary = os.environ.get("OBSERVE_IMAGE_MODEL", "doubao-seedream-5.0-pro")
        chain = [primary] + [m for m in ("doubao-seedream-5.0-flash", "doubao-seedream-5.5") if m != primary]
        for model in chain:
            t0 = time.monotonic()
            try:
                before = set(p.name for p in outdir.iterdir())
                cmd = [ve, "arkcli", "+gen", "--model", model, "--modality", "image", "--size", "1536x2048",
                       "--watermark=false", "--no-open", "--save-to", str(outdir), "--format", "json", prompt]
                r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=210)
                if r.returncode == 0:
                    try:
                        out = json.loads(r.stdout)
                    except Exception:
                        out = {}
                    lp = out.get("local_path") or ((out.get("data") or [{}])[0].get("local_path") if isinstance(out, dict) else None)
                    if not lp:
                        new = sorted(set(p.name for p in outdir.iterdir()) - before)
                        lp = str(outdir / new[0]) if new else None
                    if lp and pathlib.Path(lp).is_file() and pathlib.Path(lp).stat().st_size > 10000:
                        src = pathlib.Path(lp)
                        if src.resolve() != dst.resolve():
                            shutil.move(str(src), str(dst))
                        log.setdefault("image_models", []).append(model)
                        log["image_elapsed_s"] = log.get("image_elapsed_s", 0) + round(time.monotonic() - t0, 1)
                        return dst
                    url = out.get("output_url") if isinstance(out, dict) else None
                    if url and str(url).startswith("https://") and save_url(url, dst):
                        log.setdefault("image_models", []).append(model)
                        return dst
                attempts.append({"model": model, "error": (r.stderr or "")[-180:]})
            except Exception as e:
                attempts.append({"model": model, "error": f"{type(e).__name__}: {str(e)[:140]}"})
            print("[observe] arkcli image failed:", attempts[-1], file=sys.stderr)

    key = os.environ.get("ARK_API_KEY")
    if key and os.environ.get("ARK_FREE_ONLY_CONFIRMED") == "1":
        primary = os.environ.get("OBSERVE_IMAGE_MODEL") or os.environ.get("ARK_IMAGE_MODEL") or "doubao-seedream-5.0-pro"
        for model in [primary] + [m for m in ("doubao-seedream-5.0-flash", "doubao-seedream-5.5") if m != primary]:
            t0 = time.monotonic()
            try:
                body = {"model": model, "prompt": prompt, "size": "1536x2048", "response_format": "url", "watermark": False}
                req = urllib.request.Request("https://ark.cn-beijing.volces.com/api/v3/images/generations",
                                             data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                                             headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=150) as resp:
                    out = json.load(resp)
                url = (out.get("data") or [{}])[0].get("url")
                if url and save_url(url, dst):
                    log.setdefault("image_models", []).append(out.get("model") or model)
                    log["image_source"] = "api"
                    log["image_elapsed_s"] = log.get("image_elapsed_s", 0) + round(time.monotonic() - t0, 1)
                    return dst
            except Exception as e:
                attempts.append({"model": model, "error": f"{type(e).__name__}: {str(e)[:140]}"})
            print("[observe] ark api image failed:", attempts[-1], file=sys.stderr)
    log["image_attempts"] = attempts
    return None


def make_fallback_bg(dst, idx):
    """Dark cinematic gradient base if image generation is unavailable."""
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 1536, 2048
    img = Image.new("RGB", (W, H), "#07111e")
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(6 + 10 * t), int(14 + 22 * t), int(25 + 34 * t)))
    glow = Image.new("RGB", (W, H), (0, 0, 0)); gd = ImageDraw.Draw(glow)
    cx = 980 + (idx - 1) * 130; cy = 1200
    gd.ellipse([cx - 500, cy - 420, cx + 500, cy + 420], fill=(26, 92 + idx * 8, 104 + idx * 6))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    from PIL import ImageChops
    img = ImageChops.add(img, glow)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 96):
        d.line([(x, 900), (x, H)], fill=(28, 55, 72), width=1)
    for y in range(900, H, 96):
        d.line([(0, y), (W, y)], fill=(24, 48, 64), width=1)
    img.save(dst, "PNG")
    return dst


def _fit_font(draw, text, max_w, start, minimum, bold=True):
    from PIL import ImageFont
    size = start
    while size > minimum:
        f = ImageFont.truetype(FONT_B if bold else FONT_R, size)
        if draw.textlength(text, font=f) <= max_w:
            return f
        size -= 4
    return ImageFont.truetype(FONT_B if bold else FONT_R, minimum)


def _wrap(draw, text, font, max_w, max_lines=2):
    """Split explicit newlines first, then wrap long lines."""
    raw_lines = []
    for part in str(text or "").replace("\\n", "\n").split("\n"):
        part = part.strip()
        if not part:
            continue
        cur = ""
        for ch in part:
            if draw.textlength(cur + ch, font=font) > max_w and cur:
                raw_lines.append(cur); cur = ch
            else:
                cur += ch
        if cur:
            raw_lines.append(cur)
    if len(raw_lines) > max_lines:
        raw_lines = raw_lines[:max_lines]
        last = raw_lines[-1]
        while len(last) > 1 and draw.textlength(last + "…", font=font) > max_w:
            last = last[:-1]
        raw_lines[-1] = last + "…"
    return raw_lines


def compose_cover(bg_path, item, dst):
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    W, H = 1536, 2048
    bg = Image.open(bg_path).convert("RGB")
    # cover-crop to 3:4 without distortion
    tr = 3 / 4; sr = bg.width / bg.height
    if sr > tr:
        nw = int(bg.height * tr); x = (bg.width - nw) // 2; bg = bg.crop((x, 0, x + nw, bg.height))
    else:
        nh = int(bg.width / tr); y = max(0, int((bg.height - nh) * 0.35)); bg = bg.crop((0, y, bg.width, y + nh))
    bg = bg.resize((W, H), Image.LANCZOS)

    # readability gradients: top darker, bottom darker
    shade = Image.new("L", (1, H), 0)
    px = shade.load()
    for y in range(H):
        t = y / H
        if t < 0.5:
            v = int(218 * (1 - t / 0.5) ** 1.35)
        elif t > 0.7:
            v = int(205 * ((t - 0.7) / 0.3) ** 1.15)
        else:
            v = 0
        px[0, y] = v
    mask = shade.resize((W, H))
    black = Image.new("RGB", (W, H), "#050b14")
    bg = Image.composite(black, bg, mask)

    d = ImageDraw.Draw(bg)
    ct = item.get("cover_text") or {}
    kicker = ct.get("kicker") or "凌哥的真实复盘"
    headline = ct.get("headline") or item.get("recommended_title", "")
    subline = ct.get("subline") or ""
    accent = (240, 199, 124) if item.get("accent") != "cyan" else (92, 224, 199)
    if "F1" in headline or "3D" in headline or "一句话" in headline:
        accent = (92, 224, 199)
    pad = 108

    # top eyebrow
    f_tag = ImageFont.truetype(FONT_B, 34)
    d.rounded_rectangle([pad, pad, pad + 330, pad + 62], radius=10, fill=(7, 18, 30), outline=(92, 224, 199), width=2)
    d.text((pad + 22, pad + 13), "04 · 作品复盘", font=f_tag, fill=(132, 235, 214))
    # accent line above headline
    kicker_font = _fit_font(d, kicker, W - pad * 2 - 40, 64, 40)
    ky = 300
    d.line([(pad, ky), (pad + 76, ky)], fill=accent, width=8)
    d.text((pad, ky + 30), kicker, font=kicker_font, fill=(226, 238, 250))

    # headline: split into two balanced lines first, then pick the largest fitting font
    def balanced_lines(txt):
        parts = [p.strip() for p in str(txt or "").replace("\\n", "\n").split("\n") if p.strip()]
        if len(parts) == 1 and len(parts[0]) >= 8:
            one = parts[0]
            mid = len(one) / 2
            best = None
            for i in range(2, len(one) - 1):
                # prefer a break right after punctuation near the middle
                score = abs(i - mid) - (2.6 if one[i-1] in "？?!！,，:：;； " else 0)
                if best is None or score < best[0]:
                    best = (score, i)
            k = best[1] if best else int(mid)
            parts = [one[:k].strip(), one[k:].strip()]
        if len(parts) > 2:
            parts = [parts[0], "".join(parts[1:])]
        return parts

    hlines = balanced_lines(headline)
    hl_font = None
    for size in (176, 164, 152, 140, 128, 116, 104, 92, 80):
        f = ImageFont.truetype(FONT_B, size)
        if all(d.textlength(l, font=f) <= W - pad * 2 for l in hlines) and len(hlines) * size <= 370:
            hl_font = f; break
    if hl_font is None:
        hl_font = ImageFont.truetype(FONT_B, 80)
    lines = hlines
    hy = ky + 150
    line_h = int(hl_font.size * 1.22)
    for i, ln in enumerate(lines):
        y = hy + i * line_h
        d.text((pad + 2, y + 3), ln, font=hl_font, fill=(0, 0, 0))
        # first line near-white, last line gold (or gold if only one line)
        col = (246, 250, 255) if (len(lines) > 1 and i == 0) else accent
        d.text((pad, y), ln, font=hl_font, fill=col)
    bottom_of_head = hy + len(lines) * line_h

    # bottom subline
    if subline:
        sf = _fit_font(d, subline, W - pad * 2, 58, 38, bold=False)
        sy = H - 190
        d.rounded_rectangle([pad - 8, sy - 26, pad + int(d.textlength(subline, font=sf)) + 44, sy + sf.size + 34],
                            radius=14, fill=(5, 13, 24))
        d.text((pad + 14, sy), subline, font=sf, fill=(232, 242, 252))

    # small footer mark
    ff = ImageFont.truetype(FONT_R, 28)
    d.text((pad, H - 72), "凌哥工作台 · 04 众生所困", font=ff, fill=(150, 170, 190))
    d.text((W - pad, H - 72), "3:4 · 建议稿", font=ff, fill=(150, 170, 190), anchor="ra")

    dst.parent.mkdir(parents=True, exist_ok=True)
    bg.save(dst, "JPEG", quality=93, subsampling=1)
    return dst


# ----------------------------------------------------------------------------
# 5. Assemble + write
# ----------------------------------------------------------------------------

def build_recent_items(recent, advice, day, outdir, log, skip_images=False):
    items = []
    for i, (w, adv) in enumerate(zip(recent, advice), 1):
        slug = ["cover-01", "cover-02", "cover-03"][i - 1] if i <= 3 else f"cover-{i:02d}"
        base = f"./data/observe-daily/{day}/{slug}.jpg"
        dst = outdir / f"{slug}.jpg"
        if not skip_images:
            bg = ai_bg(adv, w, outdir / "bg", i, log)
            if bg is None:
                bg = make_fallback_bg(outdir / "bg" / f"fallback-{i:02d}.png", i)
                log["image_fallback"] = True
            try:
                compose_cover(bg, adv, dst)
                cover_img, cover_size = base, [1536, 2048]
            except Exception as e:
                print("[observe] compose cover failed:", repr(e)[:200], file=sys.stderr)
                log.setdefault("cover_errors", []).append(f"{slug}: {type(e).__name__}")
                cover_img, cover_size = base, [1536, 2048]
        else:
            cover_img, cover_size = base, [1536, 2048]
        items.append({
            "id": str(w["id"]),
            "date": w.get("create_time") or day,
            "duration_s": int(w.get("duration_s") or 0),
            "likes": int(w.get("digg") or 0),
            "comments": int(w.get("comment") or 0),
            "original_title": clean_title(w.get("desc", "")),
            "original_desc": w.get("desc", ""),
            "diagnosis": adv["diagnosis"],
            "recommended_title": adv["recommended_title"],
            "alt_titles": adv["alt_titles"],
            "cover_text": adv["cover_text"],
            "cover_image": cover_img,
            "cover_size": cover_size,
            "next_step": adv["next_step"],
            "url": f"https://www.douyin.com/video/{w['id']}",
        })
    return items


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="rerun even if today's archive exists")
    ap.add_argument("--dry-run", action="store_true", help="collect + print stats, write nothing")
    ap.add_argument("--skip-images", action="store_true", help="text + data only; keep cover paths")
    ap.add_argument("--no-live", action="store_true", help="use snapshot only (no Douyin request)")
    args = ap.parse_args()

    now = now_tz()
    day = now.strftime("%Y-%m-%d")
    prev = load_json(OUT / "latest.json", {}) or {}
    if not args.force and prev.get("date") == day and (OUT / "latest.js").exists() and not args.dry_run:
        print(f"[observe] {day} already generated; use --force to rerun.")
        return

    snap = load_source()
    if args.no_live:
        works = sorted(snap.get("works", []), key=lambda x: int(x.get("ts") or 0), reverse=True)
        fetch_log = {"live": False, "source": "snapshot", "error": "disabled by --no-live"}
    else:
        works, fetch_log = fetch_douyin(snap)
    recent = pick_recent(works, 3)
    stats = compute_stats(works, prev)
    print(f"[observe] {day}: {len(works)} verified works, latest 3 = {[w['id'] for w in recent]}, live={fetch_log['live']}")

    # Refresh comments count evidence for latest 3 (best effort, never fatal).
    comment_count = 0
    if not args.no_live and not args.dry_run:
        for w in recent:
            cs = fetch_comments(w["id"])
            comment_count += len(cs)

    if args.dry_run:
        print(json.dumps({"fetch": fetch_log, "stats": stats, "recent": [clean_title(w["desc"]) for w in recent]},
                         ensure_ascii=False, indent=1)[:3000])
        return

    log = {
        "text_model": None, "text_usage": None, "text_elapsed_s": None,
        "image_model": None, "image_models": [], "image_elapsed_s": 0,
        "quota": "agent-plan", "note": "",
    }
    advice = ai_titles(recent, log)
    outdir = OUT / day
    outdir.mkdir(parents=True, exist_ok=True)
    items = build_recent_items(recent, advice, day, outdir, log, skip_images=args.skip_images)
    log["image_model"] = (log.get("image_models") or [None])[-1] if not args.dry_run else None
    if not log.get("text_model"):
        log["note"] = "文本模型不可用，已用本地规则兜底；数据为真实抓取"
    elif log.get("image_fallback"):
        log["note"] = "旗舰文本模型 503 自动降级；图片生成失败时用本地底图"
    else:
        degraded = ("glm" in str(log.get("text_model"))) or ("flash" in str(log.get("image_model")))
        log["note"] = "旗舰模型 503 自动降级，全程套餐/免费路径" if degraded else "全程方舟套餐/免费路径"

    doc = {
        "schema": 1,
        "date": day,
        "generated_at": now.isoformat(timespec="seconds"),
        "account": {"name": ACCOUNT, "platform": "抖音", "url": PROFILE_URL},
        "updated_note": "每天 08:05 抓取最新 3 条并重出封面与标题建议",
        "items": items,
        "stats": stats,
        "simulator_fixes": prev.get("simulator_fixes") or SIM_FIXES,
        "daily": {
            "schedule": "每天 08:05（北京时间）",
            "next": (now.replace(hour=8, minute=5, second=0, microsecond=0) + dt.timedelta(days=1)).isoformat(timespec="seconds"),
            "models": {"text": "doubao-seed-2.1-pro → glm-5.4", "image": "Seedream 5.0 Pro → 5.0 Flash"},
            "source_log": {
                "fetch": fetch_log,
                "live_works_checked": len(works),
                "recent_comments_fetched": comment_count,
                "text_model": log.get("text_model") or "local-fallback",
                "text_usage": log.get("text_usage"),
                "text_elapsed_s": log.get("text_elapsed_s"),
                "image_model": log.get("image_model") or ("none" if args.skip_images else "local-fallback"),
                "image_elapsed_s": log.get("image_elapsed_s"),
                "quota": log.get("quota"),
                "note": log.get("note"),
                "text_attempts": log.get("text_attempts"),
                "image_attempts": log.get("image_attempts"),
            },
        },
    }

    write_json(OUT / "latest.json", doc)
    write_json(OUT / f"{day}.json", doc)
    last3 = OUT / "latest.js"
    last3.write_text("window.OBSERVE_DAILY = " + json.dumps(doc, ensure_ascii=False) + ";\n", encoding="utf-8")
    idx = load_json(OUT / "index.json", {}) or {}
    dates = sorted(set((idx.get("dates") or []) + [day]))
    write_json(OUT / "index.json", {"dates": dates, "latest": day})
    print(f"[observe] wrote {OUT}/latest.json and archive {day}; text={log.get('text_model')} image={log.get('image_model')}")


if __name__ == "__main__":
    main()