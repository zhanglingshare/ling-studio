const { chromium } = require('playwright');
const path = require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--no-sandbox']});
 const errors=[];
 for(const [name,w,h] of [['desktop',1440,1000],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  page.on('console',m=>{if(m.type()==='error')errors.push(name+':console:'+m.text())});
  page.on('pageerror',e=>errors.push(name+':pageerror:'+e.message));
  const url='file://'+path.resolve(__dirname,'../v42/tunnel/ceo.html');
  await page.goto(url,{waitUntil:'load'});
  await page.waitForTimeout(1200);
  await page.screenshot({path:path.join(__dirname,`${name}-top.png`)});
  if(name==='desktop'){
   await page.click('[data-mode="decision"]'); await page.waitForTimeout(300);
   await page.click('a[data-target="s8"]'); await page.waitForTimeout(900);
   await page.screenshot({path:path.join(__dirname,'desktop-wind.png')});
   await page.click('[data-chart="tornado"]'); await page.waitForTimeout(900);
   await page.screenshot({path:path.join(__dirname,'desktop-tornado.png')});
   await page.click('a[data-target="s6"]'); await page.waitForTimeout(700);
   await page.click('[data-sna="direct"]'); await page.waitForTimeout(500);
   await page.screenshot({path:path.join(__dirname,'desktop-sna.png')});
   await page.click('a[data-target="s9"]'); await page.waitForTimeout(700);
   await page.click('[data-gate="G1"]'); await page.waitForTimeout(300);
   await page.screenshot({path:path.join(__dirname,'desktop-gates.png')});
   await page.evaluate(()=>window.scrollTo(0,0));
  }else{
   await page.click('[data-mode="decision"]'); await page.waitForTimeout(300);
   await page.screenshot({path:path.join(__dirname,'mobile-top.png')});
  }
  const overflow=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.body.scrollHeight}));
  console.log(name,overflow);
  await page.close();
 }
 console.log('ERRORS',errors.length); errors.slice(0,20).forEach(x=>console.log(x));
 await browser.close();
 process.exit(errors.length?1:0);
})();
