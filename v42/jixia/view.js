'use strict';
const $=s=>document.getElementById(s), page=$('page'), modal=$('modal'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const symbols={
 pair:'M3 6h7v14H3z M14 4h7v14h-7z M6 3h4m4 18h4',
 book:'M4 4h5a3 3 0 0 1 3 3v14c-1-2-2-2-4-2H3V4z M12 7a3 3 0 0 1 3-3h6v15h-5c-2 0-3 0-4 2',
 mute:'M11 4 5 9H2v6h3l6 5z M16 10l5 5m0-5-5 5',audio:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8m3-11q7 7 0 14',
 full:'M9 3H3v6m12-6h6v6m0 6v6h-6m-6 0H3v-6',exit:'M3 9h6V3m6 0v6h6m-6 12v-6h6M3 15h6v6',
 pause:'M6 5h4v14H6z M14 5h4v14h-4z',play:'M7 4l12 8-12 8z',next:'M5 5l10 7-10 7zM19 5v14',prev:'M19 5 9 12l10 7zM5 5v14',restart:'M3 5v6h6m-6-1a9 9 0 1 1 2 8',
 bolt:'M13.5 2 4 14h7l-1 8 10-13h-7z',right:'M5 12h15m-6-6 6 6-6 6',arrow:'M6 18 18 6 M7 6h11v11',close:'M5 5l14 14M5 19 19 5',label:'M2 5h20v14H2z M7 9h10M7 14h6',chev:'M9 6l6 6-6 6'
};
const icon=key=>'<i><svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+symbols[key]+'"/></svg></i>';
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const say=(id,s)=>{$(id).textContent=s;$(id).hidden=false};
let timer=0;
function notify(s){say('notice',s);clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,2900)}
const within=(n,l,h)=>Math.min(h,Math.max(l,n));
function get(key){try{return JSON.parse(sessionStorage.getItem('jx.'+key))}catch{return null}}
function put(key,data){try{sessionStorage.setItem('jx.'+key,JSON.stringify(data))}catch{}}
const event=(id,at=3,pct=shocks[id][3],len=END-at+1)=>({id,at,pct,len});
const from=get('arrival');
put('arrival',null);
const entry=!!from&&Number.isInteger(from.d)&&from.d>=0&&from.d<=4;
const origin=entry?from.d:2;
const preset=()=>({seed:7,events:[event([2,1,0,3,4][origin])],policy:null});
let plan=preset(),turn=3;
const valid=({seed,events,policy}={})=>Number.isInteger(seed)&&seed>=1&&seed<=999999&&Array.isArray(events)&&events.length<=128&&events.every(e=>e&&[e.id,e.at,e.pct,e.len].every(Number.isInteger)&&e.id>=0&&e.id<shocks.length&&e.at>=1&&e.at<=END&&e.len>=1&&e.at+e.len<=END+1&&e.pct>0&&e.pct<=100)&&(!policy||Number.isInteger(policy.id)&&schools[policy.id]&&Number.isInteger(policy.at)&&policy.at>=1&&policy.at<=END);
const old=get('plan');
if(!entry&&old?.plan&&valid(old.plan)&&Number.isInteger(old.turn)){plan=old.plan;turn=within(old.turn,0,END)}
const saved=()=>put('plan',{plan,turn});
let historyList=[],group=0,agent=0,ask=0,scene='city',versus=[7,0],detail=0,base,withShock,active,lastIssue;
let clock=0,elapsed=0,rate=1,run=!old||entry,stopMotion=false,last=0,lastDraw=-50,pulseTimeout,pausedByModal=false;
run=run&&!reduced&&turn<END;
let sound=false,audio=null;
function chime(k=0){
 if(!sound)return;
 try{const a=audio||(audio=new (window.AudioContext||window.webkitAudioContext)());if(a.state==='suspended')a.resume();
 [0,7,12].forEach((d,j)=>{let o=a.createOscillator(),g=a.createGain(),u=a.currentTime+j*.099;
 o.frequency.value=196*2**((k+d)/12);o.type='sine';g.gain.setValueAtTime(.00001,u);g.gain.exponentialRampToValueAtTime(.042/(j+1),u+.02);g.gain.exponentialRampToValueAtTime(.00001,u+1.8);
 o.connect(g).connect(a.destination);o.start(u);o.stop(u+1.9)})}
 catch{sound=false;notify('本机未能启用音效')}
}
function compute(){
 base=Jixia.run(plan.seed);withShock=Jixia.run(plan.seed,plan.events);
 active=plan.policy?Jixia.run(plan.seed,plan.events,plan.policy):withShock;
}
function change(fn){
 historyList.push(JSON.stringify({plan,turn}));if(historyList.length>30)historyList.shift();
 fn();compute();saved();
}
function undo(){
 if(!historyList.length)return;
 const prev=JSON.parse(historyList.pop());plan=prev.plan;turn=prev.turn;compute();returnCity(false);notify('已撤销上一步，回到第 '+turn+' 回合')
}
const stage=CityStage($('city'));
const iconBt=(key,act)=>{const b=$(key);b.innerHTML=icon(act[0]);b.setAttribute('aria-label',act[1]);b.title=act[1]};
function clockUI(){
 iconBt('pause',run?['pause','暂停推演']:turn===END?['restart','从头重演']:['play','继续推演']);
 $('last').disabled=!turn;$('next').disabled=turn===END;
 $('time').value=turn;$('time').setAttribute('aria-valuetext','第 '+turn+' 回合');
 $('fill').style.width=turn/END*100+'%';
 $('turn').innerHTML='第 <b>'+pad(turn)+'</b> / '+END+' 回合';
 let mark=[];
 for(let i=0;i<=END;i++){
   const e=plan.events.find(x=>x.at===i),p=plan.policy?.at===i;
   mark.push('<i style="left:'+100*i/END+'%" class="'+(p?'mark choice':e?'mark':'')+'"></i>');
 }
 $('marks').innerHTML=mark.join('');
 const future=plan.events.filter(e=>e.at>turn).sort((a,b)=>a.at-b.at)[0];
 const adopted=plan.policy;
 $('annotation').textContent=turn===END?'推演结束 · 可回溯改写':(adopted&&adopted.at>turn)?'第 '+adopted.at+' 回施策':future?'第 '+future.at+' 回 · '+shocks[future.id][1]:run?'推演中 · 规则模拟':'已暂停 · 拖动回溯';
 $('go').innerHTML=scene==='city'?'入学宫'+icon('right'):scene==='voice'?'听争鸣'+icon('right'):'返回城中'+icon('right')
}
function playing(v,freeze=false){run=v;stopMotion=!v&&freeze;elapsed=0;clockUI()}
function playToggle(){
 if(run){playing(false,true);return}
 if(turn===END)turn=0;
 if(scene==='hall')scene='city';
 playing(true);render();
}
function seek(t,play=false){
 const old=turn;turn=within(+t,0,END);playing(play&&turn<END,!play);
 if(old!==turn&&scene==='hall'){const m=issue(active[turn],base[turn]);versus=m.pair;detail=0}
 const effect=turn>old&&(plan.events.some(e=>e.at===turn)||plan.policy?.at===turn);
 render(effect)
}
function go(place){
 if(place==='voice'&&scene!=='voice'){
   group=issue(active[turn],base[turn]).role;agent=subject(active[turn],base[turn],group);ask=0;
 }
 if(place==='hall'&&scene!=='hall'){
   versus=issue(active[turn],base[turn]).pair;detail=0;chime(3);
 }
 if(place!==scene){$('assembly').scrollTop=0;$('interview').scrollTop=0}
 scene=place;playing(false);render()
}
function person(g,n){group=g;agent=n??subject(active[turn],base[turn],g);ask=0;scene='voice';playing(false);render()}
function returnCity(animate=true,play=false){hide();scene='city';playing(play&&turn<END);render(animate)}
function render(pulse=false){
 page.dataset.scene=scene;
 document.querySelectorAll('nav [data-scene]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===scene));
 $('interview').hidden=scene!=='voice';$('assembly').hidden=scene!=='hall';
 const a=active[turn],r=base[turn],m=issue(a,r);
 if(scene==='city'){
   $('question').innerHTML='<span>'+m.line+'</span>'+m.end;$('deck').textContent=m.sub;
   const e=plan.events.filter(e=>e.at<=turn&&turn<e.at+e.len).reverse().sort((a,b)=>b.at-a.at);
   $('event').innerHTML=icon(e.length?'bolt':'label')+(e.length?shocks[e[0].id][0]+' '+e[0].pct+'%'+(e.length>1?'　+'+(e.length-1):''):'无外部冲击')+icon('chev');
   $('policy').hidden=a.p<0;$('policy').innerHTML=a.p>=0?schools[a.p][1]+icon('chev'):'';
   const g=m.role, n=subject(a,r,g),w=who(a,g,n);
   $('witness').innerHTML=face(g)+'<span><small>'+w.name+'　·　追问'+icon('arrow')+'</small><strong>'+w.line+'</strong></span>';
   $('witness').onclick=()=>person(g,n);
   $('dials').innerHTML=[['hired','上工','人'],['delivered','交货','件'],['wages','工钱','钱']].map(([key,title,u])=>meter(key,title,u)).join('');
   stage.update(a,r,pulse);stage.fit();
   if(pulse){chime();say('signal',a.p>=0&&turn===plan.policy?.at?'施策 · '+schools[a.p][1]:'变局 · '+(e.length?shocks[e[0].id][1]:'推演重启'));clearTimeout(pulseTimeout);pulseTimeout=setTimeout(()=>$('signal').hidden=true,1450)}
   else $('signal').hidden=true;
 }else if(scene==='voice')voice(a,r);
 else hall(a,r,m);
 lastIssue=m;clockUI();saved()
}
const tone=n=>n>0?'up':n<0?'down':'muted';
function meter(key,title,u){
 const a=active[turn],d=a[key]-base[turn][key],list=active.slice(0,turn+1).map(s=>s[key]);
 const lo=Math.min(...list)-1,hi=Math.max(...list)+1;
 const coords=list.map((x,i)=>[(i/Math.max(4,turn))*108,19-(x-lo)/(hi-lo)*17]);
 const path='M'+coords.map(x=>x.join(' ')).join('L'),[ex,ey]=coords.at(-1),col=d<0?'#ffa481':'#9ce4ce';
 return '<button class="meter" data-key="'+key+'" title="与无冲击原局比较"><span>'+title+'</span><strong class="'+tone(d)+'">'+delta(d)+'</strong><b>'+a[key]+'<small>'+u+'</small></b><svg viewBox="0 0 110 22" preserveAspectRatio="none"><path d="M0 20H109" fill="none" stroke="#eee2b944"/><path d="'+path+' L'+ex+' 21H0Z" fill="'+col+'20"/><path stroke="'+col+'" stroke-width="1.6" fill="none" d="'+path+'"/><circle fill="'+col+'" cx="'+ex+'" cy="'+ey+'" r="2.4"/></svg></button>'
}
function voice(a,r){
 const v=who(a,group,agent),vr=who(r,group,agent);
 const back=active.slice(0,turn+1).map((f,i)=>[who(base[i],group,agent).n,who(f,group,agent).n]);
 const high=Math.max(1,...back.flat());
 const ids=group===3?Array.from({length:12},(_,i)=>i+20):Array.from({length:[20,F,M][group]},(_,i)=>i);
 $('interview').innerHTML='<div class="closeUp">'+face(group)+'<div class="peopleBar">'+family.map((s,i)=>'<button data-person="'+i+'" aria-pressed="'+(i===group)+'">'+face(i)+s+'</button>').join('')+'</div></div>'+
 '<div class="person"><div class="label"><span>临淄 · 问民　 /　 '+pad(turn)+' 回</span><select id="agent" aria-label="同业人物">'+ids.map(i=>'<option value="'+i+'" '+(i===agent?'selected':'')+'>'+who(a,group,i).name+'</option>').join('')+'</select></div>'+
 '<h2>“'+v.line+'”</h2><p>'+[v.why,v.ask,v.cost][ask]+'</p><div class="answers">'+['发生了什么','你需要什么','还有顾虑吗'].map((l,i)=>'<button data-ask="'+i+'" aria-pressed="'+(i===ask)+'">'+l+'</button>').join('')+'</div>'+
 '<div class="track"><div class="row"><span>'+v.field+'　<b>'+v.n+v.unit+'</b> · 比原局'+diff(v.n-vr.n,v.unit)+'</span><button data-ideas>灵感'+icon('arrow')+'</button></div>'+
 '<div class="trace">'+back.map(([b,c],t)=>'<div class="'+(t===turn?'current':'')+'" title="第'+t+'回 原局'+b+' 本局'+c+'"><i style="height:'+b/high*100+'%"></i><i style="height:'+c/high*100+'%"></i></div>').join('')+'</div><div class="legend"><span><i class="base"></i>原局</span><span><i></i>本局</span><span>拖动回合，追问同一人</span></div></div></div>';
 $('agent').onchange=e=>person(group,+e.target.value)
}
function hall(a,r,m){
 $('motion').textContent=m.line+m.end;$('context').textContent=m.sub;
 $('debate').innerHTML=versus.map((i,d)=>{
   const [school,name,proposal]=schools[i],question=questionFor(i).clue;
   return '<article class="voice"><div class="row"><div class="flex">'+(i<4?face(i+4):'<div class="sigil">'+school[0]+'</div>')+'<div><small class="label">'+school+'门人</small><h3>'+name+'</h3></div></div><button data-switch="'+d+'">换一家'+icon('chev')+'</button></div>'+
   '<p>'+(detail===1?proposal:argue(a,i))+'</p><button class="ask" data-cost="'+i+'"><span>'+schools[versus[1-d]][0]+'追问</span>'+question+'</button></article>'
 }).join('');
 $('options').innerHTML='<button data-talk>'+(!detail?'听两家献策':'回到争点')+'</button><button data-try="'+versus[0]+'">试行「'+schools[versus[0]][1]+'」</button><button data-try="'+versus[1]+'">试行「'+schools[versus[1]][1]+'」</button><button data-more>八家论策</button><span class="sub">跨时空拟议</span>'
}
function tick(now){
 const dt=Math.min(100,now-(last||now));last=now;
 if(!document.hidden&&!modal.open){
   if(run){elapsed+=dt*rate;if(elapsed>=4700)seek(turn+1,true)}
   if(scene==='city'&&!stopMotion&&(!reduced||run)){
     clock+=dt/1000;
     if(now-lastDraw>32){stage.draw(clock);lastDraw=now}
   }
 }
 requestAnimationFrame(tick)
}
let restore=null;
function show(title,markup){
 if(!modal.open){
   restore=document.activeElement;pausedByModal=run;playing(false);modal.showModal()
 }
 $('dlgTitle').textContent=title;$('body').innerHTML=markup;modal.scrollTop=0;
}
function hide(resume=false){
 if(modal.open){modal.close();if(restore?.isConnected)restore.focus({preventScroll:true});if(resume&&pausedByModal)playing(true)}
 pausedByModal=false
}
const btn=(text,attr,cls="ghost")=>'<button type="button" class="'+cls+'" '+attr+'>'+text+'</button>';
const when=(at,value,end=END)=>'<select id="'+at+'" aria-label="生效回合">'+Array.from({length:end},(_,i)=>'<option value="'+(i+1)+'" '+(value===i+1?'selected':'')+'>第 '+(i+1)+' 回</option>').join('')+'</select>';
function inject(start){
 const other=plan.events.find(e=>e.at<=turn&&turn<e.at+e.len);
 let id=Number.isInteger(start)?start:other?({0:5,1:6,2:3,3:7,4:6,5:1,6:0,7:3})[other.id]:0;
 const at=within(turn,1,END);
 show('注入冲击','<div class="flex"><input id="hyp" aria-label="输入一个条件" placeholder="如 订单减少 40%" maxlength="80" autocomplete="off">'+btn('识别','id="identify"','select')+'</div><div class="sub" id="readout">离线识别下面八类条件。请确认对应规则，再开始推演。</div>'+
 '<div class="grid">'+shocks.map(([name,n],i)=>'<button class="option" data-shock="'+i+'"><b>'+name+'</b><small>'+n+'</small></button>').join('')+'</div>'+
 '<div class="clause" id="meaning"></div>'+
 '<label for="amount" class="row"><span id="unit"></span><output id="power"></output></label><input type="range" min="1" max="100" id="amount">'+
 '<div class="row"><label>起于　'+when("from",at)+'</label><label>持续　<select id="duration" aria-label="持续回合"></select></label></div>'+
 '<div class="sub" id="replace"></div><div class="btns">'+btn('管理本局','data-log')+btn('注入并推演','id="apply"','gold')+'</div>');
 function checks(){
   const from=+$('from').value,len=+$('duration').value;
   const overlap=plan.events.some(e=>e.id===id&&e.at<from+len&&e.at+e.len>from);
   $('replace').textContent=overlap?'此类冲击已存在。继续会替换本局同类设置，其他条件保留。':plan.events.length?'与已有冲击叠加，保留本局其他设置。':'只改变本项条件，原局留作对照。';
   $('apply').textContent=overlap?'替换并推演':'注入并推演';
 }
 function updateLen(){
   const max=END+1-+$('from').value;
   $('duration').innerHTML='<option value="'+max+'">到终局</option>'+Array.from({length:max-1},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' 回合</option>').join('');
   checks()
 }
 function select(i,pct=shocks[i][3]){
   id=i;$('unit').textContent=shocks[i][4];$('meaning').textContent=shocks[i][2];$('amount').value=pct;$('power').textContent=pct+'%';
   document.querySelectorAll('[data-shock]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.shock===id));checks()
 }
 $('from').onchange=updateLen;updateLen();$('duration').onchange=checks;
 $('amount').oninput=e=>$('power').textContent=e.target.value+'%';
 document.querySelectorAll('[data-shock]').forEach(b=>b.onclick=()=>{select(+b.dataset.shock);$('readout').textContent='已选「'+shocks[id][0]+'」。可调整参数。';$('apply').disabled=false;$('hyp').value=''});
 $('hyp').oninput=()=>{$('apply').disabled=$('hyp').value.trim().length>0;$('readout').textContent=$('apply').disabled?'请先识别，或直接选择下方条件。':'选择下方条件后可调整参数。'};
 $('identify').onclick=()=>{
   const p=Jixia.parse($('hyp').value);
   if(!p){$('readout').textContent='无法对应到一条规则。请只写一个条件，或直接点选。';$('apply').disabled=true;return}
   select(p.id,p.pct);$('apply').disabled=false;$('readout').textContent='请确认「'+shocks[id][0]+'」'+p.pct+'%。只使用下方所示参数。'
 };
 $('hyp').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('identify').click()};
 $('apply').onclick=()=>{
   const t=+$('from').value,len=+$('duration').value;
   change(()=>{plan.events=plan.events.filter(e=>e.id!==id||e.at>=t+len||e.at+e.len<=t);plan.events.push(event(id,t,+$('amount').value,len));turn=t});
   returnCity(true,true)
 };
 select(id)
}
const metrics=[['hired','上工人数','人'],['delivered','交货','件'],['wages','工钱合计','钱'],['junior','学徒上工','人'],['profit','作坊净收支','钱'],['reject','退回','件'],['offered','来单','件'],['skill','学徒手艺均值','点'],['gears','使用新机','家']];
function chart(a,b,k,t){
 const xs=a.map(s=>s[k]),ys=b.map(s=>s[k]),lo=Math.min(...xs,...ys),hi=Math.max(...xs,...ys),span=Math.max(1,hi-lo);
 const xp=i=>49+30*i,yp=n=>116-94*(n-lo)/span;
 const path=(list,color,dash='')=>'<polyline points="'+list.map((n,i)=>xp(i)+','+yp(n)).join(' ')+'" stroke="'+color+'" stroke-width="2.8" fill="none" '+dash+'/><circle r="5" cx="'+xp(t)+'" cy="'+yp(list[t])+'" fill="'+color+'"/>';
 return '<svg viewBox="0 0 555 148" role="img" aria-label="从开局到第16回的两条曲线"><g font-family="sans-serif" font-size="15" fill="#bbb9a8">'+[0,.5,1].map(u=>'<path d="M49 '+(116-94*u)+'h480" stroke="#bccaa630"/><text x="42" y="'+(121-94*u)+'" text-anchor="end">'+Math.round(lo+span*u)+'</text>').join('')+[0,4,8,12,16].map(i=>'<text x="'+xp(i)+'" y="141" text-anchor="middle">'+i+'</text>').join('')+'</g>'+
 '<path d="M'+xp(t)+' 9V121" stroke="#fff6c9" opacity=".7"/>'+path(ys,'#99b7b2','stroke-dasharray="5 4"')+path(xs,'#f2c37a')+'</svg>'
}
function info(metric='hired',mode=plan.policy?1:0,t=turn,trial=null,keep=false){
 const scroll=keep?modal.scrollTop:0;
 const data=trial?Jixia.run(plan.seed,plan.events,trial):active;
 const other=mode?withShock:base,hot=trial||plan.policy;
 const [k,title,u]=metrics.find(row=>row[0]===metric)||metrics[0];
 const variant=hot?schools[hot.id][1]:'本局',label=mode?'同冲击 · 不施策':'原局 · 无冲击无施策';
 show(trial?'试策 · '+variant:'同局对照',
 (hot?'<div class="flex">'+btn('跟原局比','data-mode="0" aria-pressed="'+(!mode)+'"','chip')+btn('只看施策效果','data-mode="1" aria-pressed="'+!!mode+'"','chip')+'</div>':'')+
 (trial?'<h4>'+schools[trial.id][0]+'主张</h4><p>'+schools[trial.id][2]+'</p><div class="row"><span class="sub">生效回合　'+when('start',trial.at)+'</span><span class="sub">'+(plan.policy?'采纳将替换旧策':'试算暂未写入')+'</span></div>':'')+
 '<div id="graph"></div><input type="range" aria-label="对照回合" id="chartTime" min="0" max="'+END+'" value="'+t+'"><div id="gridStats" class="kpis"></div>'+
 '<div class="sub">同一种子 '+plan.seed+'，同一批居民。数字是单局模拟值，横轴为回合。点击指标换曲线。</div>'+
 (trial?'<div class="clause">反方追问　'+schools[trial.id][3]+'</div><div class="btns sticky">'+btn('再听各家','data-more')+btn('采纳并看结果','id="adopt"','gold')+'</div>':
 '<div class="btns">'+btn('看推演条件','data-log')+btn('回到所选回合','id="jump"','gold')+'</div>'));
 function refresh(){
   const x=data[t],y=other[t],gap=x[k]-y[k];
   $('graph').innerHTML='<h4>第 '+t+' 回 · '+title+'比对照'+diff(gap,u)+'</h4><div class="legend"><span><i></i>'+variant+'　'+x[k]+u+'</span><span><i class="base"></i>'+label+'　'+y[k]+u+'</span></div><div id="chart">'+chart(data,other,k,t)+'</div>';
   $('gridStats').innerHTML=metrics.map(([id,name,unit])=>{
     let d=x[id]-y[id];
     return '<button data-metric="'+id+'" aria-pressed="'+(k===id)+'"><small>'+name+'</small><b>'+x[id]+' <small style="display:inline">'+unit+'</small></b><em class="'+tone(d)+'">比对照 '+delta(d)+'</em></button>'
   }).join('');
   document.querySelectorAll('[data-metric]').forEach(btn=>btn.onclick=()=>info(btn.dataset.metric,mode,t,trial,true));
   if(trial)$('adopt').textContent='采纳 · 第 '+trial.at+' 回生效'
 }
 $('chartTime').oninput=e=>{t=+e.target.value;refresh()};refresh();
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>info(k,+b.dataset.mode,t,trial));
 if(keep)modal.scrollTop=scroll;
 if(trial){
   $('start').onchange=e=>{const at=+e.target.value;info(k,1,Math.min(END,at+2),{...trial,at})};
   $('adopt').onclick=()=>{change(()=>{plan.policy=trial;turn=trial.at});returnCity(true,true)}
 }else $('jump').onclick=()=>{turn=t;returnCity(false)}
}
function tryIt(id){
 const at=Math.min(END,turn+1);info(['junior','gears','reject','profit','delivered','offered','delivered','hired'][id],1,Math.min(END,at+2),{id,at})
}
function roster(slot=-1){
 const html=schools.map(([s,n,act],i)=>'<button class="option" data-school="'+i+'" '+(slot!==-1&&i===versus[1-slot]?'disabled':'')+'><b>'+s+' · '+n+'</b>'+icon('chev')+'</button>').join('');
 show(slot===-1?'八家论策':'请哪一家入席？','<p class="sub">'+(slot===-1?'选一策先试算，再决定是否采纳。':'换席后，两家围绕同一批人的处境交锋。')+'观点与对话均为当代拟写。</p><div class="grid">'+html+'</div><div class="clause">本局难题　'+lastIssue.line+lastIssue.end+'</div>'+btn('听当事人说','data-citizen'));
 document.querySelectorAll('[data-school]').forEach(b=>b.onclick=()=>{
   const i=+b.dataset.school;
   if(slot===-1)tryIt(i);
   else{versus[slot]=i;detail=0;hide();render()}
 })
}
function inspirations(){
 const data=active[turn];
 show('可以交付什么？','<p class="sub">第 '+turn+' 回合　·　先到现场核实，再决定交付哪一件。</p>'+ideas(data,base[turn]).map(([,tag,title,act,test],i)=>'<div class="block"><span class="label">0'+(i+1)+'　/　'+tag+'</span><h4>'+title+'</h4><p>'+act+'</p><p class="sub">'+test+'</p></div>').join('')+
 '<div class="btns">'+btn('回城','data-home')+btn('看同局对照','data-compare','gold')+'</div>')
}
function journal(){
 const list=plan.events.map((s,i)=>'<div class="entry row"><span>第 '+s.at+(s.len>1?'–'+(s.at+s.len-1):'')+' 回　'+shocks[s.id][0]+' '+s.pct+'%</span>'+btn('移除','data-drop="'+i+'"','text')+'</div>').join('');
 const pol=plan.policy;
 show('推演簿','<div class="row"><span class="label">本局条件　/　种子 '+plan.seed+'</span>'+btn('撤销上一步','data-undo '+(!historyList.length?'disabled':''),'text')+'</div>'+
  (list||'<p class="sub">无外部冲击</p>')+
  (pol?'<div class="entry row"><span>第 '+pol.at+' 回起　'+schools[pol.id].slice(0,2).join(' · ')+'</span>'+btn('撤回','data-withdraw','text')+'</div>':'')+
  '<div class="btns">'+btn('重置为空白局','data-plain')+btn('换个种子','data-seed')+btn('本局灵感','data-ideas','gold')+'</div>'+
  '<h4>发生了什么</h4>'+active.slice(Math.max(1,turn-2),turn+1).reverse().map(a=>{
    const q=active[a.t-1];
    return '<p class="sub">第 '+a.t+' 回　'+a.offered+' 件来单，交出 '+a.delivered+' 件。上工比上一回'+diff(a.hired-q.hired,'人')+'，'+a.move+' 人新上工或转了窑。</p>'
  }).join('')+'<div class="btns">'+btn('复制本局记录','id="copy"')+btn('导出推演数据 ↓','id="download"')+'</div><div id="out"></div>'+
  '<div class="block"><details><summary>这座城怎样推演？</summary><p>开局编号为 0。每回合由 6 位行商拆单，按价格、口碑、熟客关系选窑。12 座窑看订单、现金与预期决定买机和招工。20 名陶匠与 12 名学徒按手艺、旧关系和机会选岗。未分配到岗位者本回合无工钱。</p><p>买机基价 48 钱，普通一班工钱 14 钱，基础材料费 2.6 钱。每件验收独立抽样，手艺越好越少退货。未交付会降低口碑，工人余钱也会影响下一回的需求。现金耗尽的作坊退场，采用的工具保留至终局。</p><p>种子决定初始差别和每次机会。逐回合按人物和行为配对抽样，分支互不消耗随机序列。橙色菱形表示外部冲击，青色菱形表示施策。拖回过去查看，后续条件保留到你移除或改写。重置、换种和采纳可在本次打开期间撤销。</p></details>'+
  '<details><summary>看懂城里的动静</summary><p>金线为交货，青线为上工的学徒，橙线为尚未交付或报单受阻的需求。程序绘制的过桥、沿街人流对应上工和待工者，商船疏密对应交货量，窑火与开工数联动。背景画卷中的固定人景不计入统计。</p><p>城中折线是截至本回合的本局轨迹，旁边的差值均相对同种子、无冲击且无施策的原局。对照页可查看完整曲线。颜色只表示增加或减少。</p></details>'+
  '<details><summary>八家各改了什么？</summary>'+schools.map(s=>'<p>'+s[0]+' · '+s[4]+'</p>').join('')+'</details>'+
  '<p class="sub">借战国临淄设景的现代情景实验。人物、观点和数值为模型设定，未做现实校准。访谈随规则变化，非史料、真实采访或市场预测。当前局只保存在此标签页。</p></div>');
 $('copy').onclick=async()=>{
   const str=note();
   try{await navigator.clipboard.writeText(str);$('copy').textContent='已复制'}catch{
    $('out').innerHTML='<textarea aria-label="本局记录" style="width:100%" rows="4" readonly></textarea>';$('out').firstChild.value=str;$('out').firstChild.select();$('copy').textContent='已选中，请复制'
   }
 };
 $('download').onclick=()=>{
  let blob=new Blob([JSON.stringify({version:'稷下 1',notice:'规则模拟，未校准',note:note(),plan,turn,shocks,schools,base,withShock,active},null,2)],{type:'application/json'});
  let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='临淄推演-'+plan.seed+'-第'+turn+'回.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
}
function note(){
 return ['临淄 · 百家争鸣　种子 '+plan.seed+'　回合 '+turn,
 ...plan.events.map(e=>'第'+e.at+'回起 '+shocks[e.id][0]+' '+e.pct+'%，持续'+e.len+'回合'),
 plan.policy?'第'+plan.policy.at+'回起试行'+schools[plan.policy.id][1]:'尚未施策',
 ...metrics.slice(0,6).map(([k,n,u])=>n+'　原局 '+base[turn][k]+u+'　仅冲击 '+withShock[turn][k]+u+'　本局 '+active[turn][k]+u),
 '去现场核实',...ideas(active[turn],base[turn]).map(x=>x.slice(2).join('　')),'规则模拟，非真实统计或预测。'].join('\n')
}
function counter(id){
 const {critic,at,q,b,clue}=questionFor(id);
 show('当庭追问','<span class="label">'+schools[critic][0]+'问'+schools[id][0]+' · '+schools[id][1]+'</span><h4>'+clue+'</h4><p>'+schools[id][2]+'</p><div class="clause">第 '+at+' 回，若单独试行这项主张，与同等冲击下不施策相比，上工'+diff(q.hired-b.hired,'人')+'，工钱合计'+diff(q.wages-b.wages,'钱')+'，交货'+diff(q.delivered-b.delivered,'件')+'。</div><h4>还得追问</h4><p>'+schools[id][3]+'</p><p class="sub">这是本局的一次试算。改变种子或条件，结论可能逆转。</p><div class="btns">'+btn('问当事人','data-citizen')+btn('看完整试算','data-try="'+id+'"','gold')+'</div>')
}
// 从当前局逐一拿掉已发生的冲击，保留其它事件、策略和随机抽样。
function weave(index=-1){
 const a=active[turn],past=plan.events.map((e,i)=>({...e,i})).filter(e=>e.at<=turn).sort((u,v)=>v.at-u.at||v.i-u.i);
 const drop=past.find(x=>x.i===index)||past[0];
 const omit=(...ix)=>Jixia.run(plan.seed,plan.events.filter((_,i)=>!ix.includes(i)),plan.policy)[turn];
 const alt=drop?omit(drop.i):base[turn],alone=past.find(v=>v.id!==drop.id);
 const tag=x=>shocks[x.id][0]+' '+x.pct+'%';
 const list=past.map(x=>btn(tag(x)+' · 第'+x.at+'回','data-omit="'+x.i+'" aria-pressed="'+(x.i===drop.i)+'"','chip')).join('');
 const heads=[
   ['作坊用机','gears','家'],['商家来单','offered','件'],['招工名额','spots','个'],['上工','hired','人'],['交货','delivered','件'],['工钱','wages','钱']
 ];
 const n=(x)=>Number(x.toFixed(2));
 const effects=drop?[
  '购机价从 48 钱降到 '+n(48*(1-drop.pct/100))+' 钱。各窑按余钱、订单预期和风险偏好决定买不买。',
  '装机作坊的产能系数从 1.66 提到 '+n(1.66+.94*drop.pct/100)+'。接到相同订单，所需人手可能减少。',
  '每次独立练习带来的熟练度增量减少 '+drop.pct+'%。已学到的手艺保留，带教仍能补足一部分。',
  '退货概率随验收强度上升，手艺好的窑受影响较小。没交齐的货会影响下回的口碑。',
  '三位老客的订单受到渠道限制。联商代接可以挽回一部分未能下单的需求。',
  '行商先把来单削减 '+drop.pct+'%。再看熟客信心和工匠手里的余钱，决定实际要买多少。',
  '行商的潜在需求增加 '+drop.pct+'%。工匠只有 32 人，各家要在有限的工位和产能里赶货。',
  '每件材料从 2.6 钱涨到 '+n(2.6*(1+drop.pct/100))+' 钱。坊主上调报价，客商重新比较出价和口碑。'
 ][drop.id]:plan.policy&&plan.policy.at<=turn?schools[plan.policy.id][2]:'行商按价格、口碑和熟客关系拆单。各窑依接单量、现金和预期决定开多少工位。';
 const trade=a.workers.filter(w=>w.job<0&&alt.workers[w.i].job>=0);
 const gain=a.workers.filter(w=>w.job>=0&&alt.workers[w.i].job<0);
 const witness=trade[0]||gain[0];
 let stacked='';
 if(alone){
   const other=omit(alone.i),neither=omit(drop.i,alone.i);
   const key=['hired','delivered','wages'].find(k=>a[k]+neither[k]!==other[k]+alt[k])||'hired';
   const label={hired:'上工人数',delivered:'交货量',wages:'工钱合计'}[key];
   const calc=other[key]+alt[key]-neither[key],both=a[key];
   stacked='<div class="clause"><b>两项冲击一起发生</b><p class="sub">保留其余条件，只看「'+shocks[drop.id][0]+'」和「'+shocks[alone.id][0]+'」。按两项各自的变化相加，'+label+'会是 '+calc+'。放在一起重跑，实际模拟值为 '+both+'。'+(calc===both?'本回合这一项刚好相加。':'两种算法差了 '+Math.abs(calc-both)+'。')+'</p></div>';
 }
 const status=drop?(drop.at+drop.len<=turn?'已结束，观察后续影响':'正在生效'):'当前无外部冲击';
 show('第 '+turn+' 回 · 条件与涌现',
 '<div class="row"><span class="label">外部条件</span><span class="sub">'+status+'</span></div>'+
 (drop?'<div class="flex" style="flex-wrap:wrap">'+list+'</div>':'')+
 '<p class="sub">'+effects+'</p><h4>各家怎么选，全城怎么变</h4><p>本回合有 '+a.adopters+' 家买机，'+a.working+' 家开窑。行商报进 '+a.offered+' 件，退回 '+a.reject+' 件。</p><p class="sub">'+(drop?'左侧只拿掉「'+tag(drop)+'」，其余条件、施策和种子保持一致。右侧是本局。':'左侧为无冲击、无施策的原局，右侧为本局。')+'</p>'+
 '<div class="compareRows">'+heads.map(([label,k,u],i)=>'<div style="--i:'+i+'"><span>'+label+'</span><span>'+alt[k]+'</span>'+icon('right')+'<b>'+a[k]+u+'</b><span class="'+tone(a[k]-alt[k])+'">'+delta(a[k]-alt[k])+'</span></div>').join('')+'</div>'+
 '<p>'+(!trade.length&&!gain.length?'两局上工的是同一批人。':(trade.length?'原本有活的 '+trade.length+' 人在本局没排上班。':'')+(gain.length?'有 '+gain.length+' 人在对照中待工，本局却上了工。':''))+(a.stuck?'城里有 '+a.stuck+' 人至少两回没活了。':'')+'</p>'+
 stacked+
 '<div class="btns">'+(witness?btn('问'+who(a,witness.i<20?0:3,witness.i).name,'data-visit="'+(witness.i<20?0:3)+','+witness.i+'"'):btn('问当事人','data-citizen'))+btn('交付灵感','data-ideas')+btn('进学宫','data-enter','gold')+'</div><p class="sub">这是规则模拟。切换上方冲击只改变对照，不会改写本局。</p>');
}
function questionFor(id){
 const critic=versus.find(x=>x!==id);
 const at=Math.min(END,turn+1),q=Jixia.run(plan.seed,plan.events,{id,at})[at],b=withShock[at];
 const [label,k,u,ask]=[
   ['学徒上工','junior','人','进了窑，谁带他们？'],
   ['用机','gears','家','小坊能分到好处吗？'],
   ['退货','reject','件','退货的账算谁的？'],
   ['开窑','working','家','有多少在勉强撑着？'],
   ['欠交','gap','件','大单到时拿什么交？'],
   ['来单','offered','件','哪家能一直供得上？'],
   ['实交','delivered','件','答应的都交齐了吗？'],
   ['工钱','wages','钱','落到每户还有多少？']
 ][critic];
 const clue='试算'+label+diff(q[k]-b[k],u)+'，'+ask;
 return {critic,at,q,b,clue};
}

function gate(i){
 if(i===1){go('hall');return}
 const a=active[turn];
 show(i?'东市 · 交货去向':'百工坊 · 开窑记',i?
 '<p>报进来 '+a.offered+' 件，交齐 '+a.delivered+' 件。另有 '+a.lost+' 件未能报单。</p>'+a.buyers.map(b=>'<div class="entry row"><span>行商 '+pad(b.i+1)+'　收货 '+b.done+' / '+b.need+' 件</span>'+btn('追问此人 ↗','data-visit="2,'+b.i+'"','text')+'</div>').join(''):
 '<p>开工 '+a.working+' 座，使用新机 '+a.gears+' 座。点一座窑可以问坊主。</p><div class="grid">'+a.shops.map(f=>btn('<b>'+pad(f.i+1)+' 号窑 · '+(f.cash<=0?'退场':f.gear?'新机':'手作')+'</b><small>'+f.n+' 人 / '+f.done+' 件</small>','data-visit="1,'+f.i+'"','option')).join('')+'</div>')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if('scene'in d)go(d.scene);
 else if('place'in d)gate(+d.place);
 else if('key'in d)info(d.key,0);
 else if('visit'in d){hide();person(...d.visit.split(',').map(Number))}
 else if('person'in d)person(+d.person);
 else if('ask'in d){ask=+d.ask;voice(active[turn],base[turn]);$('interview').querySelector('[data-ask="'+ask+'"]').focus({preventScroll:true})}
 else if('omit'in d)weave(+d.omit);
 else if('enter'in d){hide();go('hall')}
 else if('citizen'in d){hide();person(lastIssue.role)}
 else if('try'in d)tryIt(+d.try);
 else if('switch'in d)roster(+d.switch);
 else if('more'in d)roster();
 else if('cost'in d)counter(+d.cost);
 else if('log'in d)journal();
 else if('home'in d)returnCity(false);
 else if('compare'in d)info();
 else if('ideas'in d)inspirations();
 else if('talk'in d){detail=1-detail;hall(active[turn],base[turn],lastIssue)}
 else if('drop'in d){change(()=>plan.events.splice(+d.drop,1));returnCity(false);notify('已移除冲击，按原种子重算')}
 else if('withdraw'in d){change(()=>{plan.policy=null});returnCity(false);notify('已撤回政策，其他冲击保留')}
 else if('plain'in d){change(()=>{plan.events=[];plan.policy=null;turn=0});returnCity(false);notify('已清空冲击和政策，可在推演簿撤销')}
 else if('seed'in d){change(()=>{plan.seed=(plan.seed*16807)%999983+1});returnCity(false);notify('条件保留 · 新种子 '+plan.seed)}
 else if('undo'in d)undo()
});
$('close').onclick=()=>hide(true);
modal.addEventListener('cancel',e=>{e.preventDefault();hide(true)});
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)hide(true)}});
$('why').onclick=()=>weave();
$('compare').onclick=()=>info();$('book').onclick=journal;$('event').onclick=journal;$('policy').onclick=()=>info();
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await page.requestFullscreen()}catch{notify('当前窗口暂不支持全屏')}};
document.addEventListener('fullscreenchange',()=>iconBt('full',document.fullscreenElement?['exit','退出全屏']:['full','全屏']));
$('sound').onclick=()=>{sound=!sound;chime();iconBt('sound',sound?['audio','关闭音效']:['mute','开启音效'])};
$('last').onclick=()=>seek(turn-1);$('next').onclick=()=>seek(turn+1);$('rew').onclick=()=>seek(0);
$('time').oninput=e=>seek(+e.target.value);$('pause').onclick=playToggle;
$('rate').onclick=()=>{rate=rate===1?2:rate===2?4:1;$('rate').textContent=rate+'×'};
$('go').onclick=()=>go(scene==='hall'?'city':'hall');$('shock').onclick=()=>inject();
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.closest('button,input,textarea,select,summary')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();playToggle()}
 if(e.key==='ArrowLeft')seek(turn-1);if(e.key==='ArrowRight')seek(turn+1);
 if(e.key==='Escape'&&scene!=='city')go('city')
});
$('dust').innerHTML=Array.from({length:32},(_,i)=>'<i style="--x:'+(i*47%100)+'%;--d:'+(6+i%9)+'s;--s:-'+(i*31%13)+'s"></i>').join('');
compute();render();new ResizeObserver(stage.fit).observe($('stage'));requestAnimationFrame(tick);
if(entry){
 const people=[1,1,3,3,0,3,3,2],g=origin===4?2:people[from.a];
 if(from.role&&g!==undefined){person(g)}
 notify(['课堂 · 代作风行','工厂 · 新机入城','创业 · 巧具降价','办公 · 商客严验','车站 · 商路换契'][origin])
}
