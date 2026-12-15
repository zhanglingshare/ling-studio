/* Historical amounts in AUD 10,000. Scenarios do not estimate money for individual plants. */
(function(scope){
 const power={oldTotal:11190,oldService:5370,newEnergy:8880,newService:210,oldMW:215,newMW:680};
 function compare(energy=power.newEnergy,service=power.newService,prior=power.oldService){
  const before=power.oldTotal-power.oldService+prior,after=energy+service;
  return {before,after,diff:after-before,threshold:before-energy,prior,energy,service};
 }
 function review(papers=100,people=45,load=6){
  const need=3*papers,available=people*load;
  return {need,available,diff:available-need,threshold:Math.max(3,Math.ceil(need/load)),papers,people,load};
 }
 scope.Strategy={power,compare,review};
})(typeof module==='object'?module.exports:window);
