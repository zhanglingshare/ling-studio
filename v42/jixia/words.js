'use strict';
// 文案只读取当回合及历史。观点是情景拟写，无法读取未来，也不冒充古文或受访记录。
const {shocks,schools,N,F,M,END}=Jixia;
const face=(n)=>'<span class="face" style="background-position:'+((n%4)*100/3)+'% '+(n<4?'0':'100')+'%" aria-hidden="true"></span>';
const delta=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'持平';
const diff=(n,unit='')=>n===0?'不变':(n>0?'多':'少')+Math.abs(n)+unit;
const pad=n=>String(n).padStart(2,'0');
const family=['陶匠','坊主','行商','学徒'];
const places=['百工坊','稷下学宫','东市'];
const alias=['陶匠 · 石川','坊主 · 季云','行商 · 田叟','学徒 · 青禾'];
function subject(a,r,i) {
 let keys=i===1?a.shops:i===2?a.buyers:i===3?a.workers.slice(20):a.workers.slice(0,20);
 const pick=[(v)=>v.streak*2+Number(v.job<0&&r.workers[v.i].job>=0)*3-v.reserve*.01,
  (v)=>Number(v.bought)*5+Math.abs(v.n-r.shops[v.i].n)+Number(v.cash<=0)*6,
  (v)=>v.need-v.done+v.miss,
  (v)=>v.streak*3+Number(v.job<0&&r.workers[v.i].job>=0)*2-v.skill*.01][i];
 return keys.slice().sort((a,b)=>pick(b)-pick(a))[0].i;
}
function who(a,who,id) {
 const f=a.shops[id],b=a.buyers[id],w=a.workers[id];
 const name=alias[who].split(' · ')[0]+' · '+(id===[0,0,0,20][who]?alias[who].split(' · ')[1]:pad(who===3?id-19:id+1)+'号');
 let line,why,ask,cost,n,unit,field;
 if(who===1){
   line=f.cash<=0?'窑里的火灭了，欠下的账还在。':f.n===0?'这回没开工，旧账还得照付。':f.bought?'新机已经进了门，明天还得请几个人？':f.order>f.done?'收下的订单，还有 '+(f.order-f.done)+' 件没交齐。':'货是交齐了。下一批还找我吗？';
   why='我这座窑接了 '+f.order+' 件，雇了 '+f.n+' 人，烧出 '+f.out+' 件，验收通过 '+f.done+' 件。'+(f.bought?'本回合又花了 '+(+f.spent.toFixed(1))+' 钱购机。':f.gear?'工具在手，养活作坊还得看订单。':'我们还靠手作。');
   ask=f.done<f.out?'把退回的货拿来，师傅和买主一起验一次。':'让我先看下一批的订货单，再决定要不要添人。';
   cost='要我留人，淡季的工钱从哪儿出？';n=f.n;unit='人';field='这座窑的用工';
 }else if(who===2){
   line=b.miss?'有 '+b.miss+' 件货想买，老路子却下不了单。':b.need>b.done?'答应客人的货，还有 '+(b.need-b.done)+' 件没到手。':b.need?'单子交齐了，下回我还来。':'船空着。哪家肯先给我一份订单？';
   why='我向 '+b.src.length+' 家作坊下单 '+b.placed+' 件，拿到 '+b.done+' 件。'+(b.need>b.placed?'还有 '+(b.need-b.placed)+' 件无人接单。':'')+(b.miss?'另外 '+b.miss+' 件在报单时就被挡住了。':'交不齐的单子，会影响我下一回找谁。');
   ask=b.miss?'给老客留个能确认收单的地方，别让人白跑。':'让我知道哪家窑真的能按约交货。';
   cost='接单的人，肯为交不出的那部分货负责吗？';n=b.done;unit='件';field='这位行商收货';
 }else{
   const jr=who===3;
   line=w.job<0?(w.streak>1?'连着 '+w.streak+' 回没排上工，'+(jr?'跟谁学手艺？':'家里还能等几天？'):jr?'作坊不收学徒，我去哪里练手？':'今天没叫我开工，明日还有我的活吗？'):
     (jr?(a.s[2]?'样品交上去了，离开巧具我能做出来吗？':'今天进了窑，我想独自做完一件。'):w.prev===-1?'总算又有活干了，往后能稳住吗？':w.pay<14?'这回有工开，带回家的钱却少了。':'这一班有活，下一班还用得上我吗？');
   why=(w.job<0?'我这回没领到工钱。':'我在 '+pad(w.job+1)+' 号窑上工，这回领到 '+w.pay+' 钱。')+(jr?'和我一起学手艺的 12 人里，有 '+a.junior+' 人进了窑。': '全城 32 人里，有 '+a.stuck+' 人已连续两回或以上没活干。');
   ask=jr?'别只看我交的成品，给我一次独立上手的机会。':'让我知道下次开窑还缺什么手艺，去哪儿能学。';
   cost=jr?'只留一个名额，谁肯抽时间带我？':'今天分到了工，明天还能挣到足够的工钱吗？';n=w.pay;unit='钱';field='本人工钱';
 }
 return {name,line,why,ask,cost,n,unit,field};
}
function issue(a,r){
 let id=0;
 if(a.lost>4)id=4;
 else if(a.reject>r.reject+5||a.s[3]>.28)id=3;
 else if(a.s[2]&&a.junior>=6)id=2;
 else if(a.s[7]&&a.profit<r.profit-45)id=7;
 else if(a.offered>r.offered+9&&a.gap>r.gap)id=6;
 else if(a.offered<r.offered-10)id=5;
 else if(a.hired<r.hired-2&&(a.gears>r.gears||a.s[1]))id=1;
 else if(a.p>=0)id=9;
 else if(a.s[0]||a.s[1])id=8;
 const options=[
  ['一城的生意，','够几家人过活？',a.working+' 座窑开工，'+a.unpaid+' 人没排上班。',1,[3,6]],
  ['新机入了城，','谁还领得到工钱？','比原局，交货'+diff(a.delivered-r.delivered,'件')+'，上工'+diff(a.hired-r.hired,'人')+'。',a.junior<=6?3:0,[7,0]],
  ['交得出功课，','能独自开窑吗？','学徒平均手艺比原局'+diff(a.skill-r.skill,'点')+'。',3,[0,6]],
  ['满窑的货，','为何过不了验收？','烧完退回 '+a.reject+' 件，另有 '+(a.gap-a.reject)+' 件来不及做。',2,[2,4]],
  ['商路换了，','谁被留在城外？','旧渠道有 '+a.lost+' 件没能下单。',2,[5,6]],
  ['船改了道，','谁先没了活？','来单比原局'+diff(a.offered-r.offered,'件')+'，'+a.unpaid+' 人待工。',0,[5,3]],
  ['商船满载而来，','谁来补上缺口？',a.offered+' 件订单里还有 '+a.gap+' 件未交齐。',1,[1,2]],
  ['原料贵了，','谁替这批货埋单？','作坊合计收支比原局'+diff(a.profit-r.profit,'钱')+'。',1,[3,1]],
  ['新机进了窑，','生意更好了吗？',a.gears+' 座窑在用新机，交货比原局'+diff(a.delivered-r.delivered,'件')+'。',1,[1,4]],
  ['新策已行，','谁的日子变好了？','相比原局，上工'+diff(a.hired-r.hired,'人')+'，工钱合计'+diff(a.wages-r.wages,'钱')+'。',0,[6,7]]
 ];
 const [line,end,sub,role,pair]=options[id];
 return {line,end,sub,role,pair,id}
}
function argue(a,i){
 return [
  '十二名学徒，现有 '+a.junior+' 人上工。只顾这一窑，下一代谁来烧？',
  a.gears===F?'十二家都已有机可用。这时再提合租，怕是省不下本钱了。':'有 '+(F-a.gears)+' 家未用新机。若能合租，何必让小坊独扛本钱？',
  '退回的 '+a.reject+' 件货已经耗掉工钱。交货前先验，谁做的谁负责。',
  '这回合来了 '+a.offered+' 件单。看准了再开窑，何必按上回的热闹招人？',
  '城里已有 '+a.working+' 家开工。同样的货越做越多，何不专接挑剔的买主？',
  '报不上单的有 '+a.lost+' 件。先结伴开条新商路，再谈添窑。',
  '报了 '+a.offered+' 件，实到 '+a.delivered+' 件。请按交到手里的货评作坊。',
  a.unpaid?'有 '+a.unpaid+' 人没排上工。我主张把长班拆短，让更多人有饭吃。':'今天人人有工。此时再分短班，当心各家带回的工钱反倒少了。'
 ][i]
}
function ideas(a,r) {
 const rows=[
 [a.unpaid*3,'工厂交班','给厂长一张「工位去留图」','对照换机前后的排班表，找出空出来的人手和还没人接的活。比如机器报了警，谁到场，谁复核？','拿上次拖到换班的异常试排一次。下一班能否直接接手，少打一通电话？'],
 [(12-a.junior)*3+Math.max(0,r.skill-a.skill)*3+a.s[2]*40,'课堂带教','给老师一道「换条件」的题','把一道做过的题只改一个条件。先收学生独立写的第一步，再决定要讲哪一步。','合起答案仍能自己起笔，才说明这个环节学会了。'],
 [a.reject*2+a.s[3]*32,'验收','给交付双方一张验收样单','选一件刚被退回的成品，约定可核对的标准，分别请交付者和收货人勾选。','两边判断不一致，先对齐标准。两边一致，再查工序。'],
 [a.lost*3,'服务门槛','给老客一份看得懂的回执','用大字列出已办好的事、下一步和找谁帮忙，给不熟悉手机的人留纸质版。','试着请老客独自确认订单是否成功。若还要打电话，问他卡在哪一行。'],
 [Math.max(0,r.offered-a.offered)+a.s[7]*45,'经营','给老板一张订单去留表','拿最近一笔流失的订单，把替代品、原料、交期和售后成本放在同一行。','回访老客，核实当时选了谁、为什么。若只推迟采购，就暂缓开发新产品。'],
 [a.gap-a.reject+5,'供需','给买主一份能兑现的交期表','请掌柜和工匠分别写下本周能交齐多少件。把差距最大的一单交给双方试排。','交货时核对承诺和实交。找出哪一步最先耽误，下一轮只改这一处。']
 ];
 return rows.sort((a,b)=>b[0]-a[0]).slice(0,2);
}
