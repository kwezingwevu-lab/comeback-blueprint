// Control experiment (11 Dec 2026): does a reloaded file:// page come back with an empty localStorage when NO app code is involved?
// It does, in headless Chromium, about 1 reload in 100 under CPU load (LEARNINGS, 11 Dec 2026). qa/blindprobe.html is the page: it seeds once per tab and records what it saw at document start.
// Run from qa/:  N=500 RELOADS=2 node blindprobe.js   (MODE=js|cdp, KEEP=1 a second page holding the store open, CTX=private|default, DELAY=ms before each reload, FLAGS="--chrome-flag ...")
// blind = a seeded tab whose reloaded document found no data; stale = the data was there but the last write before the reload was not. Not part of qa/run.sh.
const puppeteer=require('puppeteer');const path=require('path');const os=require('os');const fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const E=process.env;const N=+(E.N||100),RELOADS=+(E.RELOADS||2),MODE=E.MODE||'js',KEEP=E.KEEP==='1',CTX=E.CTX||'private',DELAY=+(E.DELAY||0),FLAGS=(E.FLAGS||'').split(' ').filter(Boolean);
const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox'].concat(FLAGS)});
let blind=0,stale=0,total=0;const byR={};const ex=[];
for(let k=0;k<N;k++){const c=CTX==='private'?await b.createBrowserContext():b.defaultBrowserContext();
  let keeper=null;if(KEEP){keeper=await c.newPage();await keeper.goto('file://'+path.resolve(__dirname,'blindprobe.html')+'?keeper',{waitUntil:'load'});await keeper.evaluate(()=>localStorage.length);}
  const p=await c.newPage();
  await p.goto('file://'+path.resolve(__dirname,'blindprobe.html'),{waitUntil:'load'});
  for(let r=0;r<RELOADS;r++){
    if(DELAY)await wait(DELAY);
    const nav=p.waitForNavigation({waitUntil:'load',timeout:15000}).catch(()=>null);
    if(MODE==='js')await p.evaluate(n=>{localStorage.setItem('__n',String(n));location.reload();},r+1).catch(()=>null);
    else {await p.evaluate(n=>{localStorage.setItem('__n',String(n));},r+1);p.reload({waitUntil:'load'}).catch(()=>null);}
    await nav;
    let pr=null;for(let i=0;i<40&&!pr;i++){pr=await p.evaluate(()=>window.__probe).catch(()=>null);if(!pr)await wait(50);}
    total++;
    if(!pr||pr.seeded!=='1'){blind++;byR[r]=(byR[r]||0)+1;if(ex.length<4)ex.push({k,r,pr});}
    else if(pr.n!==String(r+1)){stale++;if(ex.length<4)ex.push({k,r,pr});}
  }
  await p.close();if(keeper)await keeper.close();if(CTX==='private')await c.close();}
console.log('CONTROL '+JSON.stringify({MODE,KEEP,CTX,DELAY,FLAGS:FLAGS.join(' ')})+' reloads='+total+' blind='+blind+' stale='+stale+' byReload='+JSON.stringify(byR)+' ex='+JSON.stringify(ex));
await b.close();})();
