"use strict";
// Build the one-week review independently of the published season plan.
// Only public inputs and model-selected squad IDs may leave this process.
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const assert = require("node:assert/strict");
const base = require("../data/mc_data.json");
const create = require("../src/mc_engine.js").create;
const read = file => JSON.parse(fs.readFileSync(file,"utf8"));
const [folder, packet, keepName] = process.argv.slice(2);
const fresh = read(path.join(folder,"mc_data.json"));
const sample = read(packet);
const now=Date.now(), gw=fresh.gw.next;
const phase=fresh.gw.phases.find(x=>x.start===gw);
assert(phase && phase.stop>=gw && phase.stop-gw<6);
assert.equal(sample.gw,gw);
const current=base.gw.next===gw;
if(current) {
  // The full season bake already supplies all histories and model inputs.
  assert.deepEqual(base,fresh);
  assert.equal(base.gw.live,gw-1);
  assert(base.gw.withData.includes(gw-1));
} else assert.equal(base.gw.next,gw-1);
assert.equal(fresh.gw.lastDone,gw-1);
assert.equal(sample.deadline,fresh.gw.events.find(x=>x.id===gw).dl);
assert(sample.fixturesVerified && Date.parse(sample.expires)>now && Date.parse(sample.checked)<=now+30000);
assert(sample.classic.wildcard && sample.classic.wildcardEnd===gw && sample.lastMatch.gw===gw-1);
assert.deepEqual(base.fixtures.filter(f=>f.gw>=gw),fresh.fixtures.filter(f=>f.gw>=gw));
assert.deepEqual(base.intel, fresh.intel);
const old=new Map(base.players.map(p=>[p.id,p]));
const fields=["mins","xg","xa","bon","sv","yc","dc","pr","st","cop","cpt","ret","pen"];
const players=[];
for(const p of fresh.players) {
  const b=old.get(p.id);
  if(b) assert(p.p===b.p && p.t===b.t && p.n===b.n);
  const patch={id:p.id};
  if(!b) Object.assign(patch,{n:p.n,p:p.p,t:p.t});
  for (const k of fields) if(p[k]!==b?.[k]) patch[k]=p[k]??null;
  if(!current && p.h?.[gw-1]) patch.last=p.h[gw-1];
  if (Object.keys(patch).length>1) players.push(patch);
}
const E=create(fresh), locked=new Set(sample.classic.owned);
const weeks=Array.from({length:phase.stop-gw+1},(_,i)=>i+gw);
const budget=sample.classic.bank+sample.classic.owned.reduce((s,i)=>s+sample.classic.sell[i],0);
const keep=fresh.players.filter(p=>p.n===keepName && locked.has(p.id)).map(p=>p.id);
if(keepName) assert.equal(keep.length,1);
const rows=[];
for (const p of fresh.players) {
  const cost=locked.has(p.id)?sample.classic.sell[p.id]:sample.prices[p.id];
  if(!Number.isInteger(cost) || cost<=0 || p.st!=="a" || (p.cop!=null && p.cop!==100) || sample.flagged.includes(p.id)) continue;
  const start=Math.max(0,...E.parts(p,gw).det.map(f=>f.pStart));
  if(start<.5) continue;
  if(!locked.has(p.id) && (start<.75 || ![1,2,3].every(k=>p.h?.[gw-k]?.[5]>0))) continue;
  assert.equal(sample.lastMatch.byId[p.id].starts,p.h?.[gw-1]?.[5]||0);
  rows.push({id:p.id,p:p.p,t:p.t,cost,ep:weeks.map(g=>E.ep(p,g))});
}
const solved=spawnSync("python3",[path.join(__dirname,"attack_pool.py")],
  {input:JSON.stringify({weeks,budget,rows,keep}),encoding:"utf8",timeout:100000});
if(solved.status!==0) throw Error(solved.stderr||String(solved.error));
const squads=JSON.parse(solved.stdout);
const source=read(path.join(folder,"solio.json"));
const second=source.ok && !source.stale && source.gameweek===gw && source.blockAsOf===fresh.asOf ?
  {at:source.fetchedAt,points:Object.fromEntries(source.players.filter(p=>!p.priceDiffers && E.P[p.id]?.t===p.team && Number.isFinite(p.s)).map(p=>[p.id,p.s]))}:null;
const form={base:base.asOf,asOf:fresh.asOf,gw,deadline:sample.deadline,through:phase.stop,
  players,keep,squads,second};
if(current) assert.equal(players.length,0);
else Object.assign(form,{teamSeason:fresh.teamSeason,calib:fresh.model.calib});
for(const [k,ids] of Object.entries(squads)) {
  const team=ids.map(i=>E.P[i]);
  const points=weeks.map(g=>{
    const x=E.bestXI(team,g);
    return x.tot+Math.max(...x.xi.filter(p=>p.p>=3).map(p=>E.ep(p,g)));
  });
  console.error(k,points.map(x=>x.toFixed(2)),points.reduce((a,b)=>a+b).toFixed(2),team.map(p=>p.n).join(", "));
}
process.stdout.write(JSON.stringify(form)+"\n");
