#!/usr/bin/env python3
# 凌哥开发工作台 · 视觉巡检（Playwright 截图 + 火山方舟视觉模型判断）
# 原则：
#   1. 只检查已开通 Pages 的项目；HTTP 状态是事实，模型结论是判断，分栏存储。
#   2. 截图存 shots/，可回看；模型不看到截图以外的东西。
#   3. 免费额度按模型/天独立 → 用视觉模型池轮转。
#   4. 模型说不清就写"无法判断"，不假装正常。
import base64, io, json, os, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta
from playwright.sync_api import sync_playwright
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, "shots")
os.makedirs(SHOTS, exist_ok=True)
TZ = timezone(timedelta(hours=8))
NOW = datetime.now(TZ)
OWNER = "zhanglingshare"
USAGE_PATH = os.path.join(HERE, "ark_usage.json")

# 视觉模型（都是 VLM，按质量排序）
VLM = [m for m in os.environ.get("ARK_VLM", "").split(",") if m] or [
    "doubao-seed-2-1-lite-260915",
    "deepseek-v4-1-flash-261017",
    "deepseek-v4-1-flash-economy-261017",
    "glm-5-3-flash-260828",
]

TARGETS = [
    ("boluo", "boluo-simulator"), ("huicheng", "huicheng-simulator"),
    ("huidong", "huidong-simulator"), ("lilin", "lilin-decision-simulator"),
    ("hainan", "hainan-simulator"), ("zhongkai", "zhongkai-simulator"),
    ("math", "grade7-math-visualized"), ("industry", "yutai-demo"),
    ("civilization", "life-simulator"), ("father-son", "parent-vent-observatory"),
    ("huizhou", "huizhou-simulator"), ("huiyang", "huiyang-simulator"),
    ("longmen", "longmen-simulator"), ("dayawan", "dayawan-industrial-sandbox"),
    ("newzk", "newzk-simulator"), ("huang", "huang-simulator"),
    ("radar", "huizhou-radar"), ("nosurvey", "nosurvey-lab"),
]


def load_env():
    p = os.path.expanduser("~/.config/ling-studio/ark.env")
    if os.path.exists(p):
        for line in open(p, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k, v)


load_env()
KEY = os.environ.get("ARK_API_KEY")
BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3")

PROMPT = """这是一张网页首屏截图（1280×800）。请像 QA 一样判断，不要夸奖。
只看你能从这张图确认的：
1) 页面是否正常渲染（有标题/内容/布局，不是白屏或纯报错）
2) 是否有明显故障（错位、遮挡、文字溢出、图片未加载、控制台式报错文字、大面积空白）
3) 首屏能否看出这个项目是做什么的
严格 JSON，无多余文字：
{"renders":"yes|no|unclear","faults":["最多3条具体现象，没有则空数组"],"purpose":"首屏是否能看出用途：一句话或'看不出'","look":"凌哥该不该亲自看，看什么","confidence":"high|medium|low"}"""


def b64_of(png_path):
    im = Image.open(png_path).convert("RGB")
    w = 1152
    im = im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=72)
    return base64.b64encode(buf.getvalue()).decode()


def call_vlm(model, b64):
    body = {"model": model, "messages": [{"role": "user", "content": [
        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
        {"type": "text", "text": PROMPT}]}],
        "temperature": 0.1, "max_tokens": 900,
        "thinking": {"type": "disabled"}}
    req = urllib.request.Request(f"{BASE}/chat/completions", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"},
                                 method="POST")
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            d = json.loads(r.read())
        return {"ok": True, "text": (d.get("choices") or [{}])[0].get("message", {}).get("content", ""),
                "usage": d.get("usage") or {}}
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read()).get("error", {})
        except Exception:
            err = {}
        return {"ok": False, "error": f"HTTP {e.code} {err.get('code','')} {err.get('message','')[:120]}", "code": e.code}
    except Exception as e:
        return {"ok": False, "error": str(e)[:160], "code": 0}


def main():
    if not KEY:
        print("缺少 ARK_API_KEY → 跳过视觉巡检")
        return
    usage = {}
    if os.path.exists(USAGE_PATH):
        try:
            usage = json.load(open(USAGE_PATH, encoding="utf-8"))
        except Exception:
            usage = {}
    day = NOW.strftime("%Y-%m-%d")
    usage.setdefault(day, {})

    only = [a.split("=")[1] for a in sys.argv if a.startswith("--only=")]
    prev = {}
    if os.path.exists(os.path.join(HERE, "vision.json")):
        try:
            prev = {i["project_id"]: i for i in json.load(open(os.path.join(HERE, "vision.json"), encoding="utf-8"))["items"]}
        except Exception:
            prev = {}
    results = []
    with sync_playwright() as p:
        exe = os.environ.get("CHROME_PATH")
        if not exe:
            for c in ("/usr/local/bin/chromium", "/opt/browser/chrome"):
                if os.path.exists(c):
                    exe = c
                    break
        b = p.chromium.launch(**({"executable_path": exe} if exe else {}), args=["--no-sandbox"])
        for pid, repo in TARGETS:
            if only and pid not in only:
                if pid in prev:
                    results.append(prev[pid])
                continue
            url = f"https://{OWNER}.github.io/{repo}/"
            rec = {"project_id": pid, "repo": repo, "url": url,
                   "checked_at": NOW.strftime("%Y-%m-%d %H:%M"), "kind": "vision", "simulated": False}
            pg = b.new_page(viewport={"width": 1280, "height": 800})
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
            try:
                resp, tries = None, 2
                for attempt in range(tries):
                    try:
                        resp = pg.goto(url, wait_until="networkidle", timeout=30000)
                    except Exception:
                        try:
                            resp = pg.goto(url, wait_until="load", timeout=40000)
                        except Exception:
                            resp = None
                    code = resp.status if resp else 0
                    # 5xx 多半是 Pages 边缘节点瞬时故障：等一下再验一次
                    if code >= 500 and attempt < tries - 1:
                        time.sleep(15)
                        continue
                    break
                rec["http"] = resp.status if resp else None
                rec["retried"] = code >= 500
                pg.wait_for_timeout(1500)
                shot = os.path.join(SHOTS, f"vision_{pid}.png")
                pg.screenshot(path=shot)
                rec["shot"] = os.path.relpath(shot, HERE)
                b64 = b64_of(shot)
                model, r = None, None
                for model in VLM:
                    r = call_vlm(model, b64)
                    if r.get("ok") and (r.get("text") or "").strip():
                        break
                    time.sleep(2)
                if r and r.get("ok") and not (r.get("text") or "").strip():
                    r = {"ok": False, "error": "空内容（推理模型未产出）", "code": 0}
                if r and r.get("ok"):
                    raw = (r.get("text") or "").strip()
                    if raw.startswith("```"):
                        raw = raw.split("```")[1].replace("json", "", 1).strip()
                    try:
                        rec["result"] = json.loads(raw)
                    except Exception:
                        rec["result"] = None
                        rec["raw"] = raw[:300]
                    rec["model"] = model
                    u = r.get("usage") or {}
                    rec["usage"] = {"prompt_tokens": u.get("prompt_tokens"),
                                    "completion_tokens": u.get("completion_tokens"), "cost": "unknown"}
                    slot = usage[day].setdefault(model, {"calls": 0, "prompt_tokens": 0, "completion_tokens": 0})
                    slot["calls"] += 1
                    slot["prompt_tokens"] += u.get("prompt_tokens") or 0
                    slot["completion_tokens"] += u.get("completion_tokens") or 0
                else:
                    rec["error"] = (r or {}).get("error", "no model")
            except Exception as e:
                rec["http"] = None
                rec["error"] = str(e)[:160]
            rec["pageerrors"] = errs[:3]
            results.append(rec)
            print(f"  {pid:<12} HTTP {str(rec.get('http')):<5} {str((rec.get('result') or {}).get('renders','-')):<9} {(rec.get('error') or '')[:50]}")
            pg.close()
        b.close()

    out = {"schema": "ling-studio.vision.v1", "generated_at": NOW.strftime("%Y-%m-%d %H:%M"),
           "note": "HTTP 状态是事实；模型判断是意见，需人核。", "items": results}
    json.dump(out, open(os.path.join(HERE, "vision.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump(usage, open(USAGE_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    dj = os.path.join(HERE, "data.js")
    d = open(dj, encoding="utf-8").read()
    obj = json.loads(d[len("window.LING_DATA="):].rstrip().rstrip(";"))
    obj["vision"] = out
    obj["usage_today"] = usage.get(day, {})
    open(dj, "w", encoding="utf-8").write("window.LING_DATA=" + json.dumps(obj, ensure_ascii=False) + ";\n")
    print("视觉巡检完成 → vision.json / data.js")


if __name__ == "__main__":
    main()
