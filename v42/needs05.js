/* ============================================================
   05 · 人类需求与机会场  (Human Needs & Opportunity Field)
   ling-studio v42 · 独立模块
   入口：window.mountNeeds05(rootEl)
   数据：./data/needs05.json（每日快照）
   口令：zl888888（仅本地校验，SHA-256）
   ============================================================ */
(function () {
  'use strict';

  var D2R = Math.PI / 180;
  var AX = {
    gain:  { c: '#4fd1a5', name: '获得', a: -90 * D2R, spread: 0.54 },
    want:  { c: '#9d8bf0', name: '渴望', a: -18 * D2R, spread: 0.54 },
    block: { c: '#e2705e', name: '阻碍', a: 54 * D2R, spread: 0.60 },
    lose:  { c: '#e2a05a', name: '失去', a: 126 * D2R, spread: 0.60 },
    pay:   { c: '#63b4f4', name: '付费', a: 198 * D2R, spread: 0.54 }
  };
  var STAGE_TEXT = { evidence: '有证据', hypothesis: '假设', overturned: '已推翻' };
  var PW_HASH = '53b041daec408324d69ffa5390857ca5b46fbae2f73dee5d6756c8ebbc0cf816';

  var S = {
    data: null, axis: 'all', stage: 'all', hover: null, sel: null,
    t0: 0, stars: [], links: [], raf: 0, w: 0, h: 0, dpr: 1
  };

  /* ---------------- utils ---------------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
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
    // 与 04 页保持同一算法（SHA-256 hex）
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
    // 标准 SHA-256（非 https 环境的兜底；与 04 页口令哈希一致）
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

  /* ---------------- layout ---------------- */
  function computeLayout() {
    var cx = S.w * 0.5, cy = S.h * (S.w < 620 ? 0.50 : 0.53);
    var rx = Math.min(S.w * 0.40, S.h * 0.74);
    var ry = Math.min(S.h * 0.395, S.w * 0.33);
    var byAx = {};
    S.data.needs.forEach(function (n) { (byAx[n.axis] = byAx[n.axis] || []).push(n); });

    var raw = [];
    Object.keys(AX).forEach(function (ax) {
      var list = byAx[ax] || [];
      list.sort(function (a, b) { return b.size - a.size; });
      list.forEach(function (n, i) {
        var cfg = AX[ax];
        var k = list.length > 1 ? (i / (list.length - 1) - 0.5) : 0;
        var jitter = (hash01(n.id) - 0.5) * 0.24;
        var ang = cfg.a + k * cfg.spread * 1.15 + jitter * 0.5;
        var r0;
        if (n.stage === 'evidence') r0 = 0.36 + (1 - n.size / 100) * 0.20;
        else if (n.stage === 'overturned') r0 = 0.90;
        else r0 = 0.58 + (1 - n.size / 100) * 0.24;
        r0 += (hash01(n.id + 'r') - 0.5) * 0.08;
        r0 = Math.max(0.24, Math.min(0.95, r0));
        raw.push({
          d: n,
          px: cx + Math.cos(ang) * r0 * rx,
          py: cy + Math.sin(ang) * r0 * ry,
          ang: ang, phase: i * 1.37 + ax.length,
          born: 0, baseX: 0, baseY: 0
        });
      });
    });

    // 斥力松弛：避免挤成一团（同时保留轴所在方向）
    for (var it = 0; it < 220; it++) {
      for (var i = 0; i < raw.length; i++) {
        for (var j = i + 1; j < raw.length; j++) {
          var A = raw[i], B = raw[j];
          var dx = B.px - A.px, dy = B.py - A.py;
          var dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
          var minD = 34 + (A.d.size + B.d.size) / 100 * 22;
          if (dist < minD) {
            var push = (minD - dist) / dist * 0.42;
            A.px -= dx * push; A.py -= dy * push;
            B.px += dx * push; B.py += dy * push;
          }
        }
      }
      raw.forEach(function (P) {
        var dx = P.px - cx, dy = P.py - cy;
        var u = dx / rx, v = dy / ry;
        var r = Math.sqrt(u * u + v * v) || 0.001;
        // 保持环带，并轻微回拉轴方向
        if (r > 0.95) { u = u / r * 0.95; v = v / r * 0.95; }
        if (r < 0.22) { u = u / r * 0.22; v = v / r * 0.22; }
        var want = AX[P.d.axis].a, cur = Math.atan2(v, u);
        var diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        var na = cur + diff * 0.02;
        var nr = Math.sqrt(u * u + v * v);
        P.px = cx + Math.cos(na) * nr * rx;
        P.py = cy + Math.sin(na) * nr * ry;
        P.ang = na;
      });
    }
    S.stars = raw.map(function (P) {
      P.baseX = P.px; P.baseY = P.py;
      return P;
    });

    var idx = {};
    S.stars.forEach(function (s, i) { idx[s.d.id] = s; });
    S.links = (S.data.links || []).map(function (l) {
      return { a: idx[l[0]], b: idx[l[1]], label: l[2] };
    }).filter(function (l) { return l.a && l.b; });
    S.cx = cx; S.cy = cy; S.rx = rx; S.ry = ry; S.R = Math.max(rx, ry) * 0.62;
    S.idx = idx; S.byAxis = byAx;
  }

  function hash01(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }

  /* ---------------- canvas ---------------- */
  function draw(now) {
    if (!S.ctx) return;
    S.raf = 0;
    var ctx = S.ctx, w = S.w, h = S.h;
    if (!S.stars.length) computeLayout();
    var still = S.reduce && S._drawn;
    S._drawn = true;
    var t = still ? 1600 : (now - S.t0);
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 引力场底纹
    ctx.save();
    var g = ctx.createRadialGradient(S.cx, S.cy, 0, S.cx, S.cy, Math.max(S.rx, S.ry) * 1.22);
    g.addColorStop(0, 'rgba(40,66,110,.30)');
    g.addColorStop(.45, 'rgba(18,28,48,.12)');
    g.addColorStop(1, 'rgba(6,9,17,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 轨道环（椭圆，与场域一致）
    for (var ri = 1; ri <= 4; ri++) {
      ctx.beginPath();
      ctx.ellipse(S.cx, S.cy, S.rx * (ri / 4), S.ry * (ri / 4), 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(120,150,200,' + (0.085 - ri * 0.012) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // 极细网格点
    ctx.fillStyle = 'rgba(140,170,215,.10)';
    for (var gx = 24; gx < w; gx += 46) {
      for (var gy = 24; gy < h; gy += 46) {
        var u = (gx - S.cx) / S.rx, v = (gy - S.cy) / S.ry;
        if (u * u + v * v > 1.42) continue;
        ctx.fillRect(gx, gy, 1, 1);
      }
    }
    ctx.restore();

    // 轴扇区弧
    ctx.save();
    Object.keys(AX).forEach(function (ax) {
      var cfg = AX[ax];
      var on = S.axis === 'all' || S.axis === ax;
      ctx.beginPath();
      ctx.ellipse(S.cx, S.cy, S.rx * 1.02, S.ry * 1.02, 0,
        cfg.a - cfg.spread / 2 - 0.06, cfg.a + cfg.spread / 2 + 0.06);
      ctx.strokeStyle = hexA(cfg.c, on ? .34 : .1);
      ctx.lineWidth = on ? 2 : 1;
      ctx.stroke();
    });
    ctx.restore();

    // 轴名 + 计数
    ctx.save();
    ctx.textAlign = 'center';
    Object.keys(AX).forEach(function (ax) {
      var cfg = AX[ax];
      var rx = S.cx + Math.cos(cfg.a) * S.rx * 1.10;
      var ry = S.cy + Math.sin(cfg.a) * S.ry * 1.16;
      var on = S.axis === 'all' || S.axis === ax;
      ctx.globalAlpha = on ? 1 : .45;
      ctx.font = '600 10.5px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif';
      ctx.fillStyle = on ? cfg.c : 'rgba(120,140,170,.55)';
      var cnt = (S.byAxis[ax] || []).length;
      ctx.fillText(cfg.name, rx, ry);
      ctx.font = '500 9px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif';
      ctx.fillStyle = on ? hexA(cfg.c, .6) : 'rgba(120,140,170,.35)';
      ctx.fillText(String(cnt).padStart(2, '0'), rx, ry + 11);
      ctx.globalAlpha = 1;
    });
    ctx.restore();

    // 中心核
    ctx.save();
    var coreR = 2.2 + Math.sin(t * 0.0016) * 0.5;
    ctx.beginPath();
    ctx.arc(S.cx, S.cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220,236,255,.5)';
    ctx.fill();
    ctx.font = '500 8.5px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif';
    ctx.fillStyle = 'rgba(140,165,200,.34)';
    ctx.textAlign = 'center';
    ctx.fillText('证据引力中心', S.cx, S.cy + 16);
    ctx.restore();

    // 连线
    var hov = S.hover;
    S.links.forEach(function (l) {
      var active = hov && (l.a === hov || l.b === hov);
      var dim = (hov && !active) || (S.sel && l.a !== S.sel && l.b !== S.sel);
      var mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
      var dx = S.cx - mx, dy = S.cy - my;
      var cxp = mx + dx * 0.42, cyp = my + dy * 0.42;
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y);
      ctx.quadraticCurveTo(cxp, cyp, l.b.x, l.b.y);
      ctx.strokeStyle = active ? 'rgba(150,200,255,.55)' : 'rgba(120,150,200,' + (dim ? .05 : .13) + ')';
      ctx.lineWidth = active ? 1.3 : 0.8;
      ctx.setLineDash(active ? [] : [3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (active) {
        var lx2 = (l.a.x + 2 * cxp + l.b.x) / 4;
        var ly2 = (l.a.y + 2 * cyp + l.b.y) / 4;
        ctx.save();
        ctx.font = '500 9.5px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif';
        ctx.textAlign = 'center';
        var tw2 = ctx.measureText(l.label).width;
        ctx.fillStyle = 'rgba(8,13,24,.85)';
        ctx.fillRect(lx2 - tw2 / 2 - 5, ly2 - 10, tw2 + 10, 15);
        ctx.strokeStyle = 'rgba(120,160,210,.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(lx2 - tw2 / 2 - 5, ly2 - 10, tw2 + 10, 15);
        ctx.fillStyle = 'rgba(186,216,248,.95)';
        ctx.fillText(l.label, lx2, ly2 + 1);
        ctx.restore();
      }
    });

    // 星
    var labels = [];
    S.stars.forEach(function (s, i) {
      var d = s.d, cfg = AX[d.axis] || { c: '#8fa6c4' };
      var delay = i * 55;
      var ap = Math.max(0, Math.min(1, (t - delay) / 520));
      ap = 1 - Math.pow(1 - ap, 3);
      if (ap <= 0) return;
      var drift = Math.sin(t * 0.00035 + s.phase) * 2.2;
      s.x = s.baseX + drift;
      s.y = s.baseY + Math.cos(t * 0.00028 + s.phase) * 1.6;

      var axisDim = (S.axis !== 'all' && S.axis !== d.axis);
      var stageDim = (S.stage !== 'all' && S.stage !== d.stage);
      var dimmed = axisDim || stageDim;
      var isHover = S.hover === s;
      var isSel = S.sel === s;
      var alpha = (dimmed ? 0.16 : 1) * ap;

      var rad = 3.2 + (d.size / 100) * 6.2;
      var color = d.stage === 'overturned' ? '#6c7790' : cfg.c;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 光晕
      var glowR = rad * (isHover || isSel ? 7 : 5);
      var gg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
      gg.addColorStop(0, hexA(color, d.stage === 'evidence' ? .34 : .18));
      gg.addColorStop(.5, hexA(color, .07));
      gg.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      // 增长脉冲
      if (d.trend === 'up' && d.stage !== 'overturned' && !dimmed) {
        var p = (t * 0.00016 + s.phase * 0.13) % 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad + p * 22, 0, Math.PI * 2);
        ctx.strokeStyle = hexA(color, (1 - p) * .22);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (d.stage === 'evidence') {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = hexA(color, .95);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad + 2.4, 0, Math.PI * 2);
        ctx.strokeStyle = hexA(color, .55);
        ctx.lineWidth = 1;
        ctx.stroke();
        // 小亮点
        ctx.beginPath();
        ctx.arc(s.x - rad * .28, s.y - rad * .3, Math.max(1, rad * .28), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.fill();
      } else if (d.stage === 'hypothesis') {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = hexA(color, .17);
        ctx.fill();
        ctx.setLineDash([2.5, 3]);
        ctx.strokeStyle = hexA(color, .85);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad * .85, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(140,155,180,.55)';
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(s.x - rad * .5, s.y - rad * .5);
        ctx.lineTo(s.x + rad * .5, s.y + rad * .5);
        ctx.moveTo(s.x + rad * .5, s.y - rad * .5);
        ctx.lineTo(s.x - rad * .5, s.y + rad * .5);
        ctx.strokeStyle = 'rgba(150,165,190,.7)';
        ctx.stroke();
      }

      // 选中环
      if (isSel || isHover) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, rad + 8 + Math.sin(t * 0.004) * 1.6, 0, Math.PI * 2);
        ctx.strokeStyle = hexA(color, isSel ? .75 : .45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 标签候选（统一在循环外做避让）
      labels.push({
        s: s, rad: rad, dim: dimmed,
        prio: (S.hover === s || S.sel === s) ? 100 : (d.stage === 'evidence' ? 3 : d.stage === 'hypothesis' ? 2 : 1)
      });
      ctx.restore();
    });

    // 标签避让：四向候选 + 贪心占位，放不下就不画（除非悬停）
    labels.sort(function (a, b) { return (b.prio - a.prio) || (a.s.y - b.s.y); });
    var taken = [];
    var FONT = '500 11px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif';
    labels.forEach(function (L) {
      var s = L.s, rad = L.rad, hot = (S.hover === s || S.sel === s);
      if (L.dim && !hot) return;
      if (S.w < 620 && !hot) return;
      ctx.save();
      ctx.font = hot ? '600 11.5px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif' : FONT;
      var tw = ctx.measureText(s.d.name).width;
      ctx.restore();
      var cands = [
        { x: s.x + rad + 9, y: s.y + 4, al: 'left' },
        { x: s.x - rad - 9, y: s.y + 4, al: 'right' },
        { x: s.x + rad + 9, y: s.y - 13, al: 'left' },
        { x: s.x - rad - 9, y: s.y - 13, al: 'right' },
        { x: s.x + rad + 9, y: s.y + 19, al: 'left' },
        { x: s.x - rad - 9, y: s.y + 19, al: 'right' },
        { x: s.x + rad * .7 + 7, y: s.y - rad - 8, al: 'left' },
        { x: s.x - rad * .7 - 7, y: s.y - rad - 8, al: 'right' },
        { x: s.x + 3, y: s.y + rad + 15, al: 'left' }
      ];
      var pick = null;
      for (var ci = 0; ci < cands.length; ci++) {
        var c = cands[ci];
        var bx = c.al === 'left' ? c.x : c.x - tw;
        if (bx < 8 || bx + tw > S.w - 8) continue;
        var box = { x: bx, y: c.y - 10, w: tw + 3, h: 14 };
        var hit = taken.some(function (o) {
          return !(box.x > o.x + o.w || box.x + box.w < o.x || box.y > o.y + o.h || box.y + box.h < o.y);
        });
        if (!hit) { pick = { c: c, box: box }; break; }
      }
      if (!pick) { if (!hot) return; pick = { c: cands[0], box: null }; }
      if (pick.box) taken.push(pick.box);

      ctx.save();
      ctx.font = hot ? '600 11.5px Inter, "PingFang SC", "Noto Sans CJK SC", sans-serif' : FONT;
      ctx.textAlign = pick.c.al;
      ctx.fillStyle = hot ? '#ffffff' : 'rgba(206,220,240,.74)';
      ctx.fillText(s.d.name, pick.c.x, pick.c.y);
      ctx.restore();
    });

    if (!still) S.raf = requestAnimationFrame(draw);
  }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ---------------- DOM ---------------- */
  function shell(root) {
    root.innerHTML = '';
    var wrap = el('div', 'op05');

    var d = S.data;
    var head = el('div', 'h05');
    head.innerHTML =
      '<div class="h05-id">' +
        '<span class="h05-no">05</span>' +
        '<div>' +
          '<h1>人类需求与机会场</h1>' +
          '<p class="h05-sub"><b>现实检验机</b>：04 产生思想，这里让思想碰壁。无原话者，只能是灰点。</p>' +
        '</div>' +
      '</div>' +
      '<div class="h05-kpi">' +
        kpi('new_needs', d.kpi.new_needs, '今日新需求') +
        kpi('structural', d.kpi.structural, '结构性变化') +
        kpi('reactivated', d.kpi.reactivated, '旧思想被激活') +
        kpi('overturned', d.kpi.overturned, '被证据推翻') +
        kpi('to_interview', d.kpi.to_interview, '值得接触真人') +
        '<button class="btn05 primary" id="op05Refresh" title="输入口令后可请求重建（口令：zl888888）">' +
          '<span class="dotmark"></span>更新灵感</button>' +
      '</div>';

    var body = el('div', 'body05');

    /* 左栏 */
    var rail = el('div', 'rail');
    var axHtml = '<h3>观察轴 <span>按人类处境</span></h3>';
    axHtml += '<button class="axis on" data-ax="all"><i style="background:#8fa6c4"></i>全部处境<em>' + d.needs.length + '</em></button>';
    Object.keys(AX).forEach(function (k) {
      var cnt = d.needs.filter(function (n) { return n.axis === k; }).length;
      axHtml += '<button class="axis" data-ax="' + k + '">' +
        '<i style="background:' + AX[k].c + '"></i>' + AX[k].name +
        '<em>' + cnt + '</em></button>';
    });
    axHtml += '<div class="deep-list"><h3>今天只深挖三条</h3>';
    d.needs.filter(function (n) { return n.stage === 'evidence'; }).forEach(function (n) {
      axHtml += '<button class="deep solid" data-open="' + n.id + '"><b>' + esc(n.name) + '</b>' +
        '<span>' + AX[n.axis].name + ' · ' + n.indep + ' 个独立来源 · 置信 ' + esc(n.confidence) + '</span></button>';
    });
    axHtml += '<div style="font-size:10.5px;color:#5f6f8a;line-height:1.5;margin-top:8px">9 颗为假设态，未点亮。</div></div>';
    rail.innerHTML = axHtml;

    /* 中栏 */
    var field = el('div', 'field');
    field.innerHTML =
      '<div class="field-top">' +
        '<span class="search05">' + d.window + ' · ' + d.corpus.review + ' 条低星评论 / ' + d.corpus.comment + ' 条论坛 · 独立信号 ' + d.corpus.unique + '</span>' +
        '<div class="seg" id="op05Seg">' +
          '<button data-st="all" class="on">全部</button>' +
          '<button data-st="evidence">有证据</button>' +
          '<button data-st="hypothesis">假设</button>' +
          '<button data-st="overturned">已推翻</button>' +
        '</div>' +
      '</div>' +
      '<canvas id="op05Canvas"></canvas>' +
      '<div class="field-note">实心＝有原话 · 虚线＝假设 · 叉＝已推翻 · 越靠中心证据越硬</div>';

    var mdeep = el('div', 'm-deep');
    var mh = '<span class="mh">今天深挖</span>';
    d.needs.filter(function (n) { return n.stage === 'evidence'; }).forEach(function (n) {
      mh += '<button data-open="' + n.id + '"><i style="background:' + AX[n.axis].c + '"></i>' + esc(n.name) + '</button>';
    });
    mdeep.innerHTML = mh;

    /* 右栏 */
    var right = el('div', 'right');
    var rHtml = '<h3 style="margin:2px 0 10px;font-size:10.5px;letter-spacing:.2em;color:#5f6f8a;font-weight:600;text-transform:uppercase">盲区 · 反问题</h3>';
    d.blind.forEach(function (b, i) {
      rHtml += '<div class="blind" data-ax="' + b.axis + '">' +
        '<div class="against">你相信 ' + esc(b.against.replace(/^你相信/, '')) + '</div>' +
        '<div class="q">反过来问：' + esc(b.question) + '</div>' +
        '<div class="why">' + esc(b.why) + '</div></div>';
    });
    right.innerHTML = rHtml;

    /* 工序带 */
    var pipe = el('div', 'pipe');
    var p = '<div class="pipe-head"><span class="t">智能体工序</span>' +
      '<span class="spacer"></span><span class="hint">点节点看输入输出</span></div><div class="pipe-flow" id="op05Flow">';
    d.pipeline.forEach(function (n, i) {
      if (i) p += '<div class="arrow">›</div>';
      p += '<div class="node' + (n.id === 'counter' ? ' counter' : '') + '" data-node="' + n.id + '">' +
        '<div class="n">' + esc(n.n) + '<u>' + String(i + 1).padStart(2, '0') + '</u></div>' +
        '<div class="o">' + esc(n.out) + '</div></div>';
    });
    p += '</div><div class="pipe-detail" id="op05PipeDetail"></div>';
    pipe.innerHTML = p;

    var foot = el('div', 'foot05');
    foot.innerHTML = '快照 ' + fmtDate(d.generated_at) + ' · ' + esc(d.build) + ' · 本页只回答：需求是否真实、谁在说、谁掏钱、何时被推翻';

    var scrim = el('div', 'scrim');
    var drawer = el('div', 'drawer');
    drawer.innerHTML =
      '<div class="drawer-head">' +
        '<div class="row"><span class="id" id="op05Did">NEED-00</span><span id="op05Tags"></span></div>' +
        '<h2 id="op05Dtitle">—</h2>' +
        '<div class="who" id="op05Dwho"></div>' +
        '<button class="x" id="op05X">✕</button>' +
      '</div>' +
      '<div class="drawer-body" id="op05Body"></div>' +
      '<div class="drawer-foot">' +
        '<button class="btn05 primary" id="op05Interview">值得接触真人 · 生成访谈提纲</button>' +
        '<span class="note">只生提纲，不生商业计划</span>' +
      '</div>';

    var dlg = el('div', 'dlg');
    dlg.innerHTML =
      '<div class="dlg-card"><header><h3>更新灵感</h3><p>重建需求场需要口令。本页只做本地校验，口令不会上传。</p></header>' +
      '<div class="bd"><input id="op05Pw" type="password" inputmode="numeric" autocomplete="off" placeholder="输入口令">' +
      '<div class="msg" id="op05Msg"></div></div>' +
      '<footer><button class="btn05" id="op05Cancel">取消</button><button class="btn05 primary" id="op05Ok">确认重建</button></footer></div>';

    var toast = el('div', 'toast');

    wrap.appendChild(head); wrap.appendChild(body);
    body.appendChild(rail); body.appendChild(field); body.appendChild(mdeep); body.appendChild(right);
    wrap.appendChild(pipe); wrap.appendChild(foot); wrap.appendChild(scrim); wrap.appendChild(drawer);
    wrap.appendChild(dlg); wrap.appendChild(toast);
    root.appendChild(wrap);

    S.root = wrap; S.field = field; if (S.mount) S.mountRoot = S.mount; S.canvas = field.querySelector('#op05Canvas');
    S.drawer = drawer; S.scrim = scrim; S.dlg = dlg; S.toastEl = toast;
    bind();
    S.ctx = S.canvas.getContext('2d');
    resize();
    observeResize();
    S.t0 = performance.now();
    S.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (S.raf) cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(draw);
  }

  function kpi(k, v, label) {
    return '<button class="kpi" data-k="' + k + '"><b>' + v + '</b><span>' + label + '</span></button>';
  }

  /* ---------------- 交互 ---------------- */
  function bind() {
    S.root.addEventListener('click', function (e) {
      var ax = e.target.closest('.axis');
      if (ax) { setAxis(ax.getAttribute('data-ax')); return; }

      var kp = e.target.closest('.kpi');
      if (kp) { onKpi(kp.getAttribute('data-k')); return; }

      var deep = e.target.closest('[data-open]');
      if (deep) { openNeed(deep.getAttribute('data-open')); return; }

      var st = e.target.closest('#op05Seg button');
      if (st) {
        S.root.querySelectorAll('#op05Seg button').forEach(function (b) { b.classList.toggle('on', b === st); });
        S.stage = st.getAttribute('data-st');
        return;
      }

      var blind = e.target.closest('.blind');
      if (blind) { setAxis(blind.getAttribute('data-ax')); return; }

      var node = e.target.closest('.node');
      if (node) { showNode(node.getAttribute('data-node'), node); return; }

      if (e.target.id === 'op05X' || e.target.classList.contains('scrim')) { closeDrawer(); return; }
      if (e.target.id === 'op05Refresh') { openDlg(); return; }
      if (e.target.id === 'op05Cancel') { S.dlg.classList.remove('on'); return; }
      if (e.target.id === 'op05Ok') { tryPw(); return; }
      if (e.target.id === 'op05Interview') { genOutline(); return; }
      if (e.target.id === 'op05Copy') { copyOutline(); return; }
    });

    S.canvas.addEventListener('mousemove', function (e) {
      var r = S.canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var best = null, bd = 1e9;
      S.stars.forEach(function (s) {
        var dx = s.x - x, dy = s.y - y, d2 = dx * dx + dy * dy;
        var hit = Math.max(16, 4 + s.d.size / 10);
        if (d2 < hit * hit && d2 < bd) { bd = d2; best = s; }
      });
      S.hover = best;
      S.canvas.style.cursor = best ? 'pointer' : 'crosshair';
    });
    S.canvas.addEventListener('mouseleave', function () { S.hover = null; });
    S.canvas.addEventListener('click', function () {
      if (S.hover) openNeed(S.hover.d.id);
    });

    window.addEventListener('keydown', onKey);
    S.dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') tryPw();
      if (e.key === 'Escape') S.dlg.classList.remove('on');
    });
  }

  function onKey(e) {
    if (!S.root || !document.body.contains(S.root)) { window.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Escape') { closeDrawer(); S.dlg.classList.remove('on'); }
  }

  function setAxis(ax) {
    S.axis = ax;
    S.root.querySelectorAll('.axis').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-ax') === ax);
    });
    var nd = S.stars.filter(function (s) { return ax === 'all' || s.d.axis === ax; });
    var names = nd.map(function (s) { return s.d.name; }).slice(0, 3).join('、');
    toast((ax === 'all' ? '已显示全部处境' : '聚焦「' + AX[ax].name + '」：' + nd.length + ' 条') +
      (names ? ' · ' + names + (nd.length > 3 ? ' 等' : '') : ''));
  }

  function onKpi(k) {
    if (k === 'overturned') {
      S.stage = 'overturned';
      S.root.querySelectorAll('#op05Seg button').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-st') === 'overturned');
      });
      toast('这 2 条是 04 曾经的思路，被现实证据推翻 · 已在外圈灰显');
      return;
    }
    if (k === 'to_interview') {
      setAxis('all');
      toast('3 条有证据的需求，可点开详情生成访谈提纲');
      return;
    }
    if (k === 'structural') {
      var ups = S.data.needs.filter(function (n) { return n.trend === 'up'; });
      toast('结构性变化：' + ups.length + ' 条需求在近 10 天持续冒出（光环闪动）');
      return;
    }
    if (k === 'reactivated') {
      toast('被激活的旧思想：有组织的无意识 / 一屏一核心 / 本地优先 / 审计员 · 见详情「与已有连接」');
      return;
    }
    setAxis('all');
    S.stage = 'all';
    S.root.querySelectorAll('#op05Seg button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-st') === 'all');
    });
  }

  function showNode(id, nodeEl) {
    var n = S.data.pipeline.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    S.root.querySelectorAll('.node').forEach(function (x) { x.classList.toggle('on', x === nodeEl); });
    var box = S.root.querySelector('#op05PipeDetail');
    box.innerHTML = '<b>' + esc(n.n) + '</b> · 输入：' + esc(n.in) + ' 　→　输出：' + esc(n.out) +
      ' <span style="color:#5f6f8a">（' + esc(n.meta) + '）</span>';
    box.classList.add('show');
  }

  /* ---------------- drawer ---------------- */
  function openNeed(id) {
    var n = S.data.needs.filter(function (x) { return x.id === id; })[0];
    if (!n) return;
    S.sel = S.idx ? S.idx[id] : null;
    var cfg = AX[n.axis] || { c: '#8fa6c4', name: '—' };
    var stageCls = n.stage === 'evidence' ? 'ev' : n.stage === 'hypothesis' ? 'hy' : 'ov';

    S.root.querySelector('#op05Did').textContent = n.id;
    S.root.querySelector('#op05Dtitle').textContent = n.name;
    S.root.querySelector('#op05Dwho').textContent = n.who || '';
    var tags = S.root.querySelector('#op05Tags');
    tags.innerHTML =
      '<span class="tag"><i style="background:' + cfg.c + '"></i>' + cfg.name + '</span>' +
      '<span class="tag ' + stageCls + '">' + STAGE_TEXT[n.stage] + '</span>' +
      (n.confidence ? '<span class="tag">置信 ' + esc(n.confidence) + '</span>' : '') +
      (n.indep ? '<span class="tag">' + n.indep + ' 个独立来源</span>' : '');

    var b = S.root.querySelector('#op05Body');
    var h = '';

    // 1 原话
    h += '<div class="sec"><h4>原话 · 谁在说</h4>';
    if (n.evidence && n.evidence.length) {
      n.evidence.forEach(function (q) {
        h += '<div class="quote"><p>“' + esc(q.q) + '”</p>' +
          '<a href="' + esc(q.url || '#') + '" target="_blank" rel="noopener">' + esc(q.src) +
          (q.date ? ' · ' + esc(q.date) : '') + ' ↗</a></div>';
      });
    } else {
      h += '<div class="quote"><p>暂无原话。此条为假设，不允许点亮。</p></div>';
    }
    h += '</div>';

    // 2 三层
    if (n.layer) {
      h += '<div class="sec"><h4>三层需求</h4><div class="layers">' +
        '<div class="layer05"><div class="k">表面</div><div class="v">' + esc(n.layer.surface) + '</div></div>' +
        '<div class="layer05"><div class="k">中层</div><div class="v">' + esc(n.layer.middle) + '</div></div>' +
        '<div class="layer05 deepest"><div class="k">底层</div><div class="v">' + esc(n.layer.deep) + '</div></div>' +
        '</div></div>';
    }

    // 3 付费
    if (n.pay && n.pay.who !== '—') {
      h += '<div class="sec"><h4>付费路径</h4><dl class="kv">' +
        '<dt>谁掏钱</dt><dd>' + esc(n.pay.who) + '</dd>' +
        '<dt>预算</dt><dd>' + esc(n.pay.budget) + '</dd>' +
        '<dt>现在付给谁</dt><dd>' + esc(n.pay.current) + '</dd>' +
        '</dl></div>';
    }

    // 4 反方
    if (n.counter && n.counter.length) {
      h += '<div class="sec"><h4>反方质疑 · 一等公民</h4><div class="counter05"><ul>';
      n.counter.forEach(function (c) { h += '<li>' + esc(c) + '</li>'; });
      h += '</ul><div class="kill"><b>淘汰条件：</b>' + esc(n.kill) + '</div></div></div>';
    }

    // 5 与已有连接
    h += '<div class="sec"><h4>与已有认知的候选连接</h4>';
    if (n.assets && n.assets.length) {
      h += '<div class="assets05">';
      n.assets.forEach(function (a) {
        h += '<a href="' + esc(a.href || '#') + '">' + esc(a.n) + ' ↗</a>';
      });
      h += '</div><div style="font-size:10.5px;color:#5f6f8a;margin-top:8px;line-height:1.5">' +
        '连接只是候选：要么这条需求给你的旧资产一个新用途，要么你的旧资产被这条需求证伪。</div>';
    } else if (n.stage === 'overturned') {
      h += '<div style="font-size:12px;color:#e8b8ae;line-height:1.6">这条旧思路已被现实修正，不连接任何资产。' +
        '04 的对应卡片会留下「已被现实修正 · 见 05」的痕迹。</div>';
    } else {
      h += '<div style="font-size:12px;color:#5f6f8a">暂无可连接的资产。</div>';
    }
    h += '</div>';

    // 6 判决与回传
    var verdict = n.stage === 'evidence' ? '立住 · 可以接近真人' : (n.stage === 'hypothesis' ? '存疑 · 等反方与访谈' : '推翻 · 已回传 04');
    h += '<div class="sec"><h4>回传 04 的判决</h4>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      '<span class="tag ' + (n.stage === 'evidence' ? 'ev' : n.stage === 'hypothesis' ? 'hy' : 'ov') + '">' + verdict + '</span>' +
      '<span style="font-size:11px;color:#5f6f8a">04 的对应卡片会留下这条痕迹，避免同一思想被反复当成新发现。</span></div></div>';

    // 7 元信息
    h += '<div class="sec" style="margin-bottom:8px"><h4>审计信息</h4><dl class="kv">' +
      '<dt>首次出现</dt><dd>' + esc(n.first || '—') + '</dd>' +
      '<dt>独立来源</dt><dd>' + (n.indep || 0) + ' 个</dd>' +
      '<dt>状态</dt><dd>' + (n.stage === 'evidence' ? '有原话支撑，可进入访谈' :
        n.stage === 'hypothesis' ? '假设态，等待证伪' : '已推翻，仅作留痕') + '</dd>' +
      '</dl></div>';

    b.innerHTML = h;
    b.scrollTop = 0;
    S.drawer.classList.add('on');
    S.scrim.classList.add('on');
    S.root.querySelector('#op05Interview').style.display = (n.stage === 'evidence' ? '' : 'none');
    S.currentNeed = n;
    var old = b.querySelector('.outline'); if (old) old.remove();
  }

  function closeDrawer() {
    S.drawer.classList.remove('on');
    S.scrim.classList.remove('on');
    S.sel = null;
    S.currentNeed = null;
  }

  function genOutline() {
    var n = S.currentNeed;
    if (!n) return;
    var b = S.root.querySelector('#op05Body');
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
      '<span>目标：找到 2 个能推翻这条需求的人，而不是 2 个点头的人</span></div>';
    b.appendChild(box);
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function copyOutline() {
    var n = S.currentNeed; if (!n) return;
    var txt = '【' + n.name + '】访谈提纲\n' +
      (n.interview || []).map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n') +
      '\n目标：找到能推翻它的人。';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('提纲已复制'); },
        function () { toast('复制失败，请手动选择文本'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('提纲已复制'); } catch (e) { toast('复制失败'); }
      ta.remove();
    }
  }

  /* ---------------- 口令 ---------------- */
  function openDlg() {
    S.dlg.classList.add('on');
    var inp = S.root.querySelector('#op05Pw');
    inp.value = '';
    S.root.querySelector('#op05Msg').textContent = '';
    setTimeout(function () { inp.focus(); }, 60);
  }

  function tryPw() {
    var inp = S.root.querySelector('#op05Pw');
    var msg = S.root.querySelector('#op05Msg');
    var v = (inp.value || '').trim();
    if (!v) { msg.textContent = '请输入口令'; return; }
    msg.style.color = '#9aa9c2';
    msg.textContent = '校验中…';
    hashPw(v).then(function (h) {
      if (h !== PW_HASH) {
        msg.style.color = '#e2705e';
        msg.textContent = '口令不对';
        inp.select();
        return;
      }
      msg.style.color = '#4fd1a5';
      msg.textContent = '口令通过';
      setTimeout(function () { S.dlg.classList.remove('on'); rebuild(); }, 260);
    });
  }

  function rebuild() {
    toast('口令通过 · 正在重读今日快照…');
    loadData()
      .then(function (d) {
        S.data = normalize(d);
        S.stage = 'all'; S.axis = 'all'; S.sel = null; S.hover = null;
        var host = S.mount || S.root.parentNode;
        shell(host);
        toast('已重读快照 · ' + S.data.needs.length + ' 颗星（05 后端重建接口未接，当前为每日快照）');
      })
      .catch(function (e) {
        toast('快照读取失败：' + e.message + ' · 页面继续用当前数据');
      });
  }

  /* ---------------- 画布尺寸 ---------------- */
  function resize() {
    if (!S.canvas) return;
    var box = S.field.getBoundingClientRect();
    S.dpr = Math.min(2, window.devicePixelRatio || 1);
    S.w = Math.max(320, box.width);
    S.h = Math.max(300, box.height);
    S.canvas.width = Math.round(S.w * S.dpr);
    S.canvas.height = Math.round(S.h * S.dpr);
    S.canvas.style.width = S.w + 'px';
    S.canvas.style.height = S.h + 'px';
    if (S.ctx) { computeLayout(); kickDraw(); }
  }

  function kickDraw() {
    if (!S.ctx) return;
    S._drawn = false;
    if (!S.raf) S.raf = requestAnimationFrame(draw);
  }

  var ro = null;
  function observeResize() {
    if (!window.ResizeObserver || !S.field) return;
    if (ro) ro.disconnect();
    var last = 0;
    ro = new ResizeObserver(function () {
      var now = Date.now();
      if (now - last < 120) return;
      last = now;
      resize();
    });
    ro.observe(S.field);
  }
  window.addEventListener('resize', function () { if (S.field) resize(); });

  function toast(msg) {
    if (!S.toastEl) return;
    S.toastEl.textContent = msg;
    S.toastEl.classList.add('on');
    clearTimeout(S._tt);
    S._tt = setTimeout(function () { S.toastEl.classList.remove('on'); }, 3600);
  }

  /* ---------------- 取数 ---------------- */
  function loadData() {
    if (window.__NEEDS05_DATA__) return Promise.resolve(window.__NEEDS05_DATA__);
    return fetch('./data/needs05.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  /* ---------------- 数据规整 ---------------- */
  function normalize(d) {
    d.needs = (d.needs || []).map(function (n) {
      n.size = Math.max(30, Math.min(100, n.size || 50));
      n.stage = n.stage || 'hypothesis';
      n.trend = n.trend || 'flat';
      return n;
    });
    d.links = d.links || [];
    d.axes = d.axes || [];
    d.blind = d.blind || [];
    d.pipeline = d.pipeline || [];
    d.kpi = d.kpi || {};
    d.honesty = d.honesty || { assumptions: 0, verified: 0, overturned: 0 };
    d.corpus = d.corpus || { raw: 0, unique: 0, review: 0, comment: 0 };
    return d;
  }

  /* ---------------- 入口 ---------------- */
  function mount(root) {
    if (!root) return;
    S.mount = root;
    var token = (S._token || 0) + 1;
    S._token = token;
    if (!S.data) {
      root.innerHTML = '<div class="op05" style="align-items:center;justify-content:center;color:#5f6f8a;font-size:12px">' +
        '<div style="padding:40px">正在读取今日需求快照…</div></div>';
    }
    loadData()
      .then(function (d) {
        if (token !== S._token) return;
        S.data = normalize(d);
        shell(root);
        observeResize();
        setTimeout(resize, 40);
        setTimeout(resize, 260);
      })
      .catch(function (e) {
        if (token !== S._token) return;
        root.innerHTML = '<div class="op05" style="align-items:center;justify-content:center">' +
          '<div style="padding:40px;color:#e2705e;font-size:12px;line-height:1.7">' +
          '读取 <b>./data/needs05.json</b> 失败：' + esc(e.message) + '<br>' +
          '<span style="color:#5f6f8a">05 页需要同目录下的 data/needs05.json（每日快照）。</span></div></div>';
      });
  }

  window.mountNeeds05 = mount;
  window.__op05 = S;
})();
