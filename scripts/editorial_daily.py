#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""凌哥创作编辑部 · 每日生产脚本（凌哥工作台 V42 · 04 创作编辑部）

每天北京时间 08:12 运行，完整走一遍「编辑部」流水线：
  1. 扫描最近 32 条旧作，三模型独立各出 12 条候选（36 条）
  2. 本地预筛到 20 条，总编定稿 9 题（人生/产业/历史/成长/思考 = 2/2/1/2/2）
  3. 红队逐条挑战 → 总编按红队意见修订
  4. 9 题表达包（标题/口播四档/SEO/简介/标签）
  5. 3 批配音导演校准口播，3 批视觉导演出 4 镜分镜与动画建议
  6. 质量审查员终审，按 QC 的原句替换回改
  7. 仅给优先拍摄的 Top3 选题各生成 3:4 与 16:9 封面各 1 张（共 6 张）；其余保留文案
  8. 写入 v42/data/editorial-daily/（latest.json / latest.js / 日期档案 / 审计）

调用优先级（用户铁律）：
  ① 本机存在 `ve arkcli` 时，优先走 Agent Plan 套餐额度（AFP），并记录调用前后快照；
  ② GitHub Actions 等无 ve 环境，只有在 ARK_API_KEY 存在且 ARK_FREE_ONLY_CONFIRMED=1
     时，才使用 Ark API Key 通道；
  ③ 不主动切换按量现金付费通道；所有模型/失败/替换尝试写入 audit.json。
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import traceback
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
V42 = ROOT / "v42"
OUT = V42 / "data" / "editorial-daily"
WORKS_FILE = V42 / "data" / "observe-daily" / "source" / "douyin-works.json"
TZ = dt.timezone(dt.timedelta(hours=8))

LINE_ORDER = ["人生", "产业", "历史", "成长", "思考"]
LINE_QUOTA = {"人生": 2, "产业": 2, "历史": 1, "成长": 2, "思考": 2}
SHORTLIST_QUOTA = {"人生": 4, "产业": 4, "历史": 3, "成长": 5, "思考": 4}

DISCOVERY = [
    ("glm", "glm-5.4", "偏结构、系统与人生选择"),
    ("deepseek", "deepseek-v4.1-flash", "偏产业、组织与历史演化"),
    ("mini", "doubao-seed-2.0-mini", "偏成长、认知与反常识"),
]
TEXT_CHAINS = {
    "chief": ["doubao-seed-2.0-mini", "deepseek-v4.1-flash", "glm-5.4"],
    "redteam": ["glm-5.4", "deepseek-v4.1-flash", "doubao-seed-2.0-mini"],
    "revise": ["doubao-seed-2.0-mini", "glm-5.4", "deepseek-v4.1-flash"],
    "copy": ["deepseek-v4.1-flash", "doubao-seed-2.0-mini", "glm-5.4"],
    "oral": ["doubao-seed-2.0-mini", "deepseek-v4.1-flash", "glm-5.4"],
    "visual": ["glm-5.4", "deepseek-v4.1-flash", "doubao-seed-2.0-mini"],
    "qc": ["deepseek-v4.1-flash", "glm-5.4", "doubao-seed-2.0-mini"],
}
IMAGE_CHAIN = ["doubao-seedream-5.0-flash", "doubao-seedream-5.5", "doubao-seedream-5.0-pro"]
BANNED = ["惠州城市职业学院", "直播卖货", "带货", "流量密码", "标题党"]

ROLES_TEMPLATE = [
    ("01", "思想研究员", "找反常识现象、隐蔽机制、认知冲突", "3 个模型独立提交", "36 条独立候选"),
    ("02", "选题策划师", "五条主线独立挖掘，不做流量题", "glm-5.4 / deepseek-v4.1-flash / doubao-seed-2.0-mini", "人生/产业/历史/成长/思考"),
    ("03", "红队专家", "挑战观点、找反例、查逻辑漏洞", "glm-5.4", "9 条挑战"),
    ("04", "内容总编", "去重、定稿、按红队意见修订", "doubao-seed-2.0-mini", "9 题定稿"),
    ("05", "话术专家", "开场、转折、关键表达、结尾", "deepseek-v4.1-flash", "每题 4 档口播 + 金句"),
    ("06", "标题专家", "主标题、副标题、系列命名", "deepseek-v4.1-flash", "每题 5 角度主标题 + 3 副标题"),
    ("07", "SEO 专家", "搜索词、简介、话题标签", "deepseek-v4.1-flash", "抖音/视频号/YouTube 三套简介"),
    ("08", "视觉导演", "分镜、动画、图形、场景选择", "glm-5.4", "每题 4 镜分镜 + 程序动画建议"),
    ("09", "封面设计师", "底图、构图、色彩、平台适配", "Seedream 5.0 Flash + Pillow", "Top3 的 3:4/16:9 共 6 张"),
    ("10", "视频制作师", "场景素材与程序动画，不滥用图生视频", "程序动画优先（SVG/Canvas）", "9 套可执行动效方案"),
    ("11", "配音导演", "普通话口播、情绪、节奏与停顿", "doubao-seed-2.0-mini", "30/60/90/深度口播校准 + 配音提示"),
    ("12", "质量审查员", "事实、逻辑、画面与话术一致性", "deepseek-v4.1-flash", "9 题终审"),
]

DEFAULT_WORKS = [
    "0.7%→97.4%：戚继光用算法逆转抗倭",
    "真正拉开人与人差距的，是这个0.284",
    "一个决定，为什么越想越乱？",
    "个人工作台：思考、实践、反思",
    "AI越多你越忙？因为你还在当人工接口",
    "决策模拟EP1：选对最关键的路",
    "沙盘里拿第一，上岗就翻车",
]


class EditorError(RuntimeError):
    pass


def now_iso() -> str:
    return dt.datetime.now(TZ).replace(microsecond=0).isoformat()


def today() -> str:
    return dt.datetime.now(TZ).date().isoformat()


def write_json(path: pathlib.Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def load_json(path: pathlib.Path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def strip_code(text: str) -> str:
    s = str(text or "").strip()
    s = re.sub(r"^\s*```(?:json)?\s*", "", s)
    s = re.sub(r"\s*```\s*$", "", s)
    return s


def clean_json(text: str):
    s = strip_code(text)
    try:
        return json.loads(s)
    except Exception:
        m = re.search(r"\{[\s\S]*\}", s)
        if m:
            candidate = m.group(0)
            return json.loads(candidate)
        raise


def json_compact(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def chinese_len(s: str) -> int:
    return len(re.sub(r"\s+", "", str(s or "")))


def ark_cli_env() -> dict:
    env = os.environ.copy()
    env.update({
        "VE_CALLER_TYPE": "ai_agent",
        "VE_CALLER_NAME": "doubao-main",
        "VE_SKILL_NAME": "volcengine-ark",
        "ARKCLI_NO_UPDATE_NOTIFIER": "1",
        "ARKCLI_NO_TUI": "1",
        "ARKCLI_NO_GALLERY": "1",
    })
    return env


def api_allowed() -> bool:
    return bool(os.environ.get("ARK_API_KEY")) and os.environ.get("ARK_FREE_ONLY_CONFIRMED") == "1"


def clean_works_title(desc: str) -> str:
    s = re.split(r"[#＃]", str(desc or ""))[0]
    s = re.sub(r"\s+", " ", s).strip()
    return s[:52]


def refresh_existing_works():
    """先用旧脚本的公开接口抓一次抖音作品（纯抓取，不调用模型、不耗额度）；失败则用归档。"""
    if not WORKS_FILE.exists():
        return {"live": False, "error": "archive missing"}
    try:
        sys.path.insert(0, str(ROOT / "scripts"))
        import observe_daily  # type: ignore
        snap = observe_daily.load_source()
        works, log = observe_daily.fetch_douyin(snap, timeout=15)
        return {"live": bool(log.get("live")), "source": log.get("source"), "fetched": len(works),
                "error": log.get("error")}
    except Exception as e:
        return {"live": False, "source": "archive", "error": f"{type(e).__name__}: {str(e)[:160]}"}


def load_existing_works():
    data = load_json(WORKS_FILE)
    works = []
    if isinstance(data, dict) and isinstance(data.get("works"), list):
        works = data["works"]
    elif isinstance(data, list):
        works = data
    if works:
        lines = []
        for w in works[:32]:
            date = str(w.get("create_time") or "")[:10]
            lines.append(f"- {date}｜{clean_works_title(w.get('desc') or w.get('original_title') or '')}")
        return "\n".join(lines), len(works[:32]), "v42/data/observe-daily/source/douyin-works.json", [w.get("desc", "") for w in works[:32]]
    lines = [f"- {t}" for t in DEFAULT_WORKS]
    return "\n".join(lines), len(DEFAULT_WORKS), "内置旧作兜底清单", DEFAULT_WORKS


def works_keywords(titles) -> str:
    out = []
    for t in titles:
        t = clean_works_title(t)
        if 5 <= len(t) <= 26:
            out.append(t)
        elif t:
            out.append(t[:18])
    return "；".join(out[:12]) if out else "个人工作台；决策模拟；系统思维"


def snapshot_plan():
    ve = shutil.which("ve")
    if not ve:
        return None
    try:
        r = subprocess.run([ve, "arkcli", "usage", "plan", "--format", "json"],
                           env=ark_cli_env(), capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            return None
        obj = json.loads(r.stdout)
        items = obj.get("items") or []
        plan = next((x for x in items if x.get("product") == "agent-plan"), items[0] if items else None)
        if not plan:
            return None
        periods = {}
        for p in plan.get("periods") or []:
            periods[p.get("label")] = {
                "used": p.get("used"), "total": p.get("total"),
                "percent": round(float(p.get("percent") or 0), 2), "reset_at": p.get("reset_at"),
            }
        viewer = obj.get("viewer") or {}
        return {"profile": viewer.get("profile"), "periods": periods}
    except Exception:
        return None


def snapshot_free():
    ve = shutil.which("ve")
    if not ve:
        return {}
    try:
        r = subprocess.run([ve, "arkcli", "usage", "balance", "--format", "json"],
                           env=ark_cli_env(), capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            return {}
        obj = json.loads(r.stdout)
        out = {}
        for it in (obj.get("items") or []):
            m = it.get("model") or it.get("display_name") or ""
            if not m:
                continue
            rem = None
            fu = it.get("free_usage")
            if isinstance(fu, dict) and fu.get("remaining") is not None:
                rem = fu.get("remaining")
            for pk in it.get("resource_packs") or []:
                if pk.get("type") == "FreeInference":
                    rem = (rem or 0) + int(pk.get("remaining") or 0)
            if rem is not None:
                out[str(m).replace("-", "-")] = rem
        return out
    except Exception:
        return {}


def period_flat(snap):
    if not snap:
        return None
    return {k: {"used": v.get("used"), "total": v.get("total")} for k, v in (snap.get("periods") or {}).items()}


def plan_delta(before, after):
    if not before or not after:
        return None
    out = {}
    for k in ("5h", "weekly", "monthly"):
        b = (before.get("periods") or {}).get(k, {}).get("used")
        a = (after.get("periods") or {}).get(k, {}).get("used")
        if b is not None and a is not None:
            out[k] = round(float(a) - float(b), 4)
    return out


class Editor:
    def __init__(self, date_str: str, force: bool = False):
        self.date = date_str
        self.force = force
        self.started_at = now_iso()
        self.ve = shutil.which("ve")
        self.mode = "arkcli-plan" if self.ve else ("ark-api-key" if api_allowed() else "unavailable")
        self.audit = {
            "date": date_str,
            "mode": self.mode,
            "started_at": self.started_at,
            "call_log": [],
            "image_log": [],
            "failed_or_replaced_attempts": [],
            "total_text_tokens": 0,
        }
        self.models_used = {}
        self.plan_before = snapshot_plan()
        self.free_before = snapshot_free()

    # ---------------- 日志 ----------------
    def fail_log(self, stage: str, model: str, error: str) -> None:
        self.audit["failed_or_replaced_attempts"].append({
            "stage": stage, "model": model, "error": str(error)[-320:],
        })

    def text_call(self, stage: str, role: str, prompt: str, models: list, max_tokens: int = 4500,
                  timeout: int = 220):
        """优先 ve arkcli（Agent Plan）；无 ve 且设有 ARK_API_KEY + 免费确认时走 API。"""
        if not models:
            raise EditorError(f"{stage}: no text models configured")
        instructions = (
            "你是凌哥决策模拟·AI创作编辑部的一员。只输出合法 JSON，不要 markdown 代码围栏，不要解释。"
            "语言面向普通人：短句、具体、不堆术语、不喊口号、不编数据、不贩卖焦虑；"
            "不出现任何学校、带货、直播卖货、敏感现实政治。"
        )
        if self.ve:
            for model in models:
                for attempt in range(2):
                    t0 = time.monotonic()
                    cmd = [self.ve, "arkcli", "+chat", "--model", model, "--format", "json",
                           "--no-progress", "--thinking", "disabled",
                           "--max-output-tokens", str(max_tokens),
                           "--instructions", instructions, prompt]
                    try:
                        r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=timeout)
                        elapsed = round(time.monotonic() - t0, 2)
                        if r.returncode == 0 and r.stdout.strip():
                            try:
                                envelope = json.loads(r.stdout)
                                content = envelope.get("content") or ""
                                usage = envelope.get("usage") or {}
                                if not content:
                                    raise ValueError("empty content")
                                tokens = int(usage.get("total_tokens") or 0)
                                self.audit["total_text_tokens"] += tokens
                                rec = {
                                    "stage": stage, "role": role, "model": envelope.get("model") or model,
                                    "requested_model": model, "source": "agent-plan",
                                    "usage": usage, "tokens": tokens, "elapsed_s": elapsed,
                                    "prompt_chars": len(prompt), "output_chars": len(content),
                                }
                                self.audit["call_log"].append(rec)
                                self.models_used[stage] = envelope.get("model") or model
                                return content, rec
                            except Exception as e:
                                self.fail_log(stage, model, f"parse stdout: {e}")
                        else:
                            err = (r.stderr or r.stdout or "")[-320:]
                            self.fail_log(stage, model, f"arkcli rc={r.returncode}: {err}")
                            if "503" not in err and "timeout" not in err.lower():
                                break
                    except subprocess.TimeoutExpired:
                        self.fail_log(stage, model, "arkcli timeout")
                        break
                    except Exception as e:
                        self.fail_log(stage, model, f"{type(e).__name__}: {e}")
                    time.sleep(2 + attempt * 3)
        if api_allowed():
            api_models = []
            for m in models:
                if m not in api_models:
                    api_models.append(m)
            for model in api_models:
                t0 = time.monotonic()
                try:
                    body = {
                        "model": model,
                        "messages": [{"role": "system", "content": instructions},
                                     {"role": "user", "content": prompt}],
                        "max_tokens": max_tokens, "temperature": 0.65,
                    }
                    req = urllib.request.Request(
                        "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
                        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                        headers={"Authorization": "Bearer " + os.environ["ARK_API_KEY"],
                                 "Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=timeout) as resp:
                        out = json.load(resp)
                    content = out["choices"][0]["message"]["content"]
                    usage = out.get("usage") or {}
                    tokens = int(usage.get("total_tokens") or 0)
                    self.audit["total_text_tokens"] += tokens
                    rec = {
                        "stage": stage, "role": role, "model": out.get("model") or model,
                        "requested_model": model, "source": "ark-api-key",
                        "usage": usage, "tokens": tokens,
                        "elapsed_s": round(time.monotonic() - t0, 2),
                        "prompt_chars": len(prompt), "output_chars": len(content),
                    }
                    self.audit["call_log"].append(rec)
                    self.models_used[stage] = out.get("model") or model
                    return content, rec
                except Exception as e:
                    self.fail_log(stage, f"api:{model}", f"{type(e).__name__}: {e}")
                    time.sleep(2)
        raise EditorError(f"{stage}: 所有文本模型调用失败；详见 audit.failed_or_replaced_attempts")

    def validated_json(self, stage: str, role: str, prompt: str, models: list, validator,
                       max_tokens: int = 4500, attempts: int = 3):
        # 成功结果落盘缓存：同一日期重跑时中断续跑，不重复消耗模型额度
        cache_dir = OUT / self.date / ".cache"
        cache_dir.mkdir(parents=True, exist_ok=True)
        ckey = hashlib.sha1((stage + "|" + prompt + "|" + ",".join(models) + f"|{max_tokens}").encode("utf-8")).hexdigest()[:16]
        cpath = cache_dir / f"{stage}-{ckey}.json"
        if cpath.exists():
            try:
                cached = json.loads(cpath.read_text(encoding="utf-8"))
                rec = dict(cached.get("rec") or {})
                rec["cached"] = True
                self.audit["total_text_tokens"] += int(rec.get("tokens") or (rec.get("usage") or {}).get("total_tokens") or 0)
                self.audit["call_log"].append(rec)
                self.models_used[stage] = rec.get("model") or self.models_used.get(stage) or (models[0] if models else "")
                return cached["val"], rec
            except Exception:
                pass
        last = None
        for attempt in range(attempts):
            # 同一模型连续产出坏 JSON 时，下一轮自动换链上的下一个模型（保持原有优先级）
            chain = models[attempt % len(models):] + models[:attempt % len(models)] if models else models
            p = prompt if attempt == 0 else prompt + f"\n\n【上次输出未通过校验】{last}。请严格按 JSON 结构重写，只输出合法 JSON，确保引号转义与逗号完整。"
            content, rec = self.text_call(stage, role, p, chain, max_tokens=max_tokens)
            try:
                obj = clean_json(content)
                val = validator(obj)
                try:
                    cpath.write_text(json.dumps({"val": val, "rec": rec}, ensure_ascii=False), encoding="utf-8")
                except Exception:
                    pass
                return val, rec
            except Exception as e:
                last = str(e)[:220]
                self.fail_log(stage, rec.get("model", chain[0]), f"schema invalid: {last}")
        raise EditorError(f"{stage}: 连续 {attempts} 次输出未通过校验：{last}")

    # ---------------- 1. 三路独立找题 ----------------
    def discovery_prompt(self, perspective: str, works_text: str) -> str:
        return """你是「凌哥决策模拟·AI创作编辑部」的**思想研究员 + 选题策划师**。
你服务的作者是凌哥：数学系出身，长期研究决策模拟、系统思维与产业变化，面向普通观众做有思想增量的短视频口播。凌哥决定思想方向，你负责拓展思想、挑战观点、提高表达质量。

【五条思想主线】人生、产业、历史、成长、思考。
【唯一选题标准】思想新颖性、机制解释力、逻辑严谨性、现实意义、普通人能否理解。不要按热搜、流量、点赞数选题；不要标题党；不要贩卖焦虑；不要空泛鸡汤；不要编造数据或案例。历史类聚焦技术、组织、城市、制度演化的一般机制，远离敏感现实政治。不要提任何学校、带货、直播卖货。

【必须避重与主动深化】下面是凌哥已发布的旧作标题（按发布时间倒序）。你给出的每个候选必须标注 relation：
- 全新：与旧作不重复；
- 深化《旧作关键词》：在旧观点上更进一步；
- 推翻《旧作关键词》：挑战或修正自己过去的说法。
不要换汤不换药重复旧题。

__WORKS__

【任务】独立提出 12 个高质量候选命题（不要参考其他模型）。你的独立视角侧重：__PERSPECTIVE__。
- 人生 3 个、产业 2 个、历史 2 个、成长 3 个、思考 2 个。
- 每个命题先有反常识的“钩子”，背后有可讲清楚的机制，普通人能在自己的生活/工作里立刻对上号。
- 主标题控制在 8–22 个汉字，用问题、反常识、条件、代价、反事实等表达，不要用冒号堆砌。

只输出合法 JSON，不要 markdown 代码块、不要解释。结构：
{
  "candidates": [
    {
      "line": "人生|产业|历史|成长|思考",
      "title": "候选命题标题",
      "mind_break": "一句话反常识核心（30–55字）",
      "mechanism": "用普通人语言说清背后的机制（45–85字）",
      "ordinary_hook": "普通人立刻能对上号的场景（25–45字）",
      "relation": "全新 | 深化《关键词》 | 推翻《关键词》"
    }
  ]
}""".replace("__WORKS__", works_text).replace("__PERSPECTIVE__", perspective)

    @staticmethod
    def validator_discovery(obj, line_expected):
        items = obj.get("candidates") if isinstance(obj, dict) else None
        if not isinstance(items, list) or len(items) < 12:
            raise ValueError(f"candidates must be 12, got {len(items) if isinstance(items, list) else 'none'}")
        out = []
        for it in items[:12]:
            line = str(it.get("line") or "").strip()
            title = str(it.get("title") or "").strip()
            if line not in LINE_ORDER or len(title) < 6:
                raise ValueError("candidate missing line/title")
            out.append({
                "line": line, "title": title[:40],
                "mind_break": str(it.get("mind_break") or "").strip()[:120],
                "mechanism": str(it.get("mechanism") or "").strip()[:180],
                "ordinary_hook": str(it.get("ordinary_hook") or "").strip()[:120],
                "relation": str(it.get("relation") or "全新").strip()[:40] or "全新",
            })
        for line in LINE_ORDER:
            n = sum(1 for x in out if x["line"] == line)
            want = 3 if line in ("人生", "成长") else 2
            if n != want:
                raise ValueError(f"line {line} count {n}, expected {want}")
        return out

    def run_discovery(self, works_text: str):
        all_c, per_model = [], []
        for prefix, model, perspective in DISCOVERY:
            prompt = self.discovery_prompt(perspective, works_text)
            cands, rec = self.validated_json(
                "discovery", "思想研究员 + 选题策划师", prompt, [model],
                lambda o: self.validator_discovery(o, perspective), max_tokens=4500)
            for i, c in enumerate(cands, 1):
                c = dict(c)
                c["_model"] = model
                c["_id"] = f"{prefix}-{i}"
                all_c.append(c)
            per_model.append({"model": model, "count": len(cands)})
        return all_c, per_model

    # ---------------- 2. 本地预筛 36 → 20 ----------------
    @staticmethod
    def _bigrams(s: str):
        s = re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", s)
        return set(s[i:i + 2] for i in range(max(0, len(s) - 1)))

    def shortlist(self, candidates):
        def score(c):
            sc = 0
            tl = chinese_len(c["title"])
            sc += 16 if 8 <= tl <= 22 else (7 if 6 <= tl <= 26 else -12)
            ml = chinese_len(c.get("mechanism", ""))
            sc += 12 if 25 <= ml <= 100 else (5 if ml >= 12 else -15)
            bl = chinese_len(c.get("mind_break", ""))
            sc += 8 if 15 <= bl <= 70 else 0
            hl = chinese_len(c.get("ordinary_hook", ""))
            sc += 8 if 12 <= hl <= 65 else 0
            if c.get("relation", "").startswith(("深化", "推翻")):
                sc += 7
            bad = sum(1 for w in BANNED if w in json_compact(c))
            sc -= 60 * bad
            if any(w in c["title"] for w in ("所有", "一定", "必然", "永远")):
                sc -= 6
            if any(w in c["title"] for w in ("为什么", "为何", "凭什么", "不是", "反而", "越", "才")):
                sc += 4
            return sc

        picked, rejected = [], []
        seen_titles = {}

        def title_key(t):
            return re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", t)

        for line in LINE_ORDER:
            pool = [c for c in candidates if c["line"] == line]
            pool.sort(key=score, reverse=True)
            target = SHORTLIST_QUOTA[line]
            got = []
            # 第一轮：每个模型最多 2 条，保证视角多样
            for c in pool:
                if len(got) >= target:
                    break
                tk = title_key(c["title"])
                if tk in seen_titles:
                    rejected.append((c["_id"], "标题与已入选重复"))
                    continue
                bg = self._bigrams(c["title"])
                if any((len(bg & sb) / max(1, len(bg | sb))) > 0.64 for sb in [self._bigrams(x["title"]) for x in got]):
                    rejected.append((c["_id"], "标题语义/字面高度近似"))
                    continue
                if sum(1 for x in got if x["_model"] == c["_model"]) >= 2:
                    continue
                got.append(c)
            # 第二轮：补齐配额
            if len(got) < target:
                for c in pool:
                    if len(got) >= target:
                        break
                    if c in got:
                        continue
                    tk = title_key(c["title"])
                    if tk in seen_titles:
                        continue
                    got.append(c)
            for c in got:
                seen_titles[title_key(c["title"])] = c["_id"]
            picked.extend(got)
        # 如果仍有缺口，从所有未选候选中补
        if len(picked) < 20:
            for c in sorted(candidates, key=score, reverse=True):
                if len(picked) >= 20:
                    break
                if c not in picked:
                    picked.append(c)
        picked = picked[:20]
        audit_rejected = [{"id": i, "reason": r} for i, r in rejected[:16]]
        return picked, audit_rejected

    # ---------------- 3. 总编定稿 ----------------
    @staticmethod
    def shortlist_json(shortlist):
        return json_compact([{
            "id": c["_id"], "line": c["line"], "title": c["title"],
            "break": c.get("mind_break", ""), "mechanism": c.get("mechanism", ""),
            "hook": c.get("ordinary_hook", ""), "relation": c.get("relation", "全新"),
        } for c in shortlist])

    def chief_prompt(self, shortlist, keywords):
        return """你是「凌哥决策模拟·AI创作编辑部」的内容总编。三位策划师独立提交了36条候选，本地已先做一次压缩（下面是20条最强候选）。请你做语义去重、选出最终9条，并把思想骨架写扎实。

【标准】普通人能听懂；反常识但讲清机制；不鸡汤、不堆术语、不编数据；历史类只讲技术/组织/城市/制度演化的一般机制，远离敏感现实政治；不提学校、带货、直播卖货。
【凌哥旧作关键词（避重、深化或推翻）】__KEYWORDS__

【20条压缩候选】
__SHORTLIST__

【任务】
1. 语义去重后，选出恰好9条：人生2、产业2、历史1、成长2、思考2。
2. 至少2条明确与旧作发生关系：写 `深化《旧作关键词》` 或 `推翻《旧作关键词》`（关键词取自上面旧作），其余写 `全新`。
3. 每条必须有机制（为什么会这样）、反例/边界条件（避免绝对化），并且能被挑战。
4. 另给整个系列起一个 4–6 个字的系列名（如“选择的代价”）。

只输出合法 JSON，不要 markdown、不要解释：
{
 "series_title":"4–6字系列名",
 "selection_note":"一句话说明总编取舍（40字内）",
 "topics":[
  {"seed_id":"候选id","line":"人生|产业|历史|成长|思考","prior_link":"全新|深化《关键词》|推翻《关键词》",
    "title":"最终主标题（8–22汉字，问题/反常识/条件/代价式，不用冒号堆砌）",
    "core_thesis":"核心命题（35–60字，明确、可被挑战）",
    "cognitive_break":"认知突破（35–60字：原以为X，关键在Y）",
    "mechanism_steps":["机制第一环（25–45字）","机制第二环（25–45字）","机制第三环（25–45字）"],
    "counterexample":"反例或边界条件（40–70字）",
    "audience":"最该看的人（20–35字）",
    "why_selected":"编辑推荐理由（25–45字）",
    "visual_motif":"封面主视觉意象（15–30字，具体可画、无文字、无logo）",
    "series_note":"在系列里的位置（20–40字）"}
 ]
}""".replace("__KEYWORDS__", keywords).replace("__SHORTLIST__", self.shortlist_json(shortlist))

    def validator_selection(self, obj, shortlist, keywords_text):
        if not isinstance(obj, dict):
            raise ValueError("not an object")
        topics = obj.get("topics")
        if not isinstance(topics, list) or len(topics) != 9:
            raise ValueError(f"topics must be 9, got {len(topics) if isinstance(topics, list) else 'none'}")
        by_id = {c["_id"]: c for c in shortlist}
        out, seen = [], set()
        for t in topics:
            sid = str(t.get("seed_id") or "").strip()
            if sid not in by_id or sid in seen:
                raise ValueError(f"bad/duplicate seed_id: {sid}")
            seen.add(sid)
            src = by_id[sid]
            steps = t.get("mechanism_steps")
            if not isinstance(steps, list) or len(steps) < 2:
                raise ValueError("mechanism_steps missing")
            steps = [str(x).strip() for x in steps if str(x).strip()][:3]
            while len(steps) < 3:
                steps.append("边界条件决定这条机制在什么情况下成立。")
            prior = str(t.get("prior_link") or "全新").strip() or "全新"
            if prior != "全新" and "《" not in prior:
                prior = f"深化《{prior.strip('《》')}》"
            title = str(t.get("title") or src["title"]).strip()[:30]
            out.append({
                "id": sid, "line": src["line"], "prior_link": prior, "title": title,
                "core_thesis": str(t.get("core_thesis") or "").strip()[:140],
                "cognitive_break": str(t.get("cognitive_break") or "").strip()[:140],
                "mechanism_steps": [str(x)[:120] for x in steps][:3],
                "counterexample": str(t.get("counterexample") or "").strip()[:160],
                "audience": str(t.get("audience") or "").strip()[:90],
                "why_selected": str(t.get("why_selected") or "").strip()[:120],
                "visual_motif": str(t.get("visual_motif") or src.get("mind_break", ""))[:120],
                "series_note": str(t.get("series_note") or "").strip()[:120],
            })
        counts = {line: sum(1 for x in out if x["line"] == line) for line in LINE_ORDER}
        if counts != LINE_QUOTA:
            raise ValueError(f"line quota wrong: {counts}")
        if sum(1 for x in out if x["prior_link"] != "全新") < 2:
            raise ValueError("need at least 2 topics linked to prior works")
        return {"series_title": str(obj.get("series_title") or "今日九题").strip()[:8],
                "selection_note": str(obj.get("selection_note") or "").strip()[:80],
                "topics": out}

    # ---------------- 4. 红队 ----------------
    def redteam_prompt(self, topics):
        payload = json_compact([{
            "seed_id": t["id"], "line": t["line"], "title": t["title"],
            "core_thesis": t["core_thesis"], "cognitive_break": t["cognitive_break"],
            "mechanism_steps": t["mechanism_steps"], "counterexample": t["counterexample"],
            "prior_link": t["prior_link"],
        } for t in topics])
        return """你是「凌哥决策模拟·AI创作编辑部」的**红队专家**。你的工作不是客气，是在选题进入制作前，专门挑战观点、找反例、查逻辑漏洞。凌哥决定思想方向，你负责让思想更经得起推敲。

【总编初选的9个选题】
__TOPICS__

【重点审查】
1. 是否有关键词不同、内核其实重复的选题（尤其比较第1、2条）？若有，明确说建议保留哪条、替换哪条。
2. 每个选题的机制有没有循环论证、把相关性当因果、把局部经验说成普遍规律？
3. 反例/边界条件够不够？有没有编造具体数据或史实的风险？
4. 普通观众听完后，是“哦原来如此”，还是“这不就是废话/鸡汤”？
5. 标题与封面文案初想是否有绝对化、群体对立或预设结论？

只输出合法 JSON，不要 markdown、不要解释：
{
 "systemic_risks":["整体风险1（30–55字）","整体风险2（30–55字）"],
 "reviews":[
  {"seed_id":"对应seed_id","title":"对应标题","challenge":"最强反驳（35–60字）","logical_gap":"逻辑薄弱处（25–45字）","counterexample":"更具体的反例或边界（30–55字）","verdict":"通过|需修改|建议替换","fix":"修改建议（30–65字）"}
 ]
}""".replace("__TOPICS__", payload)

    def validator_redteam(self, obj, topics):
        if not isinstance(obj, dict) or not isinstance(obj.get("reviews"), list):
            raise ValueError("reviews missing")
        by_id = {t["id"] for t in topics}
        reviews, seen = [], set()
        for r in obj["reviews"]:
            sid = str(r.get("seed_id") or "").strip()
            if sid in by_id and sid not in seen:
                seen.add(sid)
                reviews.append({
                    "seed_id": sid, "title": str(r.get("title") or "")[:32],
                    "challenge": str(r.get("challenge") or "")[:120],
                    "logical_gap": str(r.get("logical_gap") or "")[:100],
                    "counterexample": str(r.get("counterexample") or "")[:120],
                    "verdict": str(r.get("verdict") or "通过")[:12],
                    "fix": str(r.get("fix") or "")[:140],
                })
        if len(reviews) != len(topics):
            raise ValueError(f"reviews {len(reviews)}/{len(topics)} complete")
        risks = [str(x)[:120] for x in (obj.get("systemic_risks") or [])][:4]
        return {"systemic_risks": risks, "reviews": reviews}

    # ---------------- 5. 总编按红队修订 ----------------
    def revise_prompt(self, topics, redteam, shortlist, keywords):
        return """你是「凌哥决策模拟·AI创作编辑部」的内容总编。红队已对初选9题逐条挑战。请你根据红队意见完成修订并定稿：重复题必须换掉；其余题按意见收窄边界、去掉绝对化表述、补上可判别条件。

【总编初选9题（JSON）】
__TOPICS__

【红队审查（JSON）】
__REDTEAM__

【20条压缩候选（仅换题时使用，seed_id 必须从这里选）】
__SHORTLIST__

【旧作关键词】__KEYWORDS__

【修订硬要求】
1. 最终恰好9条，仍按五线配额：人生2、产业2、历史1、成长2、思考2；不得重复 seed_id。
2. 若红队建议替换，必须换入一个未入选的新候选，并在 `replaced` 中说明 from/to/reason；否则 `replaced: []`。
3. 至少2条为 `深化《旧作关键词》` 或 `推翻《旧作关键词》`（关键词取自旧作），其余为 `全新`。
4. 标题 8–22 汉字，问题/反常识/条件/代价式，不用冒号堆砌；不要用“为何”太多次，像人在说话。
5. 反例/边界条件必须具体，不写绝对化（所有/必然/从来不是/永远）；历史类只写一般机制，不写具体年份，不编造数据；不出现模型名、学校、带货、直播卖货、敏感现实政治。
6. `series_note` 让 9 期之间有递进感。

只输出合法 JSON，不要 markdown、不要解释：
{
 "series_title":"4–6字系列名",
 "selection_note":"一句话说明修订后的总编取舍（40字内）",
 "redteam_applied":["最关键修订1（25–45字）","最关键修订2（25–45字）","最关键修订3（25–45字）"],
 "replaced":[{"from":"被换掉的seed_id","to":"新seed_id","reason":"一句话理由（20–40字）"}],
 "topics":[
  {"seed_id":"候选id","line":"...","prior_link":"...",
    "title":"...","core_thesis":"核心命题（35–60字）","cognitive_break":"认知突破（35–60字）",
    "mechanism_steps":["机制一（25–45字）","机制二（25–45字）","机制三（25–45字）"],
    "counterexample":"反例或边界条件（40–75字）","audience":"最该看的人（20–35字）",
    "why_selected":"编辑推荐（25–45字）","visual_motif":"封面主视觉意象（15–30字，具体可画、无文字、无logo）",
    "series_note":"在系列里的位置（20–40字）"}
 ]
}""".replace("__TOPICS__", json_compact([{
            "seed_id": t["id"], "line": t["line"], "prior_link": t["prior_link"], "title": t["title"],
            "core_thesis": t["core_thesis"], "cognitive_break": t["cognitive_break"],
            "mechanism_steps": t["mechanism_steps"], "counterexample": t["counterexample"],
            "audience": t["audience"], "why_selected": t["why_selected"],
            "visual_motif": t["visual_motif"], "series_note": t["series_note"],
        } for t in topics])).replace("__REDTEAM__", json_compact(redteam)) \
            .replace("__SHORTLIST__", self.shortlist_json(shortlist)).replace("__KEYWORDS__", keywords)

    def validator_revision(self, obj, shortlist, fallback_series):
        if not isinstance(obj, dict):
            raise ValueError("not object")
        # 复用 selection 的结构校验，但允许 series/replaced 扩展
        core = self.validator_selection(obj, shortlist, "")
        replaced = []
        for r in obj.get("replaced") or []:
            if isinstance(r, dict) and r.get("from") and r.get("to"):
                replaced.append({"from": str(r["from"]), "to": str(r["to"]),
                                 "reason": str(r.get("reason") or "")[:100]})
        applied = [str(x)[:120] for x in (obj.get("redteam_applied") or []) if str(x).strip()][:6]
        if not core["series_title"] or core["series_title"] == "今日九题":
            core["series_title"] = fallback_series or "今日九题"
        core["replaced"] = replaced
        core["redteam_applied"] = applied
        return core

    # ---------------- 6. 表达包（每题单独调用） ----------------
    def copy_prompt(self, t):
        skeleton = json_compact({k: t[k] for k in (
            "id", "line", "prior_link", "title", "core_thesis", "cognitive_break",
            "mechanism_steps", "counterexample", "audience", "why_selected",
            "visual_motif", "series_note")})
        return """你是「凌哥决策模拟·AI创作编辑部」的**话术专家 + 标题专家 + SEO专家**。请为下面这个选题做可直接进入拍摄的完整表达包。受众是普通人，不是学术评审：说人话、短句、有节奏；不堆术语、不贩卖焦虑、不编造数据、不提学校/带货/直播卖货；历史类不碰敏感现实政治。凌哥决定思想方向，你负责把表达做到位。

【选题骨架（JSON）】
__SKELETON__

【写作要求】
- 5 个主标题分别用不同角度（问题式、反常识式、条件式、反事实式、代价式），每个 ≤24 字；`best_title` 选最强且与骨架一致的一个。
- 3 个副标题各 8–18 字；3 条封面主文案各 ≤10 字，可两行，三条要有差异。
- `oral_30` 80–100 字、`oral_60` 185–215 字、`oral_90` 270–325 字、`oral_deep` 430–520 字且分 3 段用 \\n\\n 分隔。短句、口语、开头直接抓人，不要“大家好/今天我们来聊”。结尾落到可执行的判断或选择，不喊口号。
- 抖音/视频号/YouTube 三个简介分别写，语气适配平台，不重复抄。
- SEO 是为了让真正需要这些思想的人找到凌哥，不堆热搜词；标签 5–7 个。
- 置顶评论要能引发有质量的讨论，不是“你怎么看”。
- `hook_lab` 是拍摄前的开头与结构设计：3 个黄金开头必须分别使用不同进入方式，句子短、能在前 3 秒制造冲突或具体场景；`structure` 固定按 60 秒给出 6 拍（钩子、场景、机制、边界、方法、收尾），每拍写清表达任务和可执行画面，不能写空泛套话。

只输出合法 JSON，不要 markdown、不要解释：
{
 "id":"__ID__",
 "titles":["问题式标题","反常识式标题","条件式标题","反事实式标题","代价式标题"],
 "best_title":"最强主标题",
 "subtitles":["副标题1（8–18字）","副标题2","副标题3"],
 "cover_copies":["封面主文案1（≤10字，可两行）","封面主文案2","封面主文案3（差异化构图角度）"],
 "hook":"开场话术（25–40字）",
 "key_lines":["金句1（≤32字）","金句2","金句3"],
 "closing":"结尾话术（25–45字）",
 "oral_30":"30秒口播",
 "oral_60":"60秒完整口播",
 "oral_90":"90秒口播",
 "oral_deep":"深度长版口播（3段，段落间用\\n\\n）",
 "descriptions":{"douyin":"抖音简介（40–60字）","channels":"视频号简介（40–60字）","youtube":"YouTube简介（50–80字）"},
 "seo":{"core":["3个核心搜索词"],"longtail":["4个长尾搜索问句"],"semantic":["4个语义关联词"]},
 "hashtags":["5–7个标签"],
 "pinned_comment":"置顶评论问题（25–40字）",
 "hook_lab":{
   "hooks":[{"type":"反常识|场景|提问|判断|具象|时间差","line":"黄金开头（≤36字）","visual":"第一帧画面建议（≤45字）","caution":"表达边界或避免的误解（≤45字）"}],
   "structure":[{"time":"0–3秒","beat":"钩子","goal":"这一拍要完成的表达任务（≤55字）","visual":"画面/字幕/动画建议（≤45字）"}],
   "cutdown_30":"压成30秒时保留什么（≤70字）",
   "expand_90":"扩成90秒时补什么（≤80字）"
 }
}""".replace("__SKELETON__", skeleton).replace("__ID__", t["id"])

    @staticmethod
    def normalize_hook_lab(raw, copy_obj, topic):
        """容错整理黄金开头/结构；模型缺字段时用已生成文案兜底，避免日更中断。"""
        raw = raw if isinstance(raw, dict) else {}
        copy_obj = copy_obj if isinstance(copy_obj, dict) else {}
        topic = topic if isinstance(topic, dict) else {}

        def clean(x, n):
            return re.sub(r"\s+", " ", str(x or "").strip())[:n]

        hooks = []
        for h in raw.get("hooks") or []:
            if not isinstance(h, dict):
                continue
            line = clean(h.get("line"), 80)
            if not line:
                continue
            hooks.append({
                "type": clean(h.get("type"), 12) or "开头",
                "line": line,
                "visual": clean(h.get("visual"), 100),
                "caution": clean(h.get("caution"), 100),
            })
        fallback_hooks = [
            ("原开场", copy_obj.get("hook")),
            ("提问", topic.get("title")),
            ("反例", topic.get("counterexample")),
        ]
        for typ, line in fallback_hooks:
            if len(hooks) >= 3:
                break
            line = clean(line, 80)
            if line and not any(h["line"] == line for h in hooks):
                hooks.append({"type": typ, "line": line, "visual": "", "caution": ""})

        structure = []
        for s in raw.get("structure") or []:
            if not isinstance(s, dict):
                continue
            goal = clean(s.get("goal"), 140)
            if not goal:
                continue
            structure.append({
                "time": clean(s.get("time"), 16),
                "beat": clean(s.get("beat"), 12),
                "goal": goal,
                "visual": clean(s.get("visual"), 120),
            })
        if len(structure) < 4:
            steps = topic.get("mechanism_steps") if isinstance(topic.get("mechanism_steps"), list) else []
            structure = [
                {"time": "0–3秒", "beat": "钩子",
                 "goal": clean(copy_obj.get("hook") or topic.get("core_thesis"), 140),
                 "visual": "主标题与核心冲突同屏，关键词高亮。"},
                {"time": "3–12秒", "beat": "场景",
                 "goal": clean(topic.get("audience") or "给出普通人能立刻代入的具体场景。", 140),
                 "visual": "用一个生活化动作或对比画面进入，不做空泛片头。"},
                {"time": "12–30秒", "beat": "机制",
                 "goal": clean("；".join(map(str, steps[:2])) or topic.get("core_thesis"), 140),
                 "visual": "用箭头、分岔或反馈环把机制画出来。"},
                {"time": "30–45秒", "beat": "边界",
                 "goal": clean(topic.get("counterexample"), 140),
                 "visual": "用反例或边界条件形成第二视觉转折。"},
                {"time": "45–55秒", "beat": "方法",
                 "goal": "给出可自检的判断变量或行动步骤，不喊口号。",
                 "visual": "列出2–3张判断卡或可操作清单。"},
                {"time": "55–60秒", "beat": "收尾",
                 "goal": clean(copy_obj.get("closing"), 140),
                 "visual": "回到主标题，并留下值得讨论的问题。"},
            ]

        return {
            "hooks": hooks[:3],
            "structure": structure[:8],
            "cutdown_30": clean(raw.get("cutdown_30"), 180),
            "expand_90": clean(raw.get("expand_90"), 200),
            "source": "model" if isinstance(raw, dict) and raw.get("hooks") else "fallback-from-copy",
        }

    @staticmethod
    def validator_copy(obj, topic):
        if not isinstance(obj, dict):
            raise ValueError("not object")
        def sl(key, minn):
            v = obj.get(key)
            if not isinstance(v, list):
                raise ValueError(f"{key} must be list")
            v = [str(x).strip() for x in v if str(x).strip()]
            if len(v) < minn:
                raise ValueError(f"{key} needs >= {minn}, got {len(v)}")
            return v
        for k in ("oral_30", "oral_60", "oral_90", "oral_deep"):
            if chinese_len(obj.get(k)) < 30:
                raise ValueError(f"{k} missing/too short")
        desc = obj.get("descriptions")
        if not isinstance(desc, dict) or not all(str(desc.get(x) or "").strip() for x in ("douyin", "channels", "youtube")):
            raise ValueError("descriptions incomplete")
        seo = obj.get("seo")
        if not isinstance(seo, dict) or not seo.get("core") or not seo.get("longtail"):
            raise ValueError("seo incomplete")
        titles = sl("titles", 5)[:5]
        best = str(obj.get("best_title") or "").strip()
        if len(best) < 6:
            best = titles[0]
        out = {
            "title": best[:32],
            "titles": [x[:32] for x in titles],
            "subtitles": [x[:30] for x in sl("subtitles", 3)[:4]],
            "cover_copies": [x[:28] for x in sl("cover_copies", 3)[:4]],
            "hook": str(obj.get("hook") or "").strip()[:120],
            "key_lines": [x[:48] for x in sl("key_lines", 3)[:4]],
            "closing": str(obj.get("closing") or "").strip()[:140],
            "oral": {
                "30": str(obj.get("oral_30")).strip(),
                "60": str(obj.get("oral_60")).strip(),
                "90": str(obj.get("oral_90")).strip(),
                "deep": str(obj.get("oral_deep")).strip(),
            },
            "descriptions": {k: str(desc.get(k)).strip() for k in ("douyin", "channels", "youtube")},
            "seo": {
                "core": [str(x) for x in (seo.get("core") or [])][:5],
                "longtail": [str(x) for x in (seo.get("longtail") or [])][:6],
                "semantic": [str(x) for x in (seo.get("semantic") or [])][:6],
            },
            "hashtags": [str(x).lstrip("#") for x in sl("hashtags", 4)[:8]],
            "pinned_comment": str(obj.get("pinned_comment") or "").strip()[:120],
            "hook_lab": Editor.normalize_hook_lab(obj.get("hook_lab"), obj, topic),
        }
        # 主标题不能跑题到与骨架完全无关：只做长度与禁用词兜底
        bad = [w for w in BANNED if w in json_compact(out)]
        if bad:
            raise ValueError(f"banned words: {bad}")
        return out

    # ---------------- 7. 口播校准（3 题一批） ----------------
    def oral_prompt(self, batch):
        payload = json_compact([{
            "id": t["id"], "title": t["title"], "core_thesis": t["core_thesis"],
            "mechanism_steps": t["mechanism_steps"], "counterexample": t["counterexample"],
            "old_scripts": {"oral_30": t["oral"]["30"], "oral_60": t["oral"]["60"],
                            "oral_90": t["oral"]["90"], "oral_deep": t["oral"]["deep"]},
        } for t in batch])
        return """你是「凌哥决策模拟·AI创作编辑部」的**配音导演**。下面3个选题已有口播初稿，但时长偏短、节奏不够完整。请在不改变核心观点、不添加无依据数据、不编造案例的前提下，把每题的4个口播版本重写成可直接录制、时长准确、口语自然的中文口播。

【选题与初稿】
__PAYLOAD__

【时长与写法硬要求】
- 每段都从第一句直接抓人，不要“大家好/今天聊聊”；短句、停顿感，适合温暖清晰的普通话口播，不要书面报告腔，不喊口号。
- `oral_30`：30秒版，80–100个汉字（正常口播语速约3字/秒）。
- `oral_60`：185–215个汉字。
- `oral_90`：270–325个汉字。
- `oral_deep`：430–520个汉字，分3段，段落之间用\\n\\n；第一段讲现象和反常识，第二段讲机制，第三段讲边界/反例与可执行判断。
- 各版本不能只是把同一段话剪短拉长：30秒抓一个钩子+一个转折；60秒完整讲清一件事；90秒加反例；深度版有层层推进。
- 不出现模型名、学校、带货、直播卖货、敏感现实政治；历史类只用一般机制，不写具体年份。

只输出合法 JSON，不要 markdown、不要解释：
{"scripts":[{"id":"选题id","oral_30":"...","oral_60":"...","oral_90":"...","oral_deep":"..."}]}""".replace("__PAYLOAD__", payload)

    @staticmethod
    def validator_oral(obj, batch):
        if not isinstance(obj, dict) or not isinstance(obj.get("scripts"), list):
            raise ValueError("scripts missing")
        by_id = {t["id"]: t for t in batch}
        got = {}
        for s in obj["scripts"]:
            sid = str(s.get("id") or "").strip()
            if sid in by_id:
                vals = {k: str(s.get(k) or "").strip() for k in ("oral_30", "oral_60", "oral_90", "oral_deep")}
                if any(chinese_len(v) < 30 for v in vals.values()):
                    raise ValueError(f"oral too short for {sid}")
                got[sid] = vals
        if len(got) != len(batch):
            raise ValueError(f"scripts {len(got)}/{len(batch)} complete")
        return got

    # ---------------- 8. 视觉导演（3 题一批） ----------------
    def visual_prompt(self, batch):
        payload = json_compact([{
            "id": t["id"], "line": t["line"], "title": t["title"],
            "core_thesis": t["core_thesis"], "mechanism_steps": t["mechanism_steps"],
            "counterexample": t["counterexample"], "visual_motif": t["visual_motif"],
            "oral_60": t["oral"]["60"],
        } for t in batch])
        return """你是「凌哥决策模拟·AI创作编辑部」的**视觉导演 + 配音导演 + 视频制作师**。为下面3个选题各做一份60秒视频分镜与声音设计。原则：程序动画/可视化优先，不滥用图生视频；画面为思想服务，不用花哨转场掩盖内容；普通人看得懂；无文字水印/logo/品牌；不出现学校/带货/直播卖货。

【选题与60秒口播】
__PAYLOAD__

【要求】
- 每个选题拆成4个镜头：00–12秒、12–30秒、30–48秒、48–60秒。
- `shot` 写清画面主体、动作和屏幕上的可视化元素（25–45字），优先程序动画/SVG/Canvas的数据或关系图景。
- `voice` 是该段口播要点，和给到的 oral_60 对应（15–30字）。
- `transition` 写转场或节奏变化（8–15字）。
- `animation` 给一条可执行的程序动画建议（30–50字，说明什么元素如何变化）。
- `voice_direction` 给配音语气/重音/停顿提示（25–40字，普通话、温暖清晰、不播音腔）。

只输出合法 JSON，不要 markdown、不要解释：
{"plans":[{"id":"选题id","storyboard":[{"time":"00–12秒","shot":"...","voice":"...","transition":"..."},{"time":"12–30秒","shot":"...","voice":"...","transition":"..."},{"time":"30–48秒","shot":"...","voice":"...","transition":"..."},{"time":"48–60秒","shot":"...","voice":"...","transition":"..."}],"animation":"...","voice_direction":"..."}]}""".replace("__PAYLOAD__", payload)

    @staticmethod
    def validator_visual(obj, batch):
        if not isinstance(obj, dict) or not isinstance(obj.get("plans"), list):
            raise ValueError("plans missing")
        by_id = {t["id"] for t in batch}
        got = {}
        for pl in obj["plans"]:
            sid = str(pl.get("id") or "").strip()
            if sid not in by_id:
                continue
            sb = pl.get("storyboard")
            if not isinstance(sb, list) or len(sb) < 4:
                raise ValueError(f"storyboard incomplete for {sid}")
            shots = []
            for i, x in enumerate(sb[:4]):
                shots.append({
                    "time": str(x.get("time") or ["00–12秒", "12–30秒", "30–48秒", "48–60秒"][i]),
                    "shot": str(x.get("shot") or "")[:110],
                    "voice": str(x.get("voice") or "")[:90],
                    "transition": str(x.get("transition") or "")[:60],
                })
            if not str(pl.get("animation") or "").strip() or not str(pl.get("voice_direction") or "").strip():
                raise ValueError(f"animation/voice_direction missing for {sid}")
            got[sid] = {
                "storyboard": shots,
                "animation": str(pl.get("animation"))[:160],
                "voice_direction": str(pl.get("voice_direction"))[:120],
            }
        if len(got) != len(batch):
            raise ValueError(f"plans {len(got)}/{len(batch)} complete")
        return got

    # ---------------- 9. 质量终审 + 自动回改 ----------------
    def qc_prompt(self, topics):
        payload = json_compact([{
            "id": t["id"], "line": t["line"], "title": t["title"],
            "core_thesis": t["core_thesis"], "mechanism_steps": t["mechanism_steps"],
            "counterexample": t["counterexample"], "cover_copies": t["cover_copies"],
            "oral_60": t["oral"]["60"],
        } for t in topics])
        return """你是「凌哥决策模拟·AI创作编辑部」的**质量审查员**。请对下面9个选题做发布前终审，只找真正需要改的问题，不要泛泛夸。

【审查重点】
1. 事实风险：具体年份、数据、历史案例有没有可能不准确或无法核实？
2. 绝对化表述：有没有把局部机制说成普遍规律、把相关当因果、把反例漏掉？
3. 标题/封面文案/口播是否自相矛盾，是否出现听不懂的术语或口号？
4. 是否符合普通观众、思想增量、不鸡汤、不卖焦虑、不标题党？

【输出要求】
- 每条给出 verdict：通过 / 建议微调。
- 建议微调时，`target` 必须是上面 JSON 中某一句“原文”的精确片段（10–40字，能够被字符串替换），`fix` 是可直接替换进去的短句（10–45字）。无法用替换解决就给空 target，并在 issues 说明。
- `target` 不要包含引号或省略号，不要跨字段。

只输出合法 JSON，不要 markdown、不要解释：
{"overall":"整体判断（40字内）","items":[{"id":"选题id","verdict":"通过|建议微调","issues":["具体问题（20–45字）"],"target":"需替换的原句片段（如无则空）","fix":"替换后的短句（如无则空）"}]}

【9个选题终审稿】
__PAYLOAD__""".replace("__PAYLOAD__", payload)

    @staticmethod
    def validator_qc(obj, topics):
        if not isinstance(obj, dict) or not isinstance(obj.get("items"), list):
            raise ValueError("qc items missing")
        by_id = {t["id"] for t in topics}
        items, seen = [], set()
        for it in obj["items"]:
            sid = str(it.get("id") or "").strip()
            if sid in by_id and sid not in seen:
                seen.add(sid)
                items.append({
                    "id": sid, "verdict": str(it.get("verdict") or "通过")[:12],
                    "issues": [str(x)[:140] for x in (it.get("issues") or [])][:5],
                    "target": str(it.get("target") or "").strip()[:60],
                    "fix": str(it.get("fix") or "").strip()[:120],
                })
        if len(items) != len(topics):
            raise ValueError(f"qc items {len(items)}/{len(topics)} complete")
        return {"overall": str(obj.get("overall") or "")[:100], "items": items}

    @staticmethod
    def _replace_everywhere(topic, target, fix):
        changed = 0
        keys = ["title", "core_thesis", "cognitive_break", "counterexample", "hook", "closing",
                "pinned_comment", "series_note", "why_selected", "audience"]
        for k in keys:
            if isinstance(topic.get(k), str) and target in topic[k]:
                topic[k] = topic[k].replace(target, fix)
                changed += 1
        for k in ("titles", "subtitles", "cover_copies", "key_lines", "mechanism_steps", "hashtags"):
            if isinstance(topic.get(k), list):
                for i, v in enumerate(topic[k]):
                    if isinstance(v, str) and target in v:
                        topic[k][i] = v.replace(target, fix)
                        changed += 1
        for k in ("30", "60", "90", "deep"):
            if target in str((topic.get("oral") or {}).get(k, "")):
                topic["oral"][k] = topic["oral"][k].replace(target, fix)
                changed += 1
        if isinstance(topic.get("descriptions"), dict):
            for k, v in list(topic["descriptions"].items()):
                if target in str(v):
                    topic["descriptions"][k] = str(v).replace(target, fix)
                    changed += 1
        for s in topic.get("storyboard") or []:
            for k in ("shot", "voice", "transition"):
                if target in str(s.get(k, "")):
                    s[k] = str(s[k]).replace(target, fix)
                    changed += 1
        return changed

    @staticmethod
    def _walk_strings(obj):
        if isinstance(obj, str):
            yield obj
        elif isinstance(obj, list):
            for x in obj:
                yield from Editor._walk_strings(x)
        elif isinstance(obj, dict):
            for v in obj.values():
                yield from Editor._walk_strings(v)

    @staticmethod
    def _strip_history_years(topic):
        if topic.get("line") != "历史":
            return 0
        pattern = re.compile(r"(?:1[5-9]\d{2}|20[0-2]\d)年")
        count = 0
        def fix_str(s):
            nonlocal count
            ns = pattern.sub("早年", s)
            if ns != s:
                count += 1
            return ns
        for k, v in list(topic.items()):
            if isinstance(v, str):
                topic[k] = fix_str(v)
            elif isinstance(v, list):
                topic[k] = [fix_str(x) if isinstance(x, str) else x for x in v]
            elif isinstance(v, dict):
                for kk, vv in list(v.items()):
                    if isinstance(vv, str):
                        v[kk] = fix_str(vv)
        return count

    # ---------------- 10. Seedream 底图 + Pillow 排版 ----------------
    def cover_bg_prompt(self, t):
        copies = "；".join(t.get("cover_copies") or [])[:120]
        return ("竖版3:4思想类短视频封面底图。" + t["visual_motif"] +
                "，象征" + t["core_thesis"][:40] +
                "。深蓝黑背景，暖金与青色电影光，现代编辑插画与微缩场景质感，强烈视觉隐喻，主体清晰、构图有冲击力，"
                "上方或下方保留较暗的留白区域用于后期放标题。"
                "画面中绝对不要出现任何文字、字母、数字、logo、水印、品牌标识。")

    @staticmethod
    def _save_url(url, dst: pathlib.Path) -> bool:
        for _ in range(3):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=70) as r:
                    dst.write_bytes(r.read())
                if dst.exists() and dst.stat().st_size > 10000:
                    return True
            except Exception:
                time.sleep(2)
        return False

    @staticmethod
    def _fallback_bg(dst: pathlib.Path, idx: int):
        from PIL import Image, ImageDraw, ImageFilter
        W, H = 1536, 2048
        img = Image.new("RGB", (W, H), "#07111e")
        d = ImageDraw.Draw(img)
        for y in range(H):
            t = y / H
            d.line([(0, y), (W, y)], fill=(int(6 + 10 * t), int(14 + 22 * t), int(25 + 34 * t)))
        glow = Image.new("RGB", (W, H), (0, 0, 0))
        gd = ImageDraw.Draw(glow)
        cx, cy = 980 + (idx - 4) * 86, 1180
        gd.ellipse([cx - 520, cy - 420, cx + 520, cy + 420], fill=(26, 96, 110))
        glow = glow.filter(ImageFilter.GaussianBlur(150))
        from PIL import ImageChops
        img = ImageChops.add(img, glow)
        d = ImageDraw.Draw(img)
        for i in range(5):
            y = 300 + i * 320
            d.line([(120, y), (W - 160, y - 90)], fill=(18, 42, 62), width=2)
        dst.parent.mkdir(parents=True, exist_ok=True)
        img.save(dst, quality=94)

    def generate_bg(self, prompt: str, dst: pathlib.Path, idx: int):
        tmpdir = dst.parent / "_ark_tmp"
        tmpdir.mkdir(parents=True, exist_ok=True)
        if self.ve:
            for model in IMAGE_CHAIN:
                t0 = time.monotonic()
                try:
                    before = set(p.name for p in tmpdir.iterdir())
                    cmd = [self.ve, "arkcli", "+gen", "--model", model, "--modality", "image",
                           "--size", "1536x2048", "--watermark=false", "--no-open",
                           "--save-to", str(tmpdir), "--format", "json", prompt]
                    r = subprocess.run(cmd, env=ark_cli_env(), capture_output=True, text=True, timeout=240)
                    if r.returncode != 0:
                        self.fail_log("cover_bg", model, (r.stderr or r.stdout or "")[-300:])
                        continue
                    try:
                        out = json.loads(r.stdout)
                    except Exception:
                        out = {}
                    lp = out.get("local_path")
                    if not lp:
                        lps = out.get("local_paths") or []
                        lp = lps[0] if lps else None
                    if not lp:
                        new = sorted(set(p.name for p in tmpdir.iterdir()) - before)
                        lp = str(tmpdir / new[0]) if new else None
                    if lp and pathlib.Path(lp).is_file() and pathlib.Path(lp).stat().st_size > 10000:
                        shutil.copyfile(lp, dst)
                        self.audit["image_log"].append({
                            "index": idx, "model": out.get("model") or model, "source": "agent-plan",
                            "prompt_chars": len(prompt), "elapsed_s": round(time.monotonic() - t0, 1),
                            "output_host": (str(out.get("output_url") or "").split("://", 1)[-1].split("/", 1)[0] or "local"),
                        })
                        return "seedream"
                    url = out.get("output_url")
                    if url and self._save_url(url, dst):
                        self.audit["image_log"].append({
                            "index": idx, "model": out.get("model") or model, "source": "agent-plan",
                            "prompt_chars": len(prompt), "elapsed_s": round(time.monotonic() - t0, 1),
                            "output_host": str(url).split("://", 1)[-1].split("/", 1)[0],
                        })
                        return "seedream"
                    self.fail_log("cover_bg", model, "no local_path/output_url in response")
                except Exception as e:
                    self.fail_log("cover_bg", model, f"{type(e).__name__}: {e}")
        if api_allowed():
            for model in IMAGE_CHAIN:
                t0 = time.monotonic()
                try:
                    body = {"model": model, "prompt": prompt, "size": "1536x2048",
                            "response_format": "url", "watermark": False}
                    req = urllib.request.Request(
                        "https://ark.cn-beijing.volces.com/api/v3/images/generations",
                        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
                        headers={"Authorization": "Bearer " + os.environ["ARK_API_KEY"],
                                 "Content-Type": "application/json"})
                    with urllib.request.urlopen(req, timeout=180) as resp:
                        out = json.load(resp)
                    url = (out.get("data") or [{}])[0].get("url")
                    if url and self._save_url(url, dst):
                        self.audit["image_log"].append({
                            "index": idx, "model": out.get("model") or model, "source": "ark-api-key",
                            "prompt_chars": len(prompt), "elapsed_s": round(time.monotonic() - t0, 1),
                            "output_host": str(url).split("://", 1)[-1].split("/", 1)[0],
                        })
                        return "seedream-api"
                    self.fail_log("cover_bg", f"api:{model}", "no url")
                except Exception as e:
                    self.fail_log("cover_bg", f"api:{model}", f"{type(e).__name__}: {e}")
        self._fallback_bg(dst, idx)
        self.fail_log("cover_bg", "pillow-fallback", "全部 Seedream 调用失败，使用程序化渐变底图")
        self.audit["image_log"].append({"index": idx, "model": "pillow-fallback", "source": "local-fallback"})
        return "pillow-fallback"


COVER_SIGNAL_WORDS = (
    "标准", "成本", "机制", "选择", "路径", "锁定", "普及", "竞争", "反馈", "迁移",
    "可逆", "承诺", "调整", "网络", "规模", "激励", "概率", "阈值", "因果", "结构",
    "组织", "系统", "产业", "配套", "切换", "收益", "风险", "博弈", "协同", "演化",
)


def select_cover_topics(topics, limit=3):
    """选出最适合优先拍摄并生成封面的 3 题；可用 EDITORIAL_COVER_IDS 手动锁定。"""
    forced = [x.strip() for x in os.environ.get("EDITORIAL_COVER_IDS", "").split(",") if x.strip()]
    by_id = {t["id"]: t for t in topics}
    if forced:
        chosen = [by_id[x] for x in forced if x in by_id][:limit]
        if len(chosen) == limit:
            for i, t in enumerate(chosen, 1):
                t["cover_rank"] = i
                t["cover_select_reason"] = "出刊前手动锁定的优先拍摄选题"
            return chosen

    def score(t):
        text = " ".join([
            str(t.get("title", "")), str(t.get("core_thesis", "")),
            " ".join(t.get("mechanism_steps") or []), str(t.get("counterexample", "")),
            str(t.get("visual_motif", "")),
        ])
        val = sum(3 if w in text else 0 for w in COVER_SIGNAL_WORDS)
        val += {"产业": 3, "历史": 2, "思考": 2}.get(t.get("line"), 1)
        if any(w in str(t.get("title", "")) for w in ("为什么", "凭什么", "条件", "代价", "不是")):
            val += 2
        if t.get("prior_link") and t["prior_link"] != "全新":
            val += 1
        return val

    ranked = sorted(topics, key=score, reverse=True)
    chosen, used_lines = [], set()
    # 第一轮尽量覆盖不同思想主线，避免三张封面全是同一类题。
    for t in ranked:
        if len(chosen) >= limit:
            break
        if t.get("line") not in used_lines:
            chosen.append(t); used_lines.add(t.get("line"))
    for t in ranked:
        if len(chosen) >= limit:
            break
        if t not in chosen:
            chosen.append(t)
    for i, t in enumerate(chosen, 1):
        t["cover_rank"] = i
        t["cover_select_reason"] = "按机制解释力、可模拟性与主线多样性选出的优先拍摄题"
    return chosen


def build_positions():
    return {
        "name": "凌哥决策模拟 · AI创作中心",
        "editorial": "凌哥创作编辑部",
        "principle": "凌哥决定思想方向，AI 负责拓展思想、挑战观点和提高表达质量。",
        "not_metrics": "不以流量、点赞、粉丝增长作为选题标准；五条思想主线：人生、产业、历史、成长、思考。",
    }


def build_topics(final_selection):
    topics = []
    for i, t in enumerate(final_selection["topics"], 1):
        nt = dict(t)
        nt["no"] = f"{i:02d}"
        nt["id"] = t.get("id") or t.get("seed_id") or f"t{i}"
        for k in ("core_thesis", "cognitive_break", "mechanism_steps", "counterexample", "audience",
                  "why_selected", "visual_motif", "series_note", "titles", "subtitles", "cover_copies",
                  "hook", "key_lines", "closing", "oral", "descriptions", "seo", "hashtags",
                  "pinned_comment", "storyboard", "animation", "voice_direction", "covers", "authors"):
            nt.setdefault(k, [] if k in ("mechanism_steps", "titles", "subtitles", "cover_copies",
                                          "key_lines", "hashtags", "storyboard", "covers", "authors") else
                          {} if k in ("oral", "descriptions", "seo") else "")
        nt["no"] = f"{i:02d}"
        nt["id"] = t["id"]
        topics.append(nt)
    return topics


def validate_final_edition(data):
    """页面/审计双重校验：发布前拒绝坏数据。"""
    if not isinstance(data, dict):
        raise ValueError("edition not dict")
    published = data.get("topics") or []
    reserve = data.get("reserve") or []
    topics = published + reserve
    if len(topics) != 9:
        raise ValueError(f"need 9 topics (published+reserve), got {len(topics)}")
    lc = {line: sum(1 for t in topics if t.get("line") == line) for line in LINE_ORDER}
    if lc != LINE_QUOTA:
        raise ValueError(f"line quota: {lc}")
    seen = set()
    generated_covers = 0
    for t in topics:
        tid = t.get("id")
        if not tid or tid in seen:
            raise ValueError(f"bad/duplicate topic id: {tid}")
        seen.add(tid)
        if not t.get("title") or chinese_len(t["title"]) < 6:
            raise ValueError(f"bad title: {tid}")
        for k in ("titles", "cover_copies", "oral", "descriptions", "seo", "storyboard"):
            if not t.get(k):
                raise ValueError(f"{tid} missing {k}")
        for k in ("30", "60", "90", "deep"):
            if not (t.get("oral") or {}).get(k):
                raise ValueError(f"{tid} missing oral {k}")
        if len(t.get("storyboard") or []) < 4:
            raise ValueError(f"{tid} storyboard incomplete")
        covers = t.get("covers") if isinstance(t.get("covers"), dict) else {}
        if "3x4" not in covers:
            raise ValueError(f"{tid} covers schema incomplete")
        if covers.get("3x4"):
            generated_covers += 1
        if len(t.get("titles") or []) < 5:
            raise ValueError(f"{tid} titles < 5")
        for s in Editor._walk_strings(t):
            for w in ("惠州城市职业学院", "直播卖货"):
                if w in s:
                    raise ValueError(f"{tid} contains banned word {w}")
    if generated_covers < 3:
        raise ValueError(f"expected at least 3 generated covers, got {generated_covers}")
    return True


def run(date_str: str, force: bool) -> None:
    if date_str == "today":
        date_str = today()
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
        raise EditorError("--date must be YYYY-MM-DD or today")
    day_dir = OUT / date_str
    if (day_dir / "edition.json").exists() and not force:
        print(f"[editorial] {date_str} 已存在；用 --force 才重跑，避免重复量产与额度浪费。")
        return

    ed = Editor(date_str, force)
    if ed.mode == "unavailable":
        raise EditorError("没有可用的火山引擎调用通道：本机无 ve arkcli，且未设置 ARK_API_KEY + ARK_FREE_ONLY_CONFIRMED=1")
    print(f"[editorial] {date_str} mode={ed.mode}", flush=True)

    # 1. 旧作扫描（先抓公开作品更新归档，再读归档）
    fetch_log = refresh_existing_works()
    works_text, works_n, works_src, work_titles = load_existing_works()
    keywords = works_keywords(work_titles)
    ed.audit["source_scan"] = {
        "platform": "抖音", "works_scanned": works_n,
        "purpose": "避重、标出可深化或可推翻的旧观点", "works_file": "source/existing-works.txt",
        "works_fetch": fetch_log,
    }
    (day_dir / "source").mkdir(parents=True, exist_ok=True)
    (day_dir / "source" / "existing-works.txt").write_text(works_text + "\n", encoding="utf-8")

    # 2. 三路独立找题
    candidates, per_model = ed.run_discovery(works_text)
    if len(candidates) != 36:
        raise EditorError(f"候选数应为36，实际{len(candidates)}")
    ed.audit["candidates36"] = candidates
    print(f"[editorial] discovery: {len(candidates)} candidates from {per_model}", flush=True)

    # 3. 预筛 20
    shortlist, rejected = ed.shortlist(candidates)
    if len(shortlist) != 20:
        raise EditorError(f"预筛应为20，实际{len(shortlist)}")
    ed.audit["shortlist20"] = shortlist
    ed.audit["shortlist_rejected_sample"] = rejected

    # 4. 总编定稿
    chief, _ = ed.validated_json(
        "chief", "内容总编", ed.chief_prompt(shortlist, keywords), TEXT_CHAINS["chief"],
        lambda o: ed.validator_selection(o, shortlist, keywords), max_tokens=5000)
    print(f"[editorial] chief selected 9: {[t['id'] for t in chief['topics']]}", flush=True)

    # 5. 红队挑战
    redteam_raw, _ = ed.validated_json(
        "redteam", "红队专家", ed.redteam_prompt(chief["topics"]), TEXT_CHAINS["redteam"],
        lambda o: ed.validator_redteam(o, chief["topics"]), max_tokens=4200)
    ed.audit["redteam"] = {
        "systemic_risks": redteam_raw["systemic_risks"],
        "reviews": redteam_raw["reviews"],
    }

    # 6. 总编修订（若失败则回退初选并记录）
    try:
        revised, _ = ed.validated_json(
            "revise", "内容总编", ed.revise_prompt(chief["topics"], redteam_raw, shortlist, keywords),
            TEXT_CHAINS["revise"], lambda o: ed.validator_revision(o, shortlist, chief["series_title"]),
            max_tokens=5200)
    except Exception as e:
        ed.fail_log("revise", "fallback-chief", str(e))
        revised = dict(chief)
        revised["replaced"] = []
        revised["redteam_applied"] = []
        for t in revised["topics"]:
            rt = next((r for r in redteam_raw["reviews"] if r["seed_id"] == t["id"]), None)
            if rt:
                t["red_team"] = {k: rt[k] for k in ("challenge", "logical_gap", "counterexample", "verdict", "fix")}
    print(f"[editorial] revised 9: {[t['id'] for t in revised['topics']]}", flush=True)

    topics = build_topics(revised)
    for t in topics:
        rt = next((r for r in redteam_raw["reviews"] if r["seed_id"] == t["id"]), None)
        if rt:
            t["red_team"] = {k: rt[k] for k in ("challenge", "logical_gap", "counterexample", "verdict", "fix")}

    # 7. 表达包：9 次
    for i, t in enumerate(topics, 1):
        print(f"[editorial] expression {i}/9 {t['id']}...", flush=True)
        pack, _ = ed.validated_json(
            "copy", "话术/标题/SEO专家", ed.copy_prompt(t), TEXT_CHAINS["copy"],
            lambda o, tt=t: ed.validator_copy(o, tt), max_tokens=4200)
        for k in ("title", "titles", "subtitles", "cover_copies", "hook", "key_lines", "closing",
                  "oral", "descriptions", "seo", "hashtags", "pinned_comment"):
            t[k] = pack[k]
        t["authors"] = {
            "discovery": (next((c["_model"] for c in candidates if c["_id"] == t["id"]), "")),
            "content_chief": ed.models_used.get("chief", "doubao-seed-2.0-mini"),
            "red_team": ed.models_used.get("redteam", "glm-5.4"),
            "red_team_revision": ed.models_used.get("revise", "doubao-seed-2.0-mini"),
            "expression": ed.models_used.get("copy", "deepseek-v4.1-flash"),
        }

    # 8. 口播校准：3 批 × 3 题
    for b in range(0, 9, 3):
        batch = topics[b:b + 3]
        try:
            got, _ = ed.validated_json(
                "oral", "配音导演", ed.oral_prompt(batch), TEXT_CHAINS["oral"],
                lambda o, bb=batch: ed.validator_oral(o, bb), max_tokens=4500)
            for t in batch:
                v = got[t["id"]]
                t["oral"] = {"30": v["oral_30"], "60": v["oral_60"], "90": v["oral_90"], "deep": v["oral_deep"]}
                t["authors"]["oral_calibration"] = ed.models_used.get("oral", "doubao-seed-2.0-mini")
        except Exception as e:
            ed.fail_log("oral", "keep-expression-script", str(e))
            for t in batch:
                t["authors"]["oral_calibration"] = "未校准（沿用表达包初稿）"

    # 9. 视觉导演：3 批 × 3 题
    for b in range(0, 9, 3):
        batch = topics[b:b + 3]
        try:
            got, _ = ed.validated_json(
                "visual", "视觉/配音导演", ed.visual_prompt(batch), TEXT_CHAINS["visual"],
                lambda o, bb=batch: ed.validator_visual(o, bb), max_tokens=3800)
            for t in batch:
                v = got[t["id"]]
                t["storyboard"] = v["storyboard"]
                t["animation"] = v["animation"]
                t["voice_direction"] = v["voice_direction"]
                t["authors"]["visual"] = ed.models_used.get("visual", "glm-5.4")
        except Exception as e:
            ed.fail_log("visual", "fallback-storyboard", str(e))
            for t in batch:
                t["storyboard"] = [
                    {"time": "00–12秒", "shot": "数据/关系图景入场：" + t["visual_motif"][:32], "voice": t["oral"]["60"][:40], "transition": "元素依次点亮"},
                    {"time": "12–30秒", "shot": "机制第一环用动态箭头与节点展开", "voice": t["mechanism_steps"][0][:40], "transition": "镜头推进到关键节点"},
                    {"time": "30–48秒", "shot": "反例/边界条件以对照图出现，绝对化表述被划掉", "voice": t["counterexample"][:40], "transition": "对照画面亮起再收拢"},
                    {"time": "48–60秒", "shot": "回到核心意象，一句判断字幕定格", "voice": t["oral"]["60"][-40:], "transition": "元素聚拢定格"},
                ]
                t["animation"] = "SVG/Canvas 数据关系图：节点按时间点亮，路径随机制推进连续变化，反例出现时高亮边界。"
                t["voice_direction"] = "普通话、温暖清晰；开场抛出疑问，机制段平稳，边界与结尾放慢并留停顿。"
                t["authors"]["visual"] = "程序化兜底（模型调用失败）"

    # 10. 质量终审 + 回改
    qc_raw = None
    try:
        qc_raw, _ = ed.validated_json(
            "qc", "质量审查员", ed.qc_prompt(topics), TEXT_CHAINS["qc"],
            lambda o: ed.validator_qc(o, topics), max_tokens=4500)
    except Exception as e:
        ed.fail_log("qc", "skip-qc", str(e))
        qc_raw = {"overall": "终审模型未返回结果；已执行本地禁用词/年份兜底检查。", "items": []}

    qc_applied, qc_flagged = 0, 0
    for it in (qc_raw.get("items") or []):
        if it.get("verdict") == "通过":
            continue
        qc_flagged += 1
        target, fix = it.get("target") or "", it.get("fix") or ""
        if target and fix and target != fix:
            for t in topics:
                if t["id"] == it["id"]:
                    if ed._replace_everywhere(t, target, fix):
                        qc_applied += 1
                    break
    year_fixes = sum(ed._strip_history_years(t) for t in topics)
    ed.audit["qc"] = {
        "overall": qc_raw.get("overall", ""),
        "items": qc_raw.get("items") or [],
        "applied_replacements": qc_applied,
        "flagged": qc_flagged,
        "history_year_rewrites": year_fixes,
    }
    print(f"[editorial] qc flagged={qc_flagged}, applied={qc_applied}, history_year_rewrites={year_fixes}", flush=True)

    # 11. 封面底图 + 排版
    try:
        sys.path.insert(0, str(ROOT / "scripts"))
        import editorial_cover  # type: ignore
    except Exception as e:
        raise EditorError(f"无法导入封面排版器 scripts/editorial_cover.py: {e}")
    covers_root = day_dir / "covers"
    bg_root = day_dir / "source" / "covers-bg"
    covers_root.mkdir(parents=True, exist_ok=True)
    bg_root.mkdir(parents=True, exist_ok=True)
    cover_count = 0
    cover_topics = select_cover_topics(topics, 3)
    cover_ids = {t["id"] for t in cover_topics}
    for i, t in enumerate(topics, 1):
        # 非 Top3 不调用图片模型，只保留可直接排版的封面文案与视觉提示。
        t["cover_prompt"] = ed.cover_bg_prompt(t)
        if t["id"] not in cover_ids:
            t["covers"] = {"3x4": [], "9x16": [], "16x9": []}
            t["authors"]["cover_image"] = "本期未生成成图（仅保留封面文案与视觉提示）"
            t["authors"]["cover_layout"] = "待生成 / 可由封面排版器一键出图"
            continue

        cdir = covers_root / t["id"]
        cdir.mkdir(parents=True, exist_ok=True)
        bg_path = bg_root / f"{t['id']}.jpg"
        prompt = t["cover_prompt"]
        if bg_path.exists() and bg_path.stat().st_size > 10000:
            src_kind = "reuse"
        else:
            print(f"[editorial] cover bg {cover_count + 1}/3 {t['id']}...", flush=True)
            src_kind = ed.generate_bg(prompt, bg_path, cover_count + 1)
        kicker = f"凌哥创作编辑部 · {revised['series_title']} {t['no']:0>2}/09"
        badge = f"{t.get('line', '')} · {t['no']}"
        sub = (t.get("subtitles") or [""])[0]
        ep_text = f"{t['no']} / 09"
        vertical_name = "cover-a-3x4.jpg"
        wide_name = "cover-a-16x9.jpg"
        editorial_cover.compose_3x4_A(
            str(bg_path), t["cover_copies"][0], sub, badge, kicker,
            ep_text, cdir / vertical_name)
        editorial_cover.compose_16x9_A(
            str(bg_path), t["cover_copies"][0], sub, badge, kicker,
            ep_text, cdir / wide_name)
        t["covers"] = {
            "3x4": [f"data/editorial-daily/{date_str}/covers/{t['id']}/{vertical_name}"],
            "9x16": [],
            "16x9": [f"data/editorial-daily/{date_str}/covers/{t['id']}/{wide_name}"],
        }
        t["authors"]["cover_image"] = ("doubao-seedream-5.0-flash" if src_kind.startswith("seedream")
                                       else ("复用已生成底图" if src_kind == "reuse" else "程序化兜底底图"))
        t["authors"]["cover_layout"] = "Pillow 程序化排版（精选 3:4 + 16:9）"
        cover_count += 2
    # 清理临时目录，不提交底图
    shutil.rmtree(bg_root, ignore_errors=True)
    for tmp in covers_root.glob("*/_ark_tmp"):
        shutil.rmtree(tmp, ignore_errors=True)

    # 12. 额度快照 + 审计
    ed.plan_after = snapshot_plan()
    ed.free_after = snapshot_free()
    plan_after_flat = ed.plan_after["periods"] if ed.plan_after else None
    quota = {
        "fetched_at": now_iso(),
        "profile": (ed.plan_before or ed.plan_after or {}).get("profile") or ("ark-api-key" if ed.mode == "ark-api-key" else ""),
        "plan_before": period_flat(ed.plan_before),
        "plan_after": plan_after_flat,
        "plan_delta": plan_delta(ed.plan_before, ed.plan_after),
        "free_quota_before": ed.free_before,
        "free_quota_after": ed.free_after,
        "note": ("本次调用走 Agent Plan 套餐；以上为 control-plane 前后快照，快照差值不等于单次调用成本。未切换按量通道，未走现金付费。"
                 if ed.mode == "arkcli-plan" else
                 "本次通过 ARK_API_KEY 通道调用（需 ARK_FREE_ONLY_CONFIRMED=1）；未读取 Agent Plan 控制面快照，实际额度以火山控制台为准。"),
    }
    ed.audit["quota_snapshots"] = {
        "before": ed.plan_before, "after": ed.plan_after,
        "free_before": ed.free_before, "free_after": ed.free_after,
    }
    ed.audit["finished_at"] = now_iso()
    ed.audit["mode"] = ed.mode
    ed.audit["total_text_tokens"] = ed.audit["total_text_tokens"]

    text_calls = len(ed.audit["call_log"])
    image_calls = sum(1 for x in ed.audit["image_log"] if x.get("source") != "pillow-fallback")
    redteam_replaced = len(revised.get("replaced") or [])
    redteam_modified = sum(1 for r in redteam_raw.get("reviews", []) if r.get("verdict") == "需修改")
    qc_adjusted = qc_applied
    summary = {
        "candidates": len(candidates),
        "shortlisted": len(shortlist),
        "final": len(topics),
        "roles": 12,
        "covers": cover_count,
        "cover_files": cover_count,
        "cover_base_images": len(cover_topics),
        "cover_topics": [t["id"] for t in cover_topics],
        "cover_policy": "每天仅为优先拍摄 Top3 各生成 3:4 与 16:9 封面 1 张，共 6 张",
        "retention_days": 3,
        "text_calls": text_calls,
        "image_calls": image_calls,
        "total_tokens": ed.audit["total_text_tokens"],
        "plan_monthly_percent_after": (plan_after_flat or {}).get("monthly", {}).get("percent"),
        "redteam_replaced": redteam_replaced,
        "redteam_modified": redteam_modified,
        "qc_adjusted": qc_adjusted,
        "mode": ed.mode,
        "cash_cost": 0 if ed.mode == "arkcli-plan" else None,
    }

    # 13. 组装 edition
    edition_no = 1
    old_index = load_json(OUT / "index.json", {"editions": []})
    for e in old_index.get("editions", []):
        if e.get("date") and e["date"] < date_str:
            edition_no += 1
    edition_label = f"第{edition_no:02d}期"

    roles = []
    replacements = {
        "03": f"9 条挑战；换掉 {redteam_replaced} 条重复题",
        "04": f"9 题《{revised['series_title']}》系列",
        "09": f"Top3 的 3:4/16:9 各 3 张，共 {cover_count} 张",
        "12": f"9 题终审；{qc_adjusted} 项微调已落实",
    }
    role_models = {
        "03": ed.models_used.get("redteam", "glm-5.4"),
        "04": ed.models_used.get("revise", "doubao-seed-2.0-mini"),
        "05": ed.models_used.get("copy", "deepseek-v4.1-flash"),
        "06": ed.models_used.get("copy", "deepseek-v4.1-flash"),
        "07": ed.models_used.get("copy", "deepseek-v4.1-flash"),
        "08": ed.models_used.get("visual", "glm-5.4"),
        "11": ed.models_used.get("oral", "doubao-seed-2.0-mini"),
        "12": ed.models_used.get("qc", "deepseek-v4.1-flash"),
    }
    for no, name, duty, models, output in ROLES_TEMPLATE:
        roles.append({"no": no, "name": name, "duty": duty,
                      "models": role_models.get(no, models), "output": replacements.get(no, output)})

    redteam_applied = revised.get("redteam_applied") or []
    if not redteam_applied:
        redteam_applied = [
            "红队逐条找反例、查逻辑，修订后才入刊",
            "收窄绝对化表述，补上成立边界",
            "去掉无依据数据与年份，统一语气",
        ]
    process = [
        {"step": "01", "name": "独立找题", "detail": "3 位策划师互不参考，各出 12 题", "count": f"{len(candidates)} 条候选",
         "models": "glm-5.4 · deepseek-v4.1-flash · doubao-seed-2.0-mini"},
        {"step": "02", "name": "压缩初筛", "detail": "合并同内核候选，保留五线最强 20 条", "count": f"{len(shortlist)} 条进入总编", "models": "本地预筛"},
        {"step": "03", "name": "总编定稿", "detail": "五线配额 2/2/1/2/2，先写出思想骨架", "count": "9 题",
         "models": ed.models_used.get("chief", "doubao-seed-2.0-mini")},
        {"step": "04", "name": "红队挑战", "detail": "找反例、查逻辑、识别重复题",
         "count": f"{redteam_replaced} 条建议替换 · {redteam_modified} 条需修改",
         "models": ed.models_used.get("redteam", "glm-5.4")},
        {"step": "05", "name": "总编修订", "detail": "删重复、换新题、去掉绝对化与无依据数据", "count": "9 题定稿",
         "models": ed.models_used.get("revise", "doubao-seed-2.0-mini")},
        {"step": "06", "name": "表达与视觉", "detail": "黄金开头/结构/标题/口播/SEO/分镜；Top3 精选封面", "count": f"9 套制作包 · {cover_count} 张精选封面",
         "models": "deepseek-v4.1-flash · glm-5.4 · doubao-seed-2.0-mini · Seedream 5.0 Flash"},
        {"step": "07", "name": "质量终审", "detail": "事实、绝对化、口径一致性复核并回改",
         "count": f"{qc_adjusted} 项微调已落实", "models": ed.models_used.get("qc", "deepseek-v4.1-flash")},
    ]

    edition = {
        "schema": "ling-editorial-daily-v1",
        "date": date_str,
        "edition": edition_label,
        "generated_at": now_iso(),
        "positioning": build_positions(),
        "series": {"title": revised["series_title"], "total": 9,
                   "note": "9 期互相递进，从个人选择写到产业规则、技术落地与认知判断。"},
        "summary": summary,
        "quota": quota,
        "process": process,
        "roles": roles,
        "redteam": {"systemic_risks": redteam_raw.get("systemic_risks", []),
                    "applied": redteam_applied},
        "selection_note": revised.get("selection_note", ""),
        "topics": topics,
    }
    validate_final_edition(edition)

    # 14. 落盘
    write_json(day_dir / "edition.json", edition)
    write_json(day_dir / "audit.json", ed.audit)
    write_json(OUT / "latest.json", edition)
    (OUT / "latest.js").write_text(
        "window.EDITORIAL_DAILY = " + json.dumps(edition, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    index = load_json(OUT / "index.json", {"editions": []})
    entries = [e for e in index.get("editions", []) if e.get("date") != date_str]
    entries.append({
        "date": date_str, "edition": edition_label, "series": revised["series_title"],
        "lead": topics[0]["title"], "topics": 9, "covers": cover_count, "candidates": len(candidates),
    })
    entries.sort(key=lambda x: x.get("date", ""), reverse=True)
    # 04 页往期菜单只保留近 3 天；更早的日期档案暂不物理删除，便于回溯。
    try:
        cutoff = (dt.date.fromisoformat(date_str) - dt.timedelta(days=2)).isoformat()
        entries = [e for e in entries if str(e.get("date", "")) >= cutoff]
    except ValueError:
        entries = entries[:3]
    write_json(OUT / "index.json", {"editions": entries, "retention_days": 3})
    print(f"[editorial] DONE {edition_label} {date_str}: {summary}", flush=True)


def main():
    ap = argparse.ArgumentParser(description="凌哥创作编辑部每日生产脚本")
    ap.add_argument("--date", default="today", help="YYYY-MM-DD 或 today")
    ap.add_argument("--force", action="store_true", help="覆盖当天已有档案")
    ap.add_argument("--validate-only", action="store_true", help="仅校验现有 latest.json / 指定日期 edition.json")
    args = ap.parse_args()
    try:
        if args.validate_only:
            path = OUT / "latest.json" if args.date == "today" else OUT / args.date / "edition.json"
            data = load_json(path)
            if not data:
                raise EditorError(f"找不到可校验的数据：{path}")
            validate_final_edition(data)
            print(json.dumps({"ok": True, "path": str(path), "date": data.get("date"),
                              "topics": len(data.get("topics", [])),
                              "summary": data.get("summary")}, ensure_ascii=False, indent=2))
            return
        run(args.date, args.force)
    except EditorError as e:
        print(f"[editorial] ERROR: {e}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"[editorial] FATAL: {type(e).__name__}: {e}", file=sys.stderr)
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()