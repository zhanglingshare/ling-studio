const R={bl:{name:'博罗',repo:'boluo-simulator',title:'1600亿不是自然延续的结果。',lead:'原模型将“现状延续”和“规划兑现”分别参数化。先看增量缺口究竟来自哪条路径。',judge:'规划兑现路径是由目标反推的情景，不能把越线频率解释为现实达标概率。',counter:'投资重新加速、项目如期达产、服务业形成新增价值，都可能改变当前延续情景。',gate:'核实实际投资、达产进度和增加值口径后，才调整贡献分布。',upgrade:'把五条路径的目标反推量拆成可观察的必要条件，允许用户检查每个条件的实际进度。',topic:'一座县城的增长目标，为什么不等于它的自然增长趋势？',hyp:[['投资兑现','项目建设与达产是增量缺口的主要来源。','新投产进度改善先于工业增加值改善。','产出改善主要由存量产能利用率驱动。','项目级投资、投产日期、产能及利用率'],['价值留存','三产与本地增加值不足限制增长兑现。','控制工业产出后，服务与本地采购较强地区留存更高。','控制行业与规模后留存差异消失。','企业增加值、本地采购、就业与消费流向'],['产业网络','跨区域配套形成互补，放大项目贡献。','新连接先于订单与新增价值增长。','新增关系未形成真实交易或相互替代。','企业订单、配套关系、交易与迁移记录']]},
hc:{name:'惠城',repo:'huicheng-simulator',title:'项目落地，不能直接当成真实产出。',lead:'原风洞以高新区产业产值为基线，不是惠城区GDP；1500亿是外延参考线。',judge:'新投产贡献在原内核中直接以分布采样。它与现实项目阶段的联系需要明确建模。',counter:'存量企业扩能可以抵消延期；项目投产后也可能低产能利用。',gate:'依据开工、投产、达产、实际产出及增加值证据校准，而不是把签约金额直接写入模型。',upgrade:'从路径级均值升级到项目阶段与达产曲线，保留旧模型作对照。',topic:'为什么重大项目签约以后，一座城市仍然可能增长缓慢？',hyp:[['项目阶段','投产时间和爬坡速度是短期产出的重要约束。','产出增长随投产与达产节点滞后出现。','增量主要来自存量扩能，新增项目影响有限。','项目开工投产日期、达产率、产值'],['功能承载','城市服务与人才供给限制项目有效产能。','相似项目在配套较强地点达产更快。','差异完全可由行业、设备和管理解释。','项目配套、通勤、招聘、设备利用率'],['外部连接','区域协作可提高订单、技术与服务供给。','有效供货及协作连接先于增量。','新增连接只停留在协议。','真实供货、合同、研发与采购数据']]},
zk:{name:'仲恺',repo:'zhongkai-simulator',title:'链主景气，不等于产业生态健康。',lead:'原模型包含产业主体、关系及状态演化，适合研究冲击传导与条件组合。',judge:'景气、协同、存续比例是模型状态，不是统计GDP或实际企业存亡。',counter:'多元客户、资金储备和长期订单可能缓冲链主冲击。',gate:'取得主体进退、订单、账期与真实配套关系，检验模型假设。',upgrade:'展示冲击沿具体关系的传导，区分证据边与模拟边；所有存续值显示比例。',topic:'产业链最强的企业，为什么不一定是产业生态最脆弱的环节？',hyp:[['链主传导','链主订单变化通过供货与配套传导至小企业。','冲击沿直接供应关系更早出现。','多元客户使直接配套企业不受影响。','订单、客户集中度、企业进退'],['服务缓冲','生产性服务、融资与物流配套增强抗冲击能力。','相似订单冲击下配套较强主体更稳定。','缓冲主要来自规模和现金储备。','服务可达性、融资成本、现金流'],['外部依赖','客户与供应链集中使外部冲击放大。','集中度高的主体在相似外部冲击下波动更大。','长期合约或替代市场抵消集中风险。','客户和供应商集中度、订单与合同']]}}
const tasks=[{id:'BL01',r:'bl',t:'把规划缺口变成可核实的条件',ev:'两组参数分别表示目标反推的规划兑现和现状延续。',fix:'将路径增量拆成项目、产能、增加值与服务留存等条件。逐项关联证据。',accept:'每个条件有来源、口径及时间；两套基准同种子复算；不把反推称为预测。',from:'目标反推',to:'条件分解'},{id:'BL02',r:'bl',t:'关系底座补全逐边证据',ev:'仓库关系图36个节点、45条边；sources 清单为空，边未标注证据等级。',fix:'逐边补原始URL、有效期、证据级别；缺证据边保留待核标签。',accept:'每条用于决策的边可追溯；删除或降级无法核验的边。',from:'关系记录',to:'可追溯证据'},{id:'HC01',r:'hc',t:'区分产业产值和区GDP',ev:'2025 年基线为高新区产业产值 632.7 亿元，1500 亿元是外延参考线。',fix:'所有图、导出与页面明确口径。若增加GDP研究，建立独立增加值模型。',accept:'无法将产值1500误读为区GDP；旧模型结果保持一致。',from:'产值风洞',to:'独立增加值研究'},{id:'HC02',r:'hc',t:'项目阶段驱动贡献',ev:'原模型按贡献均值与波动抽样，未逐个跟踪项目建设阶段。',fix:'加入项目里程碑、延期与达产曲线，支持项目时间轴。',accept:'延期改变相应年度贡献；无证据不计为已达产；旧模型可回退。',from:'固定路径分布',to:'阶段与达产曲线'},{id:'ZK01',r:'zk',t:'修正存续单位与冲击传导解释',ev:'原模型输出存续比例。05 页现已按百分比显示，仍需核查模拟关系的来源。',fix:'存续值显示百分比；网络区分模拟边与现实证据；跟踪状态变化。',accept:'所有百分比标签正确，100%表示全体存续；点开主体能检查模拟状态及边类型。',from:'比例误作个数',to:'存续率与关系解释'},{id:'ZK02',r:'zk',t:'补齐统一事件证据接口',ev:'05现有证据快照没有仲恺同格式变化记录。',fix:'采集官方与企业原始资料，建立日期、阶段、主体、证据和不确定性字段。',accept:'事件可追溯，缺失明确标记，不将无数据误作无变化。',from:'缺失的记录',to:'有版本的事件流'}];

const $=id=>document.getElementById(id),E=RegionEvidence,paint=riverScene($('art')),regions=['hc','zk','bl'];
const spec={
 hc:{label:'2030　惠城高新区 · 产业产值',q:'还能越过 1500 亿吗？',x:'新投产项目贡献',y:'服务业带动贡献',sets:[['基准',100,100],['投产少三成',70,100],['服务补位',70,150]],hint:'100% 对应原模型的贡献均值。只改均值，保持原有波动。'},
 zk:{label:'第 20 步　仲恺 · 产业主体',q:'有多少主体能留下来？',x:'投资强度',y:'服务配套强度',sets:[['基准',35,30],['投资放缓',20,30],['配套补位',20,65]],hint:'两个滑杆都代表模型强度。景气以 0–100 点表示。'},
 bl:{label:'2030　博罗县 · 地区生产总值',q:'离 1600 亿还有多远？',x:'电子信息与新能源贡献',y:'三产与文旅贡献',sets:[['现状延续',100,100,'trend'],['规划兑现',100,100,'plan'],['兑现打折',70,100,'plan']],hint:'规划兑现由目标反推。100% 指所选情景的原始贡献均值。'}
};
let city='hc',view='scene',hyp=0;
const fmt=x=>x.toFixed(1),signed=x=>(x>=.05?'+':'')+fmt(x),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const active=(id,field,value)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[field]===String(value))));
const preset=(k,i)=>{let [,x,y,mode]=spec[k].sets[i];return {x,y,...(mode?{mode}:{})}};
const states=Object.fromEntries(regions.map(k=>[k,preset(k,k==='bl'?0:1)]));
const results={},pending={},timers={},errors={};
let nextId=0,worker,local;
function loadScript(file){return new Promise((resolve,reject)=>{let s=document.createElement('script');s.src=file;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
function fallback(){
 if(local)return;worker?.terminate();worker=null;
 local=loadScript('kernels.js?v=2').then(()=>loadScript('pressure.js?v=3'));
 for(let k of regions)if(pending[k])submit(k)
}
try{worker=new Worker('pressure.js?v=3');worker.onmessage=e=>receive(e.data);worker.onerror=fallback}catch{fallback()}
function submit(k){
 let d={region:k,params:{...states[k]},id:pending[k]};
 if(worker)worker.postMessage(d);
 else local.then(()=>{if(pending[k]===d.id)receive({id:d.id,result:calculate(d)})}).catch(()=>receive({id:d.id,error:'模型未载入'}))
}
function receive({id,result,error}){
 let k=regions.find(key=>pending[key]===id);if(!k)return;delete pending[k];
 if(!result){errors[k]=true;delete results[k]}else results[k]=result;
 if(view==='scene'&&k===city)show();
 if(view==='joint')jointResult(k);
 saves()
}
function run(k,wait=0){
 if(!pending[k]&&results[k]&&JSON.stringify(results[k].params)===JSON.stringify(states[k])){if(view==='scene'&&city===k)show();if(view==='joint')jointResult(k);return}
 delete errors[k];pending[k]=++nextId;clearTimeout(timers[k]);timers[k]=setTimeout(()=>submit(k),wait);
 if(view==='scene'&&city===k){$('threshold').hidden=true;$('pending').textContent='复算中…';$('live').style.opacity='.54';if(results[k]?.region!==k||!$('plot').innerHTML){$('gap').textContent='···';$('detail').textContent='正在运行模型';$('unit').textContent='';$('stats').innerHTML=$('plot').innerHTML=$('readout').innerHTML=''}}
 if(view==='joint')jointResult(k);saves()
}
function saves(){let keys=view==='joint'?regions:[city];document.querySelectorAll('.save').forEach(b=>b.disabled=keys.some(k=>pending[k]||!results[k]))}
function controls(k){
 const lo=k==='zk'?0:40,hi=k==='zk'?100:160,p=states[k];
 return ['x','y'].map(j=>`<label class="control"><span class="row"><span>${spec[k][j]}</span><b>${p[j]}%</b></span><input type="range" data-city="${k}" data-field="${j}" min="${lo}" max="${hi}" value="${p[j]}" aria-label="${R[k].name+spec[k][j]}" style="--pct:${100*(p[j]-lo)/(hi-lo)}%"></label>`).join('')
}
function sync(){
 const p=states[city];
 const flag=city==='hc'?'新投产贡献 '+p.x+'%':city==='zk'?'投资强度 '+p.x+'%':p.mode==='trend'?'现状延续':'规划兑现';
 $('metric').textContent=spec[city].label+'　/　'+flag;
 active('sets','preset',spec[city].sets.findIndex((_,i)=>JSON.stringify(preset(city,i))===JSON.stringify(p)));
 $('hint').textContent=(city==='bl'?(p.mode==='plan'?'规划兑现 · ':'现状延续 · '):'')+spec[city].hint
}
document.addEventListener('input',e=>{
 const b=e.target,k=b.dataset.city,j=b.dataset.field;if(!k||!j)return;
 states[k][j]=+b.value;b.style.setProperty('--pct',100*(b.value-b.min)/(b.max-b.min)+'%');b.closest('label').querySelector('b').textContent=b.value+'%';
 if(view==='scene')sync();else active('allsets','j','custom');run(k,160)
});
function scene(){
 const s=spec[city];paint(city);active('cities','k',city);
 $('metric').textContent=s.label;$('question').textContent=s.q;
 $('sets').innerHTML=s.sets.map(([label],i)=>`<button data-preset="${i}">${label}</button>`).join('');
 $('adjust').innerHTML=controls(city);sync();
 $('plot').innerHTML='';run(city)
}
function hist(d){
 let {ref:a,test:b,target,lo,hi}=d,plot=$('plot'),w=Math.max(260,plot.clientWidth),h=plot.clientHeight||150;
 let peak=Math.max(...a.bins,...b.bins),step=w/b.bins.length,base=h-26,y=v=>base-v/peak*(base-36),x=v=>(v-lo)*w/(hi-lo),pin=x(b.p50),limit=x(target);
 const text=(u,v,t,c,anchor='middle')=>`<text x="${u}" y="${v}" font-size="12" fill="${c}" text-anchor="${anchor}">${t}</text>`;
 const tick=(v,t,anchor)=>text(x(v),h-6,t,'#9db6bf',anchor);
 const line=(u,v,end,c,dash='')=>`<path d="M${u} ${v}V${end}" stroke="${c}" stroke-dasharray="${dash}"/>`;
 let near=target&&Math.abs(limit-pin)<115;
 let bars=b.bins.map((n,i)=>`<rect x="${i*step+.6}" width="${step-1.2}" y="${y(n)}" height="${base-y(n)}" rx="1" fill="url(#jade)"><title>${fmt(lo+i*(hi-lo)/b.bins.length)} 至 ${fmt(lo+(i+1)*(hi-lo)/b.bins.length)}　${n} 次</title></rect>`).join('');
 let dashed=a.bins.map((n,i)=>(i?'L':'M')+((i+.5)*step)+' '+y(n)).join('');
 plot.innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="模拟结果频数，基准中位数 ${fmt(a.p50)}，本次 ${fmt(b.p50)}"><defs><linearGradient id="jade" x2="0" y2="1"><stop stop-color="#82efda"/><stop offset="1" stop-color="#2b9c97" stop-opacity=".35"/></linearGradient></defs>
 ${[0,.5,1].map(p=>`<path d="M0 ${y(p*peak)}H${w}" stroke="#ffffff1e" stroke-dasharray="3 4"/>`).join('')}
 ${bars}<path d="${dashed}" stroke="#d5dee5" stroke-width="1.45" stroke-dasharray="4 3" fill="none"/>
 ${line(pin,21,base,'#7ae4d0')+text(Math.min(w-51,Math.max(51,pin)),14,'中位数 '+fmt(b.p50),'#8de8d8')}
 ${target?line(limit,near?38:21,base,'#ffca7b','3 3')+text(Math.min(w-43,Math.max(43,limit)),near?33:14,'参考 '+target,'#ffcf85'):''}
 ${tick(lo,lo,'start')+tick((lo+hi)/2,(lo+hi)/2,'middle')+tick(hi,hi,'end')}</svg>`
}
let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(view==='scene'&&results[city]&&!pending[city])hist(results[city])},40)}).observe($('plot'));
function show(){
 $('pending').textContent='';$('threshold').hidden=true;$('live').style.opacity=1;
 if(errors[city]){$('gap').textContent='载入失败';$('detail').innerHTML='<button class="link" data-retry>重新运行</button>';for(let id of ['plot','stats','readout','unit'])$(id).innerHTML='';return}
 const d=results[city],{test:t,ref:a,target}=d,zk=city==='zk',gap=t.p50-target;
 $('gap').textContent=zk?fmt(t.survival.p50)+'%':(gap>=0?'超出 ':'还差 ')+fmt(Math.abs(gap));
 $('unit').textContent=zk?'主体存续率中位数':'亿元';
 $('detail').innerHTML=zk?`基准存续率 ${fmt(a.survival.p50)}% <span>较基准 ${signed(t.survival.p50-a.survival.p50)} 个百分点</span>`:`本次中位数 <b>${fmt(t.p50)}</b> 亿　<span>基准 ${fmt(a.p50)} 亿</span>`;
 $('chartTitle').textContent=zk?'景气状态分布':'模拟结果分布';
 hist(d);
 $('stats').innerHTML=[[zk?'景气中位数':'越线频率',zk?fmt(t.p50)+' 点':t.hit.toFixed(2)+'%'],['P10 – P90 '+(zk?'· 点':'· 亿元'),fmt(t.p10)+' – '+fmt(t.p90)],['中位数变化',signed(t.p50-a.p50)+(zk?' 点':' 亿')]].map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join('');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('gap').animate([{opacity:.52,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:290,easing:'ease-out'});
 }
 $('threshold').hidden=zk;
 $('readout').textContent=zk?`存续率的 P10 为 ${fmt(t.survival.p10)}%。单看中位数，容易忽略处境较差的那部分模拟。`:'';
 if(!zk){
   let u=d.threshold,at=d.params.x===u.x,label=city==='hc'?'新投产贡献':'双引擎贡献';
   let prefix=city==='bl'?(d.mode==='plan'?'规划兑现由目标反推。':'现状延续下，'):'保持服务贡献不变，';
   $('readout').innerHTML=prefix+(u.reachable?label+'调到基准的 <strong>'+u.x+'%</strong>，中位数'+(u.x===40?'已':'刚好')+'越过参考线。':label+'调到上限 <strong>160%</strong>，中位数仍差 '+fmt(target-u.median)+' 亿元。');
   $('threshold').textContent=at?(u.x>40?'回退 1 个百分点':'已到下限'):u.reachable?'试临界值 '+u.x+'%':'试上限 160%';
   $('threshold').disabled=at&&u.x===40
 }
}
function joint(){
 const j=regions.every(k=>states[k].x===(k==='zk'?35:100)&&states[k].y===(k==='zk'?30:100))&&states.bl.mode==='trend'?'base':null;
 active('allsets','j',j||'custom');
 $('compare').innerHTML=regions.map(k=>`<article class="compareRow"><div><h2>${R[k].name}</h2><p>${spec[k].label}</p>${k==='bl'?'<select aria-label="博罗基准" id="mode"><option value="trend">现状延续</option><option value="plan">规划兑现</option></select>':''}<div><button data-open="${k}" class="link">单独推演 →</button></div></div><div>${controls(k)}</div><div id="cmp-${k}"></div></article>`).join('');
 $('mode').value=states.bl.mode;$('mode').onchange=e=>{states.bl.mode=e.target.value;active('allsets','j','custom');run('bl')};
 $('links').innerHTML=regions.map(k=>`<article><h3>${R[k].name}</h3><p>${({hc:'产业园新增就业，有多少消费留在惠城？',zk:'链主扩产，哪些本地供应商真正拿到订单？',bl:'园区承接的项目，能留下多少本地增加值？'})[k]}</p></article>`).join('');
 regions.forEach(k=>run(k))
}
function jointResult(k){
 const el=$('cmp-'+k);if(!el)return;if(pending[k]){el.textContent='运行模型中…';return}
 if(errors[k]){el.innerHTML='模型未载入 <button data-repeat="'+k+'" class="link">重试</button>';return}
 const d=results[k],t=d.test,a=d.ref,zk=k==='zk',pct=v=>100*(v-d.lo)/(d.hi-d.lo);
 el.innerHTML=`<small>中位数　基准 → 本次</small><div><b class="large">${fmt(a.p50)} → <strong>${fmt(t.p50)}</strong></b> ${zk?'点':'亿元'}</div>
 <div class="refline" aria-hidden="true"><i style="width:${pct(t.p50)}%"></i><em style="left:${pct(a.p50)}%"></em></div>
 <p>${zk?'存续率中位数 '+fmt(a.survival.p50)+'% → '+fmt(t.survival.p50)+'%':'越线频率 '+a.hit.toFixed(2)+'% → '+t.hit.toFixed(2)+'%'}</p>
 <small>本次 P10 – P90　${fmt(t.p10)} – ${fmt(t.p90)}</small>`
}
function check(){
 $('checkcities').innerHTML=$('cities').innerHTML;active('checkcities','k',city);
 const k=city,r=R[k],data=E[k],events=[...data.changes].sort((a,b)=>String(b.event_date).localeCompare(String(a.event_date)));
 $('audit').innerHTML=`<div class="auditGrid"><div><h2>${r.name} · 待验证的解释</h2><div class="switch" id="hypkeys">${r.hyp.map((a,i)=>'<button data-hyp="'+i+'">'+a[0]+'</button>').join('')}</div>
 <div id="hyp" class="hyp"></div><h2>模拟器还要改什么</h2>${tasks.filter(t=>t.r===k).map((t,i)=>`<details ${i?'':'open'}><summary>${t.t}</summary><p><b>快照所见　</b>${t.ev}</p><p><b>建议　</b>${t.fix}</p><p><b>验收　</b>${t.accept}</p></details>`).join('')}
 <button class="link" data-open="${k}">回到${r.name}推演 →</button></div>
 <div><div class="row"><h2>事件记录</h2><a class="link" target="_blank" rel="noopener" href="${esc(data.source)}">查原仓库 ↗</a></div><p>${data.asof?'快照时间 '+esc(data.asof):'快照未注明采集时间'} · 不代表今日进展</p>
 <div class="events">${events.map((v,i)=>`<details ${i?'':'open'}><summary><small>${esc(v.event_date)}　${esc(v.change_id)}</small>${esc(v.title)}</summary><p>${esc(v.before_after)}</p><p>${v.uncertainty?'待核实　'+esc(v.uncertainty):'仍需核实对实际产出和增加值的影响。'}</p><small>${v.source_ids?.length?'来源编号 '+esc(v.source_ids.join(' · ')):'未列来源编号'} ${v.last_verified_at?'　核对 '+esc(v.last_verified_at):''}</small></details>`).join('')||'<p>这份快照没有仲恺的同格式事件记录。现实变化仍待核实。</p>'}</div></div></div>`;
 explain()
}
function explain(){
 const a=R[city].hyp[hyp];active('hypkeys','hyp',hyp);
 $('hyp').innerHTML=`<h3>${a[1]}</h3><p><strong>支持信号　</strong>${a[2]}</p><p><strong>反例　</strong>${a[3]}</p><p>先查　${a[4]}</p>`
}
function go(page){
 view=page;
 for(const key of ['scene','joint','check'])$(key).hidden=key!==page;
 active('views','page',view);
 if(view==='scene')scene();else if(view==='joint')joint();else check();
 $('source').href='https://zhanglingshare.github.io/'+R[city].repo+'/';
 $('source').textContent=R[city].name+'模拟器 ↗';$('source').hidden=view==='joint';
 $('methods').textContent=view==='check'?'研究假设与事件快照分列。点击项目可查看验收条件。':(view==='joint'?'惠城、博罗各 10,000 次 · 仲恺 120 组 × 20 步':city==='zk'?'120 组 × 20 步 · 模型状态不代表真实企业存续率':'10,000 次模拟 · 越线频率仅描述本情景')+' · 种子 42 · 模型快照';
 document.querySelector('footer .save').hidden=view==='check';saves();window.scrollTo(0,0)
}
function download(){
 let keys=view==='joint'?regions:[city];
 if(keys.some(k=>!results[k]||pending[k]))return;
 let payload={description:'条件模拟，并非现实预测。两种经济总量口径不同，不能相加。直方图为频数，区间外样本计入 under / over。',units:'滑杆按百分数记录。惠城与博罗 x,y 对应两项贡献均值倍率，仲恺对应投资与服务强度。',created:new Date().toISOString(),experiments:keys.map(k=>({...results[k],inputs:[spec[k].x,spec[k].y],repo:R[k].repo}))};
 let a=$('filelink'),record=JSON.stringify(payload,null,2);
 $('summary').textContent=keys.map(k=>results[k].metric+' · 中位数 '+fmt(results[k].test.p50)+(k==='zk'?' 点，存续率 '+fmt(results[k].test.survival.p50)+'%':' 亿')).join('\n');
 $('jsonText').value=record;
 a.href=URL.createObjectURL(new Blob([record],{type:'application/json'}));a.download='区域决策-'+(view==='joint'?'三地联测':R[city].name)+'.json';
 $('copy').textContent='复制 JSON';$('receipt').showModal();
}
$('receipt').onclose=()=>URL.revokeObjectURL($('filelink').href);
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('jsonText').value);$('copy').textContent='已复制 ✓'}
 catch{$('jsonText').focus();$('jsonText').select();$('copy').textContent='已全选，请复制'}
};
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;let d=b.dataset;
 if(d.page)go(d.page);
 if(d.k||d.open){city=d.k||d.open;hyp=0;go(d.open?'scene':view)}
 if(d.hyp!==undefined){hyp=+d.hyp;explain()}
 if(d.preset!==undefined||b.id==='reset'){
  states[city]=preset(city,+(d.preset||0));$('adjust').innerHTML=controls(city);sync();run(city)
 }
 if(b.id==='toCheck')go('check');
 if(b.id==='threshold'&&!pending[city]&&results[city]?.threshold){
    const t=results[city].threshold;
    states[city].x=states[city].x===t.x&&t.x>40?t.x-1:t.x;
    $('adjust').innerHTML=controls(city);sync();run(city)
 }
 if(d.j){
  for(let k of regions){let p=preset(k,0);if(d.j==='slow')p.x=k==='zk'?20:70;if(d.j==='service')p.y=k==='zk'?65:150;states[k]=p}
  joint();active('allsets','j',d.j)
 }
 if(d.repeat)run(d.repeat);
 if('retry' in d)run(city);
 if(b.matches('.save'))download()
});
go('scene')

