"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {computeEstimate} = require("./estimate.cjs");
const verified = require("./entry-note.cjs");

const now = Date.UTC(2032, 7, 13, 12);
const utc = h => new Date(now + h * 3600000).toISOString().replace(".000Z", "Z");
function example() {
  const events = [[1,-950],[5,-140],[6,-20],[7,96],[38,5400]].map(([id,t]) =>
    ({id, deadline_time:utc(t), is_current:id===5, is_next:id===6, finished:id<=5, data_checked:id<=5}));
  const elements = [1,2,2,2,2,3,3,3,4,4,4,1,2,3,3,1,3].map((element_type,i) =>
    ({id:i+1, code:800+i, team:i%6+1, element_type, event_points:i===9 ? -1 : i===15 ? 5 : 2}));
  const oldTeam = elements.slice(0,15).map(({id}) => ({element:id,position:id}));
  const old = {id:99,current_event:5,summary_overall_points:250,last_deadline_bank:1};
  const live = {entry:old,elements,events,fetched_at:utc(-80),current_event:5,next_event:6,
    picks:{5:{active_chip:null,picks:oldTeam}}};
  const state = {entry:99,confirmed_gw:5,bank:1,ft:1,squad:oldTeam.map(p=>({id:p.element}))};
  const boot = {events:events.map(e => ({...e,is_current:e.id===6,is_next:e.id===7})),elements:structuredClone(elements)};
  const event = {elements:elements.map(({id,event_points:points}) => ({id,
    stats:{minutes:90,played:true,can_auto_sub_out:false,total_points:points},
    explain:[{fixture:400,stats:[{identifier:"minutes",points:2},{identifier:"bonus",points:points-2}]}]}))};
  const entry = {...old,current_event:6,summary_event_points:27,summary_overall_points:273,
    summary_event_rank:20,summary_overall_rank:40,last_deadline_value:998,last_deadline_bank:4};
  const row = {event:6,points:24,total_points:270,bank:4,value:998,event_transfers:2,
    event_transfers_cost:4,points_on_bench:8,rank:21,overall_rank:43,overall_rank_percentage:"0.5"};
  const history = {current:[{event:5,total_points:250},{...row}]};
  const picks = {entry_history:row,automatic_subs:[],active_chip:null,picks:oldTeam.map(({element,position}) => {
    const player = elements[element === 1 ? 15 : element === 14 ? 16 : element-1];
    return {element:player.id,position,element_type:player.element_type,multiplier:position===1?2:position<=11?1:0,
      is_captain:position===1,is_vice_captain:position===2};
  })};
  return {live,state,source:{boot,entry,history,picks,event}};
}
const run = (s,at=now) => computeEstimate(s.source,s.live,s.state,at);
const adjust = (s,changes) => {
  Object.assign(s.source.picks.entry_history, changes);
  Object.assign(s.source.history.current[1], changes);
};

test("a lagging pair yields only provisional event figures and never a verified note", () => {
  const s = example();
  s.source.picks.picks.reverse();
  s.source.event.elements.reverse();
  s.source.boot.elements.reverse();
  const original = structuredClone(s);
  assert.deepEqual(run(s),{gw:6,gross:27,cost:4,net:23});
  assert.throws(() => verified(s.source,s.live,s.state,now));
  assert.deepEqual(s, original);
  adjust(s,{points:27,total_points:273});
  assert.throws(() => run(s),/^Error: Estimate unavailable$/);
  assert.equal(verified(s.source,s.live,s.state,now).total,273);
});
test("counts each fixture once in a double gameweek and ignores a non-playing substitute", () => {
  const s = example();
  const item = s.source.event.elements[15];
  item.explain = [2,3].map((points,i) => ({fixture:400+i,stats:[{identifier:"minutes",points}]}));
  const sub = s.source.event.elements[11];
  sub.explain = [];
  Object.assign(sub.stats,{minutes:0,played:false,total_points:0});
  s.source.boot.elements[11].event_points = 0;
  assert.deepEqual(run(s),{gw:6,gross:27,cost:4,net:23});
});
test("accepts the lock instant and stops at the next deadline", () => {
  const s = example();
  assert.equal(run(s,Date.parse(utc(-20))).gw,6);
  for (const at of [Date.parse(utc(-20))-1, Date.parse(utc(96)), NaN, null]) assert.throws(() => run(s,at));
});

for (const [name,change] of Object.entries({
  "incorrect owner": s => s.source.entry.id++,
  "invalid owner state": s => s.state.entry++,
  "unconfirmed previous squad": s => s.state.confirmed_gw--,
  "saved player changed": s => s.state.squad[0].id=16,
  "saved bank changed": s => s.state.bank++,
  "previous score changed": s => s.source.history.current[0].total_points++,
  "another season": s => s.source.boot.events[0].deadline_time=utc(-800),
  "different current gameweek": s => s.source.entry.current_event--,
  "prior round still open": s => s.source.boot.events[1].finished=false,
  "closed round": s => s.source.boot.events[2].finished=true,
  "official data finalised": s => s.source.boot.events[2].data_checked=true,
  "ambiguous current event": s => s.source.boot.events[1].is_current=true,
  "later snapshot": s => s.live.fetched_at=utc(-19),
  "earlier history score does not reconcile": s => adjust(s,{total_points:269}),
  "stale entry total": s => s.source.entry.summary_overall_points--,
  "transfer costs disagree": s => s.source.history.current[1].event_transfers_cost=0,
  "cost disagrees with saved free transfers": s => s.state.ft=2,
  "wrong transfer count": s => adjust(s,{event_transfers:1}),
  "last deadline value": s => s.source.entry.last_deadline_value++,
  "last deadline bank": s => s.source.entry.last_deadline_bank++,
  "missing prior bank": s => {delete s.live.entry.last_deadline_bank;delete s.state.bank;},
  "partial rank details in stale pair": s => s.source.picks.entry_history.rank_sort=3,
  "rank mismatch in stale pair": s => s.source.picks.entry_history.rank++,
  "different picks event": s => s.source.picks.entry_history.event++,
  "ambiguous history week": s => s.source.history.current.push({...s.source.history.current[1]}),
  "temporary earlier transfer": s => s.live.picks[5].active_chip="freehit",
  "chip": s => s.source.picks.active_chip="bboost",
  "automatic substitution": s => s.source.picks.automatic_subs.push({}),
  "no starter minutes": s => s.source.event.elements[15].stats.minutes=0,
  "pending substitution": s => s.source.event.elements[15].stats.can_auto_sub_out=true,
  "duplicate position": s => s.source.picks.picks[1].position=1,
  "duplicate player": s => s.source.picks.picks[1].element=3,
  "unknown player": s => s.source.picks.picks[1].element=800,
  "changed code": s => s.source.boot.elements[15].code++,
  "wrong role": s => s.source.picks.picks[0].element_type=2,
  "too many from one club": s => {
    for (const roster of [s.live.elements,s.source.boot.elements]) for (const i of [1,2,3,4]) roster[i].team=1;
  },
  "invalid starting formation": s => {
    const p=s.source.picks.picks;
    [p[0].element,p[12].element]=[p[12].element,p[0].element];
    [p[0].element_type,p[12].element_type]=[2,1];
  },
  "illegal multiplier": s => s.source.picks.picks[0].multiplier=3,
  "missing vice captain": s => s.source.picks.picks[1].is_vice_captain=false,
  "captain is also vice": s => s.source.picks.picks[0].is_vice_captain=true,
  "bench multiplier": s => s.source.picks.picks[12].multiplier=1,
  "inconsistent event total": s => s.source.event.elements[9].stats.total_points++,
  "inconsistent bootstrap bench points": s => s.source.boot.elements[11].event_points++,
  "event breakdown": s => s.source.event.elements[9].explain[0].stats[1].points++,
  "duplicate fixture": s => s.source.event.elements[9].explain.push({fixture:400,stats:[]}),
  "duplicate scoring action": s => s.source.event.elements[9].explain[0].stats.push({identifier:"minutes",points:0}),
  "missing event record": s => s.source.event.elements.splice(9,1),
  "ambiguous event record": s => s.source.event.elements.push({...s.source.event.elements[9]}),
  "entry and cumulative inflated together": s => {s.source.entry.summary_event_points++;s.source.entry.summary_overall_points++;},
  "malformed values": s => s.source.picks.picks[2].multiplier="1",
  "missing payload": s => s.source=null
})) test("no estimate for " + name, () => {
  const s = example();
  change(s);
  assert.throws(() => run(s), /^Error: Estimate unavailable$/);
});
