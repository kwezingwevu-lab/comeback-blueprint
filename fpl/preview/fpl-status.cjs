"use strict";
// Optional private preview. A fixed trio of public, anonymous reads supplies the
// calendar and public match scores only. Never load entries, saved state or players into the response.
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
        valid(now - asOf < maxAge);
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
// The season feed contains every ordered pair once. A truncated JSON array
// must never make a week appear to have fewer fixtures, or to be complete.
function matchRows(teams, season, gw, now) {
  valid(Array.isArray(teams) && teams.length >= 2 && teams.length <= 40 &&
    Array.isArray(season) && season.length === teams.length * (teams.length - 1));
  const codes = new Map();
  for (const team of teams) {
    valid(Number.isSafeInteger(team.id) && team.id > 0 && typeof team.short_name === "string" &&
      /^[A-Z]{3}$/.test(team.short_name));
    codes.set(team.id, team.short_name);
  }
  valid(codes.size === teams.length && new Set(codes.values()).size === teams.length);
  const pairs = new Set(), ids = new Set(), rows = [];
  const validScore = n => Number.isInteger(n) && n >= 0 && n <= 99;
  for (const m of season) {
    const home = codes.get(m.team_h), away = codes.get(m.team_a);
    valid(home && away && home !== away && !pairs.has(home + away));
    valid(Number.isSafeInteger(m.id) && m.id > 0 && !ids.has(m.id));
    valid(m.event === null || (Number.isInteger(m.event) && m.event >= 1 && m.event <= 38));
    pairs.add(home + away);
    ids.add(m.id);
    if (m.event !== gw) continue;

    valid(typeof m.started === "boolean" && typeof m.finished === "boolean");
    valid(m.finished_provisional === undefined || typeof m.finished_provisional === "boolean");
    valid(m.provisional_start_time === undefined || typeof m.provisional_start_time === "boolean");
    if (m.finished || m.finished_provisional) valid(m.started);
    const state = m.finished ? "finished" : m.finished_provisional ? "provisional" :
      m.started ? "live" : "scheduled";
    const kickoff = m.provisional_start_time || m.kickoff_time == null ? null : m.kickoff_time;
    if (kickoff !== null) {
      const time = date(kickoff);
      valid(!m.started || time <= now);
    }
    const homeGoals = m.team_h_score ?? null, awayGoals = m.team_a_score ?? null;
    valid((homeGoals === null && awayGoals === null) ||
      (m.started && validScore(homeGoals) && validScore(awayGoals)));
    // Deliberately copy only these fields. IDs, player stats and upstream
    // metadata must stay server-side, including on malformed responses.
    rows.push({ home, away, kickoff, state, homeGoals, awayGoals });
  }
  valid(rows.length > 0 && rows.length <= 40);
  return rows.sort((a, b) => (a.kickoff || "Z").localeCompare(b.kickoff || "Z"));
}
function summary([classic, draft, season]) {
  const events = classic.value.events, calendar = draft.value.events;
  const now = Date.now(), asOf = Math.min(classic.asOf, draft.asOf, season.asOf);
  const current = one(events, e => e.is_current === true);
  const next = one(events, e => e.is_next === true);
  const gw = current.id;
  valid(Number.isInteger(gw) && gw > 0 && gw < 38 && next.id === gw + 1 &&
    calendar.current === gw && calendar.next === next.id);
  valid(one(events, e => e.id === gw) === current && one(events, e => e.id === next.id) === next);
  const draftCurrent = one(calendar.data, e => e.id === gw);
  const draftNext = one(calendar.data, e => e.id === next.id);
  valid(typeof current.finished === "boolean" && typeof draftCurrent.finished === "boolean" &&
    next.finished === false && draftNext.finished === false && now - asOf < maxAge);
  const closed = Math.max(date(current.deadline_time), date(draftCurrent.deadline_time));
  const waivers = date(draftNext.waivers_time), trades = draftNext.trades_time ?? null;
  valid(trades === null || date(trades) <= waivers);
  valid(closed <= asOf && closed < waivers && waivers <= date(draftNext.deadline_time) &&
    now < date(draftNext.deadline_time) && now < date(next.deadline_time));

  const fixtures = matchRows(classic.value.teams, season.value, gw, now);
  const nextMatch = fixtures.find(m => m.state === "scheduled" && m.kickoff && Date.parse(m.kickoff) > now);
  const total = fixtures.length;
  const started = fixtures.filter(m => m.state !== "scheduled").length;
  const provisional = fixtures.filter(m => m.state === "provisional").length;
  const confirmed = fixtures.filter(m => m.state === "finished").length;
  // Full time ends play. Confirmation also requires both calendars and
  // Classic's data check. None of these flags can publish a new plan.
  return {
    asOf: new Date(asOf).toISOString(), gw, total, started, finished: confirmed + provisional,
    settled: confirmed === total && current.finished && current.data_checked === true && draftCurrent.finished,
    classicDeadline: next.deadline_time,
    draftDeadline: draftNext.deadline_time,
    waivers: draftNext.waivers_time,
    trades, nextKickoff: nextMatch ? nextMatch.kickoff : null, provisional, fixtures
  };
}
let pending, cached, until = 0;
async function load() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 9000);
  try {
    cached = summary(await Promise.all(sources.map(url => read(url, abort.signal))));
    until = Math.min(Date.now() + 60000, Date.parse(cached.asOf) + maxAge,
      Date.parse(cached.classicDeadline), Date.parse(cached.draftDeadline),
      cached.nextKickoff ? Date.parse(cached.nextKickoff) : Infinity);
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
