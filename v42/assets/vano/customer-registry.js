/* VANO customer registry — single authoritative source for customer identity.
 * Product: VANO. Customer instances are isolated worlds; never merge or swap them.
 * This file is intentionally dependency-free and works in browser and Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VANO = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var REGISTRY = {
    registry_version: '2026.12.24.1',
    product: {
      name: 'VANO',
      role: '统一产品品牌',
      portal: '000 页（公共产品门户）',
      positioning: 'VANO 是产品；凌哥工作台是第一个客户实例；宇泰李国强工作台是第二个客户实例。'
    },
    customers: [
      {
        id: '20260001',
        name: '凌哥（张凌）',
        short_name: '凌哥',
        order: 1,
        role: '创始人用户',
        instance: '凌哥工作台',
        service_direction: '个人认知、科学决策、创造、学习与能力演化',
        data_scope: '凌哥本人授权数据与本机资料',
        model_boundary: '本机推理；可按需调用宇泰内网通用模型能力（172.21.11.22，如 GLM-4.5-Air，张凌已授权「随时访问，只要需要」）；不共享宇泰数据、规则与专属服务，上传材料也不得送往外部云端。',
        note_channel: '张凌直接读取宇泰李国强工作台界面上的纸条；只读界面摘要，不是接口推送，不共享模型调用链路。',
        exclusive_assets: ['研判室研究版：证据链、可检验假设、模型参数控制台、敏感性/蒙特卡洛与反证清单', '凌哥核心思维、研究逻辑与方法论'],
        surfaces: ['个人画像', '价值势能', '探索空间', '精准表达与传播', '产业决策', '数学馆', '创意设计局', '调度中心', '研判室']
      },
      {
        id: '20260002',
        name: '宇泰李国强',
        short_name: '宇泰',
        order: 2,
        role: '第二个用户',
        instance: '宇泰李国强工作台',
        service_direction: '企业观察、园区运行、异常研判与辅助决策',
        data_scope: '企业授权范围内的数据与企业内部资料',
        model_boundary: '仅使用宇泰自身授权的内网/本地能力；不调用凌哥工作台模型、数据与索引。',
        note_channel: '工作台界面展示纸条给张凌读取（凌哥工作台 20260001）；不是接口推送，不共享模型与数据。',
        ui_content_boundary: '人话版企业界面：只展示企业观察、园区运行、异常研判与辅助决策所需内容；不展示凌哥的专业逻辑、证据链、模型参数、核心思维、方法论与推演过程。',
        surfaces: ['宇泰调度', '智能中台 K 内网知识库', '智能中台 P 内容生产线', '智能中台 M 模型观测台']
      }
    ],
    shared_capabilities: [
      '数据采集与分析', '科学建模', '判断图谱', '人工智能协作',
      '动态数据可视化', '规则管理', '任务调度', '反馈与演化机制'
    ],
    isolation_dimensions: ['目标', '数据', '规则', '界面', '模型', '任务', '服务内容'],
    pre_dev_questions: [
      '当前服务的是哪个客户？客户编号是什么？',
      '正在解决该客户的什么问题？',
      '属于 VANO 通用能力，还是客户专属功能？',
      '是否错误引用了其他客户的数据、规则或页面？'
    ],
    public_display: {
      selling: 'VANO 暂不公开叫卖。',
      registration: '客户身份登记不等于已经签约付费，也不等于授权公开企业数据。',
      yutai_data: '涉及宇泰的真实数据、企业内部信息及公开展示，必须遵守相应授权。'
    },
    invocation_policy: {
      default: 'deny',
      mode: 'manual-opt-in',
      rule_source: '张凌在系统设置中设定或勾选',
      executor: '调度中心',
      description: '默认不调用任何模型；只有在系统设置由张凌设定/勾选，并由调度中心对具体任务确认后才可调用。凌哥工作台按需访问宇泰内网通用模型能力属张凌单独授权，不受默认 deny 拦截。',
      hard_deny: ['宇泰客户数据、内部资料、客户规则与专属业务服务（不因模型调用授权而共享）'],
      internal_ai_access: {
        customer: '20260001',
        provider: '宇泰内网 AI 通用模型能力（172.21.11.22，如 GLM-4.5-Air）',
        mode: 'on-demand',
        authorized_by: '张凌',
        rule: '随时访问，只要需要；无需逐次请示，须按任务需要调用并在账本留痕，不得后台静默批量调用。',
        boundary: '仅限通用模型调用；不共享宇泰客户数据、规则、索引与专属业务服务，宇泰内部资料与真实数据不得进入凌哥工作台。'
      }
    },
    interface_visibility: {
      customer_registry_panel: {
        visible_in: ['VANO 000 公共产品门户', '凌哥工作台 · 系统设置'],
        hidden_in: ['宇泰李国强工作台 · 全部界面（含系统设置、导航、页头）']
      }
    }
  };
  REGISTRY.customers.forEach(function (c) { c.product = 'VANO'; });
  REGISTRY.capabilities = { shared: REGISTRY.shared_capabilities, isolated: REGISTRY.isolation_dimensions };
  REGISTRY.customers.forEach(function (c) { c.product = 'VANO'; });

  var STORAGE_KEY = 'vano.customerId';
  var ALLOW_KEY = 'vano.allowModelCalls';
  var DEFAULT_ID = REGISTRY.customers[0].id;

  function list() { return REGISTRY.customers.slice(); }
  function get(id) {
    for (var i = 0; i < REGISTRY.customers.length; i++) {
      if (REGISTRY.customers[i].id === String(id)) return REGISTRY.customers[i];
    }
    return null;
  }
  function currentId() {
    try {
      if (typeof window !== 'undefined' && window.location && window.URLSearchParams) {
        var q = new URLSearchParams(window.location.search).get('customer');
        if (q && get(q)) return String(q);
      }
      if (typeof localStorage !== 'undefined') {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (saved && get(saved)) return saved;
      }
    } catch (e) {}
    return DEFAULT_ID;
  }
  function current() { return get(currentId()) || REGISTRY.customers[0]; }
  function setCurrent(id) {
    if (!get(id)) throw new Error('UNKNOWN_CUSTOMER:' + id);
    try { localStorage.setItem(STORAGE_KEY, String(id)); } catch (e) {}
    try {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('vano:customer-changed', { detail: get(id) }));
      }
    } catch (e) {}
    return get(id);
  }
  function allowsModelCalls() {
    try { return localStorage.getItem(ALLOW_KEY) === '1'; } catch (e) { return false; }
  }
  function setAllowModelCalls(flag) {
    var on = !!flag;
    try { localStorage.setItem(ALLOW_KEY, on ? '1' : '0'); } catch (e) {}
    try {
      if (typeof window !== 'undefined' && window.dispatchEvent) {
        window.dispatchEvent(new CustomEvent('vano:invocation-policy-changed', { detail: { allowModelCalls: on } }));
      }
    } catch (e) {}
    return on;
  }
  function validate() {
    var errors = [];
    if (REGISTRY.product.name !== 'VANO') errors.push('product.name must be VANO');
    if (REGISTRY.customers.length !== 2) errors.push('exactly two customers required');
    var expected = {
      '20260001': { name: '凌哥（张凌）', role: '创始人用户', instance: '凌哥工作台' },
      '20260002': { name: '宇泰李国强', role: '第二个用户', instance: '宇泰李国强工作台' }
    };
    Object.keys(expected).forEach(function (id) {
      var c = get(id);
      if (!c) { errors.push('missing customer ' + id); return; }
      Object.keys(expected[id]).forEach(function (k) {
        if (c[k] !== expected[id][k]) errors.push(id + '.' + k + ' mismatch');
      });
    });
    return { ok: errors.length === 0, errors: errors };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || document.getElementById('vanoRegistryStyle')) return;
    var style = document.createElement('style');
    style.id = 'vanoRegistryStyle';
    style.textContent = [
      '.vano-reg{background:linear-gradient(135deg,#0d1724 0%,#111a28 56%,#1a1526 100%);border:1px solid rgba(126,170,210,.24);border-top:2px solid #e2ba7a;border-radius:12px;padding:22px 24px;color:#e9f0f8;font:13px/1.65 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.28)}',
      '.vano-reg *{box-sizing:border-box}',
      '.vr-node{flex:1 1 190px;min-width:170px;padding:11px 14px;border:1px solid rgba(126,170,210,.22);background:rgba(6,12,21,.6);border-radius:8px}',
      '.vr-node small{display:block;color:#e3bd83;font-size:10px;letter-spacing:.12em;font-weight:700}',
      '.vr-node b{display:block;font-size:15px;color:#f5f8ff;margin:3px 0 1px}',
      '.vr-node span{font-size:11.5px;color:#8fa4ba}',
      '.vano-reg .vr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:18px}',
      '.vano-reg .vr-kicker{font:700 10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;color:#8fb8dc}',
      '.vano-reg h3{margin:5px 0 0;font-size:22px;line-height:1.25;color:#fff3dc;font-weight:800}',
      '.vano-reg .vr-ver{font-size:11px;color:#9db2c8;border:1px solid rgba(126,170,210,.24);padding:5px 9px;border-radius:999px;white-space:nowrap}',
      '.vano-reg .vr-flow{display:flex;align-items:stretch;gap:10px;flex-wrap:wrap;margin:4px 0 16px}',
      '.vano-reg .vr-node{flex:1 1 190px;min-width:170px;padding:11px 14px;border:1px solid rgba(126,170,210,.22);background:rgba(6,12,21,.6);border-radius:8px}',
      '.vano-reg .vr-node small{display:block;color:#e3bd83;font-size:10px;letter-spacing:.12em;font-weight:700}',
      '.vano-reg .vr-node b{display:block;font-size:15px;color:#f5f8ff;margin:3px 0 1px}',
      '.vano-reg .vr-node span{font-size:11.5px;color:#8fa4ba}',
      '.vano-reg .vr-arrow{display:grid;place-items:center;color:#e3bd83;font-weight:800}',
      '.vano-reg .vr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:6px 0 16px}',
      '.vano-reg .vr-card{border:1px solid rgba(126,170,210,.2);border-radius:10px;padding:16px;background:rgba(8,15,26,.76)}',
      '.vano-reg .vr-card.is-current{border-color:rgba(226,186,122,.62);box-shadow:inset 0 0 0 1px rgba(226,186,122,.16)}',
      '.vano-reg .vr-card-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}',
      '.vano-reg .vr-id{font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#7cd4c4;letter-spacing:.06em}',
      '.vano-reg .vr-role{font-size:10.5px;color:#e3bd83;border:1px solid rgba(226,186,122,.34);padding:3px 7px;border-radius:999px}',
      '.vano-reg .vr-card h4{margin:10px 0 2px;font-size:18px;color:#fff;font-weight:800}',
      '.vano-reg .vr-instance{font-size:12px;color:#b3c7db;margin:0 0 8px}',
      '.vano-reg .vr-dir{font-size:12.5px;color:#dbe6f2;margin:0 0 8px}',
      '.vano-reg .vr-meta{font-size:11px;color:#8da3b9;margin:0;overflow-wrap:anywhere}',
      '.vano-reg .vr-shared{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px}',
      '.vano-reg .vr-shared span{font-size:11px;color:#bcd1e4;background:rgba(126,170,210,.1);border:1px solid rgba(126,170,210,.18);border-radius:999px;padding:4px 9px}',
      '.vano-reg .vr-note{font-size:11.5px;color:#9eb2c7;border-left:2px solid #e2ba7a;padding:8px 12px;background:rgba(226,186,122,.06);margin:12px 0 0;line-height:1.7}',
      '.vano-reg .vr-policy{margin:14px 0 0;padding:12px 14px;border:1px solid rgba(226,186,122,.26);background:rgba(226,186,122,.05);border-radius:8px}',
      '.vano-reg .vr-policy-title{font:700 10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em;color:#e2ba7a;margin-bottom:6px}',
      '.vano-reg .vr-toggle{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#eaf1f8;font-weight:700;cursor:pointer}',
      '.vano-reg .vr-toggle input{width:15px;height:15px;accent-color:#e2ba7a}',
      '.vano-reg .vr-check{margin-top:12px;border-top:1px solid rgba(126,170,210,.14);padding-top:10px}',
      '.vano-reg .vr-check summary{cursor:pointer;color:#e2ba7a;font-size:12px;font-weight:700}',
      '.vano-reg .vr-check ol{margin:8px 0 0;padding-left:20px;color:#c6d3e1;font-size:12px}',
      '.vano-reg .vr-current{margin-top:10px;font-size:11px;color:#8da3b9}',
      '@media(max-width:720px){.vano-reg{padding:16px 14px}.vano-reg .vr-grid{grid-template-columns:1fr}.vano-reg .vr-arrow{display:none}.vano-reg .vr-node{flex-basis:100%}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderRegistryPanel(el) {
    if (!el || typeof document === 'undefined') return;
    ensureStyle();
    var cur = current();
    var allowCalls = allowsModelCalls();
    var cards = REGISTRY.customers.map(function (c) {
      var isCur = c.id === cur.id;
      return '<article class="vr-card' + (isCur ? ' is-current' : '') + '" data-customer-card="' + esc(c.id) + '">' +
        '<div class="vr-card-top"><span class="vr-id">CUSTOMER / ' + esc(c.id) + '</span><span class="vr-role">' + esc(c.role) + (isCur ? ' · 当前上下文' : '') + '</span></div>' +
        '<h4>' + esc(c.name) + '</h4>' +
        '<p class="vr-instance">' + esc(c.instance) + ' · 客户实例</p>' +
        '<p class="vr-dir">' + esc(c.service_direction) + '</p>' +
        '<p class="vr-meta">数据范围：' + esc(c.data_scope) + '</p>' +
        '<p class="vr-meta">模型边界：' + esc(c.model_boundary) + '</p>' +
        '<p class="vr-meta">纸条方式：' + esc(c.note_channel) + '</p>' +
        (c.exclusive_assets ? '<p class="vr-meta">专属资产：' + esc(c.exclusive_assets.join('、')) + '</p>' : '') +
        (c.ui_content_boundary ? '<p class="vr-meta">界面内容边界：' + esc(c.ui_content_boundary) + '</p>' : '') +
        '<p class="vr-meta">页面 / 业务面：' + esc(c.surfaces.join('、')) + '</p>' +
        '</article>';
    }).join('');
    var shared = REGISTRY.shared_capabilities.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('');
    var questions = REGISTRY.pre_dev_questions.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('');
    el.innerHTML = '<section class="vano-reg" aria-label="VANO 客户注册表">' +
      '<div class="vr-head"><div><div class="vr-kicker">VANO / CUSTOMER REGISTRY</div><h3>客户注册表</h3></div>' +
      '<span class="vr-ver">唯一权威来源 · ' + esc(REGISTRY.registry_version) + '</span></div>' +
      '<div class="vr-flow"><div class="vr-node"><small>PRODUCT / 产品</small><b>' + esc(REGISTRY.product.name) + '</b><span>' + esc(REGISTRY.product.role) + '</span></div>' +
      '<div class="vr-arrow">→</div><div class="vr-node"><small>PORTAL / 公共入口</small><b>000 页</b><span>VANO 公共产品门户</span></div>' +
      '<div class="vr-arrow">→</div><div class="vr-node"><small>INSTANCES / 客户实例</small><b>2 个独立世界</b><span>目标 · 数据 · 规则 · 界面 · 模型 · 任务隔离</span></div></div>' +
      '<div class="vr-grid">' + cards + '</div>' +
      '<p class="vr-meta" style="margin-bottom:6px">共享底层能力（不复制客户需求）</p><div class="vr-shared">' + shared + '</div>' +
      '<div class="vr-policy"><div class="vr-policy-title">MODEL INVOCATION / 模型调用规矩</div>' +
      '<label class="vr-toggle"><input type="checkbox" id="vanoAllowCalls"' + (allowCalls ? ' checked' : '') + '> <span>允许调度中心按任务调用模型</span></label>' +
      '<p class="vr-meta">' + esc(REGISTRY.invocation_policy.description) + ' 规矩由' + esc(REGISTRY.invocation_policy.rule_source) + '，由' + esc(REGISTRY.invocation_policy.executor) + '逐任务决定。</p>' +
      '<p class="vr-meta" style="color:#a7f3e8">宇泰内网 AI：张凌已授权凌哥工作台' + esc(REGISTRY.invocation_policy.internal_ai_access.rule) + ' ' + esc(REGISTRY.invocation_policy.internal_ai_access.boundary) + '</p></div>' +
      '<p class="vr-note">' + esc(REGISTRY.public_display.selling) + esc(REGISTRY.public_display.registration) + esc(REGISTRY.public_display.yutai_data) + '</p>' +
      '<p class="vr-meta" style="margin-top:8px">界面边界：客户注册表只在 VANO 000 公共门户与凌哥工作台系统设置显示；不在宇泰李国强工作台界面显示。</p>' +
      '<details class="vr-check"><summary>开发前必须回答的四问（验收闸门）</summary><ol>' + questions + '</ol></details>' +
      '<div class="vr-current">当前本机上下文：<b>' + esc(cur.id) + ' · ' + esc(cur.name) + '</b>（URL 参数 ?customer= 或 localStorage 记录；正式环境以登录鉴权与后台客户注册表为准）</div>' +
      '</section>';
    var cb = el.querySelector('#vanoAllowCalls');
    if (cb) cb.addEventListener('change', function () { setAllowModelCalls(cb.checked); });
  }

  function renderContext(el, options) {
    if (!el || typeof document === 'undefined') return;
    ensureStyle();
    var cur = current();
    var allowCalls = allowsModelCalls();
    var link = options && options.registryHref ? options.registryHref : './index.html#settings';
    el.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<div class="vr-node" style="flex:1 1 260px;background:rgba(8,15,26,.82);border-color:rgba(126,170,210,.28);border-radius:8px;padding:9px 14px">' +
      '<small>VANO / 客户上下文</small><b style="font-size:13px;margin:2px 0 0">' + esc(cur.id) + ' · ' + esc(cur.name) + ' <span style="font-weight:500;color:#8fa4ba">· ' + esc(cur.role) + ' · ' + esc(cur.instance) + '</span></b>' +
      '<small style="display:block;margin-top:4px;color:#9eb2c7;font-weight:500;letter-spacing:0">模型调用：' + (allowCalls ? '已由张凌勾选允许 · 仍由调度中心逐任务决定' : '默认不调用 · 调度中心未获授权') + '</small></div>' +
      '<a href="' + esc(link) + '" style="color:#e2ba7a;font-size:11.5px;text-decoration:none;border-bottom:1px dashed rgba(226,186,122,.5)">查看客户注册表 →</a></div>';
  }

  return {
    registry: REGISTRY,
    list: list,
    get: get,
    currentId: currentId,
    current: current,
    setCurrent: setCurrent,
    allowsModelCalls: allowsModelCalls,
    setAllowModelCalls: setAllowModelCalls,
    validate: validate,
    renderRegistryPanel: renderRegistryPanel,
    renderContext: renderContext
  };
});
