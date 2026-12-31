/* src/mc_analysis.js — the pure logic the v111 kit kept inside its interface file, ported without
 * any HTML (v110 §5 B5, B7, B8, B9). Ported from /home/claude/app/ui.js and the top of
 * /home/claude/app/build.js on 2026-09-27.
 *
 * Every function here takes (M, DATA, …) — M is an engine instance from src/mc_engine.js (or the
 * reference engine, which is how qa/parity.cjs proves each one) and DATA is the baked data block —
 * and returns a plain object. Nothing renders, nothing reads the DOM, nothing calls the network.
 * The interface wave decides how each result is shown; the numbers are made here.
 *
 *   buildClaimSheet(M, DATA, pairs, opts)  the ordered claims sheet (B7): each rival modelled with
 *                                           their top four distinct moves; one backup per slot, same
 *                                           position, wanted by no rival, gaining more than 3; two
 *                                           orderings run through the league's own waiver processing
 *                                           and the better kept; valueNow / valueStress / altValue /
 *                                           valueAll (also named allFirst). With opts.mc the kit's
 *                                           four orderings are also compared by Monte Carlo (claimsMC).
 *   findTrades(M, DATA, opts)              like-for-like swaps with every rival, sorted both-gain first
 *   tradeGroups(trades)                    the same list split into "both gain" and "ask"
 *   classicReviewSummary / draftReviewSummary / reviewSummary (B9): bench points scored against the
 *                                           avoidable ones, the captain gap, and the Draft results the
 *                                           best eleven would have flipped — each game on its own
 *   classicGameweekSim(M, DATA, opts)      the Classic gameweek simulation summary (B8)
 *   headToHead(M, DATA, opts)              the Draft head-to-head for the gameweek in focus (B8)
 *   greedyTransfers(M, DATA, opts)         the greedy transfer search, moves named out -> in (B4)
 *   claimability(M, DATA)                  the waiver pool with the phase-aware "how to get him" (B5)
 *   weekFirstClaims(M, DATA, pairs, opts)  the claims sheet before the run (E-225, "GW13 points above all"; E-240, 11 Dec 2026: a backup
 *                                           is tried at every place behind its first choice, and the horizon breaks a tie
 *                                           between two lists level on the gameweek): first choices
 *                                           from weekFirstSwaps over the fit waiver pool, then the claim list (backups,
 *                                           adjacent swaps) that maximises the expected next-gameweek best eleven over
 *                                           claimsMC's rival draws; buildClaimSheet(…, { weekFirst: true }) returns it
 *   recordedClaims(M, DATA, gw)            a claims list decided by hand for one gameweek (E-263, pipeline/intel.js `claims`), as ids,
 *                                           or null; it throws, naming the line, when the list cannot be lodged as written
 *   buildDraftSheet(M, DATA, pairs, opts)  the sheet the app writes (E-203, E-200, E-225): before waivers process, the
 *                                           week-first claims sheet; after, buildClaimSheet's object plus the two parts —
 *                                           now (free agents to sign before the deadline, each with the drop that
 *                                           costs least) and next (locked players worth a claim at the next run)
 *   sheetLines(S)                          the lines a sheet writes: { phase, now, next }
 *
 * RULES ENCODED (fpl/CLAUDE.md Part N)
 *   · Like for like: every claim and every trade swaps a player for one in the same position. A pair
 *     that is not is refused by name, never lodged (spec §7.3, E-096).
 *   · Phase-aware labels: before waivers settle every unowned player is a claim; afterwards `a`
 *     signs instantly and `l` stays a claim until the next run (spec §7.4, E-097). The label itself
 *     is M.howToGet; claimability applies it to the whole pool and names the phase.
 *   · Two games, two currencies: no function here adds a Classic figure to a Draft figure, and every
 *     result carries its `game`.
 *
 * The constants below are the kit's own and are exported so a suite reads them rather than retyping
 * them (E-094). No figure in this file is a fact about the season.
 */
"use strict";

/* build.js: M.simulate(focus, [side], 20000, 11) and M.h2h(focus, me, them, 30000, 5) */
const MC_SIM_DRAWS = 20000, MC_SIM_SEED = 11;
const MC_H2H_DRAWS = 30000, MC_H2H_SEED = 5;
/* ui.js: CLAIM_RUNS = 1500 at seed 909, with a 600-run pilot at seed 11 to rank by landing chance */
const MC_CLAIM_RUNS = 1500, MC_CLAIM_SEED = 909, MC_PILOT_RUNS = 600, MC_PILOT_SEED = 11;
/* ui.js buildClaimSheet: rivals modelled with their top four distinct moves; a backup must gain more than 3 */
const MC_RIVAL_TOP = 4, MC_BACKUP_MIN_GAIN = 3;
/* ui.js findTrades: the quick screen, my minimum gain, the most a rival is asked to give up, and what counts as both gaining */
const MC_TRADE = { quick: 0.5, mine: 1, theirsFloor: -2.5, both: 0.2 };
/* ui.js vReview: five gameweeks per game, and the thresholds its verdicts turn on */
const MC_REVIEW_WEEKS = 5;
const MC_REVIEW_FLAGS = { captainGap: 6, classicBench: 8, draftBench: 10 };

/* The gameweek in focus: the one in play if a deadline has passed and it is not finished, else the next. */
function mcHorizon(M, DATA, opts) {
  opts = opts || {};
  const G = DATA.gw, next = opts.next || G.next, inPlay = G.live > G.lastDone ? G.live : null;
  return { next: next, inPlay: inPlay, focus: inPlay || next, cEnd: M.CFG.classicEnd, dEnd: opts.draftEnd || M.CFG.draftEnd };
}

/* ─────────────── B7 · the claims sheet ─────────────── */
function buildClaimSheet(M, DATA, pairs, opts) {
  opts = opts || {};
  if (opts.weekFirst === true) return weekFirstClaims(M, DATA, pairs, opts);   // E-225: the sheet the app writes before the run
  const H = mcHorizon(M, DATA, opts), next = H.next, dEnd = H.dEnd, P = M.P;
  let list = (pairs || []).slice(), held = [];
  /* opts.fitOnly (v110, data/weekly.js and data/pre.json): no flagged player is lodged, first choice or backup —
     CLAUDE.md D2 sends any flag back for re-evaluation, and qa/smoke_wk.cjs holds every incoming player to status "a".
     Off by default, so the parity-proven sheet (B7) is byte for byte the reference's. */
  if (opts.fitOnly) { const cp = claimablePairs(M, list); list = cp.pairs; held = cp.held; }
  /* like for like (Part N2, spec §7.3): a pair the game would reject never reaches the sheet */
  list.forEach(function (q) {
    const a = P[q.add], d = P[q.drop];
    if (!a || !d) throw new Error("claims sheet: unknown player in the pair " + q.add + " for " + q.drop);
    if (a.p !== d.p) throw new Error("claims sheet: " + a.n + " (" + M.POS[a.p] + ") for " + d.n + " (" + M.POS[d.p] + ") is not position for position, so it cannot be lodged");
  });
  const RL = M.rivalClaimLists(next, dEnd, MC_RIVAL_TOP), order = M.waiverOrder(), wanted = new Set();
  Object.values(RL).forEach(function (v) { v.forEach(function (c) { wanted.add(c.add); }); });
  const val = function (id) { return M.epRange(P[id], next, dEnd); };
  const prim = list.map(function (q) { return { add: q.add, drop: q.drop, gain: val(q.add) - val(q.drop) }; }).sort(function (a, b) { return b.gain - a.gain; });
  const primAdds = new Set(prim.map(function (q) { return q.add; }));
  const usedBackup = new Set(), backups = [];
  prim.forEach(function (q) {
    const drop = P[q.drop];
    const alt = M.waiverPool().filter(function (p) { return p.p === drop.p && !primAdds.has(p.id) && !wanted.has(p.id) && !usedBackup.has(p.id) && (!opts.fitOnly || p.st === "a"); })
      .map(function (p) { return { id: p.id, v: val(p.id) }; }).sort(function (a, b) { return b.v - a.v; })[0];
    if (alt && alt.v - val(q.drop) > MC_BACKUP_MIN_GAIN) { backups.push({ add: alt.id, drop: q.drop, gain: alt.v - val(q.drop), of: q.add }); usedBackup.add(alt.id); }
  });
  const roster = M.draftRoster().map(function (p) { return p.id; });
  const value = function (ids) { return M.squadValue(ids.map(function (i) { return P[i]; }), next, dEnd, false); };
  const run = function (flat) {
    const sim = M.waiverSim(flat, RL, order), after = roster.slice();
    sim.mine.filter(function (x) { return x.ok; }).forEach(function (x) { const k = after.indexOf(x.drop); if (k >= 0) after[k] = x.add; });
    return { sim: sim, after: after, value: value(after) };
  };
  /* two ways to order the same claims; the league's round-robin processing decides which lands more */
  const A = prim.map(function (q) { return { add: q.add, drop: q.drop, gain: q.gain, kind: "first" }; })
    .concat(backups.map(function (b) { return { add: b.add, drop: b.drop, gain: b.gain, kind: "backup", of: b.of }; }));
  const B = [];
  prim.forEach(function (q) {
    B.push({ add: q.add, drop: q.drop, gain: q.gain, kind: "first" });
    const bk = backups.find(function (x) { return x.of === q.add; });
    if (bk) B.push({ add: bk.add, drop: bk.drop, gain: bk.gain, kind: "backup", of: q.add });
  });
  const rA = run(A), rB = run(B), useA = rA.value >= rB.value - 1e-9, sheet = useA ? A : B, r = useA ? rA : rB;
  const landed = r.sim.mine.filter(function (x) { return x.ok; }).map(function (x) { return x.add; });
  const lost = r.sim.mine.filter(function (x) { return !x.ok && x.why === "already claimed"; }).map(function (x) { return x.add; });
  const valueAll = value(roster.map(function (i) { const q = prim.find(function (z) { return z.drop === i; }); return q ? q.add : i; }));
  const out = {
    game: "draft", sheet: sheet, strategy: useA ? "firsts" : "paired", altValue: useA ? rB.value : rA.value,
    sim: r.sim.mine.map(function (x) { return { round: x.round, add: x.add, drop: x.drop, ok: x.ok, why: x.why || null }; }),
    landed: landed, lost: lost, valueNow: value(roster), valueStress: r.value, valueAll: valueAll, allFirst: valueAll, held: held,
    rivals: Object.fromEntries(Object.entries(RL).map(function (kv) { return [kv[0], kv[1].slice(0, 3).map(function (c) { return c.add; })]; }))
  };
  /* the additive v111 delta: the same claims under four orderings, each rival active as often as the league log
     shows, on common random numbers. Reported beside the deterministic stress test, never in place of it. */
  if (opts.mc && typeof M.claimsMC === "function") {
    const mcOpt = typeof opts.mc === "object" ? opts.mc : {};
    const runs = mcOpt.runs || MC_CLAIM_RUNS, seed = mcOpt.seed || MC_CLAIM_SEED;
    const tag = function (kind, arr) { return arr.map(function (c) { return Object.assign({}, c, { kind: kind }); }); };
    const pilot = M.claimsMC([{ name: "pilot", list: A }], { runs: mcOpt.pilotRuns || MC_PILOT_RUNS, seed: mcOpt.pilotSeed || MC_PILOT_SEED, g0: next, g1: dEnd }).res[0];
    const C = tag("first", prim.slice().sort(function (x, y) { return y.gain * pilot.land[y.add] - x.gain * pilot.land[x.add]; })).concat(tag("backup", backups));
    const D = tag("first", prim.slice().sort(function (x, y) { return pilot.land[y.add] - pilot.land[x.add] || y.gain - x.gain; })).concat(tag("backup", backups));
    const mc = M.claimsMC([
      { name: "all first choices, then backups", list: A }, { name: "each backup under its first choice", list: B },
      { name: "highest expected gain first", list: C }, { name: "likeliest to land first", list: D }
    ], { runs: runs, seed: seed, g0: next, g1: dEnd });
    const kept = mc.res.find(function (x) { return x.list === sheet; }) || mc.res[0];
    out.orderings = mc.res.map(function (x) { return { name: x.name, mean: x.mean, p10: x.p10, p90: x.p90 }; });
    out.land = kept.land; out.meanValue = kept.mean; out.p10 = kept.p10; out.p90 = kept.p90; out.runs = mc.runs;
  }
  return out;
}

/* ─────────────── trades ─────────────── */
function findTrades(M, DATA, opts) {
  const H = mcHorizon(M, DATA, opts), dEnd = H.dEnd, myRoster = M.draftRoster();
  // the league's trade time (the audit of 30 Nov): once the next gameweek's trade time has passed at the build, a trade
  // agreed now first counts the gameweek after, so its gain is measured from there
  const evs = (DATA.draft && DATA.draft.events) || {}, ev0 = evs[String(H.next)] || {}, asOf = Date.parse(DATA.asOf || "");
  const next = typeof ev0.tr === "string" && isFinite(asOf) && Date.parse(ev0.tr) <= asOf ? H.next + 1 : H.next;
  if (next > dEnd) return [];
  const base = M.squadValue(myRoster, next, dEnd, false), out = [];
  DATA.draft.entries.forEach(function (e) {
    if (e.name === DATA.draft.me) return;
    const theirs = M.draftRoster(e.name), tb = M.squadValue(theirs, next, dEnd, false);
    myRoster.forEach(function (give) { theirs.forEach(function (get) {
      if (give.p !== get.p) return;                                       // Draft squads must stay 2-5-5-3, so every swap is position for position (Part N2)
      const mineSq = myRoster.map(function (x) { return x === give ? get : x; }), theirSq = theirs.map(function (x) { return x === get ? give : x; });
      const quick = M.epRange(get, next, dEnd) - M.epRange(give, next, dEnd); if (quick < MC_TRADE.quick) return;
      const mine = M.squadValue(mineSq, next, dEnd, false) - base; if (mine < MC_TRADE.mine) return;
      const th = M.squadValue(theirSq, next, dEnd, false) - tb; if (th < MC_TRADE.theirsFloor) return;
      out.push({ rival: e.name, get: get.id, give: give.id, mine: mine, theirs: th, both: th > MC_TRADE.both, from: next, st: get.st, cop: get.cop == null ? null : get.cop });
    }); });
  });
  return out.sort(function (a, b) { return (b.both ? 1 : 0) - (a.both ? 1 : 0) || b.mine + b.theirs - (a.mine + a.theirs); });
}
function tradeGroups(trades) {
  const t = trades || [];
  return { game: "draft", both: t.filter(function (x) { return x.both; }), ask: t.filter(function (x) { return !x.both; }) };
}

/* ─────────────── B9 · post-mortems, each game on its own ─────────────── */
function classicReviewSummary(M, DATA, opts) {
  opts = opts || {};
  const rows = M.classicReview(opts.weeks || MC_REVIEW_WEEKS);
  const sum = function (f) { return rows.reduce(function (s, g) { return s + f(g); }, 0); };
  const benchScored = sum(function (g) { return g.bench || 0; }), avoidable = sum(function (g) { return g.leftOnBench; });
  const captainGap = sum(function (g) { return g.capGap; }), vsAverage = sum(function (g) { return g.pts - g.avg; });
  const captainBest = rows.filter(function (g) { return g.capGap === 0; }).length, noTransfers = rows.every(function (g) { return !g.tx; });
  return { game: "classic", weeks: rows.length, rows: rows, benchScored: benchScored, avoidable: avoidable, captainGap: captainGap, captainBest: captainBest,
    vsAverage: vsAverage, noTransfers: noTransfers,
    flags: { captain: captainGap > MC_REVIEW_FLAGS.captainGap, bench: avoidable > MC_REVIEW_FLAGS.classicBench, noTransfers: noTransfers } };
}
function draftReviewSummary(M, DATA, opts) {
  opts = opts || {};
  const n = opts.weeks || MC_REVIEW_WEEKS, rows = M.draftReview(n), P = M.P;
  /* what the bench scored, from the same picks the engine scores: the engine reports the avoidable part only */
  const gws = DATA.draft.myGws.filter(function (g) { return g.gw <= DATA.gw.lastDone; }).slice(-n);
  const perWeek = gws.map(function (g) {
    const bench = g.picks.filter(function (k) { return P[k.id] && k.pos > 11; });
    return { gw: g.gw, benchScored: bench.reduce(function (s, k) { return s + (k.pts || 0); }, 0) };
  });
  const sum = function (f) { return rows.reduce(function (s, g) { return s + f(g); }, 0); };
  const avoidable = sum(function (g) { return g.leftOnBench; }), benchScored = perWeek.reduce(function (s, w) { return s + w.benchScored; }, 0);
  const count = function (r) { return rows.filter(function (g) { return g.res === r; }).length; };
  const flipped = rows.filter(function (g) { return g.flip; }).map(function (g) { return g.gw; });
  return { game: "draft", weeks: rows.length, rows: rows, perWeek: perWeek, benchScored: benchScored, avoidable: avoidable, flipped: flipped,
    wins: count("W"), draws: count("D"), losses: count("L"),
    flags: { bench: avoidable > MC_REVIEW_FLAGS.draftBench, noWins: rows.length > 0 && count("W") === 0, flipped: flipped.length > 0 } };
}
function reviewSummary(M, DATA, opts) {
  return { classic: classicReviewSummary(M, DATA, opts), draft: draftReviewSummary(M, DATA, opts) };
}

/* ─────────────── B8 · Monte Carlo ─────────────── */
function classicGameweekSim(M, DATA, opts) {
  opts = opts || {};
  const H = mcHorizon(M, DATA, opts), cs = M.classicSquad(); if (!cs) return null;
  const gws = DATA.classic.gws, last = gws[gws.length - 1];
  const pk = last.picks.map(function (k) { return Object.assign({ pl: M.P[k.id] }, k); }).filter(function (k) { return k.pl; });
  let side;
  if (last.gw === H.focus) {                                                  // the saved eleven, once it has published
    const b = pk.filter(function (k) { return k.pos > 11; }).sort(function (a, c) { return a.pos - c.pos; }).map(function (k) { return k.pl; });
    side = { xi: pk.filter(function (k) { return k.pos <= 11; }).map(function (k) { return k.pl; }), bench: b.filter(function (p) { return p.p !== 1; }),
      benchGk: b.find(function (p) { return p.p === 1; }) || null, captain: (pk.find(function (k) { return k.c; }) || {}).pl, vice: (pk.find(function (k) { return k.v; }) || {}).pl, tc: last.chip === "3xc" };
  } else {                                                                    // otherwise the best eleven on expected points
    const b = M.bestXI(cs.squad, H.focus);
    side = { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice };
  }
  const draws = opts.draws || MC_SIM_DRAWS, seed = opts.seed || MC_SIM_SEED;
  return Object.assign({ game: "classic", gw: H.focus, saved: last.gw === H.focus, draws: draws, seed: seed }, M.summarise(M.simulate(H.focus, [side], draws, seed)[0]));
}
function headToHead(M, DATA, opts) {
  opts = opts || {};
  const H = mcHorizon(M, DATA, opts), me = DATA.draft.me;
  const m = DATA.draft.matches.find(function (x) { return x.gw === H.focus && (x.a === me || x.b === me); }); if (!m) return null;
  const on = m.a === me ? m.b : m.a, now = DATA.draft.rivalsNow || {};
  const mineNow = H.focus === H.inPlay ? (now[me] || ((DATA.draft.myGws.find(function (g) { return g.gw === H.focus; }) || {}).picks)) : null;
  const theirNow = H.focus === H.inPlay ? now[on] : null;
  const mine = M.sideFromRoster(M.draftRoster(), H.focus, mineNow), theirs = M.sideFromRoster(M.draftRoster(on), H.focus, theirNow);
  if (!mine || !theirs) return null;
  const draws = opts.draws || MC_H2H_DRAWS, seed = opts.seed || MC_H2H_SEED;
  return Object.assign({ game: "draft", gw: H.focus, opp: on, mySaved: mine.saved, theirSaved: theirs.saved, draws: draws, seed: seed }, M.h2h(H.focus, mine, theirs, draws, seed));
}

/* ─────────────── B4 · the greedy transfer search, as the kit's build runs it ─────────────── */
function greedyTransfers(M, DATA, opts) {
  const H = mcHorizon(M, DATA, opts), cs = M.classicSquad(); if (!cs) return null;
  const cap = DATA.rules && DATA.rules.maxFt ? DATA.rules.maxFt : 5;        // the free-transfer bank's ceiling, read from the data
  const maxMoves = Math.min(cs.ft, cap);
  const tr = M.classicTransfers(cs, H.next, H.cEnd, maxMoves);
  return { game: "classic", gw: H.next, horizonEnd: H.cEnd, maxMoves: maxMoves,
    moves: tr.moves.map(function (m) { return { out: m.out.id, inn: m.inn.id, label: m.out.n + " -> " + m.inn.n, gain: m.gain, gainNext: m.gainNext, bankAfter: m.bankAfter }; }),
    value: tr.value, baseValue: M.squadValue(cs.squad, H.next, H.cEnd, true), bank: tr.bank };
}

/* ─────────────── the pairs the app will lodge ─────────────── */
/* The Draft solve (PLAN.draft.pairs) maximises the roster's expected points, and a flagged player's chance is already
   inside those points. The app still never lodges a claim for a flagged player: CLAUDE.md D2 says any flag sends the
   recommendation touching that player back for re-evaluation first, and qa/smoke_wk.cjs holds every written claim's
   incoming player to status "a". So the pairs are filtered before the sheet is built — by data/weekly.js and
   data/pre.json alike, through this one function, so the two sheets cannot differ — and what was left out is
   returned with its flag, for the interface to name. buildClaimSheet itself is untouched (parity B7). */
function claimablePairs(M, pairs) {
  const P = M.P, keep = [], held = [];
  (pairs || []).forEach(function (q) {
    const a = P[q.add];
    if (a && a.st === "a") keep.push(q);
    else held.push({ add: q.add, drop: q.drop, status: a ? a.st : null, chance: a ? a.cop : null });
  });
  return { game: "draft", pairs: keep, held: held };
}

/* ─────────────── the two-part Draft sheet (E-203, E-200, 21 Nov 2026) ───────────────
   After the week's waiver run a claims sheet is the wrong instrument: a player dropped in that run is locked until the next
   one, every other unowned player can be signed at once, and a "first choice" that is locked or a "backup" that can be
   signed sends the manager to buttons that do not work (E-203: on 20 Nov the sheet led with Gibbs-White and Schade, both
   locked). So once waivers have processed the sheet has two parts, built here and nowhere else:
     now   fit free agents (league status a, FPL status a), chosen one at a time: the like-for-like swap that adds most to
           the roster's Draft value to the horizon, then the next on the changed roster, until none adds MC_SIGN_MIN_GAIN.
           Each line's drop is the one that costs least for that add (E-200: never the solver's list-order pairing).
     next  fit locked players worth a claim at the next waiver run, the same way, from the gameweek after this one, on the
           roster the signings leave (so a drop can be a player signed above), with the run's time and the manager's place.
           The place is a range, not today's waiver_pick: this league orders each run by the table after the gameweek
           before it, bottom first, so while that gameweek is unplayed the place can still move (waiverPlaceRange; 21 Nov
           2026, the pre-ship review: today's pick 1 becomes 2 if the manager wins his GW11 match).
   Flagged players are still held back (heldBack), each priced on the roster both parts leave, from the week he could
   first arrive, and only while he would still add MC_SIGN_MIN_GAIN before the horizon (never the solver's list-order drop).
   Before waivers process the function returns buildClaimSheet's object untouched, so that phase is byte for byte today's
   and parity B7 is untouched. The greedy choice is checked against an exhaustive search in qa/mc_optimisers.cjs. */
const MC_SIGN_MIN_GAIN = 0.25, MC_SIGN_PER_POS = 14, MC_PLACE_MAX_OPEN = 8;
/* The manager's place at the waiver run before gameweek `run`, as {min, max, of, after, open}. The league's own log shows each
   run processed in reverse order of the table after the previous gameweek (points, then points for): GW2 to GW11, no exception
   but two exact ties. While matches up to gameweek run-1 are unplayed every win, draw and loss is tried; a tie on points
   counts both ways, because the unplayed matches still move points for. With every match played the place is exact. Null
   when the standings do not name the manager or too many matches are open to enumerate. */
function waiverPlaceRange(DATA, run) {
  const d = DATA && DATA.draft; if (!d || !Array.isArray(d.standings)) return null;
  const me = d.me, pts = {}, pf = {};
  d.standings.forEach(function (x) { if (x && typeof x.name === "string") { pts[x.name] = Number(x.pts) || 0; pf[x.name] = Number(x.pf) || 0; } });
  if (!(me in pts)) return null;
  const open = (Array.isArray(d.matches) ? d.matches : []).filter(function (m) { return m && m.gw < run && !m.fin && (m.a in pts) && (m.b in pts); });
  if (open.length > MC_PLACE_MAX_OPEN) return null;
  const names = Object.keys(pts);
  let lo = Infinity, hi = -Infinity;
  for (let k = 0, n = Math.pow(3, open.length); k < n; k++) {
    const p = Object.assign({}, pts); let c = k;
    open.forEach(function (m) { const r = c % 3; c = (c - r) / 3; if (r === 0) p[m.a] += 3; else if (r === 1) { p[m.a] += 1; p[m.b] += 1; } else p[m.b] += 3; });
    let below = 0, level = 0;
    names.forEach(function (x) {
      if (x === me) return;
      if (p[x] < p[me]) below++;
      else if (p[x] === p[me]) { if (open.length) level++; else if (pf[x] < pf[me]) below++; }
    });
    lo = Math.min(lo, below + 1); hi = Math.max(hi, below + level + 1);
  }
  return { min: lo, max: hi, of: names.length, after: run - 1, open: open.length };
}
function greedySwaps(M, roster, pool, g0, g1) {
  let cur = roster.slice();
  const start = new Set(roster.map(function (p) { return p.id; })), dropped = new Set(), added = new Set(), lines = [];
  for (let k = 0; k < roster.length; k++) {
    const avail = pool.filter(function (p) { return !added.has(p.id) && !start.has(p.id); });
    if (!avail.length) break;
    const mv = M.draftMoves(cur, g0, g1, { pool: avail, perPos: MC_SIGN_PER_POS })
      .filter(function (m) { return start.has(m.drop.id) && !dropped.has(m.drop.id); })[0];
    if (!mv || !(mv.gain >= MC_SIGN_MIN_GAIN)) break;
    lines.push({ add: mv.add.id, drop: mv.drop.id, gain: mv.gain });
    added.add(mv.add.id); dropped.add(mv.drop.id);
    cur = cur.map(function (x) { return x === mv.drop ? mv.add : x; });
  }
  return { lines: lines, after: cur };
}
/* The manager's rule of 30 Nov 2026 (E-219): "GW13 points above all". Every fit free agent against every same-position roster
   player, exhaustively, one line at a time on the changed roster: the swap that raises week g's best eleven most (above 0.01;
   swaps within 0.005 of that best are tied and broken by the larger gain to the horizon g..g1); when nothing raises week g, a
   swap that leaves week g level (within 0.005) and gains at least MC_SIGN_MIN_GAIN to the horizon; never a swap that lowers
   week g by more than 0.005. Each add once, each original roster player dropped at most once (greedySwaps' sets).
   opts.mEnd: also report each line's gain over g..mEnd (the FPL month holding g). */
const MC_WEEK_UP = 0.01, MC_WEEK_TIE = 0.005;
function weekFirstSwaps(M, roster, pool, g, g1, opts) {
  opts = opts || {};
  let cur = roster.slice();
  const start = new Set(roster.map(function (p) { return p.id; })), dropped = new Set(), added = new Set(), lines = [];
  const mEnd = typeof opts.mEnd === "number" && opts.mEnd >= g ? Math.min(opts.mEnd, g1) : null;
  const wk = function (sq) { const x = M.bestXI(sq, g); return x ? x.tot : 0; };
  const pool0 = pool.filter(function (p) { return p && !start.has(p.id); });
  let pairs0 = null;
  for (let k = 0; k < roster.length; k++) {
    const avail = pool0.filter(function (p) { return !added.has(p.id); });
    if (!avail.length) break;
    const w0 = wk(cur), h0 = M.squadValue(cur, g, g1, false), cands = [];
    let n = 0;
    cur.forEach(function (d, i) {
      if (!start.has(d.id) || dropped.has(d.id)) return;
      avail.forEach(function (a) {
        if (a.p !== d.p) return;
        n++;
        const trial = cur.slice(); trial[i] = a;
        const dW = wk(trial) - w0;
        if (dW < -MC_WEEK_TIE) return;                                  // never lowers this week
        cands.push({ a: a, d: d, i: i, dW: dW, dH: M.squadValue(trial, g, g1, false) - h0 });
      });
    });
    if (pairs0 === null) pairs0 = n;
    if (!cands.length) break;
    const maxW = cands.reduce(function (m, c) { return Math.max(m, c.dW); }, -Infinity);
    const pickFrom = maxW > MC_WEEK_UP
      ? cands.filter(function (c) { return c.dW >= maxW - MC_WEEK_TIE; })
      : cands.filter(function (c) { return Math.abs(c.dW) <= MC_WEEK_TIE && c.dH >= MC_SIGN_MIN_GAIN; });
    if (!pickFrom.length) break;
    const mv = pickFrom.reduce(function (b, c) { return !b || c.dH > b.dH ? c : b; }, null);
    const after = cur.slice(); after[mv.i] = mv.a;
    const line = { add: mv.a.id, drop: mv.d.id, gainWeek: mv.dW, gain: mv.dH };
    if (mEnd != null) line.gainMonth = M.squadValue(after, g, mEnd, false) - M.squadValue(cur, g, mEnd, false);
    lines.push(line);
    added.add(mv.a.id); dropped.add(mv.d.id); cur = after;
  }
  return { lines: lines, after: cur, checked: { agents: pool.length, pairs: pairs0 || 0 }, weekOnly: lines.filter(function (l) { return l.gain < 0; }) };
}
/* The figures weekFirstSwaps puts on its lines, for a list given in its order (E-315): the gameweek's best eleven, the points to the
   horizon and to the month's end, each on the roster the lines above it leave. */
function valuedSwaps(M, roster, list, g, g1, opts) {
  opts = opts || {};
  const mEnd = typeof opts.mEnd === "number" && opts.mEnd >= g ? Math.min(opts.mEnd, g1) : null, lines = [];
  const wk = function (sq) { const x = M.bestXI(sq, g); return x ? x.tot : 0; };
  let cur = roster.slice();
  list.forEach(function (q) {
    const after = cur.map(function (p) { return p.id === q.drop ? M.P[q.add] : p; });
    const line = { add: q.add, drop: q.drop, gainWeek: wk(after) - wk(cur), gain: M.squadValue(after, g, g1, false) - M.squadValue(cur, g, g1, false) };
    if (mEnd != null) line.gainMonth = M.squadValue(after, g, mEnd, false) - M.squadValue(cur, g, mEnd, false);
    lines.push(line); cur = after;
  });
  return { lines: lines, after: cur, weekOnly: lines.filter(function (l) { return l.gain < 0; }) };
}
/* The most one window alone can reach (the manager's ask of 30 Nov 2026, "most points from any player, in each gameweek, month
   and the full season"): every fit free agent against every same-position original roster player, greedily, each step the swap
   that adds most to the best elevens over [a, b], until none adds more than MC_WEEK_UP. Each add once, each original player
   dropped at most once. Free-agent signings only; trades are never counted. */
function windowBestSwaps(M, roster, pool, a, b) {
  let cur = roster.slice(), value = M.squadValue(cur, a, b, false);
  const start = new Set(roster.map(function (p) { return p.id; })), dropped = new Set(), added = new Set(), lines = [];
  const pool0 = pool.filter(function (p) { return p && !start.has(p.id); });
  for (let k = 0; k < roster.length; k++) {
    let best = null;
    cur.forEach(function (d, i) {
      if (!start.has(d.id) || dropped.has(d.id)) return;
      pool0.forEach(function (x) {
        if (x.p !== d.p || added.has(x.id)) return;
        const t = cur.slice(); t[i] = x; const v = M.squadValue(t, a, b, false);
        if (!best || v > best.v) best = { x: x, d: d, i: i, v: v };
      });
    });
    if (!best || !(best.v - value > MC_WEEK_UP)) break;
    lines.push({ add: best.x.id, drop: best.d.id, gain: best.v - value });
    added.add(best.x.id); dropped.add(best.d.id); cur = cur.slice(); cur[best.i] = best.x; value = best.v;
  }
  return { lines: lines, after: cur, value: value };
}
/* the last gameweek of the FPL month holding g (DATA.gw.phases; phase 1 is the whole season), capped at g1 */
function monthEndOf(DATA, g, g1) {
  const ph = (DATA && DATA.gw && Array.isArray(DATA.gw.phases) ? DATA.gw.phases : []).find(function (x) { return x && x.id !== 1 && x.start <= g && g <= x.stop; });
  return ph ? Math.min(ph.stop, g1) : null;
}
/* ─────────────── the week-first claims sheet before the run (E-225, the manager's rule of 30 Nov 2026; E-240) ───────────────
   "GW13 points above all": before the waiver run the sheet the app writes ranks its first choices as weekFirstSwaps does
   after it (every fit player in the waiver pool against every same-position roster player; the coming gameweek's best
   eleven first, the Draft horizon only breaking ties within 0.005; never a line that lowers the week), and then lodges the
   claim LIST with the most expected next-gameweek points over the rivals' claims, drawn as M.claimsMC draws them
   (activity-weighted rivals, their lists ranked to the horizon), on common random numbers at a fixed seed. Every list is
   scored on the same runs on two measures: the gameweek (claimsMC with opt.value, the next gameweek's best eleven) and the
   horizon (the same call without it, the Draft value g0..g1).
     start   the week-first lines, in order;
     lists   from the list in hand, each pass tries (E-240, 11 Dec 2026):
               insert  every backup not on it (a fit pool player off the roster, for a drop already on the list or any outfield
                       roster player, that raises the week as a single swap on today's roster) at EVERY place behind the first
                       choice for the same drop, the end included, or at every place when no first choice uses its drop.
                       Where a backup sits decides the round it is tried in: directly behind its first choice it is tried
                       in the same round, the moment that claim fails; behind another line that lands, only in the next
                       round, after every rival has had another turn (11 Dec: N.Williams landed in 22% of runs directly
                       behind Mukiele and in 4% at the end);
               swap    two adjacent lines;
               drop    one backup (never a first choice), so a backup a better one has made redundant can go;
     accept  gameweek first: when the best of them raises the gameweek mean by more than MC_LIST_STEP it is taken, or, among
             those that also raise it by more than MC_LIST_STEP and sit within MC_LIST_STEP of that best, the one with the
             highest horizon mean when that is more than MC_LIST_HZ_STEP above the best's;
             otherwise the horizon breaks the tie: of the lists within MC_LIST_STEP of the gameweek mean in hand, never more
             than MC_LIST_STEP under the highest gameweek mean any list in hand has had, and never under the first choices
             alone, the one with the highest horizon mean is taken when it is more than MC_LIST_HZ_STEP above the one in hand;
             a list whose gameweek mean is lower by more than MC_LIST_STEP is never taken, whatever it gains later;
     stop    when no list qualifies, or after MC_LIST_PASSES passes. Every gameweek-first step sets a new highest gameweek
             mean and every tie-break raises the horizon mean, so between two gameweek steps no list is taken twice; a horizon
             step after a later gameweek step can return to a list held before, but each such return needs a new gameweek
             step, so the search still ends without the cap (the cap is the bound on the work). One pass scores at most
             candidates x (lines + 1) + 2 x lines lists, each once (a list seen before is not scored again); `tried` is the
             number of lists scored on the gameweek and `triedHorizon` how many of them were also scored to the horizon.
             `path` is the lists taken, in order: { by: "start" | "gameweek" | "horizon", list, week, horizon }, the last one
             the list lodged.
   Each line carries kind (first, or backup with `of`, the first choice for the same drop, or null for another drop), gainWeek
   (the single swap on the roster the earlier first choices leave; on today's roster for a backup), gain (the same swap to
   the horizon), land (how often it lands in the runs) and costsLater (gain < 0). The stress test (waiverSim against each
   rival's four likeliest claims) and the horizon figures consumers read are kept: valueNow, valueStress, valueAll/allFirst,
   altValue (the first choices alone under the stress test), meanValue/p10/p90 (the lodged list's Draft value to the
   horizon over the same runs). The sheet adds weekNow, weekIfAll, weekExpected (with weekP10/weekP90), weekStress, runs,
   checked, candidates, tried, triedHorizon, path and rule "week-first". buildClaimSheet without opts.weekFirst is the
   parity-proven B7 sheet, unchanged.
   E-263 (22 Dec 2026): opts.lodge is a list decided by hand, [{ add, drop }] in lodging order. Nothing is searched: the first
   line for a drop is its first choice, the lines after it for the same drop are its backups, and every figure above is worked
   out on that list as it stands (path then holds the one list, by "hand"). */
const MC_WEEK_RUNS = 2000, MC_WEEK_SEED = 909, MC_LIST_STEP = 0.005, MC_LIST_MAX = 15, MC_LIST_HZ_STEP = 0.05, MC_LIST_PASSES = 40;
function weekFirstClaims(M, DATA, pairs, opts) {
  opts = opts || {};
  const H = mcHorizon(M, DATA, opts), next = H.next, dEnd = H.dEnd, P = M.P;
  const list0 = (pairs || []).slice();
  list0.forEach(function (q) {
    const a = P[q.add], d = P[q.drop];
    if (!a || !d) throw new Error("claims sheet: unknown player in the pair " + q.add + " for " + q.drop);
    if (a.p !== d.p) throw new Error("claims sheet: " + a.n + " (" + M.POS[a.p] + ") for " + d.n + " (" + M.POS[d.p] + ") is not position for position, so it cannot be lodged");
  });
  const held = opts.fitOnly ? claimablePairs(M, list0).held : [];
  const fit = function (p) { return !!p && p.st === "a"; };
  const rosterP = M.draftRoster(), roster = rosterP.map(function (p) { return p.id; }), onRoster = new Set(roster);
  const pool = M.waiverPool().filter(fit);
  const wf = weekFirstSwaps(M, rosterP, pool, next, dEnd, { mEnd: monthEndOf(DATA, next, dEnd) });
  const cacheW = new Map();
  const wkOf = function (ids) { const k = ids.slice().sort(function (a, b) { return a - b; }).join(","); if (cacheW.has(k)) return cacheW.get(k); const x = M.bestXI(ids.map(function (i) { return P[i]; }), next), v = x ? x.tot : 0; cacheW.set(k, v); return v; };
  const hzOf = function (ids) { return M.squadValue(ids.map(function (i) { return P[i]; }), next, dEnd, false); };
  const inHand = new Set(), given = Array.isArray(opts.lodge) ? opts.lodge.map(function (c) { const kind = inHand.has(c.drop) ? "backup" : "first"; inHand.add(c.drop); return { add: c.add, drop: c.drop, kind: kind }; }) : null;   // E-263
  const firsts = given ? given.filter(function (c) { return c.kind === "first"; }) : wf.lines.map(function (l) { return { add: l.add, drop: l.drop, kind: "first" }; });
  const weekNow = wkOf(roster), hzNow = hzOf(roster), afterAll = given ? firsts.reduce(function (r, f) { return r.map(function (i) { return i === f.drop ? f.add : i; }); }, roster) : wf.after.map(function (p) { return p.id; });
  // the backups the list may append: fit pool players off the roster, like for like, each raising the week as one swap on today's roster
  const swap1 = function (a, d) { return roster.map(function (i) { return i === d ? a : i; }); };
  const drops = []; firsts.forEach(function (l) { if (drops.indexOf(l.drop) < 0) drops.push(l.drop); });
  rosterP.forEach(function (p) { if (p.p !== 1 && drops.indexOf(p.id) < 0) drops.push(p.id); });
  const cands = [];
  drops.forEach(function (d) { pool.forEach(function (a) {
    if (a.p !== P[d].p || onRoster.has(a.id)) return;
    const gW = wkOf(swap1(a.id, d)) - weekNow;
    if (gW > MC_WEEK_UP) cands.push({ add: a.id, drop: d, kind: "backup" });
  }); });
  const mcO = opts.mc && typeof opts.mc === "object" ? opts.mc : {};
  const runs = mcO.weekRuns || MC_WEEK_RUNS, seed = mcO.weekSeed || MC_WEEK_SEED;
  const strip = function (l) { return l.map(function (c) { return { add: c.add, drop: c.drop }; }); };
  // every list is scored once on each measure, on the same runs and seed: the gameweek (opt.value) and the horizon (without it)
  const sig = function (l) { return l.map(function (c) { return c.add + ":" + c.drop; }).join("|"); };
  const named = function (l, i) { return { name: "list " + i, list: strip(l) }; };
  const memo = new Map();
  let tried = 0, triedHz = 0;
  const score = function (lists, hzToo) {
    const needW = [], needH = [], seen = new Set();
    lists.forEach(function (l) {
      const k = sig(l); if (seen.has(k)) return; seen.add(k);
      const m = memo.get(k);
      if (!m) needW.push(l);
      if (hzToo && !(m && m.hz)) needH.push(l);
    });
    if (needW.length) {
      M.claimsMC(needW.map(named), { runs: runs, seed: seed, g0: next, g1: dEnd, value: wkOf }).res.forEach(function (r, i) { memo.set(sig(needW[i]), { wk: r, hz: null }); });
      tried += needW.length;
    }
    if (needH.length) {
      M.claimsMC(needH.map(named), { runs: runs, seed: seed, g0: next, g1: dEnd }).res.forEach(function (r, i) { memo.get(sig(needH[i])).hz = r; });
      triedHz += needH.length;
    }
  };
  const wkR = function (l) { return memo.get(sig(l)).wk; }, hzR = function (l) { return memo.get(sig(l)).hz; };
  score([firsts], true);
  const floorW = wkR(firsts).mean;                       // the first choices alone: no list is lodged under it
  let cur = given || firsts.slice(), peakW = floorW;
  if (given) score([cur], true);
  // the lists taken, in order, each with what decided it and its two means, so the search can be checked step by step
  const step = function (by, l) { return { by: by, list: strip(l), week: wkR(l).mean, horizon: hzR(l).mean }; };
  const path = [step(given ? "hand" : "start", cur)];
  for (let it = 0; !given && it < MC_LIST_PASSES; it++) {
    const curW = wkR(cur).mean, used = new Set(cur.map(function (c) { return c.add; })), nb = [];
    // insert: every unused backup at every place behind the first choice for its drop, the end first (E-240)
    if (cur.length < MC_LIST_MAX) cands.forEach(function (c) {
      if (used.has(c.add)) return;
      const fi = cur.findIndex(function (x) { return x.kind === "first" && x.drop === c.drop; });
      for (let k = cur.length; k > fi; k--) { const t = cur.slice(); t.splice(k, 0, c); nb.push({ list: t, added: c.add }); }
    });
    // swap: two adjacent lines
    for (let i = 0; i + 1 < cur.length; i++) { const t = cur.slice(), x = t[i]; t[i] = t[i + 1]; t[i + 1] = x; nb.push({ list: t, added: null }); }
    // drop: one backup, never a first choice
    cur.forEach(function (c, i) { if (c.kind === "backup") nb.push({ list: cur.slice(0, i).concat(cur.slice(i + 1)), added: null }); });
    if (!nb.length) break;
    score(nb.map(function (n) { return n.list; }), false);
    let top = null;
    nb.forEach(function (n) { n.w = wkR(n.list); if (!top || n.w.mean > top.w.mean) top = n; });
    let pick = null, by = null;
    if (top.w.mean - curW > MC_LIST_STEP) {
      // gameweek first; between lists level on the gameweek at the top, the horizon decides
      pick = top; by = "gameweek";
      const level = nb.filter(function (n) { return n.w.mean - curW > MC_LIST_STEP && top.w.mean - n.w.mean <= MC_LIST_STEP; });
      if (level.length > 1) {
        score(level.map(function (n) { return n.list; }), true);
        let hb = top;
        level.forEach(function (n) { if (hzR(n.list).mean > hzR(hb.list).mean) hb = n; });
        if (hzR(hb.list).mean - hzR(top.list).mean > MC_LIST_HZ_STEP) pick = hb;
      }
    } else {
      // no list raises the gameweek: the horizon breaks the tie, and only a tie. A line that lands in none of the runs leaves
      // every run as it was, so a list that only adds one is the list in hand and is not scored again.
      const lo = Math.max(curW - MC_LIST_STEP, peakW - MC_LIST_STEP, floorW);
      const level = nb.filter(function (n) { return n.w.mean >= lo && !(n.added != null && n.w.land[n.added] === 0); });
      if (level.length) {
        score([cur].concat(level.map(function (n) { return n.list; })), true);
        const h0 = hzR(cur).mean;
        let hb = null;
        level.forEach(function (n) { const h = hzR(n.list).mean; if (!hb || h > hzR(hb.list).mean || (h === hzR(hb.list).mean && n.w.mean > hb.w.mean)) hb = n; });
        if (hzR(hb.list).mean - h0 > MC_LIST_HZ_STEP) { pick = hb; by = "horizon"; }
      }
    }
    if (!pick) break;
    cur = pick.list; peakW = Math.max(peakW, pick.w.mean);
    score([cur], true);
    path.push(step(by, cur));
  }
  const curRes = wkR(cur);
  // each line's figures: a first choice on the roster the earlier first choices leave, a backup on today's roster
  let rf = roster.slice();
  const lines = cur.map(function (c) {
    const base = c.kind === "first" ? rf : roster, t = base.map(function (i) { return i === c.drop ? c.add : i; });
    const line = { add: c.add, drop: c.drop, gain: hzOf(t) - hzOf(base), gainWeek: wkOf(t) - wkOf(base), kind: c.kind };
    if (c.kind === "first") rf = t;
    else { const f = cur.find(function (x) { return x.kind === "first" && x.drop === c.drop; }); line.of = f ? f.add : null; }
    line.land = curRes.land[c.add];
    line.costsLater = line.gain < 0;
    return line;
  });
  // the stress test (the league's own processing, each rival lodging their four likeliest claims), as buildClaimSheet runs it
  const RL = M.rivalClaimLists(next, dEnd, MC_RIVAL_TOP), order = M.waiverOrder();
  const stress = function (l) { const sim = M.waiverSim(strip(l), RL, order), after = roster.slice(); sim.mine.filter(function (x) { return x.ok; }).forEach(function (x) { const k = after.indexOf(x.drop); if (k >= 0) after[k] = x.add; }); return { sim: sim, after: after }; };
  const rs = stress(lines), r1st = stress(firsts);
  const firstOnly = wkR(firsts), hz = hzR(cur);
  return {
    game: "draft", rule: "week-first", gw: next, sheet: lines, strategy: "week-first", altValue: hzOf(r1st.after),
    sim: rs.sim.mine.map(function (x) { return { round: x.round, add: x.add, drop: x.drop, ok: x.ok, why: x.why || null }; }),
    landed: rs.sim.mine.filter(function (x) { return x.ok; }).map(function (x) { return x.add; }),
    lost: rs.sim.mine.filter(function (x) { return !x.ok && x.why === "already claimed"; }).map(function (x) { return x.add; }),
    valueNow: hzNow, valueStress: hzOf(rs.after), valueAll: hzOf(afterAll), allFirst: hzOf(afterAll), held: held,
    rivals: Object.fromEntries(Object.entries(RL).map(function (kv) { return [kv[0], kv[1].slice(0, 3).map(function (c) { return c.add; })]; })),
    weekNow: weekNow, weekIfAll: wkOf(afterAll), weekExpected: curRes.mean, weekP10: curRes.p10, weekP90: curRes.p90, weekStress: wkOf(rs.after),
    orderings: [{ name: given ? "the list decided by hand, lodged" : "the week-first list, lodged", mean: curRes.mean, p10: curRes.p10, p90: curRes.p90 }, { name: "the first choices alone", mean: firstOnly.mean, p10: firstOnly.p10, p90: firstOnly.p90 }],
    land: curRes.land, meanValue: hz.mean, p10: hz.p10, p90: hz.p90, runs: runs, seed: seed,
    checked: wf.checked, candidates: cands.length, tried: tried, triedHorizon: triedHz, path: path
  };
}
/* E-263 (22 Dec 2026): a claims list decided by hand for one gameweek. The builder ranks a list on each player's expected points; it
   cannot see a doubt that clears before the deadline, the automatic substitutions, or a free agent signed after the run. Where those
   decide the list it is set in pipeline/intel.js, dated: claims[gw] = { at, list: [["Name|CLUB" in, "Name|CLUB" out], …], why }.
   Read back as ids for the data it is built on. Three things stop the build by name: a line the game would refuse, one a reader could not
   follow, and a claimed player the feed has flagged since (D2: no flagged player is lodged), so that the list is read again first. */
function recordedClaims(M, DATA, gw) {
  return recordedList(M, DATA, gw, { key: "claims", what: "claims list", pool: M.waiverPool(), who: "a fit unowned player", ask: "asked for", none: false });
}
/* E-315 (31 Dec 2026): the free agents to sign after the run, decided by hand for one gameweek the same way: signings[gw] = { at, list, why }.
   The rule of 30 Nov ("this gameweek first") signs a man for a fraction of a point now whatever he costs the week after, and it looks at
   expected points, never at the two head-to-heads. An empty list is a decision too: sign nobody. The same three stops, by name. */
function recordedSignings(M, DATA, gw) {
  return recordedList(M, DATA, gw, { key: "signings", what: "signings list", pool: M.freeAgents(), who: "a fit free agent", ask: "signed", none: true });
}
function recordedList(M, DATA, gw, o) {
  const R = DATA && DATA.intel && DATA.intel[o.key] ? DATA.intel[o.key][String(gw)] : null;
  if (!R) return null;
  const no = function (why) { throw new Error("the GW" + gw + " " + o.what + " decided by hand cannot be lodged: " + why); };
  if (typeof R.at !== "string" || !R.at || typeof R.why !== "string" || !R.why) no("it carries no date or no reason");
  if (!Array.isArray(R.list) || (!R.list.length && !o.none)) no("it has no line");
  const all = Object.keys(M.P).map(function (k) { return M.P[k]; }), mine = new Set(M.draftRoster().map(function (p) { return p.id; }));
  const open = new Set(o.pool.filter(function (p) { return p.st === "a"; }).map(function (p) { return p.id; })), asked = new Set(), gone = new Set();
  const one = function (k) { const hit = all.filter(function (p) { return p.n + "|" + p.t === k; }); if (hit.length !== 1) no(k + " names " + hit.length + " players"); return hit[0]; };
  return { at: R.at, why: R.why, list: R.list.map(function (q, i) {
    if (!Array.isArray(q) || q.length !== 2) no("line " + (i + 1) + " is not a player in and a player out");
    const a = one(q[0]), d = one(q[1]);
    if (!open.has(a.id)) no(a.n + " is not " + o.who);
    if (!mine.has(d.id)) no(d.n + " is not on the roster");
    if (a.p !== d.p) no(a.n + " (" + M.POS[a.p] + ") for " + d.n + " (" + M.POS[d.p] + ") is not position for position");
    if (asked.has(a.id)) no(a.n + " is " + o.ask + " twice");
    // a claim may name one drop on several lines (the backups under it); a signing is made at once, so its drop is gone for the next line
    if (o.none && gone.has(d.id)) no(d.n + " is dropped twice");
    asked.add(a.id); gone.add(d.id);
    return { add: a.id, drop: d.id };
  }) };
}
function buildDraftSheet(M, DATA, pairs, opts) {
  opts = opts || {};
  // E-225: before the run the sheet is the week-first claims list (weekFirstClaims); after it, the horizon sheet plus the two parts
  if (!DATA || !DATA.draft || DATA.draft.waiversProcessed !== true) {
    const rec = recordedClaims(M, DATA, mcHorizon(M, DATA, opts).next), own = buildClaimSheet(M, DATA, pairs, Object.assign({}, opts, { weekFirst: true }));
    if (!rec) return own;
    // E-263: the list decided by hand is the sheet, valued exactly as the builder values its own; the builder's list is kept beside it
    const S = buildClaimSheet(M, DATA, pairs, Object.assign({}, opts, { weekFirst: true, lodge: rec.list }));
    S.record = { at: rec.at, why: rec.why, own: { list: own.sheet.map(function (c) { return { add: c.add, drop: c.drop }; }), weekExpected: own.weekExpected, weekP10: own.weekP10, weekP90: own.weekP90, meanValue: own.meanValue } };
    return S;
  }
  const out = buildClaimSheet(M, DATA, pairs, opts);
  const H = mcHorizon(M, DATA, opts), next = H.next, dEnd = H.dEnd, P = M.P;
  const fit = function (p) { return !!p && p.st === "a"; };
  // the manager's rule (30 Nov 2026, E-219): this gameweek's points first, the Draft horizon only breaks ties
  const mOpt = { mEnd: monthEndOf(DATA, next, dEnd) }, ruled = weekFirstSwaps(M, M.draftRoster(), M.freeAgents().filter(fit), next, dEnd, mOpt);
  // E-315: a list decided by hand is the sign-now part, valued as the rule values its own; the rule's list is kept beside it
  const rec = recordedSignings(M, DATA, next), one = rec ? Object.assign(valuedSwaps(M, M.draftRoster(), rec.list, next, dEnd, mOpt), { checked: ruled.checked }) : ruled;
  if (rec) out.signRecord = { at: rec.at, why: rec.why, own: ruled.lines };
  const run = next + 1, evs = DATA.draft.events || {}, ev = evs[String(run)] || {};
  let nx = null, last = one.after;
  if (run <= dEnd && typeof ev.wv === "string") {
    const order = M.waiverOrder(), pr = waiverPlaceRange(DATA, run);
    const two = weekFirstSwaps(M, one.after, M.lockedFreeAgents().filter(fit), run, dEnd, { mEnd: monthEndOf(DATA, run, dEnd) });
    nx = { gw: run, wv: ev.wv, placeMin: pr ? pr.min : 1, placeMax: pr ? pr.max : order.length, orderAfter: run - 1, of: order.length,
      placeKnown: !!pr, claims: two.lines, checked: two.checked, weekOnly: two.weekOnly };
    out.nextChecked = two.checked;
    last = two.after;
    // a signing the next run swaps out again is kept only to the gameweek before that run: say so on the line
    const out2 = new Set(two.lines.map(function (l) { return l.drop; }));
    one.lines.forEach(function (l) { if (out2.has(l.add)) l.until = run - 1; });
  }
  const used = new Set(one.lines.map(function (l) { return l.add; }).concat(nx ? nx.claims.map(function (l) { return l.add; }) : []));
  out.phase = "free";
  out.now = one.lines;
  out.rule = "week-first";
  out.checked = one.checked;
  out.weekOnly = one.weekOnly;
  out.next = nx;
  out.heldBack = (out.held || []).filter(function (h) { return !used.has(h.add) && P[h.add]; }).map(function (h) {
    const a = P[h.add], how = M.howToGet(a), from = how === "free" ? next : run;
    const best = from <= dEnd ? M.draftMoves(last, from, dEnd, { pool: [a] })[0] : null;
    return best && best.gain >= MC_SIGN_MIN_GAIN
      ? { add: h.add, drop: best.drop.id, status: h.status, chance: h.chance, gain: best.gain, from: from, how: how } : null;
  }).filter(Boolean);
  out.valueAfter = M.squadValue(one.after, next, dEnd, false);
  return out;
}
function sheetLines(S) {
  if (S && S.phase === "free") return { phase: "free", now: Array.isArray(S.now) ? S.now : [], next: S.next && Array.isArray(S.next.claims) ? S.next.claims : [] };
  return { phase: "claims", now: S && Array.isArray(S.sheet) ? S.sheet : [], next: [] };
}

/* ─────────────── B5 · claimability ─────────────── */
function claimability(M, DATA) {
  const processed = !!DATA.draft.waiversProcessed, pool = M.waiverPool();
  return { game: "draft", phase: processed ? "free" : "claims", waiversProcessed: processed,
    pool: pool.map(function (p) { return { id: p.id, ds: p.ds, how: M.howToGet(p) }; }),
    locked: pool.filter(function (p) { return p.ds === "l"; }).length };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mcHorizon: mcHorizon, buildClaimSheet: buildClaimSheet, findTrades: findTrades, tradeGroups: tradeGroups,
    classicReviewSummary: classicReviewSummary, draftReviewSummary: draftReviewSummary, reviewSummary: reviewSummary,
    classicGameweekSim: classicGameweekSim, headToHead: headToHead, greedyTransfers: greedyTransfers, claimability: claimability, claimablePairs: claimablePairs,
    buildDraftSheet: buildDraftSheet, recordedClaims: recordedClaims, recordedSignings: recordedSignings, valuedSwaps: valuedSwaps, weekFirstSwaps: weekFirstSwaps, weekFirstClaims: weekFirstClaims, MC_WEEK_RUNS: MC_WEEK_RUNS, MC_WEEK_SEED: MC_WEEK_SEED, MC_LIST_STEP: MC_LIST_STEP, MC_LIST_MAX: MC_LIST_MAX, MC_LIST_HZ_STEP: MC_LIST_HZ_STEP, MC_LIST_PASSES: MC_LIST_PASSES, windowBestSwaps: windowBestSwaps, monthEndOf: monthEndOf, MC_WEEK_UP: MC_WEEK_UP, MC_WEEK_TIE: MC_WEEK_TIE, sheetLines: sheetLines, greedySwaps: greedySwaps, waiverPlaceRange: waiverPlaceRange,
    MC_SIGN_MIN_GAIN: MC_SIGN_MIN_GAIN, MC_SIGN_PER_POS: MC_SIGN_PER_POS, MC_PLACE_MAX_OPEN: MC_PLACE_MAX_OPEN,
    MC_SIM_DRAWS: MC_SIM_DRAWS, MC_SIM_SEED: MC_SIM_SEED, MC_H2H_DRAWS: MC_H2H_DRAWS, MC_H2H_SEED: MC_H2H_SEED,
    MC_CLAIM_RUNS: MC_CLAIM_RUNS, MC_CLAIM_SEED: MC_CLAIM_SEED, MC_PILOT_RUNS: MC_PILOT_RUNS, MC_PILOT_SEED: MC_PILOT_SEED,
    MC_RIVAL_TOP: MC_RIVAL_TOP, MC_BACKUP_MIN_GAIN: MC_BACKUP_MIN_GAIN, MC_TRADE: MC_TRADE, MC_REVIEW_WEEKS: MC_REVIEW_WEEKS, MC_REVIEW_FLAGS: MC_REVIEW_FLAGS
  };
}
