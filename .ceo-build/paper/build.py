#!/usr/bin/env python3
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent           # ling-studio
OUT = ROOT / 'v42' / 'tunnel' / 'ceo.html'
html = (HERE / 'paper.html').read_text()
css = (HERE / 'paper.css').read_text()
js = (HERE / 'paper.js').read_text()
img = ROOT / 'v42' / 'tunnel' / 'assets' / 'ark-gen.jpeg'
assert img.exists(), img
html = html.replace('/*__CSS__*/', css).replace('/*__JS__*/', js).replace('__TIMELINE_IMAGE__', 'assets/ark-gen.jpeg')
OUT.write_text(html)
# extract inline JS for syntax check
import re
scripts = re.findall(r'<script>([\s\S]*?)</script>', html)
(HERE / 'extracted.js').write_text(scripts[-1])
print('built', OUT, len(html.encode()), 'bytes; js', len(js))
