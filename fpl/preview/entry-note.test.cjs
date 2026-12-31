"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const https = require("node:https");
const {Readable} = require("node:stream");
const {EventEmitter} = require("node:events");
const note = require("./entry-note.cjs");
const clock = Date.UTC(2032, 10, 3, 12);
const utc = hours => new Date(clock + hours * 3600000).toISOString().replace(".000Z","Z");

function sample() {
  const events = [[1,-900],[5,-160],[6,-20],[7,60],[38,4600]].map(([id,h]) =>
    ({id, deadline_time:utc(h), is_current:id===5, is_next:id===6, finished:id<6}));
  const elements = [1,2,2,2,2,3,3,3,3,4,4,1,2,3,4,1].map((element_type,i) =>
    ({id:i+1, element_type, code:i+500, web_name:"omit"}));
  const rows = elements.slice(0,15).map(({id}) => ({element:id,position:id}));
  const old = {id:8, current_event:5, summary_overall_points:300, manager:"omit"};
  const live = {events, elements, current_event:5, next_event:6, fetched_at:utc(-30), entry:old,
    picks:{5:{picks:rows, active_chip:null}}};
  const state = {entry:8, confirmed_gw:5, squad:rows.map(p => ({id:p.element}))};
  const boot = {events:events.map(e => ({...e, is_current:e.id===6, is_next:e.id===7})),
    elements:structuredClone(elements)};
  const entry = {...old, current_event:6, summary_overall_points:311, summary_event_points:15,
    last_deadline_bank:4, last_deadline_value:1001};
  const score = {event:6, total_points:311, bank:4, value:1001, points:15, event_transfers_cost:4,
    event_transfers:2, points_on_bench:3};
  const history = {current:[{event:5,total_points:300}, {...score}]};
  const picks = {entry_history:score, active_chip:null,
    picks:rows.map(p => ({...p,element:p.element === 1 ? 16 : p.element}))};
  return {live, state, source:{boot,entry,history,picks}};
}
const expected = {gw:6,deadline:utc(-20),nextDeadline:utc(60),checked:new Date(clock).toISOString(),
  bank:4,gross:15,cost:4,total:311,transfers:2,ins:[16],outs:[1]};
const run = (s, time = clock) => note(s.source, s.live, s.state, time);

test("one dated note from verified IDs, score and net cost without account details", () => {
  const s = sample();
  s.source.picks.picks.reverse();
  assert.deepEqual(run(s),expected);
  s.source.history.current[1].total_points = 300; // previous settled total
  assert.deepEqual(run(s),expected);
  assert.throws(() => run(s, Date.parse(expected.deadline)-1));
  assert.throws(() => run(s, Date.parse(expected.nextDeadline)));
});
test("negative net score is valid when the hit exceeds gross points", () => {
  const s = sample();
  for (const ob of [s.source.picks.entry_history,s.source.history.current[1]]) {
    ob.points = 3;
    ob.total_points = 299;
  }
  Object.assign(s.source.entry,{summary_event_points:3, summary_overall_points:299});
  assert.deepEqual(run(s),{...expected,gross:3,total:299});
});
for (const [name, change] of Object.entries({
  "a different owner": s => s.source.entry.id++,
  "another season": s => s.source.boot.events[0].deadline_time = utc(-9600),
  "an out-of-date plan deadline": s => s.live.events[3].deadline_time = utc(45),
  "an after-lock snapshot": s => s.live.fetched_at = utc(-9),
  "a different gameweek": s => s.source.entry.current_event++,
  "an unconfirmed saved squad": s => s.state.confirmed_gw--,
  "an already closed gameweek": s => s.source.boot.events[2].finished = true,
  "a repeated event": s => s.source.history.current.push(s.source.history.current[1]),
  "a mismatched hit cost": s => s.source.history.current[1].event_transfers_cost = 0,
  "a mismatched bank": s => s.source.picks.entry_history.bank = 3,
  "a mismatched transfer count": s => s.source.history.current[1].event_transfers = 1,
  "a missing score": s => s.source.history.current[1].points = null,
  "a mismatched current total": s => s.source.picks.entry_history.total_points++,
  "an unexplained cumulative score": s => s.source.history.current[1].total_points++,
  "a mismatched previous score": s => s.source.history.current[0].total_points++,
  "a changed saved squad": s => s.state.squad[0].id = 16,
  "a changed player code": s => s.source.boot.elements[0].code++,
  "a duplicate player": s => s.source.picks.picks[0].element = 12,
  "a malformed position": s => s.source.picks.picks[0].position = 2,
  "a missing player": s => s.source.picks.picks.pop(),
  "a missing keeper": s => s.source.boot.elements[15].element_type = 2,
  "an impossible starting eleven": s => {
    s.source.picks.picks[0].position = 13;
    s.source.picks.picks[12].position = 1;
  },
  "a temporary free hit": s => s.source.picks.active_chip = "freehit"
})) {
  test("rejects " + name, () => {
    const s = sample();
    change(s);
    assert.throws(() => run(s));
  });
}

test("only four fixed public reads, no cookies, stale entry and redirect rejected", async t => {
  t.mock.method(Date, "now", () => clock);
  const {live,state,source} = sample();
  const paths = new Map([["bootstrap-static/",source.boot],["entry/8/",source.entry],
    ["entry/8/history/",source.history],["entry/8/event/6/picks/",source.picks]]);
  const origin = "https://fantasy.premierleague.com/api/";
  const seen = [];
  let stale = false, redirect = false;
  t.mock.method(https,"get",(url,opts,callback) => {
    const path = url.slice(origin.length);
    assert.equal(url,origin+path);
    assert.ok(paths.has(path));
    assert.deepEqual(opts.headers,{Accept:"application/json"});
    assert.ok(opts.signal instanceof AbortSignal);
    seen.push(path);
    const res = Readable.from([Buffer.from(JSON.stringify(paths.get(path)))]);
    Object.assign(res,{statusCode:redirect ? 302 : 200, complete:true, headers:{
      "content-type":"application/json", age:stale && path === "entry/8/" ? "600" : "0",
      date:new Date(clock).toUTCString()}});
    queueMicrotask(() => callback(res));
    return new EventEmitter();
  });
  assert.deepEqual(await note.generate(live,state),expected);
  assert.deepEqual(seen,[...paths.keys()]);
  stale = true;
  await assert.rejects(() => note.generate(live,state));
  stale = false;
  redirect = true;
  await assert.rejects(() => note.generate(live,state));
});

test("the estimate opt-in makes one fixed live read on a points conflict and still rejects the official note", async t => {
  t.mock.method(Date, "now", () => clock);
  const {live,state,source}=sample();
  source.entry.summary_overall_points++;
  source.entry.summary_event_points++;
  const results={elements:[]};
  const paths=new Map([["bootstrap-static/",source.boot],["entry/8/",source.entry],
    ["entry/8/history/",source.history],["entry/8/event/6/picks/",source.picks],["event/6/live/",results]]);
  const reads=[], events=[];
  let age=4;
  t.mock.method(https,"get",(url,opts,callback)=>{
    const prefix="https://fantasy.premierleague.com/api/";
    assert.ok(url.startsWith(prefix));
    const path=url.slice(prefix.length);
    assert.ok(paths.has(path));
    assert.deepEqual(opts.headers,{Accept:"application/json"});
    reads.push(path);
    const res=Readable.from([Buffer.from(JSON.stringify(paths.get(path)))]);
    Object.assign(res,{statusCode:200,complete:true,headers:{"content-type":"application/json",
      date:new Date(clock).toUTCString(),age:String(path==="event/6/live/" ? age : path==="bootstrap-static/" ? 10 : 1)}});
    queueMicrotask(()=>callback(res));
    return new EventEmitter();
  });
  const calc=t.mock.method(require("./estimate.cjs"),"computeEstimate",(feeds,input,config,now)=>{
    assert.deepEqual(feeds,{...source,event:results});
    assert.equal(input,live);assert.equal(config,state);assert.equal(now,clock);
    return {gw:6,gross:16,cost:4,net:12};
  });
  await assert.rejects(()=>note.generate(live,state));
  assert.deepEqual(reads.splice(0),[...paths.keys()].slice(0,4));
  const capture=value=>events.push(value);
  await assert.rejects(()=>note.generate(live,state,capture));
  assert.deepEqual(reads.splice(0),[...paths.keys()]);
  assert.deepEqual(events,[{gw:6,gross:16,cost:4,net:12,checked:new Date(clock-10000).toISOString()}]);
  age=300;
  await assert.rejects(()=>note.generate(live,state,capture));
  assert.equal(calc.mock.callCount(),1);
  assert.equal(events.length,1);
  source.entry.summary_overall_points--;
  source.entry.summary_event_points--;
  reads.length=0;
  assert.deepEqual(await note.generate(live,state,capture),expected);
  assert.equal(events.length,1);
  assert.equal(reads.length,4);
});
