'use strict';
// Run with Playwright installed after python3 build.py.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=process.argv[2]||'chromium';
const target=process.argv[3]||pathToFileURL(path.join(__dirname,'..','dist','ComebackBlueprint.html')).href;
(async()=>{
 const browser=await require('playwright')[engine].launch({executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.__CB_3D_OFF=1;});
  page.setDefaultTimeout(12000);
  await page.goto(target);
  await page.evaluate(()=>{switchView('lift');curDay='legsA';renderLift();});
  await page.evaluate(()=>document.querySelector('#liftBody [data-demo="ga1"]').click());
  const box=page.locator('#demo-ga1');
  const mode=key=>box.locator('[data-dc="'+key+'"]');
  await mode('play').waitFor();
  await mode('slow').click();await mode('play').click();
  const time=await page.evaluate(()=>_demo.h.time());
  await mode('play').focus();
  await page.emulateMedia({reducedMotion:'reduce'});
  await mode('step').waitFor();
  assert(await mode('step').evaluate(b=>b===document.activeElement));
  assert(await page.evaluate(t=>!_demo.h.playing()&&Math.abs(_demo.h.time()-t)<.05,time));
  await mode('step').click();
  const advanced=await page.evaluate(()=>_demo.h.time());
  assert.notEqual(advanced,time);
  await mode('step').focus();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await mode('play').waitFor();
  assert.equal(await mode('play').innerText(),'Play');
  assert.equal(await mode('slow').getAttribute('aria-pressed'),'true');
  assert(await mode('play').evaluate(b=>b===document.activeElement));
  assert(await page.evaluate(t=>!_demo.h.playing()&&Math.abs(_demo.h.time()-t)<.05,advanced));
  assert.equal(await box.locator('canvas').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'live reduced motion, step, pause, speed, playhead and keyboard focus');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
