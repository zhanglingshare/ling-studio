/* 凌哥开发工作台 V0.7/V0.8 · 变化驱动桥接
 * 契约：ling-studio.events.v2（repo.commit 携带 40 位 SHA 与文件差异）
 * 页面不主动访问 GitHub：只消费 CI 采集产物；没有变化就不产生事件。
 */
(function () {
  'use strict';
  var D = window.LING_DATA || null;
  var NOW = Date.now();

  function q(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function names() { var m = {}; try { (window.LingStudio.projectRegistry() || []).forEach(function (p) { m[p.id] = p.name; }); } catch (e) {} return m; }
  var NAME = names();
  function nm(id) { return NAME[id] || id; }
  function stamp() { var h = D && D.heartbeat; return h && h.taken_at ? h.taken_at : '未知'; }
  function toast(s) {
    var t = q('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = s; t.classList.remove('hidden'); t.style.display = 'block';
    clearTimeout(t._tid); t._tid = setTimeout(function () { t.classList.add('hidden'); t.style.display = 'none'; }, 3400);
  }

  /* ================= 合成语音（浏览器内置，不联网、不花钱） ================= */
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var zh = (speechSynthesis.getVoices() || []).filter(function (v) { return /zh|Chinese|普通话/i.test((v.lang || '') + (v.name || '')); });
    if (!zh.length) return null;
    function score(v) {
      var s = 0;
      if (/zh[-_]CN/i.test(v.lang || '')) s += 3;
      if (/Xiaoxiao|Yunxi|Xiaoyi|Huihui|Tingting|Yaoyao|女|Female|Google|Microsoft/i.test(v.name || '')) s += 2;
      if (v.localService) s += 1;
      return s;
    }
    return zh.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }
  function stopSpeak() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  function speak(text, done) {
    if (!('speechSynthesis' in window)) { toast('这台设备不支持浏览器语音，已显示文字稿'); done && done(false); return false; }
    var v = pickVoice();
    if (!v && (speechSynthesis.getVoices() || []).length === 0) { setTimeout(function () { speak(text, done); }, 400); return true; }
    if (!v) { toast('这台设备没有中文语音包，只能读文字稿'); done && done(false); return false; }
    speechSynthesis.cancel();
    var parts = String(text).split(/(?<=[。！？；：\n])/).map(function (x) { return x.trim(); }).filter(Boolean);
    var chunks = [], cur = '';
    parts.forEach(function (p) { if ((cur + p).length > 110) { if (cur) chunks.push(cur); cur = p; } else { cur += p; } });
    if (cur) chunks.push(cur);
    chunks.forEach(function (c, i) {
      var u = new SpeechSynthesisUtterance(c);
      u.lang = 'zh-CN'; u.voice = v; u.rate = 0.95; u.pitch = 1.02;
      if (i === chunks.length - 1) u.onend = function () { done && done(true); };
      speechSynthesis.speak(u);
    });
    return true;
  }

  /* ================= 汇报稿：只说真实事件 ================= */
  function brief() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    var L = ['凌哥，' + (d.getMonth() + 1) + '月' + d.getDate() + '日' + d.getHours() + '点' + p(d.getMinutes()) + '分的汇报。'];
    if (!D) { L.push('采集数据没有加载，今天的状态是未知，不能当作正常。'); return L.join(''); }
    var ev = (D.events || []).filter(function (e) { return e.type === 'repo.commit'; });
    var hb = D.heartbeat || {}, s = D.snapshot || {};
    var ok = Object.keys(s).filter(function (k) { return s[k] && s[k].status === 'ok'; }).length;
    L.push('现在只读接入 ' + ok + ' 个节点，仓库 ' + (hb.repos_ok || 0) + ' 个可达，观测截至 ' + stamp() + '。');
    if (ev.length) {
      var top = ev[0], n = ev.length;
      var files = (top.change && top.change.files) || [];
      L.push('最近一共有 ' + n + ' 条代码变化事件。最新一条是' + nm(top.project_id) + '：' + String(top.message).slice(0, 120) + '。');
      if (files.length) {
        L.push('涉及 ' + files.length + ' 个文件，第一条是 ' + files[0].path + '，加 ' + files[0].additions + ' 行、减 ' + files[0].deletions + ' 行。');
      } else if (top.change && top.change.after_sha) {
        L.push('这次提交没有触及登记的路径，具体文件清单未取到，SHA 是 ' + String(top.change.after_sha).slice(0, 7) + '。');
      }
    } else {
      L.push('这段时间没有新的代码变化。没有变化，就不产生事件。');
    }
    var A = D.analysis, okA = A && A.items ? A.items.filter(function (x) { return x.result; }) : [];
    if (okA.length) {
      var f = okA[0], r = f.result || {};
      L.push('认知层另有 ' + okA.length + ' 条判断，其中' + nm(f.project_id) + '：' + String(r.what || '').slice(0, 70).replace(/[。！？]$/, '') + '。这是模型判断，不是事实。');
    } else { L.push('认知层今天没有结论：没有新变化，就没有调用模型。'); }
    L.push('以上都是观测与判断，提交不等于部署成功，也不等于功能合格。汇报完毕。');
    return L.join('');
  }

  function modal(html) {
    var old = q('#lspModal'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'lspModal';
    wrap.setAttribute('style', 'position:fixed;inset:0;z-index:70;background:#050a0fb8;display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(3px)');
    var box = document.createElement('div');
    box.setAttribute('style', 'background:#15232e;border:1px solid #4c5f6b;border-radius:14px;max-width:660px;width:100%;max-height:86vh;overflow:auto;padding:20px;color:#e8eef2');
    box.innerHTML = html; wrap.appendChild(box);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.body.appendChild(wrap);
    function close() { stopSpeak(); wrap.remove(); }
    return { box: box, close: close };
  }

  function openBrief() {
    var script = brief();
    var m = modal('<h2 style="font-size:19px;margin-bottom:8px">今日汇报 · 文字稿</h2>'
      + '<p style="font-size:11px;color:#93a6b4">合成语音（浏览器 TTS）· 非真人录音。文字稿与朗读内容一致。</p>'
      + '<p style="font-size:13px;line-height:1.9;margin-top:10px">' + esc(script) + '</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button id="lspPlay" style="background:#d9b981;color:#18202a;font-weight:700">朗读</button><button id="lspStop">停止</button><button id="lspCopy">复制文字稿</button><button id="lspClose">关闭</button></div>'
      + '<p id="lspState" style="font-size:11px;color:#93a6b4;margin-top:10px"></p>');
    var v = pickVoice();
    q('#lspState', m.box).textContent = v ? '语音：' + v.name + '（' + v.lang + '）' : '这台设备没有中文语音包，只能读文字稿。';
    q('#lspPlay', m.box).onclick = function () { if (speak(script)) q('#lspState', m.box).textContent = '正在朗读…'; };
    q('#lspStop', m.box).onclick = function () { stopSpeak(); q('#lspState', m.box).textContent = '已停止'; };
    q('#lspCopy', m.box).onclick = function () { try { navigator.clipboard.writeText(script); toast('文字稿已复制'); } catch (e) { toast('复制失败，请手动选中'); } };
    q('#lspClose', m.box).onclick = function () { m.close(); };
  }

  /* ================= 采集状态条 ================= */
  function statusBar() {
    if (!D) return '<p style="color:#e7a9a5">采集数据没有加载：状态未知，不是正常。</p>';
    var hb = D.heartbeat || {}, ev = (D.events || []).filter(function (e) { return e.type === 'repo.commit'; });
    var rows = '';
    rows += '<div style="border-left:3px solid #79d6af;padding:8px 12px;margin-bottom:8px;background:#1b2b34;border-radius:6px"><b>采集</b> · 仓库 ' + (hb.repos_ok || 0) + '/' + (hb.repos_total || 0) + ' 可达 · 观测截至 ' + esc(stamp()) + ' · 采集不依赖方舟 Key</div>';
    rows += '<div style="border-left:3px solid #7fd3e8;padding:8px 12px;background:#1b2b34;border-radius:6px"><b>变化事件</b> · ' + ev.length + ' 条（本页累计）· '
      + (ev.length ? esc(nm(ev[0].project_id)) + ' 最新：' + esc(String(ev[0].message).slice(0, 90)) : '没有变化就不产生事件') + '</div>';
    return rows;
  }

  function mountPanel() {
    if (q('#lspStatus')) return;
    var live = q('section.liveHQ') || q('section.panel');
    if (!live || !live.parentNode) return;
    var sec = document.createElement('section');
    sec.id = 'lspStatus'; sec.className = 'panel'; sec.setAttribute('style', 'margin:14px 0');
    sec.innerHTML = '<div class="panel-head"><div><h2>采集与变化 · GitHub 只读</h2><small>提交 ≠ 部署 · 没有变化只刷新采集时间</small></div>'
      + '<div class="spacer"></div><button id="lspBrief">听今日汇报（合成语音）</button><button id="lspText" style="background:transparent">看文字稿</button><button id="lspReload" style="background:transparent">重载最近采集</button></div>'
      + '<div style="padding:12px" id="lspStatusBody">' + statusBar() + '</div>';
    live.parentNode.insertBefore(sec, live.nextSibling);
    q('#lspBrief').onclick = function () { if (speak(brief())) toast('正在朗读（合成语音）'); };
    q('#lspText').onclick = openBrief;
    q('#lspReload').onclick = reload;
  }

  function refreshBody() { var b = q('#lspStatusBody'); if (b) b.innerHTML = statusBar(); }

  /* ================= 应用事件 / 观测 ================= */
  function applyAll() {
    if (!D || !window.LingStudio) return 0;
    var n = 0;
    try {
      if (D.events && D.events.length && LingStudio.applyEvents) {
        n += LingStudio.applyEvents({ schema: 'ling-studio.events.v2', events: D.events }) || 0;
      }
    } catch (e) { console.warn('事件应用失败', e); toast('事件格式被拒：' + (e.message || e)); }
    try {
      if (D.observations && LingStudio.applyObservations) {
        LingStudio.applyObservations({ schema: 'ling-studio.observations.v1', records: D.observations });
      }
    } catch (e) { console.warn('观测应用失败（页面可能不含该接口）', e); }
    return n;
  }

  function reload() {
    fetch('data.js?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) {
        var m = t.match(/window\.LING_DATA=(.*);\s*$/s); if (!m) throw new Error('格式不符');
        D = window.LING_DATA = JSON.parse(m[1]);
        var n = applyAll(); refreshBody(); toast('已重载最近一次采集（新增 ' + n + ' 条事件）');
      }).catch(function (e) { toast('重载失败：' + (e.message || e) + '（页面不会主动访问 GitHub）'); });
  }

  function fixLabels() {
    var b = q('#scanNow'); if (b) { b.textContent = '重载最近采集'; b.onclick = reload; }
    var tag = null;
    var spans = document.querySelectorAll('header span, header .demo, header .badge');
    for (var i = 0; i < spans.length; i++) { if (/演练模式/.test(spans[i].textContent)) { tag = spans[i]; break; } }
    if (tag) tag.textContent = '演练 + 真实观测';
  }

  function boot() {
    var n = applyAll();
    mountPanel(); fixLabels();
    setTimeout(function () { mountPanel(); refreshBody(); }, 1500);
    console.log('[v07 bridge] 新应用事件', n);
  }

  setInterval(function () { try { if (!q('#lspStatus')) mountPanel(); refreshBody(); } catch (e) {} }, 2000);
  window.addEventListener('load', function () { setTimeout(boot, 300); });
  window.LSP = { brief: brief, speak: speak, openBrief: openBrief, reload: reload, get data() { return D; } };
})();
