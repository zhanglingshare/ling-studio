#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 05 页打成单文件预览：needs05.css + needs05.js + data/needs05.json 内联。
用途：不依赖服务器、不依赖工作台，双击即可看；便于发给别人评审。
运行：python3 v42/ops/build_needs05_preview.py
产出：../../05-人类需求与机会场-预览.html（相对脚本）
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
V42 = os.path.dirname(HERE)
OUT = os.path.join(os.path.dirname(os.path.dirname(V42)), "05-人类需求与机会场-预览.html")

css = open(os.path.join(V42, "needs05.css"), encoding="utf-8").read()
js = open(os.path.join(V42, "needs05.js"), encoding="utf-8").read()
data = json.load(open(os.path.join(V42, "data", "needs05.json"), encoding="utf-8"))

html = """<!doctype html>
<html lang="zh-CN" data-canvas-width="1600" data-canvas-height="950">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>05 · 人类需求与机会场 — 单文件预览</title>
<meta name="description" content="凌哥工作台 V42 · 05 人类需求与机会场（现实检验机）单文件预览，数据为 2026-12-12 真实语料快照。">
<style>
html,body{margin:0;padding:0;background:#060911;color:#e8eef8}
#op05-preview,#needs05{min-height:100dvh}
/*__CSS__*/
</style>
</head>
<body>
<section id="op05-preview"><div id="needs05"></div></section>
<script>window.__NEEDS05_DATA__=__DATA__;</script>
<script>
/*__JS__*/
</script>
<script>
mountNeeds05(document.getElementById('needs05'));
</script>
</body>
</html>
"""

html = html.replace("/*__CSS__*/", css)
html = html.replace("__DATA__", json.dumps(data, ensure_ascii=False))
# 防止脚本内 </script> 提前闭合
html = html.replace("/*__JS__*/", js.replace("</script>", "<\\/script>"))

open(OUT, "w", encoding="utf-8").write(html)
print("written:", OUT, round(os.path.getsize(OUT) / 1024, 1), "KB")
