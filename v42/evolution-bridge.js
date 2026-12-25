/* 凌哥工作台 · 进化桥接 v1.0（只读，不改现有 UI / 导出视频）
 * 用法：<script src="../evolution-bridge.js" data-page="05" defer></script>
 * 默认行为：读取 data/evolution/ledger.json，把本页状态写到 <html data-ling-evo="...">，
 *          并把 window.LingEvolution 暴露给控制台/后续功能；不插 DOM、不拦截交互、不发起模型调用。
 * 只有显式带 ?evo=1 时才注入一个只读的“进化台账”浮层（不替代原页面）。
 */
(function () {
  var script = document.currentScript;
  var base = new URL('.', (script && script.src) || location.href);
  var pageId = (script && script.dataset && script.dataset.page) || (function () {
    var p = location.pathname;
    if (p.indexOf('04-observe') >= 0 || p.indexOf('04-command') >= 0) return '04';
    if (p.indexOf('02-editorial') >= 0) return '02';
    if (p.indexOf('realm03') >= 0) return '03';
    if (/\/05(-|\.html)?/.test(p)) return '05';
    if (/\/06(-|\.html)?/.test(p)) return '06';
    if (p.indexOf('design07') >= 0) return '07';
    return '';
  })();
  var ledgerUrl = new URL('data/evolution/ledger.json', base).href;
  var state = { page: pageId, ledger: null, record: null, error: null };

  function statusLabel(s) {
    return ({ degraded: '降级', stale: '待补', partial: '部分', manual: '命令驱动', ok: '正常', live: '在线', error: '报错', offline: '离线' }[s] || s || '未知');
  }

  function paint(record, ledger) {
    state.record = record;
    state.ledger = ledger;
    var root = document.documentElement;
    root.setAttribute('data-ling-evo-page', pageId || 'unknown');
    root.setAttribute('data-ling-evo', record ? record.status : 'unknown');
    root.setAttribute('data-ling-evo-freshness', record && record.freshness ? String(record.freshness.latest || '') : '');
    root.setAttribute('data-ling-evo-candidates', record ? String((record.candidates || []).length) : '0');
    if (window.console && console.info) {
      console.info('[LingEvolution] page=' + pageId + ' status=' + (record ? record.status : 'unknown') +
        ' latest=' + (record && record.freshness ? record.freshness.latest : '—') +
        ' next=' + (record ? record.next_action : '—'));
    }
    if (location.search.indexOf('evo=1') >= 0) drawer(record, ledger);
  }

  function drawer(record, ledger) {
    if (document.getElementById('lingEvoDrawer')) return;
    var el = document.createElement('div');
    el.id = 'lingEvoDrawer';
    el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483646;max-width:340px;max-height:70vh;overflow:auto;background:#0b1220;color:#e8eef7;border:1px solid #2c4a6b;border-radius:12px;padding:12px 14px;font:12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5);';
    if (!record) {
      el.innerHTML = '<b>进化台账</b><br>本页暂无记录或台账未加载。';
    } else {
      var checks = (record.checks || []).map(function (c) {
        return '<div>' + (c.ok ? '✅ ' : '⚠️ ') + c.label + '：' + String(c.detail || '').replace(/[<>&]/g, '') + '</div>';
      }).join('');
      var cands = (record.candidates || []).slice(0, 3).map(function (c) {
        return '<div style="margin-top:6px"><b>' + c.score + ' · ' + c.layer + '</b> ' + c.title + '</div>';
      }).join('');
      el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>进化台账 · ' + record.id + ' ' + record.name + '</b><button id="lingEvoClose" style="background:none;border:1px solid #41618a;color:#9fc2e8;border-radius:6px;cursor:pointer">关闭</button></div>' +
        '<div style="margin:6px 0;color:#ffcf6e">' + statusLabel(record.status) + '：' + record.status_label + '</div>' +
        '<div style="opacity:.8">数据：' + (record.freshness && record.freshness.latest || '—') + ' · 规则：手动触发 · 本轮模型调用：' + ((ledger && ledger.summary && ledger.summary.model_calls_this_run) || 0) + '</div>' +
        '<div style="margin-top:8px;border-top:1px solid #22364f;padding-top:8px">' + checks + '</div>' +
        '<div style="margin-top:8px;border-top:1px solid #22364f;padding-top:8px">' + cands + '</div>' +
        '<div style="margin-top:8px;opacity:.8">下一步：' + String(record.next_action || '').replace(/[<>&]/g, '') + '</div>';
    }
    document.body.appendChild(el);
    var btn = document.getElementById('lingEvoClose');
    if (btn) btn.onclick = function () { el.remove(); };
  }

  function load() {
    return fetch(ledgerUrl, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (ledger) {
        var rec = null;
        (ledger.pages || []).forEach(function (p) { if (p.id === pageId) rec = p; });
        paint(rec, ledger);
        return ledger;
      })
      .catch(function (e) {
        state.error = String(e);
        if (window.console && console.warn) console.warn('[LingEvolution] ledger load failed:', e);
        paint(null, null);
        return null;
      });
  }

  window.LingEvolution = {
    page: pageId,
    get state() { return state; },
    refresh: load,
    status: function () { return state.record ? state.record.status : 'unknown'; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();