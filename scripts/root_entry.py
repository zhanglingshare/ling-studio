#!/usr/bin/env python3
"""Write the published root entry.

The product face is the GPT-built V3.2 world at `v3.2/`. The React page is the
evidence desk, published under `docs/`. Root stays a tiny redirect so the URL
people already have opens the world, not the desk.

This does not touch data or the v3.2 source. If the decision is reversed, delete
this script's output and restore the React index.html from dist.
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

HTML = """<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>凌哥的世界 · 全息创作城</title>
<meta name="description" content="凌哥工作台：人物与事件演出。事实与证据在证据桌。">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%2314272d'/%3E%3Ctext x='16' y='22' font-size='18' text-anchor='middle' fill='%23f4ead6'%3E%E5%87%8C%3C/text%3E%3C/svg%3E">
<script>location.replace("./v3.2/");</script>
<style>
body{margin:0;background:#0b1220;color:#e7eef9;font:15px/1.6 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;display:grid;place-items:center;min-height:100vh}
main{max-width:520px;padding:28px}
h1{font-size:20px;margin:0 0 8px}
p{color:#8b98ad;margin:0 0 18px}
a{display:inline-block;margin:0 8px 8px 0;padding:9px 14px;border:1px solid #35506b;border-radius:10px;color:#cfe4f8;text-decoration:none}
a:hover{background:#15263a}
</style>
</head>
<body>
<main>
<h1>凌哥的世界 · 全息创作城</h1>
<p>正在进入人物与事件演出。事实、来源和接入状态在证据桌。</p>
<a href="./v3.2/">进入全息创作城</a>
<a href="./docs/">打开证据桌</a>
</main>
</body>
</html>
"""

(ROOT / "index.html").write_text(HTML, encoding="utf-8")
print("wrote root entry -> v3.2/")
