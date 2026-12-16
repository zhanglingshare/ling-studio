#!/usr/bin/env python3
"""Daily 'value pulse' generator for V42 page 02.

Reads the public GitHub scan + daily opportunity feed, asks Volcengine Ark
(Agent Plan via arkcli when available, otherwise an API key if configured) for
a plain-language daily read, creates a fresh headline image (Seedream) and a
fresh data-driven short video. Writes v42/data/value-daily.json and an archive
under v42/data/value-daily/.
"""
from __future__ import annotations

import argparse, datetime, json, math, os, pathlib, re, shutil, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
V42 = ROOT / "v42"
OUT = V42 / "data" / "value-daily"
TZ = datetime.timezone(datetime.timedelta(hours=8))
def _font_path(bold):
    names = ["NotoSansCJK-Bold.ttc" if bold else "NotoSansCJK-Regular.ttc",
             "NotoSansCJKsc-Bold.otf" if bold else "NotoSansCJKsc-Regular.otf",
             "NotoSansCJK-Bold.otf" if bold else "NotoSansCJK-Regular.otf",
             "wqy-zenhei.ttc" if bold else "wqy-microhei.ttc"]
    roots = ["/usr/share/fonts/opentype/noto", "/usr/share/fonts/truetype/noto", "/usr/share/fonts/noto-cjk",
             "/usr/share/fonts/truetype/wqy", "/usr/share/fonts", "/usr/local/share/fonts"]
    for root in roots:
        for n in names:
            for p in (pathlib.Path(root) / n, pathlib.Path(root) / "opentype/noto" / n, pathlib.Path(root) / "truetype/noto" / n):
                if p.exists():
                    return str(p)
    return "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc" if bold else "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_B = _font_path(True)
FONT_R = _font_path(False)

REPO_LABELS = {
    "ling-studio": ("凌哥工作台", "工作台与页面系统"),
    "grade7-math-visualized": ("林老师数学教室", "初一数学可视化"),
    "huicheng-simulator": ("惠城产业风洞", "惠城决策模拟"),
    "boluo-simulator": ("博罗产业风洞", "博罗决策模拟"),
    "zhongkai-simulator": ("仲恺区域沙盘", "仲恺离线沙盘"),
    "newzk-simulator": ("仲恺云实验室", "仲恺沙盘云版"),
    "longmen-simulator": ("龙门产业沙盘", "龙门决策模拟"),
    "huizhou-radar": ("惠州情报雷达", "八区数据总控"),
    "huizhou-yutai": ("惠州宇泰案例", "宇泰案例素材"),
    "yutai-demo": ("宇泰小宇演示", "企业AI概念演示"),
    "guanyinge-deck": ("观音阁汇报", "观音阁镇素材"),
}

KIND_LABEL = {
    "sha_changed": "默认分支有新提交",
    "pushed_at_changed": "仓库有新推送",
    "appeared": "新进入公开列表",
    "description_changed": "项目简介更新",
    "archived": "仓库状态变化",
    "disappeared": "退出公开列表",
}


def now_tz():
    return datetime.datetime.now(TZ)


def parse_iso(s):
    try:
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        d = datetime.datetime.fromisoformat(s)
        if d.tzinfo is None:
            d = d.replace(tzinfo=datetime.timezone.utc)
        return d.astimezone(TZ)
    except Exception:
        return None


def load_json(path, default=None):
    try:
        return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except Exception:
        return default


def repo_meta(name, snapshot_repos):
    if name in REPO_LABELS:
        return REPO_LABELS[name]
    r = snapshot_repos.get(name) or {}
    desc = (r.get("description") or "").strip()
    return (name, desc[:28] if desc else "公开仓库")


def collect():
    scans = (load_json(DATA / "scans.json", {}) or {}).get("scans", [])
    events = (load_json(DATA / "changes.json", {}) or {}).get("events", [])
    activity = load_json(DATA / "github-activity.json", {}) or {}
    snap = load_json(DATA / "github-snapshot.json", {}) or {}
    opp = load_json(V42 / "opportunity-daily.json", {}) or {}
    snap_repos = {}
    for r in (snap.get("repos") or []):
        if isinstance(r, dict) and r.get("name"):
            snap_repos[r["name"]] = r

    if not scans:
        raise SystemExit("data/scans.json 为空，无法生成每日势能")
    latest = scans[-1]
    scan_dt = parse_iso(latest.get("at", "")) or now_tz()
    day = scan_dt.strftime("%Y-%m-%d")
    em = (latest.get("events") if isinstance(latest.get("events"), list) else None)
    if em is None:
        # events belonging to the latest scan share its timestamp (or fall on the same day)
        ev_day = [e for e in events if (parse_iso(e.get("at", "")) or scan_dt).strftime("%Y-%m-%d") == day]
    else:
        ev_day = []
    # de-duplicate by repo+kind, newest first
    seen = set(); todays = []
    for e in reversed(ev_day):
        key = (e.get("repo"), e.get("kind"))
        if key in seen:
            continue
        seen.add(key); todays.append(e)
    todays = list(reversed(todays))

    history = []
    for s in scans[-14:]:
        d = parse_iso(s.get("at", ""))
        if not d or s.get("kind") == "baseline":
            continue
        history.append({
            "date": d.strftime("%Y-%m-%d"), "label": d.strftime("%m.%d"),
            "changes": int(s.get("changes_recorded") or 0),
            "repos": int(s.get("repos_seen") or 0),
            "at": d.strftime("%H:%M"),
        })
    if not history:
        history = [{"date": day, "label": scan_dt.strftime("%m.%d"), "changes": int(latest.get("changes_recorded") or 0), "repos": int(latest.get("repos_seen") or 0), "at": scan_dt.strftime("%H:%M")}]

    active = []
    for e in todays:
        name = e.get("repo") or ""
        label, desc = repo_meta(name, snap_repos)
        active.append({
            "repo": name, "name": label, "desc": desc,
            "kind": e.get("kind") or "changed",
            "label": KIND_LABEL.get(e.get("kind"), "公开信息变化"),
            "grade": e.get("grade") or "A",
            "time": (parse_iso(e.get("at", "")) or scan_dt).strftime("%H:%M"),
            "url": f"https://github.com/zhanglingshare/{name}",
        })

    push_today = 0
    for row in (activity.get("push_by_day") or []):
        if row.get("day") == day:
            push_today = int(row.get("count") or 0)
            break

    items = [x for x in (opp.get("items") or []) if isinstance(x, dict)]
    sources = opp.get("sources") or {}
    opp_top = []
    for x in items[:6]:
        if not x.get("title") or not str(x.get("url", "")).startswith(("http://", "https://")):
            continue
        opp_top.append({"title": str(x["title"])[:120], "source": x.get("source", "公开来源"), "region": x.get("region", ""), "url": x["url"], "summary": str(x.get("summary", ""))[:160]})

    return {
        "date": day,
        "scan_at": latest.get("at"),
        "scan_time": scan_dt.strftime("%H:%M"),
        "scan_at_iso": scan_dt.isoformat(),
        "scans_total": len(scans),
        "repos_seen": int(latest.get("repos_seen") or 0),
        "changes_recorded": int(latest.get("changes_recorded") or 0),
        "unchanged": int(latest.get("unchanged_count") or max(0, int(latest.get("repos_seen") or 0) - int(latest.get("changes_recorded") or 0))),
        "changes_today": len(active) if active else int(latest.get("changes_recorded") or 0),
        "active": active,
        "history": history,
        "pushes_today": push_today,
        "opp": {"total": len(items), "generated": opp.get("generated"), "sources": sources, "top": opp_top},
        "all_repo_names": sorted(snap_repos.keys()),
    }


def fallback_analysis(scan):
    n = scan["changes_today"]; repos = scan["repos_seen"]; total = scan["opp"]["total"]
    names = [a["name"] for a in scan["active"]]
    if n:
        headline = f"{n} 个项目今天都有新动作"
        summary = f"{repos} 个公开仓库完成扫描，{n} 个出现新提交：{'、'.join(names[:3])}{'等' if len(names) > 3 else ''}。说明手上的作品还在往前推；但代码更新只代表在动手，不等于已经产生实际效果。"
        verdict = "势能信号：持续推进"
    else:
        headline = "今天没有代码更新，扫描照常完成"
        summary = f"{repos} 个公开仓库全部完成扫描，没有发现新的公开提交；机会观察同步收录 {total} 条外部线索。没有变化也是信息，继续看明天的连续性。"
        verdict = "势能信号：观察蓄力"
    moves = []
    for a in scan["active"][:3]:
        moves.append({"repo": a["name"], "label": a["label"], "meaning": f"{a['desc']}，今天往前推进了一步"})
    while len(moves) < 3:
        moves.append({"repo": "扫描", "label": "例行扫描", "meaning": "持续观察，不把空白当作失败"})
    return {
        "headline": headline, "summary": summary, "moves": moves,
        "watch": ["新提交是否对应能打开查看的更新", "同一项目明天是否继续推进", "机会线索里是否有可验证的新需求"],
        "verdict": verdict,
        "source": "fallback", "engine": "本地规则（方舟未接入）", "model": None, "quota": None, "usage": None, "elapsed_ms": 0,
    }


def clean_json_content(text):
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


def normalize_analysis(obj, scan, meta):
    fb = fallback_analysis(scan)
    if not isinstance(obj, dict):
        return fb
    def text(key, fallback, limit):
        v = obj.get(key)
        return str(v).strip()[:limit] if isinstance(v, (str, int, float)) and str(v).strip() else fallback
    out = {
        "headline": text("headline", fb["headline"], 32),
        "summary": text("summary", fb["summary"], 180),
        "verdict": text("verdict", fb["verdict"], 28),
        "moves": [], "watch": [],
    }
    mv = obj.get("moves")
    if isinstance(mv, list):
        for x in mv[:3]:
            if isinstance(x, dict):
                out["moves"].append({
                    "repo": str(x.get("repo", ""))[:30],
                    "label": str(x.get("label", ""))[:24],
                    "meaning": str(x.get("meaning", ""))[:70],
                })
    if not out["moves"]:
        out["moves"] = fb["moves"]
    wt = obj.get("watch")
    if isinstance(wt, list):
        out["watch"] = [str(x)[:36] for x in wt if str(x).strip()][:3]
    if not out["watch"]:
        out["watch"] = fb["watch"]
    out.update(meta)
    return out


def build_prompt(scan):
    facts = {
        "日期": scan["date"],
        "扫描时间": scan["scan_time"],
        "是第几次扫描": scan["scans_total"],
        "今天被扫描的公开仓库数": scan["repos_seen"],
        "今天发现新变化的项目数": scan["changes_today"],
        "今天活跃项目": [{"项目": a["name"], "方向": a["desc"], "变化": a["label"]} for a in scan["active"]],
        "最近每次扫描发现的变化数": [{"日期": h["label"], "变化数": h["changes"]} for h in scan["history"]],
        "今天GitHub公开推送事件数": scan["pushes_today"],
        "今日机会观察线索总数": scan["opp"]["total"],
        "线索来源": {k: (v.get("count") if isinstance(v, dict) else None) for k, v in scan["opp"]["sources"].items()},
        "线索样例": [x["title"] for x in scan["opp"]["top"][:4]],
    }
    return (
        "下面是凌哥工作台 2026年12月16日当天由公开数据扫描得到的真实事实。请只根据这些事实，写一份给普通人看的每日势能解读。\n"
        "要求：用大白话，不用专业术语，不夸大，不编造成果、收入或用户反馈；代码有新提交只能说明在推进，不等于已经成功。\n"
        "严格只输出一个 JSON 对象，不要输出 markdown、不要输出解释。字段要求：\n"
        '{"headline":"不超过24个字的今日主判断，有画面感、具体","summary":"60到110字，说明今天发生了什么、这说明什么、还不能说明什么","moves":[{"repo":"项目中文名","label":"变化短语","meaning":"不超过28字，说人话"}],"watch":["明天值得看的1件具体事，每条不超过24字"],"verdict":"势能信号：4到10个字的克制判断"}\n'
        "moves 最多3条，优先写真实活跃项目；watch 写3条。事实如下：\n" + json.dumps(facts, ensure_ascii=False)
    )


def ark_cli_env():
    env = os.environ.copy()
    env.update({
        "VE_CALLER_TYPE": "ai_agent", "VE_CALLER_NAME": "doubao-main", "VE_SKILL_NAME": "volcengine-ark",
        "ARKCLI_NO_UPDATE_NOTIFIER": "1", "ARKCLI_NO_TUI": "1", "ARKCLI_NO_GALLERY": "1",
    })
    return env


def ai_chat(scan):
    prompt = build_prompt(scan)
    instructions = "你是克制、清醒的每日观察编辑。只依据输入事实写白话解读，不堆术语，不编造数据，不使用夸张营销词。只返回合法 JSON。"
    # 1) Agent Plan via arkcli on this machine
    ve = shutil.which("ve")
    if ve and os.environ.get("VALUE_ARK_MODE", "auto") != "api":
        model = os.environ.get("VALUE_TEXT_MODEL", "doubao-seed-2.1-pro")
        cmd = [ve, "arkcli", "+chat", "--model", model, "--reasoning-effort", "low", "--instructions", instructions, "--format", "json", prompt]
        t0 = time.monotonic()
        try:
            r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=170)
            if r.returncode == 0:
                out = json.loads(r.stdout)
                content = out.get("content") or ""
                obj = clean_json_content(content)
                meta = {"source": "arkcli", "engine": "火山方舟 · " + str(out.get("model") or model), "model": out.get("model") or model,
                        "quota": "agent-plan", "usage": out.get("usage"), "elapsed_ms": round((time.monotonic() - t0) * 1000)}
                return normalize_analysis(obj, scan, meta)
            print("arkcli chat failed:", r.stderr[-400:], file=sys.stderr)
        except Exception as e:
            print("arkcli chat error:", repr(e)[:300], file=sys.stderr)
    # 2) Direct Ark API (for GitHub Actions with secrets)
    key = os.environ.get("ARK_API_KEY"); model = os.environ.get("ARK_MODEL") or os.environ.get("VALUE_TEXT_MODEL")
    if key and model and os.environ.get("ARK_FREE_ONLY_CONFIRMED") == "1":
        t0 = time.monotonic()
        try:
            body = {"model": model, "messages": [{"role": "system", "content": instructions}, {"role": "user", "content": prompt}], "max_tokens": 900, "temperature": 0.5}
            req = urllib.request.Request("https://ark.cn-beijing.volces.com/api/v3/chat/completions", data=json.dumps(body, ensure_ascii=False).encode(), headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=90) as resp:
                out = json.load(resp)
            content = out["choices"][0]["message"]["content"]
            obj = clean_json_content(content)
            used_model = out.get("model") or model
            meta = {"source": "api", "engine": "火山方舟 · " + str(used_model), "model": used_model, "quota": "free-first",
                    "usage": out.get("usage"), "elapsed_ms": round((time.monotonic() - t0) * 1000)}
            return normalize_analysis(obj, scan, meta)
        except Exception as e:
            print("ark api chat error:", repr(e)[:300], file=sys.stderr)
    return fallback_analysis(scan)


def make_fallback_poster(scan, analysis, out_path):
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1920, 1080
    img = Image.new("RGB", (W, H), "#08101a")
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(8 + 10 * t), int(16 + 14 * t), int(26 + 20 * t)))
    for i in range(16):
        x = 1080 + i * 52
        d.line([(x, 0), (x - 420, H)], fill=(24, 46 + i * 2, 64), width=1)
    fb = ImageFont.truetype(FONT_B, 86); fs = ImageFont.truetype(FONT_R, 40); ft = ImageFont.truetype(FONT_B, 28)
    d.text((110, 120), "凌哥工作台 · 02 价值势能", font=ft, fill="#efc17e")
    d.text((110, 300), analysis["headline"], font=fb, fill="#e7edf3")
    d.text((110, 470), f"扫描 {scan['repos_seen']} 个仓库   ·   今日更新 {scan['changes_today']} 个项目   ·   线索 {scan['opp']['total']} 条", font=fs, fill="#77c9ee")
    d.text((110, 560), analysis["verdict"], font=fs, fill="#70d3ae")
    d.text((110, 940), scan["date"] + " · 每日自动更新 · 公开数据", font=ft, fill="#98a7b8")
    img.save(out_path, quality=92)


def ai_image(scan, analysis, day):
    outdir = OUT; outdir.mkdir(parents=True, exist_ok=True)
    theme = analysis.get("headline", "")
    names = "、".join(a["name"] for a in scan["active"][:4]) or "持续观察"
    prompt = (f"深色现代数据产品主视觉，无文字，无水印，16:9横版。主题：{theme}，围绕 {names} 等数字作品同时推进。"
              "深蓝黑背景，左侧有抽象的城市与工业轮廓微光，一条青蓝色到金色的上升光流从左下延伸到右上，发光数据节点与网格，粒子轨迹，电影级景深，克制、高级、有冲击力。不要出现任何文字、字母、数字或logo。")
    ve = shutil.which("ve")
    if ve and os.environ.get("VALUE_ARK_MODE", "auto") != "api":
        primary = os.environ.get("VALUE_IMAGE_MODEL", "doubao-seedream-5.0-pro")
        chain = [primary] + ([m for m in ["doubao-seedream-5.0-flash", "doubao-seedream-5.5"] if m != primary])
        for model in chain:
            t0 = time.monotonic()
            try:
                before = set(p.name for p in outdir.iterdir())
                cmd = [ve, "arkcli", "+gen", "--model", model, "--modality", "image", "--watermark=false", "--no-open", "--save-to", str(outdir), "--format", "json", prompt]
                r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=180)
                if r.returncode == 0:
                    try:
                        out = json.loads(r.stdout)
                    except Exception:
                        out = {}
                    lp = out.get("local_path") or (out.get("data") or [{}])[0].get("local_path") if isinstance(out, dict) else None
                    if not lp:
                        new = sorted(set(p.name for p in outdir.iterdir()) - before)
                        lp = str(outdir / new[0]) if new else None
                    if not lp or not pathlib.Path(lp).is_file():
                        # auto-download can fail transiently; fetch the returned URL ourselves
                        url = out.get("output_url") if isinstance(out, dict) else None
                        if url and str(url).startswith("https://"):
                            target = outdir / f"{day}.jpeg"
                            for _ in range(3):
                                try:
                                    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                                    with urllib.request.urlopen(req, timeout=45) as resp:
                                        target.write_bytes(resp.read())
                                    if target.stat().st_size > 10000:
                                        lp = str(target); break
                                except Exception as de:
                                    print("image download retry:", repr(de)[:160], file=sys.stderr)
                                    time.sleep(2)
                    if lp and pathlib.Path(lp).is_file():
                        src = pathlib.Path(lp)
                        ext = src.suffix.lower() if src.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") else ".jpg"
                        dst = outdir / f"{day}{ext}"
                        if src.resolve() != dst.resolve():
                            shutil.move(str(src), str(dst))
                        return {"src": f"./data/value-daily/{dst.name}", "file": dst.name, "model": model, "engine": "火山方舟 · Seedream", "quota": "agent-plan",
                                "generated_at": now_tz().isoformat(), "elapsed_ms": round((time.monotonic() - t0) * 1000), "prompt": prompt, "source": "arkcli"}
                print("arkcli image failed:", model, (r.stderr or "")[-200:], file=sys.stderr)
            except Exception as e:
                print("arkcli image error:", model, repr(e)[:200], file=sys.stderr)
    # Direct API fallback (for scheduled runs with secrets)
    key = os.environ.get("ARK_API_KEY"); primary = os.environ.get("ARK_IMAGE_MODEL") or "doubao-seedream-5.0-pro"
    if key and os.environ.get("ARK_FREE_ONLY_CONFIRMED") == "1":
        for model in [primary] + [m for m in ["doubao-seedream-5.0-flash", "doubao-seedream-5.5"] if m != primary]:
            t0 = time.monotonic()
            try:
                body = {"model": model, "prompt": prompt, "size": "1920x1080", "response_format": "url", "watermark": False}
                req = urllib.request.Request("https://ark.cn-beijing.volces.com/api/v3/images/generations", data=json.dumps(body).encode(), headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=120) as resp:
                    out = json.load(resp)
                url = out["data"][0]["url"]
                dst = outdir / f"{day}.jpeg"
                for _ in range(3):
                    try:
                        rq = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                        with urllib.request.urlopen(rq, timeout=60) as resp:
                            dst.write_bytes(resp.read())
                        if dst.stat().st_size > 10000:
                            break
                    except Exception as de:
                        print("api image download retry:", repr(de)[:160], file=sys.stderr)
                        time.sleep(2)
                if dst.exists() and dst.stat().st_size > 10000:
                    return {"src": f"./data/value-daily/{dst.name}", "file": dst.name, "model": out.get("model") or model, "engine": "火山方舟 · Seedream", "quota": "free-first",
                            "generated_at": now_tz().isoformat(), "elapsed_ms": round((time.monotonic() - t0) * 1000), "prompt": prompt, "source": "api"}
            except Exception as e:
                print("ark api image error:", model, repr(e)[:300], file=sys.stderr)
    # Local daily poster fallback (still unique per day because numbers/headline change)
    dst = outdir / f"{day}-poster.jpg"
    make_fallback_poster(scan, analysis, dst)
    return {"src": f"./data/value-daily/{dst.name}", "file": dst.name, "model": "本地数据海报", "engine": "本地渲染", "quota": None,
            "generated_at": now_tz().isoformat(), "elapsed_ms": 0, "prompt": "fallback poster", "source": "fallback"}


def render_video(scan, analysis, day):
    from PIL import Image, ImageDraw, ImageFont
    import numpy as np
    outdir = OUT; outdir.mkdir(parents=True, exist_ok=True)
    dst = outdir / f"{day}.mp4"; poster = outdir / f"{day}-video-poster.jpg"
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        print("ffmpeg not found, skipping video", file=sys.stderr)
        return None
    W, H, FPS, DUR = 1280, 720, 24, 7.5
    N = int(FPS * DUR)
    fb = lambda s: ImageFont.truetype(FONT_B, s)
    fr = lambda s: ImageFont.truetype(FONT_R, s)
    f_head = fb(44); f_big = fb(120); f_num = fb(46); f_mid = fb(26); f_sm = fr(20); f_tiny = fr(16); f_tag = fb(18)
    # background gradient cache
    yy = np.linspace(0, 1, H)[:, None, None]
    base = np.zeros((H, W, 3), dtype=np.uint8)
    top = np.array([7, 14, 23]); bot = np.array([13, 28, 42])
    grad = (top * (1 - yy) + bot * yy).astype(np.uint8)
    base[:, :, :] = grad
    bg = Image.fromarray(base, "RGB")
    # grid overlay
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    for x in range(0, W, 64): od.line([(x, 0), (x, H)], fill=(255, 255, 255, 7), width=1)
    for y in range(0, H, 64): od.line([(0, y), (W, y)], fill=(255, 255, 255, 7), width=1)
    bg = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")

    hist = scan["history"][-12:]
    maxh = max([h["changes"] for h in hist] + [1])
    active = scan["active"][:6]
    head = analysis.get("headline", "")[:22]
    verdict = analysis.get("verdict", "")

    proc = subprocess.Popen([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                             "-c:v", "libx264", "-preset", "medium", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dst)], stdin=subprocess.PIPE)
    try:
        for i in range(N):
            t = i / (N - 1)
            ease = lambda x: 1 - (1 - max(0.0, min(1.0, x))) ** 3
            img = bg.copy(); d = ImageDraw.Draw(img)
            # moving glow waves kept in the right-hand zone so they never cut through the headline
            for k, col in enumerate([(35, 74, 94), (78, 65, 42)]):
                pts = []
                for x in range(640, W + 1, 20):
                    y = 330 + k * 30 + math.sin(x / 95.0 + t * 5.0 + k * 1.4) * 24 * math.sin(t * 2.2 + k * 0.5)
                    pts.append((x, y))
                d.line(pts, fill=col, width=2)
            # top labels
            d.text((56, 38), "凌哥工作台  ·  02 价值势能", font=f_tag, fill="#efc17e")
            d.text((W - 56, 40), scan["date"].replace("-", ".") + "  ·  每日自动更新", font=f_sm, fill="#98a7b8", anchor="ra")
            d.line([(56, 82), (W - 56, 82)], fill="#243444", width=1)
            # left headline
            reveal = ease(t / 0.18)
            d.text((56, 118), scan["date"][5:].replace("-", ".") + "  今日势能简报", font=f_sm, fill="#77c9ee")
            # headline: wrap by measured width, at most 2 lines
            hfont = fb(40) if len(head) <= 22 else fb(36)
            lines, cur = [], ""
            for ch in head:
                if d.textlength(cur + ch, font=hfont) > 600 and cur:
                    lines.append(cur); cur = ch
                else:
                    cur += ch
            if cur: lines.append(cur)
            lines = lines[:2]
            if len(lines) == 2 and len(head) > len("".join(lines)):
                lines[-1] = lines[-1][:-1] + "…"
            for li, ln in enumerate(lines):
                d.text((56, 150 + li * 52), ln, font=hfont, fill="#e7edf3")
            # big number left
            cnt = int(round(scan["changes_today"] * ease(t / 0.45)))
            d.text((56, 286), str(cnt), font=f_big, fill="#77c9ee")
            nw = d.textlength(str(cnt), font=f_big)
            d.text((56 + nw + 18, 330), "个项目今日更新", font=f_mid, fill="#e7edf3")
            d.text((56, 432), f"扫描 {scan['repos_seen']} 个公开仓库  ·  第 {scan['scans_total']} 次扫描  ·  线索 {scan['opp']['total']} 条", font=f_sm, fill="#98a7b8")
            d.text((56, 468), verdict, font=f_mid, fill="#70d3ae")
            # bottom history bars
            bx, by, bw, bh = 56, 548, 620, 88
            d.text((bx, by - 24), "近几次扫描发现的变化数", font=f_tiny, fill="#98a7b8")
            step = bw / max(1, len(hist))
            for j, h in enumerate(hist):
                grow = ease((t - 0.12 - j * 0.035) / 0.28)
                hh = max(3, (h["changes"] / maxh) * bh * grow)
                x = bx + j * step + 4; w = step - 8
                today = j == len(hist) - 1
                col = "#efc17e" if today else "#2f5d73"
                d.rounded_rectangle([x, by + bh - hh, x + w, by + bh], radius=3, fill=col)
                if today or h["changes"] == maxh:
                    d.text((x + w / 2, by + bh - hh - 20), str(h["changes"]), font=f_tiny, fill=col if today else "#77c9ee", anchor="ma")
                d.text((x + w / 2, by + bh + 8), h["label"], font=fr(13), fill="#efc17e" if today else "#6f8092", anchor="ma")
            # right panel: active repos
            px = 716
            d.rounded_rectangle([px, 118, W - 56, 616], radius=12, fill=(15, 26, 38), outline=(42, 60, 78), width=1)
            d.text((px + 24, 136), "今天哪些项目在动", font=f_mid, fill="#e7edf3")
            d.text((px + 24, 174), f"{scan['changes_today']} 个公开仓库出现新变化", font=f_tiny, fill="#98a7b8")
            if not active:
                d.text((px + 24, 230), "今天没有新的公开提交", font=f_sm, fill="#98a7b8")
            for j, a in enumerate(active):
                ap = ease((t - 0.10 - j * 0.09) / 0.22)
                if ap <= 0: continue
                y = 218 + j * 62
                d.ellipse([px + 26, y + 10, px + 38, y + 22], fill="#70d3ae" if ap > .5 else "#2c4a44")
                d.text((px + 52, y), a["name"], font=f_mid, fill="#e7edf3")
                d.text((px + 52, y + 27), a["desc"] + " · " + a["label"], font=f_tiny, fill="#8fa1b3")
                d.line([(px + 24, y + 55), (W - 80, y + 55)], fill="#1d2c3b", width=1)
            if scan["changes_today"] > len(active):
                d.text((px + 24, 592), f"还有 {scan['changes_today'] - len(active)} 个变化未逐一列出", font=f_tiny, fill="#6f8092")
            # footer progress line
            d.line([(56, 678), (W - 56, 678)], fill="#223242", width=1)
            d.line([(56, 678), (56 + (W - 112) * t, 678)], fill="#efc17e", width=1)
            d.text((56, 692), "数据：公开 GitHub 扫描 + 每日机会观察", font=fr(14), fill="#6f8092")
            d.text((W - 56, 692), "火山方舟分析 · 程序生成短片 · 每天自动变化", font=fr(14), fill="#6f8092", anchor="ra")
            proc.stdin.write(img.tobytes())
            if i == int(FPS * 5.2):
                img.save(poster, quality=88)
    finally:
        if proc.stdin: proc.stdin.close()
        proc.wait()
    if proc.returncode != 0 or not dst.exists():
        print("ffmpeg failed", proc.returncode, file=sys.stderr)
        return None
    return {"src": f"./data/value-daily/{dst.name}", "poster": f"./data/value-daily/{poster.name}", "file": dst.name, "duration": DUR,
            "engine": "程序生成数据短片", "generated_at": now_tz().isoformat(), "source": "local"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="override date for testing / backfill")
    ap.add_argument("--no-ai", action="store_true")
    ap.add_argument("--no-image", action="store_true")
    ap.add_argument("--no-video", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--reuse-analysis", action="store_true", help="reuse analysis from existing day json if present")
    a = ap.parse_args()
    t_all = time.monotonic()
    scan = collect()
    if a.date:
        scan["date"] = a.date
    day = scan["date"]
    OUT.mkdir(parents=True, exist_ok=True)
    day_json_path = OUT / f"{day}.json"
    prev = load_json(day_json_path, None) if (day_json_path.exists() and not a.force) else None

    if prev and a.reuse_analysis and prev.get("analysis"):
        analysis = prev["analysis"]
    elif a.no_ai:
        analysis = fallback_analysis(scan)
    else:
        analysis = ai_chat(scan)
        print(f"analysis source={analysis.get('source')} model={analysis.get('model')} elapsed={analysis.get('elapsed_ms')}ms", flush=True)

    if a.no_image:
        image = (prev or {}).get("image")
        if not image:
            dst = OUT / f"{day}-poster.jpg"; make_fallback_poster(scan, analysis, dst)
            image = {"src": f"./data/value-daily/{dst.name}", "file": dst.name, "model": "本地数据海报", "engine": "本地渲染", "quota": None,
                     "generated_at": now_tz().isoformat(), "elapsed_ms": 0, "prompt": "fallback poster", "source": "fallback"}
    elif prev and prev.get("image") and (V42 / "data" / "value-daily" / prev["image"].get("file", "")).is_file() and not a.force:
        image = prev["image"]
    else:
        image = ai_image(scan, analysis, day)
        print(f"image source={image.get('source')} model={image.get('model')} elapsed={image.get('elapsed_ms')}ms", flush=True)

    if a.no_video:
        video = (prev or {}).get("video")
    elif prev and prev.get("video") and (V42 / "data" / "value-daily" / prev["video"].get("file", "")).is_file() and not a.force:
        video = prev["video"]
    else:
        video = render_video(scan, analysis, day)
        print(f"video source={(video or {}).get('source')} file={(video or {}).get('file')}", flush=True)

    gen = now_tz()
    payload = {
        "schema": "ling-studio.value-daily.v1",
        "date": day,
        "generated_at": gen.isoformat(),
        "generated_at_display": gen.strftime("%Y-%m-%d %H:%M"),
        "timezone": "Asia/Shanghai",
        "scan": {k: scan[k] for k in ["scan_at", "scan_time", "scans_total", "repos_seen", "changes_today", "changes_recorded", "unchanged", "active", "history", "pushes_today"]},
        "signals": {"total": scan["opp"]["total"], "generated": scan["opp"]["generated"], "sources": scan["opp"]["sources"], "top": scan["opp"]["top"]},
        "analysis": analysis,
        "image": image,
        "video": video,
        "function": {"name": "scripts/value_daily.py", "engine": "GitHub Actions · 每日 15:50", "status": "ok", "elapsed_ms": round((time.monotonic() - t_all) * 1000)},
    }
    text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    day_json_path.write_text(text, encoding="utf-8")
    (V42 / "data" / "value-daily.json").write_text(text, encoding="utf-8")

    index_path = OUT / "index.json"
    idx = load_json(index_path, {"schema": "ling-studio.value-daily.index.v1", "days": []}) or {"days": []}
    days = [d for d in idx.get("days", []) if d.get("date") != day]
    days.insert(0, {"date": day, "headline": analysis.get("headline"), "verdict": analysis.get("verdict"), "changes": scan["changes_today"],
                    "repos": scan["repos_seen"], "signals": scan["opp"]["total"], "image": image.get("src") if image else None,
                    "video": video.get("src") if video else None, "file": f"{day}.json"})
    idx = {"schema": "ling-studio.value-daily.index.v1", "updated_at": gen.isoformat(), "days": days[:30]}
    index_path.write_text(json.dumps(idx, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "date": day, "analysis": analysis.get("source"), "headline": analysis.get("headline"), "image": (image or {}).get("src"), "video": (video or {}).get("src"), "elapsed_ms": payload["function"]["elapsed_ms"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
