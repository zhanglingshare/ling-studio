/* 凌哥开发工作台 V0.6 × 真实感知层 桥接
 * 只做三件事：把 GitHub 只读观测灌进 V0.6、把真实模型/视觉结果放进「方舟机房」、
 * 给一个可用文字核对的合成语音汇报。不改 V0.6 的晨会与人物资产。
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

  /* ================= 合成语音（浏览器内置，不联网、不花钱） ================= */
  var TTS_NOTE = '合成语音（浏览器 TTS）· 非真人录音';
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var vs = speechSynthesis.getVoices() || [];
    var zh = vs.filter(function (v) { return /zh|Chinese|普通话/i.test((v.lang || '') + (v.name || '')); });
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

  function toast(s) {
    var t = q('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = s; t.classList.remove('hidden'); t.style.display = 'block';
    clearTimeout(t._tid); t._tid = setTimeout(function () { t.classList.add('hidden'); t.style.display = 'none'; }, 3200);
  }

  /* ================= 真实数字 ================= */
  function snapshotStats() {
    var snap = (D && D.snapshot) || {}, ok = 0, total = 0;
    Object.keys(snap).forEach(function (k) { total++; if (snap[k] && snap[k].status === 'ok') ok++; });
    return { ok: ok, total: total };
  }
  function news24() {
    var recent = (D && D.recent) || {}, out = [];
    Object.keys(recent).forEach(function (pid) {
      var list = recent[pid] || [], hit = list.filter(function (r) { return (r.ts * 1000) > NOW - 86400000; });
      if (hit.length) out.push({ id: pid, count: hit.length, latest: hit[0] });
    });
    out.sort(function (a, b) { return b.count - a.count || b.latest.ts - a.latest.ts; });
    return { list: out, total: out.reduce(function (a, x) { return a + x.count; }, 0) };
  }
  function usage() {
    var u = (D && D.usage_today) || {}, calls = 0, pin = 0, pout = 0, models = [];
    Object.keys(u).forEach(function (m) { var v = u[m] || {}; calls += v.calls || 0; pin += v.prompt_tokens || 0; pout += v.completion_tokens || 0; models.push(m); });
    return { calls: calls, pin: pin, pout: pout, models: models };
  }

  /* ================= 汇报文字稿：有就说，没有就说没有 ================= */
  function brief() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    var L = ['凌哥，' + (d.getMonth() + 1) + '月' + d.getDate() + '日' + d.getHours() + '点' + p(d.getMinutes()) + '分的汇报。'];
    if (!D) { L.push('GitHub 观测数据没有加载，今天的状态是未知，不能当作正常。'); L.push('汇报完毕。'); return L.join(''); }
    var s = snapshotStats();
    L.push('目前只读接入 ' + s.ok + ' 个子项目，观测截至 ' + stamp() + '。');
    var n = news24();
    if (n.list.length) {
      L.push('近 24 小时有 ' + n.list.length + ' 个员工有新提交，共 ' + n.total + ' 次。最多的是' + nm(n.list[0].id) + '，' + n.list[0].count + ' 次，最新一条是“' + String(n.list[0].latest.msg).slice(0, 60) + '”。');
    } else { L.push('近 24 小时没有新提交。没有变化，就不产生事件。'); }
    var A = D.analysis, okA = A && A.items ? A.items.filter(function (x) { return x.result; }) : [];
    if (okA.length) {
      var f = okA[0], r = f.result || {}, u = usage();
      L.push('认知层分析了 ' + okA.length + ' 个项目，用的是' + (u.models.join('、') || '方舟模型') + '。拿' + nm(f.project_id) + '举例：' + String(r.what || '').slice(0, 80).replace(/[。！？]$/, '') + '。风险是' + String(r.risk || '未说明').slice(0, 50).replace(/[。！？]$/, '') + '。这是模型判断，不是事实，要你核。');
    } else { L.push('认知层今天没有结论：没有新变化，就没有调用模型。'); }
    var V = D.vision, okV = V && V.items ? V.items.filter(function (x) { return ((x.result || {}).faults || []).length; }) : [];
    if (V && V.items && V.items.length) {
      okV.sort(function (a, b) { return b.result.faults.length - a.result.faults.length; });
      if (okV.length) {
        L.push('视觉模型看了 ' + V.items.length + ' 个页面，问题最多的是' + nm(okV[0].project_id) + '，' + okV[0].result.faults.length + ' 条，其中一条是：' + String(okV[0].result.faults[0]).replace(/[。！？]$/, '') + '。');
      } else { L.push('视觉模型看了 ' + V.items.length + ' 个页面，没有发现明确故障。'); }
    }
    L.push('以上都是观测与判断，提交不等于部署成功，也不等于功能合格。汇报完毕。');
    return L.join('');
  }

  function modal(html) {
    var old = q('#lspModal'); if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'lspModal';
    wrap.setAttribute('style', 'position:fixed;inset:0;z-index:60;background:#050a0fb8;display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(3px)');
    var box = document.createElement('div');
    box.setAttribute('style', 'background:#15232e;border:1px solid #4c5f6b;border-radius:14px;max-width:640px;width:100%;max-height:86vh;overflow:auto;padding:20px;color:#e8eef2');
    box.innerHTML = html;
    wrap.appendChild(box);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.body.appendChild(wrap);
    function close() { stopSpeak(); wrap.remove(); }
    return { box: box, close: close };
  }

  function openBrief() {
    var script = brief();
    var m = modal('<h2 style="font-size:19px;margin-bottom:8px">今日汇报 · 文字稿</h2>'
      + '<p style="font-size:11px;color:#93a6b4">' + TTS_NOTE + '。文字稿与朗读内容一致，可逐句核对。</p>'
      + '<p id="lspScript" style="font-size:13px;line-height:1.9;margin-top:10px">' + esc(script) + '</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button id="lspPlay" style="background:#d9b981;color:#18202a;font-weight:700">朗读</button><button id="lspStop">停止</button><button id="lspCopy">复制文字稿</button><button id="lspClose">关闭</button></div>'
      + '<p id="lspState" style="font-size:11px;color:#93a6b4;margin-top:10px"></p>');
    var v = pickVoice();
    q('#lspState', m.box).textContent = v ? '语音：' + v.name + '（' + v.lang + '）' : '这台设备没有中文语音包，只能读文字稿。';
    q('#lspPlay', m.box).onclick = function () { if (speak(script)) q('#lspState', m.box).textContent = '正在朗读…'; };
    q('#lspStop', m.box).onclick = function () { stopSpeak(); q('#lspState', m.box).textContent = '已停止'; };
    q('#lspCopy', m.box).onclick = function () { try { navigator.clipboard.writeText(script); toast('文字稿已复制'); } catch (e) { toast('复制失败，请手动选中'); } };
    q('#lspClose', m.box).onclick = function () { m.close(); };
  }

  /* ================= 真实观测面板 ================= */
  function panelHTML() {
    if (!D) return '<p style="color:#e7a9a5">观测数据没有加载：今天的状态是未知，不是正常。</p>';
    var s = snapshotStats(), u = usage(), n = news24(), hb = D.heartbeat || {};
    var A = D.analysis, V = D.vision;
    var rows = '';

    rows += '<div style="border-left:3px solid #79d6af;padding:8px 12px;margin-bottom:8px;background:#1b2b34;border-radius:6px">'
      + '<b>GitHub 只读</b> · 接入 <b style="color:#79d6af">' + s.ok + '</b>/' + s.total + ' 子项目 · 仓库 ' + (hb.repos_ok || 0) + '/' + (hb.repos_total || 0) + ' 可达 · 观测截至 ' + esc(stamp()) + '</div>';

    rows += '<div style="border-left:3px solid #7fd3e8;padding:8px 12px;margin-bottom:8px;background:#1b2b34;border-radius:6px"><b>近 24h 新提交</b> · '
      + (n.list.length ? n.list.length + ' 个员工 / ' + n.total + ' 次（每项目只取最近 5 条提交）· ' + n.list.slice(0, 3).map(function (x) { return esc(nm(x.id)) + ' ' + x.count; }).join('、') : '无变化（因此没有产生事件）') + '</div>';

    rows += '<div style="border-left:3px solid #d9b981;padding:8px 12px;margin-bottom:8px;background:#1b2b34;border-radius:6px"><b>认知层（判断·非事实）</b> · '
      + (A && A.items ? A.items.filter(function (x) { return x.result; }).length : 0) + ' 个项目分析 · 模型 ' + (u.models.length ? esc(u.models.join(' / ')) : '未知')
      + ' · token in ' + u.pin + ' / out ' + u.pout + ' · 今日调用 ' + u.calls + ' 次 · <span style="color:#e2b86b">费用未知（不估算）</span></div>';

    var faults = 0, top = [];
    if (V && V.items) {
      V.items.forEach(function (x) { var f = ((x.result || {}).faults) || []; faults += f.length; if (f.length) top.push({ id: x.project_id, n: f.length, first: f[0], http: x.http }); });
      top.sort(function (a, b) { return b.n - a.n; });
    }
    rows += '<div style="border-left:3px solid #e29a96;padding:8px 12px;background:#1b2b34;border-radius:6px"><b>视觉巡检（模型判断）</b> · '
      + (V && V.items ? V.items.length + ' 页 · ' + faults + ' 条疑似问题 · ' + esc(V.generated_at) : '今天还没跑') + '</div>';
    if (top.length) {
      rows += '<ul style="margin:8px 0 0 18px;font-size:12px;color:#c6d3dd;line-height:1.8">'
        + top.slice(0, 3).map(function (t) { return '<li>' + esc(nm(t.id)) + '（HTTP ' + (t.http || '?') + '，' + t.n + ' 条）：' + esc(t.first) + '</li>'; }).join('') + '</ul>';
    }
    rows += '<p style="font-size:11px;color:#8fa2b0;margin-top:8px">本页不实时调用模型；以上数字由 GitHub Actions 离线任务产出，可回溯到提交与截图。</p>';
    return rows;
  }

  function mountPanel() {
    if (q('#realPanel')) return;
    var live = q('section.liveHQ');
    if (!live || !live.parentNode) return;
    var sec = document.createElement('section');
    sec.id = 'realPanel';
    sec.className = 'panel';
    sec.setAttribute('style', 'margin:14px 0');
    sec.innerHTML = '<div class="panel-head"><div><h2>今日真实观测 · GitHub 只读</h2><small>提交 ≠ 部署成功 ≠ 功能合格；模型输出是判断</small></div>'
      + '<div class="spacer"></div><button id="lspBrief">听今日汇报（合成语音）</button><button id="lspText" style="background:transparent">看文字稿</button></div>'
      + '<div style="padding:12px">' + panelHTML() + '</div>';
    live.parentNode.insertBefore(sec, live.nextSibling);
    q('#lspBrief').onclick = function () {
      var script = brief();
      if (speak(script)) toast('正在朗读今日汇报（合成语音）');
    };
    q('#lspText').onclick = openBrief;
  }

  /* ================= 全部仓库：GitHub 上有几个就报几个 ================= */
  function mountRepos() {
    if (!D || !D.repos || q('#repoPanel')) return;
    var rows = D.repos, changed = D.changed_ids || [];
    var priv = rows.filter(function (r) { return r.private; }).length;
    var recent = rows.filter(function (r) { return r.last_date && Date.parse(r.last_date.replace(' ', 'T')) > NOW - 7 * 86400000; }).length;
    var live = q('#realPanel');
    if (!live) return;
    var sec = document.createElement('section');
    sec.id = 'repoPanel';
    sec.className = 'panel';
    sec.setAttribute('style', 'margin:14px 0');
    sec.innerHTML = '<div class="panel-head"><div><h2>全部仓库 · 有变化就报</h2><small>' + rows.length + ' 个仓库（私有 ' + priv + '）· 近 7 天有提交 ' + recent + ' 个 · 只反映变化，不评判真假</small></div></div>'
      + '<div style="padding:10px 12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;max-height:420px;overflow:auto">'
      + rows.map(function (r) {
        var isCh = changed.indexOf(r.project_id) >= 0;
        return '<div style="border:1px solid ' + (isCh ? '#7fae95' : '#32434e') + ';border-radius:8px;padding:8px 10px;background:#192934">'
          + '<div style="display:flex;align-items:center;gap:6px"><b style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.name) + '</b>'
          + (r.private ? '<span style="font-size:10px;border:1px solid #7b6a4c;color:#e3c78f;border-radius:4px;padding:0 4px">私有</span>' : '')
          + (isCh ? '<span style="font-size:10px;color:#79d6af">● 有变化</span>' : '')
          + '</div>'
          + '<div style="font-size:11px;color:#9fb3c1;margin-top:3px">' + (r.last_date ? esc(r.last_date) : '无提交') + ' · 30天 ' + (r.commits_30d || 0) + ' 次</div>'
          + '<div style="font-size:11px;color:#c3d0d9;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((r.last_msg || '').slice(0, 42)) + '</div>'
          + '</div>';
      }).join('') + '</div>';
    live.parentNode.insertBefore(sec, live.nextSibling);
  }

  /* ================= 方舟机房：换成真实离线结果 ================= */
  function mountArk() {
    var st = q('#arkStatus'), no = q('#arkNotice'), run = q('#arkRun'), dis = q('#arkDiscover'), grid = q('#arkModels');
    if (!st || !run) return;
    var hb = (D && D.heartbeat) || {}, u = usage(), A = D && D.analysis, V = D && D.vision;
    st.textContent = D ? '离线结果 · 观测截至 ' + stamp() : '数据未加载 · 状态未知';
    if (no) {
      no.textContent = D
        ? '本页不调用模型。真实结果由 GitHub Actions 每 2 小时采集、按需调用方舟；今日 ' + u.calls + ' 次调用，token in ' + u.pin + ' / out ' + u.pout + '。免费额度按「模型 × 天」独立，用尽自动降级；实际余额未知，不猜测。'
        : '观测数据未加载。启动采集后再看；不显示任何猜测值。';
    }
    run.disabled = false; run.textContent = '查看最近巡检';
    run.onclick = function () {
      if (!V || !V.items) { toast('今天还没有巡检结果'); return; }
      grid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;color:#93a6b4;margin-bottom:6px">最近一次视觉巡检 ' + esc(V.generated_at) + ' · ' + V.items.length + ' 页 · 模型判断，非事实</div>'
        + V.items.map(function (x) {
          var f = ((x.result || {}).faults) || [], bad = x.http >= 500 || !(x.result || {}).renders;
          return '<div style="border:1px solid ' + (bad ? '#8b4f4c' : '#374953') + ';border-radius:8px;padding:9px;background:#1a2a34">'
            + '<b style="font-size:12px">' + esc(nm(x.project_id)) + '</b>'
            + '<div style="font-size:11px;color:' + (bad ? '#e8a49f' : '#79d6af') + '">HTTP ' + (x.http || '?') + ' · ' + (bad ? '异常' : '正常渲染') + ' · ' + f.length + ' 条疑似问题</div>'
            + (f.length ? '<div style="font-size:11px;color:#bccbd6;margin-top:4px">' + esc(f[0]) + '</div>' : '')
            + '<a href="' + esc(x.url) + '" target="_blank" rel="noopener" style="font-size:11px">打开页面 ↗</a></div>';
        }).join('');
      toast('已载入最近一次巡检（' + V.items.length + ' 页）');
    };
    if (dis) dis.onclick = function () {
      var models = u.models.length ? u.models : ['（尚无调用记录）'];
      grid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;color:#93a6b4;margin-bottom:6px">接口可列出 48 个模型；实测可用 7 个（含 1 个视觉主力）。下面是今天真正用到的：</div>'
        + models.map(function (m) {
          var v = (u.models.length ? (D.usage_today[m] || {}) : {});
          return '<div style="border:1px solid #374953;border-radius:8px;padding:9px;background:#1a2a34"><b style="font-size:12px">' + esc(m) + '</b>'
            + '<div style="font-size:11px;color:#93a6b4">调用 ' + (v.calls || 0) + ' 次 · in ' + (v.prompt_tokens || 0) + ' / out ' + (v.completion_tokens || 0) + ' · 费用未知</div></div>';
        }).join('');
      toast('已列出今日实际使用的模型');
    };
  }

  /* ================= 灌入真实观测 ================= */
  function applyObs() {
    if (!D || !D.observations || !window.LingStudio || !LingStudio.applyObservations) return 0;
    try {
      var n = LingStudio.applyObservations({ schema: 'ling-studio.observations.v1', records: D.observations });
      return n || 0;
    } catch (e) {
      console.warn('观测应用失败', e);
      toast('观测应用失败：' + (e && e.message || '格式不符'));
      return 0;
    }
  }

  function fixCounters() {
    if (!D) return;
    var s = snapshotStats();
    var ps = document.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var t = ps[i].textContent;
      if (t.indexOf('实时接入') >= 0) {
        var rc = (D.repos || []).length;
        ps[i].textContent = t.replace(/实时接入\s*\d+/, 'GitHub 只读接入 ' + s.ok + ' 个节点（' + rc + ' 个仓库）');
        break;
      }
    }
    var all = document.body.innerText || '';
    if (all.indexOf('四个项目组') >= 0) {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
      while (n = w.nextNode()) { if (n.nodeValue.indexOf('四个项目组') >= 0) n.nodeValue = n.nodeValue.replace('四个项目组', '五个项目组'); }
    }
    var badges = document.querySelectorAll('header span, header .demo, header .badge');
    for (var j = 0; j < badges.length; j++) {
      if (/演练模式/.test(badges[j].textContent)) { badges[j].textContent = '演练 + 真实观测'; break; }
    }
  }
  function boot() {
    var n = applyObs();
    mountPanel();
    mountRepos();
    mountArk();
    fixCounters();
    setTimeout(fixCounters, 1200);
    setTimeout(fixCounters, 3000);
    console.log('[bridge] 观测已应用', n);
  }

  /* V0.6 会因晨会/状态重绘而清掉外部插入的块：加一个守护，缺了就补，不重复插 */
  function ensure() {
    if (!D) return;
    if (!q('#realPanel')) mountPanel();
    if (!q('#repoPanel')) mountRepos();
    if (!q('#arkStatus') || !/观测截至|数据未加载/.test(q('#arkStatus').textContent)) mountArk();
    fixCounters();
  }
  setInterval(function () { try { ensure(); } catch (e) {} }, 1800);

  window.addEventListener('load', function () { setTimeout(boot, 300); });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 800); });
  window.LSP = { brief: brief, speak: speak, openBrief: openBrief, data: D };
})();
