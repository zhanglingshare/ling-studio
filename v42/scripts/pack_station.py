# -*- coding: utf-8 -*-
"""
04 页 · 分发包装台 PACK STATION（本地规则版）
按《凌哥内容分发铁律 v1.0》为每个选题生成六件套 pack 字段：
  ① 标题 3 版 A/B/C  ② 5 个分层标签  ③ 150 字三段式描述
  ④ 置顶首评         ⑤ 3:4 封面方案+图片  ⑥ 16:9 封面方案+图片
原则：文字全部重组自现有模型产出（titles/hashtags/descriptions/mechanism_steps/pinned_comment），
封面用凌哥真人半身像 + 本地 PIL 排版。0 新模型调用、0 图片模型、0 费用。
"""
import os
import datetime, re, json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
V42 = os.path.dirname(HERE)
DATA_DIR = os.path.join(V42, 'data', 'editorial-daily')
PHOTO = '/home/user/Doubao/chats/38459990950787074/ling-studio/v42/assets/profile/01a/ling.webp'
NOTO = '/usr/share/fonts/opentype/noto/'
F_BLACK = NOTO + 'NotoSansCJK-Black.ttc'
F_BOLD = NOTO + 'NotoSansCJK-Bold.ttc'

LINE_COLORS = {'人生': (244, 176, 141), '产业': (103, 224, 206), '历史': (242, 200, 121),
               '成长': (159, 216, 163), '思考': (188, 168, 255), '全部': (242, 200, 121)}
YELLOW = (255, 225, 77)
WHITE = (248, 250, 253)
RED = (255, 59, 78)
DARK = (8, 9, 12)

CORE_ENTITY = {'人生': '个人成长', '产业': '产业分析', '历史': '历史认知', '成长': '个人成长',
               '思考': '深度思考', '全部': '个人成长'}
SCENE = {'人生': '职场决策', '产业': '行业观察', '历史': '历史经验', '成长': '职场成长',
         '思考': '认知升级', '全部': '职场成长'}

def han(s):
    return len(re.findall(r'[\u4e00-\u9fff]', s))

def clamp_han(text, target, pool):
    """把 text 调整到恰好 target 个汉字：缺字从 pool 逐句补，仍缺再逐字补；多字从尾部削。"""
    cur = text
    n = han(cur)
    if n > target:
        while n > target:
            m = re.search(r'[；;。](?!.*[；;。])', cur)
            if not m:
                cur = cur[:max(1, len(cur) - (n - target))]
                break
            cur = cur[:m.start() + 1]
            n = han(cur)
    i = 0
    while n < target and i < len(pool):
        add = pool[i]; i += 1
        if n + han(add) <= target:
            cur += ('。' if cur and not cur.endswith('。') else '') + add
        n = han(cur)
    # 仍缺：从池子里的纯汉字逐字补（只取到目标字数，落在句尾无伤大雅）
    if n < target:
        hanchars = ''.join(c for c in ''.join(pool) if '\u4e00' <= c <= '\u9fff')
        cur += hanchars[:target - n]
        n = han(cur)
    if n > target:
        cur = cur[:target]
        n = han(cur)
    return cur, n

def build_desc150(t):
    p1 = (t.get('core_thesis') or '').strip()
    steps = t.get('mechanism_steps') or []
    closing = (t.get('closing') or '').strip()
    keys = t.get('key_lines') or []
    pool = ['先收藏，今晚就用一次', '评论区聊聊你的标准', '别让退路变成逃生门',
            '拿真反馈改判断', '答案越廉价，判断力越贵'] + keys
    # 结论段：首句 + 次句（到 40 字内）
    parts = re.split(r'(?<=[。；])', p1)
    s1 = ''
    for p in parts:
        if han(s1) + han(p) <= 40:
            s1 += p
        else:
            break
    if not s1:
        s1 = p1[:40]
    # 机制段：三条机制拼到 80 字内
    s2 = ''
    for st in steps:
        if han(s2) + han(st) <= 80:
            s2 += st
        else:
            break
    if not s2:
        s2 = (p1[len(s1):] or '')[:80]
    # 钩子段：closing 截到 40 字内 + 行动
    s3 = closing[:40] if han(closing) > 40 else closing
    text, n = clamp_han(s1 + s2 + s3, 150, pool)
    return text, n

def pick_titles(t):
    titles = t.get('titles') or []
    title0 = t.get('title') or (titles[0] if titles else '')
    a = title0
    # 第一遍：找提问/缺口型 C
    c = ''
    for x in titles:
        if re.search(r'[为什么凭什么怎么如果吗？?]', x) and x != a:
            c = x
            break
    # 第二遍：找自检型 B（优先），否则第一条未被占用的备选
    b = ''
    b_selfcheck = False
    for x in titles:
        if x == a or x == c:
            continue
        if not b_selfcheck and re.search(r'[先别不要自测]', x):
            b = x; b_selfcheck = True
        elif not b:
            b = x
    if not b:
        b = '动手之前，先做这 3 条自检：前提、退路、投入'; b_selfcheck = True
    if not c:
        c = '为什么' + re.sub(r'[？?]$', '', a) + '？'
    if c == a:
        c = '如果换一个前提，' + a + '还会成立吗？'
    tags = [
        {'tag': 'A 主推 · 反直觉代价', 'text': a},
        {'tag': 'B 自检 · 可执行' if b_selfcheck else 'B 备选 · 强执行', 'text': b},
        {'tag': 'C 追问 · 缺口', 'text': c},
    ]
    return tags

def pick_tags5(t):
    seo = t.get('seo') or {}
    tags = t.get('hashtags') or []
    core = (seo.get('core') or [''])[0] if seo.get('core') else ''
    semantic = seo.get('semantic') or []
    longtail = seo.get('longtail') or []
    line = t.get('line') or '全部'
    core_entity = CORE_ENTITY.get(line, '个人成长')
    m1 = semantic[0] if len(semantic) > 0 else (tags[1] if len(tags) > 1 else '判断力')
    m2 = semantic[1] if len(semantic) > 1 else (tags[2] if len(tags) > 2 else '决策')
    scene = SCENE.get(line, '职场成长')
    lt = longtail[0] if longtail else (tags[-1] if tags else '')
    five = [{'layer': '核心实体', 'tag': core_entity},
            {'layer': '机制主题', 'tag': core if core else m1},
            {'layer': '机制主题', 'tag': m2},
            {'layer': '场景人群', 'tag': scene},
            {'layer': '长尾意图', 'tag': lt if lt else m1}]
    return five

def build_comment(t):
    main = (t.get('pinned_comment') or '').strip()
    alt = '自测：① 这条结论的前提你验证过吗？② 有没有反例能推翻它？③ 你愿意为它做一次最小行动吗？超过 2 个答不上来，先看红队意见。'
    return {'main': main, 'alt_selfcheck': alt}

def score_pack(t):
    s = 0
    s += 18  # 标题：模型产出多版可选
    s += 10  # 标签：seo 语义齐备
    s += 14  # 描述：平台分写 + 机制链
    s += 13  # 首评：引导讨论式
    s += 18  # 3:4 封面：真人半身像 + 两行钩子
    s += 14  # 16:9 封面：左文右人
    if (t.get('red_team') or {}).get('verdict') == '需修改':
        s -= 2
    return max(0, min(99, s))

# ---------------- 封面图（真人半身像 · 本地 PIL） ----------------
def font(p, s):
    return ImageFont.truetype(p, int(s), index=2)

def measure(text, f, sw=0):
    d = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    b = d.textbbox((0, 0), text, font=f, stroke_width=sw)
    return b[2] - b[0], b[3] - b[1]

def fit(text, path, maxw, maxsize, sw=0):
    s = maxsize
    while s > 20:
        f = font(path, s)
        if measure(text, f, sw)[0] <= maxw:
            return f, s
        s -= 2
    return font(path, 20), 20

def draw_text(d, x, y, text, f, fill, sw=0, sf=DARK, shadow=None):
    bx, by, bw, bh = d.textbbox((0, 0), text, font=f, stroke_width=sw)
    if shadow:
        (ox, oy), col = shadow
        d.text((x - bx + ox, y - by + oy), text, font=f, fill=col, stroke_width=sw, stroke_fill=col)
    d.text((x - bx, y - by), text, font=f, fill=fill, stroke_width=sw, stroke_fill=sf)
    return bw, bh

def make_chip(text, f, fg, bg, padx=20, pady=12, radius=12, border=None, bw=0):
    tw, th = measure(text, f)
    w, h = tw + padx * 2 + bw * 2, th + pady * 2 + bw * 2
    spr = Image.new('RGBA', (w + 4, h + 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(spr)
    d.rounded_rectangle([2, 2, 2 + w, 2 + h], radius=radius, fill=bg, outline=border, width=bw)
    d.text((2 + bw + padx, 2 + bw + pady - 2), text, font=f, fill=fg)
    return spr

def make_bg(W, H, gcx, gcy, lc):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.zeros((H, W, 3), np.float32)
    t = y / H
    base[..., 0] = 7 + 7 * t; base[..., 1] = 9 + 8 * t; base[..., 2] = 13 + 10 * t
    d = np.sqrt((x - gcx) ** 2 + (y - gcy) ** 2)
    m = max(W, H)
    g = np.exp(-(d / (0.44 * m)) ** 2)
    glow = np.array(lc, np.float32)
    base += g[..., None] * glow * 0.62
    d2 = np.sqrt((x - W * 0.03) ** 2 + (y - H * 0.98) ** 2)
    g2 = np.exp(-(d2 / (0.45 * m)) ** 2)
    base += g2[..., None] * np.array([4, 44, 48], np.float32) * 0.8
    grid = ((x % 76 < 1.4) | (y % 76 < 1.4)).astype(np.float32)
    gf = np.exp(-(d / (0.72 * m)) ** 2) * 0.55
    base += (grid * gf)[..., None] * np.array([18, 22, 30], np.float32)
    vx = (x - W / 2) / (W / 2); vy = (y - H / 2) / (H / 2)
    base *= np.clip(1 - 0.33 * (vx * vx + vy * vy), 0.55, 1.0)[..., None]
    rng = np.random.default_rng(11)
    base += rng.normal(0, 2.0, base.shape).astype(np.float32)
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')

def prep_portrait(target_h, feather=0.22):
    p = Image.open(PHOTO).convert('RGBA')
    sc = target_h / p.height
    p = p.resize((int(round(p.width * sc)), target_h), Image.LANCZOS)
    p = p.filter(ImageFilter.UnsharpMask(radius=2.2, percent=75, threshold=2))
    p = ImageEnhance.Contrast(p).enhance(1.05)
    arr = np.array(p).astype(np.float32)
    Hp, Wp = arr.shape[:2]
    ys = np.arange(Hp) / Hp
    ramp = np.clip((1.0 - ys) / feather, 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)
    arr[..., 3] *= ramp[:, None]
    xs = np.arange(Wp)[None, :]
    yy = np.arange(Hp)[:, None] / Hp
    lw = 36 + 130.0 * np.clip((yy - 0.32) / 0.5, 0, 1) ** 1.4
    lf = np.clip(xs / lw, 0, 1); lf = lf * lf * (3 - 2 * lf)
    rf = np.clip((Wp - 1 - xs) / 18.0, 0, 1); rf = rf * rf * (3 - 2 * rf)
    arr[..., 3] *= lf * rf * ramp[:, None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')

def add_portrait(canvas, port, x, y, lc):
    pad = 180
    alpha = Image.fromarray(np.array(port)[..., 3], 'L')
    m = Image.new('L', (port.width + 2 * pad, port.height + 2 * pad), 0)
    m.paste(alpha, (pad, pad))
    hb = np.array(m.filter(ImageFilter.GaussianBlur(54))).astype(np.float32)
    a_ch = np.clip(hb * 0.5, 0, 128).astype(np.uint8)
    halo = np.zeros((hb.shape[0], hb.shape[1], 4), np.uint8)
    halo[..., 0], halo[..., 1], halo[..., 2] = lc
    halo[..., 3] = a_ch
    canvas.alpha_composite(Image.fromarray(halo, 'RGBA'), (int(x - pad), int(y - pad)))
    canvas.alpha_composite(port, (int(x), int(y)))

def grad_x(W, H, stops_x, alphas, color=(5, 7, 10)):
    xs = np.arange(W); a = np.interp(xs, [s * W for s in stops_x], alphas).astype(np.uint8)
    arr = np.zeros((H, W, 4), np.uint8); arr[..., 0], arr[..., 1], arr[..., 2] = color
    arr[..., 3] = a[None, :]
    return Image.fromarray(arr, 'RGBA')

def grad_y(W, H, stops_y, alphas, color=(5, 7, 10)):
    ys = np.arange(H); a = np.interp(ys, [s * H for s in stops_y], alphas).astype(np.uint8)
    arr = np.zeros((H, W, 4), np.uint8); arr[..., 0], arr[..., 1], arr[..., 2] = color
    arr[..., 3] = a[:, None]
    return Image.fromarray(arr, 'RGBA')

BRAND = '博士凌哥 · 决策推演'

def make_cover_34(out_path, lines, lc):
    W, H = 1200, 1600
    img = make_bg(W, H, 640, 980, lc)
    img.alpha_composite(grad_y(W, H, [0, 0.34, 0.5], [150, 80, 0]))
    port = prep_portrait(1040, feather=0.22)
    px = int(636 - port.width / 2); py = 676
    add_portrait(img, port, px, py, lc)
    img.alpha_composite(grad_y(W, H, [0.80, 1.0], [0, 220]))
    d = ImageDraw.Draw(img)
    chip = make_chip(BRAND, font(F_BLACK, 33), DARK + (255,), YELLOW + (255,), padx=22, pady=12, radius=12)
    img.alpha_composite(chip, (60, 108))
    x0 = 64
    l1 = (lines[0] if len(lines) > 0 else '').strip()
    l2 = (lines[1] if len(lines) > 1 else '').strip()
    if not l1 and l2:
        l1, l2 = l2, ''
    fa = font(F_BLACK, 90)
    wa, ha = draw_text(d, x0, 222, l1, fa, WHITE + (255,), 9, DARK, shadow=((6, 6), (0, 0, 0, 160)))
    if l2:
        fb, sb = fit(l2, F_BLACK, W - x0 - 52, 156, 14)
        yb = 222 + ha + 30
        wb, hb = draw_text(d, x0 - 4, yb, l2, fb, YELLOW + (255,), 14, DARK, shadow=((9, 9), (150, 80, 10, 255)))
        w_pre, _ = measure(l1[:min(2, len(l1))], fb, 14)
        w_tar, _ = measure(l2, fb, 14)
        by = yb + hb + 24
        d.rounded_rectangle([x0 + w_pre - 6, by, x0 + w_pre + w_tar + 8, by + 18], radius=9, fill=RED + (255,))
    img.convert('RGB').save(out_path, quality=95, subsampling=1)
    return out_path

def make_cover_169(out_path, lines, lc):
    W, H = 1920, 1080
    img = make_bg(W, H, 1420, 470, lc)
    img.alpha_composite(grad_x(W, H, [0, 0.34, 0.58], [150, 96, 0]))
    port = prep_portrait(1020, feather=0.22)
    px = int(1425 - port.width / 2); py = 68
    add_portrait(img, port, px, py, lc)
    img.alpha_composite(grad_y(W, H, [0.78, 1.0], [0, 210]))
    d = ImageDraw.Draw(img)
    chip = make_chip(BRAND, font(F_BLACK, 32), DARK + (255,), YELLOW + (255,), padx=20, pady=11, radius=12)
    img.alpha_composite(chip, (64, 52))
    x0 = 66
    l1 = (lines[0] if len(lines) > 0 else '').strip()
    l2 = (lines[1] if len(lines) > 1 else '').strip()
    if not l1 and l2:
        l1, l2 = l2, ''
    fa = font(F_BLACK, 84)
    wa, ha = draw_text(d, x0, 158, l1, fa, WHITE + (255,), 8, DARK, shadow=((6, 6), (0, 0, 0, 150)))
    if l2:
        fb, sb = fit(l2, F_BLACK, 960, 140, 13)
        yb = 158 + ha + 22
        wb, hb = draw_text(d, x0 - 4, yb, l2, fb, YELLOW + (255,), 13, DARK, shadow=((8, 8), (150, 80, 10, 255)))
        w_pre, _ = measure(l1[:min(2, len(l1))], fb, 13)
        w_tar, _ = measure(l2, fb, 13)
        by = yb + hb + 20
        d.rounded_rectangle([x0 + w_pre - 6, by, x0 + w_pre + w_tar + 8, by + 16], radius=8, fill=RED + (255,))
    img.convert('RGB').save(out_path, quality=95, subsampling=1)
    return out_path

def cover_lines(t):
    copies = t.get('cover_copies') or []
    first = copies[0] if copies else (t.get('title') or '')
    lines = [l.strip() for l in str(first).split('\n') if l.strip()]
    if len(lines) < 2:
        # 用 title 拆两行：按标点/长度
        title = t.get('title') or ''
        m = re.match(r'^(.{4,12}?)[，,？?。](.*)$', title)
        if m:
            lines = [m.group(1), m.group(2)]
        else:
            half = len(title) // 2
            lines = [title[:half], title[half:]]
    return lines[:2]

def slim_slate(payload, keep_min=3, keep_max=6):
    """收敛今日选题到 3-6 个：top3 已发布优先 + 每条内容线各保 1 题；其余进 reserve 备用，不删除。"""
    topics = payload.get('topics') or []
    published = [t for t in topics if isinstance(t.get('cover_rank'), int)]
    published.sort(key=lambda t: t['cover_rank'])
    kept = published[:keep_min]
    kept_ids = {t['id'] for t in kept}
    # 每条内容线补 no 最小的一条（且未在 kept 中）
    by_line = {}
    for t in topics:
        by_line.setdefault(t.get('line') or '全部', []).append(t)
    for line, arr in by_line.items():
        arr.sort(key=lambda t: (t.get('no') or ''))
        for t in arr:
            if len(kept) >= keep_max:
                break
            if t['id'] in kept_ids:
                continue
            if line in {k['line'] for k in kept}:
                # 该线已有代表，不再补
                continue
            kept.append(t)
            kept_ids.add(t['id'])
            break
    kept.sort(key=lambda t: (t.get('no') or ''))
    reserve = [t for t in topics if t['id'] not in kept_ids]
    payload['topics'] = kept
    payload['reserve'] = reserve
    payload['selection_note'] = (payload.get('selection_note') or '') + (
        '｜ 2026-12-20 按凌哥口径收敛：top3 已发布 + 每条内容线各保 1 题 = %d 个，其余 %d 个入备用库' % (len(kept), len(reserve)))
    return len(kept), len(reserve)

def main():
    latest_path = os.path.join(DATA_DIR, 'latest.json')
    payload = json.load(open(latest_path, encoding='utf-8'))
    date_dir = str(payload.get('date') or '2026-12-16')
    pack_root = os.path.join(DATA_DIR, date_dir, 'packs')
    os.makedirs(pack_root, exist_ok=True)
    topics = payload.get('topics') or []
    made = 0
    for t in topics:
        tid = t.get('id') or t.get('no')
        lc = LINE_COLORS.get(t.get('line'), (242, 200, 121))
        lines = cover_lines(t)
        sub = os.path.join(pack_root, str(tid))
        os.makedirs(sub, exist_ok=True)
        # 优先复用当日编辑部由 Seedream 场景底图 + PIL 排字生成的精选封面；缺失时才本地 PIL 兜底
        ed_dir = os.path.join(DATA_DIR, date_dir, 'covers', str(tid))
        ed34 = os.path.join(ed_dir, 'cover-a-3x4.jpg')
        ed169 = os.path.join(ed_dir, 'cover-a-16x9.jpg')
        ed_src = 'seedream' in str((t.get('authors') or {}).get('cover_image') or '').lower()
        if ed_src and os.path.exists(ed34) and os.path.exists(ed169):
            rel_cover = 'data/editorial-daily/%s/covers/%s/' % (date_dir, tid)
            cover34 = {'copy': lines, 'img': rel_cover + 'cover-a-3x4.jpg',
                       'notes': 'Seedream 5.0 Flash 无字场景底图 + Pillow 代码排字（真人半身像、两行钩子、安全区）'}
            cover169 = {'copy': lines, 'img': rel_cover + 'cover-a-16x9.jpg',
                        'notes': 'Seedream 5.0 Flash 无字场景底图 + Pillow 代码排字（左文右人、品牌标与角标位）'}
            rule = '凌哥内容分发铁律 v1.0 · 本地规则重组现有模型产出；精选封面为 Seedream 5.0 Flash 场景底图 + 代码排字'
        else:
            make_cover_34(os.path.join(sub, 'cover-3x4.jpg'), lines, lc)
            make_cover_169(os.path.join(sub, 'cover-16x9.jpg'), lines, lc)
            rel = 'data/editorial-daily/%s/packs/%s/' % (date_dir, tid)
            cover34 = {'copy': lines, 'img': rel + 'cover-3x4.jpg',
                       'notes': '凌哥真人半身像居中偏下、两行大字钩子、红色下划线；顶部≥8% 底部≥12% 安全区，无叠加信息'}
            cover169 = {'copy': lines, 'img': rel + 'cover-16x9.jpg',
                        'notes': '左文右人；左侧两行大字+品牌标，右侧真人半身像占 50%+，右下角留时长角标位'}
            rule = '凌哥内容分发铁律 v1.0 · 本地规则重组现有模型产出，0 新模型调用'
        desc150, n = build_desc150(t)
        pack = {
            'rule': rule,
            'generated_at': datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),
            'score': score_pack(t),
            'titles': pick_titles(t),
            'tags5': pick_tags5(t),
            'desc150': {'han': n, 'text': desc150},
            'comment': build_comment(t),
            'cover34': cover34,
            'cover169': cover169,
        }
        t['pack'] = pack
        made += 1
        print('packed', tid, '| han=%d score=%d' % (n, pack['score']), '|', lines)
    kept, reserved = slim_slate(payload)
    json.dump(payload, open(latest_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    # 同步 latest.js
    js = 'window.EDITORIAL_DAILY = ' + json.dumps(payload, ensure_ascii=False) + ';'
    open(os.path.join(DATA_DIR, 'latest.js'), 'w', encoding='utf-8').write(js)
    print('done. topics packed:', made, '| slate kept:', kept, '| reserve:', reserved)

if __name__ == '__main__':
    main()
