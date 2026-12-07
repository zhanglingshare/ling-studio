(()=>{'use strict';
const projects=['区域决策模拟器','林老师数学教室','宇泰概念演示','凌哥工作台','文明手作游戏','视频与公众号'];
const ids=['region','math','factory','studio','game','media'];
// All observations below are fictional scenario inputs, not collected user evidence.
const raw=[
[1,0,'新增产业联动压测','作品',1,1,8,3,5,0,'规划人员可比较两条路径；新增指标可能增加认知负担。'],
[2,1,'增加动点演示','作品',1,1,3,5,6,0,'几何关系可见；尚不知道学生能否独立解题。'],
[3,3,'第三轮界面改色','返工',0,0,4,-3,-2,0,'没有新增用户任务；继续改色的边际价值可能很低。'],
[4,2,'设备异常提示原型','作品',1,1,2,4,7,0,'异常定位成为可演示任务，但未接入真实设备。'],
[5,0,'模拟市民无法复述指标','反例',0,0,12,-12,-4,0,'普通市民不懂指标不等于规划人员也不懂。'],
[6,5,'AI复刻普通口播改写','复制',0,0,0,-3,-8,18,'通用改写难以形成独有价值。'],
[7,1,'模拟学生看完仍不会迁移','反例',0,-1,7,-15,-8,0,'动画好看不能替代独立迁移题。'],
[8,0,'新增双路径简化入口','作品',1,1,-15,5,3,0,'先比较路径，再展开参数。'],
[9,4,'完成石器制作原型','作品',1,1,4,2,5,0,'兴趣探索成立；复玩尚未知。'],
[10,2,'模拟老板询问停机损失','需求',0,0,0,13,6,0,'候选用户关注停机而非AI品牌。'],
[11,3,'模拟创作者拒绝复杂看板','反例',0,0,10,-12,-6,0,'外部用户未必有跨项目观测需求。'],
[12,1,'分步讲解后增加独立迁移题','作品',1,1,-10,6,8,0,'从展示动画转向可检验教学任务。'],
[13,0,'模拟通用AI复刻图表','复制',0,0,0,0,-4,16,'图表可复制，情景参数与本地依据仍需验证。'],
[14,2,'模拟台架回读失败','反例',0,-1,0,-8,-8,0,'控制指令成功不等于执行结果正确。'],
[15,5,'内容改为具体任务演示','作品',1,1,-6,8,3,-4,'观众先看得到结果，再学工具。'],
[16,1,'模拟同构题结果改善','情景验证',0,0,-4,12,8,0,'虚构小样情景：改善不代表真实教学效果。'],
[17,4,'模拟玩家中途离开','反例',0,0,8,-10,-4,0,'第一件工具制作成本过高。'],
[18,2,'加入确认和回读步骤','作品',1,1,-3,5,8,-5,'低风险台架闭环有明确任务边界。'],
[19,3,'模拟两次停止无效改版','情景验证',0,1,-5,8,4,0,'假定工作台帮助自己停止返工；外部需求仍未知。'],
[20,0,'模拟规划人员要求来源','反例',0,0,3,-6,-3,0,'模型结论若无可追溯证据，不能用于判断。'],
[21,5,'模拟观众能复述操作步骤','情景验证',0,0,-4,6,3,0,'理解不等于实际执行。'],
[22,1,'AI复刻基础教学动画','复制',0,0,0,0,-4,15,'教学设计与反馈闭环比单个动画更值得验证。'],
[23,4,'简化第一件工具的组装','作品',1,0,-9,3,3,0,'降低首次完成成本，复玩仍未知。'],
[24,2,'模拟老板拒绝泛化方案','反例',0,0,0,-9,-5,0,'候选买方缩小到有设备数据和停机痛点的企业。'],
[25,0,'新增假设与来源对照','作品',1,1,-4,6,8,-5,'可审计性比新增一张地图更重要。'],
[26,3,'取消重复看板','作品',1,0,-12,4,2,0,'减少信息负担，不等于市场需求增长。'],
[27,1,'模拟学生解释错题原因','情景验证',0,0,-3,6,3,0,'仍需真实前后测确认。'],
[28,5,'模拟内容点击高但无人执行','反例',0,0,0,-12,-5,0,'传播热度不能当作解决问题的证据。'],
[29,2,'模拟台架完成异常闭环','情景验证',0,0,0,10,5,-3,'仅为假想验证，不是现场实绩。'],
[30,3,'模拟外部创作者不愿重复使用','反例',0,0,0,-13,-5,0,'保留个人用途，暂缓对外产品化。']];
const events=raw.map(([day,p,title,kind,novel,bright,load,need,pot,risk,why])=>({day,p,title,kind,novel,bright,load,need,pot,risk,why}));
const base=[[58,57,70,48],[48,64,77,63],[47,48,65,45],[55,38,48,74],[44,29,37,71],[40,52,45,79]];
const clamp=n=>Math.max(0,Math.min(100,n));
function state(day){const s=base.map((v,p)=>({p,name:projects[p],load:v[0],need:v[1],pot:v[2],risk:v[3],novel:0,bright:0,events:[],negative:0}));for(const e of events.filter(e=>e.day<=day)){const x=s[e.p];for(const k of ['load','need','pot','risk'])x[k]=clamp(x[k]+e[k]);x.novel+=e.novel;x.bright=Math.max(0,x.bright+e.bright);x.negative+=+(e.kind==='反例');x.events.push(e)}return s}
function decision(x){return x.need<40?'个人兴趣／暂停推广':x.need>=65&&x.pot>=65?'优先小样验证':x.risk>=75?'先验证差异化':'缩小任务范围'}
function ability(day){let h=55,a=65,c=62;return Array.from({length:day+1},(_,i)=>{let e=events[i-1];if(e){a+=e.kind==='复制'?3:.2;h+=0; c+=e.novel?1:e.kind==='反例'?-.8:e.kind==='情景验证'?.6:0}return [clamp(h),clamp(a),clamp(c)]})}
const candidate=['带真实产业比较任务的园区规划人员','需要理解数量关系的初中生及家长','有设备数据、停机损失与试点权限的企业','多项目AI创作者（先验证本人用途）','愿意体验古代技术的玩家','有具体AI应用任务的普通人'];
window.LingEvolution={events,state,ability,decision,candidate};if(typeof document==='undefined')return;
const scene=+document.currentScript.dataset.scene;let day=30,windowDays=7,playing=null;try{day=+(localStorage.getItem('ling.v4.day')??30);windowDays=+(localStorage.getItem('ling.v4.window')??7)}catch{}day=Math.max(0,Math.min(30,day));
const $=s=>document.querySelector(s), el=document.createElement('section');el.className='evo';el.innerHTML=`<div class="evo-head"><div><small>统一事件世界 · 全部为虚构演示</small><h2>创造世界 <span id="evday"></span></h2></div><div class="ev-controls"><button id="evplay">▶ 播放30天</button><button id="evprev">前一天</button><button id="evnext">后一天</button><select id="evwindow" aria-label="时间范围"><option value="1">当天</option><option value="7">最近7天</option><option value="30">最近30天</option></select></div></div><input id="evrange" type="range" min="0" max="30" step="1" aria-label="模拟日"><div id="evticks"></div><div class="ev-main"><div id="evviz"></div><aside id="evstory"></aside></div><details><summary>展开时间窗事件与参数变动依据</summary><div id="evlog"></div></details>`;
const main=$('main')||$('.wrap');(main.querySelector(".heading,.titleline,.subtitle")||main.firstElementChild).after(el);$('#evwindow').value=String(windowDays);
const palette=['#54d8ef','#8af0c9','#ffba73','#b7a1fa','#f3ce7e','#79a9fc'];const focus=()=>{let p='all';try{p=localStorage.getItem('ling.v3.focus')||'all'}catch{}return ids.indexOf(p)};
function bars(s,k,label){return `<div class="evbars"><strong>${label} · 情景指数</strong>${s.map(x=>`<div><span>${x.name}</span><i><b style="width:${x[k]}%;background:${palette[x.p]}"></b></i><em>${x[k]}</em></div>`).join('')}</div>`}
function chart(s){const line=ability(day);return `<svg viewBox="0 0 520 215" role="img" aria-label="三种能力模拟曲线"><g stroke="#58728a" opacity=".45">${[0,25,50,75,100].map(v=>`<path d="M35 ${190-v*1.6}H495"/>`).join('')}</g>${[0,1,2].map((k)=>`<polyline fill="none" stroke="${['#ffba73','#79a9fc','#8af0c9'][k]}" stroke-width="3" points="${line.map((v,i)=>`${35+i*460/30},${190-v[k]*1.6}`).join(' ')}"/>`).join('')}<g fill="#a9c2d9" font-size="11"><text x="35" y="208">第0天</text><text x="450" y="208">第30天</text><text x="8" y="31">100</text><text x="14" y="190">0</text></g></svg><div class="evlegend">🟠 人类独立　🔵 AI独立　🟢 人机协同（假设曲线，非测评）</div>`}
function scatter(s){return `<svg viewBox="0 0 520 260" role="img" aria-label="潜力需求动态象限"><rect x="55" y="15" width="440" height="210" fill="#153954"/><path d="M275 15V225 M55 120H495" stroke="#76a2bd" stroke-dasharray="5 5"/>${s.map(x=>`<g><circle cx="${55+x.need*4.4}" cy="${225-x.pot*2.1}" r="11" fill="${palette[x.p]}" opacity=".85"/><text x="${Math.min(480,Math.max(70,55+x.need*4.4))}" y="${210-x.pot*2.1}" text-anchor="middle" fill="#fff" font-size="11">${['区域','数学','宇泰','工作台','手作','内容'][x.p]}</text></g>`).join('')}<text x="210" y="250" fill="#b7d5e8" font-size="12">用户需求 →</text><text x="8" y="15" fill="#b7d5e8" font-size="12">潜力 ↑</text></svg>`}
function render(){let s=state(day),range=events.filter(e=>e.day<=day&&e.day>day-windowDays),last=events.find(e=>e.day===day),f=focus(),x=s[f>=0?f:last?.p??0],old=state(Math.max(0,day-1))[x.p];$('#evrange').value=day;$('#evday').textContent=`第 ${day} / 30 天`;$('#evticks').innerHTML=events.map(e=>`<button aria-label="第${e.day}天 ${e.title}" title="${e.title}" data-d="${e.day}" class="${e.day<=day?'past':''} ${e.kind==='反例'?'negative':''} ${day===e.day?'now':''}"></button>`).join('');$('#evprev').disabled=day===0;$('#evnext').disabled=day===30;let viz='';if(scene===1)viz=`<div class="evstats">${[['新创造',range.reduce((a,e)=>a+e.novel,0)],['亮点增减',range.reduce((a,e)=>a+e.bright,0)],['反例',range.filter(e=>e.kind==='反例').length],['复制冲击',range.filter(e=>e.kind==='复制').length]].map(([n,v])=>`<div><small>${n}</small><strong>${v}</strong></div>`).join('')}</div>`+bars(s,'need','当前候选需求');if(scene===2)viz=`<div class="evexhibits">${s.map(y=>`<div style="--accent:${palette[y.p]}"><b>${y.name}</b><strong>${y.novel}</strong><small>累计新增能力事件</small><p>${y.events.filter(e=>e.novel).at(-1)?.title||'尚未发生新增事件'}</p></div>`).join('')}</div>`;if(scene===3)viz=bars(s,'load','信息负担（高值更复杂）');if(scene===4)viz=chart(s);if(scene===5)viz=bars(s,'risk','条件性复制指数（非概率）');if(scene===6)viz=scatter(s);if(scene===7)viz=`<div class="evusers">${s.map(y=>`<div><b>${y.name}</b><span>${candidate[y.p]}</span><em>${decision(y)}</em></div>`).join('')}</div>`;$('#evviz').innerHTML=viz;$('#evstory').innerHTML=`<small>第${day}天 · ${last?.kind||'初始情景'}</small><h3>${last?.title||'尚未产生事件'}</h3><p>${last?.why||'所有作品从假设性基线开始。'}</p><div class="evjudgment"><b>${x.name}</b><span>${decision(x)}</span><p>前一天：${decision(old)}${decision(old)!==decision(x)?' → 判断已改变':''}</p><p>候选用户：${candidate[x.p]}</p><small>无真实用户证据。事件仅调整情景假设，不提升真实证据等级。</small></div>`;$('#evlog').innerHTML=range.length?range.slice().reverse().map(e=>`<div><b>第${e.day}天 · ${projects[e.p]} · ${e.title}</b><p>${e.why}</p><small>信息负担 ${e.load>=0?'+':''}${e.load} / 需求 ${e.need>=0?'+':''}${e.need} / 潜力 ${e.pot>=0?'+':''}${e.pot} / 复制指数 ${e.risk>=0?'+':''}${e.risk}</small></div>`).join(''):'此时间窗无事件';try{localStorage.setItem('ling.v4.day',day);localStorage.setItem('ling.v4.window',windowDays)}catch{} window.lingWorld={day,range,s,last,focus:f};window.dispatchEvent(new CustomEvent('ling-world',{detail:window.lingWorld})); }
function stop(){clearInterval(playing);playing=null;$('#evplay').textContent='▶ 播放30天'}function setDay(d){day=Math.max(0,Math.min(30,d));render()}$('#evrange').oninput=e=>{stop();setDay(+e.target.value)};$('#evprev').onclick=()=>{stop();setDay(day-1)};$('#evnext').onclick=()=>{stop();setDay(day+1)};$('#evwindow').onchange=e=>{windowDays=+e.target.value;render()};$('#evticks').onclick=e=>{if(e.target.dataset.d){stop();setDay(+e.target.dataset.d)}};$('#evplay').onclick=()=>{if(playing){stop();return}if(day===30)setDay(0);$('#evplay').textContent='Ⅱ 暂停';playing=setInterval(()=>{setDay(day+1);if(day===30)stop()},800)};window.addEventListener('storage',e=>{if(e.key==='ling.v4.day'){stop();day=+e.newValue;render()}});document.addEventListener('click',e=>{if(e.target.closest('[data-project],[data-i],.node'))queueMicrotask(render)});document.addEventListener('change',e=>{if(e.target.matches('#scope,#project'))queueMicrotask(render)});render();
})();
