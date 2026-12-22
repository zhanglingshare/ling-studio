#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""07 创意设计局 · 每日视觉巡检（v2.1 标准，确定性检查）

本地启动静态站，使用真实 Chromium 在 1440×900 与 390×844 下巡检工作台页面：
- 记录截图证据、控制台异常、布局/热区/对比度/动效降级等可复测问题
- 输出 v42/design07/audit-daily.json 与 v42/design07/audit-evidence/<date>/*.jpg
- 不自动改代码、不自动派活；只生成待凌哥拍板的建议

用法：
  python3 scripts/design_audit.py --serve-local
  python3 scripts/design_audit.py --base-url https://zhanglingshare.github.io/ling-studio
可选：
  --only 05,07       只巡检指定页面（调试用；默认全部）
  --keep-days 7      保留最近 N 天证据截图
"""
import argparse
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import sys
import threading
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / "v42" / "design07" / "audit-daily.json"
EVIDENCE_ROOT = ROOT / "v42" / "design07" / "audit-evidence"
SCHEMA_VERSION = 1
SCAN_VERSION = "design-audit-2.1"

TZ_BJ = timezone(timedelta(hours=8))

PAGES = [
    {"id": "00", "name": "门户首页", "route": "v42/index.html"},
    {"id": "01", "name": "个人画像", "route": "v42/01.html"},
    {"id": "02", "name": "价值势能", "route": "v42/02-editorial.html"},
    {"id": "03", "name": "探索空间", "route": "v42/index.html#explore"},
    {"id": "04", "name": "精准表达", "route": "v42/04-observe.html"},
    {"id": "05", "name": "产业决策推演", "route": "v42/research/05.html"},
    {"id": "06", "name": "数学馆", "route": "v42/research/06.html"},
    {"id": "07", "name": "创意设计局", "route": "v42/design07/index.html"},
    {"id": "总", "name": "调度中心", "route": "v42/dispatch.html"},
]

VIEWPORTS = [
    {"key": "desktop", "width": 1440, "height": 900, "label": "桌面 1440"},
    {"key": "mobile", "width": 390, "height": 844, "label": "手机 390"},
]

DIMS = ["稳定性", "布局", "排版", "对比度", "移动触控", "可达性", "动效", "内容"]
SEV_WEIGHT = {"P0": 30, "P1": 8, "P2": 3}
SEV_ORDER = {"P0": 0, "P1": 1, "P2": 2}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def start_static_server(root: Path):
    handler = functools.partial(QuietHandler, directory=str(root))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    return srv, f"http://127.0.0.1:{port}"


JS_METRICS = r"""
() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = {};
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.01;
  };
  const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 36);
  const de = document.documentElement, body = document.body;
  out.title = document.title || '';
  const h1 = document.querySelector('h1');
  out.h1 = h1 ? clean(h1.innerText || h1.textContent, 120) : '';
  out.viewportMeta = !!document.querySelector('meta[name="viewport"]');
  out.overflow = Math.max(0, Math.max(de.scrollWidth, body ? body.scrollWidth : 0) - vw);
  out.scrollHeight = Math.max(de.scrollHeight, body ? body.scrollHeight : 0);

  // images
  const imgs = Array.from(document.images || []);
  out.brokenImages = imgs.filter(i => visible(i) && i.getAttribute('src') && i.complete && i.naturalWidth === 0)
    .slice(0, 8).map(i => ({src: clean(i.currentSrc || i.getAttribute('src'), 120), alt: clean(i.alt, 40)}));
  out.distortedImages = [];
  imgs.forEach(i => {
    if (!visible(i) || !i.naturalWidth || !i.naturalHeight) return;
    const cs = getComputedStyle(i);
    if (cs.objectFit === 'cover' || cs.objectFit === 'contain') return;
    const r = i.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const nr = i.naturalWidth / i.naturalHeight;
    const rr = r.width / r.height;
    const diff = Math.abs(rr - nr) / nr;
    if (diff > 0.05) out.distortedImages.push({src: clean(i.currentSrc || i.getAttribute('src'), 100), diff: Math.round(diff * 100), w: Math.round(r.width), h: Math.round(r.height)});
  });
  out.distortedImages = out.distortedImages.slice(0, 6);

  // small interactive targets
  const ints = Array.from(document.querySelectorAll('a,button,input,select,textarea,[role="button"],[onclick]')).filter(el => {
    if (!visible(el)) return false;
    const cs = getComputedStyle(el);
    if (cs.pointerEvents === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < vh * 1.15;
  });
  const small = [];
  ints.forEach(el => {
    const r = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const cs = getComputedStyle(el);
    const cls = String((el.className && el.className.toString()) || '');
    const bg = parseColor(cs.backgroundColor);
    const hasBg = bg && bg[3] > 0.05;
    const hasBorder = cs.borderStyle !== 'none' && parseFloat(cs.borderWidth || '0') > 0;
    const primary = ['button', 'input', 'select', 'textarea'].includes(tag) || el.getAttribute('role') === 'button' || (tag === 'a' && (/btn|button|cta|primary/i.test(cls) || hasBg || hasBorder));
    if (r.width < 44 || r.height < 44) {
      small.push({
        tag, primary,
        text: clean(el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '', 28),
        w: Math.round(r.width), h: Math.round(r.height),
        cls: clean((el.className && el.className.toString()) || '', 40),
        selector: el.id ? ('#' + el.id) : (tag + (el.className ? '.' + String(el.className).trim().split(/\s+/)[0] : ''))
      });
    }
  });
  out.smallTargetsCount = small.length;
  out.smallPrimary = small.filter(x => x.primary).slice(0, 10);
  out.smallPrimaryCount = small.filter(x => x.primary).length;
  out.smallSecondary = small.filter(x => !x.primary).slice(0, 8);
  out.smallSecondaryCount = small.filter(x => !x.primary).length;

  // text elements
  const isTextEl = (el) => {
    if (!visible(el)) return false;
    if (el instanceof SVGElement) return false;
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'OPTION'].includes(el.tagName)) return false;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.textContent && n.textContent.trim().length > 0) return true;
    }
    return false;
  };
  const textEls = Array.from(document.querySelectorAll('body *')).filter(isTextEl);

  const famCats = new Set();
  const rawFams = new Set();
  const famCat = (f) => {
    const l = f.toLowerCase();
    if (/mono|consol|menlo|courier/.test(l)) return '等宽';
    if (/serif|song|kai|times/.test(l) && !/sans/.test(l)) return '衬线';
    return '无衬线';
  };
  textEls.forEach(el => {
    const f = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (f) { rawFams.add(f); famCats.add(famCat(f)); }
  });
  out.fontFamilies = Array.from(famCats);
  out.fontFamiliesRaw = Array.from(rawFams).slice(0, 12);

  out.tinyTexts = [];
  textEls.forEach(el => {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize || '0');
    if (fs < 10) out.tinyTexts.push({size: Math.round(fs * 10) / 10, text: clean(el.textContent, 26), cls: clean((el.className && el.className.toString()) || '', 28), selector: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\s+/)[0] : '')});
  });
  out.tinyTextsCount = out.tinyTexts.length;
  out.tinyTexts = out.tinyTexts.slice(0, 8);

  // contrast on visible first-screen text, conservatively only when solid background found and no bg image
  function parseColor(s) {
    const m = String(s || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(x => parseFloat(x.trim()));
    if (p.length < 3 || p.some(x => Number.isNaN(x))) return null;
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function lum(c) {
    const a = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  }
  function contrast(fg, bg) {
    const l1 = lum(fg), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const lowContrast = [];
  const contrastSeen = new Set();
  for (const el of textEls) {
    if (el.getBoundingClientRect().bottom < 0 || el.getBoundingClientRect().top > vh) continue;
    if (contrastSeen.size > 180) break;
    const cs = getComputedStyle(el);
    const txt = clean(el.textContent, 24);
    if (!txt) continue;
    const fs = parseFloat(cs.fontSize || '0');
    const fw = parseInt(cs.fontWeight || '400', 10);
    if (fs < 10) continue;
    const fg = parseColor(cs.color);
    if (!fg || fg[3] < 0.95) continue;
    let bg = null, unknown = false, e = el;
    while (e && e !== document.documentElement) {
      const ecs = getComputedStyle(e);
      if (ecs.backgroundImage && ecs.backgroundImage !== 'none') { unknown = true; break; }
      const c = parseColor(ecs.backgroundColor);
      if (c && c[3] > 0.95) { bg = c; break; }
      e = e.parentElement;
    }
    if (unknown || !bg) continue;
    contrastSeen.add(el);
    const ratio = contrast(fg, bg);
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const need = large ? 3.0 : 4.5;
    if (ratio < need - 0.05) {
      lowContrast.push({ratio: Math.round(ratio * 100) / 100, need, size: Math.round(fs * 10) / 10, weight: fw, text: txt, selector: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).trim().split(/\s+/)[0] : '')});
    }
  }
  lowContrast.sort((a, b) => a.ratio - b.ratio);
  out.contrastChecked = contrastSeen.size;
  out.contrastIssues = lowContrast.slice(0, 8);
  out.contrastCount = lowContrast.length;

  // missing hash targets
  out.deadHashes = [];
  Array.from(document.querySelectorAll('a[href^="#"]')).forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href.length <= 1) return;
    const id = decodeURIComponent(href.slice(1));
    if (!document.getElementById(id)) out.deadHashes.push({href, text: clean(a.innerText || a.getAttribute('aria-label'), 24)});
  });
  out.deadHashes = out.deadHashes.slice(0, 6);

  // real occlusion: elementFromPoint on h1 at three points (ignores pointer-events:none decorative layers)
  out.overlap = null;
  if (h1 && visible(h1)) {
    const hr = h1.getBoundingClientRect();
    const pts = [[hr.left + hr.width * 0.22, hr.top + hr.height * 0.5], [hr.left + hr.width * 0.5, hr.top + hr.height * 0.5], [hr.left + hr.width * 0.78, hr.top + hr.height * 0.5]];
    for (const [px, py] of pts) {
      if (px < 0 || py < 0 || px > vw || py > vh) continue;
      let top = document.elementFromPoint(px, py);
      let blocked = null;
      while (top) {
        if (top === h1 || top.contains(h1) || h1.contains(top) || top === document.body || top === document.documentElement) { blocked = null; break; }
        blocked = top;
        top = top.parentElement;
      }
      if (blocked) {
        const r = blocked.getBoundingClientRect();
        out.overlap = {tag: blocked.tagName.toLowerCase(), cls: clean((blocked.className && blocked.className.toString()) || '', 36), h1: clean(h1.innerText, 36), area: Math.round(r.width * r.height)};
        break;
      }
    }
  }

  // style rules
  let focusRules = 0, motionRules = 0, ruleCount = 0;
  for (const ss of Array.from(document.styleSheets)) {
    let rules = null;
    try { rules = ss.cssRules; } catch (e) { continue; }
    if (!rules) continue;
    for (const r of Array.from(rules)) {
      ruleCount++;
      const t = r.cssText || '';
      if (t.includes(':focus-visible')) focusRules++;
      if (t.includes('prefers-reduced-motion')) motionRules++;
    }
  }
  out.styleRuleCount = ruleCount;
  out.focusVisibleRules = focusRules;
  out.reducedMotionRules = motionRules;
  return out;
}
"""


def short(s, n=48):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def finding(rule, severity, dimension, title, detail, suggestion, acceptance, viewport=None, selector="", count=1):
    return {
        "rule": rule,
        "severity": severity,
        "dimension": dimension,
        "title": title,
        "detail": detail,
        "suggestion": suggestion,
        "acceptance": acceptance,
        "viewport": viewport,
        "selector": selector,
        "count": count,
    }


def analyze_metrics(meta, vp, shots):
    """把单页单视口的测量结果转成规则化建议；同一规则跨视口合并。"""
    out = []
    vpkey = vp["key"]
    vplabel = vp["label"]

    if meta.get("errors"):
        errs = "; ".join(short(e, 90) for e in meta["errors"][:3])
        out.append(finding(
            "js_error", "P0", "稳定性", "页面存在未捕获脚本错误",
            f"{vplabel}：{len(meta['errors'])} 条 · {errs}",
            "先修复脚本异常或缺失依赖，确保加载与核心交互无 pageerror；不以吞掉异常掩盖。",
            f"复测 {vplabel} pageerror = 0，核心交互可正常响应。",
            vpkey, "window.error", len(meta["errors"]),
        ))
    if meta.get("badResponses"):
        bad = meta["badResponses"][:4]
        detail = "; ".join(f"{short(x['url'], 64)} → HTTP {x['status']}" for x in bad)
        out.append(finding(
            "http_asset", "P0", "稳定性", "同源资源请求失败",
            f"{vplabel}：{len(meta['badResponses'])} 个资源返回 ≥400 · {detail}",
            "修复资源路径或缺失文件；图片/字体失败不能靠隐藏占位掩盖。",
            f"复测 {vplabel} 同源资源失败 = 0。",
            vpkey, bad[0]["url"] if bad else "", len(meta["badResponses"]),
        ))
    if meta.get("overflow", 0) > 1:
        out.append(finding(
            "overflow", "P0", "布局", "页面出现横向溢出",
            f"{vplabel}：scrollWidth 超出 {meta['overflow']} px（视口 {vp['width']} px）",
            "定位超宽元素并限制 max-width / 网格最小宽度 / 图片宽度；禁止用 body overflow-x:hidden 掩盖。",
            f"复测 {vplabel}：documentElement.scrollWidth ≤ innerWidth + 1。",
            vpkey, "html", 1,
        ))
    if meta.get("brokenImages"):
        names = "; ".join(short(x["src"], 58) for x in meta["brokenImages"][:3])
        out.append(finding(
            "broken_images", "P0", "稳定性", "页面存在坏图 / 缺图",
            f"{vplabel}：{len(meta['brokenImages'])} 张图片 naturalWidth=0 · {names}",
            "补回缺失图片或修正路径；保留真实素材标注，不用空白占位冒充。",
            f"复测 {vplabel}：页面可见图片 naturalWidth > 0。",
            vpkey, meta["brokenImages"][0].get("src", ""), len(meta["brokenImages"]),
        ))
    if meta.get("distortedImages"):
        d = meta["distortedImages"][:2]
        detail = "; ".join(f"{short(x['src'], 50)} 比例偏差 {x['diff']}%" for x in d)
        out.append(finding(
            "distorted_images", "P1", "排版", "图片比例被拉伸",
            f"{vplabel}：{len(meta['distortedImages'])} 张图片宽高比偏差 >5% · {detail}",
            "使用 object-fit: cover/contain 或保持原比例容器，避免主体被拉扁。",
            f"复测 {vplabel}：图片宽高比偏差 ≤5%。",
            vpkey, "img", len(meta["distortedImages"]),
        ))
    if meta.get("overlap"):
        o = meta["overlap"]
        out.append(finding(
            "fixed_overlap", "P0", "布局", "固定 / 吸顶层遮挡主标题",
            f"{vplabel}：{o['cls'] or o['tag']} 覆盖 H1 点击中心点（H1「{short(o.get('h1', ''), 18)}」）",
            "为吸顶栏预留顶部安全距离，或调整 hero 起点；锚点需加 scroll-margin-top。",
            f"复测 {vplabel}：H1 三个采样点均命中标题自身，无遮挡。",
            vpkey, o.get("cls") or o["tag"], 1,
        ))
    if vpkey == "mobile":
        prim = meta.get("smallPrimary") or []
        if prim:
            samples = "; ".join(f"{x['tag']}「{short(x['text'], 14)}」{x['w']}×{x['h']}" for x in prim[:4])
            out.append(finding(
                "small_primary_targets", "P1", "移动触控", "手机端核心控件热区低于 44px",
                f"手机 390：{meta.get('smallPrimaryCount', len(prim))} 个核心控件 <44×44px · {samples}",
                "保持视觉尺寸可不变，用 padding / 伪元素 / 外层 label 把核心可点击热区补到 ≥44×44px。",
                "复测手机 390：主要按钮/输入/切换热区均 ≥44×44px，且不互相重叠。",
                vpkey, prim[0].get("selector", ""), meta.get("smallPrimaryCount", len(prim)),
            ))
    if meta.get("contrastIssues"):
        c = meta["contrastIssues"]
        worst = c[0]["ratio"]
        sev = "P1" if worst < 3.5 and any(x["size"] >= 12 for x in c) else "P2"
        samples = "; ".join(f"「{short(x['text'], 16)}」{x['ratio']}:1 (需 {x['need']}:1)" for x in c[:3])
        out.append(finding(
            "contrast", sev, "对比度", "首屏文字对比度不足",
            f"{vplabel}：{meta.get('contrastCount', len(c))} 处低于 WCAG AA · {samples}",
            "提升文字/背景明度差至正文 ≥4.5:1、辅助说明 ≥3:1；不要只加粗或换更亮装饰。",
            f"复测 {vplabel}：核心文本对比度 ≥4.5:1，辅助说明 ≥3:1。",
            vpkey, c[0].get("selector", ""), meta.get("contrastCount", len(c)),
        ))
    if meta.get("tinyTexts"):
        samples = "; ".join(f"「{short(x['text'], 14)}」{x['size']}px" for x in meta["tinyTexts"][:3])
        out.append(finding(
            "tiny_text", "P2", "排版", "存在小于 10px 的辅助文字",
            f"{vplabel}：{meta.get('tinyTextsCount', len(meta['tinyTexts']))} 处文字 <10px · {samples}",
            "辅助标签不低于 10px；优先精简文案或提高层级，而不是继续缩小字。",
            f"复测 {vplabel}：需阅读的文字 ≥10px（装饰性微型标记单独标注）。",
            vpkey, meta["tinyTexts"][0].get("selector", ""), meta.get("tinyTextsCount", len(meta["tinyTexts"])),
        ))
    if len(meta.get("fontFamilies") or []) > 2:
        out.append(finding(
            "font_families", "P2", "排版", "页面字体家族超过两套",
            f"{vplabel}：{len(meta['fontFamilies'])} 类 · {', '.join(meta['fontFamilies'][:5])}",
            "收敛为无衬线 + 等宽两套；特殊展示字体需说明只用于品牌标题。",
            f"复测 {vplabel}：计算样式中的主要字体家族 ≤2。",
            vpkey, "body", len(meta["fontFamilies"]),
        ))
    if meta.get("focusVisibleRules", 0) == 0:
        out.append(finding(
            "focus_visible", "P2", "可达性", "未检测到 focus-visible 焦点样式",
            f"{vplabel}：样式表中 :focus-visible 规则 = 0（共 {meta.get('styleRuleCount', 0)} 条规则）",
            "为按钮、链接、输入补统一的 :focus-visible 外轮廓；不要移除键盘焦点。",
            f"复测 {vplabel}：:focus-visible 规则存在，键盘 Tab 焦点可见。",
            vpkey, "button,a,input", 1,
        ))
    if meta.get("reducedMotionRules", 0) == 0:
        out.append(finding(
            "reduced_motion", "P2", "动效", "未检测到 reduced-motion 降级",
            f"{vplabel}：样式表中 prefers-reduced-motion 规则 = 0",
            "为非必要动画补 @media(prefers-reduced-motion:reduce){animation:none;transition:none}，保留静态最终态。",
            f"复测 {vplabel}：开启减少动态效果后无持续动画且内容完整。",
            vpkey, "@media (prefers-reduced-motion)", 1,
        ))
    if not meta.get("title") or not meta.get("h1"):
        out.append(finding(
            "missing_heading", "P1", "内容", "缺少页面标题或主标题",
            f"{vplabel}：title={'有' if meta.get('title') else '无'} · H1={'有' if meta.get('h1') else '无'}",
            "补真实 title 与唯一 H1，确保用户和搜索引擎知道此页在讲什么。",
            f"复测 {vplabel}：document.title 非空且仅 1 个可见 H1。",
            vpkey, "h1", 1,
        ))
    if not meta.get("viewportMeta"):
        out.append(finding(
            "viewport_meta", "P1", "移动触控", "缺少 viewport meta",
            f"{vplabel}：未找到 name=viewport 的 meta",
            "补 <meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">。",
            f"复测 {vplabel}：viewport meta 存在且移动端缩放正常。",
            vpkey, "head", 1,
        ))
    return out


def merge_findings(findings):
    """同一页面同一 rule 跨视口合并，避免列表刷屏；证据保留两个视口。"""
    groups = {}
    for f in findings:
        key = f["rule"]
        if key not in groups:
            groups[key] = dict(f)
            groups[key]["viewports"] = [f["viewport"]] if f.get("viewport") else []
            groups[key]["details"] = [f["detail"]] if f.get("detail") else []
        else:
            g = groups[key]
            if SEV_ORDER[f["severity"]] < SEV_ORDER[g["severity"]]:
                g["severity"] = f["severity"]
                g["title"] = f["title"]
                g["suggestion"] = f["suggestion"]
                g["acceptance"] = f["acceptance"]
            if f.get("viewport") and f["viewport"] not in g["viewports"]:
                g["viewports"].append(f["viewport"])
            if f.get("detail") and f["detail"] not in g["details"]:
                g["details"].append(f["detail"])
            g["count"] = int(g.get("count", 1)) + int(f.get("count", 1))
    merged = []
    for g in groups.values():
        g["detail"] = " ｜ ".join(g.pop("details"))
        g["viewport"] = "/".join(g.pop("viewports")) if g.get("viewports") else ""
        merged.append(g)
    merged.sort(key=lambda x: (SEV_ORDER[x["severity"]], DIMS.index(x["dimension"]) if x["dimension"] in DIMS else 99, x["title"]))
    return merged


def run_scan(base_url, only=None, keep_days=7):
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:
        print("需要先安装 playwright：python -m pip install playwright && python -m playwright install chromium", file=sys.stderr)
        raise

    now = datetime.now(TZ_BJ)
    day = now.strftime("%Y-%m-%d")
    evidence_dir = EVIDENCE_ROOT / day
    evidence_dir.mkdir(parents=True, exist_ok=True)

    pages = [p for p in PAGES if not only or p["id"] in only]
    for p in pages:
        p["findings"] = []

    with sync_playwright() as pw:
        exe = os.environ.get("CHROMIUM_PATH") or ""
        if not exe and Path("/usr/local/bin/chromium").exists():
            exe = "/usr/local/bin/chromium"
        launch_opts = {"args": ["--no-sandbox", "--force-device-scale-factor=1", "--hide-scrollbars"]}
        if exe:
            launch_opts["executable_path"] = exe
        browser = pw.chromium.launch(**launch_opts)
        for page_def in pages:
            pid = page_def["id"]
            fsafe = "home" if pid == "总" else pid
            for vp in VIEWPORTS:
                ctx = browser.new_context(viewport={"width": vp["width"], "height": vp["height"]}, device_scale_factor=1, locale="zh-CN")
                page = ctx.new_page()
                errors = []
                bad_responses = []
                page.on("pageerror", lambda err: errors.append(short(str(err), 140)))
                origin = base_url.rstrip("/")
                def on_response(resp):
                    try:
                        if resp.status >= 400 and resp.url.startswith(origin):
                            bad_responses.append({"status": resp.status, "url": resp.url.replace(origin, "")})
                    except Exception:
                        pass
                page.on("response", on_response)
                url = base_url.rstrip("/") + "/" + page_def["route"].lstrip("/")
                started = time.time()
                load_ok = True
                try:
                    page.goto(url, wait_until="load", timeout=30000)
                except Exception as e:
                    load_ok = False
                    errors.append("goto: " + short(str(e), 110))
                page.wait_for_timeout(1300)
                if "#" in page_def["route"]:
                    try:
                        anchor_id = page_def["route"].split("#", 1)[1]
                        page.evaluate("id => { const el = document.getElementById(id); if (el) el.scrollIntoView({block:'start'}); }", anchor_id)
                        page.wait_for_timeout(500)
                    except Exception:
                        pass
                try:
                    meta = page.evaluate(JS_METRICS)
                except Exception as e:
                    meta = {}
                    errors.append("metrics: " + short(str(e), 90))
                meta["errors"] = errors
                meta["badResponses"] = bad_responses

                shot_name = f"{fsafe}-{vp['key']}.jpg"
                shot_path = evidence_dir / shot_name
                try:
                    page.screenshot(path=str(shot_path), type="jpeg", quality=72, full_page=False)
                    meta["screenshot"] = f"audit-evidence/{day}/{shot_name}"
                except Exception:
                    meta["screenshot"] = ""
                meta["load_ok"] = load_ok
                meta["elapsed"] = round(time.time() - started, 2)

                for f in analyze_metrics(meta, vp, meta.get("screenshot")):
                    f["screenshot"] = meta.get("screenshot", "")
                    f["meta"] = {
                        "load_ok": load_ok,
                        "screenshot": meta.get("screenshot", ""),
                        "viewport": vp["label"],
                    }
                    page_def["findings"].append(f)
                ctx.close()
                print(f"  scanned {pid} {vp['key']} in {meta['elapsed']}s · errors={len(errors)}", flush=True)
        browser.close()

    # merge, assign IDs, compute score
    all_findings = []
    out_pages = []
    seq = 0
    for p in pages:
        merged = merge_findings(p["findings"])
        counts = {"P0": 0, "P1": 0, "P2": 0}
        dim_counts = {d: 0 for d in DIMS}
        for f in merged:
            counts[f["severity"]] = counts.get(f["severity"], 0) + 1
            dim_counts[f["dimension"]] = dim_counts.get(f["dimension"], 0) + 1
        score = max(0, 100 - 30 * counts["P0"] - 8 * counts["P1"] - 3 * counts["P2"])
        status = "不通过" if counts["P0"] else ("待修" if counts["P1"] else "通过")
        fsafe = "home" if p["id"] == "总" else p["id"]
        item = {
            "id": p["id"],
            "name": p["name"],
            "route": p["route"],
            "status": status,
            "health": score,
            "counts": counts,
            "dimensions": dim_counts,
            "findings": [],
            "shots": {
                "desktop": f"audit-evidence/{day}/{fsafe}-desktop.jpg",
                "mobile": f"audit-evidence/{day}/{fsafe}-mobile.jpg",
            },
        }
        for f in merged:
            seq += 1
            fid = f"AUD-{now.strftime('%y%m%d')}-{seq:02d}"
            out = dict(f)
            out.update({"id": fid, "page_id": p["id"], "page_name": p["name"], "route": p["route"], "date": day})
            out.pop("meta", None)
            item["findings"].append(fid)
            all_findings.append(out)
        out_pages.append(item)

    total_counts = {"P0": 0, "P1": 0, "P2": 0}
    for f in all_findings:
        total_counts[f["severity"]] += 1
    overall = round(sum(p["health"] for p in out_pages) / max(1, len(out_pages)))
    payload = {
        "schema_version": SCHEMA_VERSION,
        "scan_version": SCAN_VERSION,
        "date": day,
        "generated_at": now.strftime("%Y-%m-%d %H:%M:%S"),
        "timezone": "Asia/Shanghai",
        "is_sample": False,
        "summary": {
            "pages_total": len(out_pages),
            "pages_scanned": len(out_pages),
            "views": len(VIEWPORTS),
            "findings": len(all_findings),
            "counts": total_counts,
            "health": overall,
            "status": "不通过" if total_counts["P0"] else ("待修" if total_counts["P1"] else "通过"),
            "vision_review": {"enabled": False, "note": "本轮为本地确定性检查；视觉总监复核在下一步接入"},
        },
        "dimensions": DIMS,
        "pages": out_pages,
        "findings": all_findings,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # prune old evidence
    try:
        dirs = sorted([d for d in EVIDENCE_ROOT.iterdir() if d.is_dir() and re.match(r"^\d{4}-\d{2}-\d{2}$", d.name)])
        for d in dirs[:-keep_days]:
            shutil.rmtree(d, ignore_errors=True)
    except Exception:
        pass
    return payload


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", default="", help="站点基础地址；缺省在本地启动静态服务器")
    ap.add_argument("--serve-local", action="store_true", help="显式使用本地静态服务器（默认也是）")
    ap.add_argument("--only", default="", help="只巡检指定页面 id，逗号分隔")
    ap.add_argument("--keep-days", type=int, default=7)
    args = ap.parse_args()
    only = [x.strip() for x in args.only.split(",") if x.strip()] if args.only else None
    srv = None
    base = args.base_url.rstrip("/")
    if not base:
        srv, base = start_static_server(ROOT)
    try:
        payload = run_scan(base, only=only, keep_days=args.keep_days)
    finally:
        if srv:
            srv.shutdown()
            srv.server_close()
    print(json.dumps({
        "file": str(OUT_JSON),
        "generated_at": payload["generated_at"],
        "summary": payload["summary"],
        "pages": [{"id": p["id"], "name": p["name"], "status": p["status"], "health": p["health"], "counts": p["counts"]} for p in payload["pages"]],
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()