"use strict";
// Optional private preview. A fixed trio of public, anonymous reads supplies the
// calendar only. Never load entries, saved state or players into the response.
const https = require("node:https");
const agent = new https.Agent({ proxyEnv: process.env, maxSockets: 3 });
const sources = [
  "https://fantasy.premierleague.com/api/bootstrap-static/",
  "https://draft.premierleague.com/api/bootstrap-static",
  "https://fantasy.premierleague.com/api/fixtures/"
];
const maxAge = 10 * 60 * 1000;
const valid = value => { if (!value) throw new Error("Unavailable match data"); };
function date(value) {
  valid(typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(value) &&
    new Date(value).toISOString() === value.slice(0, -1) + ".000Z");
  return Date.parse(value);
}
function read(url, signal) {
  return new Promise((resolve, reject) => {
    // No redirect handling, cookies, client headers or proxy URLs from the request.
    const req = https.get(url, { agent, signal, headers: { Accept: "application/json" } }, async res => {
      try {
        valid(res.statusCode === 200 && /^application\/json\b/i.test(res.headers["content-type"]));
        const now = Date.now(), stamp = Date.parse(res.headers.date);
        const age = Number(res.headers.age || 0);
        valid(Number.isSafeInteger(age) && age >= 0 && stamp <= now + 60000);
        const asOf = Math.min(now, stamp) - age * 1000;
        valid(now - asOf <= maxAge);
        const parts = [];
        let size = 0;
        for await (const part of res) {
          size += part.length;
          valid(size <= 5 * 1024 * 1024);
          parts.push(part);
        }
        valid(res.complete);
        resolve({ value: JSON.parse(Buffer.concat(parts).toString("utf8")), asOf });
      } catch (e) { res.destroy(); reject(e); }
    });
    req.once("error", reject);
  });
}
function one(rows, test) {
  const found = rows.filter(test);
  valid(found.length === 1);
  return found[0];
}
function summary([classic, draft, fixtures]) {
  const events = classic.value.events, calendar = draft.value.events;
  const now = Date.now(), asOf = Math.min(classic.asOf, draft.asOf, fixtures.asOf);
  const current = one(events, e => e.is_current === true);
  const next = one(events, e => e.is_next === true);
  const gw = current.id;
  valid(Number.isInteger(gw) && gw > 0 && gw < 38 && next.id === gw + 1 &&
    calendar.current === gw && calendar.next === next.id);
  const draftCurrent = one(calendar.data, e => e.id === gw);
  const draftNext = one(calendar.data, e => e.id === next.id);
  valid(typeof current.finished === "boolean" && typeof draftCurrent.finished === "boolean" &&
    next.finished === false && draftNext.finished === false && now - asOf <= maxAge);
  const closed = Math.max(date(current.deadline_time), date(draftCurrent.deadline_time));
  const waivers = date(draftNext.waivers_time);
  valid(closed <= asOf && closed < waivers && waivers <= date(draftNext.deadline_time) &&
    now < date(draftNext.deadline_time) && now < date(next.deadline_time));
  const matches = fixtures.value.filter(m => m.event === gw);
  valid(matches.length > 0 && matches.length <= 40 && new Set(matches.map(m => m.id)).size === matches.length);
  let finished = 0, started = 0, confirmed = 0;
  for (const m of matches) {
    valid(Number.isInteger(m.id) && typeof m.started === "boolean" && typeof m.finished === "boolean");
    valid(m.finished_provisional === undefined || typeof m.finished_provisional === "boolean");
    if (m.started) started++;
    // A provisional full-time result ends play but cannot confirm the week.
    if (m.finished || m.finished_provisional) { valid(m.started); finished++; }
    if (m.finished) confirmed++;
  }
  const total = matches.length;
  // Even when every match has finished the weekly snapshot needs both feeds
  // to settle and the regular data pipeline to pass its own gates.
  return {
    asOf: new Date(asOf).toISOString(), gw, total, started, finished,
    settled: confirmed === total && current.finished && draftCurrent.finished,
    classicDeadline: next.deadline_time,
    draftDeadline: draftNext.deadline_time,
    waivers: draftNext.waivers_time
  };
}
let pending, cached, until = 0;
async function load() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 9000);
  try {
    cached = summary(await Promise.all(sources.map(url => read(url, abort.signal))));
    until = Math.min(Date.now() + 60000, Date.parse(cached.asOf) + maxAge,
      Date.parse(cached.classicDeadline), Date.parse(cached.draftDeadline));
  } catch {
    cached = null;
    until = Date.now() + 15000;
  } finally {
    clearTimeout(timer);
    abort.abort();
    pending = null;
  }
  return cached;
}
module.exports = async function status(req, res) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin"
  };
  const send = (code, body) => {
    if (res.destroyed || res.writableEnded) return;
    res.writeHead(code, headers);
    res.end(req.method === "HEAD" ? undefined : JSON.stringify(body));
  };
  if (req.url !== "/fpl/status.json") return send(404, {});
  if (req.method !== "GET" && req.method !== "HEAD") {
    headers.Allow = "GET, HEAD";
    return send(405, {});
  }
  if (req.headers["sec-fetch-site"] && !["same-origin", "none"].includes(req.headers["sec-fetch-site"])) return send(403, {});
  const value = Date.now() < until ? cached : await (pending ||= load());
  send(value ? 200 : 503, value || {});
};
