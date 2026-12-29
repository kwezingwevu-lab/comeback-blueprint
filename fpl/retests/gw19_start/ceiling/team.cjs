/* The whole GW18 team with Rogers and with Gibbs-White, Haaland captain, with automatic substitutions: the chance of
   70, 80 and 90 points and which team finishes higher. */
const {block,engine}=require("../paths.cjs");
const MC0=block();
const N=Number(process.env.N||300000);
function run(tag,o){ o=o||{}; const MC=JSON.parse(JSON.stringify(MC0)); const S=MC.intel.start[18];
  if(o.rs!=null) S["Rogers|CHE"]={p:o.rs,why:"t"}; if(o.gs!=null) S["Gibbs-White|NFO"]={p:o.gs,why:"t"};
  const pg=MC.players.find(p=>p.id===480); if(o.gxgAdd) pg.xg+=o.gxgAdd*(pg.mins/90+6);
  const E=engine(MC); const P={}; MC.players.forEach(p=>P[p.id]=p); if(o.mkt) E.setMarket({18:o.mkt});
  const mkSide=(mid)=>({xi:[385,566,60,334,115,68,mid,15,411,379,346].map(i=>P[i]),bench:[98,127,31].map(i=>P[i]),benchGk:P[109],captain:P[411],vice:P[68]});
  const sim=E.simulate(18,[mkSide(40),mkSide(480)],N,o.seed||99);
  const out=[0,1].map(k=>{ const a=sim[k]; let m=0,c70=0,c80=0,c90=0; for(let i=0;i<N;i++){ const x=a[i]; m+=x; if(x>=70)c70++; if(x>=80)c80++; if(x>=90)c90++; } const s=Array.from(a).sort((x,y)=>x-y); return {mean:m/N,p70:c70/N,p80:c80/N,p90:c90/N,q90:s[Math.floor(0.9*N)],q95:s[Math.floor(0.95*N)]}; });
  let w=0,t=0; for(let i=0;i<N;i++){ const d=sim[1][i]-sim[0][i]; if(d>0)w++; else if(d===0)t++; }
  const f=(x,d=1)=>x.toFixed(d), pc=x=>(100*x).toFixed(1);
  console.log(tag.padEnd(40),"| keep Rogers: mean",f(out[0].mean),"70+",pc(out[0].p70),"80+",pc(out[0].p80),"90+",pc(out[0].p90),"top-10% from",out[0].q90,"| Gibbs-White: mean",f(out[1].mean),"70+",pc(out[1].p70),"80+",pc(out[1].p80),"90+",pc(out[1].p90),"top-10% from",out[1].q90,"| GW team higher",pc(w/N),"level",pc(t/N),"Rogers team higher",pc(1-w/N-t/N)); }
run("engine as is");
run("both certain to start",{rs:0.98,gs:0.98});
run("market team goals (2.05, 1.18)",{mkt:{CHE:{xg:2.05},IPS:{xg:1.10},NFO:{xg:1.18},NEW:{xg:1.53}}});
run("market teams, both certain",{rs:0.98,gs:0.98,mkt:{CHE:{xg:2.05},IPS:{xg:1.10},NFO:{xg:1.18},NEW:{xg:1.53}}});
run("market teams, both certain, GW pens +0.08",{rs:0.98,gs:0.98,gxgAdd:0.08,mkt:{CHE:{xg:2.05},IPS:{xg:1.10},NFO:{xg:1.18},NEW:{xg:1.53}}});
