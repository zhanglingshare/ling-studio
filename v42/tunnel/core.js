/* Decision tunnel V1: deterministic, bounded model, no eval. */
(function(g){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function finite(v){return typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12}
function str(v,n=180){return String(v??'').slice(0,n)}
function validate(m){
 if(!m||!Array.isArray(m.variables)||m.variables.length<1||m.variables.length>12||!Array.isArray(m.terms)||m.terms.length>40||!finite(m.intercept)||!finite(m.threshold))throw Error('模型格式或规模不合规');
 const ids=new Set();
 const variables=m.variables.map(v=>{
 if(!/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(v.id)||ids.has(v.id)||!finite(v.low)||!finite(v.mode)||!finite(v.high)||v.low>v.mode||v.mode>v.high)throw Error('变量定义无效');
 ids.add(v.id);return {id:v.id,label:str(v.label||v.id,60),low:v.low,mode:v.mode,high:v.high,unit:str(v.unit,20),basis:str(v.basis||'假设，未校准',240)};
 });
 const terms=m.terms.map(t=>{if(!finite(t.coef)||!Array.isArray(t.ids)||t.ids.length<1||t.ids.length>3||t.ids.some(id=>!ids.has(id)))throw Error('表达式超出允许范围');return {coef:t.coef,ids:t.ids.slice()}});
 return {title:str(m.title||'决策风洞',90),question:str(m.question,240),outcome:str(m.outcome||'结果',60),unit:str(m.unit,20),intercept:m.intercept,threshold:m.threshold,variables,terms,claims:(Array.isArray(m.claims)?m.claims:[]).slice(0,8).map(x=>({claim:str(x.claim,240),source:str(x.source,250),test:str(x.test,240)})),notes:(Array.isArray(m.notes)?m.notes:[]).slice(0,10).map(x=>str(x,300)),status:'assumption'};
}
function evaluate(m,v){let y=m.intercept;for(const t of m.terms){let a=t.coef;for(const id of t.ids)a*=v[id];y+=a}if(!Number.isFinite(y)||Math.abs(y)>1e24)throw Error('计算结果超出允许范围');return y}
function rng(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function triangular(a,b,c,u){if(a===c)return a;let k=(b-a)/(c-a);return u<k?a+Math.sqrt(u*(c-a)*(b-a)):c-Math.sqrt((1-u)*(c-a)*(c-b))}
function run(model,n=10000,seed=20261215){const m=validate(model);n=clamp(Math.floor(n),1000,50000);const random=rng(seed),values=[],mid={};for(const v of m.variables)mid[v.id]=v.mode;for(let i=0;i<n;i++){const x={};for(const v of m.variables)x[v.id]=triangular(v.low,v.mode,v.high,random());values.push(evaluate(m,x))}values.sort((a,b)=>a-b);const quant=p=>{let k=(n-1)*p,i=Math.floor(k);return values[i]+(values[Math.min(n-1,i+1)]-values[i])*(k-i)};let lo=Math.min(values[0],m.threshold),hi=Math.max(values[n-1],m.threshold);if(hi===lo){lo-=1;hi+=1}const hist=Array.from({length:36},(_,i)=>({low:lo+(hi-lo)*i/36,high:lo+(hi-lo)*(i+1)/36,count:0}));for(const y of values)hist[clamp(Math.floor((y-lo)/(hi-lo)*36),0,35)].count++;const center=evaluate(m,mid);const sensitivity=m.variables.map(v=>({id:v.id,label:v.label,low:evaluate(m,{...mid,[v.id]:v.low})-center,high:evaluate(m,{...mid,[v.id]:v.high})-center})).sort((a,b)=>Math.max(Math.abs(b.low),Math.abs(b.high))-Math.max(Math.abs(a.low),Math.abs(a.high)));const wins=values.filter(y=>y>=m.threshold).length;return {n,seed,p10:quant(.1),p50:quant(.5),p90:quant(.9),mean:values.reduce((a,b)=>a+b,0)/n,prob:wins/n,center,hist,sensitivity,range:[lo,hi]}}
const demo={title:'新产品投入 · 通用决策风洞',question:'市场需求、转化与成本变化时，项目能否收支平衡？',outcome:'净收益',unit:'万元',intercept:0,threshold:0,variables:[{id:'market',label:'潜在客户数量',unit:'家',low:50,mode:100,high:180,basis:'虚构教学情景'},{id:'conversion',label:'成交比例',unit:'比例',low:.08,mode:.22,high:.45,basis:'虚构教学情景'},{id:'margin',label:'单客户贡献',unit:'万元',low:2,mode:4,high:6,basis:'虚构教学情景'},{id:'cost',label:'固定投入',unit:'万元',low:50,mode:75,high:120,basis:'虚构教学情景'}],terms:[{coef:1,ids:['market','conversion','margin']},{coef:-1,ids:['cost']}],claims:[{claim:'客户数量与转化率可能共同决定回报',source:'公开教学示例（非任何企业数据）',test:'用真实渠道数据与成交记录校准变量'}],notes:['三角分布；变量独立抽样。','模型只描述假设，不证明因果。','敏感性为其余变量固定在众数时的单因素极端变化。']};
g.Tunnel={validate,run,evaluate,demo};
})(typeof window!=='undefined'?window:globalThis);
