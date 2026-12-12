/* ============================================================
   05 · 人类需求与机会场  (Human Needs & Opportunity Field)
   ling-studio v42 · stage edition
   入口：window.mountNeeds05(rootEl)
   数据：./data/needs05.json（每日快照）
   口令：zl888888（仅本地校验，SHA-256）
   ============================================================ */
(function () {
  'use strict';

  var D2R = Math.PI / 180;
  var AX = {
    gain:  { c: '#5BE0D0', name: '获得', a: -90 * D2R, spread: 0.56 },
    want:  { c: '#B983FF', name: '渴望', a: -18 * D2R, spread: 0.56 },
    block: { c: '#FF8E7A', name: '阻碍', a: 54 * D2R, spread: 0.62 },
    lose:  { c: '#EAC98F', name: '失去', a: 126 * D2R, spread: 0.62 },
    pay:   { c: '#7FA6D9', name: '付费', a: 198 * D2R, spread: 0.56 }
  };
  var AX_ORDER = ['gain', 'want', 'block', 'lose', 'pay'];
  var STAGE_TEXT = { evidence: '有证据', hypothesis: '假设', overturned: '已推翻' };
  var PW_HASH = '53b041daec408324d69ffa5390857ca5b46fbae2f73dee5d6756c8ebbc0cf816';

  var S = {
    data: null, axis: 'all', stage: 'all', q: '', view: 'field',
    hover: null, sel: null, t0: 0, stars: [], links: [], bg: [], raf: 0,
    w: 0, h: 0, dpr: 1, zoom: 1, panx: 0, pany: 0,
    compareMode: false, compare: [], currentNeed: null, reduce: false
  };

  /* ---------------- utils ---------------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function cleanQ(q) { return String(q == null ? '' : q).replace(/（标题：[\s\S]*$/, '').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }
  function fmtDate(s) {
    if (!s) return '';
    return String(s).replace('T', ' ').slice(0, 16);
  }
  function hashPw(str) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      });
    }
    return Promise.resolve(sha256fallback(str));
  }
  function sha256fallback(msg) {
    var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    function rrot(x, n) { return (x >>> n) | (x << (32 - n)); }
    var bytes = [], i, c;
    for (i = 0; i < msg.length; i++) {
      c = msg.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c < 0xd800 || c >= 0xe000) { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      else {
        i++; var c2 = msg.charCodeAt(i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      }
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
               (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    for (var off = 0; off < bytes.length; off += 64) {
      var w = new Array(64);
      for (i = 0; i < 16; i++) {
        w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) |
               (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rrot(w[i - 15], 7) ^ rrot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rrot(w[i - 2], 17) ^ rrot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], cc = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
        var maj = (a & b) ^ (a & cc) ^ (b & cc);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = cc; cc = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + cc) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = '';
    for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
    return out;
  }
  function hash01(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function Q(sel) {
    var a = S.root && S.root.querySelector(sel);
    if (a) return a;
    return S.portal ? S.portal.querySelector(sel) : null;
  }
  function visible(n) {
    if (S.axis !== 'all' && n.axis !== S.axis) return false;
    if (S.stage !== 'all' && n.stage !== S.stage) return false;
    if (S.q) {
      var hay = (n.name + ' ' + (n.who || '') + ' ' +
        ((n.evidence || []).map(function (q) { return q.q + ' ' + (q.src || ''); }).join(' ')) + ' ' +
        ((n.assets || []).map(function (a) { return a.n || ''; }).join(' ')) + ' ' +
        (n.layer ? n.layer.surface + n.layer.middle + n.layer.deep : '')).toLowerCase();
      if (hay.indexOf(S.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  /* ---------------- layout ---------------- */
  function computeLayout() {
    var rb = S.stageEl.getBoundingClientRect();
    var cx = rb.width / 2;
    var cy = rb.height / 2;
    S.sx = 0; S.sy = 0; S.sw = rb.width; S.sh = rb.height;
    var rx = Math.min(rb.width * 0.46, rb.height * 0.98);
    var ry = Math.min(rb.height * 0.41, rx * 0.80);
    var byAx = {};
    var raw = [];

    S.data.needs.forEach(function (n) { (byAx[n.axis] = byAx[n.axis] || []).push(n); });
    AX_ORDER.forEach(function (ax) {
      var list = (byAx[ax] || []).slice().sort(function (a, b) { return b.size - a.size; });
      list.forEach(function (n, i) {
        var cfg = AX[ax];
        var k = list.length > 1 ? (i / (list.length - 1) - 0.5) : 0;
        var jitter = (hash01(n.id) - 0.5) * 0.20;
        var ang = cfg.a + k * cfg.spread + jitter * 0.5;
        var r0;
        if (n.stage === 'evidence') r0 = 0.30 + (1 - n.size / 100) * 0.16;
        else if (n.stage === 'overturned') r0 = 0.90;
        else r0 = 0.56 + (1 - n.size / 100) * 0.22;
        r0 += (hash01(n.id + 'r') - 0.5) * 0.06;
        r0 = Math.max(0.22, Math.min(0.93, r0));
        raw.push({
          d: n,
          px: cx + Math.cos(ang) * r0 * rx,
          py: cy + Math.sin(ang) * r0 * ry,
          ang: ang, phase: i * 1.37, born: 0, baseX: 0, baseY: 0, x: 0, y: 0
        });
      });
    });

    for (var it = 0; it < 180; it++) {
      for (var i = 0; i < raw.length; i++) {
        for (var j = i + 1; j < raw.length; j++) {
          var A = raw[i], B = raw[j];
          var dx = B.px - A.px, dy = B.py - A.py;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
          var minD = 46 + (A.d.size + B.d.size) / 100 * 20;
          if (dist < minD) {
            var push = (minD - dist) / dist * 0.44;
            A.px -= dx * push; A.py -= dy * push;
            B.px += dx * push; B.py += dy * push;
          }
        }
      }
      raw.forEach(function (P) {
        var dx = P.px - cx, dy = P.py - cy;
        var u = dx / rx, v = dy / ry;
        var r = Math.sqrt(u * u + v * v) || 0.001;
        if (r > 0.94) { u = u / r * 0.94; v = v / r * 0.94; }
        if (r < 0.20) { u = u / r * 0.20; v = v / r * 0.20; }
        var want = AX[P.d.axis].a, cur = Math.atan2(v, u);
        var diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        var na = cur + diff * 0.022;
        var nr = Math.sqrt(u * u + v * v);
        P.px = cx + Math.cos(na) * nr * rx;
        P.py = cy + Math.sin(na) * nr * ry;
        P.ang = na;
      });
    }
    S.stars = raw.map(function (P) {
      P.baseX = P.px; P.baseY = P.py; P.x = P.px; P.y = P.py;
      return P;
    });
    var idx = {};
    S.stars.forEach(function (s) { idx[s.d.id] = s; });
    S.links = (S.data.links || []).map(function (l) {
      return { a: idx[l[0]], b: idx[l[1]], label: l[2] };
    }).filter(function (l) { return l.a && l.b; });
    S.cx = cx; S.cy = cy; S.rx = rx; S.ry = ry; S.idx = idx; S.byAxis = byAx;
  }

  /* ---------------- canvas ---------------- */
  function rebuildSky() {
    S.bg = [];
    var n = Math.round(Math.min(170, (S.w * S.h) / 7600));
    for (var i = 0; i < n; i++) {
      S.bg.push({
        x: Math.random() * S.w, y: Math.random() * S.h,
        r: Math.random() * 1.1 + 0.25,
        p: Math.random() * 6.28, s: 0.4 + Math.random() * 1.2,
        c: Math.random() > 0.86 ? 'rgba(190,150,255,' : 'rgba(240,222,190,'
      });
    }
  }

  function draw(now) {
    S.raf = 0;
    if (!S.ctx) return;
    var ctx = S.ctx, w = S.w, h = S.h;
    if (!S.stars.length) computeLayout();
    var still = S.reduce && S._drawn;
    S._drawn = true;
    var t = still ? 2200 : (now - S.t0);

    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0B0712';
    ctx.fillRect(0, 0, w, h);

    var g1 = ctx.createRadialGradient(S.cx, S.cy * 0.9, 0, S.cx, S.cy, Math.max(w, h) * 0.62);
    g1.addColorStop(0, 'rgba(108,60,150,.22)');
    g1.addColorStop(.35, 'rgba(70,38,104,.12)');
    g1.addColorStop(1, 'rgba(11,7,18,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);
    var g2 = ctx.createRadialGradient(w * 0.12, h * 0.85, 0, w * 0.12, h * 0.85, w * 0.45);
    g2.addColorStop(0, 'rgba(190,150,95,.09)'); g2.addColorStop(1, 'rgba(11,7,18,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);
    var g3 = ctx.createRadialGradient(w * 0.9, h * 0.2, 0, w * 0.9, h * 0.2, w * 0.4);
    g3.addColorStop(0, 'rgba(150,70,120,.08)'); g3.addColorStop(1, 'rgba(11,7,18,0)');
    ctx.fillStyle = g3; ctx.fillRect(0, 0, w, h);

    for (var i = 0; i < S.bg.length; i++) {
      var st = S.bg[i];
      var a = 0.18 + 0.5 * Math.abs(Math.sin(t * 0.00016 * st.s + st.p));
      ctx.fillStyle = st.c + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.2832); ctx.fill();
    }

    var dimAll = S.view !== 'field' ? 0.16 : 1;
    ctx.save();
    ctx.globalAlpha = dimAll;

    for (var ri = 1; ri <= 4; ri++) {
      ctx.beginPath();
      ctx.ellipse(S.cx, S.cy, S.rx * (ri / 4), S.ry * (ri / 4), 0, 0, 6.2832);
      ctx.strokeStyle = 'rgba(214,188,148,' + (0.085 - ri * 0.012) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    }

    /* 外圈刻度：把星图做成可读的仪表，而不是纯装饰 */
    ctx.save();
    for (var ti = 0; ti < 72; ti++) {
      var ta = ti / 72 * 6.2832;
      var tx = S.cx + Math.cos(ta) * S.rx * 1.035, ty = S.cy + Math.sin(ta) * S.ry * 1.035;
      var tl = ti % 6 === 0 ? 6 : 2.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(S.cx + Math.cos(ta) * (S.rx * 1.035 + tl), S.cy + Math.sin(ta) * (S.ry * 1.035 + tl));
      ctx.strokeStyle = 'rgba(214,188,148,' + (ti % 6 === 0 ? .18 : .07) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();

    AX_ORDER.forEach(function (ax) {
      var cfg = AX[ax];
      var on = S.axis === 'all' || S.axis === ax;
      var a0 = cfg.a - cfg.spread / 2, a1 = cfg.a + cfg.spread / 2;
      var g = ctx.createRadialGradient(S.cx, S.cy, S.rx * 0.18, S.cx, S.cy, S.rx * 1.03);
      var cnt = S.data.needs.filter(function (n) { return n.axis === ax; }).length;
      g.addColorStop(0, hexA(cfg.c, 0));
      g.addColorStop(.55, hexA(cfg.c, on ? (.035 + cnt * .011) : .012));
      g.addColorStop(1, hexA(cfg.c, on ? (.10 + cnt * .022) : .035));
      ctx.beginPath();
      ctx.moveTo(S.cx + Math.cos(a0) * S.rx * 0.18, S.cy + Math.sin(a0) * S.ry * 0.18);
      ctx.ellipse(S.cx, S.cy, S.rx * 1.02, S.ry * 1.02, 0, a0, a1);
      ctx.ellipse(S.cx, S.cy, S.rx * 0.18, S.ry * 0.18, 0, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = g; ctx.fill();

      ctx.beginPath();
      ctx.ellipse(S.cx, S.cy, S.rx * 1.02, S.ry * 1.02, 0, a0, a1);
      ctx.strokeStyle = hexA(cfg.c, on ? (.45 + cnt * .03) : .18);
      ctx.lineWidth = on ? (1.6 + cnt * .12) : 1;
      ctx.shadowColor = hexA(cfg.c, on ? .32 : 0);
      ctx.shadowBlur = on ? 9 : 0;
      ctx.stroke();
      ctx.shadowBlur = 0;
    });

    var pulse = 1 + Math.sin(t * 0.0018) * 0.08;
    var cg = ctx.createRadialGradient(S.cx, S.cy, 0, S.cx, S.cy, 60 * pulse);
    cg.addColorStop(0, 'rgba(255,240,205,.55)');
    cg.addColorStop(.18, 'rgba(234,201,143,.22)');
    cg.addColorStop(1, 'rgba(160,110,60,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(S.cx, S.cy, 60 * pulse, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(S.cx, S.cy, 2.6, 0, 6.2832);
    ctx.fillStyle = 'rgba(255,246,225,.95)'; ctx.fill();
    ctx.save();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(127,215,255,.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 10]);
    ctx.beginPath();
    ctx.ellipse(S.cx, S.cy, 15, 15, t * 0.00012, 0, 6.2832);
    ctx.stroke();
    ctx.restore();

    S.links.forEach(function (l) {
      if (!l.a || !l.b) return;
      var active = S.hover && (l.a === S.hover || l.b === S.hover);
      var dim = (S.hover && !active) || (S.sel && l.a !== S.sel && l.b !== S.sel);
      var mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
      var dx = S.cx - mx, dy = S.cy - my;
      var cxp = mx + dx * 0.5, cyp = my + dy * 0.5;
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y);
      ctx.quadraticCurveTo(cxp, cyp, l.b.x, l.b.y);
      ctx.strokeStyle = active ? 'rgba(234,201,143,.60)' : 'rgba(170,140,200,' + (dim ? .04 : (S.view === 'field' ? .12 : .06)) + ')';
      ctx.lineWidth = active ? 1.3 : .8;
      ctx.setLineDash(active ? [] : [3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (active) {
        var p = (t * 0.00035 + hash01(l.label)) % 1;
        var bx = (1 - p) * (1 - p) * l.a.x + 2 * (1 - p) * p * cxp + p * p * l.b.x;
        var by = (1 - p) * (1 - p) * l.a.y + 2 * (1 - p) * p * cyp + p * p * l.b.y;
        ctx.beginPath(); ctx.arc(bx, by, 2, 0, 6.2832);
        ctx.fillStyle = 'rgba(190,230,255,.9)'; ctx.fill();
      }
    });

    var labels = [];
    S.stars.forEach(function (s, i) {
      var d = s.d, cfg = AX[d.axis] || { c: '#8fa6c4' };
      var ap = Math.max(0, Math.min(1, (t - i * 45) / 600));
      ap = 1 - Math.pow(1 - ap, 3);
      if (ap <= 0) return;
      var drift = Math.sin(t * 0.00032 + s.phase) * 2.0;
      var driftY = Math.cos(t * 0.00026 + s.phase) * 1.5;
      var wx = s.baseX + drift, wy = s.baseY + driftY;
      s.x = S.cx + (wx - S.cx) * S.zoom + S.panx;
      s.y = S.cy + (wy - S.cy) * S.zoom + S.pany;

      var show = visible(d);
      var dimmed = !show;
      var isHover = S.hover === s;
      var isSel = S.sel === s;
      var alpha = (dimmed ? 0.10 : 1) * ap;
      var rad = (7 + (d.size / 100) * 9) * (0.6 + ap * 0.4) * (isHover ? 1.18 : 1) * S.zoom;
      var color = d.stage === 'overturned' ? '#77839a' : cfg.c;

      ctx.save();
      ctx.globalAlpha = alpha;

      var glowR = rad * (isHover || isSel ? 4.2 : 3.0);
      var gg = ctx.createRadialGradient(s.x, s.y, rad * .6, s.x, s.y, glowR);
      gg.addColorStop(0, hexA(color, d.stage === 'evidence' ? .38 : .20));
      gg.addColorStop(.45, hexA(color, .10));
      gg.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(s.x, s.y, glowR, 0, 6.2832); ctx.fill();

      if (d.trend === 'up' && d.stage !== 'overturned' && !dimmed) {
        var pp = ((t * 0.00013 + s.phase * 0.11) % 1);
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad + pp * 26, 0, 6.2832);
        ctx.strokeStyle = hexA(color, (1 - pp) * .18);
        ctx.lineWidth = 1; ctx.stroke();
      }

      if (d.stage === 'evidence') {
        var body = ctx.createRadialGradient(s.x - rad * .35, s.y - rad * .4, rad * .1, s.x, s.y, rad);
        body.addColorStop(0, 'rgba(255,255,255,.95)');
        body.addColorStop(.35, hexA(color, .95));
        body.addColorStop(1, hexA(color, .55));
        ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, 6.2832);
        ctx.fillStyle = body; ctx.fill();
        ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, 6.2832);
        ctx.strokeStyle = hexA(color, .8); ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.arc(s.x, s.y, rad * .62, -1.2, 1.6);
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.stroke();
      } else if (d.stage === 'hypothesis') {
        ctx.beginPath(); ctx.arc(s.x, s.y, rad * .82, 0, 6.2832);
        ctx.fillStyle = hexA(color, .07); ctx.fill();
        ctx.setLineDash([2.5, 3.5]);
        ctx.strokeStyle = hexA(color, .75); ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(s.x, s.y, 1.4, 0, 6.2832);
        ctx.fillStyle = hexA(color, .6); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(s.x, s.y, rad * .8, 0, 6.2832);
        ctx.fillStyle = 'rgba(30,38,52,.7)'; ctx.fill();
        ctx.setLineDash([2, 4]);
        ctx.strokeStyle = 'rgba(150,165,190,.45)'; ctx.lineWidth = 1;
        ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(s.x - rad * .55, s.y - rad * .55); ctx.lineTo(s.x + rad * .55, s.y + rad * .55);
        ctx.moveTo(s.x + rad * .55, s.y - rad * .55); ctx.lineTo(s.x - rad * .55, s.y + rad * .55);
        ctx.strokeStyle = 'rgba(226,112,94,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      }

      if (isSel || isHover) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad + 7 + Math.sin(t * 0.004) * 1.4, 0, 6.2832);
        ctx.strokeStyle = hexA(color, isSel ? .85 : .5);
        ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.restore();

      if (show || isHover) {
        labels.push({ s: s, rad: rad, hot: isHover || isSel, ev: d.stage === 'evidence' });
      }
    });

    AX_ORDER.forEach(function (ax) {
      var cfg = AX[ax];
      var on = S.axis === 'all' || S.axis === ax;
      var lx = S.cx + Math.cos(cfg.a) * S.rx * 1.10;
      var ly = S.cy + Math.sin(cfg.a) * S.ry * 1.15;
      var cnt = (S.byAxis[ax] || []).length;
      var txt = cfg.name, num = ('0' + cnt).slice(-2);
      ctx.save();
      ctx.font = '600 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      var tw = ctx.measureText(txt).width;
      var bw = tw + 46, bh = 24;
      var bx = Math.max(S.sx + 8, Math.min(S.sx + S.sw - bw - 8, lx - bw / 2));
      var minY = S.sh < 500 ? 50 : 8;
      var by = Math.max(S.sy + minY, Math.min(S.sy + S.sh - bh - 8, ly - bh / 2));
      ctx.globalAlpha = on ? 1 : .45;
      rr(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = 'rgba(16,11,24,.86)';
      ctx.fill();
      ctx.strokeStyle = hexA(cfg.c, on ? .42 : .16);
      ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(bx + 11, by + 12, 2.6, 0, 6.2832);
      ctx.fillStyle = cfg.c; ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = on ? '#F7E4C3' : 'rgba(185,174,201,.7)';
      ctx.fillText(txt, bx + 19, by + 12.5);
      ctx.fillStyle = on ? hexA(cfg.c, .9) : 'rgba(150,165,190,.5)';
      ctx.font = '500 9.5px Inter,sans-serif';
      ctx.fillText(num, bx + bw - 15, by + 12.5);
      ctx.restore();
    });

    labels.sort(function (a, b) { return (b.hot ? 1 : 0) - (a.hot ? 1 : 0) || (a.s.y - b.s.y); });
    var taken = [];
    var FONT = '500 12.5px "PingFang SC","Microsoft YaHei",sans-serif';
    labels.forEach(function (L) {
      var s = L.s;
      if (!L.hot && S.view !== 'field') return;
      if (!L.hot && !L.ev && S.q === '') return;
      if (S.w < 640 && !L.hot) return;
      ctx.save();
      ctx.font = L.hot ? '600 13px "PingFang SC","Microsoft YaHei",sans-serif' : FONT;
      var tw = ctx.measureText(s.d.name).width;
      ctx.restore();
      var cands = [
        { x: s.x + L.rad + 9, y: s.y + 4, al: 'left' },
        { x: s.x - L.rad - 9, y: s.y + 4, al: 'right' },
        { x: s.x + L.rad + 9, y: s.y - 12, al: 'left' },
        { x: s.x - L.rad - 9, y: s.y - 12, al: 'right' },
        { x: s.x + 4, y: s.y + L.rad + 15, al: 'left' },
        { x: s.x + L.rad + 9, y: s.y + 18, al: 'left' }
      ];
      var pick = null;
      for (var ci = 0; ci < cands.length; ci++) {
        var c = cands[ci];
        var bx2 = c.al === 'left' ? c.x : c.x - tw;
        if (bx2 < 6 || bx2 + tw > S.w - 6) continue;
        var box = { x: bx2 - 2, y: c.y - 10, w: tw + 4, h: 14 };
        var hit = taken.some(function (o) {
          return !(box.x > o.x + o.w || box.x + box.w < o.x || box.y > o.y + o.h || box.y + box.h < o.y);
        });
        if (!hit) { pick = { c: c, box: box }; break; }
      }
      if (!pick) { if (!L.hot) return; pick = { c: cands[0], box: null }; }
      if (pick.box) taken.push(pick.box);
      ctx.save();
      ctx.font = L.hot ? '600 13px "PingFang SC","Microsoft YaHei",sans-serif' : FONT;
      ctx.textAlign = pick.c.al;
      ctx.fillStyle = L.hot ? '#FFF6E3' : 'rgba(233,220,200,' + (L.ev ? .90 : .55) + ')';
      ctx.fillText(s.d.name, pick.c.x, pick.c.y);
      ctx.restore();
    });

    ctx.restore();
    if (!still) S.raf = requestAnimationFrame(draw);
  }

  /* ---------------- shell ---------------- */
  function shell(root) {
    var oldP = document.querySelector('.p05portal');
    if (oldP) oldP.remove();
    root.innerHTML = '';
    var wrap = el('div', 'op05');
    var d = S.data;

    var canvas = el('canvas', 'sky');

    var deck = el('div', 'deck');
    var hd = el('header', 'hd');
    hd.innerHTML =
      '<div class="brand"><div>' +
        '<div class="crumb">05 / HUMAN NEED</div>' +
        '<h1>人类需求与机会场</h1>' +
        '<p class="sub"><b>现实检验机</b> · 04 产生思想，这里让思想碰壁 · 无原话者，只能是灰点</p>' +
        '<div class="mstamp">' + esc(d.date || '') + ' · ' + (d.corpus.unique || 0) + ' 条独立信号</div>' +
      '</div></div>' +
      '<div class="inst">' +
        kpi('total', d.needs.length, '条需求') +
        kpi('structural', d.kpi.structural, '结构性变化') +
        kpi('reactivated', d.kpi.reactivated, '旧思想激活') +
        kpi('overturned', d.kpi.overturned, '被推翻', 'warn') +
        kpi('to_interview', d.kpi.to_interview, '值得访谈', 'ok') +
      '</div>' +
      '<div class="acts">' +
        '<input class="search" id="op05Search" placeholder="搜索需求 / 原话 / 人群" autocomplete="off">' +
        iconBtn('search', '搜索 /') +
        iconBtn('compare', '对比') +
        iconBtn('blind', '盲区') +
        iconBtn('mech', '机制') +
        iconBtn('export', '导出') +
        '<button class="cta" id="op05Refresh"><i></i>更新灵感</button>' +
      '</div>';

    var status = el('div', 'status');
    var stamp = String(d.generated_at || '').slice(5, 16).replace('T', ' ');
    status.innerHTML = '<span class="st-date">' + esc(d.date || '') + '</span>' +
      '<span class="st-note">' + (d.corpus.unique || 0) + ' 条独立信号 · 六步工序 · 快照 ' + esc(stamp) + '</span>';
    status.insertBefore(hd.querySelector('.inst'), status.querySelector('.st-note'));

    var rail = el('aside', 'rail panel');
    var evCount = d.needs.filter(function (n) { return n.stage === 'evidence'; }).length;
    var hyCount = d.needs.filter(function (n) { return n.stage === 'hypothesis'; }).length;
    var ovCount = d.needs.filter(function (n) { return n.stage === 'overturned'; }).length;
    function pct(v) { return Math.max(2, Math.round((v || 0) / Math.max(1, d.corpus.raw || 1) * 100)); }
    var axHtml = '<div class="ph"><span>观察轴</span><em>按人类处境</em></div><div class="axes">';
    axHtml += '<button class="ax on" data-ax="all"><i style="background:#8fa6c4"></i><b>全部处境</b><em>' + d.needs.length + '</em></button>';
    AX_ORDER.forEach(function (k) {
      var cnt = d.needs.filter(function (n) { return n.axis === k; }).length;
      axHtml += '<button class="ax" data-ax="' + k + '"><span class="meter" style="width:' + Math.round(cnt / Math.max(1, d.needs.length) * 100) + '%;background:' + AX[k].c + '"></span>' +
        '<i style="background:' + AX[k].c + ';color:' + AX[k].c + '"></i><b>' + AX[k].name + '</b><em>' + cnt + '</em></button>';
    });
    axHtml += '</div><div class="layers"><div class="lab">图层</div><div class="chips">' +
      '<button class="chip on" data-st="all"><i style="background:#8fa6c4"></i>全部</button>' +
      '<button class="chip" data-st="evidence"><i style="background:#5eead4"></i>有原话</button>' +
      '<button class="chip" data-st="hypothesis"><i style="background:#8b9bb4"></i>假设</button>' +
      '<button class="chip" data-st="overturned"><i style="background:#e2705e"></i>已推翻</button>' +
      '</div></div>' +
      '<div class="cmod"><div class="lab">语料构成 · ' + (d.corpus.raw || 0) + ' 条</div>' +
        '<div class="cbar">' +
          '<i style="width:' + pct(d.corpus.review) + '%;background:#6fa8dc"></i>' +
          '<i style="width:' + pct(d.corpus.comment) + '%;background:#8fb6a8"></i>' +
          '<i style="width:' + pct(d.corpus.question) + '%;background:#a78bfa"></i>' +
          '<i style="width:' + pct(d.corpus.issue) + '%;background:#e0a35e"></i>' +
        '</div>' +
        '<div class="crows">' +
          '<span><i style="background:#6fa8dc"></i>应用评论 ' + (d.corpus.review || 0) + '</span>' +
          '<span><i style="background:#8fb6a8"></i>社区讨论 ' + (d.corpus.comment || 0) + '</span>' +
          '<span><i style="background:#a78bfa"></i>问答 ' + (d.corpus.question || 0) + '</span>' +
          '<span><i style="background:#e0a35e"></i>代码缺陷 ' + (d.corpus.issue || 0) + '</span>' +
        '</div>' +
        '<div class="cnote">去重后 ' + (d.corpus.unique || 0) + ' 条 · 只有 ' + d.needs.filter(function (n) { return n.stage === 'evidence'; }).length + ' 条够格点亮</div></div>' +
      '<div class="vmod"><div class="lab">今日判定</div>' +
        '<div class="vbar"><i style="width:' + Math.round(evCount / d.needs.length * 100) + '%;background:#5eead4"></i><i style="width:' + Math.round(hyCount / d.needs.length * 100) + '%;background:#8b9bb4"></i><i style="width:' + Math.round(ovCount / d.needs.length * 100) + '%;background:#e2705e"></i></div>' +
        '<div class="vleg"><span><b>' + evCount + '</b> 可访谈</span><span><b>' + hyCount + '</b> 等反方</span><span><b>' + ovCount + '</b> 回传 04</span></div>' +
      '</div>' +
      '<div class="top3"><div class="lab">最强信号 · Top 3</div>' +
        d.needs.slice().sort(function (a, b) { return b.size - a.size; }).slice(0, 3).map(function (n, i) {
          return '<div class="t3r" data-open="' + n.id + '"><b>0' + (i + 1) + '</b><span>' + esc(n.name) + '</span><em>' + n.size + '</em></div>';
        }).join('') +
      '</div>';
    rail.innerHTML = axHtml;

    var stage = el('section', 'stage');
    stage.innerHTML =
      '<div class="hud"><div class="views" id="op05Views">' +
        '<button data-v="field" class="on">引力场</button>' +
        '<button data-v="list">列表</button>' +
        '<button data-v="matrix">矩阵</button>' +
      '</div><span class="hint">滚轮缩放 · 拖拽平移 · 双击复位</span></div>' +
      '<div class="pipebar" id="op05Pipe">' + (d.pipeline || []).map(function (p, i) {
        var short = { collect: (d.corpus.raw || 0) + ' 条', clean: (d.corpus.unique || 0) + ' 条', axis: '14 簇', motive: '3 组', counter: '40 条', value: d.needs.filter(function (n) { return n.stage === 'evidence'; }).length + ' / ' + d.needs.length };
        return '<button data-mech="1" title="' + esc(p.in + ' → ' + p.out) + '"><b>0' + (i + 1) + '</b><span>' + esc(p.n) + '</span><em>' + (short[p.id] || '') + '</em></button>';
      }).join('') + '</div>' +
      '<div class="count" id="op05Count"></div>' +
      '<div class="legend"><span><i style="background:#5eead4"></i>有原话</span><span><i style="background:#8b9bb4"></i>假设</span><span><i style="background:#e2705e"></i>已推翻</span><span><span class="ln"></span>与旧认知相关</span></div>' +
      '<div class="zoom"><button data-z="out">−</button><button data-z="in">+</button><button data-z="reset">◎</button><span id="op05Zoom">100%</span></div>' +
      '<div class="alt" id="op05Alt"><div class="ah" id="op05AltH"><span>列表</span><em></em></div><div class="ab" id="op05AltB"></div></div>' +
      '<div class="tray" id="op05Tray"><span class="tl">对比</span><div class="tc" id="op05Tc"></div><button class="go" id="op05Go" disabled>并排看</button></div>' +
      '<div class="hcard" id="op05Hover"><div class="hc1"><i></i><span></span></div><div class="hc2"></div><div class="hc3"></div><div class="hc4"></div></div>';
    stage.insertBefore(canvas, stage.firstChild);

    var right = el('aside', 'right panel');
    var rHtml = '<div class="ph"><span>盲区 · 反问</span><em>你相信的东西</em></div><div class="blind">';
    (d.blind || []).forEach(function (b) {
      rHtml += '<div class="bl" data-ax="' + b.axis + '">' +
        '<div class="bel">你相信 <s>' + esc(String(b.against).replace(/^你相信/, '')) + '</s></div>' +
        '<div class="bq">' + esc(b.question) + '</div>' +
        '<div class="bw">' + esc(b.why) + '</div></div>';
    });
    rHtml += '</div><div class="scope">只回答：需求是否真实、谁在说、谁掏钱、什么条件下被推翻。不做产品开发与商业计划。</div>';
    right.innerHTML = rHtml;

    var strip = el('footer', 'strip');
    d.needs.filter(function (n) { return n.stage === 'evidence'; }).forEach(function (n) {
      var q = (n.evidence && n.evidence[0] && n.evidence[0].q) || '';
      var qs = cleanQ(q);
      strip.innerHTML += '<div class="card" data-open="' + n.id + '" style="--ac:' + AX[n.axis].c + '">' +
        '<div class="arw">↗</div>' +
        '<div class="c1"><i style="background:' + AX[n.axis].c + '"></i>' + esc(n.name) + '</div>' +
        '<div class="c2">“' + esc(qs) + '”</div>' +
        '<div class="c3"><em class="kid">' + esc(n.id) + '</em><b>' + n.indep + '</b> 个独立来源<span>·</span>置信 ' + esc(n.confidence) + '<span>·</span>' + AX[n.axis].name + '</div></div>';
    });

    deck.appendChild(hd); deck.appendChild(status); deck.appendChild(rail); deck.appendChild(stage); deck.appendChild(right); deck.appendChild(strip);
    wrap.appendChild(deck);

    var scrim = el('div', 'scrim');
    var drawer = el('div', 'drawer');
    drawer.innerHTML =
      '<div class="dhead"><div class="id" id="op05Did">NEED-00</div>' +
        '<h2 id="op05Dtitle">—</h2><div class="who" id="op05Dwho"></div><div class="tags" id="op05Tags"></div>' +
        '<button class="x" id="op05X">✕</button></div>' +
      '<div class="dbody" id="op05Body"></div>' +
      '<div class="dfoot"><button class="btn05 primary" id="op05Interview">生成访谈提纲</button>' +
        '<button class="btn05" id="op05CmpAdd">加入对比</button><span class="note">只生提纲，不生商业计划</span></div>';

    var sheets = el('div', '');
    sheets.innerHTML =
      '<div class="sheet" id="op05Sheet"><div class="bg"></div><div class="card05" id="op05SheetCard"></div></div>' +
      '<div class="dlg" id="op05Dlg"><div class="bg"></div><div class="dc">' +
        '<h3>更新灵感</h3><p>输入口令，拉取已构建的最新快照。口令只做本地校验，不会上传。</p>' +
        '<input id="op05Pw" type="password" placeholder="输入口令" autocomplete="off">' +
        '<div class="msg" id="op05Msg"></div>' +
        '<div class="ft"><button class="btn05" id="op05Cancel">取消</button><button class="btn05 primary" id="op05Ok">拉取快照</button></div>' +
      '</div></div>' +
      '<div class="toast" id="op05Toast"></div>';
    var portal = el('div', 'op05 p05portal');
    portal.appendChild(scrim); portal.appendChild(drawer); portal.appendChild(sheets);
    document.body.appendChild(portal);
    S.portal = portal;
    root.appendChild(wrap);

    S.root = wrap; S.mountRoot = root;
    S.stageEl = stage;
    S.canvas = canvas;
    S.ctx = canvas.getContext('2d');
    S.drawer = drawer; S.scrimEl = scrim;
    S.tray = wrap.querySelector('#op05Tray');
    S.tc = wrap.querySelector('#op05Tc');
    S.hoverEl = wrap.querySelector('#op05Hover');
    S.toastEl = Q('#op05Toast');
    S.dlg = Q('#op05Dlg');
    S.sheet = Q('#op05Sheet');
    S.sheetCard = Q('#op05SheetCard');

    bind();
    resize();
    observeResize();
    S.t0 = performance.now();
    S.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    computeLayout();
    renderAlt();
    renderTray();
    updateCount();
    updateZoom();
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(draw);
  }

  function kpi(k, v, label, cls) {
    return '<button class="k ' + (cls || '') + '" data-k="' + k + '"><b>' + v + '</b><span>' + label + '</span></button>';
  }
  function iconBtn(kind, title) {
    var p = {
      search: '<circle cx="6.5" cy="6.5" r="4.2"/><path d="M10 10l3 3"/>',
      compare: '<path d="M4 4v9M10 3v9"/><path d="M2 13h4M8 13h4"/>',
      blind: '<path d="M1 7s2.4-4 6-4 6 4 6 4-2.4 4-6 4-6-4-6-4z"/><circle cx="7" cy="7" r="1.6"/>',
      mech: '<circle cx="7" cy="7" r="2"/><path d="M7 1v2M7 11v2M1 7h2M11 7h2M3 3l1.4 1.4M9.6 9.6L11 11M11 3L9.6 4.4M4.4 9.6L3 11"/>',
      export: '<path d="M7 1v8M4 6l3 3 3-3"/><path d="M2 11v2h10v-2"/>'
    };
    var label = { search: '搜索', compare: '对比', blind: '盲区', mech: '机制', export: '导出' };
    return '<button class="ic" data-act="' + kind + '" title="' + title + '"><svg viewBox="0 0 14 14">' + p[kind] + '</svg><span>' + (label[kind] || '') + '</span></button>';
  }

  /* ---------------- bind ---------------- */
  function bind() {
    var onClick = function (e) {
      var ax = e.target.closest('.ax');
      if (ax) { setAxis(ax.getAttribute('data-ax')); return; }

      var chip = e.target.closest('.chip');
      if (chip) { setStage(chip.getAttribute('data-st')); return; }

      var kp = e.target.closest('.k');
      if (kp) { onKpi(kp.getAttribute('data-k')); return; }

      var v = e.target.closest('#op05Views button');
      if (v) { setView(v.getAttribute('data-v')); return; }

      var open = e.target.closest('[data-open]');
      if (open) {
        if (S.compareMode) { toggleCompare(open.getAttribute('data-open')); return; }
        openNeed(open.getAttribute('data-open')); return;
      }

      var act = e.target.closest('[data-act]');
      if (act) { doAct(act.getAttribute('data-act')); return; }

      var z = e.target.closest('[data-z]');
      if (z) { zoomBy(z.getAttribute('data-z')); return; }

      var bl = e.target.closest('.bl');
      if (bl) { setAxis(bl.getAttribute('data-ax')); toast('已聚焦「' + AX[bl.getAttribute('data-ax')].name + '」'); return; }

      if (e.target.id === 'op05X' || e.target.classList.contains('scrim')) { closeDrawer(); return; }
      if (e.target.id === 'op05Refresh') { openDlg(); return; }
      if (e.target.id === 'op05Cancel') { S.dlg.classList.remove('on'); S.scrimEl.classList.remove('on'); return; }
      if (e.target.id === 'op05Ok') { tryPw(); return; }
      if (e.target.id === 'op05Interview') { genOutline(); return; }
      if (e.target.id === 'op05Copy') { copyOutline(); return; }
      if (e.target.id === 'op05CmpAdd') { if (S.currentNeed) { toggleCompare(S.currentNeed.id, true); toast('已加入对比托盘'); setTimeout(closeDrawer, 260); } return; }
      if (e.target.id === 'op05Go') { openCompare(); return; }
      if (e.target.closest && e.target.closest('#op05Pipe')) { openMechSheet(); return; }
      if (e.target.classList.contains('bg')) { closeSheet(); return; }
      if (e.target.id === 'op05SheetX') { closeSheet(); return; }
      if (e.target.closest('#op05Tc')) {
        var it = e.target.closest('.titem');
        if (it) { openNeed(it.getAttribute('data-id')); }
        return;
      }
    };
    S.root.addEventListener('click', onClick);
    if (S.portal) S.portal.addEventListener('click', onClick);

    var search = Q('#op05Search');
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        if (e.key === 'Escape') { search.value = ''; S.q = ''; updateCount(); if (S.view !== 'field') renderAlt(); }
        search.classList.remove('on'); search.blur();
      }
    });
    search.addEventListener('input', function () {
      S.q = search.value.trim();
      updateCount();
      if (S.view !== 'field') renderAlt();
    });

    S.canvas.addEventListener('mousemove', function (e) {
      if (S.view !== 'field') { S.hover = null; S.hoverEl.classList.remove('on'); return; }
      var r = S.canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var best = null, bd = 1e9;
      S.stars.forEach(function (s) {
        if (!visible(s.d)) return;
        var dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
        var hit = Math.max(15, 8 + s.d.size / 10);
        if (d2 < hit * hit && d2 < bd) { bd = d2; best = s; }
      });
      S.hover = best;
      S.canvas.style.cursor = best ? 'pointer' : (S._pan ? 'grabbing' : 'crosshair');
      showHover(best, e);
    });
    S.canvas.addEventListener('mouseleave', function () {
      S.hover = null;
      S.hoverEl.classList.remove('on');
    });
    S.canvas.addEventListener('click', function () {
      if (S._moved) { S._moved = false; return; }
      if (!S.hover) return;
      if (S.compareMode) toggleCompare(S.hover.d.id);
      else openNeed(S.hover.d.id);
    });

    S.canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var k = e.deltaY > 0 ? 0.92 : 1.08;
      S.zoom = Math.max(0.7, Math.min(2.4, S.zoom * k));
      updateZoom();
    }, { passive: false });

    var drag = null;
    S.canvas.addEventListener('mousedown', function (e) {
      drag = { x: e.clientX, y: e.clientY, px: S.panx, py: S.pany };
      S._moved = false;
    });
    window.addEventListener('mousemove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { S._moved = true; S._pan = true; S.canvas.style.cursor = 'grabbing'; }
      S.panx = drag.px + dx; S.pany = drag.py + dy;
    });
    window.addEventListener('mouseup', function () {
      if (!drag) return;
      drag = null; S._pan = false;
      S.canvas.style.cursor = 'crosshair';
    });
    S.canvas.addEventListener('dblclick', function () { S.zoom = 1; S.panx = 0; S.pany = 0; updateZoom(); });

    window.addEventListener('keydown', onKey);
    S.dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') tryPw();
      if (e.key === 'Escape') S.dlg.classList.remove('on');
    });
  }

  function onKey(e) {
    if (!S.root || !document.body.contains(S.root)) { window.removeEventListener('keydown', onKey); return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.key === 'Escape') {
      var sq = Q('#op05Search');
      if (sq && sq.classList.contains('on')) {
        sq.classList.remove('on'); sq.value = ''; S.q = '';
        updateCount(); if (S.view !== 'field') renderAlt();
      }
      closeDrawer(); closeSheet(); S.dlg.classList.remove('on');
    }
    if (e.key === '/') { e.preventDefault(); openSearch(); }
    if (e.key >= '1' && e.key <= '5') setAxis(AX_ORDER[+e.key - 1]);
    if (e.key === '0') setAxis('all');
    if (e.key.toLowerCase() === 'v') setView(S.view === 'field' ? 'list' : S.view === 'list' ? 'matrix' : 'field');
  }

  function openSearch() {
    var s = Q('#op05Search');
    s.classList.add('on'); s.focus(); s.select();
  }

  function updateZoom() {
    var z = Q('#op05Zoom');
    if (z) z.textContent = Math.round(S.zoom * 100) + '%';
  }
  function zoomBy(k) {
    if (k === 'reset') { S.zoom = 1; S.panx = 0; S.pany = 0; }
    else S.zoom = Math.max(0.7, Math.min(2.4, S.zoom * (k === 'in' ? 1.14 : 0.88)));
    updateZoom();
  }

  function setAxis(ax) {
    S.axis = ax;
    S.root.querySelectorAll('.ax').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-ax') === ax);
    });
    updateCount();
    if (S.view !== 'field') renderAlt();
    var cnt = S.data.needs.filter(visible).length;
    toast((ax === 'all' ? '全部处境' : '聚焦「' + AX[ax].name + '」') + ' · ' + cnt + ' 条');
  }
  function setStage(st) {
    S.stage = st;
    S.root.querySelectorAll('.chip').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-st') === st);
    });
    updateCount();
    if (S.view !== 'field') renderAlt();
    toast('图层：' + ({ all: '全部', evidence: '有原话', hypothesis: '假设', overturned: '已推翻' })[st]);
  }
  function setView(v) {
    S.view = v;
    S.root.querySelectorAll('#op05Views button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-v') === v);
    });
    var alt = Q('#op05Alt');
    alt.classList.toggle('on', v !== 'field');
    renderAlt();
    if (v === 'field') { computeLayout(); kickDraw(); }
    toast(v === 'field' ? '引力场视图' : v === 'list' ? '列表视图 · 按证据强度排序' : '矩阵视图');
  }

  function onKpi(k) {
    if (k === 'overturned') { setStage('overturned'); setView('list'); return; }
    if (k === 'to_interview') { setStage('evidence'); setView('list'); return; }
    if (k === 'structural') {
      var ups = S.data.needs.filter(function (n) { return n.trend === 'up'; });
      setView('list'); toast('结构性变化：' + ups.length + ' 条在近 10 天持续冒出');
      return;
    }
    if (k === 'reactivated') {
      toast('被激活的旧思想：有组织的无意识 / 一屏一核心 / 本地优先 · 见详情「与已有连接」');
      return;
    }
    setAxis('all'); setStage('all'); setView('field');
  }

  function updateCount() {
    var c = Q('#op05Count');
    if (!c) return;
    var n = S.data.needs.filter(visible).length;
    c.innerHTML = '当前 <b>' + n + '</b> 条需求';
  }

  /* ---------------- hover card ---------------- */
  function showHover(s, e) {
    if (!s || !S.hoverEl) { if (S.hoverEl) S.hoverEl.classList.remove('on'); return; }
    var d = s.d, cfg = AX[d.axis] || { name: '—', c: '#8fa6c4' };
    var q = cleanQ((d.evidence && d.evidence[0] && d.evidence[0].q) || (d.stage === 'hypothesis' ? '假设态：暂无原话，等待证伪。' : ''));
    var h = S.hoverEl;
    h.querySelector('.hc1').innerHTML = '<i style="background:' + cfg.c + '"></i><span>' + cfg.name + ' · ' + STAGE_TEXT[d.stage] + '</span>';
    h.querySelector('.hc2').textContent = d.name;
    h.querySelector('.hc3').textContent = q;
    h.querySelector('.hc4').innerHTML = '<span>' + (d.indep || 0) + ' 独立来源 · 置信 ' + esc(d.confidence || '—') + '</span><b>' + (S.compareMode ? '点击加入对比' : '点击看证据链 →') + '</b>';
    h.classList.add('on');
    var r = S.stageEl.getBoundingClientRect();
    var x = e.clientX - r.left + 14, y = e.clientY - r.top + 10;
    var hw = 236;
    if (x + hw > S.sw - 8) x = e.clientX - r.left - hw - 14;
    if (y + 150 > S.sh - 8) y = e.clientY - r.top - 150;
    h.style.left = Math.max(6, x) + 'px';
    h.style.top = Math.max(6, y) + 'px';
  }

  /* ---------------- alt views ---------------- */
  function renderAlt() {
    var alt = Q('#op05Alt');
    if (!alt || S.view === 'field') return;
    var H = Q('#op05AltH');
    var B = Q('#op05AltB');
    var list = S.data.needs.filter(visible).slice().sort(function (a, b) { return b.size - a.size; });

    if (S.view === 'list') {
      H.innerHTML = '<span>列表 · 按证据强度排序</span><em>' + list.length + ' 条 · 点击看证据链</em>';
      var h = '<div class="row head"><span class="rk">#</span><span class="nm">需求</span><span class="cl">处境</span><span class="num">独立源</span><span class="num">强度</span><span class="st">状态</span></div>';
      list.forEach(function (n, i) {
        var cfg = AX[n.axis];
        h += '<div class="row" data-open="' + n.id + '">' +
          '<span class="rk">' + ('0' + (i + 1)).slice(-2) + '</span>' +
          '<span class="nm"><i style="background:' + cfg.c + '"></i><span>' + esc(n.name) + '</span></span>' +
          '<span class="cl">' + cfg.name + '</span>' +
          '<span class="num">' + n.indep + ' 源</span>' +
          '<span class="num">' + n.size + '</span>' +
          '<span class="st ' + (n.stage === 'evidence' ? 'ev' : n.stage === 'hypothesis' ? 'hy' : 'ov') + '">' + STAGE_TEXT[n.stage] + '</span>' +
        '</div>';
      });
      if (!list.length) h += '<div class="void">没有匹配的需求。清掉搜索或切回全部处境。</div>';
      h += '<div class="afoot"><span>强度 = 独立来源 × 原话具体度 × 反方存活</span><b>' + list.length + ' / ' + S.data.needs.length + '</b></div>';
      B.innerHTML = h;
      return;
    }

    H.innerHTML = '<span>矩阵 · 处境 × 证据</span><em>点卡片筛选</em>';
    var h2 = '<div class="mtx"><div class="m5">';
    AX_ORDER.forEach(function (ax) {
      var arr = S.data.needs.filter(function (n) { return n.axis === ax; }).sort(function (a, b) { return b.size - a.size; });
      var ev = arr.filter(function (n) { return n.stage === 'evidence'; }).length;
      var bars = '';
      for (var i = 0; i < 10; i++) {
        var st = arr[i] ? arr[i].stage : '';
        bars += '<u class="' + (st === 'evidence' ? 'on' : st === 'hypothesis' ? 'hy' : st === 'overturned' ? 'ov' : '') + '"></u>';
      }
      h2 += '<div class="mx ax" data-ax="' + ax + '">' +
        '<div class="mt"><i style="background:' + AX[ax].c + '"></i>' + AX[ax].name + '<span class="cnt">' + arr.length + '</span></div>' +
        '<div class="mn" style="color:' + AX[ax].c + '">' + ev + '<span> / ' + arr.length + ' 有原话</span></div>' +
        '<div class="bars">' + bars + '</div>' +
        '<div class="mxnames">' + (arr.length ? arr.slice(0, 3).map(function (n) { return esc(n.name); }).join(' · ') : '暂未成条') + '</div>' +
        '<div class="md">' + (arr.length ? Math.round(ev / arr.length * 100) : 0) + '% 有原话支撑</div></div>';
    });
    h2 += '</div><div class="m3">';
    ['evidence', 'hypothesis', 'overturned'].forEach(function (st) {
      var arr = S.data.needs.filter(function (n) { return n.stage === st; }).sort(function (a, b) { return b.size - a.size; });
      var c = st === 'evidence' ? '#5eead4' : st === 'hypothesis' ? '#8b9bb4' : '#e2705e';
      h2 += '<div class="mx stg" data-st="' + st + '">' +
        '<div class="mt"><i style="background:' + c + '"></i>' + STAGE_TEXT[st] + '</div>' +
        '<div class="mn">' + arr.length + '</div>' +
        '<div class="md">' + (st === 'evidence' ? '可进入访谈' : st === 'hypothesis' ? '等反方与证伪' : '已回传 04 重判') + '</div>' +
        '<div class="mxnames">' + (arr.slice(0, 4).map(function (n) { return esc(n.name); }).join(' · ') || '—') + '</div></div>';
    });
    h2 += '</div></div>';
    B.innerHTML = h2;
  }

  /* ---------------- compare ---------------- */
  function toggleCompare(id, keepDrawer) {
    var i = S.compare.indexOf(id);
    if (i >= 0) S.compare.splice(i, 1);
    else {
      if (S.compare.length >= 3) { toast('最多并排 3 条'); return; }
      S.compare.push(id);
    }
    S.compareMode = S.compare.length > 0;
    renderTray();
    if (keepDrawer) toast(i >= 0 ? '已移出对比' : '已加入对比 · 再选 1 条可并排');
  }
  function renderTray() {
    if (!S.tray) return;
    S.tray.classList.toggle('on', S.compare.length > 0);
    S.tc.innerHTML = S.compare.map(function (id) {
      var n = S.data.needs.filter(function (x) { return x.id === id; })[0];
      if (!n) return '';
      return '<span class="titem" data-id="' + id + '"><i style="display:inline-block;width:5px;height:5px;border-radius:50%;background:' + AX[n.axis].c + '"></i><b>' + esc(n.name) + '</b><s>×</s></span>';
    }).join('');
    var go = Q('#op05Go');
    if (go) go.disabled = S.compare.length < 2;
  }
  function openCompare() {
    if (S.compare.length < 2) return;
    var ns = S.compare.map(function (id) { return S.data.needs.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    var rows = [
      ['处境', function (n) { return AX[n.axis].name; }],
      ['状态', function (n) { return STAGE_TEXT[n.stage]; }],
      ['独立来源', function (n) { return (n.indep || 0) + ' 个'; }],
      ['置信', function (n) { return n.confidence || '—'; }],
      ['原话', function (n) { return cleanQ(n.evidence && n.evidence[0] ? n.evidence[0].q : '—'); }],
      ['谁掏钱', function (n) { return n.pay ? n.pay.who : '—'; }],
      ['首要反方', function (n) { return (n.counter && n.counter[0]) || '—'; }],
      ['淘汰条件', function (n) { return n.kill || '—'; }]
    ];
    var h = '<button class="x" id="op05SheetX">✕</button><h3>并排看 · ' + ns.length + ' 条需求</h3>' +
      '<div class="sd">同一组问题问三条需求。若它们给出同一个答案，说明你抓到的是同一个需求，不是三个机会。</div>';
    h += '<div class="cmp05" style="grid-template-columns:110px repeat(' + ns.length + ',minmax(0,1fr))"><div class="h"></div>' + ns.map(function (n) { return '<div class="h">' + esc(n.name) + '</div>'; }).join('');
    rows.forEach(function (r) {
      h += '<div class="lbl">' + r[0] + '</div>' + ns.map(function (n) { return '<div class="val">' + esc(r[1](n)) + '</div>'; }).join('');
    });
    h += '</div>';
    S.sheetCard.innerHTML = h;
    S.sheet.classList.add('on');
  }

  /* ---------------- sheets ---------------- */
  function doAct(kind) {
    if (kind === 'search') { openSearch(); return; }
    if (kind === 'compare') {
      S.compareMode = !S.compareMode;
      toast(S.compareMode ? '对比模式：点星加入，最多 3 条' : '已退出对比模式');
      return;
    }
    if (kind === 'blind') { openBlindSheet(); return; }
    if (kind === 'mech') { openMechSheet(); return; }
    if (kind === 'export') { exportJson(); return; }
  }

  function openMechSheet() {
    var h = '<button class="x" id="op05SheetX">✕</button><h3>智能体工序 · 六步</h3>' +
      '<div class="sd">这不是陪审团。每一步都吐结构化字段，写回需求卡，能被人复核；任何一步失败，下游不许装作看见了。</div><div class="pipe05">';
    S.data.pipeline.forEach(function (n, i) {
      h += '<div class="pn ' + (n.id === 'counter' ? 'hot' : '') + '">' +
        '<div class="n"><u>0' + (i + 1) + '</u><b>' + esc(n.n) + '</b></div>' +
        '<div class="io"><div class="pin"><s>入</s>' + esc(n.in) + '</div>' +
          '<div class="pout"><s>出</s><b>' + esc(n.out) + '</b></div></div>' +
        '<div class="meta">' + esc(n.meta || '') + '</div></div>';
    });
    h += '</div>';
    S.sheetCard.innerHTML = h;
    S.sheet.classList.add('on');
  }

  function openBlindSheet() {
    var h = '<button class="x" id="op05SheetX">✕</button><h3>盲区 · 反问题</h3>' +
      '<div class="sd">拿你相信的东西，生成对立假设。不是劝你放弃，是告诉你它会在哪里失效。</div>';
    (S.data.blind || []).forEach(function (b) {
      h += '<div class="bl" style="margin-top:10px;cursor:default"><div class="bel">你相信 <s>' + esc(String(b.against).replace(/^你相信/, '')) + '</s></div>' +
        '<div class="bq">' + esc(b.question) + '</div><div class="bw" style="max-height:none;opacity:1;margin-top:6px">' + esc(b.why) + '</div></div>';
    });
    S.sheetCard.innerHTML = h;
    S.sheet.classList.add('on');
  }
  function closeSheet() { S.sheet.classList.remove('on'); if (!S.drawer.classList.contains('on')) S.scrimEl.classList.remove('on'); }

  function exportJson() {
    var list = S.data.needs.filter(visible);
    var out = { exported_at: new Date().toISOString(), filter: { axis: S.axis, stage: S.stage, q: S.q }, count: list.length, needs: list };
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'needs-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast('已导出 ' + list.length + ' 条需求');
  }

  /* ---------------- drawer ---------------- */
  function openNeed(id) {
    var n = S.data.needs.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    S.sel = S.idx ? S.idx[id] : null;
    var cfg = AX[n.axis] || { c: '#8fa6c4', name: '—' };
    var stageCls = n.stage === 'evidence' ? 'ev' : n.stage === 'hypothesis' ? 'hy' : 'ov';

    Q('#op05Did').textContent = n.id;
    Q('#op05Dtitle').textContent = n.name;
    Q('#op05Dwho').textContent = n.who || '';
    Q('#op05Tags').innerHTML =
      '<span class="tag"><i style="background:' + cfg.c + '"></i>' + cfg.name + '</span>' +
      '<span class="tag ' + stageCls + '">' + STAGE_TEXT[n.stage] + '</span>' +
      (n.confidence ? '<span class="tag">置信 ' + esc(n.confidence) + '</span>' : '') +
      (n.indep ? '<span class="tag">' + n.indep + ' 个独立来源</span>' : '');

    var b = Q('#op05Body');
    var h = '';
    h += '<div class="sec"><h4>原话 · 谁在说</h4>';
    if (n.evidence && n.evidence.length) {
      n.evidence.forEach(function (q) {
        h += '<div class="quote"><p>“' + esc(cleanQ(q.q)) + '”</p>' +
          '<a href="' + esc(q.url || '#') + '" target="_blank" rel="noopener">' + esc(q.src) + (q.date ? ' · ' + esc(q.date) : '') + ' ↗</a></div>';
      });
    } else {
      h += '<div class="quote"><p>暂无原话。此条为假设，不允许点亮。</p></div>';
    }
    h += '</div>';

    if (n.layer) {
      h += '<div class="sec"><h4>三层需求</h4><div class="layers05">' +
        '<div class="layer05"><div class="k">表面</div><div class="v">' + esc(n.layer.surface) + '</div></div>' +
        '<div class="layer05"><div class="k">中层</div><div class="v">' + esc(n.layer.middle) + '</div></div>' +
        '<div class="layer05 deepest"><div class="k">底层</div><div class="v">' + esc(n.layer.deep) + '</div></div>' +
        '</div></div>';
    }

    if (n.pay && n.pay.who !== '—') {
      h += '<div class="sec"><h4>付费路径</h4><dl class="kv">' +
        '<dt>谁掏钱</dt><dd>' + esc(n.pay.who) + '</dd>' +
        '<dt>预算</dt><dd>' + esc(n.pay.budget) + '</dd>' +
        '<dt>现在付给谁</dt><dd>' + esc(n.pay.current) + '</dd></dl></div>';
    }

    if (n.counter && n.counter.length) {
      h += '<div class="sec"><h4>反方质疑 · 一等公民</h4><div class="counter05"><ul>' +
        n.counter.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
        '</ul><div class="kill"><b>淘汰条件：</b>' + esc(n.kill) + '</div></div></div>';
    }

    h += '<div class="sec"><h4>与已有认知的候选连接</h4>';
    if (n.assets && n.assets.length) {
      h += '<div class="assets05">' + n.assets.map(function (a) {
        return '<a href="' + esc(a.href || '#') + '">' + esc(a.n) + ' ↗</a>';
      }).join('') + '</div>' +
        '<div style="font-size:10.5px;color:#5f728c;margin-top:8px;line-height:1.55">连接只是候选：要么旧资产有新用途，要么旧资产被这条需求证伪。</div>';
    } else if (n.stage === 'overturned') {
      h += '<div style="font-size:11.5px;color:#e0b3a9;line-height:1.6">这条旧思路已被现实修正，不连接任何资产。04 对应卡片会留下「已被现实修正」的痕迹。</div>';
    } else {
      h += '<div style="font-size:11.5px;color:#5f728c">暂无可连接的资产。</div>';
    }
    h += '</div>';

    var verdict = n.stage === 'evidence' ? '立住 · 可以接近真人' : n.stage === 'hypothesis' ? '存疑 · 等反方与访谈' : '推翻 · 已回传 04';
    h += '<div class="sec"><h4>回传 04 的判决</h4><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      '<span class="tag ' + stageCls + '">' + verdict + '</span>' +
      '<span style="font-size:10.5px;color:#5f728c">同一思想不会被反复当成新发现。</span></div></div>';

    h += '<div class="sec" style="margin-bottom:6px"><h4>审计</h4><dl class="kv">' +
      '<dt>首次出现</dt><dd>' + esc(n.first || '—') + '</dd>' +
      '<dt>独立来源</dt><dd>' + (n.indep || 0) + ' 个</dd>' +
      '<dt>状态</dt><dd>' + (n.stage === 'evidence' ? '有原话，可访谈' : n.stage === 'hypothesis' ? '假设态，等证伪' : '已推翻，仅留痕') + '</dd></dl></div>';

    b.innerHTML = h;
    b.scrollTop = 0;
    S.drawer.classList.add('on');
    S.scrimEl.classList.add('on');
    Q('#op05Interview').style.display = n.stage === 'evidence' ? '' : 'none';
    S.currentNeed = n;
  }

  function closeDrawer() {
    S.drawer.classList.remove('on');
    S.scrimEl.classList.remove('on');
    S.sel = null;
    S.currentNeed = null;
  }

  function genOutline() {
    var n = S.currentNeed;
    if (!n) return;
    var b = Q('#op05Body');
    var old = b.querySelector('.outline');
    if (old) { old.remove(); return; }
    var qs = (n.interview || []).concat([
      '你上一次为这件事花钱，是买什么？为什么是它？',
      '如果明天这个东西消失，你会用什么替代？'
    ]).slice(0, 5);
    var box = el('div', 'outline');
    box.innerHTML =
      '<div class="oh">访谈提纲 · <b>' + esc(n.name) + '</b></div>' +
      '<ol>' + qs.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol>' +
      '<div class="foot"><button class="btn05" id="op05Copy">复制提纲</button>' +
      '<span>目标：找到 2 个能推翻它的人，而不是 2 个点头的人</span></div>';
    b.appendChild(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function copyOutline() {
    var n = S.currentNeed; if (!n) return;
    var txt = '【' + n.name + '】访谈提纲\n' +
      (n.interview || []).map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n') + '\n目标：找到能推翻它的人。';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('提纲已复制'); }, function () { toast('复制失败，请手动选择'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('提纲已复制'); } catch (e) { toast('复制失败'); }
      ta.remove();
    }
  }

  /* ---------------- gate ---------------- */
  function openDlg() {
    S.dlg.classList.add('on');
    var inp = Q('#op05Pw');
    inp.value = '';
    Q('#op05Msg').textContent = '';
    setTimeout(function () { inp.focus(); }, 60);
  }

  function tryPw() {
    var inp = Q('#op05Pw');
    var msg = Q('#op05Msg');
    var v = (inp.value || '').trim();
    if (!v) { msg.textContent = '请输入口令'; return; }
    msg.style.color = '#9aa9c2'; msg.textContent = '校验中…';
    hashPw(v).then(function (h) {
      if (h !== PW_HASH) {
        msg.style.color = '#e2705e'; msg.textContent = '口令不对'; inp.select(); return;
      }
      msg.style.color = '#4fd1a5'; msg.textContent = '口令通过';
      setTimeout(function () { S.dlg.classList.remove('on'); rebuild(); }, 240);
    });
  }

  function rebuild() {
    toast('口令通过 · 正在拉取最新快照…');
    loadData().then(function (d) {
      S.data = normalize(d);
      S.axis = 'all'; S.stage = 'all'; S.sel = null; S.hover = null; S.q = ''; S.compare = [];
      shell(S.mountRoot);
      var stamp = (S.data.generated_at || '').slice(5, 16).replace('T', ' ');
      toast('已拉取最新快照 · ' + S.data.needs.length + ' 条 · ' + stamp);
    }).catch(function (e) {
      toast('快照读取失败：' + e.message + ' · 继续用当前数据');
    });
  }

  /* ---------------- resize ---------------- */
  function resize() {
    if (!S.canvas || !S.root || !S.stageEl) return;
    var r = S.stageEl.getBoundingClientRect();
    S.dpr = Math.min(2, window.devicePixelRatio || 1);
    S.w = Math.max(300, Math.round(r.width));
    S.h = Math.max(260, Math.round(r.height));
    S.canvas.width = Math.round(S.w * S.dpr);
    S.canvas.height = Math.round(S.h * S.dpr);
    S.canvas.style.width = S.w + 'px';
    S.canvas.style.height = S.h + 'px';
    rebuildSky();
    computeLayout();
    kickDraw();
  }
  function kickDraw() {
    if (!S.ctx) return;
    S._drawn = false;
    if (!S.raf) S.raf = requestAnimationFrame(draw);
  }
  var ro = null;
  function observeResize() {
    if (!window.ResizeObserver || !S.root) return;
    if (ro) ro.disconnect();
    var last = 0;
    ro = new ResizeObserver(function () {
      var now = Date.now();
      if (now - last < 140) return;
      last = now; resize();
    });
    ro.observe(S.root);
  }

  function toast(msg) {
    if (!S.toastEl) return;
    S.toastEl.textContent = msg;
    S.toastEl.classList.add('on');
    clearTimeout(S._tt);
    S._tt = setTimeout(function () { S.toastEl.classList.remove('on'); }, 3400);
  }

  /* ---------------- data ---------------- */
  function loadData() {
    if (window.__NEEDS05_DATA__) return Promise.resolve(window.__NEEDS05_DATA__);
    return fetch('./data/needs05.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function normalize(d) {
    d.needs = (d.needs || []).map(function (n) {
      n.size = Math.max(30, Math.min(100, n.size || 50));
      n.stage = n.stage || 'hypothesis';
      n.trend = n.trend || 'flat';
      return n;
    });
    d.links = d.links || []; d.axes = d.axes || []; d.blind = d.blind || []; d.pipeline = d.pipeline || [];
    d.kpi = d.kpi || {}; d.corpus = d.corpus || { raw: 0, unique: 0, review: 0, comment: 0 };
    d.honesty = d.honesty || { assumptions: 0, verified: 0, overturned: 0 };
    return d;
  }

  /* ---------------- mount ---------------- */
  function mount(root) {
    if (!root) return;
    S.mount = root;
    var token = (S._token || 0) + 1;
    S._token = token;
    if (!S.data) {
      root.innerHTML = '<div class="op05" style="display:grid;place-items:center;color:#5f6c87;font-size:12px">' +
        '<div style="padding:40px">正在读取今日需求快照…</div></div>';
    }
    loadData().then(function (d) {
      if (token !== S._token) return;
      S.data = normalize(d);
      shell(root);
      observeResize();
      setTimeout(resize, 40);
      setTimeout(resize, 280);
    }).catch(function (e) {
      if (token !== S._token) return;
      root.innerHTML = '<div class="op05" style="display:grid;place-items:center">' +
        '<div style="padding:40px;color:#e2705e;font-size:12px;line-height:1.7">读取 <b>./data/needs05.json</b> 失败：' + esc(e.message) + '<br>' +
        '<span style="color:#5f6c87">05 页需要同目录下的 data/needs05.json。</span></div></div>';
    });
  }

  window.mountNeeds05 = mount;
  window.__op05 = S;
})();
