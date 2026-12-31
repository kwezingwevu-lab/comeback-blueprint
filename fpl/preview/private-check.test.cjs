"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {createPrivateCheck} = require("./private-check.cjs");
const clock = Date.UTC(2031, 1, 15, 19);
const iso = n => new Date(n).toISOString();
const week = {id:22, dl:iso(clock - 3600000)};
const next = {id:23, dl:iso(clock + 86400000)};
const headers = {"sec-fetch-site":"same-origin","x-fpl-preview":"squads"};
function make() {
  const env = {t:clock, reads:0, sheets:0, change:()=>{}};
  const generate = async () => {
    env.reads++;
    const base = {gw:week.id, deadline:week.dl,nextDeadline:next.dl,ins:[101],outs:[102],checked:iso(env.t)};
    const data = {note:{
      classic:{...base,bank:2,gross:21,cost:4,total:301,transfers:2},
      draft:{...base,mine:11,theirs:14},
      budget:{gw:next.id,checked:iso(env.t),bank:2,count:1,sales:60,purchases:61,
        fifteen:Array.from({length:15},(_,i)=>i+1)}
    },worksheet:{summary:"no identifier"}};
    await env.change(data);
    return data;
  };
  const render = ({note}) => {env.sheets++;return "<p>£" + note.budget.sales + "</p>";};
  const {current,worksheet} = createPrivateCheck({now:()=>env.t,generate,render,week,next});
  const reply = () => ({
    headers:{},status:200,body:null,
    setHeader(k,v){this.headers[k.toLowerCase()]=v;},
    writeHead(code){this.status=code;return this;},
    end(body){this.body=body;}
  });
  env.get = async (change={}) => {
    const res=reply();
    await current({url:"/fpl/current.json",method:"GET",headers,...change},res);
    return res;
  };
  env.page = async (change={}) => {
    const res=reply();
    await worksheet({url:"/fpl/budget/",method:"GET",headers:{},...change},res,()=>res.end("saved"));
    return res;
  };
  return env;
}
test("the preview shares one coherent reading across tabs and the linked budget",async()=>{
  const env=make();
  const [a,b,c]=await Promise.all([env.get(),env.page(),env.get()]);
  assert.equal(a.body,c.body);
  assert.equal(JSON.parse(a.body).budget.sales,60);
  assert.equal(b.body,"<p>£60</p>");
  assert.equal(env.reads,1);
  assert.equal(env.sheets,1);
  assert.equal(a.headers["cache-control"],"private, no-store");
  assert.equal(a.headers["cross-origin-resource-policy"],"same-origin");
  assert.equal(a.headers["access-control-allow-origin"],undefined);
  assert.equal((await env.page({headers:{"if-none-match":b.headers.etag}})).status,304);
  assert.equal((await env.page({method:"HEAD"})).body,undefined);
  env.t+=300000;
  env.change=({note})=>{note.budget.sales=62;};
  const refreshed=await env.page({headers:{"if-none-match":b.headers.etag}});
  assert.notEqual(refreshed.headers.etag,b.headers.etag);
  assert.equal(refreshed.body,"<p>£62</p>");
  assert.equal(JSON.parse((await env.get()).body).budget.sales,62);
  assert.equal(env.reads,2);
});
test("no account, request URL or diagnostic fields in the private response",async()=>{
  const env=make();
  env.change=({note})=>{
    note.extra="sensitive";
    for(const key of ["classic","draft","budget"])note[key].manager="sensitive";
  };
  assert.doesNotMatch((await env.get()).body,/sensitive|diagnostic|worksheet|summary|manager/);
});
test("missing preview header, foreign origins, parameters and writes do not start any reads",async()=>{
  const env=make();
  for(const [args,code] of [
    [{headers:{}},403],[{method:"HEAD"},200],[{method:"PUT"},405],[{url:"/fpl/current.json?q=x"},404],
    ...["same-site","none","cross-site"].map(site=>[{headers:{...headers,"sec-fetch-site":site}},403])
  ]) {
    const res=await env.get(args);
    assert.equal(res.status,code);assert.equal(res.body,undefined);
  }
  assert.equal((await env.page({url:"/fpl/budget/?q=1"})).status,404);
  assert.equal(env.reads,0);
});
for(const [name,change] of Object.entries({
  sourceError:()=>{throw new Error("sensitive");},
  wrongWeek:n=>n.draft.gw++,wrongDeadline:n=>n.classic.deadline=next.dl,
  wrongBank:n=>n.budget.bank++, future:n=>n.budget.checked=iso(clock+61000),
  stale:n=>n.classic.checked=iso(clock-900000),
  missingDraft:n=>delete n.draft, invalid:n=>n.draft.ins=[{name:"sensitive"}], invalidPrice:n=>n.budget.sales="60",
  invalidScore:n=>n.classic.gross=Infinity, malformed:n=>n.classic.checked="unverified"
})){
  test(name+" fails closed without corrupting the checked worksheet",async()=>{
    const env=make();env.change=({note})=>change(note);
    const res=await env.get();
    assert.equal(res.status,204);assert.equal(res.body,undefined);
    assert.equal((await env.page()).body,"saved");
    assert.equal(env.reads,1);
    env.change=()=>{};env.t+=60000;
    assert.equal((await env.get()).status,200);
    assert.equal(env.reads,2);
  });
}
test("stale readings expire before the cache interval, failed refresh cannot renew them",async()=>{
  const env=make();env.change=({note})=>{note.budget.checked=iso(clock-850000);};
  assert.equal((await env.get()).status,200);
  env.t+=50000;
  assert.equal((await env.get()).status,204);
  assert.equal((await env.page()).body,"saved");
});
test("no reads before lock or after the following deadline, even on an active cache",async()=>{
  const env=make();env.t=Date.parse(week.dl)-1;
  assert.equal((await env.get()).status,204);assert.equal(env.reads,0);
  env.t=Date.parse(next.dl)-1;assert.equal((await env.get()).status,200);
  env.t++;assert.equal((await env.get()).status,204);assert.equal(env.reads,1);
});
test("a read crossing the deadline is discarded",async()=>{
  const env=make();env.change=()=>{env.t=Date.parse(next.dl);};
  assert.equal((await env.get()).status,204);assert.equal((await env.page()).body,"saved");
});

test("explicitly unavailable Draft keeps the same checked Classic and worksheet, then recovers",async()=>{
  const env=make();
  env.change=({note})=>{note.draft=null;};
  const [a,b]=await Promise.all([env.get(),env.page()]);
  assert.equal(a.status,200);
  const data=JSON.parse(a.body);
  assert.equal(data.draft,null);
  assert.equal(data.classic.gross,21);
  assert.equal(data.budget.sales,60);
  assert.equal(b.body,"<p>£60</p>");
  assert.equal(env.reads,1);
  env.t+=300000;
  env.change=()=>{};
  assert.equal(JSON.parse((await env.get()).body).draft.mine,11);
  assert.equal(env.reads,2);
});
test("a cached Draft score expires at twelve hours independently of Classic",async()=>{
  const env=make();
  env.t+=12*3600000;
  env.change=({note})=>{note.draft.checked=iso(clock+50000);};
  assert.equal(JSON.parse((await env.get()).body).draft.mine,11);
  env.t+=49999;
  assert.equal(JSON.parse((await env.get()).body).draft.mine,11);
  assert.equal(env.reads,1);
  env.t++;
  const data=JSON.parse((await env.get()).body);
  assert.equal(data.draft,null);
  assert.equal(data.classic.checked,iso(env.t));
  assert.equal(data.budget.checked,iso(env.t));
  assert.equal((await env.page()).body,"<p>£60</p>");
  assert.equal(env.reads,2);
});

function estimateEnv() {
  const env = {t:clock, calls:0, row:{gw:week.id,gross:18,cost:4,net:14,checked:iso(clock),
    manager:"private", entry:9999, totals:[123]}};
  const preview = createPrivateCheck({week,next,now:()=>env.t,render:()=>"<p>unused</p>",
    generate:async publish => {
      env.calls++;
      if (env.row) publish(env.row);
      throw new Error("Unavailable");
    }});
  env.read = async (path="estimate",change={}) => {
    const res={headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(n){this.status=n;return this;},end(body){this.body=body;}};
    const req={method:"GET",url:"/fpl/"+path+".json",headers:{...headers,"x-fpl-preview":path==="current"?"squads":"estimate"},...change};
    if (path==="worksheet") await preview.worksheet({...req,url:"/fpl/budget/"},res,()=>res.end("saved"));
    else await preview[path](req,res);
    return res;
  };
  return env;
}

test("an estimate is opt-in, redacted and independent of both the official result and worksheet",async()=>{
  const env=estimateEnv();
  assert.equal((await env.read()).status,204);
  assert.equal(env.calls,0);
  assert.equal((await env.read("current")).status,204);
  const res=await env.read();
  assert.equal(res.status,200);
  assert.equal(res.headers["Cache-Control"],"private, no-store");
  assert.equal(res.headers["Cross-Origin-Resource-Policy"],"same-origin");
  assert.equal(res.headers["Access-Control-Allow-Origin"],undefined);
  assert.deepEqual(JSON.parse(res.body),{gw:week.id,deadline:week.dl,nextDeadline:next.dl,checked:iso(clock),gross:18,cost:4,net:14});
  assert.equal((await env.read("worksheet")).body,"saved");
  assert.equal((await env.read("current")).body,undefined);
  assert.equal(env.calls,1);
  for (const [change,status] of [[{headers:{}},403],[{headers},403],[{method:"PUT"},405],
    [{headers:{"x-fpl-preview":"estimate","sec-fetch-site":"cross-site"}},403],
    [{url:"/fpl/estimate.json?team=4"},404],[{method:"HEAD"},200]]) {
    const raw=await env.read("estimate",change);
    assert.equal(raw.status,status);
    assert.equal(raw.body,undefined);
  }
  assert.equal(env.calls,1);
  env.t+=300000;
  assert.equal((await env.read()).status,204);
});

test("no candidate is carried across a failed attempt or a deadline",async()=>{
  const env=estimateEnv();
  await env.read("current");
  assert.equal((await env.read()).status,200);
  env.row=null;
  env.t+=60001;
  await env.read("current");
  assert.equal(env.calls,2);
  assert.equal((await env.read()).status,204);
  const end=estimateEnv();
  await end.read("current");
  end.t=Date.parse(next.dl);
  assert.equal((await end.read()).status,204);
});

test("invalid, stale and mismatched estimates are omitted",async()=>{
  for (const patch of [{gw:1},{gross:null},{net:9},{cost:2,net:16},{gross:501,net:497},
    {checked:iso(clock+1)},{checked:iso(clock-300000)},{checked:"not-a-date"}]) {
    const env=estimateEnv();
    Object.assign(env.row,patch);
    assert.equal((await env.read("current")).status,204);
    assert.equal((await env.read()).status,204);
  }
});
