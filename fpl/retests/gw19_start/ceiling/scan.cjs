/* Every likely starter in the game for GW18 on the chance of 10 or more and of 13 or more, and the best affordable swap
   for each of his ten outfield starters. The squad is the block's (before the lock) with Trafford in for Kinsky. */
const fs=require("fs"), path=require("path"), {WORK,block,engine}=require("../paths.cjs");
const MC=block(), E=engine(MC); const P={}; MC.players.forEach(p=>P[p.id]=p);
const N=Number(process.env.N||60000);
const sq=E.classicSquad(); const sell={}; sq.squad.forEach(p=>sell[p.id]=p.sell);
const bankAfterGK=Math.round((sq.bank+sell[496]-P[385].pr)*10)/10;   // Trafford for Kinsky
const mine=sq.squad.map(p=>p.id).filter(i=>i!==496).concat([385]);
const club={}; mine.forEach(i=>{ club[P[i].t]=(club[P[i].t]||0)+1; });
const starters=[566,60,334,115,68,40,15,411,379,346];
const cand=MC.players.filter(p=>p.p>1 && p.st==="a" && !mine.includes(p.id) && E.parts(p,18).det.length && E.parts(p,18).det[0].pStart>=0.7);
const all=cand.concat(starters.map(i=>P[i]));
console.log("bank after Trafford",bankAfterGK,"| candidates",cand.length,"| clubs at 3:",Object.keys(club).filter(t=>club[t]>=3).join(","));
const S=E.simulate(18, all.map(p=>({xi:[p],bench:[]})), N, 4242);
const st={}; all.forEach((p,k)=>{ const a=S[k]; let m=0,c10=0,c13=0; for(let i=0;i<N;i++){ const x=a[i]; m+=x; if(x>=10)c10++; if(x>=13)c13++; } st[p.id]={mean:m/N,p10:c10/N,p13:c13/N}; });
const f=(x,d=2)=>x.toFixed(d), pc=x=>(100*x).toFixed(1);
console.log("-- his outfield starters (engine as is):"); starters.forEach(i=>{ const p=P[i], s=st[i]; console.log("  ",p.n.padEnd(15),p.t,"GDMF"[p.p-1],"sell",sell[i],"start",f(E.parts(p,18).det[0].pStart),"mean",f(s.mean),"10+",pc(s.p10),"13+",pc(s.p13)); });
const POS={2:"DEF",3:"MID",4:"FWD"};
for(const pos of [3,4,2]){ const top=cand.filter(p=>p.p===pos).sort((a,b)=>st[b.id].p10-st[a.id].p10).slice(0,12);
  console.log("-- top",POS[pos],"by chance of 10+ (any price):"); top.forEach(p=>{ const s=st[p.id], d=E.parts(p,18).det[0]; console.log("  ",p.n.padEnd(16),p.t,"v",d.f.o,d.f.ha,"price",p.pr,"start",f(d.pStart),"mean",f(s.mean),"10+",pc(s.p10),"13+",pc(s.p13),"own%",p.own); }); }
console.log("-- best affordable swap for each starter (by 10+ gain), club limit kept:");
const rows=[]; starters.forEach(i=>{ const o=P[i]; const budget=Math.round((sell[i]+bankAfterGK)*10)/10; cand.filter(p=>p.p===o.p && p.pr<=budget+1e-9 && ((club[p.t]||0)-(p.t===o.t?1:0))<3).forEach(p=>{ rows.push({out:o.n,in:p.n+"("+p.t+" "+p.pr+")",id:p.id,oid:i,d10:st[p.id].p10-st[i].p10,d13:st[p.id].p13-st[i].p13,dm:st[p.id].mean-st[i].mean,in10:st[p.id].p10,in13:st[p.id].p13,inm:st[p.id].mean}); }); });
rows.sort((a,b)=>b.d10-a.d10); rows.slice(0,16).forEach(r=>console.log("  ",r.in.padEnd(24),"for",r.out.padEnd(14),"10+",pc(r.in10),"(+"+pc(r.d10)+")","13+",pc(r.in13),"(+"+pc(r.d13)+")","mean",f(r.inm),"("+(r.dm>=0?"+":"")+f(r.dm)+")"));
console.log("-- for Rogers only, top 8 by 10+:"); rows.filter(r=>r.oid===40).slice(0,8).forEach(r=>console.log("  ",r.in.padEnd(24),"10+",pc(r.in10),"(+"+pc(r.d10)+")","13+",pc(r.in13),"(+"+pc(r.d13)+")","mean",f(r.inm),"("+(r.dm>=0?"+":"")+f(r.dm)+")"));
fs.writeFileSync(path.join(WORK,"ceiling_scan.json"),JSON.stringify({st,rows:rows.slice(0,60)}));
