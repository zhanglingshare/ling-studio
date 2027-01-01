/* 凌哥工作台 · 07 选题拍板 cloud relay widget.
 * GitHub Pages 静态页 -> 火山引擎函数 ling07-relay -> HCY02 本机代理 -> 07 job / S2 handoff.
 * 无口令、无密钥硬编码；口令只随本次 HTTPS 请求发送，不写入 localStorage。
 */
(function () {
  'use strict';
  if (window.__LING07_APPROVAL_WIDGET__) return;
  window.__LING07_APPROVAL_WIDGET__ = true;

  var cfg = window.LING07_APPROVAL_CONFIG || {};
  var jobId = String(cfg.jobId || '').trim();
  var endpoint = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
  var candidates = Array.isArray(cfg.candidates) ? cfg.candidates.slice() : [];
  if (!jobId || !endpoint || !candidates.length) return;
  candidates.sort(function (a, b) { return Number(a.rank) - Number(b.rank); });

  var STORE_KEY = 'lingge.topicApproval.' + jobId;
  var PENDING_KEY = 'lingge.topicApproval.pending.' + jobId;
  var pollTimer = null;
  var healthTimer = null;
  var activeRequestId = null;
  var finished = false;

  function readStore(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeStore(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function removeStore(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function candidateByRank(rank) {
    for (var i = 0; i < candidates.length; i++) if (Number(candidates[i].rank) === Number(rank)) return candidates[i];
    return null;
  }
  function candidateTitle(rank, result) {
    if (result && result.candidate_title) return result.candidate_title;
    var c = candidateByRank(rank);
    return c ? c.title : ('候选 ' + rank);
  }
  function fmtTime(s) {
    if (!s) return '';
    try { return new Date(s).toLocaleString('zh-CN', { hour12: false }); } catch (e) { return String(s); }
  }

  var style = document.createElement('style');
  style.id = 'l07-approval-style';
  style.textContent = [
    ':root{--l07-gold:#f4cf8f;--l07-ink:#f2f6fb;--l07-mut:#9fb2c5;--l07-line:rgba(255,255,255,.13);--l07-teal:#8fd3ea;--l07-ok:#67d49a;--l07-red:#ff9b9b}',
    '#l07-fab{position:fixed;right:18px;bottom:18px;z-index:99990;border:0;border-radius:999px;padding:12px 18px;font:800 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;color:#1a1308;background:linear-gradient(135deg,#f6d79b,#e2ac5d);box-shadow:0 10px 30px rgba(0,0,0,.38),0 0 0 1px rgba(255,255,255,.18) inset;cursor:pointer;letter-spacing:.02em}',
    '#l07-fab:hover{filter:brightness(1.06)}',
    '#l07-fab.is-approved{background:linear-gradient(135deg,#8be0af,#5abb87);color:#082115}',
    '#l07-modal{position:fixed;inset:0;z-index:99991;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(3,8,14,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
    '#l07-modal.is-open{display:flex}',
    '#l07-dialog{width:min(620px,100%);max-height:min(88vh,760px);overflow:auto;border-radius:16px;border:1px solid rgba(244,207,143,.28);background:linear-gradient(165deg,#101b29 0%,#0a121c 65%,#12121c 100%);color:var(--l07-ink);box-shadow:0 28px 80px rgba(0,0,0,.6);padding:22px 22px 20px;font:14px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif}',
    '#l07-dialog *{box-sizing:border-box}',
    '.l07-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:6px}',
    '.l07-kicker{font:700 10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;color:var(--l07-gold)}',
    '.l07-title{font-size:21px;font-weight:800;margin:5px 0 2px;letter-spacing:-.01em}',
    '.l07-sub{color:var(--l07-mut);font-size:12px;word-break:break-all}',
    '.l07-close{background:rgba(255,255,255,.06);border:1px solid var(--l07-line);color:var(--l07-mut);border-radius:8px;width:32px;height:32px;font-size:18px;line-height:1;cursor:pointer;flex:0 0 auto}',
    '.l07-close:hover{color:#fff;border-color:rgba(255,255,255,.3)}',
    '.l07-health{display:inline-flex;align-items:center;gap:6px;margin:10px 0 14px;padding:4px 9px;border-radius:999px;border:1px solid var(--l07-line);font-size:11.5px;color:var(--l07-mut);background:rgba(255,255,255,.03)}',
    '.l07-dot{width:7px;height:7px;border-radius:50%;background:#7b8794;box-shadow:0 0 0 3px rgba(123,135,148,.15)}',
    '.l07-dot.ok{background:var(--l07-ok);box-shadow:0 0 0 3px rgba(103,212,154,.16)}',
    '.l07-dot.warn{background:#f2c14e;box-shadow:0 0 0 3px rgba(242,193,78,.16)}',
    '.l07-dot.bad{background:var(--l07-red);box-shadow:0 0 0 3px rgba(255,155,155,.16)}',
    '.l07-cands{display:grid;gap:9px;margin:4px 0 14px}',
    '.l07-cand{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--l07-line);border-radius:11px;padding:12px 13px;cursor:pointer;background:rgba(255,255,255,.018);transition:.16s}',
    '.l07-cand:hover{border-color:rgba(143,211,234,.42);background:rgba(143,211,234,.04)}',
    '.l07-cand input{margin-top:4px;accent-color:var(--l07-gold);flex:0 0 auto}',
    '.l07-cand .l07-ct{font-weight:800;font-size:14.5px;line-height:1.45}',
    '.l07-cand .l07-rank{font-size:11px;color:var(--l07-gold);font-weight:700;letter-spacing:.06em;margin-right:6px}',
    '.l07-tag{display:inline-block;font-size:10.5px;padding:1px 7px;border:1px solid rgba(244,207,143,.34);border-radius:999px;color:var(--l07-gold);margin-left:6px;vertical-align:1px;font-weight:600}',
    '.l07-field{margin-top:10px}',
    '.l07-field label{display:block;font-size:11.5px;color:var(--l07-mut);margin-bottom:5px;letter-spacing:.04em}',
    '.l07-field input{width:100%;background:rgba(0,0,0,.28);border:1px solid var(--l07-line);color:var(--l07-ink);border-radius:9px;padding:10px 11px;font-size:14px;outline:none}',
    '.l07-field input:focus{border-color:rgba(143,211,234,.58)}',
    '.l07-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}',
    '.l07-actions{display:flex;align-items:center;gap:11px;flex-wrap:wrap;margin-top:16px}',
    '#l07-submit{border:0;border-radius:9px;padding:11px 17px;font-weight:800;font-size:14px;color:#1b1408;background:linear-gradient(135deg,#f4cf8f,#e4ae62);cursor:pointer}',
    '#l07-submit:disabled{opacity:.5;cursor:not-allowed}',
    '#l07-msg{font-size:12.5px;color:var(--l07-mut);min-height:20px;flex:1 1 200px}',
    '#l07-msg.err{color:var(--l07-red)}',
    '#l07-msg.ok{color:var(--l07-ok)}',
    '.l07-success{margin-top:14px;border:1px solid rgba(103,212,154,.38);border-radius:12px;padding:15px 15px 13px;background:linear-gradient(160deg,rgba(20,46,36,.72),rgba(10,18,24,.9));display:none}',
    '.l07-success.is-open{display:block}',
    '.l07-success h3{margin:0 0 6px;color:var(--l07-ok);font-size:17px}',
    '.l07-kv{display:grid;grid-template-columns:92px 1fr;gap:4px 10px;font-size:12.5px;margin-top:8px}',
    '.l07-kv span:nth-child(odd){color:var(--l07-mut)}',
    '.l07-note{margin-top:13px;padding-top:11px;border-top:1px solid var(--l07-line);color:var(--l07-mut);font-size:11.5px;line-height:1.75}',
    '.l07-steps{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px;color:var(--l07-mut);margin-top:3px}',
    '.l07-steps b{color:var(--l07-gold);font-weight:700}',
    '@media(max-width:560px){#l07-fab{right:12px;bottom:12px;padding:11px 15px;font-size:13px}#l07-dialog{padding:17px 15px 15px;border-radius:13px}.l07-grid{grid-template-columns:1fr}}'
  ].join('');
  document.head.appendChild(style);

  var fab = document.createElement('button');
  fab.id = 'l07-fab';
  fab.type = 'button';
  fab.textContent = '凌哥拍板';
  var modal = document.createElement('div');
  modal.id = 'l07-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'l07-title');
  modal.innerHTML = [
    '<div id="l07-dialog">',
    '  <div class="l07-head">',
    '    <div>',
    '      <div class="l07-kicker">LINGGE / 07 TOPIC APPROVAL</div>',
    '      <div class="l07-title" id="l07-title">07 选题拍板</div>',
    '      <div class="l07-sub">' + esc(jobId) + ' · 云端实时中转 → HCY02 本机写入</div>',
    '    </div>',
    '    <button type="button" class="l07-close" id="l07-close" aria-label="关闭">×</button>',
    '  </div>',
    '  <div class="l07-health" id="l07-health"><span class="l07-dot" id="l07-dot"></span><span id="l07-health-text">正在检查云端中转…</span></div>',
    '  <div class="l07-steps"><span>点一下</span><b>→</b><span>云端校验排队</span><b>→</b><span>HCY02 拉取写入</span><b>→</b><span>自动接上 S2</span></div>',
    '  <form id="l07-form" autocomplete="off">',
    '    <div class="l07-cands" id="l07-cands"></div>',
    '    <div class="l07-grid">',
    '      <div class="l07-field"><label for="l07-password">拍板口令</label><input id="l07-password" type="password" autocomplete="off" placeholder="请输入拍板口令"></div>',
    '      <div class="l07-field"><label for="l07-quote">拍板原话</label><input id="l07-quote" type="text" value="就做这条" placeholder="凌哥拍板原话"></div>',
    '    </div>',
    '    <div class="l07-actions"><button type="submit" id="l07-submit">拍板同意并接上 S2</button><span id="l07-msg"></span></div>',
    '  </form>',
    '  <div class="l07-success" id="l07-success"><h3>已拍板 · 已接上 S2</h3><div class="l07-kv" id="l07-success-kv"></div></div>',
    '  <div class="l07-note">口令只随本次 HTTPS 请求发送到云端函数校验，不保存、不写入公开仓库；拍板由 HCY02 本机代理真实写入 07 任务单和 S2 交接单，不跳过 G1 方案、样片、审片、发布门。</div>',
    '</div>'
  ].join('');

  function renderCandidates(defaultRank) {
    var box = document.getElementById('l07-cands');
    box.innerHTML = candidates.map(function (c, i) {
      var checked = Number(c.rank) === Number(defaultRank) || (defaultRank == null && i === 0);
      var tag = c.tag ? '<span class="l07-tag">' + esc(c.tag) + '</span>' : '';
      return '<label class="l07-cand"><input type="radio" name="l07-rank" value="' + esc(c.rank) + '"' + (checked ? ' checked' : '') + '>' +
        '<span><span class="l07-rank">#' + esc(c.rank) + '</span><span class="l07-ct">' + esc(c.title) + '</span>' + tag + '</span></label>';
    }).join('');
  }

  function setMsg(text, cls) {
    var el = document.getElementById('l07-msg');
    el.textContent = text || '';
    el.className = cls || '';
  }

  function setHealth(state, text) {
    var dot = document.getElementById('l07-dot');
    dot.className = 'l07-dot ' + (state || '');
    document.getElementById('l07-health-text').textContent = text || '';
  }

  function currentRank() {
    var el = document.querySelector('#l07-form input[name="l07-rank"]:checked');
    return el ? Number(el.value) : null;
  }

  function showSuccess(result) {
    finished = true;
    activeRequestId = null;
    removeStore(PENDING_KEY);
    var form = document.getElementById('l07-form');
    var box = document.getElementById('l07-success');
    var kv = document.getElementById('l07-success-kv');
    form.style.display = 'none';
    box.classList.add('is-open');
    kv.innerHTML = [
      '<span>选题</span><span>' + esc(jobId) + '</span>',
      '<span>拍板结果</span><span>' + esc(candidateTitle(result.candidate_rank || (result.candidate_id || '').split('-c').pop(), result)) + '</span>',
      '<span>记录时间</span><span>' + esc(fmtTime(result.approved_at)) + '</span>',
      '<span>下一阶段</span><span>S2 文案锁稿（awaiting_script）</span>'
    ].join('');
    fab.classList.add('is-approved');
    fab.textContent = '已拍板 · 查看';
    setMsg('', '');
  }

  function showApprovedFromStore(rec) {
    var form = document.getElementById('l07-form');
    var box = document.getElementById('l07-success');
    form.style.display = 'none';
    box.classList.add('is-open');
    document.getElementById('l07-success-kv').innerHTML = [
      '<span>选题</span><span>' + esc(jobId) + '</span>',
      '<span>拍板结果</span><span>' + esc(rec.candidate_title || candidateTitle(rec.candidate_rank || 1)) + '</span>',
      '<span>记录时间</span><span>' + esc(fmtTime(rec.approved_at)) + '</span>',
      '<span>下一阶段</span><span>S2 文案锁稿（awaiting_script）</span>'
    ].join('');
    fab.classList.add('is-approved');
    fab.textContent = '已拍板 · 查看';
  }

  function resetFormView() {
    finished = false;
    document.getElementById('l07-form').style.display = '';
    document.getElementById('l07-success').classList.remove('is-open');
    document.getElementById('l07-success-kv').innerHTML = '';
    fab.classList.remove('is-approved');
    fab.textContent = '凌哥拍板';
  }

  async function checkHealth() {
    try {
      var r = await fetch(endpoint + '/api/topic-approval/health', { cache: 'no-store' });
      var d = await r.json();
      if (!d || !d.ok) throw new Error('bad health');
      if (d.agent_online) setHealth('ok', '云端中转在线 · HCY02 本机代理在线');
      else setHealth('warn', '云端中转在线 · HCY02 本机代理离线（请求可先排队）');
    } catch (e) {
      setHealth('bad', '云端中转连接失败，请稍后再试');
    }
  }

  function startPolling(requestId) {
    activeRequestId = requestId;
    writeStore(PENDING_KEY, { request_id: requestId, job_id: jobId, started_at: Date.now() });
    setMsg('请求已到云端，等待 HCY02 本机代理拉取…', '');
    var started = Date.now();
    async function tick() {
      if (activeRequestId !== requestId) return;
      try {
        var r = await fetch(endpoint + '/api/topic-approval/request/' + encodeURIComponent(requestId), { cache: 'no-store' });
        var d = await r.json();
        if (r.status === 404) {
          activeRequestId = null;
          removeStore(PENDING_KEY);
          setMsg('请求已过期，请重新拍板。', 'err');
          document.getElementById('l07-submit').disabled = false;
          return;
        }
        if (!d.ok) throw new Error(d.error || '查询失败');
        var req = d.request || {};
        if (req.status === 'queued') {
          setMsg('请求已到云端，等待 HCY02 本机代理拉取…', '');
        } else if (req.status === 'applying') {
          setMsg('HCY02 已拉取，正在写入 07 任务单和 S2 交接…', '');
        } else if (req.status === 'done') {
          var result = req.result || {};
          result.candidate_rank = req.candidate_rank;
          writeStore(STORE_KEY, result);
          showSuccess(result);
          return;
        } else if (req.status === 'error') {
          activeRequestId = null;
          removeStore(PENDING_KEY);
          document.getElementById('l07-submit').disabled = false;
          setMsg('本机写入失败：' + (req.error || '未知错误'), 'err');
          return;
        }
        if (Date.now() - started > 120000) {
          activeRequestId = null;
          document.getElementById('l07-submit').disabled = false;
          setMsg('等待超时：请求可能仍在队列中（15 分钟内有效）。请确认 HCY02 8791 在线后再拍。', 'err');
          return;
        }
        pollTimer = setTimeout(tick, 1000);
      } catch (e) {
        if (Date.now() - started > 120000) {
          activeRequestId = null;
          document.getElementById('l07-submit').disabled = false;
          setMsg('查询超时：请检查网络后再试。', 'err');
          return;
        }
        pollTimer = setTimeout(tick, 1500);
      }
    }
    tick();
  }

  async function submit(ev) {
    ev.preventDefault();
    if (finished) return;
    var rank = currentRank();
    if (!rank) { setMsg('请选择一个候选。', 'err'); return; }
    var pwdEl = document.getElementById('l07-password');
    var pwd = pwdEl.value;
    var quote = (document.getElementById('l07-quote').value || '').trim() || '就做这条';
    if (!pwd) { setMsg('请输入拍板口令。', 'err'); pwdEl.focus(); return; }
    var btn = document.getElementById('l07-submit');
    btn.disabled = true;
    setMsg('正在提交到云端校验…', '');
    try {
      var r = await fetch(endpoint + '/api/topic-approval/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId, candidate_rank: rank, quote: quote, password: pwd })
      });
      var d = await r.json().catch(function () { return {}; });
      pwdEl.value = '';
      if (r.status === 401) {
        btn.disabled = false;
        setMsg('拍板口令不正确。', 'err');
        pwdEl.focus();
        return;
      }
      if (r.status === 429) {
        btn.disabled = false;
        setMsg(d.error || '请求过于频繁，请稍后再试。', 'err');
        return;
      }
      if (!r.ok || !d.request_id) {
        btn.disabled = false;
        setMsg(d.error || ('提交失败（HTTP ' + r.status + '）'), 'err');
        return;
      }
      if (d.status === 'done' && d.request && d.request.result) {
        var result = d.request.result;
        result.candidate_rank = rank;
        writeStore(STORE_KEY, result);
        showSuccess(result);
        return;
      }
      startPolling(d.request_id);
    } catch (e) {
      pwdEl.value = '';
      btn.disabled = false;
      setMsg('提交失败：' + (e.message || '网络错误'), 'err');
    }
  }

  function openModal() {
    modal.classList.add('is-open');
    checkHealth();
    if (healthTimer) clearInterval(healthTimer);
    healthTimer = setInterval(checkHealth, 5000);
    var saved = readStore(STORE_KEY);
    if (saved && saved.ok !== false) {
      showApprovedFromStore(saved);
      return;
    }
    var pending = readStore(PENDING_KEY);
    if (pending && pending.request_id) {
      startPolling(pending.request_id);
      return;
    }
    resetFormView();
    var pwd = document.getElementById('l07-password');
    if (pwd) setTimeout(function () { try { pwd.focus(); } catch (e) {} }, 60);
  }

  function closeModal() {
    modal.classList.remove('is-open');
    if (healthTimer) { clearInterval(healthTimer); healthTimer = null; }
    var pwd = document.getElementById('l07-password');
    if (pwd) pwd.value = '';
  }

  var pendingOpenRank = null;

  function openForRank(rank) {
    if (!document.body.contains(modal)) {
      pendingOpenRank = rank;
      return false;
    }
    if (rank != null) {
      var wanted = String(Number(rank));
      var input = modal.querySelector('input[name="l07-rank"][value="' + wanted + '"]');
      if (input) input.checked = true;
    }
    openModal();
    return true;
  }

  window.Ling07Approval = {
    open: function (rank) { return openForRank(rank); }
  };

  function init() {
    document.body.appendChild(fab);
    document.body.appendChild(modal);
    renderCandidates(cfg.defaultRank);
    fab.addEventListener('click', openModal);
    document.getElementById('l07-close').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
    document.getElementById('l07-form').addEventListener('submit', submit);
    if (readStore(STORE_KEY)) {
      fab.classList.add('is-approved');
      fab.textContent = '已拍板 · 查看';
    }
    if (pendingOpenRank !== null) {
      var r = pendingOpenRank;
      pendingOpenRank = null;
      openForRank(r);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
