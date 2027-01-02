"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {Readable} = require("node:stream");
const {EventEmitter} = require("node:events");
const https = require("node:https");
const plan = require("../src/engine.js").draftOpponentPlans;
const {fetchDraft} = require("../preview/draft-feed.cjs");
const now = Date.parse("2031-01-01T06:00Z"), iso=h=>new Date(now+h*3600000).toISOString();
const me=87711, red=87712, blue=87713, gold=87714;
function data(){
  const entries=["Home","Red","Blue","Gold"].map((name,i)=>({name,leagueEntryId:me+i,entryId:91001+i,waiverPick:[2,1,3,4][i]}));
  const roster={}, ownership=[], elements=[],outlook=new Map(), features=[];
  const roles=[1,1,2,2,2,2,2,3,3,3,3,3,4,4,4];
  function add(pos,name,club,score,holder) {
    const n=elements.length+1, code=82000+n;
    const item={id:n,team:club,web_name:name,code,element_type:pos};
    elements.push(item);
    features.push({...item,id:500+n});
    ownership.push({code,status:holder?"o":"a",owned:!!holder,owner:holder});
    outlook.set(n,{name,pos,club:club===1?"EAS":"WES",draftEv:score,ev:9000,fit:true});
    return code;
  }
  for(const e of entries){
    roster[e.leagueEntryId]=roles.map((p,i)=>add(p,e.name+" player "+(i+1),e.leagueEntryId===me?1:2,(i%5)+1,e.leagueEntryId));
  }
  const freeAgents=[add(3,"Top target",1,9,null),add(3,"Second target",2,7,null),add(2,"Injured",1,100,null)];
  outlook.get(elements.length).fit=false;
  const events=Array.from({length:38},(_,i)=>({id:i+1,deadline_time:iso((i-3)*168+30),waivers_time:iso((i-3)*168+6),trades_time:iso((i-3)*168-18)}));
  const matches=[[1,red,me,10,18],[2,me,red,4,9],[2,gold,blue,8,8],[3,red,blue,0,0],[4,red,me,0,0],
    [4,blue,gold,0,0],[5,me,gold,0,0],[6,blue,me,0,0]].map(([event,entry1,entry2,points1,points2])=>
    ({event,entry1,entry2,points1,points2,finished:event<3,started:event<4}));
  const d={league_id:84700,league:{id:84700,size:4,scoring:"h",transaction_mode:"waivers"},me:{leagueEntryId:me,entryId:91001},entries,
    game:{current_event:3,next_event:4,waivers_processed:false},events,rosters:roster,ownership,freeAgents,elements:features,matches,standings:[]};
  const live={draft:d,elements,teams:[{id:1,short_name:"EAS"},{id:2,short_name:"WES"}],fixtures:[{event:4,team_h:1,team_a:2}],
    events,current_event:3,next_event:4,fetched_at:iso(-0.1)};
  return {live,extra:{gw:4,now},outlook};
}
const rows=s=>plan(s.live,s.extra,s.outlook).groups[0].rows;
test("all Draft opponents sorted by next meeting with correct WDL orientation",()=>{
  const s=data(),copy=structuredClone(s),r=rows(s);
  assert.deepEqual(r.map(p=>p.label),["Red","Gold","Blue"]);
  assert.deepEqual(r.map(p=>p.meeting),[4,5,6]);
  assert.match(r[0].tag,/Your GW4/);
  assert.match(new Map(r[0].facts).get("Your record"),/1W 0D 1L.*GW2 4–9/);
  assert.match(new Map(r[0].facts).get("Waiver order"),/they go first/);
  assert.deepEqual(s,copy);
  for (const item of r) {
    const facts=new Map(item.facts);
    for(const role of ["Goalkeepers","Defenders","Midfielders","Forwards","Your fixture exposure"]) assert(facts.has(role));
    assert.doesNotMatch(JSON.stringify([item.actions,item.facts,item.summary]),/8771|9100|8200|[Cc]aptain|9000|NaN|undefined/);
  }
});
test("waivers use a legal same-role swap, alternate and South African cut-off",()=>{
  const s=data(),actions=rows(s)[0].actions.join(" ");
  assert.match(actions,/1 Jan 14:00 SAST.*Top target.*Home player (8|9|10|11|12)\b.*Second target/);
  assert.doesNotMatch(actions,/Injured/);
  assert.match(actions,/First outfield reserve/);
});
test("no claims when stale, closed, locked, ambiguous or unavailable",()=>{
  for(const mutate of [
    s=>s.extra.now=now+600000,
    s=>s.extra.now=now+31*3600000,
    s=>s.live.draft.game.waivers_processed=true,
    s=>s.live.draft.rosters[me].pop(),
    s=>s.live.draft.ownership.slice(-3).forEach(o=>o.status="l"),
    s=>s.live.draft.freeAgents=[],
    s=>s.live.fixtures[0].started=true,
    s=>s.outlook=null,
    s=>s.live.draft.freeAgents.forEach(c=>s.live.draft.ownership.push({code:c,status:"o",owner:red,owned:true}))
  ]) {
    const s=data();mutate(s);
    assert.doesNotMatch(JSON.stringify(rows(s)),/Top target|Second target|Injured/);
  }
});
test("post-waiver and locked actions use the new official clock",()=>{
  const s=data();
  s.extra.now+=7*3600000;
  s.extra.draft=structuredClone(s.live.draft);
  Object.assign(s.extra.draft,{fetched_at:new Date(s.extra.now).toISOString()});
  s.extra.draft.game.waivers_processed=true;
  s.extra.draft.league.transaction_mode="free-agency";
  assert.match(rows(s)[0].actions.join(" "),/free agency.*Top target/);
  s.extra.now+=24*3600000;
  assert.doesNotMatch(rows(s)[0].actions.join(" "),/Top target|Start /);
});
test("invalid or missing owner does not produce a rival plan",()=>{
  assert.deepEqual(plan(null),{groups:[]});
  const s=data();s.extra.draft={...s.live.draft,me:{leagueEntryId:red}};
  assert.deepEqual(plan(s.live,s.extra,s.outlook),{groups:[]});
});
function sample(){
  const {live}=data(), d=live.draft;
  const members=d.entries.map(e=>({id:e.leagueEntryId,entry_id:e.entryId,waiver_pick:e.waiverPick,entry_name:"never display"}));
  const stats=d.entries.map(e=>{
    const side=e.leagueEntryId, games=d.matches.filter(m=>m.finished && [m.entry1,m.entry2].includes(side))
      .map(m=>m.entry1===side?[m.points1,m.points2]:[m.points2,m.points1]);
    const won=games.filter(([a,b])=>a>b).length, drawn=games.filter(([a,b])=>a===b).length;
    return {league_entry:side,matches_won:won,matches_drawn:drawn,matches_lost:games.length-won-drawn,
      rank:e.waiverPick,total:3*won+drawn,points_for:games.reduce((n,[a])=>n+a,0),points_against:games.reduce((n,[,b])=>n+b,0)};
  });
  const feeds={game:d.game,"bootstrap-static":{events:{current:3,next:4,data:d.events},elements:d.elements},
    "league/84700/details":{league:d.league,league_entries:members,standings:stats,matches:d.matches.map(m=>({
      event:m.event,started:m.started,finished:m.finished,league_entry_1:m.entry1,league_entry_2:m.entry2,
      league_entry_1_points:m.points1,league_entry_2_points:m.points2}))},
    "league/84700/element-status":{element_status:d.ownership.map((o,i)=>({element:d.elements[i].id,status:o.status,
      owner:members.find(e=>e.id===o.owner)?.entry_id??null,in_accepted_trade:false}))}};
  return {live,feeds:structuredClone(feeds)};
}
test("collector uses four fixed official routes, matches rosters and rejects untrusted or partial samples", async t=>{
  t.mock.method(Date,"now",()=>now);
  let s=sample(), age=0, code=200, staleKey=null, initialAge=600, fallbackAge=0;
  const seen=[];
  t.mock.method(https,"get",(url,opts,send)=>{
    const origin="https://draft.premierleague.com/api/";
    const key=url.slice(origin.length).split("?")[0];
    assert(Object.hasOwn(s.feeds,key));
    const formatted=url.endsWith("?format=json");
    assert.equal(url,origin+key+"?format=json"+(formatted?"":"&_="+Math.floor(now/300000)));
    seen.push(key+(formatted?"":" (revalidated)"));
    assert.deepEqual(opts.headers,{Accept:"application/json"});
    const response=Readable.from([Buffer.from(JSON.stringify(s.feeds[key]))]);
    Object.assign(response,{statusCode:code,complete:true,headers:{"content-type":"application/json",date:new Date(now).toUTCString(),age:String(staleKey===key?(formatted?initialAge:fallbackAge):age)}});
    queueMicrotask(()=>send(response));
    return new EventEmitter();
  });
  const d=await fetchDraft(s.live);
  assert.deepEqual(seen.sort(),Object.keys(s.feeds).sort());
  assert.deepEqual(d.rosters,s.live.draft.rosters);
  assert.deepEqual(d.freeAgents,s.live.draft.freeAgents);
  assert.doesNotMatch(JSON.stringify(d),/never display|entry_id|entry_name|91001/);
  // Only the stale resource may retry, once in a shared five-minute window.
  staleKey="league/84700/details";
  seen.length=0;
  assert.deepEqual((await fetchDraft(s.live)).rosters,d.rosters);
  assert.equal(seen.length,5);
  assert.equal(seen.at(-1),staleKey+" (revalidated)");
  fallbackAge=600;
  seen.length=0;
  await assert.rejects(fetchDraft(s.live),/^Error: Draft check unavailable$/);
  assert.equal(seen.length,5);
  // The saved model is six minutes old. Seven-minute-old responses pass
  // the HTTP lifetime alone but must never overrule that newer roster.
  initialAge=420;
  fallbackAge=360;
  seen.length=0;
  assert.deepEqual((await fetchDraft(s.live)).rosters,d.rosters);
  assert.equal(seen.length,5);
  assert.equal(seen.at(-1),staleKey+" (revalidated)");
  fallbackAge=361;
  seen.length=0;
  await assert.rejects(fetchDraft(s.live),/^Error: Draft check unavailable$/);
  assert.equal(seen.length,5);
  staleKey=null;
  for (const fault of [
    f=>f.game.next_event++,
    f=>f["bootstrap-static"].events.data[5].deadline_time=iso(99),
    f=>f["league/84700/details"].league.id++,
    f=>f["league/84700/details"].league_entries[0].entry_id++,
    f=>f["league/84700/details"].standings[0].points_for++,
    f=>f["league/84700/details"].matches[0].league_entry_1_points++,
    f=>f["league/84700/element-status"].element_status.pop(),
    f=>f["league/84700/element-status"].element_status[0].owner=91002,
    f=>f["league/84700/element-status"].element_status[0].in_accepted_trade=true,
    ()=>{age=600;},()=>{age="broken";},()=>{age=0;code=302;}
  ]) {
    s=sample();fault(s.feeds);
    seen.length=0;
    await assert.rejects(fetchDraft(s.live),/^Error: Draft check unavailable$/);
    assert.equal(seen.length,age===600?8:4);
  }
});
