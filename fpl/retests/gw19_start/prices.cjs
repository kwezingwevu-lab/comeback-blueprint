/* The game's own price gauge for the kept, the buys, the leavers and the cheaper fallbacks. price_change_percent past
   +100 or -100 means a change is expected at the next change point (00:00 UTC in winter); price_change_projections
   carries the game's forecast once price_change_calibrating is false. Run pull.sh, then money.cjs, first. */
const {work,plan,split}=require("./paths.cjs");
const B=work("bootstrap.json"), {PLAN}=plan(), S=split(PLAN,work("squad_money.json").rows.map(r=>r.id));
const teams=Object.fromEntries(B.teams.map(t=>[t.id,t.short_name]));
const ids={keep:S.KEEP,buy:S.BUY,sell:S.SELL,fallback:[352,111,301,212,598]};
const gc=B.game_config||{};
console.log("price_change_deadlines",JSON.stringify(gc.settings&&gc.settings.price_change_deadlines),"status",JSON.stringify(gc.status||null));
const ev=B.events.filter(e=>e.is_current||e.is_next).map(e=>({id:e.id,deadline:e.deadline_time,cur:e.is_current,next:e.is_next,finished:e.finished,data_checked:e.data_checked}));
console.log("events",JSON.stringify(ev));
const E=Object.fromEntries(B.elements.map(e=>[e.id,e]));
let anyNotCal=0,anyProj=0; for(const e of B.elements){ if(e.price_change_calibrating===false) anyNotCal++; if(Array.isArray(e.price_change_projections)&&e.price_change_projections.some(p=>p&&(p.projected_percent||p.likelihood))) anyProj++; }
console.log("elements",B.elements.length,"not calibrating",anyNotCal,"with nonzero projection",anyProj);
const s=B.elements[0]; console.log("price keys:",Object.keys(s).filter(k=>/price|cost/.test(k)).join(","));
for(const [grp,arr] of Object.entries(ids)){ console.log("--",grp);
 for(const id of arr){ const e=E[id]; if(!e){console.log(id,"MISSING");continue;}
  console.log([id,e.web_name,teams[e.team],"pos"+e.element_type,(e.now_cost/10).toFixed(1),"evChg",e.cost_change_event,"pct",e.price_change_percent,"rate",e.price_change_hourly_rate,"cal",e.price_change_calibrating,"proj",JSON.stringify(e.price_change_projections),"lock",e.price_change_locked_until,"in",e.transfers_in_event,"out",e.transfers_out_event,"sel",e.selected_by_percent,"st",e.status,"yc",e.yellow_cards,"news",JSON.stringify(e.news)].join(" | ")); } }
