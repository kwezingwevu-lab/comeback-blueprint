process.chdir('/home/user/comeback-blueprint');const puppeteer=require('/home/user/comeback-blueprint/node_modules/puppeteer');const {fontReply}=require('/home/user/comeback-blueprint/qa/fontroute');const path=require('path');
const S=process.argv[2];const wait=ms=>new Promise(r=>setTimeout(r,ms));
const MOCK=(iso)=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;};
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:240000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const p=await b.newPage();
await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(/^(file|data|blob):/.test(u))r.continue();else r.respond(fontReply(u)||{status:200,contentType:'text/css',body:''});});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.evaluateOnNewDocument(MOCK,'2026-12-29');await p.evaluateOnNewDocument('try{localStorage.clear();localStorage.setItem("cb2_loc",JSON.stringify("home"));}catch(e){};window.__CB_3D_FULL=1;');
await p.setViewport({width:390,height:844,deviceScaleFactor:1.5});
await p.goto('file:///home/user/comeback-blueprint/dist/ComebackBlueprint.html',{waitUntil:'networkidle0'});await wait(900);
for(const [day,id] of [['legsA','ga1'],['legsB','gb1'],['legsB','gb8'],['pullA','la1'],['pushA','pa3'],['pushB','pb5'],['pushB','pb6']]){
 await p.evaluate(d=>{switchView('lift');curDay=d;renderLiftDay();const n=document.querySelector('nav.tabs');if(n)n.style.display='none';},day);await wait(400);
 const ok=await p.evaluate(id=>{const t=document.querySelector('.demo-tog[data-demo="'+id+'"]');if(!t)return document.querySelectorAll('.demo-tog').length+' toggles';t.scrollIntoView({block:'center'});t.click();return true;},id);
 if(ok!==true){console.log(id,'none',ok);continue;}
 let d3=false;for(let i=0;i<60&&!d3;i++){await wait(250);d3=await p.evaluate(id=>{const x=document.getElementById('demo-'+id);return !!x&&x.classList.contains('d3')&&!!_demo.h;},id);}
 console.log(id,'3d',d3,JSON.stringify(await p.evaluate(()=>({tot:_demo.tot,view:!!document.querySelector('.demo-view'),studio:_demo.h.state&&_demo.h.state().studio,ph:_demo.ph}))));
 let k=0;for(const f of [.001,.3,.5,.75]){await p.evaluate(f=>{_demo.h.pause();_demo.h.seek(f*_demo.tot);demoTick();},f);await wait(500);const el=await p.$('#demo-'+id);await el.screenshot({path:path.join(S,'h_'+id+'_'+(k++)+'.png')});}
 await p.evaluate(id=>{const t=document.querySelector('.demo-tog[data-demo="'+id+'"]');if(t)t.click();},id);await wait(300);}
console.log('errs',errs.join('|'));await b.close();})();
