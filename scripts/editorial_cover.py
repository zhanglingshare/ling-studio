#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""凌哥创作编辑部 · 封面排版器
把 Seedream 生成的无字底图，按 3 套构图 / 多平台比例排成可发布的封面。
只负责排版，不改变底图内容；不添加任何品牌 logo 或水印。
"""
from __future__ import annotations
import sys, json, pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT_DIR = "/usr/share/fonts/opentype/noto"
FONTS = {
    "black": (f"{FONT_DIR}/NotoSansCJK-Black.ttc", 2),
    "bold": (f"{FONT_DIR}/NotoSansCJK-Bold.ttc", 2),
    "medium": (f"{FONT_DIR}/NotoSansCJK-Medium.ttc", 2),
    "regular": (f"{FONT_DIR}/NotoSansCJK-Regular.ttc", 2),
}
WHITE = (246, 243, 234, 255)
AMBER = (245, 190, 98, 255)
AMBER_DEEP = (166, 98, 24, 255)
CYAN = (104, 222, 226, 255)
MUTED = (200, 210, 222, 235)
INK = (10, 16, 24, 255)

def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    path, idx = FONTS[kind]
    return ImageFont.truetype(path, size=size, index=idx)

def fit_single_line(text: str, kind: str, max_w: int, start: int, min_size: int = 20) -> ImageFont.FreeTypeFont:
    """Return the largest font whose rendered width fits max_w."""
    dummy = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    for s in range(start, min_size - 1, -2):
        f = font(kind, s)
        if dummy.textlength(text, font=f) <= max_w:
            return f
    return font(kind, min_size)

def wrap_chars(text: str, f: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    """Wrap Chinese text by rendered width; honour explicit newlines."""
    dummy = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    lines: list[str] = []
    for raw in text.split("\n"):
        raw = raw.strip()
        if not raw:
            continue
        cur = ""
        for ch in raw:
            trial = cur + ch
            if dummy.textlength(trial, font=f) <= max_w or not cur:
                cur = trial
            else:
                lines.append(cur)
                cur = ch
        if cur:
            lines.append(cur)
    return lines

def fit_block(text: str, max_w: int, max_h: int, start: int, min_size: int = 64, line_spacing: float = 1.14):
    """Fit a multi-line display block into a box. Returns (font, lines, line_height, block_h)."""
    for s in range(start, min_size - 1, -2):
        f = font("black", s)
        lines = wrap_chars(text, f, max_w)
        lh = int(s * line_spacing)
        h = lh * len(lines)
        if h <= max_h and all(ImageDraw.Draw(Image.new("RGB", (10, 10))).textlength(ln, font=f) <= max_w for ln in lines):
            return f, lines, lh, h
    f = font("black", min_size)
    lines = wrap_chars(text, f, max_w)
    return f, lines, int(min_size * line_spacing), int(min_size * line_spacing) * len(lines)

def gradient_overlay(size, stops) -> Image.Image:
    """Vertical linear gradient from stops [(y_frac, alpha), ...]."""
    W, H = size
    ov = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    stops = sorted(stops)
    for y in range(H):
        t = y / max(1, H - 1)
        if t <= stops[0][0]:
            a = stops[0][1]
        elif t >= stops[-1][0]:
            a = stops[-1][1]
        else:
            a = stops[-1][1]
            for i in range(len(stops) - 1):
                t0, a0 = stops[i]
                t1, a1 = stops[i + 1]
                if t0 <= t <= t1:
                    k = (t - t0) / max(1e-6, t1 - t0)
                    a = a0 + (a1 - a0) * k
                    break
        d.line([(0, y), (W, y)], fill=(5, 9, 15, max(0, min(255, int(a)))))
    return ov

def gradient_left(size, stops) -> Image.Image:
    """Horizontal linear gradient stops [(x_frac, alpha), ...]."""
    W, H = size
    ov = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    stops = sorted(stops)
    for x in range(W):
        t = x / max(1, W - 1)
        if t <= stops[0][0]:
            a = stops[0][1]
        elif t >= stops[-1][0]:
            a = stops[-1][1]
        else:
            a = stops[-1][1]
            for i in range(len(stops) - 1):
                t0, a0 = stops[i]
                t1, a1 = stops[i + 1]
                if t0 <= t <= t1:
                    k = (t - t0) / max(1e-6, t1 - t0)
                    a = a0 + (a1 - a0) * k
                    break
        d.line([(x, 0), (x, H)], fill=(5, 9, 15, max(0, min(255, int(a)))))
    return ov

def cover_bg(bg_path: str, size: tuple[int, int]) -> Image.Image:
    W, H = size
    im = Image.open(bg_path).convert("RGB")
    sw, sh = im.size
    scale = max(W / sw, H / sh)
    nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    left = (nw - W) // 2
    top = (nh - H) // 2
    im = im.crop((left, top, left + W, top + H))
    return im.convert("RGBA")

def draw_badge(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, size: int = 26, anchor: str = "left", W: int = 0):
    f = font("medium", size)
    tw = draw.textlength(text, font=f)
    pad = 24
    bw = int(tw + pad * 2 + 26)
    bh = int(size * 1.95)
    if anchor == "center":
        x = int((W - bw) / 2)
    draw.rounded_rectangle([x, y, x + bw, y + bh], radius=bh // 2, fill=(6, 11, 18, 210), outline=(255, 255, 255, 48), width=1)
    cy = y + bh // 2
    draw.ellipse([x + pad, cy - 5, x + pad + 10, cy + 5], fill=AMBER)
    draw.text((x + pad + 24, y + (bh - size) // 2 - 2), text, font=f, fill=(240, 238, 228, 240))

def draw_multiline(draw, lines, x, y, f, lh, colors, align="left", max_w=0):
    """Draw lines; colors is list per line (last line can be amber)."""
    for i, ln in enumerate(lines):
        col = colors[min(i, len(colors) - 1)]
        if align == "center":
            tw = draw.textlength(ln, font=f)
            draw.text((x + (max_w - tw) / 2, y + i * lh), ln, font=f, fill=col)
        else:
            draw.text((x, y + i * lh), ln, font=f, fill=col)

def footer(draw, W, H, left_text, right_text, y, dark=False, margin=64):
    col1 = (70, 82, 98, 255) if dark else (210, 218, 228, 220)
    col2 = AMBER_DEEP if dark else AMBER
    f1 = font("medium", 22)
    f2 = font("bold", 22)
    draw.text((margin, y), left_text, font=f1, fill=col1)
    tw = draw.textlength(right_text, font=f2)
    draw.text((W - margin - tw, y), right_text, font=f2, fill=col2)

def compose_3x4_A(bg_path, copy_text, subtitle, badge_text, kicker, ep_text, out_path):
    W, H = 1080, 1440
    im = cover_bg(bg_path, (W, H))
    im = Image.alpha_composite(im, gradient_overlay((W, H), [(0.0, 150), (0.16, 0), (0.46, 0), (0.68, 160), (0.84, 235), (1.0, 252)]))
    d = ImageDraw.Draw(im)
    margin = 64
    draw_badge(d, margin, 58, badge_text)
    # footer
    footer(d, W, H, "凌哥决策模拟 · AI创作编辑部", ep_text, 1368, margin=margin)
    # subtitle
    sub_f = fit_single_line(subtitle, "medium", 940, 34, 24)
    d.text((margin, 1300), subtitle, font=sub_f, fill=MUTED)
    # kicker
    k_f = font("bold", 27)
    d.rectangle([margin, 1152, margin + 46, 1158], fill=AMBER)
    d.text((margin + 62, 1137), kicker, font=k_f, fill=AMBER)
    # big copy block, bottom anchored above kicker
    f, lines, lh, bh = fit_block(copy_text, 952, 470, 160, 96)
    y0 = 1112 - bh
    colors = [WHITE] * max(1, len(lines) - 1) + [AMBER]
    draw_multiline(d, lines, margin, y0, f, lh, colors)
    im.convert("RGB").save(out_path, quality=93, optimize=True)

def compose_3x4_B(bg_path, copy_text, subtitle, badge_text, kicker, ep_text, out_path):
    W, H = 1080, 1440
    im = cover_bg(bg_path, (W, H))
    im = Image.alpha_composite(im, gradient_overlay((W, H), [(0.0, 150), (0.18, 30), (0.45, 70), (1.0, 210)]))
    d = ImageDraw.Draw(im)
    margin = 64
    draw_badge(d, 0, 60, badge_text, anchor="center", W=W)
    # central glass panel
    px0, py0, px1, py1 = 70, 250, 1010, 1190
    panel = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(panel)
    pd.rounded_rectangle([px0, py0, px1, py1], radius=34, fill=(5, 10, 17, 188), outline=(245, 190, 98, 110), width=2)
    # corner accents
    for (cx, cy, dx, dy) in [(px0 + 26, py0 + 26, 1, 1), (px1 - 26, py0 + 26, -1, 1), (px0 + 26, py1 - 26, 1, -1), (px1 - 26, py1 - 26, -1, -1)]:
        pd.line([(cx, cy), (cx + 54 * dx, cy)], fill=AMBER, width=4)
        pd.line([(cx, cy), (cx, cy + 54 * dy)], fill=AMBER, width=4)
    im = Image.alpha_composite(im, panel)
    d = ImageDraw.Draw(im)
    # kicker centered
    k_f = font("bold", 27)
    kw = d.textlength(kicker, font=k_f)
    d.text(((W - kw) / 2, py0 + 86), kicker, font=k_f, fill=AMBER)
    # big copy centered
    f, lines, lh, bh = fit_block(copy_text, 820, 470, 158, 94)
    y0 = py0 + 160 + (470 - bh) // 2
    colors = [WHITE] * max(1, len(lines) - 1) + [AMBER]
    draw_multiline(d, lines, 0, y0, f, lh, colors, align="center", max_w=W)
    # divider + subtitle
    sub_f = fit_single_line(subtitle, "medium", 820, 34, 24)
    sw = d.textlength(subtitle, font=sub_f)
    sy = py1 - 150
    d.line([(W / 2 - 40, sy - 26), (W / 2 + 40, sy - 26)], fill=CYAN, width=3)
    d.text(((W - sw) / 2, sy), subtitle, font=sub_f, fill=MUTED)
    footer(d, W, H, "凌哥决策模拟 · AI创作编辑部", ep_text, 1368, margin=margin)
    im.convert("RGB").save(out_path, quality=93, optimize=True)

def compose_3x4_C(bg_path, copy_text, subtitle, badge_text, kicker, ep_text, out_path):
    W, H = 1080, 1440
    im = cover_bg(bg_path, (W, H))
    im = Image.alpha_composite(im, gradient_overlay((W, H), [(0.0, 215), (0.30, 150), (0.52, 25), (0.68, 0), (1.0, 0)]))
    d = ImageDraw.Draw(im)
    margin = 64
    draw_badge(d, margin, 58, badge_text)
    # big copy at top
    f, lines, lh, bh = fit_block(copy_text, 952, 440, 142, 88)
    y0 = 170
    colors = [WHITE] * max(1, len(lines) - 1) + [AMBER]
    draw_multiline(d, lines, margin, y0, f, lh, colors)
    # accent bar under copy
    bar_y = y0 + bh + 24
    d.rectangle([margin, bar_y, margin + 118, bar_y + 10], fill=CYAN)
    # bottom light editorial band
    band_y = 990
    d.rectangle([0, band_y, W, H], fill=(242, 239, 230, 255))
    d.rectangle([0, band_y, W, band_y + 6], fill=AMBER)
    kb_f = font("bold", 28)
    d.text((margin, band_y + 49), kicker, font=kb_f, fill=AMBER_DEEP)
    sub_f = font("bold", 40)
    sub_lines = wrap_chars(subtitle, sub_f, 930)
    for i, ln in enumerate(sub_lines[:2]):
        d.text((margin, band_y + 98 + i * 54), ln, font=sub_f, fill=INK)
    # thin rule
    d.line([(margin, band_y + 250), (W - margin, band_y + 250)], fill=(22, 32, 46, 36), width=2)
    footer(d, W, H, "凌哥决策模拟 · AI创作编辑部", ep_text, band_y + 278, dark=True, margin=margin)
    im.convert("RGB").save(out_path, quality=93, optimize=True)

def compose_9x16_A(bg_path, copy_text, subtitle, badge_text, kicker, ep_text, out_path):
    W, H = 1080, 1920
    im = cover_bg(bg_path, (W, H))
    im = Image.alpha_composite(im, gradient_overlay((W, H), [(0.0, 150), (0.16, 0), (0.46, 0), (0.66, 160), (0.83, 235), (1.0, 252)]))
    d = ImageDraw.Draw(im)
    margin = 64
    draw_badge(d, margin, 70, badge_text)
    footer(d, W, H, "凌哥决策模拟 · AI创作编辑部", ep_text, 1836, margin=margin)
    sub_f = fit_single_line(subtitle, "medium", 940, 38, 24)
    d.text((margin, 1750), subtitle, font=sub_f, fill=MUTED)
    k_f = font("bold", 29)
    d.rectangle([margin, 1580, margin + 50, 1586], fill=AMBER)
    d.text((margin + 66, 1564), kicker, font=k_f, fill=AMBER)
    f, lines, lh, bh = fit_block(copy_text, 952, 620, 176, 100)
    y0 = 1528 - bh
    colors = [WHITE] * max(1, len(lines) - 1) + [AMBER]
    draw_multiline(d, lines, margin, y0, f, lh, colors)
    im.convert("RGB").save(out_path, quality=93, optimize=True)

def compose_16x9_A(bg_path, copy_text, subtitle, badge_text, kicker, ep_text, out_path):
    W, H = 1920, 1080
    im = cover_bg(bg_path, (W, H))
    im = Image.alpha_composite(im, gradient_left((W, H), [(0.0, 250), (0.38, 242), (0.56, 170), (0.78, 30), (1.0, 0)]))
    im = Image.alpha_composite(im, gradient_overlay((W, H), [(0.0, 140), (0.25, 0), (0.72, 0), (1.0, 165)]))
    d = ImageDraw.Draw(im)
    margin = 76
    draw_badge(d, margin, 64, badge_text)
    # big copy left
    f, lines, lh, bh = fit_block(copy_text, 890, 400, 134, 78)
    y0 = 330
    colors = [WHITE] * max(1, len(lines) - 1) + [AMBER]
    draw_multiline(d, lines, margin, y0, f, lh, colors)
    bar_y = y0 + bh + 18
    d.rectangle([margin, bar_y, margin + 110, bar_y + 8], fill=CYAN)
    # kicker + subtitle
    k_f = font("bold", 30)
    d.text((margin, bar_y + 34), kicker, font=k_f, fill=AMBER)
    sub_f = fit_single_line(subtitle, "medium", 880, 38, 24)
    d.text((margin, bar_y + 84), subtitle, font=sub_f, fill=MUTED)
    footer(d, W, H, "凌哥决策模拟 · AI创作编辑部", ep_text, 986, margin=margin)
    im.convert("RGB").save(out_path, quality=93, optimize=True)


def make_all(bg_path, cover_copies, subtitle, badge_text, kicker, ep_text, out_dir):
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    copies = list(cover_copies) + [cover_copies[-1]] * (3 - len(cover_copies))
    compose_3x4_A(bg_path, copies[0], subtitle, badge_text, kicker, ep_text, out / "cover-a-3x4.jpg")
    compose_3x4_B(bg_path, copies[1], subtitle, badge_text, kicker, ep_text, out / "cover-b-3x4.jpg")
    compose_3x4_C(bg_path, copies[2], subtitle, badge_text, kicker, ep_text, out / "cover-c-3x4.jpg")
    compose_9x16_A(bg_path, copies[0], subtitle, badge_text, kicker, ep_text, out / "cover-a-9x16.jpg")
    compose_16x9_A(bg_path, copies[0], subtitle, badge_text, kicker, ep_text, out / "cover-a-16x9.jpg")
    return {
        "3x4": [f"cover-a-3x4.jpg", "cover-b-3x4.jpg", "cover-c-3x4.jpg"],
        "9x16": ["cover-a-9x16.jpg"],
        "16x9": ["cover-a-16x9.jpg"],
    }

if __name__ == "__main__":
    main = sys.argv[1]
    if main == "one":
        # smoke: one topic from JSON job
        job = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))
        print(json.dumps(make_all(job["bg"], job["cover_copies"], job["subtitle"], job["badge"], job["kicker"], job["ep"], sys.argv[3]), ensure_ascii=False))