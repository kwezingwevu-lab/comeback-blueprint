/* The same fifteen with up to 1.0 to spare, the bench alternatives, the engine's own price reading, and a search over
   pairs of swaps (one up, one down) on a pruned pool, so not every pair. */
const {work,block,engine,plan,split}=require("./paths.cjs");
const MC=block(), E=engine(MC);
const b=work("bootstrap.json"), SM=work("squad_money.json");
const el=Object.fromEntries(b.elements.map(e=>[e.id,e])), tm=Object.fromEntries(b.teams.map(t=>[t.id,t.short_name]));
const P=Object.fromEntries(MC.players.map(p=>[p.id,p])); const POS={1:"GK",2:"DEF",3:"MID",4:"FWD"};
const {PLAN,G0,G1}=plan(), {KEEP,BUY,SELL}=split(PLAN,SM.rows.map(r=>r.id));
const R=Object.fromEntries(SM.rows.map(r=>[r.id,r])), WEEKS=Array.from({length:G1-G0+1},(_,i)=>G0+i);
const jan=ids=>E.squadValue(ids.map(i=>P[i]),G0,G1,true), base=jan(PLAN);
const release=i=>KEEP.includes(i)?R[i].sell:el[i].now_cost, club=i=>tm[el[i].team];
const eps=i=>{let s=0;for(let g=G0;g<=G1;g++)s+=E.ep(P[i],g);return s;};
const legalClubs=ns=>{const c={}; for(const i of ns){const k=club(i); c[k]=(c[k]||0)+1; if(c[k]>3) return false;} return true;};
function swaps(spare){ const out=[]; PLAN.forEach(x=>{ const rel=release(x); MC.players.forEach(y=>{ if(PLAN.includes(y.id)||y.p!==P[x].p) return; const e=el[y.id]; if(!e||e.status!=="a"||y.st!=="a") return; if(e.now_cost>rel+spare) return; const ns=PLAN.map(i=>i===x?y.id:i); if(!legalClubs(ns)) return; const t=jan(ns); out.push({x,y:y.id,out:P[x].n,in:y.n,inClub:club(y.id),pos:POS[y.p],price:e.now_cost,rel,delta:e.now_cost-rel,gain:t-base}); }); }); return out.sort((a,c)=>c.gain-a.gain); }
const fmt=s=>`${s.in} (${s.inClub} ${s.pos} ${(s.price/10).toFixed(1)}, id ${s.y}) for ${s.out} (net ${(s.delta/10).toFixed(1)}): ${s.gain>=0?"+":""}${s.gain.toFixed(3)}`;
for(const sp of [0,1,2,3,4,5,10]){ const s=swaps(sp); const pos=s.filter(x=>x.gain>1e-9), nz=s.filter(x=>Math.abs(x.gain)>1e-9);
  console.log(`spare ${(sp/10).toFixed(1)}: max gain ${s[0].gain.toExponential(2)}; swaps with positive gain: ${pos.length}`+(pos.length?"; best: "+pos.slice(0,3).map(fmt).join(" || "):"")+`; best that changes any eleven: ${nz.slice(0,3).map(fmt).join(" || ")}`); }
console.log("\nEP GW"+G0+"-"+G1+" for bench alternatives:"); [[613,"Ahoka"],[212,"Hughes"],[661,"Balcombe"],[352,"Woodman"],[111,"Steele"],[301,"Palmer"],[669,"Sharman-Lowe"]].forEach(([i,n])=>{const e=el[i];console.log(` ${n} (${tm[e.team]} ${(e.now_cost/10).toFixed(1)} status ${e.status}): ${WEEKS.map(g=>E.ep(P[i],g).toFixed(2)).join(" ")} sum ${eps(i).toFixed(2)}`);});
console.log("\nengine price-risk reading (block of "+JSON.stringify(MC.asOf)+"):"); BUY.concat([352,598],SELL).forEach(i=>{const p=P[i];console.log(` ${p.n.padEnd(14)} press ${p.press} tin ${p.tin} tout ${p.tout} net ${p.tin-p.tout} own ${p.own} risk ${E.priceRisk(p)}`);});
console.log("\nchips in bootstrap:",JSON.stringify((b.chips||[]).map(c=>({name:c.name,number:c.number,start:c.start_event,stop:c.stop_event}))));
// EXTRA: two-swap search (heuristic pool) for spare 0,1,2
const t0=Date.now(); const all=swaps(30).filter(s=>true); const U=all.filter(s=>eps(s.y)>eps(s.x)+1e-9);
const dn={}; all.filter(s=>s.delta<0).forEach(s=>{const k=s.x+"|"+s.delta; (dn[k]=dn[k]||[]).push(s);}); const Dn=[]; Object.values(dn).forEach(a=>{a.sort((p,q)=>eps(q.y)-eps(p.y)); Dn.push(...a.slice(0,3));});
console.log(`\nEXTRA two-swap search: upgrades ${U.length}, downgrades ${Dn.length}`);
for(const sp of [0,1,2]){ let best=[]; for(const u of U){ for(const d of Dn){ if(u.x===d.x||u.y===d.y) continue; if(u.delta+d.delta>sp) continue; const ns=PLAN.map(i=>i===u.x?u.y:i===d.x?d.y:i); if(!legalClubs(ns)) continue; const g=jan(ns)-base; if(g>1e-9){ best.push({g,u,d}); } } }
  best.sort((a,c)=>c.g-a.g); console.log(` spare ${(sp/10).toFixed(1)}: pairs with gain ${best.length}; top: `+best.slice(0,4).map(z=>`[+${z.g.toFixed(2)}] ${z.u.in} (${z.u.inClub} ${(z.u.price/10).toFixed(1)}) for ${z.u.out} + ${z.d.in} (${z.d.inClub} ${(z.d.price/10).toFixed(1)}) for ${z.d.out}; net ${((z.u.delta+z.d.delta)/10).toFixed(1)}`).join(" || ")); }
console.log("two-swap time s",(Date.now()-t0)/1000);
