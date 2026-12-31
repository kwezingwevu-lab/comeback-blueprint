'use strict';
// Run after python3 build.py. All network requests are intercepted in an isolated context.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const engine=process.argv[2]||'chromium';
const html=fs.readFileSync(path.join(__dirname,'..','dist','ComebackBlueprint.html'),'utf8');
const base='https://blueprint.test/', url=base+'current/';
(async()=>{
 const browser=await require('playwright')[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  await context.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await context.addInitScript(()=>{
   window.__CB_3D_OFF=1;
   const base=Date.UTC(2026,11,31,6);
   Date.now=()=>base+window.__offset;
   window.__offset=Number(window.name)||0;
   if(location.pathname==='/blocked/')Object.defineProperty(window,'sessionStorage',{get(){throw Error('Disabled');}});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(url);
  const start=await page.evaluate(()=>{
   startRest(90);document.querySelector('#restPlus').click();document.querySelector('#restBig').click();
   return _restEnd;
  });
  await page.evaluate(()=>{window.name='12000';});
  await page.reload();
  const read=()=>page.evaluate(()=>({
    end:_restEnd,time:document.querySelector('#restTime').textContent,visible:restShown(),
    big:document.querySelector('#restBig').getAttribute('aria-expanded'),
    over:_restOver,beeps:window.__beeps||0
  }));
  assert.deepEqual(await read(),{end:start,time:'1:33',visible:true,big:'true',over:false,beeps:0});
  if(process.env.REST_IMAGE)await page.screenshot({path:process.env.REST_IMAGE});
  await page.locator('#restMinus').click();
  await page.reload();
  assert.equal((await read()).end,start-15000);
  assert.equal((await read()).time,'1:18');
  assert(await page.evaluate(()=>!backupJSON().includes('blueprint.rest')));
  const tab=await context.newPage();
  await tab.goto(url);assert.equal(await tab.evaluate(()=>restShown()),false);await tab.close();
  await page.goto(base+'other/');
  assert.equal((await read()).visible,false);
  await page.goto(url);
  assert.equal((await read()).end,start-15000);
  await page.evaluate(()=>{window.name='99000';});
  await page.reload();
  assert.deepEqual(await read(),{end:start-15000,time:'+0:09',visible:true,big:'true',over:true,beeps:0});
  assert(await page.locator('#restMinus').isDisabled());
  await page.locator('#restPlus').click();
  assert.equal((await read()).time,'0:15');
  await page.locator('#restEnd').click();
  await page.reload();
  assert.equal((await read()).visible,false);
  assert(await page.evaluate(()=>sessionStorage.getItem(restKey())===null));
  for(const kind of ['expired','future','invalid']){
   await page.evaluate(type=>{
    const dt=type==='expired'?-300000:240000;
    sessionStorage.setItem(restKey(),type==='invalid'?'{':JSON.stringify({end:Date.now()+dt,dur:90,big:false}));
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
   },kind);
   assert.equal((await read()).visible,false);
   assert(await page.evaluate(()=>sessionStorage.getItem(restKey())===null));
  }
  await page.goto(base+'blocked/');
  assert(await page.evaluate(()=>{startRest(75);restShift(15);return restShown()&&_restLeft===90;}));
  await page.locator('#restEnd').click();assert.equal((await read()).visible,false);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'timer recovery, adjustments, size, tab and edition isolation, overtime, End, expiration, invalid or blocked storage');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
