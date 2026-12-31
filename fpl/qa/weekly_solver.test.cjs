"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const run = require("../src/engine.js").weeklyCandidates;

function sample(extra=0) {
  const roles=[1,1,2,2,2,2,2,3,3,3,3,3,4,4,4];
  const players=roles.concat(Array.from({length:extra},(_,i)=>1+i%4)).map((p,i)=>({
    id:i+1,p,t:"Team "+(i%12),cost:50,ev:1+(i*11%7),fit:true,captain:p>2
  }));
  const owned=players.slice(0,15).map(p=>p.id);
  return {players,o:{owned,budget:750,free:1}};
}
function validate(rows,players,o) {
  const by=new Map(players.map(p=>[p.id,p]));
  assert.ok(rows.length>0 && rows.length<=30);
  for (const [i,row] of rows.entries()) {
    const ids=row.xi.concat(row.bench), team=ids.map(id=>by.get(id));
    assert.equal(row.xi.length,11); assert.equal(row.bench.length,4);
    assert.equal(new Set(ids).size,15);assert.equal(team[14].p,1);
    assert.deepEqual([1,2,3,4].map(k=>team.filter(p=>p.p===k).length),[2,5,5,3]);
    const xi=team.slice(0,11);
    [1,3,2,1].forEach((n,k)=>assert.ok(xi.filter(p=>p.p===k+1).length>=n));
    assert.equal(xi.filter(p=>p.p===1).length,1);
    assert.ok(xi.every(p=>p.fit && (p.pStart===undefined || p.pStart>=0.5)));
    assert.equal(row.moves,ids.filter(id=>!o.owned.includes(id)).length);
    assert.ok(team.every(p=>o.owned.includes(p.id)||(p.buy!==false && p.fit)));
    if (o.draft) {
      assert.equal(row.captain,null);assert.equal(row.vice,null);assert.equal(row.moves+row.cost+row.hit,0);
    } else {
      assert.ok(team.every(p=>team.filter(q=>q.t===p.t).length<=3));
      assert.equal(row.cost,team.reduce((s,p)=>s+p.cost,0));assert.ok(row.cost<=o.budget);
      assert.equal(row.hit,o.unlimited?0:4*Math.max(0,row.moves-o.free));
      assert.ok(row.xi.includes(row.captain)&&row.xi.includes(row.vice)&&row.captain!==row.vice);
      assert.ok(by.get(row.captain).p>=3 && by.get(row.captain).captain);
      assert.equal(by.get(row.captain).ev,Math.max(...xi.filter(p=>p.p>=3&&p.captain).map(p=>p.ev)));
    }
    const expected=xi.reduce((s,p)=>s+p.ev,0)+(o.draft?0:by.get(row.captain).ev)-row.hit;
    assert.ok(Math.abs(row.net-expected)<1e-8);
    if (i) assert.ok(rows[i-1].net>=row.net);
  }
}
test("No-chip planning maximises the legal weekly XI and applies captain once",()=>{
  const {players,o}=sample();
  players[0].captain=true;players[0].ev=30;
  players[7].captain=false;players[7].ev=20;
  players[8].ev=17;
  const before=JSON.stringify({players,o});
  const rows=run(players,o);
  validate(rows,players,o);
  assert.equal(rows[0].captain,players[8].id);
  assert.equal(rows[0].vice,players[0].id);
  assert.equal(rows.length,8);assert.equal(JSON.stringify({players,o}),before);
  assert.deepEqual(run(players.slice().reverse(),o),rows);
});
test("Draft ignores club, prices, armbands and opponents outside the 15",()=>{
  const {players,o}=sample(4);
  Object.assign(o,{draft:true,budget:0,free:0,unlimited:true});
  players.forEach(p=>{p.t="One team";p.captain=false;delete p.cost;});
  players.at(-1).ev=90;
  const rows=run(players,o);
  validate(rows,players,o);
  assert.equal(rows.length,8);
});
test("Hit costs, one and two transfers, exact prices and transfer locks",()=>{
  const {players,o}=sample(4);
  o.free=0;
  players.slice(0,15).forEach(p=>{p.ev=4;});
  players.slice(15).forEach(p=>{p.ev=1;});
  const first=players[15],second=players[16];
  first.t="Club X";second.t="Club Y";first.ev=7;
  let rows=run(players,o);validate(rows,players,o);
  assert.equal(rows[0].moves,0);
  first.ev=12;second.ev=13;
  rows=run(players,o);validate(rows,players,o);
  assert.equal(rows[0].moves,2);assert.equal(rows[0].hit,8);
  o.free=1;first.cost=51;
  rows=run(players,o);validate(rows,players,o);
  assert.equal(rows[0].moves,1);assert.ok(!rows[0].xi.includes(first.id));
  second.cost=49;
  rows=run(players,o);validate(rows,players,o);
  assert.equal(rows[0].moves,2);assert.equal(rows[0].hit,4);
  assert.equal(rows[0].cost,750);
  assert.ok(rows.some(row=>row.moves===0));
  assert.ok(run(players,{...o,holdOnly:true,unlimited:true}).every(row=>row.moves===0));
  second.buy=false;
  assert.equal(run(players,o)[0].moves,0);
  second.buy=true;
  assert.equal(run(players,{...o,canSwap:(p,q)=>q!==second})[0].moves,0);
  players.slice(0,15).filter(p=>p.p===2).forEach(p=>p.sell=false);
  assert.equal(run(players,o)[0].moves,0);
});
test("Injuries may remain benched, while weak-start options and unfit transfers cannot start",()=>{
  const {players,o}=sample(4);
  players[0].fit=false;players[0].ev=90;
  players[8].pStart=0.49;players[8].ev=89;
  players[16].fit=false;players[16].ev=88;
  const rows=run(players,o);validate(rows,players,o);
  for(const row of rows) assert.ok(!row.xi.includes(players[16].id));
  const held=run(players,{...o,holdOnly:true})[0];
  assert.ok(held.bench.includes(players[0].id)&&held.bench.includes(players[8].id));
  players[1].fit=false;
  assert.deepEqual(run(players,{...o,holdOnly:true}),[]);
});
test("An explicitly unlimited search can rebuild more than two places, without charging hits",()=>{
  const {players,o}=sample(45);o.unlimited=true;o.free=0;
  players.slice(15).forEach((p,i)=>{p.ev+=9;p.cost+=i%5-2;});
  players[0].sell=false;
  o.canSwap=()=>{throw Error("This check only applies to ordinary moves");};
  const rows=run(players,o);validate(rows,players,o);
  assert.ok(rows[0].moves>2);
  assert.ok(rows.some(row=>!row.moves));
  assert.ok(rows.every(row=>row.bench.concat(row.xi).includes(players[0].id)));
});
test("Reject missing prices, malformed players, invalid squads and ineligible captains",()=>{
  for(const mutate of [
    (ps,o)=>o.owned.pop(),(ps,o)=>o.owned[4]=o.owned[5],(ps,o)=>o.owned[0]=900,
    (ps,o)=>o.free=-1,(ps,o)=>o.budget=NaN,(ps,o)=>o.holdOnly="yes",
    ps=>ps[0].cost=49.9,ps=>ps.push(ps[1]),ps=>ps[0].p=4,ps=>ps[0].ev=Infinity,
    ps=>ps[0].pStart=-1,ps=>ps.forEach(p=>p.captain=false),ps=>ps.forEach(p=>p.t="A")
  ]) {
    const {players,o}=sample();mutate(players,o);assert.deepEqual(run(players,o),[]);
  }
  assert.deepEqual(run(),[]);assert.deepEqual(run([],{owned:[]}),[]);
});
// Independent small-pool oracle. Enumerate every legal set of four bench
// places for every affordable ordinary roster, without the search shortcut.
function exact(players,o) {
  const owned=players.slice(0,15), market=players.slice(15);
  let best=-Infinity;
  function value(team,moves){
    if (team.reduce((n,p)=>n+p.cost,0)>o.budget || team.some(p=>team.filter(q=>q.t===p.t).length>3)) return;
    const hit=4*Math.max(0,moves-o.free);
    for (let g=0;g<2;g++) for(let i=2;i<13;i++) for(let j=i+1;j<14;j++) for(let k=j+1;k<15;k++) {
      const n=[0,0,0,0,0];
      let s=0,c=-Infinity;
      for(let slot=0;slot<15;slot++) if(slot!==g&&slot!==i&&slot!==j&&slot!==k) {
        const p=team[slot];n[p.p]++;s+=p.ev;
        if(!p.fit){s=-Infinity;break;}
        if(p.captain&&p.p>=3)c=Math.max(c,p.ev);
      }
      if(n[2]>=3&&n[3]>=2&&n[4]>=1) best=Math.max(best,s+c-hit);
    }
  }
  value(owned,0);
  for(const [i,p] of owned.entries()) for(const x of market) if(p.p===x.p&&x.fit) {
    const one=owned.slice();one[i]=x;value(one,1);
    for(let j=i+1;j<15;j++) for(const y of market) if(y!==x&&y.p===owned[j].p&&y.fit){
      const two=one.slice();two[j]=y;value(two,2);
    }
  }
  return best;
}
test("Ordinary plans match exhaustive 0/1/2-transfer and lineup search",()=>{
  let z=721;
  const rand=n=>{z=(1664525*z+1013904223)>>>0;return z%n;};
  for(let trial=0;trial<14;trial++) {
    const {players,o}=sample(11);
    o.free=trial%3;o.budget=750+rand(9);
    players.forEach((p,i)=>{
      p.ev=(rand(85)-8)/7;
      p.captain=p.p>=3&&rand(7)>1;
      if(i>14){ p.t="Team "+rand(9);p.cost=45+rand(12);p.fit=rand(13)>1; }
    });
    const oracle=exact(players,o), rows=run(players,o);
    validate(rows,players,o);
    assert.ok(Math.abs(rows[0].net-oracle)<1e-8);
  }
});
