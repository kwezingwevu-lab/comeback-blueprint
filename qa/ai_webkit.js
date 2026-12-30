// AI layer on WebKit (Playwright's Safari engine), run inside qa/webkit.js: the viewer-like frame with the mock "sample": boot, chip -> stream, Stop, Escape,
// Weekly Review explained, debrief, the sentence log, the meal check, not_granted.
const path=require('path');const fs=require('fs');const http=require('http');const {webkit}=require('playwright');
const {FRAME,W,DEMO}=require('./aih');const SH='shots';
module.exports=async function(T){let cur={iso:'2026-12-12',seed:DEMO()};
  const srv=http.createServer((rq,rs)=>{if(rq.url.startsWith('/frame'))return rs.writeHead(200,{'content-type':'text/html'}),rs.end(FRAME(cur.iso,cur.seed));rs.writeHead(200,{'content-type':'text/html'});rs.end('<!doctype html><html><body style="margin:0;background:#0A0D14"><script>window.__ai={delay:120};</script><iframe id="f" sandbox="allow-scripts allow-same-origin" src="/frame.html" style="width:390px;height:844px;border:0;display:block"></iframe></body></html>');});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
  const b=await webkit.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const q=await ctx.newPage();const errs=[];q.on('pageerror',e=>errs.push(e.message));q.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
  await q.route('**/*',r=>{const u=r.request().url();if(u.startsWith(base))return r.continue();return r.fulfill({status:200,contentType:'text/css',body:''});});
  await q.goto(base+'/',{waitUntil:'load'});let f=null;for(let i=0;i<80;i++){f=q.frames().find(x=>x.url().includes('/frame'));if(f){const ok=await f.evaluate(()=>typeof DB!=='undefined'&&!document.querySelector('#view-home .boot-ph')).catch(()=>false);if(ok)break;}await W(100);}
  await W(1300);const ev=(fn,a)=>f.evaluate(fn,a).catch(e=>({err:String(e.message||e).slice(0,300)}));const idle=async()=>{for(let i=0;i<60;i++){if(await ev(()=>!aiBusy())===true)return;await W(100);}};
  const b0=await ev(()=>({ok:aiOK(),brief:!!document.querySelector('#view-home [data-ai-open="home"]'),rev:!!document.querySelector('#reviewCard [data-ai-act="rev"]')}));const c0=await q.evaluate(()=>({calls:window.__aicalls.length,lim:window.__limcalls}));
  T('WK boot: aiOK, controls painted, no call at load, limits read once',b0.ok&&b0.brief&&b0.rev&&c0.calls===0&&c0.lim===1,JSON.stringify({b0,c0}));
  await ev(()=>{const x=document.querySelector('#view-home [data-ai-open="home"]');x.focus();x.click();});await W(200);
  const s=await ev(()=>{const s=document.getElementById('coachSheet'),r=s.getBoundingClientRect();return {role:s.getAttribute('role'),focus:s.contains(document.activeElement),ta:getComputedStyle(document.getElementById('coachQ')).fontSize,bottom:Math.round(window.innerHeight-r.bottom),lock:getComputedStyle(document.body).overflow,hdr:Math.round(document.querySelector('header.app').getBoundingClientRect().top),min:Math.min(...[...s.querySelectorAll('button,textarea')].filter(x=>x.getClientRects().length).map(x=>x.getBoundingClientRect().height))};});
  T('WK sheet: dialog, focus inside, 16 px textarea, pinned to the bottom, body locked, header stays put, controls 36 px+',s.role==='dialog'&&s.focus&&s.ta==='16px'&&s.bottom===0&&s.lock==='hidden'&&s.hdr===0&&s.min>=36,JSON.stringify(s));
  // Read the pending state in the click task, before the mock stream's timer can run.
  const th=await ev(()=>{document.querySelector('#coachSheet [data-ai-chip="home:0"]').click();return (document.getElementById('aiLive-coach')||{}).textContent;});await idle();await W(150);
  const a=await ev(()=>({turns:_ai.turns.length,txt:(document.querySelector('#coachBody .coach-a .ai-txt')||{}).textContent,lab:(document.querySelector('#coachBody .ai-lab')||{}).textContent}));
  T('WK chip: Thinking, then the streamed answer with its label',th==='Thinking…'&&a.turns===2&&/Keep today simple/.test(a.txt)&&a.lab==='Claude · advice, not a plan change',JSON.stringify({th,a}));
  if(process.env.AI_SHOTS)await q.screenshot({path:path.join(process.env.AI_SHOTS,'30-webkit-sheet.png')});
  await q.evaluate(()=>{window.__ai={hold:true};});await ev(()=>{const t=document.getElementById('coachQ');t.value='And tomorrow?';document.getElementById('coachSend').click();});await W(200);await ev(()=>document.getElementById('coachStop').click());await idle();await W(100);
  const st=await ev(()=>({turns:_ai.turns.length,note:!!document.getElementById('coachNote'),send:!document.getElementById('coachSend').hidden}));const end=await q.evaluate(()=>window.__aicalls[window.__aicalls.length-1].end);
  T('WK Stop: cancelled, silent',end==='cancelled'&&st.turns===2&&!st.note&&st.send,JSON.stringify({st,end}));
  const esc=await ev(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));return {gone:!document.getElementById('coachWrap'),lock:getComputedStyle(document.body).overflow,focus:document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.aiOpen};});
  T('WK Escape closes, unlocks, returns focus to the opener',esc.gone&&esc.lock!=='hidden'&&esc.focus==='home',JSON.stringify(esc));
  await q.evaluate(()=>{window.__ai={delay:80,chunks:['What happened: on plan.\n\n','Why the app said so: the rate is near target.\n\nOne thing for next week: sleep.']};});
  await ev(()=>{document.getElementById('reviewCard').scrollIntoView({block:'start'});document.querySelector('#reviewCard [data-ai-act="rev"]').click();});await idle();await W(120);
  const rv=await ev(()=>({txt:(document.getElementById('aiOut-rev')||{}).textContent,ps:document.querySelectorAll('#aiOut-rev p').length}));T('WK Weekly Review explained',/What happened: on plan/.test(rv.txt||'')&&rv.ps===3,JSON.stringify(rv));
  await ev(()=>{switchView('lift');});await W(150);await ev(()=>document.querySelector('#aiDebrief [data-ai-act="deb"]').click());await idle();await W(120);
  const db=await ev(()=>({lines:document.querySelectorAll('#aiNext p[data-ex]').length,out:!!document.getElementById('aiOut-deb')}));T('WK debrief with the engine lines',db.out&&db.lines>=6,JSON.stringify(db));
  await ev(()=>{document.getElementById('aiDebrief').scrollIntoView({block:'start'});window.scrollBy(0,-70);});await W(100);if(process.env.AI_SHOTS)await q.screenshot({path:path.join(process.env.AI_SHOTS,'31-webkit-debrief.png')});
  // part 2 on Safari's engine: the sentence log (preview, Save, Undo) and the meal check (cb2_meals through backup, wipe and restore)
  await q.evaluate(()=>{window.__ai={delay:60,chunks:[JSON.stringify({sleep_h:7.5,weight_kg:884,sets:[{ex:'ga1',kg:100,reps:5}]})]};});
  await ev(()=>{switchView('home');});await W(200);
  const lg0=await ev(()=>{const t=document.getElementById('aiLogQ');if(!t)return {box:false};const o={box:true,px:getComputedStyle(t).fontSize,sleep0:JSON.stringify(DB.sleep)};t.value='Slept seven and a half hours. Weight 884. Squat 100 for 5.';t.dispatchEvent(new Event('input',{bubbles:true}));const b=document.querySelector('[data-ai-act="logread"]');if(b)b.click();return o;});await idle();await W(150);
  const lg1=await ev(()=>({rows:[...document.querySelectorAll('#aiLogPrev .ai-li')].map(r=>r.innerText.replace(/\s+/g,' ').trim()),save:(document.getElementById('aiLogSave')||{}).textContent,px:(d=>d?getComputedStyle(d).fontSize:'')(document.getElementById('aiLogDate')),sleepNow:JSON.stringify(DB.sleep)}));
  await ev(()=>{const b=document.getElementById('aiLogSave');if(b)b.click();});await W(250);
  const lg2=await ev(()=>({ls:localStorage.getItem('cb2_sleep')||'',undo:!!document.querySelector('#toast .undo')}));await ev(()=>{const u=document.querySelector('#toast .undo');if(u)u.click();});await W(250);
  const lg3=await ev(()=>JSON.stringify(DB.sleep));
  T('WK sentence log: a 16 px box in the quick log; the preview keeps what is valid (Save 2 items) and strikes the 884 kg weigh-in; Save writes cb2_sleep; Undo restores the log exactly',lg0.box&&lg0.px==='16px'&&lg1.px==='16px'&&lg1.save==='Save 2 items'&&lg1.rows.some(r=>/^Weight 884 kg Not saved/.test(r))&&lg1.sleepNow===lg0.sleep0&&/"date":"2026-12-12","h":7.5/.test(lg2.ls)&&lg2.undo&&lg3===lg0.sleep0,JSON.stringify({lg0,rows:lg1.rows,save:lg1.save,ls:lg2.ls.slice(-60)}).slice(0,600));
  // v19.3 (K91): the type picker on the run row
  await q.evaluate(()=>{window.__ai={delay:60,chunks:[JSON.stringify({run:{km:3,time:'40:00',type:'Easy'}})]};});
  await ev(()=>{const t=document.getElementById('aiLogQ');if(!t)return;t.value='3 km in 40 minutes';t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-ai-act="logread"]').click();});await idle();await W(150);
  const ty=await ev(()=>{const s=document.getElementById('aiLogType');if(!s)return {none:true};const o={v0:s.value,h:Math.round(s.getBoundingClientRect().height),px:getComputedStyle(s).fontSize,r:Math.round(s.getBoundingClientRect().right),n0:DB.runs.length};s.focus();s.value='Walk';s.dispatchEvent(new Event('change',{bubbles:true}));const t=document.getElementById('aiLogType');o.v1=t&&t.value;o.foc=document.activeElement===t;o.txt=document.querySelector('#aiLogPrev .ai-li[data-k="run"] .ai-li-v').textContent;document.getElementById('aiLogSave').click();const l=DB.runs[DB.runs.length-1];o.row=l.type+l.dist;o.n1=DB.runs.length;return o;});await W(200);
  await ev(()=>{const u=document.querySelector('#toast .undo');if(u)u.click();});await W(200);const tyU=await ev(()=>DB.runs.length);
  T('WK v19.3 the run row’s type picker: 44 px, 16 px text, inside the screen; Easy changed to Walk keeps the focus and the row says Walk; Save writes a walk and Undo takes it out',!ty.none&&!ty.err&&ty.v0==='Easy'&&ty.h>=44&&ty.px==='16px'&&ty.r<=390&&ty.v1==='Walk'&&ty.foc&&/· Walk \(/.test(ty.txt)&&ty.row==='Walk3'&&ty.n1===ty.n0+1&&tyU===ty.n0,JSON.stringify({ty,tyU}));
  await q.evaluate(()=>{window.__ai={delay:60,chunks:[JSON.stringify({kind:'meal',name:'Eggs on toast',items:[{name:'3 eggs',kcal:210,protein_g:18},{name:'toast',kcal:160,protein_g:6}],kcal_low:300,kcal_high:450,protein_low:20,protein_high:28})]};});
  await ev(()=>{switchView('fuel');});await W(200);
  await ev(()=>{const t=document.getElementById('aiMealQ');if(!t)return;t.value='3 eggs and 2 slices of toast';t.dispatchEvent(new Event('input',{bubbles:true}));const b=document.querySelector('[data-ai-act="mealread"]');if(b)b.click();});await idle();await W(150);
  const ml0=await ev(()=>({px:(t=>t?getComputedStyle(t).fontSize:'')(document.getElementById('aiMealQ')),res:((document.getElementById('aiMealRes')||{}).innerText||'').replace(/\s+/g,' ').slice(0,80)}));
  await ev(()=>{const b=document.getElementById('aiMealAdd');if(b)b.click();});await W(250);
  const ml1=await ev(()=>{const o={ls:localStorage.getItem('cb2_meals')||'',tally:((document.getElementById('mealTally')||{}).innerText||'').replace(/\s+/g,' ').slice(0,40)};const b=backupJSON();DB.meals=[];DB.save();o.wiped=localStorage.getItem('cb2_meals');applyRestoreText(b);o.back=(DB.meals||[]).length;o.kcal=((DB.meals||[])[0]||{}).kcal;return o;});
  T('WK meal check: a 16 px box; the estimate (370 kcal · 24 g, summed on the page) is added to today, saved under cb2_meals, and comes back after backup → wipe → restore',ml0.px==='16px'&&/About 370 kcal · 24 g protein/.test(ml0.res)&&/"kcal":370/.test(ml1.ls)&&/^Logged today: 24 g protein/.test(ml1.tally)&&ml1.wiped==='[]'&&ml1.back===1&&ml1.kcal===370,JSON.stringify({ml0,ml1}).slice(0,500));
  // the meal check's restore reloads the frame up to 2.5 s later: let that reload land before the not_granted step (a read during it threw "execution context destroyed")
  await W(2700);for(let i=0;i<50;i++){if(await ev(()=>document.readyState==='complete'&&typeof aiOK==='function'&&aiOK())===true)break;await W(150);}
  await ev(()=>{switchView('lift');});await W(200);
  await q.evaluate(()=>{window.__ai={err:'not_granted',delay:40};});await ev(()=>document.querySelector('#view-lift [data-ai-chip="lift:0"]').click());await idle();await W(200);
  const h=await ev(()=>({ok:aiOK(),n:document.querySelectorAll('[data-ai],[data-ai-chip],[data-ai-open],[data-ai-act],#coachWrap').length,lock:getComputedStyle(document.body).overflow}));T('WK not_granted removes every AI control',!h.ok&&h.n===0&&h.lock!=='hidden',JSON.stringify(h));
  T('WK: no page errors',errs.length===0,errs.join(' | ').slice(0,400));
  await b.close();srv.close();
};
