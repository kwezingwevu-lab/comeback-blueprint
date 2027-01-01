"use strict";
const assert=require('node:assert/strict');
const allowance=(g,free)=>{
 if(!Number.isInteger(free)||free<0||free>5||!Number.isInteger(g)||g<20||g>38)return null;
 const remaining=g<24?free+24-g-5:free;
 return remaining<0?null:Math.min(free,remaining);
};
function rolling({s,a,compute,who}){
 const {E,MC}=a,{owned,sell,bank,free}=s.classic,g=s.gw;
 const allowed=allowance(g,free),old=new Set(owned);
 assert(allowed!==null&&old.size===15&&Number.isInteger(bank)&&bank>=0);
 const end=MC.gw.phases.find(t=>t.start<=g&&t.stop>=g)?.stop;
 assert(end>=g&&end<=38);
 const pool=[],by=new Map();
 for(const p of MC.players){
  const id=p.id,held=old.has(id),price=held?sell[id]:s.prices[id];
  if(!Number.isSafeInteger(price)||price<=0){assert(!held);continue}
  const fit=p.st==='a'&&(p.cop==null||p.cop===100)&&!s.flagged.includes(id)&&E.parts(p,g).det.some(d=>d.pStart>=.5);
  if(!held&&(!fit||![1,2,3].some(k=>p.h?.[Math.min(MC.gw.next,g)-k]?.[5]>0)))continue;
  const ep=E.ep(p,g),tail=Array.from({length:end-g+1},(_,k)=>E.ep(p,g+k)).reduce((x,y)=>x+y,0);
  if(!Number.isFinite(ep)||!Number.isFinite(tail)){assert(!held);continue}
  const row={id,old:held,price,fit,team:p.t,pos:p.p,ep,tail};pool.push(row);by.set(id,row);
 }
 const budget=owned.reduce((n,i)=>n+by.get(i).price,bank);
 const {ids,score}=compute('weekly', 'python3',[__dirname+'/weekly.py'],JSON.stringify({pool,budget,allowed}));
 const cost=ids.reduce((n,i)=>n+by.get(i).price,0);
 assert(new Set(ids).size===15&&ids.length===15&&cost<=budget&&ids.map(i=>by.get(i).pos).sort().join('')==='112222233333444');
 const clubs=ids.map(i=>by.get(i).team);assert(clubs.every(t=>clubs.filter(x=>x===t).length<=3));
 const sort=(i,j)=>by.get(i).pos-by.get(j).pos||by.get(j).tail-by.get(i).tail;
 const outs=owned.filter(i=>!ids.includes(i)).sort(sort),ins=ids.filter(i=>!old.has(i)).sort(sort);
 assert(outs.length===ins.length&&ins.length<=allowed);
 const transfers=outs.map((i,k)=>{
  const j=ins[k];assert(by.get(i).pos===by.get(j).pos&&by.get(i).tail-by.get(j).tail<=5+1e-7);
  return who(i)+' → '+who(j);
 });
 const t=E.bestXI(ids.map(i=>E.P[i]),g,{val:p=>by.get(p.id).fit?by.get(p.id).ep:-1e4});
 assert(t.xi.length===11&&t.xi.every(p=>by.get(p.id).fit));
 const [c,v]=t.xi.map(p=>p.id).sort((i,j)=>by.get(j).ep-by.get(i).ep);
 assert(Math.abs(score-t.tot-by.get(c).ep)<1e-4);
 return {source:'Free-transfer proposal',points:+score.toFixed(2),xi:t.xi.map(p=>who(p.id)),bench:[...t.bench,t.benchGk].map(p=>who(p.id)),captain:who(c),vice:who(v),transfers,bank:(budget-cost)/10,free:Math.min(5,free-ins.length+1)};
}
module.exports={rolling,allowance};
