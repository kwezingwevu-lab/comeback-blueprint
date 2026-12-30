/* The same pair under other views of the two matches: both certain to start, the second forecaster's team goals,
   expected goals only, penalties added for Gibbs-White, and no fixture adjustment at all. */
const {block,engine}=require("../paths.cjs");
const MC0=block();
const N=Number(process.env.N||400000);
function dist(arr){ const n=arr.length; let m=0,c10=0,c13=0,c15=0,c2=0; for(const x of arr){ m+=x; if(x>=10)c10++; if(x>=13)c13++; if(x>=15)c15++; if(x<=2)c2++; } m/=n; return {mean:m,p10:c10/n,p13:c13/n,p15:c15/n,le2:c2/n}; }
const f=(x,d=2)=>x.toFixed(d), pc=x=>(100*x).toFixed(1);
function run(tag,o){ o=o||{}; const MC=JSON.parse(JSON.stringify(MC0)); const S=MC.intel.start[18];
  if(o.rs!=null) S["Rogers|CHE"]={p:o.rs,why:"t"}; if(o.gs!=null) S["Gibbs-White|NFO"]={p:o.gs,why:"t"};
  const pr=MC.players.find(p=>p.id===40), pg=MC.players.find(p=>p.id===480);
  if(o.gxgAdd) pg.xg+=o.gxgAdd*(pg.mins/90+6); if(o.rxgAdd) pr.xg+=o.rxgAdd*(pr.mins/90+6);
  if(o.rxa) pr.xa*=o.rxa; if(o.rxg) pr.xg*=o.rxg; if(o.gxa) pg.xa*=o.gxa; if(o.gxg) pg.xg*=o.gxg;
  const E=engine(MC); const P={}; MC.players.forEach(p=>P[p.id]=p);
  if(o.mkt) E.setMarket({18:o.mkt});
  if(o.raw){ E.setMarket({18:{CHE:{xg:E.CFG.mu*E.RAT.CHE.att},NFO:{xg:E.CFG.mu*E.RAT.NFO.att}}}); }
  const r=P[40], g=P[480]; const sim=E.simulate(18,[{xi:[r],bench:[]},{xi:[g],bench:[]}],N,o.seed||777);
  const dr=dist(sim[0]), dg=dist(sim[1]); let w=0,t=0; for(let i=0;i<N;i++){ const x=sim[1][i]-sim[0][i]; if(x>0)w++; else if(x===0)t++; }
  const a=E.parts(r,18).det[0], b=E.parts(g,18).det[0];
  console.log(tag.padEnd(46),"| CHE",f(a.L.lf),"NFO",f(b.L.lf),"| R start",f(a.pStart),"GI",f((a.xg+a.xa),2),"mean",f(dr.mean),"10+",pc(dr.p10),"13+",pc(dr.p13),"15+",pc(dr.p15),"| GW start",f(b.pStart),"GI",f((b.xg+b.xa),2),"mean",f(dg.mean),"10+",pc(dg.p10),"13+",pc(dg.p13),"15+",pc(dg.p15),"| GW>R",pc(w/N),"=",pc(t/N),"R>GW",pc(1-w/N-t/N));
  return {dr,dg}; }
module.exports={run};
if(require.main===module){
  run("S1 engine as is");
  run("S2 both certain to start",{rs:0.98,gs:0.98});
  run("S3 Solio team goals (1.98, 1.19)",{mkt:{CHE:{xg:1.975},IPS:{xg:1.062},NFO:{xg:1.191},NEW:{xg:1.563}}});
  run("S3b Solio teams, both certain",{rs:0.98,gs:0.98,mkt:{CHE:{xg:1.975},IPS:{xg:1.062},NFO:{xg:1.191},NEW:{xg:1.563}}});
  run("S5 xG-only teams (1.84, 1.61), both certain",{rs:0.98,gs:0.98,mkt:{CHE:{xg:1.84},IPS:{xg:1.15},NFO:{xg:1.61},NEW:{xg:1.45}}});
  run("S6 GW +0.08 xG for penalties, both certain",{rs:0.98,gs:0.98,gxgAdd:0.08});
  run("S7 no fixture adjustment, both certain",{rs:0.98,gs:0.98,raw:true});
  run("S8 Solio teams + GW pens, both certain",{rs:0.98,gs:0.98,gxgAdd:0.08,mkt:{CHE:{xg:1.975},IPS:{xg:1.062},NFO:{xg:1.191},NEW:{xg:1.563}}});
}
