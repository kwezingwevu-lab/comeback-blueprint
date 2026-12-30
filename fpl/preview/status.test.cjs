"use strict";
// Run on its own with node --test preview/status.test.cjs. No requests leave this process.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Readable } = require("node:stream");
const { EventEmitter } = require("node:events");
const https = require("node:https");
const clock = Date.UTC(2032, 11, 31, 12, 0, 0);
const date = hours => new Date(clock + hours * 3600000).toISOString().replace(".000Z", "Z");
function sample() {
  const teams = ["AAA", "BBB", "CCC", "DDD"].map((short_name, i) =>
    ({ id: i + 1, short_name, name: "never returned" }));
  const season = [];
  for (const home of teams) {
    for (const away of teams) {
      if (home === away) continue;
      season.push({ id: season.length + 1, team_h: home.id, team_a: away.id,
        event: 5, started: true, finished: true, stats: ["never returned"] });
    }
  }
  Object.assign(season[0], { event: 6, kickoff_time: date(-3), finished_provisional: true,
    team_h_score: 0, team_a_score: 0 });
  Object.assign(season[1], { event: 6, kickoff_time: date(-1), finished: false,
    team_h_score: 2, team_a_score: 1 });
  Object.assign(season[2], { event: 6, kickoff_time: date(4), started: false, finished: false });
  return [
    { teams, events: [
      { id: 6, is_current: true, deadline_time: date(-20), finished: false, data_checked: false },
      { id: 7, is_next: true, deadline_time: date(60), finished: false }
    ], elements: ["never returned"] },
    { events: { current: 6, next: 7, data: [
      { id: 6, deadline_time: date(-20), finished: false },
      { id: 7, deadline_time: date(59), trades_time: date(13), waivers_time: date(37), finished: false }
    ] } },
    season
  ];
}
const urls = [
  "https://fantasy.premierleague.com/api/bootstrap-static/",
  "https://draft.premierleague.com/api/bootstrap-static",
  "https://fantasy.premierleague.com/api/fixtures/"
];
function harness(t) {
  let now = clock;
  t.mock.method(Date, "now", () => now);
  const h = { calls: [], records: sample(), age: 127, code: 200, advance: n => now += n };
  t.mock.method(https, "get", (url, options, callback) => {
    assert.deepEqual(options.headers, { Accept: "application/json" });
    assert.ok(options.signal instanceof AbortSignal);
    assert.ok(urls.includes(url));
    h.calls.push(url);
    const value = h.records[urls.indexOf(url)];
    const res = Readable.from([Buffer.from(typeof value === "string" ? value : JSON.stringify(value))]);
    Object.assign(res, { statusCode: h.code, complete: true,
      headers: { "content-type": "application/json", age: String(h.age), date: new Date(now).toUTCString() } });
    queueMicrotask(() => callback(res));
    return new EventEmitter();
  });
  delete require.cache[require.resolve("./fpl-status.cjs")];
  const handle = require("./fpl-status.cjs");
  h.request = async (method = "GET", url = "/fpl/status.json", site = "same-origin") => {
    const response = {};
    await handle({ method, url, headers: { "sec-fetch-site": site, cookie: "never forward" } },
      { writeHead(code, headers) { Object.assign(response, { code, headers }); },
        end(s) { if (s) response.body = JSON.parse(s); } });
    return response;
  };
  return h;
}
test("only exact-path same-origin GET and HEAD can reach the three official sources", async t => {
  const h = harness(t);
  assert.equal((await h.request("GET", "/fpl/status.json?next=1")).code, 404);
  assert.equal((await h.request("POST")).code, 405);
  assert.equal((await h.request("GET", undefined, "cross-site")).code, 403);
  assert.deepEqual(h.calls, []);
  const [response, head] = await Promise.all([h.request(), h.request("HEAD")]);
  assert.equal(response.code, 200);
  assert.equal(head.code, 200);
  assert.equal(head.body, undefined);
  assert.equal(response.headers["Cache-Control"], "private, no-store");
  assert.deepEqual(response.body, {
    asOf: new Date(clock - 127000).toISOString(), gw: 6, total: 3, started: 2, finished: 1,
    settled: false, classicDeadline: date(60), draftDeadline: date(59), waivers: date(37),
    trades: date(13), nextKickoff: date(4), provisional: 0,
    fixtures: [
      { home: "AAA", away: "BBB", kickoff: date(-3), state: "finished", homeGoals: 0, awayGoals: 0 },
      { home: "AAA", away: "CCC", kickoff: date(-1), state: "live", homeGoals: 2, awayGoals: 1 },
      { home: "AAA", away: "DDD", kickoff: date(4), state: "scheduled", homeGoals: null, awayGoals: null }
    ]
  });
  await h.request();
  assert.deepEqual(h.calls, urls);
  h.advance(60000);
  await h.request();
  assert.equal(h.calls.length, 6);
});
test("calendar status requires every result and both final flags", async t => {
  const h = harness(t);
  for (const f of h.records[2]) {
    f.started = f.finished = true;
    f.kickoff_time = date(-3);
  }
  h.records[0].events[0].finished = true;
  assert.equal((await h.request()).body.settled, false);
  h.records[1].events.data[0].finished = true;
  h.records[2][0].finished = false;
  h.records[2][0].finished_provisional = true;
  h.advance(61000);
  const provisional = (await h.request()).body;
  assert.equal(provisional.finished, provisional.total);
  assert.equal(provisional.provisional, 1);
  assert.equal(provisional.fixtures[0].state, "provisional");
  assert.equal(provisional.settled, false);
  h.records[2][0].finished = true;
  h.advance(61000);
  assert.equal((await h.request()).body.settled, false);
  h.records[0].events[0].data_checked = true;
  h.advance(61000);
  const final = (await h.request()).body;
  assert.equal(final.settled, true);
  assert.equal(final.provisional, 0);
  assert.equal(final.nextKickoff, null);
});
test("unconfirmed kickoff and missing trade time are never invented", async t => {
  const h = harness(t);
  delete h.records[1].events.data[1].trades_time;
  h.records[2][2].provisional_start_time = true;
  h.records[2].reverse();
  const { body } = await h.request();
  assert.equal(body.trades, null);
  assert.equal(body.nextKickoff, null);
  assert.equal(body.fixtures[0].state, "finished");
  assert.equal(body.fixtures[2].kickoff, null);
  assert.equal(body.fixtures[2].state, "scheduled");
});

test("cache expires at kickoff, the clock alone never changes a fixture to live", async t => {
  const h = harness(t);
  h.records[2][2].kickoff_time = date(1 / 120);
  h.records[2][3] = { ...h.records[2][3], event: 6, started: false, finished: false, kickoff_time: date(1) };
  assert.equal((await h.request()).body.nextKickoff, date(1 / 120));
  h.advance(29999);
  await h.request();
  assert.deepEqual(h.calls, urls);
  h.advance(1);
  const { body } = await h.request();
  assert.equal(h.calls.length, 6);
  assert.equal(body.started, 2);
  assert.equal(body.fixtures[2].state, "scheduled");
  assert.equal(body.nextKickoff, date(1));
});

test("an older reading cannot remain cached past its ten-minute limit", async t => {
  const h = harness(t);
  h.age = 599;
  assert.equal((await h.request()).code, 200);
  h.advance(1000);
  h.age = 600;
  assert.equal((await h.request()).code, 503);
  assert.equal(h.calls.length, 6);
});

for (const [name, change] of Object.entries({
  "a missing match in a valid JSON array": h => h.records[2].splice(1, 1),
  "a home and away pair repeated under a new ID": h => h.records[2][1].team_a = 2,
  "an ambiguous team code": h => h.records[0].teams[1].short_name = "AAA",
  "a non-code upstream team field": h => h.records[0].teams[1].short_name = "<b>",
  "an unknown team": h => h.records[2][1].team_a = 100,
  "a fixture with a malformed event": h => h.records[2][1].event = "6",
  "a duplicate fixture ID across weeks": h => h.records[2][4].id = 1,
  "a duplicate current calendar entry": h => h.records[0].events.push({ id: 6 }),
  "a negative goal count": h => h.records[2][0].team_h_score = -1,
  "an unpaired goal count": h => h.records[2][0].team_h_score = null,
  "a scheduled fixture with a score": h => Object.assign(h.records[2][2], { team_h_score: 0, team_a_score: 2 }),
  "a live fixture with a future kickoff": h => h.records[2][1].kickoff_time = date(1),
  "an invalid fixture time": h => h.records[2][2].kickoff_time = "to be confirmed",
  "a trade deadline after waivers": h => h.records[1].events.data[1].trades_time = date(38),
  "a different Draft week": h => h.records[1].events.current++,
  "a duplicate fixture": h => h.records[2].push(h.records[2][0]),
  "malformed fixture flags": h => h.records[2][0].started = false,
  "a redirect": h => h.code = 302,
  "malformed JSON": h => h.records[0] = "oops",
  "an oversized response": h => h.records[1] = "x".repeat(5 * 1024 * 1024 + 1),
  "a stale upstream cache": h => h.age = 601,
  "an impossible date": h => h.records[1].events.data[1].deadline_time = "2033-02-30T20:00:00Z",
  "an expired deadline": h => h.records[0].events[1].deadline_time = date(0),
  "a local timestamp": h => h.records[1].events.data[1].waivers_time = date(37).slice(0,-1)
})) {
  test("fails closed on " + name + " and can recover", async t => {
    const h = harness(t);
    assert.equal((await h.request()).code, 200);
    h.advance(61000);
    change(h);
    const failed = await h.request();
    assert.equal(failed.code, 503);
    assert.deepEqual(failed.body, {});
    h.age = 1;
    h.code = 200;
    h.records = sample();
    assert.equal((await h.request()).code, 503);
    h.advance(16000);
    assert.equal((await h.request()).code, 200);
  });
}
