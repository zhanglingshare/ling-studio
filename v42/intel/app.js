'use strict';
(()=>{
const $=id=>document.getElementById(id),sim=document.documentElement.className==='sim';
let host=window;
try{if(window.frameElement?.id==='city-view'&&parent.location.origin===location.origin)host=parent}catch{}
const url=()=>new URL(host.location.href);
const panel=$('panel'),fmt=n=>n.toLocaleString('en-US'),num=(n,unit)=>'<b>'+fmt(n)+'</b>'+unit;
const text=(id,v)=>$(id).textContent=v,html=(id,v)=>$(id).innerHTML=v;
let key,story,power,inputs,model,prev={};
const save=(k,v)=>{try{sessionStorage.setItem('strategy.'+k,v)}catch{}};
const read=k=>{try{return sessionStorage.getItem('strategy.'+k)}catch{return null}};
function go(dest){
 if(panel.open)panel.close();
 const u=url();u.searchParams.delete('story');u.searchParams.delete('practice');u.searchParams.delete('cases');u.searchParams.delete('legacy');
 if(dest==='archive')u.searchParams.set('cases','1');
 u.searchParams.set('intel',key);
 if(host===window&&dest!=='archive'){u.searchParams.set('view',dest==='lab'?'06':'05');location.href=u;return}
 if(host===window){location.href='../?cases=1#fusion';return}
 u.hash=dest==='brief'?'decompose':'fusion';host.location.href=u.href
}
function choose(id,manual=false){
 key=Object.prototype.hasOwnProperty.call(stories,id)?id:'power';story=stories[key];power=key==='power';save('topic',key);
 if(manual){const u=url();u.searchParams.set('intel',key);try{host.history.replaceState(host.history.state,'',u.href)}catch{}}
 document.body.dataset.topic=key;
 document.querySelectorAll('[data-topic-id]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.topicId===key));
 text('stamp',edition+'　·　'+(power?'能源经济':'学术制度')+'　/　'+(sim?'条件推演':'公开资料研判'));
 if(sim)setup();else brief();
 document.title=story.short+' · '+(sim?'战略推演':'战略情报');
 if(manual)window.scrollTo(0,0);
}
function brief(){
 html('art',panorama(power));text('where',story.sector+'　 /　'+edition);html('headline',story.headline);
 ['lead','fig','unit','read','caption','conclusion'].forEach(k=>text(k,story[k]));
 text('fact',story.evidence);
 if(power){
  const bars=[['上年合计',11190,0],['买卖电净收入',3060,11190],['调频收入',-5160,9090],['本季合计',9090,0]];
  html('data','<div class="fall" role="img" aria-label="上年 11190，买卖电多 3060，调频少 5160，本季合计 9090 万澳元">'+bars.map(([name,v,y],i)=>'<div class="col c'+i+'"><div style="bottom:'+y/142.5+'%;height:'+Math.abs(v)/142.5+'%;--i:'+i+'"><strong>'+(i===1?'+':'')+fmt(v)+'</strong><i></i></div><span>'+name+'</span></div>').join('')+'</div>');
 }else{
  html('data','<div class="dots"><div class="papers" role="img" aria-label="上届按每100篇折算，约20篇未匹配互审人，其中约8篇涉及多投">'+Array.from({length:100},(_,i)=>'<i class="'+(i<8?'orange':i<20?'mint':'')+'" style="--i:'+Math.floor(i/10)+'"></i>').join('')+'</div><div class="dnote"><span>每 100 篇投稿中</span><b>约 20 篇</b>未匹配到互审人<b>其中约 8 篇</b>有作者参与多篇此类投稿</div></div>');
 }
}
const labelUnits=()=>power?['万','万','万']:['篇','人','份'];
function setup(){
 text('simtopic',story.sector);text('mode',power?'假设推演　 /　 检验上年基数':'假设推演　 /　 评审能力');
 html('question',story.question);text('explain',story.explain);text('units',power?'单位 · 万澳元':'单位 · 份评审');
 html('buttons',story.preset.map((s,i)=>'<button data-set="'+i+'">'+s+'</button>').join(''));
 html('knobs',story.vars.map(([k,min,max,step],i)=>'<label><span>'+story.labels[i]+'<output id="out'+i+'" for="range'+i+'"></output></span><input id="range'+i+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join(''));
 text('method','本期方法　 /　 '+story.method);
 text('save',host===window?'':'把方法存入 07　↗');$('save').hidden=host===window;
 html('compare',[0,1].map(i=>'<div class="bar"><div class="line"><b>'+(power?['上年同期','本季'][i]:['需要的评审','能完成的评审'][i])+'</b><strong id="sum'+i+'"></strong></div><div class="track"><div><i></i><i></i></div><em></em></div><div class="leg" id="leg'+i+'"></div></div>').join(''));
 inputs=Array.from($('knobs').querySelectorAll('input'));
 inputs.forEach(e=>e.oninput=()=>update());
 if(power){
  const track=$('compare').querySelectorAll('.track')[1];track.classList.add('target');
 }
 apply(prev[key]||story.defaults);
}
function apply(vals){inputs.forEach((e,i)=>e.value=vals[i]);update()}
function update(){
 const vals=inputs.map(e=>+e.value);prev[key]=vals;
 const [a,b,c]=vals;
 const preset=story.sets.findIndex(row=>row.every((v,i)=>v===vals[i]));
 [...$('buttons').children].forEach((el,i)=>el.setAttribute('aria-pressed',preset===i));
 inputs.forEach((el,i)=>{
  const label=fmt(vals[i])+labelUnits()[i];text('out'+i,label);el.setAttribute('aria-valuetext',label+(power?'澳元':''));
  el.style.setProperty('--val',(vals[i]-el.min)/(el.max-el.min)*100+'%');
 });
 model=power?Strategy.compare(c,b,a):Strategy.review(a,b,c);
 const {diff,threshold}=model;
 const [x,y]=power?[model.before,model.after]:[model.need,model.available];
 const top=power?18500:Math.max(x,y,300)*1.14;
 const same=diff===0;
 text('status',power?(preset===0?'公开数据 · 同比':'假设结果 · 同比'):'情景假设 · 非会议实测');
 const result=power?(same?'两季持平':diff<0?'少了':'多了'):(same?'刚好够用':diff<0?'还缺':'富余');
 $('total').dataset.sign=same?'flat':diff>0?'up':'down';
 html('total',result+(same?'':' <strong>'+fmt(Math.abs(diff))+'</strong> '+(power?'万澳元':'份')));
 [x,y].forEach((n,i)=>{
  text('sum'+i,fmt(n));
  const track=$('compare').querySelectorAll('.track')[i],row=track.firstElementChild;
  const one=power?(i?c:5820):n,two=n-one;
  row.style.width=n/top*100+'%';row.children[0].style.width=n?one/n*100+'%':'0';
  track.lastElementChild.style.left=x/top*100+'%';
  html('leg'+i,power?'<span>买卖电净收入 '+fmt(one)+'</span><span>调频 '+fmt(two)+'</span>':i?fmt(b)+' 人 × 每人 '+c+' 份':fmt(a)+' 篇 × 每篇 3 份');
 });
 const edge=power?y-5820:threshold;
 $('edge').hidden=power?(edge<0||edge>6500||same):(edge>160||edge===b);
 text('edge',power?'把上年调频费调到持平点　→':'试试最低所需人数　→');
 $('edge').onclick=()=>apply(power?[edge,b,c]:[a,edge,c]);
 if(power){
  html('limit',y>=5820?'两季持平的上年调频费为 '+num(y-5820,' 万澳元。'):'上年调频收入即使为零，本季仍较低。');
  text('reason',y<5820?'本季两项合计低于上年单靠买卖电得到的收入。':same?'把上年调频费再调低一点，结果就会反过来。':diff<0?'上年调频费再少 '+fmt(-diff)+' 万澳元就能追平。再低一点，本季收入就会更高。':'上年调频费再多 '+fmt(diff)+' 万澳元，两季就会持平。');
 }else{
  html('limit','至少需要 '+num(threshold,' 位合格审稿人。'));
  text('reason',diff<0?'按每人评 '+c+' 份计算，还要增加 '+(threshold-b)+' 人。只引入写作工具，无法补足这些评审。':'总量已够。还要核对研究方向是否匹配，能否避开利益冲突。');
 }
}
function show(title,content){
 text('title',title);html('body',content);if(!panel.open)panel.showModal();panel.scrollTop=0
}
const para=(title,message)=>'<section><h3>'+title+'</h3><p>'+message+'</p></section>';
function detail(i){
 
 const row=story.clues[i];
 [...$('matrix').children].forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
 html('reasoning',para(row[0],row[2]))
}
function open(kind){
 if(kind==='source'){
  show('证据与原文','<p>'+story.coverage+'</p>'+story.sources.map(([name,url,summary],i)=>'<section><a target="_blank" rel="noopener noreferrer" href="'+url+'">0'+(i+1)+'　'+name+' ↗</a><p>'+summary+'</p></section>').join('')+'<button data-open="matrix" class="primary">对照不同解释　→</button>');
 }else if(kind==='rule'){
  show('计算与边界',para('计算方法',story.calc)+para('哪些结论不能得出？',story.caveat)+'<button class="primary" data-open="source">查看数据出处　↗</button>');
 }else if(kind==='matrix'){
  show('哪种解释更站得住？','<p>竞争性假设分析　·　点一行，查看这条证据能排除什么。</p><div class="mhead"><span>证据</span>'+story.alternatives.map(s=>'<b>'+s+'</b>').join('')+'</div><div id="matrix">'+story.clues.map(([t,signs],i)=>'<button data-row="'+i+'"><b>'+t+'</b>'+signs.map(n=>'<span class="sg'+n+'">'+(n===0?'待定':n>0?'支持':'冲突')+'</span>').join('')+'</button>').join('')+'</div><div id="reasoning" aria-live="polite"></div><p>“待定”表示这条证据不能区分解释。不同解释可以同时成立，不按票数计算概率。</p><button data-open="source" class="link">核对证据原文 ↗</button>');
  detail(0)
 }else if(kind==='next'){
  show('什么会推翻判断？',para('当前研判',story.conclusion)+para('什么情况下要改判',story.revise)+para('下一次核对',story.next)+'<button class="primary" data-open="matrix">检查竞争性假设　→</button>');
 }else if(kind==='more'){
  show('本期与往期','<p>核对日期　'+edition+'。出现足以改变研判的规则调整、新数据或反例时再更新。</p><button class="menu" data-open="source">本期证据与原文　↗</button><button class="menu" data-open="matrix">竞争性假设分析　→</button><button class="menu" id="archive">往期 06 · 案例与收藏　→</button><a class="menu" target="_blank" rel="noopener" href="../people/index.html?view=05&v=41">往期 05 · 生活情景　↗</a>');
  $('archive').onclick=()=>go('archive')
 }
}
html('topics',Object.entries(stories).map(([id,s],i)=>'<button data-topic-id="'+id+'"><i>0'+(i+1)+'</i>'+s.label+'</button>').join(''));
$('topics').onclick=e=>{let el=e.target.closest('[data-topic-id]');if(el)choose(el.dataset.topicId,true)};
$('buttons').onclick=e=>{const el=e.target.closest('[data-set]');if(el)apply(story.sets[+el.dataset.set])};
$('reset').onclick=()=>apply(story.defaults);
$('back').onclick=()=>go('brief');$('go').onclick=()=>go('lab');
$('save').onclick=()=>{
 const ok=host.LingFront678?.keepMethod(key,story.method,story.review,story.caveat,story.short);
 if(ok){host.location.hash='knowledge'}else{text('save','未能保存，请检查本地存储权限')}
};
$('more').onclick=()=>open('more');
$('close').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}};
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-open],[data-row]');if(!t)return;
 if(t.dataset.open)open(t.dataset.open);else detail(+t.dataset.row)
});
html('name',sim?'<i>06</i>战略推演':'<i>05</i>战略情报');
choose(url().searchParams.get('intel')||read('topic'));
})();
