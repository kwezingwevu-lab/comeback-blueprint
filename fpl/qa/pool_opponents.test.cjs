"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../src/engine.js");
const plan = engine.poolOpponentPlans;
const from = engine.SURVIVOR.from, me=73451, red=me+1, green=me+2, blue=me+3;
const now=Date.UTC(2032,8,1);
const sample=()=>({
  current_event:from+2,entry:{id:me},
  events:[0,1,2,3].map(i=>({id:from+i,finished:i<2,deadline_time:new Date(now+(i-2)*3600000).toISOString()})),
  survivor:{id:engine.SURVIVOR.id,members:[
    {entry:me,gws:[[from,55,0],[from+1,62,0],[from+2,0,0]]},
    {entry:red,gws:[[from,54,4],[from+1,60,0],[from+2,100,0]]},
    {entry:green,gws:[[from,53,0],[from+1,61,4],[from+2,5,0]]},
    {entry:blue,gws:[[from,52,0],[from+1,58,0],[from+2,65,0]]}
  ]},
  leagues:[{standings:[{entry:red,entry_name:"Red"},{entry:blue,entry_name:"Old Blue"},{entry:me+4,entry_name:"Outsider"}]}],
  picks:{[from+1]:{picks:Array.from({length:15},(_,i)=>({element:i+1}))}},
  rivals:{[blue]:{event:from+1,picks:Array.from({length:15},(_,i)=>({element:i+2}))}}
});
const extra={gw:from+3,now,leagues:[{standings:[{entry:blue,entry_name:"Blue"}]}]};
const view=(s=sample())=>plan(s,extra,new Map([[1,{name:"Starter",fit:true,ev:2}]])).groups[0];
const row=(g,id)=>g.rows.find(x=>x.key===String(id));
test("the pool alone sets membership and only finished rounds count",()=>{
  const s=sample(), original=structuredClone(s), group=view(s);
  assert.deepEqual(s,original);
  assert.equal(group.rows.length,3);
  assert.match(group.about,/2 of 4 remain.*still in.*assumed/);
  assert.equal(row(group,blue).label,"Blue");
  assert.equal(row(group,red).tag,"Out GW"+from);
  assert.equal(row(group,green).tag,"Out GW"+(from+1));
  assert.match(row(group,green).label,/^Pool team /);
  assert.equal(row(group,blue).tag,"Still in");
  assert.match(row(group,blue).summary,/58 pts net/);
  assert.match(row(group,blue).actions.join(" "),/Starter.*59 gross.*63/);
  assert.doesNotMatch(JSON.stringify(group.rows.map(({label,summary,facts,actions})=>[label,summary,facts,actions])),/7345|Outsider|Old Blue/);
});
test("tied lows go out under the assumption and an all-level round keeps everyone",()=>{
  const s=sample(), [,r,g,b]=s.survivor.members;
  g.gws[0][1]=50;
  b.gws[1][1]=62;
  const v=view(s);
  assert.equal(row(v,r.entry).tag,row(v,g.entry).tag);
  assert.match(row(v,r.entry).facts.flat().join(" "),/2 tied/);
  assert.match(row(v,blue).facts.flat().join(" "),/everyone tied/);
  assert.equal(row(v,blue).tag,"Still in");
});
test("no survivor advice after the owner's exit or a prior temporary lineup",()=>{
  const s=sample();
  s.survivor.members[0].gws[0][1]=42;
  const v=view(s);
  assert.match(v.about,/You went out/);
  assert.doesNotMatch(v.rows.flatMap(r=>r.actions).join(" "),/Starter|four-point hit/);
  const a=sample();a.rivals[blue].active_chip="freehit";
  assert.doesNotMatch(row(view(a),blue).actions.join(" "),/Starter/);
});
test("unknown score, ambiguous event or malformed transfer cost blocks later exits",()=>{
  for (const change of [a=>a.gws.shift(),a=>a.gws.push(a.gws[0]),a=>a.gws[0][2]=-4,a=>a.gws[0][2]=1,a=>a.gws[0][1]=null]) {
    const s=sample();change(s.survivor.members[1]);const v=view(s);
    assert.match(v.about,/incomplete/);
    assert(v.rows.every(r=>r.tag==="Pending"));
  }
});
test("unverified pool, repeated entries or missing owner give no plans",()=>{
  for (const change of [s=>s.survivor.id++,s=>s.survivor.members.shift(),s=>s.survivor.members.push(s.survivor.members[2])]) {
    const s=sample(); change(s);assert.deepEqual(plan(s,extra),{groups:[]});
  }
  assert.deepEqual(plan(null),{groups:[]});
});
