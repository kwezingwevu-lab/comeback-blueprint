"use strict";
// All responses are artificial. No manager IDs, private data or network access.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {Readable} = require("node:stream");
const {EventEmitter} = require("node:events");
const https = require("node:https");
const entryNote = require("./entry-note.cjs");
const {compute,generate} = require("./locked-check.cjs");
const clock = Date.UTC(2032,1,5,12);
const h = 3600000, iso = ms => new Date(ms).toISOString();
const utc = hours => iso(clock+hours*h).replace(".000Z","Z");
const range = n => Array.from({length:n},(_,i) => i+1);
const base = range(15);
const target = base.map(id => ({1:16,6:17,10:18})[id] ?? id);
const classic = {gw:6,deadline:utc(-18),nextDeadline:utc(54),checked:iso(clock),
  bank:2,gross:17,cost:0,total:317,transfers:1,ins:[16],outs:[1]};
const expected = {
  note:{classic,
    draft:{gw:6,deadline:utc(-18),nextDeadline:utc(54),checked:iso(clock-2*h),mine:20,theirs:9,ins:[17],outs:[7]},
    budget:{gw:7,checked:iso(clock-123000),bank:2,sales:99,purchases:100,count:2,fifteen:target}},
  worksheet:{gw:7,checked:iso(clock-123000),bank:2,out:[{id:6,price:51},{id:10,price:48}],
    in:[{id:17,price:46},{id:18,price:54}]}
};

function fixture() {
  const events = [[1,-1000],[5,-140],[6,-18],[7,54],[38,4600]].map(([id,hours]) =>
    ({id,deadline_time:utc(hours),finished:id<6,is_current:id===6,is_next:id===7}));
  const elements = [1,2,2,2,2,3,3,3,3,4,4,1,2,3,4,1,3,4].map((element_type,i) =>
    ({id:i+1,code:i+901,team:(i%9)+1,element_type,now_cost:50,cost_change_start:0}));
  const league = {id:72,scoring:"h"};
  const draftPlayers = elements.map(x => ({...x,id:x.id+100}));
  const live = {next_event:6,current_event:5,entry:{id:42,last_deadline_bank:6},events:structuredClone(events),
    elements:structuredClone(elements),draft:{league_id:72,league,me:{entryId:24,leagueEntryId:12},
      entries:[{entryId:24,leagueEntryId:12}],elements:structuredClone(draftPlayers),events:structuredClone(events),
      rosters:{12:base.map(i=>i+900)}}};
  const state = {entry:42,bank:6,confirmed_gw:5,squad:base.map(id=>({id,purchase:50})),draft:{entry_id:24,league_id:72}};
  const mc = {asOf:utc(-20),gw:{next:6,lastDone:5,events:events.map(x=>({id:x.id,dl:x.deadline_time,fin:x.finished}))},
    draft:{me:"example",rosters:{example:base.slice()}},
    players:elements.map(x=>({id:x.id,did:x.id+100,n:"P"+x.id,p:x.element_type,t:"T"+x.team,pr:5,cs0:0})),
    classic:{entry:42,total:300,sell:Object.fromEntries(base.map(i=>[i,{now:5,paid:5,sell:5}]))}};
  const plan = {gw:7,classic:{until:utc(54),fifteen:target.slice()}};
  for (const [i,change] of [[6,3],[10,-2],[17,-4],[18,4]]) {
    elements[i-1].now_cost += change;
    elements[i-1].cost_change_start = change;
  }
  const owned = base.map(i => (i===7 ? 17 : i)+100);
  const source = (data, age=0) => ({data,at:clock-age});
  const reads = {
    boot:source({events,elements,teams:range(9).map(id=>({id,short_name:"T"+id}))},123000),
    draft:source({events:{current:6,next:7,data:structuredClone(events)},elements:draftPlayers}),
    scores:source({league:{...league},league_entries:[{entry_id:24,id:12},{entry_id:15,id:27}],
      matches:[{event:6,started:true,finished:false,league_entry_1:27,league_entry_2:12,
        league_entry_1_points:9,league_entry_2_points:20}]},2*h),
    rights:source({element_status:draftPlayers.map(({id}) => ({element:id,
      status:owned.includes(id)?"o":"a",owner:owned.includes(id)?24:null}))},h),
    picks:source({entry_history:{},picks:owned.map((element,i)=>({element,position:i+1}))},17*h)
  };
  return {input:{live,state,plan,mc},classic:structuredClone(classic),reads};
}
const run = ({input,classic,reads}, time=clock) => compute(input,classic,reads,time);

test("project only safe keys, use club codes, Draft age and integer half-profits rounded down", () => {
  const f = fixture();
  f.classic.freeText = "private";
  f.reads.scores.data.matches[0].name = "private";
  f.reads.scores.data.matches[0].event = 6;
  f.reads.picks.data.picks.reverse();
  f.reads.draft.data.elements.reverse();
  f.reads.boot.data.elements.reverse();
  const before = structuredClone(f);
  assert.deepEqual(run(f),expected);
  assert.deepEqual(f,before);
  assert.throws(()=>run(f,Date.parse(classic.nextDeadline)));
  assert.throws(()=>run(f,Date.parse(classic.deadline)-1));
});
test("home team, nil score, different upstream ages, increased purchases and no buffer", () => {
  const f = fixture();
  const match = f.reads.scores.data.matches[0];
  Object.assign(match,{league_entry_1:12,league_entry_2:27,league_entry_1_points:0});
  f.reads.rights.at -= 3*h;
  f.reads.boot.data.elements[16].now_cost++;
  f.reads.boot.data.elements[16].cost_change_start++;
  const {note:{draft,budget},worksheet} = run(f);
  assert.equal(draft.mine,0);
  assert.equal(draft.theirs,20);
  assert.equal(draft.checked,iso(clock-4*h));
  assert.equal(budget.bank+budget.sales-budget.purchases,0);
  assert.equal(worksheet.in[0].price,47);
});

const classicOnly = {...expected,note:{...expected.note,draft:null}};
test("expired Draft calendar, ownership or scores drop Draft only, on the exact boundary", () => {
  for (const [key, ttl] of [["draft",600000],["rights",12*h],["scores",12*h]]) {
    const f = fixture();
    f.reads[key].at = clock-ttl+1;
    assert.ok(run(f).note.draft,key);
    f.reads[key].at--;
    assert.deepEqual(run(f),classicOnly,key);
    f.classic.total++;
    assert.throws(()=>run(f),key);
  }
});
test("an unavailable Draft feed never relaxes price, owner, clock or Classic identity checks", () => {
  for (const change of [
    f => f.reads.boot.at = clock-600000,
    f => f.reads.boot.data.elements[16].now_cost++,
    f => f.input.state.draft.entry_id++,
    f => f.input.state.entry++,
    f => f.classic.deadline = utc(-17),
    f => f.reads.boot.data.events[0].deadline_time = utc(-9000),
    f => f.reads.boot.data.events[2].is_current = false
  ]) {
    const f = fixture();
    f.reads.scores = null;
    assert.deepEqual(run(f),classicOnly);
    change(f);
    assert.throws(()=>run(f));
  }
});
for (const [why,change] of Object.entries({
  "previous week differs": f => f.input.mc.gw.lastDone--,
  "season differs": f => f.reads.draft.data.events.data[0].deadline_time = utc(-9000),
  "stale next deadline": f => f.input.plan.classic.until = utc(53),
  "wrong active gameweek": f => f.reads.draft.data.events.current++,
  "finalised calendar": f => f.reads.boot.data.events[2].finished = true,
  "future calendar sample": f => f.reads.draft.at++,
  "stale prices": f => f.reads.boot.at = clock-600000,
  "pre-lock picks": f => f.reads.picks.at = clock-19*h,
  "wrong league": f => f.reads.scores.data.league.id++,
  "wrong saved owner": f => f.input.state.draft.entry_id++,
  "mismatched league entry": f => f.reads.scores.data.league_entries[0].entry_id++,
  "another entry's picks": f => f.reads.picks.data.entry_id = 15,
  "another event's picks": f => f.reads.picks.data.entry_history.event = 5,
  "duplicate match": f => f.reads.scores.data.matches.push(f.reads.scores.data.matches[0]),
  "unknown opponent": f => f.reads.scores.data.matches[0].league_entry_1++,
  "not started": f => f.reads.scores.data.matches[0].started = false,
  "finished": f => f.reads.scores.data.matches[0].finished = true,
  "missing score": f => f.reads.scores.data.matches[0].league_entry_1_points = null,
  "missing ownership": f => f.reads.rights.data.element_status.pop(),
  "wrong owner": f => f.reads.rights.data.element_status[0].owner = 15,
  "ownership in trade": f => f.reads.rights.data.element_status[0].in_accepted_trade = true,
  "duplicate picks": f => f.reads.picks.data.picks[2].element = 101,
  "duplicate position": f => f.reads.picks.data.picks[4].position = 4,
  "invalid XI": f => {
    f.reads.picks.data.picks[0].position = 13;
    f.reads.picks.data.picks[12].position = 1;
  },
  "saved roster differs": f => f.input.live.draft.rosters[12][0]++,
  "duplicate player code": f => f.reads.draft.data.elements[0].code++,
  "Draft role changed": f => f.reads.draft.data.elements[0].element_type++,
  "Draft ID changed": f => f.input.mc.players[0].did++,
  "Classic role changed": f => f.reads.boot.data.elements[0].element_type++,
  "changed player code": f => f.reads.boot.data.elements[0].code = 999,
  "unreconciled price": f => f.reads.boot.data.elements[16].now_cost++,
  "invalid acquisition": f => f.input.state.squad[5].purchase++,
  "unverified transfer cycle": f => f.classic.transfers++,
  "timestamp with arbitrary text": f => f.classic.checked = "5 Feb 2032 12:00 GMT",
  "different season total": f => f.classic.total++,
  "unknown sale price after an intervening transfer": f => f.input.plan.classic.fifteen[0] = 1,
  "duplicate target": f => f.input.plan.classic.fifteen[0] = 12,
  "illegal role allocation": f => f.input.plan.classic.fifteen[0] = 6,
  "four players from the same club": f => {
    for (const i of [2,3,4,5]) {
      f.reads.boot.data.elements[i-1].team = 9;
      f.input.live.elements[i-1].team = 9;
      f.input.mc.players[i-1].t = "T9";
      f.reads.draft.data.elements[i-1].team = 9;
    }
  }
})) test("refuse when "+why, () => {
  const f = fixture();
  change(f);
  assert.throws(()=>run(f));
});

test("fixed official GETs only, validated ownership before any call, no redirects or stale cache", async t => {
  const f = fixture();
  t.mock.method(Date,"now",()=>clock);
  t.mock.method(entryNote,"generate",async()=>f.classic);
  const draft = "https://draft.premierleague.com/api/";
  const paths = new Map([
    ["https://fantasy.premierleague.com/api/bootstrap-static/","boot"],
    [draft+"bootstrap-static","draft"],[draft+"league/72/details","scores"],
    [draft+"league/72/element-status","rights"],[draft+"entry/24/event/6","picks"]
  ]);
  let mode;
  const seen = [];
  t.mock.method(https,"get",(url,opts,callback)=>{
    assert.ok(paths.has(url));
    assert.deepEqual(opts.headers,{Accept:"application/json"});
    assert.ok(opts.signal instanceof AbortSignal);
    seen.push(url);
    const key = paths.get(url);
    if (mode===key) {
      const req = new EventEmitter();
      queueMicrotask(()=>req.emit("error",new Error("sensitive network detail")));
      return req;
    }
    const source = f.reads[key];
    const res = Readable.from([Buffer.from(JSON.stringify(source.data))]);
    Object.assign(res,{statusCode:mode==="redirect"?302:200,complete:mode!=="partial",headers:{
      "content-type":"application/json",date:new Date(clock).toUTCString(),
      age:mode==="stale"?"99999":String((clock-source.at)/1000)}});
    queueMicrotask(()=>callback(res));
    return new EventEmitter();
  });
  assert.deepEqual(await generate(f.input),expected);
  assert.deepEqual(seen,[...paths.keys()]);
  for (mode of ["draft","scores","rights","picks"]) {
    assert.deepEqual(await generate(f.input),classicOnly,mode);
  }
  mode = undefined;
  assert.deepEqual(await generate(f.input),expected);
  for (mode of ["boot","redirect","partial","stale"]) await assert.rejects(()=>generate(f.input));
  seen.length = 0;
  f.input.live.draft.league_id = "72?other";
  await assert.rejects(()=>generate(f.input));
  assert.equal(seen.length,0);
});
