/* ============================================================
   宇泰 · 量化决策论文（凌哥工作台 V42 · 第10页 · 战略决策风洞）
   单文件、零依赖；全部计算在浏览器本地完成；固定种子可复现。
   ============================================================ */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMBED=/[?&]embed=1(?:&|$)/.test(location.search);
if(EMBED)document.body.classList.add('embed');
const fmt=(x,d=1)=>Number(x).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const tone=x=>x<0?'#e8817b':'#6ed6b4';
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2200)}
function download(name,obj,type='application/json'){
  const u=URL.createObjectURL(new Blob([typeof obj==='string'?obj:JSON.stringify(obj,null,2)],{type}));
  const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}

/* ============================================================
   0. 状态与常量
   ============================================================ */
const initCfg={budget:100,leads:40,conv:25,margin:8,maint:18,retention:70,demand:100,comp:20,standard:55,tech:70,discount:10,risk:45};
let cfg={...initCfg};
let alloc=[20,55,15,10];
let chosen=1, scenario=0;
let results=[], stresses=[], sens=[], lastScan=null;
const pColors=['#6bc7ea','#f4ce83','#6ed6b4','#b79cf0','#93a5b6'];
const policies=[
  {n:'A→B→C',d:'生态先行',order:[0,1,2]},
  {n:'B→A→C',d:'场景先行',order:[1,0,2]},
  {n:'C→B→A',d:'标准先行',order:[2,1,0]},
  {n:'A+B+C',d:'并行投入',order:[0,1,2],parallel:true},
  {n:'暂缓进入',d:'保留主业',order:[]}
];
const pDesc=[
  '先花小钱拿入口与信息，再验证 B，最后视情况做 C。',
  '先锁定客户与数据接口做原型；B 通过后再补 A 与 C。',
  '先做标准适用性与检测准备，再回头验证 B。',
  '三条线同时开工，不设顺序止损。',
  '不投增量，保留 100 万与选择权（对照组）。'
];
const namesFull=['A 生态入口','B 客户场景与产品','C 标准与检测'];
const namesShort=['A 生态','B 场景','C 标准'];
const allocNames=['A 生态入口','B 客户场景与产品','C 标准与检测','预留探索'];
const allocColors=['#6bc7ea','#f4ce83','#6ed6b4','#7e93a7'];
const scenarios=[
  {n:'基准',d:100,c:20,s:55},
  {n:'需求加速',d:135,c:15,s:70},
  {n:'标准延迟',d:90,c:25,s:15},
  {n:'竞争挤压',d:85,c:55,s:50},
  {n:'联合下行',d:65,c:55,s:20}
];
const controls=[
  ['budget','探索预算',20,300,5,'万元','名义探索预算；成本扰动会让实际支出在 0.85–1.15 倍间波动'],
  ['leads','潜在客户',10,120,5,'家/年','每年可触达的目标企业数量'],
  ['conv','基准成交率',5,70,1,'%','没有竞争与随机扰动时的基准转化率'],
  ['margin','单客户年贡献',2,25,1,'万元/年','扣除变动成本后的年度贡献'],
  ['maint','年维护固定成本',0,60,2,'万元/年','产品维护与交付的年度固定开销'],
  ['retention','客户年留存率',20,95,5,'%','老客户下一年继续付费的比例'],
  ['demand','市场需求指数',40,160,5,'%','100 = 基准需求；情景按钮会改它'],
  ['comp','竞争冲击上限',0,70,5,'%','同时压低成交率与单客户贡献'],
  ['standard','标准适用先验',0,100,5,'%','标准覆盖工业采集并适用的先验概率'],
  ['tech','产品验证先验',10,95,5,'%','可信采集原型通过客户/第三方验证的先验'],
  ['discount','折现率',0,25,1,'%','把未来现金流折成今天的钱'],
  ['risk','可容忍亏损情景上限',0,100,5,'%','亏损概率超过它就不加码']
];

/* ============================================================
   1. 计算内核（五策略共同随机模拟）
   ============================================================ */
function rand(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function draws(n){const u=rand(20261216);return Array.from({length:n},()=>Array.from({length:20},u))}
const pool=draws(10000);
function norm(a){const t=a.reduce((s,x)=>s+x,0)||1;return a.map(x=>x/t)}
function quant(a,q){const k=(a.length-1)*q,i=Math.floor(k);return a[i]+(a[Math.min(a.length-1,i+1)]-a[i])*(k-i)}
function mean(a){return a.reduce((s,x)=>s+x,0)/a.length}
function sorted(a){return a.slice().sort((x,y)=>x-y)}
function one(c,a,p,u){
  if(!p.order.length)return {npv:0,cash:[0,0,0,0],spent:0,gates:[false,false,false],stopped:false};
  const budget=norm(a).map(x=>x*c.budget);
  const g=[false,false,false];let spent=0,stopped=false,ran=[false,false,false];
  const m=c.demand/100*(.65+.7*u[0]),comp=c.comp/100*u[1],costNoise=.85+.3*u[2];
  const scale=(x,ref)=>1-Math.exp(-x/ref);
  const pa=clamp(.90*scale(budget[0],12),0,1);
  const pb=clamp(c.tech/100*scale(budget[1],25)*(.8+.4*u[3]),0,1);
  const pc=clamp(c.standard/100*scale(budget[2],13),0,1);
  for(const j of p.order){
    if(stopped&&!p.parallel)break;
    ran[j]=true;spent+=budget[j]*costNoise;
    g[j]=u[4+j]<[pa,pb,pc][j];
    if(j===1&&!g[j])stopped=true;
    if(j===2&&p.order[0]===2&&!g[j]&&!p.parallel)stopped=true;
  }
  const cf=[-spent,0,0,0];
  const active=g[1]&&ran[1];
  let customers=0;
  const frac=p.parallel?.66:p.order[0]===1?.83:.50;
  if(active){
    for(let y=1;y<=3;y++){
      const leads=c.leads*m*(1+(g[0]?.28:0))*(1+.12*(y-1));
      const rate=clamp(c.conv/100*(.6+.8*u[7+y])*(1-comp),0,.95);
      let acquired=Math.floor(leads*rate+(u[11+y]-.5)*Math.sqrt(Math.max(1,leads*rate*(1-rate)))*3);
      acquired=Math.max(0,acquired);
      if(y===1)acquired=Math.floor(acquired*frac);
      const retained=customers*c.retention/100;
      customers=retained+acquired;
      const contrib=c.margin*(.8+.4*u[15+y])*(1-comp)*(g[2]?1.15:1);
      cf[y]=customers*contrib*(y===1?frac:1)-c.maint*costNoise;
    }
  }
  const cash=[cf[0]];
  for(let y=1;y<=3;y++)cash.push(cash[y-1]+cf[y]);
  const npv=cf[0]+cf.slice(1).reduce((s,x,i)=>s+x/Math.pow(1+c.discount/100,i+1),0);
  return {npv,cash,spent,gates:g,stopped:stopped&&!p.parallel};
}
function run(c,a,n=10000,details=true){
  const rows=policies.map(()=>[]);
  for(let i=0;i<n;i++){
    const u=pool[i];
    for(let j=0;j<5;j++)rows[j].push(one(c,a,policies[j],u));
  }
  const best=Array.from({length:n},(_,i)=>Math.max(...rows.map(r=>r[i].npv)));
  return rows.map((r,j)=>{
    const v=sorted(r.map(x=>x.npv));
    const tail=mean(v.slice(0,Math.max(1,Math.floor(.1*n))));
    const z={i:j,mean:mean(v),p10:quant(v,.1),p50:quant(v,.5),p90:quant(v,.9),
      loss:r.filter(x=>x.npv<0).length/n*100,tail,
      regret:mean(r.map((x,i)=>best[i]-x.npv)),
      spend:mean(r.map(x=>x.spent)),
      gates:[0,1,2].map(k=>r.filter(x=>x.gates[k]).length/n*100),
      stop:r.filter(x=>x.stopped).length/n*100};
    if(details)z.fan=[0,1,2,3].map(y=>{const vv=sorted(r.map(x=>x.cash[y]));return [.1,.5,.9].map(q=>quant(vv,q))});
    if(details)z.samples=v;
    return z;
  });
}
function limFor(k){return k==='budget'?400:k==='leads'?150:k==='margin'?40:100}
function recompute(){
  results=run(cfg,alloc,10000,true);
  stresses=scenarios.map(z=>run({...cfg,demand:z.d,comp:z.c,standard:z.s},alloc,1500,false));
  const vars=[['leads','客户数量',.8,1.2],['conv','成交率',.8,1.2],['margin','单位贡献',.8,1.2],['tech','技术验证',.8,1.2],['standard','标准适用',.8,1.2],['comp','竞争强度',.7,1.3],['budget','探索预算',.8,1.2]];
  const base=run(cfg,alloc,1000,false)[chosen].mean;
  sens=vars.map(([k,n,l,h])=>({n,
    lo:run({...cfg,[k]:clamp(cfg[k]*l,0,limFor(k))},alloc,1000,false)[chosen].mean-base,
    hi:run({...cfg,[k]:clamp(cfg[k]*h,0,limFor(k))},alloc,1000,false)[chosen].mean-base
  })).sort((a,b)=>Math.max(Math.abs(b.lo),Math.abs(b.hi))-Math.max(Math.abs(a.lo),Math.abs(a.hi)));
  renderAll();
}
let timer;
function schedule(){clearTimeout(timer);clearScan(true);timer=setTimeout(recompute,140)}

/* ============================================================
   2. 导航 · 滚动 · 揭示动画 · 模式
   ============================================================ */
const NAV=[['s0','摘要','00'],['s1','01 引言','01'],['s2','02 设计','02'],['s3','03 方法','03'],['s4','04 结果','04'],['s5','05 稳健性','05'],['s6','06 机制','06'],['s7','07 行动','07'],['s8','08 结论','08'],['s9','附录','A']];
function buildNav(){
  $('#secNav').innerHTML=NAV.map(([id,n])=>`<a class="nav-chip${id==='s6'?' expert-only':''}" href="#${id}">${n}</a>`).join('');
  const chips=$$('#secNav .nav-chip');
  const gatedIds=['s3','s4','s5','s6','s7','s8','s9'];
  chips.forEach(a=>a.addEventListener('click',e=>{
    const id=(a.getAttribute('href')||'').slice(1);
    if(document.body.classList.contains('locked')&&gatedIds.includes(id)){e.preventDefault();focusGate()}
  }));
  function spy(){
    const d=document.documentElement;
    const p=d.scrollTop/Math.max(1,d.scrollHeight-d.clientHeight);
    $('#progress').style.width=(Math.min(1,Math.max(0,p))*100)+'%';
    let cur='s0';
    for(const [id] of NAV){
      const el=document.getElementById(id);
      if(!el||!el.getClientRects().length)continue;
      if(el.getBoundingClientRect().top<=170)cur=id;
    }
    chips.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+cur));
  }
  window.addEventListener('scroll',spy,{passive:true});
  window.addEventListener('resize',spy);
  spy();
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08,rootMargin:'0px 0px -30px 0px'});
  $$('.reveal').forEach(el=>{if(reduced)el.classList.add('in');else io.observe(el)});
}
function initModes(){
  $('#modeSwitch').addEventListener('click',e=>{
    const b=e.target.closest('button[data-mode]');if(!b)return;
    document.body.dataset.mode=b.dataset.mode;
    $$('#modeSwitch button').forEach(x=>x.classList.toggle('on',x===b));
    if(b.dataset.mode==='expert'){
      requestAnimationFrame(()=>$$('#s6 .reveal').forEach(el=>el.classList.add('in')));
    }
    window.dispatchEvent(new Event('scroll'));
  });
}

/* ============================================================
   3. 英雄区 canvas：三股数据流
   ============================================================ */
function initHeroCanvas(){
  const c=$('#heroCanvas');if(!c)return;
  const ctx=c.getContext('2d');if(!ctx)return;
  const DPR=Math.min(2,window.devicePixelRatio||1);
  let W=0,H=0,parts=[];
  const lanes=[
    {y:.34,c:[107,199,234]},
    {y:.52,c:[244,206,131]},
    {y:.70,c:[110,214,180]}
  ];
  function resize(){
    W=c.clientWidth;H=c.clientHeight;
    if(!W||!H)return;
    c.width=W*DPR;c.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);
  }
  function seed(){
    parts=[];
    if(!W||!H)return;
    lanes.forEach((ln,li)=>{
      const n=Math.round(W/26);
      for(let i=0;i<n;i++){
        parts.push({lane:li,x:Math.random()*W,y:ln.y*H+(Math.random()-.5)*70,
          r:.7+Math.random()*1.8,sp:.18+Math.random()*.55,a:.12+Math.random()*.5,len:8+Math.random()*26});
      }
    });
  }
  resize();seed();
  window.addEventListener('resize',()=>{resize();seed()});
  let last=0;
  function frame(t){
    requestAnimationFrame(frame);
    if(reduced)return;
    const dt=Math.min(50,t-last);last=t;
    if(!W||!H)return;
    ctx.clearRect(0,0,W,H);
    // faint lane guide lines
    lanes.forEach((ln,i)=>{
      const y=ln.y*H;
      ctx.strokeStyle=`rgba(${ln.c.join(',')},.07)`;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();
    });
    // particles
    for(const p of parts){
      p.x+=p.sp*(dt/16.6)*2.2;
      if(p.x>W+40){p.x=-40;p.y=lanes[p.lane].y*H+(Math.random()-.5)*80}
      const rgb=lanes[p.lane].c;
      const g=ctx.createLinearGradient(p.x-p.len,p.y,p.x,p.y);
      g.addColorStop(0,`rgba(${rgb.join(',')},0)`);
      g.addColorStop(1,`rgba(${rgb.join(',')},${p.a})`);
      ctx.strokeStyle=g;ctx.lineWidth=p.r;ctx.beginPath();ctx.moveTo(p.x-p.len,p.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      ctx.fillStyle=`rgba(${rgb.join(',')},${p.a+.15})`;
      ctx.beginPath();ctx.arc(p.x,p.y,p.r*1.15,0,6.283);ctx.fill();
    }
  }
  requestAnimationFrame(frame);
}

/* ============================================================
   4. 首页 KPI / 摘要动态文本
   ============================================================ */
function setVal(el,to,{dec=1,pre='',suf='',dur=420}={}){
  if(!el)return;to=+to;
  if(reduced||!isFinite(to)){el.textContent=pre+fmt(to,dec)+suf;el._val=to;return}
  const from=Number.isFinite(el._val)?el._val:0;el._val=to;
  cancelAnimationFrame(el._raf);
  const t0=performance.now();
  const step=now=>{
    const k=Math.min(1,(now-t0)/dur);const e=1-Math.pow(1-k,3);
    const v=from+(to-from)*e;
    el.textContent=pre+fmt(v,dec)+suf;
    if(k<1)el._raf=requestAnimationFrame(step);
  };
  el._raf=requestAnimationFrame(step);
}
const kpiCache={};
function buildKpis(){
  $('#heroKpis').innerHTML=`
    <div class="kpi" style="--kc:var(--gold)"><div class="kpi-v" id="kpiVerdict" style="white-space:normal;font-size:clamp(20px,2.2vw,28px)">—</div><div class="kpi-l">决策结论：亏损上限内平均 NPV 最高</div><div class="kpi-s" id="kpiVerdictSub">—</div><div class="kpi-spark"><svg id="sparkRank" viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
    <div class="kpi" id="kpiMeanCard" style="--kc:var(--green)"><div class="kpi-v"><span id="kpiMean">0</span><small>万元</small></div><div class="kpi-l">平均三年增量净现值</div><div class="kpi-s" id="kpiMeanSub">—</div><div class="kpi-spark"><svg id="sparkDist" viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
    <div class="kpi" id="kpiLossCard" style="--kc:var(--green)"><div class="kpi-v"><span id="kpiLoss">0</span><small>%</small></div><div class="kpi-l">亏损概率</div><div class="kpi-s" id="kpiLossSub">—</div><div class="kpi-spark"><svg id="sparkRisk" viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
    <div class="kpi" id="kpiTailCard" style="--kc:var(--red)"><div class="kpi-v"><span id="kpiTail">0</span><small>万元</small></div><div class="kpi-l">最差 10% 情景平均</div><div class="kpi-s">「运气特别差时平均亏多少」</div><div class="kpi-spark"><svg id="sparkTail" viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>`;
}
function topEligible(){
  const el=results.filter(x=>x.loss<=cfg.risk).sort((a,b)=>b.mean-a.mean);
  return el[0]||results.slice().sort((a,b)=>b.mean-a.mean)[0];
}
function renderHero(){
  const r=results[chosen], top=topEligible();
  const topN=top.i===4?'暂缓进入':policies[top.i].n;
  $('#abs-verdict').textContent=topN==='暂缓进入'?'暂缓进入':topN;
  setVal($('#abs-mean'),top.mean,{dec:1});
  setVal($('#abs-loss'),top.loss,{dec:1,suf:'%'});
  setVal($('#abs-tail'),top.tail,{dec:1});
  $('#kpiVerdict').textContent=top.i===4?'暂缓重投入':topN;
  $('#kpiVerdictSub').textContent=top.i===4?'当前条件下没有探索策略能过风险约束':'条件性优先 · 当前亏损上限 '+fmt(cfg.risk,0)+'%';
  setVal($('#kpiMean'),top.mean,{dec:1});
  $('#kpiMeanSub').textContent=`在 ${fmt(cfg.risk,0)}% 亏损上限内平均 NPV 最高`;
  setVal($('#kpiLoss'),top.loss,{dec:1,suf:'%'});
  $('#kpiLossCard').style.setProperty('--kc',top.loss>cfg.risk?'var(--red)':'var(--green)');
  $('#kpiLossSub').textContent=`可容忍上限 ${fmt(cfg.risk,0)}% · ${top.loss<=cfg.risk?'未超线':'已超线'}`;
  setVal($('#kpiTail'),top.tail,{dec:1});
  $('#kpiTailCard').style.setProperty('--kc',tone(top.tail));
  renderSparks(top);
  // 一句话结论
  if(top.i===1){
    $('#tldrText').innerHTML='先花小钱买证据，再花大钱买规模：<b>B 先行、A 补位、C 伺机</b>，未过证据门不加码。';
  }else if(top.i===4){
    $('#tldrText').innerHTML=`按当前假设，没有一个探索策略能扛住 <b>${fmt(cfg.risk,0)}%</b> 的亏损上限：先保留预算、补证据。`;
  }else{
    $('#tldrText').innerHTML=`按当前假设，<b>${policies[top.i].n}（${policies[top.i].d}）</b>在亏损上限内平均 NPV 最高；未过证据门不加码。`;
  }
  const seq=$('.tldr-seq');
  if(seq){
    if(top.i===4){seq.innerHTML='<span class="sq b">停</span><small>暂缓增量投入 · 保留选择权</small>'}
    else{
      const map={0:['a',['A','B','C']],1:['b',['B','A','C']],2:['c',['C','B','A']]};
      if(top.i===3){seq.innerHTML='<span class="sq a">A</span><span class="sq b">B</span><span class="sq c">C</span><small>三线并行 · 不设顺序止损</small>'}
      else{const [cls,arr]=map[top.i];seq.innerHTML=arr.map((L,k)=>`<span class="sq ${cls}">${L}</span>`).join('<i>→</i>')+'<small>当前推荐顺序 · 100 万探索预算 · 3 年视野</small>'}
    }
  }
}

/* ============================================================
   5. 策略卡 / 参数 / 情景 / 预算
   ============================================================ */
function buildPolicies(){
  $('#policyCards').innerHTML=policies.map((p,i)=>{
    const flow=p.order.length
      ? p.order.map((j,k)=>`<span class="fnode ${['a','b','c'][j]}">${'ABC'[j]}</span>`+(k<2?'<span class="farr">→</span>':'')).join('')
      : '<span class="fnode w">不投增量</span>';
    return `<div class="policy-card" data-pc="${i}">
      <div class="pc-top"><span class="pc-n" style="color:${pColors[i]}">${p.n}</span><span class="pc-d">${p.d}</span></div>
      <div class="pc-flow">${flow}</div>
      <div class="pc-stats">
        <div class="pcs"><span>平均 NPV <b id="pm_mean${i}">—</b></span><div class="pcs-track"><i id="pm_barm${i}" style="width:0;background:${pColors[i]}"></i></div></div>
        <div class="pcs"><span>亏损概率 <b id="pm_loss${i}">—</b></span><div class="pcs-track"><i id="pm_barl${i}" style="width:0;background:#e8817b"></i></div></div>
      </div>
      <button class="pc-btn" data-pick="${i}">设为当前策略</button>
    </div>`;
  }).join('');
  $('#policyCards').addEventListener('click',e=>{
    const b=e.target.closest('[data-pick]');if(!b)return;
    pick(+b.dataset.pick);
  });
  syncPolicyCards();
}
function syncPolicyCards(){
  $$('#policyCards .policy-card').forEach(c=>{
    const i=+c.dataset.pc;c.classList.toggle('on',i===chosen);
    const b=c.querySelector('.pc-btn');if(b)b.textContent=i===chosen?'当前策略 ✓':'设为当前策略';
  });
}
function paintRange(el){
  const min=+el.min,max=+el.max,v=+el.value;
  el.style.setProperty('--p',clamp((v-min)/Math.max(1,max-min)*100,0,100)+'%');
}
function renderScenarioBtns(){
  $('#scenarioBtns').innerHTML=scenarios.map((z,i)=>`<button class="scn${i===scenario?' on':''}" data-scn="${i}">${z.n}</button>`).join('');
  $$('#scenarioBtns .scn').forEach(b=>b.onclick=()=>{
    scenario=+b.dataset.scn;const z=scenarios[scenario];
    cfg.demand=z.d;cfg.comp=z.c;cfg.standard=z.s;
    renderScenarioBtns();syncParamUI();schedule();
  });
}
function buildParams(){
  $('#paramControls').innerHTML=controls.map(([k,n,l,h,st,u,hint])=>{
    const v=cfg[k];
    return `<div class="param"><div class="pl"><span>${n}</span><b><span id="pv_${k}">${v}</span><small>${u}</small></b></div>
      <input type="range" id="p_${k}" min="${l}" max="${h}" step="${st}" value="${v}" aria-label="${n}">
      <div class="ph">${hint}</div></div>`;
  }).join('');
  controls.forEach(([k])=>{
    const el=$('#p_'+k);
    paintRange(el);
    el.addEventListener('input',()=>{
      cfg[k]=+el.value;
      $('#pv_'+k).textContent=cfg[k];
      paintRange(el);
      if(['demand','comp','standard'].includes(k)){scenario=-1;renderScenarioBtns()}
      schedule();
    });
  });
}
function syncParamUI(){
  controls.forEach(([k])=>{
    const el=$('#p_'+k);if(!el)return;
    el.value=cfg[k];paintRange(el);
    const t=$('#pv_'+k);if(t)t.textContent=cfg[k];
  });
}
function renderAlloc(){
  const ap=norm(alloc).map(x=>x*100);
  $('#allocBar').innerHTML=ap.map((v,i)=>`<i style="width:${v}%;background:${allocColors[i]}"></i>`).join('');
  $('#allocLegend').innerHTML=allocNames.map((n,i)=>`<span><em style="background:${allocColors[i]}"></em>${n} <b style="color:var(--ink)">${fmt(ap[i],0)}%</b></span>`).join('');
  allocNames.forEach((n,i)=>{
    const v=$('#av'+i);if(v)v.textContent=fmt(ap[i],0)+'%';
  });
}
function buildAlloc(){
  $('#allocSliders').innerHTML=allocNames.map((n,i)=>`
    <div class="param"><div class="pl"><span>${n}</span><b><span id="av${i}">—</span></b></div>
    <input type="range" id="as${i}" min="0" max="100" step="5" value="${alloc[i]}" aria-label="${n}占比"></div>`).join('');
  alloc.forEach((v,i)=>{
    const el=$('#as'+i);paintRange(el);
    el.addEventListener('input',()=>{
      const next=alloc.slice();next[i]=+el.value;
      if(!next.some(Boolean)){el.value=alloc[i];paintRange(el);return}
      alloc=next;renderAlloc();paintRange(el);schedule();
    });
  });
  renderAlloc();
}
function syncAllocUI(){
  alloc.forEach((v,i)=>{const el=$('#as'+i);if(el){el.value=v;paintRange(el)}});
  renderAlloc();
}
function pick(i){
  chosen=clamp(i,0,4);
  syncPolicyCards();
  toast(`当前策略：${policies[chosen].n} · ${policies[chosen].d}`);
  clearScan(true);
  schedule();
}

/* ============================================================
   6. 结果：表 2 / 结论卡 / 前沿 / 扇形
   ============================================================ */
function renderTable(){
  const tb=$('#policyTable');
  tb.innerHTML=results.map(r=>{
    const p=policies[r.i];
    return `<tr data-row="${r.i}" class="${r.i===chosen?'sel':''}">
      <td class="pname" style="color:${pColors[r.i]}">${p.n}<span style="color:var(--faint);font-weight:500;font-size:11px"> ${p.d}</span></td>
      <td style="color:${tone(r.mean)}">${fmt(r.mean)}</td>
      <td>${fmt(r.p10)}</td><td>${fmt(r.p50)}</td><td>${fmt(r.p90)}</td>
      <td style="color:${r.loss>cfg.risk?'var(--red)':'var(--ink)'}">${fmt(r.loss)}%</td>
      <td style="color:${tone(r.tail)}">${fmt(r.tail)}</td>
      <td>${fmt(r.regret)}</td>
      <td>${fmt(r.stop,1)}%</td>
    </tr>`;
  }).join('');
  tb.querySelectorAll('[data-row]').forEach(tr=>tr.onclick=()=>pick(+tr.dataset.row));
}
function renderVerdict(){
  const top=topEligible(),r=results[chosen],p=policies[chosen];
  if(top.i===4){
    $('#verdictTitle').textContent='暂缓重投入 · 保留期权';
    $('#verdictReason').textContent=`亏损上限 ${fmt(cfg.risk,0)}% 内，没有探索策略跑赢「暂缓」——先补证据。假设条件，非投资建议。`;
  }else{
    $('#verdictTitle').textContent=`${policies[top.i].n} · 条件性优先`;
    $('#verdictReason').textContent=`亏损上限 ${fmt(cfg.risk,0)}% 内，「${policies[top.i].d}」平均 NPV 最高（${fmt(top.mean)} 万）。当前查看：${p.n}${top.i!==chosen?'（点表行切回）':''}。`;
  }
  if(!p.order.length){
    $('#firstMove').textContent='暂缓增量投入，保留 100% 探索预算与选择权。';
    $('#downside').textContent=`若外部条件变坏，暂缓的代价是「错过」：相对最优策略的后悔值 ${fmt(r.regret)} 万元。`;
    $('#nextEvidence').textContent='跟踪采购需求与标准适用性，等待触发条件。';
  }else{
    const first=p.order[0],ap=norm(alloc);
    const firstBudget=appliedBudgetFirst(ap,first);
    $('#firstMove').textContent=`${namesFull[first]}，名义 ${fmt(ap[first]*cfg.budget,0)} 万元${p.parallel?'（三线同时启动）':''}。`;
    const jd=stresses[4][chosen];
    $('#downside').textContent=`联合下行情景下平均 NPV ${fmt(jd.mean)} 万元、亏损概率 ${fmt(jd.loss,0)}%。${jd.mean<0?'必须预先写好撤回条件。':'仍不代表其他下行条件也稳健。'}`;
    const ev=[
      '核实论坛与枢纽能否带来真实客户引荐，而不是只有合影与名片。',
      '拿到可使用的数据接口与客户书面试点意向。',
      '确认标准覆盖范围、检测对象与参与资格。',
      '分别锁定三条线的投入上限，避免重复建设。',
      '等待触发条件。'
    ];
    $('#nextEvidence').textContent=ev[chosen];
    void firstBudget;
  }
}
// 预算测算里的“实际投入”含成本扰动，名义值只作展示
function appliedBudgetFirst(ap,first){return ap[first]*cfg.budget}

function axisTicks(lo,hi,n=5){const out=[];for(let i=0;i<n;i++)out.push(lo+(hi-lo)*i/(n-1));return out}
function nicePrice(v){const a=Math.abs(v);if(a>=100)return fmt(v,0);if(a>=10)return fmt(v,0);return fmt(v,1)}

function renderFrontier(){
  const W=620,H=380,L=58,R=22,T=36,B=48;
  const xs=results.map(x=>x.mean),ys=results.map(x=>x.tail);
  const xmin=Math.min(0,...xs)-8,xmax=Math.max(0,...xs)+8;
  const ymin=Math.min(0,...ys)-8,ymax=Math.max(0,...ys)+8;
  const X=v=>L+(v-xmin)/(xmax-xmin)*(W-L-R);
  const Y=v=>T+(ymax-v)/(ymax-ymin)*(H-T-B);
  let s='';
  // quadrant tints
  s+=`<rect x="${X(0)}" y="${Y(ymax)}" width="${X(xmax)-X(0)}" height="${Y(0)-Y(ymax)}" fill="rgba(110,214,180,.045)"/>`;
  s+=`<rect x="${X(xmin)}" y="${Y(0)}" width="${X(0)-X(xmin)}" height="${Y(ymin)-Y(0)}" fill="rgba(232,129,123,.045)"/>`;
  axisTicks(xmin,xmax,5).forEach(v=>{
    s+=`<path d="M${X(v)} ${T}V${H-B}" class="sgrid"/><text x="${X(v)}" y="${H-B+18}" text-anchor="middle" class="svel">${nicePrice(v)}</text>`;
  });
  axisTicks(ymin,ymax,5).forEach(v=>{
    s+=`<path d="M${L} ${Y(v)}H${W-R}" class="sgrid"/><text x="${L-7}" y="${Y(v)+4}" text-anchor="end" class="svel">${nicePrice(v)}</text>`;
  });
  s+=`<path d="M${X(0)} ${T}V${H-B}" class="szero"/><path d="M${L} ${Y(0)}H${W-R}" class="szero"/>`;
  s+=`<text x="${W-R}" y="${H-B+34}" text-anchor="end" class="slab">平均三年 NPV（万元）→</text>`;
  s+=`<text x="${L}" y="${T-15}" class="slab">↑ 纵轴：最差 10% 均值（万元）</text>`;
  s+=`<text x="${W-R-4}" y="${T+16}" text-anchor="end" class="svel" fill="#6ed6b4">右上：赚得多、摔得轻</text>`;
  const offs=[[9,-9,'start'],[9,-9,'start'],[9,16,'start'],[9,16,'start'],[9,-9,'start']];
  results.forEach((r,i)=>{
    const cx=X(r.mean),cy=Y(r.tail),sel=i===chosen;
    s+=`<g class="dot-hit" data-dot="${i}">
      <circle cx="${cx}" cy="${cy}" r="${sel?14:10}" fill="transparent"><title>${policies[i].n}：平均 ${fmt(r.mean)} 万，最差10% ${fmt(r.tail)} 万，亏损 ${fmt(r.loss)}%</title></circle>
      <circle cx="${cx}" cy="${cy}" r="${sel?8.5:6}" fill="${pColors[i]}" ${sel?'stroke="#fff6da" stroke-width="2.5"':'stroke="rgba(255,255,255,.25)" stroke-width="1"'} pointer-events="none"/>
      ${sel?`<circle cx="${cx}" cy="${cy}" r="13" fill="none" stroke="${pColors[i]}" stroke-opacity=".45" pointer-events="none" class="pulse-dot"/>`:''}
      <text x="${cx+offs[i][0]}" y="${cy+offs[i][1]}" text-anchor="${offs[i][2]}" font-size="11.5" fill="${pColors[i]}" font-weight="${sel?800:600}" pointer-events="none">${policies[i].n}</text>
    </g>`;
  });
  $('#frontierSvg').innerHTML=s;
  $('#frontierTag').textContent='当前：'+policies[chosen].n;
  $$('#frontierSvg [data-dot]').forEach(g=>g.onclick=()=>pick(+g.dataset.dot));
}
function renderFan(){
  const W=620,H=340,L=58,R=22,T=24,B=46;
  const r=results[chosen],a=r.fan;
  const all=a.flat();
  let lo=Math.min(0,...all),hi=Math.max(0,...all);
  const pad=(hi-lo)*.12||1;lo-=pad;hi+=pad;
  const X=i=>L+i*(W-L-R)/3;
  const Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const labels=['投入','第 1 年','第 2 年','第 3 年'];
  let s='';
  axisTicks(lo,hi,5).forEach(v=>{
    s+=`<path d="M${L} ${Y(v)}H${W-R}" class="sgrid"/><text x="${L-7}" y="${Y(v)+4}" text-anchor="end" class="svel">${nicePrice(v)}</text>`;
  });
  s+=`<path d="M${L} ${Y(0)}H${W-R}" class="szero"/>
      <text x="${W-R}" y="${Y(0)-6}" text-anchor="end" font-size="10.5" fill="#e8817b">0（不赚不亏）</text>`;
  // band
  const upper=a.map((q,i)=>`${X(i)},${Y(q[2])}`).join(' ');
  const lower=a.map((q,i)=>`${X(i)},${Y(q[0])}`).reverse().join(' ');
  s+=`<polygon points="${upper} ${lower}" fill="url(#fanGrad)"/>`;
  s+=`<defs><linearGradient id="fanGrad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6bc7ea" stop-opacity=".28"/><stop offset="1" stop-color="#6bc7ea" stop-opacity=".05"/></linearGradient></defs>`;
  s+=`<polyline points="${a.map((q,i)=>`${X(i)},${Y(q[2])}`).join(' ')}" fill="none" stroke="#6bc7ea" stroke-opacity=".45" stroke-width="1.3" stroke-dasharray="4 4"/>`;
  s+=`<polyline points="${a.map((q,i)=>`${X(i)},${Y(q[0])}`).join(' ')}" fill="none" stroke="#6bc7ea" stroke-opacity=".45" stroke-width="1.3" stroke-dasharray="4 4"/>`;
  s+=`<polyline points="${a.map((q,i)=>`${X(i)},${Y(q[1])}`).join(' ')}" fill="none" stroke="#f4ce83" stroke-width="3" stroke-linejoin="round"/>`;
  a.forEach((q,i)=>{
    const x=X(i),y=Y(q[1]);
    s+=`<circle cx="${x}" cy="${y}" r="4.5" fill="#f4ce83" stroke="#0a1826" stroke-width="1.5"/>`;
    s+=`<text x="${i===0?x+9:x}" y="${y-12}" text-anchor="${i===0?'start':'middle'}" font-size="11.5" font-weight="700" fill="#ffe6b0">${fmt(q[1],1)}</text>`;
    s+=`<text x="${x}" y="${H-B+18}" text-anchor="middle" class="svel">${labels[i]}</text>`;
  });
  // P10/P90 labels at last point
  s+=`<text x="${W-R}" y="${T+12}" text-anchor="end" font-size="10.5" fill="#8fb3c8">阴影 P10–P90 · 金线 P50</text>`;
  $('#fanSvg').innerHTML=s;
  $('#fanPolicy').textContent=`${policies[chosen].n} · ${policies[chosen].d}`;
}

/* ============================================================
   7. 稳健性：热力矩阵 / 龙卷风 / 临界扫描 / 评分权重
   ============================================================ */
function renderHeat(){
  const W=780,H=350,Lx=96,T=52,cw=130,ch=48,gap=4;
  let s='';
  const maxAbs=Math.max(1,...stresses.flat().map(z=>Math.abs(z.mean)));
  policies.forEach((p,j)=>{
    s+=`<text x="${Lx+j*(cw+gap)+cw/2}" y="36" text-anchor="middle" font-size="11" fill="${j===chosen?'#f4ce83':'#a6bfd0'}" font-weight="${j===chosen?800:600}">${p.n}</text>`;
  });
  stresses.forEach((row,i)=>{
    const y=T+i*(ch+gap);
    s+=`<text x="${Lx-10}" y="${y+ch/2+4}" text-anchor="end" font-size="11.5" fill="#c7d8e5">${scenarios[i].n}</text>`;
    row.forEach((q,j)=>{
      const x=Lx+j*(cw+gap);
      const op=.10+.62*Math.min(1,Math.abs(q.mean)/maxAbs);
      const grp=`<g class="dot-hit" data-heat="${j}"><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="7" fill="${tone(q.mean)}" fill-opacity="${op.toFixed(2)}" stroke="${j===chosen?'#f4ce83':'rgba(128,176,208,.16)'}" stroke-width="${j===chosen?1.8:1}"><title>${scenarios[i].n} × ${policies[j].n}：平均 NPV ${fmt(q.mean)} 万，亏损概率 ${fmt(q.loss)}%</title></rect>
      <text x="${x+cw/2}" y="${y+ch/2+4.5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#f0f6fb">${fmt(q.mean,0)}</text></g>`;
      s+=grp;
    });
  });
  s+=`<text x="${Lx}" y="${H-8}" font-size="11" fill="#6a8094">列：策略　行：外部情景　格值：平均 NPV（万元）· 每格 1,500 次共同抽样</text>`;
  $('#heatSvg').innerHTML=s;
  $$('#heatSvg [data-heat]').forEach(g=>g.onclick=()=>pick(+g.dataset.heat));
  // winners note
  const win=stresses.map(row=>{let b=0;row.forEach((q,j)=>{if(q.mean>row[b].mean)b=j});return b});
  const counts={};win.forEach(w=>counts[w]=(counts[w]||0)+1);
  const txt=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([i,n])=>`「${policies[i].n}」${n} 个情景`).join('、');
  const chWin=win.filter(w=>w===chosen).length;
  $('#heatWinners').textContent=`5 个外部情景中，平均 NPV 居首次数：${txt}。当前策略 ${policies[chosen].n} 在 ${chWin} / 5 个情景里居首。`;
}
function renderTornado(){
  const W=620,H=330,Lx=6,labelW=132,ax0=150,ax1=606,T=28,rowH=37;
  const m=Math.max(1,...sens.flatMap(x=>[Math.abs(x.lo),Math.abs(x.hi)]));
  const zero=(ax0+ax1)/2;
  const X=v=>zero+v/m*((ax1-ax0)/2);
  let s=`<path d="M${zero} ${T-10}V${T+sens.length*rowH}" stroke="rgba(128,176,208,.5)" stroke-dasharray="3 4"/>`;
  s+=`<text x="${ax0}" y="${T-14}" font-size="10.5" fill="#8aa0b4">← 平均 NPV 下降｜上升 →　单位：万元</text>`;
  sens.forEach((v,i)=>{
    const y=T+i*rowH;
    s+=`<text x="${Lx}" y="${y+18}" font-size="12" fill="#d2e0ec">${v.n}</text>`;
    const xl=X(v.lo),xh=X(v.hi);
    const xlo=Math.min(zero,xl),wlo=Math.max(1,Math.abs(xl-zero));
    const xhi=Math.min(zero,xh),whi=Math.max(1,Math.abs(xh-zero));
    s+=`<rect x="${xlo}" y="${y+4}" width="${wlo}" height="11" rx="2.5" fill="#f4ce83" opacity=".9"><title>${v.n} 调低：${fmt(v.lo)} 万元</title></rect>`;
    s+=`<rect x="${xhi}" y="${y+16}" width="${whi}" height="11" rx="2.5" fill="#6bc7ea" opacity=".9"><title>${v.n} 调高：${fmt(v.hi)} 万元</title></rect>`;
    s+=`<text x="${(v.lo<0?xl-4:xl+4)}" y="${y+13}" text-anchor="${v.lo<0?'end':'start'}" font-size="10" fill="#d9b978">${fmt(v.lo,0)}</text>`;
    s+=`<text x="${(v.hi<0?xh-4:xh+4)}" y="${y+25}" text-anchor="${v.hi<0?'end':'start'}" font-size="10" fill="#8ecbe2">${fmt(v.hi,0)}</text>`;
  });
  $('#tornadoSvg').innerHTML=s;
  $('#tornadoPolicy').textContent=policies[chosen].n;
  const scanP=$('#scanPolicy');if(scanP)scanP.textContent=policies[chosen].n;
}
/* ---- 临界扫描（按需计算） ---- */
function clearScan(stale){
  if(!stale)return;
  if(lastScan){lastScan=null;$('#scanNote').textContent='参数已变，请重新扫描';$('#scanOut').innerHTML=`<div class="scan-item"><b>—</b><span>成交率临界值</span></div><div class="scan-item"><b>—</b><span>竞争冲击临界值</span></div><div class="scan-item"><b>—</b><span>预算临界值</span></div>`}
}
function scanThresholds(){
  const btn=$('#scanBtn');if(btn.disabled)return;
  btn.disabled=true;$('#scanNote').textContent='扫描中…（600 次共同抽样）';
  setTimeout(()=>{
    try{
      const N=600;
      const meanAt=(patch)=>run({...cfg,...patch},alloc,N,false)[chosen].mean;
      // 1) 成交率：从 1% 往上扫，找平均 NPV 由负转正的最低成交率
      let convCross=null;
      for(let v=1;v<=80;v++){
        if(meanAt({conv:v})>=0){
          // 二分细化
          let lo=v-1,hi=v;
          for(let k=0;k<5;k++){const mid=(lo+hi)/2;if(meanAt({conv:mid})>=0)hi=mid;else lo=mid}
          convCross=hi;break;
        }
      }
      // 2) 竞争冲击：保持其他不变，从 0 往上扫，找平均 NPV 首次跌破 0 的冲击上限
      let compCross=null;
      for(let v=0;v<=80;v+=2){
        if(meanAt({comp:v})<0){compCross=v;break}
      }
      // 3) 预算：从 10 往上扫，找「亏损概率不超过可容忍上限」的最低预算
      let budCross=null;
      const budOK=v=>{const q=run({...cfg,budget:v},alloc,N,false)[chosen];return q.loss<=cfg.risk&&q.mean>0};
      for(let v=10;v<=300;v+=10){
        if(budOK(v)){
          let lo=v-10,hi=v;
          for(let k=0;k<4;k++){const mid=(lo+hi)/2;if(budOK(mid))hi=mid;else lo=mid}
          budCross=hi;break;
        }
      }
      lastScan={convCross,compCross,budCross};
      const cur=results[chosen];
      $('#scanOut').innerHTML=`
        <div class="scan-item"><b>${convCross==null?'>80%':fmt(convCross,0)+'<small>%</small>'}</b><span>成交率临界值：低于它，${policies[chosen].n} 平均 NPV 转负</span></div>
        <div class="scan-item"><b>${compCross==null?'>80%':fmt(compCross,0)+'<small>%</small>'}</b><span>竞争冲击临界值：超过它，平均 NPV 转负</span></div>
        <div class="scan-item"><b>${budCross==null?'>300':fmt(budCross,0)+'<small>万</small>'}</b><span>预算临界值：低于它，亏损概率超过 ${fmt(cfg.risk,0)}% 上限（当前 ${fmt(cfg.budget,0)} 万）</span></div>`;
      $('#scanNote').textContent=`扫描完成 · 当前策略平均 NPV ${fmt(cur.mean)} 万元 · 结果为一阶近似`;
    }catch(e){
      $('#scanNote').textContent='扫描失败：'+e.message;
    }finally{btn.disabled=false}
  },30);
}

/* ---- 评分矩阵与权重反转 ---- */
const crit=['商业兑现','资源匹配','生态价值','短期可行','长期壁垒','风险可控'];
const w0=[30,20,15,15,10,10];
let w=[...w0];
const s0=[[2,4,3,5,2,4],[4,4,4,3,4,3],[3,2,3,2,5,2]];
let scores=s0.map(x=>[...x]);
function normW(){return norm(w)}
function ranking(){
  const ww=normW();
  return [0,1,2].map(i=>({i,n:['A 生态入口','B 客户场景与产品','C 标准与检测'][i],s:['A 生态','B 场景','C 标准'][i],v:scores[i].reduce((t,x,j)=>t+x*ww[j],0)})).sort((a,b)=>b.v-a.v);
}
function buildScoreUI(){
  $('#weightSliders').innerHTML=crit.map((c,i)=>`<div class="weight-row"><label for="w${i}">${c}<b id="wv${i}">—</b></label><input id="w${i}" type="range" min="0" max="60" step="1" value="${w[i]}" aria-label="${c}权重"></div>`).join('');
  crit.forEach((c,i)=>{const el=$('#w'+i);paintRange(el);el.addEventListener('input',()=>{w[i]=+el.value;paintRange(el);refreshScore()})});
  $('#scoreTable').innerHTML=crit.map((c,j)=>`<tr><td>${c}</td><td>${'—'}</td>${[0,1,2].map(i=>`<td style="text-align:center"><input class="num" aria-label="${['A','B','C'][i]} ${c}评分" type="number" min="1" max="5" step=".5" value="${scores[i][j]}" data-i="${i}" data-j="${j}"></td>`).join('')}</tr>`).join('');
  $('#scoreTable').querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{
    let v=clamp(+inp.value||1,1,5);scores[+inp.dataset.i][+inp.dataset.j]=v;inp.value=v;refreshScore();
  }));
  $('#resetW').onclick=()=>{w=[...w0];crit.forEach((c,i)=>{const el=$('#w'+i);el.value=w[i];paintRange(el)});refreshScore();toast('已恢复初始权重')};
  $('#resetS').onclick=()=>{scores=s0.map(x=>[...x]);$('#scoreTable').querySelectorAll('input').forEach(inp=>{inp.value=scores[+inp.dataset.i][+inp.dataset.j]});refreshScore();toast('已恢复演示评分')};
  refreshScore();
}
function refreshScore(){
  const ww=normW();
  crit.forEach((c,i)=>{const e=$('#wv'+i);if(e)e.textContent=fmt(ww[i]*100,1)+'%'});
  // 表内权重列
  const rows=$$('#scoreTable tr');
  rows.forEach((tr,j)=>{const td=tr.children[1];if(td)td.textContent=fmt(ww[j]*100,1)+'%'});
  const rk=ranking();
  $('#scoreBars').innerHTML=rk.map(p=>`<div class="rank-bar"><div class="rb-top"><span style="color:${pColors[p.i]}">${p.n}</span><b>${p.v.toFixed(2)}</b></div><div class="rank-track"><i style="width:${clamp(p.v/5*100,0,100)}%;background:${pColors[p.i]}"></i></div></div>`).join('');
  const top=rk[0],runner=rk[1];
  let best=null;
  for(let j=0;j<6;j++){
    for(let v=1;v<=60;v++){
      const q=w.slice();q[j]=v;const t=normW().length? (()=>{const tt=q.reduce((s,x)=>s+x,0)||1;return q.map(x=>x/tt)})():0;
      const a=scores[top.i].reduce((z,x,k)=>z+x*t[k],0);
      const b=scores[runner.i].reduce((z,x,k)=>z+x*t[k],0);
      if(b>a+1e-9&&(!best||Math.abs(v-w[j])<best.d))best={j,v,d:Math.abs(v-w[j])};
    }
  }
  $('#reversalText').textContent=best
    ? `反转条件：单独把「${crit[best.j]}」的原始权重调到 ${best.v}（当前 ${w[best.j]}），「${runner.n}」即可超过「${top.n}」。`
    : `单独调任何一维（1–60），第二名都超不过「${top.n}」；要翻盘需同时改多项权重或重验评分。`;
  renderFlipMap();
}

/* ============================================================
   8. 机制检验：三理论 / PLS-SEM / SNA / 证据裁决
   ============================================================ */
const semNames=['生态驱动','技术驱动','客户驱动'];
const semNodes=[{x:95,y:75,n:'外部机会'},{x:95,y:195,n:'生态资源'},{x:95,y:315,n:'技术能力'},{x:350,y:115,n:'可信数据能力'},{x:350,y:300,n:'客户价值'},{x:635,y:212,n:'商业化绩效'}];
const semEdges=[
  [[0,1],[1,3],[1,4],[2,3],[3,4],[4,5]],
  [[0,3],[1,3],[2,3],[3,4],[4,5]],
  [[0,4],[1,4],[2,3],[3,4],[4,5]]
];
const semNotes=[
  {h:'生态驱动模型',p:'假设：拿到产业生态资源（伙伴、渠道、场景入口）是商业化的主要驱动力；技术能力通过生态资源与客户接触传导。',s:'重点看：生态资源 → 可信数据能力 → 客户价值 → 商业化绩效 的中介关联。对宇泰的含义：先把「入口」变成可验证的客户引荐。'},
  {h:'技术驱动模型',p:'假设：把工业通信的积累转化成「可验证、可追溯、可审计」的可信数据能力，才是商业化的主要驱动力。',s:'重点看：技术能力 → 可信数据能力 → 客户价值 的传导。对宇泰的含义：先证明技术能通过客户或第三方验收。'},
  {h:'客户驱动模型',p:'假设：真实客户需求与场景适配决定商业兑现；技术只有被客户认可为价值，才会变成订单。',s:'重点看：外部机会 / 生态资源 / 技术能力 直接指向客户价值的路径。对宇泰的含义：先找到愿意试点与付费的客户。'}
];
let semMode=0;
function buildSem(){
  $('#semTabs').innerHTML=semNames.map((n,i)=>`<button class="tab${i===semMode?' on':''}" data-sem="${i}">${n}</button>`).join('');
  $$('#semTabs [data-sem]').forEach(b=>b.onclick=()=>{semMode=+b.dataset.sem;buildSem();});
  let s=`<defs><marker id="semArr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#6bc7ea"/></marker></defs><g transform="translate(12 24)">`;
  semEdges[semMode].forEach(([i,j])=>{
    const a=semNodes[i],b=semNodes[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const x1=a.x+dx/len*72,y1=a.y+dy/len*30,x2=b.x-dx/len*76,y2=b.y-dy/len*30;
    s+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#6bc7ea" fill="none" stroke-width="1.7" marker-end="url(#semArr)" stroke-dasharray="5 4" class="fdash"/>`;
  });
  semNodes.forEach((n,i)=>{
    s+=`<ellipse cx="${n.x}" cy="${n.y}" rx="72" ry="34" fill="${i>=3?'rgba(54,48,26,.78)':'rgba(20,46,66,.9)'}" stroke="${i>=3?'#f4ce83':'#6bc7ea'}" stroke-width="1.3"/>
        <text x="${n.x}" y="${n.y+5}" font-size="14" text-anchor="middle" fill="#eef5fb">${n.n}</text>`;
  });
  s+=`<text x="360" y="410" font-size="12.5" fill="#8ea3b8" text-anchor="middle">路径系数：待真实样本估计 · 当前不显示系数</text></g>`;
  $('#semSvg').innerHTML=s;
  const nt=semNotes[semMode];
  $('#semNote').innerHTML=`<div><div class="fig-k">竞争假设 ${semMode+1} / 3</div><h4>${nt.h}</h4><p>${nt.p}</p><small>${nt.s}</small><p style="margin-top:12px"><span class="badge red">当前无真实样本 · 只展示模型设计</span></p></div>`;
}

/* ---- PLS-SEM ---- */
const blocks=['P','E','T','M','V','Y'],blabels=['外部机会','生态资源','技术能力','可信能力','客户价值','商业采纳'];
const plsEdges=[[0,1],[0,3],[1,3],[2,3],[3,4],[1,4],[4,5]];
const headers=blocks.flatMap(b=>[1,2,3].map(i=>b+i));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const avg=a=>dot(a,Array(a.length).fill(1))/a.length;
function std(a){const m=avg(a),d=Math.sqrt(avg(a.map(x=>(x-m)**2)));if(d<1e-10)throw Error('存在零方差指标或构念');return a.map(x=>(x-m)/d)}
function cor(a,b){return dot(a,b)/a.length}
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let k=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[k][i]))k=j;[M[k],M[i]]=[M[i],M[k]];const p=M[i][i];if(Math.abs(p)<1e-8)throw Error('构念高度共线，路径不可估计');for(let c=i;c<=n;c++)M[i][c]/=p;for(let j=0;j<n;j++)if(j!==i){const t=M[j][i];for(let c=i;c<=n;c++)M[j][c]-=t*M[i][c]}}return M.map(r=>r[n])}
function pls(rows){
  if(rows.length<30)throw Error('至少 30 行供原型估计，正式研究须另做功效分析');
  const X=headers.map((_,j)=>std(rows.map(r=>r[j]))),n=rows.length;
  let wts=blocks.map(()=>[1,1,1]),scores,iter=0,converged=false;
  function make(ww){return ww.map((v,b)=>std(Array.from({length:n},(_,i)=>v.reduce((s,x,j)=>s+x*X[b*3+j][i],0))))}
  for(iter=0;iter<300;iter++){
    scores=make(wts);
    const next=wts.map((ww,b)=>{
      const neigh=plsEdges.flatMap(([a,c])=>a===b?[c]:c===b?[a]:[]);
      const signs=neigh.map(k=>Math.sign(cor(scores[b],scores[k])));
      const z=Array.from({length:n},(_,i)=>neigh.reduce((s,k,j)=>s+signs[j]*scores[k][i],0));
      let a=[0,1,2].map(j=>dot(X[b*3+j],z)/n);
      const len=Math.hypot(...a);if(len<1e-9)throw Error('内模型权重退化');
      a=a.map(x=>x/len);if(a.reduce((s,x)=>s+x,0)<0)a=a.map(x=>-x);return a;
    });
    const prev=wts.map(a=>{const nn=Math.hypot(...a);return a.map(x=>x/nn)});
    const diff=Math.max(...next.flatMap((a,b)=>a.map((x,j)=>Math.abs(x-prev[b][j]))));
    wts=next;if(diff<1e-7){converged=true;break}
  }
  if(!converged)throw Error('PLS 未收敛，请检查数据与模型');
  scores=make(wts);
  const path=[];
  const quality=blocks.map((b,k)=>{
    const x=X.slice(3*k,3*k+3),load=x.map(v=>cor(v,scores[k]));
    const r=(cor(x[0],x[1])+cor(x[0],x[2])+cor(x[1],x[2]))/3;
    const alpha=3*r/(1+2*r),sum=load.reduce((s,x)=>s+x,0),err=load.reduce((s,x)=>s+1-x*x,0);
    return {b,alpha,cr:sum*sum/(sum*sum+err),ave:avg(load.map(x=>x*x)),load,r2:null};
  });
  for(let j=0;j<6;j++){
    const from=plsEdges.filter(e=>e[1]===j).map(e=>e[0]);if(!from.length)continue;
    const A=from.map(a=>from.map(b=>cor(scores[a],scores[b]))),B=from.map(a=>cor(scores[a],scores[j]));
    const beta=solve(A,B);quality[j].r2=dot(beta,B);
    from.forEach((k,i)=>path.push({from:k,to:j,beta:beta[i]}));
  }
  return {path,quality,iter:iter+1,n};
}
function synthPLS(){
  const u=rand(10031);
  const gauss=()=>Math.sqrt(-2*Math.log(Math.max(1e-10,u())))*Math.cos(2*Math.PI*u());
  return Array.from({length:180},()=>{
    const P=gauss(),T=gauss(),E=.55*P+.84*gauss(),M=.2*P+.3*E+.55*T+.65*gauss(),V=.58*M+.22*E+.65*gauss(),Y=.7*V+.65*gauss();
    return [P,E,T,M,V,Y].flatMap(z=>Array.from({length:3},()=>3+.7*z+.45*gauss()));
  });
}
let plsLast=null;
function plsDiagram(res){
  const pts=[[90,55],[90,163],[90,272],[328,96],[510,210],[655,210]];
  let s=`<defs><marker id="plsar" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="#7bc2d4"/></marker></defs>`;
  s+=plsEdges.map(([i,j])=>{
    const [x,y]=pts[i],[u,v]=pts[j],d=Math.hypot(u-x,v-y),a=res?.path.find(q=>q.from===i&&q.to===j);
    return `<path d="M${x+(u-x)/d*54} ${y+(v-y)/d*26}L${u-(u-x)/d*57} ${v-(v-y)/d*26}" fill="none" stroke="${a&&a.beta<0?'#e8817b':'#7bc2d4'}" stroke-width="${a?1.4+Math.abs(a.beta)*4:1.5}" ${a?'':'stroke-dasharray="4 4"'} marker-end="url(#plsar)"/><text x="${(x+u)/2}" y="${(y+v)/2-7}" font-size="11.5" fill="#f4ce83" text-anchor="middle">${a?a.beta.toFixed(3):'待估计'}</text>`;
  }).join('');
  s+=pts.map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="56" ry="30" fill="#143346" stroke="${i>=3?'#f4ce83':'#75c7e8'}"/><text x="${x}" y="${y-2}" text-anchor="middle" font-size="13" fill="#eef5fb">${blabels[i]}</text><text x="${x}" y="${y+15}" text-anchor="middle" font-size="10" fill="#9cb2c6">${blocks[i]}${res?.quality[i].r2!=null?' / R² '+res.quality[i].r2.toFixed(2):''}</text>`).join('');
  s+=`<text x="370" y="334" fill="#8ea3b8" font-size="11" text-anchor="middle">路径为统计关联；尚不证明干预因果效应。虚线＝待样本估计</text>`;
  $('#plsSvg').innerHTML=s;
}
function plsMsg(t,cls){const el=$('#plsMsg');el.textContent=t;el.className='pls-msg'+(cls?' '+cls:'')}
function fitPLS(rows,kind){
  plsMsg('正在执行迭代与 200 次非参数 Bootstrap…');
  setTimeout(()=>{
    try{
      const fit=pls(rows),u=rand(618),bs=fit.path.map(()=>[]);let ok=0;
      for(let i=0;i<200;i++){
        try{const r=pls(Array.from({length:rows.length},()=>rows[Math.floor(u()*rows.length)]));r.path.forEach((p,j)=>bs[j].push(p.beta));ok++}catch{}
      }
      if(ok<180)throw Error('Bootstrap 稳定性不足：'+ok+'/200');
      fit.path.forEach((p,j)=>{const v=sorted(bs[j]);p.ci=[quant(v,.025),quant(v,.975)]});
      const desc=headers.map((h,j)=>{
        const a=rows.map(r=>r[j]),m=avg(a),v=sorted(a);
        return {h,mean:m,sd:Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)),min:v[0],median:quant(v,.5),max:v.at(-1)};
      });
      const direct=(a,b)=>fit.path.find(p=>p.from===a&&p.to===b)?.beta||0;
      const indirect={
        techViaTrustToValue:direct(2,3)*direct(3,4),
        techViaTrustAndValueToAdoption:direct(2,3)*direct(3,4)*direct(4,5),
        ecosystemViaTrustAndValueToAdoption:direct(1,3)*direct(3,4)*direct(4,5)
      };
      plsLast={kind,bootstrap:ok,...fit,desc,indirect};
      $('#plsDesc').innerHTML=desc.map(q=>'<tr><td>'+q.h+'</td>'+[q.mean,q.sd,q.min,q.median,q.max].map(v=>'<td>'+v.toFixed(2)+'</td>').join('')+'</tr>').join('');
      $('#plsIndirect').textContent='间接关联点估计（未计算区间，不是因果效应）：技术→可信→价值→采纳 '+indirect.techViaTrustAndValueToAdoption.toFixed(3)+'；生态→可信→价值→采纳 '+indirect.ecosystemViaTrustAndValueToAdoption.toFixed(3)+'；技术→可信→价值 '+indirect.techViaTrustToValue.toFixed(3)+'。';
      const st=$('#plsStatus');st.textContent=kind+' · N='+fit.n;st.className='badge '+(kind==='合成数据'?'gold':'green');
      plsMsg(`${kind}；${fit.iter} 轮收敛，${ok}/200 次 Bootstrap 成功。${kind==='合成数据'?'仅算法演示，不代表宇泰。':'上传数据在浏览器本地计算，来源与抽样有效性待你核验。'}`,'ok');
      plsDiagram(fit);
      renderPlsBars(fit.path);
      $('#plsPaths').innerHTML=fit.path.map(p=>`<tr><td>${blocks[p.from]} → ${blocks[p.to]}</td><td>${p.beta.toFixed(3)}</td><td>[${p.ci.map(v=>v.toFixed(3)).join(', ')}]</td></tr>`).join('');
      $('#plsQuality').innerHTML=fit.quality.map(q=>`<tr><td>${q.b}</td>${[q.alpha,q.cr,q.ave,q.r2].map(v=>`<td>${v==null?'—':Number.isFinite(v)?v.toFixed(3):'无效'}</td>`).join('')}</tr>`).join('');
    }catch(e){
      plsMsg('估计未完成：'+e.message+'；未替换先前结果。','err');
    }
  },30);
}
function buildPLS(){
  plsDiagram(null);
  renderPlsBars(null);
  $('#plsDemo').onclick=()=>fitPLS(synthPLS(),'合成数据');
  $('#plsTemplate').onclick=()=>download('PLS_18指标模板.csv',headers.join(',')+'\n','text/csv');
  $('#plsExport').onclick=()=>{if(!plsLast){plsMsg('尚无估计结果，请先导入数据或运行合成数据验证。');return}download('yutai-pls-result.json',plsLast)};
  $('#semSpec').onclick=()=>download('yutai-cb-sem-lavaan.txt',
    '# 候选反映性 CB-SEM；使用真实样本、适用估计量并检查识别。\n'+
    blocks.map(b=>b+' =~ '+[1,2,3].map(i=>b+i).join(' + ')).join('\n')+'\n'+
    blocks.map((b,j)=>{const es=plsEdges.filter(e=>e[1]===j);return es.length?b+' ~ '+es.map(e=>blocks[e[0]]).join(' + '):''}).filter(Boolean).join('\n'),
    'text/plain');
  $('#plsFile').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{
      if(f.size>2*1024*1024)throw Error('CSV 过大（上限 2MB）');
      const lines=(await f.text()).replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(x=>x.trim());
      const head=lines.shift().split(',').map(x=>x.trim());
      const ix=headers.map(x=>head.indexOf(x));
      if(ix.some(x=>x<0))throw Error('必须包含列：'+headers.join(','));
      const rows=lines.map((l,i)=>{
        const row=l.split(',');
        return ix.map(j=>{const v=row[j]?.trim();if(v==null||v===''||!Number.isFinite(+v))throw Error('第 '+(i+2)+' 行缺失或非数值');return +v});
      });
      if(rows.length>1000)throw Error('本地原型最多 1000 行，请在后端运行大样本');
      fitPLS(rows,'用户样本');
    }catch(err){plsMsg('导入失败：'+err.message,'err')}
  };
}

/* ---- SNA ---- */
const netN=[['宇泰',375,240],['论坛',160,80],['大湾区枢纽',560,80],['标准检测',80,250],['工业客户',650,270],['数据平台',400,390],['算力厂商',190,390]];
const netBase=[[1,2],[1,3],[2,4],[2,5],[3,5],[5,6],[4,5],[0,6]];
const netExtra=[[0,1],[0,2],[0,4]];
const netSwitch=[false,false,false];
function drawNet(){
  const edges=netBase.concat(netExtra.filter((_,i)=>netSwitch[i]));
  const n=netN.length,adj=Array.from({length:n},()=>[]);
  edges.forEach(([a,b])=>{adj[a].push(b);adj[b].push(a)});
  let central=0;
  for(let i=1;i<n;i++)for(let j=i+1;j<n;j++){
    const q=[[i]];let best=Infinity,paths=[];
    while(q.length){
      const p=q.shift(),v=p.at(-1);if(p.length>best)continue;
      if(v===j){best=p.length;paths.push(p);continue}
      for(const k of adj[v])if(!p.includes(k))q.push([...p,k]);
    }
    if(paths.length)central+=paths.filter(p=>p.includes(0)).length/paths.length;
  }
  central/=((n-1)*(n-2)/2);
  let s='';
  // link lines
  edges.forEach(([i,j])=>{
    const direct=i===0||j===0;
    s+=`<path d="M${netN[i][1]} ${netN[i][2]}L${netN[j][1]} ${netN[j][2]}" stroke="${direct?'#f4ce83':'#5c90a8'}" stroke-opacity="${direct?.85:.55}" stroke-width="${direct?2.6:1.4}" stroke-dasharray="${direct?'6 5':'5 5'}" class="${direct?'fdash':''}"/>`;
  });
  netN.forEach(([t,x,y],i)=>{
    s+=`<circle cx="${x}" cy="${y}" r="${i===0?46:32}" fill="${i===0?'#43351d':'#143649'}" stroke="${i===0?'#f4ce83':'#6eb7d1'}" stroke-width="${i===0?1.8:1.2}"/>
        <text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" fill="#eef5fb" font-weight="${i===0?800:600}">${t}</text>`;
  });
  s+=`<text x="740" y="456" text-anchor="end" font-size="10.5" fill="#6a8094">假设网络 · 点击开关增删连线</text>`;
  $('#netSvg').innerHTML=s;
  $('#netMetrics').innerHTML=`<div class="metric"><b>${adj[0].length}</b><span>宇泰直接连接数</span></div><div class="metric"><b>${central.toFixed(3)}</b><span>归一化中介中心性</span></div>`;
  ['netA','netB','netC'].forEach((id,i)=>{const b=$('#'+id);if(b)b.classList.toggle('on',netSwitch[i])});
}
function buildSNA(){
  ['netA','netB','netC'].forEach((id,i)=>{$('#'+id).onclick=()=>{netSwitch[i]=!netSwitch[i];drawNet()}});
  drawNet();
}

/* ---- 证据裁决 ---- */
const claims=[
 ['原文 §1–2','政策信号 → 真实市场','同日会议不能证明需求已经形成。','核对服务目录、接口采购需求与准入文件。'],
 ['原文 §3','可靠传输 → 可信数据','可靠连接不能证明来源真实或授权有效。','设备身份、传感器校准、签名及审计验收。'],
 ['原文 §4 A','生态身份 → 客户订单','成员资格未必带来采购。','记录有效引荐、合格线索与真实成交。'],
 ['原文 §4 B','枢纽卡位 → 可复制业务','枢纽合作未必具有独占性。','取得试点合同，测量复制成本与回款。'],
 ['原文 §4 C','标准检测 → 技术溢价','TokenPerf 适用工业采集的范围尚未确认。','核实适用对象，比较认证前后的采购条件。'],
 ['原文 §5','数据流量 → 信用资产','工业数据流量与词元授信资格不可等同。','核实授信主体、数据口径、金融机构准入。']
];
function buildClaims(){
  $('#claimGrid').innerHTML=claims.map(([src,t,r,act])=>`<article class="claim"><div class="csrc">${src}</div><h4>${t}</h4><p>${r}</p><div class="nxt"><b>下一条证据</b>${act}</div></article>`).join('');
}

/* ============================================================
   9. 五道证据门 / 产业演变四幕 / 导出
   ============================================================ */
const gates=[
 {id:'G1',when:'D0–30',q:'机会真实存在？',cond:'明确接口需求 + 可取得数据 + 客户负责人；缺一项就暂停产品投入。',owner:'战略 / 产品 / 客户'},
 {id:'G2',when:'D31–60',q:'能力能够匹配？',cond:'客户或第三方接受验收口径 + 书面试点意向。',owner:'研发 / 测试 / 合作'},
 {id:'G3',when:'D61–90',q:'客户愿意付费？',cond:'可验证的付费证据 + 可接受的经济性；否则修改或退出。',owner:'业务 / 财务 / 董事长'},
 {id:'G4',when:'M4–6',q:'经济上可行？',cond:'单客户贡献 > 交付与服务成本，回款周期可接受。',owner:'财务 / 业务'},
 {id:'G5',when:'M7–12',q:'优势能持续？',cond:'可复制交付，形成标准、数据或渠道壁垒。',owner:'董事长 / 战略'}
];
const gStates=['todo','doing','pass','fail'],gLabels=['待证据','验证中','已通过','未通过'];
let gateState={};
try{gateState=JSON.parse(localStorage.getItem('yutai-gates-v3')||'{}')||{}}catch{gateState={}}
function renderGates(){
  $('#gateGrid').innerHTML=gates.map(g=>{
    const st=gStates.includes(gateState[g.id])?gateState[g.id]:'todo';
    return `<div class="gate" data-gate="${g.id}" data-st="${st}" role="button" tabindex="0">
      <div class="g-top"><span class="g-no">${g.id}</span><span class="g-when">${g.when}</span></div>
      <div class="g-q">${g.q}</div>
      <div class="g-cond">${g.cond}</div>
      <div class="g-state">● ${gLabels[gStates.indexOf(st)]}</div>
      <div class="g-hint">负责：${g.owner}</div>
    </div>`;
  }).join('');
  const cnt={todo:0,doing:0,pass:0,fail:0};
  gates.forEach(g=>{const st=gStates.includes(gateState[g.id])?gateState[g.id]:'todo';cnt[st]++});
  $('#gateProgress').innerHTML=`已通过 <b>${cnt.pass}</b> / 5 道门 · 验证中 <b>${cnt.doing}</b> 道 · 未通过 <b>${cnt.fail}</b> 道 · 待证据 <b>${cnt.todo}</b> 道`;
  $$('#gateGrid .gate').forEach(el=>{
    const toggle=()=>{
      const id=el.dataset.gate;const cur=gateState[id]||'todo';
      const next=gStates[(gStates.indexOf(cur)+1)%4];
      if(next==='todo')delete gateState[id];else gateState[id]=next;
      try{localStorage.setItem('yutai-gates-v3',JSON.stringify(gateState))}catch{}
      renderGates();
    };
    el.onclick=toggle;
    el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}};
  });
  renderRoad();
}

/* ---- 产业演变四幕（图 2） ---- */
const filmStages=[
 {short:'工业现场',no:'第 1 幕',t:'工业现场：把数据可靠地接出来',sub:'设备 → 网关 → 可靠采集 → 数据',nodes:['设备','网关','采集','数据'],cap:'传感器、PLC、机床不断产生数据；宇泰把数据可靠地接出来。这是今天的主业，也是存量优势所在。'},
 {short:'AI 产业形成',no:'第 2 幕',t:'AI 与 Token 产业形成',sub:'数据 → 模型 → Token 计量 → 服务',nodes:['数据','模型','计量','服务'],cap:'模型调用按 Token 计量；但工业数据要变成可信资产，还差关键一环——来源可验证。'},
 {short:'能力缺口',no:'第 3 幕',t:'宇泰的潜在新位置：来源验证',sub:'来源 → 质量 → 授权 → 审计',nodes:['来源','质量','授权','审计'],cap:'「连得上」不等于「可采信」。来源证明、质量校验、授权与审计，正是价值迁移的方向。'},
 {short:'商业验证',no:'第 4 幕',t:'三条路径，最后都要落到商业验证',sub:'生态 → 原型 → 试点 → 订单',nodes:['生态','原型','试点','订单'],cap:'A 买入口，B 买付费证据，C 买长期壁垒。先证明客户愿意付费，再决定加码。'}
];
const FILM_DUR=4.8;
let filmT=0,filmPlaying=false,filmLast=0,filmRaf=0,filmStarted=false;
function drawFilm(){
  const i=Math.min(3,Math.floor(filmT/FILM_DUR)),p=clamp((filmT-i*FILM_DUR)/FILM_DUR,0,1);
  const s=filmStages[i];
  const cx=[95,282,469,656],y=108,bw=156,bh=60;
  let sv=`<defs><linearGradient id="filmBg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0b2033"/><stop offset="1" stop-color="#07131f"/></linearGradient>
    <marker id="filmArr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5 0 7Z" fill="#6b93aa"/></marker></defs>
    <rect width="900" height="230" fill="url(#filmBg)"/>
    <path d="M0 200L900 168V230H0Z" fill="#0d2333" opacity=".8"/>`;
  for(let k=0;k<10;k++){sv+=`<path d="M450 62L${k*100-45} 230" stroke="#4a6c82" opacity=".16"/>`}
  sv+=`<text x="26" y="36" fill="#f4ce83" font-size="12" letter-spacing="2">${s.no} · ${s.t}</text>
       <text x="874" y="36" fill="#7f98ac" font-size="11" text-anchor="end">${i+1} / 4</text>`;
  // track
  sv+=`<path d="M${cx[0]+bw/2} ${y+bh/2}H${cx[3]+bw/2}" stroke="#31566d" stroke-width="2"/>`;
  // moving pulse
  const px=cx[0]+bw/2+p*(cx[3]-cx[0]);
  sv+=`<circle cx="${px}" cy="${y+bh/2}" r="5" fill="#f4ce83"/><circle cx="${px}" cy="${y+bh/2}" r="12" fill="#f4ce83" opacity=".16"/>`;
  for(let k=0;k<4;k++){
    const active=p*4>=k;const cur=active&&(p*4<k+1);
    const x=cx[k];
    const stroke=cur?'#f4ce83':active?'#6bc7ea':'#3c566a';
    const fill=active?(cur?'rgba(72,58,30,.92)':'rgba(21,49,68,.95)'):'rgba(12,27,42,.9)';
    sv+=`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="${cur?1.8:1.1}" opacity="${active?1:.62}"/>
         <text x="${x+bw/2}" y="${y+36}" text-anchor="middle" font-size="18" font-weight="700" fill="${active?'#eef6fb':'#6c8396'}">${s.nodes[k]}</text>`;
    if(k<3)sv+=`<path d="M${x+bw+4} ${y+bh/2}H${cx[k+1]-8}" stroke="#6b93aa" stroke-width="1.5" marker-end="url(#filmArr)" opacity="${active?.9:.35}"/>`;
  }
  sv+=`<text x="450" y="194" text-anchor="middle" font-size="12" fill="#a7bdce">${s.sub}</text>
       <path d="M26 214 H874" stroke="rgba(128,176,208,.2)"/><rect x="26" y="213" width="${848*(filmT/(FILM_DUR*4))}" height="2" fill="#f4ce83" opacity=".8"/>`;
  $('#filmSvg').innerHTML=sv;
  $('#filmCap').innerHTML=`<b style="color:var(--gold)">${s.no} · ${s.t}</b>　${s.cap}`;
  $('#filmTime').textContent=`${i+1} / 4`;
  $$('#filmSteps .film-step').forEach((b,k)=>b.classList.toggle('on',k===i));
  $('#filmPlay').textContent=filmPlaying?'Ⅱ':'▶';
}
function initFilm(){
  $('#filmSteps').innerHTML=filmStages.map((s,k)=>`<button class="film-step" data-fi="${k}">${k+1} ${s.short}</button>`).join('');
  $$('#filmSteps .film-step').forEach(b=>b.onclick=()=>{filmT=(+b.dataset.fi)*FILM_DUR+0.01;drawFilm()});
  $('#filmPlay').onclick=()=>setFilm(!filmPlaying);
  drawFilm();
  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(e.isIntersecting&&!filmStarted&&!reduced){filmStarted=true;setFilm(true);}
    });
  },{threshold:.3});
  const card=$('#filmCard');if(card)io.observe(card);
}
function setFilm(on){
  filmPlaying=on;filmLast=0;cancelAnimationFrame(filmRaf);
  if(on&&!reduced){filmRaf=requestAnimationFrame(function tick(t){
    if(!filmPlaying)return;
    if(filmLast)filmT=(filmT+(t-filmLast)/1000)%(FILM_DUR*4);
    filmLast=t;drawFilm();
    if(filmT>0.02)filmStarted=true;
    filmRaf=requestAnimationFrame(tick);
  })}
  $('#filmPlay').textContent=filmPlaying?'Ⅱ':'▶';
}


/* ============================================================
   9b. 新增数据可视化：迷你排行 / 策略卡统计 / 分布直方图 / 雷达 / 关卡 / 反转地图 / PLS条形 / 90天路线
   ============================================================ */

/* ============================================================
   试读门：未解锁仅开放 摘要 / 01 引言 / 02 设计；密码本地校验哈希
   ============================================================ */
const PW_HASH='53b041daec408324d69ffa5390857ca5b46fbae2f73dee5d6756c8ebbc0cf816';
const PW_FNV=4277437659;
const UNLOCK_KEY='yutai-ceo-unlock-v1';
const GATED_IDS=['s3','s4','s5','s6','s7','s8','s9'];
async function verifyPw(v){
  if(window.crypto&&window.crypto.subtle&&window.TextEncoder){
    try{
      const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));
      const hex=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
      return hex===PW_HASH;
    }catch{}
  }
  let h=2166136261;
  for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619)>>>0}
  return h===PW_FNV;
}
function setUnlockedUI(on,animate){
  document.body.classList.toggle('locked',!on);
  const pw=$('#paywall');
  if(pw){
    if(on){pw.classList.add('pw-out');setTimeout(()=>{pw.hidden=true;pw.classList.remove('pw-out')},animate?340:0)}
    else{pw.hidden=false;pw.classList.remove('pw-out')}
  }
  const lb=$('#lockBtn');if(lb)lb.hidden=!on;
  const pill=$('#lockPill');
  if(pill){pill.textContent=on?'已解锁 · 全文':'试读 · 未解锁';pill.classList.toggle('ok',on)}
  if(on){
    $$('#s3 .reveal,#s4 .reveal,#s5 .reveal,#s6 .reveal,#s7 .reveal,#s8 .reveal,#s9 .reveal').forEach(el=>el.classList.add('in'));
    requestAnimationFrame(()=>window.dispatchEvent(new Event('scroll')));
  }
}
function focusGate(){
  const pw=$('#paywall');if(!pw)return;
  pw.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
  const card=$('#pwCard');
  if(card){card.classList.remove('flash');void card.offsetWidth;card.classList.add('flash');setTimeout(()=>card.classList.remove('flash'),1400)}
  setTimeout(()=>{const inp=$('#pwInput');if(inp&&document.body.classList.contains('locked'))inp.focus({preventScroll:true})},reduced?0:380);
}
function initPaywall(){
  const form=$('#pwForm');if(!form)return;
  let unlocked=false;try{unlocked=localStorage.getItem(UNLOCK_KEY)===PW_HASH}catch{}
  setUnlockedUI(unlocked,false);
  const inp=$('#pwInput'),err=$('#pwErr'),btn=$('#pwBtn'),card=$('#pwCard');
  inp.addEventListener('input',()=>{if(err.textContent)err.textContent=''});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const v=inp.value.trim();
    if(!v){err.textContent='请输入访问密码';inp.focus();return}
    if(btn.disabled)return;
    btn.disabled=true;const orig=btn.innerHTML;btn.innerHTML='<span>验证中…</span>';err.textContent='';
    let ok=false;try{ok=await verifyPw(v)}catch{}
    await new Promise(r=>setTimeout(r,reduced?0:260));
    btn.disabled=false;
    if(ok){
      try{localStorage.setItem(UNLOCK_KEY,PW_HASH)}catch{}
      btn.innerHTML='<span>已解锁</span><i>✓</i>';
      setUnlockedUI(true,true);toast('已解锁完整报告 · 7 个章节与专家模式已开放');
    }else{
      btn.innerHTML=orig;err.textContent='密码不正确，请检查后重试';
      card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');
      inp.select();
    }
  });
  $('#lockBtn').onclick=()=>{
    try{localStorage.removeItem(UNLOCK_KEY)}catch{}
    setUnlockedUI(false,false);focusGate();toast('已重新锁定 · 当前为试读模式');
  };
}

function renderSparks(top){
  const tp=results[top.i],ch=results[chosen];if(!tp)return;
  const sr=$('#sparkRank');
  if(sr){
    const maxM=Math.max(1,...results.map(x=>x.mean));
    let s='';
    results.forEach((x,i)=>{const h=Math.max(1,x.mean/maxM*25);s+=`<rect x="${6+i*23}" y="${27-h}" width="16" height="${h}" rx="1.5" fill="${pColors[i]}" opacity="${i===top.i?1:.32}"/>`});
    sr.innerHTML=s;
  }
  const sd=$('#sparkDist');
  if(sd&&tp.samples){
    const d=tp.samples,q1=quant(d,.004),q9=quant(d,.996);
    let lo=Math.min(0,q1),hi=Math.max(0,q9);const pad=(hi-lo)*.05||1;lo-=pad;hi+=pad;
    const NB=36,bins=new Array(NB).fill(0);
    for(const v of d){let k=Math.floor((v-lo)/(hi-lo)*NB);k=clamp(k,0,NB-1);bins[k]++}
    const mx=Math.max(...bins)||1,bx=v=>4+(v-lo)/(hi-lo)*112;
    let t='';
    bins.forEach((c,i)=>{
      const x=4+i*112/NB,w=112/NB-.5,h=Math.max(.7,c/mx*24),mid=lo+(i+.5)/NB*(hi-lo);
      t+=`<rect x="${x.toFixed(1)}" y="${(27-h).toFixed(1)}" width="${w.toFixed(2)}" height="${h.toFixed(1)}" fill="${mid<0?'#e8817b':'#58c8e8'}" opacity=".82"/>`;
    });
    if(lo<0&&hi>0)t+=`<line x1="${bx(0)}" y1="1" x2="${bx(0)}" y2="27" stroke="#ff9d94" stroke-width=".9" stroke-dasharray="2 2"/>`;
    t+=`<line x1="${bx(tp.mean)}" y1="1" x2="${bx(tp.mean)}" y2="27" stroke="#f4ce83" stroke-width="1.3"/>`;
    sd.innerHTML=t;
  }
  const sk=$('#sparkRisk');
  if(sk){
    const X=v=>4+clamp(v,0,100)/100*112;
    sk.innerHTML=`<rect x="4" y="10" width="112" height="7" rx="3.5" fill="rgba(128,176,208,.15)"/>
      <rect x="4" y="10" width="${clamp(tp.loss,0,100)/100*112}" height="7" rx="3.5" fill="${tp.loss>cfg.risk?'#e8817b':'#6ed6b4'}"/>
      <line x1="${X(cfg.risk)}" y1="4" x2="${X(cfg.risk)}" y2="23" stroke="#f4ce83" stroke-width="1.4" stroke-dasharray="2 2"/>`;
  }
  const st=$('#sparkTail');
  if(st){
    const lo=Math.min(tp.p10,tp.tail,0),hi=Math.max(tp.p90,1),X=v=>4+(v-lo)/(hi-lo)*112;
    st.innerHTML=`<line x1="4" y1="15" x2="116" y2="15" stroke="rgba(128,176,208,.18)" stroke-width="2"/>
      <rect x="${X(tp.p10)}" y="11.5" width="${Math.max(1,X(tp.p90)-X(tp.p10))}" height="7" rx="3.5" fill="rgba(88,200,232,.28)"/>
      <line x1="${X(tp.tail)}" y1="4" x2="${X(tp.tail)}" y2="24" stroke="#e8817b" stroke-width="2.2"/>
      <line x1="${X(tp.p50)}" y1="8" x2="${X(tp.p50)}" y2="21" stroke="#f4ce83" stroke-width="1.3"/>
      <line x1="${X(0)}" y1="7" x2="${X(0)}" y2="22" stroke="#ff9d94" stroke-width="1" stroke-dasharray="2 2"/>`;
  }
}

function renderMiniRank(){
  const el=$('#miniRank');if(!el||!results.length)return;
  const max=Math.max(1,...results.map(r=>r.mean));
  el.innerHTML=`<div class="mr-title">五策略平均 NPV（万元）</div>`+results.map(r=>{
    const w=clamp(r.mean/max*100,0,100);
    return `<button class="mr-row${r.i===chosen?' on':''}" data-mr="${r.i}" title="${policies[r.i].n} 平均 ${fmt(r.mean)} 万元">
      <span class="mr-n" style="color:${pColors[r.i]}">${policies[r.i].n}</span>
      <span class="mr-track"><i style="width:${w}%;background:${pColors[r.i]}"></i></span>
      <b>${fmt(r.mean,0)}</b></button>`;
  }).join('');
  $$('#miniRank .mr-row').forEach(b=>b.onclick=()=>pick(+b.dataset.mr));
}
function updatePolicyStats(){
  if(!results.length)return;
  const max=Math.max(1,...results.map(r=>r.mean));
  results.forEach(r=>{
    const em=$('#pm_mean'+r.i);if(!em)return;
    em.textContent=fmt(r.mean,1);em.style.color=tone(r.mean);
    const el=$('#pm_loss'+r.i);el.textContent=fmt(r.loss,1)+'%';el.style.color=r.loss>cfg.risk?'var(--red)':'var(--ink)';
    const bm=$('#pm_barm'+r.i);if(bm)bm.style.width=clamp(r.mean/max*100,0,100)+'%';
    const bl=$('#pm_barl'+r.i);if(bl)bl.style.width=clamp(r.loss,0,100)+'%';
  });
}
function renderHist(){
  const tabs=$('#histTabs');
  if(tabs){
    tabs.innerHTML=policies.map((p,i)=>`<button class="seg${i===chosen?' on':''}" data-hist="${i}" role="tab" aria-selected="${i===chosen}">${p.n}</button>`).join('');
    tabs.querySelectorAll('.seg').forEach(b=>b.onclick=()=>pick(+b.dataset.hist));
  }
  const r=results[chosen];if(!r||!r.samples)return;
  const d=r.samples,W=1040,H=330,L=56,R=22,T=40,B=44;
  const q1=quant(d,.004),q9=quant(d,.996);
  let lo=Math.min(0,q1),hi=Math.max(0,q9);const pad=(hi-lo)*.04||1;lo-=pad;hi+=pad;
  const NB=44,bins=new Array(NB).fill(0);
  for(const v of d){let k=Math.floor((v-lo)/(hi-lo)*NB);k=clamp(k,0,NB-1);bins[k]++}
  const mx=Math.max(...bins)||1;
  const X=v=>L+(v-lo)/(hi-lo)*(W-L-R);
  const Y=c=>T+(1-c/mx)*(H-T-B);
  const bw=(W-L-R)/NB;
  let bi=0;bins.forEach((c,i)=>{if(c>bins[bi])bi=i});
  let s='';
  s+=`<rect x="${X(lo)}" y="${T}" width="${Math.max(1,X(0)-X(lo))}" height="${H-T-B}" fill="rgba(232,129,123,.055)"/>`;
  s+=`<rect x="${X(0)}" y="${T}" width="${Math.max(1,X(hi)-X(0))}" height="${H-T-B}" fill="rgba(110,214,180,.05)"/>`;
  [0,.25,.5,.75,1].forEach(k=>{const y=Y(mx*k);s+=`<path d="M${L} ${y}H${W-R}" class="sgrid"/><text x="${L-7}" y="${y+4}" text-anchor="end" class="svel">${fmt(mx*k,0)}</text>`});
  bins.forEach((c,i)=>{
    const x=L+i*bw,y=Y(c),h=Math.max(0,Y(0)-y),mid=lo+(i+.5)/NB*(hi-lo);
    const col=mid<0?'#e8817b':'#58c8e8';
    s+=`<rect class="hbar" style="animation-delay:${Math.min(i*6,240)}ms" x="${x+.8}" y="${y}" width="${Math.max(1,bw-1.6)}" height="${h}" rx="2" fill="${col}" fill-opacity="${mid<0?.72:.78}"/>`;
  });
  s+=`<path d="M${X(0)} ${T}V${H-B}" stroke="#ff9d94" stroke-width="1.6" stroke-dasharray="5 4"/>`;
  [[r.p10,'P10'],[r.p50,'P50'],[r.p90,'P90']].forEach(([val,lab])=>{
    const x=X(val);
    s+=`<path d="M${x} ${T+2}V${H-B}" stroke="#9fc0d4" stroke-width="1.1" stroke-dasharray="3 4" opacity=".8"/>
        <text x="${x}" y="${T-12}" text-anchor="middle" font-size="11" fill="#c3d6e4" font-weight="700">${lab} ${fmt(val,0)}</text>`;
  });
  s+=`<path d="M${X(r.mean)} ${T+4}V${H-B}" stroke="#f4ce83" stroke-width="2.2"/>
      <text x="${X(r.mean)+7}" y="${T+31}" text-anchor="start" font-size="11.5" fill="#ffe6b0" font-weight="800" paint-order="stroke" stroke="#071521" stroke-width="3">平均 ${fmt(r.mean,1)} 万</text>`;
  if(policies[chosen].order.length&&r.stop>1){
    const sx=X(lo+(bi+.5)/NB*(hi-lo));
    s+=`<text x="${sx+14}" y="${T+52}" text-anchor="start" font-size="11" fill="#ffb3ad" font-weight="700" paint-order="stroke" stroke="#071521" stroke-width="3">← 止损封顶 ≈ ${fmt(r.tail,0)} 万</text>`;
  }
  s+=`<text x="${X(0)}" y="${H-B+18}" text-anchor="middle" font-size="11" fill="#ff9d94" font-weight="700">0 盈亏线</text>`;
  axisTicks(lo,hi,5).forEach(v=>{if(Math.abs(v)<(hi-lo)*.06)return;s+=`<text x="${X(v)}" y="${H-B+18}" text-anchor="middle" class="svel">${nicePrice(v)}</text>`});
  s+=`<text x="${W-R}" y="${H-8}" text-anchor="end" class="slab">三年增量净现值（万元）→</text>`;
  s+=`<text x="${L+4}" y="${T+16}" font-size="11" fill="#e8817b" font-weight="700">亏损区 ${fmt(r.loss,1)}%</text>`;
  s+=`<text x="${X(0)+10}" y="${T+16}" font-size="11" fill="#58c8e8" font-weight="700">盈利区 ${fmt(100-r.loss,1)}%</text>`;
  $('#histSvg').innerHTML=s;
  const tg=$('#histTag');if(tg)tg.textContent=`当前：${policies[chosen].n} · 平均 ${fmt(r.mean,1)} 万 · 亏损 ${fmt(r.loss,1)}%`;
}
const RADAR_AXES=[['mean','平均 NPV',1],['p50','中位数 P50',1],['p90','P90 上限',1],['loss','低亏损',0],['tail','抗尾部',1],['regret','低后悔',0]];
function renderRadar(){
  const svg=$('#radarSvg');if(!svg||!results.length)return;
  const W=620,H=400,cx=310,cy=198,R=128;
  const raw=RADAR_AXES.map(a=>results.map(r=>r[a[0]]));
  const N=results.map((r,i)=>RADAR_AXES.map((a,j)=>{
    const vals=raw[j],mn=Math.min(...vals),mx=Math.max(...vals),span=mx-mn||1,v=r[a[0]];
    return clamp(a[2]?(v-mn)/span:(mx-v)/span,0,1);
  }));
  const ang=j=>(-90+j*60)*Math.PI/180;
  const P=(v,j,k=1)=>[cx+Math.cos(ang(j))*R*v*k,cy+Math.sin(ang(j))*R*v*k];
  let s='';
  [0.25,0.5,0.75,1].forEach(k=>{
    const pts=RADAR_AXES.map((_,j)=>P(1,j,k).map(x=>x.toFixed(1)).join(',')).join(' ');
    s+=`<polygon points="${pts}" fill="none" stroke="rgba(128,176,208,${k===1?.28:.14})" stroke-width="${k===1?1.2:1}"/>`;
  });
  RADAR_AXES.forEach((a,j)=>{
    const [x,y]=P(1,j,1);
    s+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(128,176,208,.16)"/>
        <text x="${x+Math.cos(ang(j))*18}" y="${y+Math.sin(ang(j))*18+4}" text-anchor="${Math.abs(Math.cos(ang(j)))<.2?'middle':(Math.cos(ang(j))>0?'start':'end')}" font-size="11.5" fill="#b9cfdf" font-weight="${j===0||j===3?'800':'600'}">${a[1]}</text>`;
  });
  const order=results.map((_,i)=>i).sort((a,b)=>((a===chosen)?1:0)-((b===chosen)?1:0));
  order.forEach(i=>{
    const on=i===chosen;
    const pts=N[i].map((v,j)=>P(v,j,1).map(x=>x.toFixed(1)).join(',')).join(' ');
    s+=`<polygon class="dot-hit" data-rd="${i}" points="${pts}" fill="${pColors[i]}" fill-opacity="${on?.13:.035}" stroke="${pColors[i]}" stroke-width="${on?2.8:1.3}" stroke-opacity="${on?1:.55}" stroke-linejoin="round"><title>${policies[i].n}</title></polygon>`;
    if(on)N[i].forEach((v,j)=>{const [x,y]=P(v,j,1);s+=`<circle cx="${x}" cy="${y}" r="3.4" fill="${pColors[i]}" stroke="#071521" stroke-width="1"/>`});
  });
  svg.innerHTML=s;
  svg.querySelectorAll('[data-rd]').forEach(p=>p.addEventListener('click',()=>pick(+p.dataset.rd)));
  const lg=$('#radarLegend');
  if(lg){
    lg.innerHTML=policies.map((p,i)=>`<button class="rl-chip${i===chosen?' on':''}" data-rl="${i}"><em style="background:${pColors[i]}"></em>${p.n}<b>${fmt(results[i].mean,0)}</b></button>`).join('');
    lg.querySelectorAll('.rl-chip').forEach(b=>b.onclick=()=>pick(+b.dataset.rl));
  }
}
function renderGateStack(){
  const svg=$('#gateStackSvg');if(!svg||!results.length)return;
  const W=620,H=320,L=134,R=16,T=42,rowH=48;
  const cols=['#6bc7ea','#f4ce83','#6ed6b4'],gnames=['A 入口验证','B 产品验证','C 标准验证'];
  let s='';
  gnames.forEach((g,k)=>{const x=150+k*118;s+=`<rect x="${x}" y="12" width="10" height="10" rx="2" fill="${cols[k]}"/><text x="${x+15}" y="21" font-size="11" fill="#a9c3d5">${g}</text>`});
  const X=v=>L+v/100*(W-L-R);
  [0,25,50,75,100].forEach(v=>{s+=`<path d="M${X(v)} ${T-4}V${T+5*rowH-10}" class="sgrid"/><text x="${X(v)}" y="${T+5*rowH+8}" text-anchor="middle" class="svel">${v}%</text>`});
  results.forEach((r,ri)=>{
    const y=T+ri*rowH,on=ri===chosen;
    s+=`<text x="${L-10}" y="${y+22}" text-anchor="end" font-size="12" font-weight="${on?800:600}" fill="${on?'#f4ce83':pColors[ri]}">${policies[ri].n}</text>`;
    r.gates.forEach((v,k)=>{
      const yy=y+5+k*11;
      s+=`<rect x="${L}" y="${yy}" width="${W-L-R}" height="8" rx="3" fill="rgba(128,176,208,.08)"/>
          <rect class="hbar" style="animation-delay:${k*45}ms" x="${L}" y="${yy}" width="${Math.max(1,X(v)-L)}" height="8" rx="3" fill="${cols[k]}" fill-opacity="${on?1:.55}"/>
          ${v>=0.5?`<text x="${Math.min(X(v)+6,W-R-36)}" y="${yy+7.6}" font-size="9.5" fill="${on?'#eaf3f9':'#9db4c6'}">${fmt(v,0)}%</text>`:''}`;
    });
  });
  svg.innerHTML=s;
}
function flipVals(w0,w3){
  const tmp=w.slice();tmp[0]=w0;tmp[3]=w3;
  const sum=tmp.reduce((s,x)=>s+x,0)||1;
  const vals=[0,1,2].map(i=>scores[i].reduce((s,x,j)=>s+x*tmp[j]/sum,0));
  let best=0;vals.forEach((v,i)=>{if(v>vals[best]+1e-9)best=i});
  return {best,vals};
}
function renderFlipMap(){
  const svg=$('#flipSvg');if(!svg)return;
  const W=380,H=330,L=48,T=14,G=238,step=G/12;
  const names=['A 生态','B 场景','C 标准'],cols=['#6bc7ea','#f4ce83','#6ed6b4'];
  const hiX=Math.max(10,w[3]*2),hiY=Math.max(10,w[0]*2);
  const counts=[0,0,0];
  let cells='';
  for(let iy=0;iy<13;iy++)for(let ix=0;ix<13;ix++){
    const w0=hiY-iy*hiY/12,w3=ix*hiX/12,{best}=flipVals(w0,w3);counts[best]++;
    cells+=`<rect class="flip-cell" data-w0="${w0.toFixed(1)}" data-w3="${w3.toFixed(1)}" x="${(L+ix*step).toFixed(1)}" y="${(T+iy*step).toFixed(1)}" width="${(step+.4).toFixed(1)}" height="${(step+.4).toFixed(1)}" fill="${cols[best]}" fill-opacity=".74"><title>商业兑现 ${Math.round(w0)} × 短期可行 ${Math.round(w3)} → ${names[best]} 第一</title></rect>`;
  }
  let s=cells;
  s+=`<rect x="${L}" y="${T}" width="${G+step}" height="${G+step}" fill="none" stroke="rgba(128,176,208,.35)"/>`;
  const mx=L+clamp(w[3],0,hiX)/hiX*G,my=T+(1-clamp(w[0],0,hiY)/hiY)*G;
  s+=`<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="6.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="2.2" fill="#fff"/>`;
  s+=`<text x="${L+G/2}" y="${H-10}" text-anchor="middle" font-size="11" fill="#a9c3d5">短期可行权重 0 → ${Math.round(hiX)}</text>`;
  s+=`<text transform="translate(13 ${T+G/2}) rotate(-90)" text-anchor="middle" font-size="11" fill="#a9c3d5">商业兑现权重 0 → ${Math.round(hiY)}</text>`;
  [0,1,2,3].forEach(k=>{
    const vx=hiX*k/3,vy=hiY*k/3;
    s+=`<text x="${L+vx/hiX*G}" y="${T+G+step+15}" text-anchor="middle" font-size="10" fill="#7f98ac">${Math.round(vx)}</text>`;
    s+=`<text x="${L-7}" y="${T+(1-vy/hiY)*G+step/2+3.5}" text-anchor="end" font-size="10" fill="#7f98ac">${Math.round(vy)}</text>`;
  });
  svg.innerHTML=s;
  svg.querySelectorAll('.flip-cell').forEach(c=>c.addEventListener('click',()=>{
    w[0]=+c.dataset.w0;w[3]=+c.dataset.w3;
    [0,3].forEach(k=>{const el=$('#w'+k);if(el){el.value=w[k];paintRange(el)}});
    refreshScore();
  }));
  const lg=$('#flipLegend');
  if(lg)lg.innerHTML=names.map((n,i)=>`<span><em style="background:${cols[i]}"></em>${n} 第一 · ${fmt(counts[i]/169*100,0)}%</span>`).join('');
  const cur=flipVals(w[0],w[3]);
  const fn=$('#flipNote');
  if(fn)fn.innerHTML=`当前权重下：<b style="color:${cols[cur.best]}">${names[cur.best]}</b> 排第一（商业兑现 ${w[0]} × 短期可行 ${w[3]}）。右下角天蓝楔形＝只要您极看重「短期可行」且轻视「商业兑现」，A 生态入口就会反超 B。`;
}
function renderPlsBars(paths){
  const svg=$('#plsBars');if(!svg)return;
  const tag=$('#plsBarsTag');
  if(!paths||!paths.length){
    svg.innerHTML=`<text x="370" y="164" text-anchor="middle" fill="#6a8094" font-size="13">等待样本：导入 CSV 或点「运行合成数据验证」后，显示 7 条路径的系数与 95% 区间</text>`;
    if(tag)tag.textContent='等待样本';
    return;
  }
  const W=740,H=320,L=94,R=182,T=26,rowH=36;
  const lo=Math.min(0,...paths.map(p=>p.ci[0])),hi=Math.max(0,...paths.map(p=>p.ci[1]));
  const span=(hi-lo)||1,X=v=>L+(v-lo)/span*(W-L-R),zero=X(0);
  let s=`<path d="M${zero} ${T-10}V${T+paths.length*rowH-2}" stroke="rgba(128,176,208,.45)" stroke-dasharray="3 4"/>`;
  paths.forEach((p,i)=>{
    const yy=T+i*rowH+12,col=p.beta<0?'#e8817b':'#6bc7ea';
    const x1=X(p.ci[0]),x2=X(p.ci[1]),xb=X(p.beta);
    s+=`<text x="${L-10}" y="${yy+4}" text-anchor="end" font-size="12" fill="#d2e0ec">${blocks[p.from]} → ${blocks[p.to]}</text>
        <line x1="${x1}" y1="${yy}" x2="${x2}" y2="${yy}" stroke="${col}" stroke-width="1.6" opacity=".65"/>
        <line x1="${x1}" y1="${yy-5}" x2="${x1}" y2="${yy+5}" stroke="${col}" stroke-width="1.6" opacity=".85"/>
        <line x1="${x2}" y1="${yy-5}" x2="${x2}" y2="${yy+5}" stroke="${col}" stroke-width="1.6" opacity=".85"/>
        <rect class="hbar" style="animation-delay:${i*35}ms" x="${Math.min(zero,xb)}" y="${yy-6}" width="${Math.max(2,Math.abs(xb-zero))}" height="12" rx="3" fill="${col}" fill-opacity=".82"/>
        <text x="${Math.max(x2,xb)+8}" y="${yy+4}" font-size="11" fill="#f0dcb0" font-weight="700">${p.beta.toFixed(3)} [${p.ci[0].toFixed(2)}, ${p.ci[1].toFixed(2)}]</text>`;
  });
  axisTicks(lo,hi,5).forEach(v=>{s+=`<text x="${X(v)}" y="${T+paths.length*rowH+18}" text-anchor="middle" class="svel">${v.toFixed(2)}</text>`});
  s+=`<text x="${zero}" y="${H-8}" text-anchor="middle" font-size="10.5" fill="#8aa0b4">标准化 β（0 = 无关联）</text>`;
  svg.innerHTML=s;
  if(tag)tag.textContent=`${plsLast?plsLast.kind:''} · β 与 95% CI`;
}
const roadPhases=[
 {d:'D0–30',t:'信息与方案验证',g:'G1',note:'客户接口需求 · 数据可取得',budget:'A 20 万 + B 启动'},
 {d:'D31–60',t:'客户付费试点',g:'G2',note:'原型验收 · 书面试点意向',budget:'B 主投入 55 万'},
 {d:'D61–90',t:'评估与路径裁决',g:'G3',note:'付费证据 · 经济性判断',budget:'C 15 万 · 预留 10 万'}
];
function renderRoad(){
  const svg=$('#roadSvg');if(!svg)return;
  const stColor={todo:'#6a8094',doing:'#f4ce83',pass:'#6ed6b4',fail:'#e8817b'};
  let s=`<defs><marker id="roadArr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#3c5d75"/></marker></defs>`;
  const xs=[64,394,724],cw=246;
  s+=`<path d="M64 174H972" stroke="#2c4a61" stroke-width="3"/>`;
  if(!reduced)s+=`<circle r="5" fill="#f4ce83"><animateMotion dur="7s" repeatCount="indefinite" path="M64 174 H972"/></circle><circle r="9" fill="#f4ce83" opacity=".18"><animateMotion dur="7s" repeatCount="indefinite" path="M64 174 H972"/></circle>`;
  roadPhases.forEach((p,i)=>{
    const x=xs[i],st=gStates.includes(gateState[p.g])?gateState[p.g]:'todo',col=stColor[st];
    s+=`<rect x="${x}" y="22" width="${cw}" height="108" rx="12" fill="rgba(13,32,50,.92)" stroke="${col}" stroke-width="${st==='todo'?1:1.7}" stroke-opacity="${st==='todo'?.5:1}"/>
        <text x="${x+16}" y="48" font-size="12" fill="#8fb3c8" letter-spacing="1">${p.d}</text>
        <text x="${x+16}" y="74" font-size="18" font-weight="800" fill="#eef5fb">${p.t}</text>
        <text x="${x+16}" y="98" font-size="11.5" fill="#9db4c6">${p.note}</text>
        <text x="${x+16}" y="118" font-size="11" fill="${col}">${p.g} · ${gLabels[gStates.indexOf(st)]} · ${p.budget}</text>
        <circle cx="${x+16}" cy="174" r="13" fill="${st==='todo'?'#12283a':col}" stroke="${col}" stroke-width="2"/>
        <text x="${x+16}" y="178" text-anchor="middle" font-size="10.5" font-weight="800" fill="${st==='todo'?col:'#07131f'}">${p.g}</text>`;
    if(i<2)s+=`<path d="M${x+cw+14} 76H${xs[i+1]-12}" stroke="#3c5d75" stroke-width="1.5" marker-end="url(#roadArr)"/>`;
  });
  s+=`<circle cx="972" cy="174" r="7" fill="${(gateState.G3==='pass')?'#6ed6b4':'#f4ce83'}"/><text x="972" y="200" text-anchor="middle" font-size="11" fill="#c7d8e5">过 G3 才扩大投入</text>`;
  s+=`<text x="64" y="218" font-size="10.5" fill="#6a8094">钱跟着门走：门未开，下一笔不拨。</text>`;
  svg.innerHTML=s;
}

/* ---- 导出 / 重置 ---- */
function exportJson(){
  const rt=results.map(r=>({policy:policies[r.i].n,desc:policies[r.i].d,mean:r.mean,p10:r.p10,p50:r.p50,p90:r.p90,loss:r.loss,tail:r.tail,regret:r.regret,stop:r.stop,spend:r.spend,fan:r.fan}));
  download('yutai-quant-paper-assumptions.json',{
    schema:'yutai-qdp-v3',status:'assumption-only-not-empirical',seed:20261216,draws:10000,
    generatedAt:new Date().toISOString(),cfg,allocation:norm(alloc),policies:policies.map(p=>({name:p.n,desc:p.d,order:p.order,parallel:!!p.parallel})),
    results:rt,stressMatrix:stresses.map(row=>row.map(x=>({mean:x.mean,loss:x.loss,p50:x.p50}))),
    sensitivity:sens,weights:{criteria:crit,raw:w,normalized:normW(),scores},gates:gateState
  });
}
function resetAll(){
  cfg={...initCfg};alloc=[20,55,15,10];chosen=1;scenario=0;w=[...w0];scores=s0.map(x=>[...x]);lastScan=null;
  syncParamUI();renderScenarioBtns();syncAllocUI();syncPolicyCards();
  crit.forEach((c,i)=>{const el=$('#w'+i);if(el){el.value=w[i];paintRange(el)}});
  const st=$('#scoreTable');if(st)st.querySelectorAll('input').forEach(inp=>{inp.value=scores[+inp.dataset.i][+inp.dataset.j]});
  refreshScore();clearScan(true);
  $('#scanNote').textContent='未扫描';$('#scanOut').innerHTML=`<div class="scan-item"><b>—</b><span>成交率临界值</span></div><div class="scan-item"><b>—</b><span>竞争冲击临界值</span></div><div class="scan-item"><b>—</b><span>预算临界值</span></div>`;
  timer=setTimeout(recompute,10);toast('已恢复全部默认值');
}

/* ============================================================
   10. 汇总渲染 & 启动
   ============================================================ */
function renderAll(){
  const ce=$('#conclText');
  if(ce){
    const tp=topEligible();
    ce.textContent=tp.i===4
      ?`假设条件下，最优解是「先保留期权」：没有探索策略能在亏损上限 ${fmt(cfg.risk,0)}% 内跑赢暂缓。`
      :`假设条件下，最优解不是「三选一」，而是有顺序的组合：${policies[tp.i].n}（${policies[tp.i].d}），平均 NPV ${fmt(tp.mean)} 万、亏损概率 ${fmt(tp.loss)}%、最差 10% ${fmt(tp.tail)} 万。先证明，再加码。`;
  }
  renderHero();
  syncPolicyCards();
  renderTable();
  renderVerdict();
  renderFrontier();
  renderFan();
  renderHeat();
  renderTornado();
  updatePolicyStats();
  renderMiniRank();
  renderHist();
  renderRadar();
  renderGateStack();
}
function init(){
  buildNav();
  initPaywall();
  initModes();
  initHeroCanvas();
  buildKpis();
  buildPolicies();
  renderScenarioBtns();
  buildParams();
  buildAlloc();
  buildScoreUI();
  buildSem();
  buildPLS();
  buildSNA();
  buildClaims();
  renderGates();
  initFilm();
  $('#jumpResult').onclick=()=>{if(document.body.classList.contains('locked')){focusGate();return}document.getElementById('s4').scrollIntoView({behavior:reduced?'auto':'smooth'})};
  $('#jumpMethod').onclick=()=>{if(document.body.classList.contains('locked')){focusGate();return}document.getElementById('s3').scrollIntoView({behavior:reduced?'auto':'smooth'})};
  $('#scanBtn').onclick=scanThresholds;
  $('#exportJson').onclick=exportJson;
  $('#resetAll').onclick=resetAll;
  $('#allocReset').onclick=()=>{alloc=[20,55,15,10];syncAllocUI();clearScan(true);schedule();toast('已恢复初始预算配置 20 / 55 / 15 / 10')};
  recompute();
  const wide=['histSvg','frontierSvg','fanSvg','radarSvg','gateStackSvg','heatSvg','tornadoSvg','semSvg','plsSvg','plsBars','netSvg','roadSvg'];
  wide.forEach(id=>{const el=document.getElementById(id);if(el&&el.parentElement&&el.parentElement.classList.contains('fig-body')){const h=document.createElement('div');h.className='swipe-hint';h.textContent='← 左右滑动看图 →';el.parentElement.after(h)}});
}
window.__YUTAI_QDP__={run,one,pls,synthPLS,get results(){return results},get cfg(){return cfg},get alloc(){return alloc}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();