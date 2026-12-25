#!/usr/bin/env python3
"""Render a Huiyang-G-style 3-act motion sample for 04 command center (V3).

Visual language copied from huiyang-simulator/art-direction-20261225/G_pulse:
dark charcoal, right-side vertical light pillars, orange/cyan accents, huge left
typography, code-drawn numbers/charts, bottom 3-act nav. All data is real from
opportunity-recommendations.json and data/reviews/weekly/latest.json; gaps and
zero receipts are shown as-is (no fake progress).
"""
from __future__ import annotations

import base64
import json
import math
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

V42 = Path(__file__).resolve().parents[1]
WO = V42 / "work-orders" / "WO-20261226-automation-flow"
V3 = WO / "assets" / "ark-styleframes" / "v3"
FRAMES = Path("/tmp/v3_frames")
W, H, FPS, DUR = 1440, 900, 16, 13.8


def data_uri(p: Path) -> str:
    return "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode("ascii")


opp = json.loads((V42 / "opportunity-recommendations.json").read_text(encoding="utf-8"))
weekly = json.loads((V42 / "data" / "reviews" / "weekly" / "latest.json").read_text(encoding="utf-8"))
works = weekly["works"]
pool_total = len(opp["items"])
bg1 = data_uri(V3 / "V3-01-pillars-bg.png")
bg2 = data_uri(V3 / "V3-02-lanes-bg.png")

short = ["《谁来买单？》", "《俄数学博士登英国富豪榜》", "《AI 越用越顺手，人越废越快》"]
maxs = max(w["duration_s"] for w in works)
bar_colors = ["#ff6a2c", "#ff6a2c", "#ff6a2c"]
bars = []
for i, w in enumerate(works):
    pct = round(w["duration_s"] / maxs * 100, 2)
    bars.append(f"""<div class="barcol"><div class="barlab"><b>{short[i]}</b><span>{w['duration_s']}s · {w['likes']}赞 · {w['comments']}评</span></div>
<div class="barwrap"><div class="bar" data-pct="{pct}" style="background:repeating-linear-gradient(90deg,{bar_colors[i]} 0 9px,#0b0908 9px 11px)"></div></div>
<div class="barval">{w['duration_s']}<small>s</small></div></div>""")

lanes = [
    ("01", "分镜导演", "豆包", "3 镜 / 3 版标题 / 5 标签", "#ff6a2c", "已成包"),
    ("02", "代码视觉", "WorkBuddy", "HTML 动效 / 精确图表", "#ff6a2c", "P0 在途"),
    ("03", "复杂图", "方舟 Seedream", "场景 / 隐喻 / 封面图层", "#3fc7e8", "V3 方向样"),
    ("04", "视频", "AI MATE", "全部视频镜头", "#ff6a2c", "未开跑"),
    ("05", "总装 & 回执", "豆包", "合成 / QA / runs", "#ffc35a", "回执 0"),
]
lane_rows = []
for i, (n, name, who, desc, col, st) in enumerate(lanes):
    lane_rows.append(f"""<div class="lane" style="--col:{col};--i:{i}">
  <span class="ln">{n}</span><div class="lt"><b>{name}</b><small>{who}</small></div>
  <span class="ld">{desc}</span><span class="ls">{st}</span></div>""")

html = f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
*{{box-sizing:border-box}}
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:#050607;color:#f4f4f2;
 font-family:'Noto Sans CJK SC','Noto Sans SC',sans-serif}}
.frame{{position:relative;width:{W}px;height:{H}px;overflow:hidden;background:#050607}}
.bg{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:62% 55%}}
.shade{{position:absolute;inset:0;background:
 linear-gradient(90deg,rgba(4,6,8,.97) 0%,rgba(4,6,8,.9) 33%,rgba(4,6,8,.42) 55%,rgba(4,6,8,.12) 100%),
 linear-gradient(180deg,rgba(4,6,8,.66) 0%,rgba(4,6,8,.04) 30%,rgba(4,6,8,.55) 100%)}}
.top{{position:absolute;left:0;right:0;top:0;height:48px;background:rgba(4,6,8,.86);border-bottom:1px solid rgba(255,255,255,.09);
 display:flex;align-items:center;justify-content:space-between;padding:0 26px;z-index:8;font-size:13px;color:#aab0b6}}
.brand{{display:flex;align-items:center;gap:10px;color:#f4f4f2;font-weight:700;letter-spacing:.03em}}
.brand i{{width:9px;height:9px;border-radius:50%;background:#ff6a2c;box-shadow:0 0 12px #ff6a2c}}
.top .mid{{color:#8c939a;letter-spacing:.04em}}
.top .right{{display:flex;gap:8px;align-items:center}}
.pill{{border:1px solid rgba(255,255,255,.18);padding:5px 9px;border-radius:2px;font-size:12px;color:#d8dcdf}}
.pill.hot{{border-color:#ff6a2c;color:#ff6a2c}}
.act{{position:absolute;left:0;right:0;top:48px;bottom:58px;opacity:0;pointer-events:none}}
.act.on{{opacity:1}}
.left{{position:absolute;left:46px;top:34px;bottom:30px;width:880px}}
.eyebrow{{font-size:14px;font-weight:800;letter-spacing:.12em;color:#ff6a2c;display:flex;align-items:center;gap:10px}}
.eyebrow c{{color:#80878e;font-weight:600;letter-spacing:.03em}}
.eyebrow:before{{content:"";width:20px;height:1px;background:#ff6a2c}}
.lab{{margin-top:24px;font-size:22px;font-weight:700;letter-spacing:.04em;color:#e9ebec}}
.lab small{{font-size:12px;letter-spacing:.18em;color:#7e858c;margin-left:10px;font-weight:600}}
.bignum{{margin-top:-4px;font-size:262px;line-height:.86;font-weight:900;letter-spacing:-.06em;color:#f4f4f2;display:flex;align-items:flex-end}}
.bignum .unit{{font-size:68px;line-height:1;color:#ff6a2c;font-weight:800;letter-spacing:-.02em;margin:0 0 30px 14px}}
.bignum.cyan{{color:#f4f4f2}} .bignum.cyan .unit{{color:#3fc7e8}}
.subline{{margin-top:6px;font-size:27px;font-weight:800;letter-spacing:.01em;color:#f4f4f2}}
.subline em{{font-style:normal;color:#ff6a2c}} .subline.cyan em{{color:#3fc7e8}}
.small{{margin-top:10px;font-size:15px;line-height:1.55;color:#939aa1;max-width:640px}}
.small code{{font-family:'Noto Sans Mono',monospace;color:#c6ccd1}}
/* Act1 bars */
.bars{{position:absolute;left:46px;right:46px;bottom:94px;height:166px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px;z-index:3}}
.barcol{{display:flex;flex-direction:column;justify-content:flex-end}}
.barlab{{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:#b5bbc1;margin-bottom:6px;white-space:nowrap}}
.barlab b{{color:#eef0f1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;font-weight:700}}
.barwrap{{height:78px;display:flex;align-items:flex-end;border-bottom:1px solid rgba(255,255,255,.28)}}
.bar{{height:72px;width:0;border-radius:1px 1px 0 0}}
.barval{{margin-top:6px;font-size:12.5px;color:#8b9299;display:flex;justify-content:space-between}}
.barval small{{font-size:11px}}
.axis{{position:absolute;left:46px;right:46px;bottom:72px;display:flex;justify-content:space-between;font-size:11px;color:#687077;z-index:3}}
/* Act2 gaps */
.gaps{{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:24px;max-width:620px}}
.gap{{border:1px solid rgba(63,199,232,.38);background:rgba(8,20,28,.68);padding:11px 13px;display:flex;justify-content:space-between;align-items:center;font-size:15px;color:#dfe6ea}}
.gap b{{color:#3fc7e8;font-size:12px;letter-spacing:.06em}}
.rule{{width:520px;height:1px;background:rgba(255,255,255,.14);margin:22px 0 12px}}
.dim-note{{font-size:13px;color:#737b82;letter-spacing:.03em}}
/* Act3 lanes */
.t3{{margin-top:20px;font-size:60px;line-height:1.08;font-weight:900;letter-spacing:-.04em;color:#f4f4f2}}
.t3 em{{font-style:normal;color:#ff6a2c}}
.lanes{{margin-top:22px;width:820px;display:flex;flex-direction:column;gap:7px}}
.lane{{display:grid;grid-template-columns:34px 190px 1fr 86px;align-items:center;gap:10px;height:47px;padding:0 12px;
 border-left:3px solid var(--col);background:linear-gradient(90deg,rgba(10,11,12,.8),rgba(10,11,12,.36));border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.05)}}
.lane .ln{{font-size:13px;font-weight:800;color:var(--col);letter-spacing:.06em}}
.lane .lt b{{font-size:17px;font-weight:800;color:#f4f4f2;margin-right:8px}}
.lane .lt small{{font-size:11.5px;color:#8a9198}}
.lane .ld{{font-size:13px;color:#aab1b7}}
.lane .ls{{font-size:12px;font-weight:800;color:var(--col);text-align:right;letter-spacing:.02em}}
.t3foot{{margin-top:16px;display:flex;gap:20px;font-size:15px;color:#b8bec4}}
.t3foot b{{color:#ff6a2c;font-size:21px;margin-right:3px}}
.t3foot i{{font-style:normal;color:#3fc7e8}}
/* bottom nav */
.nav{{position:absolute;left:0;right:0;bottom:0;height:58px;background:#07090a;border-top:1px solid rgba(255,255,255,.12);display:grid;grid-template-columns:repeat(3,1fr) 1.15fr;z-index:9}}
.nav .item{{padding:10px 18px;border-right:1px solid rgba(255,255,255,.09);font-size:13px;color:#7d858c;display:flex;flex-direction:column;gap:3px;justify-content:center}}
.nav .item b{{font-size:14px;color:#dfe2e5;font-weight:700}}
.nav .item.active{{background:#ff6a2c;color:#160903}} .nav .item.active b{{color:#160903}} .nav .item.active small{{color:#4a1c08}}
.nav .item small{{font-size:11px;letter-spacing:.04em}}
.nav .meta{{padding:0 20px;display:flex;align-items:center;justify-content:flex-end;font-size:11.5px;color:#727a81;text-align:right;line-height:1.45}}
.scroll{{position:absolute;left:0;right:0;bottom:58px;height:1px;background:rgba(255,255,255,.1)}}
.scroll i{{position:absolute;left:0;top:0;height:1px;background:#ff6a2c;width:0}}
</style></head><body><div class="frame">
<img class="bg" id="bgA" src="{bg1}"><img class="bg" id="bgB" src="{bg2}" style="opacity:0">
<div class="shade" id="shade"></div>
<div class="top"><div class="brand"><i></i>凌哥工作台 / 04 传播总控台</div>
<div class="mid">2026 第 52 周 · 真实公开样本 3 条 · 机会池 {pool_total} 条</div>
<div class="right"><span class="pill hot">风格动效样 V3</span><span class="pill">3 幕 / 13.8 秒</span><span class="pill">非生产页</span></div></div>

<!-- ACT 1 -->
<div class="act" id="act1"><div class="left">
 <div class="eyebrow">01 / 今日拍板 <c>OPPORTUNITY POOL · 2026-W52</c></div>
 <div class="lab">机会池<small>REAL OPPORTUNITIES</small></div>
 <div class="bignum"><span id="n8">0</span><span class="unit">条</span></div>
 <div class="subline">今天，只让您<em>拍板 1 件</em>。</div>
 <div class="small">来源：<code>opportunity-recommendations.json</code> · 8 条机会，3 条证据；不默认预选，拍板才进下一屏确认。<br>底部是三条真实已发作品的时长与公开互动，不编后台指标。</div>
</div></div>
<div class="bars" id="bars">{''.join(bars)}</div>
<div class="axis" id="axis"><span>0s</span><span>真实公开作品时长（秒）· 同一把尺：0–{maxs}s</span><span>{maxs}s</span></div>

<!-- ACT 2 -->
<div class="act" id="act2"><div class="left">
 <div class="eyebrow" style="color:#3fc7e8">02 / 真实回执 <c>RECEIPTS · RUNS-INDEX</c></div>
 <div class="lab">真实回执<small>NO FAKE PROGRESS</small></div>
 <div class="bignum cyan"><span id="n0">0</span><span class="unit">条</span></div>
 <div class="subline cyan">还没回填，就写<em>0 条</em>。</div>
 <div class="small"><code>runs-index.json</code> 目前为空。没有真实回执就不显示假进度、不伪造 CTR / 完播 / 费用；回填链路待接入。</div>
 <div class="rule"></div>
 <div class="gaps">
  <div class="gap"><span>CTR</span><b>待接入后台</b></div>
  <div class="gap"><span>2 秒留存</span><b>待接入后台</b></div>
  <div class="gap"><span>完播率</span><b>待接入后台</b></div>
  <div class="gap"><span>搜索来源</span><b>待接入后台</b></div>
 </div>
 <div class="dim-note" style="margin-top:14px">数据缺口如实标出 · 不编造回执 · 不把概念稿当生产结果</div>
</div></div>

<!-- ACT 3 -->
<div class="act" id="act3"><div class="left" style="top:26px">
 <div class="eyebrow">03 / 五工位并行 <c>FIVE LANES → ONE ASSEMBLY LINE</c></div>
 <div class="t3">今天，只让您<em>拍板一件事</em>。</div>
 <div class="lanes">{''.join(lane_rows)}</div>
 <div class="t3foot"><span><b>{pool_total}</b>机会池</span><span><b>3</b>真实样本</span><span><i>0</i> 条回执</span><span><b>¥0</b>本轮预算</span><span style="color:#7e858c">视频只由 AI MATE 生成</span></div>
</div></div>

<div class="scroll"><i id="prog"></i></div>
<div class="nav"><div class="item" id="nav1"><b>01 · 今日拍板</b><small>机会池 {pool_total} 条 / 只拍 1 件</small></div>
<div class="item" id="nav2"><b>02 · 真实回执</b><small>0 条 · 缺口如实标</small></div>
<div class="item" id="nav3"><b>03 · 五工位并行</b><small>分镜 / 代码 / 复杂图 / 视频 / 总装</small></div>
<div class="meta">AI 底图：方舟 Seedream 5.5（无文字/数字）· 大字/图表/数字：代码绘制 · 真实数据：周审 2026-W52<br>风格延续：惠阳 G 稿脉冲语言（V3 方向样）</div></div>
</div>
<script>
const A=window.__A={{}};
const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function setOpacity(el,v){{el.style.opacity=v;}}
function zoom(img,z){{img.style.transform='scale('+z+')';}}
window.setTime=function(ms){{
 const t=ms/1000;
 // act windows
 const a1=clamp(t/0.35,0,1)*clamp((4.4-t)/0.35,0,1);
 const a2=clamp((t-4.4)/0.35,0,1)*clamp((8.7-t)/0.35,0,1);
 const a3=clamp((t-8.7)/0.4,0,1);
 document.getElementById('act1').style.opacity=a1;
 document.getElementById('act2').style.opacity=a2;
 document.getElementById('act3').style.opacity=a3;
 document.getElementById('bars').style.opacity=a1;
 document.getElementById('bars').style.display=t<4.5?'grid':'none';
 document.getElementById('axis').style.opacity=a1;
 document.getElementById('axis').style.display=t<4.5?'flex':'none';
 // backgrounds: act1 bgA, act2/3 bgB
 const bSw=clamp((t-4.15)/0.5,0,1);
 document.getElementById('bgA').style.opacity=1;
 document.getElementById('bgB').style.opacity=bSw;
 zoom(document.getElementById('bgA'),1.015+0.055*clamp(t/4.5,0,1));
 zoom(document.getElementById('bgB'),1.01+0.05*clamp((t-4.4)/9.4,0,1));
 // act2 shade: darken except cyan pillar (around 67% width, 55% height)
 if(t>=4.3 && t<8.9){{
   const k=clamp((t-4.3)/0.5,0,1)*clamp((8.9-t)/0.4,0,1);
   document.getElementById('shade').style.background='radial-gradient(circle at 67% 55%, rgba(4,6,8,0) 0px, rgba(4,6,8,.08) 150px, rgba(4,6,8,.78) 360px, rgba(4,6,8,.93) 900px), linear-gradient(90deg,rgba(4,6,8,.98) 0%,rgba(4,6,8,.92) 34%,rgba(4,6,8,.55) 58%,rgba(4,6,8,.55) 100%)';
 }} else {{
   document.getElementById('shade').style.background='linear-gradient(90deg,rgba(4,6,8,.97) 0%,rgba(4,6,8,.9) 33%,rgba(4,6,8,.42) 55%,rgba(4,6,8,.12) 100%), linear-gradient(180deg,rgba(4,6,8,.66) 0%,rgba(4,6,8,.04) 30%,rgba(4,6,8,.55) 100%)';
 }}
 // act1 number 8 count
 const p8=ease(clamp((t-0.25)/0.9,0,1));
 document.getElementById('n8').textContent=Math.round(8*p8);
 // act1 bars: each fill staggered
 document.querySelectorAll('.bar').forEach((b,i)=>{{
   const p=ease(clamp((t-0.55-i*0.16)/1.05,0,1));
   b.style.width=(parseFloat(b.dataset.pct)*p)+'%';
 }});
 // act2 number 0 scale/flicker settle
 const n0=document.getElementById('n0');
 const p0=clamp((t-4.65)/0.55,0,1);
 n0.style.opacity=0.35+0.65*p0;
 n0.style.transform='scale('+(1.06-0.06*ease(p0))+')';
 n0.style.display='inline-block';
 // act2 gaps stagger
 document.querySelectorAll('#act2 .gap').forEach((g,i)=>{{
   const p=ease(clamp((t-5.0-i*0.12)/0.45,0,1));
   g.style.opacity=p; g.style.transform='translateY('+(10*(1-p))+'px)';
 }});
 // act3 lanes stagger
 document.querySelectorAll('#act3 .lane').forEach((l,i)=>{{
   const p=ease(clamp((t-9.0-i*0.11)/0.5,0,1));
   l.style.opacity=p; l.style.transform='translateX('+(26*(1-p))+'px)';
 }});
 const tp=ease(clamp((t-8.9)/0.6,0,1));
 const t3=document.querySelector('.t3'); t3.style.opacity=tp; t3.style.transform='translateY('+(12*(1-tp))+'px)';
 // bottom nav active
 document.getElementById('nav1').className='item'+(t<4.4?' active':'');
 document.getElementById('nav2').className='item'+(t>=4.4&&t<8.7?' active':'');
 document.getElementById('nav3').className='item'+(t>=8.7?' active':'');
 // progress
 document.getElementById('prog').style.width=(100*clamp(t/13.8,0,1))+'%';
}};
window.setTime(0);
window.__ready=true;
</script></body></html>"""

(V3 / "V3-04-command-pulse.html").write_text(html, encoding="utf-8")

FRAMES.mkdir(parents=True, exist_ok=True)
for f in FRAMES.glob("*.png"):
    f.unlink()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    page.goto((V3 / "V3-04-command-pulse.html").as_uri())
    page.wait_for_function("window.__ready === true")
    page.wait_for_timeout(500)
    n = int(DUR * FPS)
    for i in range(n):
        t = i * 1000.0 / FPS
        page.evaluate("window.setTime(%f)" % t)
        page.wait_for_timeout(8)
        page.screenshot(path=str(FRAMES / f"f_{i:04d}.png"), type="png")
    # key stills
    for t, name in [(3.55, "V3-04-command-pulse-act1.png"), (6.9, "V3-04-command-pulse-act2.png"), (12.8, "V3-04-command-pulse-act3.png")]:
        page.evaluate("window.setTime(%f)" % (t * 1000))
        page.wait_for_timeout(60)
        page.screenshot(path=str(V3 / name), type="png")
    browser.close()

out = V3 / "V3-04-command-pulse.mp4"
subprocess.run([
    "ffmpeg", "-y", "-v", "error", "-framerate", str(FPS),
    "-i", str(FRAMES / "f_%04d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium",
    "-movflags", "+faststart", str(out)
], check=True)
print("video", out, out.stat().st_size)
for name in ["V3-04-command-pulse-act1.png", "V3-04-command-pulse-act2.png", "V3-04-command-pulse-act3.png"]:
    print("still", V3 / name, (V3 / name).stat().st_size)