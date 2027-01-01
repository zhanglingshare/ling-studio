/* 凌哥母版 · Ling Master — shared band + lightbox
 * Usage on any workbench page:
 *   <link rel="stylesheet" href="./entrance/ling-master/ling-master.css">
 *   <script src="./entrance/ling-master/ling-master.js" defer data-lgm-page="01"></script>
 * All assets live beside this script (img/ + video/), so it works from any page depth.
 */
(function () {
  'use strict';

  var SCRIPT = document.currentScript || document.querySelector('script[src*="ling-master.js"]');
  if (!SCRIPT) return;
  if (window.__LGM_READY__) return;
  window.__LGM_READY__ = true;

  var BASE = SCRIPT.src.replace(/[^\/]*$/, '');
  var PAGE = SCRIPT.getAttribute('data-lgm-page') || 'index';
  var REDUCED = false;
  try { REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function asset(p) { return BASE + p; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 5 张凌哥真人母版图 */
  var SCENES = [
    { key: 'hall',     img: 'img/01-hall.webp',      title: '指挥大厅', sub: '站在城市数据大屏前', video: 4 },
    { key: 'orb',      img: 'img/02-vano-orb.webp',  title: '桌前沉思', sub: 'VANO 光球与图表',     video: null },
    { key: 'corridor', img: 'img/03-corridor.webp',  title: '走廊看平板', sub: 'VANO 墙面标识',     video: 3 },
    { key: 'sand',     img: 'img/04-sandtable.webp', title: '俯身指点', sub: '地形沙盘推演',         video: 0 },
    { key: 'screen',   img: 'img/05-bigscreen.webp', title: '触控大屏', sub: '讲解工作台界面',       video: 2 }
  ];

  /* 5 条凌哥真人动态母版视频 */
  var VIDEOS = [
    { key: 'v1', src: 'video/01-sandtable-a.mp4',   poster: 'img/04-sandtable.webp', title: '沙盘指图 · A', tag: '沙盘推演', dur: '10 秒', scene: 3 },
    { key: 'v2', src: 'video/02-sandtable-b.mp4',   poster: 'img/04-sandtable.webp', title: '沙盘指图 · B', tag: '另一机位', dur: '10 秒', scene: 3 },
    { key: 'v3', src: 'video/03-touch-explain.mp4', poster: 'img/05-bigscreen.webp', title: '触控讲解',   tag: '工作台界面', dur: '8 秒', scene: 4 },
    { key: 'v4', src: 'video/04-corridor-walk.mp4', poster: 'img/03-corridor.webp',  title: '走廊前行',   tag: '走去现场',   dur: '8 秒', scene: 2 },
    { key: 'v5', src: 'video/05-command-hall.mp4',  poster: 'img/01-hall.webp',      title: '指挥大厅',   tag: '城市大屏',   dur: '8 秒', scene: 0 }
  ];

  var COPY = {
    portal: {
      eyebrow: '凌哥母版 · LING MASTER',
      title: '真人出镜，才是凌哥工作台的第一入口',
      desc: '5 张母版图 + 5 条真人动态，全部来自凌哥本人：沙盘指图、触控讲解、走廊前行、指挥大厅。不是躺在素材库里的存货，而是贯穿门户与每一个工作台页面的现场画面。',
      start: 0
    },
    '01': {
      eyebrow: 'LING MASTER · 01 个人画像',
      title: '画像不是简历，是凌哥在現場',
      desc: '把 5 张母版图和 5 条真人动态接进个人画像页：指挥大厅、沙盘推演、触控讲解、走廊前行。先看见人，再看能力。',
      start: 4
    },
    '04-command': {
      eyebrow: 'LING MASTER · 04 精准表达与传播',
      title: '表达从凌哥本人开始',
      desc: '传播页不该只有稿子和图表。母版里的凌哥真人场景，就是每个选题的“出镜人”。',
      start: 2
    },
    '04-observe': {
      eyebrow: 'LING MASTER · 04 观察场',
      title: '每天观察，也看见讲的人',
      desc: '选题在变，凌哥的现场不变：大屏讲解、沙盘指图、走廊前行，随手可用于当日选题。',
      start: 2
    },
    '07': {
      eyebrow: 'LING MASTER · 07 认知武器库',
      title: '方法从现场长出来',
      desc: '认知武器库不只记录方法名词，也记录方法被讲出来的样子：凌哥在沙盘和大屏前的真人分镜。',
      start: 0
    },
    'dispatch': {
      eyebrow: 'LING MASTER · 调度中心',
      title: '任务在跑，人也在场',
      desc: '调度中心管的是流程和节点；凌哥母版给这套系统一个真实的人：指图、讲解、走进现场。',
      start: 0
    },
    'design07': {
      eyebrow: 'LING MASTER · 创意设计局',
      title: '创意之前，先看凌哥怎么讲',
      desc: '创意设计局的每个案子，最终都要回到凌哥本人的表达方式。母版图与动态是最稳的视觉底。',
      start: 2
    },
    '000': {
      eyebrow: 'VANO · 真人母版',
      title: '统一品牌，真实的人',
      desc: 'VANO 是统一产品品牌；这套凌哥真人母版图与动态，是品牌里最容易被记住的部分。',
      start: 4
    },
    'research05': {
      eyebrow: 'LING MASTER · 产业决策',
      title: '产业决策，从一张沙盘开始',
      desc: '凌哥俯身指点地形沙盘：把区域、产业、人口放在同一张图上推演。',
      start: 1
    },
    'research06': {
      eyebrow: 'LING MASTER · 数学馆',
      title: '数学不是公式，是看得见的世界',
      desc: '让凌哥的真人现场，陪孩子一起把数学从纸上拿到眼前。',
      start: 3
    }
  };

  /* SPA sections inside index.html.
   * #home/#report/#observe/#decompose/#fusion embed child pages that already carry
   * the master band themselves (01 / 02 / 04-command / research05 / research06),
   * so the inline band is only shown on iframe pages without one (#explore, #audience).
   */
  var SPA = {
    '#explore':  { title: '探索空间 · 真人母版', desc: '探索从真实问题出发：凌哥在指挥大厅看城市数据，在沙盘上把区域变量摆出来。', start: 4 },
    '#audience': { title: '战略决策风洞 · 真人母版', desc: '风洞吹的是变量，落的是判断：凌哥在大屏与沙盘之间来回校准。', start: 0 }
  };

  /* ---------- player markup (shared) ---------- */
  function playerHTML() {
    return '<div class="lgm-player" data-lgm-player>' +
      '<video data-lgm-video muted playsinline webkit-playsinline preload="metadata" aria-label="凌哥真人母版视频"></video>' +
      '<div class="lgm-shade"></div>' +
      '<div class="lgm-tag" data-lgm-tag><i></i><span data-lgm-tagtext>母版视频</span></div>' +
      '<div class="lgm-cap" data-lgm-cap><b data-lgm-captitle></b><small data-lgm-capsub></small></div>' +
      '<button type="button" class="lgm-autobtn" data-lgm-auto title="自动轮播开关">轮播 · 开</button>' +
      '<button type="button" class="lgm-playbtn" data-lgm-play aria-label="播放或暂停">▶</button>' +
      '<button type="button" class="lgm-sound" data-lgm-sound aria-label="声音开关" title="声音开关">原声</button>' +
      '</div>';
  }

  function stillsHTML() {
    return '<div class="lgm-stills">' + SCENES.map(function (s, i) {
      return '<button type="button" class="lgm-still" data-lgm-image-i="' + i + '" aria-label="查看母版图：' + esc(s.title) + '">' +
        '<span class="lgm-stillimg"><img src="' + asset(s.img) + '" alt="' + esc(s.title) + ' · ' + esc(s.sub) + '" decoding="async"></span>' +
        '<span class="lgm-stilltxt"><b>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></span>' +
        '</button>';
    }).join('') + '</div>';
  }

  function thumbsHTML() {
    return SCENES.map(function (s, i) {
      return '<button type="button" class="lgm-th" data-lgm-scene-i="' + i + '" data-lgm-video-i="' + (s.video == null ? '' : s.video) + '" aria-label="' + esc(s.title) + '">' +
        '<img src="' + asset(s.img) + '" alt="' + esc(s.title) + ' · ' + esc(s.sub) + '" decoding="async">' +
        '<span>' + esc(s.title) + '</span></button>';
    }).join('');
  }

  /* ---------- lightbox ---------- */
  var lightbox = null;
  var lastFocus = null;

  function buildLightbox() {
    var lb = document.createElement('div');
    lb.className = 'lgm-lightbox';
    lb.id = 'lgmLingMasterLightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', '凌哥母版素材库');
    lb.innerHTML =
      '<div class="lgm-lb-backdrop" data-lgm-lb-close></div>' +
      '<div class="lgm-lb-panel" role="document">' +
        '<div class="lgm-lb-head">' +
          '<div><div class="lgm-eyebrow"><i></i>LING MASTER · 凌哥母版</div>' +
          '<h3>5 张母版图 + 5 条真人动态</h3>' +
          '<p>客户 20260001 凌哥工作台专属 · 母版素材，AI 辅助生成</p></div>' +
          '<button type="button" class="lgm-lb-close" data-lgm-lb-close aria-label="关闭">✕</button>' +
        '</div>' +
        '<div class="lgm-lb-body">' +
          '<div class="lgm-lb-sec"><h4>真人动态 · 5 条</h4><div class="lgm-lb-videos">' +
            VIDEOS.map(function (v) {
              return '<div class="lgm-lb-vcard">' +
                '<video controls muted playsinline preload="metadata" poster="' + asset(v.poster) + '">' +
                  '<source src="' + asset(v.src) + '" type="video/mp4">' +
                '</video>' +
                '<div class="lgm-lb-vmeta"><b>' + esc(v.title) + '</b><small>' + esc(v.tag) + ' · ' + esc(v.dur) + '</small></div>' +
                '</div>';
            }).join('') +
          '</div></div>' +
          '<div class="lgm-lb-sec"><h4>真人母版图 · 5 张（点击看原图）</h4><div class="lgm-lb-imgs">' +
            SCENES.map(function (s) {
              return '<a class="lgm-lb-icard" href="' + asset(s.img) + '" target="_blank" rel="noopener">' +
                '<img src="' + asset(s.img) + '" alt="' + esc(s.title) + ' · ' + esc(s.sub) + '" decoding="async">' +
                '<span>' + esc(s.title) + ' · ' + esc(s.sub) + '<small>凌哥真人母版图</small></span></a>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="lgm-lb-foot">保留原始母版画面与“AI 辅助生成”口径 · 不冒充新拍 · 不与其他客户混用</div>' +
      '</div>';
    lb.addEventListener('click', function (e) {
      if (e.target.closest('[data-lgm-lb-close]')) closeGallery();
    });
    document.body.appendChild(lb);
    return lb;
  }

  function openGallery(focusType, focusIndex) {
    if (!lightbox) lightbox = buildLightbox();
    lastFocus = document.activeElement;
    lightbox.classList.add('is-open');
    document.documentElement.classList.add('lgm-lock');
    lightbox.setAttribute('aria-hidden', 'false');
    var closeBtn = lightbox.querySelector('.lgm-lb-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
    if (focusType === 'img' && typeof focusIndex === 'number') {
      var cards = lightbox.querySelectorAll('.lgm-lb-icard');
      if (cards[focusIndex]) setTimeout(function () { cards[focusIndex].scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); }, 60);
    }
  }

  function closeGallery() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('lgm-lock');
    lightbox.querySelectorAll('video').forEach(function (v) { try { v.pause(); } catch (e) {} });
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('is-open')) closeGallery();
  });

  /* ---------- band builder ---------- */
  function createBand(variant, copy, startIndex) {
    var root = document.createElement('section');
    root.className = 'lgm lgm--' + variant;
    root.setAttribute('data-lgm-band', variant);
    root.setAttribute('aria-label', '凌哥母版 · 真人影像');

    var head = '<div class="lgm-eyebrow"><i></i>' + esc(copy.eyebrow) + '</div>' +
      '<h2>' + esc(copy.title) + '</h2><p>' + esc(copy.desc) + '</p>';
    var smallHead = '<div class="lgm-eyebrow"><i></i>' + esc(copy.eyebrow) + '</div>' +
      '<h3>' + esc(copy.title) + '</h3><p>' + esc(copy.desc) + '</p>';

    if (variant === 'full') {
      root.innerHTML =
        '<div class="lgm-card">' +
          '<div class="lgm-head"><div>' + head + '</div>' +
            '<div class="lgm-badge"><span><b>5</b><small>张真人母版图</small></span><span><b>5</b><small>条真人动态</small></span></div>' +
          '</div>' +
          '<div class="lgm-stage">' +
            playerHTML() +
            '<div class="lgm-playlist">' + VIDEOS.map(function (v, i) {
              return '<button type="button" class="lgm-vbtn" data-lgm-video-i="' + i + '" aria-label="播放 ' + esc(v.title) + '">' +
                '<span class="lgm-vthumb"><img src="' + asset(v.poster) + '" alt="" decoding="async"><span class="lgm-vdur">' + esc(v.dur) + '</span></span>' +
                '<span class="lgm-vmeta"><b>' + esc(v.title) + '</b><small>' + esc(v.tag) + ' · ' + esc(v.dur) + '</small></span>' +
                '</button>';
            }).join('') + '</div>' +
          '</div>' +
          stillsHTML() +
          '<div class="lgm-foot"><div class="lgm-note"><b>母版素材 · AI 辅助生成</b> · 仅用于凌哥工作台（客户 20260001），保留原始出镜与标识。</div>' +
            '<button type="button" class="lgm-btn lgm-btn--ghost" data-lgm-gallery>打开全部 10 件母版素材 →</button></div>' +
        '</div>';
    } else if (variant === 'dock') {
      root.innerHTML =
        '<button type="button" class="lgm-dockbtn" data-lgm-gallery aria-label="打开凌哥母版素材库">' +
          '<span class="lgm-dockthumb"><video muted loop playsinline preload="metadata" poster="' + asset(SCENES[0].img) + '"></video></span>' +
          '<span class="lgm-docktxt"><b>凌哥母版</b><small>5 图 · 5 视频 · 点开</small></span>' +
        '</button>';
      var dv = root.querySelector('video');
      if (dv) {
        dv.src = asset(VIDEOS[0].src);
        try { dv.play().catch(function () {}); } catch (e) {}
      }
      root.addEventListener('click', function (e) {
        if (e.target.closest('[data-lgm-gallery]')) openGallery();
      });
      return {
        el: root,
        select: function () {},
        setCopy: function () {},
        destroy: function () { try { if (dv) dv.pause(); } catch (e) {} },
        isVisible: function () { return true; }
      };
    } else {
      root.innerHTML =
        '<div class="lgm-card">' +
          '<div class="lgm-copy">' + smallHead +
            '<div class="lgm-actions"><button type="button" class="lgm-btn" data-lgm-gallery>全部母版素材 →</button>' +
            '<button type="button" class="lgm-btn lgm-btn--ghost" data-lgm-next>换一条 ↻</button></div>' +
          '</div>' +
          playerHTML() +
          '<div class="lgm-thumbs">' + thumbsHTML() + '</div>' +
        '</div>';
    }

    var video = root.querySelector('[data-lgm-video]');
    var playBtn = root.querySelector('[data-lgm-play]');
    var soundBtn = root.querySelector('[data-lgm-sound]');
    var autoBtn = root.querySelector('[data-lgm-auto]');
    var tagText = root.querySelector('[data-lgm-tagtext]');
    var capTitle = root.querySelector('[data-lgm-captitle]');
    var capSub = root.querySelector('[data-lgm-capsub]');
    var playlistBtns = root.querySelectorAll('.lgm-vbtn');
    var thumbBtns = root.querySelectorAll('.lgm-th');

    var state = {
      idx: -1,
      muted: true,
      auto: !REDUCED,
      userPaused: false,
      inView: false,
      io: null
    };

    function updateSound() {
      if (!soundBtn) return;
      soundBtn.textContent = state.muted ? '原声' : '静音';
      soundBtn.classList.toggle('is-on', !state.muted);
      soundBtn.setAttribute('aria-label', state.muted ? '打开原声' : '静音');
    }

    function updatePlayBtn() {
      if (!playBtn) return;
      var playing = !video.paused && !video.ended;
      playBtn.textContent = playing ? '❚❚' : '▶';
      playBtn.setAttribute('aria-label', playing ? '暂停' : '播放');
    }

    function updateAutoBtn() {
      if (!autoBtn) return;
      autoBtn.textContent = '轮播 · ' + (state.auto ? '开' : '关');
      autoBtn.classList.toggle('is-on', state.auto);
    }

    function markActive() {
      var v = VIDEOS[state.idx];
      playlistBtns.forEach(function (b, i) { b.classList.toggle('is-on', i === state.idx); });
      thumbBtns.forEach(function (b, i) {
        var sc = SCENES[i];
        b.classList.toggle('is-on', !!(v && sc.video === state.idx));
      });
    }

    function applyMeta(i) {
      var v = VIDEOS[i];
      if (!v) return;
      if (tagText) tagText.textContent = '母版视频 · ' + v.tag + ' · ' + v.dur;
      if (capTitle) capTitle.textContent = v.title;
      if (capSub) capSub.textContent = '凌哥真人母版 · ' + v.tag;
    }

    function playSafe() {
      if (REDUCED && state.userPaused) return;
      try {
        var p = video.play();
        if (p && p.catch) {
          p.catch(function () {
            /* 自动播放被拦：退回静音再试一次 */
            if (!state.muted) {
              state.muted = true;
              video.muted = true;
              updateSound();
              try { var p2 = video.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (e2) {}
            }
          });
        }
      } catch (e) {}
    }

    function select(i, autoplay) {
      i = ((i % VIDEOS.length) + VIDEOS.length) % VIDEOS.length;
      var v = VIDEOS[i];
      state.idx = i;
      video.poster = asset(v.poster);
      video.muted = state.muted;
      video.loop = false;
      video.src = asset(v.src);
      applyMeta(i);
      markActive();
      try { video.load(); } catch (e) {}
      updatePlayBtn();
      if (autoplay && state.inView && state.auto && !state.userPaused) playSafe();
      else if (!autoplay) { try { video.pause(); } catch (e) {} }
      updatePlayBtn();
    }

    function setCopy(next) {
      if (!next) return;
      var box = root.querySelector('.lgm-copy') || root.querySelector('.lgm-head > div:first-child');
      if (!box) return;
      var eb = box.querySelector('.lgm-eyebrow');
      var title = box.querySelector('h2, h3');
      var p = box.querySelector('p');
      if (eb && next.eyebrow) eb.innerHTML = '<i></i>' + esc(next.eyebrow);
      if (title && next.title) title.textContent = next.title;
      if (p && next.desc) p.textContent = next.desc;
    }

    /* events */
    if (playBtn) playBtn.addEventListener('click', function () {
      if (video.paused) { state.userPaused = false; playSafe(); }
      else { state.userPaused = true; try { video.pause(); } catch (e) {} }
    });
    video.addEventListener('click', function () {
      if (video.paused) { state.userPaused = false; playSafe(); }
      else { state.userPaused = true; try { video.pause(); } catch (e) {} }
    });
    video.addEventListener('play', updatePlayBtn);
    video.addEventListener('pause', updatePlayBtn);
    video.addEventListener('ended', function () {
      if (state.auto && state.inView && !state.userPaused) select(state.idx + 1, true);
    });
    if (soundBtn) soundBtn.addEventListener('click', function () {
      state.muted = !state.muted;
      video.muted = state.muted;
      updateSound();
      if (!state.muted && video.paused) { state.userPaused = false; playSafe(); }
    });
    if (autoBtn) autoBtn.addEventListener('click', function () {
      state.auto = !state.auto;
      updateAutoBtn();
      if (state.auto && video.paused && !state.userPaused) playSafe();
    });
    playlistBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.userPaused = false;
        select(parseInt(btn.getAttribute('data-lgm-video-i'), 10) || 0, true);
      });
    });
    thumbBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vi = btn.getAttribute('data-lgm-video-i');
        if (vi === '' || vi == null) {
          openGallery('img', parseInt(btn.getAttribute('data-lgm-scene-i'), 10) || 0);
        } else {
          state.userPaused = false;
          select(parseInt(vi, 10) || 0, true);
        }
      });
    });
    root.querySelectorAll('[data-lgm-image-i]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openGallery('img', parseInt(btn.getAttribute('data-lgm-image-i'), 10) || 0);
      });
    });
    root.querySelectorAll('[data-lgm-gallery]').forEach(function (btn) {
      btn.addEventListener('click', function () { openGallery(); });
    });
    var nextBtn = root.querySelector('[data-lgm-next]');
    if (nextBtn) nextBtn.addEventListener('click', function () {
      state.userPaused = false;
      select(state.idx + 1, true);
    });

    /* visibility-driven lazy playback */
    if ('IntersectionObserver' in window) {
      state.io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target !== root) return;
          state.inView = en.isIntersecting;
          if (state.inView) {
            if (state.idx < 0) select(parseInt(startIndex, 10) || 0, false);
            if (state.auto && !state.userPaused && !REDUCED) playSafe();
          } else {
            try { video.pause(); } catch (e) {}
          }
        });
      }, { threshold: 0.22 });
      state.io.observe(root);
    } else {
      state.inView = true;
    }

    /* initial paint */
    state.inView = state.inView || !('IntersectionObserver' in window);
    updateSound();
    updateAutoBtn();
    select(parseInt(startIndex, 10) || 0, false);
    if (!('IntersectionObserver' in window) && state.auto && !state.userPaused && !REDUCED) playSafe();
    updatePlayBtn();

    return {
      el: root,
      select: function (i, autoplay) { state.userPaused = false; select(i, autoplay !== false); },
      setCopy: setCopy,
      destroy: function () {
        if (state.io) state.io.disconnect();
        try { video.pause(); } catch (e) {}
      },
      isVisible: function () { return !root.classList.contains('is-hidden') && root.classList.contains('is-visible'); }
    };
  }

  /* ---------- insertion ---------- */
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  function initIndex() {
    /* 1) Portal full band inside #portal29, right after .lg-showcase */
    var showcase = document.querySelector('#portal29 .lg-showcase');
    if (showcase && !showcase.nextElementSibling?.matches('.lgm--full')) {
      var portalCopy = COPY.portal;
      var full = createBand('full', portalCopy, portalCopy.start);
      showcase.insertAdjacentElement('afterend', full.el);
    }

    /* 2) SPA inline band as the first child of <main>, visible on allowed hashes */
    var main = document.querySelector('body > main');
    if (!main) return;
    var inlineCopy = Object.assign({ eyebrow: 'LING MASTER · 凌哥母版' }, SPA['#explore']);
    var inline = createBand('inline', inlineCopy, SPA['#explore'].start);
    main.insertBefore(inline.el, main.firstChild);

    var lastKey = null;
    function syncSpa() {
      var h = location.hash || '';
      var isPortal = (!h || h === '#portal');
      var cfg = SPA[h];
      if (isPortal || !cfg) {
        inline.el.classList.add('is-hidden');
        lastKey = null;
        return;
      }
      inline.el.classList.remove('is-hidden');
      if (lastKey !== h) {
        lastKey = h;
        inline.setCopy({ eyebrow: 'LING MASTER · ' + cfg.title.replace(' · 真人母版', ''), title: cfg.title, desc: cfg.desc });
        inline.select(cfg.start, true);
      }
    }
    window.addEventListener('hashchange', syncSpa);
    syncSpa();
    /* 兼容父页面重新切 portal29 的时机 */
    setTimeout(syncSpa, 300);
    setTimeout(syncSpa, 1200);
  }

  function initPage() {
    var maps = {
      '01':            { sel: 'body > .top',                        mode: 'after' },
      '04-command':    { sel: 'header.topbar',                      mode: 'after' },
      '04-observe':    { sel: '#app > header.m00-top',              mode: 'after', watch: true },
      '07':            { sel: 'main > .top',                        mode: 'after' },
      'dispatch':      { sel: '.m00-dispatch-land > header.m00-top', mode: 'after' },
      'design07':      { sel: 'body > header.m00-top',              mode: 'after' },
      '000':           { sel: 'header.site-head',                   mode: 'after' },
      'research05':    { sel: 'body > header.m00-top',              mode: 'after' },
      'research06':    { sel: 'body > header.m00-top',              mode: 'after' }
    };

    if (PAGE === '02') {
      /* full-height 100vh app: use a floating dock that opens the full 10-item gallery */
      if (document.querySelector('.lgm--dock')) return;
      var dock = createBand('dock', COPY['02'] || { eyebrow: '', title: '', desc: '' }, 0);
      document.body.appendChild(dock.el);
      return;
    }

    var cfg = maps[PAGE];
    if (!cfg) return;
    var copy = COPY[PAGE] || { eyebrow: 'LING MASTER · 凌哥母版', title: '凌哥真人母版', desc: '5 张母版图 + 5 条真人动态。', start: 0 };

    function tryInsert() {
      var anchor = document.querySelector(cfg.sel);
      if (!anchor) return false;
      if (anchor.nextElementSibling && anchor.nextElementSibling.matches('.lgm[data-lgm-band]')) return true;
      var band = createBand('strip', copy, copy.start || 0);
      anchor.insertAdjacentElement('afterend', band.el);
      band.el.classList.add('is-visible');
      /* 页面动态渲染（04-observe）替换 DOM 时停掉旧视频 */
      band.el.__lgm = band;
      return true;
    }

    if (tryInsert()) return;
    if (cfg.watch) {
      var host = document.getElementById('app') || document.body;
      var scheduled = false;
      var obs = new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(function () {
          scheduled = false;
          tryInsert();
        });
      });
      obs.observe(host, { childList: true, subtree: true });
      setTimeout(tryInsert, 600);
      setTimeout(tryInsert, 1800);
    }
  }

  ready(function () {
    if (PAGE === 'index') initIndex();
    else initPage();
  });
})();
