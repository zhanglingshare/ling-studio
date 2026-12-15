'use strict';
const assert=require('node:assert/strict');
const {compare,review,power}=require('./model.js').Strategy;
const {before,after,diff,threshold}=compare();
assert.deepEqual([before,after,diff,threshold],[11190,9090,-2100,2310]);
assert.equal(compare(8880,210,3270).diff,0);
assert.equal(compare(8880,210,210).diff,3060);
assert.equal(compare(7104,210,5370).diff,-3876);
assert.equal((power.newMW/power.oldMW).toFixed(2),'3.16');
assert.equal(review().diff,-30);
assert.equal(review().threshold,50);
assert.equal(review(150,45,6).diff,-180);
assert.equal(review(100,45,7).diff,15);
let count=0;
for(let n=20;n<=250;n++){
 for(let load=1;load<=12;load++){
   const a=review(n,45,load);
   assert.ok(review(n,a.threshold,load).diff>=0);
   assert.ok(review(n,a.threshold-1,load).diff<0);
   count++
 }
}
console.log('Revenue, three capacity scenarios and '+count+' staffing thresholds verified');
