#!/usr/bin/env python3
"""Render corrected style-direction samples for WO-20261226-automation-flow.

V2-01: real assets (portrait + 3 real covers + real weekly stats) + Ark cinematic
       command-center background + code-drawn UI.
V2-02: Ark parallel-lanes atmosphere + code-drawn five-lane pipeline; no fake progress.

Outputs HTML + 1920x1080 PNG into assets/ark-styleframes/v2/.
"""
from __future__ import annotations

import base64
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

V42 = Path(__file__).resolve().parents[1]
WO = V42 / "work-orders" / "WO-20261226-automation-flow"
OUT = WO / "assets" / "ark-styleframes" / "v2"
OUT.mkdir(parents=True, exist_ok=True)


def data_uri(path: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def esc(s: str) -> str:
    return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


BASE_CSS = """
*{box-sizing:border-box}
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#060b13;
  font-family:'Noto Sans CJK SC','Noto Sans SC','Source Han Sans SC',sans-serif;color:#f2f4f1}
.frame{position:relative;width:1920px;height:1080px;overflow:hidden;background:#060b13}
.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}
.top{position:absolute;left:64px;right:64px;top:30px;height:56px;display:flex;align-items:center;justify-content:space-between;z-index:3}
.brand{display:flex;align-items:center;gap:14px;font-size:22px;font-weight:800;letter-spacing:.05em;color:#f2f4f1}
.brand i{width:12px;height:12px;border-radius:3px;background:#f2c879;box-shadow:0 0 22px rgba(242,200,121,.8);display:block}
.top-right{display:flex;gap:10px;align-items:center}
.pill{font-size:16px;line-height:1;padding:11px 16px;border-radius:999px;border:1px solid rgba(155,175,195,.28);background:rgba(6,12,22,.66);color:#c8d4e0;letter-spacing:.02em;backdrop-filter:blur(12px);white-space:nowrap}
.pill.gold{border-color:rgba(242,200,121,.55);color:#ffe4ad;background:rgba(44,32,12,.55)}
.pill.cyan{border-color:rgba(98,224,203,.46);color:#9df3e4;background:rgba(9,40,40,.5)}
.panel{background:linear-gradient(180deg,rgba(8,16,28,.87),rgba(6,12,22,.82));border:1px solid rgba(155,175,195,.2);border-radius:22px;backdrop-filter:blur(18px);box-shadow:0 24px 70px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.05)}
.chip{display:inline-flex;align-items:center;gap:6px;font-size:14px;line-height:1;padding:8px 11px;border-radius:999px;border:1px solid rgba(155,175,195,.28);color:#c8d4e0;background:rgba(10,20,34,.7);white-space:nowrap}
.chip.gold{border-color:rgba(242,200,121,.5);color:#ffe4ad;background:rgba(46,34,14,.62)}
.chip.cyan{border-color:rgba(98,224,203,.42);color:#9df3e4;background:rgba(8,38,38,.55)}
.chip.red{border-color:rgba(255,136,112,.5);color:#ffb5a5;background:rgba(54,18,16,.58)}
.gold{color:#f2c879}.cyan{color:#62e0cb}.muted{color:#9bafc3}
code{font-family:'Noto Sans Mono',ui-monospace,monospace;font-size:.92em;color:#cfe0ef}
"""

# ----------------------------------------------------------------------------
# V2-01 command-center concept
# ----------------------------------------------------------------------------
opp = json.loads((V42 / "opportunity-recommendations.json").read_text(encoding="utf-8"))
o0 = opp["items"][0]
weekly = json.loads((V42 / "data" / "reviews" / "weekly" / "latest.json").read_text(encoding="utf-8"))
works = weekly["works"]
portrait = data_uri(WO / "assets" / "zhang-ling.jpg", "image/jpeg")
bg1 = data_uri(OUT / "V2-01-command-bg.png", "image/png")

work_cards = []
for it in works:
    cover = V42 / it["cover_image"]
    img = data_uri(cover, "image/jpeg")
    title = esc(it["title"])
    work_cards.append(
        f"""<div class="work">
  <div class="work-cover"><img src="{img}" alt=""><span class="real-tag">真实封面</span></div>
  <div class="work-title">{title}</div>
  <div class="work-stats"><b>{it['duration_s']}s</b><span>{it['likes']} 赞</span><span>{it['comments']} 评</span></div>
</div>"""
    )

lanes = [
    ("01", "分镜导演", "豆包", "分镜 / 标题 / 口播", "done", "已成包"),
    ("02", "代码视觉", "WorkBuddy", "HTML 动效 / 精确图表", "run", "P0 在途"),
    ("03", "复杂图", "方舟 Seedream", "场景 / 隐喻 / 封面图层", "run", "V2 方向样"),
    ("04", "视频", "AI MATE", "全部视频镜头", "wait", "未开跑"),
    ("05", "总装 & 回执", "豆包", "合成 / QA / runs", "wait", "待接入"),
]
lane_html = "".join(
    f"""<div class="lane {cls}"><span class="ln">{n}</span><div class="lane-t"><b>{name}</b><small>{who}</small></div><p>{desc}</p><span class="lane-st">{st}</span></div>"""
    for n, name, who, desc, cls, st in lanes
)

html1 = f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>{BASE_CSS}
.scrim{{position:absolute;inset:0;z-index:1;background:
  linear-gradient(180deg,rgba(3,8,15,.78) 0%,rgba(3,8,15,.34) 34%,rgba(3,8,15,.58) 72%,rgba(3,8,15,.92) 100%),
  radial-gradient(1100px 520px at 50% 42%,rgba(3,8,15,.04),rgba(3,8,15,.55) 78%)}}
.grid{{position:absolute;z-index:3;left:64px;right:64px;top:112px;bottom:62px;display:grid;grid-template-columns:770px 1fr 388px;gap:22px}}
.col{{min-width:0;display:flex;flex-direction:column;gap:16px}}
.eyebrow{{font-size:15px;font-weight:700;letter-spacing:.22em;color:#7f9bb4}}
h1{{margin:6px 0 2px;font-size:64px;line-height:1.04;letter-spacing:-.035em;font-weight:900;color:#f6f8f6;text-shadow:0 4px 30px rgba(0,0,0,.65)}}
.lead{{margin:4px 0 2px;font-size:20px;line-height:1.55;color:#c5d2df;max-width:720px}}
.works{{padding:18px 18px 16px}}
.panel-head{{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;font-size:19px;font-weight:800;color:#f2f4f1}}
.work-row{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}}
.work{{background:rgba(9,18,31,.76);border:1px solid rgba(155,175,195,.17);border-radius:14px;overflow:hidden}}
.work-cover{{position:relative;height:236px;overflow:hidden;background:#0b1626}}
.work-cover img{{width:100%;height:100%;object-fit:cover;object-position:center 28%;display:block}}
.real-tag{{position:absolute;left:9px;top:9px;font-size:12px;font-weight:700;padding:5px 8px;border-radius:6px;background:rgba(4,10,18,.82);color:#9df3e4;border:1px solid rgba(98,224,203,.4)}}
.work-title{{padding:10px 11px 2px;font-size:17px;line-height:1.3;font-weight:800;height:58px;overflow:hidden}}
.work-stats{{display:flex;gap:8px;align-items:baseline;padding:4px 11px 11px;font-size:15px;color:#9bafc3}}
.work-stats b{{color:#ffe4ad;font-size:18px}}
.gap{{margin-top:12px;display:flex;align-items:center;gap:8px;font-size:15px;color:#ffb5a5;background:rgba(54,18,16,.42);border:1px solid rgba(255,136,112,.28);border-radius:10px;padding:9px 12px}}
.gap i{{width:8px;height:8px;border-radius:50%;background:#ff8870;box-shadow:0 0 12px #ff8870;flex:none}}
.mid{{gap:14px}}
.decision{{padding:22px 24px 20px;flex:1;display:flex;flex-direction:column}}
.decision-title{{font-size:34px;line-height:1.22;font-weight:900;letter-spacing:-.02em;margin:6px 0 14px;color:#fff8ea}}
.meta-row{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px}}
.meta-row div{{background:rgba(12,24,40,.72);border:1px solid rgba(155,175,195,.16);border-radius:12px;padding:10px 12px}}
.meta-row small{{display:block;font-size:13px;color:#8299b0;margin-bottom:4px}}
.meta-row b{{font-size:22px;color:#f2c879}}
.counter{{font-size:16px;line-height:1.55;color:#c9d5e1;background:rgba(11,22,38,.78);border-left:3px solid #f2c879;border-radius:0 10px 10px 0;padding:10px 13px;margin-bottom:14px}}
.counter span{{display:inline-block;font-size:13px;font-weight:800;color:#f2c879;margin-right:7px}}
.options{{display:grid;grid-template-columns:1fr 1fr;gap:9px}}
.opt{{display:flex;align-items:center;gap:9px;font-size:16px;padding:11px 12px;background:rgba(9,18,31,.7);border:1px solid rgba(155,175,195,.18);border-radius:11px;color:#dbe5ef}}
.opt kbd{{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:7px;background:rgba(155,175,195,.15);color:#f2f4f1;font-weight:800;font-size:14px;font-family:inherit}}
.opt em{{font-style:normal;margin-left:auto;font-size:12px;font-weight:800;color:#1a1305;background:#f2c879;border-radius:5px;padding:3px 6px}}
.cta{{margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-radius:12px;background:linear-gradient(90deg,rgba(242,200,121,.2),rgba(242,200,121,.08));border:1px solid rgba(242,200,121,.44)}}
.cta b{{font-size:19px;color:#ffe4ad}}
.cta small{{font-size:13px;color:#b7a98e;text-align:right;line-height:1.35}}
.decision-foot{{margin-top:auto;padding-top:12px;font-size:12.5px;color:#8096ad}}
.lane-strip{{padding:15px 16px 14px}}
.lane-strip .panel-head{{margin-bottom:9px;font-size:17px}}
.lanes{{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}}
.lane{{position:relative;background:rgba(9,18,31,.78);border:1px solid rgba(155,175,195,.17);border-radius:11px;padding:10px 9px 9px;min-height:92px}}
.lane .ln{{font-size:11px;font-weight:800;color:#6f899f;letter-spacing:.08em}}
.lane-t b{{display:block;font-size:14.5px;line-height:1.2;color:#f2f4f1}}
.lane-t small{{display:block;font-size:11.5px;color:#8ea5bb;margin-top:2px;white-space:nowrap}}
.lane p{{margin:5px 0 6px;font-size:11.5px;line-height:1.3;color:#a8bbcf}}
.lane .lane-st{{display:inline-block;font-size:11px;font-weight:800;padding:3px 6px;border-radius:5px;background:rgba(155,175,195,.14);color:#c4d2df}}
.lane.done{{border-color:rgba(98,224,203,.42)}} .lane.done .lane-st{{background:rgba(98,224,203,.16);color:#9df3e4}}
.lane.run{{border-color:rgba(242,200,121,.42)}} .lane.run .lane-st{{background:rgba(242,200,121,.16);color:#ffe4ad}}
.lane.wait .lane-st{{background:rgba(155,175,195,.13);color:#a9bccf}}
.portrait-card{{background:linear-gradient(180deg,rgba(9,18,31,.9),rgba(7,14,25,.85));border:1px solid rgba(242,200,121,.38);border-radius:22px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.45)}}
.photo{{position:relative;height:404px;overflow:hidden;background:#0b1420}}
.photo img{{width:100%;height:100%;object-fit:cover;object-position:center 22%;filter:saturate(.42) contrast(1.05) brightness(.93);display:block}}
.photo:after{{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,10,18,.08),rgba(4,10,18,.28) 55%,rgba(4,10,18,.93) 100%)}}
.photo .stamp{{position:absolute;left:16px;top:16px;z-index:2}}
.portrait-meta{{padding:14px 18px 16px;display:flex;flex-direction:column;gap:6px}}
.portrait-meta b{{font-size:30px;letter-spacing:-.02em;color:#fff7e8}}
.portrait-meta small{{font-size:15px;color:#b7c5d2}}
.note{{padding:16px 18px;font-size:15px;line-height:1.5;color:#c7d4e0}}
.note b{{display:block;font-size:16px;color:#ffe4ad;margin-bottom:6px}}
.note ul{{margin:0;padding-left:18px}} .note li{{margin:3px 0}}
.footer{{position:absolute;z-index:3;left:64px;right:64px;bottom:18px;display:flex;justify-content:space-between;font-size:13px;color:#71889f;letter-spacing:.02em}}
</style></head><body><div class="frame">
<img class="bg" src="{bg1}" alt="">
<div class="scrim"></div>
<div class="top"><div class="brand"><i></i>凌哥工作台 / 04 传播总控台</div>
<div class="top-right"><span class="pill gold">风格方向样 V2 · 01</span><span class="pill">真实素材 + 电影级 AI 场景 + 代码精确数据</span></div></div>
<div class="grid">
  <section class="col left">
    <div class="eyebrow">EDITORIAL COMMAND CENTER · 2026-W52</div>
    <h1>今天，只让您<br><span class="gold">拍板</span>一件事。</h1>
    <p class="lead">不是选题展板。您拍方向，五个工位并行推进；豆包做导演与总装，WorkBuddy 做代码视觉与动效，方舟做复杂图，AI MATE 做全部视频。</p>
    <div class="panel works">
      <div class="panel-head"><span>本周作品审查</span><span class="chip cyan">真实公开样本 · 3 条</span></div>
      <div class="work-row">{''.join(work_cards)}</div>
      <div class="gap"><i></i><span>数据缺口：CTR / 2 秒留存 / 完播率 / 搜索来源 —— 待接入后台，不编数字</span></div>
    </div>
  </section>
  <section class="col mid">
    <div class="panel decision">
      <div class="panel-head"><span>今日待拍板</span><span class="chip gold">机会池 {len(opp['items'])} 条 · 只拍 1 件</span></div>
      <div class="decision-title">{esc(o0['title'])}</div>
      <div class="meta-row"><div><small>决策建议</small><b>{esc(o0.get('decision','尝试'))}</b></div><div><small>证据</small><b>{len(o0.get('evidence', []))} 条</b></div><div><small>本轮预算</small><b>¥0</b></div></div>
      <div class="counter"><span>反证</span>{esc(o0.get('counterpoint',''))}</div>
      <div class="options">
        <div class="opt"><kbd>A</kbd><span>做对比面板</span><em>推荐</em></div>
        <div class="opt"><kbd>B</kbd><span>只做一张图</span></div>
        <div class="opt"><kbd>C</kbd><span>先补证据</span></div>
        <div class="opt"><kbd>D</kbd><span>搁置</span></div>
      </div>
      <div class="cta"><b>拍板 → 生成工单</b><small>不默认预选 · 下一屏确认<br>才建 GitHub Issue（示意）</small></div>
      <div class="decision-foot">数据源：<code>opportunity-recommendations.json#items[0]</code> · 证据快照 sha256 已固定</div>
    </div>
    <div class="panel lane-strip">
      <div class="panel-head"><span>五工位 · 并行推进</span><span class="chip">回执回填待接入</span></div>
      <div class="lanes">{lane_html}</div>
    </div>
  </section>
  <section class="col right">
    <div class="portrait-card">
      <div class="photo"><span class="chip gold stamp">真实素材 · 真人半身像</span><img src="{portrait}" alt=""></div>
      <div class="portrait-meta"><b>凌哥</b><small>G2 验收与最终裁决 · 3:4 封面只用真人照片，不用 AI 人脸</small></div>
    </div>
    <div class="panel note"><b>这一版改了什么</b><ul><li>AI 只做空间、光影与屏幕氛围，不写文字/数字</li><li>封面、肖像、周审数字全部来自真实素材</li><li>拍板、流水线、数据缺口用代码精确绘制</li><li>视频工位只写 AI MATE，不出现其他视频模型</li></ul></div>
  </section>
</div>
<div class="footer"><span>WO-20261226-automation-flow · 风格方向样 V2-01（概念稿，非生产页）</span><span>真实素材 + AI 概念层已分开标注 · 不伪造数据/回执</span></div>
</div></body></html>"""
(OUT / "V2-01-command-concept.html").write_text(html1, encoding="utf-8")

# ----------------------------------------------------------------------------
# V2-02 five-lane code overlay over Ark lanes background
# ----------------------------------------------------------------------------
bg2 = data_uri(OUT / "V2-02-lanes-bg.png", "image/png")
stations = [
    ("01", "分镜导演", "豆包", "定分镜 / 标题 / 口播", "#62e0cb"),
    ("02", "代码视觉", "WorkBuddy", "HTML 动效 / 精确图表", "#62e0cb"),
    ("03", "复杂图", "方舟 Seedream", "场景 / 隐喻 / 封面图层", "#f2c879"),
    ("04", "视频", "AI MATE", "全部视频镜头", "#f2c879"),
    ("05", "总装 & 回执", "豆包", "合成 / QA / runs", "#ffe4ad"),
]
ys = [388, 484, 580, 676, 772]
cards = []
paths = []
for (n, name, who, desc, color), y in zip(stations, ys):
    cards.append(
        f"""<div class="station" style="top:{y-44}px;border-color:{color}55"><span class="sn" style="color:{color}">{n}</span><div class="stx"><b>{name} <small>{who}</small></b><p>{desc}</p></div></div>"""
    )
    paths.append(
        f'<path d="M 520 {y} C 840 {y}, 1050 574, 1350 574" fill="none" stroke="{color}" stroke-width="3.2" stroke-opacity=".9" filter="url(#glow)"/>'
        f'<circle cx="520" cy="{y}" r="7" fill="{color}" stroke="#06101b" stroke-width="3"/>'
    )
# final output arrow and ring
svg2 = f"""<svg class="overlay" width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
<defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
{''.join(paths)}
<circle cx="1360" cy="574" r="26" fill="none" stroke="#f2c879" stroke-width="4" filter="url(#glow)"/>
<circle cx="1360" cy="574" r="11" fill="#ffe4ad"/>
</svg>"""

html2 = f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>{BASE_CSS}
.scrim2{{position:absolute;inset:0;z-index:1;background:
 linear-gradient(90deg,rgba(3,8,15,.92) 0%,rgba(3,8,15,.74) 34%,rgba(3,8,15,.18) 58%,rgba(3,8,15,.38) 100%),
 linear-gradient(180deg,rgba(3,8,15,.72) 0%,rgba(3,8,15,.06) 30%,rgba(3,8,15,.34) 74%,rgba(3,8,15,.9) 100%)}}
.overlay{{position:absolute;left:0;top:0;z-index:2;pointer-events:none}}
.head{{position:absolute;z-index:4;left:64px;top:112px;width:860px}}
.eyebrow2{{font-size:15px;font-weight:700;letter-spacing:.22em;color:#7f9bb4}}
h2{{margin:8px 0 6px;font-size:54px;line-height:1.06;letter-spacing:-.035em;font-weight:900;color:#f6f8f6;text-shadow:0 4px 28px rgba(0,0,0,.8)}}
.head p{{margin:0;font-size:19px;line-height:1.45;color:#c3d0dd;max-width:820px}}
.station{{position:absolute;z-index:4;left:64px;width:456px;height:88px;display:flex;gap:11px;align-items:flex-start;background:linear-gradient(180deg,rgba(8,16,28,.92),rgba(6,12,22,.86));border:1px solid rgba(155,175,195,.22);border-radius:15px;padding:11px 14px;backdrop-filter:blur(14px);box-shadow:0 16px 42px rgba(0,0,0,.42)}}
.sn{{flex:none;width:34px;height:34px;border-radius:10px;background:rgba(155,175,195,.11);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;letter-spacing:.04em}}
.stx b{{display:block;font-size:19px;line-height:1.2;color:#f2f4f1}}
.stx b small{{font-size:13.5px;font-weight:600;color:#8fa6bd;margin-left:6px}}
.stx p{{margin:4px 0 0;font-size:13.5px;color:#aabdd0}}
.final-card{{position:absolute;z-index:5;left:1396px;top:468px;width:452px;padding:20px 22px;background:linear-gradient(180deg,rgba(18,22,20,.93),rgba(8,12,14,.88));border:1px solid rgba(242,200,121,.52);border-radius:16px;backdrop-filter:blur(14px);box-shadow:0 18px 52px rgba(0,0,0,.5)}}
.final-card .tag{{font-size:12px;font-weight:800;letter-spacing:.1em;color:#ffe4ad}}
.final-card b{{display:block;margin-top:5px;font-size:22px;color:#fff8ea}}
.final-card p{{margin:7px 0 0;font-size:14px;line-height:1.5;color:#c5d2df}}
.final-card .out{{margin-top:12px;padding-top:10px;border-top:1px solid rgba(242,200,121,.25);font-size:14px;color:#ffe4ad;font-weight:700}}
.out-label{{position:absolute;z-index:5;left:1648px;top:526px;width:230px;text-align:center;font-size:15px;font-weight:800;color:#ffe4ad;letter-spacing:.04em}}
.out-label small{{display:block;margin-top:3px;font-size:12.5px;font-weight:600;color:#a99d84}}
.bottom-note{{position:absolute;z-index:5;left:64px;right:64px;bottom:30px;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:12px 18px;border-radius:14px;background:rgba(5,11,19,.78);border:1px solid rgba(155,175,195,.18);font-size:14px;color:#9db1c5;backdrop-filter:blur(12px)}}
.bottom-note b{{color:#ffe4ad}}
.bottom-note .dot{{display:inline-block;width:8px;height:8px;border-radius:50%;background:#62e0cb;margin-right:7px;box-shadow:0 0 12px rgba(98,224,203,.8)}}
.legend{{display:flex;gap:14px;align-items:center}} .legend i{{display:inline-block;width:22px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}}
</style></head><body><div class="frame">
<img class="bg" src="{bg2}" alt="">
<div class="scrim2"></div>
{svg2}
<div class="top"><div class="brand"><i></i>凌哥工作台 / 内容生产流水线</div>
<div class="top-right"><span class="pill gold">风格方向样 V2 · 02</span><span class="pill">AI 场景层 + 代码精确路径</span></div></div>
<div class="head"><div class="eyebrow2">PARALLEL DESK → ONE ASSEMBLY LINE</div>
<h2>五工位并行，<br>最后汇成一条<span class="gold">交付线</span>。</h2>
<p>不是把任务排成一列：五个工位同时开工，豆包只在总装口收口。这张只演示管线，不画假进度。</p></div>
{''.join(cards)}
<div class="final-card"><span class="tag">总装 &amp; 回执 · 豆包</span><b>合成 / QA / runs → 成片交付</b><p>真实回执落 runs 后再回填 04；回填链路待接入，不显示假进度。</p><div class="out">成片 / 交付 · 回执回填（待接入）</div></div>
<div class="bottom-note"><span><span class="dot"></span><b>状态口径：</b>WorkBuddy P0 在途 · 方舟 V2 方向样已出 · 回执回填待接入 · 视频只由 AI MATE 生成</span>
<span class="legend"><span><i style="background:#62e0cb"></i>代码/工程线</span><span><i style="background:#f2c879"></i>画面/视频线</span><span class="muted">本张：AI 场景 + 代码路径（无真实作品数据）</span></span></div>
</div></body></html>"""
(OUT / "V2-02-lanes-concept.html").write_text(html2, encoding="utf-8")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    for name in ["V2-01-command-concept", "V2-02-lanes-concept"]:
        page.goto((OUT / f"{name}.html").as_uri())
        page.wait_for_timeout(900)
        page.screenshot(path=str(OUT / f"{name}.png"), full_page=False, type="png")
        print("shot", OUT / f"{name}.png")
    browser.close()