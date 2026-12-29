process.chdir('/home/user/comeback-blueprint');const puppeteer=require('/home/user/comeback-blueprint/node_modules/puppeteer');const {fontReply}=require('/home/user/comeback-blueprint/qa/fontroute');const fs=require('fs');
// node view.js iso jobs.json : jobs=[{act,sel,out,wait,home}]
const wait=ms=>new Promise(r=>setTimeout(r,ms));const [iso,jf]=process.argv.slice(2);
const MOCK=(iso)=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;};
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});const p=await b.newPage();
await p.setRequestInterception(true);p.on('request',r=>{const u=r.url();if(/^(file|data|blob):/.test(u))r.continue();else r.respond(fontReply(u)||{status:200,contentType:'text/css',body:''});});
p.on('pageerror',e=>console.log('ERR',e.message));const L=fs.readFileSync('qa/fixtures/demo.setup.js','utf8').trim().split('\n');
await p.evaluateOnNewDocument(MOCK,iso);await p.evaluateOnNewDocument('try{localStorage.clear();}catch(e){};'+L[L.length-1]);
await p.setViewport({width:390,height:844,deviceScaleFactor:2});await p.goto('file:///home/user/comeback-blueprint/dist/ComebackBlueprint.html',{waitUntil:'networkidle0'});await wait(900);
for(const j of JSON.parse(fs.readFileSync(jf))){try{const r=await p.evaluate(j.act);if(r!==undefined&&r!==null)console.log(j.out||'',typeof r==='string'?r:JSON.stringify(r));await wait(j.wait||600);
 await p.evaluate(()=>{for(const x of document.querySelectorAll('nav.tabs,#restTimer,#toast'))x.style.display='none';});
 if(j.sel){const e=await p.$(j.sel);if(e)await e.screenshot({path:j.out});else console.log('no',j.sel);}}catch(e){console.log('JOB',j.out,e.message.slice(0,200));}}
await b.close();})();
