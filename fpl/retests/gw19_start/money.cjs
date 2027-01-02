/* What he paid, what each player sells for and what the wildcard can spend, replayed from the game's own record of
   every transfer (nothing is read from his signed-in page). Stops if the replay does not end on his real squad.
   Writes $GW_WORK/squad_money.json for the other scripts. */
const fs=require("fs"), path=require("path");
const {WORK,work:J,plan,split}=require("./paths.cjs");
const b=J("bootstrap.json"), pNow=J("picks.json"), p1=J("picks1.json"), tr=J("transfers.json"), h=J("history.json");
const GW=pNow.entry_history.event;   // the squad in hand is the one locked for this gameweek
const el=Object.fromEntries(b.elements.map(e=>[e.id,e])), tm=Object.fromEntries(b.teams.map(t=>[t.id,t.short_name])), POS={1:"GK",2:"DEF",3:"MID",4:"FWD"};
const nm=id=>el[id]?el[id].web_name:"#"+id;
// --- 1. replay the season: opening squad at start prices, transfers in time order, Free Hit weeks reverted
const fh=new Set(h.chips.filter(c=>c.name==="freehit").map(c=>c.event));
const wc=h.chips.filter(c=>c.name==="wildcard").map(c=>c.event);
console.log("chips:",h.chips.map(c=>c.name+"@GW"+c.event).join(", "),"| wildcards used:",wc.length);
let squad={}; // id -> purchase price
p1.picks.forEach(k=>{const e=el[k.element]; squad[k.element]=e.now_cost-e.cost_change_start;});
let bank=p1.entry_history.bank; const startSum=Object.values(squad).reduce((a,c)=>a+c,0);
console.log("opening squad at start prices:",startSum,"+ bank",bank,"=",startSum+bank,"(GW1 value field",p1.entry_history.value+")");
const byGw={}; tr.slice().sort((a,c)=>a.time<c.time?-1:1).forEach(t=>{(byGw[t.event]=byGw[t.event]||[]).push(t);});
const hist=Object.fromEntries(h.current.map(c=>[c.event,c]));
const rebought=[];
for(let g=2;g<=GW;g++){
  const T=byGw[g]||[];
  if(fh.has(g)){ let net=0; T.forEach(t=>net+=t.element_out_cost-t.element_in_cost); console.log("GW"+g+": FREE HIT, "+T.length+" transfers ignored (squad and purchase prices revert); FH net cash "+net+"; history bank "+hist[g].bank+" vs carried "+bank); continue; }
  T.forEach(t=>{ if(!(t.element_out in squad)) throw new Error("GW"+g+" sells "+nm(t.element_out)+" not in squad");
    const paid=squad[t.element_out]; delete squad[t.element_out]; bank+=t.element_out_cost;
    if(t.element_in in squad) throw new Error("dup buy");
    squad[t.element_in]=t.element_in_cost; bank-=t.element_in_cost;
    const earlier=tr.filter(x=>x.element_out===t.element_in&&x.time<t.time&&!fh.has(x.event)); const opened=p1.picks.some(k=>k.element===t.element_in);
    if(earlier.length||opened) rebought.push({gw:g,id:t.element_in,n:nm(t.element_in),paid:t.element_in_cost,opened,soldBefore:earlier.map(x=>"GW"+x.event+"@"+x.element_out_cost)});
  });
  if(hist[g]) { const ok=hist[g].bank===bank; if(T.length||!ok) console.log("GW"+g+": "+T.length+" transfer(s); bank replay "+bank+" vs feed "+hist[g].bank+(ok?" OK":" MISMATCH")); }
}
console.log("bought-sold-bought again:",JSON.stringify(rebought));
const cur=pNow.picks.map(k=>k.element); const same=cur.length===Object.keys(squad).length&&cur.every(id=>id in squad);
console.log("replayed squad equals GW"+GW+" picks:",same); if(!same) process.exit(1);
const sell=(paid,now)=>now>=paid?paid+Math.floor((now-paid)/2):now;
let sumNow=0,sumSell=0,sumPaid=0; const rows=[];
pNow.picks.forEach(k=>{const e=el[k.element],paid=squad[k.element],now=e.now_cost,s=sell(paid,now); sumNow+=now;sumSell+=s;sumPaid+=paid;
  rows.push({id:e.id,n:e.web_name,t:tm[e.team],pos:POS[e.element_type],paid,now,sell:s,st:e.status,cce:e.cost_change_event});});
console.log("\nid   name            club pos  paid  now  sell  locked(now-sell)");
rows.forEach(r=>console.log(String(r.id).padEnd(4),r.n.padEnd(15),r.t,r.pos.padEnd(4),(r.paid/10).toFixed(1).padStart(5),(r.now/10).toFixed(1).padStart(5),(r.sell/10).toFixed(1).padStart(5),((r.now-r.sell)/10).toFixed(1).padStart(5)));
const eh=pNow.entry_history;
console.log("\nsum paid",sumPaid,"| sum now",sumNow,"| sum sell",sumSell,"| bank feed",eh.bank,"(replay "+bank+")","| value feed",eh.value);
console.log("sum now + bank =",sumNow+eh.bank,"-> equals value feed:",sumNow+eh.bank===eh.value);
console.log("sum sell + bank =",sumSell+eh.bank,"(Wildcard money)");
fs.writeFileSync(path.join(WORK,"squad_money.json"),JSON.stringify({rows,bank:eh.bank,value:eh.value,sumNow,sumSell,sumPaid},null,1));
// --- 2. the plan
const {PLAN}=plan(), {KEEP,BUY,SELL:SELLL}=split(PLAN,cur), FB=[352,111,301,212,598];   // FB: the cheaper players weighed on 29 December
const R=Object.fromEntries(rows.map(r=>[r.id,r]));
console.log("\nkept",KEEP.map(nm).join(", "),"| buys",BUY.map(nm).join(", "),"| leavers",SELLL.map(nm).join(", "));
console.log("\nBUYS / FALLBACKS live (bootstrap fetched "+new Date(fs.statSync(path.join(WORK,"bootstrap.json")).mtime).toISOString()+")");
BUY.concat(FB).forEach(i=>{const e=el[i]; console.log(String(i).padEnd(4),e.web_name.padEnd(13),tm[e.team],POS[e.element_type].padEnd(4),"now",(e.now_cost/10).toFixed(1),"chg_event",e.cost_change_event,"chg_start",e.cost_change_start,"status",e.status,"cop_next",e.chance_of_playing_next_round,"in_ev",e.transfers_in_event,"out_ev",e.transfers_out_event,"own%",e.selected_by_percent,"news:",JSON.stringify(e.news));});
console.log("\nLEAVERS live");
SELLL.forEach(i=>{const e=el[i],r=R[i]; const d=r.now-r.paid; const fall=sell(r.paid,r.now-1)-r.sell, rise=sell(r.paid,r.now+1)-r.sell, fall2=sell(r.paid,r.now-2)-r.sell, rise2=sell(r.paid,r.now+2)-r.sell;
  console.log(String(i).padEnd(4),e.web_name.padEnd(14),tm[e.team],"paid",r.paid,"now",r.now,"sell",r.sell,"| -0.1 ->",fall,"| -0.2 ->",fall2,"| +0.1 ->",rise,"| +0.2 ->",rise2,"| chg_event",e.cost_change_event,"in_ev",e.transfers_in_event,"out_ev",e.transfers_out_event,"status",e.status,"news:",JSON.stringify(e.news));});
const sellSum=SELLL.reduce((a,i)=>a+R[i].sell,0), buySum=BUY.reduce((a,i)=>a+el[i].now_cost,0), keepSell=KEEP.reduce((a,i)=>a+R[i].sell,0);
console.log("\nleavers sell sum",sellSum,"+ bank",eh.bank,"=",sellSum+eh.bank,"| buys at live prices",buySum,"| left",sellSum+eh.bank-buySum);
console.log("kept at selling prices",keepSell,"+ buys",buySum,"= squad cost",keepSell+buySum,"vs money",sumSell+eh.bank);
// club counts
const cnt=ids=>{const c={}; ids.forEach(i=>{const t=tm[el[i].team]; c[t]=(c[t]||0)+1;}); return c;};
console.log("clubs plan",JSON.stringify(cnt(PLAN)));
const pc=ids=>{const c={}; ids.forEach(i=>{const t=POS[el[i].element_type]; c[t]=(c[t]||0)+1;}); return c;};
console.log("positions plan",JSON.stringify(pc(PLAN)));
// events
console.log("\nevents:",b.events.filter(e=>e.id>=GW-1&&e.id<=GW+2).map(e=>`GW${e.id} dl ${e.deadline_time} cur=${e.is_current} next=${e.is_next} fin=${e.finished} dataChecked=${e.data_checked}`).join(" | "));
