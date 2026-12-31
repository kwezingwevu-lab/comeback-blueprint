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
  assert.equal(s.reads.length,6);
  assert.equal(s.draftCalls,1);
  for(const {url,opts} of s.reads) {
    assert(url.startsWith(origin));
    assert.equal(opts.method??"GET","GET");
    assert.deepEqual(opts.headers,{Accept:"application/json","Cache-Control":"no-cache"});
    assert(opts.signal instanceof AbortSignal);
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
