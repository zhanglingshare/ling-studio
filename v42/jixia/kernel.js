/* 稷下 · 本地情景模型。单位和系数均为演示假设。
   按种子、回合、对象、用途取独立随机数。改变行动不会使对照组后续抽样错位。 */
(function(host){
'use strict';
const END=16, N=32, F=12, M=6;
const shocks=[
 ['AI 成本下降','巧具降价','同样的本钱，更多作坊买得起新器具。',90,'工具购置价下降'],
 ['机器替工','新机入城','装上新机的作坊，每人能做更多件货。',70,'额外产能强度'],
 ['AI 代做功课','代作风行','学徒交得出作业，独自练习的机会减少。',80,'学徒从实作中获得的经验减少'],
 ['验收趋严','商客严验','买家更看重手艺和口碑，次品更容易被退回。',70,'验收压力'],
 ['服务全面线上化','商路换契','依赖旧渠道的商户难以报单，熟客也可能被挡在门外。',85,'旧渠道订单流失'],
 ['订单外流','商船改道','外地商队撤单，本城可争取的生意变少。',45,'各家来单减少'],
 ['需求激增','新市开埠','外地商队涌入。交得出多少，取决于人手和手艺。',65,'各家来单增加'],
 ['原料涨价','窑土告急','每件陶器的原料变贵，薄利的作坊先承压。',75,'单位材料费上升']
];
// Name, proposal, action, cost / adverse argument, view, address a specific mechanism.
const schools=[
 ['儒家','师徒同工','每座有老师傅的窑给一名学徒留位，另拨工时带教。','师傅少做的那一件，谁去向等货的买家交代？','老师傅带徒，短期少出货，学徒单独上手更快。'],
 ['墨家','共用新机','坊主合租工具，不必一次出足购机钱。','若单子没有变多，省下来的人手去哪里谋生？','共租降低门槛，也可能让更多人失去工位。'],
 ['法家','验货立契','先查样再发货，作坊要承担查验的费用。','大窑摊得起验费，小窑也摊得起吗？','抽验提高合格率，每间开工窑都要多出一笔钱。'],
 ['道家','按需开窑','先接单，再开工。卖不完的货暂缓烧制。','替东家省下的工钱，正是匠人今天的饭钱。','保留余钱，减少空烧，淡季用工随之收缩。'],
 ['兵家','专做精器','优先争取看重品质的商户，熟手精修器物。','若同行都去抢那几家大客，平常人家的器皿谁做？','质量上升，但工时拉长，高价也会流失散客。'],
 ['纵横家','联商通路','几家商号共同开辟新路，为失联的老客代接订单。','路开了，过路的钱可都算进价里了？','恢复一部分失单，新增客源，每件货分成给商队。'],
 ['名家','凭实绩选坊','把招牌和交货拆开看，按近几次实际履约分单。','新作坊从没拿过大单，拿什么证明自己？','采买更看重过往履约，重新分配各窑的订单。'],
 ['农家','轮班保生计','缩短每班工时，同一份活分给更多匠人。','多几人有活，分到每户的工钱还够买米吗？','岗位增加，每班的工钱和产量都下降。']
];
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h)),sum=(xs,fn)=>xs.reduce((a,b)=>a+fn(b),0);
function noise(seed,t,id,salt) {
 let n=(Math.imul(seed,2246822519)^Math.imul(t+109,3266489917)^Math.imul(id+11,1597334677)^Math.imul(salt+19,3812015801))>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296
}
function run(seed,events=[],policy=null) {
 const dice=(t,i,k)=>noise(seed,t,i,k);
 const shops=Array.from({length:F},(_,i)=>({i,cash:Math.round(32+36*dice(0,i,1)),rep:.54+.27*dice(0,i,2),quote:8.8+1.6*dice(0,i,3),gear:i===3||i===7,risk:dice(0,i,4),skill:.54,record:.73,expect:9,done:0,idle:0}));
 const workers=Array.from({length:N},(_,i)=>({i,junior:i>=20,skill:(i>=20?.22:.64)+.21*dice(0,i,6),job:i%F,home:i%F,reserve:7+6*dice(0,i,7),streak:0}));
 const buyers=Array.from({length:M},(_,i)=>({i,old:i===0||i===3||i===4,cares:[.29,.77,.89,.53,.33,.6][i],fav:i,last:-1,trust:.87,done:0}));
 const frames=[];
 for(let t=0;t<=END;t++){
   const s=Array(shocks.length).fill(0);
   for(const x of events)if(x.at<=t&&t<x.at+x.len)s[x.id]=x.pct/100;
   const p=policy&&t>=policy.at?policy.id:-1;
   const price=48*(1-s[0]),mat=2.6*(1+s[7]);
   const wages=p===7?10:14;
   const local=sum(workers,w=>clamp(w.reserve/10))/N;
   const viable=shops.filter(f=>f.cash>0);
   // 各坊独立权衡买机的本钱、过往订单和风险偏好。
   for(const f of shops){
     f.was=f.cash; f.spent=0;f.bought=false; f.order=0;f.people=[];f.out=0;f.done=0;f.train=false;
     f.rent=p===1&&!f.gear&&f.cash>6&&f.expect>4;
     if(!f.gear&&!f.rent&&f.cash>price+15&&f.expect*(1.3+f.risk*1.7)*(1+s[1])>price) {
       f.gear=true;f.spent=price;f.bought=true;
     }
     f.price=clamp(f.quote+1.35*s[7]+(p===4?1.7:0)-((f.gear||f.rent) ? .64 : 0),7.7,14.8);
   }
   // 客商各有偏好与历史熟客。分成每批至多五件的小单，自行选择接单者。
   let offered=0,lost=0;
   for(const b of buyers){
     const raw=14+Math.floor(6*dice(t,b.i,10));
     const potential=Math.round(raw*(1-s[5])*(1+s[6])*(.84+.16*local)*(.77+.27*b.trust));
     const access=(b.old?1-s[4]*(p===5?.25:1):1);
     b.need=Math.max(0,Math.round(potential*access+(p===5?2:0)));
     b.miss=Math.max(0,potential-b.need);lost+=b.miss;
     b.done=0;b.alloc=[];offered+=b.need;
     for(let n=b.need;n>0;n-=5){
       let max=-Infinity,win=null;
       for(const f of viable){
         const care=clamp(b.cares+.45*s[3]);
         const score=care*(p===6?f.record*2.45:f.rep*1.3+f.skill*.72)-
             (1-care*.72)*f.price/6+(p===6?0:f.i===b.fav?.2:f.i===b.last?.13:0)+
             (p===4&&b.cares>.65?.38*f.rep:0)-f.order/(15+5*Number(f.gear))+.46*dice(t,f.i*100+b.i,22+n);
         if(score>max){win=f;max=score}
       }
       if(!win)break;
       const amount=Math.min(n,5);win.order+=amount;b.alloc.push([win.i,amount]);b.last=win.i;
     }
   }
   // 先形成岗位，再由每个工匠选坊。雇工排序随熟练度、旧关系、失业时间和本回合机会变化。
   for(const f of shops){
     f.eff=(f.gear||f.rent?1.66+.94*s[1]:1)*(p===7?.72:1)*(p===4?.82:1);
     const target=p===3?f.order:.8*f.order+.2*f.expect;
     f.want=f.cash<=0||!f.order?0:clamp(Math.ceil(target/(3.85*f.eff)),1,Math.min(6,Math.max(1,Math.floor((f.cash+.47*f.order*f.price-f.spent)/wages))));
     if(p===0&&f.want>0)f.want=Math.min(6,Math.max(2,f.want));
   }
   const team=workers.map(w=>[w,(p===7?w.streak*.13:w.skill*.4)+.65*dice(t,w.i,31)]).sort((a,b)=>b[1]-a[1]);
   for(const [w] of team){
     let score=-Infinity,pick=null;
     for(const f of viable){
       if(f.people.length>=f.want)continue;
       if(p===0&&!w.junior&&f.want>1&&f.people.length===f.want-1&&!f.people.some(q=>q.junior)&&team.some(([q])=>q.junior&&q.lastT!==t))continue;
       const u=.3*(f.i===w.job)+.16*(f.i===w.home)+.28*f.rep+.4*dice(t,w.i*F+f.i,32)+
         (p===0&&w.junior&&!f.people.some(q=>q.junior)?.62:0);
       if(u>score){pick=f;score=u}
     }
     w.prev=w.job;w.job=pick?pick.i:-1;w.lastT=t;
     if(pick)pick.people.push(w);
     w.pay=pick?wages:0;w.streak=pick?0:w.streak+1;
     w.reserve=clamp(w.reserve+(w.pay-9)*.38,0,20);
   }
   // 生产、验收、工资与现金结算。未交付会影响下一轮口碑和商户信心。
   for(const f of viable){
     const n=f.people.length;
     if(n)f.skill=sum(f.people,w=>w.skill)/n;
     f.train=p===0&&f.people.some(w=>w.junior)&&f.people.some(w=>!w.junior);
     const capacity=Math.max(0,Math.round(n*f.eff*(2.96+1.65*f.skill)-(f.train?1:0)));
     f.out=Math.min(f.order,capacity);
     const defects=clamp(.2-.2*f.skill+s[3]*(.42-.22*f.skill)-(p===2?.145:p===4?.105:0),.012,.7);
     let rejected=0;
     for(let k=0;k<f.out;k++)if(dice(t,f.i*100+k,50)<defects)rejected++;
     f.done=f.out-rejected;
     const proceeds=f.done*(f.price-(p===5?.93:0));
     f.cash=Math.round((f.cash+proceeds-n*wages-mat*f.out-3-f.spent-(f.rent?7:0)-(p===2&&n?6:0))*10)/10;
     f.idle=n?0:f.idle+1;f.record=.57*f.record+.43*(f.order?f.done/f.order:.52);
     f.rep=clamp(.76*f.rep+.24*f.record);
     f.expect=.44*f.expect+.56*f.order;
     f.quote=clamp(f.quote+(f.order>12?.16:f.order<6?-.31:0),8.2,11.2);
     for(const w of f.people){
       w.skill=clamp(w.skill+(w.junior?.036*(1-s[2])+(f.train?.062:0):.008),0,.97)
     }
   }
   // 对同一作坊的短缺按各客户订单量分摊；不重复计货。
   for(const f of viable){
     let remaining=f.done,total=f.order;
     for(const b of buyers)for(const [i,n] of b.alloc)if(f.i===i){
       const give=Math.min(remaining,Math.round(n*remaining/total));b.done+=give;remaining-=give;total-=n;
     }
   }
   for(const b of buyers)b.trust=.6*b.trust+.4*(b.need?b.done/b.need:.4);
   const worked=workers.filter(w=>w.job>=0),jy=workers.slice(20),idle=workers.filter(w=>w.job===-1);
   const delivered=sum(shops,x=>x.done),reject=sum(shops,f=>f.out-f.done),hired=worked.length;
   const totalCash=sum(shops,f=>f.cash);
   const data={t,s,p,offered,delivered,hired,reject,lost,gap:offered-delivered,
    cash:Math.round(totalCash),profit:Math.round(sum(shops,f=>f.cash-f.was)),
    gears:shops.filter(f=>f.was>0&&(f.gear||f.rent)).length,
    spots:sum(shops,f=>f.want),adopters:shops.filter(f=>f.bought).length,working:shops.filter(f=>f.people.length).length,
    closed:shops.filter(f=>f.cash<=0).length,stuck:idle.filter(w=>w.streak>=2).length,
    junior:jy.filter(w=>w.job>=0).length,skill:Math.round(100*sum(jy,w=>w.skill)/jy.length),
    wages:hired*wages, poor:workers.filter(w=>w.reserve<4).length,
    move:worked.filter(w=>w.job!==w.prev).length,unpaid:idle.length,
    shops:shops.map(f=>({i:f.i,cash:f.cash,n:f.people.length,gear:f.gear||f.rent,order:f.order,out:f.out,done:f.done,spent:f.spent,bought:f.bought})),
    workers:workers.map(({i,job,prev,streak,pay,reserve,skill})=>({i,job,prev,streak,pay,reserve:Math.round(reserve),skill:Math.round(skill*100)})),
    buyers:buyers.map(b=>({i:b.i,need:b.need,done:b.done,placed:sum(b.alloc,v=>v[1]),miss:b.miss,src:[...new Set(b.alloc.map(x=>x[0]))]}))};
   frames.push(data);
 }
 return frames;
}
function parse(line) {
 let a=line.trim().replace(/[０-９％]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).toLowerCase();
 const match=[/ai.*(?:价格|成本|降价|便宜|免费|普及)|工具.*(?:降|便宜|免费)|算力.*(?:降|便宜)|人手.*ai|ai员工|巧具降价/,/机器人|机器替工|自动化|新机入城|机器换人/,/功课|代作|代写|作业|ai.*解题|搜题|答案/,/验收|严验|审核|退货|质检|校验/,/线上|网上|老年|手机|数字门槛|换契|网办/,/外流|改道|撤单|订单.*(?:降|减|少|跌|流失)|需求.*(?:降|减|少|跌|萎缩)/,/爆单|开埠|订单.*(?:升|增|多|涨|爆)|需求.*(?:升|增|多|涨|爆)/,/原料|窑土|原材|材料.*涨/];
 const ids=match.map((r,i)=>r.test(a)?i:-1).filter(i=>i>=0);
 if(ids.length!==1||/不再|没有|不会|取消|不降|不升|原料.*(?:降|跌|便宜)|ai.{0,6}(?:价格|成本).*(?:升|涨|增)/.test(a))return null;
 const id=ids[0], n=a.match(/(\d+(?:\.\d+)?)\s*%/);
 if(n&&(+n[1]<1||+n[1]>100||a.split('%').length>2))return null;
 return {id,pct:n?Math.round(Number(n[1])):id===0&&a.includes('免费')?100:shocks[id][3]};
}
host.Jixia={run,parse,END,N,F,M,schools,shocks};
})(typeof module==='object'?module.exports:window);
