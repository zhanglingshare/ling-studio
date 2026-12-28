#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
const errors = [];
const check = (cond, message) => { if (!cond) errors.push(message); };

await import('../v42/assets/vano/customer-registry.js');
const VANO = globalThis.VANO;
check(!!VANO, 'customer-registry.js did not expose window.VANO');
if (VANO) {
  const result = VANO.validate();
  check(result.ok, 'registry validation failed: ' + result.errors.join('; '));
  check(VANO.registry.product.name === 'VANO', 'VANO product name missing');
  check(VANO.registry.customers.length === 2, 'must contain exactly 2 customers');
  const c1 = VANO.get('20260001');
  const c2 = VANO.get('20260002');
  check(c1 && c1.name === '凌哥（张凌）', '20260001 must be 凌哥（张凌）');
  check(c1 && c1.role === '创始人用户', '20260001 must be 创始人用户');
  check(c1 && c1.instance === '凌哥工作台', '20260001 instance must be 凌哥工作台');
  check(c1 && /个人认知/.test(c1.service_direction) && /科学决策/.test(c1.service_direction) && /学习/.test(c1.service_direction) && /能力演化/.test(c1.service_direction), '20260001 service direction mismatch');
  check(c2 && c2.name === '宇泰李国强', '20260002 must be 宇泰李国强');
  check(c2 && c2.role === '第二个用户', '20260002 must be 第二个用户');
  check(c2 && c2.instance === '宇泰李国强工作台', '20260002 instance must be 宇泰李国强工作台');
  check(c2 && /企业观察/.test(c2.service_direction) && /园区运行/.test(c2.service_direction) && /异常研判/.test(c2.service_direction) && /辅助决策/.test(c2.service_direction), '20260002 service direction mismatch');
  check(VANO.registry.shared_capabilities.length >= 8, 'shared capabilities incomplete');
  check(VANO.registry.pre_dev_questions.length === 4, 'must contain 4 pre-development questions');
  check(c1 && /可按需.*宇泰内网/.test(c1.model_boundary || '') && /随时访问，只要需要/.test(c1.model_boundary || ''), '20260001 must allow on-demand Yutai intranet AI by Zhang Ling authorization');
  check(c1 && /读取宇泰李国强工作台界面/.test(c1.note_channel || ''), '20260001 must read Yutai workbench UI notes');
  check(c2 && /界面展示纸条给张凌读取/.test(c2.note_channel || ''), '20260002 must show notes in UI for Zhang Ling');
  const policy = VANO.registry.invocation_policy || {};
  check(policy.default === 'deny', 'model invocation must default to deny');
  check(policy.mode === 'manual-opt-in', 'model invocation must be manual opt-in');
  check(policy.executor === '调度中心', 'model invocation must be decided by dispatch center');
  const intranetAccess = policy.internal_ai_access || {};
  check(intranetAccess.customer === '20260001' && intranetAccess.mode === 'on-demand' && /随时访问，只要需要/.test(intranetAccess.rule || ''), '20260001 intranet AI on-demand authorization must be recorded');
  check(Array.isArray(policy.hard_deny) && policy.hard_deny.some(x => /宇泰客户数据/.test(x)), 'Yutai customer data / services must remain isolated even when intranet AI calls are allowed');
  check(typeof VANO.allowsModelCalls === 'function' && VANO.allowsModelCalls() === false, 'model calls must be off by default');
  const vis = (VANO.registry.interface_visibility || {}).customer_registry_panel || {};
  check(Array.isArray(vis.visible_in) && vis.visible_in.join('|').includes('凌哥工作台'), 'registry visible only in Ling workbench / VANO 000');
  check(Array.isArray(vis.hidden_in) && vis.hidden_in.join('|').includes('宇泰李国强工作台'), 'registry must be hidden in Yutai workbench UI');
  check(c1 && Array.isArray(c1.exclusive_assets) && c1.exclusive_assets.join('|').includes('证据链'), 'Ling exclusive research assets must be declared');
  check(c2 && /不展示凌哥的专业逻辑/.test(c2.ui_content_boundary || ''), 'Yutai UI must not show Ling professional logic');
}

const rootEntry = read('index.html');
check(rootEntry.includes('location.replace("./v42/000.html"'), 'root index.html must enter VANO 000 portal');
check(rootEntry.includes('VANO · 000 产品门户'), 'root entry title must be VANO 000');
const rootEntryScript = read('scripts/root_entry.py');
check(rootEntryScript.includes('location.replace("./v42/000.html")'), 'root_entry.py must write VANO 000 entry');

const portalPage = read('v42/000.html');
check(portalPage.includes('李国强工作室'), 'VANO 000 portal must mention LI Guoqiang studio (20260002)');
check(portalPage.includes('yutai-home-desktop.webp'), 'VANO 000 portal must show the LI Guoqiang studio interface image');
for (const feature of ['晨报', '观察台', '研判室', '辅助决策']) check(portalPage.includes(feature), `VANO 000 portal must present LI Guoqiang studio feature: ${feature}`);
check(!portalPage.includes('yutai-chairman-workbench'), 'VANO 000 is an ad portal: do not link out to the second customer workbench');

const index = read('v42/index.html');
check(index.includes('assets/vano/customer-registry.js'), 'index.html must load customer registry');
check(index.includes('id="vanoRegistryPanel"'), 'index.html settings must contain VANO registry panel');
check(index.includes('system settings') || index.includes('系统设置'), 'index.html settings entry missing');

const yanpan = read('v42/yanpan.html');
check(!yanpan.includes('172.21.11.22'), 'yanpan.html must not reference Yutai intranet AI IP');
check(!yanpan.includes('宇泰高科云谷'), 'yanpan.html must not contain Yutai customer data');

const dispatch = read('v42/dispatch.html');
check(dispatch.includes('assets/vano/customer-registry.js'), 'dispatch.html must load customer registry');
check(dispatch.includes('id="vanoDispatchContext"'), 'dispatch.html must render customer context');
check(dispatch.includes('customerId'), 'dispatch tasks must record customerId');
check(dispatch.includes("t.customerId='20260001'"), 'legacy dispatch tasks must normalize to 20260001');
const navOrder = /调度中心<\/a>\s*<a[^>]*href="\.\/yanpan\.html"[^>]*>研判室<\/a>/;
check(navOrder.test(index), 'index nav order must be 调度中心 → 研判室');
check(navOrder.test(dispatch), 'dispatch nav order must be 调度中心 → 研判室');

const portal = read('v42/000.html');
check(portal.includes('20260001') && portal.includes('20260002'), '000.html must show both customer IDs');
check(portal.includes('凌哥工作台') && portal.includes('宇泰李国强工作台'), '000.html must show both customer instances');

const agents = read('AGENTS.md');
const rules = read('VANO_CUSTOMER_RULES.md');
for (const id of ['20260001', '20260002']) {
  check(agents.includes(id), 'AGENTS.md missing ' + id);
  check(rules.includes(id), 'VANO_CUSTOMER_RULES.md missing ' + id);
}
check(agents.includes('VANO_CUSTOMER_RULES.md') && agents.includes('customer-registry.js'), 'AGENTS.md must point to rules and registry');
check(rules.includes('唯一权威客户注册表') && rules.includes('统一产品品牌'), 'rules doc must define VANO as product and registry as authority');

const pkg = JSON.parse(read('package.json'));
check(pkg.scripts && pkg.scripts.test.includes('check-vano-customers.mjs'), 'npm test must run check-vano-customers.mjs');

if (errors.length) {
  console.error('VANO customer registry check FAILED:');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('VANO customer registry: OK (VANO product; 20260001 凌哥 / 20260002 宇泰李国强; isolated instances)');
