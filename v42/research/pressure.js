// Reference and intervention always have the same seed and horizon.
if(typeof document==='undefined'){
 self.window=self;
 importScripts('./kernels.js?v=2');
 self.onmessage=({data})=>{try{postMessage({id:data.id,result:calculate(data)})}catch(error){postMessage({id:data.id,error:String(error)})}};
}
const memo=new Map(),limits=new Map();
function calculate({region:k,params:p}){
 const K=RegionKernels,model=K[k],zk=k==='zk',mode=k==='bl'?p.mode:'default';
 const seed=42,n=zk?120:10000,target={hc:1500,bl:1600}[k]||null;
 function sample(x,y){
   const id=[k,mode,x,y].join('-');
   if(memo.has(id))return memo.get(id);
   let output;
   if(zk){
     const r=model.runMonteCarlo(seed,n,{ticks:20,invest:x/100,service:y/100});
     const pct=a=>({p10:a.p10*100,p50:a.p50*100,p90:a.p90*100});
     output={...pct(r.abundance),survival:pct(r.survivors),values:r.abundance.values.map(z=>100*z)};
   }else{
     const base=mode==='trend'?model.TREND_PATHS:model.DEFAULT_PATHS;
     const changed=base.map((v,i)=>({...v,mu:v.mu*(i===0?x:i===(k==='hc'?3:2)?y:100)/100}));
     const r=model.run(seed,n,changed);
     output={p10:r.p10,p50:r.p50,p90:r.p90,hit:r.hit,values:r.results,means:changed.map(v=>[v.name,v.mu])};
   }
   if(memo.size>48)memo.delete(memo.keys().next().value);
   memo.set(id,output);return output
 }
 const ref=zk?sample(35,30):sample(100,100),test=sample(p.x,p.y);
 let lo=zk?0:Math.floor((Math.min(ref.p10,test.p10,target)-125)/50)*50,hi=zk?100:Math.ceil((Math.max(ref.p90,test.p90,target)+125)/50)*50;
 function summary({values,...rest}){
   let bins=Array(zk?25:64).fill(0),under=0,over=0;
   for(let v of values){let j=Math.floor((v-lo)/(hi-lo)*bins.length);if(j<0)under++;else if(j>=bins.length)over++;else bins[j]++}
   return {...rest,bins,under,over}
 }
 // Under these two kernels only the non-negative first contribution shifts.
 // Use identical random draws at every integer step, and check both sides.
 let threshold;
 if(!zk){
   const id=[k,mode,p.y].join('-');
   if(!limits.has(id)){
     let left=40,right=160;
     while(left<right){
       let m=Math.floor((left+right)/2);
       if(sample(m,p.y).p50>=target)right=m;else left=m+1
     }
     const now=sample(left,p.y).p50,prior=left>40?sample(left-1,p.y).p50:null;
     limits.set(id,{x:left,reachable:now>=target,median:now,prior});
   }
   threshold=limits.get(id)
 }
 return {region:k,threshold,seed,n,ticks:zk?20:undefined,model:K.versions[k],metric:{hc:'2030 惠城高新区产业产值（亿元）',bl:'2030 博罗 GDP（亿元）',zk:'仲恺第 20 步景气状态（0–100 点）及主体存续比例（%）'}[k],target,params:p,mode,lo,hi,ref:summary(ref),test:summary(test)}
}
