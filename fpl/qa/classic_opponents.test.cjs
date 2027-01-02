"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const engine = require("../src/engine.js").classicOpponentPlans;
const own = 99432, foe = 88431;
const picks = (start, active_chip = null) => ({
  active_chip, picks: Array.from({length:15}, (_, i) => ({element:start+i, is_captain:!i, multiplier:i ? 1 : 2,position:i+1}))
});
const outlook = new Map(Array.from({length:45}, (_,i) => [i+1,{ name:"Pick " + (i+1), club:"ABC", pos:i%4+1, fit:true, ev:i + 1 }]));
const extra = {gw:19, event:18, now:Date.parse("2030-01-01T00:00Z")};
const sample = () => ({
  current_event:17, next_event:18, entry:{id:own,summary_overall_points:999},
  history:{current:[12,13,14,15,16,17].map(event=>({event,points:50,event_transfers_cost:event===14?4:0}))},
  picks:{17:picks(1),16:picks(3)},
  leagues:[{id:77321,name:"League",standings:[
    {entry:foe,entry_name:"<b>Visitors</b>\u202e",rank:1,total:504,manager:"NEVER RENDER"},
    {entry:own,entry_name:"Home",rank:2,total:500}
  ]}],
  rivals:{ [foe]:{event:17,...picks(3),chips:[{name:"3xc",event:15}],gws:[
    [12,100,0],[13,50,0],[14,50,0],[15,50,4],[16,50,0],[17,52,4],[18,100,0]
  ]}}
});
const row = (l,e=extra,o=outlook) => engine(l,e,o).groups[0].rows[0];
const fact = (r,label) => r.facts.find(([k])=>k.startsWith(label))?.[1] || "";
const strip = data => JSON.stringify(data,(key,v)=>key==="key"?undefined:v);

test("Each league uses its own table and each league row excludes manager names and identifiers",()=>{
  const l=sample();
  const other=structuredClone(l.leagues[0]);
  other.id++; other.standings[0].total=492; other.standings[0].rank=3;
  l.leagues.push(other);
  const before=JSON.stringify(l);
  const out=engine(l,extra,outlook);
  assert.equal(before,JSON.stringify(l));
  assert.deepEqual(out.groups.map(g=>[g.rows.length,g.rows[0].rank,g.rows[0].gap]),[[1,1,4],[1,3,-8]]);
  const [a,b]=out.groups.map(g=>g.rows[0]);
  assert.equal(a.tag,"Chase");assert.equal(a.label,"Visitors");
  assert.match(a.actions[0],/5 pts net/);assert.match(a.actions[0],/9 pts/);
  assert.equal(b.tag,"Defend");assert.match(b.actions[0],/at most 7 pts/);
  assert.equal(a.key,String(foe)); assert.equal(out.groups[0].key,"77321");
  assert.doesNotMatch(strip(out),/99432|88431|77321|77322|NEVER RENDER|<b>|\u202e/);
});
test("Matched weeks use gross points less transfer costs, exclude older and future rows",()=>{
  const l=sample(),r=row(l);
  assert.equal(fact(r,"Form"),"244 pts vs your 246 pts · you +2 pts");
  assert.equal(fact(r,"Net scores"),"GW13 50 · GW14 50 · GW15 46 · GW16 50 · GW17 48");
  assert.match(fact(r,"Squad changes"),/8 pts in hits/);
  assert.match(fact(r,"Chips"),/Triple Captain GW15/);
  assert.match(fact(r,"Position"),/1 place ahead/);
  assert.equal(fact(r,"Captain"),"Pick 3 (ABC)");
  l.rivals[foe].gws.push([17,9,0]);
  assert.doesNotMatch(fact(row(l),"Net scores"),/GW17/);
});
test("Fresh picks update changes, overlap and decisions. Missing or unusable forecasts do not become zero",()=>{
  const l=sample(), e={...extra,picks:picks(1),rivals:{[foe]:{event:18,...picks(4)}}};
  const o=new Map(outlook);
  o.set(18,{...o.get(18),fit:false}); o.set(17,{...o.get(17),ev:null});
  const r=row(l,e,o);
  assert.match(fact(r,"Squad changes"),/In Pick 18 .*Out Pick 3/);
  assert.match(fact(r,"Shared squad"),/^12 of 15/);
  assert.match(fact(r,"Your edge"),/^Pick 3/);assert.match(fact(r,"Their edge"),/^Pick 16/);
  l.events=[{id:19,deadline_time:"2029-12-30T00:00:00Z"}];
  assert.equal(fact(row(l,e,o),"Your edge"),"");
  assert.doesNotMatch(strip(row(l,e,null)),/projected pts|NaN|undefined/);
});
test("Free Hits revert to the held squad, including the owner's, without misreporting transfers",()=>{
  const l=sample(), e={...extra,picks:picks(24,"freehit"),rivals:{[foe]:{event:18,...picks(16,"freehit")}}};
  const r=row(l,e);
  assert.match(fact(r,"Captain"),/^Pick 16/);
  assert.match(fact(r,"Shared squad"),/^13 of 15 · their GW17, your GW17/);
  assert.match(fact(r,"Squad changes"),/Free Hit/);
  assert.match(fact(r,"Their edge"),/^Pick 17/);
  l.rivals[foe].active_chip="freehit";
  assert.equal(fact(row(l),"Shared squad"),"");
  Object.assign(l.rivals[foe],{prevEvent:16,prevPicks:picks(1).picks});
  assert.match(fact(row(l),"Shared squad"),/^15 of 15/);
  assert.match(row(l).actions.join(" "),/captaincy/);
});
test("Standings-only, tied, malformed, incomplete and missing records degrade safely",()=>{
  const l=sample();
  l.rivals={};l.leagues[0].standings[0].total=500;
  assert.equal(row(l).gap,0);assert.equal(row(l).tag,"Level");
  assert.match(row(l).actions[0],/1 pt net/);assert.match(fact(row(l),"Squad and form"),/standings/);
  l.leagues[0].standings.pop();
  assert.equal(row(l).gap,null);assert.match(row(l).summary,/Gap unavailable/);
  for(const bad of [null,{},false,"oops",{entry:{id:1},leagues:[null,{}]}])assert.deepEqual(engine(bad),{groups:[]});
  const partial=sample();
  partial.rivals[foe].picks[2].element=3;
  assert.equal(fact(row(partial),"Shared squad"),"");
});
test("A large supplied league has one actionable row per opponent",()=>{
  const l=sample();
  l.leagues[0].standings=Array.from({length:3600},(_,i)=>({entry:100+i,rank:i+1,total:4200-i,entry_name:"Visitor"}));
  l.leagues[0].standings.push({entry:own,rank:3601,total:599});
  const rows=engine(l,null,null).groups[0].rows;
  assert.equal(rows.length,3600);
  assert.ok(rows.every(r=>r.actions.length>=2 && r.gap>0));
});
test("All opponents in the saved league tables have a dated comparison",()=>{
  const live=require("../data/live.json");
  const result=engine(live,null,null);
  assert.equal(result.groups.length,live.leagues.length);
  let total=0;
  result.groups.forEach((g,i)=>{
    const table=live.leagues[i].standings, eligible=table.filter(t=>t.entry!==live.entry.id);
    assert.equal(g.rows.length,eligible.length);
    assert.ok(g.rows.every(r=>r.key!==String(live.entry.id) && r.label && r.actions.length && r.facts.length));
    assert.doesNotMatch(strip(g),/NaN|undefined|\[object Object\]/);
    total+=g.rows.length;
  });
  assert.ok(total>0);
});
