"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {weeklyCandidates,weeklyClaims,weeklyRebuild,weeklyArmbands,weeklyMonth,weeklyModel}=require("../src/engine.js");
const roles=[1,1,2,2,2,2,2,3,3,3,3,3,4,4,4];
function fixture(){
  const players=roles.map((p,i)=>({id:i+1,p,t:"c"+(i%8),pStart:.9,fit:true,buy:true,sell:true,recent:3,
    captain:p>=3,cost:50,ev:i<2?3:p===2?4:p===3?5:6}));
  const ids=players.map(p=>p.id);
  return {players,ids,pool:new Map(players.map(p=>[p.id,p])),budget:750};
}
test("proposed squads must still satisfy this live budget, club limits, locks, availability and form",()=>{
  const {ids,players,pool,budget}=fixture(),owned=ids.slice();
  owned[0]=99;
  pool.set(99,{...players[0],id:99});
  const valid=(pick=ids,cash=budget,keep=[])=>weeklyRebuild(pick,pool,{budget:cash,owned},keep);
  assert.equal(valid()[0].moves,1);
  assert.equal(valid()[0].hit,0);
  assert.deepEqual(valid(ids,budget-1),[]);
  assert.deepEqual(valid(ids,budget,[99]),[]);
  assert.deepEqual(valid([ids[1],...ids.slice(1)]),[]);
  pool.get(99).sell=false;
  assert.deepEqual(valid(),[]);
  pool.get(99).sell=true;
  for(const change of [{fit:false},{pStart:.49},{buy:false},{p:3}]){
    pool.set(1,{...players[0],...change});
    assert.deepEqual(valid(),[]);
  }
  pool.set(1,players[0]);
  players.slice(0,4).forEach(p=>{p.t="same";});
  assert.deepEqual(valid(),[]);
});
test("waiver backups cannot consume a later primary or duplicate a drop, and the clock closes advice",()=>{
  const {ids,players}=fixture();
  const baseline=weeklyCandidates(players,{owned:ids,draft:true})[0];
  const newer=[10,9,8,7,6,5].map((ev,i)=>({...players[8],id:100+i,ev}));
  const all=players.concat(newer), waivers=newer.map(p=>p.id);
  const time=Date.UTC(2033,0,1);
  const info={waivers,waiverPick:3,waiverDeadline:new Date(time+1).toISOString(),deadline:new Date(time+1000).toISOString()};
  const go=(market,at=time)=>weeklyClaims(market,all,ids,baseline,at);
  const plan=go(info);
  assert.deepEqual(plan.claims.map(c=>c.in),waivers.slice(0,3));
  assert.equal(new Set(plan.claims.map(c=>c.out)).size,3);
  assert.equal(new Set(plan.claims.flatMap(c=>[c.in,c.backup])).size,6);
  assert.equal(plan.net,baseline.net+plan.claims.reduce((s,c)=>s+c.gain,0));
  assert.equal(plan.xi.length,11);
  assert(plan.claims.every(c=>plan.xi.includes(c.in)));
  assert.equal(go(info,time+1),null);
  assert.equal(go({...info,available:waivers}),null);
  assert.equal(go({...info,waivers:waivers.concat(ids[0])}),null);
  assert.equal(go({...info,waivers:waivers.concat(waivers[0])}),null);
  const open={available:waivers,deadline:info.deadline};
  assert.equal(go(open).queued,false);
  assert.equal(go(open,time+1000),null);
  newer[0].fit=false;
  newer[1].recent=0;
  assert.equal(go(open).claims[0].in,newer[2].id);
});
test("month uses a single squad, pays transfer costs once and selects a fresh attacking captain",()=>{
  const {players,ids,budget}=fixture();
  const plan={...weeklyCandidates(players,{owned:ids,budget,holdOnly:true})[0],net:55,hit:4};
  const engine={P:Object.fromEntries(players.map(p=>[p.id,p])),bestXI:s=>({tot:40,xi:s}),ep:(p,g)=>p.p<3?20:p.id===g?10:6};
  const horizon=weeklyMonth(engine,9,11,plan);
  assert.equal(horizon.total,155);
  assert.deepEqual(horizon.weeks.slice(1).map(w=>w.captain),[10,11]);
  assert.equal(weeklyMonth(engine,9,8,plan),null);
  assert.equal(weeklyMonth(engine,36,39,plan),null);
});
test("armband probabilities use singles, the correct tails and complete samples",()=>{
  const {players,ids,budget}=fixture(),plan=weeklyCandidates(players,{owned:ids,budget,holdOnly:true})[0];
  const E={P:Object.fromEntries(players.map(p=>[p.id,p])),ep:p=>p.ev,simulate:(gw,sides,n)=>{
    assert(sides.every(s=>s.xi.length===1 && !s.captain));
    return sides.map(()=>Float64Array.from({length:n},(_,i)=>i%4===0?15:i%2===0?10:9));
  }};
  const results=weeklyArmbands(E,9,plan,ids);
  assert.equal(results.length,3);
  assert.equal(results[0].id,plan.captain);
  assert.equal(results[0].ten,.5);
  assert.equal(results[0].fifteen,.25);
  assert.deepEqual(weeklyArmbands({...E,simulate:()=>[[NaN]]},9,plan,ids),[]);
});
test("a settled form update cannot alter the original ledger or cross a mismatched round",()=>{
  const base={MC:{asOf:"2030-12-26T10:00:00Z",players:[{id:1,h:{1:[60]}}],model:{},
    gw:{next:2,phases:[{start:3,stop:5}],withData:[1]}}};
  const form={base:base.MC.asOf,asOf:"2030-12-30T10:00:00Z",gw:3,deadline:"2031-01-01T10:00:00Z",through:5,
    players:[{id:1,last:[60,0,0,0,0,1]}]};
  const input={attack:form,gw:3,deadline:form.deadline,checked:"2030-12-31T09:00:00Z",fixturesVerified:true,
    lastMatch:{gw:2,byId:{1:{starts:1,minutes:60}}}};
  const before=JSON.stringify(base);
  const applied=weeklyModel(base,input,m=>m);
  assert.equal(applied.MC.players[0].h[2][0],60);
  assert.equal(applied.MC.gw.next,3);
  assert.equal(JSON.stringify(base),before);
  for (const patch of [{gw:4},{deadline:""},{fixturesVerified:false},{lastMatch:{gw:2,byId:{1:{minutes:59,starts:1}}}},
      {attack:{...form,base:"wrong"}},{attack:{...form,players:form.players.concat(form.players)}}])
    assert.equal(weeklyModel(base,{...input,...patch},m=>m),base);
});
