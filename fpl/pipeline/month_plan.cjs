"use strict";
// Read from the same isolated engine as the owner preview. Pipe its
// temporary input to the solver. No account record goes in the output.
const fs=require("node:fs");
const assert=require("node:assert/strict");
const {weeklyModel,weeklySampleValid}=require("../src/engine.js");
const {create}=require("../src/mc_engine.js");
const MC=require("../data/mc_data.json");
const sample=JSON.parse(fs.readFileSync(0,"utf8"));
const model=weeklyModel({MC},sample,create), {attack,E}=model;
assert(attack && sample.fixturesVerified && sample.classic?.wildcard===true && sample.classic.wildcardEnd===sample.gw);
assert(weeklySampleValid(sample,{gw:attack.gw,deadline:attack.deadline},Date.now()));
const weeks=Array.from({length:attack.through-attack.gw+1},(_,k)=>attack.gw+k);
const {owned,bank,sell,free}=sample.classic;
assert(weeks.length===5 && Number.isInteger(free) && free>=1 && free<=5);
const budget=owned.reduce((n,i)=>n+sell[i],bank);
const rows=[];
for (const p of model.MC.players) {
  const cost=sample.prices[p.id], held=owned.includes(p.id);
  if (!Number.isInteger(cost) || cost<=0) continue;
  const recent=[1,2,3].filter(k=>p.h?.[sample.gw-k]?.[5]>0).length;
  const fit=p.st==="a" && (p.cop==null || p.cop===100) && !sample.flagged.includes(p.id);
  const start=weeks.map(g=>fit ? Math.max(0,...E.parts(p,g).det.map(d=>d.pStart)) : 0);
  if (!recent || Math.max(...start)<.5) continue;
  const discount=held?cost-sell[p.id]:0;
  assert(Number.isInteger(discount)&&discount>=0);
  rows.push({id:p.id,p:p.p,t:p.t,cost,discount,held,recent,start,ep:weeks.map(g=>E.ep(p,g))});
}
const keep=rows.filter(r=>r.held && E.P[r.id].n==="Haaland").map(r=>r.id);
// Include projected points even for injured players who may only be sold.
// These private solver inputs are never copied into the public plan.
const previous=owned.map(i=>({p:E.P[i].p,ep:weeks.map(g=>E.ep(E.P[i],g))}));
assert(previous.length===15 && previous.every(r=>r.ep.every(Number.isFinite)));
process.stdout.write(JSON.stringify({previous,weeks,budget,free,rows,keep,asOf:attack.asOf,deadline:attack.deadline}));
