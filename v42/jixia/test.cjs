// Run with node v42/jixia/test.cjs. Keep paired draws aligned, including when a firm exits.
const assert=require('node:assert/strict');
const {run,parse,schools,shocks,END,N,F,M}=require('./kernel.js').Jixia;
function check(x){
 assert.equal(x.workers.length,N);assert.equal(x.buyers.length,M);assert.equal(x.shops.length,F);
 const total=(items,field)=>items.reduce((s,v)=>s+v[field],0);
 assert.equal(total(x.buyers,'done'),x.delivered);
 assert.equal(total(x.shops,'done'),x.delivered);
 assert.equal(total(x.shops,'out')-x.reject,x.delivered);
 assert.equal(total(x.shops,'n'),x.hired);
 assert.equal(total(x.workers,'pay'),x.wages);
 assert.equal(total(x.buyers,'need'),x.offered);
 assert.equal(x.hired+x.unpaid,N);
 assert.equal(x.hired,x.workers.filter(v=>v.job>=0).length);
 assert(x.hired<=x.spots);assert(x.gap>=0);assert(x.reject<=x.gap);
 for(const f of x.shops){
  assert.equal(f.n,x.workers.filter(v=>v.job===f.i).length);
  assert(f.order>=f.out&&f.out>=f.done&&f.done>=0);
  assert(Number.isFinite(f.cash));
 }
 for(const b of x.buyers)assert(b.done<=b.placed&&b.placed<=b.need&&b.done>=0);
 for(const w of x.workers){assert.equal(w.pay>0,w.job>=0);assert(w.streak>=0&&w.reserve>=0&&w.skill>=0)}
}
let count=0;
const x0=[{id:0,at:3,pct:90,len:14}],feature=run(7,x0);
assert.deepEqual(feature,run(7,x0));
assert.deepEqual(feature.slice(0,3),run(7).slice(0,3));
assert.deepEqual([feature[3].delivered,feature[3].hired,feature[3].wages],[91,21,294]);
const shift=run(7,x0,{id:7,at:4});
assert.deepEqual([shift[6].hired,shift[6].wages,shift[6].delivered],[28,280,91]);
for(const seed of [1,7,38,2026,999999]){
 const plain=run(seed);
 for(let id=0;id<shocks.length;id++){
   const impact=[{id,pct:seed===38?100:shocks[id][3],at:3,len:14},{id:(id+5)%8,pct:seed===38?100:56,at:7,len:4}];
   const control=run(seed,impact);
   assert.deepEqual(control,run(seed,[...impact].reverse()));
   assert.deepEqual(control.slice(0,3),plain.slice(0,3));
   for(let p=0;p<schools.length;p++){
    const candidate=run(seed,impact,{id:p,at:6});
    assert.equal(candidate.length,END+1);
    assert.deepEqual(candidate.slice(0,6),control.slice(0,6));
    candidate.forEach(check);count++;
   }
 }
 assert.deepEqual(run(seed),plain);
}
assert.deepEqual(parse('AI 成本降低９０％'),{id:0,pct:90});
assert.deepEqual(parse('订单减少40%'),{id:5,pct:40});
for(const bad of ['订单增长和原料涨价','未知输入','订单没有下降','订单减少0%','材料降价','AI 成本上涨','订单下降120%'])assert.equal(parse(bad),null,bad);
console.log('PASS · '+count+' paired simulations · '+count*(END+1)+' frames · ledger, replay, intervention and parser');
