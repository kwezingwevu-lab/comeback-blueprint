"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {Readable} = require("node:stream");
const {EventEmitter} = require("node:events");
const {table, squad, projectedHistory, createOpponents} = require("./opponents.cjs");

const start = Date.UTC(2031, 3, 5, 12);
const minute = 60000;
const iso = t => new Date(t).toISOString();
const owner = 101, rival = 102, event = 22;
const league = {id:42,name:"\u202e League A ",rank_count:51,start_event:1,league_type:"x",scoring:"c"};
const players = new Map([1,2,2,2,2,3,3,3,3,4,4,1,2,3,4].map((pos,i) => [i+1,pos]));
const hidden = "not-for-publication";
function pages() {
  const rows=Array.from({length:51},(_,i)=>({entry:owner+i,rank:i+1,entry_name:"Club "+i+"\u202e",
    event_total:50,total:150-i,unpublished:hidden}));
  return [rows.slice(0,50),rows.slice(50)].map((results,i)=>({at:start,data:{
    league:{id:42},last_updated_data:iso(start),standings:{has_next:!i,page:i+1,results}}}));
}
function team(gw=event) {
  return {entry_history:{event:gw,bank:432},active_chip:null,unpublished:hidden,
    picks:Array.from(players.keys(),element=>({element,position:element,
      is_captain:element===5,multiplier:element===5?2:element<=11?1:0,unpublished:hidden}))};
}

test("Standings require a complete, single-version membership with the owner and no duplicate rows",()=>{
  const check = data => table(league,data,owner,event,start);
  const view=check(pages());
  assert.equal(view.standings.length,league.rank_count);
  assert.equal(view.rank,1);
  assert.equal(view.name,"League A");
  assert.doesNotMatch(JSON.stringify(view),/not-for-publication|\u202e/);
  for (const alter of [
    p=>p.pop(),p=>p.reverse(),p=>p[1].data.league.id++,p=>p[1].data.standings.page++,
    p=>{p[0].data.standings.has_next=false;},p=>{p[1].data.standings.has_next=true;},
    p=>{p[1].data.last_updated_data=iso(start-1000);},
    p=>p.forEach(x=>{x.data.last_updated_data=iso(start-86400000);}),
    p=>p.forEach(x=>{x.data.last_updated_data=iso(start+61000);}),
    p=>{p[1].data.standings.results[0].entry=owner;},
    p=>{p[0].data.standings.results[0].entry=900;},
    p=>{p[0].data.standings.results[0].rank=-1;},
    p=>{p[1].data.standings.results[0].total=null;},
    p=>p[0].data.standings.results.push({entry:400,rank:1,total:100})
  ]) {
    const sample=pages();alter(sample);assert.throws(()=>check(sample));
  }
});

test("Squads expose only permitted pick fields and reject foreign elements, duplicate positions and illegal roles",()=>{
  const result=squad(team(),event,players);
  assert.deepEqual(Object.keys(result).sort(),["active_chip","event","picks"]);
  assert.deepEqual(Object.keys(result.picks[0]).sort(),["element","is_captain","multiplier","position"]);
  assert.doesNotMatch(JSON.stringify(result),/not-for-publication|bank/);
  for (const alter of [
    s=>s.picks.pop(),s=>s.entry_history.event--,s=>{s.active_chip="other";},
    s=>{s.picks[0].element=144;},s=>{s.picks[1].element=1;},s=>{s.picks[1].position=1;},
    s=>{s.picks[0].position=16;},s=>{s.picks[3].multiplier=4;},
    s=>{s.picks[0].is_captain=true;},s=>{s.picks[4].is_captain=false;}
  ]) {
    const sample=team();alter(sample);assert.throws(()=>squad(sample,event,players));
  }
  assert.throws(()=>squad(team(),event,new Map(players).set(1,2)));
});

test("Published form retains transfer costs but strips non-match information",()=>{
  const row={event,points:45,event_transfers_cost:4,hidden};
  const chip={event,name:"freehit",hidden};
  const history=current=>projectedHistory({current,chips:[chip,{event,name:"other"}]},event);
  assert.deepEqual(history([row]),{gws:[[event,45,4]],chips:[{event,name:"freehit"}]});
  for(const rows of [[row,row],[],[{...row,event:event+1}],[{...row,event_transfers_cost:3}]])
    assert.throws(()=>history(rows));
});

const boardUrl="/fpl/opponents.json", scoutUrl="/fpl/scout.json";
const headers={"x-fpl-preview":"opponents","sec-fetch-site":"same-origin"};
async function query(handle,url,token,override={}) {
  const res={headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v;},
    writeHead(status){this.status=status;},end(body){this.body=body?JSON.parse(body):null;}};
  await handle({url,method:"GET",headers:{...headers,"x-fpl-rival":token},...override},res);
  assert.equal(res.headers["cache-control"],"private, no-store");
  assert.equal(res.headers["cross-origin-resource-policy"],"same-origin");
  assert.equal(res.headers["access-control-allow-origin"],undefined);
  if(res.status!==200)assert.equal(res.body,null);
  return res;
}
function rig() {
  const env={now:start,loads:0,lookups:0,offline:false,failed:false};
  const load=async()=>{
    const version=++env.loads;
    if(env.offline)throw Error(hidden);
    const token=version.toString(16).padStart(24,"a");
    const access=new Map([[token,rival]]);
    for(let i=0;i<5;i++)access.set(String(i+1).repeat(24),rival+i+1);
    return {access,start:start-minute,end:start+90*minute,
      payload:{event,draft:env.draft,tokens:{[rival]:token},version}};
  };
  const lookup=async(board,id)=>{
    env.lookups++;
    assert.ok(id>=rival && id<=rival+5);
    if(env.wait)await env.wait;
    if(env.failed)throw Error(hidden);
    return {version:board.payload.version};
  };
  const handle=createOpponents({},load,lookup,()=>env.now);
  env.board=override=>query(handle,boardUrl,null,override);
  env.scout=(token,override)=>query(handle,scoutUrl,token,override);
  env.issue=async()=>(await env.board()).body.tokens[rival];
  return env;
}

test("Only the two exact same-origin GET endpoints can resolve server-issued tokens",async()=>{
  const e=rig();
  for(const request of [{method:"POST"},{method:"HEAD"},{headers:{}},
    {headers:{...headers,"sec-fetch-site":"cross-site"}},{headers:{...headers,"sec-fetch-site":"same-site"}},
    {url:boardUrl+"?entry=102"},{url:scoutUrl+"?url=https://example.invalid"},{url:scoutUrl+"/102"}])
    assert.ok([403,404,405].includes((await e.board(request)).status));
  assert.equal(e.loads,0);
  const token=await e.issue();
  for(const bad of [null,undefined,owner,String(rival),[token],"f".repeat(24),token+"a","https://example.invalid/"])
    assert.equal((await e.scout(bad)).status,204);
  assert.equal((await e.scout(token,{headers:{...headers,"x-fpl-rival":token,"sec-fetch-site":"cross-site"}})).status,403);
  assert.equal((await e.scout(token,{url:scoutUrl+"?entry=102"})).status,404);
  assert.equal(e.lookups,0);
  assert.equal((await rig().scout(token)).status,204);
  assert.equal((await e.scout(token)).status,200);
  assert.equal(e.lookups,1);
});

test("Parallel reads share one request and a refreshed board cannot use a cached scout from the prior cohort",async()=>{
  const e=rig();
  const [first,again]=await Promise.all([e.issue(),e.issue()]);
  assert.equal(first,again);assert.equal(e.loads,1);
  const reads=await Promise.all([e.scout(first),e.scout(first)]);
  assert.deepEqual(reads.map(x=>x.body.version),[1,1]);assert.equal(e.lookups,1);
  e.now+=15*minute;
  const second=await e.issue();
  assert.notEqual(second,first);assert.equal(e.loads,2);
  assert.equal((await e.scout(first)).body.version,1);
  assert.equal((await e.scout(second)).body.version,2);
  e.now+=15*minute;
  assert.equal((await e.scout(first)).status,204);
  assert.equal((await e.scout(second)).status,200);
  e.now=start+90*minute;
  assert.equal((await e.scout(second)).status,204);
  assert.equal((await e.board()).status,204);
});

test("Expired tokens cannot complete a pending read",async()=>{
  for(const minutes of [30,90]){
    const e=rig(),token=await e.issue();
    let resume;
    e.wait=new Promise(resolve=>{resume=resolve;});
    const request=e.scout(token);
    e.now+=minutes*minute; resume();
    assert.equal((await request).status,204);
  }
});

test("A board outage backs off for one minute and a failed scout does not leak details",async()=>{
  const e=rig();e.offline=true;
  assert.equal((await e.board()).status,204);
  e.offline=false;e.now+=minute-1;
  assert.equal((await e.board()).status,204);
  assert.equal(e.loads,1);e.now++;
  const token=await e.issue();
  assert.equal(e.loads,2);
  e.failed=true;assert.equal((await e.scout(token)).status,204);
  e.failed=false;e.now+=minute-1;
  assert.equal((await e.scout(token)).status,204);
  assert.equal(e.lookups,1);e.now++;
  assert.equal((await e.scout(token)).status,200);
});

test("Draft expires at the earlier of five minutes in cache and ten minutes from its source",async()=>{
  for(const [age,ttl] of [[0,5],[7,3],[10,15]]) {
    const e=rig();
    e.draft={fetched_at:iso(start-minute*age)};
    const board=await e.board();
    assert.equal(board.body.expires,iso(start+minute*ttl));
    assert.equal(!!board.body.draft,age<10);
    e.now+=ttl*minute-1;await e.board();assert.equal(e.loads,1);
    e.now++;await e.board();assert.equal(e.loads,2);
  }
});

test("Concurrent scouts are bounded and a free slot can serve the next team",async()=>{
  const e=rig();await e.issue();
  let resume;
  e.wait=new Promise(resolve=>{resume=resolve;});
  const reads=Array.from({length:4},(_,i)=>e.scout(String(i+1).repeat(24)));
  assert.equal((await e.scout("5".repeat(24))).status,204);
  assert.equal(e.lookups,4);
  resume();
  assert.ok((await Promise.all(reads)).every(x=>x.status===200));
  assert.equal((await e.scout("5".repeat(24))).status,200);
});

// Execute the collector with a closed, synthetic transport. No real network,
// credentials, account fixtures or write-capable filesystem enter this module.
function transport() {
  const events = Array.from({length:38},(_,i)=>({id:i+1,is_current:i+1===event,is_next:i===event,
    deadline_time:iso(start+(i+1-event)*86400000-minute)}));
  const elements = Array.from(players,([id,element_type])=>({id,code:id*2,team:id%6+1,element_type,status:id===3?"i":"a"}));
  const live={entry:{id:owner},next_event:event,events,elements};
  const classic=[league,{...league,id:43,league_type:"s"},{...league,id:44,scoring:"h"}];
  const data=new Map([
    ["bootstrap-static/",{events:structuredClone(events),elements:structuredClone(elements)}],
    ["entry/"+owner+"/?format=json",{id:owner,current_event:event,leagues:{classic},hidden}],
    ["entry/"+owner+"/event/"+event+"/picks/?format=json",team()],
    ["entry/"+rival+"/history/?format=json",{current:[{event:event-1,points:43,event_transfers_cost:4,hidden}],chips:[]}],
    ...pages().map((p,i)=>["leagues-classic/42/standings/?page_standings="+(i+1),p.data])
  ]);
  for(const gw of [event,event-1,event-2]){
    const body=team(gw);
    if(gw===event-1)body.active_chip="freehit";
    data.set("entry/"+rival+"/event/"+gw+"/picks/?format=json",body);
  }
  const calls=[], unexpected=[], modules=[], age=new Map();
  const https={Agent:class{},get(url,options,callback){
    const path=url.slice("https://fantasy.premierleague.com/api/".length);
    const fresh=path.endsWith("&format=json"), key=path.replace(/&format=json$/,"");
    if(url!=="https://fantasy.premierleague.com/api/"+path || !data.has(key))unexpected.push(url);
    calls.push(path);
    assert.deepEqual(options.headers,fresh?{Accept:"application/json","Cache-Control":"no-cache"}:{Accept:"application/json"});
    const body=data.has(path)?data.get(path):data.get(key);
    const response=Readable.from([Buffer.from(JSON.stringify(body||{}))]);
    response.statusCode=body?200:503;response.complete=true;
    response.headers={"content-type":"application/json",date:new Date(start).toUTCString(),age:age.get(path)||"0"};
    queueMicrotask(()=>callback(response));
    return new EventEmitter();
  }};
  const api={exports:{}};
  const deps=id=>{
    modules.push(id);
    if(id==="node:https")return https;
    if(id==="node:crypto")return require(id);
    if(id==="./draft-feed.cjs")return {fetchDraft:async()=>null};
    if(id==="./cup-collect.cjs")return {collect:async()=>({cups:[{opponent:801}],h2h:[{opponent:802}],
      tables:[{standings:[{entry:owner},{entry:803},{entry:null}]}]})};
    throw Error("Unexpected dependency");
  };
  class Clock extends Date {
    constructor(...args){super(...(args.length?args:[start]));}
    static now(){return start;}
  }
  new Function("module","require","process","Date",fs.readFileSync(require.resolve("./opponents.cjs"),"utf8"))(
    api,deps,{env:{}},Clock);
  return {api:api.exports,live,calls,unexpected,modules,data,age};
}

test("The collector issues opaque per-board tokens for permitted tables and matches only",async()=>{
  const {api,live,calls,unexpected,modules}=transport();
  const board=await api.collectBoard(live);
  const {tokens,leagues,picks,flagged}=board.payload;
  assert.equal(leagues.length,1);assert.equal(leagues[0].size,league.rank_count);
  assert.equal(picks.picks.length,15);assert.deepEqual(flagged,[3]);
  assert.equal(tokens[owner],undefined);
  const ids=leagues[0].standings.map(t=>t.entry).filter(x=>x!==owner).concat([801,802,803]);
  assert.equal(board.access.size,ids.length);
  for(const id of ids) {
    assert.match(tokens[id],/^[0-9a-f]{24}$/);
    assert.equal(board.access.get(tokens[id]),id);
  }
  assert.equal(calls.length,5);
  await assert.rejects(api.fetchScout(board,owner));
  await assert.rejects(api.fetchScout(board,909));
  assert.equal(calls.length,5);
  const scout=await api.fetchScout(board,rival);
  assert.equal(scout.event,event);
  assert.equal(scout.old.active_chip,"freehit");
  assert.equal(scout.old.prevEvent,event-2);
  assert.equal(scout.old.prevPicks.length,15);
  assert.deepEqual(scout.old.gws,[[event-1,43,4]]);
  assert.doesNotMatch(JSON.stringify([board.payload,scout]),/not-for-publication|access|roles|bank/);
  const later=await api.collectBoard(live);
  assert.notEqual(later.payload.tokens[rival],tokens[rival]);
  assert.equal(later.access.has(tokens[rival]),false);
  assert.deepEqual(unexpected,[]);
  assert.ok(modules.every(m=>["node:https","node:crypto","./draft-feed.cjs","./cup-collect.cjs"].includes(m)));
});

test("Partial tables never issue membership tokens, and stale or mismatched source data cannot pass",async()=>{
  const service=transport();
  service.data.set("leagues-classic/42/standings/?page_standings=2",null);
  const partial=await service.api.collectBoard(service.live);
  assert.equal(partial.payload.leagues.length,0);
  assert.equal(partial.payload.tokens[rival],undefined);
  assert.equal(service.calls.filter(p=>p.endsWith("&format=json")).length,1);
  assert.deepEqual(service.unexpected,[]);
  for(const change of [
    s=>s.age.set("bootstrap-static/","901"),
    s=>s.data.get("entry/"+owner+"/?format=json").id++,
    s=>{s.data.get("bootstrap-static/").events[0].deadline_time=iso(start);},
    s=>s.data.get("entry/"+owner+"/?format=json").current_event--,
    s=>{s.live.events.shift();s.data.get("bootstrap-static/").events.shift();},
    s=>{s.data.get("bootstrap-static/").events[1].is_current=true;}
  ]){
    const s=transport();change(s);
    await assert.rejects(s.api.collectBoard(s.live));
    assert.deepEqual(s.unexpected,[]);
  }
});

test("A mixed publication gets one full re-read, including page one, and never combines generations",async()=>{
  const prefix="leagues-classic/42/standings/?page_standings=";
  for(const resolves of [true,false]) {
    const s=transport();
    s.data.get(prefix+"1").last_updated_data=iso(start-minute);
    if(resolves)pages().forEach((p,i)=>s.data.set(prefix+(i+1)+"&format=json",p.data));
    const board=await s.api.collectBoard(s.live);
    assert.equal(board.payload.leagues.length,resolves?1:0);
    assert.equal(board.payload.tokens[rival]!==undefined,resolves);
    assert.deepEqual(s.calls.filter(p=>p.endsWith("&format=json")),[prefix+"1&format=json",prefix+"2&format=json"]);
    assert.deepEqual(s.unexpected,[]);
  }
});

test("Missing or re-identified players are excluded from recommendations",async()=>{
  const s=transport();
  const boot=s.data.get("bootstrap-static/");
  boot.elements.pop();
  boot.elements[0].code++;
  const {payload}=await s.api.collectBoard(s.live);
  assert.deepEqual(payload.flagged.sort((a,b)=>a-b),[1,3,15]);
  assert.equal(payload.picks,null);
  assert.equal(payload.expires,iso(start+15*minute));
});

test("One second of page jitter needs two fully validated tables with identical projected rows",async()=>{
  const prefix="leagues-classic/42/standings/?page_standings=";
  for (const variant of ["same","total","last_rank","event_total","rank","entry","entry_name","tooOld","missing"]) {
    const s=transport(), a=pages(), b=pages();
    a[0].data.last_updated_data=iso(start-1000);
    b[1].data.last_updated_data=iso(start-(variant==="tooOld"?1001:1000));
    const row=b[0].data.standings.results[1];
    if(variant==="missing")b[0].data=null;
    else if(variant!=="same"&&variant!=="tooOld")row[variant]=variant==="entry_name"?"Another team":555;
    a.forEach((p,i)=>s.data.set(prefix+(i+1),p.data));
    b.forEach((p,i)=>s.data.set(prefix+(i+1)+"&format=json",p.data));
    const {payload}=await s.api.collectBoard(s.live);
    assert.equal(payload.leagues.length,variant==="same"?1:0,variant);
    if(variant==="same") {
      assert.equal(payload.leagues[0].confirmedTwice,true);
      assert.equal(payload.leagues[0].at,iso(start-1000));
    }
    assert.equal(s.calls.length,7);
    assert.deepEqual(s.unexpected,[]);
  }
});
