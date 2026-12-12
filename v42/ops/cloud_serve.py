#!/usr/bin/env python3
# 凌哥工作台 · 云端灵感后端（veFaaS Web 应用）
# 与本机 serve.py 同口径：检索 + 分析 + 配图三合一；状态持久化在 TOS。
import hashlib
import hmac
import json
import os
import re
import sys
import threading
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from html import unescape as _html_unescape

try:
    import tos
except Exception:
    tos = None

# ---------------------------------------------------------------- 配置
DEFAULT_PASSWORD = "zl888888"
DEFAULT_MODEL = "doubao-seed-2-1-pro-260628"
DEFAULT_IMAGE_EP = "ep-20261212052118-fbn2s"
ARK_BASE = os.environ.get("ARK_BASE", "https://ark.cn-beijing.volces.com/api/v3")
TOS_ENDPOINT = os.environ.get("TOS_ENDPOINT", "tos-cn-beijing.volces.com")
TOS_REGION = os.environ.get("TOS_REGION", "cn-beijing")
TOS_BUCKET = os.environ.get("TOS_BUCKET", "")
K_CFG, K_PACK, K_USAGE, K_IMG = "config/ark.json", "daily/daily-%s.json", "usage/usage-%s.json", "img/%s"

DAILY_MIN, DAILY_MAX = 6, 9
GEN_MAX, SHOW_MAX, RESERVE_MIN = 15, 9, 6

TOKENS = {}
LOCK = threading.Lock()
BUILDING = threading.Event()
BUILD_START = [0.0]
PROGRESS = {"label": ""}
USAGE_LOCK = threading.Lock()
REFILL_LOCK = threading.Lock()

try:
    _tos = tos.TosClientV2(os.environ["TOS_AK"], os.environ["TOS_SK"],
                           TOS_ENDPOINT, TOS_REGION) if tos else None
except Exception:
    _tos = None
_LOCAL = __import__("pathlib").Path(os.environ.get("DATA_DIR", "/tmp/ling-data"))

THEORIES = {
    "ansoff": {"n": "安索夫矩阵", "d": "现有/新产品 × 现有/新市场，判定复用、重组还是新做"},
    "vrio":   {"n": "VRIO 资源观", "d": "价值/稀缺/难模仿/组织支撑，判断凭什么别人做不了"},
    "jtbd":   {"n": "待办任务 JTBD", "d": "用户真正雇它去完成什么，而不是它是什么功能"},
    "bayes":  {"n": "贝叶斯更新", "d": "先验判断 + 新证据 → 后验概率，决定该更信还是更不信"},
    "ice":    {"n": "ICE 打分", "d": "Impact 影响 × Confidence 信心 × Ease 容易度"},
    "triz":   {"n": "TRIZ 矛盾矩阵", "d": "把两难矛盾转成可组合的发明方向"},
    "kano":   {"n": "Kano 模型", "d": "基本型 / 期望型 / 兴奋型需求，判断满足哪一层"},
    "scurve": {"n": "S 曲线", "d": "技术或品类的成熟阶段，决定现在进场还是等"},
    "grade":  {"n": "证据分级", "d": "A 已核实 / B 单一来源 / C 未找到，标清结论强度"},
    "sem":    {"n": "结构方程路径", "d": "潜变量之间的路径假设，用于设计可测量的验证"},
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


# ---------------------------------------------------------------- TOS 存储
def _tos_get(key):
    if _tos is None:
        f = _LOCAL / key
        return f.read_bytes() if f.exists() else None
    try:
        return _tos.get_object(TOS_BUCKET, key).read()
    except tos.exceptions.TosServerError as e:
        if e.status_code == 404:
            return None
        raise


def _tos_put(key, data):
    if _tos is None:
        f = _LOCAL / key
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(data)
        return
    _tos.put_object(TOS_BUCKET, key, content=data)


def _sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def load_cfg():
    raw = _tos_get(K_CFG)
    if raw:
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            pass
    cfg = {
        "password_hash": _sha(os.environ.get("PASSWORD") or DEFAULT_PASSWORD),
        "api_key": os.environ.get("ARK_API_KEY", ""),
        "bot_id": os.environ.get("BOT_ID", ""),
        "model": os.environ.get("MODEL") or DEFAULT_MODEL,
        "image_model": os.environ.get("IMAGE_MODEL") or DEFAULT_IMAGE_EP,
        "search": True,
    }
    _tos_put(K_CFG, json.dumps(cfg, ensure_ascii=False).encode("utf-8"))
    return cfg


def verify_password(pw):
    return hmac.compare_digest(_sha(pw or ""), load_cfg().get("password_hash", ""))


def today():
    return (datetime_utcnow() + _timedelta(hours=8)).date().isoformat()


from datetime import datetime as _dt, timedelta as _timedelta  # noqa: E402


def datetime_utcnow():
    return _dt.utcnow()


def pack_path(day):
    return K_PACK % day


def load_pack(day=None):
    raw = _tos_get(pack_path(day or today()))
    if not raw:
        return None
    try:
        return json.loads(raw.decode("utf-8"))
    except Exception:
        return None


def save_pack(pack):
    _tos_put(pack_path(pack["date"]),
             json.dumps(pack, ensure_ascii=False, indent=1).encode("utf-8"))


def usage_path(day=None):
    return K_USAGE % (day or today())


def load_usage(day=None):
    raw = _tos_get(usage_path(day))
    if raw:
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            pass
    return {"calls": 0, "in": 0, "out": 0, "search": 0, "images": 0}


def bump_usage(**kw):
    with USAGE_LOCK:
        u = load_usage()
        for k, v in kw.items():
            u[k] = (u.get(k) or 0) + int(v)
        _tos_put(usage_path(), json.dumps(u, ensure_ascii=False).encode("utf-8"))


# ---------------------------------------------------------------- HTTP 基础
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


# ---------------------------------------------------------------- 模型调用
def _post_retry(url, body, key, timeout, tries=2):
    last = None
    for i in range(tries):
        try:
            return _post(url, body, key, timeout=timeout)
        except Exception as e:
            last = e
            print(f"[ark] attempt {i + 1} failed: {str(e)[:120]}", flush=True)
            time.sleep(2 + i * 3)
    raise last


def ask_model(cfg, prompt, max_tokens=6000, temp=0.85, use_tool=True):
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
        if use_tool and cfg.get("search", True):
            body["tools"] = [WEBSEARCH_TOOL]
            body["max_tool_calls"] = 4
    t0 = time.time()
    data = _post_retry(url, body, key, timeout=200)
    usage = _usage(data)

    # 工具轮：只做一轮检索，回填后去掉 tools 让模型直接出最终答案
    if not bot and use_tool and cfg.get("search", True):
        msg = data["choices"][0]["message"]
        tcs = msg.get("tool_calls") or []
        used = 0
        if tcs:
            msgs.append({"role": "assistant", "content": None, "tool_calls": tcs})
            for tc in tcs:
                fn = (tc.get("function") or {}).get("name", "")
                try:
                    args = json.loads((tc.get("function") or {}).get("arguments") or "{}")
                except Exception:
                    args = {}
                q = args.get("query") or args.get("q") or ""
                if fn != "web_search" or not q:
                    msgs.append({"role": "tool", "tool_call_id": tc.get("id", "call_x"),
                                 "content": '{"query":"","results":[]}'})
                    continue
                used += 1
                res = web_search_http(q)
                msgs.append({"role": "tool", "tool_call_id": tc.get("id", f"call_{used}"),
                             "content": json.dumps(res, ensure_ascii=False)[:2000]})
        if used:
            usage["search"] = used
            final_body = dict(body)
            final_body.pop("tools", None)
            final_body.pop("max_tool_calls", None)
            final_body["messages"] = msgs
            data = _post_retry(url, final_body, key, timeout=200)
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
            sc = {k2: max(0, min(100, int(sc.get(k2, 50))))
                  for k2 in ("evidence", "fit", "ease", "falsify")}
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


# ---------------------------------------------------------------- 每日构建
def daily_prompt(day):
    wd = "一二三四五六日"[__import__("datetime").date.fromisoformat(day).weekday()]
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
        try:
            src, content, usage, ms = ask_model(cfg, daily_prompt(day), max_tokens=8000)
        except Exception as e1:
            print("[daily] tool run failed, fallback no-tool:", str(e1)[:150], flush=True)
            src, content, usage, ms = ask_model(cfg, daily_prompt(day),
                                                max_tokens=8000, use_tool=False)
        obj = parse_json(content)
        all_items = normalize(obj)[:GEN_MAX]
        if len(all_items) < DAILY_MIN:
            raise RuntimeError(f"条数不足：{len(all_items)}")
        items = all_items[:SHOW_MAX]
        reserve = all_items[SHOW_MAX:]
        pack = {
            "date": day,
            "generated_at": datetime_utcnow().strftime("%H:%M"),
            "engine": "火山方舟 · " + ("智能体" if src == "bot" else (cfg.get("model") or "model")),
            "search": bool(cfg.get("search", True)),
            "usage": usage, "ms": ms,
            "signals": [s for s in (obj.get("signals") or []) if isinstance(s, dict)][:10],
            "items": items,
            "reserve": reserve,
            "extra": 0,
            "observer": obj.get("observer") or {},
            "theories": sorted({t for it in all_items for t in it["theory"]}),
        }
        save_pack(pack)
    threading.Thread(target=fill_images, args=(cfg, day), daemon=True).start()
    return pack


def gen_image(cfg, prompt, seed_text):
    key = (cfg.get("api_key") or "").strip()
    model = (cfg.get("image_model") or "").strip()
    if not model:
        return ""
    name = hashlib.md5((model + seed_text).encode("utf-8")).hexdigest()[:16] + ".jpg"
    if _tos_get(K_IMG % name):
        return f"/api/img/{name}"
    p = ("电影级概念艺术，深色氛围，紫金光线，细节丰富，留白构图；"
         "画面中不要出现任何文字、字幕、水印、logo、英文。" + (prompt or seed_text))[:600]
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
        img_bytes = r.read()
    _tos_put(K_IMG % name, img_bytes)
    bump_usage(images=1)
    return f"/api/img/{name}"


def fill_images(cfg, day):
    pack = load_pack(day)
    if not pack:
        return
    todo = [("items", i) for i, it in enumerate(pack.get("items") or []) if not it.get("img")]
    todo += [("reserve", i) for i, it in enumerate(pack.get("reserve") or []) if not it.get("img")]
    if not todo:
        return

    def one(bi):
        bucket, i = bi
        it = pack[bucket][i]
        try:
            u = gen_image(cfg, it.get("image_prompt"), it["title"])
            if u:
                cur = load_pack(day)
                if cur and i < len(cur.get(bucket) or []):
                    cur[bucket][i]["img"] = u
                    save_pack(cur)
        except Exception:
            pass

    with ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(one, todo))


def _topup_images():
    if not REFILL_LOCK.acquire(blocking=False):
        return
    try:
        pack = load_pack()
        if not pack:
            return
        day = pack["date"]
        todo = [("items", i) for i, it in enumerate(pack.get("items") or []) if not it.get("img")]
        todo += [("reserve", i) for i, it in enumerate(pack.get("reserve") or []) if not it.get("img")]
        todo = todo[:6]
        cfg = load_cfg()
        for bucket, i in todo:
            it = pack[bucket][i]
            try:
                u = gen_image(cfg, it.get("image_prompt"), it["title"])
                if u:
                    cur = load_pack(day)
                    if cur and i < len(cur.get(bucket) or []):
                        cur[bucket][i]["img"] = u
                        save_pack(cur)
            except Exception:
                pass
    finally:
        REFILL_LOCK.release()


def _titles_of(pack):
    out = []
    for it in (pack.get("items") or []) + (pack.get("reserve") or []):
        t = (it.get("title") or "").strip()
        if t:
            out.append(t)
    return out


def _gen_more(cfg, n, angle="", avoid=None):
    avoid = avoid or []
    ban = ""
    if avoid:
        ban = "\n【已有标题·严禁重复或改写后重复】\n" + "\n".join("- " + t for t in avoid[:40])
    src, content, usage, ms = ask_model(
        cfg, f"今天是 {today()}。再给 {n} 条与已有全部不同、角度新鲜的灵感。{angle}"
             f"{ban}\n标题必须与上面任何一条都明显不同（不许换词重复）。严格按 JSON 输出。",
        max_tokens=3800)
    got = normalize(parse_json(content))
    seen = {(t or "")[:12] for t in avoid}
    out = []
    for it in got:
        k = (it.get("title") or "")[:12]
        if k and k in seen:
            continue
        seen.add(k)
        out.append(it)
        if len(out) >= n:
            break
    return out, usage


def _refill_reserve(cfg):
    if not REFILL_LOCK.acquire(blocking=False):
        return
    try:
        pack = load_pack()
        if not pack:
            return
        reserve = list(pack.get("reserve") or [])
        if len(reserve) >= RESERVE_MIN:
            return
        avoid = _titles_of(pack)
        with ThreadPoolExecutor(max_workers=2) as ex:
            f1 = ex.submit(_gen_more, cfg, 3, "角度偏产品与运营、可对外交付的。", avoid)
            f2 = ex.submit(_gen_more, cfg, 3, "角度偏技术与内容、可内部复用的。", avoid)
            batch = []
            for f in (f1, f2):
                try:
                    batch += f.result()[0]
                except Exception as e:
                    print("[reserve] side failed:", str(e)[:120], flush=True)
        seen, uniq = {(t or "")[:12] for t in _titles_of(pack)}, []
        for it in batch:
            k = (it.get("title") or "")[:12]
            if k in seen:
                continue
            seen.add(k)
            uniq.append(it)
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
    pack = load_pack()
    if not pack:
        more, _ = _gen_more(cfg, n)
        return more, 0, 0
    reserve = list(pack.get("reserve") or [])
    out = reserve[:n]
    reserve = reserve[n:]
    if len(out) < n:
        more, _ = _gen_more(cfg, n - len(out), avoid=_titles_of(pack) + [i.get("title") for i in out])
        out.extend(more)
    pack["reserve"] = reserve
    pack["items"].extend(out)
    pack["extra"] = int(pack.get("extra") or 0) + len(out)
    save_pack(pack)
    if len(reserve) < RESERVE_MIN:
        threading.Thread(target=_refill_reserve, args=(cfg,), daemon=True).start()
    threading.Thread(target=fill_images, args=(cfg, pack["date"]), daemon=True).start()
    return out, len(pack["items"]), len(reserve)


# ---------------------------------------------------------------- HTTP 路由
class H(BaseHTTPRequestHandler):
    server_version = "LingCloud/1.0"

    def log_message(self, *a):
        pass

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        try:
            return json.loads(self.rfile.read(n).decode("utf-8")) if n else {}
        except Exception:
            return {}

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

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        p = self.path.split("?")[0]
        if p in ("/", "/health"):
            return self._json(200, {"ok": True, "service": "ling-cloud"})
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
            if pack and len(pack.get("items") or []) >= DAILY_MIN:
                if any(not it.get("img") for it in pack.get("items") or []):
                    threading.Thread(target=_topup_images, daemon=True).start()
                return self._json(200, {"ok": True, "pack": pack, "theories": THEORIES})
            cfg = load_cfg()
            if not (cfg.get("api_key") or "").strip():
                return self._json(200, {"ok": False, "need_cfg": True})
            if BUILDING.is_set() and time.time() - BUILD_START[0] < 540:
                return self._json(200, {"ok": True, "pending": True, "why": "building"})
            BUILDING.set()
            BUILD_START[0] = time.time()
            try:
                pack = build_daily(force=True)
            except Exception as e:
                print("[daily] build failed:", str(e)[:300], flush=True)
                return self._json(200, {"ok": False, "error": str(e)[:200]})
            finally:
                BUILDING.clear()
            return self._json(200, {"ok": True, "pack": pack, "theories": THEORIES})
        if p == "/api/usage":
            pk = load_pack()
            return self._json(200, {"usage": load_usage(),
                                    "reserve": len((pk or {}).get("reserve") or [])})
        if p.startswith("/api/img/"):
            return self._send_img(p.rsplit("/", 1)[-1])
        self._json(404, {"ok": False, "error": "not found"})

    def _send_img(self, name):
        if not re.fullmatch(r"[0-9a-f]{16}\.jpg", name):
            return self._json(404, {"ok": False})
        raw = _tos_get(K_IMG % name)
        if not raw:
            return self._json(404, {"ok": False})
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "public, max-age=86400")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):
        p = self.path.split("?")[0]
        if p == "/api/unlock":
            b = self._body()
            if not verify_password(b.get("password")):
                return self._json(401, {"ok": False, "error": "密码不正确"})
            tok = __import__("secrets").token_urlsafe(24)
            TOKENS[tok] = time.time() + 12 * 3600
            return self._json(200, {"ok": True, "token": tok})
        if p == "/api/inspire":
            if not self._authed():
                return self._json(401, {"ok": False, "error": "未解锁"})
            b = self._body()
            try:
                cfg = load_cfg()
                items, base, left = draw_more(cfg, int(b.get("n") or 3))
                return self._json(200, {"ok": True, "items": items,
                                        "base": base, "reserve": left})
            except Exception as e:
                return self._json(200, {"ok": False, "error": str(e)[:200]})
        if p == "/api/topup":
            # 同步补货：FC 在响应后会冻结后台线程，必须让请求本身把活干完
            cfg = load_cfg()
            pk = load_pack() or {}
            try:
                if any(not it.get("img") for it in pk.get("items") or []):
                    _topup_images()
                if len(pk.get("reserve") or []) < RESERVE_MIN:
                    _refill_reserve(cfg)
            except Exception as e:
                print("[topup] failed:", str(e)[:200], flush=True)
            pk = load_pack() or {}
            return self._json(200, {"ok": True,
                                    "reserve": len(pk.get("reserve") or []),
                                    "imgs": sum(1 for it in pk.get("items") or [] if it.get("img"))})
        if p == "/api/rebuild":
            if not self._authed():
                return self._json(401, {"ok": False, "error": "未解锁"})
            try:
                pack = build_daily(force=True)
                threading.Thread(target=lambda: _refill_reserve(load_cfg()), daemon=True).start()
                return self._json(200, {"ok": True, "pack": pack})
            except Exception as e:
                return self._json(200, {"ok": False, "error": str(e)[:200]})
        self._json(404, {"ok": False, "error": "not found"})


if __name__ == "__main__":
    load_cfg()
    port = int(os.environ.get("PORT", "8000"))
    print(f"ling-cloud on 0.0.0.0:{port}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()
