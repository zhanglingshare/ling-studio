'use strict';
/* 07 每日巡检 · 真实巡检数据渲染（关系图 / 矩阵 / 健康分 / 拍板闸门）
   数据来源：./audit-daily.json（scripts/design_audit.py 生成）。不伪造巡检结果。 */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';
  const APPROVAL_KEY = 'ling_audit_approvals_v1';
  const HANDOFF_KEY = 'ling_audit_handoff_v1';
  const DIM_SHORT = { '稳定性': '稳定', '布局': '布局', '排版': '排版', '对比度': '对比', '移动触控': '触控', '可达性': '可达', '动效': '动效', '内容': '内容' };
  const SEV_COLOR = { P0: '#ff6e5a', P1: '#ff8575', P2: '#ffc46b' };
  const state = { data: null, filter: 'all', picked: new Set(), openId: null, focusPage: null, approved: loadApprovals(), tasks: loadHandoffs(), directorReview: null, directorRole: 'art', directorBusy: false, reviewTried: false };

  function safeParse(raw, fallback) { try { const v = JSON.parse(raw || ''); return v == null ? fallback : v; } catch (e) { return fallback; } }
  function loadApprovals() { try { return safeParse(localStorage.getItem(APPROVAL_KEY), {}); } catch (e) { return {}; } }
  function loadHandoffs() { try { const a = safeParse(localStorage.getItem(HANDOFF_KEY), []); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveApprovals() { try { localStorage.setItem(APPROVAL_KEY, JSON.stringify(state.approved)); } catch (e) {} }
  function saveHandoffs() { try { localStorage.setItem(HANDOFF_KEY, JSON.stringify(state.tasks)); } catch (e) {} }
  function approvalKey(f) { return (state.data ? state.data.date : '') + ':' + f.id; }
  function isApproved(f) { return !!state.approved[approvalKey(f)]; }
  function toast(msg) {
    const el = $('toast'); if (!el) return;
    el.textContent = msg; el.hidden = false; clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 3200);
  }
  function worstSev(list) { if (list.some(x => x.severity === 'P0')) return 'P0'; if (list.some(x => x.severity === 'P1')) return 'P1'; if (list.some(x => x.severity === 'P2')) return 'P2'; return ''; }
  function nowStr() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  async function boot() {
    const list = $('auditList'); if (!list) return;
    try {
      if (location.protocol === 'file:') throw new Error('local');
      const r = await fetch('./audit-daily.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (!data || !Array.isArray(data.pages) || !Array.isArray(data.findings)) throw new Error('format');
      state.data = data;
      initFromData();
    } catch (e) {
      list.innerHTML = '<p class="ad-empty"><b>尚未收到真实巡检记录。</b><br>先运行 scripts/design_audit.py 生成 audit-daily.json；页面只展示真实记录，不伪造今日结果。已有方法库、12 个演示与实时咨询不受影响。</p>';
      $('auditSub').textContent = '暂无巡检数据 · 等待首次巡检写入 audit-daily.json';
      $('auditGraph').innerHTML = '';
      $('auditApprove').disabled = true;
    }
    await loadDirectorReview();
  }

  function initFromData() {
    const d = state.data, s = d.summary || {};
    const pages = d.pages, findings = d.findings;
    const counts = s.counts || {};
    const dateEl = $('auditDate');
    dateEl.textContent = d.date + ' ' + (d.generated_at || '').slice(11, 16) + ' / ' + (d.is_sample ? '示例' : '真实巡检');
    const st = $('auditStatus');
    st.textContent = (s.status || '待修');
    st.className = (s.status === '通过' ? '' : 'warn');
    $('auditSub').innerHTML = '<b>' + (s.pages_scanned || pages.length) + '</b> 个页面 <i>/</i> <b>' + ((s.views || 2) * (s.pages_scanned || pages.length)) + '</b> 张双端截图 <i>/</i> <b>' + (s.findings || findings.length) + '</b> 项偏差 <i>/</i> 勾选后由凌哥说<b>「同意」</b>，才沿传导链进调度中心派活。';
    $('auditGraphTag').textContent = 'RELATION MAP / ' + pages.length + ' PAGES × ' + (d.dimensions || []).length + ' DIMS';
    // keep only approvals for this audit date
    const validKeys = new Set(findings.map(approvalKey));
    Object.keys(state.approved).forEach(k => { if (!validKeys.has(k)) delete state.approved[k]; });

    renderFilters();
    renderList();
    renderGraph();
    renderMatrix();
    renderHealth();
    renderFooter();
    updateGate();
    renderDirectors();
    updateReviewMarkers();
  }

  function filteredFindings() {
    const f = state.data.findings.filter(x => state.filter === 'all' || x.severity === state.filter);
    return f.slice().sort((a, b) => {
      const so = { P0: 0, P1: 1, P2: 2 };
      return (so[a.severity] - so[b.severity]) || String(a.page_id).localeCompare(String(b.page_id)) || String(a.title).localeCompare(String(b.title));
    });
  }

  function renderFilters() {
    const wrap = $('auditFilters'); if (!wrap) return;
    wrap.querySelectorAll('button').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === state.filter));
      btn.onclick = () => { state.filter = btn.dataset.filter; renderFilters(); renderList(); };
    });
  }

  function renderList() {
    const list = $('auditList'); if (!list) return;
    const keptScroll = list.scrollTop;
    const rows = filteredFindings();
    if (!rows.length) { list.innerHTML = '<p class="ad-empty">该筛选条件下暂无偏差记录。</p>'; return; }
    list.innerHTML = rows.map(f => {
      const ap = isApproved(f);
      const picked = state.picked.has(f.id);
      const shot = f.screenshot ? '<a target="_blank" rel="noopener" href="' + esc(f.screenshot) + '">证据截图 ↗</a>' : '<span>无截图证据</span>';
      const vp = f.viewport || '';
      return '<article class="afind' + (picked ? ' pick' : '') + (ap ? ' approved' : '') + (state.openId === f.id ? ' open' : '') + '" data-id="' + esc(f.id) + '" data-page="' + esc(f.page_id) + '">' +
        '<button type="button" class="ad-check" aria-pressed="' + (picked || ap) + '" aria-label="' + (ap ? '已同意' : '选择 ' + esc(f.title)) + '"' + (ap ? ' disabled' : '') + '><span class="bx">' + ((picked || ap) ? '<svg viewBox="0 0 10 10" fill="none"><path d="M1.7 5.2 4 7.5 8.4 2.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '') + '</span></button>' +
        '<div class="afind-main" data-toggle="1">' +
          '<div class="meta"><span class="ad-sev ' + esc(f.severity) + '">' + esc(f.severity) + '</span><span class="ad-dimtag">' + esc(f.dimension) + '</span><span class="ad-pg">' + esc(f.page_id) + ' ' + esc(f.page_name) + (vp ? ' · ' + esc(vp) : '') + '</span>' + (ap ? '<span class="ad-approved">已同意</span>' : '') + '</div>' +
          '<h4>' + esc(f.title) + '</h4>' +
          '<p class="sug">' + esc(f.suggestion) + '</p>' +
          '<div class="det"><div><b>实测：</b>' + esc(f.detail) + '</div><div style="margin-top:4px"><b>验收：</b>' + esc(f.acceptance) + '</div><div style="margin-top:5px">' + shot + '</div></div>' +
        '</div>' +
      '</article>';
    }).join('');
    list.scrollTop = keptScroll;
  }

  function handleListClick(e) {
    const btn = e.target.closest('.ad-check');
    if (btn) {
      e.stopPropagation();
      const row = btn.closest('.afind'); if (!row) return;
      const id = row.dataset.id;
      const f = state.data.findings.find(x => x.id === id); if (!f || isApproved(f)) return;
      if (state.picked.has(id)) state.picked.delete(id); else state.picked.add(id);
      state.focusPage = f.page_id;
      state.openId = state.picked.has(id) ? id : state.openId;
      renderList(); renderGraph(); updateGate();
      return;
    }
    const main = e.target.closest('[data-toggle]');
    if (!main) return;
    const row = main.closest('.afind'); if (!row) return;
    const id = row.dataset.id;
    state.openId = state.openId === id ? null : id;
    const f = state.data.findings.find(x => x.id === id);
    if (f) state.focusPage = f.page_id;
    renderList(); renderGraph();
  }

  /* ---------- SVG relation graph ---------- */
  function renderGraph() {
    const svg = $('auditGraph'); if (!svg || !state.data) return;
    svg.innerHTML = '';
    const data = state.data, dims = data.dimensions || [], pages = data.pages, findings = data.findings;
    const W = 780, H = 610, cx = 390, cy = 312;
    const RX = 232, RY = 204, DRX = 118, DRY = 91;
    const add = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); (parent || svg).appendChild(el); return el; };
    const text = (x, y, t, size, fill, extra, parent) => { const a = Object.assign({ x, y, 'font-family': 'system-ui,-apple-system,"Noto Sans CJK SC","PingFang SC",sans-serif', 'font-size': size, fill }, extra || {}); const el = add('text', a, parent); el.textContent = t; return el; };
    const mono = (x, y, t, size, fill, extra, parent) => { const a = Object.assign({ x, y, 'font-family': 'ui-monospace,SFMono-Regular,Menlo,monospace', 'font-size': size, fill }, extra || {}); const el = add('text', a, parent); el.textContent = t; return el; };
    const defs = add('defs', {});
    const glow = add('filter', { id: 'adNodeGlow', x: '-80%', y: '-80%', width: '260%', height: '260%' }, defs);
    add('feGaussianBlur', { stdDeviation: '7', result: 'b' }, glow);
    const merge = add('feMerge', {}, glow); add('feMergeNode', { in: 'b' }, merge); add('feMergeNode', { in: 'SourceGraphic' }, merge);

    // concentric rings
    [84, 154, 224, 288].forEach((r, i) => add('circle', { cx, cy, r, fill: 'none', stroke: 'rgba(255,255,255,' + (i === 3 ? '.06' : '.045') + ')', 'stroke-width': 1, 'stroke-dasharray': i === 2 ? '2 7' : 'none' }));
    add('ellipse', { cx, cy, rx: RX, ry: RY, fill: 'none', stroke: 'rgba(255,255,255,.055)', 'stroke-width': 1, 'stroke-dasharray': '3 9' });
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r1 = 292, r2 = i % 6 === 0 ? 300 : 296; add('line', { x1: cx + Math.cos(a) * r1, y1: cy + Math.sin(a) * r1, x2: cx + Math.cos(a) * r2, y2: cy + Math.sin(a) * r2, stroke: 'rgba(255,255,255,.12)', 'stroke-width': 1 }); }
    // crosshair ticks
    add('line', { x1: 18, y1: cy, x2: 28, y2: cy, stroke: 'rgba(255,255,255,.16)' });
    add('line', { x1: W - 28, y1: cy, x2: W - 18, y2: cy, stroke: 'rgba(255,255,255,.16)' });

    const pageBy = {}; pages.forEach((p, i) => { pageBy[p.id] = Object.assign({}, p, { idx: i }); });
    const ppos = {}; const pList = pages.map((p, i) => {
      const ang = (-90 + i * 360 / pages.length) * Math.PI / 180;
      const x = cx + Math.cos(ang) * RX, y = cy + Math.sin(ang) * RY;
      ppos[p.id] = [x, y, ang];
      return { p, x, y, ang, i };
    });
    const dpos = {};
    dims.forEach((d, i) => {
      const ang = (-90 + i * 360 / Math.max(8, dims.length)) * Math.PI / 180;
      dpos[d] = [cx + Math.cos(ang) * DRX, cy + Math.sin(ang) * DRY, ang];
    });
    // map page + dim -> findings aggregate
    const edges = {};
    findings.forEach(f => {
      const k = f.page_id + '|' + f.dimension;
      if (!edges[k]) edges[k] = { page: f.page_id, dim: f.dimension, sev: f.severity, n: 0 };
      edges[k].n++;
      if (({ P0: 0, P1: 1, P2: 2 }[f.severity]) < ({ P0: 0, P1: 1, P2: 2 }[edges[k].sev])) edges[k].sev = f.severity;
    });
    const focus = state.focusPage;

    // dashed spokes hub -> pages (design system language)
    pList.forEach(({ p, x, y }) => {
      add('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: 'rgba(140,164,190,.12)', 'stroke-width': 1, 'stroke-dasharray': '2 6' });
    });
    // hub -> dims
    dims.forEach(d => { const [x, y] = dpos[d]; add('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: 'rgba(255,154,82,.14)', 'stroke-width': 1, 'stroke-dasharray': '3 5' }); });

    // page -> dimension edges
    Object.values(edges).forEach(e => {
      const p = ppos[e.page], d = dpos[e.dim]; if (!p || !d) return;
      const dimmed = focus && focus !== e.page;
      const col = SEV_COLOR[e.sev] || '#8899aa';
      const sw = e.sev === 'P1' ? 2.2 : e.sev === 'P2' ? 1.4 : 2.7;
      add('line', { x1: p[0], y1: p[1], x2: d[0], y2: d[1], stroke: col, 'stroke-width': sw, 'stroke-opacity': dimmed ? '.1' : (e.sev === 'P1' ? '.76' : '.55'), 'stroke-linecap': 'round' });
      if (!dimmed) {
        const t = 0.52;
        add('circle', { cx: p[0] + (d[0] - p[0]) * t, cy: p[1] + (d[1] - p[1]) * t, r: e.sev === 'P1' ? 3.2 : 2.6, fill: col, filter: 'url(#adNodeGlow)' });
      }
    });

    // center hub
    add('circle', { cx, cy, r: 50, fill: 'rgba(8,16,28,.94)', stroke: 'rgba(255,154,82,.44)', 'stroke-width': 1 });
    add('circle', { cx, cy, r: 60, fill: 'none', stroke: 'rgba(255,154,82,.14)', 'stroke-width': 1, 'stroke-dasharray': '2 5' });
    mono(cx, cy - 18, '07 AUDIT', 8, '#ffb375', { 'text-anchor': 'middle', 'letter-spacing': '1.2' });
    text(cx, cy - 1, '巡检中枢', 14, '#f2f6fa', { 'text-anchor': 'middle', 'font-weight': 700 });
    mono(cx, cy + 15, (data.summary && data.summary.findings != null ? data.summary.findings : findings.length) + ' 偏差 / ' + pages.length + ' 页', 7.5, '#7a8fa4', { 'text-anchor': 'middle' });
    mono(cx, cy + 28, '健康分 ' + ((data.summary && data.summary.health) || '—'), 8.2, '#ffb375', { 'text-anchor': 'middle' });

    // inner dimension nodes
    dims.forEach(d => {
      const [x, y, ang] = dpos[d];
      const count = findings.filter(f => f.dimension === d).length;
      const active = count > 0;
      add('circle', { cx: x, cy: y, r: active ? 5.3 : 3.5, fill: active ? '#ffc46b' : '#3f556a', stroke: active ? 'rgba(255,196,107,.35)' : 'none', 'stroke-width': 4 });
      const cos = Math.cos(ang), sin = Math.sin(ang);
      const lx = x + (cos > .35 ? 8 : cos < -.35 ? -8 : 0), ly = y + (sin > .35 ? 15 : sin < -.35 ? -9 : 3);
      mono(lx, ly, DIM_SHORT[d] || d, 9.4, active ? '#ffe0b0' : '#6b8198', { 'text-anchor': cos > .35 ? 'start' : cos < -.35 ? 'end' : 'middle' });
    });

    // outer page nodes
    pList.forEach(({ p, x, y, ang }) => {
      const list = findings.filter(f => f.page_id === p.id);
      const sev = worstSev(list);
      const col = SEV_COLOR[sev] || '#5f7a92';
      const r = 17 + Math.min(4, list.length) * 2;
      const isFocus = focus === p.id;
      const otherFocus = focus && focus !== p.id;
      if (sev) {
        add('circle', { cx: x, cy: y, r: r + 8, fill: 'none', stroke: col, 'stroke-opacity': isFocus ? '.72' : '.22', 'stroke-width': 1, 'stroke-dasharray': '2 4' });
        add('circle', { cx: x, cy: y, r, fill: 'rgba(8,15,26,.96)', stroke: col, 'stroke-width': isFocus ? 2.4 : 1.5, filter: 'url(#adNodeGlow)', opacity: otherFocus ? .55 : 1 });
      } else {
        add('circle', { cx: x, cy: y, r, fill: 'rgba(8,15,26,.94)', stroke: 'rgba(130,152,176,.36)', 'stroke-width': 1, opacity: otherFocus ? .5 : 1 });
      }
      const g = add('g', { 'data-node': 'page:' + p.id, tabindex: '0', role: 'button', 'aria-label': p.id + ' ' + p.name + '，' + list.length + ' 项偏差' });
      // make the whole group capture clicks by adding transparent hit circle
      add('circle', { cx: x, cy: y, r: r + 6, fill: 'transparent' }, g);
      mono(x, y + 3.5, p.id, sev ? 10.5 : 9.5, sev ? col : '#8ca0b4', { 'text-anchor': 'middle', 'font-weight': 600, opacity: otherFocus ? .55 : 1 }, g);
      if (list.length) {
        add('circle', { cx: x + r * .82, cy: y - r * .82, r: 7.2, fill: col }, g);
        mono(x + r * .82, y - r * .82 + 2.8, String(list.length), 7.6, '#120c08', { 'text-anchor': 'middle', 'font-weight': 700 }, g);
      }
      // labels outward
      const cos = Math.cos(ang), sin = Math.sin(ang);
      let anchor = 'middle', lx = x, ly = y + r + 16;
      if (cos > .35) { anchor = 'start'; lx = x + r + 8; ly = y + 4; }
      else if (cos < -.35) { anchor = 'end'; lx = x - r - 8; ly = y + 4; }
      else if (sin < -.35) { ly = y - r - 11; }
      else { ly = y + r + 16; }
      text(lx, ly, p.name, 12.5, sev ? '#eff5fb' : '#9fb3c6', { 'text-anchor': anchor, 'font-weight': sev ? 650 : 500, opacity: otherFocus ? .5 : 1 }, g);
      mono(lx, ly + 14, list.length ? (sev + ' / ' + list.length + ' 项') : 'PASS', 8.4, sev ? col : '#5f7890', { 'text-anchor': anchor, 'letter-spacing': '.03em', opacity: otherFocus ? .5 : 1 }, g);
      if (isFocus) add('circle', { cx: x, cy: y, r: r + 15, fill: 'none', stroke: 'rgba(255,154,82,.7)', 'stroke-width': 1, 'stroke-dasharray': '3 4' });
    });

    mono(18, 24, '07 / AUDIT GRAPH', 8.2, '#6a8096', { 'letter-spacing': '1.2' });
    mono(18, 39, 'EDGE = FINDING · SIZE = COUNT', 7.2, '#43586d', { 'letter-spacing': '.7' });
    mono(W - 18, 24, (data.date || '') + ' / SCAN', 8.2, '#6a8096', { 'text-anchor': 'end', 'letter-spacing': '.6' });
    const f = pList.find(x => x.p.id === focus);
    const narrow = window.innerWidth <= 640;
    $('auditGraphState').textContent = focus && f ? ('聚焦 ' + f.p.id + ' ' + f.p.name + ' · 再点一次返回') : (narrow ? '左右滑动看全图 · 点击页面聚焦' : '点击节点聚焦 · 点击列表展开证据');

    svg.querySelectorAll('[data-node]').forEach(g => {
      const fn = () => {
        const id = g.getAttribute('data-node').split(':')[1];
        state.focusPage = state.focusPage === id ? null : id;
        if (state.focusPage) state.openId = (state.data.findings.find(x => x.page_id === id) || {}).id || state.openId;
        renderGraph();
        if (state.focusPage) {
          const row = document.querySelector('.afind[data-page="' + CSS.escape(id) + '"]');
          if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      };
      g.addEventListener('click', fn);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
    });
  }

  function renderMatrix() {
    const el = $('auditMatrix'); if (!el || !state.data) return;
    const dims = state.data.dimensions || [];
    const pages = state.data.pages;
    const findBy = {};
    state.data.findings.forEach(f => {
      const k = f.page_id + '|' + f.dimension;
      if (!findBy[k]) findBy[k] = [];
      findBy[k].push(f);
    });
    el.innerHTML = '<span></span>' + dims.map(d => '<span class="ad-mcol">' + esc(DIM_SHORT[d] || d) + '</span>').join('') +
      pages.map(p => {
        const worst = p.counts && (p.counts.P1 > 0 || p.counts.P0 > 0);
        return '<span class="ad-mlabel" title="' + esc(p.id + ' ' + p.name) + '"><i class="' + (worst ? 'warn' : '') + '"></i>' + esc(p.id) + ' ' + esc(p.name) + '</span>' +
          dims.map(d => {
            const arr = findBy[p.id + '|' + d] || [];
            if (!arr.length) return '<span class="ad-cell pass" title="' + esc(p.name + ' · ' + d + '：通过') + '">·</span>';
            const sev = worstSev(arr);
            const cls = sev === 'P1' || sev === 'P0' ? 'p1' : 'p2';
            return '<span class="ad-cell ' + cls + '" title="' + esc(p.name + ' · ' + d + '：' + arr.length + ' 项 ' + sev) + '">' + arr.length + '</span>';
          }).join('');
      }).join('');
  }

  function renderHealth() {
    const el = $('auditHealth'); if (!el || !state.data) return;
    const pages = state.data.pages.slice().sort((a, b) => (b.health || 0) - (a.health || 0));
    el.innerHTML = pages.map(p => {
      const h = Math.max(0, Math.min(100, Number(p.health || 0)));
      const cls = p.counts && p.counts.P0 ? 'bad' : (p.counts && p.counts.P1 ? 'warn' : '');
      return '<span class="ad-hname" title="' + esc(p.name) + '">' + esc(p.id) + '</span><span class="ad-hbar" title="' + esc(p.name + ' 健康分 ' + h) + '"><i class="' + cls + '" style="width:' + h + '%"></i></span><span class="ad-hnum">' + h + '</span>';
    }).join('');
  }

  function renderFooter() {
    const d = state.data, s = d.summary || {}, c = s.counts || {};
    const shots = (s.pages_scanned || d.pages.length) * (s.views || 2);
    const hasRev = hasCurrentReview();
    $('auditMetrics').innerHTML =
      '<span><b>' + shots + '</b> 截图 / 双端</span>' +
      '<span><b class="cy">' + d.pages.length + '</b> 页面</span>' +
      '<span><b class="or">' + (s.findings != null ? s.findings : d.findings.length) + '</b> 项偏差</span>' +
      '<span><b class="or">P1 ' + (c.P1 || 0) + '</b> / <b>P2 ' + (c.P2 || 0) + '</b></span>' +
      '<span><b class="mt">0</b> 巡检模型 · <b class="cy">' + (hasRev ? '3' : '0') + '</b> 总监调用</span>' +
      '<span><b>¥0</b> 按量付费</span>' +
      '<span><b>' + (s.health != null ? s.health : '—') + '</b> 平均健康分</span>';
    if (hasRev) {
      const t = String(state.directorReview.generated_at || '').slice(11, 16);
      $('auditFootnote').innerHTML = '真实巡检 · <b>双总监方舟视觉复核 ' + esc(t) + ' · 随每日巡检重生成</b>';
    } else {
      $('auditFootnote').innerHTML = '真实巡检 · <b>' + esc((s.vision_review && s.vision_review.note) || '确定性检查') + '</b>';
    }
  }

  /* ---------- live dual-director review ---------- */
  function hasCurrentReview() {
    const rev = state.directorReview, d = state.data;
    return !!(rev && rev.directors && d && rev.date === d.date);
  }

  function updateReviewMarkers() {
    const d = state.data; if (!d) return;
    const s = d.summary || {};
    const has = hasCurrentReview();
    const gen = $('auditGen');
    if (gen) gen.textContent = '· 健康分 ' + (s.health == null ? '—' : s.health) + ' · 双总监 ' + (has ? '已重看' : '待重看');
  }

  function pageName(pid) {
    const p = state.data && (state.data.pages || []).find(x => String(x.id) === String(pid));
    return p ? p.name : '';
  }

  function setDirectorCardState(rev) {
    const els = { art: document.querySelector('#artRole .state'), motion: document.querySelector('#motionRole .state') };
    if (!rev || !rev.directors) {
      const txt = state.directorBusy ? '方舟正在读图…' : (state.reviewTried ? '今日观察待生成' : '正在读取今日观察…');
      Object.keys(els).forEach(k => { if (els[k]) els[k].textContent = txt; });
      return;
    }
    if (els.art && rev.directors.art) els.art.textContent = rev.directors.art.now || '此刻正在看今日巡检';
    if (els.motion && rev.directors.motion) els.motion.textContent = rev.directors.motion.now || '此刻正在看今日巡检';
  }

  function shotForPage(pid, vp) {
    const d = state.data; if (!d) return null;
    const p = (d.pages || []).find(x => String(x.id) === String(pid));
    if (p) {
      const rel = p.shots && p.shots[vp || 'desktop'];
      if (rel) return { rel: rel, page: String(pid), name: p.name || '', viewport: vp || 'desktop' };
    }
    const wantMobile = vp === 'mobile';
    const f = (d.findings || []).find(f => String(f.page_id) === String(pid) && f.screenshot && (wantMobile ? /mobile/i.test(f.screenshot) : !/mobile/i.test(f.screenshot)));
    if (f) return { rel: f.screenshot, page: String(pid), name: f.page_name || (p && p.name) || '', viewport: vp || 'desktop' };
    return null;
  }

  function reviewFrames(rev) {
    const seen = {}, out = [];
    const imgs = rev && rev.inputs && Array.isArray(rev.inputs.images) ? rev.inputs.images : [];
    imgs.forEach((im, i) => {
      const sh = shotForPage(String(im.page || ''), im.viewport || 'desktop');
      if (sh && !seen[sh.rel] && out.length < 4) {
        out.push(Object.assign({}, sh, { label: im.label || String.fromCharCode(65 + i), desc: im.desc || '' }));
        seen[sh.rel] = true;
      }
    });
    if (out.length < 4 && state.data) {
      chooseReviewShots(state.data).forEach(s => {
        if (out.length >= 4 || seen[s.rel]) return;
        out.push(Object.assign({}, s, { name: pageName(s.page) }));
        seen[s.rel] = true;
      });
    }
    return out.slice(0, 4);
  }

  function setLensImage(imgEl, shot) {
    if (!imgEl) return;
    if (shot && shot.rel) {
      const url = new URL(shot.rel, location.href).href;
      if (imgEl.getAttribute('src') !== url) imgEl.src = url;
      imgEl.hidden = false;
    } else {
      imgEl.removeAttribute('src'); imgEl.hidden = true;
    }
  }

  function setPin(el, on, text, title) {
    if (!el) return;
    el.hidden = !on;
    if (on) { el.textContent = text; el.title = title || ''; }
    else el.removeAttribute('title');
  }

  function renderDirectorStage(rev) {
    const art = shotForPage('06', 'desktop') || shotForPage('07', 'desktop');
    const motion = shotForPage('07', 'desktop') || shotForPage('06', 'desktop');
    setLensImage($('dirArtShot'), art);
    setLensImage($('dirMotionShot'), motion);
    const artName = art ? (art.name || pageName(art.page) || art.page) : '';
    const motionName = motion ? (motion.name || pageName(motion.page) || motion.page) : '';
    const aTag = $('dirArtLensTag'), mTag = $('dirMotionLensTag'), aCap = $('dirArtLensCap'), mCap = $('dirMotionLensCap');
    if (aTag) aTag.textContent = art ? ('ART LENS · ' + art.page + ' ' + artName + ' / ' + String(art.viewport || 'desktop').toUpperCase()) : 'ART LENS · 等待今日截图';
    if (mTag) mTag.textContent = motion ? ('MOTION LENS · ' + motion.page + ' ' + motionName + ' / ' + String(motion.viewport || 'desktop').toUpperCase()) : 'MOTION LENS · 等待今日截图';
    if (aCap) aCap.innerHTML = art ? ('<b>' + esc(art.page) + '</b> / ' + esc(artName) + ' · ' + esc(String(art.viewport || 'desktop').toUpperCase())) : '';
    if (mCap) mCap.innerHTML = motion ? ('<b>' + esc(motion.page) + '</b> / ' + esc(motionName) + ' · ' + esc(String(motion.viewport || 'desktop').toUpperCase())) : '';

    const artSugs = rev && rev.directors && rev.directors.art && Array.isArray(rev.directors.art.suggestions) ? rev.directors.art.suggestions : [];
    const motionSugs = rev && rev.directors && rev.directors.motion && Array.isArray(rev.directors.motion.suggestions) ? rev.directors.motion.suggestions : [];
    const artPinOn = art && String(art.page) === '06';
    const motionPinOn = motion && String(motion.page) === '07';
    setPin($('dirArtPin1'), !!(artPinOn && artSugs[0]), 'A1', artSugs[0] && artSugs[0].action);
    setPin($('dirArtPin2'), !!(artPinOn && artSugs[1]), 'A2', artSugs[1] && artSugs[1].action);
    setPin($('dirMotionPin1'), !!(motionPinOn && motionSugs[0]), 'M1', motionSugs[0] && motionSugs[0].action);
    setPin($('dirMotionPin2'), !!(motionPinOn && motionSugs[1]), 'M2', motionSugs[1] && motionSugs[1].action);

    const score = rev && rev.ai_flavor_score != null && rev.ai_flavor_score !== '' ? Number(rev.ai_flavor_score) : null;
    const scoreEl = $('dirFlavorScore'), arcEl = $('dirFlavorArc'), subEl = $('dirFlavorSub');
    if (scoreEl) scoreEl.textContent = score == null || isNaN(score) ? '—' : String(score);
    if (arcEl) {
      const C = 2 * Math.PI * 76;
      const frac = score == null || isNaN(score) ? 0 : Math.max(0, Math.min(1, score / 2));
      arcEl.setAttribute('stroke-dasharray', (C * frac).toFixed(1) + ' ' + C.toFixed(1));
    }
    const frames = reviewFrames(rev);
    const imgN = frames.length || ((rev && rev.inputs && rev.inputs.images && rev.inputs.images.length) || (state.data && state.data.summary && state.data.summary.pages_scanned) || '—');
    const findN = rev && rev.inputs && rev.inputs.findings != null ? rev.inputs.findings : ((state.data && state.data.summary && state.data.summary.findings) || '—');
    if (subEl) subEl.textContent = imgN + ' F · ' + findN + ' Δ';
  }

  function fmtDirectorHeadline(text) {
    const t = String(text == null ? '—' : text).trim();
    const i = t.search(/[，,；;：:。]/);
    if (i > 0 && i < t.length - 1) return esc(t.slice(0, i + 1)) + '<em>' + esc(t.slice(i + 1)) + '</em>';
    return esc(t);
  }

  function renderOrbit(rev) {
    const svg = $('dirOrbitSvg'), metaEl = $('dirOrbitMeta'), framesEl = $('dirOrbitFrames');
    if (!svg) return;
    const d = state.data;
    if (!d) { svg.innerHTML = ''; if (metaEl) metaEl.textContent = '等待巡检数据'; if (framesEl) framesEl.innerHTML = ''; return; }
    const pages = d.pages || [];
    const roleSugs = role => (rev && rev.directors && rev.directors[role] && Array.isArray(rev.directors[role].suggestions)) ? rev.directors[role].suggestions : [];
    const orderFor = role => { const out = []; roleSugs(role).forEach(s => { const id = String(s.page || ''); if (id && !out.includes(id)) out.push(id); }); return out; };
    const artOrder = orderFor('art'), motionOrder = orderFor('motion');
    const artSet = new Set(artOrder), motionSet = new Set(motionOrder);
    if (metaEl) metaEl.textContent = (artOrder.length || motionOrder.length)
      ? ((artOrder.length ? artOrder.join(' / ') + ' 美术关注' : '美术关注待生成') + ' · ' + (motionOrder.length ? motionOrder.join(' / ') + ' 交互关注' : '交互关注待生成'))
      : '等待双总监观察';

    const C = { art: '#ff9a52', motion: '#74ddff', mint: '#6fe3b6', amber: '#ffc46b', red: '#ff8575', dim: '#697a8e' };
    const X = 600, Y = 268;
    const POS = {
      '06': [430, 162, 43], '04': [360, 350, 32], '07': [600, 444, 39], '00': [506, 88, 32],
      '02': [790, 98, 30], '05': [888, 262, 34], '03': [810, 426, 28], '01': [464, 430, 27], '总': [706, 486, 25]
    };
    const nodes = pages.map((p, idx) => {
      const id = String(p.id);
      let xy = POS[id];
      if (!xy) {
        const ang = (-90 + idx * (360 / Math.max(1, pages.length))) * Math.PI / 180;
        xy = [Math.round(X + Math.cos(ang) * 210), Math.round(Y + Math.sin(ang) * 150), 29];
      }
      const c = p.counts || {};
      const bits = [];
      if (c.P0) bits.push('P0×' + c.P0);
      if (c.P1) bits.push('P1×' + c.P1);
      if (c.P2) bits.push('P2×' + c.P2);
      const delta = bits.length ? bits.join(' · ') : '无偏差';
      const isArt = artSet.has(id), isMotion = motionSet.has(id);
      const healthVal = typeof p.health === 'number' ? p.health : Number(p.health || 0);
      const color = isArt ? C.art : (isMotion ? C.motion : (healthVal >= 94 ? C.mint : (healthVal >= 88 ? C.amber : C.red)));
      return { id: id, name: p.name || '', x: xy[0], y: xy[1], r: xy[2], health: p.health == null ? '—' : p.health, delta: delta, isArt: isArt, isMotion: isMotion, color: color, both: isArt && isMotion };
    });

    const arcPath = (r, a0, a1) => {
      const p0 = [X + r * Math.cos(a0 * Math.PI / 180), Y + r * Math.sin(a0 * Math.PI / 180)];
      const p1 = [X + r * Math.cos(a1 * Math.PI / 180), Y + r * Math.sin(a1 * Math.PI / 180)];
      return 'M ' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A ' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
    };
    let out = '<defs>' +
      '<filter id="drGlow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="drSoft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>' +
      '<radialGradient id="drCoreBg" cx="50%" cy="42%" r="65%"><stop offset="0" stop-color="#172433"/><stop offset=".65" stop-color="#08111c"/><stop offset="1" stop-color="#050a11"/></radialGradient>' +
      '<linearGradient id="drArcO" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a52"/><stop offset="1" stop-color="#ffb680"/></linearGradient>' +
      '<linearGradient id="drArcC" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74ddff"/><stop offset="1" stop-color="#b9f2ff"/></linearGradient>' +
      '</defs>';

    // orbit web
    [108, 184, 254].forEach((r, i) => { out += '<circle cx="' + X + '" cy="' + Y + '" r="' + r + '" fill="none" stroke="rgba(150,190,225,.14)" stroke-width="' + (i === 1 ? 1 : .8) + '"' + (i === 1 ? ' stroke-dasharray="2 7"' : '') + '/>'; });
    out += '<circle cx="' + X + '" cy="' + Y + '" r="292" fill="none" stroke="rgba(140,178,214,.1)" stroke-width="1"/>';
    out += '<ellipse cx="' + X + '" cy="' + Y + '" rx="288" ry="108" fill="none" stroke="rgba(255,154,82,.16)" stroke-width="1" transform="rotate(-18 ' + X + ' ' + Y + ')"/>';
    out += '<ellipse cx="' + X + '" cy="' + Y + '" rx="288" ry="108" fill="none" stroke="rgba(116,221,255,.16)" stroke-width="1" transform="rotate(21 ' + X + ' ' + Y + ')"/>';
    for (let a = 0; a < 360; a += 6) {
      const rad = a * Math.PI / 180, r1 = 282, r2 = a % 30 === 0 ? 294 : 288;
      out += '<line x1="' + (X + Math.cos(rad) * r1).toFixed(1) + '" y1="' + (Y + Math.sin(rad) * r1).toFixed(1) + '" x2="' + (X + Math.cos(rad) * r2).toFixed(1) + '" y2="' + (Y + Math.sin(rad) * r2).toFixed(1) + '" stroke="rgba(160,195,228,.24)" stroke-width="' + (a % 30 === 0 ? 1.1 : .6) + '"/>';
    }

    // base web core -> pages
    nodes.forEach(n => {
      const dx = n.x - X, dy = n.y - Y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      out += '<line x1="' + (X + ux * 62).toFixed(1) + '" y1="' + (Y + uy * 62).toFixed(1) + '" x2="' + (n.x - ux * (n.r + 4)).toFixed(1) + '" y2="' + (n.y - uy * (n.r + 4)).toFixed(1) + '" stroke="rgba(140,176,212,.17)" stroke-width="1" stroke-dasharray="2 5"/>';
    });

    // coloured focus links core -> focused pages
    const focusLine = (id, color, side) => {
      const n = nodes.find(z => z.id === String(id)); if (!n) return '';
      const dx = n.x - X, dy = n.y - Y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      const px = -uy * side, py = ux * side;
      const x1 = X + ux * 60 + px, y1 = Y + uy * 60 + py;
      const x2 = n.x - ux * (n.r + 6) + px, y2 = n.y - uy * (n.r + 6) + py;
      return '<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="5" opacity=".12" filter="url(#drSoft)"/>' +
             '<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" fill="none" stroke="' + color + '" stroke-width="1.7" opacity=".86" stroke-linecap="round"/>';
    };
    artOrder.forEach((id, i) => { out += focusLine(id, C.art, nodes.some(n => n.id === String(id) && n.isMotion) ? -4 : 0, i); });
    motionOrder.forEach((id) => { out += focusLine(id, C.motion, nodes.some(n => n.id === String(id) && n.isArt) ? 4 : 0); });

    // central verdict core (above the connector web)
    const scoreRaw = rev && rev.ai_flavor_score != null && rev.ai_flavor_score !== '' ? Number(rev.ai_flavor_score) : null;
    const scoreTxt = scoreRaw == null || isNaN(scoreRaw) ? '—' : String(scoreRaw);
    const findN = rev && rev.inputs && rev.inputs.findings != null ? rev.inputs.findings : ((d.summary && d.summary.findings) || '—');
    const imgN = (rev && rev.inputs && rev.inputs.images && rev.inputs.images.length) || reviewFrames(rev).length || '—';
    out += '<circle cx="' + X + '" cy="' + Y + '" r="92" fill="#040810" opacity=".72" filter="url(#drSoft)"/>';
    out += '<circle cx="' + X + '" cy="' + Y + '" r="65" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="1" stroke-dasharray="1 5"/>';
    out += '<circle cx="' + X + '" cy="' + Y + '" r="56" fill="url(#drCoreBg)" stroke="rgba(255,255,255,.22)" stroke-width="1.2"/>';
    out += '<path d="' + arcPath(72, -160, -22) + '" fill="none" stroke="url(#drArcO)" stroke-width="2.8" stroke-linecap="round" filter="url(#drGlow)"/>';
    out += '<path d="' + arcPath(72, -15, 158) + '" fill="none" stroke="url(#drArcC)" stroke-width="2.8" stroke-linecap="round" filter="url(#drGlow)"/>';
    out += '<text x="' + X + '" y="' + (Y - 11) + '" text-anchor="middle" fill="#9aa7b7" font-size="9" font-weight="600" letter-spacing="2" font-family="ui-monospace,Menlo,monospace">AI 廉价感</text>';
    out += '<text x="' + X + '" y="' + (Y + 22) + '" text-anchor="middle" fill="#ffffff" font-size="31" font-weight="700" letter-spacing="-1.5" font-family="DejaVu Sans,system-ui,sans-serif">' + esc(scoreTxt) + '<tspan font-size="14" font-weight="400" fill="#8190a1">/2</tspan></text>';
    out += '<text x="' + X + '" y="' + (Y + 39) + '" text-anchor="middle" fill="#8090a3" font-size="8" letter-spacing=".6" font-family="ui-monospace,Menlo,monospace">' + esc(imgN) + 'F · ' + esc(findN) + 'Δ · 2 VOICES</text>';

    // page nodes
    nodes.forEach(n => {
      out += '<g data-orbit-page="' + esc(n.id) + '" tabindex="0" role="button" aria-label="聚焦 ' + esc(n.id) + ' ' + esc(n.name) + '，健康分 ' + esc(String(n.health)) + '，' + esc(n.delta) + '" style="cursor:pointer;outline:none">';
      out += '<circle cx="' + n.x + '" cy="' + (n.y + n.r * .55) + '" r="' + (n.r + 24) + '" fill="rgba(0,0,0,0)" pointer-events="all"/>';
      if (n.isArt || n.isMotion) out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.r + 13) + '" fill="' + n.color + '" opacity=".10" filter="url(#drSoft)"/>';
      if (n.both) out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.r + 11) + '" fill="none" stroke="' + C.motion + '" stroke-width="1.2" opacity=".66" stroke-dasharray="8 7" transform="rotate(-35 ' + n.x + ' ' + n.y + ')"/>';
      else if (n.isArt || n.isMotion) out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.r + 7) + '" fill="none" stroke="' + n.color + '" stroke-width="1" opacity=".42" stroke-dasharray="2 5"/>';
      out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + n.r + '" fill="#06101a" stroke="' + n.color + '" stroke-width="1.6"/>';
      out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.r - 6) + '" fill="none" stroke="rgba(255,255,255,.11)" stroke-width="1"/>';
      out += '<text x="' + n.x + '" y="' + (n.y + Math.max(7, n.r * .28)).toFixed(1) + '" text-anchor="middle" fill="#f3f5f7" font-size="' + Math.max(16, n.r * .5) + '" font-weight="700" letter-spacing="-.7" font-family="DejaVu Sans,system-ui,sans-serif">' + esc(String(n.health)) + '</text>';
      out += '<circle cx="' + n.x + '" cy="' + (n.y - n.r - 1) + '" r="11" fill="#060c14" stroke="' + n.color + '" stroke-width="1.2"/>';
      out += '<text x="' + n.x + '" y="' + (n.y - n.r + 2.5) + '" text-anchor="middle" fill="' + n.color + '" font-size="8.5" font-weight="700" font-family="DejaVu Sans Mono,Menlo,monospace">' + esc(n.id) + '</text>';
      out += '<text x="' + n.x + '" y="' + (n.y + n.r + 15) + '" text-anchor="middle" fill="#eef2f6" font-size="11.5" font-weight="700">' + esc(n.name) + '</text>';
      out += '<text x="' + n.x + '" y="' + (n.y + n.r + 27) + '" text-anchor="middle" fill="' + ((n.isArt || n.isMotion) ? n.color : '#7e8c9d') + '" font-size="8" letter-spacing=".4" font-family="DejaVu Sans Mono,Menlo,monospace">' + esc(n.delta) + '</text>';
      out += '</g>';
    });
    svg.innerHTML = out;

    if (framesEl) {
      const frames = reviewFrames(rev);
      framesEl.innerHTML = frames.map(f => {
        const id = String(f.page), artF = artSet.has(id), moF = motionSet.has(id);
        const fc = artF ? C.art : (moF ? C.motion : C.mint);
        const nm = f.name || pageName(id);
        return '<button type="button" class="dr-of" data-page="' + esc(id) + '" style="--fc:' + fc + '" aria-label="聚焦 ' + esc(id) + ' ' + esc(nm) + '">' +
          '<img src="' + esc(new URL(f.rel, location.href).href) + '" alt="' + esc(id + ' ' + nm) + '">' +
          '<span class="ret"></span><span class="dot"></span>' +
          '<div class="cap"><b>' + esc(f.label || '') + ' · ' + esc(id) + ' ' + esc(nm) + '</b><span>' + esc(String(f.viewport || 'desktop').toUpperCase()) + '</span></div>' +
        '</button>';
      }).join('');
    }
  }

  function directorNowPage(x) {
    const m = String((x && x.now) || '').match(/(?:^|\D)(0[0-7])(?=\D|$)/);
    if (m) return m[1];
    const s = x && Array.isArray(x.suggestions) ? x.suggestions.find(z => z && z.page) : null;
    return s ? String(s.page) : null;
  }

  function renderMobileDirectors(rev) {
    const mob = $('directorMob'); if (!mob) return;
    const role = state.directorRole === 'motion' ? 'motion' : 'art';
    mob.dataset.role = role;
    const tabArt = mob.querySelector('[data-dr-role="art"]'), tabMotion = mob.querySelector('[data-dr-role="motion"]');
    if (tabArt) { tabArt.classList.toggle('on', role === 'art'); tabArt.setAttribute('aria-selected', role === 'art' ? 'true' : 'false'); }
    if (tabMotion) { tabMotion.classList.toggle('on', role === 'motion'); tabMotion.setAttribute('aria-selected', role === 'motion' ? 'true' : 'false'); }
    const x = rev && rev.directors ? (rev.directors[role] || {}) : {};
    const shotEl = $('dirMobShot'), portrait = $('dirMobPortrait'), lens = $('dirMobLens'), watched = $('dirMobWatched'), head = $('dirMobHeadline'), score = $('dirMobScore'), track = $('dirMobTrack'), dots = $('dirMobDots'), count = $('dirMobCount');
    let pid = directorNowPage(x);
    let shot = pid ? (shotForPage(pid, 'desktop') || shotForPage(pid, 'mobile')) : null;
    if (!shot) {
      const sg = Array.isArray(x.suggestions) ? x.suggestions.find(z => z && z.page) : null;
      if (sg) { pid = String(sg.page); shot = shotForPage(pid, 'desktop') || shotForPage(pid, 'mobile'); }
    }
    if (shotEl) {
      if (shot && shot.rel) {
        const u = new URL(shot.rel, location.href).href;
        if (shotEl.getAttribute('src') !== u) shotEl.src = u;
        shotEl.hidden = false;
        shotEl.alt = (role === 'art' ? '美术总监' : '交互总监') + '今日查看的页面截图';
      } else { shotEl.removeAttribute('src'); shotEl.hidden = true; }
    }
    if (portrait) {
      const pu = new URL(role === 'motion' ? 'assets/director-motion.webp' : 'assets/director-art.webp', location.href).href;
      if (portrait.getAttribute('src') !== pu) portrait.src = pu;
      portrait.alt = role === 'motion' ? '动态交互创意总监' : '数字产品美术总监';
    }
    const pName = pid ? pageName(pid) : '';
    if (lens) lens.textContent = pid
      ? ((role === 'art' ? 'ART' : 'MOTION') + ' LENS · ' + pid + ' ' + pName + ' / ' + String((shot && shot.viewport) || 'desktop').toUpperCase())
      : ((role === 'art' ? 'ART' : 'MOTION') + ' LENS · 等待今日截图');
    if (watched) watched.textContent = x.now || (rev ? '此刻正在看今日巡检' : '正在读取今日观察…');
    const scRaw = rev && rev.ai_flavor_score != null && rev.ai_flavor_score !== '' ? Number(rev.ai_flavor_score) : null;
    if (score) score.textContent = scRaw != null && !isNaN(scRaw) ? String(scRaw) : '—';
    mob.style.setProperty('--score', String(scRaw != null && !isNaN(scRaw) ? scRaw : 1));
    if (head) head.innerHTML = x.headline ? fmtDirectorHeadline(x.headline) : (role === 'art' ? '美术总监尚未看今日页面' : '交互总监尚未看今日页面');
    const sugs = Array.isArray(x.suggestions) ? x.suggestions : [];
    if (count) count.textContent = sugs.length ? (String(sugs.length).padStart(2, '0') + ' 条') : '00 条';
    if (track) {
      track.innerHTML = sugs.length ? sugs.map((sg, i) => {
        const pg = sg.page ? '<button type="button" class="pg" data-page="' + esc(sg.page) + '" title="' + esc(sg.page + ' ' + pageName(sg.page)) + '">' + esc(sg.page) + ' ' + esc(pageName(sg.page)) + '</button>' : '';
        return '<article class="dr-mmove" data-i="' + i + '"><span class="no">' + String(i + 1).padStart(2, '0') + '</span><p>' + esc(sg.action || '') + '</p><div class="foot">' + pg + '<span class="focus">聚焦 ↗</span></div></article>';
      }).join('') : '<article class="dr-mmove"><div class="txt-empty">' + (rev ? '今日暂无新建议' : '等待今日观察…') + '</div></article>';
      const wrap = track.parentElement;
      if (wrap) wrap.scrollLeft = 0;
    }
    if (dots) dots.innerHTML = sugs.length ? sugs.map((_, i) => '<i' + (i === 0 ? ' class="on"' : '') + '></i>').join('') + '<em>1 / ' + sugs.length + '</em>' : '';
  }

  function renderDirectors() {
    const rev = state.directorReview, meta = $('directorMeta'), metaM = $('directorMetaM');
    renderDirectorStage(rev);
    renderOrbit(rev);
    renderMobileDirectors(rev);
    if (!rev || !rev.directors) {
      if (meta) meta.textContent = state.reviewTried ? '今日双总监观察尚未生成 · 可点右侧重看' : '正在读取今日观察…';
      if (metaM) metaM.textContent = state.reviewTried ? '等待重看' : '读取中…';
      ['art', 'motion'].forEach(role => {
        const cap = role === 'art' ? 'Art' : 'Motion';
        const h = $('dir' + cap + 'Headline'), now = $('dir' + cap + 'Now'), obs = $('dir' + cap + 'Obs'), sugs = $('dir' + cap + 'Sugs'), stamp = $('dir' + cap + 'Stamp');
        if (h) h.textContent = role === 'art' ? '美术总监尚未看今日页面' : '交互总监尚未看今日页面';
        if (now) now.textContent = '此刻正在看：等待今日巡检';
        if (obs) { obs.textContent = '点「让双总监重看」，方舟视觉会先读今日真实巡检截图，再由两位总监各自给观察与建议；不会用固定文案冒充。'; obs.removeAttribute('title'); }
        if (sugs) sugs.innerHTML = '';
        if (stamp) stamp.textContent = '待生成';
      });
      setDirectorCardState(null);
      return;
    }
    const d = rev.directors || {};
    const imgN = (rev.inputs && rev.inputs.images && rev.inputs.images.length) || ((rev.images_used || []).length) || '—';
    const stale = state.data && rev.date !== state.data.date;
    const time = String(rev.generated_at || '').slice(11, 16);
    if (meta) meta.textContent = (stale ? '上一轮 ' : '') + (rev.date || '') + ' ' + time + ' · 方舟视觉 ' + imgN + ' 图 / ' + ((rev.inputs && rev.inputs.findings) != null ? rev.inputs.findings : '—') + ' 偏差 · AI 廉价感 ' + (rev.ai_flavor_score != null ? rev.ai_flavor_score : '—') + '/2';
    if (metaM) metaM.textContent = (stale ? '上一轮 ' : '') + time + ' · ' + imgN + '图 / ' + ((rev.inputs && rev.inputs.findings) != null ? rev.inputs.findings : '—') + '偏差';
    ['art', 'motion'].forEach(role => {
      const cap = role === 'art' ? 'Art' : 'Motion';
      const x = d[role] || {};
      const stamp = $('dir' + cap + 'Stamp'), h = $('dir' + cap + 'Headline'), now = $('dir' + cap + 'Now'), obs = $('dir' + cap + 'Obs'), sugsEl = $('dir' + cap + 'Sugs');
      if (stamp) stamp.textContent = '方舟视觉';
      if (h) h.innerHTML = fmtDirectorHeadline(x.headline || '—');
      if (now) now.textContent = x.now || '';
      if (obs) { obs.textContent = x.observation || '—'; obs.title = x.observation || ''; }
      const sugs = Array.isArray(x.suggestions) ? x.suggestions : [];
      if (sugsEl) sugsEl.innerHTML = sugs.length ? sugs.map((sg, i) => {
        const pg = sg.page ? '<button type="button" class="pg" data-page="' + esc(sg.page) + '" title="' + esc(sg.page) + ' ' + esc(pageName(sg.page)) + '">' + esc(sg.page) + ' <span class="pname">' + esc(pageName(sg.page)) + '</span> <i>↗</i></button>' : '';
        return '<div class="dr-act"><span class="no">' + String(i + 1).padStart(2, '0') + '</span><div class="txt"><b>' + esc(sg.action || '') + '</b>' + (sg.why ? '<p>' + esc(sg.why) + '</p>' : '') + '</div>' + pg + '</div>';
      }).join('') : '<div class="dr-act" style="grid-template-columns:1fr"><div class="txt"><b>今日暂无新建议</b></div></div>';
    });
    setDirectorCardState(rev);
  }

  function chooseReviewShots(d) {
    const byId = {}; (d.pages || []).forEach(p => { byId[String(p.id)] = p; });
    const out = [], seen = {};
    function add(pid, vp) {
      const p = byId[String(pid)]; if (!p) return;
      const rel = p.shots && p.shots[vp]; if (!rel || seen[rel]) return;
      out.push({ rel: rel, page: String(pid), viewport: vp, desc: String(pid) + ' ' + (p.name || '') });
      seen[rel] = true;
    }
    [['07', 'desktop'], ['00', 'mobile'], ['04', 'desktop'], ['06', 'desktop']].forEach(pair => { if (out.length < 4) add(pair[0], pair[1]); });
    if (out.length < 3) {
      const sev = { P0: 0, P1: 1, P2: 2 };
      (d.findings || []).slice().sort((a, b) => ((sev[a.severity] || 9) - (sev[b.severity] || 9)) || String(a.id).localeCompare(String(b.id))).forEach(f => {
        if (out.length >= 4 || !f.screenshot || seen[f.screenshot]) return;
        out.push({ rel: f.screenshot, page: String(f.page_id || ''), viewport: /mobile/i.test(String(f.viewport || '')) ? 'mobile' : 'desktop', desc: String(f.page_id || '') + ' ' + String(f.page_name || '') });
        seen[f.screenshot] = true;
      });
    }
    return out.slice(0, 4).map((x, i) => Object.assign(x, { label: String.fromCharCode(65 + i) }));
  }

  function needsFreshReview() {
    const rev = state.directorReview, d = state.data;
    if (!d) return false;
    if (!rev || !rev.directors) return true;
    if (rev.date !== d.date) return true;
    const ag = rev.inputs && rev.inputs.audit_generated_at;
    if (ag && d.generated_at && ag !== d.generated_at) return true;
    return false;
  }

  function maybeAutoRefreshReview() {
    if (state.directorBusy || !state.data || !needsFreshReview()) return;
    const key = 'ling_director_auto_review_v1';
    const stamp = state.data.date + '|' + (state.data.generated_at || '');
    let tried = '';
    try { tried = localStorage.getItem(key) || ''; } catch (e) {}
    if (tried === stamp) return;
    try { localStorage.setItem(key, stamp); } catch (e) {}
    refreshDirectorReview(false);
  }

  async function loadDirectorReview() {
    let rev = null;
    try {
      if (location.protocol === 'file:') throw new Error('local');
      const r = await fetch('./director-review.json?t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (j && typeof j === 'object' && j.directors && typeof j.directors === 'object') rev = j;
      }
    } catch (e) {}
    if (rev) state.directorReview = rev;
    state.reviewTried = true;
    if (state.data) renderFooter();
    renderDirectors();
    updateReviewMarkers();
    if (state.data && needsFreshReview()) maybeAutoRefreshReview();
  }

  async function refreshDirectorReview(manual) {
    if (state.directorBusy) return;
    if (!state.data) { toast('还没有今日巡检数据，无法让双总监看图。'); return; }
    const base = String(window.DESIGN07_API || '').replace(/\/$/, '');
    if (!base) { toast('实时服务地址未配置，无法调用方舟。'); return; }
    const shots = chooseReviewShots(state.data);
    if (!shots.length) { toast('没有可用的今日巡检截图。'); return; }
    state.directorBusy = true; state.reviewTried = true;
    const btn = $('directorRefresh'), meta = $('directorMeta');
    if (btn) { btn.disabled = true; btn.textContent = '双总监读图中…'; }
    if (meta) meta.textContent = '1/2 方舟视觉正在读 ' + shots.length + ' 张真实巡检截图…';
    setDirectorCardState(null);
    try {
      const images = [];
      for (const s of shots) {
        const ir = await fetch(new URL(s.rel, location.href).href, { cache: 'no-store' });
        if (!ir.ok) throw new Error('读取证据截图失败：' + s.rel);
        const blob = await ir.blob();
        const dataUrl = await new Promise((resolve, reject) => { const fr = new FileReader(); fr.onload = () => resolve(fr.result); fr.onerror = reject; fr.readAsDataURL(blob); });
        images.push({ label: s.label, page: s.page, viewport: s.viewport, desc: s.desc, data_url: dataUrl });
      }
      const c1 = new AbortController(), t1 = setTimeout(() => c1.abort(), 55000);
      let r1;
      try {
        r1 = await fetch(base + '/api/director-review/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audit: state.data, images: images, force: !!manual }), signal: c1.signal });
      } finally { clearTimeout(t1); }
      let d1 = null; try { d1 = await r1.json(); } catch (e) {}
      if (!r1.ok || !d1 || !d1.ok || !d1.data) throw new Error((d1 && d1.error) || ('读图接口 HTTP ' + r1.status));
      if (meta) meta.textContent = '2/2 两位总监正在各自写观察与建议…';
      const c2 = new AbortController(), t2 = setTimeout(() => c2.abort(), 45000);
      let r2;
      try {
        r2 = await fetch(base + '/api/director-review/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audit: d1.data.audit, vision: d1.data.vision, images: d1.data.images, force: !!manual }), signal: c2.signal });
      } finally { clearTimeout(t2); }
      let d2 = null; try { d2 = await r2.json(); } catch (e) {}
      if (!r2.ok || !d2 || !d2.ok || !d2.data || !d2.data.directors) throw new Error((d2 && d2.error) || ('总监接口 HTTP ' + r2.status));
      if (d2.data.date !== state.data.date) throw new Error('返回日期与今日巡检不一致');
      state.directorReview = d2.data;
      renderDirectors(); renderFooter(); updateReviewMarkers();
      if (manual) toast('双总监已重看今日巡检：' + shots.length + ' 张截图 · 方舟视觉');
    } catch (e) {
      const m = String((e && e.message) || e);
      const msg = /abort/i.test(m) ? '等待超时' : m;
      if (meta) meta.textContent = '重看失败：' + msg.slice(0, 80) + ' · 保留上一轮结果';
      toast('双总监重看失败：' + msg.slice(0, 100));
    } finally {
      state.directorBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = '让双总监重看 ↻'; }
      setDirectorCardState(state.directorReview);
      if (!state.directorReview) renderDirectors();
    }
  }

  function focusAuditPage(pid) {
    if (!state.data) return;
    state.focusPage = pid; state.filter = 'all';
    const sev = { P0: 0, P1: 1, P2: 2 };
    const rows = state.data.findings.filter(f => String(f.page_id) === String(pid)).sort((a, b) => ((sev[a.severity] || 9) - (sev[b.severity] || 9)) || String(a.id).localeCompare(String(b.id)));
    state.openId = rows.length ? rows[0].id : null;
    renderFilters(); renderList(); renderGraph();
    if (rows.length) toast('已聚焦 ' + pid + ' ' + (rows[0].page_name || '') + ' · 关系图显示 ' + rows.length + ' 条偏差');
    else toast('今日 ' + pid + ' 没有记录偏差');
    const box = $('auditGraph');
    if (box) { try { box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } catch (e) {} }
  }

  /* ---------- approval gate ---------- */
  function updateGate() {
    const btn = $('auditApprove'), line = $('auditPickLine'), hint = $('auditPickHint'), note = $('auditDispatchNote'), rid = $('auditReceiptId');
    if (!btn || !state.data) return;
    const picked = Array.from(state.picked);
    const approvedCount = state.data.findings.filter(isApproved).length;
    if (approvedCount > 0 && picked.length === 0) {
      const latest = latestApprovedTask();
      btn.disabled = false; btn.classList.add('done');
      btn.innerHTML = '已同意 ' + approvedCount + ' 项 · 打开调度中心 ↗';
      btn.onclick = () => { location.href = '../dispatch.html'; };
      line.textContent = '已同意 ' + approvedCount + ' 项';
      hint.textContent = '已写入调度中心 07 工作流 · 待执行';
      note.innerHTML = '<b>已派活 · 待执行</b><br>调度中心 07 创意设计局 · 等待领取';
      rid.textContent = latest ? ('#' + latest.task.id) : '#—';
    } else if (picked.length > 0) {
      btn.disabled = false; btn.classList.remove('done');
      btn.innerHTML = '<svg viewBox="0 0 12 12" fill="none"><path d="M2 6.2 4.7 8.8 10 3.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>同意并派活 · ' + picked.length + ' 项';
      btn.onclick = approveSelected;
      line.textContent = '同意后，向调度中心派 ' + picked.length + ' 个活';
      hint.textContent = '只派已勾选条目；未同意不进入调度中心';
      note.innerHTML = '<b>待凌哥拍板</b><br>同意后生成调度 07 工作流任务';
      rid.textContent = '#待生成';
    } else if (approvedCount > 0) {
      // mix: some approved + some picked, handled above; nothing here
    } else {
      btn.disabled = true; btn.classList.remove('done');
      btn.innerHTML = '同意所选 · 派活';
      btn.onclick = null;
      line.textContent = '先勾选要修的问题';
      hint.textContent = '未同意前不进入调度中心';
      note.innerHTML = '<b>等待拍板</b><br>同意后生成派活回执';
      rid.textContent = '#—';
    }
  }

  function latestApprovedTask() {
    const list = (state.tasks || []).filter(t => t && t.task && t.task.wf === '07');
    return list.length ? list[list.length - 1] : null;
  }

  function approveSelected() {
    if (!state.data) return;
    const picked = Array.from(state.picked).map(id => state.data.findings.find(f => f.id === id)).filter(Boolean);
    if (!picked.length) return;
    const d = state.data, when = nowStr(), hm = when.slice(11, 16), md = when.slice(5, 10).replace('-', '');
    const byPage = {};
    picked.forEach(f => { (byPage[f.page_id] = byPage[f.page_id] || { name: f.page_name, route: f.route, items: [] }).items.push(f); });
    const createdTasks = [];
    Object.keys(byPage).forEach((pid) => {
      const g = byPage[pid];
      const taskId = 'DSP-' + md + '-A' + (pid === '总' ? 'GT' : pid);
      state.tasks = state.tasks || [];
      const itemObjs = g.items.map(x => ({ id: x.id, severity: x.severity, dimension: x.dimension, title: x.title, suggestion: x.suggestion, acceptance: x.acceptance, screenshot: x.screenshot }));
      const existingEntry = state.tasks.find(x => x && x.task && x.task.id === taskId);
      if (existingEntry) {
        const t = existingEntry.task;
        t.audit = t.audit || { date: d.date, page_id: pid, page_name: g.name, route: g.route, finding_ids: [], items: [] };
        const ids = new Set(t.audit.finding_ids || []);
        let added = 0;
        itemObjs.forEach(it => { if (!ids.has(it.id)) { ids.add(it.id); (t.audit.items = t.audit.items || []).push(it); added++; } });
        t.audit.finding_ids = Array.from(ids);
        t.note = '来源：07 每日巡检 ' + d.date + ' · 同意 ' + t.audit.finding_ids.length + ' 条；证据、修改建议与验收口径见设计局巡检记录。';
        t.sealed = when;
        t.trace = t.trace || [];
        t.trace.push({ tm: hm, tx: '追加同意 ' + added + ' 条巡检建议', meta: '拍板' });
        existingEntry.imported = false; // 调度中心下次加载时合并追加项
        picked.forEach(f => { if (f.page_id === pid) state.approved[approvalKey(f)] = { status: 'approved', task_id: taskId, approved_at: when }; });
        createdTasks.push(t);
        return;
      }
      const task = {
        id: taskId,
        wf: '07',
        title: '美术 UI 巡检整改 · ' + g.name,
        status: '待执行',
        trigger: '每日巡检 · 凌哥同意',
        sourceLabel: '创意设计局 · 每日巡检同意',
        created: when,
        sealed: when,
        duration: null, aiCalls: null, cost: null, rulesPassed: null, rulesTotal: null,
        phase: 'UI 巡检整改',
        readout: { dur: '', ai: '', fee: '' },
        note: '来源：07 每日巡检 ' + d.date + ' · 同意 ' + g.items.length + ' 条；证据、修改建议与验收口径见设计局巡检记录。',
        trace: [
          { tm: hm, tx: '凌哥同意 ' + g.items.length + ' 条巡检建议', meta: '拍板' },
          { tm: hm, tx: '进入调度中心 07 工作流', meta: '派活' },
          { tm: hm, tx: '待执行 · 不自动改代码', meta: '待执行' }
        ],
        audit: {
          date: d.date,
          page_id: pid,
          page_name: g.name,
          route: g.route,
          finding_ids: itemObjs.map(x => x.id),
          items: itemObjs
        }
      };
      state.tasks.push({ task, imported: false, source: 'design07-audit' });
      picked.forEach(f => { if (f.page_id === pid) state.approved[approvalKey(f)] = { status: 'approved', task_id: taskId, approved_at: when }; });
      createdTasks.push(task);
    });
    saveHandoffs(); saveApprovals();
    state.picked.clear();
    renderList(); renderGraph(); renderMatrix(); renderFooter(); updateGate();
    toast('已同意 ' + picked.length + ' 条，写入调度中心 07 工作流（' + createdTasks.map(t => t.id).join('、') + '）。打开调度中心接收任务。');
  }

  function bind() {
    const list = $('auditList'); if (list) list.addEventListener('click', handleListClick);
    const dirs = $('directorReview');
    if (dirs) dirs.addEventListener('click', e => {
      const roleTab = e.target.closest('[data-dr-role]');
      if (roleTab) {
        e.preventDefault();
        state.directorRole = roleTab.getAttribute('data-dr-role') === 'motion' ? 'motion' : 'art';
        renderMobileDirectors(state.directorReview);
        return;
      }
      const chip = e.target.closest('[data-page]');
      if (!chip) return;
      e.preventDefault();
      focusAuditPage(chip.dataset.page);
    });
    const mtrack = $('dirMobTrack');
    if (mtrack && mtrack.parentElement) {
      const mwrap = mtrack.parentElement;
      let mraf = 0;
      mwrap.addEventListener('scroll', () => {
        if (mraf) return;
        mraf = requestAnimationFrame(() => {
          mraf = 0;
          const cards = Array.from(mtrack.querySelectorAll('.dr-mmove'));
          if (!cards.length) return;
          const step = cards.length > 1 ? Math.abs(cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left) : 282;
          const idx = Math.max(0, Math.min(cards.length - 1, Math.round(mwrap.scrollLeft / (step || 282))));
          const dots = $('dirMobDots');
          if (dots) {
            dots.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i === idx));
            const em = dots.querySelector('em');
            if (em) em.textContent = (idx + 1) + ' / ' + cards.length;
          }
        });
      }, { passive: true });
    }
    const rbtn = $('directorRefresh');
    if (rbtn) rbtn.addEventListener('click', () => refreshDirectorReview(true));
    const orbit = $('dirOrbit');
    if (orbit) {
      const go = (e) => {
        const n = e.target.closest('[data-orbit-page]');
        if (!n || !orbit.open) return;
        e.preventDefault();
        focusAuditPage(n.getAttribute('data-orbit-page'));
      };
      orbit.addEventListener('click', go);
      orbit.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-orbit-page]')) go(e);
      });
      orbit.addEventListener('toggle', () => {
        if (!orbit.open) return;
        const map = orbit.querySelector('.dr-orbit-map');
        if (map && map.scrollWidth > map.clientWidth) requestAnimationFrame(() => { map.scrollLeft = (map.scrollWidth - map.clientWidth) / 2; });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { bind(); boot(); });
  else { bind(); boot(); }
})();