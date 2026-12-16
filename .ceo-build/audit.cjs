const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch({executablePath:'/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1440,height:1000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+path.resolve('../v42/tunnel/ceo.html'));await p.waitForTimeout(800);
await p.click('[data-mode="expert"]');await p.waitForTimeout(300);
for(const id of ['s2','s3','s4','s5','s6','s7','s9']){await p.click(`a[data-target="${id}"]`);await p.waitForTimeout(1300);await p.screenshot({path:`audit-${id}.png`});}
await p.click('a[data-target="s8"]');await p.waitForTimeout(1300);await p.click('[data-chart="cum"]');await p.waitForTimeout(700);await p.screenshot({path:'audit-cum.png'});
await p.goto('file://'+path.resolve('../v42/tunnel/index.html'));await p.waitForTimeout(700);await p.screenshot({path:'audit-tunnel-entry.png'});
await p.goto('file://'+path.resolve('../v42/index.html'));await p.waitForTimeout(1200);await p.evaluate(()=>{const a=[...document.querySelectorAll('a')].find(x=>x.href.includes('/tunnel/ceo.html'));if(a)a.scrollIntoView({block:'center'})});await p.waitForTimeout(500);await p.screenshot({path:'audit-v42-nav.png'});
console.log('errors',errs);await b.close();process.exit(errs.length?1:0)})();
