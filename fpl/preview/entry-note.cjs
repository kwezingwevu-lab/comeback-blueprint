"use strict";
// Run privately between weekly pulls. Only the dated note goes to stdout.
// Never serialize entry, picks, history, upstream errors or request paths.
const https = require("node:https");
function check(ok) {
  if (!ok) throw new Error("Classic data did not reconcile");
}
function time(s) {
  check(typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s));
  const ms = Date.parse(s);
  check(Number.isFinite(ms) && new Date(ms).toISOString() === s.replace("Z", ".000Z"));
  return ms;
}
function one(rows, match) {
  const found = rows.filter(match);
  check(found.length === 1);
  return found[0];
}
function ids(picks, players) {
  check(Array.isArray(picks) && picks.length === 15);
  const bySlot = new Set(), team = new Set(), count = [0,0,0,0,0], xi = [0,0,0,0,0];
  for (const {element, position} of picks) {
    const type = players.get(element)?.element_type;
    check(Number.isSafeInteger(element) && element > 0 && Number.isInteger(type) && type >= 1 && type <= 4);
    check(Number.isInteger(position) && position >= 1 && position <= 15);
    bySlot.add(position);
    team.add(element);
    count[type]++;
    if (position <= 11) xi[type]++;
  }
  check(bySlot.size === 15 && team.size === 15 && count.join() === "0,2,5,5,3");
  check(xi[1] === 1 && xi[2] >= 3 && xi[3] >= 2 && xi[4] >= 1);
  return team;
}
function note({boot, entry, history, picks}, live, state, now = Date.now()) {
  const gw = live.next_event, prior = gw - 1;
  check(Number.isInteger(gw) && gw > 1 && gw < 38 && live.current_event === prior);
  check(entry.id === live.entry.id && state.entry === entry.id && state.confirmed_gw === prior);
  check(entry.current_event === gw && live.entry.current_event === prior);
  const cur = one(boot.events, e => e.is_current === true);
  const next = one(boot.events, e => e.is_next === true);
  check(cur.id === gw && next.id === gw + 1 && cur.finished === false && next.finished === false);
  for (const id of [1, prior, gw, gw + 1, 38]) {
    const saved = one(live.events, e => e.id === id);
    const official = one(boot.events, e => e.id === id);
    check(time(saved.deadline_time) === time(official.deadline_time));
  }
  const deadline = cur.deadline_time, nextDeadline = next.deadline_time;
  const previous = one(live.events, e => e.id === prior);
  check(previous.finished && time(previous.deadline_time) <= time(live.fetched_at) &&
    time(live.fetched_at) < time(deadline) && time(deadline) <= now && now < time(nextDeadline));

  const prev = one(history.current, e => e.event === prior);
  const row = one(history.current, e => e.event === gw);
  const direct = picks.entry_history;
  for (const k of ["event", "points", "bank", "event_transfers", "event_transfers_cost", "value", "points_on_bench"]) {
    check(Number.isSafeInteger(row[k]) && direct[k] === row[k]);
  }
  const {bank, points: gross, event_transfers_cost: cost, event_transfers: transfers} = row;
  const total = entry.summary_overall_points;
  check(bank >= 0 && bank === entry.last_deadline_bank && row.value === entry.last_deadline_value);
  check(transfers >= 0 && cost >= 0 && cost % 4 === 0 && cost <= transfers * 4);
  // During play the history cumulative field can still be the prior total.
  // Require both current totals plus a separate reconstruction of the net score.
  check(Number.isSafeInteger(total) && Number.isSafeInteger(prev.total_points) &&
    prev.total_points === live.entry.summary_overall_points && gross === entry.summary_event_points &&
    prev.total_points + gross - cost === total && direct.total_points === total &&
    (row.total_points === prev.total_points || row.total_points === total));

  const saved = new Map(live.elements.map(p => [p.id,p]));
  const current = new Map(boot.elements.map(p => [p.id,p]));
  check(saved.size === live.elements.length && current.size === boot.elements.length);
  const old = ids(live.picks[prior].picks, saved), latest = ids(picks.picks, current);
  check(state.squad.length === 15 && new Set(state.squad.map(p => p.id)).size === 15 &&
    state.squad.every(p => old.has(p.id)));
  for (const id of new Set([...old, ...latest])) {
    check(Number.isSafeInteger(saved.get(id)?.code) && saved.get(id).code === current.get(id)?.code);
  }
  const diff = (a,b) => [...a].filter(id => !b.has(id)).sort((x,y) => x-y);
  const ins = diff(latest, old), outs = diff(old, latest);
  check(ins.length <= transfers && picks.active_chip == null && live.picks[prior].active_chip !== "freehit");
  return {gw, deadline, nextDeadline, checked:new Date(now).toISOString(), bank, gross, cost, total, transfers, ins, outs};
}

async function generate(live, state, onEstimate) {
  const id = live.entry.id, gw = live.next_event;
  check(Number.isSafeInteger(id) && id > 0 && Number.isInteger(gw) && gw > 1 && gw < 38);
  const lock = time(one(live.events, e => e.id === gw).deadline_time);
  check(lock <= Date.now() && Date.now() < time(one(live.events, e => e.id === gw + 1).deadline_time));
  const agent = new https.Agent({proxyEnv:process.env, maxSockets:4});
  const signal = AbortSignal.timeout(15000);
  let oldest = Infinity;
  const get = (path, fresh = false) => new Promise((resolve, reject) => {
    const url = "https://fantasy.premierleague.com/api/" + path;
    const req = https.get(url, {agent, signal, headers:{Accept:"application/json"}}, async res => {
      try {
        check(res.statusCode === 200 && /^application\/json\b/i.test(res.headers["content-type"]));
        const now = Date.now(), age = Number(res.headers.age || 0), stamp = Date.parse(res.headers.date);
        check(Number.isSafeInteger(age) && age >= 0 && stamp <= now + 60000);
        const at = Math.min(stamp, now) - age * 1000;
        check(at >= lock && (!fresh || now - at < 600000));
        if (fresh) oldest = Math.min(oldest, at);
        const chunks = [];
        let n = 0;
        for await (const chunk of res) {
          n += chunk.length;
          check(n <= 5 * 1024 * 1024);
          chunks.push(chunk);
        }
        check(res.complete);
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) { res.destroy(); reject(error); }
    });
    req.once("error", reject);
  });
  try {
    const [boot,entry,history,picks] = await Promise.all([
      get("bootstrap-static/",true), get("entry/"+id+"/",true),
      get("entry/"+id+"/history/"), get("entry/"+id+"/event/"+gw+"/picks/")
    ]);
    const source = {boot, entry, history, picks};
    try {
      return note(source, live, state);
    } catch (failure) {
      // The private preview can show a separate calculation while the official
      // score feeds disagree. Never resolve this promise with an estimate.
      if (typeof onEstimate === "function" && entry?.id === id && entry.current_event === gw &&
          Number.isSafeInteger(picks?.entry_history?.points) &&
          picks.entry_history.points !== entry.summary_event_points) {
        try {
          const event = await get("event/"+gw+"/live/", true);
          const now = Date.now();
          check(now >= oldest && now - oldest < 300000);
          const {computeEstimate} = require("./estimate.cjs");
          const result = computeEstimate({...source,event}, live, state, now);
          onEstimate({...result, checked:new Date(oldest).toISOString()});
        } catch {
          // No fifth read or calculation error can promote a rejected sample.
        }
      }
      throw failure;
    }
  } finally { agent.destroy(); }
}
if (require.main === module) {
  generate(require("../data/live.json"),require("../state/kwezi.json")).then(value => {
    console.log(JSON.stringify(value));
  }).catch(() => {
    console.error("Classic note unavailable. Check the current gameweek and public data.");
    process.exitCode = 1;
  });
}
module.exports = note;
module.exports.generate = generate;
