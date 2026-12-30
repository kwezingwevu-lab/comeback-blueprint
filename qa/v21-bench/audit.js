// UX audit shots: natural state (folds as the app opens them), sliced into phone-height tiles, three tiles a sheet.
// node audit.js <appHtml> <iso> <outDir> <views csv> [seedFile] [actionJS]
const R='/home/user/work/w29/dev';
const puppeteer=require(R+'/node_modules/puppeteer');const {fontReply,fontsOff}=require(R+'/qa/fontroute');const fs=require('fs');const path=require('path');
const [app,iso,outDir,views,seedFile,action]=process.argv.slice(2);
const MOCK=(iso)=>{const D=Date;const fixed=new D(iso+'T09:00:00+02:00').getTime();class M extends D{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--disable-setuid-sandbox']});
const seed=seedFile&&fs.existsSync(seedFile)?fs.readFileSync(seedFile,'utf8').split('\n').filter(l=>l&&!l.startsWith('//')).pop():'';
const tag=process.env.TAG||'';const TILE=844,PER=+(process.env.PER||3),DSF=+(process.env.DSF||2);
for(const view of views.split(',')){const p=await b.newPage();
 await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:'))r.continue();else r.respond(fontReply(u)||{status:200,contentType:'text/css',body:''});});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.evaluateOnNewDocument(MOCK,iso);await p.evaluateOnNewDocument('window.__CB_MOTION_OFF=1');if(process.env.NO3D!=='0')await p.evaluateOnNewDocument('window.__CB_3D_OFF=1');await p.evaluateOnNewDocument(fontsOff());
 await p.evaluateOnNewDocument('try{localStorage.clear();}catch(e){}'+(seed||''));
 await p.setViewport({width:390,height:TILE,deviceScaleFactor:DSF});
 await p.goto('file://'+app,{waitUntil:'networkidle0'});await wait(900);
 await p.evaluate(n=>switchView(n),view);await wait(500);
 if(action){await p.evaluate(new Function(action));await wait(500);}
 const full=path.join(outDir,tag+view+'_full.png');await p.screenshot({path:full,fullPage:true});
 const h=await p.evaluate(()=>document.documentElement.scrollHeight);
 const nT=Math.ceil(h/TILE);const p2=await b.newPage();
 for(let s=0;s*PER<nT;s++){const cols=Math.min(PER,nT-s*PER);
  await p2.setViewport({width:cols*390+(cols-1)*14+20,height:TILE+20,deviceScaleFactor:DSF});
  const divs=[];for(let c=0;c<cols;c++){const y=(s*PER+c)*TILE;divs.push('<div style="width:390px;height:'+TILE+'px;flex:none;background:url(file://'+full+') 0 -'+y+'px / 390px auto no-repeat;outline:1px solid #f0f"></div>');}
  const hf=path.join(outDir,'_sheet.html');fs.writeFileSync(hf,'<body style="margin:10px;background:#444;display:flex;gap:14px">'+divs.join('')+'</body>');await p2.goto('file://'+hf,{waitUntil:'load'});await wait(300);
  await p2.screenshot({path:path.join(outDir,tag+view+'_s'+(s+1)+'.png')});}
 console.log(JSON.stringify({view,h,tiles:nT,sheets:Math.ceil(nT/PER),errors:errs.slice(0,3)}));await p2.close();await p.close();}
await b.close();})().catch(e=>{console.error('AUDIT CRASH',e.message);process.exit(1);});
