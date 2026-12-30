// 3D demo shots: node d3shot.js <app.html> <iso> <outDir> "<id,id>" [seedFile]   (env T=seconds into the movement, FORM=mistake id, W=390)
const puppeteer=require('/home/user/comeback-blueprint/node_modules/puppeteer');const {fontReply}=require('/home/user/work/w29/dev/qa/fontroute');const fs=require('fs'),path=require('path');
const [app,iso,out,ids,seedFile]=process.argv.slice(2);
const MOCK=(iso)=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const p=await b.newPage();
await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:'))r.continue();else r.respond(fontReply(u)||{status:200,contentType:'text/css',body:''});});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
let seed='';if(seedFile){const L=fs.readFileSync(seedFile,'utf8').trim().split('\n');seed=L[L.length-1];}
await p.evaluateOnNewDocument(MOCK,iso);await p.evaluateOnNewDocument('try{localStorage.clear();}catch(e){}'+seed);
await p.setViewport({width:+(process.env.W||390),height:844,deviceScaleFactor:2});
await p.goto('file://'+path.resolve(app),{waitUntil:'networkidle0'});await wait(900);
await p.evaluate(()=>switchView('lift'));await wait(500);
const have=await p.evaluate(()=>[...document.querySelectorAll('.demo-tog')].map(x=>x.dataset.demo));console.log('toggles',have.join(','));
for(const id of (ids==='all'?have:ids.split(','))){
  const ok=await p.evaluate(id=>{const t=document.querySelector('.demo-tog[data-demo="'+id+'"]');if(!t)return false;t.scrollIntoView({block:'center'});t.click();return true;},id);
  if(!ok){console.log('no toggle',id);continue;}
  let d3=false;for(let i=0;i<60;i++){await wait(250);d3=await p.evaluate(id=>{const x=document.getElementById('demo-'+id);return !!x&&x.classList.contains('d3');},id);if(d3)break;}
  await wait(+(process.env.T||1.2)*1000);
  if(process.env.FORM)await p.evaluate(f=>{const x=document.querySelector('.demo-fxb[data-fx="'+f+'"]');if(x)x.click();},process.env.FORM),await wait(700);
  await p.evaluate(()=>{const n=document.querySelector('nav.tabs');if(n)n.style.display='none';const r=document.getElementById('restTimer');if(r)r.style.display='none';});
  const el=await p.$('#demo-'+id);if(el){await el.screenshot({path:path.join(out,id+(process.env.TAG||'')+'.png')});console.log('shot',id,'3d',d3);}
  await p.evaluate(id=>{const t=document.querySelector('.demo-tog[data-demo="'+id+'"]');if(t)t.click();},id);await wait(300);
}
if(errs.length)console.log('ERRORS',errs.join('|').slice(0,400));await b.close();})();
