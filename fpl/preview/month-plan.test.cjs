"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {monthChipPolicy, secondSetWindows, wildcardReport, monthlyPath, monthlyOptions}=require("../src/engine.js");
const {monthCalendar}=require("./month-calendar.cjs");
const {plans}=require("./month-plan.json");

function scenario() {
  const P={};
  [1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,3,3,3,3,3].forEach((p,k)=>{
    P[k+1]={id:k+1,p,t:k%8,st:"a",h:{18:[0,0,0,0,0,1]}};
  });
  const E={
    P,parts:()=>({det:[{pStart:.8}]}),ep:p=>p.id===3 ? 10 : 3,
    bestXI:squad=>{
      const [g,d,m,f]=[1,2,3,4].map(pos=>squad.filter(p=>p.p===pos));
      return {xi:[g[0],...d.slice(0,4),...m.slice(0,4),...f.slice(0,2)],bench:[d[4],m[4],f[2]],benchGk:g[1]};
    }
  };
  const events=Array.from({length:5},(_,i)=>({id:19+i,dl:new Date(Date.UTC(2030,0,1+i*7)).toISOString()}));
  const phases=[{name:"January",start:19,stop:23},{name:"February",start:24,stop:27}];
  const MC={gw:{phases,events},classic:{chipWindows:[{name:"wildcard",from:2,to:19},{name:"wildcard",from:20,to:38}]}};
  const owned=Array.from({length:15},(_,i)=>i+1);
  const prices=Object.fromEntries(Object.keys(P).map(i=>[i,50]));
  const classic={owned,sell:{...prices},wildcard:true,wildcardEnd:19,free:2,bank:0};
  const sample={classic,prices,flagged:[],gw:19,attack:{through:23}};
  const weeks=[1,3,4,4,4].map((n,i)=>({
    ids:owned.map(id=>id>=8 && id<8+n?id+8:id),chip:i?"none":"wildcard"
  }));
  const path={weeks,reserve:1};
  return {P,E,MC,sample,path,classic,play:()=>monthlyPath(E,MC,sample,path)};
}

test("GW19 spends Wildcard 1, carries two transfers and awards ordinary captain points",()=>{
  const {play}=scenario();
  const {free, total,weeks}=play();
  assert.deepEqual(weeks.map(w=>w.free),[2,2,1,1,2]);
  assert.equal(free,3);
  assert.equal(total,250);
  assert.ok(weeks.every(w=>w.captain===3 && w.vice!==3 && w.cash===0));
  assert.deepEqual(weeks.map(w=>w.changes.length),[1,2,1,0,0]);
});
test("the expiring chip is mandatory. A second chip is never a January option",()=>{
  for(const chip of ["none","3xc","bboost","freehit"]){
    const {path,play}=scenario();
    path.weeks[0].chip=chip;
    assert.equal(play(),null);
  }
  for(const chip of ["wildcard","3xc","bboost","freehit"]){
    for(let i=1;i<5;i++){
      const {path,play}=scenario();
      path.weeks[i].chip=chip;
      assert.equal(play(),null);
    }
  }
});
test("ordinary weekly recommendations keep the second chip set reserved beyond February",()=>{
  const {MC}=scenario();
  assert.equal(monthChipPolicy(MC,18),null);
  assert.equal(monthChipPolicy(MC,19),"wildcard");
  for(let gw=20;gw<=27;gw++) assert.equal(monthChipPolicy(MC,gw),"none");
  for(let gw=28;gw<=38;gw++) assert.equal(monthChipPolicy(MC,gw),"none");
  assert.equal(monthChipPolicy(MC,39),null);
  MC.classic.chipWindows.shift();
  assert.equal(monthChipPolicy(MC,19),"none");
});
test("replay rejects stale prices, unavailable players, hits, invalid squads and phantom points",()=>{
  for(const edit of [
    x=>x.classic.wildcard=false,x=>x.classic.wildcardEnd=38,
    x=>x.sample.flagged.push(16),x=>x.P[19].st="i",
    x=>x.P[19].h={},x=>x.E.parts=()=>({det:[{pStart:.49}]}),
    x=>x.sample.prices[16]++,x=>x.path.weeks[1].ids=x.path.weeks[2].ids,
    x=>x.path.weeks[0].ids[0]=12,x=>x.path.weeks[0].ids[0]=20,
    x=>x.P[1].t=x.P[17].t=x.P[3].t=x.P[4].t=99,
    x=>x.path.reserve=4,x=>x.path.score=900,x=>x.path.weeks.pop(),
    x=>x.MC.gw.events[2].dl=x.MC.gw.events[1].dl
  ]){
    const s=scenario(); edit(s); assert.equal(s.play(),null,String(edit));
  }
});
test("buying back a sold player costs market price",()=>{
  const {sample,path,play}=scenario();
  sample.prices[8]=51;
  assert.ok(play());
  path.weeks[4].ids[7]=8;
  assert.equal(play(),null);
  sample.classic.bank++;
  assert.equal(play().bank,0);
});
test("all shipped routes start with the expiring Wildcard, then use free moves only",()=>{
  for(const route of ["priority","opening","attack","retain","bank"]){
    const plan=plans[route];
    assert.deepEqual(plan.weeks.map(w=>w.chip),["wildcard","none","none","none","none"]);
    assert.ok(plan.weeks.every(w=>w.ids.length===15 && new Set(w.ids).size===15));
    assert.ok(Number.isFinite(plan.score) && Math.abs(plan.score-plan.bound)<.001);
    assert.ok(plans.attack.score>=plan.score);
    assert.equal(plan.reserve,5);
    let free=2;
    for(let i=1;i<plan.weeks.length;i++) {
      const used=plan.weeks[i].ids.filter(id=>!plan.weeks[i-1].ids.includes(id)).length;
      if(route==="bank") assert.equal(used,0);
      assert.ok(used<=free);
      free=Math.min(5,free-used+1);
    }
    assert.equal(free,5);
  }
  assert.equal(plans.bank.reserve,5);
  assert.deepEqual(monthlyOptions({},null,Date.now(),true),[]);
});
test("a moved fixture, changed deadline, changed chip window or missing February blocks the monthly route",()=>{
  const {MC,classic}=scenario();
  const form={gw:19,through:23};
  const boot={phases:MC.gw.phases.map(p=>({name:p.name,start_event:p.start,stop_event:p.stop})),
    chips:[{name:"wildcard",number:1,start_event:2,stop_event:19}],
    game_settings:{squad_team_limit:3,squad_squadsize:15,squad_squadplay:11,max_extra_free_transfers:4}};
  const live={events:MC.gw.events.map(e=>({id:e.id,deadline_time:e.dl}))};
  live.events.push({id:27,deadline_time:"2030-02-26T12:00:00Z"});
  const weeks=new Map(live.events.map(e=>[e.id,{...e}]));
  const fixtures=live.events.flatMap(e=>Array.from({length:10},()=>({event:e.id})));
  const check=()=>monthCalendar(form,boot,weeks,live,fixtures,classic,f=>f.length===10);
  assert.ok(check());
  fixtures[49].event=22;assert.equal(check(),false);fixtures[49].event=23;
  weeks.get(21).deadline_time="";assert.equal(check(),false);weeks.get(21).deadline_time=live.events[2].deadline_time;
  boot.chips[0].number=2;assert.equal(check(),false);boot.chips[0].number=1;
  boot.phases[1].stop_event++;assert.equal(check(),false);
  boot.phases.pop();assert.equal(check(),false);
});

test("an owner confirmation applies only inside the reported first Wildcard window",()=>{
  const {MC}=scenario();
  const previous="2029-12-27T19:00:00Z", now=Date.parse("2029-12-31T04:30:00Z");
  MC.asOf=previous;
  MC.gw.next=18;
  MC.gw.events.unshift({id:18,dl:previous});
  const report={gw:19,deadline:MC.gw.events[1].dl,checked:new Date(now-1000).toISOString(),chip:"wildcard",moves:0};
  const read=(patch={},at=now)=>wildcardReport({MC},{...report,...patch},at);
  assert.deepEqual(read(),{gw:19,deadline:report.deadline,checked:report.checked,moves:0});
  assert.equal(read({moves:3}).moves,3);
  assert.equal(wildcardReport({MC},null,now),null);
  assert.equal(read({},Date.parse(report.deadline)),null);
  for(const patch of [{gw:18},{deadline:previous},{moves:-1},{moves:.5},{moves:null},{chip:"freehit"},
    {checked:new Date(now+1).toISOString()},{checked:"invalid"},{checked:"2029-12-26T19:00:00Z"}]){
    assert.equal(read(patch),null);
  }
  MC.classic.chipWindows.shift();
  assert.equal(read(),null);
});


test("two after Wildcard 1 allow only one move over four locks to reach five",()=>{
  const {path,play}=scenario();
  const start=path.weeks[0].ids;
  const swap=start.map(id=>id===9?17:id);
  path.reserve=5;
  path.weeks[1].ids=start;
  for(let j=2;j<5;j++) path.weeks[j].ids=swap;
  assert.deepEqual(play().weeks.map(w=>[w.free,w.nextFree]),[[2,2],[2,3],[3,3],[3,4],[4,5]]);
  path.weeks[4].ids=swap.map(id=>id===10?18:id);
  assert.equal(play(),null);
  path.reserve=4;
  assert.equal(play().free,4);
});

test("the planner rejects every older proposal that spends the February reserve",()=>{
  const {sample,MC,E,path}=scenario();
  const now=Date.UTC(2029,11,30),asOf=new Date(now-3600000).toISOString();
  Object.assign(MC,{asOf});MC.gw.next=19;
  sample.attack={gw:19,through:23,asOf};
  const deadline=MC.gw.events[0].dl,active={MC,E,attack:sample.attack};
  Object.assign(sample,{fixturesVerified:true,deadline,checked:new Date(now).toISOString(),
    expires:new Date(now+120000).toISOString(),scores:[],month:{asOf,deadline,plans:{attack:path}}});
  const proposals=()=>monthlyOptions(active,sample,now,false);
  assert.equal(proposals().length,0);
  for(const w of path.weeks) w.ids=path.weeks[0].ids;
  assert.equal(proposals().length,0);
  path.reserve=5;
  assert.equal(proposals()[0].free,5);
  path.weeks[4].ids=path.weeks[0].ids.map(i=>i===10?18:i);
  assert.equal(proposals()[0].free,5);
  sample.month.plans={bank:path};
  assert.equal(proposals().length,0);
});


test("chip review requires confirmed later doubles and blanks from a complete schedule",()=>{
  const live=structuredClone(require("../data/live.json"));
  const home=live.fixtures.find(f=>f.event===32);
  const away=live.fixtures.find(f=>f.event===33);
  assert.ok(home && away);
  const move=(row,gw)=>{
    row.event=gw;
    row.kickoff_time=new Date(Date.parse(live.events.find(e=>e.id===gw).deadline_time)+86400000).toISOString();
  };
  move(home,33);
  let review=secondSetWindows(live);
  assert.ok(review.verified && review.doubles.some(w=>w.event===33) && review.blanks.some(w=>w.event===32));
  move(away,26);
  assert.ok(!secondSetWindows(live).doubles.some(w=>w.event===26));
  home.kickoff_time=null;
  assert.ok(!secondSetWindows(live).doubles.some(w=>w.event===33));
  live.fixtures.pop();
  assert.deepEqual(secondSetWindows(live),{verified:false,doubles:[],blanks:[]});
});

test("the player limit applies to each position pair, including the Wildcard, even if the team gains",()=>{
  const {E,path,play}=scenario();
  for (const week of path.weeks) week.ids=path.weeks[1].ids.slice().reverse();
  E.ep=p=>p.id===8?5:p.id===9?4:p.id===10?2:p.id===17?8:p.id===16?3:2;
  const changes=play().weeks[0].changes;
  assert.deepEqual(changes.map(m=>[m.out,m.in,m.loss]),[[8,17,-15],[9,16,5],[10,18,0]]);
  const ep=E.ep;
  E.ep=p=>p.id===9?4.01:ep(p);
  assert.equal(play(),null);
  E.ep=p=>p.id===9?NaN:ep(p);
  assert.equal(play(),null);
});

test("a later transfer is costed over the remaining gameweeks only",()=>{
  const {E,path,play}=scenario();
  for (const week of path.weeks.slice(1)) week.ids=path.weeks[0].ids.map(i=>i===9?17:i);
  E.ep=p=>p.id===9?4.25:3;
  assert.equal(play().weeks[1].changes[0].loss,5);
  E.ep=p=>p.id===9?4.26:3;
  assert.equal(play(),null);
});

test("gameweeks rank chronologically even when another plan has a higher total",()=>{
  const {sample,MC,E,path}=scenario();
  const now=Date.UTC(2029,11,30),asOf=new Date(now-3600000).toISOString();
  Object.assign(MC,{asOf});MC.gw.next=19;
  sample.attack={gw:19,through:23,asOf};
  const deadline=MC.gw.events[0].dl,active={MC,E,attack:sample.attack};
  for (const week of path.weeks) week.ids=path.weeks[0].ids;
  path.reserve=5;
  const alt=structuredClone(path);
  for (const week of alt.weeks) week.ids=week.ids.map(i=>i===16?17:i);
  E.ep=(p,g)=>p.id===16?(g===19?5:3):p.id===17?4:3;
  path.floors=monthlyPath(E,MC,sample,path).weeks.slice(0,4).map(w=>w.points);
  Object.assign(sample,{fixturesVerified:true,deadline,checked:new Date(now).toISOString(),
    expires:new Date(now+120000).toISOString(),scores:[],month:{asOf,deadline,plans:{attack:alt,priority:path}}});
  const proposals=()=>monthlyOptions(active,sample,now,false);
  const [winner,other]=proposals();
  assert.equal(winner.key,"priority");
  assert.ok(winner.weeks[0].points>other.weeks[0].points && winner.total<other.total);
  path.floors[1]+=1;
  assert.deepEqual(proposals().map(p=>p.key),["attack"]);
});
