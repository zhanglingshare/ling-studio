'use strict';
(()=>{
const $=id=>document.getElementById(id);
const {cases,run}=ShiftCases;
const forward=document.documentElement.className==='future';
const baseURL=new URL(location.href);
let host;
try {if(window!==parent&&parent.location.origin===location.origin&&window.frameElement?.id==='city-view') host=parent}catch{}
const query=new URL(host?host.location.href:location.href).searchParams;

const read=(key)=>{try{return sessionStorage.getItem('shift.'+key)}catch{return null}};
const keep=(key,value)=>{try{sessionStorage.setItem('shift.'+key,value)}catch{}};
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const icons={right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',play:'M6 4v16l13-8z',pause:'M7 5v14M17 5v14',x:'M6 6l12 12M18 6 6 18',map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',restart:'M4 5v6h6M4 11a8 8 0 1 1 2 7',down:'M5 9l7 7 7-7'};
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?3:1.7)+'" stroke-linejoin="round" stroke-linecap="round"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const stamp=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
let paused=false,c,b,step=-1,playing=false,frame=0,pos=0,flags=[true,false],school=0,cityFrame=0;
const time=m=>stamp(c.start+m);
const modal=$('window');

$('title').textContent=forward?'天下大势':'众生所困';
$('number').textContent=forward?'05':'04';
$('places').innerHTML=cases.map(o=>'<button data-case="'+o.id+'">'+o.name+'</button>').join('');
$('places').onclick=e=>{const button=e.target.closest('[data-case]');if(button)choose(button.dataset.case,true)};
function choose(id,manual=false){
 pause();
 c=cases.find(x=>x.id===id)||cases[0];b=run(c);
 keep('case',c.id);
 if(manual){
   const target=host||window,url=new URL(target.location.href);
   url.searchParams.set('scene',c.id);url.searchParams.delete('story');
   try{target.history.replaceState(target.history.state,'',url)}catch{}
 }
 document.querySelectorAll('[data-case]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.case===c.id));
 document.querySelectorAll('[data-tag]').forEach(el=>el.textContent=c.tag);
 document.title=$('title').textContent+' · '+c.tag;
 if(!forward)setup4();else setup5();
 if(manual)window.scrollTo(0,0);
}
function jump(practice=false){
 pause();keep('case',c.id);
 if(host){
   const url=new URL(host.location.href);
   url.searchParams.delete('practice');
   if(practice===true)url.searchParams.set('practice','1');
   host.history.replaceState(host.history.state,'',url);
   if(url.searchParams.has('story')||url.searchParams.has('scene')){
    url.searchParams.delete('story');url.searchParams.set('scene',c.id);
    try{host.history.replaceState(host.history.state,'',url)}catch{}
   }
   host.location.hash=forward?'observe':'decompose'
 }else{
   baseURL.searchParams.set('view',forward?'04':'05');baseURL.searchParams.set('scene',c.id);location.href=baseURL
 }
}
$('jump').onclick=$('back').onclick=jump;
function setup4(){
 const s=c.title;
 $('title4').innerHTML=s[0]+'<br><em>'+s[1]+'</em>'+s[2];
 $('seek').max=b.total;
 $('sceneImage').className=c.sprite?'second':'first';
 $('sceneImage').style.setProperty('--row',c.row*100/3+'%');
 $('start').textContent=time(0)+' '+c.startLabel;
 $('finish').textContent=time(b.total)+' '+c.endLabel;
 $('lengths').innerHTML=b.parts.map((n,i)=>'<div class="m'+i+'" style="width:'+n/b.total*100+'%"></div>').join('');
 $('moments').innerHTML=c.steps.map((s,i)=>'<button class="m'+i+'"><span>'+s+'</span><strong>'+b.parts[i]+' <small>分钟</small></strong></button>').join('');
 [...$('moments').children].forEach((btn,i)=>btn.onclick=()=>seek([Math.floor(b.first/2),c.middle,b.first+b.middle+Math.floor(b.last/2)][i]));
 $('jump').innerHTML=(host?'去 05 看战略情报':'去 05 '+c.action)+icon('right');
 step=-1;paused=false;showPlay();
 $('mobileTitle').innerHTML=$('title4').innerHTML;
 move(c.middle);
}
function move(v){
 pos=v;const m=Math.floor(v),j=m<b.first?0:m<b.first+b.middle?1:m<b.total?2:3;
 $('seek').value=m;
 $('seek').setAttribute('aria-valuetext',time(m)+' '+(c.steps[j]||c.endLabel));
 $('rail').style.setProperty('--at',v/b.total*100+'%');
 $('clock').textContent=time(m);
 const spent=j===0?m:j===1?m-b.first:j===2?m-b.first-b.middle:m;
 $('elapsed').textContent=(j===3?'共用':c.steps[j]+' · 已用')+' '+spent+' 分钟';
 if(step===j)return;
 step=j;
 const s=c.scenes[j];
 $('sceneImage').style.setProperty('--col',Math.min(2,j)*50+'%');
 $('stamp').textContent=j===3?'完成':'0'+(j+1)+'  /  03';
 $('actor').textContent=s[0];$('doing').textContent=j===3?c.endLabel:c.steps[j];
 $('speech').textContent=s[1];$('note').textContent=s[2];
 $('poster').dataset.step=j;
 [...$('moments').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===j));
 if(!reduced){
  $('sceneImage').animate([{opacity:.43},{opacity:1}],{duration:300});
  $('speech').animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:270})
 }
}
function seek(m){pause();move(m);paused=m>0&&m<b.total;showPlay()}
$('seek').oninput=e=>seek(+e.target.value);
function showPlay(){
 let mid=paused&&pos>0&&pos<b?.total;
 $('play').innerHTML=playing?icon('pause')+'暂停':mid?icon('play')+'继续':icon('play')+'回放 9 秒';
 $('hint').textContent=playing?'回放中 · 可拖动':'拖动时间，回看经过';
 $('now').classList.toggle('playing',playing)
}
function pause(){
 if(!playing)return;
 cancelAnimationFrame(frame);playing=false;
 paused=true;showPlay()
}
function play(){
 if(playing){pause();return}
 const from=paused&&pos<b.total?pos:0;
 paused=false;playing=true;showPlay();
 const start=performance.now();
 function tick(now){
   const v=Math.min(b.total,from+(now-start)*b.total/9000);
   move(reduced?Math.floor(v):v);
   if(v>=b.total){pause();paused=false;showPlay()}else frame=requestAnimationFrame(tick)
 }
 tick(start)
}
$('play').onclick=play;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function setup5(){
 flags=[true,false];school=0;
 $('recap').textContent=c.direct;
 $('title5').innerHTML=c.question.replace('，','，<br>');
 $('goal').textContent=c.goal;
 $('bigq').textContent=c.future;
 $('key').innerHTML=c.steps.map((s,i)=>'<span class="m'+i+'">'+s+'</span>').join('');
 for(const name of ['original','trial']){
  $(name).innerHTML='<div class="barhead"><b>'+(name==='trial'?'改完后':'原来')+'</b><span></span></div><div class="track" role="img"><i class="m0"></i><i class="m1"></i><i class="m2"></i><div class="saved"></div></div>';
 }
 bar('original',b);update();
}
function bar(name,a){
 const el=$(name),line=el.lastElementChild;
 el.querySelector('.barhead span').innerHTML=time(a.total)+' '+c.endLabel+'　<b>'+a.total+' 分钟</b>';
 line.setAttribute('aria-label',c.steps.map((s,i)=>s+a.parts[i]+'分钟').join('，')+'，省下'+a.saved+'分钟');
 [...line.querySelectorAll('i')].forEach((part,i)=>{
   const n=a.parts[i];
   part.style.width=100*n/b.total+'%';
   part.textContent=n>0?n:'';
   part.classList.toggle('narrow',n/b.total<.075);
 });
 line.lastElementChild.textContent=a.saved?'省 '+a.saved+' 分':'';
 line.lastElementChild.classList.toggle('narrow',a.saved/b.total<.16);
}
function speak(){
 let text=c.views[school][Number(flags[1])];
 if(!flags[0]&&flags[1]&&school===2)text='只改这一件事，换个'+(c.id==='family'?'孩子':'人')+'还管用吗？';
 $('remark').textContent='“'+text+'”';
 [...$('schools').children].forEach((el,i)=>el.setAttribute('aria-pressed',school===i));
 if(!reduced)$('remark').animate([{transform:'translateY(5px)',opacity:.3},{transform:'none',opacity:1}],{duration:270});
}
function update(){
 const a=run(c,...flags),i=+flags[0]+2*flags[1];
 bar('trial',a);$('minutes').textContent=a.saved;
 [...$('factors').children].forEach((el,i)=>{
   const [key,what]=c.changes[i],n=i?a.ready:a.first;
   el.innerHTML='<b>'+key+'</b><span>'+what+' <strong>'+(c.gate?time(n):n+' 分钟')+'</strong></span><i></i>';
   el.setAttribute('aria-checked',flags[i]);
   el.setAttribute('aria-label',key+'，'+what+(c.gate?time(n):n+'分钟'))
 });
 $('finding').textContent=c.responses[i];
 speak()
}
[...$('factors').children].forEach((el,i)=>el.onclick=()=>{flags[i]=!flags[i];update()});
[...$('schools').children].forEach((el,i)=>el.onclick=()=>{school=i;speak()});
function open(title,inner){
 pause();cancelAnimationFrame(cityFrame);
 $('topic').textContent=title;$('content').innerHTML=inner;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0
}
function close(){modal.close()}
modal.onclose=()=>{cancelAnimationFrame(cityFrame);modal.classList.remove('map')};
$('close').onclick=close;
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
$('clue').onclick=()=>{
 const t=c.steps;
 open('卡在哪儿？','<p class="tag">'+c.name+'　/　'+c.tag+'</p><div class="chain">'+t.map((s,i)=>'<button data-index="'+i+'" class="m'+i+'"><span>'+s+'</span><b>'+b.parts[i]+' 分钟</b></button>').join('')+'</div><h3>最久的是「'+t[1]+'」</h3><p>'+c.scenes[1][2]+'</p><h3>先问当事人</h3><p>'+c.views[3][0]+'</p><button id="try" class="main">'+c.action+icon('right')+'</button>');
 $('try').onclick=()=>{close();jump(true)};
 modal.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>{close();$('moments').children[+el.dataset.index].click()})
};
$('math').onclick=()=>{
 const selected=+flags[0]+2*flags[1];
 open('四种做法，放在一起比','<p>'+c.premise+'</p>'+['保持原样','只改第一项','只改第二项','两项都改'].map((label,i)=>{
 const value=run(c,i%2===1,i>1);
 const name=i===1?c.changes[0][0]:i===2?c.changes[1][0]:label;
 return '<button data-both="'+i+'" aria-pressed="'+(i===selected)+'" class="version"><span>'+name+'</span><strong>'+value.total+' 分钟</strong><small>'+c.steps.map((k,j)=>k+' '+value.parts[j]).join(' ＋ ')+'</small></button>';
 }).join('')+'<p class="tag">点选一种做法即可切换。数字为假设，实际效果需要现场验证。</p>');
 modal.querySelectorAll('[data-both]').forEach(el=>el.onclick=()=>{const i=+el.dataset.both;flags=[i%2===1,i>1];update();close()})
};
$('openings').onclick=()=>{
 open('能帮他做什么？','<p class="tag">可以先试这两件事</p><h3>'+c.future+'</h3><div class="fork"><b>'+c.trade[0]+'</b><div><span>'+c.trade[1]+'</span><span>'+c.trade[2]+'</span></div></div>'+c.offers.map(([title,detail],i)=>'<article><h3>0'+(i+1)+'　'+title+'</h3><p>'+detail+'</p></article>').join('')+'<button class="main" id="ask">回到学宫，听听不同意见</button>');
 $('ask').onclick=()=>{close();school=2;speak();$('schools').children[school].focus()}
};
$('ideas').onclick=$('openings').onclick;
$('atlas').onclick=()=>{
 modal.classList.add('map');
 open('同一座城，五件烦心事','<div class="city"><canvas id="river" aria-hidden="true"></canvas>'+cases.map((x,i)=>'<button data-pick="'+x.id+'" style="left:'+x.pin[0]+'%;top:'+x.pin[1]+'%">'+x.name+'</button>').join('')+'</div><div class="storylist">'+cases.map(x=>'<button data-pick="'+x.id+'"><small>'+x.where+'</small><span>'+x.scenes[1][1]+'</span>'+icon('right')+'</button>').join('')+'</div>');
 modal.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{choose(el.dataset.pick,true);close()});
 const cv=$('river');
 const draw=t=>{
   if(!modal.open||!cv.isConnected||!window.Riverside)return;
   Riverside.resize(cv);Riverside.draw(cv,'harbor',0,0,reduced?6600:t%18000);
   if(!reduced)cityFrame=requestAnimationFrame(draw)
 };
 if(window.Riverside)draw(performance.now());else{
   const file=document.createElement('script');file.src='../city/film.js?v=impact5';file.onload=()=>draw(performance.now());document.head.append(file)
 }
};
choose(query.get('scene')||read('case'));
$('askClue').onclick=$('clue').onclick;
if(forward)document.querySelector('.stars').innerHTML=Array.from({length:42},(_,i)=>'<i style="--x:'+(i*43%100)+'%;--d:'+(7+i%9)+'s;--delay:-'+(i*3%11)+'s"></i>').join('')
})();
