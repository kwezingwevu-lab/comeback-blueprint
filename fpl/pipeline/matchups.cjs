#!/usr/bin/env node
/* pipeline/matchups.cjs — PRE.matchups: every cup and head-to-head match, week by week, in both games (E-259).

   The manager's asks of 19 Dec 2026: "Make sure that winning every weekly fpl cup and H2H game as well to maximise points
   scoring", then "Include this as a permanent part of the app and GW by GW objectives". The plan's objective stays expected
   points (E-220, E-221): the matches are objectives the app shows and chances, never a reason to re-solve the plan.

   WHAT IT BUILDS. Pure: no draws, no clock, no file read. pipeline/precompute.cjs folds it before the certainty stage,
   which draws the chances.
     classic  his Classic head-to-head leagues and cups (LIVE.matchupFeed, data/fetch_live.cjs). Each week from the next
              deadline to the chip stop (E.CFG.classicEnd) that the feed read opponents for (its window) lists every match:
              the league, the opponent, the opponent's fifteen as it is held (their last published picks, or the week
              before after a free hit, as the month's race holds a rival), the chips they still hold in that week's set,
              and the id of the certainty entry that chances it (c-h2h-<league>-<gw>, c-cup-<league>-<gw>). The later
              fixtures follow with their opponents only, then each league's record: the table's own place, points and
              W-D-L, and the last results. A league whose fixtures the refresh could not read whole is listed in unread
              with its why: none of its matches is listed and its W-D-L is never counted from rows it does not have.
     draft    the Draft head-to-heads (MC.draft): each week to the re-draft with its certainty entry (d-h2h-<gw>, which the
              certainty stage already draws), the later fixtures, and the record from the league table.
   Each half belongs to one game; nothing here adds or compares the two (N3). Team names and entry ids only.

   GUARDS. The Classic half is ok false, with its reason, when data/live.json carries no matchup feed (a refresh made
   before E-259 read none), when the feed could not be read, or when data/live.json is for another gameweek than the
   engine block. The Draft half is ok false when the block carries no Draft league.

     node pipeline/matchups.cjs        prints a summary of both halves from the files in data/ (writes nothing) */
"use strict";
const fs = require("fs"), path = require("path");

const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const fin = (v) => typeof v === "number" && isFinite(v);
const int = (v) => Number.isInteger(v);
const CHIPS = ["wildcard", "freehit", "bboost", "3xc"];
/* How many finished results each league's record lists. A display length, not a fact about the season. */
const RECENT = 5;

/* The game's two chip sets (src/engine.js CHIP_SETS: set 1 to GW19, set 2 GW20 to GW38), read once. */
let CHIP_SETS = null;
function chipSets() {
  if (!CHIP_SETS) { try { CHIP_SETS = require(path.join(__dirname, "..", "src", "engine.js")).CHIP_SETS; } catch (e) { CHIP_SETS = null; } }
  return Array.isArray(CHIP_SETS) ? CHIP_SETS : [{ set: 1, from: 1, to: 19 }, { set: 2, from: 20, to: 38 }];
}
/* The chips an opponent still holds in the set that week g belongs to, or null when their season was not read. Only chips
   played up to the feed's own gameweek count (upTo), so the answer is of the same moment as the fifteen it is held on. */
function chipsLeft(R, g, upTo) {
  if (!isO(R) || !Array.isArray(R.chips)) return null;
  const S = chipSets().find((s) => g >= s.from && g <= s.to);
  if (!S) return null;
  const used = R.chips.filter((c) => isO(c) && int(c.event) && c.event >= S.from && c.event <= S.to && (!int(upTo) || c.event <= upTo)).map((c) => c.name);
  return CHIPS.filter((c) => used.indexOf(c) < 0);
}
const oppOf = (r) => (int(r.opp) ? { entry: r.opp, team: typeof r.team === "string" ? r.team : null } : r.bye ? { bye: true } : { average: true });

/* The fifteen an opponent is held on for a coming week: their last published picks, or the week before after a free hit
   (the free hit's fifteen is for that week only). Null fields and a why when it cannot be held. */
function heldOf(M, F, LIVE, entry) {
  const R = (isO(F.opponents) && F.opponents[String(entry)]) || (isO(LIVE.rivals) && LIVE.rivals[String(entry)]) || null;
  if (!isO(R) || !Array.isArray(R.picks)) return { held: null, R: null, why: "their fifteen was not read" };
  const reverted = R.active_chip === "freehit";
  const picks = reverted ? R.prevPicks : R.picks;
  if (!Array.isArray(picks) || picks.length !== 15) return { held: null, R, why: reverted ? "the fifteen they go back to after their free hit was not read" : "their fifteen was not read" };
  const ids = picks.map((p) => (isO(p) ? p.element : null)), known = ids.filter((id) => int(id) && isO(M.P[id]));
  if (known.length < 11) return { held: null, R, why: "fewer than eleven of their fifteen are players this build knows" };
  return { held: { event: reverted ? (int(R.prevEvent) ? R.prevEvent : null) : (int(R.event) ? R.event : null), reverted, fifteen: ids, unknown: ids.length - known.length }, R, why: null };
}

function classicHalf(M, MC, LIVE) {
  const next = MC.gw.next, horizon = M.CFG.classicEnd;
  const base = { game: "classic", ok: false, why: null, next, horizon, liveAt: isO(LIVE) && typeof LIVE.fetched_at === "string" ? LIVE.fetched_at : null,
    picksEvent: null, team: null, window: null, record: [], weeks: [], later: [], unread: [] };
  // each reason is printed to the manager as "Not drawn in this build: <why>.", so it names no file
  if (!isO(LIVE)) return Object.assign(base, { why: "this build has no live data" });
  const F = LIVE.matchupFeed;
  if (!isO(F)) return Object.assign(base, { why: "this build's live data has no cup or head-to-head feed; the next refresh reads one" });
  if (typeof F.why === "string") return Object.assign(base, { why: "the cup and head-to-head feed could not be read (" + F.why + ")" });
  if (!int(LIVE.next_event)) return Object.assign(base, { why: "the live data names no next gameweek" });
  if (LIVE.next_event !== next) return Object.assign(base, { why: "the live data is for GW" + LIVE.next_event + " and the plan for GW" + next });
  if (!Array.isArray(F.h2h) || !Array.isArray(F.cups) || !isO(F.window)) return Object.assign(base, { why: "the cup and head-to-head feed is not in the shape the checks hold it to" });
  const lastChanced = int(F.window.to) ? Math.min(horizon, F.window.to) : next - 1;
  // a league not read whole is named with its why and none of its rows is used, even where a feed carried some (the snapshot
  // check refuses such a feed first; 19 Dec 2026's second read found this half would have listed them all the same)
  const leagues = F.h2h.map((l) => { const why = typeof l.why === "string" && l.why ? l.why : null;
    return { kind: "h2h", league: { id: l.id, name: l.name }, rows: !why && Array.isArray(l.rows) ? l.rows : [], why }; })
    .concat(F.cups.map((c) => ({ kind: "cup", league: { id: c.league, name: c.name, classic: int(c.classic) ? c.classic : null }, rows: Array.isArray(c.rows) ? c.rows : [], why: null })));
  const weeks = [], later = [];
  for (let g = next; g <= 38; g++) {
    const here = [];
    leagues.forEach((L) => L.rows.filter((r) => isO(r) && r.event === g).forEach((r) => here.push({ L, r })));
    if (!here.length) continue;
    if (g > lastChanced) { later.push({ gw: g, matches: here.map((x) => ({ kind: x.L.kind, league: x.L.league, opp: oppOf(x.r) })) }); continue; }
    weeks.push({ gw: g, matches: here.map((x) => {
      const m = { kind: x.L.kind, league: x.L.league, opp: oppOf(x.r), entry: null, held: null, chipsLeft: null, why: null };
      if (x.L.kind === "cup") m.round = typeof x.r.round === "string" ? x.r.round : null;
      else if (x.r.ko) m.round = typeof x.r.koName === "string" ? x.r.koName : "knockout";
      if (!int(x.r.opp)) { m.why = x.r.bye ? "a bye: no opponent that week" : "against the league's average score that week, which nobody fields, so no chance is drawn"; return m; }
      const H = heldOf(M, F, LIVE, x.r.opp);
      m.chipsLeft = chipsLeft(H.R, g, F.event);
      if (!H.held) { m.why = H.why; return m; }
      m.held = H.held;
      m.entry = (x.L.kind === "cup" ? "c-cup-" : "c-h2h-") + x.L.league.id + "-" + g;
      return m;
    }) });
  }
  const FF = isO(LIVE.forecastFeed) && Array.isArray(LIVE.forecastFeed.h2h) ? LIVE.forecastFeed.h2h : [];
  const resultOf = (r) => ({ gw: r.event, opp: oppOf(r), mine: r.mine, theirs: r.theirs, result: r.result });
  const record = leagues.map((L) => {
    const done = L.rows.filter((r) => isO(r) && r.done && r.result);
    if (L.kind === "cup") {
      const last = L.rows.length ? L.rows[L.rows.length - 1] : null;
      // a won final is the cup won, not a round passed: the round the feed names "Final", or the FPL Cup's own last week
      const final = !!last && (/^final$/i.test(typeof last.round === "string" ? last.round.trim() : "") ||
        (L.league.classic === 314 && isO(F.cupStatus) && int(F.cupStatus.stop) && last.event === F.cupStatus.stop));
      const status = !last ? null : !last.done ? "in" : last.result === "W" ? (final ? "won" : "through") : last.result === "L" ? "out" : null;
      return { kind: "cup", league: L.league, status, results: done.slice(-RECENT).map(resultOf) };
    }
    const T = FF.find((x) => isO(x) && x.id === L.league.id), S0 = T && Array.isArray(T.standings) ? T.standings : [];
    // the table read whole, in part or not at all; the league's size is counted only from a table read whole (19 Dec 2026's second
    // read: a table read in part printed "50th of 50"). The fetcher's tag says which (19 Dec 2026's third read: the league's why also
    // covers a fixture page that failed after the whole table, and a first page that failed left no rows and read "part"); a feed
    // without the tag reads none from no rows and part from rows with any why (a fixture page's error then stands in for the table's own)
    const tag = T && (T.table === "whole" || T.table === "part" || T.table === "none") ? T.table : null;
    const table = !T ? "none" : tag || (!S0.length ? "none" : typeof T.why === "string" && T.why ? "part" : "whole");
    const S = table === "none" ? [] : S0;
    // W-D-L from the table's own row; counted from the fixtures only when they were read whole (an unread league has none)
    const row = S.find((x) => isO(x) && x.entry === F.me.entry) || null, n = (k) => (L.why ? null : done.filter((r) => r.result === k).length);
    return { kind: "h2h", league: L.league, rank: row && int(row.rank) ? row.rank : null, of: table === "whole" && S.length ? S.length : null, table, pts: row && fin(row.total) ? row.total : null,
      w: row && int(row.matches_won) ? row.matches_won : n("W"), d: row && int(row.matches_drawn) ? row.matches_drawn : n("D"), l: row && int(row.matches_lost) ? row.matches_lost : n("L"),
      pf: row && fin(row.points_for) ? row.points_for : null, fromTable: !!row, unread: !!L.why, results: done.slice(-RECENT).map(resultOf) };
  });
  return Object.assign(base, { ok: true, picksEvent: int(F.event) ? F.event : null, team: isO(F.me) && typeof F.me.team === "string" ? F.me.team : null,
    window: { from: F.window.from, to: F.window.to }, record, weeks, later,
    unread: leagues.filter((L) => L.why).map((L) => ({ kind: L.kind, league: L.league, why: L.why })) });
}

function draftHalf(M, MC) {
  const D = isO(MC.draft) ? MC.draft : null, me = D && typeof D.me === "string" ? D.me : null, next = MC.gw.next, horizon = M.CFG.draftEnd;
  // the re-draft's first gameweek, or null once none is left (the bake writes league.redraft null after the last draft): the page
  // says "before the re-draft" only while one is to come (19 Dec 2026's third read)
  const redraft = D && isO(D.league) && isO(D.league.redraft) && int(D.league.redraft.fromGw) ? D.league.redraft.fromGw : null;
  const base = { game: "draft", ok: false, why: null, next, horizon, redraft, team: me, record: null, weeks: [], later: [] };
  if (!D || !me || !Array.isArray(D.matches)) return Object.assign(base, { why: "this build has no Draft league" });
  const mine = D.matches.filter((m) => isO(m) && int(m.gw) && (m.a === me || m.b === me)).sort((x, y) => x.gw - y.gw);
  const opp = (m) => (m.a === me ? m.b : m.a);
  const res = (m) => { const a = m.a === me ? m.ap : m.bp, b = m.a === me ? m.bp : m.ap; return { gw: m.gw, opp: opp(m), mine: a, theirs: b, result: a > b ? "W" : a < b ? "L" : "D" }; };
  const S = Array.isArray(D.standings) ? D.standings : [], st = S.find((s) => isO(s) && s.name === me) || null, done = mine.filter((m) => m.fin);
  const record = { rank: st && int(st.rank) ? st.rank : null, of: S.length || null, table: S.length ? "whole" : "none", pts: st && fin(st.pts) ? st.pts : null,
    w: st && int(st.w) ? st.w : null, d: st && int(st.d) ? st.d : null, l: st && int(st.l) ? st.l : null, pf: st && fin(st.pf) ? st.pf : null,
    results: done.slice(-RECENT).map(res) };
  // the same matches the certainty stage draws (d-h2h-<gw>): unfinished, from the next deadline to the re-draft
  const weeks = mine.filter((m) => !m.fin && m.gw >= next && m.gw <= horizon).map((m) => ({ gw: m.gw, opp: opp(m), entry: "d-h2h-" + m.gw }));
  const later = mine.filter((m) => !m.fin && m.gw > horizon).map((m) => ({ gw: m.gw, opp: opp(m) }));
  return Object.assign(base, { ok: true, record, weeks, later });
}

/* matchups(M, MC, LIVE, log) -> { classic, draft }. M is an engine made from MC (mc_engine.create); only its CFG and P are read.
   Each half is worked out on its own (19 Dec 2026's second read): a half that throws is folded ok false with a plain why and the
   other half stands, where one throw once took both halves and put its raw message, which can name a file, in each. The
   message goes to log when the caller passes one (precompute does), never to the block. */
const HALF_WHY = { classic: "the cup and head-to-head matches could not be worked out in this build", draft: "the head-to-head matches could not be worked out in this build" };
function matchups(M, MC, LIVE, log) {
  if (!isO(M) || !isO(M.CFG) || !isO(M.P) || !isO(MC) || !isO(MC.gw) || !int(MC.gw.next)) {
    const why = "this build has no engine data";
    return { classic: { game: "classic", ok: false, why, record: [], weeks: [], later: [] }, draft: { game: "draft", ok: false, why, record: null, weeks: [], later: [] } };
  }
  const half = (game, work) => {
    try { return work(); } catch (e) {
      if (typeof log === "function") log("the " + game + " half of the matches could not be worked out: " + String(e && e.message || e).split("\n")[0].slice(0, 200));
      return { game, ok: false, why: HALF_WHY[game], record: game === "classic" ? [] : null, weeks: [], later: [] };
    }
  };
  return { classic: half("classic", () => classicHalf(M, MC, LIVE)), draft: half("draft", () => draftHalf(M, MC)) };
}

module.exports = { matchups, chipsLeft, RECENT, CHIPS };

if (require.main === module) {
  const ROOT = path.join(__dirname, "..");
  const rd = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
  const MC = rd("data/mc_data.json"), LIVE = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : rd("data/live.json");
  const M = require(path.join(ROOT, "src", "mc_engine.js")).create(MC), R = matchups(M, MC, LIVE);
  const C = R.classic, D = R.draft;
  console.log("Classic: " + (C.ok ? C.weeks.map((w) => "GW" + w.gw + " " + w.matches.map((m) => (m.kind === "cup" ? "cup " : "") + (m.opp.team || (m.opp.average ? "average" : "bye")) + (m.entry ? "" : " (" + m.why + ")")).join(", ")).join(" · ") +
    " · later " + C.later.length + " weeks" : "not built: " + C.why));
  console.log("Draft: " + (D.ok ? D.weeks.map((w) => "GW" + w.gw + " " + w.opp).join(" · ") + " · later " + D.later.length + " weeks · record " + (D.record.rank + " of " + D.record.of) : "not built: " + D.why));
}
