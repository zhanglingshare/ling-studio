'use strict';
const assert=require('node:assert/strict');
const {cases,run}=require('./cases.js').ShiftCases;
const expected={factory:[35,35,17,15],family:[40,36,25,21],startup:[60,50,37,27],office:[90,90,30,25],travel:[23,20,13,10]};
assert.deepEqual(cases.map(c=>c.id), Object.keys(expected));
for(const c of cases){
 const base=run(c);
 assert.deepEqual(base.parts,c.lengths);
 assert.equal(c.scenes.length,4);
 assert.ok(c.middle>=base.first && c.middle<base.first+base.middle);
 assert.ok(c.lengths.every(x=>x<=base.middle));
 for(let i=0;i<4;i++){
  const trial=run(c,!!(i&1),!!(i&2));
  assert.equal(trial.total,expected[c.id][i]);
  assert.equal(trial.saved+trial.total,base.total);
  assert.equal(trial.parts.reduce((s,x)=>s+x,0),trial.total);
  assert.ok(trial.parts.every(x=>x>=0));
  assert.equal(trial.last,base.last);
  if(c.gate)assert.equal(trial.total,Math.max(trial.first,trial.ready)+trial.last);
 }
}
console.log('Five stories × four combinations passed.');
