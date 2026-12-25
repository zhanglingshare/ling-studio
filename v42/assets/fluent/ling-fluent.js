/* ============================================================
   Ling Workbench · Fluent AppShell
   One canonical navigation + mobile drawer for pages 01–07.
   00 / 000 never load this file.
   ============================================================ */
(function () {
  'use strict';

  var path = location.pathname || '';
  var isDesign = path.indexOf('/design07/') !== -1;
  var prefix = isDesign ? '../' : './';
  var slug = 'other';
  if (/\/01\.html$/.test(path)) slug = '01';
  else if (/\/02-editorial\.html$/.test(path)) slug = '02';
  else if (/\/04-(observe|command)\.html$/.test(path)) slug = '04';
  else if (/\/07\.html$/.test(path)) slug = '07';
  else if (/\/yanpan\.html$/.test(path)) slug = 'yanpan';
  else if (/\/dispatch\.html$/.test(path)) slug = 'dispatch';
  else if (isDesign) slug = 'design07';
  var root = document.documentElement;
  root.classList.add('ling-fluent');
  if (slug !== 'other') root.classList.add('ling-page-' + slug);

  var NAV = [
    ['home', 'index.html', '首页'],
    ['profile', '01.html', '个人画像'],
    ['value', '02-editorial.html', '价值势能'],
    ['explore', 'index.html#explore', '探索空间'],
    ['observe', '04-command.html?v=20261226-g1', '精准表达与传播'],
    ['decision', 'research/05.html', '产业决策'],
    ['math', 'research/06.html', '数学馆'],
    ['design', 'design07/index.html', '创意设计局'],
    ['dispatch', 'dispatch.html', '调度中心'],
    ['yanpan', 'yanpan.html', '研判室']
  ];
  var ACTIVE = {
    '01': 'profile',
    '02': 'value',
    '04': 'observe',
    '07': 'explore',
    'yanpan': 'yanpan',
    'dispatch': 'dispatch',
    'design07': 'design'
  }[slug] || '';

  function navLinks() {
    return NAV.map(function (item) {
      var key = item[0], href = prefix + item[1], label = item[2];
      var cls = key === ACTIVE ? ' class="active" aria-current="page"' : '';
      return '<a href="' + href + '"' + cls + '>' + label + '</a>';
    }).join('');
  }

  function logoSVG() {
    return '<span class="m00-logo" aria-hidden="true"><i></i><i></i></span>';
  }

  function injectShell() {
    if (document.querySelector('.m00-top')) return;
    var pageNum = slug === '01' ? '01' : (slug === '07' ? '07' : (slug === 'dispatch' ? '总' : (slug === 'yanpan' ? 'R' : (slug === 'design07' ? '07' : ''))));
    var header = document.createElement('header');
    header.className = 'm00-top';
    header.setAttribute('role', 'banner');
    header.innerHTML =
      '<a class="m00-brand" href="' + prefix + 'index.html">' + logoSVG() + '凌哥工作台</a>' +
      '<nav class="m00-nav" aria-label="工作台主导航">' + navLinks() + '</nav>' +
      '<div class="m00-topright">' + (pageNum ? '<span class="m00-pagenum">' + pageNum + '</span>' : '') + '</div>';
    document.body.insertBefore(header, document.body.firstChild);
  }

  function normalizeHeader(header) {
    if (!header) return;
    var nav = header.querySelector('.m00-nav');
    if (nav && nav.getAttribute('data-ling-nav') !== '1') {
      nav.innerHTML = navLinks();
      nav.setAttribute('data-ling-nav', '1');
    }
    var brand = header.querySelector('.m00-brand');
    if (brand) brand.setAttribute('href', prefix + 'index.html');
    ensureMenuButton(header);
  }

  function ensureMenuButton(host) {
    if (!host) return;
    var btn = host.querySelector('.ling-menu-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ling-menu-btn';
      btn.setAttribute('aria-label', '打开工作台导航');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      host.appendChild(btn);
    }
    btn.onclick = openDrawer;
  }

  var drawer = null;
  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('div');
    drawer.className = 'ling-nav-drawer';
    drawer.id = 'lingNavDrawer';
    drawer.innerHTML =
      '<div class="ling-drawer-panel" role="dialog" aria-modal="true" aria-label="工作台导航">' +
        '<div class="ling-drawer-head"><span class="ling-drawer-title">凌哥工作台</span><button class="ling-drawer-close" type="button" aria-label="关闭导航">×</button></div>' +
        '<nav class="ling-drawer-nav" aria-label="工作台导航">' + navLinks() + '</nav>' +
        '<div class="ling-drawer-foot">01—07 共用一套 AppShell；00 首页保持品牌原貌。</div>' +
      '</div>';
    document.body.appendChild(drawer);
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer || e.target.closest('.ling-drawer-close')) closeDrawer();
      if (e.target.closest('a')) closeDrawer();
    });
    return drawer;
  }

  function openDrawer() {
    ensureDrawer().classList.add('open');
    root.classList.add('ling-nav-open');
    document.querySelectorAll('.ling-menu-btn').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }

  function closeDrawer() {
    if (drawer) drawer.classList.remove('open');
    root.classList.remove('ling-nav-open');
    document.querySelectorAll('.ling-menu-btn').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });

  function enhanceAll() {
    if (slug === '01' || slug === '07') injectShell();
    var header = document.querySelector('.m00-top');
    if (header) normalizeHeader(header);
    // Dispatch mobile has its own compact header inside #mobileView.
    var mtop = document.querySelector('#mobileView .m-top');
    if (mtop) {
      ensureMenuButton(mtop);
      mtop.classList.add('ling-mobile-top');
    }
  }

  function boot() {
    if (slug === '01' || slug === '07') injectShell();
    enhanceAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Pages such as 04 render their header after data loads. Re-apply idempotently.
  var queued = false;
  var mo = new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      enhanceAll();
    });
  });
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
})();