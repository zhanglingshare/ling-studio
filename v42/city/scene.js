'use strict';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const people=location.hash==='#people', host=parent!==window;
const read=(k,d,storage='sessionStorage')=>{try{return JSON.parse(window[storage].getItem('ling.city.'+k))??d}catch{return d}};
const write=(k,v,storage='sessionStorage')=>{try{window[storage].setItem('ling.city.'+k,JSON.stringify(v));return true}catch{return false}};
let state=read('view',{}), district=places[state.d]?state.d:0, lens=lenses[state.l]?state.l:0, actor=cast[state.a]?state.a:places[district].roles[0];
const duration=18000, part=duration/3;
let time=state.t>=0&&state.t<=100?state.t*180:0, cursor=people?0:time, frame=-1, shot=-1;
let inspecting=Boolean(state.close), playing=false, raf=0, stamp=0, lastDraw=0, lastFocus, resumeSheet=false;
const film=$(people?'storyFilm':'worldFilm'), control=$(people?'movie':'play'), slider=$(people?'reel':'time');
let picks=read('choices',{},'localStorage'),turn=0;
const remember=()=>write('view',{a:actor,d:district,l:lens,t:time/180,close:inspecting});
const pageTo=goPeople=>{remember();if(host)parent.location.hash=goPeople?'decompose':'observe';else{location.hash=goPeople?'people':'world';location.reload()}};
function link(url,label){return /^https?:\/\//.test(url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>':''}
function buttons(id,list,fn){$(id).replaceChildren(...list.map((label,i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>fn(i);return b}))}
function active(id,n){[...$(id).children].forEach((b,j)=>b.setAttribute('aria-pressed',j===n))}
function player(id,on){$(id).innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(on?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12L6 21Z')+'"/></svg>';$(id).setAttribute('aria-label',on?'暂停':id==='movie'?'播放动画':'播放推演')}
// A single playhead drives the drawing, subtitles and map. Pausing freezes real frames.
function render(force=false){
 const n=Math.min(2,Math.floor(cursor/part)), inScene=n!==frame;
 if(force||inScene){
  frame=n;
  active(people?'panels':'ticks',frame);
  if(people){
   $('dialogue').textContent=role(actor)[3][frame];
   film.setAttribute('aria-label',cast[actor][0]+' · '+stories[shot].chapters[frame]);
  }else{
   const p=places[district];
   $('caption').textContent=p.steps[frame];
   $('mapLabel').textContent=moments[district][frame];
   const marker=$('pins').children[p.path[frame+1]];
   [...$('pins').children].forEach(b=>b.classList.toggle('lit',b===marker));
   $('event').textContent='情景推演　/　'+p.event+'　·　'+stageNames[frame];
   film.setAttribute('aria-label',p.name+' · '+p.steps[frame])
  }
 }
 if(people){
  const clock='00:'+String(Math.floor(cursor/1000)).padStart(2,'0')+' / 00:18';
  if($('counter').textContent!==clock)$('counter').textContent=clock
 }else{
  time=cursor;
  if(!inspecting){
   const f=Math.min(1,Math.max(0,(cursor-3900)/3700)),g=Math.min(1,Math.max(0,(cursor-10100)/3900));
   const op=[1-.93*f,1-.93*f,f*(1-.54*g),g];
   [...$('routes').children].forEach((r,i)=>r.style.opacity=op[i]);
   if(!reduce)$('flow').setCurrentTime(cursor/1000);
  }
 }
 slider.value=String(cursor);
 slider.style.setProperty('--p',cursor/duration*100+'%');
 slider.setAttribute('aria-valuetext',Math.floor(cursor/1000)+' 秒，'+(people?stories[shot].chapters[frame]:stageNames[frame]));
 Riverside.draw(film,people?'story':inspecting?'focus':'harbor',district,actor,cursor)
}
function tick(now){
 if(!playing||document.hidden)return;
 if(!stamp)stamp=now;
 cursor=(cursor+Math.max(0,now-stamp))%duration;stamp=now;
 if(now-lastDraw>=31){render();lastDraw=now}
 raf=requestAnimationFrame(tick)
}
function stop(){
 cancelAnimationFrame(raf);stamp=0;playing=false;
 document.body.classList.remove('running');
 player(control.id,false)
}
function play(){
 if(playing||!$('sheet').hidden)return;
 if(cursor>=duration)cursor=0;
 playing=true;document.body.classList.add('running');player(control.id,true);
 stamp=0;raf=requestAnimationFrame(tick)
}
function toggle(){if(playing){stop();remember()}else play()}
function seek(ms,freeze=false){
 if(freeze)stop();stamp=0;cursor=ms;render(true);remember()
}
function fit(){Riverside.resize(film);render(true)}
function run(){
 stop();fit();remember();if(!reduce)play()
}
function fitRoom(){
 // The outer V42 page sizes its iframe to its content, so use the real viewport.
 const h=host?parent.innerHeight:innerHeight;
 document.documentElement.style.setProperty('--room',Math.min(1540,Math.max(820,(h-(host?352:306))*2))+'px')
}
fitRoom();
function wire(){
 const room=host?parent:window;
 room.addEventListener('resize',fitRoom);
 window.addEventListener('pagehide',()=>room.removeEventListener('resize',fitRoom));
 window.addEventListener('pageshow',()=>room.addEventListener('resize',fitRoom));
 control.onclick=toggle;
 slider.oninput=()=>seek(+slider.value,true);
 document.addEventListener('visibilitychange',()=>{
  if(!playing)return;
  stamp=0;cancelAnimationFrame(raf);
  if(!document.hidden)raf=requestAnimationFrame(tick)
 });
 new ResizeObserver(fit).observe(film);
 window.addEventListener('pageshow',e=>{if(e.persisted){fit();if(!reduce)play()}});
 film.onclick=toggle;
 document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&$('sheet').hidden&&!e.repeat&&!e.target.closest('button,a,summary,select,input')){
   e.preventDefault();toggle()
  }
 })
}

const stageNames=['原有路径','冲击发生','重新组织'];
function fact(i){
 const [title,note,rows,unit,limit,label,url]=places[i].facts,extra=places[i].extra;
 let lo=Math.min(0,...rows.map(r=>r[1])),hi=Math.max(0,...rows.map(r=>r[1])),span=hi-lo;
 return '<h3>'+title+'</h3><p>'+note+'</p>'+rows.map(([name,n])=>'<div class="datum"><span>'+name+'</span><div class="rail" aria-hidden="true"><i class="'+(n<0?'neg':'')+'" style="left:'+((Math.min(n,0)-lo)*100/span)+'%;width:'+Math.abs(n)*100/span+'%"></i><u style="left:'+(-lo*100/span)+'%"></u></div><b style="color:var(--'+(n<0?'gold':'sea')+')">'+(unit==='%'&&n>0?'+':'')+n+unit+'</b></div>').join('')+
 (!rows.length?'<p>2021　线上购票增加适老功能</p><p>2024　多部门提出优化窗口人工服务</p>':'')+
 '<details><summary>依据与局限　·　'+label+'</summary><p>'+limit+'</p>'+link(url,label)+(extra?'<p>'+extra[0]+' · '+extra[1]+'</p>'+link(extra[3],extra[2]):'')+'</details>'
}
function pathBetween(a,b,curve){
 const [x,y]=places[a].at,[u,v]=places[b].at;
 return 'M'+x*10+','+y*5+' Q'+((x+u)*5)+','+((y+v)*2.5+curve)+' '+u*10+','+v*5
}
function routeArt(){
 const [a,b,c,d]=places[district].path;
 const steps=[[a,b,-74],[b,c,70],[a,c,-50],[c,d,-76]];
 const colors=['#ffcb79','#8be2fc','#bcbbff','#7bf7de','#ffb7cb'];
 $('routes').innerHTML=steps.map(([s,t,h],i)=>{
  const p=pathBetween(s,t,h),color=i===3?'#91ffdf':i<2?'#ffdfa2':colors[lens];
  return '<g><path d="'+p+'" stroke="#031120" stroke-width="7" opacity=".48" fill="none"/><path d="'+p+'" fill="none" stroke="'+color+'" stroke-width="7" filter="url(#glow)" opacity=".65"/><path d="'+p+'" fill="none" stroke="'+color+'" stroke-width="2.7" '+(i===3?'stroke-dasharray="8 7"':'')+'/>'+
  [0,1,2].map(j=>'<circle r="4.1" stroke="'+color+'" stroke-width="2.3" fill="white">'+(reduce?'':'<animateMotion path="'+p+'" dur="3.6s" begin="-'+j*1.2+'s" repeatCount="indefinite"/>')+'</circle>').join('')+'</g>'
 }).join('');
 $('flow').pauseAnimations();
 if(reduce)$('routes').querySelectorAll('circle').forEach(c=>c.remove());
}
function selectPlace(i){
 district=i;const p=places[i];
 if(!p.roles.includes(actor))actor=p.roles[0];
 $('world').classList.toggle('inspecting',inspecting);
 $('page').classList.toggle('compact',inspecting);
 active('locations',inspecting?district+1:0);active('pins',i);active('views',lens);
 [...$('pins').children].forEach((b,j)=>{
  b.querySelector('span').innerHTML='<b></b>'+ (lens===0?places[j].name:districtsByLens[lens][j]);
  b.setAttribute('aria-label',places[j].name+' · '+places[j].event+' · 播放现场')
 });
 $('onMap').textContent=lenses[lens]+'　/　'+p.views[lens].join('　→　');
 $('headline').textContent=p.title;
 $('angle').textContent='同一件事　 /　 不同的人';
 $('contrast').textContent=prompts[i][actor];
 $('other').innerHTML=p.roles.map(j=>'<button data-role="'+j+'">'+cast[j][0]+' ↗</button>').join('');
 $('other').querySelectorAll('button').forEach(b=>b.onclick=()=>{actor=+b.dataset.role;pageTo(true)});
 $('fact').innerHTML=fact(i);$('into').textContent='走进'+cast[actor][0]+'的故事　→';
 routeArt();fit();remember()
}
function initWorld(){
 $('world').hidden=false;
 const enter=i=>{
  inspecting=i>=0;
  if(inspecting){cursor=0;actor=places[i].roles[0]}
  selectPlace(inspecting?i:district);if(!reduce)play()
 };
 buttons('locations',['全景','课堂','工厂','创业','办公','车站'],i=>enter(i-1));
 buttons('views',lenses,i=>{lens=i;selectPlace(district)});
 buttons('ticks',stageNames,i=>seek(i*part));
 buttons('pins',places.map(p=>p.name),enter);
 [...$('pins').children].forEach((b,i)=>{const p=places[i];b.className='pin';b.style.left=p.at[0]+'%';b.style.top=p.at[1]+'%';b.innerHTML='<span><b></b>'+p.name+'</span>'});
 $('into').onclick=()=>pageTo(true);
 selectPlace(district);wire();run()
}
function role(i,d=district){
 const c=cast[i],v=variants[d+'-'+i];return v?[c[0],c[1],d,v.slice(0,3),...v.slice(3)]:c
}
const stories=[
 [0,5,'空白的第一行','跟着写','换道题','找条件'],
 [0,6,'那句听懂了','做对了','再试一次','换你教我'],
 [0,2,'下课以后','移动顶点','看向台下','调换条件'],
 [1,1,'交班之前','产线联网','异常出现','追到现场'],
 [1,4,'再抄一遍','自动记录','手抄交班','对照两表'],
 [2,0,'首单之前','原型跑通','同类涌现','等到天亮'],
 [2,3,'简历之外','带上作品','面试追问','翻出旧稿'],
 [2,1,'演示之后','新系统','看演示','试跑工单'],
 [3,4,'省下的两小时','提前完成','再改三版','天黑了'],
 [3,3,'我的判断','助手起草','发现偏差','核对原稿'],
 [3,0,'第二次求助','快速回复','客户存疑','问题重现'],
 [4,7,'离发车还有一刻钟','赶到车站','反复确认','去问一问'],
 [4,6,'替他买的票','替他订票','电话求助','找出凭据']
].map(([d,i,title,...chapters])=>({d,i,title,chapters}));
const two=n=>String(n).padStart(2,'0');
function goEpisode(k){
 const s=stories[(k+stories.length)%stories.length];showStory(s.i,s.d)
}
function showStory(i,d=district){
 if(!places[d].roles.includes(i))d=cast[i][2];
 if(d!==district)time=0;
 actor=i;district=d;cursor=0;
 shot=stories.findIndex(s=>s.i===i&&s.d===d);
 const s=stories[shot], [name,,,lines,have,need]=role(i);
 active('portraits',actor);
 $('storyNum').textContent=two(shot+1)+' / '+stories.length;
 $('episode').textContent=s.title;
 $('cutSelect').selectedIndex=shot;
 $('return').textContent='←  '+places[d].event;
 buttons('panels',s.chapters,j=>seek(j*part));
 [...$('panels').children].forEach((b,n)=>{
  b.className='frame';b.setAttribute('aria-label','第'+(n+1)+'幕，'+s.chapters[n]+'，'+lines[n]);
  b.innerHTML='<em>0'+(n+1)+'</em>'+s.chapters[n]
 });
 $('cut').innerHTML='<div class="paths"><span>'+have+'</span><i class="break" aria-label="与目标之间的断裂"></i><b>'+need+'</b></div><button class="primary" id="investigate">看断在哪里　↗</button>';
 $('investigate').onclick=()=>investigate(i);
 turn=0;recommend();run()
}
function initPeople(){
 $('people').hidden=false;$('page').classList.add('compact');
 buttons('portraits',cast.map(c=>c[0]),i=>showStory(i));
 [...$('portraits').children].forEach(b=>b.className='actor');
 $('cutSelect').replaceChildren(...stories.map((s,k)=>new Option(two(k+1)+'　'+cast[s.i][0]+' · '+s.title,k)));
 $('cutSelect').onchange=e=>goEpisode(+e.target.value);
 $('prev').onclick=()=>goEpisode(shot-1);
 $('next').onclick=()=>goEpisode(shot+1);
 $('return').onclick=()=>pageTo(false);
 $('rotate').onclick=()=>{turn++;recommend()};
 $('library').onclick=library;
 $('expand').hidden=!document.fullscreenEnabled;
 $('expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await $('theater').requestFullscreen()}
  catch{$('expand').hidden=true}
 };
 document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  $('expand').title=full?'退出全屏':'全屏';
  $('expand').setAttribute('aria-label',$('expand').title);
  fit()
 });
 showStory(actor);wire()
}

function brief(key,value){return '<div class="brief"><small>'+key+'</small><p>'+value+'</p></div>'}
function investigate(i){
 const [name,ep,home,lines,have,need,ask,counter]=role(i);
 openSheet('待验证的需求　/　'+name,$('episode').textContent,brief('当事人的问题',prompts[district][i])+brief('已经拥有',have)+brief('还缺什么',need)+brief('去现场怎么问',ask)+brief('什么会改变判断',counter)+'<div class="muted">人物为创作情景。谁愿意付费、愿意付多少，尚未得到确认。</div><details><summary>这件事背后的世界变化</summary>'+fact(district)+'</details><div class="actions"><button class="primary" id="draft">看一份交付草案</button></div>');
 $('draft').onclick=()=>idea(keyFor(i))
}
function fitSheet(){
 if($('sheet').hidden||!host)return;
 const box=frameElement.getBoundingClientRect(),top=Math.max(0,-box.top+(parent.document.querySelector('body>header')?.offsetHeight||0)),bottom=Math.min(box.height,parent.innerHeight-box.top);
 $('sheet').style.top=top+'px';$('sheet').style.bottom=Math.max(0,box.height-bottom)+'px';
 $('sheet').querySelector('section').style.maxHeight=Math.max(180,bottom-top-24)+'px'
}
function openSheet(label,title,html){
 if($('sheet').hidden){lastFocus=document.activeElement;resumeSheet=playing}
 stop();
 $('sheetBody').innerHTML='<small>'+label+'</small><h2 id="sheetTitle">'+title+'</h2>'+html;
 $('sheet').hidden=false;fitSheet();$('sheet').querySelector('section').scrollTop=0;
 $('sheet').querySelector('.close').focus({preventScroll:true});
 if(host){parent.addEventListener('scroll',fitSheet);parent.addEventListener('resize',fitSheet)}
}
function closeSheet(){
 $('sheet').hidden=true;lastFocus?.focus({preventScroll:true});
 if(resumeSheet)play();
 resumeSheet=false;
 if(host){parent.removeEventListener('scroll',fitSheet);parent.removeEventListener('resize',fitSheet)}
}
$('sheet').querySelector('.close').onclick=$('sheet').querySelector('.shade').onclick=closeSheet;
window.addEventListener('pagehide',()=>{resumeSheet=false;stop();remember();if(!$('sheet').hidden)closeSheet()});
document.addEventListener('keydown',e=>{
 if(!$('sheet').hidden){
  if(e.key==='Escape')closeSheet();
  if(e.key==='Tab'){
   const options=[...$('sheet').querySelectorAll('button,a,summary')].filter(n=>n.getClientRects().length);
   if(e.shiftKey&&document.activeElement===options[0]){e.preventDefault();options.at(-1).focus()}
   else if(!e.shiftKey&&document.activeElement===options.at(-1)){e.preventDefault();options[0].focus()}
  }
 }else if(people&&e.target.closest('.frame')&&['ArrowRight','ArrowLeft'].includes(e.key)){
   seek(((frame+(e.key==='ArrowRight'?1:2))%3)*part,true);$('panels').children[frame].focus({preventScroll:true})
 }
});
const day=()=>Math.floor((Date.now()+28800000)/86400000);
const pool=seeds.flat();
const extraKeys=Object.keys(contextualSeeds);
pool.push(...Object.values(contextualSeeds));
const keyFor=i=>extraKeys.includes(district+'-'+i)?16+extraKeys.indexOf(district+'-'+i):i*2+day()%2;
const who=k=>k<16?k>>1:+extraKeys[k-16].split('-')[1];
const where=k=>k<16?cast[who(k)][2]:+extraKeys[k-16].split('-')[0];
const nonempty=()=>Object.keys(picks).filter(k=>pool[k]&&picks[k]);
function recommend(){
 const today=day(),offset=(today*5+actor)%16;
 const ranking=Array.from({length:16},(_,i)=>(offset+i*7)%16);
 const order=[keyFor(actor),...ranking.filter(k=>who(k)!==actor),...extraKeys.map((_,j)=>j+16),...ranking];
 const ids=[...new Set(order)].filter(k=>!picks[k]);
 const batch=ids.length?Array.from({length:Math.min(2,ids.length)},(_,n)=>ids[(turn*2+n)%ids.length]):[];
 $('ideas').innerHTML=batch.map((k,n)=>{
  const i=who(k);return '<button class="idea" data-seed="'+k+'"><em>0'+(n+1)+'</em><span><small>'+cast[i][0]+'　·　交付设想</small><strong>'+pool[k][0]+'</strong><span class="muted">看怎么来的　↗</span></span></button>'
 }).join('')||'<p>这组设想都已处理。可以在「我的取舍」里恢复。</p>';
 $('ideas').querySelectorAll('button').forEach(b=>b.onclick=()=>idea(+b.dataset.seed));
 $('rotate').hidden=ids.length<=2;$('daily').textContent='北京时间 '+new Date(today*86400000).toISOString().slice(0,10)+'　·　按当前人物与日期从策划库轮换。取舍保存在此浏览器。'
}
function saveChoice(k,v){
 if(v) picks[k]=v;else delete picks[k];
 const ok=write('choices',picks,'localStorage');
 recommend();return ok
}
function idea(k){
 const [title,trial,outcome]=pool[k],i=who(k),c=role(i,where(k)),p=places[where(k)];
 openSheet('灵感来自哪里　 /　 '+c[0],title,brief('01　世界变化 · '+p.name,p.steps[1])+brief('02　可能的断裂',c[4]+'，仍不等于'+c[5]+'。')+brief('03　试着交付',trial+'。')+brief('04　如何验收',outcome+'。')+'<div class="actions"><button class="primary" id="keep">值得试试</button><button id="shelve">暂时放弃</button><button id="seeCase">看人物</button></div>');
 const decide=v=>{const ok=saveChoice(k,v);closeSheet();$('notice').textContent=ok?'已记入「我的取舍」':'仅本次打开有效';$('notice').hidden=false;setTimeout(()=>$('notice').hidden=true,2100)};
 $('keep').onclick=()=>decide('值得试试');$('shelve').onclick=()=>decide('暂时放弃');
 $('seeCase').onclick=()=>{closeSheet();district=where(k);showStory(i);$('portraits').scrollIntoView({block:'start'})}
}
function library(){
 openSheet('本机记录','我的取舍',nonempty().map(k=>'<div class="line"><button data-k="'+k+'">'+pool[k][0]+'</button><small>'+esc(picks[k])+'</small><button data-undo="'+k+'">恢复</button></div>').join('')||'<p>还没有做过选择。</p>');
 $('sheetBody').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>idea(+b.dataset.k));
 $('sheetBody').querySelectorAll('[data-undo]').forEach(b=>b.onclick=()=>{saveChoice(+b.dataset.undo,null);turn=0;library()})
}
$('signals').ontoggle=async()=>{
 if(!$('signals').open||$('notes').textContent)return;
 $('notes').textContent='正在读取工作台快照…';
 try{
 const res=await fetch('../data/'+(people?'needs05':'insight')+'.json',{cache:'no-store'});if(!res.ok)throw Error();
 const data=await res.json(),pack=data.pack||data;
 const rows=people?pack.needs.flatMap(n=>n.evidence||[]):pack.signals;
 const used=new Set();const list=rows.filter(r=>{if(!r.url||used.has(r.url))return false;used.add(r.url);return true}).slice(0,6);
 $('notes').innerHTML='<small>已有快照　·　'+esc(pack.date)+'</small><p>以下是待核实的线索，独立于上面的案例。'+(people?esc(pack.honesty?.sample_bias):'同一渠道的多条投稿不能当成独立印证。')+'</p>'+list.map(r=>link(r.url,r.title||r.src)).join('');
 }catch{$('notes').textContent='本次未读取到工作台快照。案例中的研究出处仍可打开。'}
};
if(people){
 initPeople();
 let shown=day();setInterval(()=>{if(day()!==shown){shown=day();turn=0;recommend()}},60000)
}else initWorld();

