// WebKit acceptance (Safari/iOS engine) — boot, every view, the storage paths, a 390×844 screenshot.
// Run: node qa/webkit.js  (after `npx playwright install webkit`; on Linux also `npx playwright install-deps webkit`).
// Chromium remains the functional suite (qa_full.js); this is the Safari-behaviour gate from CLAUDE.md §4 step 6.
const {webkit}=require('playwright');const path=require('path');const fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const R=[];const T=(n,ok,d)=>R.push({name:n,ok:!!ok,detail:d});
(async()=>{const iso=process.argv[2]||'2026-09-12';
const b=await webkit.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
await ctx.route(u=>!(u.protocol==='file:'||u.protocol==='data:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await ctx.addInitScript(iso=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;
  const store={};window.__cs=store;window.storage={async get(k){if(!(k in store))throw new Error('nf');return{key:k,value:store[k]};},async set(k,v){store[k]=String(v);return{key:k,value:v};},async delete(k){delete store[k];return{key:k}},async list(){return{keys:Object.keys(store)}}};},iso);
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/Failed to preconnect to https:\/\/fonts\.(googleapis|gstatic)\.com/.test(t))errs.push(t);});
const file=fs.existsSync(path.resolve(__dirname,'ComebackBlueprint.html'))?path.resolve(__dirname,'ComebackBlueprint.html'):path.resolve(__dirname,'../dist/ComebackBlueprint.html');
await p.goto('file://'+file,{waitUntil:'load'});await wait(1200);
T('webkit boot: DB + switchView defined',await p.evaluate(()=>typeof DB==='object'&&typeof switchView==='function'));
T('webkit boot: Day-1 CTA',/Start today.*Legs A/.test(await p.evaluate(()=>document.querySelector('.cta')?.textContent||'')));
for(const v of ['home','lift','run','roadmap','fuel','numbers','track','guide']){await p.evaluate(n=>switchView(n),v);await wait(150);
  T('webkit view: '+v,await p.evaluate(n=>{const e=document.getElementById('view-'+n);return e&&e.offsetParent!==null&&e.innerHTML.length>500;},v));}
// Storage path 1: real input → DB.save → localStorage + IndexedDB mirror + account mirror (window.storage mock).
await p.evaluate(()=>switchView('track'));await wait(200);
await p.evaluate(()=>{document.getElementById('wVal').value='88.4';document.getElementById('wAdd').click();});await wait(900);
const st=await p.evaluate(async()=>{const ls=JSON.parse(localStorage.getItem('cb2_weight')||'[]').length;const cs=(window.__cs['cb2_all']||'').includes('88.4');
  const idb=await new Promise(res=>{const q=indexedDB.databases?indexedDB.databases():Promise.resolve(null);q.then(d=>res(d?d.map(x=>x.name):['n/a'])).catch(()=>res(['err']));});return {ls,cs,idb};});
T('webkit storage: weigh-in → localStorage',st.ls===1,JSON.stringify(st));T('webkit storage: account mirror (window.storage) received it',st.cs,JSON.stringify(st));T('webkit storage: IndexedDB vault exists',Array.isArray(st.idb)&&st.idb.length>0,JSON.stringify(st.idb));
// Storage path 2: backup → wipe → restore (reload) → cloudBoot/idbBoot on the reloaded page.
const backup=await p.evaluate(()=>backupJSON());
const nav=p.waitForNavigation({waitUntil:'load',timeout:15000});await p.evaluate(j=>{localStorage.clear();applyRestoreText(j);},backup);await nav;await wait(900);
T('webkit storage: restore survives reload',await p.evaluate(()=>DB.weight.length===1&&+DB.weight[0].v===88.4));
await p.evaluate(()=>switchView('numbers'));await wait(250);
await p.evaluate(()=>{document.getElementById('dexaLean').value='60';document.getElementById('dexaFat').value='20';document.getElementById('dexaDate').value='2026-09-12';importDexa();});await wait(250);
const dx=await p.evaluate(()=>({bf:currentBodyFatPct(),saved:JSON.parse(localStorage.getItem('cb2_dexa')||'[]').length,backup:backupJSON()}));
T('webkit DEXA: import saved and takes precedence',dx.bf===25&&dx.saved===1&&dx.backup.includes('cb2_dexa'),JSON.stringify(dx));
await wait(2300);await p.evaluate(()=>document.getElementById('dexaLean').scrollIntoView({block:'center'}));await wait(250);
await p.screenshot({path:path.resolve(__dirname,'shots/webkit-numbers-390.png'),fullPage:false});
const dexaReload=p.waitForNavigation({waitUntil:'load',timeout:15000});await p.evaluate(()=>location.reload());await dexaReload;await wait(700);
T('webkit DEXA: result survives reload',await p.evaluate(()=>DB.dexa.length===1&&currentBodyFatPct()===25));
await p.evaluate(()=>switchView('lift'));await wait(250);
await p.evaluate(()=>document.querySelector('[data-d="legsA"]').click());await wait(200);
await p.evaluate(()=>{for(const [field,value] of [['r','8'],['w','50'],['rpe','10']]){const e=document.querySelector(`input[data-ex="ga1"][data-i="0"][data-f="${field}"]`);e.value=value;e.dispatchEvent(new Event('input',{bubbles:true}));}});
const prog=await p.evaluate(()=>({suggestion:document.getElementById('progression-ga1').innerText,saved:JSON.parse(localStorage.getItem('cb2_progression')||'{}').ga1,backup:backupJSON()}));
T('webkit progression: RIR-0 load suggestion persists',prog.saved?.nextLoad===52.5&&prog.suggestion.includes('52.5 kg')&&prog.backup.includes('cb2_progression'),JSON.stringify(prog.saved));
await p.evaluate(()=>switchView('home'));await wait(300);
fs.mkdirSync(path.resolve(__dirname,'shots'),{recursive:true});await p.screenshot({path:path.resolve(__dirname,'shots/webkit-home-390.png'),fullPage:false});
await p.evaluate(()=>switchView('lift'));await wait(300);const liftCopy=await p.evaluate(()=>document.body.innerText);T('webkit lift: pure-muscle copy',liftCopy.includes('six lifting days a week')&&!/Post-race growth|4 lifting days a week|24 September 2026|Strength \+ Speed/.test(liftCopy));await p.screenshot({path:path.resolve(__dirname,'shots/webkit-lift-390.png'),fullPage:false});
T('webkit: no page/console errors',errs.length===0,errs.join('|').slice(0,300));
await b.close();
const pass=R.filter(x=>x.ok).length;console.log(R.filter(x=>!x.ok).map(x=>'FAIL: '+x.name+' → '+(x.detail||'')).join('\n')||'WEBKIT ALL PASS');console.log('WEBKIT RESULT:',pass+'/'+R.length);process.exit(pass===R.length?0:1);})().catch(e=>{console.error('WEBKIT CRASH:',e.message);process.exit(2);});
