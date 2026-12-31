"use strict";
// Artificial fixtures only. Intercept HTTPS before the first collector call.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {EventEmitter} = require("node:events");
const {Readable} = require("node:stream");
const https = require("node:https");
const {collect} = require("./cup-collect.cjs");

const hour = 3600000, now = Date.UTC(2034,0,6,11);
const date = h => new Date(now+h*hour).toISOString();
const base = "https://fantasy.premierleague.com/api/";
const owner = 77, league = 42, visitor = 88;
const main = "entry/77/", boot = "bootstrap-static/";
const fixtures = page => "leagues-h2h-matches/league/42/?entry=77&page="+page;
const standings = page => "leagues-h2h/42/standings/?page_standings="+page;
const hidden = "PRIVATE DO NOT COPY";
function game(event, a, b, goals, against) {
  const side = (n,entry,score,opponentScore) => {
    const prefix = "entry_"+n+"_";
    return {[prefix+"entry"]:entry,[prefix+"name"]:entry==null?"Average":entry===owner?"Home":"Away",
      [prefix+"player_name"]:hidden,[prefix+"points"]:score,[prefix+"win"]:Number(score>opponentScore),
      [prefix+"loss"]:Number(score<opponentScore),[prefix+"draw"]:Number(score===opponentScore)};
  };
  return {league,event,is_knockout:false,is_bye:false,...side(1,a,goals,against),...side(2,b,against,goals)};
}
function setup(t) {
  const events = Array.from({length:38},(_,i)=>({
    id:i+1,deadline_time:date((i-5)*24-1),is_current:i===5,finished:i<5
  }));
  const live = {next_event:6,entry:{id:owner},events:structuredClone(events)};
  const classic = [
    {id:1,has_cup:true,short_name:"overall",cup_league:7},
    {id:2,has_cup:true,short_name:"team-3",cup_league:8},
    {id:3,has_cup:true,name:"Waiting Pool",cup_league:null}
  ];
  const cup_matches = [
    {...game(5,visitor,owner,54,54),league:7,is_knockout:true,winner:owner,knockout_name:"Round of 32"},
    {...game(6,owner,visitor,12,29),league:8,is_knockout:true,winner:visitor,knockout_name:hidden}
  ];
  const h2h = [{id:league,name:"Friends",scoring:"h",admin: hidden}];
  const entry = {id:owner,current_event:6,manager:hidden,leagues:{classic,cup_matches,h2h}};
  const member = (entry,rank) => ({entry,entry_name:entry===null?"Average":entry===visitor?"<b>Away</b>":"Home",
    player_name:hidden,rank,last_rank:rank,total:7,matches_played:4,matches_won:2,matches_drawn:1,matches_lost:1,points_for:220});
  const table = (page,results)=>({league:{id:league,scoring:"h",ko_rounds:2},
    standings:{page,results,has_next:page===1}});
  const feeds = new Map([
    [main,entry],[boot,{events,teams:[{id:3,name:"City"}]}],
    [standings(1),table(1,[member(owner,1),member(visitor,2)])],
    [standings(2),table(2,[member(null,3)])],
    [fixtures(1),{page:1,has_next:true,results:[game(4,visitor,owner,43,41),game(3,owner,visitor,50,40)]}],
    [fixtures(2),{page:2,has_next:false,results:[game(5,visitor,owner,32,32),game(7,owner,null,0,0)]}]
  ]);
  const calls = [], faults = new Map();
  t.mock.method(Date,"now",()=>now);
  t.mock.method(https,"get",(url,options,callback)=>{
    calls.push({url,options});
    const route=url.slice(base.length), fault=faults.get(route)||{};
    const req=new EventEmitter();
    if (!feeds.has(route) || fault.error) {
      queueMicrotask(()=>req.emit("error",new Error("upstream unavailable")));
      return req;
    }
    const res=Readable.from([Buffer.from(JSON.stringify(feeds.get(route)))]);
    Object.assign(res,{statusCode:fault.code??200,complete:!fault.partial,headers:{
      "content-type":fault.mime||"application/json",date:new Date(now+(fault.shift||0)).toUTCString(),age:fault.age||"0"
    }});
    queueMicrotask(()=>callback(res));
    return req;
  });
  return {live,events,entry,feeds,faults,calls};
}

test("Only fixed public GETs, both pages, no personal fields in returned data",async t=>{
  const f=setup(t), initial=JSON.stringify(f.live);
  const out=await collect(f.live);
  assert.deepEqual(f.calls.map(c=>c.url).sort(),Array.from(f.feeds.keys(),k=>base+k).sort());
  for(const {options} of f.calls) {
    assert.equal(options.method??"GET","GET");
    assert.deepEqual(options.headers,{Accept:"application/json","Cache-Control":"no-cache"});
    assert.ok(options.signal instanceof AbortSignal);
  }
  assert.equal(JSON.stringify(f.live),initial);
  assert.doesNotMatch(JSON.stringify(out),/PRIVATE DO NOT COPY|player_name|manager|<b>/);
  assert.deepEqual(out.tables.map(s=>[s.label,s.complete,s.knockoutRounds,s.standings.length]),[["H2H 1",true,2,3]]);
  assert.equal(out.tables[0].standings[1].entry_name,"Away");
  assert.equal(out.tables[0].standings[2].average,true);
  assert.deepEqual(out.h2h.map(m=>[m.gw,m.status,m.mine,m.theirs]),[
    [3,"won",50,40],[4,"lost",41,43],[5,"draw",32,32],[7,"pending",null,null]
  ]);
  assert.equal(out.h2h.at(-1).average,true);
  assert.deepEqual(out.cups.map(c=>[c.label,c.gw,c.status,c.round]),[
    ["Overall Cup",5,"won","Round of 32"],["City Cup",6,"pending",undefined]
  ]);
  assert.deepEqual(out.pendingCups,["Waiting Pool"]);
});

test("Stale, incomplete, redirected and non-JSON primary responses abort before league reads",async t=>{
  const f=setup(t);
  for(const fault of [{age:"901"},{age:"-1"},{shift:61000},{partial:true},{code:302},{mime:"text/html"}]){
    f.faults.set(main,fault);
    await assert.rejects(()=>collect(f.live));
  }
  assert.ok(f.calls.every(c=>c.url===base+main||c.url===base+boot));
});

test("Gameweek, deadline and owner boundaries fail closed before requesting any private league",async t=>{
  const f=setup(t);
  await assert.rejects(()=>collect({...f.live,entry:{id:"77/other"}}),/owner/);
  assert.equal(f.calls.length,0);
  await assert.rejects(()=>collect({...f.live,next_event:5}),/calendar/);
  f.events[4].is_current=true;
  await assert.rejects(()=>collect(f.live),/calendar/);
  f.events[4].is_current=false;
  f.live.events[6].deadline_time=date(-0.1);
  await assert.rejects(()=>collect(f.live),/season/);
  f.events[6].deadline_time=date(-0.1);
  await assert.rejects(()=>collect(f.live),/window/);
  f.events[6].deadline_time=f.live.events[6].deadline_time=date(23);
  f.entry.leagues.h2h.push({...f.entry.leagues.h2h[0]});
  await assert.rejects(()=>collect(f.live),/membership/);
  assert.ok(f.calls.every(c=>c.url===base+main||c.url===base+boot));
});

test("Network loss and stale second pages retain only validated rows with explicit partial coverage",async t=>{
  const f=setup(t);
  f.faults.set(standings(2),{error:true});
  f.faults.set(fixtures(2),{age:"1000"});
  const out=await collect(f.live);
  assert.equal(out.tables[0].complete,false);
  assert.equal(out.tables[0].standings.length,2);
  assert.deepEqual(out.h2h.map(m=>m.gw),[3,4]);
  assert.match(out.coverage.join(" "),/Schedule incomplete/);
  assert.match(out.coverage.join(" "),/Table incomplete/);
  f.faults.set(fixtures(1),{code:503});
  const noFixtures=await collect(f.live);
  assert.deepEqual(noFixtures.h2h,[]);
  assert.match(noFixtures.coverage.join(" "),/schedule unavailable/);
});

test("Cross-league rows, duplicate fixtures, wrong participants or invalid ranking totals never enter plans",async t=>{
  const f=setup(t), row=f.feeds.get(fixtures(2)).results[0], group=f.feeds.get(standings(2));
  const original=structuredClone(row);
  for(const change of [{league:43},{entry_2_entry:90},{entry_1_entry:owner},{event:4}]) {
    Object.assign(row,original,change);
    assert.deepEqual((await collect(f.live)).h2h,[]);
  }
  Object.assign(row,original);
  group.league.id=43;
  assert.deepEqual((await collect(f.live)).tables,[]);
  group.league.id=league;
  group.standings.results[0].total++;
  assert.deepEqual((await collect(f.live)).tables,[]);
  group.standings.results[0].total--;
  f.feeds.get(standings(1)).standings.results.shift();
  const noOwner=await collect(f.live);
  assert.deepEqual(noOwner.tables,[]);
  assert.equal(noOwner.cups.length,2);
  assert.equal(noOwner.h2h.length,4);
});

test("Unfinished and inconsistent scores stay hidden, an official bye does not count as a win",async t=>{
  const f=setup(t), rounds=f.entry.leagues.cup_matches;
  rounds[0].winner=500;
  rounds[1].is_bye=true;
  rounds[1].entry_2_entry=null;
  f.feeds.get(fixtures(1)).results[0].entry_1_loss=1;
  const out=await collect(f.live);
  assert.deepEqual(out.cups.map(c=>[c.status,c.mine,c.theirs]),[["pending",null,null],["bye",null,null]]);
  assert.equal(out.h2h.find(m=>m.gw===4).status,"pending");
  rounds[0].league=999;
  assert.equal((await collect(f.live)).cups.length,1);
  rounds[1].entry_1_entry=visitor;
  await assert.rejects(()=>collect(f.live),/fixture/);
});

test("An expired H2H schedule gets one bounded recheck, never an expired fallback",async t=>{
  const f=setup(t);
  const path=fixtures(1), retry=path+"&_="+Math.floor(Date.now()/300000);
  f.faults.set(path,{age:"1226"});
  f.feeds.set(retry,f.feeds.get(path));
  const fresh=await collect(f.live);
  assert.deepEqual(fresh.h2h.map(m=>m.gw),[3,4,5,7]);
  assert.equal(f.calls.filter(c=>c.url===base+retry).length,1);
  f.calls.length=0;
  f.faults.set(retry,{age:"901"});
  const stale=await collect(f.live);
  assert.equal(stale.h2h.length,0);
  assert.match(stale.coverage.join(" "),/schedule unavailable/);
  assert.equal(f.calls.filter(c=>c.url.startsWith(base+path)).length,2);
  f.calls.length=0;
  f.faults.set(path,{age:"-1"});
  await collect(f.live);
  assert.equal(f.calls.filter(c=>c.url===base+retry).length,0);
});
