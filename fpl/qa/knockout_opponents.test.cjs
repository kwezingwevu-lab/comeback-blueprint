#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const run = require("../src/engine.js").knockoutOpponentPlans;
const me=90001,near=90002,foe=90003;
const at=Date.parse("2027-01-01T00:00:00Z");
const iso=gw=>new Date(at+(gw-18)*86400000-3600000).toISOString();
const live={entry:{id:me}, events:[17,18,19,20].map(id=>({id,deadline_time:iso(id)}))};
const row=(entry,rank,total,entry_name)=>({entry,rank,total,entry_name,average:entry===null,player_name:'NEVER RENDER',
  points_for:100-rank,matches_played:17,matches_won:9,matches_drawn:1,matches_lost:7});
const match=(gw,opponent,status="pending",mine=null,theirs=null)=>({gw,opponent,status,mine,theirs,deadline:iso(gw),team:"Visitors",label:"H2H 1",average:opponent===null});
function setup() {
  return {gw:19, now:at, fixtures:{gw:18,tables:[{label:"H2H 1",name:"League",complete:true,knockoutRounds:3,
    standings:[row(near,1,30,"<b>Near</b>\u202e"),row(me,2,28,"Home"),row(foe,3,25,"Visitors"),row(null,4,24,"Average")]}],
    h2h:[match(17,foe,"draw",42,42),match(18,near),match(19,foe),match(20,null)],
    cups:[{...match(17,foe,"lost",50,50),label:"Overall Cup",round:"Round of 16"},{...match(18,near),label:"Club Cup"}],
    pendingCups:["Another league"]}};
}
const group=extra=>run(live,extra).h2h[0];
const strip=out=>JSON.stringify(out,(key,v)=>key==="key"?undefined:v);
test("No missing-data guesses or mutation, no manager details or identifiers in prose",()=>{
  assert.deepEqual(run({},{}),{h2h:[],cups:[],pendingCups:[]});
  const input=setup(),before=JSON.stringify(input),out=run(live,input,new Map());
  assert.equal(JSON.stringify(input),before);
  assert.doesNotMatch(strip(out),/90001|90002|90003|NEVER RENDER|<b>|\u202e/);
  assert.equal(out.h2h[0].rows[1].label,"Near");
  assert.deepEqual(out.pendingCups,["Another league"]);
});
test("The scheduled opponent appears first, ahead of the closest table rival",()=>{
  const info=group(setup()),[next,target,average]=info.rows;
  assert.equal(info.rows.length,3);
  assert.equal(next.key,String(foe));
  assert.equal(next.tag,"Next");assert.equal(target.tag,"Target");
  assert.match(target.summary,/2 pts ahead/);
  assert.match(target.actions[0],/win while they lose/);
  assert.match(next.actions[0],/five-point edge/);
  assert.match(info.about,/last 1 · D/);
  assert.match(strip(next.facts),/42–42 · draw/);
  assert.match(strip(next.facts),/9W · 1D · 7L/);
  assert.match(strip(next.facts),/3 rounds/);
  assert.match(strip(next.facts),/2027-01-02 01:00 SAST/);
  assert.equal(average.key,"average");assert.equal(average.tag,"Average");
  assert.match(strip(average.facts),/GW20/);
});
test("An average opponent has no linked fantasy manager and draws do not imply a tiebreak win",()=>{
  const x=setup();
  x.fixtures.h2h[2]=match(19,null);
  const [a]=group(x).rows;
  assert.equal(a.tag,"Next");assert.equal(a.key,"average");assert.match(a.actions[0],/gameweek average/);
  x.fixtures.h2h[2]=match(19,near);
  x.fixtures.tables[0].standings[0].total=28;
  assert.match(strip(group(x).rows[0].actions),/official order/);
  x.fixtures.tables[0].standings[0].total=31;
  assert.match(strip(group(x).rows[0].actions),/levels the league points/);
});
test("No tactical advice for closed, unknown, inconsistent or ambiguous fixture deadlines",()=>{
  for (const [now,deadline] of [[Date.parse(iso(19)),iso(19)],[at,"bad"],[at,iso(20)],[NaN,iso(19)]]) {
    const x=setup(); x.now=now; x.fixtures.h2h[2].deadline=deadline;
    assert(!group(x).rows.some(r=>r.tag==="Next"));
    assert.doesNotMatch(strip(group(x).rows),/five-point|win while/);
  }
  const x=setup();x.fixtures.h2h.push(match(19,near));
  assert(!group(x).rows.some(r=>r.tag==="Next"));
});
test("Missing owner, duplicate rows and partial coverage never invent a gap",()=>{
  const x=setup(), t=x.fixtures.tables[0];
  t.complete=false;t.standings.splice(1,1);t.standings.push(t.standings[0]);
  const g=group(x);
  assert.equal(g.rows.length,2);assert.match(g.about,/Partial/);
  assert.match(g.rows[0].summary,/Gap unknown/);
});
test("Separate cup rounds, tiebreak, pending draw, official bye, no score from malformed future rows",()=>{
  const x=setup();x.fixtures.cups.push({...match(19,90004),label:"Club Cup"},
    {...match(19,null,"bye"),label:"Third Cup"},{...match(19,foe,"won",99,10),label:"Future Cup"});
  const out=run(live,x),[overall,club,bye,future]=out.cups;
  assert.equal(overall.rows[0].tag,"Out");assert.match(strip(overall),/on a tiebreak/);
  assert.equal(club.rows[0].tag,"Next");assert.equal(club.rows[1].tag,"Pending");
  assert.equal(bye.rows[0].tag,"Bye");
  assert.equal(future.rows[0].tag,"Pending");assert.doesNotMatch(strip(future),/99–10/);
});
test("Direct match priority and record belong to their respective competitions",()=>{
  const x=setup(), copy=structuredClone(x.fixtures.tables[0]);
  copy.label="H2H 2";copy.name="League 2";x.fixtures.tables.push(copy);
  x.fixtures.h2h.push({...match(19,near),label:"H2H 2"});
  const [a,b]=run(live,x).h2h;
  assert.equal(a.rows[0].key,String(foe));assert.equal(b.rows[0].key,String(near));
  assert.doesNotMatch(strip(b),/42–42/);
});
