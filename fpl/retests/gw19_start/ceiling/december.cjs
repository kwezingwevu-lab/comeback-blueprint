/* December's leagues with four GW18 elevens: the keeper move alone (gk), both moves (both), Gibbs-White alone (gw) and no
   move (none), through the app's own pipeline/december.cjs. V=both,gk picks the elevens, DRAWS= the draws, ROG= a start
   chance for Rogers. It prints the names of the leagues' leading teams as the app does, and no manager's name. */
const path=require("path"), fs=require("fs"), {ROOT:R,WORK,engine}=require("../paths.cjs");
const read=f=>JSON.parse(fs.readFileSync(path.join(R,f),"utf8"));
const {decemberRace}=require(path.join(R,"pipeline","december.cjs"));
const MC0=read("data/mc_data.json"), PLAN0=read("data/plan.json"), LIVE=read("data/live.json");
const draws=Number(process.env.DRAWS||3000), rog=process.env.ROG?Number(process.env.ROG):null, variants=(process.env.V||"both,gk").split(",");
const MC=JSON.parse(JSON.stringify(MC0));
if(rog!=null){ const S=MC.intel.start[18]; console.log("Rogers start before",JSON.stringify(S["Rogers|CHE"])); S["Rogers|CHE"]={p:rog,why:"test"}; }
const M=engine(MC);
const XI={ both:[385,566,60,334,115,68,480,15,411,379,346], gk:[385,566,60,334,115,68,40,15,411,379,346], none:[109,566,60,334,115,68,40,15,411,379,346], gw:[109,566,60,334,115,68,480,15,411,379,346] };
const GK2={ both:109, gk:109, none:496, gw:496 };
const out={};
for(const v of variants){ const PLAN=JSON.parse(JSON.stringify(PLAN0)); const w=PLAN.plan.weeks[0]; w.xi=XI[v]; w.gk2=GK2[v];
  const t0=Date.now(); const r=decemberRace(M,MC,PLAN,LIVE,{draws,arm0:{cap:411,vice:68}}); if(!r.ok){ console.log(v,"FAIL",r.why); continue; }
  out[v]=r; console.log("==",v,"me mean",r.me.mean,"planEp",r.me.planEp,"banked",r.me.banked,"ms",Date.now()-t0);
  r.leagues.forEach(L=>console.log("  ",L.name.padEnd(30),"held first",(L.held.first*100).toFixed(1).padStart(5),"cal",L.held.firstCal.p==null?"-":(L.held.firstCal.p*100).toFixed(1).padStart(5),"| chips first",(L.chips.first*100).toFixed(1).padStart(5),"cal",L.chips.firstCal.p==null?"-":(L.chips.firstCal.p*100).toFixed(1).padStart(5),"| to beat",L.held.toBeat?L.held.toBeat.name+" "+L.held.toBeat.mean:"-")); }
if(out.both&&out.gk){ console.log("-- gk minus both (points of chance): held-drawn, held-cal, chips-drawn, chips-cal");
  out.gk.leagues.forEach((L,i)=>{ const B=out.both.leagues[i]; const d=(a,b)=>a==null||b==null?"-":((a-b)*100).toFixed(1).padStart(5); console.log("  ",L.name.padEnd(30),d(L.held.first,B.held.first),d(L.held.firstCal.p,B.held.firstCal.p),d(L.chips.first,B.chips.first),d(L.chips.firstCal.p,B.chips.firstCal.p)); }); }
fs.writeFileSync(path.join(WORK,"december_"+(rog==null?"base":rog)+".json"),JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,r])=>[k,{me:r.me,leagues:r.leagues.map(L=>({name:L.name,held:{first:L.held.first,cal:L.held.firstCal.p,toBeat:L.held.toBeat},chips:{first:L.chips.first,cal:L.chips.firstCal.p,toBeat:L.chips.toBeat}}))}]))));
