"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {EventEmitter}=require("node:events");
const {Readable}=require("node:stream");
const source=fs.readFileSync(require.resolve("./weekly.cjs"),"utf8");
const origin="https://fantasy.premierleague.com/api/";
const start=Date.UTC(2031,2,1,8), minute=60000, five=5*minute;
const date=t=>new Date(t).toISOString().replace(".000Z","Z");
const me=70001, team=80001;
const base="entry/"+me+"/", picks=base+"event/4/picks/", log=base+"transfers/";
const boot="bootstrap-static/", history=base+"history/", fixtures="fixtures/?event=5";
const minutes="event/4/live/";
const secret="DO_NOT_PROJECT";
function scenario() {
  const events=Array.from({length:38},(_,i)=>({
    id:i+1,deadline_time:date(start+((i-3)*24-1)*60*minute),
    finished:i<3,data_checked:i<3,is_current:i===3,is_next:i===4,
    average_entry_score:40+i,highest_score:100+i,highest_scoring_entry:secret
  }));
  const elements=[1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,4].map((pos,i)=>({
    id:i+1,code:i+101,element_type:pos,team:Math.floor(i/3)+1,now_cost:51,
    cost_change_start:1,status:"a",chance_of_playing_next_round:null
  }));
  const incoming=elements.at(-1);
  const fixture={id:400,team_h:1,team_a:2,event:5,kickoff_time:date(start+25*60*minute),started:false,finished:false};
  const squad=elements.slice(0,15).map(p=>({id:p.id,purchase:50}));
  const confirmed=squad.map(p=>({element:p.id}));
  const owned=confirmed.slice(0,-1).concat({element:incoming.id});
  const rows=[40,50,60,42].map((points,i)=>({event:i+1,points,total_points:[40,90,146,188][i],
    event_transfers:[0,1,2,1][i],event_transfers_cost:i===2?4:0,bank:i===3?12:11,value:900}));
  const publicHistory={current:rows,chips:[]};
  const live={entry:{id:me,last_deadline_bank:11,summary_overall_points:146},history:{current:structuredClone(rows.slice(0,3))},
    events:structuredClone(events),fixtures:[{...fixture}],elements:structuredClone(elements),next_event:4,current_event:3,
    picks:{3:{picks:confirmed}},draft:{me:{leagueEntryId:team,entryId:80002},league_id:80003},
    fetched_at:date(start-2*60*minute),ft_available:1};
  const state={entry:me,squad,bank:11,ft:1,confirmed_gw:3,draft:{league_id:80003,entry_id:80002}};
  const tx={entry:me,event:4,time:date(start-120*minute),element_out:15,element_in:16,element_out_cost:52,element_in_cost:51};
  const draft={events:structuredClone(events),game:{next_event:5,current_event:4},me:{leagueEntryId:team},
    rosters:{[team]:elements.slice(0,15).map(p=>p.code)},fetched_at:date(start)};
  incoming.now_cost=54;
  incoming.cost_change_start=4;
  elements[3].chance_of_playing_next_round=75;
  elements[7].status="s";
  const chips=[{name:"wildcard",number:1,start_event:2,stop_event:19}];
  // Keep active scores deliberately inconsistent. Only the roster and
  // settled scores may be used by this feed.
  const feeds={
    [boot]:{events,elements,chips},[fixtures]:[fixture],
    [base]:{id:me,current_event:4,summary_event_points:444,last_deadline_bank:12,last_deadline_value:900,manager:secret},
    [picks]:{active_chip:null,entry_history:{...rows[3],points:4},picks:owned},
    [history]:publicHistory,[log]:[tx]
  };
  const env={now:start,draft,feeds,live,state,reads:[],draftCalls:0,faults:{}};
  const transport={
    Agent:class {destroy(){}},
    get(url,opts,cb) {
      const req=new EventEmitter();
      env.reads.push({url,opts});
      const key=Object.keys(feeds).find(k=>url===origin+k+(k.includes("?")?"&":"?")+"format=json"||
        url===origin+k+(k.includes("?")?"&":"?")+"format=json&_="+Math.floor(env.now/five));
      const fault=env.faults[key]||{};
      const renewed=url.includes("&_=");
      if(!key || fault.error) {
        queueMicrotask(()=>req.emit("error",new Error(secret)));
        return req;
      }
      const res=Readable.from([Buffer.from(JSON.stringify(feeds[key]))]);
      Object.assign(res,{statusCode:fault.code??200,complete:!fault.partial,headers:{
        date:date(env.now+(fault.shift||0)),"content-type":fault.type||"application/json",
        age:String((renewed?fault.secondAge:fault.age)??0)
      }});
      queueMicrotask(()=>cb(res));
      return req;
    }
  };
  const deps=id=>{
    if(id==="node:https")return transport;
    if(id==="./weekly-form.json" || id==="./month-plan.json")return {};
    if(id==="./month-calendar.cjs")return require(id);
    assert.equal(id,"./draft-feed.cjs");
    return {fetchDraft:async()=>{
      env.draftCalls++;
      if(!env.draft) throw new Error(secret);
      return env.draft;
    }};
  };
  class Clock extends Date {static now(){return env.now;}}
  const api={exports:{}};
  new Function("require","module","Date",source)(deps,api,Clock);
  const handler=api.exports.createWeekly(live,state);
  env.request=async (overrides={})=>{
    let status=0,body=null,headers={};
    await handler({url:"/fpl/weekly.json",method:"GET",headers:{"x-fpl-preview":"weekly","sec-fetch-site":"same-origin"},...overrides},{
      setHeader(k,v){headers[k.toLowerCase()]=v;},writeHead(s){status=s;},end(raw){if(raw)body=JSON.parse(raw);}
    });
    assert.equal(headers["cache-control"],"private, no-store");
    assert.equal(headers["cross-origin-resource-policy"],"same-origin");
    return {status,body};
  };
  return env;
}
test("Fixed route, GET and same-origin header are required before any network reads",async()=>{
  const s=scenario();
  for(const [overrides,status] of [[{method:"POST"},405],[{method:"HEAD"},405],[{url:"/fpl/weekly.json?id=2"},404],
    [{headers:{}},403],[{headers:{"x-fpl-preview":"weekly","sec-fetch-site":"cross-site"}},403]]) {
    assert.deepEqual(await s.request(overrides),{status,body:null});
  }
  assert.equal(s.reads.length+s.draftCalls,0);
});
test("Verified benchmarks, independent of in-play scores, prices, FT, identities and deadlines",async()=>{
  const s=scenario();
  const initial=JSON.stringify([s.live,s.state]);
  const [one,two]=await Promise.all([s.request(),s.request()]);
  assert.deepEqual(one,two);
  assert.equal(one.status,200);
  const v=one.body;
  assert.deepEqual(v.scores,[{gw:1,high:100,average:40,mine:40},{gw:2,high:101,average:41,mine:50},{gw:3,high:102,average:42,mine:56}]);
  assert.equal(v.gw,5);
  assert.equal(v.deadline,s.live.events[4].deadline_time);
  assert.equal(v.fixturesVerified,true);
  assert.deepEqual(v.flagged,[4,8]);
  assert.equal(v.prices[16],54);
  assert.equal(v.classic.sell[16],52);
  assert.equal(v.classic.sell[1],50);
  assert.equal(v.classic.sell[15],undefined);
  assert.equal(v.classic.free,1);
  assert.equal(v.classic.wildcard,true);
  assert.equal(v.classic.wildcardEnd,19);
  assert.equal(v.classic.bank,12);
  assert.deepEqual(v.classic.owned,s.feeds[picks].picks.map(p=>p.element));
  assert.deepEqual(v.draft.owned,s.state.squad.map(p=>p.id));
  assert.doesNotMatch(JSON.stringify(v),/DO_NOT_PROJECT|element_in_cost|manager|leagueEntryId|summary_event_points/);
  assert.equal(initial,JSON.stringify([s.live,s.state]));
  assert.equal(s.reads.length,7);
  assert(s.reads.some(r=>r.url===origin+minutes+"?format=json"));
  assert.equal(s.draftCalls,1);
  for(const {url,opts} of s.reads) {
    assert(url.startsWith(origin));
    assert.equal(opts.method??"GET","GET");
    assert.deepEqual(opts.headers,{Accept:"application/json","Cache-Control":"no-cache"});
    assert(opts.signal instanceof AbortSignal);
  }
});
function waiverScenario() {
  const s=scenario(), d=s.draft;
  d.events[4].waivers_time=date(start+2*minute);
  d.league={transaction_mode:"waivers"};
  Object.assign(d.game,{marketIdle:true,waivers_processed:false});
  const rival=team+1;
  d.entries=[{leagueEntryId:team,waiverPick:2},{leagueEntryId:rival,waiverPick:1}];
  d.rosters[rival]=Array.from({length:15},(_,i)=>201+i);
  d.ownership=d.entries.flatMap(({leagueEntryId:owner})=>d.rosters[owner].map(code=>({code,owner,status:"o",owned:true})));
  d.ownership.push({code:116,status:"a",owner:null,owned:false});
  d.freeAgents=[116];
  d.eligibleAgents=[116];
  return s;
}
test("Waivers use stable Classic IDs, show priority and expire at the exact waiver cutoff",async()=>{
  const s=waiverScenario(), {body}=await s.request();
  assert.deepEqual(body.draft.waivers,[16]);
  assert.equal(body.draft.waiverPick,2);
  assert.equal(body.draft.available,undefined);
  assert.equal(body.draft.waiverDeadline,s.draft.events[4].waivers_time);
  assert.equal(Date.parse(body.expires),start+2*minute);
  s.now+=2*minute;
  const atCut=(await s.request()).body;
  assert.equal(s.draftCalls,2);
  assert.equal(atCut.draft.waivers,undefined);
  assert.equal(atCut.draft.available,undefined);
  assert.equal(atCut.draft.owned.length,15);
});
test("Draft ownership and claim eligibility remain independent",async()=>{
  const s=waiverScenario();
  s.draft.eligibleAgents=[];
  assert.deepEqual((await s.request()).body.draft.waivers,[]);
  assert.deepEqual(s.draft.freeAgents,[116]);
  const invalid=waiverScenario();
  invalid.draft.eligibleAgents.push(101);
  assert.equal((await invalid.request()).body.draft.waivers,undefined);
});
test("Free agency requires a new sample after the cutoff and completed processing",async()=>{
  for(const bad of [null,s=>s.draft.game.marketIdle=false,s=>s.draft.game.waivers_processed=false,
    s=>s.draft.fetched_at=date(s.now-2*minute),s=>s.draft.league.transaction_mode="waivers"]) {
    const s=waiverScenario();
    s.now+=3*minute;
    s.draft.fetched_at=date(s.now);
    s.draft.game.waivers_processed=true;
    s.draft.league.transaction_mode="free-agency";
    if(bad) bad(s);
    const {draft}=(await s.request()).body;
    assert.deepEqual(draft.available,bad ? undefined : [16]);
    assert.equal(draft.waivers,undefined);
    assert.equal(draft.waiverPick,undefined);
  }
});
test("Missing, locked, duplicate or disputed Draft rights leave only the verified roster",async()=>{
  for(const bad of [s=>s.draft.ownership=null,s=>s.draft.entries[0].waiverPick=1,
    s=>s.draft.events[4].waivers_time=null,s=>s.draft.game.marketIdle=false,
    s=>s.draft.game.waivers_processed=true,s=>s.draft.league.transaction_mode="unknown",
    s=>s.draft.freeAgents.push(116),s=>s.draft.freeAgents.push(101),
    s=>s.draft.freeAgents.push(201),s=>s.draft.freeAgents.push(999),
    s=>s.draft.ownership.at(-1).status="l",s=>s.draft.ownership.at(-1).owner=team,
    s=>s.draft.ownership.at(-1).owned=true,s=>s.draft.rosters[team+1][0]=101,
    s=>s.draft.ownership.push({...s.draft.ownership.at(-1)})]) {
    const s=waiverScenario();
    bad(s);
    const {draft,classic}=(await s.request()).body;
    assert.equal(draft.waivers,undefined);
    assert.equal(draft.available,undefined);
    assert.equal(draft.owned.length,15);
    assert.equal(classic.owned.length,15);
  }
  const s=waiverScenario();
  s.feeds[boot].elements.at(-1).status="i";
  assert.deepEqual((await s.request()).body.draft.waivers,[]);
});
function settledScenario() {
  const s=waiverScenario();
  const elements=s.feeds[boot].elements;
  while(elements.length<24) {
    const i=elements.length+1;
    const r={...elements[0],id:i,code:i+100};
    elements.push(r);
    s.live.elements.push({...r});
  }
  for(const list of [s.live.elements,elements]) list.forEach((p,i)=>{p.team=i<12?1:2;});
  s.live.fixtures.push({id:399,event:4,team_h:1,team_a:2});
  Object.assign(s.feeds[boot].events[3],{finished:true,data_checked:true});
  s.feeds[minutes]={elements:elements.map(({id})=>{
    const starts=Number(id%12!==0), yellow=Number(id===1), minutes=starts?90:0;
    return {id,stats:{starts,minutes,yellow_cards:yellow,unrelated:secret},explain:[{fixture:399,stats:[
      {identifier:"minutes",value:minutes},{identifier:"yellow_cards",value:yellow}]}]};
  })};
  return s;
}
test("Recent minutes require checked fixture evidence for the exact completed event",async()=>{
  const s=settledScenario();
  s.faults[minutes]={age:70};
  const {body}=await s.request();
  assert.equal(body.lastMatch.gw,4);
  assert.equal(Object.keys(body.lastMatch.byId).length,24);
  assert.deepEqual(body.lastMatch.byId[1],{starts:1,minutes:90,yellow:1});
  assert.deepEqual(body.lastMatch.byId[12],{starts:0,minutes:0,yellow:0});
  assert.equal(Date.parse(body.asOf),start-70000);
  assert(!JSON.stringify(body.lastMatch).includes(secret));
});
test("Incomplete or contradictory match data never removes the Classic or Draft plans",async()=>{
  for(const bad of [s=>s.feeds[boot].events[3].finished=false,s=>s.feeds[boot].events[3].data_checked=false,
    s=>s.faults[minutes]={error:true},s=>s.faults[minutes]={age:300,secondAge:300},
    s=>s.feeds[minutes].elements.pop(),s=>s.feeds[minutes].elements.at(-1).id=1,
    s=>s.feeds[minutes].elements[0].stats.starts=0,s=>s.feeds[minutes].elements[0].stats.minutes=89,
    s=>s.feeds[minutes].elements[0].stats.yellow_cards=0,s=>s.feeds[minutes].elements[0].explain[0].fixture=400,
    s=>s.live.fixtures.at(-1).team_h=3]) {
    const s=settledScenario();
    bad(s);
    const {body}=await s.request();
    assert.equal(body.lastMatch,undefined);
    assert.equal(body.classic.owned.length,15);
    assert.deepEqual(body.draft.waivers,[16]);
  }
});
test("Missing Classic sources, ownership or price identity never create an assumed budget",async()=>{
  for(const mutate of [
    s=>s.feeds[base].id++,s=>s.feeds[base].last_deadline_value++,s=>s.feeds[log][0].entry++,
    s=>s.feeds[log][0].element_out_cost++,s=>s.feeds[log].pop(),s=>s.feeds[log][0].time=date(start),
    s=>s.feeds[history].current[3].bank++,s=>s.feeds[picks].picks[0].element=3,
    s=>s.feeds[boot].elements.at(-1).code++,s=>s.feeds[boot].elements.at(-1).now_cost++,
    s=>s.state.squad[0].purchase=null,s=>s.faults[log]={error:true},
    s=>s.faults[history]={code:503},s=>s.faults[picks]={type:"text/html"}
  ]) {
    const s=scenario();mutate(s);
    const {body}=await s.request();
    assert.equal(body.classic,null);
    assert.equal(body.draft.owned.length,15);
    assert.equal(body.prices[1],51);
    assert.deepEqual(body.scores.map(q=>q.high),[100,101,102]);
  }
});
test("A missing or stale Draft roster and fixture changes remain isolated from Classic",async()=>{
  for(const mutate of [s=>s.draft=null,s=>s.draft.game.current_event--,s=>s.draft.fetched_at=date(start-600000),
    s=>s.draft.rosters[team].pop(),s=>s.draft.events[4].deadline_time=date(start)]) {
    const s=scenario();mutate(s);
    const {body}=await s.request();
    assert.equal(body.draft,null);
    assert.equal(body.classic.owned.length,15);
  }
  for(const mutate of [s=>s.feeds[fixtures].pop(),s=>s.feeds[fixtures][0].team_h++,s=>s.feeds[fixtures][0].started=true,
    s=>s.feeds[fixtures][0].kickoff_time=date(start),s=>s.faults[fixtures]={code:503}]) {
    const s=scenario();mutate(s);
    assert.equal((await s.request()).body.fixturesVerified,false);
  }
});
test("Unknown free transfers or wildcard availability are withheld, and prior use is respected",async()=>{
  const s=scenario();
  s.state.ft++;
  s.feeds[boot].chips=[];
  const {classic}= (await s.request()).body;
  assert.equal(classic.free,null);
  assert.equal(classic.wildcard,null);
  assert.equal(classic.wildcardEnd,null);
  const used=scenario();
  used.feeds[history].chips.push({event:4,name:"wildcard"});
  used.feeds[picks].active_chip="wildcard";
  const before=(await used.request()).body.classic;
  assert.equal(before.wildcard,false);
  assert.equal(before.free,1);
});
test("Averages and top scores require completed, checked weeks. Unreconciled personal results are omitted",async()=>{
  const s=scenario();
  s.feeds[boot].events[0].data_checked=false;
  s.feeds[boot].events[1].highest_score=0;
  s.feeds[history].current[2].points++;
  assert.deepEqual((await s.request()).body.scores,[{gw:3,high:102,average:42,mine:null}]);
});
test("Live window, owner and stale reads fail closed. Only expired valid responses get one retry",async()=>{
  for(const mutate of [
    s=>s.live.next_event=3,s=>s.state.entry++,s=>s.feeds[boot].events[0].deadline_time=date(start),
    s=>s.feeds[boot].events[3].is_current=false,s=>s.feeds[boot].events[0].is_next=true,
    s=>s.faults[boot]={age:-1},s=>s.faults[boot]={code:302},s=>s.faults[boot]={shift:61000},
    s=>s.faults[boot]={age:300,secondAge:300},s=>s.faults[boot]={partial:true}
  ]) {
    const s=scenario();mutate(s);
    assert.deepEqual(await s.request(),{status:204,body:null});
    assert.equal(s.reads.filter(r=>r.url.includes("&_=")).length,s.faults[boot]?.secondAge?1:0);
  }
  const renewed=scenario();
  renewed.faults[boot]={age:300,secondAge:5};
  const result=await renewed.request();
  assert.equal(result.status,200);
  assert.equal(Date.parse(result.body.expires),start+five-5000);
  assert.equal(renewed.reads.filter(r=>r.url.includes("&_=")).length,1);
});
test("Oldest source limits cache time, stale boards disappear and failed checks back off",async()=>{
  const s=scenario();
  s.draft.fetched_at=date(start-8*minute);
  const result=await s.request();
  assert.equal(Date.parse(result.body.expires),start+2*minute);
  s.now+=2*minute-1;
  await s.request();
  assert.equal(s.draftCalls,1);
  s.now++;s.faults[boot]={error:true};
  assert.equal((await s.request()).status,204);
  delete s.faults[boot];
  s.now+=minute-1;
  assert.equal((await s.request()).status,204);
  assert.equal(s.draftCalls,2);
  s.now++;
  assert.equal((await s.request()).status,200);
  s.now=Date.parse(s.live.events[4].deadline_time)-60000;
  assert.equal(Date.parse((await s.request()).body.expires),s.now+60000);
  s.now+=60000;
  assert.equal((await s.request()).status,204);
});

test("A refreshed snapshot before the next lock already incorporates this week’s transfers",async()=>{
  const s=scenario();
  Object.assign(s.live,{current_event:4,next_event:5,fetched_at:date(start-300000)});
  s.live.picks[4]=s.feeds[picks];
  s.live.entry.last_deadline_bank=12;
  Object.assign(s.state,{confirmed_gw:4,bank:12});
  s.state.squad[14]={id:16,purchase:51};
  const {body}=await s.request();
  assert.equal(body.gw,5);
  assert.equal(body.classic.bank,12);
  assert.equal(body.classic.sell[16],52);
  assert.equal(body.classic.free,1);
  assert.equal(body.draft.owned.length,15);
});
