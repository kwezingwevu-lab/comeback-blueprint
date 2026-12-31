"use strict";
// Run on its own with node --test preview/status.test.cjs. No requests leave this process.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Readable } = require("node:stream");
const { EventEmitter } = require("node:events");
const https = require("node:https");
const clock = Date.UTC(2032, 11, 31, 12, 0, 0);
const date = hours => new Date(clock + hours * 3600000).toISOString().replace(".000Z", "Z");
const sample = () => [
  { events: [
    { id: 6, is_current: true, deadline_time: date(-20), finished: false },
    { id: 7, is_next: true, deadline_time: date(60), finished: false }
  ], elements: ["never returned"] },
  { events: { current: 6, next: 7, data: [
    { id: 6, deadline_time: date(-20), finished: false },
    { id: 7, deadline_time: date(59), waivers_time: date(37), finished: false }
  ] } },
  [
    { id: 1, event: 6, started: true, finished: true },
    { id: 2, event: 6, started: true, finished: false },
    { id: 3, event: 6, started: false, finished: false },
    { id: 4, event: 5, started: true, finished: true }
  ]
];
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
    settled: false, classicDeadline: date(60), draftDeadline: date(59), waivers: date(37)
  });
  await h.request();
  assert.deepEqual(h.calls, urls);
  h.advance(60000);
  await h.request();
  assert.equal(h.calls.length, 6);
});
test("calendar status requires every result and both final flags", async t => {
  const h = harness(t);
  for (const f of h.records[2]) f.started = f.finished = true;
  h.records[0].events[0].finished = true;
  assert.equal((await h.request()).body.settled, false);
  h.records[1].events.data[0].finished = true;
  h.records[2][0].finished = false;
  h.records[2][0].finished_provisional = true;
  h.advance(61000);
  const provisional = (await h.request()).body;
  assert.equal(provisional.finished, provisional.total);
  assert.equal(provisional.settled, false);
  h.records[2][0].finished = true;
  h.advance(61000);
  assert.equal((await h.request()).body.settled, true);
});
for (const [name, change] of Object.entries({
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
