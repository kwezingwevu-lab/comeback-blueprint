"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const risk = require("../src/engine.js").weeklyRisk;

function fixture() {
  const players = [1,2,2,2,2,3,3,3,3,4,4,2,3,4,1,3,3,3,3,3,3].map((p,i) =>
    ({id:i+1, p, st:"a", cop:null, ev:i===5 ? 8 : i===6 ? 7 : 5}));
  players[8].cop = 75;
  players[10].st = "d";
  const plan = {xi:[1,2,3,4,5,6,7,8,9,10,11],bench:[12,13,14,15],
    captain:6, vice:7, hit:4, moves:2, cost:850, net:54};
  const calls = [];
  const engine = score => ({
    ep:p => p.ev,
    simulate:(gw,sides,n,seed) => {
      calls.push({gw,sides,n,seed});
      return sides.map(side => Float64Array.from({length:n}, (_,i) => score(side,i,n)));
    }
  });
  return {players,plan,calls,engine};
}

test("Classic finalists use fresh shared draws, legal armbands, ordered subs and transfer deductions exactly once",()=>{
  const {players,plan,calls,engine} = fixture();
  const before=JSON.stringify({players,plan});
  const hold={...plan,moves:0,hit:0,net:50,xi:plan.xi.map(i=>i===8?16:i)};
  const E=engine((side,i)=>side.xi.some(p=>p.id===16) ? 42 : side.captain.id===7 ? (i%4 ? 30 : 88) : 55);
  const result=risk(E,players,22,[plan,hold],{draft:false,target:84,captains:new Set([6,7,9,11])});
  assert.equal(calls.length,2);
  assert.notEqual(calls[0].seed,calls[1].seed);
  assert.deepEqual(calls.map(c=>[c.gw,c.n,c.sides.length]),[[22,1024,4],[22,4096,3]]);
  for (const call of calls) for (const side of call.sides) {
    assert.ok([6,7].includes(side.captain.id));
    assert.deepEqual(side.bench.map(p=>p.id),[12,13,14]);
    assert.equal(side.benchGk.id,15);
    assert.equal(side.tc,false);
    assert.notEqual(side.captain.id,side.vice.id);
  }
  assert.equal(result.count,4);
  assert.equal(result.primary.candidate,plan);
  assert.equal(result.primary.p10,51);
  assert.equal(result.primary.p99,51);
  assert.equal(result.primary.hits,0);
  assert.equal(result.upside.candidate.captain,7);
  assert.equal(result.upside.candidate.vice,6);
  assert.equal(result.upside.candidate.net,53);
  assert.equal(result.upside.p50,26);
  assert.equal(result.upside.p90,84);
  assert.equal(result.upside.hits,1024);
  assert.equal(result.upside.above,0.25);
  assert.equal(result.upside.n,4096);
  assert.equal(result.hold.candidate,hold);
  assert.equal(JSON.stringify({players,plan}),before);
});

test("Draft has neither armband nor hits, and uses only players from the provided sides",()=>{
  const {players,plan,calls,engine}=fixture();
  const first={...plan, moves:0, hit:0, captain:null, vice:null};
  const other={...first,xi:first.xi.map(i=>i===8?13:i),bench:[12,8,14,15],net:52};
  const r=risk(engine(side=>side.xi.some(p=>p.id===13)?80:65),players,7,[first,other],{draft:true,target:null});
  assert.equal(r.primary.candidate,first);
  assert.equal(r.upside.candidate,other);
  assert.equal(r.primary.above,null);
  assert.equal(r.primary.hits,null);
  assert.equal(r.count,2);
  assert.ok(calls.every(c=>c.sides.every(s=>s.captain===null && s.vice===null)));
  for(const invalid of [{captain:6},{vice:7},{moves:1,hit:4}])
    assert.equal(risk(engine(()=>10),players,7,[{...first,...invalid}],{draft:true}),null);
});

test("The screened challenger is withheld if the independent sample does not confirm its advantage",()=>{
  const {players,plan,engine}=fixture();
  const E=engine((side,i,n)=>side.captain.id!==6 ? n===1024?101:34 : 52);
  const result=risk(E,players,17,[plan],{draft:false,target:100});
  assert.equal(result.primary,result.upside);
  assert.equal(result.hold,null);
  assert.equal(result.count,3);
  assert.equal(result.primary.p90,48);
  assert.equal(result.primary.above,0);
});

test("The best hold is retained past the shortlist cutoff, including a no-target run",()=>{
  const {players,plan,engine,calls}=fixture();
  const moves=[8,16,17,18,19,20,21].map((id,i)=>({...plan,xi:plan.xi.map(j=>j===8?id:j),net:plan.net-i}));
  moves[6].moves=0; moves[6].hit=0;
  const r=risk(engine(()=>50),players,38,moves,{draft:false,captains:[6]});
  assert.equal(r.count,6);
  assert.equal(calls[0].sides.length,6);
  assert.equal(r.hold.candidate,moves[6]);
  assert.equal(r.primary.above,null);
  assert.equal(r.hold.hits,null);
});

test("Malformed inputs, invalid goals, invalid armbands, illegal formations and failed simulation are not forecasts",()=>{
  const {players,plan,engine}=fixture();
  const E=engine(()=>60);
  const run=(item=plan,opts={draft:false},model=E)=>risk(model,players,22,[item],opts);
  assert.equal(risk(),null);
  for(const change of [{moves:-1},{hit:3},{net:NaN},{captain:2},{captain:9},{captain:11},{vice:6},
    {xi:plan.xi.slice(1)},{bench:[15,12,13,14]},{bench:[1,2,3,4]},{bench:[12,13,99,15]},
    {xi:plan.xi.map(i=>i===2||i===3?i+15:i)}]) assert.equal(run({...plan,...change}),null);
  assert.equal(run(plan,{draft:false,captains:[7]}),null);
  for(const target of [-1,0,13.8,NaN,"100"]) assert.equal(run(plan,{target,draft:false}),null);
  for(const model of [engine(()=>NaN), {simulate:()=>[]}, {simulate:()=>{throw new Error("offline");}}])
    assert.equal(run(plan,{draft:false},model),null);
});

test("Record-chasing comparison favours the 99th percentile over the 90th and counts distinct scenarios",()=>{
  const {players,plan,engine,calls}=fixture();
  const repeat={...plan,xi:plan.xi.slice().reverse()};
  const E=engine((s,i)=>s.captain.id===7 ? (i%50===0 ? 134 : 45) : 76);
  const r=risk(E,players,29,[plan,repeat],{draft:false,captains:[6,7]});
  assert.equal(r.count,2);
  assert.equal(calls[0].sides.length,2);
  assert.equal(r.upside.candidate.captain,7);
  assert.equal(r.upside.p99,130);
  assert.equal(r.upside.p90,41);
  assert.equal(r.primary.p90,72);
  assert.equal(r.primary.candidate,plan);
});
