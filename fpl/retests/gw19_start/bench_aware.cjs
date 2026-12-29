/* The challenger's check of 29 December: the plan with an allowance for bench cover, each cheaper fallback on both
   measures, every legal single swap for 0.0 to 0.4 to spare, and rough odds of ending short of money.
   The allowance is each substitute's points times the chance that enough outfield starters miss out (formation limits
   ignored), and the second keeper's points times the first's chance of missing. The odds rest on the challenger's own
   guesses for that one night, typed below: change them before using them again. */
const {work,block,engine,plan,split}=require("./paths.cjs");
const MC=block(), E=engine(MC);
const B=work("bootstrap.json"), SM=work("squad_money.json");
const el=Object.fromEntries(B.elements.map(e=>[e.id,e])), tm=Object.fromEntries(B.teams.map(t=>[t.id,t.short_name]));
const P=Object.fromEntries(MC.players.map(p=>[p.id,p]));
const {PLAN,G0,G1}=plan(), {KEEP}=split(PLAN,SM.rows.map(r=>r.id));
const R=Object.fromEntries(SM.rows.map(r=>[r.id,r]));
const jan=ids=>E.squadValue(ids.map(i=>P[i]),G0,G1,true);
// bench-aware value: XI + captain + expected autosub contribution (approx; formation limits ignored)
const pPlay=(p,g)=>{const d=E.parts(p,g).det; if(!d.length) return 0; return Math.min(1,d.reduce((s,x)=>s+x.pPlay,0)/d.length);};
function benchAware(ids){ let v=0,xiV=0,bV=0; for(let g=G0;g<=G1;g++){ const x=E.bestXI(ids.map(i=>P[i]),g); xiV+=x.tot+x.capV;
  const out=x.xi.filter(p=>p.p!==1), q=out.map(p=>1-pPlay(p,g));           // no-show chances of the ten outfield starters
  // distribution of number of no-shows (Poisson-binomial)
  let dist=[1]; q.forEach(qi=>{const n=new Array(dist.length+1).fill(0); dist.forEach((pr,k)=>{n[k]+=pr*(1-qi); n[k+1]+=pr*qi;}); dist=n;});
  const atLeast=k=>dist.slice(k).reduce((a,c)=>a+c,0);
  x.bench.forEach((b,i)=>{ bV+=atLeast(i+1)*E.ep(b,g); });
  const gk=x.xi.find(p=>p.p===1); if(x.benchGk) bV+=(1-pPlay(gk,g))*E.ep(x.benchGk,g);
 } return {v:xiV+bV,xi:xiV,bench:bV}; }
const base=jan(PLAN), bb=benchAware(PLAN);
console.log("engine asOf",JSON.stringify(MC.asOf));
console.log("plan total GW"+G0+"-"+G1+" (eleven and armband):",base.toFixed(2)," bench-aware:",bb.v.toFixed(2)," (bench part "+bb.bench.toFixed(2)+")");
for(let g=G0;g<=G1;g++){const x=E.bestXI(PLAN.map(i=>P[i]),g); console.log(` GW${g} ${x.form} C ${x.cap.n} | bench ${x.bench.map(p=>p.n+" "+E.ep(p,g).toFixed(2)).join(", ")} | GK2 ${x.benchGk.n} ${E.ep(x.benchGk,g).toFixed(2)} | GK1 pPlay ${pPlay(x.xi.find(p=>p.p===1),g).toFixed(2)} | XI min pPlay ${Math.min(...x.xi.map(p=>pPlay(p,g))).toFixed(2)}`);}
const sw=(a,b)=>PLAN.map(i=>i===a?b:i);
[["Woodman for Balcombe (frees 0.1)",sw(661,352)],["Steele for Balcombe (frees 0.2)",sw(661,111)],["Palmer(IPS) for Balcombe (frees 0.2)",sw(661,301)],["Hughes(212) for Ahoka (frees 0.3)",sw(613,212)],["Elvedi for Van Hecke (frees 0.6)",sw(112,598)],["Justin(332) for Van Hecke (frees 0.5)",sw(112,332)],["Bogle(330) for Jacquet (frees 0.4)",sw(362,330)]].forEach(([l,ids])=>{ if(ids.some(i=>!P[i])){console.log(l,"player missing in engine");return;} if(ids.every((x,i)=>x===PLAN[i])){console.log(l+": not in this fifteen, skipped");return;} const t=jan(ids), b2=benchAware(ids); console.log(`${l}: XI+C ${ (t-base).toFixed(2)} | bench-aware ${(b2.v-bb.v).toFixed(2)}`); });
const release=i=>KEEP.includes(i)?R[i].sell:el[i].now_cost; const club=i=>tm[el[i].team];
const b0=bb;   // the plan itself; all() below has a bb of its own
function all(spare){ let bx=null,bb=null,n=0; PLAN.forEach(x=>{const rel=release(x); MC.players.forEach(y=>{ if(PLAN.includes(y.id)||y.p!==P[x].p) return; const e=el[y.id]; if(!e||e.status!=="a"||y.st!=="a"||e.now_cost>rel+spare) return; const ns=sw(x,y.id); const c={}; ns.forEach(i=>{c[club(i)]=(c[club(i)]||0)+1;}); if(Object.values(c).some(k=>k>3)) return; n++; const r=benchAware(ns); const gx=r.xi-b0.xi, gb=r.v-b0.v; const lab=`${y.n} ${club(y.id)} ${(e.now_cost/10).toFixed(1)} for ${P[x].n} (net ${((e.now_cost-rel)/10).toFixed(1)})`; if(!bx||gx>bx.g) bx={g:gx,lab}; if(!bb||gb>bb.g) bb={g:gb,lab}; });}); return {n,bx,bb}; }
[0,1,2,3,4].forEach(sp=>{const r=all(sp); console.log(`spare ${(sp/10).toFixed(1)}: ${r.n} swaps | best XI+C ${r.bx.g.toFixed(2)} [${r.bx.lab}] | best bench-aware ${r.bb.g.toFixed(2)} [${r.bb.lab}]`);});
// rough scenario odds (my own illustrative probabilities, not read from any feed)
const ev=[["DeCuyper up",0.8,+1],["CalvertLewin up",0.8,+1],["Barry down",0.8,+1],["Gomez up",0.35,+1],["GibbsWhite down",0.25,+1],["Konsa down",0.5,-1],["Rogers down",0.05,-1],["Janelt down",0.05,-1],["Gross up",0.07,-1],["Jacquet up",0.05,-1],["other buy up",0.05,-1]];
let dist={}; (function rec(i,pr,net){ if(i===ev.length){dist[net]=(dist[net]||0)+pr;return;} rec(i+1,pr*ev[i][1],net+ev[i][2]); rec(i+1,pr*(1-ev[i][1]),net); })(0,1,0);
const ks=Object.keys(dist).map(Number).sort((a,b)=>a-b); console.log("net headroom (tenths): "+ks.map(k=>`${k}:${(dist[k]*100).toFixed(1)}%`).join(" ")); 
console.log("P(net<0) %",(ks.filter(k=>k<0).reduce((s,k)=>s+dist[k],0)*100).toFixed(2),"| P(net<=-2) %",(ks.filter(k=>k<=-2).reduce((s,k)=>s+dist[k],0)*100).toFixed(3),"| mean tenths",ks.reduce((s,k)=>s+k*dist[k],0).toFixed(2));
// pessimistic: favourable moves only 50% each
const ev2=ev.map(e=>e[2]>0&&e[1]>=0.8?[e[0],0.5,e[2]]:e); dist={}; (function rec(i,pr,net){ if(i===ev2.length){dist[net]=(dist[net]||0)+pr;return;} rec(i+1,pr*ev2[i][1],net+ev2[i][2]); rec(i+1,pr*(1-ev2[i][1]),net); })(0,1,0);
const k2=Object.keys(dist).map(Number); console.log("pessimistic (tonight's three at 50%): P(net<0) %",(k2.filter(k=>k<0).reduce((s,k)=>s+dist[k],0)*100).toFixed(2),"| P(net<=-2) %",(k2.filter(k=>k<=-2).reduce((s,k)=>s+dist[k],0)*100).toFixed(3));
