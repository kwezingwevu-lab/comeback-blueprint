"use strict";
// E-288. Invented leagues and seasons only. No network, credentials or file writes.
const assert = require("node:assert/strict");
const test = require("node:test");
const path = require("node:path");
const { gamePhases } = require("../pipeline/bake.js");
const { monthURL, offlineFile } = require("../data/fetch_live.cjs");
const { dueMonths, fetchMonths, attachMonths } = require("../pipeline/month_standings.cjs");
const { fill } = require("../pipeline/score_ledger.cjs");

function fixture() {
  const bootstrap = {
    events: [1, 2, 3, 4, 5, 6].map(id => ({
      id, deadline_time: new Date(Date.UTC(2034, 5, id)).toISOString(),
      is_current: id === 4, is_next: id === 5, finished: id <= 4
    })),
    phases: [
      { id: 1, name: "Overall", start_event: 1, stop_event: 6 },
      { id: 5, name: "Start", start_event: 1, stop_event: 2 },
      { id: 8, name: "Month", start_event: 3, stop_event: 4 },
      { id: 9, name: "Bonus overlay", start_event: 3, stop_event: 5 },
      { id: 11, name: "End", start_event: 5, stop_event: 6 }
    ]
  };
  const history = { current: [
    { event: 3, points: 68, event_transfers_cost: 0 },
    { event: 4, points: 62, event_transfers_cost: 4 }
  ] };
  const pending = id => ({ resolveGw: 4, outcome: null,
    resolve: { type: "classic-league-month", id, from: 3, to: 4 } });
  const ledger = { rows: [pending(12), pending(12), pending(19), { ...pending(15), outcome: 0 },
    { ...pending(21), void: "earlier season" }] };
  const leagues = () => [12, 19, 33].map(id => ({ id, rank: 9, standings: [] }));
  const live = { leagues: leagues(), current_event: 4, next_event: 5, events: structuredClone(bootstrap.events) };
  const baked = leagues();
  const due = () => dueMonths(ledger, bootstrap.events, gamePhases(bootstrap).months);
  const calls = [];
  const page = async (id, phase, n) => {
    calls.push([id, phase, n]);
    const next = id === 19 && n === 1;
    const row = { entry: next ? 101 : 100, rank: id === 12 ? 1 : 2, rank_sort: 2,
      total: 126, entry_name: "must not persist", private: "must not persist" };
    return { league: { id }, standings: { page: n, has_next: next, results: [row] } };
  };
  const fetch = (reader = page) => fetchMonths(due(), live.leagues, 100, history, reader);
  const bake = () => attachMonths(due(), baked, bootstrap, live);
  return { due, fetch, bake, live, ledger, history, page, calls, bootstrap, baked };
}

test("the exact official phase, page and offline path differ from the season feed", () => {
  const url = monthURL(19, 8, 2);
  assert.equal(url, "https://fantasy.premierleague.com/api/leagues-classic/19/standings/?page_standings=2&phase=8");
  assert.equal(offlineFile(url), path.join("leagues", "19_phase8_page2.json"));
  assert.equal(offlineFile(url.split("?")[0]), path.join("leagues", "19.json"));
});

test("in-play month makes no request and leaves every rank untouched", async () => {
  const x = fixture();
  x.bootstrap.events[3].finished = false;
  await x.fetch();
  x.bake();
  assert.equal(x.due().size, 0);
  assert.deepEqual(x.calls, []);
  assert.ok(x.baked.every(l => l.rank === 9 && !("month" in l)));
});

test("one request per due league and page, own rank only, ties and non-wins scored through the real ledger", async () => {
  const x = fixture();
  await x.fetch();
  assert.deepEqual(x.calls, [[12,8,1], [19,8,1], [19,8,2]]);
  assert.equal(JSON.stringify(x.live).includes("must not persist"), false);
  x.live.leagues[0].month.extra = "must not persist";
  x.bake();
  assert.deepEqual(x.baked.map(l => l.month), [{ from: 3, to: 4, rank: 1 }, { from: 3, to: 4, rank: 2 }, undefined]);
  assert.ok(x.baked.every(l => l.rank === 9));
  const scored = fill(x.ledger, { asOf: "stamp", gw: { lastDone: 4 }, classic: { leagues: x.baked } });
  assert.deepEqual(scored.rows.map(r => r.outcome), [1,1,0,0,null]);
  assert.equal(x.due().size, 0);
});

test("a promotional phase with a matching range is never treated as a month", () => {
  const x = fixture();
  x.bootstrap.events[4].finished = true;
  x.ledger.rows[0].resolve.to = x.ledger.rows[0].resolveGw = 5;
  assert.throws(x.due, /official forecast month/);
});

test("an incomplete phase calendar cannot silently use the unclassified overlay list", () => {
  const x = fixture();
  x.bootstrap.phases.pop();
  assert.throws(x.due, /official forecast month/);
});

for (const [label, mutate] of Object.entries({
  "wrong reported phase": p => p.phase = 5,
  "wrong league": p => p.league.id++,
  "wrong page": p => p.standings.page++,
  "season or stale points": p => p.standings.results[0].total += 40,
  "absent entry": p => p.standings.results = [],
  "duplicate entry": p => p.standings.results.push(p.standings.results[0]),
  "invalid rank": p => p.standings.results[0].rank = 0
})) {
  test("refuse " + label + " before the snapshot is written", async () => {
    const x = fixture();
    await assert.rejects(x.fetch(async (...args) => { const p = await x.page(...args); mutate(p); return p; }));
  });
}

test("an interrupted fetch or incomplete history cannot silently settle a forecast", async () => {
  const x = fixture();
  await assert.rejects(x.fetch(async () => { throw new Error("offline"); }), /offline/);
  x.history.current.pop();
  await assert.rejects(x.fetch(), /Incomplete history/);
  assert.throws(x.bake, /Missing or wrong/);
});

test("a stale week and a different month are both rejected at bake time", async () => {
  const x = fixture();
  await x.fetch();
  x.live.events[3].finished = false;
  assert.throws(x.bake, /different gameweeks/);
  x.live.events[3].finished = true;
  x.live.leagues[0].month.to = 5;
  assert.throws(x.bake, /Missing or wrong/);
});
