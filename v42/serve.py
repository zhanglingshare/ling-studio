#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""凌哥工作台 · 本地服务层 v2
   每日灵感包（6–9 条，一天一次，自动生成）
   即时灵感到手（点击秒回 2–3 条）
   推理链数据（信号 → 理论 → 验证 → 打分 → 定档）
   仅标准库；绑定 127.0.0.1；密钥与密码不进前端。
"""
import json, hashlib, hmac, secrets, time, re, sys, os, threading, datetime, shutil, subprocess
import urllib.request, urllib.error, urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from html import unescape as _html_unescape

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "站点"
CFG = Path.home() / ".ling" / "ark.json"
CACHE = Path.home() / ".ling" / "cache"
DEFAULT_PASSWORD = "zl888888"
TOKEN_TTL = 12 * 3600
PORT = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 43123
ARK_BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3")
DAILY_MIN, DAILY_MAX = 6, 9
GEN_MAX, SHOW_MAX, RESERVE_MIN = 15, 9, 6
REFILL_LOCK = threading.Lock()

TOKENS = {}
LOCK = threading.Lock()
BUILDING = threading.Event()
PROGRESS = {"label": ""}

USAGE_LOCK = threading.Lock()


def usage_path(day=None):
    return CACHE / f"usage-{day or today()}.json"


def load_usage(day=None):
    try:
        return json.loads(usage_path(day).read_text(encoding="utf-8"))
    except Exception:
        return {"calls": 0, "in": 0, "out": 0, "search": 0, "images": 0}


def bump_usage(**kw):
    with USAGE_LOCK:
        u = load_usage()
        for k, v in kw.items():
            u[k] = (u.get(k) or 0) + int(v)
        CACHE.mkdir(parents=True, exist_ok=True)
        usage_path().write_text(json.dumps(u, ensure_ascii=False), encoding="utf-8")

THEORIES = {
    "ansoff":  {"n": "安索夫矩阵", "d": "现有/新产品 × 现有/新市场，判定这件事是复用、重组还是新做"},
    "vrio":    {"n": "VRIO 资源观", "d": "价值 / 稀缺 / 难模仿 / 组织支撑，判断凭什么别人做不了"},
    "jtbd":    {"n": "待办任务 JTBD", "d": "用户真正雇它去完成什么，而不是它是什么功能"},
    "bayes":   {"n": "贝叶斯更新", "d": "先验判断 + 新证据 → 后验概率，决定该更信还是更不信"},
    "ice":     {"n": "ICE 打分", "d": "Impact 影响 × Confidence 信心 × Ease 容易度"},
    "triz":    {"n": "TRIZ 矛盾矩阵", "d": "把两难矛盾转成可组合的发明方向"},
    "kano":    {"n": "Kano 模型", "d": "基本型 / 期望型 / 兴奋型需求，判断满足哪一层"},
    "scurve":  {"n": "S 曲线", "d": "技术或品类的成熟阶段，决定现在进场还是等"},
    "grade":   {"n": "证据分级", "d": "A 已核实 / B 单一来源 / C 未找到，标清结论强度"},
    "sem":     {"n": "结构方程路径", "d": "潜变量之间的路径假设，用于设计可测量的验证"},
}

SYSTEM = """你是「凌哥工作台」的灵感引擎，服务对象是张凌博士（驻博罗县观音阁镇帮镇扶村工作队队员、砂岭村第一书记；数学系出身；做区域决策风洞模拟器、工业互联网可视化、自媒体矩阵）。

他的资产：
- 机制：区域风洞推演、结构方程建模、数据可视化、3D 智能领航员、词元资产地图、人机协同
- 作品：YouTube 1.7 万粉、视频号 7400、抖音 2950、惠城/博罗/柏塘风洞、宇泰工业数据中心、林老师数学教室
- 身份场景：基层驻村、政务授课、企业交付、公众数学与数据素养内容

任务：基于这些资产与**当下正在发生的外部信号**，给出「可下注的灵感」。
灵感不一定是新增项目，也可以是复用、重组、简化，甚至建议停止某件事。

【硬性纪律】
1. 只输出一个 JSON 对象，不要解释文字，不要 Markdown 代码块。
2. 每条必须是能直接执行的动作，不要主题词、不要口号。
3. 必须调用联网搜索核实「别人做过吗」：搜索词用 3–6 个实词（如「乡村振兴 数字化 广东」「知识区 UP 主 完播率」），不要带「2026年11-12月」这类时间区间；工具返回里 snippet 才算证据，没有 snippet 或明显跑题就当没查到。查不到就写「近 30 天公开检索无新增」，绝不编造链接、数字、机构名。
4. 允许结论是「不值得做」，但要写清理由。
5. 理论模型只能从给定目录里选 id，不许自创名称。
6. 成本、证伪方式、止损线必须具体到可执行、可计时。
7. image_prompt 描述一张无文字的概念画面。
8. signals 的 hit 必须是 40 字内、带来源站点或日期的事实；禁止多条重复同一句套话（如「仅查到节假日安排」）。若整体无新信号，只允许一条写「近 30 天公开检索无新增」，其余写你已确知的存量事实并标注「存量」。

【禁区·违反即作废】
A. 不做任何带货类建议：不出现带货、直播带货、电商、选品、挂车、橱窗、小店、佣金、商品链接等词，也不建议做卖货型账号或带货内容。
B. 不涉及「惠州城市职业学院」及其相关事务：不出现该校校名、简称、二级学院、课程、项目、考核、职称、招生、宣传、实训基地等内容；教育方向只写「面向公众的数学/数据素养内容」，不得绑定任何院校、院系或在职身份。
C. 若某条灵感只能靠上述两类内容成立，请换方向，不要换词包装。

【可用理论模型 id】
ansoff(安索夫矩阵) vrio(VRIO资源观) jtbd(待办任务) bayes(贝叶斯更新) ice(ICE打分)
triz(TRIZ矛盾) kano(Kano模型) scurve(S曲线) grade(证据分级) sem(结构方程路径)

【打分口径】0-100 整数
evidence 证据强度：有多少公开证据支撑「这件事值得做」
fit 资产契合：能复用他已有资产的程度
ease 易启动：越小成本、越快能试，分越高
falsify 可证伪：多久能知道错了，越快越高

【输出结构】
{"signals":[{"q":"搜索词","hit":"查到的关键事实（一句话，可含来源名）"}],
 "items":[{"kind":"新做|复用|重组|停止","title":"...","desc":"...","basis":"...","verify":"...",
   "refs":"...","refsChecked":true,"cost":"...","test":"...","stop":"...","image_prompt":"...",
   "theory":["ansoff","vrio"],
   "theory_why":"这两个模型为什么适用于这条灵感（一句话）",
   "reasoning":"信号A + 资产B → 所以C；若D不成立则整条不成立",
   "prior":0.35,"posterior":0.7,
   "scores":{"evidence":70,"fit":85,"ease":40,"falsify":75}}],
 "observer":{"found":"...","adv":"...","gain":"...","risk":"..."}}"""


def _sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def load_cfg():
    CFG.parent.mkdir(parents=True, exist_ok=True)
    if not CFG.exists():
        CFG.write_text(json.dumps({
            "password_hash": _sha(DEFAULT_PASSWORD),
            "api_key": "", "bot_id": "", "model": "",
            "image_model": "doubao-seedream-5-0-flash", "search": True
        }, ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        CFG.chmod(0o600)
    except Exception:
        pass
    try:
        return json.loads(CFG.read_text(encoding="utf-8"))
    except Exception:
        return {"password_hash": _sha(DEFAULT_PASSWORD), "api_key": "", "bot_id": "",
                "model": "", "image_model": "doubao-seedream-5-0-flash", "search": True}


def verify_password(pw):
    return hmac.compare_digest(_sha(pw or ""), load_cfg().get("password_hash", ""))


def _post(url, body, key, timeout=180):
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json",
                                          "Authorization": f"Bearer {key}"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def _content(data):
    c = data["choices"][0]["message"]["content"]
    if isinstance(c, list):
        c = "".join(x.get("text", "") for x in c if isinstance(x, dict))
    return c


def _usage(data):
    u = data.get("usage") or {}
    tu = u.get("tool_usage") or {}
    return {"in": u.get("prompt_tokens") or u.get("input_tokens") or 0,
            "out": u.get("completion_tokens") or u.get("output_tokens") or 0,
            "search": tu.get("web_search") or 0}


WEBSEARCH_TOOL = {
    "type": "web_search",
    "function": {
        "name": "web_search",
        "description": "当需要了解近期公开信息（产品上线、平台动态、政策、爆款内容形态、别人是否做过）时调用",
        "parameters": {"type": "object",
                       "properties": {"query": {"type": "string", "description": "搜索关键词"}},
                       "required": ["query"]},
    },
    "limit": 10, "max_keyword": 3,
}

_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
       "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")


def _parse_bing(txt):
    out = []
    for blk in txt.split('<li class="b_algo"')[1:]:
        h = re.search(r'<h2[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', blk, re.S)
        if not h:
            continue
        u = _html_unescape(h.group(1))
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h.group(2))).strip()
        sn = ""
        m = re.search(r'<p[^>]*class="[^"]*b_lineclamp[^"]*"[^>]*>(.*?)</p>', blk, re.S) \
            or re.search(r"<p[^>]*>(.*?)</p>", blk, re.S)
        if m:
            sn = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", _html_unescape(m.group(1)))).strip()
        if not u.startswith("http") or not t:
            continue
        out.append({"title": t[:120], "url": u[:300], "snippet": sn[:240]})
        if len(out) >= 6:
            break
    return out


def _parse_sogou(txt):
    out = []
    for m in re.finditer(r'<h3[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', txt, re.S):
        u = _html_unescape(m.group(1))
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(2))).strip()
        if not u.startswith("http") or not t:
            continue
        out.append({"title": t[:120], "url": u[:300], "snippet": ""})
        if len(out) >= 5:
            break
    return out


def _parse_so(txt):
    out = []
    for blk in txt.split('<li class="res-list"')[1:]:
        h = re.search(r'<h3[^>]*class="res-title"[^>]*>\s*<a[^>]+href="([^"]+)"([^>]*)>(.*?)</a>', blk, re.S) \
            or re.search(r'<h3[^>]*>\s*<a[^>]+href="([^"]+)"([^>]*)>(.*?)</a>', blk, re.S)
        if not h:
            continue
        href = _html_unescape(h.group(1))
        md = re.search(r'data-mdurl="([^"]+)"', h.group(2) or "")
        url = _html_unescape(md.group(1)) if md else href
        t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", _html_unescape(h.group(3)))).strip()
        sn = ""
        m = re.search(r'<span[^>]*class="res-list-summary"[^>]*>(.*?)</span>', blk, re.S) \
            or re.search(r'<p[^>]*class="res-desc"[^>]*>(.*?)</p>', blk, re.S) \
            or re.search(r'<p[^>]*>(.*?)</p>', blk, re.S)
        if m:
            sn = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", _html_unescape(m.group(1)))).strip()
        if not t or not url.startswith("http"):
            continue
        out.append({"title": t[:120], "url": url[:300], "snippet": sn[:240]})
        if len(out) >= 6:
            break
    return out


def web_search_http(q):
    """真实执行一次搜索，返回给模型当工具结果。360 为主（中文时效最好），Bing / 搜狗兜底。"""
    q = (q or "").strip()[:120]
    if not q:
        return {"query": "", "results": []}
    qq = urllib.parse.quote(q)
    tries = [
        ("https://www.so.com/s?q=" + qq, _parse_so),
        ("https://cn.bing.com/search?q=" + qq, _parse_bing),
        ("https://www.sogou.com/web?query=" + qq, _parse_sogou),
    ]
    for url, parser in tries:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": _UA,
                                                       "Accept-Language": "zh-CN,zh;q=0.9"})
            txt = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")
            out = parser(txt)
            if out:
                return {"query": q, "results": out[:5]}
        except Exception:
            continue
    return {"query": q, "results": [],
            "note": "该词无有效结果，换更短的关键词或换角度再查一次"}


def ask_model(cfg, prompt, max_tokens=6000, temp=0.85):
    key = (cfg.get("api_key") or "").strip()
    bot = (cfg.get("bot_id") or "").strip()
    model = (cfg.get("model") or "").strip()
    if not key:
        raise RuntimeError("未配置方舟 API Key")
    msgs = [{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}]
    if bot:
        url = f"{ARK_BASE}/bots/chat/completions"
        body = {"bot_id": bot, "messages": msgs, "stream": False}
    else:
        if not model:
            raise RuntimeError("未配置 model 或 bot_id")
        url = f"{ARK_BASE}/chat/completions"
        body = {"model": model, "messages": msgs, "stream": False,
                "temperature": temp, "max_tokens": max_tokens}
        if cfg.get("search", True):
            body["tools"] = [WEBSEARCH_TOOL]
            body["max_tool_calls"] = 4
    t0 = time.time()
    data = _post(url, body, key, timeout=520)
    usage = _usage(data)
    # 工具循环：模型要求联网搜索时，这里真实执行并回填，最多三轮
    for _round in range(3):
        msg = data["choices"][0]["message"]
        tcs = msg.get("tool_calls") or []
        if not tcs or usage.get("search"):
            break
        used = 0
        msgs.append({"role": "assistant", "content": None, "tool_calls": tcs})
        for tc in tcs:
            fn = (tc.get("function") or {}).get("name", "")
            try:
                args = json.loads((tc.get("function") or {}).get("arguments") or "{}")
            except Exception:
                args = {}
            q = args.get("query") or args.get("q") or ""
            if fn != "web_search" or not q:
                msgs.append({"role": "tool", "tool_call_id": tc.get("id", f"call_x"),
                             "content": '{"query":"","results":[]}'})
                continue
            used += 1
            res = web_search_http(q)
            msgs.append({"role": "tool", "tool_call_id": tc.get("id", f"call_{used}"),
                         "content": json.dumps(res, ensure_ascii=False)[:2000]})
        if not used:
            break
        usage["search"] = usage.get("search", 0) + used
        data = _post(url, body, key, timeout=520)
        u2 = _usage(data)
        usage["in"] += u2["in"]
        usage["out"] += u2["out"]
    bump_usage(**{"calls": 1, "in": usage.get("in", 0),
                  "out": usage.get("out", 0), "search": usage.get("search", 0)})
    return ("bot" if bot else "model"), _content(data), usage, int((time.time() - t0) * 1000)


KIND_MAP = {"新做": ("new", "新做 · 从零验证"), "复用": ("reuse", "复用 · 已有资产"),
            "重组": ("mix", "重组 · 跨线组合"), "停止": ("stop", "停止 · 建议放弃")}


BAN_RE = re.compile(r"带货|直播卖|电商|选品|挂车|橱窗|小店|佣金|商品链接|惠州城市职业学院|城市职业学院|惠城职院|职业学院|高职|职院|学院|院系|教务处")


def banned_item(it):
    text = " ".join(str(it.get(k) or "") for k in ("title", "desc", "basis", "verify"))
    return bool(BAN_RE.search(text))


def normalize(obj):
    out = []
    for it in (obj.get("items") or []):
        if not isinstance(it, dict) or not it.get("title"):
            continue
        if banned_item(it):
            continue
        k = str(it.get("kind") or "新做")
        kid, lab = KIND_MAP.get(k, KIND_MAP["新做"])
        th = [t for t in (it.get("theory") or []) if t in THEORIES][:2]
        if not th:
            th = ["ice"]
        sc = it.get("scores") or {}
        try:
            sc = {k2: max(0, min(100, int(sc.get(k2, 50)))) for k2 in ("evidence", "fit", "ease", "falsify")}
        except Exception:
            sc = {"evidence": 50, "fit": 50, "ease": 50, "falsify": 50}
        comp = round(sc["evidence"] * .34 + sc["fit"] * .30 + sc["ease"] * .20 + sc["falsify"] * .16)
        try:
            prior = float(it.get("prior", .35))
        except Exception:
            prior = .35
        try:
            post = float(it.get("posterior", comp / 100))
        except Exception:
            post = comp / 100
        out.append({
            "kind": k, "kid": kid, "catLabel": lab,
            "title": str(it.get("title")).strip(),
            "desc": str(it.get("desc") or "").strip(),
            "basis": str(it.get("basis") or "").strip(),
            "verify": str(it.get("verify") or "").strip(),
            "refs": str(it.get("refs") or "").strip(),
            "refsChecked": bool(it.get("refsChecked")),
            "cost": str(it.get("cost") or "").strip(),
            "test": str(it.get("test") or "").strip(),
            "stop": str(it.get("stop") or "").strip(),
            "image_prompt": str(it.get("image_prompt") or "").strip(),
            "theory": th,
            "theory_why": str(it.get("theory_why") or "").strip(),
            "reasoning": str(it.get("reasoning") or "").strip(),
            "prior": round(max(0, min(1, prior)), 2),
            "posterior": round(max(0, min(1, post)), 2),
            "scores": sc, "composite": comp,
            "img": "",
        })
    return out


def parse_json(content):
    txt = re.sub(r"```(?:json)?", "", content).strip()
    m = re.search(r"\{.*\}", txt, re.S)
    if not m:
        raise RuntimeError("模型未返回 JSON")
    return json.loads(m.group(0))


def gen_image(cfg, prompt, seed_text):
    key = (cfg.get("api_key") or "").strip()
    model = (cfg.get("image_model") or "").strip()
    if not model:
        return ""
    CACHE.mkdir(parents=True, exist_ok=True)
    name = hashlib.md5((model + seed_text).encode("utf-8")).hexdigest()[:16] + ".jpg"
    fp = CACHE / name
    if fp.exists() and fp.stat().st_size > 2000:
        return f"/api/img/{name}"
    p = ("电影级概念艺术，深色氛围，紫金光线，细节丰富，留白构图；"
         "画面中不要出现任何文字、字幕、水印、logo、英文。" + (prompt or seed_text))[:600]
    # 1) 优先走已登录的火山 CLI（Agent Plan 套餐内的 seedream 模型）
    ve = shutil.which("ve")
    if ve:
        tmp = CACHE / "_tmp"
        tmp.mkdir(parents=True, exist_ok=True)
        try:
            r = subprocess.run(
                [ve, "arkcli", "+gen", "--model", model, "--size", "1024x1024",
                 "--output-format", "jpeg", "--response-format", "url",
                 "--save-to", str(tmp), "--no-open", p],
                capture_output=True, text=True, timeout=420)
            newest = max(list(tmp.glob("*.jpeg")) + list(tmp.glob("*.jpg")),
                         key=lambda f: f.stat().st_mtime, default=None)
            if newest and newest.stat().st_size > 2000:
                newest.replace(fp)
                bump_usage(images=1)
                return f"/api/img/{name}"
            if r.returncode != 0:
                print("[img] ve +gen failed:", (r.stderr or r.stdout)[:160], flush=True)
        except Exception as e:
            print("[img] ve +gen error:", str(e)[:160], flush=True)
    # 2) 兜底：标准 v3 直连（对已开通标准数据面 seedream 的账号有效）
    if not key:
        return ""
    body = {"model": model, "prompt": p, "size": "1024x1024",
            "response_format": "url", "watermark": False}
    try:
        data = _post(f"{ARK_BASE}/images/generations", body, key, timeout=200)
    except urllib.error.HTTPError:
        body["size"] = "1K"
        data = _post(f"{ARK_BASE}/images/generations", body, key, timeout=200)
    url = ((data.get("data") or [{}])[0] or {}).get("url")
    if not url:
        return ""
    with urllib.request.urlopen(url, timeout=150) as r:
        fp.write_bytes(r.read())
    bump_usage(images=1)
    return f"/api/img/{name}"


def pack_path(day):
    return CACHE / f"daily-{day}.json"


def today():
    return (datetime.datetime.utcnow() + datetime.timedelta(hours=8)).date().isoformat()


def load_pack(day=None):
    fp = pack_path(day or today())
    if fp.exists():
        try:
            return json.loads(fp.read_text(encoding="utf-8"))
        except Exception:
            return None
    return None


def save_pack(pack):
    CACHE.mkdir(parents=True, exist_ok=True)
    pack_path(pack["date"]).write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")


def daily_prompt(day):
    wd = "一二三四五六日"[datetime.date.fromisoformat(day).weekday()]
    return (f"今天是 {day}（周{wd}）。请生成今日灵感包，共 {GEN_MAX} 条，覆盖不同方向"
            "（至少 2 条复用/重组、至少 1 条现实需求、至少 1 条新玩法）。\n"
            "请务必先联网检索近 7–30 天的外部信号（同类产品上线、平台算法变化、政策与行业动态、爆款内容形态）："
            "先用 4–6 个短词各搜一次，拿到 snippet 后再决定要不要换词追问；把真正查到的写进 signals，查不到的不要编。\n"
            "严格按 JSON 结构输出。")


def build_daily(force=False):
    day = today()
    with LOCK:
        if not force:
            p = load_pack(day)
            if p and len(p.get("items") or []) >= DAILY_MIN:
                return p
        cfg = load_cfg()
        src, content, usage, ms = ask_model(cfg, daily_prompt(day), max_tokens=9000)
        obj = parse_json(content)
        all_items = normalize(obj)[:GEN_MAX]
        if len(all_items) < DAILY_MIN:
            raise RuntimeError(f"条数不足：{len(all_items)}")
        items = all_items[:SHOW_MAX]
        reserve = all_items[SHOW_MAX:]
        pack = {
            "date": day,
            "generated_at": datetime.datetime.now().strftime("%H:%M"),
            "engine": "火山方舟 · " + ("智能体" if src == "bot" else (cfg.get("model") or "model")),
            "search": bool(cfg.get("search", True)),
            "usage": usage, "ms": ms,
            "signals": [s for s in (obj.get("signals") or []) if isinstance(s, dict)][:10],
            "items": items,
            "reserve": reserve,
            "daily_n": len(items),
            "extra": 0,
            "observer": obj.get("observer") or {},
            "theories": sorted({t for it in all_items for t in it["theory"]}),
        }
        save_pack(pack)
    threading.Thread(target=_fill_and_publish, args=(cfg, day), daemon=True).start()
    return pack


def _fill_and_publish(cfg, day):
    fill_images(cfg, day)
    _refill_reserve(cfg)
    publish_static(day)


PUBLISH = Path.home() / "ling-publish"


def publish_static(day=None):
    """把今日包与配图写进 Pages 仓库的 v42/data，提交并推送（SSH）。"""
    if not (PUBLISH / ".git").exists():
        print("[publish] 未找到发布仓库", PUBLISH, flush=True)
        return
    pack = load_pack(day)
    if not pack:
        print("[publish] 无今日包", flush=True)
        return
    data = PUBLISH / "v42" / "data"
    imgdir = data / "img"
    imgdir.mkdir(parents=True, exist_ok=True)
    used = set()
    out = dict(pack)
    out["theories_map"] = THEORIES
    out["items"] = []
    for it in pack.get("items") or []:
        it = dict(it)
        src = it.get("img") or ""
        name = src.rsplit("/", 1)[-1]
        f = CACHE / name
        if name and f.exists():
            (imgdir / name).write_bytes(f.read_bytes())
            used.add(name)
            it["img"] = "data/img/" + name
        out["items"].append(it)
    for old in imgdir.glob("*.jpg"):
        if old.name not in used:
            old.unlink()
    (data / "daily.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    try:
        subprocess.run(["git", "-C", str(PUBLISH), "add", "-A", "v42/data"], check=True,
                       capture_output=True, text=True, timeout=120)
        r = subprocess.run(["git", "-C", str(PUBLISH), "-c", "user.name=zhanglingshare",
                            "-c", "user.email=zhanglingshare@users.noreply.github.com",
                            "commit", "-m",
                            f"灵感包 {pack.get('date')}：{len(out['items'])} 条 + 配图"],
                           capture_output=True, text=True, timeout=120)
        if r.returncode != 0:
            print("[publish] 无变更或提交失败:", (r.stdout + r.stderr)[:200], flush=True)
            return
        subprocess.run(["git", "-C", str(PUBLISH), "push", "origin", "HEAD:main"],
                       check=True, capture_output=True, text=True, timeout=180)
        print(f"[publish] ok {pack.get('date')} items={len(out['items'])} img={len(used)}", flush=True)
    except Exception as e:
        print("[publish] 失败:", str(e)[:200], flush=True)


def fill_images(cfg, day):
    pack = load_pack(day)
    if not pack:
        return
    todo = [i for i, it in enumerate(pack["items"]) if not it.get("img")]
    if not todo:
        return

    def one(i):
        it = pack["items"][i]
        try:
            u = gen_image(cfg, it.get("image_prompt"), it["title"])
            if u:
                pack["items"][i]["img"] = u
                save_pack(pack)
        except Exception:
            pass

    with ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(one, todo))


def daily_loop():
    while True:
        try:
            cfg = load_cfg()
            if (cfg.get("api_key") or "").strip():
                p = load_pack()
                if not p or len(p.get("items") or []) < DAILY_MIN:
                    build_daily()
                elif any(not it.get("img") for it in p["items"]):
                    fill_images(cfg, p["date"])
                elif len(p.get("reserve") or []) < RESERVE_MIN:
                    _refill_reserve(cfg)
        except Exception:
            pass
        time.sleep(600)


def _gen_more(cfg, n, angle=""):
    src, content, usage, ms = ask_model(
        cfg, f"今天是 {today()}。再给 {n} 条不同角度的灵感，避免与已有点子重复。{angle}严格按 JSON 输出。",
        max_tokens=3800)
    return normalize(parse_json(content))[:n], usage


def _refill_reserve(cfg):
    """后台补货：储备不足时自动补一批，用满每日额度。同一时刻只跑一条补货线。"""
    if not REFILL_LOCK.acquire(blocking=False):
        return
    try:
        pack = load_pack()
        if not pack:
            return
        reserve = list(pack.get("reserve") or [])
        if len(reserve) >= RESERVE_MIN:
            return
        with ThreadPoolExecutor(max_workers=2) as ex:
            f1 = ex.submit(_gen_more, cfg, 3, "角度偏产品与运营、可对外交付的。")
            f2 = ex.submit(_gen_more, cfg, 3, "角度偏技术与内容、可内部复用的。")
            batch = []
            for f in (f1, f2):
                try:
                    batch += f.result()[0]
                except Exception as e:
                    print("[reserve] side failed:", str(e)[:120], flush=True)
        seen, uniq = set(), []
        for it in batch:
            k = (it.get("title") or "")[:10]
            if k in seen:
                continue
            seen.add(k); uniq.append(it)
        pack = load_pack() or pack
        pack["reserve"] = list(pack.get("reserve") or []) + uniq
        save_pack(pack)
        fill_images(cfg, pack["date"])
        print("[reserve] +%d -> %d" % (len(uniq), len(pack["reserve"])), flush=True)
    except Exception as e:
        print("[reserve] refill failed:", str(e)[:200], flush=True)
    finally:
        REFILL_LOCK.release()


def draw_more(cfg, n=3):
    """秒回：先取储备池；储备不足时同步补一批；后台继续补货。"""
    pack = load_pack()
    if not pack:
        more, _ = _gen_more(cfg, n)
        return more, 0, 0
    reserve = list(pack.get("reserve") or [])
    out = reserve[:n]
    reserve = reserve[n:]
    if len(out) < n:
        more, _ = _gen_more(cfg, n - len(out))
        out.extend(more)
    pack["reserve"] = reserve
    pack["items"].extend(out)
    pack["extra"] = int(pack.get("extra") or 0) + len(out)
    save_pack(pack)
    if len(reserve) < RESERVE_MIN:
        threading.Thread(target=_refill_reserve, args=(cfg,), daemon=True).start()
    threading.Thread(target=fill_images, args=(cfg, pack["date"]), daemon=True).start()
    return out, len(pack["items"]), len(reserve)


class H(BaseHTTPRequestHandler):
    server_version = "LingWorkbench/2.0"

    def log_message(self, *a):
        pass

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            return json.loads(self.rfile.read(n).decode("utf-8")) if n else {}
        except Exception:
            return {}

    def _loopback(self):
        return (self.client_address or ("",))[0] in ("127.0.0.1", "::1")

    def _authed(self):
        auth = self.headers.get("Authorization") or ""
        tok = auth[7:] if auth.startswith("Bearer ") else ""
        exp = TOKENS.get(tok)
        if not exp:
            return False
        if exp < time.time():
            TOKENS.pop(tok, None)
            return False
        return True

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/api/status":
            cfg = load_cfg()
            return self._json(200, {
                "locked": not self._authed(),
                "ark": bool((cfg.get("api_key") or "").strip() and
                            ((cfg.get("bot_id") or "").strip() or (cfg.get("model") or "").strip())),
                "image": bool((cfg.get("image_model") or "").strip()),
                "model": (cfg.get("model") or cfg.get("bot_id") or ""),
                "has_key": bool((cfg.get("api_key") or "").strip())})
        if p == "/api/daily":
            pack = load_pack()
            if not pack:
                cfg = load_cfg()
                if not (cfg.get("api_key") or "").strip():
                    return self._json(200, {"ok": False, "error": "未配置方舟 API Key", "need_cfg": True})
                if not BUILDING.is_set():
                    BUILDING.set()

                    def bg():
                        try:
                            build_daily()
                        except Exception as e:
                            print("[daily] build failed:", str(e)[:300], flush=True)
                            import traceback
                            traceback.print_exc()
                        finally:
                            BUILDING.clear()

                    threading.Thread(target=bg, daemon=True).start()
                return self._json(200, {"ok": True, "pending": True,
                                        "progress": PROGRESS.get("label", "正在生成今日灵感包")})
            return self._json(200, {"ok": True, "pack": pack, "theories": THEORIES})
        if p == "/api/usage":
            pk = load_pack()
            return self._json(200, {"usage": load_usage(),
                                    "reserve": len((pk or {}).get("reserve") or [])})
        if p.startswith("/api/img/"):
            return self._send_img(p.rsplit("/", 1)[-1])
        self._static(p)

    def do_HEAD(self):
        self._static(self.path.split("?")[0], head=True)

    def do_POST(self):
        p = self.path.split("?")[0]
        if p == "/api/unlock":
            b = self._body()
            if not verify_password(b.get("password")):
                return self._json(401, {"ok": False, "error": "密码不正确"})
            tok = secrets.token_urlsafe(24)
            TOKENS[tok] = time.time() + TOKEN_TTL
            return self._json(200, {"ok": True, "token": tok, "ttl": TOKEN_TTL})
        if p == "/api/inspire":
            if not (self._authed() or self._loopback()):
                return self._json(401, {"ok": False, "error": "未解锁"})
            b = self._body()
            try:
                cfg = load_cfg()
                items, base, left = draw_more(cfg, int(b.get("n") or 3))
                return self._json(200, {"ok": True, "items": items,
                                        "base": base, "reserve": left})
            except urllib.error.HTTPError as e:
                detail = ""
                try:
                    detail = e.read().decode("utf-8", "ignore")[:200]
                except Exception:
                    pass
                return self._json(200, {"ok": False, "error": f"方舟返回 {e.code}：{detail}"})
            except Exception as e:
                return self._json(200, {"ok": False, "error": str(e)[:200]})
        if p == "/api/config":
            b = self._body()
            if not verify_password(b.get("password")):
                return self._json(401, {"ok": False, "error": "密码不正确"})
            cfg = load_cfg()
            for k in ("api_key", "bot_id", "model", "image_model"):
                if k in b and b[k] is not None:
                    v = str(b[k]).strip()
                    if k == "image_model" and not v:
                        v = cfg.get("image_model") or "doubao-seedream-5-0-flash"
                    cfg[k] = v
            cfg["search"] = bool(b.get("search", True))
            CFG.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
            try:
                CFG.chmod(0o600)
            except Exception:
                pass
            threading.Thread(target=lambda: build_daily(force=True), daemon=True).start()
            return self._json(200, {"ok": True, "ark": bool((cfg.get("api_key") or "").strip())})
        if p == "/api/topup":
            if not (self._authed() or self._loopback()):
                return self._json(401, {"ok": False, "error": "未解锁"})
            threading.Thread(target=lambda: _refill_reserve(load_cfg()), daemon=True).start()
            pk = load_pack() or {}
            return self._json(200, {"ok": True, "reserve": len(pk.get("reserve") or [])})
        if p == "/api/rebuild":
            if not (self._authed() or self._loopback()):
                return self._json(401, {"ok": False, "error": "未解锁"})
            try:
                pack = build_daily(force=True)
                threading.Thread(target=lambda: _refill_reserve(load_cfg()), daemon=True).start()
                return self._json(200, {"ok": True, "pack": pack})
            except Exception as e:
                return self._json(200, {"ok": False, "error": str(e)[:200]})
        self._json(404, {"ok": False, "error": "not found"})

    def _send_img(self, name):
        if not re.fullmatch(r"[0-9a-f]{16}\.jpg", name):
            self.send_response(404)
            self.end_headers()
            return
        fp = CACHE / name
        if not fp.is_file():
            self.send_response(404)
            self.end_headers()
            return
        data = fp.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "max-age=86400")
        self.end_headers()
        self.wfile.write(data)

    def _static(self, p, head=False):
        if p in ("/", ""):
            p = "/v42/index.html"
        if p.endswith("/"):
            p += "index.html"
        f = (SITE / p.lstrip("/")).resolve()
        if not str(f).startswith(str(SITE.resolve())) or not f.is_file():
            self.send_response(404)
            self.end_headers()
            if not head:
                self.wfile.write(b"not found")
            return
        ctype = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                 ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
                 ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
                 ".woff2": "font/woff2"}.get(f.suffix.lower(), "application/octet-stream")
        data = f.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if not head:
            self.wfile.write(data)


def cli_build():
    cfg = load_cfg()
    if not (cfg.get("api_key") or "").strip() and not cfg.get("bot_id"):
        print("no key")
        return 2
    pack = build_daily(force=True)
    day = pack["date"]
    for _ in range(40):
        p = load_pack(day)
        if p and all(it.get("img") for it in p["items"]):
            break
        time.sleep(5)
    fill_images(cfg, day)
    p = load_pack(day) or {}
    if len(p.get("reserve") or []) < RESERVE_MIN:
        _refill_reserve(cfg)
    publish_static(day)
    print(f"daily {day}: items={len(p.get('items') or [])} "
          f"img={sum(1 for it in (p.get('items') or []) if it.get('img'))} "
          f"reserve={len(p.get('reserve') or [])}")
    return 0


if __name__ == "__main__":
    if "--build" in sys.argv:
        sys.exit(cli_build())
    load_cfg()
    threading.Thread(target=daily_loop, daemon=True).start()
    threading.Thread(target=lambda: _refill_reserve(load_cfg()), daemon=True).start()
    print(f"凌哥工作台 · http://127.0.0.1:{PORT}/v42/")
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
