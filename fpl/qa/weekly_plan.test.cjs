"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {weeklyOutlook, weeklyBenchmarks, weeklyWindow, weeklySampleValid, weeklyPlans, buildCtx} = require("../src/engine.js");
const MC = require("../data/mc_data.json");
const E = require("../src/mc_engine.js").create(MC);
const live = require("../data/live.json");
const state = require("../state/kwezi.json");
const mc = {MC,E}, first = MC.gw.next;
const lock = Date.parse(MC.gw.events.find(g=>g.id===first).dl);
const now = lock - 3600000, ctx = buildCtx(live,state,now);
const stamp = ms => new Date(ms).toISOString();
const windowInfo = weeklyWindow(mc,now);
const table = [
  {gw:1,high:110,mine:71},{gw:2,high:147,mine:56},
  {gw:3,high:140,mine:77},{gw:4,high:888,mine:800}
];
const packet = () => ({...windowInfo,checked:stamp(now),expires:stamp(now+300000),flagged:[],
  prices:{},scores:table,fixturesVerified:true});

test("never plan past model coverage and refresh once a deadline passes",()=>{
  assert.equal(weeklyWindow(mc,now).gw,first);
  if(first < 38){
    const next=weeklyWindow(mc,lock);
    assert.equal(next.gw,first+1);
    assert.equal(weeklyWindow(mc,Date.parse(next.deadline)),null);
  }else assert.equal(weeklyWindow(mc,lock),null);
  assert.equal(weeklyWindow(null,now),null);
  assert.equal(weeklyWindow(mc,NaN),null);
});

test("only the applicable published week can supply fresh conditions",()=>{
  const good=packet();
  assert.equal(weeklySampleValid(good,windowInfo,now),true);
  for(const changes of [{gw:0},{expires:stamp(now)},{expires:stamp(lock+1)},
    {deadline:stamp(lock+1)},{checked:stamp(now+61000)},{scores:null},{flagged:null}])
    assert.equal(weeklySampleValid({...good,...changes},windowInfo,now),false);
  assert.match(weeklyPlans(mc,ctx,{...good,fixturesVerified:false},false,now).reason,/Fixture changes/);
  assert.match(weeklyPlans(mc,ctx,good,true,now).reason,/could not be verified/);
  assert.equal(weeklyPlans(mc,ctx,good,false,now).routes.length,0);
});

test("record chase uses completed weeks and keeps league and personal highs separate",()=>{
  const c=weeklyBenchmarks(mc,packet(),false,4);
  assert.deepEqual(c,{best:{gw:2,pts:147},mine:{gw:3,pts:77},count:3,target:148});
  const d=weeklyBenchmarks({MC:{draft:{me:"mine",matches:[
    {gw:1,a:"mine",b:"rival",ap:47,bp:59,fin:true},
    {gw:1,a:"other",b:"last",ap:80,bp:41,fin:true},
    {gw:2,a:"rival",b:"mine",ap:38,bp:57,fin:true},
    {gw:3,a:"mine",b:"rival",ap:999,bp:900,fin:false}
  ]}}},packet(),true,4);
  assert.deepEqual(d,{best:{gw:1,pts:80},mine:{gw:2,pts:57},count:2,target:81});
  assert.equal(weeklyBenchmarks(mc,{scores:[]},false,4).target,null);
});

test("unverified squads never unlock purchases, chips or transfer hits",()=>{
  for(const draft of [false,true]){
    const saved=weeklyPlans(mc,ctx,null,draft,now,false);
    assert.ok(saved.routes.length);
    for(const route of saved.routes) {
      assert.equal(route.key,"hold");
      for(const c of route.candidates) {
        assert.equal(c.moves+c.hit,0);
        assert.equal(c.captain===null,draft);
        const total=c.xi.reduce((n,id)=>n+E.ep(E.P[id],saved.gw),0);
        const bonus=draft?0:E.ep(E.P[c.captain],saved.gw);
        assert(Math.abs(c.net-total-bonus)<1e-7);
      }
    }
  }
});

test("live prices, Wildcard status, fixture or budget failures cannot turn into free moves",()=>{
  const base=E.classicSquad(),owned=base.squad.map(p=>p.id);
  const prices=Object.fromEntries(MC.players.map(p=>[p.id,Math.round(p.pr*10)]));
  const sell=Object.fromEntries(base.squad.map(p=>[p.id,Math.round(p.sell*10)]));
  const classic={owned,sell,bank:Math.round(base.bank*10),free:1,wildcard:false};
  const source={...packet(),prices,classic};
  const plans=weeklyPlans(mc,ctx,source,false,now,false);
  assert.ok(plans.routes.length);
  let last=Infinity;
  for(const route of plans.routes) {
    assert.notEqual(route.key,"wc");
    assert.ok(route.candidates[0].net<=last);
    last=route.candidates[0].net;
    for(const c of route.candidates){
      assert(c.cost<=plans.budget);
      assert.equal(c.hit,4*Math.max(0,c.moves-1));
      assert.ok(c.xi.includes(c.captain));
    }
  }
  assert.deepEqual(weeklyPlans(mc,ctx,{...source,classic:{...classic,free:null}},false,now,false).routes.map(r=>r.key),["hold"]);
  const until=MC.classic.chipWindows.find(w=>w.name==="wildcard" && w.from<=plans.gw && w.to>=plans.gw)?.to;
  const locked=weeklyPlans(mc,ctx,{...source,classic:{...classic,wildcard:true,wildcardEnd:until}},false,now,true);
  assert(!locked.routes.some(r=>r.key==="wc"));
  const conflict=weeklyPlans(mc,ctx,{...source,classic:{...classic,wildcard:true,wildcardEnd:0}},false,now,false);
  assert(!conflict.routes.some(r=>r.key==="wc"));
  for(const patch of [{bank:-1},{sell:{}},{owned:owned.slice(1)}])
    assert.equal(weeklyPlans(mc,ctx,{...source,classic:{...classic,...patch}},false,now,false).routes.length,0);
});

test("a one-week lead can reverse after the deadline without charging hits twice",()=>{
  const P=Array.from({length:16},(_,id)=>({id,p:id<2?1:id<7?2:id<12?3:4}));
  const engine={P,ep:p=>p.p===2?10:4,
    bestXI:team=>({xi:team.slice(0,11),tot:team.includes(P[15])?40:42})};
  const baseline={xi:[0,2,3,4,7,8,9,10,12,13,14],bench:[11,5,6,1],net:60,hit:0};
  const chosen={...baseline,xi:baseline.xi.slice(0,10).concat(15),net:61,hit:4};
  assert.deepEqual(weeklyOutlook(engine,19,chosen,baseline),{end:23,changes:[1,-2,-2,-2,-2],gain:-7});
  assert.deepEqual(weeklyOutlook(engine,37,chosen,baseline),{end:38,changes:[1,-2],gain:-1});
  assert.equal(weeklyOutlook(engine,38,chosen,baseline),null);
  assert.equal(weeklyOutlook(engine,20,{...chosen,bench:[]},baseline),null);
  assert.equal(weeklyOutlook({...engine,bestXI:()=>null},20,chosen,baseline),null);
});
