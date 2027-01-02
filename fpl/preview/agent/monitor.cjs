"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{spawnSync}=require("node:child_process"),assert=require("node:assert/strict");
const read=f=>{try{return JSON.parse(fs.readFileSync(f,"utf8"))}catch{return null}};
const write=(f,o)=>{const t=f+".next";fs.writeFileSync(t,typeof o==="string"?o:JSON.stringify(o,null,2),{mode:0o600});fs.renameSync(t,f)};
const fingerprint=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const roots=[path.resolve(__dirname,"../..")];
function activeRoot(){
 const files=['src/engine.js','src/mc_engine.js','preview/weekly.cjs','state/kwezi.json','data/mc_data.json','data/live.json'];
 const list=roots.filter(d=>files.every(f=>fs.existsSync(path.join(d,f)))&&fs.readFileSync(path.join(d,files[0]),'utf8').includes('monthlyOptions'));
 return list.sort((a,b)=>Date.parse(read(b+'/data/mc_data.json').asOf)-Date.parse(read(a+'/data/mc_data.json').asOf))[0];
}
const {rolling,allowance}=require('./rolling.cjs');
const root=activeRoot(),from=f=>require(path.join(root,f));
const round=n=>+n.toFixed(2),time=iso=>new Date(iso).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+" SAST";
const snap=()=>new Promise((resolve,reject)=>{
 const api=from('preview/weekly.cjs').createWeekly(from('data/live.json'),from('state/kwezi.json'));
 let status;
 api({url:'/fpl/weekly.json',method:'GET',headers:{'x-fpl-preview':'weekly','sec-fetch-site':'same-origin'}},{
 setHeader(){},writeHead(s){status=s},end(raw){try{if(status!==200||!raw)throw Error('unverified');resolve(JSON.parse(raw))}catch(e){reject(e)}}}).catch(reject);
});
function compute(file,cmd,args,packet){
 const r=spawnSync(cmd,args,{cwd:root,input:packet,encoding:'utf8',timeout:260000,maxBuffer:8*1024*1024});
 if(r.status!==0)throw Error(file+' unavailable');return JSON.parse(r.stdout);
}
function valid(s,core,base,now=Date.now()){
 return !!(s?.fixturesVerified&&core.weeklySampleValid(s,core.weeklyWindow(base,now),now)&&now<Date.parse(s.deadline));
}
function prepare(s,base,core,create){
 if(!valid(s,core,base))throw Error("verification");
 const active=core.weeklyModel(base,s,create);
 if((s.formDue&&(!active.attack||active.attack!==s.attack))||(!active.attack&&base.MC.gw.next!==s.gw))throw Error('rollover');
 return active;
}
function offSeason(s){return new Date(s.deadline).getUTCFullYear()!==2027 || s.gw<19 || s.gw>38}
async function check(){
 const core=from('src/engine.js'),create=from('src/mc_engine.js').create,MC=from('data/mc_data.json'),base={MC,E:create(MC)};
 let s=await snap(),a=prepare(s,base,core,create);
 if(offSeason(s))throw Error('season');
 const warning=[];
 let paths=[];
 if(s.gw===19&&s.month&&s.classic&&a.attack){
  try{
   const input=sample=>compute('input',process.execPath,['pipeline/month_plan.cjs'],JSON.stringify(sample));
   const model=input(s),key=fingerprint([model,fs.readFileSync(path.join(root,'pipeline/month_plan.py'),'utf8')]);
   let cached=read('solver.json');
   if(cached?.key!==key){
    const reviewed=read('reviewed.json');
    const plans=reviewed?.key===key?s.month:compute('optimiser','python3',['pipeline/month_plan.py'],JSON.stringify(model));
    if(reviewed?.key!==key){
     s=await snap();a=prepare(s,base,core,create);
     if(!s.month||fingerprint(model)!==fingerprint(input(s)))throw Error('changed');
    }
    cached={key,plans};
   }
   paths=core.monthlyOptions(a,{...s,month:cached.plans},Date.now(),false);
   if(paths[0]?.key!=='priority')throw Error('replay');
   write('solver.json',cached);
  }catch{paths=[];warning.push('Recheck the Wildcard plan. The current inputs could not be fully replayed.')}
 }
 if(!valid(s,core,base))throw Error('expiry');
 const E=a.E,who=i=>E.P[i].n+' ('+E.P[i].t+')';
 const baseData={gw:s.gw,checked:s.checked,model:a.attack?.asOf||MC.asOf,deadline:s.deadline,warning};
 const result={...baseData,classic:null,draft:null,proposals:[]};
 if(paths.length){
  const w=paths[0].weeks[0];
  result.classic={source:'Wildcard proposal',points:round(w.points),xi:w.xi.map(who),bench:w.bench.map(who),captain:who(w.captain),vice:who(w.vice),
    transfers:w.changes.map(t=>who(t.out)+' → '+who(t.in)),bank:w.cash/10,free:w.nextFree};
  result.forecast=paths[0].weeks.map(w=>({gw:w.gw,points:round(w.points),captain:who(w.captain),nextFree:w.nextFree,transfers:w.changes.length}));
 }else if(s.classic&&s.gw!==19){
  const cur=s.classic.owned;
  assert(cur.length===15&&new Set(cur).size===15&&cur.every(i=>E.P[i]));
  const unavailable=new Set(s.flagged);
  const value=p=>unavailable.has(p.id)?0:E.ep(p,s.gw);
  const t=E.bestXI(cur.map(i=>E.P[i]),s.gw,{val:value});
  const caps=t.xi.filter(p=>!unavailable.has(p.id)).sort((p,q)=>value(q)-value(p));
  assert(caps.length>=2&&t.xi.length===11);
  result.classic={source:'Verified squad before new transfers',points:round(t.tot+value(caps[0])),xi:t.xi.map(p=>who(p.id)),bench:[...t.bench,t.benchGk].map(p=>who(p.id)),captain:who(caps[0].id),vice:who(caps[1].id),transfers:[],bank:s.classic.bank/10,free:s.classic.free};
  result.review={currentFree:s.classic.free,availableForReview:allowance(s.gw,s.classic.free)};
  try{result.classic=rolling({s,a,compute,who});}catch{warning.push('Transfer plan unverified. Check the balance and roster before recommending changes.')}
  result.flagged=cur.filter(i=>unavailable.has(i)).map(who);
  if(result.flagged.length)warning.push('Check flagged players before selection.');
 }
 if(!result.classic)warning.push('Classic needs fresh verified squad or model data. Do not reuse the last plan.');
 if(s.draft){
  const d=core.weeklyPlans(a,{},s,true,Date.now(),false);
  const w=d?.routes.find(r=>r.key==='hold')?.candidates[0];
  if(w&&w.xi.length===11&&w.bench.length===4&&new Set([...w.xi,...w.bench]).size===15&&[...w.xi,...w.bench].every(i=>s.draft.owned.includes(i))){
   result.draft={source:'Verified current roster',points:round(w.net),xi:w.xi.map(who),bench:[...w.bench].sort((i,j)=>Number(E.P[i].p===1)-Number(E.P[j].p===1)).map(who),deadline:d.deadline};
   if(d.market&&Date.parse(d.market.until)>Date.now()){
    result.market={mode:d.market.queued?'Waivers':'Free agents',until:d.market.until,pick:d.market.pick};
    result.proposals=d.market.claims.map(m=>({swap:who(m.out)+' → '+who(m.in),gain:round(m.gain),backup:m.backup?who(m.backup):null}));
   }
  }
 }
 if(!result.draft)warning.push('Draft roster unverified. Check for waiver processing or redraft.');
 if(!valid(s,core,base))throw Error('expiry');
 return result;
}
function diff(prev,now){
 const changed=[];
 const core=team=>team&&[team.xi.slice().sort(),team.bench,team.captain,team.vice,team.transfers,team.free,team.deadline];
 const aspects=r=>({'gameweek or deadline':[r.gw,r.deadline],Classic:core(r.classic),Draft:core(r.draft),'Draft market':[r.market,r.proposals?.map(x=>[x.swap,x.backup])],'availability':[r.warning,r.flagged]});
 if(!prev)return ['initial snapshot'];
 const before=aspects(prev);
 for(const [k,v] of Object.entries(aspects(now)))if(JSON.stringify(v)!==JSON.stringify(before[k]))changed.push(k);
 return changed;
}
const escape=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function render(x){
 const team=(t,name)=>t?'<article><label>'+name+'</label><h2>'+t.points.toFixed(2)+' <small>projected</small></h2><p>'+escape(t.source)+'</p>'+
 (t.captain?'<b>C &nbsp; '+escape(t.captain)+' &nbsp; · &nbsp; VC &nbsp; '+escape(t.vice)+'</b>':'')+
 '<h3>Starting XI</h3>'+escape(t.xi.join(' · '))+'<h3>Bench in order</h3>'+escape(t.bench.slice(0,3).join(' · '))+'<br>GK &nbsp; '+escape(t.bench[3])+
 (t.transfers?.length?'<h3>'+t.transfers.length+' proposed changes · £'+t.bank.toFixed(1)+'m left</h3>'+t.transfers.map(escape).join('<br>'):'')+
 (name==='Draft'&&x.market?'<h3>'+x.market.mode+' · '+time(x.market.until)+'</h3><p>Possible moves only. No claim is confirmed here.</p>'+x.proposals.map(m=>escape(m.swap)+(m.backup?'<br><small>Backup · '+escape(m.backup)+'</small>':'')).join('<hr>'):'')+'</article>':'';
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;;style-src &#39;unsafe-inline&#39;"><title>FPL Mission Control · Agent</title>'+
 '<style>body{font:16px/1.5 system-ui;background:#eff4f5;color:#122e43;margin:auto;padding:20px;max-width:960px}header{background:#102d42;color:#fff;padding:24px;border-radius:14px}h1,h2,p{margin:5px 0 12px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:14px;margin:16px 0}article{border:1px solid #d4e0e4;border-radius:12px;background:white;padding:20px;overflow-wrap:anywhere}h3{font-size:16px;margin:16px 0 4px}small,p{font-size:14px;color:#4b6477}label,b,a{font-weight:700;color:#096456}label{letter-spacing:2px;text-transform:uppercase;font-size:13px}header label{color:#7defca}hr{border:0;border-top:1px solid #dfe8eb}aside{background:#ffebd0;padding:12px}</style>'+
 '<header><label>Mission Control · Private agent</label><h1>'+(x.gw?'GW'+x.gw+' · '+time(x.deadline):'Verification needed')+'</h1>Checked '+time(x.checked)+(x.model?' · Model '+time(x.model):'')+'</header>'+
 '<p>Snapshot at the check time above. Check the next report before acting. No account changes.</p>'+x.warning.map(v=>'<aside>'+escape(v)+'</aside>').join('')+'<main>'+team(x.classic,'Classic')+team(x.draft,'Draft')+'</main><p>Five free transfers required for GW24. Keep the second chip set for confirmed doubles and blanks after February.</p><a href="https://fantasy.premierleague.com/">Official Classic</a> · <a href="https://draft.premierleague.com/">Official Draft</a></html>';
}
async function main(){
 const prev=read('current.json');
 const x=await check().catch(()=>({checked:new Date().toISOString(),warning:['The official feed and season model could not be verified together. Refresh the data before making decisions.']}));
 x.changed=diff(prev,x);
 write('current.json',x);write('FPL-Agent.html',render(x));
 if(x.classic||x.draft)write('last-verified.json',x);
 console.log(JSON.stringify({checked:x.checked,gw:x.gw,deadline:x.deadline,changes:x.changed,classic:x.classic?.points,draft:x.draft?.points,warning:x.warning}));
 if(!x.classic&&!x.draft)process.exitCode=2;
}
if(require.main===module){
 const dir=process.env.FPL_AGENT_DIR;
 if(!dir||!path.isAbsolute(dir))throw Error('Set FPL_AGENT_DIR to an absolute private directory outside the repository.');
 process.umask(0o077);
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const dest=fs.realpathSync(dir);
 if(dest===root||dest.startsWith(path.dirname(root)+path.sep)||(fs.statSync(dest).mode&0o077))throw Error('Private directory required outside the checkout with permissions 0700.');
 process.chdir(dest);
 main().catch(()=>{console.error("Could not save agent report.");process.exitCode=1});
}
module.exports={diff,render,valid,activeRoot,fingerprint,compute,prepare};
