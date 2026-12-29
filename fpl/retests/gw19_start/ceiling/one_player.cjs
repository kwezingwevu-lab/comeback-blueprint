/* Rogers (40) or Gibbs-White (480) for GW18: the spread of each one's score on the engine, 400,000 matches a player
   (N= changes it), as the engine stands and with other start chances. */
const {block,engine}=require("../paths.cjs");
const MC0=block();
const mk=(mut)=>{ const MC=JSON.parse(JSON.stringify(MC0)); if(mut) mut(MC); const E=engine(MC); const P={}; MC.players.forEach(p=>P[p.id]=p); return {MC,E,P}; };
const N=Number(process.env.N||400000);
function dist(arr){ const n=arr.length; let m=0,c10=0,c13=0,c15=0,c2=0,c6=0; const s=Array.from(arr).sort((a,b)=>a-b); for(const x of arr){ m+=x; if(x>=10)c10++; if(x>=13)c13++; if(x>=15)c15++; if(x<=2)c2++; if(x>=6)c6++; } m/=n; let v=0; for(const x of arr) v+=(x-m)*(x-m);
  return {mean:m, sd:Math.sqrt(v/n), p6:c6/n, p10:c10/n, p13:c13/n, p15:c15/n, le2:c2/n, q90:s[Math.floor(0.9*n)], q95:s[Math.floor(0.95*n)], q99:s[Math.floor(0.99*n)]}; }
const f=(x,d=2)=>x.toFixed(d), pc=x=>(100*x).toFixed(1)+"%";
function show(tag,d){ console.log(tag.padEnd(34),"mean",f(d.mean),"sd",f(d.sd),"| P>=6",pc(d.p6),"P>=10",pc(d.p10),"P>=13",pc(d.p13),"P>=15",pc(d.p15),"| P<=2",pc(d.le2),"| q90",d.q90,"q95",d.q95,"q99",d.q99); }
function players(tag,mut,seed){ const {E,P}=mk(mut); const r=P[40], g=P[480];
  const S=E.simulate(18,[{xi:[r],bench:[]},{xi:[g],bench:[]}],N,seed||777);
  const dr=dist(S[0]), dg=dist(S[1]); let w=0,t=0,l=0,d5=0,m5=0; for(let i=0;i<N;i++){ const x=S[1][i]-S[0][i]; if(x>0)w++; else if(x===0)t++; else l++; if(x>=5)d5++; if(x<=-5)m5++; }
  const pr=E.parts(r,18).det[0], pg=E.parts(g,18).det[0];
  console.log("---- "+tag+"  | Rogers: start",f(pr.pStart),"xG",f(pr.xg,3),"xA",f(pr.xa,3),"ep",f(E.ep(r,18)),"| Gibbs-White: start",f(pg.pStart),"xG",f(pg.xg,3),"xA",f(pg.xa,3),"ep",f(E.ep(g,18)));
  show("  Rogers",dr); show("  Gibbs-White",dg);
  console.log("  Gibbs-White outscores Rogers",pc(w/N),"| level",pc(t/N),"| Rogers outscores",pc(l/N),"| GW by 5+",pc(d5/N),"| Rogers by 5+",pc(m5/N));
  return {dr,dg,w:w/N,t:t/N,l:l/N,pr,pg}; }
module.exports={mk,dist,show,players,N,f,pc};
if(require.main===module){
  const {E,P}=mk(); const r=P[40], g=P[480];
  for(const p of [r,g]){ const d=E.parts(p,18).det[0], ra=E.rateOf(p); console.log(p.n, p.t, "v", d.f.o, d.f.ha, "| team goals for", f(d.L.lf), "against", f(d.L.la), "src", d.L.src, "| start", f(d.pStart), "play", f(d.pPlay), "p60", f(d.p60), "exp mins", f(d.em,1), "| xG", f(d.xg,3), "xA", f(d.xa,3), "cs", f(d.pcs,3), "| parts: app", f(d.app), "goal", f(d.gl), "assist", f(d.as), "cs", f(d.cs), "bonus", f(d.bo), "dc", f(d.dc), "yc", f(d.yc), "= ep", f(d.ep), "cal k", d.cal);
    console.log("   rates: xg90", f(ra.xg90,3), "xa90", f(ra.xa90,3), "bon90", f(ra.bon90,3), "pDC", f(ra.pDC,3), "dc90", f(ra.dc90,2), "yc90", f(ra.yc90,3), "mps", f(ra.mps,1), "p60s", f(ra.p60s,2), "pStart(model)", f(ra.pStart,2), "| season: mins", p.mins, "starts", p.stt, "g", p.g, "a", p.a, "xg", p.xg, "xa", p.xa, "bonus", p.bon, "dc", p.dc, "yc", p.yc, "pen", p.pen, "fk", p.fk, "ck", p.ck, "cc", p.cc);
    const H=p.h||{}; console.log("   last 8 [mins,pts,xg,xa,dc,start,g,a,cs?,bonus]:", Object.keys(H).slice(-8).map(k=>k+":"+JSON.stringify(H[k])).join(" ")); }
  const st=(MC0.intel.start||{})[18]||{}; console.log("start overrides:", JSON.stringify(st["Rogers|CHE"]), JSON.stringify(st["Gibbs-White|NFO"]));
  players("ENGINE AS IS");
  players("Rogers start 0.90", MC=>{ MC.intel.start[18]["Rogers|CHE"]={p:0.90,why:"t"}; });
  players("Rogers start 0.98 (his record)", MC=>{ MC.intel.start[18]["Rogers|CHE"]={p:0.98,why:"t"}; });
  players("both start 0.98", MC=>{ MC.intel.start[18]["Rogers|CHE"]={p:0.98,why:"t"}; MC.intel.start[18]["Gibbs-White|NFO"]={p:0.98,why:"t"}; });
}
