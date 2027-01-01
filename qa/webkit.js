// WebKit acceptance (Safari/iOS engine) — boot, every view, the storage paths, a 390×844 screenshot.
// Run: node qa/webkit.js  (after `npx playwright install webkit`; on Linux also `npx playwright install-deps webkit`).
// Chromium remains the functional suite (qa_full.js); this is the Safari-behaviour gate from CLAUDE.md §4 step 6.
const {webkit}=require('playwright');const path=require('path');const fs=require('fs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const R=[];const T=(n,ok,d)=>R.push({name:n,ok:!!ok,detail:d});
(async()=>{const iso=process.argv[2]||'2026-12-05'; // Sat 5 Dec 2026: the first Legs A after Day 1 (Tue 1 Dec)
const b=await webkit.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
await ctx.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await ctx.addInitScript(iso=>{const R=Date;const fixed=new R(iso+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;window.OPENALL=v=>document.querySelectorAll('#view-'+v+' .fold').forEach(f=>f.classList.add('open'));
  window.__CB_3D_OFF=1; /* the drawn figure here; the 3D one has its own check (webkit v20) on dist/ */
  const store={};window.__cs=store;window.storage={async get(k){if(!(k in store))throw new Error('nf');return{key:k,value:store[k]};},async set(k,v){store[k]=String(v);return{key:k,value:v};},async delete(k){delete store[k];return{key:k}},async list(){return{keys:Object.keys(store)}}};},iso);
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
const file=fs.existsSync(path.resolve(__dirname,'ComebackBlueprint.html'))?path.resolve(__dirname,'ComebackBlueprint.html'):path.resolve(__dirname,'../dist/ComebackBlueprint.html');
await p.goto('file://'+file,{waitUntil:'load'});await wait(1200);
T('webkit boot: DB + switchView defined',await p.evaluate(()=>typeof DB==='object'&&typeof switchView==='function'));
T('webkit boot: Legs A CTA (Sat 5 Dec)',/Start today.*Legs A/.test(await p.evaluate(()=>document.querySelector('.cta')?.textContent||'')));
T('webkit dates: Johannesburg zone, dateAdd/todayISO stay on the local day',await p.evaluate(()=>dateAdd(START_ISO,0)===START_ISO&&dateAdd(START_ISO,7)==='2026-12-12'&&todayISO()==='2026-12-05'&&weekStartISO(1)===START_ISO&&weekStartISO(2)==='2026-12-12'));
T('webkit copy: run-era copy retired on Lift/Numbers/footer',await p.evaluate(()=>{switchView('lift');OPENALL('lift');const l=document.getElementById('view-lift').innerText;switchView('numbers');OPENALL('numbers');const n=document.getElementById('view-numbers').innerText;switchView('guide');OPENALL('guide');const g=document.getElementById('view-guide').innerText;return /five lifting days and two runs a week, plus an easy Wednesday walk/.test(l)&&!/Post-race|4 lifting days|six lifting days/.test(l)&&/Maintenance week/.test(n)&&!/Race Block|Race Time Predictor|Goal 10K/.test(n)&&/Muscle · Strength · Health · FFMI 25 · Day 1 Sat 5 Dec 2026 · week 1 starts the same day/.test(g)&&!/Strength \+ Speed/.test(g);}));
for(const v of ['home','lift','run','roadmap','fuel','numbers','track','guide']){await p.evaluate(n=>switchView(n),v);await wait(150);
  T('webkit view: '+v,await p.evaluate(n=>{const e=document.getElementById('view-'+n);return e&&e.offsetParent!==null&&e.innerHTML.length>500;},v));}
// 11 Dec 2026, v18.5 (LEDGER 43): the Wednesday walk in the week fold, the day's supplement line from its one source, and the midday label off leave, on Safari's engine
T('webkit v18.5: on Sat 5 Dec the week fold reads "5 lifts · 2 runs + 1 walk" (the count from the plan), the Fuel "Today" line starts "Today, Sat 5 Dec" and ends with the engine\'s own supplement line, and the midday block is labelled "nothing, by design"',await p.evaluate(()=>{try{switchView('home');const f=document.getElementById('weekHow'),sum=f&&f.querySelector('.ls-sum')?f.querySelector('.ls-sum').textContent.trim():'';switchView('fuel');OPENALL('fuel');const s=document.getElementById('suppToday'),st=s?s.textContent.replace(/\s+/g,' ').trim():'',ml=document.getElementById('midLabel'),mt=ml?ml.textContent.replace(/\s+/g,' ').trim():'',want=String(suppDayTxt(todayISO())).replace(/\s+/g,' ').trim();switchView('guide');return sum==='5 lifts · 2 runs + 1 walk'&&weekCountsTxt()===sum&&/^Today, Sat 5 Dec/.test(st)&&want.length>20&&st.endsWith(want)&&/nothing, by design$/.test(mt);}catch(e){return false;}}));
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
// Storage path 3: delete → Undo puts the entry back in localStorage and the account mirror (26 Sep visual round).
await p.evaluate(()=>switchView('track'));await wait(200);
await p.evaluate(()=>document.querySelector('[data-delw]').click());await wait(250);
const del=await p.evaluate(()=>({n:DB.weight.length,undo:!!document.querySelector('#toast.show .undo')}));
await p.evaluate(()=>{const u=document.querySelector('#toast .undo');if(u)u.click();});await wait(900);
const und=await p.evaluate(()=>({n:DB.weight.length,ls:JSON.parse(localStorage.getItem('cb2_weight')||'[]').length,cs:(window.__cs['cb2_all']||'').includes('88.4')}));
T('webkit storage: delete offers Undo; Undo restores localStorage and the account mirror',del.n===0&&del.undo&&und.n===1&&und.ls===1&&und.cs,JSON.stringify({del,und}));
// Visual: charts drawn at true scale, so Safari renders their labels at full size (the roadmap and gauge were ~4-5 px).
const chartPx=await p.evaluate(async()=>{let min=99,where='';for(const v of ['roadmap','numbers']){switchView(v);OPENALL(v);await new Promise(r=>setTimeout(r,150));document.querySelectorAll('#view-'+v+' svg.chart-svg,#view-'+v+' svg.gauge-svg').forEach(s=>{const k=s.getBoundingClientRect().width/s.viewBox.baseVal.width;s.querySelectorAll('text').forEach(t=>{const f=parseFloat(getComputedStyle(t).fontSize)*k;if(f<min){min=f;where=v+':'+t.textContent;}});});}return {min:+min.toFixed(2),where};});
T('webkit visual: roadmap, ETA and gauge labels render at 10.5 px or more at 390 px',chartPx.min>=10.5,JSON.stringify(chartPx));
// Chart readout (27 Sep): a tap on the roadmap chart prints the date, projected weight and phase above it.
const rd=await p.evaluate(async()=>{switchView('roadmap');await new Promise(r=>setTimeout(r,200));const s=document.querySelector('#rmChart svg[data-tip]');s.scrollIntoView({block:'center'});const b=s.getBoundingClientRect();return {x:b.left+b.width*0.3,y:b.top+b.height/2,id:s.dataset.tip};});
await p.mouse.click(rd.x,rd.y);await wait(150);const rt=await p.evaluate(id=>(document.getElementById(id+'r')||{innerText:''}).innerText.trim(),rd.id);
T('webkit readout: a tap on the roadmap chart prints date, weight and phase',/^\d{1,2} [A-Z][a-z]{2} ’\d\d · \d+\.\d kg · \S/.test(rt),rt);
// Progress photos (27 Sep; P7 2 Dec): a photo picked through the file chooser is stored in IndexedDB as bytes plus the type the encoder really wrote, and decodes on screen.
{const img=path.resolve(__dirname,'shots/webkit-photo-src.jpg');fs.mkdirSync(path.dirname(img),{recursive:true});await p.screenshot({path:img,type:'jpeg'});
 await p.evaluate(()=>{switchView('track');document.querySelector('.track-tabs button[data-tp="measure"]').click();});await wait(300);
 const [fc]=await Promise.all([p.waitForEvent('filechooser',{timeout:5000}),p.click('[data-ph="front"]')]);await fc.setFiles(img);for(let i=0;i<80;i++){await wait(100);if(await p.evaluate(()=>/^Saved · /.test(document.getElementById('toast').innerText)))break;}await wait(300);
 const ph=await p.evaluate(async()=>{const a=await phAll();const im=document.querySelector('#phBody .ph-cmp img');const u=a[0]?new Uint8Array(a[0].buf.slice(0,12)):[];const s=String.fromCharCode.apply(null,u);
   return {n:a.length,type:a[0]&&a[0].blob.type,rec:a[0]&&a[0].type,magic:/^RIFF....WEBP/.test(s)?'image/webp':(u[0]===0xFF&&u[1]===0xD8)?'image/jpeg':'?',ok:!!(im&&im.complete&&im.naturalWidth>0)};});
 T('webkit photos: picked photo stored in IndexedDB (bytes, typed by what the encoder wrote) and shown',ph.n===1&&/^image\/(webp|jpeg)$/.test(ph.type)&&ph.rec===ph.type&&ph.magic===ph.type&&ph.ok,JSON.stringify(ph));
 const focus=await p.evaluate(async()=>{
   const previous=document.querySelector('#phBody [data-phdel]');if(!previous)return false;
   previous.focus();rerenderAll();
   for(let i=0;previous.isConnected&&i<100;i++)await new Promise(r=>setTimeout(r,50));
   return !previous.isConnected&&(document.activeElement.dataset||{}).phdel===previous.dataset.phdel;
 });
 T('webkit K92 the same photo Delete button has keyboard focus after sync',focus);}
await p.evaluate(()=>switchView('home'));await wait(300);
fs.mkdirSync(path.resolve(__dirname,'shots'),{recursive:true});await p.screenshot({path:path.resolve(__dirname,'shots/webkit-home-390.png'),fullPage:false});
await p.evaluate(()=>switchView('lift'));await wait(300);await p.screenshot({path:path.resolve(__dirname,'shots/webkit-lift-390.png'),fullPage:false});
await p.evaluate(()=>switchView('home'));await wait(200);
T('webkit tech: rest timer finishes from wall-clock time after the phone was away',await p.evaluate(async()=>{startRest(90);const f=Date.now();Date.now=()=>f+95000;document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,100));const ok=/^\+0:0\d$/.test(document.getElementById('restTime').textContent)&&document.getElementById('restTimer').classList.contains('over')&&(window.__beeps||0)>=1;Date.now=()=>f;if(typeof restStop==='function')restStop();return ok;}));
T('webkit P3: the rest pill counts over time in gold, -15 and +15 move the end, End hides it; the Set-up accordion holds the Lift toggles; the plate field takes 102,5',await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};switchView('lift');await W(250);
  const t=document.getElementById('liftSet'),b=t&&t.querySelector(':scope > .tool-b');o.closed=!!b&&getComputedStyle(b).display==='none'&&!!document.getElementById('locSeg')&&b.contains(document.getElementById('locSeg'));
  startRest(60);const e0=_restEnd;document.getElementById('restMinus').click();o.m=Math.round((e0-_restEnd)/1000);document.getElementById('restPlus').click();o.p=Math.round((_restEnd-e0)/1000);
  const f=Date.now();Date.now=()=>f+70000;restTick();o.txt=document.getElementById('restTime').textContent;o.over=document.getElementById('restTimer').classList.contains('over');o.show=document.getElementById('restTimer').classList.contains('show');Date.now=()=>f;
  document.getElementById('restEnd').click();o.end=!document.getElementById('restTimer').classList.contains('show');
  const h=document.querySelector('#toolPlate .tool-h');if(h)h.click();const w=document.getElementById('plW');w.value='102,5';w.dispatchEvent(new Event('input',{bubbles:true}));o.plates=document.querySelectorAll('#plateOut .plate').length;o.type=w.type;if(h)h.click();switchView('home');
  return o.closed&&o.m===15&&o.p===0&&/^\+0:1\d$/.test(o.txt)&&o.over&&o.show&&o.end&&o.plates===3&&o.type==='text';}));
T('webkit tech: weekly check-in text for Claude builds',await p.evaluate(()=>/Weekly check-in from The Comeback Blueprint/.test(coachText())&&/Use only the numbers above/.test(coachText())));
T('webkit tech: Track Lifts and Regions panes render (7 regions, then chest, delts and arms counted once)',await p.evaluate(async()=>{switchView('track');await new Promise(r=>setTimeout(r,150));const _rb=document.querySelector('.track-tabs button[data-tp="regions"]');if(_rb)_rb.click();await new Promise(r=>setTimeout(r,150));return document.querySelectorAll('#tp-regions .rg:not(.rg-up)').length===7&&document.querySelectorAll('#tp-regions .rg.rg-up').length===3&&!!document.getElementById('tp-lifts');}));
T('webkit tech: no manifest or service worker on file:// (install layer is http-only)',await p.evaluate(()=>!document.querySelector('link[rel=manifest]')&&!window.__swReg));
// Safari zooms the page when a field under 16 px takes focus; every field in the app must be 16 px or more, and selects draw their own chevron.
{const z=await p.evaluate(()=>{const small=[];for(const v of [...document.querySelectorAll('.tab[data-view]')].map(x=>x.dataset.view)){switchView(v);if(v==='track')document.querySelectorAll('[data-tp]').forEach(x=>x.click());document.querySelectorAll('#view-'+v+' input,#view-'+v+' select,#view-'+v+' textarea').forEach(e=>{if(/file|checkbox|radio|range|hidden/.test(e.type))return;const f=parseFloat(getComputedStyle(e).fontSize);if(f<16)small.push(v+':'+(e.id||e.tagName)+':'+f);});}
  const s=document.querySelector('select.sel'),i=document.getElementById('wVal');return {small,sel:s&&getComputedStyle(s).backgroundImage.slice(0,20),app:s&&(getComputedStyle(s).webkitAppearance||getComputedStyle(s).appearance),inp:getComputedStyle(i).backgroundImage};});
 T('webkit iPhone: no field under 16 px (no focus zoom); selects draw the chevron, number fields do not',z.small.length===0&&/svg/.test(z.sel||'')&&z.app==='none'&&z.inp==='none',JSON.stringify(z));}
// Round-2 engine (27 Sep): lean above the ceiling on a typed body fat never breaks the ETA chart in Safari; the one-tap tape estimate saves and Undo restores.
{const r=await p.evaluate(async()=>{const w0=DB.profile.weight,bf0=DB.profile.bf;DB.profile.weight=98.5;DB.measure.push({date:todayISO(),waist:97,neck:39.5});switchView('roadmap');await new Promise(r=>setTimeout(r,200));const c=[...document.querySelectorAll('#view-roadmap .card')].find(x=>/How Fast Can You Reach/.test(x.textContent));if(!c)return {miss:true};const a={bad:/Infinity|NaN/.test(c.innerHTML),svg:!!c.querySelector('svg[data-tip]'),btn:!!c.querySelector('.bf-stale button')};const bt=c.querySelector('.bf-stale button');if(bt)bt.click();await new Promise(r=>setTimeout(r,300));const b={bf:DB.profile.bf,ls:JSON.parse(localStorage.getItem('cb2_profile')).bf,undo:!!document.querySelector('#toast.show .undo')};const u=document.querySelector('#toast .undo');if(u)u.click();await new Promise(r=>setTimeout(r,300));const z={bf:DB.profile.bf,ls:JSON.parse(localStorage.getItem('cb2_profile')).bf};DB.measure.pop();DB.profile.weight=w0;DB.save();return {a,b,z,bf0};});
 T('webkit engine: lean above the ceiling shows the body-fat state with no broken chart; the tape estimate saves to localStorage and Undo restores it',!r.miss&&!r.a.bad&&!r.a.svg&&r.a.btn&&r.b.bf===24.1&&r.b.ls===24.1&&r.b.undo&&r.z.bf===r.bf0&&r.z.ls===r.bf0,JSON.stringify(r));}
// Round-2 coach (27 Sep 2026): Home follows today's session in Safari too. One set typed in the real Lift grid turns the CTA into "Continue".
{await p.evaluate(()=>{switchView('home');const c=document.querySelector('#view-home .cta');if(c)c.click();});await wait(300);
 await p.evaluate(()=>{const put=(f,v)=>{const i=document.querySelector('#liftBody input.cell[data-ex="ga1"][data-i="0"][data-f="'+f+'"]');if(i){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));}};put('r','8');put('w','60');});await wait(300);
 const c=await p.evaluate(()=>{switchView('home');return {cta:((document.querySelector('#view-home .cta')||{}).textContent||'').trim(),ls:JSON.parse(localStorage.getItem('cb2_sessions')||'[]').filter(x=>x.dateISO===todayISO()).length};});
 T('webkit home: one logged set turns the CTA into "Continue Legs A — 1 of 8 exercises", and the session is in localStorage',/^▶ Continue Legs A — 1 of 8 exercises$/.test(c.cta)&&c.ls===1,JSON.stringify(c));}
// Lift (round 2): guided mode scrolls to the current exercise under the sticky header in Safari too.
{const g=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('lift');const hb=document.querySelector('#locSeg button[data-loc="home"]');if(hb)hb.click();await W(250);const B=re=>[...document.querySelectorAll('#liftBody button')].find(b=>re.test(b.textContent.trim()));const gm=B(/Guide me/);if(!gm)return {err:'no Guide me'};gm.click();await W(250);const n=B(/^Next ›$/);if(n)n.click();await W(250);
  const x=document.querySelector('#liftBody .ex'),row=x&&x.querySelector('.set-row'),h=document.querySelector('header.app'),nav=document.querySelector('nav.tabs');const r=x&&row&&h?{top:Math.round(x.getBoundingClientRect().top),hb:Math.round(h.getBoundingClientRect().bottom),row:Math.round(row.getBoundingClientRect().bottom),nt:Math.round(nav?nav.getBoundingClientRect().top:innerHeight)}:{err:'no card'};
  focusOn=false;const gy=document.querySelector('#locSeg button[data-loc="gym"]');if(gy)gy.click();switchView('home');return r;});
 T('webkit lift: guided Next lands on the current exercise below the header, first set row on screen',!g.err&&g.top>=g.hb-2&&g.top<422&&g.row<=g.nt,JSON.stringify(g));}
// A South African keypad types "88,4": the log fields are text fields with a decimal keypad, so Safari keeps the comma; refusals are named and save nothing.
{await p.evaluate(()=>{switchView('track');document.querySelector('[data-tp="weight"]').click();});await wait(300);
 await p.fill('#wDate','2026-11-27');await p.fill('#wVal','88,9');await p.click('#wAdd');await wait(300);
 const c1=await p.evaluate(()=>({has:DB.weight.some(x=>x.date==='2026-11-27'&&x.v===88.9),typ:document.getElementById('wVal')?document.getElementById('wVal').type:'gone'}));
 await p.fill('#wDate','2026-11-26');await p.fill('#wVal','886');await p.click('#wAdd');await wait(300);
 const c2=await p.evaluate(()=>({none:!DB.weight.some(x=>x.date==='2026-11-26'),err:/^err/.test(document.getElementById('toast').className),msg:document.getElementById('toast').innerText}));
 T('webkit data: "88,9" is read as 88.9 kg from a text field with a decimal keypad; 886 kg is refused with an error toast and nothing is saved',c1.has&&c2.none&&c2.err&&/between 30 and 250/.test(c2.msg),JSON.stringify({c1,c2}));}
// Round-2 audit (27 Sep 2026): the toast, macro tiles and lean-tier tiles as Safari lays them out (WebKit clipped the Fat tile).
{const u=await p.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('home');undoToast('Weigh-in deleted',()=>{});await W(450);const t=document.getElementById('toast'),sp=t.querySelector('span');const o={tw:Math.round(t.getBoundingClientRect().width),th:Math.round(sp.getBoundingClientRect().height)};t.className='';
  switchView('numbers');await W(200);const g=document.querySelector('#view-numbers .macro-row');o.macro=g?[g.scrollWidth,g.clientWidth]:null;o.tops=[];
  for(const bf of [10,18]){const b=document.querySelector('#ceilBfSeg button[data-bf="'+bf+'"]');if(b){b.click();await W(80);}o.tops.push([...document.querySelectorAll('#ceilOut .dose .dv')].map(v=>{const n=v.firstChild;if(!n||n.nodeType!==3)return null;const rg=document.createRange();rg.setStart(n,0);rg.setEnd(n,1);return Math.round(rg.getBoundingClientRect().top);}));}return o;});
 T('webkit layout: a short toast sits on one line, the macro tiles fit their box, and the lean-tier values share one line',u.th<24&&u.tw>195&&!!u.macro&&u.macro[0]<=u.macro[1]&&u.tops.length===2&&u.tops.every(a=>a.length===3&&a.every(x=>x!=null&&Math.abs(x-a[0])<=1)),JSON.stringify(u));}
// Round-3 stage S1 (29 Sep 2026): a corrupt store never bricks the app, Restore refuses the wrong shape, the page policy keeps the real fonts, a full store never reports "saved", the vault connection closes, two open copies reload from storage -- as Safari lays it out.
{const {fontReply}=require('./fontroute');
 const MOCKS=iso=>"(function(){var R=Date;var fixed=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;})();";
 const CSPW="window.__csp=[];document.addEventListener('securitypolicyviolation',function(e){window.__csp.push(e.violatedDirective+' '+e.blockedURI);});";
 const RAWS=o=>'localStorage.clear();'+Object.entries(o).map(([k,v])=>'localStorage.setItem('+JSON.stringify(k)+','+JSON.stringify(v)+');').join('');
 const safe=async(pg,fn,arg)=>{try{return await pg.evaluate(fn,arg);}catch(e){return {err:String(e&&e.message||e).slice(0,140)};}};
 const mkctx=async(init,fonts)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
   await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>{const f=fonts?fontReply(r.request().url()):null;if(f)r.fulfill({status:f.status,contentType:f.contentType,headers:f.headers,body:f.body});else r.fulfill({status:200,contentType:'text/css',body:''});});
   await c.addInitScript(init);return c;};
 const open=async(c)=>{const pg=await c.newPage();pg.__errs=[];pg.on('pageerror',e=>pg.__errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')pg.__errs.push(m.text());});await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);return pg;};
 {const c=await mkctx(MOCKS('2026-12-23')+RAWS({cb2_pure:'true'}));const pg=await open(c);
  await require('./track_recovery')(pg,(n,ok,d)=>T('webkit '+n,ok,d));await c.close();}
 {const c=await mkctx(MOCKS('2026-12-12')+RAWS({cb2_pure:'true'}));const pg=await open(c);
  await require('./guided_resume')(pg,(n,ok,d)=>T('webkit '+n,ok,d));await c.close();}
 {const c=await mkctx(MOCKS('2026-12-12')+RAWS({cb2_pure:'true'}));const pg=await open(c);
  await require('./lift_set_recovery')(pg,(n,ok,d)=>T('webkit '+n,ok,d));await c.close();}
 // fonts and the policy
 {const c=await mkctx(MOCKS('2026-12-14')+CSPW,true);const pg=await open(c);let r=null;
  for(let i=0;i<50&&!(r&&r.mano&&r.media==='none');i++){await wait(150);r=await safe(pg,()=>{const L=[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/['"]/g,''));const lk=document.querySelector('link[rel=stylesheet][href*="fonts.googleapis"]');return {mano:L.includes('Manrope'),media:lk?lk.media:'none',csp:window.__csp.length};});}
  const bootErrs=pg.__errs.length;const n=await safe(pg,async()=>{const m=document.querySelector('meta[http-equiv="Content-Security-Policy"]');let f='allowed';try{await fetch('data:text/plain,hi');}catch(e){f='blocked';}await new Promise(r=>setTimeout(r,200));return {pol:m?m.content:'',fetch:f,viol:window.__csp.filter(v=>/^connect-src/.test(v)).length};});
  T('webkit CSP: the page policy (font-src data:) lets the inlined fonts load (Manrope loads, no Google Fonts stylesheet), boot raises no violation, and fetch is refused',!!r&&r.mano&&r.media==='none'&&r.csp===0&&!!n&&/connect-src 'none'/.test(n.pol||'')&&n.fetch==='blocked'&&n.viol>=1&&bootErrs===0,JSON.stringify({r,n,bootErrs,e:pg.__errs.join('|').slice(0,160)}));await c.close();}
 // a corrupt store already on the device
 {const BAD={cb2_weight:'[null,{},{"date":5,"v":"x"}]',cb2_sessions:'"abc"',cb2_measure:'{"a":1}',cb2_profile:'[]',cb2_bulk:'"zzz"',cb2_steps:'{oops',cb2_ceilbf:'1e999'};
  const c=await mkctx(MOCKS('2026-12-14')+RAWS(BAD));const pg=await open(c);
  const v=await safe(pg,async(V)=>{const o=[];for(const x of V){try{switchView(x);await new Promise(r=>setTimeout(r,90));const e=document.getElementById('view-'+x);o.push(e&&e.innerHTML.length>500?1:0);}catch(err){o.push('E');}}const ban=document.getElementById('storageWarnAll');return {o,ban:ban.classList.contains('show')&&/could not be read/.test(ban.textContent),bad:Object.keys(_bad).length,w:DB.weight.length,mode:bulkMode};},['home','lift','run','roadmap','fuel','numbers','track','guide']);
  T('webkit boot: seven keys holding the wrong shape still boot in Safari; all eight views render on the defaults and one banner says what was set aside',!!v&&Array.isArray(v.o)&&v.o.every(x=>x===1)&&v.ban&&v.bad>=6&&v.w===0&&v.mode==='aggr'&&pg.__errs.length===0,JSON.stringify(v)+pg.__errs.join('|').slice(0,120));
  const rr=await safe(pg,()=>{const snap=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return JSON.stringify(o);};window.confirm=()=>true;const before=snap();doRestore();const ta=document.getElementById('dataTa');if(ta)ta.value='{"cb2_weight":[null,{},{"date":5,"v":"x"}]}';const ap=document.getElementById('dataApply');if(ap)ap.click();const t=document.getElementById('toast');const a={err:/^err/.test(t.className),msg:t.innerText.slice(0,70),same:snap()===before};
    doRestore();if(ta)ta.value='\uFEFF'+JSON.stringify({cb2_weight:[{date:'2026-12-08',v:87.7}]})+'\r\n';if(ap)ap.click();a.bom=/87\.7/.test(localStorage.getItem('cb2_weight')||'');return a;});
  T('webkit restore: a wrong-shaped file is refused with nothing written, and a pasted file that starts with a byte-order mark restores',!!rr&&rr.err&&/valid backup/.test(rr.msg||'')&&rr.same&&rr.bom,JSON.stringify(rr));await c.close();}
 // full storage, and the vault connection
 {const c=await mkctx(MOCKS('2026-12-14')+RAWS({cb2_pure:'true',cb2_weight:'[{"date":"2026-12-06","v":88.4}]'}));const pg=await open(c);
  const r=await safe(pg,async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};const orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(/^cb2_/.test(k))throw new DOMException('quota','QuotaExceededError');return orig.call(this,k,v);};
    const el=document.getElementById('qW');if(el){el.value='90.5';quickLogWeight();}await W(80);const t=document.getElementById('toast');out.toast=t.className+'|'+t.innerText;out.undo=!!t.querySelector('.undo');const ban=document.getElementById('storageWarnAll');out.ban=ban.classList.contains('show')&&/full or refusing/.test(ban.textContent);
    Storage.prototype.setItem=orig;switchView('track');await W(150);const w2=document.getElementById('wVal');if(w2){w2.value='90.7';const ad2=document.getElementById('wAdd');if(ad2)ad2.click();}await W(80);out.ok=document.getElementById('toast').className;out.banGone=!document.getElementById('storageWarnAll').classList.contains('show');
    const opened=[];const oo=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n){const rq=oo.apply(this,arguments);if(n==='cb2')rq.addEventListener('success',()=>{opened.push(rq.result);});return rq;};const oc=IDBDatabase.prototype.close;IDBDatabase.prototype.close=function(){this.__closed=true;return oc.apply(this,arguments);};
    for(let i=0;i<3;i++){DB.weight.push({date:'2026-09-2'+(2+i),v:89+i});DB.save();await W(80);}await _idbLast;await W(250);out.opened=opened.length;out.stillOpen=opened.filter(d=>!d.__closed).length;
    out.del=await new Promise(res=>{const d=indexedDB.deleteDatabase('cb2');d.onsuccess=()=>res('deleted');d.onblocked=()=>res('blocked');d.onerror=()=>res('error');setTimeout(()=>res('timeout'),3000);});return out;});
  T('webkit storage: with the store full a log says "Not saved" with no Undo and the banner shows; the banner clears when writes work again; the vault connection is closed after each save',!!r&&/^err/.test(r.toast||'')&&/Not saved/.test(r.toast||'')&&r.undo===false&&r.ban===true&&!/^err/.test(r.ok||'')&&r.banGone===true&&r.opened>=3&&r.stillOpen===0&&r.del==='deleted',JSON.stringify(r));await c.close();}
 // two open copies
 {const c=await mkctx(MOCKS('2026-12-14')+"if(!sessionStorage.getItem('__s')){sessionStorage.setItem('__s','1');}");const A=await open(c);
  await safe(A,()=>{localStorage.setItem('cb2_weight',JSON.stringify([{date:'2026-12-06',v:88.4}]));reloadDB();});
  const B2=await open(c);
  await safe(B2,async()=>{const el=document.getElementById('qW');if(el){el.value='91,0';quickLogWeight();}await new Promise(r=>setTimeout(r,120));});
  let ra=null;for(let i=0;i<30&&!(ra&&ra.n===2);i++){await wait(120);ra=await safe(A,()=>({n:DB.weight.length,toast:document.getElementById('toast').innerText}));}
  T('webkit two copies: a second open copy in Safari takes the first one\'s new log and says so instead of overwriting it',!!ra&&ra.n===2&&/Another open copy/.test(ra.toast||''),JSON.stringify(ra));await c.close();}
}
// Round-3 stage S2 (29 Sep 2026): the Lift's logging states as Safari runs them -- Fill is a suggestion until the tick, a tap selects the cell (iOS ignores a synchronous select), gym and home sets are two records in localStorage, the Lift tab keeps its place, a resumed page redraws Home.
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();window.__off=0;class M extends R{constructor(...a){if(a.length===0)super(base+window.__off);else super(...a);}static now(){return base+window.__off;}}window.Date=M;})();";
 const SEEDW='localStorage.clear();localStorage.setItem("cb2_pure","true");localStorage.setItem("cb2_sessions",JSON.stringify([{id:"w1",dateISO:"2026-12-09",day:"pullA",loc:"gym",entries:{la1:[{r:"10",w:"80"},{r:"10",w:"80"},{r:"9",w:"80"}]}}]));';
 const safe=async(pg,fn,arg)=>{try{return await pg.evaluate(fn,arg);}catch(e){return {err:String(e&&e.message||e).slice(0,140)};}};
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-16')+SEEDW);
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));pg.on('console',m=>{if(m.type()==='error')perr.push(m.text());});
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 const cell=(ex,i,f)=>'input[data-ex="'+ex+'"][data-i="'+i+'"][data-f="'+f+'"]';
 await safe(pg,()=>goToLift());await wait(300);
 await safe(pg,()=>fillFromLast('la1'));await wait(200);
 const f0=await safe(pg,()=>{const raw=JSON.parse(localStorage.getItem('cb2_sessions')||'[]');return {today:raw.filter(x=>x.dateISO==='2026-12-16').length,pend:document.querySelectorAll('#liftBody tr.set-row.pending').length,on:document.querySelectorAll('#liftBody .chk.on').length};});
 await safe(pg,()=>document.querySelector('#liftBody .chk[data-chk="la1"][data-i="0"]').click());await wait(250);
 const f1=await safe(pg,()=>{const raw=JSON.parse(localStorage.getItem('cb2_sessions')||'[]').filter(x=>x.dateISO==='2026-12-16');return {n:raw.length,la:raw[0]&&raw[0].entries.la1?JSON.stringify(raw[0].entries.la1):null,pend:document.querySelectorAll('#liftBody tr.set-row.pending').length};});
 T('webkit lift: Fill prefills dashed rows that are not in localStorage; the tick writes exactly that set',!!f0&&f0.today===0&&f0.pend===3&&f0.on===0&&!!f1&&f1.n===1&&f1.la==='[{"r":"5","w":"80"}]'&&f1.pend===2,JSON.stringify({f0,f1}));
 // a tap on a filled cell selects it (iOS ignores a synchronous select, so the handler also selects on a timer)
 const _wc=await pg.$(cell('la1',0,'w'));if(_wc)await _wc.click();else console.log('FAIL WebKit lift weight cell missing (la1 row 0): the seeded session is not on the mocked day any more');let sel=null;for(let i=0;i<20;i++){await wait(60);sel=await safe(pg,()=>{const e=document.activeElement;return {f:e&&e.dataset&&e.dataset.f,a:e&&e.selectionStart,b:e&&e.selectionEnd,n:e&&e.value.length};});if(sel&&sel.n===2&&sel.a===0&&sel.b===2)break;}
 T('webkit lift: tapping a filled cell selects its contents in Safari, so typing replaces it',!!sel&&sel.f==='w'&&sel.a===0&&sel.b===sel.n&&sel.n===2,JSON.stringify(sel));
 // gym set, switch to home, home set: two records, each with its own loc, in localStorage
 await safe(pg,()=>{const e=document.querySelector('input[data-ex="la1"][data-i="1"][data-f="r"]');e.value='9';e.dispatchEvent(new Event('input',{bubbles:true}));const w=document.querySelector('input[data-ex="la1"][data-i="1"][data-f="w"]');w.value='82.5';w.dispatchEvent(new Event('input',{bubbles:true}));});
 await safe(pg,()=>document.querySelector('#locSeg button[data-loc="home"]').click());await wait(300);
 const h0=await safe(pg,()=>({r0:document.querySelector('input[data-ex="la1"][data-i="0"][data-f="r"]').value,toast:document.getElementById('toast').innerText}));
 await safe(pg,()=>{const e=document.querySelector('input[data-ex="la1"][data-i="0"][data-f="r"]');e.value='12';e.dispatchEvent(new Event('input',{bubbles:true}));const w=document.querySelector('input[data-ex="la1"][data-i="0"][data-f="w"]');w.value='15';w.dispatchEvent(new Event('input',{bubbles:true}));});await wait(200);
 const h1=await safe(pg,()=>{const raw=JSON.parse(localStorage.getItem('cb2_sessions')||'[]').filter(x=>x.dateISO==='2026-12-16');return raw.map(x=>x.loc+':'+x.entries.la1.map(q=>q.r+'x'+q.w).join('/')).sort().join(' | ');});
 T('webkit lift: after gym sets, Home opens its own empty grid and its own record; localStorage holds one record per place',!!h0&&h0.r0===''&&/Commercial Gym log/.test(h0.toast||'')&&h1==='gym:5x80/9x82.5 | home:12x15',JSON.stringify({h0,h1}));
 // the Lift tab: a re-tap changes nothing, and a round trip through Fuel comes back to the same place
 await safe(pg,()=>document.querySelector('#locSeg button[data-loc="gym"]').click());await wait(300);
 const y=await safe(pg,()=>{const x=document.querySelectorAll('#liftBody .ex')[3];const y=Math.round(x.getBoundingClientRect().top+scrollY-120);window.scrollTo(0,y);document.getElementById('liftBody').dataset.mark='1';return y;});await wait(150);
 await pg.click('.tab[data-view="lift"]');await wait(300);
 const t1=await safe(pg,()=>({sy:Math.round(scrollY),mark:document.getElementById('liftBody').dataset.mark}));
 await pg.click('.tab[data-view="fuel"]');await wait(300);await pg.click('.tab[data-view="lift"]');await wait(400);
 const t2=await safe(pg,()=>Math.round(scrollY));
 T('webkit lift: tapping the Lift tab on Lift keeps the place and the page; Fuel and back returns to the same place',typeof y==='number'&&y>1000&&!!t1&&Math.abs(t1.sy-y)<=3&&t1.mark==='1'&&Math.abs(t2-y)<=3,JSON.stringify({y,t1,t2}));
 // a page restored after midnight (pageshow) redraws Home
 await safe(pg,()=>switchView('home'));await wait(250);
 await safe(pg,()=>{window.__off=20*60*1000+15*3600*1000;window.dispatchEvent(new Event('pageshow'));});await wait(300);
 const d1=await safe(pg,()=>({today:todayISO(),cta:(document.querySelector('#view-home .cta')||{}).textContent}));
 T('webkit home: a resumed page (pageshow) after the date has moved redraws Home for the new day',!!d1&&d1.today==='2026-12-17'&&/Legs B/.test(d1.cta||''),JSON.stringify(d1));
 T('webkit S2: no page errors in these steps',perr.length===0,perr.join('|').slice(0,200));
 await c.close();}
 // LV (Fri 4 Dec 2026, LEDGER 40): leave layer in Safari, Sat 19 Dec = day 9 of leave
 {const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const safe=async(pg,fn,arg)=>{try{return await pg.evaluate(fn,arg);}catch(e){return {err:String(e&&e.message||e).slice(0,140)};}};
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-19'));
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));pg.on('console',m=>{if(m.type()==='error')perr.push(m.text());});
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 const lh=await safe(pg,()=>{switchView('home');const g=i=>document.getElementById(i);return {card:g('leaveCard')?g('leaveCard').querySelector('.card-t').textContent.trim():null,brief:g('briefLeave')?g('briefLeave').textContent.slice(0,40):null,sw:document.documentElement.scrollWidth};});
 await safe(pg,()=>switchView('fuel'));await wait(300);
 const lf=await safe(pg,()=>({fl:!!document.getElementById('fuelLeave'),trim:document.querySelectorAll('#mealPlanWrap .mp-trim').length,sw:document.documentElement.scrollWidth}));
 T('webkit leave: Sat 19 Dec Home shows the leave card (day 9 of 32) and the Brief leave line, Fuel shows the leave note and a trim line under each meal-plan day, no sideways scroll, no console error',!!lh&&lh.card==='On leave \u00b7 day 9 of 32'&&/^Leave: day 9 of 32/.test(lh.brief||'')&&lh.sw<=390&&!!lf&&lf.fl&&lf.trim===3&&lf.sw<=390&&perr.length===0,JSON.stringify({lh,lf,perr:perr.slice(0,2)}));
 await c.close();
 // v18.1 (5 Dec 2026): the leave card's fold on Safari's engine. Sat 12 Dec = leave day 2 and the last day of the Day-1 baseline card: the fold is closed, the heading and the span line show, the baseline card sits above the leave card; a tap opens it and a second tap closes it; the header does not move on screen when it opens (CLAUDE.md gotcha 47: compare position, not scrollY); day 1 (Fri 11 Dec) opens it.
 const c2=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c2.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c2.addInitScript(MOCKS('2026-12-12'));
 const pg2=await c2.newPage();const perr2=[];pg2.on('pageerror',e=>perr2.push(e.message));pg2.on('console',m=>{if(m.type()==='error')perr2.push(m.text());});
 await pg2.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 const lfst=()=>safe(pg2,()=>{const g=i=>document.getElementById(i),f=g('leaveFold'),p=f&&f.querySelector('.prose'),h=f&&f.querySelector('.tool-h'),lc=g('leaveCard'),bc=g('baselineCard'),vis=e=>!!e&&e.getClientRects().length>0;return {open:!!f&&f.classList.contains('open'),prose:vis(p),exp:h&&h.getAttribute('aria-expanded'),top:h?Math.round(h.getBoundingClientRect().top):null,head:lc&&lc.querySelector('.card-t')?lc.querySelector('.card-t').textContent.trim():null,headVis:vis(lc&&lc.querySelector('.card-t')),spanVis:vis(lc&&lc.querySelector('.card-st')),h:lc?Math.round(lc.getBoundingClientRect().height):null,baseAbove:!!(bc&&lc&&(bc.compareDocumentPosition(lc)&4)),sw:document.documentElement.scrollWidth};});
 await safe(pg2,()=>switchView('home'));await wait(300);
 await safe(pg2,()=>{const h=document.querySelector('#leaveFold .tool-h');if(h)h.scrollIntoView({block:'center'});});await wait(250);
 const f0=await lfst();await pg2.click('#leaveFold .tool-h');await wait(300);const f1=await lfst();await pg2.click('#leaveFold .tool-h');await wait(300);const f2=await lfst();
 await c2.close();
 const c3=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c3.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c3.addInitScript(MOCKS('2026-12-11'));
 const pg3=await c3.newPage();await pg3.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 const d1=await safe(pg3,()=>{const f=document.getElementById('leaveFold'),p=f&&f.querySelector('.prose'),lc=document.getElementById('leaveCard');return {open:!!f&&f.classList.contains('open'),prose:!!p&&p.getClientRects().length>0,head:lc&&lc.querySelector('.card-t')?lc.querySelector('.card-t').textContent.trim():null,txt:p?p.textContent.replace(/\s+/g,' '):''};});
 await c3.close();
 // 5 Dec 2026, v18.1 review: Fri 11 Dec's prose now carries the corrected drink line (any drink comes after training, no heavy nights), never "skip the night before" a leg day.
 T('webkit leave fold: Sat 12 Dec (leave day 2) the fold is closed with the heading and span line showing and the card under 300 px, the baseline card is above it, a tap opens it (aria-expanded true, prose showing) with its header where it was on screen, a second tap closes it, no sideways scroll or console error; Fri 11 Dec (day 1) it is open',
  !!f0&&!f0.err&&f0.open===false&&f0.prose===false&&f0.exp==='false'&&f0.head==='On leave · day 2 of 32'&&f0.headVis&&f0.spanVis&&f0.h<300&&f0.baseAbove&&!!f1&&f1.open&&f1.prose&&f1.exp==='true'&&Math.abs(f1.top-f0.top)<=2&&!!f2&&f2.open===false&&f2.prose===false&&f2.sw<=390&&perr2.length===0&&!!d1&&d1.open===true&&d1.prose===true&&d1.head==='On leave · day 1 of 32'&&d1.txt.includes('Every day on leave has a session, so any drink comes after training, and a heavy night slows muscle repair even with protein in: no heavy nights, and still have the 20:00 protein.')&&!/skip the night before/.test(d1.txt),JSON.stringify({f0,f1,f2,d1,perr2:perr2.slice(0,2)}));}
// Round-3 stage S3 (29 Sep 2026): accessibility as Safari runs it -- the keyboard pattern on the tab bar and the custom accordion buttons, the focus ring (Safari's own default ring was 2.94:1 on the segment buttons), the toast live region, the Lift toggles keeping the page in place, and the tab bar's layout unchanged by the new tablist wrapper.
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const DEMO=fs.readFileSync(path.join(__dirname,'fixtures/demo.setup.js'),'utf8').trim().split('\n').pop();
 const safe=async(pg,fn,arg)=>{try{return await pg.evaluate(fn,arg);}catch(e){return {err:String(e&&e.message||e).slice(0,140)};}};
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-14')+'try{localStorage.clear();}catch(e){}'+DEMO);
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));pg.on('console',m=>{if(m.type()==='error')perr.push(m.text());});
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 // tab bar layout: eight columns edge to edge (the tablist wrapper must not change the layout). Since P4b a tab is never narrower than its label, so a long label (Roadmap, Numbers) may take a little more than an equal share; every tab stays 48 px+ at 390
 const lay=await safe(pg,()=>{const r=[...document.querySelectorAll('nav.tabs .tab')].map(t=>t.getBoundingClientRect());return {n:r.length,w:r.map(x=>Math.round(x.width*10)/10),first:Math.round(r[0].left),last:Math.round(r[r.length-1].right),navH:Math.round(document.querySelector('nav.tabs').getBoundingClientRect().height)};});
 T('webkit a11y: the tab bar is still eight columns across the full width, each 48 px or wider (equal shares, a long label a little wider)',!!lay&&lay.n===8&&lay.w.every(x=>x>=48)&&Math.max(...lay.w)-Math.min(...lay.w)<=6&&lay.first<=1&&lay.last>=389,JSON.stringify(lay));
 // keyboard on the tab bar
 await safe(pg,()=>document.getElementById('tab-home').focus());await pg.keyboard.press('ArrowRight');await wait(300);
 const k1=await safe(pg,()=>({ae:document.activeElement.id,act:(document.querySelector('.view.active')||{}).id,sel:(document.querySelector('[role=tab][aria-selected=true]')||{}).id,title:document.title}));
 await pg.keyboard.press('End');await wait(300);const k2=await safe(pg,()=>({ae:document.activeElement.id,act:(document.querySelector('.view.active')||{}).id}));
 T('webkit a11y: Right and End move along the tab bar (focus, selection and view together) and the title follows',!!k1&&k1.ae==='tab-lift'&&k1.act==='view-lift'&&k1.sel==='tab-lift'&&/^Lift/.test(k1.title)&&!!k2&&k2.ae==='tab-guide'&&k2.act==='view-guide',JSON.stringify({k1,k2}));
 // a custom accordion button from the keyboard
 await safe(pg,()=>switchView('fuel'));await wait(400);
 await safe(pg,()=>document.querySelector('.supp-h').focus());await pg.keyboard.press('Enter');await wait(150);
 const a1=await safe(pg,()=>{const h=document.querySelector('.supp-h');return {exp:h.getAttribute('aria-expanded'),open:document.getElementById(h.getAttribute('aria-controls')).classList.contains('open'),kept:document.activeElement===h};});
 await pg.keyboard.press('Space');await wait(150);
 const a2=await safe(pg,()=>{const h=document.querySelector('.supp-h');return {exp:h.getAttribute('aria-expanded'),kept:document.activeElement===h};});
 T('webkit a11y: Enter opens and Space closes a supplement accordion (role=button div), aria-expanded in step, focus kept',!!a1&&a1.exp==='true'&&a1.open&&a1.kept&&!!a2&&a2.exp==='false'&&a2.kept,JSON.stringify({a1,a2}));
 // the focus ring in Safari
 // 5 Dec 2026, v18: the role=link card on Home was removed in the first-sight pass; the Home control that takes the ring is the Next Milestone card's text button, so the list ends '#milestoneCard .btn-text' (was '.card[role=link]').
 await pg.keyboard.press('Tab');
 const ring=await safe(pg,async()=>{const out=[],W=ms=>new Promise(r=>setTimeout(r,ms));const chk=async(v,sel)=>{switchView(v);await W(250);if(v==='lift'){const t=document.getElementById('liftSet'),h=document.getElementById('liftSetH');if(t&&h&&!t.classList.contains('open'))h.click();await W(60);}const e=[...document.querySelectorAll(sel)].find(x=>x.getClientRects().length);if(!e){out.push('missing '+sel);return;}e.focus();await W(320);const cs=getComputedStyle(e);if(cs.outlineStyle!=='solid'||parseFloat(cs.outlineWidth)<2||cs.outlineColor!=='rgb(255, 197, 61)')out.push(sel+' '+cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor);};
   await chk('lift','#locSeg button');await chk('lift','#liftBody .chk');await chk('lift','#dayPills .pill');await chk('fuel','.supp-h');await chk('track','#tp-weight .del');await chk('track','.track-tabs button');await chk('home','#milestoneCard .btn-text');return out;});
 T('webkit a11y: segment buttons, ticks, pills, accordions, deletes and links show a 2 px gold focus ring in Safari (not the default 2.94:1 one)',Array.isArray(ring)&&ring.length===0,JSON.stringify(ring));
 // the Lift toggles keep the page in place when tapped
 await safe(pg,()=>switchView('lift'));await wait(400);
 await safe(pg,()=>{const t=document.getElementById('liftSet'),h=document.getElementById('liftSetH');if(t&&h&&!t.classList.contains('open'))h.click();});await wait(150);
 const s0=await safe(pg,()=>{const e=document.querySelector('#locSeg');e.scrollIntoView({block:'center'});return {y:Math.round(scrollY),top:Math.round(e.getBoundingClientRect().top)};});await wait(150);
 await pg.click('#locSeg button[data-loc="home"]');await wait(500);
 const s1=await safe(pg,()=>({y:Math.round(scrollY),top:Math.round(document.querySelector('#locSeg').getBoundingClientRect().top),pressed:document.querySelector('#locSeg button[data-loc="home"]').getAttribute('aria-pressed')}));
 // 5 Dec 2026, v18: the scrollY comparison (Math.abs(s1.y-s0.y)<=2) was dropped on purpose (CLAUDE.md gotcha 47): text above the toggle can re-wrap on other fonts, so scrollY moves while the control stays put. The check compares the toggle's position on screen (top), which is what the reader sees.
 T('webkit a11y: tapping the Lift Home/Gym toggle leaves the page and the toggle where they were, and the new choice is aria-pressed',!!s0&&!!s1&&s0.y>50&&Math.abs(s1.top-s0.top)<=2&&s1.pressed==='true',JSON.stringify({s0,s1}));
 // toast live region
 const t0=await safe(pg,()=>{const t=document.getElementById('toast');const a=[t.getAttribute('role'),t.getAttribute('aria-live')].join('/');toast('That did not save',false,true);return {fresh:a,bad:[t.getAttribute('role'),t.getAttribute('aria-live')].join('/')};});
 await safe(pg,()=>{window.__u=0;undoToast('Deleted',()=>{window.__u++;});window.__ub=document.querySelector('#toast .undo');});
 let gone=false;for(let i=0;i<45&&!gone;i++){await wait(200);gone=(await safe(pg,()=>document.getElementById('toast').className===''&&document.getElementById('toast').innerHTML===''))===true;}
 const t1=await safe(pg,()=>{const b=window.__ub;if(b)b.click();return {u:window.__u,btns:document.querySelectorAll('#toast button').length};});
 T('webkit a11y: the toast is a live region from first paint (alert for errors); a faded toast leaves no words or Undo, and a stale Undo runs nothing',!!t0&&t0.fresh==='status/polite'&&t0.bad==='alert/assertive'&&gone&&!!t1&&t1.u===0&&t1.btns===0,JSON.stringify({t0,gone,t1}));
 T('webkit a11y: no page errors in these steps',perr.length===0,perr.join('|').slice(0,200));
 await c.close();}
// Strength (28 Oct 2026): the Lift set grid in Safari's engine -- a Top row, back-off rows, the 90% back-off suggestion, the top-set rest
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-26')+'localStorage.clear();localStorage.setItem("cb2_pure","true");');
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 let g=null;try{g=await pg.evaluate(()=>{switchView('lift');curDay='legsA';renderDayPills();renderLiftDay();const ex=document.querySelector('#liftBody .ex');const rows=[...ex.querySelectorAll('.set-row')];const w=document.querySelector('input[data-ex="ga1"][data-i="0"][data-f="w"]'),r=document.querySelector('input[data-ex="ga1"][data-i="0"][data-f="r"]');
  r.value='5';r.dispatchEvent(new Event('input',{bubbles:true}));w.value='100';w.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#liftBody .chk[data-chk="ga1"][data-i="0"]').click();
  return {n:rows.length,l0:rows[0].querySelector('.set-no').textContent,l1:rows[1].querySelector('.set-no').textContent,top:!!ex.querySelector('.set-sep[data-kind="top"]'),sug:(ex.querySelector('.bo-sug')||{}).textContent,ph:document.querySelector('input[data-ex="ga1"][data-i="1"][data-f="w"]').placeholder,rest:_restLeft,stop:/Stop the set, and the session/.test(ex.innerText)};});}catch(e){g={err:String(e.message).slice(0,140)};}
 T('webkit strength: Legs A squat draws Top + back-off rows, suggests about 90 kg after a 100 kg top set, starts a 4-minute rest and shows the stop rules',!!g&&g.n===6&&g.l0==='Top'&&g.l1==='B1'&&g.top&&/^about 90 kg/.test(g.sug||'')&&g.ph==='90'&&g.rest===240&&g.stop&&perr.length===0,JSON.stringify({g,perr}));
 await c.close();}
// Live data on open (LEDGER 33): a mock window.claude.use("mcp") on the Safari engine — Strava runs land in cb2_runs, the live calendar line shows
{const RC=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','rc_pages.json'),'utf8'));
 const ACTS={activities:[{id:9001,sport_type:'Run',start_date_local:'2026-11-02T06:10:00Z',distance:5230,moving_time:1710,average_heartrate:148.4}]};
 const MOCKL="(function(){var R=Date;var base=new R('2026-11-04T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;"+
  "var RC="+JSON.stringify(RC)+",ACTS="+JSON.stringify(ACTS)+";function w(p){return {content:[{type:'text',text:JSON.stringify(p)}],payload:p};}"+
  "var mcp={callTool:function(s,t){return new Promise(function(res,rej){setTimeout(function(){if(t==='eligibility')return res(w({eligible:true}));if(t==='list_activities')return res(w(ACTS));if(t==='web_fetch')return res(w(RC));rej({code:'not_in_manifest'});},20);});},describeTool:function(){return Promise.resolve({inputSchema:{type:'object',properties:{after:{type:'integer'}}}});},watchTool:function(){return function(){};}};"+
  "window.claude={use:function(n){return Promise.resolve(n==='mcp'?mcp:null);}};try{localStorage.clear();}catch(e){}})();";
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKL);const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto('file://'+file,{waitUntil:'load'});
 let g=null;for(let i=0;i<40&&!(g&&g.ok);i++){await wait(250);try{g=await pg.evaluate(()=>({ok:LIVE.s.st==='ok'&&LIVE.r.st==='ok',s:(document.querySelector('#liveData .live-strava')||{}).textContent,runs:JSON.parse(localStorage.getItem('cb2_runs')||'[]').map(r=>r.sid)}));}catch(e){}}
 let line='';try{line=await pg.evaluate(()=>{switchView('run');return (document.getElementById('raceLive')||{}).textContent;});}catch(e){}
 T('webkit live: inside a Claude-style view the Strava run lands in cb2_runs, the Data card says synced 09:00 and the Run tab says "Races checked 09:00 · RunningCalendar"',!!g&&g.ok&&/^Strava: synced 09:00 \(1 activity, last 60 days\)$/.test(g.s||'')&&g.runs.join()==='9001'&&line==='Races checked 09:00 · RunningCalendar'&&perr.length===0,JSON.stringify({g,line,perr}));
 await c.close();}
// Run log (12 Nov 2026): the visible "Log a run" card in Lift's Run section on Safari's engine -- prefilled from the plan, saved to cb2_runs, listed on Track's Runs tab
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-06')+'if(!sessionStorage.getItem("wkrl")){sessionStorage.setItem("wkrl","1");localStorage.clear();}');
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
 let g=null;try{g=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),el=id=>document.getElementById(id);switchView('lift');await W(300);
   const sec=el('runSec'),log=el('runLog');const o={inSec:!!(sec&&log&&sec.contains(log)),vis:!!(log&&log.getClientRects().length),type:(el('rlType')||{}).value,dist:(el('rlDist')||{}).value,date:(el('rlDate')||{}).value,
     px:['rlDate','rlType','rlDist','rlTime'].map(i=>el(i)?parseFloat(getComputedStyle(el(i)).fontSize):0),wide:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};
   const t=el('rlTime'),sv=el('rlSave');if(!t||!sv)return o;t.value='49:00';t.dispatchEvent(new Event('input',{bubbles:true}));sv.click();await W(300);
   o.ls=JSON.parse(localStorage.getItem('cb2_runs')||'[]');o.toast=((el('toast')||{}).innerText||'').replace(/\s+/g,' ').slice(0,60);
   switchView('track');await W(300);const tb=document.querySelector('.track-tabs button[data-tp="mileage"]');if(tb)tb.click();await W(300);const pane=el('tp-mileage');
   o.tab=!!tb;o.pane=!!(pane&&pane.getClientRects().length);o.rows=[...document.querySelectorAll('#runList .log-row')].map(r=>r.innerText.replace(/\s+/g,' ').trim());o.tabsFit=(w=>!!w&&w.scrollWidth<=w.clientWidth+1)(document.querySelector('.track-tabs'));return o;});}catch(e){g={err:String(e&&e.message||e).slice(0,200)};}
 T('webkit run log: on Sun 6 Dec (the first long run, 7 km) the Lift tab shows "Log a run" inside the Run section, prefilled Long / 7 km / today with 16 px fields; 49:00 saves one row to cb2_runs with an Undo toast, and Track lists it under a Runs tab that fits at 390 px',
   !!g&&g.inSec&&g.vis&&g.type==='Long'&&g.dist==='7'&&g.date==='2026-12-06'&&Array.isArray(g.px)&&g.px.every(x=>x>=16)&&g.wide&&Array.isArray(g.ls)&&g.ls.length===1&&g.ls[0].dist===7&&g.ls[0].time===2940&&g.ls[0].type==='Long'&&/^Run logged · 7 km · 7:00\/km/.test(g.toast||'')&&g.tab&&g.pane&&g.tabsFit&&Array.isArray(g.rows)&&g.rows.length===1&&/^6 Dec 7km 7:00\/km · Long · 49:00/.test(g.rows[0]),JSON.stringify(g).slice(0,380)+' '+perr.join('|').slice(0,120));
 errs.push(...perr);await c.close();}
// The body is the game (17 Nov 2026) on Safari's engine: the Home card and Track > Regions with the qa stub of MuscleMap, a pick, a re-render,
// a moment from the set tick, and the numbers-only card when no module is there. Own context (storage isolated).
 /* A real tap on the 3D figure (21 Dec 2026), as gmTap in qa_full.js: wait for the figure to be at rest, aim, tap, and have the page record at the
    tap's own pointerup, before the module's handler, what the module is about to find under it. The verdict is taken only from a tap whose aim was
    true at that moment; a tap that landed elsewhere (the figure turns once when Regions first shows, FX-12) is aimed again, at most 6 times. */
 const NOTES=[];
 const gmTapW=async(q,key,label)=>{let re=0,aim=null,pt=null,front0=null,sel0=null,slow=0;
   const rest=async()=>{let st=0;const t0=Date.now();while(st<3&&Date.now()-t0<8000){const s=await q.evaluate(()=>{const h=_gm.h&&_gm.h.track;return !!h&&!h.debug().running;});st=s?st+1:0;await wait(120);}if(st<3)slow++;};
   const face=()=>q.evaluate(()=>{const h=_gm.h&&_gm.h.track;return h?Math.cos(h.debug().yaw)>=0:null;});
   for(let a=0;a<6;a++){
     await rest();
     if(a===0){front0=await face();sel0=await q.evaluate(()=>(_gm.ui&&_gm.ui.sel)||null);}
     else{const f=await face();if(f!==null&&front0!==null&&f!==front0){await q.evaluate(v=>{const b=document.querySelector('#gmView button[data-gmv="'+v+'"]');if(b)b.click();},front0?'front':'back');await wait(200);await rest();}}
     pt=await q.evaluate(key=>{const h=_gm.h&&_gm.h.track,cv=document.querySelector('#gmFig-track canvas');if(!h||!cv)return null;
       if(!window.__gmAimOn){window.__gmAimOn=1;window.addEventListener('pointerup',e=>{const c=document.querySelector('#gmFig-track canvas'),hh=_gm.h&&_gm.h.track;if(!c||!hh){window.__gmAim={hit:false,key:null};return;}const r=c.getBoundingClientRect();window.__gmAim={hit:e.target===c,key:e.target===c?hh.debug().pickAt(e.clientX-r.left,e.clientY-r.top):null};},true);}
       window.__gmAim=null;const b=cv.getBoundingClientRect(),f=h.debug().find(key);return f?[b.left+f[0],b.top+f[1]]:null;},key);
     if(!pt)break;
     await q.mouse.click(pt[0],pt[1]);
     aim=await q.evaluate(()=>window.__gmAim);
     if(aim&&aim.hit&&aim.key===key)break;
     re++;await wait(450);
     await q.evaluate(k=>{try{gmSelect(k,'track');}catch(e){}},sel0);   // the pane as it stood before the first tap, so the next tap cannot switch a group off
   }
   const ok=!!(aim&&aim.hit&&aim.key===key);
   if(re)NOTES.push(label+': '+re+' tap'+(re>1?'s':'')+' on the 3D figure aimed again because the figure had moved between aiming and the tap'+(ok?'':' (it never landed: the check fails)'));
   if(slow)NOTES.push(label+': the 3D figure was still moving after 8 s on '+slow+' wait'+(slow>1?'s':'')+'; the tap went ahead');
   return {pt,aimed:ok,aim,reaimed:re};};
{const gctx=async(stub,extra)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
   await c.addInitScript(()=>{const R=Date;const fixed=new R('2026-12-12T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;try{localStorage.clear();
     localStorage.setItem('cb2_sessions',JSON.stringify([{id:'w1',dateISO:'2026-12-05',day:'legsA',loc:'gym',entries:{ga1:[{r:'5',w:'100',rpe:'7'},{r:'6',w:'90'}]}},{id:'w2',dateISO:'2026-12-12',day:'legsA',loc:'gym',entries:{ga3:[{r:'10',w:'60'}]}}]));}catch(e){}});
   if(stub==='stub')await c.addInitScript({content:fs.readFileSync(path.resolve(__dirname,'mm_stub.js'),'utf8')});
   if(stub==='none')await c.addInitScript({content:'Object.defineProperty(window,"MuscleMap",{get:function(){return undefined;},set:function(){},configurable:false});'});if(extra)await c.addInitScript({content:extra});/* v18 (4 Dec 2026): the figure card sits below the first screen and mounts when shown, so these game checks scroll it into view first */await c.addInitScript({content:"document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){var g=document.getElementById('gmCard');if(g&&g.scrollIntoView)g.scrollIntoView({block:'center'});},300);});"});const q=await c.newPage();const e=[];q.on('pageerror',x=>e.push(x.message));await q.goto('file://'+file,{waitUntil:'load'});await wait(1200);return {c,q,e};};
 const g=await gctx('stub');const r=await g.q.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};for(let i=0;i<60;i++){const f=document.getElementById('gmFig-home');if(f&&f.getAttribute('data-gm')==='on')break;await W(100);}o.card=/Weeks complete: \d+/.test((document.getElementById('gmCard')||{}).innerText||'');o.home=(document.getElementById('gmFig-home')||{}).getAttribute?document.getElementById('gmFig-home').getAttribute('data-gm'):null;
   switchView('track');await W(200);document.querySelector('.track-tabs button[data-tp="regions"]').click();await W(400);o.track=document.getElementById('gmFig-track').getAttribute('data-gm');__mmPick('track','hamstrings');await W(50);o.line=document.getElementById('gmLine-track').textContent;o.row=(document.querySelector('#tp-regions .rg.sel')||{}).dataset;
   const d0=__mm.calls.filter(c=>c.n==='destroy').length,u0=__mm.calls.filter(c=>c.n==='reuse').length;renderRegionsPane();await W(400);o.destroyed=__mm.calls.filter(c=>c.n==='destroy').length-d0;o.reused=__mm.calls.filter(c=>c.n==='reuse').length-u0;o.kept=(__mmLive('track')||{}).sel;
   switchView('lift');await W(400);const i=(f,v)=>{const el=document.querySelector('input[data-ex="ga1"][data-i="0"][data-f="'+f+'"]');if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));if(f==='rpe')el.dispatchEvent(new Event('change',{bubbles:true}));}};i('r','5');i('w','102.5');i('rpe','7');const t=document.querySelector('.chk[data-chk="ga1"][data-i="0"]');if(t)t.click();await W(200);o.toast=document.getElementById('toast').innerText;
   const fit=[...document.querySelectorAll('#gmCard *')].every(x=>{const b=x.getBoundingClientRect();return !b.width||b.right<=innerWidth+0.5;});o.fit=fit&&document.documentElement.scrollWidth<=innerWidth;return o;});
 T('webkit game: the Home card and the Track figure mount through MuscleMap, a pick on the hamstrings writes the line and selects the bar row, a re-render on screen mounts over the old figure (reused, not destroyed) with the selection kept, the set tick shows "Top set earned", nothing overflows',r.card&&r.home==='on'&&r.track==='on'&&/^Hamstrings · /.test(r.line||'')&&r.row&&r.row.rg==='hamstrings'&&r.destroyed===0&&r.reused===1&&r.kept==='hamstrings'&&/Top set earned · Squat: \+5 kg next time/.test(r.toast||'')&&r.fit&&g.e.length===0,JSON.stringify({r,e:g.e}));await g.c.close();
 const n=await gctx('none');const r2=await n.q.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));await W(300);switchView('track');await W(200);document.querySelector('.track-tabs button[data-tp="regions"]').click();await W(300);return {home:document.getElementById('gmWrap-home')?document.getElementById('gmWrap-home').getAttribute('data-gm'):null,track:document.getElementById('gmWrap-track').getAttribute('data-gm'),rows:document.querySelectorAll('#tp-regions .rg[data-rg]').length,num:/Weeks complete/.test(document.getElementById('gmTop').innerText)};});
 T('webkit game: with no MuscleMap the card and the pane show the numbers and the ten bar rows, without a figure',r2.home==='none'&&r2.track==='none'&&r2.rows===10&&r2.num&&n.e.length===0,JSON.stringify({r2,e:n.e}));await n.c.close();
// Review B on Safari's engine with the real module (contract v1.2, 17 Nov 2026): two-part groups outlined whole from a bar and from a tap, Front / Back
// after each turn, the bars' colours exactly, one role="img" per slot, a lost context with and without a restore, and 20 rounds of view changes with
// at most one live WebGL context per figure slot and no "too many active WebGL contexts".
{const CT="window.__ctx=[];(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){var x=g.apply(this,arguments);if(x&&/webgl/.test(String(t))&&window.__ctx.indexOf(x)<0)window.__ctx.push(x);return x;};})();";
 const g=await gctx('real',CT);const q=g.q;await q.waitForFunction(()=>!!document.querySelector('#gmFig-home canvas'),null,{timeout:10000}).catch(()=>{});const cons=[];q.on('console',m=>cons.push(m.text()));
 const until=async(f,ms)=>{const t0=Date.now();while(Date.now()-t0<(ms||8000)){if(await q.evaluate(f))return true;await wait(150);}return false;};
 const still=()=>until(()=>!!(_gm.h&&_gm.h.track)&&!_gm.h.track.debug().running,8000);
 await q.evaluate(async()=>{switchView('track');await new Promise(r=>setTimeout(r,200));document.querySelector('.track-tabs button[data-tp="regions"]').click();document.getElementById('gmTop').scrollIntoView();});
 const up=await until(()=>!!(_gm.h&&_gm.h.track));await still();
 const sel=()=>q.evaluate(()=>_gm.h.track.selected().join('+'));const row=k=>q.evaluate(k=>document.querySelector('#tp-regions [data-rg="'+k+'"]').click(),k);
 const btn=()=>q.evaluate(()=>{const y=_gm.h.track.debug().yaw,b=document.querySelector('#gmView button.on');return {front:Math.cos(y)>=0,btn:b?b.dataset.gmv:'',yaw:+y.toFixed(2)};});
 const o={up};await row('mid back');await still();o.barMid=await sel();await row('arms');await still();o.barArms=await sel();
 /* Front / Back after each turn ends (review B-S2) */
 o.turn=[];for(const k of ['arms','chest','hamstrings','arms','chest']){const cur=await q.evaluate(()=>(_gm.ui&&_gm.ui.sel)||'');if(cur===k)await row(k);await row(k);await still();await wait(150);const v=await btn();v.k=k;o.turn.push(v);}
 /* taps: clear, turn to the back, tap the triceps, then the lats (review B-M2 from a tap) */
 const cur=await q.evaluate(()=>(_gm.ui&&_gm.ui.sel)||'');if(cur)await row(cur);await q.evaluate(()=>document.querySelector('#gmView button[data-gmv="back"]').click());await still();
 const tap=async k=>{const t=await gmTapW(q,k,'webkit game (figure taps)');await wait(400);await still();return t.aimed;};
 o.triPt=await tap('triceps');o.tapTri=await sel();o.rowTri=await q.evaluate(()=>(document.querySelector('#tp-regions .rg.sel')||{dataset:{}}).dataset.rg||'');o.latPt=await tap('lats');o.tapLat=await sel();
 /* colours (review B-S1): the module's colour for a band at full value is the bar's colour exactly */
 o.col=await q.evaluate(()=>{const c=gmColors(),bad=[];document.querySelectorAll('#tp-regions .rg[data-rg]').forEach(r=>{const f=r.querySelector('div[style*="height:8px"] > div'),m=(r.innerText.match(/(\d+) \/ (\d+)/)||[]),band=gmBand(gmPct(+m[1],+m[2])),want=getComputedStyle(f).backgroundColor.replace(/\s/g,''),got=MuscleMap.color(1,c,band);if(want!==got)bad.push(r.dataset.rg+':'+want+'/'+got);});return bad;});
 /* one role="img" per slot (review B-S5) */
 await q.waitForFunction(()=>!!document.querySelector('#gmFig-track canvas')&&!!document.querySelector('#gmFig-home canvas'),{timeout:6000}).catch(()=>{});
 o.img=await q.evaluate(()=>['gmFig-home','gmFig-track'].map(id=>{const e=document.getElementById(id);return e?(e.getAttribute('role')||'-')+':'+e.querySelectorAll('[role="img"]').length:'x';}).join());
 T('webkit game v1.2: the real figure outlines Mid back and lats (midback + lats) and Arms (biceps + triceps) from their bar rows, and a tap on the triceps or the lats selects the whole group; after every turn the pressed Front / Back button matches the side shown; the module\'s colour for each bar\'s band is that bar\'s colour exactly; each figure slot holds one role="img" and none of its own',
   up&&o.barMid==='midback+lats'&&o.barArms==='biceps+triceps'&&o.turn.length===5&&o.turn.every(v=>v.btn===(v.front?'front':'back'))&&o.turn.some(v=>!v.front)&&o.turn.some(v=>v.front)&&o.triPt&&o.tapTri==='biceps+triceps'&&o.rowTri==='arms'&&o.latPt&&o.tapLat==='midback+lats'&&o.col.length===0&&o.img==='-:1,-:1'&&g.e.length===0,JSON.stringify({o,e:g.e}));
 /* the canvas keyboard cycle (round-1 repair R1-1): from a cleared selection, Enter on the focused canvas visits every part of the figure and moves on
    past a two-part group and past an untracked part */
 {const cur2=await q.evaluate(()=>(_gm.ui&&_gm.ui.sel)||'');if(cur2)await row(cur2);await q.evaluate(()=>{_gm.h.track.select(null);document.querySelector('#gmFig-track canvas').focus();});const seen=[],seq=[];
  for(let i=0;i<18;i++){await q.keyboard.press('Enter');await wait(120);const k=await q.evaluate(()=>({s:_gm.h.track.selected(),line:(document.getElementById('gmLine-track')||{}).textContent}));seq.push(k.s.join('+'));k.s.forEach(x=>{if(!seen.includes(x))seen.push(x);});}
  const ALL='chest delts biceps triceps forearms abs obliques lats midback upperback lowerback glutes quads hamstrings calves'.split(' ');
  T('webkit game: Enter on the focused figure (real module) visits all 15 parts in 18 presses, past Arms, past the untracked forearms, abs and obliques, and past Mid back and lats (round-1 repair R1-1)',ALL.every(x=>seen.includes(x)),JSON.stringify({seq,missing:ALL.filter(x=>!seen.includes(x))}));}
 /* a lost context (review B-M1): no restore = the numbers-only card within 3 s; a restore within 2 s keeps the figure */
 const lose=async rs=>q.evaluate(async rs=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const cv=document.querySelector('#gmFig-track canvas');if(!cv)return {err:'no canvas'};const x=cv.getContext('webgl2').getExtension('WEBGL_lose_context');const t0=performance.now();x.loseContext();if(rs)setTimeout(()=>x.restoreContext(),300);
   let t=-1;while(performance.now()-t0<3000){const w=document.getElementById('gmWrap-track');if(w&&w.getAttribute('data-gm')==='none'){t=performance.now()-t0;break;}await W(50);}if(rs)await W(Math.max(0,3000-(performance.now()-t0)));
   const w=document.getElementById('gmWrap-track'),v=document.getElementById('gmView'),c2=document.querySelector('#gmFig-track canvas');return {t:Math.round(t),wrap:w.getAttribute('data-gm'),view:getComputedStyle(v).display,rows:document.querySelectorAll('#tp-regions .rg[data-rg]').length,live:!!(_gm.h&&_gm.h.track),vis:c2?c2.style.visibility:'none',lost:c2?c2.getContext('webgl2').isContextLost():null};},rs);
 const keep=await lose(true);
 const gone=await lose(false);
 T('webkit game v1.2: a WebGL context lost and restored within 2 s keeps the real figure (shown again, not lost); one lost with no restore gives the numbers-only pane between 2 and 3 s later (figure and Front / Back hidden, the ten bar rows kept), with no page error',
   keep.t===-1&&keep.wrap!=='none'&&keep.live===true&&keep.vis===''&&keep.lost===false&&gone.t>=1900&&gone.t<3000&&gone.wrap==='none'&&gone.view==='none'&&gone.rows===10&&gone.live===false&&g.e.length===0,JSON.stringify({keep,gone,e:g.e}));
 /* 20 rounds Home / Track › Regions / Home / Lift (contract v1.2 item 10) */
 const mx=await q.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));let max=0,maxSlot=0;const live=()=>window.__ctx.filter(x=>!x.isContextLost()).length;const peek=()=>{max=Math.max(max,live());const s=['home','track'].filter(k=>_gm.h&&_gm.h[k]).length;maxSlot=Math.max(maxSlot,live()-s);};
   for(let i=0;i<20;i++){switchView('home');await W(250);peek();switchView('track');await W(150);document.querySelector('.track-tabs button[data-tp="regions"]').click();await W(350);peek();switchView('home');await W(250);peek();switchView('lift');await W(200);peek();}
   switchView('home');await W(300);return {max,maxSlot,made:window.__ctx.length,end:live(),home:!!(_gm.h&&_gm.h.home),track:!!(_gm.h&&_gm.h.track)};});
 const many=cons.filter(t=>/too many active WebGL contexts/i.test(t));
 T('webkit game v1.2: 20 rounds of Home, Track › Regions, Home and Lift with the real figure: never more live WebGL contexts than mounted figure slots (two at most), no "too many active WebGL contexts" message, and both figures still mounted at the end',
   mx.max<=2&&mx.maxSlot<=0&&many.length===0&&mx.home&&g.e.length===0,JSON.stringify({mx,many:many.slice(0,2),e:g.e}));
 await g.c.close();}
 const rl=await gctx('real');const q=rl.q;await q.evaluate(async()=>{switchView('track');await new Promise(r=>setTimeout(r,200));document.querySelector('.track-tabs button[data-tp="regions"]').click();document.getElementById('gmTop').scrollIntoView();});
 let up=false;for(let i=0;i<40&&!up;i++){up=await q.evaluate(()=>!!(_gm.h&&_gm.h.track));if(!up)await wait(150);}
 const tq=up?await gmTapW(q,'quads','webkit game (real map)'):{aimed:false};const pt=tq.aimed;if(pt){const t0=Date.now();while(Date.now()-t0<3000&&!(await q.evaluate(()=>/^Quadriceps · /.test(document.getElementById('gmLine-track').textContent))))await wait(100);}
 const r3=await q.evaluate(()=>({sup:MuscleMap.supported(),line:document.getElementById('gmLine-track').textContent,credit:document.getElementById('gmCredit').textContent}));
 T('webkit game: the real muscle map mounts on Safari\'s engine, a tap on the front of the thigh writes the Quadriceps line, and the credit read from the data shows',up&&pt&&/^Quadriceps · /.test(r3.line)&&/BodyParts3D/.test(r3.credit)&&rl.e.length===0,JSON.stringify({up,tq,r3,e:rl.e}));await rl.c.close();}
// (the seed runs once, behind a marker key that is not an app key, so the wipe below removes every app key and the seed does not run again after Restore's reload)
// Rewards (17 Nov 2026) on Safari's engine: settings saved from the card -> cb2_rewards in localStorage -> backup -> wipe -> restore across the reload; the card on Track › Regions with its chips. Own context.
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(()=>{const R=Date;const fixed=new R('2026-12-11T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;
   try{if(!localStorage.getItem('__rwWk')){localStorage.clear();localStorage.setItem('__rwWk','1');localStorage.setItem('cb2_pure','true');localStorage.setItem('cb2_weight',JSON.stringify([{date:'2026-12-05',v:88.2}]));}}catch(e){}});
 const q=await c.newPage();const e=[];q.on('pageerror',x=>e.push(x.message));let o={};
 try{await q.goto('file://'+file,{waitUntil:'load'});await wait(1200);
  o=await q.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const set=async(id,v)=>{const el=document.getElementById(id);if(!el)return;if(el.type==='checkbox'){if(el.checked!==v)el.click();}else{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));}await W(80);};
   switchView('track');await W(200);const t=document.querySelector('.track-tabs button[data-tp="regions"]');if(t)t.click();await W(300);document.querySelectorAll('#rwCard details').forEach(d=>d.open=true);await W(100);
   const r={card:!!document.getElementById('rwCard'),chips:document.querySelectorAll('#gmTop .rw-chips').length,rec:!!document.getElementById('rwRecord')};
   await set('rw-vit-garmin','1');await set('rw-vit-goal','600');await set('rw-san-option','core');await set('rw-on-adiclub',true);
   try{r.ls=JSON.parse(localStorage.getItem('cb2_rewards')||'null');}catch(x){r.ls=null;}r.bk=backupJSON();r.fit=document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#rwCard *')].every(x=>{const b=x.getBoundingClientRect();return !b.width||b.right<=innerWidth+0.5;});return r;});
  const nav=q.waitForNavigation({waitUntil:'load',timeout:15000});await q.evaluate(j=>{Object.keys(localStorage).filter(k=>k!=='__rwWk').forEach(k=>localStorage.removeItem(k));applyRestoreText(j);},o.bk);await nav;await wait(1200);
  o.after=await q.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('track');await W(200);const t=document.querySelector('.track-tabs button[data-tp="regions"]');if(t)t.click();await W(300);return {s:rwLoad(),card:!!document.getElementById('rwCard'),goal:(document.getElementById('rw-vit-goal')||{}).value,runs:[...document.querySelectorAll('.rw-chipw[data-rwq="run"] .rw-chip')].map(x=>x.textContent).join('|')};});}catch(x){o.crash=String(x&&x.message||x).slice(0,200);}
 delete o.bk;
 T('webkit rewards: the card renders on Track › Regions with chips on the quest lines and the record line; settings from the card land in cb2_rewards in localStorage; backup -> wipe -> restore brings them back across the reload and the card shows them; nothing overflows',
  o.card&&o.chips>=3&&o.rec&&o.ls&&o.ls.vit.garminDirect===true&&o.ls.vit.goal===600&&o.ls.san.option==='core'&&o.ls.on.adiclub===true&&o.fit&&o.after&&o.after.card&&o.after.s.vit.goal===600&&o.after.s.san.option==='core'&&o.after.goal==='600'&&/adiClub/.test(o.after.runs||'')&&e.length===0,JSON.stringify({card:o.card,chips:o.chips,rec:o.rec,ls:!!o.ls&&[o.ls.vit.garminDirect,o.ls.vit.goal,o.ls.san.option,o.ls.on.adiclub],fit:o.fit,after:o.after&&[o.after.card,o.after.s&&o.after.s.vit.goal,o.after.s&&o.after.s.san.option,o.after.goal,o.after.runs],crash:o.crash,e}));await c.close();}
// P1 (17 Nov 2026) on Safari's engine: the inlined fonts load with every outside request refused, and with them stripped the metric-matched
// fallbacks keep Home within 1% of its real-font height.
{const {FONTS_OFF}=require('./fontroute');const DEMO=fs.readFileSync(path.join(__dirname,'fixtures','demo.setup.js'),'utf8').trim().split('\n').pop();
 const run=async(off)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.abort('internetdisconnected'));
   await c.addInitScript(i=>{const R=Date;const fixed=new R(i+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;},'2026-12-12');
   await c.addInitScript('try{localStorage.clear();}catch(e){}'+DEMO);if(off)await c.addInitScript(FONTS_OFF);
   const pg=await c.newPage();let r=null;try{await pg.goto('file://'+file,{waitUntil:'load'});await wait(1500);r=await pg.evaluate(async()=>{await document.fonts.ready;switchView('home');await new Promise(z=>setTimeout(z,300));
     const h=document.documentElement.scrollHeight;const hb=document.querySelector('header.app');const hdr=hb?Math.round(hb.getBoundingClientRect().height*100)/100:-1;switchView('lift');await new Promise(z=>setTimeout(z,300));const rs=document.getElementById('runSec');const runSec=rs?Math.round(rs.getBoundingClientRect().height):0;switchView('run');await new Promise(z=>setTimeout(z,300));const run=document.documentElement.scrollHeight;switchView('home');
     return {L:[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/['"]/g,'')))],bad:[...document.fonts].filter(f=>f.status==='error').map(f=>f.family+' '+f.weight),h,hdr,runSec,run};});}catch(e){r={err:String(e&&e.message||e).slice(0,160)};}await c.close();return r||{};};
 const real=await run(false),off=await run(true);const d=real.h>0&&off.h>0?+(Math.abs(real.h-off.h)/real.h*100).toFixed(2):99;
 T('webkit P1 fonts: with every outside request refused the three inlined families load, and with them stripped every fallback face (regular and bold) loads and keeps Home within 1% of its height',Array.isArray(real.L)&&['IBM Plex Mono','Manrope','Space Grotesk'].every(f=>real.L.includes(f))&&Array.isArray(off.L)&&!off.L.includes('Manrope')&&['Manrope Fallback','Space Grotesk Fallback','IBM Plex Mono Fallback'].every(f=>off.L.includes(f))&&Array.isArray(off.bad)&&off.bad.length===0&&Array.isArray(real.bad)&&real.bad.length===0&&d<1,JSON.stringify({real,off:{h:off.h,L:off.L,bad:off.bad,err:off.err},d}));
 {const pc=k=>real[k]>0&&off[k]>0?+(Math.abs(real[k]-off[k])/real[k]*100).toFixed(2):99;const dr=pc('run'),ds=pc('runSec');
  T('webkit P1 fallback heights: with the inlined faces stripped, the Run tab and the Lift run section (#runSec) stay within 1% of their real-font height and the header is exactly as tall (390 px, demo log)',dr<1&&ds<1&&real.hdr>40&&real.hdr===off.hdr,JSON.stringify({dr,ds,run:[real.run,off.run],runSec:[real.runSec,off.runSec],hdr:[real.hdr,off.hdr]}));}}
// P1-R2-1 on Safari's engine: the inlined faces are in before the first frame, so the fallback faces are switched off without one being looked up
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.abort('internetdisconnected'));
 await c.addInitScript(()=>{window.__p1first=null;requestAnimationFrame(()=>{try{window.__p1first={ready:document.documentElement.hasAttribute('data-fonts-ready'),L:[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replace(/['"]/g,'')))]};}catch(e){window.__p1first={err:String(e)};}});});
 const pg=await c.newPage();let r=null;try{await pg.goto('file://'+file,{waitUntil:'load'});await wait(1500);r=await pg.evaluate(()=>{const fb=document.querySelector('style[data-fallback]');return {first:window.__p1first,fbOff:!!(fb&&fb.disabled),touched:[...document.fonts].filter(f=>/Fallback/.test(f.family)&&f.status!=='unloaded').map(f=>f.family+' '+f.weight+' '+f.status)};});}catch(e){r={err:String(e&&e.message||e).slice(0,160)};}await c.close();
 T('webkit P1 fonts before the first frame: the three inlined families are loaded at the first animation frame, the fallback block is disabled and no fallback face was looked up',!!r&&!r.err&&!!r.first&&r.first.ready===true&&Array.isArray(r.first.L)&&['IBM Plex Mono','Manrope','Space Grotesk'].every(f=>r.first.L.includes(f))&&r.fbOff&&Array.isArray(r.touched)&&r.touched.length===0,JSON.stringify(r).slice(0,400));}
// P7 (PX6) on Safari's engine: a 12 MP JPEG with EXIF orientation 6 through the file chooser is stored 960x1280 and upright, typed by the bytes,
// no less sharp than the pre-P7 code on the same file; and with an iPhone-like encoder (PNG when asked for WebP) it is stored as JPEG.
{const {LIB}=require('./p7photo');const tmp=path.resolve(__dirname,'shots/webkit-p7-12mp.jpg');
 for(const mode of ['native','iphone']){const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});
  await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  let r=null;try{const pg=await c.newPage();await pg.goto('file://'+file,{waitUntil:'load'});await pg.waitForFunction(()=>typeof phShrink==='function'&&typeof DB==='object',null,{timeout:15000});await pg.evaluate(LIB);
   const b64=await pg.evaluate(async()=>{window.__p7b64=await __p7.make();return window.__p7b64;});fs.mkdirSync(path.dirname(tmp),{recursive:true});fs.writeFileSync(tmp,Buffer.from(b64,'base64'));
   if(mode==='iphone')await pg.evaluate(()=>__p7.noWebP(false));
   await pg.evaluate(()=>{switchView('track');const t=document.querySelector('.track-tabs button[data-tp="measure"]');if(t)t.click();});await wait(300);
   const [fc]=await Promise.all([pg.waitForEvent('filechooser',{timeout:5000}),pg.click('[data-ph="front"]')]);await fc.setFiles(tmp);
   for(let i=0;i<150;i++){await wait(100);if(await pg.evaluate(()=>/^Saved · /.test((document.getElementById('toast')||{}).innerText||'')))break;}
   r=await pg.evaluate(async()=>{const a=await phAll();const x=a[0];if(!x)return {n:0};const f=__p7.file(window.__p7b64);const m=await __p7.measure(x.blob,f);const o=await __p7.oldShrink(f);const om=await __p7.measure(o.blob,f);
     const im=document.querySelector('#phBody .ph-cmp img');return {n:a.length,rec:[x.w,x.h],type:x.type,magic:__p7.magic(x.buf),m,old:om.psnr,oldBytes:o.blob.size,bytes:x.bytes,shown:!!(im&&im.complete&&im.naturalWidth===960&&im.naturalHeight===1280)};});}catch(e){r={err:String(e&&e.message||e).slice(0,200)};}
  await c.close();const want=mode==='iphone'?'jpeg':null;
  T('webkit P7 photo ('+mode+' encoder): a 12 MP JPEG with EXIF orientation 6 is stored 960x1280 and upright, the record type is the real encoding'+(want?' (JPEG: PNG came back for WebP)':'')+', and PSNR against a box-filtered reference is not lower than the old code',
    !!r&&r.n===1&&r.rec&&r.rec[0]===960&&r.rec[1]===1280&&r.m&&r.m.w===960&&r.m.h===1280&&r.m.upright&&r.type==='image/'+r.magic&&(!want||r.magic===want)&&r.shown&&r.m.psnr>=r.old,JSON.stringify(r).slice(0,400));}
 try{fs.unlinkSync(tmp);}catch(e){}
 // the smoothing quality phCanvas sets must resample best here too: "high" scored 28.2 dB against "low"/"medium" 32.1 dB in this engine
 {const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg'});
  await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  let r=null;try{const pg=await c.newPage();await pg.goto('file://'+file,{waitUntil:'load'});await pg.waitForFunction(()=>typeof phShrink==='function'&&typeof DB==='object',null,{timeout:15000});await pg.evaluate(LIB);
   r=await pg.evaluate(async()=>{try{const b64=await __p7.make();return await __p7.quality(__p7.file(b64));}catch(e){return {err:String(e)};}});}catch(e){r={err:String(e&&e.message||e).slice(0,200)};}
  await c.close();const best=r&&r.s?Math.max(r.s.low||0,r.s.medium||0,r.s.high||0):0;
  T('webkit P7 smoothing: the quality phCanvas sets ("'+(r&&r.own)+'") scores within 0.05 dB of the best of low, medium and high on the 12 MP test photo',
    !!r&&!r.err&&typeof r.app==='number'&&best>0&&r.app>=best-0.05&&r.s[r.own]>=best-0.05,JSON.stringify(r).slice(0,300));}}
// ResizeObserver schedules each chart's redraw on its next animation frame.
// Wait for the initial drawing before counting redraws, and for the new drawing
// after rotation. A resized viewport alone can still show phone-width SVGs.
const chartWidthsReady=(pg,width,...ids)=>pg.waitForFunction(({width,ids})=>innerWidth===width&&ids.every(id=>{
  const host=document.getElementById(id),svg=host?.querySelector('svg.chart-svg');
  return svg&&host.clientWidth>0&&svg.viewBox.baseVal.width===Math.min(560,host.clientWidth);
}),{width,ids},{timeout:5000});
// P6 (PX5 + LAY-4) on Safari's engine: charts draw at their own width; a rotation redraws each visible chart once and keeps the reading;
// a height-only change (the iOS toolbar) redraws nothing; labels 10.5-12.6 px at 390 and 844.
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(()=>{const R=Date;const fixed=new R('2026-12-12T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;
  try{localStorage.clear();localStorage.setItem('cb2_pure','true');localStorage.setItem('cb2_weight',JSON.stringify([{date:'2026-11-28',v:88},{date:'2026-12-05',v:88.4},{date:'2026-12-11',v:88.8}]));}catch(e){}});
 let r=null;const e6=[];try{const pg=await c.newPage();pg.on('pageerror',e=>e6.push(e.message));pg.on('console',m=>{if(m.type()==='error')e6.push(m.text());});
  await pg.goto('file://'+file,{waitUntil:'load'});await pg.waitForFunction(()=>typeof switchView==='function'&&typeof chartDraw==='function'&&typeof DB==='object',null,{timeout:15000});await wait(800);
  const m=()=>pg.evaluate(()=>{const s=document.querySelector('#wChart svg[data-tip]');if(!s)return null;const bb=s.getBoundingClientRect(),vb=s.viewBox.baseVal.width,fs=[...s.querySelectorAll('text')].filter(t=>t.textContent.trim()).map(t=>parseFloat(getComputedStyle(t).fontSize)*bb.width/vb);
   const rd=document.getElementById(s.dataset.tip+'r');return {vb,w:Math.round(bb.width),mn:Math.min(...fs),mx:Math.max(...fs),r:rd?rd.innerText.trim():'',id:s.dataset.tip};});
  await pg.evaluate(()=>{switchView('track');window.__cd=[];const o=chartDraw;window.chartDraw=function(el){window.__cd.push(el.id);return o.apply(this,arguments);};});
  await chartWidthsReady(pg,390,'wChart');await wait(400);
  await pg.evaluate(()=>{const s=document.querySelector('#wChart svg[data-tip]');if(s)tipAt(s,1);});const a=await m();
  await pg.evaluate(()=>{window.__p6s=document.querySelector('#wChart svg[data-tip]');window.__cd=[];}); /* polish B (P2) draws the Track pane's chart once after switchView; count from here */
  await pg.setViewportSize({width:390,height:700});await wait(300);await pg.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await wait(200);await pg.evaluate(()=>window.scrollTo(0,0));await pg.setViewportSize({width:390,height:844});await wait(300);
  const h=await pg.evaluate(()=>{const s=document.querySelector('#wChart svg[data-tip]');return (s&&s===window.__p6s&&s.isConnected)?window.__cd.length:'node replaced';});
  await pg.setViewportSize({width:844,height:390});await chartWidthsReady(pg,844,'wChart');await wait(300);/* a second redraw would come after the first: leave it time to show */const b2=await m();const cd=await pg.evaluate(()=>window.__cd.slice());
  r={a,h,b2,cd};}catch(e){r={err:String(e&&e.message||e).slice(0,200)};}
 await c.close();
 T('webkit P6 charts: labels 10.5-12.6 px at 390 and 844, a height-only change and a scroll redraw nothing (same drawing node), a rotation redraws the chart once at 560 and keeps the reading',
   !!r&&!r.err&&r.a&&r.b2&&r.a.mn>=10.5&&r.a.mx<=12.6&&r.a.vb===r.a.w&&r.h===0&&r.cd.length===1&&r.b2.vb===560&&r.b2.w===560&&r.b2.mn>=10.5&&r.b2.mx<=12.6&&r.a.r==='5 Dec · 88.4 kg'&&r.b2.r===r.a.r&&r.b2.id!==r.a.id&&e6.length===0,JSON.stringify({r,e6}).slice(0,400));}
// P6 (repair P6-V2-1) the Runs tab on Safari's engine: the weekly-volume bar chart and the longest-run and easy-pace line charts draw at their own width, at 390 and 820
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(()=>{const R=Date;const fixed=new R('2026-12-12T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;
  try{localStorage.clear();localStorage.setItem('cb2_pure','true');localStorage.setItem('cb2_runs',JSON.stringify([{date:'2026-11-29',type:'Long',dist:6,time:2340},{date:'2026-12-01',type:'Check',dist:1,time:390},{date:'2026-12-03',type:'Easy',dist:4,time:1560},{date:'2026-12-06',type:'Long',dist:7,time:2730},{date:'2026-12-08',type:'Easy',dist:5,time:1950},{date:'2026-12-10',type:'Easy',dist:4.5,time:1755}]));}catch(e){}});
 let r=null;const e7=[];try{const pg=await c.newPage();pg.on('pageerror',e=>e7.push(e.message));
  await pg.goto('file://'+file,{waitUntil:'load'});await pg.waitForFunction(()=>typeof switchView==='function'&&typeof DB==='object',null,{timeout:15000});await wait(800);
  const m=()=>pg.evaluate(()=>['mChart','lrChart','paceChart'].map(id=>{const s=document.querySelector('#'+id+' svg.chart-svg');if(!s)return {id,none:true};const bb=s.getBoundingClientRect(),vb=s.viewBox.baseVal.width,fs=[...s.querySelectorAll('text')].filter(t=>t.textContent.trim()).map(t=>parseFloat(getComputedStyle(t).fontSize)*bb.width/vb);
   return {id,vb,w:Math.round(bb.width),mn:Math.round(Math.min(...fs)*100)/100,mx:Math.round(Math.max(...fs)*100)/100,host:!!s.closest('.chart-host')};}));
  const ready=width=>chartWidthsReady(pg,width,'mChart','lrChart','paceChart');
  await pg.evaluate(()=>{switchView('track');const bt=document.querySelector('.track-tabs button[data-tp="mileage"]');if(bt)bt.click();});await ready(390);const a=await m();
  await pg.setViewportSize({width:820,height:844});await ready(820);const z=await m();r={a,z};}catch(e){r={err:String(e&&e.message||e).slice(0,200)};}
 await c.close();
 const ok=(L,max)=>Array.isArray(L)&&L.length===3&&L.every(x=>!x.none&&x.host&&Math.abs(x.vb-x.w)<=1&&x.vb>=280&&x.vb<=max&&x.mn>=10.5&&x.mx<=12.6);
 T('webkit P6 Runs tab: the bar chart and both line charts draw at their rendered width (560 at 820), labels 10.5-12.6 px at 390 and 820',
   !!r&&!r.err&&ok(r.a,560)&&ok(r.z,560)&&r.z.every(x=>x.vb===560)&&e7.length===0,JSON.stringify({r,e7}).slice(0,500));}
// P2 (persistence and render cost) on Safari's engine: a set typed and the page reloaded 150 ms later is still in local storage and on the grid;
// a pending vault change is written when the page is hidden; Track draws the Lifts pane on its first tab click.
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 const DEMO=fs.readFileSync(path.resolve(__dirname,'fixtures/demo.setup.js'),'utf8').trim().split('\n').pop();
 await c.addInitScript(MOCKS('2026-12-12')+'if(!sessionStorage.getItem("wkp2")){sessionStorage.setItem("wkp2","1");localStorage.clear();'+DEMO+'}');
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));
 await pg.goto('file://'+file,{waitUntil:'load'});await wait(1500);
 let a=null,z=null,h=null;
 try{a=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('lift');await W(300);const i=document.querySelector('#liftBody input.cell[data-f="r"]'),w=i&&i.closest('tr').querySelector('input.cell[data-f="w"]');if(!i||!w)return {missing:true};
   i.value='7';i.dispatchEvent(new Event('input',{bubbles:true}));w.value='42,5';w.dispatchEvent(new Event('input',{bubbles:true}));return {ex:i.dataset.ex,i:+i.dataset.i,day:curDay,iso:todayISO()};});
  await wait(150);await pg.reload({waitUntil:'load'});await wait(1200);
  z=await pg.evaluate(async t=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const ls=JSON.parse(localStorage.getItem('cb2_sessions')||'[]').find(x=>x.dateISO===t.iso&&x.day===t.day);const st=ls&&ls.entries[t.ex]&&ls.entries[t.ex][t.i];switchView('lift');await W(300);
   const cell=f=>document.querySelector('#liftBody input.cell[data-ex="'+t.ex+'"][data-i="'+t.i+'"][data-f="'+f+'"]');return {st:st||null,ui:[(cell('r')||{}).value,(cell('w')||{}).value]};},a||{});
  h=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const has=v=>v.indexOf('"w":"37.5"')>=0;const w=document.querySelector('#liftBody input.cell[data-f="w"]');if(!w)return {missing:true};const put=v=>{w.value=v;w.dispatchEvent(new Event('input',{bubbles:true}));};
   put('37');await _idbLast;put('37,5');await W(250);const o={early:has(await idbLoad()||'')};Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});try{document.dispatchEvent(new Event('visibilitychange'));}finally{delete document.visibilityState;}
   await W(400);o.hidden=has(await idbLoad()||'');switchView('track');await W(200);const L=document.getElementById('tp-lifts');o.l0=L?L.innerHTML.length:-1;const tb=document.querySelector('.track-tabs button[data-tp="lifts"]');if(tb)tb.click();await W(200);o.l1=L?L.innerHTML.length:-1;return o;});}catch(e){perr.push('P2 '+String(e&&e.message||e).slice(0,120));}
 T('webkit P2: a set typed and the page reloaded 150 ms later is in local storage and on the Lift grid; a pending vault change is written when the page is hidden; Track draws the Lifts pane on its first tab click',
  !!a&&!a.missing&&!!z&&!!z.st&&String(z.st.r)==='7'&&String(z.st.w)==='42.5'&&z.ui[0]==='7'&&z.ui[1]==='42.5'&&!!h&&h.early===false&&h.hidden===true&&h.l0===0&&h.l1>200&&perr.length===0,JSON.stringify({a,z,h,perr:perr.slice(0,2)}).slice(0,400));
 errs.push(...perr);await c.close();}
// P2V2-1: Safari's engine drops a vault write started in pagehide, so while typing goes on the vault is written at most every 0.5 s:
// a key typed 0.6 s after the previous one, with the page closed 120 ms later, is in the vault when a new page opens.
{const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 const DEMO=fs.readFileSync(path.resolve(__dirname,'fixtures/demo.setup.js'),'utf8').trim().split('\n').pop();
 await c.addInitScript(MOCKS('2026-12-12')+'if(!sessionStorage.getItem("wkp2v")){sessionStorage.setItem("wkp2v","1");localStorage.clear();'+DEMO+'}');
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));let t=null,v=null;
 try{await pg.goto('file://'+file,{waitUntil:'load'});await wait(1500);
  t=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('lift');await W(300);const i=document.querySelector('#liftBody input.cell[data-f="w"]');if(!i)return {missing:true};
   i.value='44';i.dispatchEvent(new Event('input',{bubbles:true}));await W(600);i.value='44,5';i.dispatchEvent(new Event('input',{bubbles:true}));return {ex:i.dataset.ex,i:+i.dataset.i,day:curDay,iso:todayISO()};});
  await wait(120);await pg.close({runBeforeUnload:false});const p2=await c.newPage();p2.on('pageerror',e=>perr.push(e.message));await p2.goto('file://'+file,{waitUntil:'load'});await wait(1500);
  v=await p2.evaluate(async t=>{const raw=await idbLoad();let s=null;try{s=JSON.parse(raw).data.cb2_sessions.find(x=>x.dateISO===t.iso&&x.day===t.day);}catch(e){}const st=s&&s.entries[t.ex]&&s.entries[t.ex][t.i];return st?String(st.w):null;},t||{});}catch(e){perr.push('P2V '+String(e&&e.message||e).slice(0,120));}
 T('webkit P2: a key typed 0.6 s after the previous one and the page closed 120 ms later is in the vault when a new page opens (Safari drops a vault write started in pagehide)',!!t&&!t.missing&&v==='44.5'&&perr.length===0,JSON.stringify({t,v,perr:perr.slice(0,2)}).slice(0,300));
 errs.push(...perr);await c.close();}
// P4a: hairline borders in Safari's engine (0.333 px at 3x, 1 px at 1x, inputs 1 px), colour scheme dark, and the dither breaking up the body glow's bands at 3x.
for(const dsf of [3,1]){let r=null;const perr=[];const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:dsf,timezoneId:'Africa/Johannesburg'});
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 try{const pg=await c.newPage();pg.on('pageerror',e=>perr.push(e.message));await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
  r=await pg.evaluate(()=>{const bw=s=>{const e=document.querySelector(s);return e?getComputedStyle(e).borderTopWidth:null;};switchView('lift');const o={card:bw('#view-lift .card'),tool:bw('#view-lift .tool'),cell:bw('#view-lift input.cell'),scheme:getComputedStyle(document.documentElement).colorScheme};switchView('home');return o;});
  if(dsf===3){await pg.addStyleTag({content:'body>*{visibility:hidden!important}'});await wait(300);const png=(await pg.screenshot()).toString('base64');
   r.band=await pg.evaluate(async d=>{const img=new Image();img.src='data:image/png;base64,'+d;await img.decode();const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const x=cv.getContext('2d');x.drawImage(img,0,0);const row=x.getImageData(0,180,cv.width,1).data;let runs=[],cur=0,prev=null;for(let i=0;i<row.length;i+=4){const k=row[i]+','+row[i+1]+','+row[i+2];if(k===prev)cur++;else{if(prev!==null)runs.push(cur);cur=1;prev=k;}}runs.push(cur);return Math.max(...runs);},png);}}catch(e){perr.push('P4a '+String(e&&e.message||e).slice(0,120));}
 const near=(v,x)=>v!=null&&Math.abs(parseFloat(v)-x)<0.01;
 if(dsf===3)T('webkit P4a: at 3x the card and tool borders compute to 0.333 px while inputs keep 1 px, the root is color-scheme dark, and the body glow has no flat band longer than 24 device pixels (157 before the dither)',!!r&&near(r.card,1/3)&&near(r.tool,1/3)&&r.cell==='1px'&&r.scheme==='dark'&&r.band>0&&r.band<=24&&perr.length===0,JSON.stringify({r,perr:perr.slice(0,2)}).slice(0,300));
 else T('webkit P4a: at 1x the card border stays 1 px',!!r&&r.card==='1px'&&r.cell==='1px'&&perr.length===0,JSON.stringify({r,perr:perr.slice(0,2)}).slice(0,300));
 await c.close();}
// P4b: the slim chrome in Safari's engine with the real typefaces: header 44-48 px, fixed chrome 100 px or less, every tab 44 px+ tall and 48 px+ wide at 390, labels uncut at 320; touch sizes where WebKit reports pointer: coarse.
{const {fontReply:WKF}=require('./fontroute');const res={};const perr=[];
 for(const [w,touch] of [[390,false],[320,false],[390,true]]){const c=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:1,timezoneId:'Africa/Johannesburg',hasTouch:touch,isMobile:touch});
  await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill(WKF(r.request().url())||{status:200,contentType:'text/css',body:''}));
  try{const pg=await c.newPage();pg.on('pageerror',e=>perr.push(e.message));await pg.goto('file://'+file,{waitUntil:'load'});await wait(1200);
   res[w+(touch?'t':'')]=await pg.evaluate(()=>{switchView('lift');const h=document.querySelector('header.app'),n=document.querySelector('nav.tabs');if(!h||!n)return null;const hr=h.getBoundingClientRect(),nr=n.getBoundingClientRect();
    const tabs=[...n.querySelectorAll('.tab')].map(t=>{const r=t.getBoundingClientRect(),s=t.querySelector('span'),sr=s?s.getBoundingClientRect():r;return {w:r.width,h:r.height,clip:!s||s.scrollWidth>s.clientWidth+0.5||sr.left<r.left-0.5||sr.right>r.right+0.5};});
    const cells=[...document.querySelectorAll('#liftBody .cell')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().height);
    return {hH:hr.height,fixed:hr.height+nr.height,hp:getComputedStyle(h).position,np:getComputedStyle(n).position,tabs:tabs.length,minH:Math.min(...tabs.map(t=>t.h)),minW:Math.min(...tabs.map(t=>t.w)),clip:tabs.filter(t=>t.clip).length,coarse:matchMedia('(pointer:coarse)').matches,cell:cells.length?Math.min(...cells):0};});}
  catch(e){perr.push('P4b '+String(e&&e.message||e).slice(0,120));}await c.close();}
 const a=res['390'],s=res['320'],t=res['390t'];
 T('webkit P4b: at 390 the sticky header is 44-48 px, header + tab bar 100 px or less, every tab 44 px+ tall and 48 px+ wide, and at 320 no tab label is cut off (real fonts)',!!a&&!!s&&a.hp==='sticky'&&a.np==='fixed'&&a.hH>=44&&a.hH<=48&&a.fixed<=100&&a.tabs===8&&a.minH>=44&&a.minW>=48&&a.clip===0&&s.clip===0&&perr.length===0,JSON.stringify({a,s,perr:perr.slice(0,2)}).slice(0,400));
 T('webkit P4b: on a touch context set cells are 44 px+ where WebKit reports pointer: coarse (and 40 px on a mouse context)',!!t&&!!a&&a.cell>=39&&a.cell<44&&(t.coarse?t.cell>=44:t.cell===a.cell),JSON.stringify({t,a:a&&{cell:a.cell,coarse:a.coarse}}).slice(0,300));}
// P5 (FEEL-07, FEEL-14): scroll memory by tab tap in Safari's engine, switchView() from code still at the top, and the ask sheet's inert #main; real typefaces for the 320 px strip fit
{const {fontReply:P5F}=require('./fontroute');const MOCKS=iso=>"(function(){var R=Date;var base=new R('"+iso+"T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(base);else super(...a);}static now(){return base;}}window.Date=M;})();";
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'});
 const DEMO=fs.readFileSync(path.resolve(__dirname,'fixtures/demo.setup.js'),'utf8').trim().split('\n').pop();
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill(P5F(r.request().url())||{status:200,contentType:'text/css',body:''}));
 await c.addInitScript(MOCKS('2026-12-07')+'localStorage.clear();'+DEMO);
 const pg=await c.newPage();const perr=[];pg.on('pageerror',e=>perr.push(e.message));let o={};
 try{await pg.goto('file://'+file,{waitUntil:'load'});await wait(1500);await pg.evaluate(()=>{window.__p5s=e=>new Promise(res=>{const t0=performance.now();const f=()=>{const busy=document.getAnimations().some(x=>x.playState==='running'&&x.effect&&x.effect.target&&x.effect.target.contains&&x.effect.target.contains(e));if(busy&&performance.now()-t0<1500)setTimeout(f,40);else res();};f();});}); // readings wait for the card entrance slide to end (WebKit ran it past 400 ms)
  for(const [v,x] of [['home','fuel'],['fuel','roadmap']]){await pg.click('#tab-'+v);await wait(400);
   const a=await pg.evaluate(async v=>{const L=[...document.querySelectorAll('#view-'+v+' .card,#view-'+v+' .chart-card')].filter(e=>e.getClientRects().length);const e=L[Math.min(3,L.length-1)];await window.__p5s(e);window.scrollTo(0,e.getBoundingClientRect().top+scrollY-130);return {i:L.indexOf(e),top:Math.round(e.getBoundingClientRect().top),y:Math.round(scrollY)};},v);
   await wait(150);await pg.click('#tab-'+x);await wait(400);await pg.click('#tab-'+v);await wait(400);
   const r=await pg.evaluate(async a=>{const L=[...document.querySelectorAll('#view-'+a[0]+' .card,#view-'+a[0]+' .chart-card')].filter(e=>e.getClientRects().length);const e=L[a[1]];if(e)await window.__p5s(e);return e?Math.round(e.getBoundingClientRect().top):null;},[v,a.i]);o[v]={a,r,d:r==null?null:Math.abs(r-a.top)};}
  for(const tp of ['weight','mileage']){await pg.click('#tab-track');await wait(400);await pg.evaluate(tp=>document.querySelector('.track-tabs button[data-tp="'+tp+'"]').click(),tp);await wait(300);
   const a=await pg.evaluate(async tp=>{const L=[...document.querySelectorAll('#tp-'+tp+' .chart-card')].filter(e=>e.getClientRects().length);const e=L[Math.min(1,L.length-1)];await window.__p5s(e);window.scrollTo(0,e.getBoundingClientRect().top+scrollY-130);return {top:Math.round(e.getBoundingClientRect().top),y:Math.round(scrollY),h:e.querySelector('h3').textContent};},tp);
   await wait(150);await pg.click('#tab-fuel');await wait(400);await pg.click('#tab-track');await wait(400);
   o['tr_'+tp]={a,r:await pg.evaluate(async a=>{const h=[...document.querySelectorAll('#view-track .track-pane.on h3')].find(x=>x.textContent===a.h);if(h)await window.__p5s(h);return {pane:document.querySelector('#view-track .track-pane.on').id,y:Math.round(scrollY),top:h?Math.round(h.closest('.chart-card').getBoundingClientRect().top):null};},a)};}
  await pg.setViewportSize({width:320,height:844});await pg.evaluate(()=>switchView('home'));await wait(400);o.fonts=await pg.evaluate(async()=>{if(!document.fonts)return -1;await document.fonts.ready;return [...document.fonts].filter(f=>f.status==='loaded').length;});
  o.strip=await pg.evaluate(()=>[...document.querySelectorAll('.weekstrip .wd')].map(t=>{const r=t.getBoundingClientRect(),l=t.querySelector('.wdl');const g=document.createRange();g.selectNodeContents(l);const lr=g.getBoundingClientRect();return lr.right>r.right-1||lr.left<r.left+1?l.textContent+' '+Math.round(lr.right)+'/'+Math.round(r.right):null;}).filter(Boolean));
  await pg.setViewportSize({width:390,height:844});await wait(200);
  await pg.click('#tab-fuel');await wait(300);await pg.evaluate(()=>switchView('home'));await wait(300);o.prog=await pg.evaluate(()=>Math.round(scrollY));
  o.ask=await pg.evaluate(()=>new Promise(res=>{const ib=document.getElementById('tab-home');ib.focus();askOK('Sure?','Yes',v=>res({v,ae:document.activeElement&&document.activeElement.id,inert:document.getElementById('main').inert,node:!!document.querySelector('.ask-wrap'),wasInert}),{page:true});const wasInert=document.getElementById('main').inert;const b=document.querySelector('.ask-wrap [data-a="0"]');setTimeout(()=>b&&b.click(),50);}));
 }catch(e){perr.push('P5 '+String(e&&e.message||e).slice(0,120));}
 T('webkit P5: scrolled Home and Fuel, away by a tab tap and back by a tab tap, the anchor card is within 4 px; Track keeps a Weight-pane card and comes back at the top after a Runs-pane scroll; at 320 (real typefaces) every week-strip label sits inside its tile; switchView() from code still starts at the top; the ask sheet makes #main inert and on Cancel focus is back on the opener with #main live',['home','fuel'].every(v=>o[v]&&o[v].a&&o[v].a.y>500&&o[v].d!=null&&o[v].d<=4)&&o.prog===0&&!!o.tr_weight&&o.tr_weight.r.pane==='tp-weight'&&o.tr_weight.r.top!=null&&Math.abs(o.tr_weight.r.top-o.tr_weight.a.top)<=4&&!!o.tr_mileage&&o.tr_mileage.a.y>300&&o.tr_mileage.r.y===0&&o.fonts>0&&Array.isArray(o.strip)&&o.strip.length===0&&!!o.ask&&o.ask.wasInert===true&&o.ask.v===false&&o.ask.ae==='tab-home'&&o.ask.inert===false&&o.ask.node===false&&perr.length===0,JSON.stringify({o,perr:perr.slice(0,2)}).slice(0,400));
 errs.push(...perr);await c.close();}
// AI layer (LEDGER 36) on Safari's engine: the viewer-like frame with a mock "sample" capability (qa/ai_webkit.js)
try{await require('./ai_webkit')((n,ok,d)=>T('webkit AI: '+n,ok,d));}catch(e){T('webkit AI: the checks ran to the end',false,String(e&&e.stack||e).slice(0,300));}
// 4D visual layer (4 Dec 2026, SPEC_4D.md): the real module on Safari's engine (qa/fx_webkit.js)
try{await require('./fx_webkit')((n,ok,d)=>T('webkit 4D: '+n,ok,d));}catch(e){T('webkit 4D: the checks ran to the end',false,String(e&&e.stack||e).slice(0,300));}
// 11 Dec 2026, v19 (LEDGER 44): the animated movement demonstration on Safari's engine: open the squat's demo on Legs A, the canvas holds a picture, the frame count rises with motion on, closing leaves no canvas, no page error
{const e0=errs.length;let o={};
 try{await p.evaluate(()=>{LOC="gym";curDay="legsA";switchView("lift");});await wait(500);
  const px=()=>p.evaluate(()=>{const cv=document.querySelector("#liftBody .demo-host canvas");if(!cv)return null;const d=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data,set=new Set();let n=0;for(let i=0;i<d.length;i+=16){if(d[i+3]>0){n++;set.add((d[i]<<16)|(d[i+1]<<8)|d[i+2]);}}return {n,u:set.size,url:cv.toDataURL(),f:_demo.h?_demo.h.frames():-1,pl:_demo.h?_demo.h.playing():null};});
  o.found=await p.evaluate(()=>{const b=document.querySelector('#liftBody .demo-tog[data-demo="ga1"]');if(!b)return false;b.scrollIntoView({block:"center"});b.click();return true;});await wait(700);
  /* the third picture after opening is blank for a moment (the canvas is measured again and drawn on the next one); on a slow machine a single look fell on it, so look until it is drawn, five seconds at most */
  for(let i=0;i<50;i++){o.a=await px();if(o.a&&o.a.n>200)break;await wait(100);}await wait(600);o.b=await px();
  o.exp=await p.evaluate(()=>document.querySelector('#liftBody .demo-tog[data-demo="ga1"]').getAttribute("aria-expanded"));
  await p.evaluate(()=>document.querySelector('#liftBody .demo-tog[data-demo="ga1"]').click());await wait(300);
  o.after=await p.evaluate(()=>({n:document.querySelectorAll("#liftBody canvas").length,h:_demo.h}));
 }catch(e){o.err=String(e&&e.message||e).slice(0,160);}
 T('webkit v19: the squat demo on Legs A opens a canvas that is not blank, plays (the frame count rises over 600 ms, two pictures differ), and closing leaves no canvas and no handle, with no page error',
   !o.err&&o.found&&o.a&&o.a.n>200&&o.a.u>=4&&o.a.pl===true&&o.b.f>o.a.f+5&&o.a.url!==o.b.url&&o.exp==="true"&&o.after.n===0&&o.after.h===null&&errs.length===e0,JSON.stringify({err:o.err,found:o.found,a:o.a&&{n:o.a.n,u:o.a.u,f:o.a.f,pl:o.a.pl},bf:o.b&&o.b.f,diff:o.a&&o.b&&o.a.url!==o.b.url,after:o.after,errs:errs.slice(e0)}));}
// v20 (29 Dec 2026): the 3D figure on Safari's engine, from dist/ with its clips beside it: it loads, plays, shows a mistake in red, survives a re-render and is let go
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg'}),pe=[];let r;
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(()=>{const R=Date,fixed=new R('2026-12-28T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;try{localStorage.clear();localStorage.setItem('cb2_pure','true');}catch(e){}});
 const g=await c.newPage();g.on('pageerror',e=>pe.push(e.message));g.on('console',m=>{if(m.type()==='error')pe.push(m.text());});
 try{await g.goto('file://'+path.resolve(__dirname,'../dist/ComebackBlueprint.html'),{waitUntil:'load'});await wait(1200);
  r=await g.evaluate(async()=>{const o={},W=ms=>new Promise(r=>setTimeout(r,ms)),pix=()=>{const cv=document.querySelector('#liftBody .demo-host canvas');_demo.h.seek(_demo.h.time());const k=document.createElement('canvas');k.width=cv.width;k.height=cv.height;const x=k.getContext('2d');x.drawImage(cv,0,0);const d=x.getImageData(0,0,k.width,k.height).data;let n=0,red=0;for(let i=0;i<d.length;i+=16){if(d[i+3]>200)n++;if(_demo.form&&d[i]>140&&d[i+1]<90&&d[i+2]<90)red++;}return {n,red,url:k.toDataURL()};};
    switchView('lift');await W(400);document.querySelector('#liftBody .demo-tog[data-demo="pa1"]').click();for(let i=0;i<200&&!_demo.d3;i++)await W(50);o.d3=_demo.d3;o.can=EX3D.can('pa1');if(!o.d3)return o;const f=_demo.h.frames(),a=pix();await W(800);o.f=_demo.h.frames()-f;const b=pix();o.n=a.n;o.r0=b.red;/* K109 */const hs=x=>{_demo.h.seek(x*_demo.tot);const q=_demo.h.state().heat;return [q.kind,q.load,q.effort,q.rgb];};o.heat=[hs(.35),hs(.9)];o.mets=[...document.querySelectorAll('#liftBody .dh-m')].map(x=>x.getBoundingClientRect().height);o.moved=a.url!==b.url;
    document.querySelectorAll('#liftBody .demo-fxb')[2].click();await W(1000);o.r1=pix().red;const h=_demo.h;document.querySelector('#liftBody [data-add="pa1"]').click();await W(400);o.kept=_demo.h===h&&h.playing();o.r2=pix().red;document.querySelector('#liftBody .demo-tog[data-demo="pa1"]').click();await W(200);o.left=document.querySelectorAll('#liftBody canvas').length;return o;});
  await g.evaluate(()=>document.querySelector('#liftBody .demo-tog[data-demo="pa1"]').click());await g.waitForFunction(()=>_demo.d3,null,{timeout:15000});await wait(600);await (await g.$('#demo-pa1')).screenshot({path:path.resolve(__dirname,'shots','demo3d.png')});
 }catch(e){r=Object.assign(r||{},{err:String(e&&e.message||e).slice(0,250)});}
 T('webkit v20 the 3D bench press loads from the files beside the app, plays, paints a mistake red, keeps its figure through Add set and is let go on closing, with no page error',!r.err&&r.d3&&r.f>=6&&r.n>2000&&r.moved&&r.r0===0&&r.heat[0][0]==='lower'&&r.heat[0][3][2]>r.heat[0][3][0]&&r.heat[0][2]<r.heat[0][1]&&r.mets.length===2&&r.mets.every(x=>x>20)&&r.r1>40&&r.kept&&r.r2>40&&r.left===0&&pe.length===0,JSON.stringify({r,pe:pe.slice(0,3)}));await c.close();}
// v20 (29 Dec 2026): the slider and the zoom of the 3D figure on Safari's engine, from dist/, and reduced motion switched on while it plays
{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,timezoneId:'Africa/Johannesburg',reducedMotion:'no-preference'}),pe=[];let r,m;
 await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await c.addInitScript(()=>{const R=Date,fixed=new R('2026-12-28T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;try{localStorage.clear();localStorage.setItem('cb2_pure','true');}catch(e){}});
 const g=await c.newPage();g.on('pageerror',e=>pe.push(e.message));g.on('console',m=>{if(m.type()==='error')pe.push(m.text());});
 try{await g.goto('file://'+path.resolve(__dirname,'../dist/ComebackBlueprint.html'),{waitUntil:'load'});await wait(1200);
  r=await g.evaluate(async()=>{const o={},W=ms=>new Promise(r=>setTimeout(r,ms)),till=async f=>{let v;for(let i=0;i<200&&!(v=f());i++)await W(50);return !!v;},$=s=>document.querySelector('#liftBody '+s),frac=()=>{const T=ExDemo.timeline(_demo.sp).total;return (_demo.h.time()%T)/T;},z=()=>+_demo.h.state().zoom.toFixed(2);
    /* what the canvas shows: a count of its solid points, which a zoom changes */
    const pix=()=>{const cv=$('.demo-host canvas');_demo.h.seek(_demo.h.time());const k=document.createElement('canvas');k.width=cv.width;k.height=cv.height;const x=k.getContext('2d');x.drawImage(cv,0,0);const d=x.getImageData(0,0,k.width,k.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>200)n++;return n;};
    const pt=(t,x,y,id)=>{const cv=_demo.h.canvas,q=cv.getBoundingClientRect();cv.dispatchEvent(new PointerEvent(t,{pointerId:id||1,clientX:q.left+x*q.width,clientY:q.top+y*q.height,bubbles:true,cancelable:true}));},tap=()=>{pt('pointerdown',.35,.45);pt('pointerup',.35,.45);};
    switchView('lift');await W(400);$('.demo-tog[data-demo="pa1"]').click();o.d3=await till(()=>_demo.d3);if(!o.d3)return o;const sk=$('.demo-seek');o.h=sk?sk.getBoundingClientRect().height:0;if(!sk)return o;const v0=+sk.value;o.moves=await till(()=>+sk.value!==v0);
    sk.value=700;sk.dispatchEvent(new Event('input',{bubbles:true}));o.at=frac();o.pl=_demo.h.playing();o.btn=$('[data-dc="play"]').textContent;await W(300);o.kept=+sk.value;
    o.n0=pix();tap();o.one=z();tap();o.zoom=z();o.n1=pix();await W(500);tap();tap();o.back=z();o.n2=pix();_demo.h.zoom(9);o.hi=z();_demo.h.zoom(.2);o.lo=z();
    pt('pointerdown',.4,.5,11);pt('pointerdown',.6,.5,12);pt('pointermove',.3,.5,11);pt('pointermove',.7,.5,12);o.pinch=z();pt('pointerup',.3,.5,11);pt('pointerup',.7,.5,12);_demo.h.zoom(1);
    $('[data-dc="play"]').click();o.on=await till(()=>+sk.value!==700);return o;});
  if(r.d3&&r.h){await g.emulateMedia({reducedMotion:'reduce'});m=await g.evaluate(async()=>{const o={},W=ms=>new Promise(r=>setTimeout(r,ms)),till=async f=>{let v;for(let i=0;i<200&&!(v=f());i++)await W(50);return !!v;};o.red=await till(()=>_demo.reduced&&_demo.d3);o.pl=_demo.h.playing();await W(300);const f=_demo.h.frames();await W(500);o.f=_demo.h.frames()-f;const s=document.querySelector('#liftBody [data-dc="step"]'),k=document.querySelector('#liftBody .demo-seek'),v=+k.value;o.step=!!s;if(s){s.click();o.v=[v,+k.value];}return o;});}
 }catch(e){r=Object.assign(r||{},{err:String(e&&e.message||e).slice(0,250)});}
 T('webkit v20 slider and zoom: the slider is 44 px tall and moves with the 3D figure; a hand on it pauses the figure at that moment and Play goes on; a double tap zooms to 2.2 and back, two fingers scale it, and it stays between 1 and 3; reduced motion switched on stops it and Step moves the slider',!r.err&&r.d3&&r.h>=43.5&&r.moves&&Math.abs(r.at-.7)<.002&&r.pl===false&&r.btn==='Play'&&r.kept===700&&r.one===1&&r.zoom===2.2&&Math.abs(r.n1-r.n0)>r.n0*.1&&r.back===1&&Math.abs(r.n2-r.n0)<=r.n0*.01&&r.hi===3&&r.lo===1&&Math.abs(r.pinch-2)<.03&&r.on&&!!m&&m.red&&!m.pl&&m.f===0&&m.step&&m.v[0]!==m.v[1]&&pe.length===0,JSON.stringify({r,m,pe:pe.slice(0,3)}));await c.close();}
// v19.3 (22 Dec 2026, K84, K87, K90): the week strip's ticks, race week's run count and the one-row delete on Safari's engine, each on its own clock and storage
{const go=async(day,seed,fn,offline=false)=>{const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Africa/Johannesburg'}),pe=[];let r;
  await c.route(u=>!(u.protocol==='file:'||u.protocol==='data:'||u.protocol==='blob:'),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await c.addInitScript(({day,seed})=>{const R=Date,fixed=new R(day+'T09:00:00+02:00').getTime();class M extends R{constructor(...a){if(a.length===0)super(fixed);else super(...a);}static now(){return fixed;}}window.Date=M;try{localStorage.clear();localStorage.setItem('cb2_pure','true');Object.keys(seed).forEach(k=>localStorage.setItem(k,JSON.stringify(seed[k])));}catch(e){}},{day,seed});
  const g=await c.newPage();g.on('pageerror',e=>pe.push(e.message));try{await g.goto('file://'+file,{waitUntil:'load'});await g.waitForFunction(()=>typeof DB==='object'&&!!document.querySelector('.weekstrip [data-iso]'),null,{timeout:15000});if(offline)await c.setOffline(true);r=await g.evaluate(fn);}catch(e){r={err:String(e&&e.message||e).slice(0,200)};}await c.close();r.pe=pe;return r;};
 const diary=await go('2027-01-06',{},require('./food_diary.cjs'),true);
 T('webkit Food diary: labels and health logs offline',diary.ok&&!diary.pe.length,JSON.stringify(diary));
 const probe=require('./gym_guide.cjs'),guideResult=await go('2027-01-06',probe.seed,probe,true);
 T('webkit Gym Guide: map, filters, controls, session isolation and meals',guideResult.ok&&!guideResult.pe.length,JSON.stringify(guideResult));
 const mcResult=await go('2027-01-06',{},require('./muscle_check.cjs'),true);
 T('webkit Muscle Check: week builder and log isolation offline',mcResult.ok&&!mcResult.pe.length,JSON.stringify(mcResult));
 const mkResult=await go('2027-01-06',{},require('./movekit.cjs'),true);
 T('webkit MoveKit: reference library and log isolation offline',mkResult.ok&&!mkResult.pe.length,JSON.stringify(mkResult));
 const S=(day,iso,ex)=>({id:'wk-'+day+iso,dateISO:iso,day,loc:'gym',entries:{[ex]:[{r:'8',w:'40'}]}}),N=(date,type,dist,time)=>({date,type,dist:dist||5,time:time||1950});
 const tick=()=>{const q=gmQuests().runs;return {t:[...document.querySelectorAll('.weekstrip .wd.done')].map(x=>x.dataset.iso.slice(8)).join(),q:q.done+'/'+q.planned,c:gmSnapshot().complete};};
 const a=await go('2026-12-23',{cb2_sessions:[S('legsA','2026-12-19','ga1'),S('pushA','2026-12-22','pa1')],cb2_runs:[N('2026-12-19','Easy'),N('2026-12-22','Walk',3,2400)]},tick);
 T('webkit v19.3 the strip on Wed 23 Dec 2026: Legs A on its day, Push A done on Tuesday ticks Monday, Saturday’s run covers Sunday, and Tuesday’s walk ticks nothing',!a.err&&a.t==='19,20,21'&&a.q==='1/2'&&a.pe.length===0,JSON.stringify(a));
 const L=[S('legsA','2027-02-06','ga1'),S('pushA','2027-02-08','pa1'),S('pullA','2027-02-10','la1'),S('upperB','2027-02-11','ub1')],F=['2027-02-07','2027-02-09','2027-02-10','2027-02-11'].map(d=>N(d,'Easy'));
 const r0=await go('2027-02-12',{cb2_sessions:L,cb2_runs:F},tick),r1=await go('2027-02-12',{cb2_sessions:L,cb2_runs:F.concat([N('2027-02-12','Race',10,3300)])},tick);
 T('webkit v19.3 race week reads 3/4 over an open Race tile until the race is logged, then 4/4 and complete',!r0.err&&!r1.err&&r0.q==='3/4'&&r0.c===false&&!/12$/.test(r0.t)&&r1.q==='4/4'&&r1.c===true&&/12$/.test(r1.t)&&r0.pe.concat(r1.pe).length===0,JSON.stringify({r0,r1}));
 const d=await go('2026-12-23',{cb2_runs:[N('2026-12-20','Easy'),N('2026-12-20','Quality'),N('2026-12-22','Easy',6,2100)]},async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('track');await W(300);document.querySelector('.track-tabs button[data-tp="mileage"]').click();await W(300);const s=()=>DB.runs.map(x=>x.date.slice(8)+x.type).join(),b=[...document.querySelectorAll('#runList .log-row')].find(x=>/· Quality ·/.test(x.textContent)).querySelector('.del');b.click();await W(200);const o={a:s()};document.querySelector('#toast .undo').click();await W(200);o.b=s();return o;});
 T('webkit v19.3 Delete takes one of two rows with the same date, distance and time, and Undo puts it back in place',!d.err&&d.a==='20Easy,22Easy'&&d.b==='20Easy,20Quality,22Easy'&&d.pe.length===0,JSON.stringify(d));
 // K92 (22 Dec 2026): data that arrives while Track is open redraws the open pane in place
 const L2=[];for(let i=0;i<14;i++)L2.push(N('2026-12-'+String(5+i).padStart(2,'0'),'Easy',4+i/10,1500+i));
 const k=await go('2026-12-23',{cb2_runs:L2},async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},open=()=>[...document.querySelectorAll('.track-pane.on')].map(x=>x.id).join(),add=id=>{stravaMerge([{date:'2026-12-22',type:'Strava run',dist:6,time:2100,sid:id,src:'strava'}]);rerenderAll();};switchView('track');await W(300);document.querySelector('.track-tabs button[data-tp="mileage"]').click();await W(300);const row=()=>[...document.querySelectorAll('#runList .del')].find(x=>/^2026-12-10/.test(x.dataset.delr)),y=()=>Math.round(row().getBoundingClientRect().top);row().scrollIntoView({block:'center'});await W(150);o.y0=y();add('1');await W(250);o.y1=y();o.a=open();
   document.querySelector('.track-tabs button[data-tp="weight"]').click();await W(200);const v=document.getElementById('wVal');v.focus();v.value='83,7';add('2');await W(200);o.b=open();o.v=document.activeElement===v&&v.isConnected&&v.value;return o;});
 T('webkit K92 a sync while Track > Runs is open leaves it open with the row in sight where it stood, and a weight half typed stays in its field with the cursor',!k.err&&k.a==='tp-mileage'&&k.y0>0&&Math.abs(k.y1-k.y0)<=1&&k.b==='tp-weight'&&k.v==='83,7'&&k.pe.length===0,JSON.stringify(k));
 const current=await go('2026-12-23',{cb2_sessions:[S('legsA','2026-12-12','ga1')]},async()=>{
   const W=ms=>new Promise(r=>setTimeout(r,ms));switchView('track');await W(200);
   document.querySelector('.track-tabs button[data-tp="regions"]').click();await W(250);
   document.querySelectorAll('#rwCard details').forEach(d=>d.open=true);
   const goal=document.getElementById('rw-vit-goal'),wrap=document.getElementById('gmWrap-track'),before=!!wrap.querySelector('.gm-lw');
   goal.focus();goal.value='83';DB.sessions.push({id:'first',day:'legsA',loc:'gym',dateISO:'2026-12-23',entries:{ga1:[{r:'8',w:'40'}]}});DB.save();rerenderAll();
   return {before,held:document.activeElement===goal&&goal.value==='83',current:wrap.isConnected&&!wrap.classList.contains('lw')&&!wrap.querySelector('.gm-lw')&&document.querySelector('#gmTop .chs').textContent==='this week'};});
 T('webkit K92 the first set clears Last week during a Rewards edit',!current.err&&current.before&&current.held&&current.current&&!current.pe.length,JSON.stringify(current));
 // K108 (29 Dec 2026): the exercise finder unpacks and draws in Safari's engine, and closes clean
 const fn=await go('2027-01-06',{},async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};switchView('home');await W(300);gmSelect('chest','home','chest');const b=document.getElementById('fnOpen-home');b.click();for(let i=0;i<100&&!document.querySelector('.fn-row');i++)await W(50);
   o.n=document.querySelectorAll('.fn-row').length;o.m=(document.getElementById('fnMus')||{}).value;const s=document.getElementById('fnSheet').getBoundingClientRect();o.fit=s.left>=0&&s.right<=innerWidth+.5&&s.bottom<=innerHeight+.5&&document.documentElement.scrollWidth<=innerWidth;document.querySelector('.fn-row').click();o.steps=document.querySelectorAll('.fn-steps:not([hidden]) li').length;document.getElementById('fnClose').click();o.shut=!document.getElementById('fnWrap');switchView('fuel');await W(300);document.querySelector('[data-like="fish"]').click();o.fish=document.querySelectorAll('#likeOut .mealcard').length;return o;});
 T('webkit K108 the exercise finder opens on the tapped muscle inside the screen, a row shows its steps and Close shuts it; the food card lists meals',!fn.err&&fn.n===12&&fn.m==='chest'&&fn.fit&&fn.steps>0&&fn.shut&&fn.fish>=4&&!fn.pe.length,JSON.stringify(fn));}
T('webkit: no page/console errors',errs.length===0,errs.join('|').slice(0,300));
await b.close();
const pass=R.filter(x=>x.ok).length;console.log(R.filter(x=>!x.ok).map(x=>'FAIL: '+x.name+' → '+String(x.detail||'').replace(/\s+/g,' ').slice(0,400)).join('\n')||'WEBKIT ALL PASS');NOTES.forEach(n=>console.log('NOTE: '+n));console.log('WEBKIT RESULT:',pass+'/'+R.length);process.exit(pass===R.length?0:1);})().catch(e=>{console.error('WEBKIT CRASH:',e.message);process.exit(2);});
