#!/usr/bin/env node
/*
 * pipeline/solio.cjs — the second view: Solio Analytics' public feed, its record, and the tie-breaks it may decide (E-236).
 *
 *   node pipeline/solio.cjs [--write] [--offline <file>] [--now <iso>] [--root <dir>] [--block <mc_data.json>]
 *                           [--seed <file> --fetched-at <iso>] [--print]
 *
 * WHAT. The chain's SOLIO stage (after STATE). It reads Solio Analytics' free public feed (one gameweek, its top lists), matches
 *   each listed player to an element id of the block by exact name, club and position, keeps the latest copy in data/solio.json
 *   and one entry per gameweek in data/solio_record.json: the last copy made before that gameweek's deadline, our own figures
 *   from our last data before it, the tie-breaks the app published (frozen at the deadline), and, once the gameweek is
 *   finished, both models scored on what the listed players scored.
 *
 * WHY. The manager's ask of 5 Dec 2026 ("Incorporate to improve starting with GW15"), and his two choices: a second view
 *   beside every call plus a tie-break, and the public feed only. A tie-break decides only between two options our own model
 *   rates level (no more than the solver's tolerance this week, never more than 0.4 points), only on figures Solio Analytics
 *   actually published, and only when its own figures separate the two by 0.2 or more. It never touches a fixed week, never
 *   moves the armband off the eleven's two best unflagged attackers (C1 rule 2), never promotes a flagged player, and never
 *   edits data/plan.json. It enters the solver only after Part J's gate (three leads, then a two-gameweek hold-out), and then
 *   only with the manager's approval; nothing in this file lets it in.
 *
 * ONE FUNCTION. tieBreaks() makes every decision. pipeline/weekly.cjs and pipeline/precompute.cjs make the identical call
 *   (lineupsToDecide, then tieBreaks) on a fresh engine, and precompute refuses (exit 4) when data/weekly.js prints another
 *   armband or Draft eleven on the same hash (weeklyAgrees). The app, the landing, data/weekly.js, partm.cjs and the
 *   certainty lines print its result.
 *
 * REFUSALS. A failed read is said, never fatal: the last good copy is kept, marked stale with the reason, and the stage exits 0.
 *   A player is never matched on name alone, never guessed, and a number is never invented for a player outside the lists
 *   (an unlisted player is known only to be at or below the 30th-best figure). Exit 1 is an internal error only; 2 an unknown
 *   argument.
 *
 * DETERMINISTIC. The only clocks are fetchedAt (the first time a generation was read) and stale.at (the first failed read),
 *   both inputs (--now in tests). Two runs on the same inputs write the same bytes, and a run that changes nothing writes
 *   nothing. Both files are computed before either is written, each through a temporary file and a rename.
 */
"use strict";

const fs = require("fs"), path = require("path");

const FEED_URL = "https://fpl.solioanalytics.com/api/data/latest.json";   // no auth; published for automated readers (their robots file allows /api/data/)
const SOURCE = "Solio Analytics";
const UA = "fpl-mission-control (data refresh)";                          // generic client name, nothing personal
const LISTS = { topProjected: "P", topCaptains: "C", topDifferentials: "D", topGoals: "G", topAssists: "A", topBonus: "B", topDefCon: "K", topTransfersIn: "I", topTransfersOut: "O" };
const TEAM_LISTS = ["bestCleanSheets", "bestAttackingFixtures"];          // shape-checked, not used in any decision
const POS = { GKP: 1, DEF: 2, MID: 3, FWD: 4 };
const POS_NAME = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
const FIRST_GW = 15;     // the manager's words: "starting with GW15"
const LEVEL_CAP = 0.4;   // a single-week decision is never "level" wider than the plan's proof (~0.4 points)
const MIN_GAP = 0.2;     // Solio's own separation needed to decide
const DISAGREE = 1.0;    // informational "the two differ" threshold
const STALE_H = 12;      // a copy last read more than 12 h before our data is not used for tie-breaks (three missed 4-hour refreshes)
const CONFIRM_STEP_H = 6;  // an unchanged copy's confirmedAt moves only when it is 6 h old or more: half the stale window, so the file changes at most every 6 h when nothing does
const SCORE_MIN_N = 15;  // a gameweek counts for the Part J gate only on 15+ overlap players
const TB_FEW = 8;        // fewer tie-breaks than this: "too few to say"
const TIMEOUT_MS = 20000, RETRIES = 2;
const EPS = 1e-9;
const RULE = "One entry per gameweek: the last copy made before its deadline; our figures from our last data before that deadline; scored on each player's points once the gameweek has finished.";

const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const fin = (v) => typeof v === "number" && isFinite(v);
const r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000, r4 = (x) => Math.round(x * 10000) / 10000;
const tparse = (s) => (typeof s === "string" ? Date.parse(s) : NaN);
const numIds = (ids) => (Array.isArray(ids) ? ids.map((x) => (isO(x) ? x.id : x)).map(Number).filter((x) => Number.isFinite(x)) : []);
const sortedIds = (ids) => numIds(ids).sort((a, b) => a - b);

/* ───────────────────────── the engine (always a fresh one: no other analysis can have moved its state, E-236 A8) ───────────────────────── */
function engineOk(ME) { return isO(ME) && isO(ME.P) && typeof ME.ep === "function" && typeof ME.bestXI === "function" && typeof ME.rateOf === "function"; }
function freshME(MC) {
  try { if (!isO(MC) || !isO(MC.gw) || !Array.isArray(MC.players)) return null; return require(path.join(__dirname, "..", "src", "mc_engine.js")).create(MC); } catch (e) { return null; }
}
function epOf(ME, id, gw) { try { const p = ME.P[id]; if (!isO(p)) return 0; const v = Number(ME.ep(p, gw)); return isFinite(v) ? v : 0; } catch (e) { return 0; } }
/* C1 rule 2, the house's own copy (pipeline/certainty.cjs, held byte-equal to src/ui.jsx by qa/certainty.cjs) */
function c1ArmOf(xi, gw, ME) { try { return require("./certainty.cjs").c1Arm(xi, gw, ME); } catch (e) { return { cap: null, vice: null, ep: () => 0 }; } }

/* ───────────────────────── fetch ───────────────────────── */
function feedUrl(nowMs) { return FEED_URL + "?t=" + Math.floor((fin(nowMs) ? nowMs : 0) / 1000); }

async function fetchFeed(nowMs, opts) {
  opts = isO(opts) ? opts : {};
  try {
    if (typeof opts.offline === "string") {
      try { return { ok: true, raw: fs.readFileSync(opts.offline, "utf8"), url: "offline" }; } catch (e) { return { ok: false, why: "no answer" }; }
    }
    const f = typeof opts.fetch === "function" ? opts.fetch : (typeof fetch === "function" ? fetch : null);
    if (!f) return { ok: false, why: "no answer" };
    const url = feedUrl(nowMs);
    const wait = typeof opts.sleep === "function" ? opts.sleep : (ms) => new Promise((r) => setTimeout(r, ms));
    let why = "no answer";
    for (let k = 0; k <= RETRIES; k++) {
      let res;
      try {
        const sig = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(TIMEOUT_MS) : undefined;
        res = await f(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: sig });
      } catch (e) {
        why = e && (e.name === "TimeoutError" || e.name === "AbortError") ? "timed out after " + TIMEOUT_MS / 1000 + " s" : "no answer";
        if (k < RETRIES) { await wait(600 * Math.pow(2, k)); continue; }
        return { ok: false, why, url };
      }
      const st = res && fin(res.status) ? res.status : 0;
      if (st === 429 || st >= 500) { why = "HTTP " + st; if (k < RETRIES) { await wait(600 * Math.pow(2, k)); continue; } return { ok: false, why, url }; }
      if (st < 200 || st >= 300) return { ok: false, why: "HTTP " + st, url };
      let text;
      try { text = await res.text(); } catch (e) { return { ok: false, why: "no answer", url }; }
      try { JSON.parse(text); } catch (e) { return { ok: false, why: "not JSON", url }; }
      return { ok: true, raw: text, url };
    }
    return { ok: false, why, url };
  } catch (e) { return { ok: false, why: "no answer" }; }
}

/* ───────────────────────── parse ───────────────────────── */
function parseFeed(raw) {
  const bad = (why) => ({ ok: false, why });
  try {
    let F = raw;
    if (typeof raw === "string") { try { F = JSON.parse(raw); } catch (e) { return bad("not JSON"); } }
    if (!isO(F)) return bad("not an object");
    if (!fin(tparse(F.generatedAt))) return bad("no generatedAt");
    if (!fin(tparse(F.deadlineIso))) return bad("no deadlineIso");
    if (!Number.isInteger(F.gameweek) || F.gameweek < 1 || F.gameweek > 38) return bad("no gameweek");
    if (!Array.isArray(F.topProjected) || !F.topProjected.length) return bad("no topProjected");
    const counts = { rows: 0, distinct: 0, rejected: 0, conflicts: 0, missingLists: [] };
    const byKey = new Map(), order = [];
    const rowOk = (r) => isO(r) && typeof r.name === "string" && r.name.trim().length >= 1 && r.name.trim().length <= 40 &&
      typeof r.team === "string" && /^[A-Z]{3}$/.test(r.team) && typeof r.position === "string" && Object.prototype.hasOwnProperty.call(POS, r.position) &&
      fin(r.prPoints) && r.prPoints >= -5 && r.prPoints <= 30 && (r.price === undefined || r.price === null || (Number.isInteger(r.price) && r.price >= 35 && r.price <= 200));
    const tp = [];
    Object.keys(LISTS).forEach((L) => {
      const arr = Object.prototype.hasOwnProperty.call(F, L) ? F[L] : undefined;
      if (!Array.isArray(arr)) { counts.missingLists.push(L); return; }
      arr.forEach((r) => {
        counts.rows++;
        if (!rowOk(r)) { counts.rejected++; return; }
        const name = r.name.trim().normalize("NFC"), key = name + "|" + r.team + "|" + r.position;
        if (L === "topProjected") tp.push(r.prPoints);
        let x = byKey.get(key);
        if (!x) { x = { name, team: r.team, pos: r.position, s: r.prPoints, price: Number.isInteger(r.price) ? r.price : null, lists: "", fromP: L === "topProjected" }; byKey.set(key, x); order.push(key); }
        else {
          if (Math.abs(x.s - r.prPoints) > 1e-6) counts.conflicts++;
          if (L === "topProjected" && !x.fromP) { x.s = r.prPoints; x.fromP = true; }
          if (x.price === null && Number.isInteger(r.price)) x.price = r.price;
        }
        const c = LISTS[L]; if (x.lists.indexOf(c) < 0) x.lists += c;
      });
    });
    TEAM_LISTS.forEach((L) => { if (!Array.isArray(F[L])) counts.missingLists.push(L); });
    if (!tp.length) return bad("no valid topProjected row");
    const rows = order.map((k) => { const x = byKey.get(k); const lists = Object.keys(LISTS).map((L) => LISTS[L]).filter((c) => x.lists.indexOf(c) >= 0).join(""); return { name: x.name, team: x.team, pos: x.pos, s: x.s, price: x.price, lists }; });
    counts.distinct = rows.length;
    const cutoff = Math.min.apply(null, tp), topN = tp.length;
    let sorted = true; for (let i = 1; i < tp.length; i++) if (tp[i] > tp[i - 1] + EPS) sorted = false;
    // a rejected row may have been listed above the cutoff and is unmatched in effect, so any rejection breaks the bound (review, 5 Dec)
    const boundOk = counts.rejected === 0 && sorted && rows.every((r) => r.lists.indexOf("P") >= 0 || !(r.s > cutoff + EPS));
    return { ok: true, why: "", generatedAt: F.generatedAt, gameweek: F.gameweek, deadlineIso: F.deadlineIso, rows, counts, cutoff, topN, boundOk };
  } catch (e) { return bad("unreadable"); }
}

/* ───────────────────────── match to element ids (exact name, club and position; never guessed) ───────────────────────── */
function mapRows(rows, MC) {
  const out = { players: [], unmatched: [], unknownKeys: [], counts: { matched: 0, unmatched: 0, ambiguous: 0 } };
  try {
    if (!Array.isArray(rows) || !isO(MC) || !Array.isArray(MC.players)) return out;
    const idx = new Map();
    MC.players.forEach((p) => { if (!isO(p) || typeof p.n !== "string") return; const k = p.n.normalize("NFC") + "|" + p.t + "|" + p.p; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(p); });
    const unk = new Set();
    rows.forEach((r) => {
      if (!isO(r) || typeof r.name !== "string" || !POS[r.pos]) return;
      const c = idx.get(r.name.normalize("NFC") + "|" + r.team + "|" + POS[r.pos]) || [];
      if (c.length === 1) {
        const p = c[0], price = Number.isInteger(r.price) ? r.price : null;
        out.players.push({ id: p.id, name: r.name, team: r.team, pos: r.pos, s: r3(r.s), lists: r.lists, price, priceDiffers: price !== null && fin(p.pr) && Math.round(p.pr * 10) !== price });
        out.counts.matched++;
      } else {
        const amb = c.length > 1;
        out.unmatched.push({ name: r.name, team: r.team, pos: r.pos, why: amb ? "ambiguous" : "none", candidates: c.length });
        out.counts[amb ? "ambiguous" : "unmatched"]++;
        unk.add(r.team + "|" + POS[r.pos]);
      }
    });
    out.players.sort((a, b) => a.id - b.id);
    out.unmatched.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || (a.team < b.team ? -1 : a.team > b.team ? 1 : 0));
    out.unknownKeys = Array.from(unk).sort();
    return out;
  } catch (e) { return out; }
}

/* ───────────────────────── is the copy usable for this build's coming gameweek? ───────────────────────── */
function deadlineOf(MC, gw) { try { const e = (MC.gw.events || []).find((x) => isO(x) && x.id === gw); return e && typeof e.dl === "string" ? e.dl : null; } catch (e) { return null; } }
/* Order (first failure wins): no-feed, other-block, other-gw, before-first, deadline-mismatch, after-deadline, stale. The critique
   asked for before-first as check 0; it sits after other-gw so a copy for another gameweek is named as that (the chain's own
   reading on 5 Dec, a GW15 copy against a GW14 block), and a GW14 copy on a GW14 block is still refused as before-first. */
function usability(sol, MC, hash) {
  const out = (why, extra) => Object.assign({ usable: !why, why: why || "", gw: null, deadline: null, ageH: null }, extra || {});
  try {
    if (!isO(sol) || sol.ok === false) return out("no-feed");
    if (sol.blockHash !== hash) return out("other-block");
    if (!isO(MC) || !isO(MC.gw)) return out("no-feed");
    const next = MC.gw.next, dl = deadlineOf(MC, next), ageH = fin(tparse(MC.asOf)) && fin(tparse(sol.generatedAt)) ? r2((tparse(MC.asOf) - tparse(sol.generatedAt)) / 3.6e6) : null;
    const ex = { gw: sol.gameweek, deadline: sol.deadlineIso || null, ageH };
    if (sol.gameweek !== next) return out("other-gw", ex);
    if (!(next >= FIRST_GW)) return out("before-first", ex);
    if (!dl || tparse(sol.deadlineIso) !== tparse(dl)) return out("deadline-mismatch", ex);
    if (!(tparse(sol.generatedAt) < tparse(dl))) return out("after-deadline", ex);
    const ref = fin(tparse(sol.confirmedAt)) && tparse(sol.confirmedAt) >= tparse(sol.generatedAt) ? sol.confirmedAt : sol.generatedAt;
    const staleH = fin(tparse(MC.asOf)) && fin(tparse(ref)) ? r2((tparse(MC.asOf) - tparse(ref)) / 3.6e6) : null;
    if (!(staleH !== null && staleH <= STALE_H)) return out("stale", Object.assign({}, ex, { staleH }));
    return out("", ex);
  } catch (e) { return out("no-feed"); }
}

/* "Level": Classic is the solver's printed tolerance, capped at 0.4; Draft has no solver proof, so the cap itself (N3: Draft never
   borrows a Classic number, E-236 A4). levelForTest is for fixtures only (no production caller passes it, qa/solio.cjs SO20). */
function levelFor(PLAN, game, opts) {
  try {
    if (isO(opts) && fin(opts.levelForTest)) return { level: opts.levelForTest, tol: null, from: "test", why: "" };
    if (game === "draft") return { level: LEVEL_CAP, tol: null, from: "cap", why: "" };
    const tol = isO(PLAN) && isO(PLAN.horizons) ? PLAN.horizons.tol : null;
    if (!fin(tol) || tol < 0) return { level: null, tol: null, from: "none", why: "no-level" };
    return { level: Math.min(LEVEL_CAP, tol), tol, from: tol <= LEVEL_CAP ? "tol" : "cap", why: "" };
  } catch (e) { return { level: null, tol: null, from: "none", why: "no-level" }; }
}

/* ───────────────────────── the lineups a build prints for the coming gameweek ───────────────────────── */
function fifteenOf(w) {
  if (!isO(w)) return [];
  const gk2 = Array.isArray(w.gk2) ? w.gk2 : (fin(w.gk2) ? [w.gk2] : []);
  return numIds([].concat(Array.isArray(w.xi) ? w.xi : [], Array.isArray(w.bench) ? w.bench : [], gk2));
}
function fixedWk(FX, g) { return isO(FX) && fin(FX.gw) && g >= FX.gw && g <= (fin(FX.lastGw) ? FX.lastGw : FX.gw); }
/* src/ui.jsx weekLineup, mirrored (qa/solio.cjs SO16c holds the two equal on every planned week) */
function baseClassicWeek(w, ME, FX) {
  const empty = { xi: [], bench: [], gk2: [], cap: null, vice: null, fixed: false, chip: null };
  try {
    if (!isO(w)) return empty;
    const out = { xi: numIds(w.xi), bench: numIds(w.bench), gk2: fin(w.gk2) ? [w.gk2] : [], cap: fin(w.cap) ? w.cap : null, vice: fin(w.vice) ? w.vice : null, fixed: false, chip: w.chip || null };
    const g = Number(w.gw);
    if (fixedWk(FX, g)) { out.fixed = true; return out; }
    if (out.xi.length !== 11 || !engineOk(ME)) return out;
    if (w.chip === "bboost") {
      try {
        const b = ME.bestXI(out.xi.concat(out.bench, out.gk2).map((id) => ME.P[id]).filter(isO), g);
        if (isO(b) && Array.isArray(b.xi) && b.xi.length === 11) { out.xi = b.xi.map((p) => p.id); out.bench = (b.bench || []).map((p) => p.id); out.gk2 = isO(b.benchGk) ? [b.benchGk.id] : []; }
      } catch (e) { /* the stored split stands */ }
    }
    if (out.xi.every((id) => isO(ME.P[id]))) { const a = c1ArmOf(out.xi, g, ME); out.cap = a.cap; out.vice = a.vice; }
    return out;
  } catch (e) { return empty; }
}
/* src/ui.jsx asIsMc, mirrored before its Draft bench concat */
function baseFromFifteen(ids, ME, gw, classic) {
  try {
    if (!engineOk(ME) || !fin(gw)) return null;
    const objs = numIds(ids).map((id) => ME.P[id]);
    if (objs.length !== 15 || objs.some((p) => !isO(p))) return null;
    const b = ME.bestXI(objs, gw);
    if (!isO(b) || !Array.isArray(b.xi) || b.xi.length !== 11) return null;
    const xi = b.xi.map((p) => p.id), bench = (b.bench || []).map((p) => p.id), gk2 = isO(b.benchGk) ? [b.benchGk.id] : [];
    const a = classic ? c1ArmOf(xi, gw, ME) : { cap: null, vice: null };
    return { xi, bench, gk2, cap: a.cap, vice: a.vice, fixed: false, chip: null };
  } catch (e) { return null; }
}
/* The Draft roster pipeline/weekly.cjs fields (moved here from weekly.cjs, verbatim in effect): after the waiver run the roster
   plus the sign-now lines; before it the roster plus the stress test's landed claims (a hypothetical roster, said where printed). */
function draftFieldRoster(ME, MC, sheet) {
  try {
    if (!engineOk(ME) || typeof ME.draftRoster !== "function" || !isO(MC) || !isO(MC.draft)) return { ok: false, ids: [], why: "no Draft roster" };
    const AN = require(path.join(__dirname, "..", "src", "mc_analysis.js")), LN = AN.sheetLines(sheet);
    const nm = (id) => (ME.P[id] ? ME.P[id].n : "#" + id);
    const after = ME.draftRoster().map((p) => p.id), settled = !!MC.draft.waiversProcessed;
    if (settled) {
      for (const c of LN.now) { const k = after.indexOf(c.drop); if (k < 0 || after.indexOf(c.add) >= 0) return { ok: false, ids: [], why: "sign-now line " + nm(c.add) + " for " + nm(c.drop) + " does not apply to the roster" }; after[k] = c.add; }
    } else {
      (isO(sheet) && Array.isArray(sheet.sim) ? sheet.sim : []).filter((x) => isO(x) && x.ok).forEach((x) => { const k = after.indexOf(x.drop); if (k >= 0) after[k] = x.add; });
    }
    return { ok: true, ids: after, why: "", hypothetical: !settled };
  } catch (e) { return { ok: false, ids: [], why: "no Draft roster" }; }
}
function solioKey(game, src, gw, chip, ids) { var t = function (v) { return typeof v === "string" || (typeof v === "number" && isFinite(v)) ? String(v) : "?"; }; return t(game) + ":" + t(src) + ":" + t(gw) + ":" + (chip ? t(chip) : "-") + ":" + (Array.isArray(ids) ? ids : []).map(function (x) { return typeof x === "number" ? x : typeof x === "string" ? Number(x) : NaN; }).filter(Number.isFinite).sort(function (a, b) { return a - b; }).join(","); }
function lineupsToDecide(MC, PLAN, STATE, sheet) {
  const out = [];
  try {
    const ME = freshME(MC); if (!ME) return out;
    const g = MC.gw.next, FX = isO(PLAN) && isO(PLAN.plan) && isO(PLAN.plan.fixedWeek) ? PLAN.plan.fixedWeek : null;
    const add = (game, src, ids, base, chip, extra) => { if (!base) return; const f = sortedIds(ids); out.push(Object.assign({ game, source: src, gw: g, fifteen: f, key: solioKey(game, src, g, chip, f), base, fixed: !!base.fixed, chip: chip || "-" }, extra || {})); };
    const w0 = isO(PLAN) && isO(PLAN.plan) && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks[0] : null;
    if (isO(w0) && w0.gw === g) { const b = baseClassicWeek(w0, ME, FX); if (b.xi.length === 11) add("classic", "plan", fifteenOf(w0), b, w0.chip || "-"); }
    const sq = isO(STATE) && Array.isArray(STATE.squad) ? numIds(STATE.squad) : [];
    add("classic", "asis", sq, baseFromFifteen(sq, ME, g, true), "-");
    const dr = typeof ME.draftRoster === "function" ? ME.draftRoster().map((p) => p.id) : [];
    add("draft", "asis", dr, baseFromFifteen(dr, ME, g, false), "-");
    const fr = draftFieldRoster(ME, MC, sheet);
    if (fr.ok) add("draft", "field", fr.ids, baseFromFifteen(fr.ids, ME, g, false), "-", { hypothetical: !!fr.hypothetical });
    return out;
  } catch (e) { return out; }
}

/* ───────────────────────── Solio decides between two options (only on figures it published) ───────────────────────── */
function solioPick(view, a, b) {
  const no = (why) => ({ decidable: false, winner: null, gap: null, bound: false, why });
  try {
    if (!isO(view) || !isO(view.s) || !isO(view.P)) return no("neither-listed");
    const has = (id) => Object.prototype.hasOwnProperty.call(view.s, String(id)) && fin(view.s[id]);
    const ha = has(a), hb = has(b);
    if (ha && hb) {
      const gap = view.s[a] - view.s[b];
      if (Math.abs(gap) + EPS >= MIN_GAP) return { decidable: true, winner: gap > 0 ? a : b, gap: r3(Math.abs(gap)), bound: false, why: "" };
      return Object.assign(no("small-gap"), { gap: r3(Math.abs(gap)) });
    }
    if (ha || hb) {
      const x = ha ? a : b, y = ha ? b : a, py = view.P[y];
      const key = isO(py) ? py.t + "|" + py.p : "?";
      if (!isO(py) || (Array.isArray(view.unknownKeys) && view.unknownKeys.indexOf(key) >= 0)) return no("unknown-row");
      if (view.boundOk !== true || !fin(view.cutoff)) return no("no-bound");
      const gap = view.s[x] - view.cutoff;
      if (gap + EPS >= MIN_GAP) return { decidable: true, winner: x, gap: r3(gap), bound: true, why: "" };
      return Object.assign(no("near-cutoff"), { gap: r3(gap) });
    }
    return no("neither-listed");
  } catch (e) { return no("neither-listed"); }
}

/* ───────────────────────── the decisions on one lineup (E-236 §3 with the critique's A2) ───────────────────────── */
function legalXi(ids, P) {
  const c = { 1: 0, 2: 0, 3: 0, 4: 0 };
  if (!Array.isArray(ids) || !isO(P)) return false;
  for (const id of ids) { const p = P[id]; if (!isO(p) || !c.hasOwnProperty(p.p)) return false; c[p.p]++; }
  return ids.length === 11 && c[1] === 1 && c[2] >= 3 && c[2] <= 5 && c[3] >= 2 && c[3] <= 5 && c[4] >= 1 && c[4] <= 3;
}
function decideLineup(ME, view, lu, level) {
  const neutral = { final: isO(lu) && isO(lu.base) ? lu.base : null, decisions: [] };
  try {
    if (!engineOk(ME) || !isO(lu) || !isO(lu.base) || !fin(level)) return neutral;
    const P = ME.P, gw = lu.gw, classic = lu.game === "classic", base = lu.base;
    const cur = { xi: base.xi.slice(), bench: base.bench.slice(), gk2: base.gk2.slice(), cap: base.cap, vice: base.vice };
    const D = [];
    const ep = (id) => epOf(ME, id, gw);
    const ok = (id) => isO(P[id]) && P[id].st === "a";
    const sv = (id) => (isO(view.s) && fin(view.s[id]) ? view.s[id] : null);
    const lev = (stake) => Math.abs(stake) <= level + EPS;
    const m = lu.chip === "3xc" ? 2 : 1;
    const dec = (kind, outcome, ours, other, chosen, stake, pk, why, place) => {
      const d = { kind, outcome, ours: fin(ours) ? ours : null, other: fin(other) ? other : null, chosen: fin(chosen) ? chosen : null,
        oursEp: fin(ours) && fin(other) ? [r3(ep(ours)), r3(ep(other))] : null, stake: fin(stake) ? r3(stake) : null,
        solio: fin(ours) && fin(other) ? { a: sv(ours), b: sv(other), gap: pk && fin(pk.gap) ? pk.gap : null, bound: !!(pk && pk.bound) } : null,
        why: why || "", place: place || null };
      D.push(d); return d;
    };
    if (lu.fixed) { dec("place", "fixed", null, null, null, null, null, "", null); return { final: base, decisions: D }; }
    const pkOutcome = (pk, ours, other) => (pk.decidable ? (pk.winner === other ? "taken" : "agrees") : pk.why === "small-gap" ? "small-gap" : "undecidable");
    /* 1. a starting place (one swap at most; never in a Bench Boost week) */
    if (lu.chip === "bboost") dec("place", "chip", null, null, null, null, null, "", null);
    else {
      const value = (xi) => xi.reduce((t, id) => t + ep(id), 0) + (classic ? m * ep(c1ArmOf(xi, gw, ME).cap) : 0);
      const v0 = value(cur.xi), subs = cur.bench.concat(cur.gk2), cands = [];
      cur.xi.forEach((s, i) => {
        if (classic && (s === cur.cap || s === cur.vice)) return;   // A2: the armband is never benched by a swap
        subs.forEach((b) => {
          const xi2 = cur.xi.slice(); xi2[i] = b;
          if (!legalXi(xi2, P)) return;
          cands.push({ s, b, i, stake: v0 - value(xi2) });
        });
      });
      const level_ = cands.filter((c) => lev(c.stake));
      const judge = (c) => {
        if (!ok(c.b)) return { outcome: "flagged", why: "flagged", pk: null };
        const rs = typeof ME.rateOf === "function" ? ME.rateOf(P[c.b]) : null, rt = typeof ME.rateOf === "function" ? ME.rateOf(P[c.s]) : null;
        if (rs && rt && rs.pStart < 0.5 && rt.pStart >= 0.75) return { outcome: "flagged", why: "C1 rule 3", pk: null };
        const pk = solioPick(view, c.s, c.b);
        return { outcome: pkOutcome(pk, c.s, c.b), why: pk.why, pk };
      };
      const judged = level_.map((c) => Object.assign({}, c, { j: judge(c) }));
      const takes = judged.filter((c) => c.j.outcome === "taken").sort((x, y) => (y.j.pk.gap - x.j.pk.gap) || (Math.abs(x.stake) - Math.abs(y.stake)) || (x.b - y.b));
      if (takes.length) {
        const c = takes[0];
        cur.xi[c.i] = c.b;
        if (P[c.b].p === 1) cur.gk2 = [c.s];   // a keeper only ever swaps with the keeper (legalXi)
        else cur.bench = cur.bench.filter((x) => x !== c.b).concat([c.s]).sort((x, y) => ep(y) - ep(x));
        if (classic) { const a = c1ArmOf(cur.xi, gw, ME); cur.cap = a.cap; cur.vice = a.vice; }
        dec("place", "taken", c.s, c.b, c.b, c.stake, c.j.pk, "", null);
      } else if (judged.length) {
        const c = judged.slice().sort((x, y) => Math.abs(x.stake) - Math.abs(y.stake) || x.b - y.b)[0];
        dec("place", c.j.outcome, c.s, c.b, c.s, c.stake, c.j.pk, c.j.why, null);
      } else if (cands.length) {
        const c = cands.slice().sort((x, y) => Math.abs(x.stake) - Math.abs(y.stake) || x.b - y.b)[0];
        dec("place", "not-level", c.s, c.b, c.s, c.stake, null, "", null);
      } else dec("place", "none", null, null, null, null, null, "", null);
      /* 2. the outfield bench order, places (1,2) then (2,3), one pass; the keeper stays last */
      for (let i = 0; i + 1 < cur.bench.length && i < 2; i++) {
        const a = cur.bench[i], b = cur.bench[i + 1], stake = ep(a) - ep(b), place = [i + 1, i + 2];
        if (!lev(stake)) { dec("bench", "not-level", a, b, a, stake, null, "", place); continue; }
        if (!ok(b) && ok(a)) { dec("bench", "flagged", a, b, a, stake, null, "flagged", place); continue; }
        const pk = solioPick(view, a, b), oc = pkOutcome(pk, a, b);
        if (oc === "taken") { cur.bench[i] = b; cur.bench[i + 1] = a; dec("bench", "taken", a, b, b, stake, pk, "", place); }
        else dec("bench", oc, a, b, a, stake, pk, pk.why, place);
      }
    }
    if (classic) {
      /* 3. the armband: only between the eleven's two best unflagged attackers (C1 rule 2 is never overridden) */
      const by = (x, y) => ep(y) - ep(x);
      const att = cur.xi.filter((id) => ok(id) && (P[id].p === 3 || P[id].p === 4)).sort(by);
      if (att.length < 2) dec("armband", "none", cur.cap, null, cur.cap, null, null, "", null);
      else {
        const a = att[0], b = att[1], stake = (ep(a) - ep(b)) * m;
        if (!lev(stake)) dec("armband", "not-level", a, b, a, stake, null, "", null);
        else { const pk = solioPick(view, a, b), oc = pkOutcome(pk, a, b); if (oc === "taken") cur.cap = b; else cur.cap = a; dec("armband", oc, a, b, oc === "taken" ? b : a, stake, pk, pk.why, null); }
      }
      /* 4. the vice: the best two unflagged others (a Triple Captain week doubles the stake: the vice inherits it) */
      const rest = cur.xi.filter((id) => id !== cur.cap && ok(id)).sort(by);
      if (rest.length < 2) { if (rest.length) cur.vice = rest[0]; dec("vice", "none", cur.vice, null, cur.vice, null, null, "", null); }
      else {
        const a = rest[0], b = rest[1], stake = (ep(a) - ep(b)) * m;
        if (!lev(stake)) { cur.vice = a; dec("vice", "not-level", a, b, a, stake, null, "", null); }
        else { const pk = solioPick(view, a, b), oc = pkOutcome(pk, a, b); cur.vice = oc === "taken" ? b : a; dec("vice", oc, a, b, cur.vice, stake, pk, pk.why, null); }
      }
    }
    return { final: { xi: cur.xi, bench: cur.bench, gk2: cur.gk2, cap: classic ? cur.cap : null, vice: classic ? cur.vice : null }, decisions: D };
  } catch (e) { return neutral; }
}

/* ───────────────────────── the one function ───────────────────────── */
function viewOf(sol, ME) {
  const s = {};
  (isO(sol) && Array.isArray(sol.players) ? sol.players : []).forEach((p) => { if (isO(p) && fin(p.id) && fin(p.s)) s[p.id] = p.s; });
  return { s, cutoff: isO(sol) && fin(sol.cutoff) ? sol.cutoff : null, boundOk: isO(sol) && sol.boundOk === true, unknownKeys: isO(sol) && Array.isArray(sol.unknownKeys) ? sol.unknownKeys : [], P: engineOk(ME) ? ME.P : {} };
}
function tieBreaks(MC, PLAN, sol, lineups, opts) {
  const out = { gw: null, planHash: null, usable: false, why: "no-feed", level: null, tol: null, levelFrom: "none", levelDraft: LEVEL_CAP, minGap: MIN_GAP, classic: { lineups: [] }, draft: { lineups: [] }, taken: { classic: 0, draft: 0 } };
  try {
    out.gw = isO(MC) && isO(MC.gw) ? MC.gw.next : null;
    out.planHash = isO(PLAN) && typeof PLAN.hash === "string" ? PLAN.hash : null;
    const U = usability(sol, MC, out.planHash), LC = levelFor(PLAN, "classic", opts), LD = levelFor(PLAN, "draft", opts);
    out.level = LC.level; out.tol = LC.tol; out.levelFrom = LC.from; out.levelDraft = LD.level;
    out.usable = U.usable && LC.level !== null; out.why = U.why || (LC.level === null ? "no-level" : "");
    const ME = out.usable ? freshME(MC) : null;
    if (out.usable && !ME) { out.usable = false; out.why = "no-feed"; }
    const view = ME ? viewOf(sol, ME) : null;
    (Array.isArray(lineups) ? lineups : []).forEach((lu) => {
      if (!isO(lu) || !isO(lu.base) || (lu.game !== "classic" && lu.game !== "draft")) return;
      const lv = lu.game === "classic" ? LC.level : LD.level;
      const r = out.usable ? decideLineup(ME, view, lu, lv) : { final: lu.base, decisions: [] };
      const L = { key: lu.key, game: lu.game, source: lu.source, gw: lu.gw, fifteen: lu.fifteen, fixed: !!lu.fixed, chip: lu.chip, hypothetical: !!lu.hypothetical,
        base: { xi: lu.base.xi, bench: lu.base.bench, gk2: lu.base.gk2, cap: lu.base.cap, vice: lu.base.vice },
        final: { xi: r.final.xi, bench: r.final.bench, gk2: r.final.gk2, cap: r.final.cap, vice: r.final.vice }, decisions: r.decisions };
      out[lu.game].lineups.push(L);
    });
    /* every lineup a game prints counts (the plan and the as-is eleven in Classic, the as-is and the field eleven in Draft); the same
       decision on two lineups counts once (review, 5 Dec: the as-is tie-breaks were printed but never counted or logged) */
    out.taken = { classic: publishedOf(out, "classic").filter((d) => d.outcome === "taken").length, draft: publishedOf(out, "draft").filter((d) => d.outcome === "taken").length };
    out.takenBy = {};
    ["classic", "draft"].forEach((g) => { out.takenBy[g] = {}; out[g].lineups.forEach((L) => { out.takenBy[g][L.source] = L.decisions.filter((d) => d.outcome === "taken").length; }); });
    return out;
  } catch (e) { return out; }
}
/* The decisions a build publishes for one game: every taken or agreeing decision on every lineup it prints, labelled with the lineups
   (sources) it was printed on; the same decision in the same context (captain, and the eleven for a bench call) is listed once. */
function publishedOf(TB, g) {
  const out = [], seen = new Map();
  try {
    const Ls = isO(TB) && isO(TB[g]) && Array.isArray(TB[g].lineups) ? TB[g].lineups : [];
    Ls.forEach((L) => {
      if (!isO(L) || !Array.isArray(L.decisions) || !isO(L.final)) return;
      L.decisions.filter((d) => isO(d) && (d.outcome === "taken" || d.outcome === "agrees")).forEach((d) => {
        const e = Object.assign({ kind: d.kind, outcome: d.outcome, ours: d.ours, other: d.other, chosen: d.chosen, stake: d.stake, place: d.place, cap: L.final.cap },
          d.kind === "bench" ? { xi: L.final.xi } : {});
        const k = JSON.stringify(e);
        if (seen.has(k)) { const y = seen.get(k); if (y.sources.indexOf(L.source) < 0) y.sources.push(L.source); return; }
        const x = Object.assign({ sources: [String(L.source)] }, e); seen.set(k, x); out.push(x);
      });
    });
  } catch (e) { /* the neutral list */ }
  return out;
}
function findLineup(TB, game, src, gw, chip, ids) {
  try {
    if (!isO(TB) || !isO(TB[game]) || !Array.isArray(TB[game].lineups)) return null;
    const k = solioKey(game, src, gw, chip, ids);
    return TB[game].lineups.find((L) => isO(L) && L.key === k) || null;
  } catch (e) { return null; }
}
function permOf(final, ids) {
  if (!isO(final) || !Array.isArray(final.xi) || final.xi.length !== 11) return false;
  const a = sortedIds([].concat(final.xi, final.bench || [], final.gk2 || [])), b = sortedIds(ids);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}
function lineupFor(TB, game, src, gw, chip, ids) {
  try {
    if (!isO(TB) || TB.usable !== true || TB.gw !== gw) return null;
    const L = findLineup(TB, game, src, gw, chip, ids);
    return L && permOf(L.final, ids) ? L.final : null;
  } catch (e) { return null; }
}
/* The armband every printed surface names for the plan's first week: C1 rule 2, then any tie-break. weekly.cjs and partm.cjs print exactly this. */
function printedArmband(TB, PLAN, MC) {
  try {
    const w0 = isO(PLAN) && isO(PLAN.plan) && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks[0] : null;
    if (!isO(w0)) return { cap: null, vice: null, source: "c1" };
    const f = fifteenOf(w0), chip = w0.chip || "-";
    const fin_ = lineupFor(TB, "classic", "plan", w0.gw, chip, f), L = fin_ ? findLineup(TB, "classic", "plan", w0.gw, chip, f) : null;
    if (fin_ && L) return { cap: fin_.cap, vice: fin_.vice, source: fin_.cap !== L.base.cap || fin_.vice !== L.base.vice ? "tie-break" : L.fixed ? "fixed" : "c1" };
    const ME = freshME(MC), FX = isO(PLAN.plan.fixedWeek) ? PLAN.plan.fixedWeek : null, b = baseClassicWeek(w0, ME, FX);
    return { cap: b.cap, vice: b.vice, source: b.fixed ? "fixed" : "c1" };
  } catch (e) { return { cap: null, vice: null, source: "c1" }; }
}
function draftFinal(TB, gw) {
  const L = isO(TB) && isO(TB.draft) && Array.isArray(TB.draft.lineups) ? TB.draft.lineups.find((x) => isO(x) && x.source === "field") : null;
  if (!L) return null;
  return lineupFor(TB, "draft", "field", gw, "-", L.fifteen) || L.base;
}
function weeklyAgrees(W, TB, PLAN, MC, codeOf) {
  try {
    const A = printedArmband(TB, PLAN, MC), nm = (id) => { try { return MC.players.find((p) => p.id === id).n; } catch (e) { return "#" + id; } };
    if (!isO(W) || !isO(W.classic)) return { ok: false, why: "no Classic block" };
    if (W.classic.captain !== A.cap || W.classic.vice !== A.vice) return { ok: false, why: "captain " + nm(W.classic.captain) + ", vice " + nm(W.classic.vice) + " (the tie-break result is " + nm(A.cap) + ", " + nm(A.vice) + ")" };
    const tw = isO(TB) ? TB.why : "no-feed";
    for (const g of ["classic", "draft"]) { const sv = isO(W[g]) ? W[g].second_view : null; if (!isO(sv) || sv.why !== tw || sv.usable !== (isO(TB) && TB.usable === true)) return { ok: false, why: "a " + g + " second view whose reason is " + (isO(sv) ? JSON.stringify(sv.why) : "missing") + " (the tie-break call says " + JSON.stringify(tw) + ")" }; }
    const F = draftFinal(TB, isO(MC) && isO(MC.gw) ? MC.gw.next : null);
    if (F && isO(W.draft) && isO(W.draft.xi)) {
      const ME = freshME(MC); if (!ME) return { ok: true, why: "" };
      const co = (id) => (isO(codeOf) && fin(codeOf[id]) ? codeOf[id] : null);
      const line = (k) => F.xi.filter((id) => ME.P[id] && ME.P[id].p === k).map(co).sort((a, b) => a - b).join(",");
      const wl = (v) => (Array.isArray(v) ? v : [v]).map(Number).sort((a, b) => a - b).join(",");
      const keys = [["gk", 1], ["def", 2], ["mid", 3], ["fwd", 4]];
      for (const [k, p] of keys) if (wl(W.draft.xi[k]) !== line(p)) return { ok: false, why: "a Draft eleven whose " + k + " line differs from the field roster's eleven" };
    }
    return { ok: true, why: "" };
  } catch (e) { return { ok: false, why: "a block that could not be compared" }; }
}
/* The copy the one tie-break call is given (weekly.cjs and fold alike, review 5 Dec): a copy matched to other data is passed with a
   hash that cannot match, so usability names it other-block in both places. */
function solForTieBreaks(snap) {
  try { if (!isO(snap)) return null; return snap.why === "other-block" && isO(snap.sol) ? Object.assign({}, snap.sol, { blockHash: "other:" + snap.sol.blockHash }) : snap.sol; } catch (e) { return null; }
}
/* A short item for the Part M and weekly lines ("Rogers starts for Konsa", "vice Hill for Silva") */
function shortItem(d, nm) {
  if (!isO(d) || typeof nm !== "function") return "";
  if (d.kind === "place") return nm(d.chosen) + " starts for " + nm(d.ours);
  if (d.kind === "bench") return "bench " + nm(d.chosen) + " before " + nm(d.ours);
  if (d.kind === "armband") return "captain " + nm(d.chosen) + " for " + nm(d.ours);
  if (d.kind === "vice") return "vice " + nm(d.chosen) + " for " + nm(d.ours);
  return "";
}

/* ───────────────────────── scoring ───────────────────────── */
function rankAvg(x) {
  const idx = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), r = new Array(x.length);
  for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
  return r;
}
function spearman(x, y) {
  try {
    if (!Array.isArray(x) || !Array.isArray(y) || x.length !== y.length || x.length < 3) return null;
    if (!x.every(fin) || !y.every(fin)) return null;
    const a = rankAvg(x), b = rankAvg(y), n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
    let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
    if (saa === 0 || sbb === 0) return null;
    return sab / Math.sqrt(saa * sbb);
  } catch (e) { return null; }
}
function pointStats(proj, act) {
  try {
    const pp = [], aa = []; (Array.isArray(proj) ? proj : []).forEach((p, i) => { const a = Array.isArray(act) ? act[i] : undefined; if (fin(p) && fin(a)) { pp.push(p); aa.push(a); } });
    const n = pp.length; if (!n) return { n: 0, rho: null, mae: null, bias: null };
    const rho = spearman(pp, aa);
    return { n, rho: rho === null ? null : r4(rho), mae: r4(pp.reduce((s, p, i) => s + Math.abs(p - aa[i]), 0) / n), bias: r4(pp.reduce((s, p, i) => s + (p - aa[i]), 0) / n) };
  } catch (e) { return { n: 0, rho: null, mae: null, bias: null }; }
}
function evOf(MC, gw) { try { return (MC.gw.events || []).find((e) => isO(e) && e.id === gw) || null; } catch (e) { return null; } }
/* A11: a finished gameweek is scorable only once at least one player carries its points (bake writes h[g] only for pulled weeks) */
function baked(MC, gw) { try { return MC.players.some((p) => isO(p) && isO(p.h) && Array.isArray(p.h[gw])); } catch (e) { return false; } }
function actualPoints(MC, id, gw) {
  try {
    const ev = evOf(MC, gw); if (!ev || ev.fin !== true || !baked(MC, gw)) return null;
    const p = MC.players.find((x) => isO(x) && x.id === Number(id)); if (!p) return null;
    const h = isO(p.h) ? p.h[gw] : null; return Array.isArray(h) && fin(h[1]) ? h[1] : 0;
  } catch (e) { return null; }
}
function minutesOf(MC, id, gw) { try { const p = MC.players.find((x) => isO(x) && x.id === Number(id)); const h = p && isO(p.h) ? p.h[gw] : null; return Array.isArray(h) && fin(h[0]) ? h[0] : 0; } catch (e) { return 0; } }
function scoreDecision(d, MC, gw) {
  const pa = actualPoints(MC, d.chosen, gw), pb = actualPoints(MC, d.ours, gw);
  if (pa === null || pb === null) return "open";
  if (d.kind === "vice") { if (!fin(d.cap) || minutesOf(MC, d.cap, gw) > 0) return "moot"; }
  if (d.kind === "bench") {
    if (!Array.isArray(d.xi) || !Array.isArray(d.place)) return "moot";
    const out = d.xi.filter((id) => { const p = MC.players.find((x) => x.id === id); return p && p.p !== 1 && minutesOf(MC, id, gw) === 0; }).length;
    if (out !== d.place[0]) return "moot";
  }
  return pa > pb ? "solio" : pa < pb ? "ours" : "level";
}
function scoreWeek(week, MC) {
  try {
    if (!isO(week) || !fin(week.gw)) return null;
    const ev = evOf(MC, week.gw); if (!ev || ev.fin !== true || !baked(MC, week.gw)) return null;
    const S = isO(week.solio) && isO(week.solio.s) ? week.solio.s : {}, O = isO(week.ours) && isO(week.ours.ep) ? week.ours.ep : null;
    const actual = {}, sp = [], op = [], ap = []; let missing = 0;
    Object.keys(S).map(Number).sort((a, b) => a - b).forEach((id) => {
      const a = actualPoints(MC, id, week.gw); if (a === null) { missing++; return; }
      actual[id] = a;
      if (O && fin(O[id]) && fin(S[id])) { sp.push(S[id]); op.push(O[id]); ap.push(a); }
    });
    const solio = pointStats(sp, ap), ours = pointStats(op, ap);
    const lead = !O ? "no-ours" : solio.n < SCORE_MIN_N ? "few" : (fin(solio.rho) && fin(ours.rho) && solio.rho > ours.rho) ? "solio" : (fin(solio.rho) && fin(ours.rho) && ours.rho > solio.rho) ? "ours" : "level";
    const tb = {};
    ["classic", "draft"].forEach((g) => {
      const c = { taken: 0, solio: 0, ours: 0, level: 0, open: 0, moot: 0 };
      const pub = isO(week.published) && week.published.frozen === true && Array.isArray(week.published[g]) ? week.published[g] : [];
      pub.filter((d) => isO(d) && d.outcome === "taken").forEach((d) => { c.taken++; c[scoreDecision(d, MC, week.gw)]++; });
      tb[g] = c;
    });
    return { actual, missing, solio, ours, lead, tb };
  } catch (e) { return null; }
}
/* Part J through the one door (src/engine.js promotionGate, E-086). Stricter than the tournament's own use on purpose: the wins
   are counted before the trailing two weeks, so three leads and then a two-week hold-out means five scored weeks at least. */
function verdict(weeks, promotionGate) {
  const out = { scored: 0, countable: 0, leads: 0, winsBeforeHoldout: 0, lossesBeforeHoldout: 0, holdout: 0, promotable: false, reasons: [] };
  try {
    const W = (Array.isArray(weeks) ? weeks : []).filter((w) => isO(w) && isO(w.result)).sort((a, b) => a.gw - b.gw);
    out.scored = W.length;
    const C = W.filter((w) => ["solio", "ours", "level"].indexOf(w.result.lead) >= 0).map((w) => w.result.lead);
    out.countable = C.length; out.leads = C.filter((l) => l === "solio").length;
    let h = 0; for (let i = C.length - 1; i >= 0 && C[i] === "solio"; i--) h++;
    out.holdout = h; out.winsBeforeHoldout = C.slice(0, Math.max(0, C.length - 2)).filter((l) => l === "solio").length;
    out.lossesBeforeHoldout = C.slice(0, Math.max(0, C.length - 2)).filter((l) => l === "ours").length;
    const gate = typeof promotionGate === "function" ? promotionGate({ transitions: C.length, wins: out.winsBeforeHoldout, holdout: h, challenger: SOURCE, incumbent: "our engine (E1)" }) : null;
    out.reasons = gate && Array.isArray(gate.reasons) ? gate.reasons.slice() : [];
    /* "beats our model for 3 gameweeks": the three leads must also outnumber its losses before the hold-out (review, 5 Dec: five leads
       in twelve weeks passed the gate alone), so a challenger that lost most of the record never clears it */
    const majority = out.winsBeforeHoldout > out.lossesBeforeHoldout;
    if (gate && gate.promotable && !majority) out.reasons.push(SOURCE + " led " + out.winsBeforeHoldout + " and trailed " + out.lossesBeforeHoldout + " of the weeks before the hold-out; its leads must outnumber its losses there.");
    out.promotable = !!(gate && gate.promotable) && majority;
    return out;
  } catch (e) { return out; }
}

/* ───────────────────────── the record ───────────────────────── */
function med(d) { const a = d.slice().sort((x, y) => x - y), n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
/* What makes two copies the same copy: Solio Analytics' own content (the gameweek, the deadline, every row, the cutoff, the bound and
   the parse counts), never its generation time. The cache-busted address regenerates on every read with the same figures (5 Dec). */
function copySig(x) {
  try {
    if (!isO(x) || !Array.isArray(x.rows)) return null;
    const rows = x.rows.filter(isO).map((r) => [String(r.name), String(r.team), String(r.pos), fin(r.s) ? r3(r.s) : null, Number.isInteger(r.price) ? r.price : null, String(r.lists)])
      .sort((a, b) => (a.join("|") < b.join("|") ? -1 : a.join("|") > b.join("|") ? 1 : 0));
    const c = isO(x.counts) ? x.counts : {};
    return JSON.stringify({ gw: x.gameweek, dl: tparse(x.deadlineIso), cutoff: fin(x.cutoff) ? r3(x.cutoff) : null, topN: x.topN, boundOk: x.boundOk === true,
      counts: [c.rows, c.distinct, c.rejected, c.conflicts, Array.isArray(c.missingLists) ? c.missingLists.join(",") : ""], rows });
  } catch (e) { return null; }
}
function sigOf(x) { const k = copySig(x); return k === null ? null : require("crypto").createHash("sha1").update(k).digest("hex").slice(0, 12); }
function sameCopy(a, b) { const x = copySig(a); return x !== null && x === copySig(b); }
/* An unchanged copy keeps its generatedAt and fetchedAt; only confirmedAt (data/solio.json alone, never PRE or the record) moves, and only
   once it is CONFIRM_STEP_H old, so the stale test still sees a fresh read and the file changes at most every 6 hours. */
function confirmedOf(prev, parsed) {
  try {
    const had = isO(prev) && fin(tparse(prev.confirmedAt)) ? prev.confirmedAt : null, base = had || (isO(prev) ? prev.generatedAt : null);
    return isO(parsed) && fin(tparse(parsed.generatedAt)) && fin(tparse(base)) && tparse(parsed.generatedAt) - tparse(base) >= CONFIRM_STEP_H * 3.6e6 ? parsed.generatedAt : had;
  } catch (e) { return null; }
}
function emptyRecord() {
  return { schema: 1, source: SOURCE, rule: RULE, weeks: [], verdict: verdict([], null), tbTotals: { classic: tbZero(), draft: tbZero() } };
}
function tbZero() { return { taken: 0, solio: 0, ours: 0, level: 0, open: 0, moot: 0 }; }
/* A10: the published tie-breaks of a gameweek are taken from the data/pre.json in the tree (the previous build's) while its deadline is
   ahead and frozen at the first run whose block has passed it (the block's clock, never the wall clock). In practice the log is
   written at freeze time: the GW n pre-deadline build's pre.json is the one in the tree at the first run after the deadline. A
   commit whose gate was red was never published (E-227), which this cannot see; the limits say so. */
function logPublished(week, PRE, MC) {
  try {
    if (!isO(week)) return false;
    if (week.gw < FIRST_GW) {
      const note = "The second view started with GW" + FIRST_GW + "; nothing was published for GW" + week.gw + ".";
      const want = { classic: [], draft: [], at: null, frozen: true, note };
      if (JSON.stringify(week.published) === JSON.stringify(want)) return false;
      week.published = want; return true;
    }
    if (isO(week.published) && week.published.frozen === true) return false;
    const dl = tparse(week.deadline);
    const frozenNow = isO(MC) && (tparse(MC.asOf) >= dl || (isO(MC.gw) && MC.gw.next > week.gw));
    const S = isO(PRE) && isO(PRE.solio) ? PRE.solio : null, TB = S && isO(S.tieBreaks) ? S.tieBreaks : null;
    let pub = isO(week.published) ? week.published : { classic: [], draft: [], at: null, frozen: false, note: "" };
    /* review, 5 Dec: the log is what the LAST build before the deadline printed. A build for this gameweek made before the deadline (and
       not older than the one logged) always replaces it: its taken and agreeing decisions when it was usable, an empty log with its reason
       when not. A build in the tree with no second view at all printed no tie-break, so the log is emptied and says so. */
    const atOf = S ? (typeof S.buildAsOf === "string" ? S.buildAsOf : S.blockAsOf) : null, bAt = tparse(atOf);
    if (!TB) pub = { classic: [], draft: [], at: null, frozen: false, note: "The build in the repository carried no second view, so it printed no tie-break." };
    else if (TB.gw === week.gw && fin(bAt) && bAt < dl && !(fin(tparse(pub.at)) && bAt < tparse(pub.at))) {
      pub = TB.usable === true ? { classic: publishedOf(TB, "classic"), draft: publishedOf(TB, "draft"), at: atOf, frozen: false, note: "" }
        : { classic: [], draft: [], at: atOf, frozen: false, note: "The last build before the deadline took no tie-break (" + (typeof TB.why === "string" && TB.why ? TB.why : "not usable") + ")." };
    }
    if (frozenNow) pub = Object.assign({}, pub, { frozen: true });
    if (JSON.stringify(pub) === JSON.stringify(week.published)) return false;
    week.published = pub; return true;
  } catch (e) { return false; }
}
function updateRecord(record, sol, MC, PRE, opts) {
  const notes = [];
  try {
    const R = isO(record) && Array.isArray(record.weeks) ? JSON.parse(JSON.stringify(record)) : emptyRecord();
    R.schema = 1; R.source = SOURCE; R.rule = RULE;
    const before = JSON.stringify(R);
    // the first record kept jitter as the last pair only ({n, medianAbs}); it is carried into the running summary once
    R.weeks.forEach((w) => { const j = isO(w) && isO(w.solio) ? w.solio.jitter : null;
      if (isO(j) && !Array.isArray(j.medians)) w.solio.jitter = fin(j.medianAbs) ? { replacements: fin(w.solio.replaced) ? w.solio.replaced : 1, medians: [j.medianAbs], median: j.medianAbs, max: j.medianAbs, lastN: fin(j.n) ? j.n : 0 } : null; });
    const ME = freshME(MC);
    if (isO(sol) && sol.ok !== false && fin(sol.gameweek)) {
      const g = sol.gameweek, dl = deadlineOf(MC, g) || sol.deadlineIso, dlMs = tparse(dl);
      let w = R.weeks.find((x) => x.gw === g);
      const gen = tparse(sol.generatedAt);
      if (!(gen < dlMs)) {
        if (w && isO(w.solio)) {
          // counted once per distinct copy, never once per run (review, 5 Dec: the same input twice gave different bytes)
          const k = sigOf(sol) || "gen:" + String(sol.generatedAt);
          if (w.solio.lastSkippedSig !== k) { w.solio.postDeadlineSkipped = (w.solio.postDeadlineSkipped || 0) + 1; w.solio.lastSkippedSig = k; }
          notes.push("a GW" + g + " copy made after its deadline was not recorded");
        }
      }
      else {
        if (!w) { w = { gw: g, deadline: dl, solio: null, ours: null, oursWhy: "", published: null, result: null }; R.weeks.push(w); R.weeks.sort((a, b) => a.gw - b.gw); }
        const s = {}, lists = {};
        (sol.players || []).slice().sort((a, b) => a.id - b.id).forEach((p) => { s[p.id] = p.s; lists[p.id] = p.lists; });
        // a later copy with the same figures is the same copy: it never replaces (review, 5 Dec: every read regenerates)
        const same = isO(w.solio) && JSON.stringify(w.solio.s) === JSON.stringify(s) && JSON.stringify(w.solio.lists) === JSON.stringify(lists) &&
          w.solio.cutoff === sol.cutoff && w.solio.topN === sol.topN && w.solio.boundOk === sol.boundOk;
        if (!isO(w.solio) || (gen > tparse(w.solio.generatedAt) && !same)) {
          let jitter = null, replaced = 0, skipped = 0, lastSig;
          if (isO(w.solio)) {
            replaced = (w.solio.replaced || 0) + 1; skipped = w.solio.postDeadlineSkipped || 0; lastSig = w.solio.lastSkippedSig;
            const common = Object.keys(s).filter((k) => fin(w.solio.s[k])), d = common.map((k) => Math.abs(s[k] - w.solio.s[k])).sort((a, b) => a - b);
            /* every replacement's median move is kept (count, median and largest), so the record can test MIN_GAP; a replacement is a later
               copy whose figures changed as we read them, not every refresh Solio Analytics makes */
            const J0 = isO(w.solio.jitter) && Array.isArray(w.solio.jitter.medians) ? w.solio.jitter.medians.filter(fin) : [];
            const meds = d.length ? J0.concat([r3(med(d))]).sort((a, b) => a - b) : J0.slice();
            jitter = { replacements: replaced, medians: meds, median: meds.length ? r3(med(meds)) : null, max: meds.length ? meds[meds.length - 1] : null, lastN: d.length };
          }
          w.solio = { generatedAt: sol.generatedAt, fetchedAt: sol.fetchedAt, hoursBefore: r2((dlMs - gen) / 3.6e6), cutoff: sol.cutoff, topN: sol.topN, boundOk: sol.boundOk,
            counts: { distinct: sol.counts.distinct, matched: sol.counts.matched, unmatched: sol.counts.unmatched, ambiguous: sol.counts.ambiguous },
            s, lists, replaced, jitter, postDeadlineSkipped: skipped };
          if (lastSig !== undefined) w.solio.lastSkippedSig = lastSig;
          w.deadline = dl;
        }
      }
    }
    // ours: E.ep on every listed id, from the block only when it is the last data before the week's deadline
    R.weeks.forEach((w) => {
      if (!isO(w.solio)) return;
      const qualifies = ME && isO(MC.gw) && MC.gw.next === w.gw && tparse(MC.asOf) < tparse(w.deadline);
      if (qualifies && (!isO(w.ours) || tparse(MC.asOf) >= tparse(w.ours.asOf))) {
        const ep = {}; let partial = 0;
        Object.keys(w.solio.s).map(Number).sort((a, b) => a - b).forEach((id) => { if (ME.P[id]) ep[id] = r3(epOf(ME, id, w.gw)); else partial++; });
        w.ours = { asOf: MC.asOf, hash: isO(opts) && typeof opts.hash === "string" ? opts.hash : null, ep, oursPartial: partial };
        w.oursWhy = "";
      } else if (!isO(w.ours)) w.oursWhy = isO(MC) && isO(MC.gw) && (tparse(MC.asOf) >= tparse(w.deadline) || MC.gw.next > w.gw) ? "No data of ours from before the GW" + w.gw + " deadline was in hand." : "";
      else if (isO(w.ours)) { const miss = Object.keys(w.solio.s).filter((k) => !fin(w.ours.ep[k])).length; if ((w.ours.oursPartial || 0) !== miss) w.ours.oursPartial = miss; }
    });
    R.weeks.forEach((w) => { logPublished(w, PRE, MC); });
    R.weeks.forEach((w) => { const r = scoreWeek(w, MC); if (r || w.result) w.result = r; });
    let PG = null; try { PG = require(path.join(__dirname, "..", "src", "engine.js")).promotionGate; } catch (e) { PG = null; }
    R.verdict = verdict(R.weeks, PG);
    const T = { classic: tbZero(), draft: tbZero() };
    R.weeks.forEach((w) => { if (isO(w.result) && isO(w.result.tb)) ["classic", "draft"].forEach((g) => { Object.keys(T[g]).forEach((k) => { T[g][k] += (w.result.tb[g] || {})[k] || 0; }); }); });
    R.tbTotals = T;
    return { record: R, changed: JSON.stringify(R) !== before, notes };
  } catch (e) { return { record: isO(record) ? record : emptyRecord(), changed: false, notes: ["the record could not be updated: " + String(e && e.message || e)] }; }
}

/* ───────────────────────── files ───────────────────────── */
function readJsonSafe(file) { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return null; } }
const rootOf = (root) => (typeof root === "string" && root ? root : path.join(__dirname, ".."));
function loadSnapshot(root, hash) {
  const sol = readJsonSafe(path.join(rootOf(root), "data", "solio.json"));
  if (!isO(sol)) return { sol: null, why: "no copy" };
  if (sol.ok !== false && sol.blockHash !== hash) return { sol, why: "other-block" };
  return { sol, why: sol.ok === false ? "no-feed" : "" };
}
function loadRecord(root) { const R = readJsonSafe(path.join(rootOf(root), "data", "solio_record.json")); return isO(R) && Array.isArray(R.weeks) ? R : emptyRecord(); }
function snapshotOf(parsed, mapped, fetchedAt, hash, asOf) {
  const rows = parsed.rows.map((r) => ({ name: r.name, team: r.team, pos: r.pos, s: r3(r.s), price: r.price, lists: r.lists }))
    .sort((a, b) => b.s - a.s || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || (a.team < b.team ? -1 : a.team > b.team ? 1 : 0));
  return { schema: 1, source: SOURCE, ok: true, fetchedAt, generatedAt: parsed.generatedAt, confirmedAt: null, gameweek: parsed.gameweek, deadlineIso: parsed.deadlineIso,
    blockHash: hash, blockAsOf: asOf,
    counts: Object.assign({}, parsed.counts, mapped.counts),
    cutoff: r3(parsed.cutoff), topN: parsed.topN, boundOk: parsed.boundOk, rows, players: mapped.players, unmatched: mapped.unmatched, unknownKeys: mapped.unknownKeys, stale: null };
}
function writeAtomic(file, text) { const tmp = file + ".tmp-" + process.pid; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); }
const jtext = (x) => JSON.stringify(x, null, 1) + "\n";

/* ───────────────────────── PRE.solio (folded by precompute.cjs) ───────────────────────── */
function fold(o) {
  const base = { ok: false, why: "no copy", source: SOURCE };
  try {
    o = isO(o) ? o : {};
    const MC = o.MC, PLAN = o.PLAN, hash = o.hash, root = o.root;
    const snap = loadSnapshot(root, hash), sol = snap.sol;
    const lineups = lineupsToDecide(MC, PLAN, o.STATE, o.sheet);
    const TB = tieBreaks(MC, PLAN, solForTieBreaks(snap), lineups, o.opts);
    const R = loadRecord(root);
    const record = { weeks: R.weeks.map((w) => ({ gw: w.gw, generatedAt: isO(w.solio) ? w.solio.generatedAt : null, hoursBefore: isO(w.solio) ? w.solio.hoursBefore : null,
      n: isO(w.result) && isO(w.result.solio) ? w.result.solio.n : 0, solio: isO(w.result) ? w.result.solio : null, ours: isO(w.result) ? w.result.ours : null,
      lead: isO(w.result) ? w.result.lead : null, scored: isO(w.result), oursWhy: w.oursWhy || "" })), verdict: R.verdict, tbTotals: R.tbTotals };
    const U = usability(snap.why === "other-block" ? null : sol, MC, hash);
    const LC = levelFor(PLAN, "classic", o.opts);
    const out = Object.assign({}, base, { buildAsOf: isO(MC) && typeof MC.asOf === "string" ? MC.asOf : null, tieBreaks: TB, record, level: LC.level, tol: LC.tol, levelFrom: LC.from, levelDraft: LEVEL_CAP, minGap: MIN_GAP, disagree: DISAGREE, firstGw: FIRST_GW, tbFew: TB_FEW });
    if (!isO(sol)) return Object.assign(out, { ok: false, why: "no copy", usable: false, unusable: "no-feed" });
    if (snap.why === "other-block") return Object.assign(out, { ok: false, why: "mapped on other data (" + sol.blockHash + ")", usable: false, unusable: "other-block" });
    if (sol.ok === false) return Object.assign(out, { ok: false, why: "no copy" + (isO(sol.stale) ? " (" + sol.stale.why + ")" : ""), usable: false, unusable: "no-feed", stale: sol.stale || null });
    const players = {}; (sol.players || []).forEach((p) => { players[p.id] = { s: p.s, lists: p.lists }; });
    return Object.assign(out, { ok: true, why: "", gw: sol.gameweek, generatedAt: sol.generatedAt, fetchedAt: sol.fetchedAt, deadlineIso: sol.deadlineIso, blockAsOf: sol.blockAsOf, stale: sol.stale || null,
      usable: TB.usable, unusable: TB.usable ? "" : TB.why, ageH: U.ageH, staleH: TB.why === "stale" && fin(U.staleH) ? U.staleH : null, counts: sol.counts, cutoff: sol.cutoff, topN: sol.topN, boundOk: sol.boundOk, unknownKeys: sol.unknownKeys || [], players });
  } catch (e) { return Object.assign(base, { why: "failed: " + String(e && e.message || e) }); }
}

/* ───────────────────────── the CLI ───────────────────────── */
function parseArgs(argv) {
  const o = { write: false, offline: null, now: null, root: path.join(__dirname, ".."), block: null, seed: null, fetchedAt: null, print: false };
  const need = ["--offline", "--now", "--root", "--block", "--seed", "--fetched-at"];
  if (!Array.isArray(argv)) argv = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") o.write = true; else if (a === "--print") o.print = true;
    else if (need.indexOf(a) >= 0) { const v = argv[++i]; if (v === undefined) return { bad: a + " needs a value" };
      if (a === "--offline") o.offline = v; else if (a === "--now") o.now = v; else if (a === "--root") o.root = path.resolve(v); else if (a === "--block") o.block = path.resolve(v); else if (a === "--seed") o.seed = v; else o.fetchedAt = v; }
    else return { bad: "unknown argument " + a };
  }
  return o;
}
const isoZ = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace(".000Z", "Z");
async function run(opts) {
  opts = isO(opts) ? opts : {};
  const root = opts.root || path.join(__dirname, "..");
  try {
    const nowMs = opts.now ? tparse(opts.now) : Date.now();
    if (!fin(nowMs)) return { code: 2, line: "solio: --now is not a time" };
    const MC = readJsonSafe(opts.block || path.join(root, "data", "mc_data.json"));
    if (!isO(MC)) return { code: 1, line: "solio: no block (data/mc_data.json) to match the copy to" };
    const ME = freshME(MC); if (!ME) return { code: 1, line: "solio: the engine could not be built on the block" };
    const hash = require("./export.js").buildInput(MC, ME).hash;
    const solFile = path.join(root, "data", "solio.json"), recFile = path.join(root, "data", "solio_record.json");
    const prev = readJsonSafe(solFile), prevText = fs.existsSync(solFile) ? fs.readFileSync(solFile, "utf8") : null;
    const prevRecText = fs.existsSync(recFile) ? fs.readFileSync(recFile, "utf8") : null, prevRec = readJsonSafe(recFile);
    /* review, 5 Dec: a file that exists but cannot be read is kept byte for byte (a merge marker, a cut write), never taken for "none" */
    const solUnreadable = prevText !== null && !isO(prev), recUnreadable = prevRecText !== null && !(isO(prevRec) && Array.isArray(prevRec.weeks));
    const PRE = readJsonSafe(path.join(root, "data", "pre.json"));
    let raw;
    if (opts.seed) raw = { ok: true, raw: fs.readFileSync(opts.seed, "utf8") };
    else raw = await fetchFeed(nowMs, { offline: opts.offline || undefined, fetch: opts.fetch, sleep: opts.sleep });
    const parsed = raw.ok ? parseFeed(raw.raw) : { ok: false, why: raw.why };
    let sol, line;
    if (parsed.ok) {
      const mapped = mapRows(parsed.rows, MC);
      const same = isO(prev) && prev.ok !== false && typeof prev.fetchedAt === "string" && typeof prev.generatedAt === "string" && sameCopy(prev, parsed);
      const fetchedAt = opts.seed && opts.fetchedAt ? opts.fetchedAt : same ? prev.fetchedAt : isoZ(nowMs);
      sol = snapshotOf(parsed, mapped, fetchedAt, hash, MC.asOf);
      if (same) { sol.generatedAt = prev.generatedAt; sol.confirmedAt = confirmedOf(prev, parsed); }
    } else if (isO(prev) && prev.ok !== false && Array.isArray(prev.rows)) {
      sol = JSON.parse(JSON.stringify(prev));
      if (sol.blockHash !== hash) { const mp = mapRows(sol.rows, MC); sol.players = mp.players; sol.unmatched = mp.unmatched; sol.unknownKeys = mp.unknownKeys; Object.assign(sol.counts, mp.counts); sol.blockHash = hash; sol.blockAsOf = MC.asOf; }
      sol.stale = { why: parsed.why, at: isO(prev.stale) && typeof prev.stale.at === "string" ? prev.stale.at : isoZ(nowMs) };
    } else {
      sol = { schema: 1, source: SOURCE, ok: false, stale: { why: parsed.why, at: isO(prev) && isO(prev.stale) && typeof prev.stale.at === "string" ? prev.stale.at : isoZ(nowMs) } };
    }
    const keepSol = !parsed.ok && solUnreadable;   // nothing fresh to replace an unreadable last copy with: it stays as it is
    const RU = recUnreadable ? { record: null, notes: ["data/solio_record.json could not be read; kept as it is, not written"] } : updateRecord(isO(prevRec) ? prevRec : emptyRecord(), sol.ok === false ? null : sol, MC, PRE, { hash });
    const solText = jtext(sol), recText = RU.record ? jtext(RU.record) : prevRecText;
    const solChanged = !keepSol && solText !== prevText, recChanged = !recUnreadable && recText !== prevRecText;
    if (opts.write) { if (solChanged) writeAtomic(solFile, solText); if (recChanged) writeAtomic(recFile, recText); }
    const U = usability(sol, MC, hash), scored = RU.record ? RU.record.weeks.filter((w) => isO(w.result)).length : 0;
    const wr = (ch, f) => f + (opts.write ? (ch ? " written" : " unchanged") : (ch ? " would change (dry run)" : " unchanged"));
    const tail = (RU.record ? " · record " + RU.record.weeks.length + " week" + (RU.record.weeks.length === 1 ? "" : "s") + ", " + scored + " scored" : "") + " · " +
      (keepSol ? "data/solio.json unreadable, kept as is, not written" : wr(solChanged, "data/solio.json")) + ", " +
      (recUnreadable ? "data/solio_record.json unreadable, kept as is, not written" : wr(recChanged, "data/solio_record.json"));
    if (parsed.ok) {
      const why = U.usable ? "usable" : "not usable (" + U.why + (U.why === "other-gw" ? ": the copy is for GW" + sol.gameweek + ", the block's next gameweek is GW" + MC.gw.next + "; no tie-break" : U.why === "before-first" ? ": tie-breaks start with GW" + FIRST_GW : "") + ")";
      line = "solio: GW" + sol.gameweek + " copy made " + sol.generatedAt.replace(/\.\d+Z$/, "Z") + " · " + sol.counts.matched + " matched, " + sol.counts.unmatched + " not found, " + sol.counts.ambiguous + " ambiguous · cutoff " + sol.cutoff.toFixed(2) + " · " + why + tail;
    } else if (sol.ok !== false) line = "solio: feed not read (" + parsed.why + ") · kept the last good copy (GW" + sol.gameweek + ", made " + String(sol.generatedAt).replace(/\.\d+Z$/, "Z") + "), marked stale" + tail + " · exit 0";
    else line = "solio: feed not read (" + parsed.why + ") · " + (keepSol ? "the last copy could not be read either, nothing to use" : "no earlier copy, nothing to use") + tail + " · exit 0";
    return { code: 0, line, sol, record: RU.record, notes: RU.notes, usable: U };
  } catch (e) { return { code: 1, line: "solio: internal error: " + String(e && e.stack || e).split("\n").slice(0, 2).join(" | ") }; }
}

module.exports = { FEED_URL, SOURCE, UA, LISTS, TEAM_LISTS, POS, FIRST_GW, LEVEL_CAP, MIN_GAP, DISAGREE, STALE_H, SCORE_MIN_N, TB_FEW, TIMEOUT_MS, RETRIES, RULE,
  feedUrl, fetchFeed, parseFeed, mapRows, usability, levelFor, fifteenOf, baseClassicWeek, baseFromFifteen, draftFieldRoster, lineupsToDecide, solioKey, solioPick,
  legalXi, decideLineup, tieBreaks, findLineup, lineupFor, printedArmband, weeklyAgrees, shortItem, spearman, pointStats, actualPoints, scoreWeek, verdict,
  logPublished, updateRecord, loadSnapshot, loadRecord, emptyRecord, fold, run, parseArgs, freshME, deadlineOf, CONFIRM_STEP_H, publishedOf, solForTieBreaks,
  copySig, sameCopy, confirmedOf };

if (require.main === module) {
  const o = parseArgs(process.argv.slice(2));
  if (o.bad) { console.log("solio: refused: " + o.bad + " (expected --write, --offline <file>, --now <iso>, --root <dir>, --block <file>, --seed <file> --fetched-at <iso>, --print)"); process.exit(2); }
  run(o).then((r) => {
    if (o.print && r.sol) console.log(JSON.stringify({ usable: r.usable, counts: r.sol.counts, notes: r.notes }, null, 1));
    console.log(r.line); process.exit(r.code);
  }, (e) => { console.log("solio: internal error: " + String(e && e.message || e)); process.exit(1); });
}
