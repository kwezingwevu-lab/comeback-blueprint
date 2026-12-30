/* The plan week by week on the engine, two named fallbacks, every legal single swap for the money to spare, and the best
   single swap that frees each 0.1 up to 0.7. It counts the best eleven and the armband and nothing for bench cover. */
const fs=require("fs"), path=require("path"), {WORK,work,block,engine,plan,split}=require("./paths.cjs");
const MC=block(), E=engine(MC);
const b=work("bootstrap.json"), SM=work("squad_money.json");
const el=Object.fromEntries(b.elements.map(e=>[e.id,e])), tm=Object.fromEntries(b.teams.map(t=>[t.id,t.short_name]));
const P=Object.fromEntries(MC.players.map(p=>[p.id,p])); const POS={1:"GK",2:"DEF",3:"MID",4:"FWD"};
console.log("engine asOf:",JSON.stringify(MC.asOf),"| engine gw live/next:",MC.gw.live,MC.gw.next,"| engine players:",MC.players.length,"| bootstrap elements:",b.elements.length);
// engine vs live: price and status differences
let dPr=[],dSt=[],dT=[]; MC.players.forEach(p=>{const e=el[p.id]; if(!e){dSt.push(p.n+" missing live");return;} if(Math.round(p.pr*10)!==e.now_cost) dPr.push(`${p.n} ${p.pr}->${e.now_cost/10}`); if(p.st!==e.status) dSt.push(`${p.n}(${p.t}) ${p.st}->${e.status}`); if(p.t!==tm[e.team]) dT.push(`${p.n} ${p.t}->${tm[e.team]}`);});
console.log("price differences engine vs live:",dPr.length,dPr.slice(0,20).join("; "));
console.log("status differences engine vs live:",dSt.length,dSt.slice(0,40).join("; "));
console.log("club differences:",dT.length,dT.join("; "));
const {PLAN,G0,G1}=plan(), {KEEP}=split(PLAN,SM.rows.map(r=>r.id));
const R=Object.fromEntries(SM.rows.map(r=>[r.id,r])), WEEKS=Array.from({length:G1-G0+1},(_,i)=>G0+i);
const jan=ids=>E.squadValue(ids.map(i=>P[i]),G0,G1,true);
const perGw=ids=>{const o=[];for(let g=G0;g<=G1;g++){const x=E.bestXI(ids.map(i=>P[i]),g);o.push({g,tot:x.tot,capV:x.capV,cap:x.cap.n,form:x.form,xi:x.xi.map(p=>p.n),bench:x.bench.map(p=>p.n),benchGk:x.benchGk&&x.benchGk.n});}return o;};
const base=jan(PLAN);
console.log("\n(i) plan fifteen, total GW"+G0+"-"+G1+":",base.toFixed(2));
perGw(PLAN).forEach(w=>console.log(` GW${w.g} ${w.form} XI ${w.tot.toFixed(2)} + C ${w.cap} ${w.capV.toFixed(2)} = ${(w.tot+w.capV).toFixed(2)} | bench: ${w.bench.join(", ")} | GK2 ${w.benchGk}`));
const v2=PLAN.map(i=>i===661?352:i), v3=PLAN.map(i=>i===112?598:i), v4=v2.map(i=>i===112?598:i);
[["(ii) Woodman for Balcombe",v2],["(iii) Elvedi for Van Hecke",v3],["(iv) both",v4]].forEach(([l,v])=>{ if(v.every((x,i)=>x===PLAN[i])){console.log(l+": not in this fifteen, skipped"); return;} const t=jan(v); console.log(l+":",t.toFixed(2),"diff",(t-base).toFixed(2)); const a=perGw(PLAN),c=perGw(v); console.log("   per GW diff:",a.map((w,i)=>`GW${w.g} ${(c[i].tot+c[i].capV-w.tot-w.capV).toFixed(2)}`).join(" | "));});
const epRow=i=>WEEKS.map(g=>E.ep(P[i],g));
[[661,"Balcombe"],[352,"Woodman"],[385,"Trafford"],[112,"Van Hecke"],[598,"Elvedi"]].forEach(([i,n])=>{const r=epRow(i);console.log(` EP ${n}: ${r.map(x=>x.toFixed(2)).join(" ")} sum ${r.reduce((a,c)=>a+c,0).toFixed(2)}`);});
// why Balcombe's EP steps up
[661,352].forEach(i=>{console.log(" start model",P[i].n,WEEKS.map(g=>{const pt=E.parts(P[i],g);return "GW"+g+" pStart "+pt.det.map(d=>d.pStart.toFixed(2)).join("/")+(pt.why?" why:"+pt.why:"");}).join(" | "));});
// --- single swaps
const release=i=>KEEP.includes(i)?R[i].sell:el[i].now_cost;       // money a slot frees: selling price if owned, live price if a planned buy
const club=i=>tm[el[i].team];
function swaps(spare,literal){ const out=[]; PLAN.forEach(x=>{ const rel=literal?el[x].now_cost:release(x);
  MC.players.forEach(y=>{ if(PLAN.includes(y.id)||y.p!==P[x].p) return; const e=el[y.id]; if(!e||e.status!=="a"||y.st!=="a") return;
    if(e.now_cost>rel+spare) return; const ns=PLAN.map(i=>i===x?y.id:i); const c={}; ns.forEach(i=>{c[club(i)]=(c[club(i)]||0)+1;}); if(Object.values(c).some(n=>n>3)) return;
    const t=jan(ns); out.push({out:P[x].n,outId:x,in:y.n,inId:y.id,inClub:club(y.id),pos:POS[y.p],price:e.now_cost,rel,delta:e.now_cost-rel,gain:t-base,tot:t}); }); });
  return out.sort((a,c)=>c.gain-a.gain); }
const fmt=s=>`${s.in} (${s.inClub} ${s.pos} ${(s.price/10).toFixed(1)}, id ${s.inId}) for ${s.out} (frees ${(s.rel/10).toFixed(1)}; net ${(s.delta/10).toFixed(1)}): gain ${s.gain.toFixed(2)} -> ${s.tot.toFixed(2)}`;
const res={};
[0,1,2].forEach(sp=>{const s=swaps(sp,false); res[sp]=s; console.log(`\nspare ${(sp/10).toFixed(1)} (true budget: owned players free their selling price) — candidates ${s.length}, top 6:`); s.slice(0,6).forEach(x=>console.log("  "+fmt(x)));});
[1,2].forEach(sp=>{const s=swaps(sp,true); console.log(`\nspare ${(sp/10).toFixed(1)} LITERAL (live price vs live price) top 3:`); s.slice(0,3).forEach(x=>console.log("  "+fmt(x)));});
console.log("\nbest gain by spare: 0.0 ->",res[0][0].gain.toFixed(2),"| 0.1 ->",res[1][0].gain.toFixed(2),"| 0.2 ->",res[2][0].gain.toFixed(2));
// swaps that need exactly the extra money
[1,2].forEach(sp=>{const s=res[sp].filter(x=>x.delta>(sp-1)); console.log(`best swap that actually uses the spare ${(sp/10).toFixed(1)} (net cost exactly ${(sp/10).toFixed(1)}):`); s.slice(0,3).forEach(x=>console.log("  "+fmt(x)));});
// --- shortfalls: best single swap that frees at least k tenths
console.log("\nSHORTFALL: best single swap freeing at least k (true budget)");
[-1,-2,-3,-4,-5,-6,-7].forEach(sp=>{const s=swaps(sp,false); console.log(` short ${(-sp/10).toFixed(1)}: `+(s[0]?fmt(s[0]):"none")+(s[1]?"  || 2nd: "+fmt(s[1]):""));});
fs.writeFileSync(path.join(WORK,"january_out.json"),JSON.stringify({base,ii:jan(v2),iii:jan(v3),iv:jan(v4),top0:res[0].slice(0,10),top1:res[1].slice(0,10),top2:res[2].slice(0,10)},null,1));
