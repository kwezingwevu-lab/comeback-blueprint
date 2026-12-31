#!/usr/bin/env node
/*
 * fetch_live.cjs — pulls the public FPL classic + draft APIs into data/live.json
 * in the exact CONTRACT.md §3 shape. Node 22, global fetch, no dependencies.
 *
 *   node data/fetch_live.cjs                 network build
 *   node data/fetch_live.cjs --draft-league X  also pull the draft league X: its teams,
 *                                            ownership, rosters, free agents, fixtures
 *                                            and table. X may be a league id, a draft
 *                                            entry id, or the address of either — a bare
 *                                            number is tried as a league first, then as
 *                                            an entry. Without it the draft block keeps
 *                                            today's shape with every league field empty.
 *   node data/fetch_live.cjs --offline DIR   same code path, but every URL is
 *                                            answered from a snapshot folder:
 *                                            bootstrap.json fixtures_all.json live{gw}.json
 *                                            entry.json history.json picks{gw}.json
 *                                            leagues/{id}.json (page 1) rivals/{entry}.json
 *                                            leagues/{id}_phase{phase}_page{page}.json (when due)
 *                                            rival_history/{entry}.json (optional: a snapshot
 *                                            without it ships rivals with no history)
 *                                            draft_bootstrap.json draft_game.json
 *   node data/fetch_live.cjs --out PATH      write somewhere other than data/live.json
 *
 * Rules honoured here (CLAUDE.md A2, D1, D4; CONTRACT §3):
 *  - ep_this / ep_next are never read and never written (the output is grepped for "ep_").
 *  - Nothing account-touching is called (no /my-team/, /transfers/, no login).
 *  - The deadline is never hard-coded: next_event / deadline come from events[].is_next.
 *  - Numeric strings become numbers; prices stay in tenths (integers).
 *  - Polite: at most 6 requests in flight, 3 retries with backoff on 429 / 5xx / network.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { gamePhases } = require("../pipeline/bake.js");
const monthTables = require("../pipeline/month_standings.cjs");
const { scrubNames } = require("./scrub.cjs");
const ENGINE = require("../src/engine.js");                 // draftLeagueInput: one parser, not two
const { shapeDraftLeague, emptyDraftLeague } = require("./draft_league.cjs");

const ENTRY = 3546875;
const CLASSIC = "https://fantasy.premierleague.com/api";
const DRAFT = "https://draft.premierleague.com/api";
// The six winnable leagues (CONTRACT §3, T0 from entry/3546875 on 11 Sep 2026).
const LEAGUE_IDS = [1314671, 1683215, 26474, 512557, 989793, 512550];
const MAX_FT = 5;            // free transfers bank to 5 (max_extra_free_transfers 4)
const CONCURRENCY = 6;
const RETRIES = 3;

// ---------------------------------------------------------------- CLI
const argv = process.argv.slice(2);
function argOf(flag) { const i = argv.indexOf(flag); return i >= 0 ? argv[i + 1] : null; }
const OFFLINE_DIR = argOf("--offline");
const OUT = argOf("--out") || path.join(__dirname, "live.json");
const STATE_PATH = argOf("--state") || path.join(__dirname, "..", "state", "kwezi.json");

// The draft league id: the command line first, then state/kwezi.json. Never invented — when
// neither carries one the draft block ships with every league field empty and the app says so.
function savedDraft() {
  try {
    const st = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    const d = st && st.draft && typeof st.draft === "object" ? st.draft : {};
    return { league_id: d.league_id || null, entry_id: d.entry_id || null, input: typeof d.league_input === "string" ? d.league_input : null };
  } catch (e) { return { league_id: null, entry_id: null, input: null }; }
}
const SAVED = savedDraft();
const DRAFT_INPUT = argOf("--draft-league") || SAVED.input || (SAVED.league_id ? String(SAVED.league_id) : null);
const DRAFT_ENTRY_ARG = argOf("--draft-entry") || (SAVED.entry_id ? String(SAVED.entry_id) : null);

// ---------------------------------------------------------------- transport
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Offline: map a URL to a snapshot file. Same getJSON() code path as the network.
function offlineFile(url) {
  const u = new URL(url);
  const p = u.pathname.replace(/\/+$/, "");
  let m;
  if (u.host === "draft.premierleague.com") {
    if (p === "/api/bootstrap-static") return "draft_bootstrap.json";
    if (p === "/api/game") return "draft_game.json";
    if ((m = p.match(/^\/api\/league\/(\d+)\/details$/))) return `league_${m[1]}_details.json`;
    if ((m = p.match(/^\/api\/league\/(\d+)\/element-status$/))) return `league_${m[1]}_status.json`;
    if ((m = p.match(/^\/api\/entry\/(\d+)\/public$/))) return `entry_${m[1]}_public.json`;
    if ((m = p.match(/^\/api\/entry\/(\d+)\/event\/(\d+)$/))) return `entry_${m[1]}_event_${m[2]}.json`;
  } else {
    if (p === "/api/bootstrap-static") return "bootstrap.json";
    if (p === "/api/fixtures") return "fixtures_all.json";
    if ((m = p.match(/^\/api\/event\/(\d+)\/live$/))) return `live${m[1]}.json`;
    if (p === `/api/entry/${ENTRY}`) return "entry.json";
    if (p === `/api/entry/${ENTRY}/history`) return "history.json";
    if ((m = p.match(/^\/api\/entry\/(\d+)\/history$/))) return path.join("rival_history", `${m[1]}.json`);
    if ((m = p.match(/^\/api\/entry\/(\d+)\/event\/(\d+)\/picks$/))) {
      return Number(m[1]) === ENTRY ? `picks${m[2]}.json` : path.join("rivals", `${m[1]}.json`);
    }
    if ((m = p.match(/^\/api\/leagues-classic\/(\d+)\/standings$/))) {
      const page = Number(u.searchParams.get("page_standings") || 1);
      const phase = u.searchParams.get("phase");
      if (phase && /^\d+$/.test(phase)) return path.join("leagues", `${m[1]}_phase${phase}_page${page}.json`);
      if (page !== 1) throw new Error(`offline snapshot has only page 1 of league ${m[1]}`);
      return path.join("leagues", `${m[1]}.json`);
    }
    // E-259: a head-to-head league's table and the entry's fixtures, page 1 of each (optional: without them the matchup
    // feed carries no head-to-head rows and says so)
    if ((m = p.match(/^\/api\/leagues-h2h\/(\d+)\/standings$/))) {
      if (Number(u.searchParams.get("page_standings") || 1) !== 1) throw new Error(`offline snapshot has only page 1 of head-to-head league ${m[1]}`);
      return path.join("h2h", `${m[1]}_standings.json`);
    }
    if ((m = p.match(/^\/api\/leagues-h2h-matches\/league\/(\d+)$/))) {
      if (Number(u.searchParams.get("page") || 1) !== 1) throw new Error(`offline snapshot has only page 1 of head-to-head fixtures ${m[1]}`);
      return path.join("h2h", `${m[1]}_matches.json`);
    }
  }
  throw new Error(`no offline mapping for ${url}`);
}

function monthURL(id, phase, page) {
  return `${CLASSIC}/leagues-classic/${id}/standings/?page_standings=${page}&phase=${phase}`;
}

async function getJSON(url) {
  if (OFFLINE_DIR) {
    const f = path.join(OFFLINE_DIR, offlineFile(url));
    return JSON.parse(fs.readFileSync(f, "utf8"));
  }
  let lastErr;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt) await sleep(600 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250));
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "fpl-mission-control/87 (data refresh; node 22)", accept: "application/json" },
        signal: AbortSignal.timeout(30000),
      });
      if (res.status === 429 || res.status >= 500) { lastErr = new Error(`HTTP ${res.status} ${url}`); continue; }
      if (!res.ok) { const e = new Error(`HTTP ${res.status} ${url}`); e.status = res.status; throw e; }
      return await res.json();
    } catch (e) {
      if (e.status && e.status < 500 && e.status !== 429) throw e;   // 4xx other than 429: do not retry
      lastErr = e;
    }
  }
  throw lastErr;
}

// Small pool: run tasks with at most CONCURRENCY in flight, preserving order of results.
async function pool(items, worker) {
  const out = new Array(items.length);
  let next = 0;
  async function lane() {
    while (next < items.length) { const i = next++; out[i] = await worker(items[i], i); }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, lane));
  return out;
}

// ---------------------------------------------------------------- helpers
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));
const r2 = (x) => Math.round(x * 100) / 100;

function shapeElement(e) {
  return {
    id: e.id, code: e.code, web_name: e.web_name, team: e.team, element_type: e.element_type,
    now_cost: e.now_cost, cost_change_event: e.cost_change_event, cost_change_start: e.cost_change_start,
    selected_by_percent: num(e.selected_by_percent), status: e.status, news: e.news || "",
    chance: e.chance_of_playing_next_round === null || e.chance_of_playing_next_round === undefined ? null : Number(e.chance_of_playing_next_round),
    total_points: e.total_points, minutes: e.minutes, starts: e.starts,
    xg: num(e.expected_goals), xa: num(e.expected_assists), xgc: num(e.expected_goals_conceded),
    dc: e.defensive_contribution, bps: e.bps, ict: num(e.ict_index), form: num(e.form),
    goals: e.goals_scored, assists: e.assists, cs: e.clean_sheets, gc: e.goals_conceded,
    bonus: e.bonus, yc: e.yellow_cards, rc: e.red_cards, og: e.own_goals,
    pen_miss: e.penalties_missed, pen_save: e.penalties_saved, saves: e.saves,
    transfers_in_event: e.transfers_in_event, transfers_out_event: e.transfers_out_event,
  };
}

// Fixed 20-slot order (CONTRACT §3):
// [min,starts,pts,xg,xa,xgc,dc,bps,ict,goals,assists,cs,gc,bonus,yc,rc,og,pen_miss,pen_save,saves]
function gwRow(s) {
  return [
    s.minutes, s.starts, s.total_points, num(s.expected_goals), num(s.expected_assists), num(s.expected_goals_conceded),
    s.defensive_contribution, s.bps, num(s.ict_index), s.goals_scored, s.assists, s.clean_sheets, s.goals_conceded,
    s.bonus, s.yellow_cards, s.red_cards, s.own_goals, s.penalties_missed, s.penalties_saved, s.saves,
  ];
}

// Per-fixture team xG = Σ player expected_goals attributed to the fixture(s) in the
// player's "explain" blocks. The live stats are per-GW, so in a double gameweek a
// player's xG is split across his fixtures in proportion to the minutes each explain
// block reports (single-fixture weeks: the whole figure goes to that fixture).
// A player's side is read from the fixture's own stats blocks first (the bps block lists
// everyone who played), so a player who has since changed clubs (Konsa AVL→ARS, N.Jackson
// CHE→AVL) is credited to the club he played for that week; the current bootstrap team is
// only the fallback.
function fixtureXg(liveElements, fixtureById, teamOf, sideByFixture) {
  const out = {};
  for (const el of liveElements) {
    const xg = num(el.stats && el.stats.expected_goals) || 0;
    const ex = Array.isArray(el.explain) ? el.explain : [];
    if (!xg || !ex.length) continue;
    const mins = ex.map((b) => { const m = (b.stats || []).find((s) => s.identifier === "minutes"); return m ? Number(m.value) || 0 : 0; });
    const tot = mins.reduce((a, b) => a + b, 0);
    ex.forEach((b, i) => {
      const fx = fixtureById.get(b.fixture);
      if (!fx) return;
      const share = ex.length === 1 ? 1 : tot > 0 ? mins[i] / tot : 1 / ex.length;
      const known = sideByFixture.get(fx.id);
      let side = known ? known.get(el.id) || null : null;
      if (!side) { const team = teamOf.get(el.id); side = team === fx.team_h ? "h" : team === fx.team_a ? "a" : null; }
      if (!side) return;
      const key = String(fx.id);
      out[key] = out[key] || { h: 0, a: 0 };
      out[key][side] += xg * share;
    });
  }
  for (const k of Object.keys(out)) { out[k].h = r2(out[k].h); out[k].a = r2(out[k].a); }
  return out;
}

// ft_available — derivation (CLAUDE.md B2; CONTRACT §3):
//   GW1 has unlimited transfers and is excluded. Entering GW2 the manager holds 1 FT.
//   Each later GW adds 1, capped at MAX_FT (5). Transfers made in a GW consume FTs
//   first (min(event_transfers, held)); anything beyond that was a paid hit and does
//   not reduce the bank further. On a wildcard / free-hit GW the transfers are free
//   and the held count carries through untouched: nothing spent, nothing added
//   (E-099, E-246). The value returned is what is
//   available for the event AFTER the last one in history.current (the next deadline).
//   Kwezi 11 Sep 2026: GW2 1 (0 used) → GW3 2 (0 used) → GW4 3.
function deriveFt(history) {
  const rows = [...(history.current || [])].sort((a, b) => a.event - b.event);
  const chipAt = new Map((history.chips || []).map((c) => [c.event, c.name]));
  let held = 1;                                   // available at GW2
  for (const row of rows) {
    if (row.event < 2) continue;
    const chip = chipAt.get(row.event);
    // E-246 (16 Dec 2026): a wildcard or free hit week keeps the count exactly as it was. Nothing is spent and no extra
    // one arrives (E-099's rule; pipeline/bake.js ftLedger and src/engine.js ftAvailable already held it). This copy still
    // added the week's arrival, so after the GW15 Free Hit the snapshot said 2 where the game gives 1.
    if (chip === "wildcard" || chip === "freehit") continue;
    const free = Math.min(Number(row.event_transfers) || 0, held);
    held = Math.min(MAX_FT, held - free + 1);     // roll into the next event
  }
  return held;
}

// ---------------------------------------------------------------- main
// ---------------------------------------------------------------- matchup feed (E-259)
// The manager's asks of 19 Dec 2026: "winning every weekly fpl cup and H2H game as well to maximise points scoring", then
// "include this as a permanent part of the app and GW by GW objectives". What it carries:
//  - h2h: each head-to-head league of the entry (entry.leagues.h2h) with the entry's own fixture rows, mapped from the rows
//    the forecast feed already read (no new request);
//  - cups: entry.leagues.cup_matches (already fetched), grouped by cup league and tied to the classic league whose cup it
//    is (Overall's cup_league is the FPL Cup);
//  - opponents: the last published fifteen, the fifteen before a free hit, and the season (points, hit cost, chips) of
//    each opponent from next_event to three weeks on (never past 38) whom LIVE.rivals does not already carry, in the
//    rivals' own record, so the engine holds both the same way.
// Kept: entry ids, team names, points and results. entry_N_player_name (a manager's own name) is never read, and the
// payload passes the scrubber with everything else. Pure apart from X.get, so qa/matchups.cjs runs it on fixtures.
// A name is kept whole up to 80 characters, never cut inside a character, and without the feed's own U+FFFD marks (two
// team names in one league carry one where an emoji did not survive the feed).
const matchText = (v) => { if (typeof v !== "string") return null; const t = Array.from(v.replace(/\uFFFD/g, "")).slice(0, 80).join("").trim(); return t || null; };
const matchInt = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Math.trunc(Number(v)));
/* Every page of one league's fixtures for the entry, at most maxPages (E-259): { rows, whole }. whole is true only when the
   last page read says there is no next one, so a league of more pages than the cap reaches the matchup feed as not read
   whole, never as a league whose later fixtures do not exist. onPage sees each page's results as they arrive (the forecast
   feed's own list of his fixtures); a page that cannot be read rejects, as the loop it replaces threw. */
async function readFixturePages(getPage, maxPages, onPage) {
  const rows = [];
  for (let mp = 1; ; mp++) {
    const M = await getPage(mp);
    if (Array.isArray(M.results)) rows.push(...M.results);
    if (onPage) onPage(M.results || []);
    if (!M.has_next) return { rows, whole: true };
    if (mp >= maxPages) return { rows, whole: false };
  }
}

/* One head-to-head league for the forecast feed (E-259; lifted out of the refresh on 19 Dec 2026's fourth read, so a suite runs the
   code the refresh runs): its table, at most ten pages of it, and his own fixtures, at most three pages. getF reads one address, entry
   is his entry id and base the API's root. Returns { out, raw, warning }: out is the league's entry in the forecast feed; raw its fixture
   rows when every fixture page was read (for the matchup feed only: they hold the managers' names beside the team names and are never
   written as they are), otherwise null; warning the line for the refresh's warnings, or null. out.table says how much of the table was
   read: "whole" (read to its last page, a table with no row included), "part" (rows read, then the stop at ten pages or a later page
   that failed) or "none" (stopped before any row was read: a page failed before any held a row, or ten pages held none). It is set
   when the table's own reading ends, so a fixture page that fails afterwards leaves it (19 Dec 2026's third read), and that page's
   error is added to the table's own why, never put in its place (the fourth read: after the ten-page stop it replaced it). */
async function readH2hLeague(lg, getF, entry, base) {
  const out = { id: lg.id, name: lg.name || String(lg.id), start: Number(lg.start_event) || 1, ko: null, standings: [], mine: [] };
  let tableDone = false, raw = null, warning = null;
  try {
    let page = 1;
    for (;;) {
      const S = await getF(`${base}/leagues-h2h/${lg.id}/standings/?page_standings=${page}`);
      if (page === 1 && S.league) { out.ko = Number(S.league.ko_rounds) || null; out.start = Number(S.league.start_event) || out.start; }
      out.standings = out.standings.concat((S.standings && S.standings.results || []).map((r) => ({ entry: r.entry === null || r.entry === undefined ? null : Number(r.entry),
        entry_name: r.entry_name, rank: r.rank, total: r.total, points_for: r.points_for, matches_played: r.matches_played, matches_won: r.matches_won, matches_drawn: r.matches_drawn, matches_lost: r.matches_lost })));
      if (!S.standings || !S.standings.has_next) break;
      if (++page > 10) { out.why = "stopped at ten pages of its table"; break; }
    }
    out.table = !out.why ? "whole" : out.standings.length ? "part" : "none"; tableDone = true;
    const FX = await readFixturePages((mp) => getF(`${base}/leagues-h2h-matches/league/${lg.id}/?page=${mp}&entry=${entry}`), 3, (results) => {
      out.mine = out.mine.concat(results.filter((m) => Number.isInteger(m.event)).map((m) => {
        const mineIs1 = Number(m.entry_1_entry) === entry, opp = mineIs1 ? m.entry_2_entry : m.entry_1_entry;
        return { event: m.event, opp: opp === null || opp === undefined ? null : Number(opp), bye: !!m.is_bye, ko: !!m.is_knockout }; })); });
    // the matchup feed takes a league's fixtures only when every page was read; a league read in part, or not at all, reaches it
    // with none and is named there as unread (buildMatchupFeed), never as a league with no matches
    if (FX.whole) raw = FX.rows;
  } catch (e) {
    out.why = out.why ? out.why + "; " + e.message : e.message;
    if (!tableDone) out.table = out.standings.length ? "part" : "none";
    warning = `forecast feed: head-to-head league ${lg.id}: ${e.message}`;
  }
  return { out, raw, warning };
}

async function buildMatchupFeed(X) {
  const ENTRY_ID = Number(X.entryId), warnings = [];
  const B = X.bootstrap || {}, E = X.entry || {}, L = E.leagues || {};
  const cur = Number.isInteger(X.current_event) ? X.current_event : null;
  const nxt = Number.isInteger(X.next_event) ? X.next_event : null;
  const finished = new Set((Array.isArray(B.events) ? B.events : []).filter((e) => e && e.finished && Number.isInteger(e.id)).map((e) => e.id));
  let requests = 0;
  const get = async (url) => { requests++; return X.get(url); };
  const sideOf = (r) => (matchInt(r.entry_1_entry) === ENTRY_ID ? 1 : matchInt(r.entry_2_entry) === ENTRY_ID ? 2 : 0);
  const mapRow = (r, kind) => {
    const s = sideOf(r), o = s === 1 ? 2 : 1, ev = matchInt(r.event), done = finished.has(ev);
    const opp = matchInt(r[`entry_${o}_entry`]);
    let result = null;
    if (done) {
      const w = matchInt(r.winner);
      if (w !== null && (w === ENTRY_ID || (w === s && opp !== s))) result = "W";
      else if (w !== null && (w === opp || w === o)) result = "L";
      else if (Number(r[`entry_${s}_win`]) === 1) result = "W";
      else if (Number(r[`entry_${s}_draw`]) === 1) result = "D";
      else if (Number(r[`entry_${s}_loss`]) === 1) result = "L";
      if (kind === "cup" && result === "D") result = null;   // a cup tie is settled by its tie-breaks, never drawn
    }
    const base = { event: ev, opp, team: opp === null ? null : matchText(r[`entry_${o}_name`]), bye: !!r.is_bye };
    const tail = { done, mine: done ? matchInt(r[`entry_${s}_points`]) : null, theirs: done ? matchInt(r[`entry_${o}_points`]) : null, result };
    return kind === "cup" ? Object.assign(base, { round: matchText(r.knockout_name) }, tail)
      : Object.assign(base, { ko: !!r.is_knockout, koName: r.is_knockout ? matchText(r.knockout_name) : null }, tail);
  };
  const ownRows = (rows, kind) => {
    const seen = new Set(), out = [];
    for (const r of Array.isArray(rows) ? rows : []) {
      if (!r || typeof r !== "object" || !sideOf(r) || !Number.isInteger(matchInt(r.event))) continue;
      const key = r.id !== undefined && r.id !== null ? String(r.id) : `${r.league}:${r.event}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(mapRow(r, kind));
    }
    return out.sort((a, b) => a.event - b.event);
  };

  const h2hLeagues = (Array.isArray(L.h2h) ? L.h2h : []).filter((l) => l && Number.isInteger(l.id));
  // a league whose fixtures were not read whole carries a why and no rows, so the app names it as unread and never counts a
  // record or a week's matches from rows it does not have (19 Dec 2026's first read: a failed read printed "0 won, 0 drawn, 0 lost")
  const h2h = h2hLeagues.map((l) => {
    const name = matchText(l.name) || String(l.id), raw = X.h2hRaw && typeof X.h2hRaw === "object" ? X.h2hRaw[l.id] : undefined;
    if (!Array.isArray(raw)) { warnings.push(`head-to-head league ${l.id}: its fixtures were not read whole`); return { id: l.id, name, rows: [], why: "its fixtures could not be read in this refresh" }; }
    return { id: l.id, name, rows: ownRows(raw, "h2h") };
  });
  const cupRaw = [].concat(Array.isArray(L.cup_matches) ? L.cup_matches : [], L.cup && Array.isArray(L.cup.matches) ? L.cup.matches : []);
  const cupIds = [...new Set(cupRaw.map((r) => r && matchInt(r.league)).filter((x) => x !== null))].sort((a, b) => a - b);
  const classicOf = (cid) => (Array.isArray(L.classic) ? L.classic : []).find((c) => c && matchInt(c.cup_league) === cid) || null;
  const cups = cupIds.map((cid) => {
    const c = classicOf(cid);
    return { league: cid, classic: c ? matchInt(c.id) : null, name: c ? matchText(c.name) : null, rows: ownRows(cupRaw.filter((r) => r && matchInt(r.league) === cid), "cup") };
  });
  const gs = B.game_settings || {}, cs = L.cup && L.cup.status ? L.cup.status : {};
  const cupStatus = { start: matchInt(gs.cup_start_event_id), stop: matchInt(gs.cup_stop_event_id), qualifying: matchText(gs.cup_qualifying_method),
    type: matchText(gs.cup_type), qualification_event: matchInt(cs.qualification_event), qualification_state: matchText(cs.qualification_state),
    qualification_rank: matchInt(cs.qualification_rank), qualification_numbers: matchInt(cs.qualification_numbers) };

  // The opponents to read: every fixture of the window, head-to-head and cup, whose opponent the six leagues do not carry.
  const from = nxt !== null ? nxt : cur, to = from === null ? null : Math.min(38, from + 3);
  const rivals = X.rivals || {};
  const inWindow = (r) => from !== null && r.event >= from && r.event <= to && r.opp !== null && r.opp !== ENTRY_ID && !rivals[String(r.opp)];
  const oppIds = [...new Set(h2h.flatMap((l) => l.rows).concat(cups.flatMap((c) => c.rows)).filter(inWindow).map((r) => r.opp))].sort((a, b) => a - b);
  const opponents = {};
  if (cur !== null && oppIds.length) {
    const shape = (P) => P.picks.map((p) => ({ element: p.element, is_captain: !!p.is_captain, multiplier: p.multiplier, position: p.position }));
    const got = await pool(oppIds, async (oid) => {
      let P;
      try { P = await get(`${CLASSIC}/entry/${oid}/event/${cur}/picks/`); }
      catch (e) { warnings.push(`opponent ${oid} GW${cur} picks: ${e.message}`); return null; }
      if (!P || !Array.isArray(P.picks)) { warnings.push(`opponent ${oid} GW${cur} picks: no picks in the reply`); return null; }
      const rec = { event: cur, active_chip: typeof P.active_chip === "string" ? P.active_chip : null, picks: shape(P) };
      if (rec.active_chip === "freehit" && cur > 1) {
        try { const Q = await get(`${CLASSIC}/entry/${oid}/event/${cur - 1}/picks/`); if (Q && Array.isArray(Q.picks)) { rec.prevEvent = cur - 1; rec.prevPicks = shape(Q); } }
        catch (e) { warnings.push(`opponent ${oid} GW${cur - 1} picks (free hit): ${e.message}`); }
      }
      try {
        const H = await get(`${CLASSIC}/entry/${oid}/history/`);
        if (H && Array.isArray(H.current)) {
          rec.gws = H.current.filter((c) => Number.isInteger(c.event)).map((c) => [c.event, Number(c.points) || 0, Number(c.event_transfers_cost) || 0]);
          rec.chips = (Array.isArray(H.chips) ? H.chips : []).filter((c) => c && typeof c.name === "string" && Number.isInteger(c.event)).map((c) => ({ name: c.name, event: c.event }));
        }
      } catch (e) { warnings.push(`opponent ${oid} history: ${e.message}`); }
      return [oid, rec];
    });
    for (const x of got) if (x) opponents[String(x[0])] = x[1];
  }
  return { at: X.at || null, event: cur, me: { entry: ENTRY_ID, team: matchText(E.name) }, h2h, cups, cupStatus, opponents,
    window: { from, to }, requests, warnings };
}

async function main() {
  const fetched_at = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const warnings = [];

  const [bootstrap, fixturesRaw, entry, history, draftBoot, draftGame] = await Promise.all([
    getJSON(`${CLASSIC}/bootstrap-static/`),
    getJSON(`${CLASSIC}/fixtures/`),
    getJSON(`${CLASSIC}/entry/${ENTRY}/`),
    getJSON(`${CLASSIC}/entry/${ENTRY}/history/`),
    getJSON(`${DRAFT}/bootstrap-static`),
    getJSON(`${DRAFT}/game`),
  ]);

  const events = bootstrap.events.map((e) => ({
    id: e.id, name: e.name, deadline_time: e.deadline_time, is_current: !!e.is_current, is_next: !!e.is_next,
    finished: !!e.finished, average_entry_score: e.average_entry_score,
  }));
  const nextEv = events.find((e) => e.is_next) || null;
  const curEv = events.find((e) => e.is_current) || null;
  const next_event = nextEv ? nextEv.id : null;
  const current_event = curEv ? curEv.id : (entry.current_event || null);
  const finishedIds = events.filter((e) => e.finished).map((e) => e.id);

  const teams = bootstrap.teams.map((t) => ({ id: t.id, short_name: t.short_name, name: t.name }));
  const elements = bootstrap.elements.map(shapeElement);
  const teamOf = new Map(bootstrap.elements.map((e) => [e.id, e.team]));

  const fixtures = fixturesRaw.map((f) => ({
    id: f.id, event: f.event, team_h: f.team_h, team_a: f.team_a,
    team_h_difficulty: f.team_h_difficulty, team_a_difficulty: f.team_a_difficulty,
    finished: !!f.finished, started: !!f.started, kickoff_time: f.kickoff_time,
    team_h_score: f.team_h_score, team_a_score: f.team_a_score,
  }));
  const fixtureById = new Map(fixtures.map((f) => [f.id, f]));
  // element -> "h"|"a" per fixture, from the fixture stats blocks (goals, bps, ...)
  const sideByFixture = new Map();
  for (const f of fixturesRaw) {
    const m = new Map();
    for (const blk of f.stats || []) {
      for (const x of blk.h || []) m.set(x.element, "h");
      for (const x of blk.a || []) m.set(x.element, "a");
    }
    if (m.size) sideByFixture.set(f.id, m);
  }

  // Finished GWs: event/{gw}/live/
  const gw = {};
  const lives = await pool(finishedIds, (id) => getJSON(`${CLASSIC}/event/${id}/live/`));
  finishedIds.forEach((id, i) => {
    const els = {};
    for (const el of lives[i].elements) {
      if (!el.stats || !(Number(el.stats.minutes) > 0)) continue;   // 0-minute players omitted
      els[String(el.id)] = gwRow(el.stats);
    }
    gw[String(id)] = { elements: els, fixture_xg: fixtureXg(lives[i].elements, fixtureById, teamOf, sideByFixture) };
  });

  // Kwezi's picks GW1..current
  const pickGws = [];
  for (let g = 1; g <= (current_event || 0); g++) pickGws.push(g);
  const pickRaw = await pool(pickGws, (g) => getJSON(`${CLASSIC}/entry/${ENTRY}/event/${g}/picks/`));
  const picks = {};
  pickGws.forEach((g, i) => {
    picks[String(g)] = {
      active_chip: pickRaw[i].active_chip === undefined ? null : pickRaw[i].active_chip,
      picks: pickRaw[i].picks.map((p) => ({ element: p.element, position: p.position, multiplier: p.multiplier, is_captain: !!p.is_captain, is_vice_captain: !!p.is_vice_captain })),
    };
  });

  // Leagues: follow has_next paging
  const leagues = [];
  const rivalIds = new Set();
  for (const id of LEAGUE_IDS) {
    let page = 1, name = null, results = [];
    for (;;) {
      const L = await getJSON(`${CLASSIC}/leagues-classic/${id}/standings/?page_standings=${page}`);
      name = name || (L.league && L.league.name) || String(id);
      results = results.concat(L.standings.results);
      if (!L.standings.has_next) break;
      page++;
      if (page > 50) { warnings.push(`league ${id}: stopped paging at 50`); break; }
    }
    const me = results.find((r) => r.entry === ENTRY);
    leagues.push({
      id, name, size: results.length,
      rank: me ? me.rank : null, last_rank: me ? me.last_rank : null,
      // No player_name. Rival managers' personal names are never committed (v110 §1.5,
      // ERRORS.md E-085); the entry id and the team name are what the app needs.
      standings: results.map((r) => ({ entry: r.entry, entry_name: r.entry_name, total: r.total, rank: r.rank })),
    });
    for (const r of results) if (r.entry !== ENTRY) rivalIds.add(r.entry);
  }

  // E-288. Fetch just the months the ledger can now settle. A failed check
  // stops this pull before live.json is replaced.
  const due = monthTables.tasks(__dirname, bootstrap.events, gamePhases(bootstrap).months);
  await monthTables.fetchMonths(due, leagues, ENTRY, history, (id, phase, page) =>
    getJSON(monthURL(id, phase, page)));

  // Rivals' picks for the current (last finished) event
  const rivals = {};
  const rivalList = [...rivalIds].sort((a, b) => a - b);
  const rivalRaw = await pool(rivalList, async (rid) => {
    try { return await getJSON(`${CLASSIC}/entry/${rid}/event/${current_event}/picks/`); }
    catch (e) { warnings.push(`rival ${rid}: ${e.message}`); return null; }
  });
  rivalList.forEach((rid, i) => {
    const R = rivalRaw[i];
    if (!R || !Array.isArray(R.picks)) return;
    rivals[String(rid)] = {
      event: current_event,
      active_chip: typeof R.active_chip === "string" ? R.active_chip : null,
      picks: R.picks.map((p) => ({ element: p.element, is_captain: !!p.is_captain, multiplier: p.multiplier, position: p.position })),
    };
  });

  // A free hit reverts (the review of 30 Nov 2026): a rival who played it in the current event goes back to the fifteen he
  // held the week before, so that week's picks are fetched for exactly those rivals (same fields, no name of any kind) and
  // the month race holds him on them. Without them he is counted unread, never held on the free-hit fifteen.
  const fhList = rivalList.filter((rid) => rivals[String(rid)] && rivals[String(rid)].active_chip === "freehit" && current_event > 1);
  const fhRaw = await pool(fhList, async (rid) => {
    try { return await getJSON(`${CLASSIC}/entry/${rid}/event/${current_event - 1}/picks/`); }
    catch (e) { warnings.push(`rival ${rid} GW${current_event - 1} picks (free hit): ${e.message}`); return null; }
  });
  fhList.forEach((rid, i) => {
    const R = fhRaw[i];
    if (!R || !Array.isArray(R.picks)) return;
    rivals[String(rid)].prevEvent = current_event - 1;
    rivals[String(rid)].prevPicks = R.picks.map((p) => ({ element: p.element, is_captain: !!p.is_captain, multiplier: p.multiplier, position: p.position }));
  });

  // Rivals' seasons (15 Oct 2026, the manager: "a clear plan to win ... all my mini leagues by the end of GW19"). The
  // route to first place needs what the table cannot say: each rival's points week by week, net of hits, and the chips
  // already spent. entry/{id}/history/ is public; only the week number, the points, the hit cost and the chips are kept
  // (no name of any kind). A rival whose history cannot be read keeps its picks and simply carries no history.
  const histRaw = await pool(rivalList.filter((rid) => rivals[String(rid)]), async (rid) => {
    try { return { rid, h: await getJSON(`${CLASSIC}/entry/${rid}/history/`) }; }
    catch (e) { warnings.push(`rival ${rid} history: ${e.message}`); return null; }
  });
  for (const x of histRaw) {
    if (!x || !x.h || !Array.isArray(x.h.current)) continue;
    const R = rivals[String(x.rid)];
    R.gws = x.h.current.filter((c) => Number.isInteger(c.event)).map((c) => [c.event, Number(c.points) || 0, Number(c.event_transfers_cost) || 0]);
    R.chips = (Array.isArray(x.h.chips) ? x.h.chips : []).filter((c) => c && typeof c.name === "string" && Number.isInteger(c.event)).map((c) => ({ name: c.name, event: c.event }));
  }

  // Survivor league (E-186): kept apart from LEAGUE_IDS so it never enters the convergence gate or the six-league table.
  // Only entry ids and each member's week-by-week points and hit cost are kept; no name of any kind.
  const SURVIVOR_IDS = [817455];
  let survivor = null;
  for (const id of SURVIVOR_IDS) {
    try {
      let page = 1, ents = [];
      for (;;) {
        const L = await getJSON(`${CLASSIC}/leagues-classic/${id}/standings/?page_standings=${page}`);
        ents = ents.concat(L.standings.results.map((r) => Number(r.entry)));
        if (!L.standings.has_next) break;
        page++;
      }
      const hs = await pool(ents, async (eid) => {
        try { const h = await getJSON(`${CLASSIC}/entry/${eid}/history/`); return { entry: eid, gws: (h.current || []).filter((c) => Number.isInteger(c.event)).map((c) => [c.event, Number(c.points) || 0, Number(c.event_transfers_cost) || 0]) }; }
        catch (e) { warnings.push(`survivor ${eid} history: ${e.message}`); return { entry: eid, gws: [] }; }
      });
      survivor = { id, members: hs.filter(Boolean) };
    } catch (e) { warnings.push(`survivor league ${id}: ${e.message}`); }
  }

  // The finishing forecast's feed (4 Dec 2026, pipeline/forecast.cjs). Every part is optional: a part that cannot be read
  // carries its own `why` and the forecast says what it could not do; nothing here can stop the refresh. No name of any
  // kind is kept: team names (entry_name) and entry ids only, the overall table as [rank, total, event_total] triples.
  //  - events: the game's own chip counts and ranked entries per finished event (bootstrap, already fetched: no request)
  //  - cup: the FPL cup's schedule fields (bootstrap game_settings) and the entry's cup status (entry, already fetched)
  //  - h2h: each Classic head-to-head league the entry is in (entry.leagues.h2h, already fetched): its table, at most ten pages
  //    (leagues-h2h/{id}/standings/), and the entry's own fixtures, at most three pages (leagues-h2h-matches/league/{id}/?entry=…)
  //  - overall: a handful of pages of the overall table (leagues-classic/314/standings/) at fixed shares of the ranked
  //    entries (OVERALL_SHARES) plus page 1, to place a total among the field
  // About 6 requests for the two head-to-head leagues held today and 17 for the overall table; all through pool()/getJSON().
  const OVERALL_SHARES = [0.0005, 0.002, 0.01, 0.03, 0.06, 0.1, 0.15, 0.22, 0.3, 0.38, 0.46, 0.55, 0.65, 0.75, 0.85, 0.93];
  // E-259: each league's fixture rows as the feed gave them, kept in memory only for the matchup feed below (read once,
  // mapped twice); they hold the managers' names beside the team names and are never written as they are
  const h2hRaw = {};
  let forecastFeed = null;
  try {
    let requests = 0;
    const getF = async (url) => { requests++; return getJSON(url); };
    const fin = bootstrap.events.filter((e) => e.finished);
    const ff = {
      at: fetched_at,
      events: fin.map((e) => ({ id: e.id, ranked: Number(e.ranked_count) || 0,
        chips: Object.fromEntries((Array.isArray(e.chip_plays) ? e.chip_plays : []).filter((c) => c && typeof c.chip_name === "string").map((c) => [c.chip_name, Number(c.num_played) || 0])) })),
      cup: (() => { const gs = bootstrap.game_settings || {}, cu = entry.leagues && entry.leagues.cup ? entry.leagues.cup : null;
        return { start: gs.cup_start_event_id ?? null, stop: gs.cup_stop_event_id ?? null, qualifying: gs.cup_qualifying_method ?? null, type: gs.cup_type ?? null,
          status: cu && cu.status ? { qualification_event: cu.status.qualification_event ?? null, qualification_state: cu.status.qualification_state ?? null } : null,
          rounds: require("../pipeline/cup_results.cjs").collect(entry, bootstrap.events),
          matches: cu && Array.isArray(cu.matches) ? cu.matches.length : 0 }; })(),
      h2h: [], overall: null, warnings: [],
    };
    const h2hList = entry.leagues && Array.isArray(entry.leagues.h2h) ? entry.leagues.h2h.filter((l) => Number.isInteger(l.id)) : [];
    ff.h2h = await pool(h2hList, async (lg) => {
      // E-259: each league through readH2hLeague (above), the code a suite runs; pool() reads up to six leagues at once (CONCURRENCY)
      const r = await readH2hLeague(lg, getF, ENTRY, CLASSIC);
      if (r.raw) h2hRaw[lg.id] = r.raw;
      if (r.warning) warnings.push(r.warning);
      return r.out;
    });
    try {
      const curRanked = fin.length ? Number(fin[fin.length - 1].ranked_count) || Number(bootstrap.total_players) : Number(bootstrap.total_players);
      const pages = [...new Set([1].concat(OVERALL_SHARES.map((s) => Math.floor((Math.max(1, Math.round(s * curRanked)) - 1) / 50) + 1)))].sort((a, b) => a - b);
      const got = await pool(pages, async (p) => {
        try { const O = await getF(`${CLASSIC}/leagues-classic/314/standings/?page_standings=${p}`);
          return { page: p, rows: (O.standings && O.standings.results || []).map((r) => [Number(r.rank), Number(r.total), Number(r.event_total)]).filter((x) => x.every(Number.isFinite)) }; }
        catch (e) { ff.warnings.push(`overall page ${p}: ${e.message}`); return null; }
      });
      ff.overall = { ranked: curRanked, shares: OVERALL_SHARES, pages: got.filter((x) => x && x.rows.length) };
      if (!ff.overall.pages.length) ff.overall.why = "no page of the overall table could be read";
    } catch (e) { ff.overall = { why: e.message }; }
    ff.requests = requests;
    ff.warnings.forEach((w) => warnings.push(`forecast feed: ${w}`));
    forecastFeed = ff;
  } catch (e) { forecastFeed = { at: fetched_at, why: e.message }; warnings.push(`forecast feed: ${e.message}`); }

  // E-259: every cup and head-to-head match, and the fifteen of each coming opponent the six leagues do not already
  // carry. Never fatal: a feed that cannot be built carries its own why and the app says it could not read the matches.
  let matchupFeed = null;
  try {
    matchupFeed = await buildMatchupFeed({ entryId: ENTRY, entry, bootstrap, current_event, next_event, h2hRaw, rivals, get: getJSON, at: fetched_at });
    matchupFeed.warnings.forEach((w) => warnings.push(`matchup feed: ${w}`));
  } catch (e) { matchupFeed = { at: fetched_at, why: e.message }; warnings.push(`matchup feed: ${e.message}`); }

  // Draft: ids differ from classic for some players — carry code, and map team via team code
  const teamIdByCode = new Map(bootstrap.teams.map((t) => [t.code, t.id]));
  const draftTeamCode = new Map((draftBoot.teams || []).map((t) => [t.id, t.code]));
  const draftEvents = ((draftBoot.events && draftBoot.events.data) || []).map((e) => ({
    id: e.id, deadline_time: e.deadline_time, waivers_time: e.waivers_time, trades_time: e.trades_time,
  }));
  const draft = {
    game: { current_event: draftGame.current_event, next_event: draftGame.next_event, waivers_processed: !!draftGame.waivers_processed },
    events: draftEvents,
    scoring: draftBoot.settings.scoring,
    squad: draftBoot.settings.squad,
    elements: draftBoot.elements.map((e) => ({
      id: e.id, code: e.code, web_name: e.web_name,
      team: teamIdByCode.get(draftTeamCode.get(e.team)) ?? e.team,
      element_type: e.element_type, status: e.status,
      chance: e.chance_of_playing_next_round === null || e.chance_of_playing_next_round === undefined ? null : Number(e.chance_of_playing_next_round),
      news: e.news || "", starts: e.starts, minutes: e.minutes, total_points: e.total_points,
    })),
    league_id: null,   // unknown until the manager supplies the draft league URL
  };
  Object.assign(draft, emptyDraftLeague());

  // ---------------------------------------------------------------- draft league (optional)
  const draftGw = Number(draftGame.current_event) || Number(current_event) || 0;
  if (DRAFT_INPUT) {
    const parsed = ENGINE.draftLeagueInput(DRAFT_INPUT);
    if (!parsed.ok) {
      warnings.push(`draft league "${DRAFT_INPUT}": ${parsed.note}`);
    } else {
      const tryLeague = async (id) => {
        try { return await getJSON(`${DRAFT}/league/${id}/details`); }
        catch (e) { return null; }
      };
      const viaEntry = async (id) => {
        try {
          const pub = await getJSON(`${DRAFT}/entry/${id}/public`);
          const set = (pub && pub.entry && Array.isArray(pub.entry.league_set)) ? pub.entry.league_set : [];
          return set.length ? Number(set[0]) : null;
        } catch (e) { return null; }
      };
      let leagueId = null, details = null, meEntryId = Number(DRAFT_ENTRY_ARG) || null, how = "";
      if (parsed.kind !== "entry") {
        details = await tryLeague(parsed.id);
        if (details) { leagueId = parsed.id; how = "league id"; }
      }
      if (!details) {
        const lid = await viaEntry(parsed.id);
        if (lid) {
          details = await tryLeague(lid);
          if (details) { leagueId = lid; meEntryId = meEntryId || parsed.id; how = "entry id " + parsed.id + " → league " + lid; }
        }
      }
      if (!details) {
        warnings.push(`draft league "${DRAFT_INPUT}": neither league/${parsed.id}/details nor entry/${parsed.id}/public answered`);
      } else {
        const status = await getJSON(`${DRAFT}/league/${leagueId}/element-status`);
        const entryIds = (details.league_entries || []).map((e) => e.entry_id).filter((x) => x !== null && x !== undefined);
        const picksRaw = draftGw ? await pool(entryIds, async (eid) => {
          try { return await getJSON(`${DRAFT}/entry/${eid}/event/${draftGw}`); }
          catch (e) { warnings.push(`draft entry ${eid} event ${draftGw}: ${e.message}`); return null; }
        }) : [];
        const picks = {};
        entryIds.forEach((eid, i) => { if (picksRaw[i]) picks[String(eid)] = picksRaw[i]; });
        const block = shapeDraftLeague({
          details, status, picks, elements: draft.elements, leagueId,
          meEntryId, event: draftGw,
        });
        Object.assign(draft, block);
        draft.league_id = leagueId;
        console.error(`draft league ${leagueId} "${draft.league.name}" via ${how}: ` +
          `${block.counts.entries} teams, ${block.counts.owned} owned, ${block.counts.freeAgents} free agents` +
          `${block.unjoined ? `, ${block.unjoined} draft element(s) not in the bootstrap` : ""}` +
          `${block.me ? `, your team is league entry ${block.me.leagueEntryId} (${block.me.via})` : ", your own team was not identified"}`);
      }
    }
  }

  const out = {
    fetched_at,
    source: "fantasy.premierleague.com/api + draft.premierleague.com/api",
    next_event, current_event, total_players: bootstrap.total_players,
    events, teams, elements, fixtures, gw,
    entry: {
      id: entry.id, name: entry.name,
      summary_overall_points: entry.summary_overall_points, summary_overall_rank: entry.summary_overall_rank,
      summary_event_points: entry.summary_event_points, current_event: entry.current_event,
      last_deadline_bank: entry.last_deadline_bank, last_deadline_value: entry.last_deadline_value,
      last_deadline_total_transfers: entry.last_deadline_total_transfers,
    },
    history: {
      current: (history.current || []).map((h) => ({
        event: h.event, points: h.points, total_points: h.total_points, rank: h.rank, overall_rank: h.overall_rank,
        bank: h.bank, value: h.value, event_transfers: h.event_transfers, event_transfers_cost: h.event_transfers_cost,
        points_on_bench: h.points_on_bench,
      })),
      chips: (history.chips || []).map((c) => ({ name: c.name, event: c.event })),
    },
    picks,
    ft_available: deriveFt(history),
    leagues, rivals, draft, survivor, forecastFeed, matchupFeed,
  };

  // Belt and braces over the field-by-field mapping above: the whole payload goes through the
  // scrubber on its way out, so a field added to a feed tomorrow cannot carry a personal name
  // into the snapshot just because nobody thought to strip it (ERRORS.md E-085).
  const text = JSON.stringify(scrubNames(out));
  if (text.includes("ep_")) {
    // Banned-field invariant: refuse to write rather than ship a file that fails verify.sh.
    const at = text.indexOf("ep_");
    throw new Error(`output contains "ep_" near: ${text.slice(Math.max(0, at - 60), at + 40)}`);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);

  for (const w of warnings) console.error(`warn: ${w}`);
  console.log(
    `live.json: ${teams.length} teams, ${elements.length} elements, ${fixtures.length} fixtures, gw ${Object.keys(gw).join("/")}, ` +
    `picks GW1-${pickGws.length}, ${leagues.length} leagues, ${Object.keys(rivals).length} rivals (${Object.values(rivals).filter((r) => Array.isArray(r.gws)).length} with their season), ${draft.elements.length} draft elements, ` +
    `draft league ${draft.league_id === null ? "none" : draft.league_id + " (" + draft.counts.entries + " teams, " + draft.counts.freeAgents + " free agents)"}, ` +
    `forecast feed ${forecastFeed && forecastFeed.requests != null ? forecastFeed.requests + " requests" : "not read"}, ` +
    `matchup feed ${matchupFeed && !matchupFeed.why ? `${matchupFeed.h2h.reduce((s, l) => s + l.rows.length, 0)} head-to-head and ${matchupFeed.cups.reduce((s, c) => s + c.rows.length, 0)} cup rows, ${Object.keys(matchupFeed.opponents).length} opponents read (${matchupFeed.requests} requests)` : "not read" + (matchupFeed && matchupFeed.why ? ` (${matchupFeed.why})` : "")}, ` +
    `ft ${out.ft_available} | fetched_at ${fetched_at} | next_event ${next_event} | deadline ${nextEv ? nextEv.deadline_time : "n/a"} | ` +
    `${Buffer.byteLength(text)} bytes -> ${path.relative(process.cwd(), OUT)}${OFFLINE_DIR ? " (offline)" : ""}`
  );
}

// E-246 (review of 16 Dec 2026): deriveFt is exported so data/validate_live.cjs runs the code this file runs, and the
// fetch itself starts only when the file is called directly.
module.exports = { deriveFt, offlineFile, monthURL, buildMatchupFeed, readFixturePages, readH2hLeague };
if (require.main === module) main().catch((e) => { console.error(`fetch_live failed: ${e.message}`); process.exit(1); });
