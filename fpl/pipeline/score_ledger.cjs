#!/usr/bin/env node
/* pipeline/score_ledger.cjs — the forecast ledger: every chance and every range the app publishes that a later gameweek
   can settle is written down the day it is published, and scored once that gameweek is played. Calibration measured on
   the app's own published words, not only on a backtest (the manager's ask of 30 Nov 2026 for a statistically grounded
   measure of certainty; CLAUDE.md A2: shown with its error, never certified "100").

   data/forecast_ledger.json = { v: 1, rows: [ { id, at, hash, game, kind, event, cond, target, resolveGw, p | range {p10, p50, p90},
                                                 outcome: null, scoredAt: null, resolve, [pRaw], [made], [ref], [void] } ] }
     pRaw       a certainty row's bare-draws chance beside its calibrated p, so the two are scored side by side on the same events
     made       the gameweek the block was for when the row was logged (horizon = resolveGw - made); older rows take it from
                their time against the block's deadlines
     ref        the reference chance the row is scored against where a coin is not the right one (December: one in the
                number of sides in the race; the claims' land odds: a flat three in four)
     void       set instead of an outcome when the forecast's premise did not happen: a claim never lodged (claim_not_lodged) or
                lodged with another drop or below a sheet line not lodged, out of order, or under an extra claim of his that landed
                (claim_order_changed). Counted apart, never scored. A run the block no longer holds whole waits, never voids.
     event      what happens in the world (one Draft match is one event however many rows describe it)
     cond       null for an unconditional forecast; "as-is" or "plan" for a forecast that assumes a roster (resolve.roster)
     target     what will settle it, in plain words
     resolve    how the block settles it (the players, sides, match or table it reads); written at append time so the
                score never depends on a file that has since moved on

   append(root, pre)   adds the forecasts published in PRE once per (id, hash, value), so a corrected republish under the same
                       input hash is recorded too: every PRE.certainty entry that settles on points (when PRE.certainty
                       exists), each Draft head-to-head win chance and score range (PRE.h2h, PRE.draftAssault.h2h), the waiver
                       land odds while a run is still to come (PRE.claims.land), and the finishing-forecast bands of
                       data/forecast.json as ranges. Writes the ledger unless { write: false }.
   score(root, data)   fills outcome for every row whose gameweek has finished, from the baked block (data/mc_data.json)
                       and, for a Classic cup or head-to-head match (E-259), from the result row of data/live.json's matchup feed,
                       and returns { rows, resolved, voided, scored, brier, logLoss, coverage80, byGame {classic, draft}, series, note }.
                       One row per event IN EACH SERIES AND HORIZON is scored (the unconditional one, else the one whose
                       roster was the roster fielded; among the rows for one event at one horizon the latest, whatever
                       input hash it was published under): a raw head-to-head win chance and the certainty entry for the
                       same match are two series, each scored. series: one line per series (the row's
                       kind) and horizon, with n, weeks, Brier against its reference and a week-jackknife SE, the raw Brier
                       beside it where pRaw is stored, coverage for ranges; under MIN_WEEKS resolved gameweeks a series says
                       "too few to say" and carries no figure. The top-level brier and coverage80 are one game's pooled figure
                       only when the settled rows are one game's and span MIN_WEEKS gameweeks; otherwise null.
                       Writes only with { write: true }.

   node pipeline/score_ledger.cjs --print                 the summary
   node pipeline/score_ledger.cjs --append [--write]      what today's data/pre.json adds (written only with --write)
   node pipeline/score_ledger.cjs --score [--write]       fill the outcomes the block can settle (written only with --write)
   node pipeline/score_ledger.cjs --out <file>            the summary as JSON
   Classic and Draft rows are never added together (N3). No manager's personal name is ever written. */
"use strict";
const fs = require("fs"), path = require("path");

const FILE = (root) => path.join(root, "data", "forecast_ledger.json");
function load(root) { try { const L = JSON.parse(fs.readFileSync(FILE(root), "utf8")); if (L && L.v === 1 && Array.isArray(L.rows)) return L; } catch (e) { /* a new ledger */ } return { v: 1, rows: [] }; }
function save(root, L) { fs.writeFileSync(FILE(root), JSON.stringify(L, null, 1) + "\n"); }
const readJson = (root, rel) => { try { return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")); } catch (e) { return null; } };
const rd = (x) => (Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : null);
/* Fewer resolved gameweeks than this and a series (or a game's pooled figure) prints "too few to say" (the decision-level
   calibration's ledger design: under 8 blocks no score is shown). */
const MIN_WEEKS = 8;
/* pipeline/bake.js keeps the league's last 40 Draft transactions (draft.tx); a run that starts at the window's first row of a
   full window may have been cut, so its claims wait rather than settle on part of the run. */
const TX_WINDOW = 40;

/* ─────────────── what a published figure says ─────────────── */
const UNIT = { m: 1e6, k: 1e3 };
function num(s, u) { const v = parseFloat(s); return Number.isFinite(v) ? v * (UNIT[u] || 1) : NaN; }
function parseRange(cell) {          // "5th (2–8)", "3.81m (1.99m–5.81m)", "22.6 (18–28)" → {p10, p50, p90}; the bracket is the 10th–90th
  const m = /^\s*([\d.]+)\s*(m|k)?(?:st|nd|rd|th)?\s*\(\s*([\d.]+)\s*(m|k)?(?:st|nd|rd|th)?\s*[–-]\s*([\d.]+)\s*(m|k)?(?:st|nd|rd|th)?\s*\)\s*$/.exec(String(cell || ""));
  if (!m) return null; const a = num(m[1], m[2]), b = num(m[3], m[4]), c = num(m[5], m[6]); if (![a, b, c].every(Number.isFinite)) return null;
  return { p10: Math.min(b, c), p50: a, p90: Math.max(b, c) };
}
function parsePct(cell) { const m = /^\s*([\d.]+)\s*%\s*$/.exec(String(cell || "")); return m ? parseFloat(m[1]) / 100 : null; }
const colGw = (c) => { const m = /^GW(\d+)$/.exec(String(c || "").trim()); return m ? +m[1] : String(c).trim() === "Final" ? 38 : null; };
const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function sideOf(week, chip) {         // a planned week as a side the block can score: eleven, bench in order, keeper, armband, chip
  if (!week || !Array.isArray(week.xi)) return null; const bb = (chip || week.chip) === "bboost";
  return { xi: bb ? week.xi.concat(week.bench || [], week.gk2 ? [week.gk2] : []) : week.xi.slice(), bench: bb ? [] : (week.bench || []).slice(), gk: bb ? null : week.gk2 || null,
    c: week.cap || null, v: week.vice || null, tc: (chip || week.chip) === "3xc", hits: week.hits || 0 }; }

const draftSide = (b) => (b ? { xi: b.xi.map((p) => p.id), bench: b.bench.map((p) => p.id), gk: b.benchGk ? b.benchGk.id : null, c: null, v: null, tc: false, hits: 0 } : null);
function certaintyRows(pre, ctx, base, skipped) {
  const C = pre && pre.certainty, out = []; if (!C || !C.entries) return out;
  const PLAN = ctx.PLAN, P = {}; ((ctx.DATA && ctx.DATA.players) || []).forEach((p) => { P[p.id] = p; });
  const planWeek = (g) => PLAN && PLAN.plan && (PLAN.plan.weeks || []).find((w) => w.gw === g);
  Object.keys(C.entries).sort().forEach((id) => {
    const e = C.entries[id]; if (!e || !e.ok || !Number.isFinite(e.p)) return;
    const weeks = (e.basis && Array.isArray(e.basis.weeks) ? e.basis.weeks : []).filter(Number.isFinite), last = weeks.length ? Math.max.apply(null, weeks) : null;
    const row = (resolve, target, gw, event) => out.push(Object.assign({}, base, { id: "cert:" + id, game: e.game, kind: "certainty:" + (e.kind || "pair"), event: event || "cert:" + id, cond: null, target, resolveGw: gw, p: e.p },
      Number.isFinite(e.pRaw) ? { pRaw: e.pRaw } : {}, { outcome: null, scoredAt: null, resolve }));
    let m;
    if (/-season$/.test(id)) { skipped.push(id + " (settles at GW38 on a path never played)"); return; }
    if ((m = /^d-h2h-(\d+)$/.exec(id))) { const g = +m[1]; row({ type: "h2h", gw: g, me: ctx.me, opp: e.b, ties: "half" }, ctx.me + " outscore " + e.b + " in Draft GW" + g + " (a draw counts half)", g, "draft-h2h-" + g); return; }
    // E-259: a Classic cup or head-to-head match settles on the match's own result, read from the matchup feed once it is played
    if ((m = /^c-(h2h|cup)-(\d+)-(\d+)$/.exec(id))) { const g = +m[3], lg = +m[2], mt = e.basis && e.basis.match, opp = mt && Number.isInteger(mt.opp) ? mt.opp : null;
      if (opp === null) { skipped.push(id + " (the entry names no opponent)"); return; }
      // a cup tie or a league's knockout round has no draw: the game settles a level score by its tie-break, so the row says so
      const ko = m[1] === "cup" || !!(mt && mt.knockout === true);
      // E-312 (31 Dec 2026): the manager's own team is written "your team": its name on the Classic game carries his own, and this file is public
      row({ type: "classic-match", kind: m[1], league: lg, gw: g, opp, ties: ko ? null : "half" }, "Classic GW" + g + ": your team beat " + e.b + " in the " + (m[1] === "cup" ? "cup" : "head-to-head league") + " " + lg +
        (ko ? " (after hits; a level score goes to the tie-break, never a draw)" : " (after hits; a level score counts half)"), g, "classic-" + m[1] + "-" + lg + "-" + g); return; }
    if ((m = /^c-armband-(\d+)$/.exec(id))) { const g = +m[1], w = planWeek(g); if (!w || !P[w.cap] || !P[w.vice] || String(e.a).indexOf(P[w.cap].n) < 0 || String(e.b).indexOf(P[w.vice].n) < 0) { skipped.push(id + " (its captain is not the plan's)"); return; }
      // the two sides the entry compares: the plan's week with the armband one way and the other (the game's own armband
      // and substitution rules, so a captain who does not play passes the armband on and the two sides tie)
      const a = sideOf(w); if (!a) { skipped.push(id + " (the plan's week is not a side)"); return; } const b = Object.assign({}, a, { c: a.v, v: a.c });
      row({ type: "sides", weeks: { [g]: { a, b } } }, "Classic GW" + g + ": the plan's side with " + P[w.cap].n + " as captain outscores it with " + P[w.vice].n + " (equal counts half)", g); return; }
    if ((m = /^c-moves-(\d+)$/.exec(id))) { const g = +m[1], w = planWeek(g); let hold = null;
      try { const M = ctx.E.create(ctx.DATA), b = M.bestXI(M.classicSquad().squad, g); hold = b ? { xi: b.xi.map((p) => p.id), bench: b.bench.map((p) => p.id), gk: b.benchGk ? b.benchGk.id : null, c: b.cap.id, v: b.vice.id, tc: false, hits: 0 } : null; } catch (err) { hold = null; }
      const a = sideOf(w); if (!a || !hold) { skipped.push(id + " (the sides could not be rebuilt)"); return; }
      row({ type: "sides", weeks: { [g]: { a, b: hold } } }, "Classic GW" + g + ": the plan's moves outscore holding the saved fifteen (after hits; equal counts half)", g); return; }
    if ((m = /^c-wc-(now|nowfh|latest|never)$/.exec(id) || /^c-(bb-now)$/.exec(id))) { const path_ = { now: "now", nowfh: "nowFh", latest: "latest", never: "never", "bb-now": "bbNow" }[m[1]], T = PLAN && PLAN.timing && PLAN.timing[path_];
      const aw = (T && T.weeks) || [], bw = (PLAN && PLAN.plan && PLAN.plan.weeks) || [], spec = {};
      weeks.forEach((g) => { const a = sideOf(aw.find((x) => x.gw === g)), b = sideOf(bw.find((x) => x.gw === g)); if (a && b) spec[g] = { a, b }; });
      if (!weeks.length || Object.keys(spec).length !== weeks.length) { skipped.push(id + " (a week of either path is missing)"); return; }
      row({ type: "sides", weeks: spec }, "Classic GW" + weeks[0] + "–" + last + ": " + e.a + " outscores " + e.b + " (after hits; equal counts half)", last); return; }
    if ((m = /^d-(claim|signnow)-(\d+)-(\d+)$/.exec(id))) { const add = +m[2], drop = +m[3]; if (!weeks.length) { skipped.push(id + " (no weeks)"); return; }
      // the event the entry forecasts: the roster with the swap against the roster as it is, each week's best eleven
      let spec = null; try { const M = ctx.E.create(ctx.DATA), R0 = M.draftRoster(), R1 = R0.filter((p) => p.id !== drop).concat(M.P[add] ? [M.P[add]] : []);
        if (R1.length === R0.length && R0.some((p) => p.id === drop)) { spec = {}; weeks.forEach((g) => { const a = draftSide(M.bestXI(R1, g)), b = draftSide(M.bestXI(R0, g)); if (a && b) spec[g] = { a, b }; }); } } catch (err) { spec = null; }
      if (!spec || Object.keys(spec).length !== weeks.length) { skipped.push(id + " (the two rosters' elevens could not be rebuilt)"); return; }
      row({ type: "sides", weeks: spec }, "Draft GW" + weeks[0] + "–" + last + ": the roster with " + ((P[add] && P[add].n) || add) + " for " + ((P[drop] && P[drop].n) || drop) + " outscores the roster as it is, each week's best eleven with the game's substitutions (equal counts half)", last); return; }
    skipped.push(id + " (does not settle on points)");
  });
  return out;
}
/* A forecast's league is the block's league only when the forecast's own "Now" cell ("8th of 11") is that league's rank
   and size today; the row then settles on that league's id, never on a name that merely starts the same. */
function leagueFor(name, nowCell, DATA) {
  const m = /^\s*(\d+)(?:st|nd|rd|th)\s+of\s+(\d+)\s*$/.exec(String(nowCell || "")); if (!m) return { why: "its Now cell is not a place of a size" };
  const want = slug(name), L = ((DATA && DATA.classic && DATA.classic.leagues) || []).filter((x) => { const s = slug(x.name); return s === want || s.indexOf(want + "-") === 0; });
  const hit = L.filter((x) => x.rank === +m[1] && x.n === +m[2]);
  return hit.length === 1 ? { id: hit[0].id } : { why: L.length ? "no league in the block has its place now (" + m[1] + " of " + m[2] + ")" : "the block does not carry that league" };
}
function forecastRows(F, base, skipped, DATA) {
  const out = []; if (!F) return out;
  const push = (r) => out.push(Object.assign({}, base, { event: r.id, cond: null, outcome: null, scoredAt: null }, r));
  ((F.classic && F.classic.sections) || []).forEach((s) => { const now = s.cols.findIndex((c) => String(c).trim() === "Now"); s.rows.forEach((r) => { let lg = null; s.cols.forEach((c, j) => {
    const g = colGw(c); if (!g) return; const rg = parseRange(r.cells[j]); if (!rg) return;
    if (/^Mini-leagues/i.test(s.title) || /^Head-to-head/i.test(s.title)) { lg = lg || leagueFor(r.k, now >= 0 ? r.cells[now] : null, DATA);
      if (lg.id == null) { skipped.push("forecast " + s.title + " / " + r.k + " " + c + " (" + lg.why + ")"); return; }
      push({ id: "fc-c-league-" + slug(r.k) + "-" + g, game: "classic", kind: "forecast:league-place", target: "Classic: place in " + r.k + " after GW" + g, resolveGw: g, range: rg, resolve: { type: "classic-league", id: lg.id, name: r.k, gw: g } }); }
    else if (/^Overall/i.test(s.title) && r.k === "Central case") push({ id: "fc-c-rank-" + g, game: "classic", kind: "forecast:overall-rank", target: "Classic: overall rank after GW" + g, resolveGw: g, range: rg, resolve: { type: "classic-rank", gw: g } });
    else if (/^Overall/i.test(s.title) && r.k === "Your points") push({ id: "fc-c-points-" + g, game: "classic", kind: "forecast:points", target: "Classic: total points after GW" + g, resolveGw: g, range: rg, resolve: { type: "classic-points", gw: g } });
    else skipped.push("forecast " + s.title + " / " + r.k + " (a scenario, not the forecast)"); }); }); });
  ((F.draft && F.draft.sections) || []).forEach((s) => { if (!/league place/i.test(s.title)) { skipped.push("forecast " + s.title + " (scenarios after the re-draft)"); return; }
    s.rows.forEach((r) => s.cols.forEach((c, j) => { const g = colGw(c); if (!g) return; const cell = r.cells[j], rg = parseRange(cell), p = parsePct(cell);
      if (r.k === "Place" && rg) push({ id: "fc-d-place-" + g, game: "draft", kind: "forecast:league-place", target: "Draft: league place after GW" + g, resolveGw: g, range: rg, resolve: { type: "draft-place", gw: g } });
      else if (r.k === "H2H points" && rg) push({ id: "fc-d-points-" + g, game: "draft", kind: "forecast:league-points", target: "Draft: head-to-head league points after GW" + g, resolveGw: g, range: rg, resolve: { type: "draft-points", gw: g } });
      else if (r.k === "Top 3" && p != null) push({ id: "fc-d-top3-" + g, game: "draft", kind: "forecast:top3", target: "Draft: in the top three after GW" + g, resolveGw: g, p, resolve: { type: "draft-place-at-most", gw: g, n: 3 } });
      else if (r.k === "Last" && p != null) push({ id: "fc-d-last-" + g, game: "draft", kind: "forecast:last", target: "Draft: last after GW" + g, resolveGw: g, p, resolve: { type: "draft-place-last", gw: g } });
      else if (cell) skipped.push("forecast Draft " + r.k + " " + c + " (not a number the block can settle)"); })); });
  return out;
}

/* Every forecast PRE publishes that a later gameweek can settle. */
function rowsFrom(pre, ctx) {
  ctx = ctx || {}; const DATA = ctx.DATA || {}, made = DATA.gw && Number.isFinite(DATA.gw.next) ? DATA.gw.next : null;
  const base = Object.assign({ at: pre && pre.at || null, hash: pre && pre.hash || null }, made !== null ? { made } : {}), skipped = [], out = [];
  const me = ctx.me || (DATA.draft && DATA.draft.me) || "my team"; ctx = Object.assign({}, ctx, { me });
  out.push.apply(out, certaintyRows(pre, ctx, base, skipped));
  const H = pre && pre.h2h;
  if (H && Number.isFinite(H.win) && H.game === "draft") {
    out.push(Object.assign({}, base, { id: "h2h-" + H.gw, game: "draft", kind: "h2h-win", event: "draft-h2h-" + H.gw, cond: null, target: me + " beat " + H.opp + " in Draft GW" + H.gw + " (a draw is not a win)", resolveGw: H.gw, p: H.win, outcome: null, scoredAt: null, resolve: { type: "h2h", gw: H.gw, me, opp: H.opp, ties: "lose" } }));
    [["me", H.me, me], ["opp", H.them, H.opp]].forEach(([k, d, who]) => { if (!d || ![d.p10, d.p50, d.p90].every(Number.isFinite)) return;
      out.push(Object.assign({}, base, { id: "h2h-score-" + k + "-" + H.gw, game: "draft", kind: "h2h-score", event: "draft-h2h-score-" + k + "-" + H.gw, cond: null, target: who + "'s points in the Draft GW" + H.gw + " match against " + (k === "me" ? H.opp : me), resolveGw: H.gw,
        range: { p10: d.p10, p50: d.p50, p90: d.p90 }, outcome: null, scoredAt: null, resolve: { type: "h2h-score", gw: H.gw, me, opp: H.opp, side: k } })); }); }
  const A = pre && pre.draftAssault, ids = (L) => (Array.isArray(L) ? L.map(Number).filter(Number.isFinite).sort((a, b) => a - b) : null);
  const asIs = ids(((DATA.draft && DATA.draft.rosters) || {})[me]);
  ((A && A.h2h) || []).forEach((x) => { if (!x || !x.ok) return;
    [["now", x.winNow, "with the roster as it stands", "as-is", asIs], ["plan", x.winAssault, "with the weekly plan's signings", "plan", ids(A.rosterAt && A.rosterAt[x.gw])]].forEach(([k, p, how, cond, roster]) => { if (!Number.isFinite(p)) return;
      if (!roster) { skipped.push("assault-h2h-" + x.gw + "-" + k + " (the roster it assumes is not published)"); return; }
      out.push(Object.assign({}, base, { id: "assault-h2h-" + x.gw + "-" + k, game: "draft", kind: "h2h-win", event: "draft-h2h-" + x.gw, cond, target: me + " beat " + x.opp + " in Draft GW" + x.gw + ", " + how + " (a draw is not a win)", resolveGw: x.gw, p, outcome: null, scoredAt: null, resolve: { type: "h2h", gw: x.gw, me, opp: x.opp, ties: "lose", roster } })); }); });
  /* December's first-place chances, the drawn figure and the calibrated one as separate rows in separate series (rivals held,
     and with their chips), logged before the month's first deadline so they can be scored when the month ends; each waits
     until the block carries the league's month table (classic.leagues[].month {from, to, rank}). */
  const DEC = pre && pre.december;
  if (DEC && DEC.ok && DEC.game === "classic" && DEC.month && Number.isFinite(DEC.month.stop)) {
    const mo = DEC.month;
    (DEC.leagues || []).forEach((L) => { if (!L || L.id == null) return; const ref = Number.isFinite(L.rivals) ? rd(1 / (L.rivals + 1)) : null;
      [["held", "rivals holding their fifteens"], ["chips", "rivals playing their chips and transfers"]].forEach(([v, how]) => { const S = L[v]; if (!S) return;
        [["raw", S.first, "as drawn (the plan at face value)"], ["cal", S.firstCal && S.firstCal.p, "calibrated (spread widened, the plan's level averaged over its judgment)"]].forEach(([k, p, what]) => {
          if (!Number.isFinite(p)) { skipped.push("dec-first-" + mo.id + "-" + L.id + "-" + v + "-" + k + " (no figure)"); return; }
          out.push(Object.assign({}, base, { id: "dec-first-" + mo.id + "-" + L.id + "-" + v + "-" + k, game: "classic", kind: "december-first:" + v + ":" + k, event: "dec-first-" + mo.id + "-" + L.id, cond: null,
            target: "Classic: first in " + L.name + "'s " + (mo.name || "month") + " table (GW" + mo.start + "–" + mo.stop + "), " + how + ", " + what, resolveGw: mo.stop, p }, ref !== null ? { ref } : {},
            { outcome: null, scoredAt: null, resolve: { type: "classic-league-month", id: L.id, from: mo.start, to: mo.stop } })); }); }); });
  }
  const CL = pre && pre.claims;
  if (CL && CL.land && Object.keys(CL.land).length) {
    if (DATA.draft && DATA.draft.waiversProcessed === false) { const g = DATA.gw && DATA.gw.next;
      Object.keys(CL.land).sort().forEach((add) => { const sheet = CL.sheet || [], at = sheet.findIndex((l) => String(l.add) === add), line = at >= 0 ? sheet[at] : null, p = CL.land[add]; if (!Number.isFinite(p)) return;
        // the sheet's drop and line number go into resolve: a claim lodged with another drop or at another place is void
        out.push(Object.assign({}, base, { id: "land-" + g + "-" + add, game: "draft", kind: "waiver-land", event: "land-" + g + "-" + add, cond: null, target: "Draft: the claim for player " + add + (line ? " (dropping " + line.drop + ", line " + (at + 1) + " of the sheet)" : "") + " lands at the GW" + g + " waiver run", resolveGw: g, p, ref: 0.75, outcome: null, scoredAt: null,
          resolve: { type: "land", gw: g, add: +add, drop: line ? +line.drop : null, order: line ? at + 1 : null, sheet: sheet.map((l) => [+l.add, +l.drop]), me } })); }); }
    else skipped.push("claims land odds (the run they describe has already processed)");
  }
  out.push.apply(out, forecastRows(ctx.FORECAST, base, skipped, DATA));
  return { rows: out, skipped };
}

/* One row per (id, hash, what it says and how it settles): a republish that changes the figure, adds the raw figure beside
   it or settles it another way is logged again; the latest of a series' rows for one event is the one scored. */
const keyOf = (r) => r.id + "|" + r.hash + "|" + JSON.stringify([Number.isFinite(r.p) ? r.p : r.range || null, Number.isFinite(r.pRaw) ? r.pRaw : null, r.resolve || null]);
function append(root, pre, opts) {
  opts = opts || {}; const L = load(root), have = new Set(L.rows.map(keyOf));
  const ctx = { DATA: opts.data || readJson(root, "data/mc_data.json"), PLAN: opts.plan || readJson(root, "data/plan.json"), FORECAST: opts.forecast !== undefined ? opts.forecast : readJson(root, "data/forecast.json") };
  try { ctx.E = require(path.join(root, "src", "mc_engine.js")); } catch (e) { ctx.E = null; }
  const got = rowsFrom(pre || {}, ctx), added = got.rows.filter((r) => !have.has(keyOf(r)));
  L.rows = L.rows.concat(added);
  if (opts.write !== false && added.length) save(root, L);
  return { added: added.length, total: L.rows.length, skipped: got.skipped, ledger: L };
}

/* ─────────────── settling ─────────────── */
function settle(r, D, X) {
  const R = r.resolve || {}, done = D.gw && D.gw.lastDone, FULL = {}; (D.players || []).forEach((p) => { FULL[p.id] = p; });
  const h = (id, g) => (FULL[id] && FULL[id].h && FULL[id].h[g]) || null, pts = (id, g) => (h(id, g) ? h(id, g)[1] : 0), played = (id, g) => !!(h(id, g) && h(id, g)[0] > 0);
  const cmp = (a, b) => (a > b ? 1 : a === b ? 0.5 : 0);
  const matches = ((D.draft && D.draft.matches) || []).filter((m) => m.fin);
  const table = (g) => { const T = {}; ((D.draft && D.draft.entries) || []).forEach((e) => { T[e.name] = { pts: 0, pf: 0 }; });
    matches.filter((m) => m.gw <= g).forEach((m) => { [[m.a, m.ap, m.bp], [m.b, m.bp, m.ap]].forEach(([t, f, a]) => { T[t] = T[t] || { pts: 0, pf: 0 }; T[t].pf += f; T[t].pts += f > a ? 3 : f === a ? 1 : 0; }); });
    const order = Object.keys(T).sort((x, y) => T[y].pts - T[x].pts || T[y].pf - T[x].pf || (x < y ? -1 : 1)); return { T, order }; };
  const me = R.me || (D.draft && D.draft.me);
  switch (R.type) {
    case "h2h": { const m = matches.find((x) => x.gw === R.gw && ((x.a === R.me && x.b === R.opp) || (x.b === R.me && x.a === R.opp))); if (!m) return null; const mine = m.a === R.me ? m.ap : m.bp, theirs = m.a === R.me ? m.bp : m.ap;
      return mine > theirs ? 1 : mine < theirs ? 0 : R.ties === "half" ? 0.5 : 0; }
    case "land": {           // his lodged claims for that run, in the order the game processed them (his own order)
      const DD = D.draft || {}, all = Array.isArray(DD.tx) ? DD.tx : [], runs = DD.waiverRuns;
      if (!landRunProcessed(R, D) || !Array.isArray(runs)) return null;
      // the block keeps only the league's last TX_WINDOW transactions (pipeline/bake.js): a run it no longer holds, or holds
      // from the window's first row (so perhaps cut), waits; a claim is never voided for want of rows the block dropped
      const i0 = all.findIndex((t) => t.gw === R.gw && t.kind === "w");
      if (i0 < 0) return runs.indexOf(R.gw) >= 0 ? null : { void: "claim_not_lodged" };      // a run with no claim from anyone
      if (i0 === 0 && all.length >= TX_WINDOW && runs[0] !== R.gw) return null;
      const tx = all.filter((t) => t.gw === R.gw && t.who === R.me && t.kind === "w");
      const hits = tx.filter((t) => t.in === R.add); if (!hits.length) return { void: "claim_not_lodged" };
      const t = R.drop != null ? hits.find((x) => x.out === R.drop) : hits[0]; if (!t) return { void: "claim_order_changed" };   // lodged with another drop
      const above = tx.slice(0, tx.indexOf(t));
      if (Array.isArray(R.sheet) && R.order != null) {
        // the sheet's lines above it, every one lodged and in the sheet's order; a line of his own above it changes the
        // premise only if it landed (a claim that fails is passed over and the next one tried)
        const onSheet = (x) => R.sheet.some((l) => l[0] === x.in && l[1] === x.out), sheetAbove = above.filter(onSheet);
        if (sheetAbove.length !== R.order - 1 || sheetAbove.some((x, j) => x.in !== R.sheet[j][0] || x.out !== R.sheet[j][1])) return { void: "claim_order_changed" };
        if (above.some((x) => !onSheet(x) && x.ok)) return { void: "claim_order_changed" };
      } else if (R.order != null && above.length + 1 !== R.order) return { void: "claim_order_changed" };
      return t.ok ? 1 : 0; }
    case "classic-league-month": {   // the league's month table, when the block carries it for exactly that month
      if (!(done >= R.to)) return null; const L = ((D.classic && D.classic.leagues) || []).find((x) => x.id === R.id), M = L && L.month;
      return M && M.from === R.from && M.to === R.to && Number.isFinite(M.rank) ? (M.rank === 1 ? 1 : 0) : null; }
    case "players": return cmp(played(R.a, R.gw) ? pts(R.a, R.gw) : 0, played(R.b, R.gw) ? pts(R.b, R.gw) : 0);
    case "h2h-score": { const m = matches.find((x) => x.gw === R.gw && ((x.a === R.me && x.b === R.opp) || (x.b === R.me && x.a === R.opp))); if (!m) return null; const mine = m.a === R.me ? m.ap : m.bp, theirs = m.a === R.me ? m.bp : m.ap;
      return R.side === "me" ? mine : theirs; }
    case "classic-match": {   // E-259: the result the game gave the match (after hits), as data/live.json's matchup feed reads it
      const F = X && X.LIVE && X.LIVE.matchupFeed; if (!F || F.why) return null;
      const lists = R.kind === "cup" ? (F.cups || []).filter((c) => c && c.league === R.league) : (F.h2h || []).filter((l) => l && l.id === R.league);
      const x = [].concat.apply([], lists.map((l) => l.rows || [])).find((y) => y && y.event === R.gw && y.opp === R.opp);
      if (!x || !x.done || !x.result) return null;
      return x.result === "W" ? 1 : x.result === "L" ? 0 : x.result === "D" && R.ties === "half" ? 0.5 : null; }
    case "sides": { let a = 0, b = 0; Object.keys(R.weeks).forEach((g) => { a += sideScore(R.weeks[g].a, +g, played, pts); b += sideScore(R.weeks[g].b, +g, played, pts); }); return cmp(a, b); }
    case "classic-league": { if (done !== R.gw || R.id == null) return null; const L = ((D.classic && D.classic.leagues) || []).find((x) => x.id === R.id); return L && Number.isFinite(L.rank) ? L.rank : null; }
    case "classic-rank": { const g = ((D.classic && D.classic.gws) || []).find((x) => x.gw === R.gw); return g && Number.isFinite(g.rank) ? g.rank : null; }
    case "classic-points": { const g = ((D.classic && D.classic.gws) || []).find((x) => x.gw === R.gw); return g && Number.isFinite(g.total) ? g.total : null; }
    case "draft-place": { const t = table(R.gw); const i = t.order.indexOf(me); return i < 0 ? null : i + 1; }
    case "draft-points": { const t = table(R.gw); return t.T[me] ? t.T[me].pts : null; }
    case "draft-place-at-most": { const t = table(R.gw); const i = t.order.indexOf(me); return i < 0 ? null : i + 1 <= R.n ? 1 : 0; }
    case "draft-place-last": { const t = table(R.gw); const i = t.order.indexOf(me); return i < 0 ? null : i + 1 === t.order.length ? 1 : 0; }
    default: return null;
  }
}
/* A waiver run has processed once its gameweek is done, or once the block, still before that gameweek, says the run is in. */
function landRunProcessed(R, D) { const done = (D.gw && D.gw.lastDone) || 0; return done >= R.gw || (!!D.gw && D.gw.next === R.gw && !!D.draft && D.draft.waiversProcessed === true); }
function sideScore(s, g, played, pts) {       // the game's automatic substitutions and armband, on the block's minutes
  let xi = s.xi.slice(); const bench = (s.bench || []).slice(), pos = (id) => sideScore.pos[id] || 0;
  xi.forEach((id, i) => { if (played(id, g)) return; if (pos(id) === 1) { if (s.gk && played(s.gk, g)) xi[i] = s.gk; return; }
    for (let b = 0; b < bench.length; b++) { const c = bench[b]; if (c == null || !played(c, g)) continue; const trial = xi.slice(); trial[i] = c; const cnt = { 2: 0, 3: 0, 4: 0 }; trial.forEach((x) => { if (pos(x) > 1) cnt[pos(x)]++; }); if (cnt[2] >= 3 && cnt[3] >= 2 && cnt[4] >= 1) { xi = trial; bench[b] = null; break; } } });
  let t = 0; xi.forEach((id) => { t += pts(id, g); }); const m = s.tc ? 2 : 1;
  if (s.c != null && played(s.c, g) && xi.indexOf(s.c) >= 0) t += m * pts(s.c, g); else if (s.v != null && played(s.v, g) && xi.indexOf(s.v) >= 0) t += m * pts(s.v, g);
  return t - 4 * (s.hits || 0); }
sideScore.pos = {};

function fill(L, D, X) {
  sideScore.pos = {}; (D.players || []).forEach((p) => { sideScore.pos[p.id] = p.p; });
  const done = (D.gw && D.gw.lastDone) || 0, at = D.asOf || null;
  // a claim's land odds settle as soon as its run has processed, while the block still holds the run's transactions
  const ready = (r) => r.resolveGw <= done || (!!r.resolve && r.resolve.type === "land" && landRunProcessed(r.resolve, D));
  L.rows.forEach((r) => { if (r.outcome != null || r.void || !ready(r)) return; const o = settle(r, D, X);
    if (o && typeof o === "object" && typeof o.void === "string") { r.void = o.void; r.scoredAt = at; return; }
    if (o == null || !Number.isFinite(o)) return; r.outcome = o; r.scoredAt = at;
    if (r.cond) r.condMet = condMet(r, D); });
  return L;
}
/* A conditional row describes the match actually played only if its roster is the fifteen fielded that week. */
function condMet(r, D) {
  const R = r.resolve || {}, mine = ((D.draft && D.draft.myGws) || []).find((x) => x.gw === R.gw);
  if (!mine || !Array.isArray(mine.picks) || !Array.isArray(R.roster)) return null;
  const f = mine.picks.map((p) => p.id).sort((a, b) => a - b); return f.length === R.roster.length && f.every((id, i) => id === R.roster[i]);
}
/* One row per event in each series (the row's kind) and horizon (resolveGw minus the gameweek the row was made for): the
   unconditional row, else the conditional row whose roster was fielded; among the rows for one event at one horizon, the
   latest (the last published before that gameweek's deadline, whatever input hash it was published under, so a refresh
   before the deadline replaces the earlier figure rather than adding a second score). The rest are counted as repeats, not
   scored. A raw head-to-head win chance and the certainty entry for the same match are different series, so each is
   scored; a row made a week earlier for the same match is another horizon, so it is scored in its own line.
   "Before the deadline" is checked, not assumed: a row whose time is at or after the deadline of the gameweek it was made
   for (a republish after the lock on a block not pulled again keeps `made`) is counted and never scored, so a figure
   written once the matches were under way cannot replace the forecast. Without the block's calendar nothing is late. */
function lateRow(r, D) {
  const m = madeOf(r, D); if (m === null) return false;
  // a row that settles on a gameweek before the one it was logged for was published after that gameweek's lock
  if (Number.isFinite(r.resolveGw) && r.resolveGw < m) return true;
  const e = ((D && D.gw && D.gw.events) || []).find((x) => x && x.id === m), dl = e && e.dl ? Date.parse(e.dl) : NaN, at = r.at ? Date.parse(r.at) : NaN;
  return Number.isFinite(dl) && Number.isFinite(at) && at >= dl;
}
function scoredRows(rows, D) {
  const G = new Map(); rows.forEach((r) => { if (r.outcome == null) return; const m = madeOf(r, D);
    const k = (r.event || r.id) + "|" + (r.kind || "") + "|" + (m === null ? "?" : r.resolveGw - m) + "|" + (Number.isFinite(r.p) ? "p" : "r"); if (!G.has(k)) G.set(k, []); G.get(k).push(r); });
  const out = [], counter = []; G.forEach((list) => {
    const rank = (r) => (!r.cond ? 1 : r.condMet === true ? (r.cond === "as-is" ? 2 : 3) : 9);
    // the later of two rows is the later in time, whatever notation each time is written in; string order only where a time does not parse
    const tm = (r) => { const t = r.at ? Date.parse(r.at) : NaN; return Number.isFinite(t) ? t : null; };
    const later = (a, b) => { const x = tm(a), y = tm(b); if (x !== null && y !== null && x !== y) return x > y ? -1 : 1; const s = String(a.at || ""), u = String(b.at || ""); return s > u ? -1 : s < u ? 1 : 0; };
    const best = list.filter((r) => !lateRow(r, D)).sort((a, b) => rank(a) - rank(b) || later(a, b) || (a.id < b.id ? -1 : 1))[0] || null;
    const scored = best && rank(best) < 9 ? best : null;
    if (scored) out.push(scored); list.forEach((r) => { if (r !== scored) counter.push(r); }); });
  return { out, counter };
}
function figures(P, G) {
  const clip = (p) => Math.min(1 - 1e-3, Math.max(1e-3, p));
  return { chances: P.length, ranges: G.length,
    brier: P.length ? rd(P.reduce((a, r) => a + (r.p - r.outcome) * (r.p - r.outcome), 0) / P.length) : null,
    logLoss: P.length ? rd(P.reduce((a, r) => a - (r.outcome * Math.log(clip(r.p)) + (1 - r.outcome) * Math.log(1 - clip(r.p))), 0) / P.length) : null,
    coverage80: G.length ? rd(G.filter((r) => r.outcome >= r.range.p10 && r.outcome <= r.range.p90).length / G.length) : null };
}
/* The gameweek a row was logged for: its own `made`, else the first deadline after its time on the block's calendar. */
function madeOf(r, D) {
  if (Number.isFinite(r.made)) return r.made;
  // as times, not strings: a deadline is written without milliseconds and a row's time with them, or with an offset
  const ev = ((D && D.gw && D.gw.events) || []).filter((e) => e && e.dl && r.at && Date.parse(e.dl) > Date.parse(r.at)).sort((a, b) => a.id - b.id);
  return ev.length ? ev[0].id : null;
}
/* The reference a series is scored against: the row's stored ref, else a coin for a pair of options or a match, a flat three
   in four for the claims' land odds, the share of places for a Draft top-three or last; none for anything else. */
function refOf(r, D) {
  if (Number.isFinite(r.ref)) return r.ref; const k = String(r.kind || ""), n = ((D && D.draft && D.draft.entries) || []).length;
  if (/^certainty:/.test(k) || k === "h2h-win") return 0.5; if (k === "waiver-land") return 0.75;
  if (k === "forecast:top3" && n) return Math.min(1, 3 / n); if (k === "forecast:last" && n) return 1 / n; return null;
}
/* A week-jackknife standard error: the statistic recomputed with each resolution gameweek left out in turn. */
function jackknife(rows, stat) {
  const wks = Array.from(new Set(rows.map((r) => r.resolveGw))).sort((a, b) => a - b); if (wks.length < 2) return null;
  const v = wks.map((w) => stat(rows.filter((r) => r.resolveGw !== w))).filter(Number.isFinite); if (v.length < 2) return null;
  const m = v.reduce((a, x) => a + x, 0) / v.length; return Math.sqrt((v.length - 1) / v.length * v.reduce((a, x) => a + (x - m) * (x - m), 0));
}
const brierOf = (rows, key) => rows.reduce((a, r) => a + (r[key] - r.outcome) * (r[key] - r.outcome), 0) / rows.length;
const covOf = (rows) => rows.filter((r) => r.outcome >= r.range.p10 && r.outcome <= r.range.p90).length / rows.length;
/* Per series (the row's kind) and horizon: what was logged, voided and scored, and the scores only once the series rests on
   minWeeks resolution gameweeks; below that it says "too few to say" and carries no figure. */
function seriesOf(rows, scored, D, minWeeks) {
  // keyed on the game too (N3): since E-259 both games log rows of kind certainty:h2h, and one series never pools the two
  const S = new Map(), keyR = (r) => { const m = madeOf(r, D); return (r.game || "?") + "|" + (r.kind || "?") + "|" + (m === null ? "?" : r.resolveGw - m); };
  rows.forEach((r) => { const k = keyR(r); if (!S.has(k)) { const m = madeOf(r, D); S.set(k, { series: r.kind || null, game: r.game || null, horizon: m === null ? null : r.resolveGw - m, logged: 0, voided: 0, rows: [], all: [] }); }
    const x = S.get(k); x.logged++; x.all.push(r); if (r.void) x.voided++; });
  scored.forEach((r) => { S.get(keyR(r)).rows.push(r); });
  return Array.from(S.values()).sort((a, b) => (a.game < b.game ? -1 : a.game > b.game ? 1 : 0) || (a.series < b.series ? -1 : a.series > b.series ? 1 : 0) || (a.horizon - b.horizon)).map((x) => {
    const R = x.rows, P = R.filter((r) => Number.isFinite(r.p)), G = R.filter((r) => r.range), weeks = new Set(R.map((r) => r.resolveGw)).size, enough = weeks >= minWeeks && R.length > 0;
    const out = { series: x.series, game: x.game, horizon: x.horizon, logged: x.logged, voided: x.voided, scored: R.length, weeks,
      brier: null, se: null, reference: null, refBrier: null, brierRaw: null, nRaw: 0, coverage80: null, say: "too few to say" };
    { const A = x.all.filter((r) => Number.isFinite(r.p)); if (A.length) { const refs = A.map((r) => refOf(r, D)); out.reference = refs.every((q) => q === refs[0]) ? refs[0] : "per row"; } }
    if (!enough) { if (!R.length) out.say = x.all.some((r) => r.outcome != null) ? "none scored" : "nothing settled yet"; return out; }
    if (P.length) {
      out.brier = rd(brierOf(P, "p")); out.se = rd(jackknife(P, (L) => brierOf(L, "p")));
      const withRef = P.filter((r) => refOf(r, D) !== null); if (withRef.length === P.length) out.refBrier = rd(P.reduce((a, r) => { const q = refOf(r, D); return a + (q - r.outcome) * (q - r.outcome); }, 0) / P.length);
      const raw = P.filter((r) => Number.isFinite(r.pRaw)); out.nRaw = raw.length; if (raw.length) out.brierRaw = rd(brierOf(raw, "pRaw"));
    }
    if (G.length) out.coverage80 = rd(covOf(G));
    out.say = (out.brier !== null ? "Brier " + out.brier.toFixed(3) + (out.se !== null ? " (SE " + out.se.toFixed(3) + ")" : "") + (out.refBrier !== null ? " against " + out.refBrier.toFixed(3) + " for the reference" : "") + (out.brierRaw !== null ? "; raw " + out.brierRaw.toFixed(3) : "") : "") +
      (out.coverage80 !== null ? (out.brier !== null ? "; " : "") + Math.round(out.coverage80 * 100) + "% inside the 10th–90th" : "") + " on " + R.length + " over " + weeks + " gameweeks";
    return out;
  });
}
function summarise(L, D, opts) {
  opts = opts || {}; const minWeeks = Number.isFinite(opts.minWeeks) ? opts.minWeeks : MIN_WEEKS;
  const done = (D && D.gw && D.gw.lastDone) || 0, rows = L.rows, res = rows.filter((r) => r.outcome != null), voids = rows.filter((r) => r.void), S = scoredRows(rows, D);
  const byGame = {}; ["classic", "draft"].forEach((g) => { const mine = S.out.filter((r) => r.game === g); byGame[g] = Object.assign(figures(mine.filter((r) => Number.isFinite(r.p)), mine.filter((r) => r.range)), { weeks: new Set(mine.map((r) => r.resolveGw)).size }); });
  // a game's pooled figure stands at the top only when it is the only game settled and spans minWeeks gameweeks
  const both = (k) => byGame.classic[k] && byGame.draft[k], one = (key, n) => { if (both(n)) return null; const g = byGame.classic[n] ? byGame.classic : byGame.draft; return g.weeks >= minWeeks ? g[key] : null; };
  const waiting = rows.filter((r) => r.outcome == null && !r.void && !(r.resolveGw <= done)), lapsed = rows.filter((r) => r.outcome == null && !r.void && r.resolveGw <= done);
  const next = waiting.length ? Math.min.apply(null, waiting.map((r) => r.resolveGw)) : null, first = rows.length ? rows.map((r) => r.at).filter(Boolean).sort()[0] : null;
  const series = seriesOf(rows, S.out, D, minWeeks), withScore = series.filter((x) => x.brier !== null || x.coverage80 !== null), scoredSeries = series.filter((x) => x.scored > 0);
  // rows left out of the score, by reason: published after the lock, or a repeat or a roster not fielded
  const nLate = S.counter.filter((r) => lateRow(r, D)).length, nRep = S.counter.length - nLate;
  const note = !rows.length ? "Nothing is logged yet." :
    rows.length + " forecasts logged" + (first ? " since " + first.slice(0, 10) : "") + " in " + series.length + " series; " + res.length + " settled, " + S.out.length + " scored (one per event in each series and horizon)" +
    (voids.length ? ", " + voids.length + " void (a claim not lodged as published)" : "") + (nRep ? ", " + nRep + " not scored as a repeat or a roster not fielded" : "") + (nLate ? ", " + nLate + " logged after the deadline" : "") +
    (waiting.length ? "; " + waiting.length + " waiting, the first at GW" + next : "") + (lapsed.length ? "; " + lapsed.length + " past their week that the block cannot settle" : "") + "." +
    (!S.out.length ? " Nothing has been scored yet." : withScore.length ? " " + withScore.length + " of " + scoredSeries.length + " series rest on " + minWeeks + "+ gameweeks and carry a score against their reference; the rest are too few to say." :
      " No series rests on " + minWeeks + " resolved gameweeks yet, so every one is too few to say.") + " Classic and Draft are never pooled.";
  return { rows: rows.length, resolved: res.length, voided: voids.length, scored: S.out.length, brier: one("brier", "chances"), logLoss: one("logLoss", "chances"), coverage80: one("coverage80", "ranges"), byGame, series, note };
}
function score(root, data, opts) {
  opts = opts || {}; const D = data || readJson(root, "data/mc_data.json") || {};
  // E-259: the matchup feed's results settle the Classic matches (opts.live: a snapshot passed in; else data/live.json)
  const L = fill(load(root), D, { LIVE: opts.live !== undefined ? opts.live : readJson(root, "data/live.json") });
  if (opts.write) save(root, L);
  return summarise(L, D, opts);
}

module.exports = { TX_WINDOW, landRunProcessed, load, save, rowsFrom, append, fill, settle, summarise, scoredRows, lateRow, condMet, leagueFor, score, parseRange, parsePct, keyOf, FILE, MIN_WEEKS, madeOf, refOf, jackknife };

if (require.main === module) {
  const argv = process.argv.slice(2), root = path.join(__dirname, ".."), write = argv.includes("--write");
  if (argv.includes("--append")) { const pre = readJson(root, "data/pre.json"); const r = append(root, pre, { write });
    console.log("ledger: " + r.added + " new row(s) from data/pre.json (hash " + (pre && pre.hash) + "), " + r.total + " in all" + (write ? (r.added ? ", written" : ", nothing to write") : ", dry run (pass --write)"));
    r.skipped.forEach((s) => console.log("  not logged: " + s)); }
  const s = score(root, null, { write: write && argv.includes("--score") });
  const oi = argv.indexOf("--out"); if (oi >= 0 && argv[oi + 1]) fs.writeFileSync(argv[oi + 1], JSON.stringify(s, null, 1) + "\n");
  console.log("ledger: " + s.note);
}
