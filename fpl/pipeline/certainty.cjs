#!/usr/bin/env node
/* pipeline/certainty.cjs — PRE.certainty: how sure each decision is (the manager's asks of 30 Nov 2026: "Attempt to
   incorporate an element of statistical certainty", "include a statistically grounded measure of certainty and state the
   assumptions or limitations behind it").

   WHAT IT BUILDS. For every decision on the block, the chance that option a is the better call (p), the range of a's
   margin over b, and the basis behind both, from src/mc_certainty.js:
     Classic  c-wc-nowfh, c-wc-now, c-wc-latest, c-wc-never   a Wildcard 1 timing path against the plan of record, to the
                                                              chip stop (GW19); each with a -season twin to GW38
              c-armband-<gw>                                  the first planned week's captain against its vice
              c-moves-<gw>                                    the plan's first-week moves against holding the saved fifteen
              c-bb-now                                        Bench Boost now (timing.bbNow) against the plan of record, to the
                                                              chip stop; only when the plan carries that path (E-233)
              c-h2h-<league>-<gw>, c-cup-<league>-<gw>        each Classic head-to-head and cup match PRE.matchups lists (E-259):
                                                              his plan of record's side against the opponent's held fifteen
     Draft    d-h2h-<gw>                                      each remaining head-to-head to the re-draft
              d-signnow-<add>-<drop>, d-claim-<add>-<drop>    each line of the Draft sheet against the roster as it is
   Each entry belongs to one game and is never added to or compared with the other game's (N3). An entry whose data is
   absent is kept with ok false and the reason.

   HOW. One engine call per gameweek scores every option of a family on the same scoreline draws (mc_certainty.simFamily,
   sides in sideKey order), 10,000 draws, seed (20261201 + 7919 x gw). Armbands follow the house rule C1 (c1Arm below, a
   copy of src/ui.jsx's, which this file must not import). A bench boost week scores all fifteen; a triple captain week
   sets tc; a free hit week is that week's own fifteen; every hit is -4 sure points. Model error is added once,
   analytically, from data/certainty_cal.json; players common to both options cancel. GW20-38 exist only as solved totals
   (PRE.season), so the -season entries add them as a stated normal approximation ("normal-rest").

   THE BENCH (E-244, 11 Dec 2026). The same engine call also scores every side benchless (no bench, no second keeper, no
   vice: a starter who does not play scores 0), on the same draws; each week's difference with the bench less the
   difference without it is the bench's own effect, added to the rated edge the slope is charged on (mc_certainty
   modelError). Where nothing stands in it is exactly 0 and the entry is word for word what it was. Where it is not 0
   the entry says so in its limits and carries basis.benchEffect (summed over its simulated weeks); that step is the
   model's own and untested on the record, which holds no benches.

   NEAR A LINE. A chance within two Monte Carlo SEs of a word's threshold or of the edge of the record (maxTested) is
   drawn again for its two options at four times the draws, and says so; if it is still that close, it says that too.
   FLAGS. "bench-weight-0" marks an entry whose two sides differ on the bench (weight 0 in the model-error term).

   BUDGET. The whole stage is meant to finish well inside 60 s. The clock never changes what is drawn: every decision gets
   the same draws however slow the machine is. Past 45 s the stage fails as a whole: nothing more is drawn and every decision,
   those already drawn too, says ok false with why "time", so a block is the full one or none of it, never part of one (the
   command line then writes no file and exits 3). Until 11 Dec 2026 the decisions left after 30 s drew 5,000 times and those
   after 45 s stopped one by one, so two builds of the same data could differ on a busy machine.

   DETERMINISTIC. Fixed seeds; two runs give the same output apart from at and ms, whatever the clock reads.

     node pipeline/certainty.cjs --print          a short summary
     node pipeline/certainty.cjs --out <file>     the JSON (never a tracked file unless you name one)
   build(opts) returns the object; opts.root is the fpl directory (default: this file's parent's parent). It reads
   data/mc_data.json, data/plan.json, data/pre.json, state/kwezi.json and data/certainty_cal.json, and writes nothing. */
"use strict";
const fs = require("fs"), path = require("path");

const N_DRAWS = 10000, STOP_AT = 45000;
const CAL_FILE = "data/certainty_cal.json";
const r6 = (x) => Math.round(x * 1e6) / 1e6, r3 = (x) => Math.round(x * 1e3) / 1e3;
// the share of the simulations a match ends level in, to one decimal, never printed as 0% or 100% (N5; E-229's rule for a simulated
// share; 19 Dec 2026's second read: a match against a very weak fifteen read "on 0% of draws", and its rules reader: "draws" there meant
// simulations beside "a knockout round has no draw", so the limits now say "the simulations")
const shareOf = (x) => { const v = Math.round(x * 1000) / 10; return v <= 0 ? "fewer than 0.1% of" : v >= 100 ? "more than 99.9% of" : v + "% of"; };
const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const fin = (v) => typeof v === "number" && isFinite(v);

function load(root, rel) { try { return JSON.parse(fs.readFileSync(path.join(root, rel), "utf8")); } catch (e) { return null; } }

/* C1 rule 2, as src/ui.jsx applies it (copied, not imported; qa/certainty.cjs holds the two bodies byte-equal): the armband
   goes to the eleven's best unflagged attacker on expected points; the vice is the best other unflagged player. */
function c1Arm(xi, gw, E) {
  const isO = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); };
  if (!Array.isArray(xi) || !isO(E) || !isO(E.P) || typeof E.ep !== "function") return { cap: null, vice: null, ep: function () { return 0; } };
  const ok = function (id) { return isO(E.P[id]) && E.P[id].st === "a"; };
  const ep = function (id) { try { const v = Number(E.ep(E.P[id], gw)); return isFinite(v) ? v : 0; } catch (e) { return 0; } };
  const by = function (a, b) { return ep(b) - ep(a); };
  const att = xi.filter(function (id) { return ok(id) && (E.P[id].p === 3 || E.P[id].p === 4); }).sort(by);
  const cap = att.length ? att[0] : (xi.filter(ok).sort(by)[0] || xi.slice().sort(by)[0]);
  const rest = xi.filter(function (id) { return id !== cap; });
  const vice = rest.filter(ok).sort(by)[0] || rest.slice().sort(by)[0];
  return { cap: cap, vice: vice, ep: ep };
}

/* The limits every entry carries (certainty design section 10), and the ones particular decisions add. */
/* The first limit is written from the constants file, never typed: the count of origins (issued and rebuilt) and the window
   are the file's own (originsIssued, originsRebuilt, targetWeeks), and the effective sample is its distinct target weeks, since
   every origin that forecasts a week is scored against the same outcomes. */
function sampleLimit(F) {
  const w = isO(F) && isO(F.targetWeeks) ? F.targetWeeks : null, n = isO(F) ? F.origins : null, nI = isO(F) ? F.originsIssued : null, nR = isO(F) ? F.originsRebuilt : null;
  if (!w || !fin(w.from) || !fin(w.to) || !fin(w.n) || !fin(n) || !fin(nI) || !fin(nR)) return "Calibrated on one season so far (the size of the record is not in " + CAL_FILE + ").";
  return "Calibrated on one season so far: " + n + " deadlines, GW" + w.from + " to GW" + w.to + " (" + (nR > 0 ? nI + " issued, " + nR + " rebuilt from the first issued block" : "all issued") + "). Decisions share players, so the effective sample is about " + w.n + " weeks, however many origins forecast each.";
}
const BENCH_LIMIT = "The bench and the vice enter through the simulated substitutions only, not the model-error term.";
/* E-244: an entry where a substitute (or the vice taking the armband) changes the difference carries this in BENCH_LIMIT's
   place. The edge shrink is charged on the rated edge plus that part, measured in the draws; the record has no benches. */
const benchLimit = (be) => "The bench and the vice enter through the simulated substitutions. Their part of the margin (" + (be > 0 ? "+" : "") + r3(be) +
  " points, the draws with each bench in place against the same draws with none) is shrunk like the rated edge; that step is the model's own and untested on the record, which holds no benches. They add nothing to the model-error spread.";
const LIMITS_REST = [
  "The model-error constants were fitted on the same weeks they were tested on; only the one-week test was out of sample.",
  "Model errors are taken as normal, and each player's persistent error as constant over the horizon, which may overstate long ranges.",
  BENCH_LIMIT,
  "The plan is assumed followed. Injuries, rotation, doubles and blanks beyond today's flags are not seen."
];
const limitsFor = (F) => [sampleLimit(F)].concat(LIMITS_REST);
const LIMITS = limitsFor(load(path.join(__dirname, ".."), CAL_FILE));

function calView(F) {
  const K = isO(F) && isO(F.constants) ? F.constants : {};
  return {
    window: isO(F) && typeof F.window === "string" ? F.window : null, origins: isO(F) && fin(F.origins) ? F.origins : null, playerWeeks: isO(F) && fin(F.playerWeeks) ? F.playerWeeks : null,
    originsRebuilt: isO(F) && fin(F.originsRebuilt) ? F.originsRebuilt : 0,   // E-234: the note says how many deadlines are rebuilt, not issued
    beta0: K.beta0, betaSlope: K.betaSlope, betaFloor: K.betaFloor, seBeta0: K.seBeta0, seBetaSlope: K.seBetaSlope,
    TP: K.TP, TW: K.TW, PP: K.PP, W0: K.W0, W1: K.W1, poolMin: K.poolMin,
    k: K.k, kSe: K.kSe, rmse: K.rmse, benchRmse: K.benchRmse, calSd: K.calSd, maxTested: K.maxTested,
    shrink: isO(K.shrink) ? K.shrink : null,
    /* the given class's pool, its fit on the other pools, and the outside measurement on whole elevens (kept beside, never used) */
    given: isO(F) && isO(F.shrink) && isO(F.shrink.given) ? { pool: F.shrink.given.pool || null, byPool: isO(F.shrink.given.byPool) ? F.shrink.given.byPool : null, outside: isO(F.shrink.given.outside) ? F.shrink.given.outside : null } : null,
    reliability: isO(F) && Array.isArray(F.reliability) ? F.reliability : [],
    coverage80: isO(F) && isO(F.coverage80) ? F.coverage80 : null,
    commits: isO(F) && isO(F.commits) ? Object.keys(F.commits).sort((a, b) => a - b).map((g) => F.commits[g]) : []
  };
}

function build(opts) {
  opts = opts || {};
  const root = opts.root || path.join(__dirname, "..");
  const now = typeof opts.now === "function" ? opts.now : Date.now;
  const t0 = now();
  let C; try { C = opts.C || require(path.join(root, "src", "mc_certainty.js")); } catch (e) { C = require(path.join(__dirname, "..", "src", "mc_certainty.js")); }
  const IN = isO(opts.inputs) ? opts.inputs : {};
  const get = (k, rel) => (k in IN ? IN[k] : load(root, rel));
  const MC = get("MC", "data/mc_data.json"), PLAN = get("PLAN", "data/plan.json"), PRE = get("PRE", "data/pre.json"), STATE = get("STATE", "state/kwezi.json"), CALF = get("CAL", CAL_FILE);
  const nBase = fin(opts.n) && opts.n >= 2 ? Math.floor(opts.n) : N_DRAWS, base = fin(opts.seed) ? opts.seed >>> 0 : C.BASE_SEED;
  const cal = calView(CALF), K = isO(CALF) && isO(CALF.constants) ? CALF.constants : null, LIM = limitsFor(CALF);
  const out = { at: new Date().toISOString(), hash: isO(PLAN) && typeof PLAN.hash === "string" ? PLAN.hash : null, n: nBase, seed: base, ms: 0, cal, scale: C.SCALE.slice(), entries: {} };
  const E_ = out.entries;
  const basis0 = (weeks, n) => ({ n: n || 0, weeks: weeks || [], seed: base, differing: 0, approx: [], limits: LIM.slice() });
  const fail = (id, game, kind, a, b, why, weeks) => {
    E_[id] = { ok: false, game, kind, a: a || null, b: b || null, favours: null, p: null, pRaw: null, word: null, beyondRecord: null,
      mean: null, meanSim: null, meanEp: null, p10: null, p50: null, p90: null, sd: null, sdSim: null, sdModel: null, mcSe: null, basis: basis0(weeks, 0), why: String(why) };
  };
  // past the hard limit the stage fails whole: every decision says "time", the ones drawn before the limit too
  let timedOut = false;
  const finish = () => {
    if (timedOut) Object.keys(E_).forEach((id) => { const e = E_[id]; fail(id, e.game, e.kind, e.a, e.b, "time", e.basis && Array.isArray(e.basis.weeks) ? e.basis.weeks : []); });
    out.ms = Math.max(0, now() - t0); return out; };
  const fixedIds = ["c-wc-nowfh", "c-wc-nowfh-season", "c-wc-now", "c-wc-now-season", "c-wc-latest", "c-wc-latest-season", "c-wc-never", "c-wc-never-season"];

  // the engine and the constants, or every entry says why not
  let E = null, why0 = null;
  if (!K || !C.calOk(K)) why0 = "no calibration constants (" + CAL_FILE + ")";
  else if (!isO(MC) || !isO(MC.gw) || !fin(MC.gw.next) || !Array.isArray(MC.players)) why0 = "no engine data (data/mc_data.json)";
  else { try { E = (opts.MCE || require(path.join(root, "src", "mc_engine.js"))).create(MC); } catch (e) { why0 = "the engine did not load: " + String(e && e.message || e); } }
  if (why0) { fixedIds.forEach((id) => fail(id, "classic", "wildcard-timing", null, null, why0)); return finish(); }
  const next = MC.gw.next, P = E.P;
  const preOk = isO(PRE) && out.hash !== null && PRE.hash === out.hash;
  const preWhy = !isO(PRE) ? "no data/pre.json" : "data/pre.json was computed on other data (" + PRE.hash + ", the plan " + out.hash + ")";

  // the clock: it never changes the number of draws; past STOP_AT nothing more is drawn and finish() fails the stage whole
  const budget = () => { if (!timedOut && now() - t0 > STOP_AT) timedOut = true; return { stop: timedOut, n: nBase }; };

  const mbarCache = {};
  const mbar = (g) => { if (!(g in mbarCache)) { let s = 0, c = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], g); if (e >= K.poolMin) { s += e; c++; } }); mbarCache[g] = c ? s / c : 0; } return mbarCache[g]; };
  const descr = (g, A, B) => {
    const w = C.weights(A, B), ep = {}, nf = {}, team = {}; let epd = 0;
    Object.keys(w).forEach((id) => { const p = P[id]; ep[id] = E.ep(p, g); nf[id] = E.fx(p.t, g).length; team[id] = p.t; epd += w[id] * ep[id]; });
    return { d: { h: g - next, w, ep, nf, team, mbar: mbar(g) }, epd, w };
  };
  const nm = (id) => (P[id] ? P[id].n : String(id));
  /* E-259: a match's basis beside its chance. sides: each side's expected points as fielded (the eleven, the armband counted
     again, twice for a triple captain; the sure hits on the side that takes them). swing: the players the match turns on, by
     the size of their weight in a's total less b's (w) times their expected points, each with its weight in a and in b (a
     player both sides field with the same armband cancels and is never listed; one fielded by both under different armbands
     is, and the page names both armbands). */
  const SWING_N = 5;
  const matchBasis = (g, A, B, sureA, sureB) => {
    const epOf = (s, sure) => { const e = (p) => Number(E.ep(p, g)) || 0; let t = s.xi.reduce((x, p) => x + e(p), 0); if (s.captain) t += e(s.captain) * (s.tc ? 2 : 1); return Math.round((t + (sure || 0)) * 10) / 10; };
    const w = C.weights(A, B), ma = C.weights(A, null), mb = C.weights(null, B);
    const swing = Object.keys(w).map((id) => ({ id: Number(id), w: w[id], a: ma[id] || 0, b: -(mb[id] || 0), ep: r3(Number(E.ep(P[id], g)) || 0) }))
      .filter((x) => x.w !== 0 && isO(P[x.id])).sort((x, y) => Math.abs(y.w * y.ep) - Math.abs(x.w * x.ep) || x.id - y.id).slice(0, SWING_N);
    return { sides: { a: { ep: epOf(A, sureA) }, b: { ep: epOf(B, sureB) } }, swing };
  };

  /* One family: sides[g][name] per week; one engine call per week. Returns { n, S: {g: {name: Float64Array}}, sides } or
     why. nForce draws that many instead (the re-run of a chance that sits on a line). */
  const runFamily = (sidesByWeek, nForce) => {
    const B = budget(); if (B.stop) return { why: "time" };
    const n = fin(nForce) ? nForce : B.n, S = {}, S0 = {};
    for (const g of Object.keys(sidesByWeek).map(Number).sort((a, b) => a - b)) {
      // E-244: the same call scores every side benchless too (same scorelines, same minutes), for the bench's own effect
      const names = Object.keys(sidesByWeek[g]), r = C.simFamily(E, g, names.map((k) => sidesByWeek[g][k]), n, C.seedFor(g, base), { bench0: true });
      if (!r.ok) return { why: r.why };
      if (!Array.isArray(r.scores0)) return { why: "the engine returned no benchless draws" };
      S[g] = {}; S0[g] = {}; names.forEach((k, i) => { S[g][k] = r.scores[i]; S0[g][k] = r.scores0[i]; });
    }
    return { n, S, S0, sides: sidesByWeek };
  };
  /* The bench and the second keeper carry weight 0 in the model-error term. When the two sides' benches differ, or a
     player starts for one side and sits on the other's bench, that weight-0 part is not the same on both sides. */
  const idSet = (list, gk) => new Set((Array.isArray(list) ? list : []).concat(gk ? [gk] : []).map((p) => (isO(p) ? p.id : p)));
  const benchDiffers = (A, B) => {
    const bA = idSet(A.bench, A.benchGk), bB = idSet(B.bench, B.benchGk), xA = idSet(A.xi), xB = idSet(B.xi);
    return bA.size !== bB.size || [...bA].some((x) => !bB.has(x)) || [...xA].some((x) => bB.has(x)) || [...xB].some((x) => bA.has(x));
  };
  /* The lines a printed word or flag turns on: the word thresholds and the edge of the record. */
  const nearLines = (r) => { const q = Math.max(r.p, 1 - r.p); return C.SCALE.concat([K.maxTested]).filter((t) => Math.abs(q - t) < 2 * r.mcSe); };

  /* One entry from a family: a against b over the weeks gws, with each week's sides and sure points. */
  const entry = (id, meta, fam, gws, sideOf, sureOf, extra) => {
    try {
      if (fam.why) return fail(id, meta.game, meta.kind, meta.a, meta.b, fam.why, gws);
      let bw0 = false;
      const once = (F) => {
        const n = F.n, D = new Float64Array(n), weeks = []; let sure = 0, epDiff = 0, bench = 0; const diff = new Set();
        for (const g of gws) {
          const A = sideOf(g, "a"), B = sideOf(g, "b"), SA = F.S[g][meta.ka], SB = F.S[g][meta.kb];
          for (let i = 0; i < n; i++) D[i] += SA[i] - SB[i];
          const ds = descr(g, A, B); weeks.push(ds.d); epDiff += ds.epd; Object.keys(ds.w).forEach((k) => { if (ds.d.nf[k] > 0) diff.add(k); });
          // E-244: the bench's own effect on this week's difference (exactly 0 where nothing stands in on either side)
          const be = C.benchEffectOf(SA, SB, F.S0[g][meta.ka], F.S0[g][meta.kb]); if (be !== 0) { ds.d.benchEffect = be; bench += be; }
          sure += sureOf(g, "a") - sureOf(g, "b");
          if (benchDiffers(A, B)) bw0 = true;
        }
        const spec = Object.assign({ D, sure, weeks, cal: K, epDiff, nWeeks: gws.length, shrink: meta.shrink }, extra && extra.spec ? extra.spec(D, sure, weeks, epDiff) : {});
        const fn = extra && extra.compareTotals ? C.compareTotals : C.compare;
        return { n, diff, spec, fn, r: fn(spec), bench };
      };
      let run = once(fam);
      if (!run.r.ok) return fail(id, meta.game, meta.kind, meta.a, meta.b, run.r.why, gws);
      // a chance within two Monte Carlo SEs of a line its word or flag turns on is drawn again, four times over
      let redrawn = false;
      if (nearLines(run.r).length && fam.sides && fam.n === nBase) {
        const sub = {}; gws.forEach((g) => { sub[g] = { [meta.ka]: fam.sides[g][meta.ka], [meta.kb]: fam.sides[g][meta.kb] }; });
        const F2 = runFamily(sub, 4 * nBase);
        if (!F2.why) { const run2 = once(F2); if (run2.r.ok) { run = run2; redrawn = true; } }
      }
      const r = run.r, n = run.n, diff = run.diff;
      const approx = r.approx.slice(); (meta.approx || []).concat(bw0 ? ["bench-weight-0"] : []).forEach((x) => { if (approx.indexOf(x) < 0) approx.push(x); });
      // E-244: where the bench (or the vice) has a part in the difference, the general sentence on the bench gives way to one
      // that says what is done with that part; where it has none, the entry is word for word what it was before
      const limits = (run.bench !== 0 ? LIM.map((x) => (x === BENCH_LIMIT ? benchLimit(run.bench) : x)) : LIM).concat(meta.limits || []);
      const hs = gws.map((g) => g - next);
      // the edge shrink this decision takes, named with its class and its figure one week ahead of its first week; its SE is
      // the one modelError uses (the class's seLine at that horizon where the constants carry it, else the straight line)
      const SK = C.shrinkOf(K, meta.shrink), h0 = Math.max(0, Math.min.apply(null, hs)), bAt = Math.max(SK.betaFloor, SK.beta0 + SK.betaSlope * h0), seAt = C.seAt(SK, h0, K.maxH);
      const other = C.shrinkOf(K, meta.shrink === "given" ? "searched" : "given");
      const shrink = { class: meta.shrink, beta: r3(bAt), se: r3(seAt), h: h0, beta0: SK.beta0, betaSlope: SK.betaSlope, betaFloor: SK.betaFloor };
      limits.push((meta.shrink === "given" ? "Two given sides (nobody searched one against the other): " : "One option was chosen by a search or on expected points: ") +
        "each point of rated edge is credited at " + r3(bAt) + " (SE " + r3(seAt) + ")" + (h0 ? " " + h0 + " week" + (h0 === 1 ? "" : "s") + " out" : "") + ", the " + meta.shrink + " class's fit" +
        (other ? (function () { const bo = Math.max(other.betaFloor, other.beta0 + other.betaSlope * h0), so = C.seAt(other, h0, K.maxH);
          return "; the " + (meta.shrink === "given" ? "searched" : "given") + " class's is " + r3(bo) + (Math.abs(bAt - bo) < 2 * Math.max(seAt, so) ? ", and the record cannot tell the two apart" : ", a difference beyond two SEs"); })() : "") + ".");
      if (hs.some((h) => h >= 4)) limits.push("Horizons of four to six weeks rest on three, two and one origins of the record.");
      { const hz = horizonLimit(C, K, SK, next, hs); if (hz) limits.push(hz); }
      if (redrawn) limits.push("Drawn " + n + " times, not " + nBase + ": at " + nBase + " the chance sat within sampling error of a line its wording turns on.");
      const still = nearLines(r);
      if (still.some((t) => C.SCALE.indexOf(t) >= 0)) limits.push("This chance is within sampling error of the line between two words.");
      if (still.indexOf(K.maxTested) >= 0) limits.push("This chance is within sampling error of the edge of what the record has tested.");
      if (r.beyondRecord) limits.push("A chance this far from even is beyond anything the record has tested (about " + Math.round(K.maxTested * 100) + "%).");
      // the same draws and the same model error with one constant swapped (meta.alt): an alternative stored and printed beside
      const alt = typeof meta.alt === "function" ? meta.alt(run.spec, run.fn) : null;
      if (alt && alt.limit) limits.push(alt.limit);
      const allW = extra && extra.weeksShown ? extra.weeksShown : gws;
      E_[id] = { ok: true, game: meta.game, kind: meta.kind, a: meta.a, b: meta.b, favours: r.favours, p: r6(r.p), pRaw: r6(r.pRaw), word: r.word, beyondRecord: r.beyondRecord,
        mean: r3(r.mean), meanSim: r3(r.meanSim), meanEp: r.meanEp === null ? null : r3(r.meanEp), p10: r3(r.p10), p50: r3(r.p50), p90: r3(r.p90),
        sd: r3(r.sd), sdSim: r3(r.sdSim), sdModel: r3(r.sdModel), mcSe: r6(r.mcSe),
        basis: Object.assign({ n, weeks: allW, seed: base, differing: diff.size, approx, limits, shrink }, run.bench !== 0 ? { benchEffect: r3(run.bench) } : {}, meta.basis || {}, alt ? { alt: alt.alt } : {}) };
      return E_[id];
    } catch (e) { return fail(id, meta.game, meta.kind, meta.a, meta.b, "failed: " + String(e && e.message || e), gws); }
  };

  /* ───────── Classic ───────── */
  const weeks0 = isO(PLAN) && isO(PLAN.plan) && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks : [];
  const FX = isO(PLAN) && isO(PLAN.plan) && isO(PLAN.plan.fixedWeek) && fin(PLAN.plan.fixedWeek.gw) ? PLAN.plan.fixedWeek : null;
  const fixedWk = (g) => !!FX && g >= FX.gw && g <= (fin(FX.lastGw) ? FX.lastGw : FX.gw);
  const known = (id) => fin(id) && isO(P[id]);
  /* A planned week as the side it fields: the bench boost scores all fifteen (armband on the best eleven of them, as the
     Plan tab prints it), the triple captain sets tc, every other week its eleven, bench and second keeper; the armband
     through C1 unless the manager fixed the week himself. */
  /* E-236: the plan's first week as printed after a Solio Analytics tie-break (PRE.solio.tieBreaks, by solioKey: the plan path only,
     never a timing path). With no tie-break taken every side is the one it was before. */
  const fifteenOf = (w) => w.xi.concat(Array.isArray(w.bench) ? w.bench : [], known(w.gk2) ? [w.gk2] : []);
  const TBS = preOk && isO(PRE.solio) && isO(PRE.solio.tieBreaks) ? PRE.solio.tieBreaks : null;
  let SOLm = null; try { SOLm = require(path.join(__dirname, "solio.cjs")); } catch (e) { SOLm = null; }
  const tbLine = (w) => (SOLm && TBS ? SOLm.lineupFor(TBS, "classic", "plan", w.gw, w.chip || "-", fifteenOf(w)) : null);
  const tbLineup = (w) => (SOLm && TBS ? SOLm.findLineup(TBS, "classic", "plan", w.gw, w.chip || "-", fifteenOf(w)) : null);
  const pathSide = (w, plan0) => {
    if (!isO(w) || !fin(w.gw) || !Array.isArray(w.xi) || w.xi.length !== 11 || !w.xi.every(known)) return null;
    const bench = Array.isArray(w.bench) ? w.bench : []; if (!bench.every(known)) return null;
    const gk2 = known(w.gk2) ? w.gk2 : null, hits = fin(w.hits) ? w.hits : 0;
    let cap = w.cap, vice = w.vice;
    // N6: a fixed week is never touched. The tie-break lineup is looked up only for a week the manager did not fix, whatever
    // block the stage is handed (the chain folds it for the same plan in the same run; a block made for another plan with
    // the same data hash would otherwise re-judge his week, 11 Dec 2026)
    const TL = plan0 && !fixedWk(w.gw) ? tbLine(w) : null;
    if (w.chip === "bboost") {
      const all = w.xi.concat(bench, gk2 !== null ? [gk2] : []);
      if (!fixedWk(w.gw)) { const b = E.bestXI(all.map((i) => P[i]), w.gw), eleven = b && b.xi.length === 11 ? b.xi.map((p) => p.id) : w.xi; const a = c1Arm(eleven, w.gw, E); cap = a.cap; vice = a.vice; }
      if (TL && known(TL.cap)) { cap = TL.cap; vice = TL.vice; }
      if (!known(cap)) return null;
      return { side: { xi: all.map((i) => P[i]), bench: [], benchGk: null, captain: P[cap], vice: known(vice) ? P[vice] : null, tc: false }, sure: -4 * hits };
    }
    if (!fixedWk(w.gw)) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }
    if (TL && TL.xi.every(known) && known(TL.cap)) {
      return { side: { xi: TL.xi.map((i) => P[i]), bench: TL.bench.map((i) => P[i]), benchGk: TL.gk2.length && known(TL.gk2[0]) ? P[TL.gk2[0]] : null, captain: P[TL.cap], vice: known(TL.vice) ? P[TL.vice] : null, tc: w.chip === "3xc" }, sure: -4 * hits };
    }
    if (!known(cap)) return null;
    return { side: { xi: w.xi.map((i) => P[i]), bench: bench.map((i) => P[i]), benchGk: gk2 !== null ? P[gk2] : null, captain: P[cap], vice: known(vice) ? P[vice] : null, tc: w.chip === "3xc" }, sure: -4 * hits };
  };
  const T = isO(PLAN) && isO(PLAN.timing) ? PLAN.timing : {};
  const wcGw = (p) => { const w = (p.weeks || []).find((x) => x.chip === "wildcard"); return w ? w.gw : null; };
  // E-251: "free hit held" is said of a path only while the chip is in hand and the path does not play it
  const fhInHand = require(path.join(root, "pipeline", "chip_copy.cjs")).chipInHand(MC, E.CFG.classicEnd, "freehit");
  const fhHeld = (p) => fhInHand && !(p.weeks || []).some((x) => x.chip === "freehit");
  const PATHS = [
    { key: "nowFh", id: "c-wc-nowfh", season: "nowfh" },
    { key: "now", id: "c-wc-now", season: "solver" },
    { key: "latest", id: "c-wc-latest", season: "latest" },
    { key: "never", id: "c-wc-never", season: "never" }
  ];
  /* E-315: a wildcard fifteen pinned for more weeks than the window (timing.latest.reshuffle.pinned) is played in the solver's own wildcard week, so
     that path is not "Wildcard 1 now" against a later one: it is the best squad for that week alone against the plan's fifteen. */
  const pin0 = isO(T.latest) && isO(T.latest.reshuffle) && isO(T.latest.reshuffle.pinned) ? T.latest.reshuffle.pinned : null;
  const PIN = pin0 && fin(pin0.from) && fin(pin0.to) && pin0.to > pin0.from && weeks0.length === 1 && weeks0[0].chip === "wildcard" && weeks0[0].gw === pin0.from ? pin0 : null;
  const planLabel = PIN ? "your fifteen for GW" + PIN.from + " to GW" + PIN.to : "the plan of record";
  const labelOf = (k, p) => {
    const g = wcGw(p), held = fhHeld(p) ? ", free hit held" : "";
    if (g === null) return "no Wildcard 1 before GW" + (E.CFG.classicEnd + 1);
    if (PIN && k === "now" && g === PIN.from) return "the best squad for GW" + g + " alone";
    return "Wildcard 1 " + (g === next ? "now" : "GW" + g) + (k === "nowFh" ? "" : held);
  };
  const gwsPlan = weeks0.map((w) => w.gw);
  const planSides = {}; let planWhy = null;
  if (!weeks0.length) planWhy = "no plan of record (data/plan.json)";
  else weeks0.forEach((w, i) => { const s = pathSide(w, i === 0); if (!s) planWhy = planWhy || "the plan's GW" + w.gw + " side is not a legal side"; else planSides[w.gw] = s; });

  // the wildcard family: every path and the plan, one engine call per week
  const famSides = {}, pathOk = {};
  if (!planWhy) {
    gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; });
    PATHS.forEach((q) => {
      const p = T[q.key];
      if (!isO(p) || !Array.isArray(p.weeks)) { pathOk[q.key] = { why: "the plan carries no timing." + q.key + " path" }; return; }
      if (p.weeks.map((w) => w.gw).join() !== gwsPlan.join()) { pathOk[q.key] = { why: "timing." + q.key + " does not run over the plan's weeks" }; return; }
      const ss = {}; let bad = null;
      p.weeks.forEach((w) => { const s = pathSide(w); if (!s) bad = bad || "timing." + q.key + " GW" + w.gw + " is not a legal side"; else ss[w.gw] = s; });
      if (bad) { pathOk[q.key] = { why: bad }; return; }
      pathOk[q.key] = { ss, label: labelOf(q.key, p), total: p.total };
      gwsPlan.forEach((g) => { famSides[g][q.key] = ss[g].side; });
    });
  }
  const fam = planWhy ? { why: planWhy } : runFamily(famSides);
  const SEASON = preOk && isO(PRE.season) && isO(PRE.season.paths) ? PRE.season : null;
  PATHS.forEach((q) => {
    const po = pathOk[q.key] || {}, a = po.label || null;
    if (planWhy || po.why) { fail(q.id, "classic", "wildcard-timing", a, planLabel, planWhy || po.why, gwsPlan); fail(q.id + "-season", "classic", "wildcard-timing", a, planLabel, planWhy || po.why, gwsPlan); return; }
    /* E-251: a path that is the plan of record week for week (Wildcard 1 GW19 once the free hit is played) is not a decision.
       Set against itself it printed a 50% call with a range of nothing, and its season line carried the two solves' noise.
       Its sides stay in the family above, so every other entry draws exactly as before. */
    const sigOf = (s) => JSON.stringify([s.side.xi.map((p) => p.id), s.side.bench.map((p) => p.id), s.side.benchGk ? s.side.benchGk.id : null, s.side.captain.id, s.side.vice ? s.side.vice.id : null, !!s.side.tc, s.sure]);
    /* E-312 (31 Dec 2026): nor is a path whose eleven, armbands and hits are the plan's in every week. On the GW19 block the two
       wildcard solves differed in one bench player and the entry called the plan "likely" the better (0.14 on a mean of 0.03). A
       Bench Boost week carries its bench in xi (pathSide), so there a bench player still tells two sides apart. */
    const elevenOf = (s) => JSON.stringify([s.side.xi.map((p) => p.id).sort((x, y) => x - y), s.side.captain.id, s.side.vice ? s.side.vice.id : null, !!s.side.tc, s.sure]);
    if (gwsPlan.every((g) => sigOf(po.ss[g]) === sigOf(planSides[g]))) { const why = "this path is the plan of record"; fail(q.id, "classic", "wildcard-timing", a, planLabel, why, gwsPlan); fail(q.id + "-season", "classic", "wildcard-timing", a, planLabel, why, gwsPlan); return; }
    if (gwsPlan.every((g) => elevenOf(po.ss[g]) === elevenOf(planSides[g]))) { const why = "this path fields the plan of record's eleven every week; only the bench differs"; fail(q.id, "classic", "wildcard-timing", a, planLabel, why, gwsPlan); fail(q.id + "-season", "classic", "wildcard-timing", a, planLabel, why, gwsPlan); return; }
    const meta = { game: "classic", kind: "wildcard-timing", a, b: planLabel, ka: q.key, kb: "plan", shrink: "searched",
      limits: ["Both paths are scored as fixed line-ups with no re-optimisation as news arrives; the worth of holding the wildcard to react to injuries is not priced."] };
    const sideOf = (g, s) => (s === "a" ? po.ss[g].side : planSides[g].side), sureOf = (g, s) => (s === "a" ? po.ss[g].sure : planSides[g].sure);
    const win = entry(q.id, meta, fam, gwsPlan, sideOf, sureOf);
    // to GW38: the window's draws plus the solved totals of GW20-38 as a normal approximation
    const sid = q.id + "-season";
    if (!SEASON) return fail(sid, "classic", "wildcard-timing", a, planLabel, preOk ? "data/pre.json carries no season paths" : preWhy, gwsPlan);
    const SA = SEASON.paths[q.season], SB = SEASON.paths.plan;
    if (!isO(SA) || !isO(SB)) return fail(sid, "classic", "wildcard-timing", a, planLabel, "the season view carries no " + q.season + " path", gwsPlan);
    if (!(fin(SA.window) && fin(SB.window) && Math.abs(SA.window - po.total) <= 0.01 && Math.abs(SB.window - PLAN.plan.total) <= 0.01))
      return fail(sid, "classic", "wildcard-timing", a, planLabel, "the season path " + q.season + " is not this path (window " + SA.window + " against " + po.total + ")", gwsPlan);
    if (!win || !win.ok) return fail(sid, "classic", "wildcard-timing", a, planLabel, fam.why === "time" ? "time" : "the window to GW" + gwsPlan[gwsPlan.length - 1] + " did not compute", gwsPlan);
    const from = SEASON.from, to = SEASON.to, restW = []; for (let g = from; g <= to; g++) restW.push(g);
    const sdWeek = win.sd / Math.sqrt(gwsPlan.length);
    entry(sid, Object.assign({}, meta, { limits: meta.limits.concat([
      "GW" + from + " to GW" + to + " exist only as solved totals: a normal approximation with the weekly spread of the window, weeks independent, the two paths taken to stay as different as they are to GW" + gwsPlan[gwsPlan.length - 1] + " (cautious: it pulls towards 50%).",
      "The rest-of-season gap (" + r3(SA.rest - SB.rest) + " points) is credited at the slope's floor; the solves' own tolerances (" + SA.tol + " and " + SB.tol + ") are in its spread.",
      "The model figure here includes the outcome spread of GW" + from + " to GW" + to + ", which is not simulated; only the window's part of it is model error."]) }),
      fam, gwsPlan, sideOf, sureOf, { compareTotals: true, weeksShown: gwsPlan.concat(restW),
        spec: () => ({ rest: { dRest: SA.rest - SB.rest, nRest: to - from + 1, tolA: fin(SA.tol) ? SA.tol : 0, tolB: fin(SB.tol) ? SB.tol : 0, sdWeek } }) });
  });

  // the first planned week: the armband (captain against the vice) and the moves (against holding the saved fifteen)
  const w0 = weeks0[0], g0 = w0 ? w0.gw : next;
  const s0 = !planWhy && w0 ? planSides[w0.gw] : null;
  if (!s0) { fail("c-armband-" + g0, "classic", "armband", null, null, planWhy || "no first planned week", [g0]); }
  else {
    const A = s0.side;
    // E-236: when a Solio Analytics tie-break moved the armband, the entry compares the two level options (chosen against ours)
    const L0 = w0 && !fixedWk(w0.gw) ? tbLineup(w0) : null, T0 = L0 && tbLine(w0) ? (L0.decisions || []).find((d) => d.kind === "armband" && d.outcome === "taken" && known(d.ours)) : null;
    const cap = A.captain, vice = T0 ? P[T0.ours] : A.vice;
    if (!cap || !vice || cap.id === vice.id) fail("c-armband-" + g0, "classic", "armband", cap ? cap.n + " captain" : null, null, "no vice to set against the captain", [g0]);
    else {
      const Bs = Object.assign({}, A, { captain: vice, vice: cap });
      const famA = runFamily({ [g0]: { a: A, b: Bs } });
      entry("c-armband-" + g0, { game: "classic", kind: "armband", a: cap.n + " captain", b: vice.n + " captain", ka: "a", kb: "b", shrink: "searched",
        limits: ["The record tested single-player swaps, not a whole eleven with an armband; only the armband differs here, so everything else cancels."].concat(T0 ?
          ["The armband is the one printed after a Solio Analytics tie-break; on our figures the two were level (" + Number(T0.stake).toFixed(2) + " apart)."] : []) },
        famA, [g0], (g, s) => (s === "a" ? A : Bs), () => 0);
    }
  }
  const squadIds = isO(STATE) && Array.isArray(STATE.squad) ? STATE.squad.map((x) => (isO(x) ? x.id : x)) : null;
  if (!s0) fail("c-moves-" + g0, "classic", "moves", null, "holding the saved fifteen", planWhy || "no first planned week", [g0]);
  else if (!squadIds || squadIds.length !== 15 || !squadIds.every(known)) fail("c-moves-" + g0, "classic", "moves", null, "holding the saved fifteen", "no saved fifteen (state/kwezi.json)", [g0]);
  else {
    const b = E.bestXI(squadIds.map((i) => P[i]), g0);
    if (!b || b.xi.length !== 11) fail("c-moves-" + g0, "classic", "moves", null, "holding the saved fifteen", "the saved fifteen has no legal eleven", [g0]);
    else {
      const arm = c1Arm(b.xi.map((p) => p.id), g0, E);
      const H = { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: P[arm.cap], vice: known(arm.vice) ? P[arm.vice] : null, tc: false };
      const nIn = Array.isArray(w0.in) ? w0.in.length : 0, hitsN = fin(w0.hits) ? w0.hits : 0;
      const a = w0.chip === "wildcard" || w0.chip === "freehit" ? "the plan's GW" + g0 + " fifteen" : "the plan's " + nIn + " move" + (nIn === 1 ? "" : "s") + (hitsN ? " (" + hitsN + " hit" + (hitsN === 1 ? "" : "s") + ")" : "");
      const famM = runFamily({ [g0]: { a: s0.side, b: H } });
      entry("c-moves-" + g0, { game: "classic", kind: "moves", a, b: "holding the saved fifteen", ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "searched",
        limits: ["One gameweek only: the worth of banking the transfers instead is not priced.", "The held fifteen fields its best eleven on expected points, armband by C1."].concat(
          TBS && TBS.usable && (((TBS.classic || {}).lineups || []).find((L) => L && L.source === "asis") || { decisions: [] }).decisions.some((d) => d.outcome === "taken") ?
            ["The held fifteen is drawn before the Solio Analytics tie-break the as-is eleven prints."] : []) },
        famM, [g0], (g, s) => (s === "a" ? s0.side : H), (g, s) => (s === "a" ? s0.sure : 0));
    }
  }

  /* ───────── Draft (never added to or compared with Classic, N3) ───────── */
  const DR = isO(MC.draft) ? MC.draft : null, me = DR ? DR.me : null, dEnd = E.CFG.draftEnd;
  /* The given class's pool each week (the top keepers, defenders, midfielders and forwards by rating), and the head-to-head's
     alternative: the outside walk-forward's slope on whole elevens in place of this record's, on the same draws. */
  const GP = isO(CALF) && isO(CALF.shrink) && isO(CALF.shrink.given) ? CALF.shrink.given : null, topCache = {};
  const topAt = (g) => { if (!topCache[g]) { const S0 = new Set(), sz = GP && isO(GP.poolSizes) ? GP.poolSizes : {};
      [1, 2, 3, 4].forEach((pos) => { Object.keys(P).map((id) => P[id]).filter((p) => p.p === pos && E.fx(p.t, g).length).sort((a, b) => E.ep(b, g) - E.ep(a, g) || a.id - b.id).slice(0, fin(sz[pos]) ? sz[pos] : 0).forEach((p) => S0.add(p.id)); });
      topCache[g] = S0; } return topCache[g]; };
  const OUT = GP && isO(GP.outside) && fin(GP.outside.b) && Array.isArray(GP.outside.ci95) && GP.outside.ci95.every(fin) ? GP.outside : null;
  const givenAlt = (spec, fn) => {
    if (!OUT) return null;
    const at = (b) => { const K2 = JSON.parse(JSON.stringify(K)); K2.shrink.given.beta0 = b; const r = fn(Object.assign({}, spec, { cal: K2 })); return r && r.ok ? r.p : null; };
    const p = at(OUT.b), a = at(OUT.ci95[0]), z = at(OUT.ci95[1]); if (![p, a, z].every(fin)) return null;
    // E-259, the second read: the limit prints a chance and its range, so each figure is held to 1..99 like every chance (N5, N7)
    const lo = Math.min(a, z), hi = Math.max(a, z), pc = (x) => Math.min(99, Math.max(1, Math.round(x * 100)));
    return { alt: { beta0: OUT.b, ci95: OUT.ci95.slice(), p: r6(p), lo: r6(lo), hi: r6(hi), source: OUT.source, note: "the same draws and model error with the given class's one-week slope set to the outside measurement on whole elevens (and to each end of its 95% interval); kept beside, not used" },
      limit: "An outside walk-forward on whole elevens credits each point of edge at " + OUT.b + " (" + OUT.ci95[0] + "–" + OUT.ci95[1] + ") one week ahead; with it this chance is about " + pc(p) + "% (" + pc(lo) + "–" + pc(hi) + "%). This record's " + (cal.origins || "few") + " weeks cannot separate that from the figure used here." };
  };
  const roster = me ? E.draftRoster() : [];
  if (!DR || !me || roster.length < 11) fail("d-h2h-" + next, "draft", "h2h", me || null, null, "no Draft roster in data/mc_data.json", [next]);
  else {
    const games = (DR.matches || []).filter((m) => isO(m) && !m.fin && fin(m.gw) && m.gw >= next && m.gw <= dEnd && (m.a === me || m.b === me)).sort((x, y) => x.gw - y.gw);
    games.forEach((m) => {
      const id = "d-h2h-" + m.gw, opp = m.a === me ? m.b : m.a;
      const mine = E.sideFromRoster(roster, m.gw), theirs = E.sideFromRoster(E.draftRoster(opp), m.gw);
      if (!mine || !theirs) return fail(id, "draft", "h2h", me, opp, "no legal eleven for one of the two rosters", [m.gw]);
      const famH = runFamily({ [m.gw]: { a: mine, b: theirs } }), starters = mine.xi.concat(theirs.xi).map((x) => (isO(x) ? x.id : x));
      let drawShare = null;
      if (!famH.why) { const A = famH.S[m.gw].a, B = famH.S[m.gw].b; let t = 0; for (let i = 0; i < A.length; i++) if (A[i] === B[i]) t++; drawShare = t / A.length; }
      // the bare simulated win chance published for the same match elsewhere on the block (PRE.h2h): named, so no page shows
      // the two figures for one match without saying which is raw
      const HH = preOk && isO(PRE.h2h) && PRE.h2h.game === "draft" && PRE.h2h.gw === m.gw && PRE.h2h.opp === opp && fin(PRE.h2h.win) ? PRE.h2h : null;
      const outPool = starters.filter((x) => !topAt(m.gw).has(x)).length, starters0 = starters.length;
      entry(id, { game: "draft", kind: "h2h", a: me, b: opp, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given", alt: givenAlt,
        basis: Object.assign(HH ? { raw: { source: "PRE.h2h.win", p: HH.win, draw: fin(HH.draw) ? HH.draw : null, note: "the bare simulated win chance, a draw not a win; this entry adds the model error and the edge shrink, a draw counting half" } } : {}, matchBasis(m.gw, mine, theirs, 0, 0), { draws: drawShare === null ? null : r6(drawShare) }),
        limits: ["Both elevens are the best eleven of each roster as it stands today; the real picks publish at the deadline, and rosters change before later weeks.",
          "A drawn match counts as half a win" + (drawShare === null ? "." : " (it happens in " + shareOf(drawShare) + " the simulations).")]
          .concat(outPool && GP && GP.byPool && GP.byPool.rated25 ? [outPool + " of the " + starters0 + " starters are outside " + GP.pool + ", the pool the given class was fitted on; on every player rated " + K.poolMin + "+ the same fit credits the edge at " + GP.byPool.rated25.beta0 + "."] : [])
          .concat(HH ? ["The " + Math.round(HH.win * 1000) / 10 + "% win chance shown elsewhere for this match is the bare simulation (a draw not a win), before the model error and the edge shrink; this is the calibrated figure."] : []) },
        famH, [m.gw], (g, s) => (s === "a" ? mine : theirs), () => 0);
    });
    if (!games.length) fail("d-h2h-" + next, "draft", "h2h", me, null, isO(DR.league) && isO(DR.league.redraft) ? "no head-to-head left before the re-draft (GW" + dEnd + ")" : "no head-to-head left this season", [next]);
    // the Draft sheet's lines, each against the roster as it is
    const CL = preOk && isO(PRE.claims) && PRE.claims.game === "draft" ? PRE.claims : null;
    const lines = [];
    if (CL) {
      (Array.isArray(CL.now) ? CL.now : []).forEach((l) => lines.push({ pre: "d-signnow-", l, from: next }));
      const NX = isO(CL.next) ? CL.next : null;
      (NX && Array.isArray(NX.claims) ? NX.claims : []).forEach((l) => lines.push({ pre: "d-claim-", l, from: fin(NX.gw) ? NX.gw : next + 1 }));
    }
    const rIds = new Set(roster.map((p) => p.id));
    const valid = lines.filter((x) => {
      const l = x.l, id = x.pre + (isO(l) ? l.add + "-" + l.drop : "?");
      if (!isO(l) || !known(l.add) || !known(l.drop)) { fail(id, "draft", x.pre === "d-claim-" ? "claim" : "sign-now", null, null, "the line names a player the block does not carry", []); return false; }
      if (!rIds.has(l.drop) || rIds.has(l.add) || P[l.add].p !== P[l.drop].p) { fail(id, "draft", x.pre === "d-claim-" ? "claim" : "sign-now", nm(l.add) + " for " + nm(l.drop), "the roster as it is", "the line is not a like-for-like swap on today's roster", []); return false; }
      if (x.from > dEnd) { fail(id, "draft", x.pre === "d-claim-" ? "claim" : "sign-now", nm(l.add) + " for " + nm(l.drop), "the roster as it is", "the line lands after the re-draft", []); return false; }
      return true;
    });
    if (valid.length) {
      const g1 = Math.min.apply(null, valid.map((x) => x.from)), sides = {}, trials = valid.map((x) => roster.filter((p) => p.id !== x.l.drop).concat([P[x.l.add]]));
      const side = (sq, g) => { const b = E.bestXI(sq, g); return b ? { xi: b.xi, bench: b.bench, benchGk: b.benchGk } : null; };
      let bad = null;
      for (let g = g1; g <= dEnd; g++) { sides[g] = { asis: side(roster, g) }; valid.forEach((x, i) => { if (g >= x.from) sides[g]["L" + i] = side(trials[i], g); }); Object.keys(sides[g]).forEach((k) => { if (!sides[g][k]) bad = "no legal eleven in GW" + g; }); }
      const famS = bad ? { why: bad } : runFamily(sides);
      valid.forEach((x, i) => {
        const gws = []; for (let g = x.from; g <= dEnd; g++) gws.push(g);
        const claim = x.pre === "d-claim-";
        entry(x.pre + x.l.add + "-" + x.l.drop, { game: "draft", kind: claim ? "claim" : "sign-now", a: nm(x.l.add) + " for " + nm(x.l.drop), b: "the roster as it is", ka: "L" + i, kb: "asis", approx: ["bestXI-sides"], shrink: "searched",
          limits: (claim ? ["Not conditioned on the claim landing: it compares the roster with the claim against the roster as it is, from GW" + x.from + "."] : [])
            .concat(["Each line is judged alone on today's roster, to the re-draft (GW" + dEnd + "); rosters are held as they are today."]) },
          famS, gws, (g, s) => sides[g][s === "a" ? "L" + i : "asis"], () => 0);
      });
    }
  }

  /* ───────── Classic: Bench Boost now (E-233, 4 Dec 2026) ─────────
     timing.bbNow against the plan of record, to the chip stop. Optional: no entry when the plan carries no such path. It
     is drawn last and in a family of its own, so the wildcard family's draws, and every figure already printed from them,
     are the same with or without it. No season entry: the season view solves no path for it. */
  const BBN = T.bbNow;
  if (isO(BBN) && Array.isArray(BBN.weeks)) {
    const id = "c-bb-now", a = "Bench Boost now", ss = {}; let bad = planWhy;
    if (bad) { /* the plan of record is not a set of legal sides: said once, as the wildcard entries say it */ }
    else if (BBN.weeks.map((w) => w.gw).join() !== gwsPlan.join()) bad = "timing.bbNow does not run over the plan's weeks";
    else BBN.weeks.forEach((w) => { const s = pathSide(w); if (!s) bad = bad || "timing.bbNow GW" + w.gw + " is not a legal side"; else ss[w.gw] = s; });
    if (bad) fail(id, "classic", "chip-timing", a, planLabel, bad, gwsPlan);
    else {
      const two = {}; gwsPlan.forEach((g) => { two[g] = { bbNow: ss[g].side, plan: planSides[g].side }; });
      // the bench this path would boost, as flagged today (the expected points already carry any flag)
      const w0b = BBN.weeks[0], benchIds = (Array.isArray(w0b.bench) ? w0b.bench : []).concat(known(w0b.gk2) ? [w0b.gk2] : []).filter(known);
      const flagged = benchIds.filter((i) => P[i].st !== "a" || (fin(P[i].cop) && P[i].cop < 100)).map(nm), stop = gwsPlan[gwsPlan.length - 1];
      entry(id, { game: "classic", kind: "chip-timing", a, b: planLabel, ka: "bbNow", kb: "plan", shrink: "searched",
        limits: ["Both paths are scored as fixed line-ups with no re-optimisation as news arrives. " +
            (flagged.length ? "The bench this path would boost carries a flag today (" + flagged.join(", ") + "), which its expected points already count. " : "The bench this path would boost carries no flag today. ") +
            "A bench held for a later week can lose a player to injury or a ban before then; that risk is not priced, so this leans towards waiting.",
          "Compared to GW" + stop + " only. What each path hands into GW" + (stop + 1) + " (the fifteen, the bank, the free transfers) is not priced, and this choice has no figure for the rest of the season."] },
        runFamily(two), gwsPlan, (g, s) => (s === "a" ? ss[g].side : planSides[g].side), (g, s) => (s === "a" ? ss[g].sure : planSides[g].sure));
    }
  }

  /* ───────── Classic: every cup and head-to-head match (E-259, 19 Dec 2026) ─────────
     The manager: "Make sure that winning every weekly fpl cup and H2H game as well to maximise points scoring". Each match
     PRE.matchups.classic lists with an entry id: his side is the plan of record's side that week (pathSide: the C1 armband,
     the first week's Solio Analytics tie-break, the week's chip, every hit a sure -4, as the cup and the leagues score a week
     net of hits); the opponent's is the best eleven of the fifteen they are held on, by expected points, with the armband on
     its highest expected points (E.bestXI), no chip and no hit. Drawn last, one family per match, so every entry above
     draws exactly as before. The given class: neither side was chosen against the other. */
  const MU = preOk && isO(PRE.matchups) && isO(PRE.matchups.classic) ? PRE.matchups.classic : null;
  if (MU && MU.ok === true && Array.isArray(MU.weeks)) {
    const myName = typeof MU.team === "string" && MU.team ? MU.team : "your team";
    MU.weeks.forEach((wk) => (isO(wk) && Array.isArray(wk.matches) ? wk.matches : []).forEach((m) => {
      if (!isO(m) || typeof m.entry !== "string" || !/^c-(h2h|cup)-\d+-\d+$/.test(m.entry) || !fin(wk.gw)) return;
      const g = wk.gw, kind = m.kind === "cup" ? "cup" : "h2h", b = isO(m.opp) && typeof m.opp.team === "string" && m.opp.team ? m.opp.team : "the opponent";
      if (planWhy) return fail(m.entry, "classic", kind, myName, b, planWhy, [g]);
      const mineS = planSides[g];
      if (!mineS) return fail(m.entry, "classic", kind, myName, b, "the plan of record has no GW" + g + " side", [g]);
      const ids = isO(m.held) && Array.isArray(m.held.fifteen) ? m.held.fifteen : [], squad = ids.filter(known).map((i) => P[i]);
      const bx = squad.length >= 11 ? E.bestXI(squad, g) : null;
      if (!bx || bx.xi.length !== 11) return fail(m.entry, "classic", kind, myName, b, "no legal eleven in the fifteen they are held on", [g]);
      const theirs = { xi: bx.xi, bench: bx.bench, benchGk: bx.benchGk, captain: bx.cap, vice: bx.vice, tc: false };
      const famC = runFamily({ [g]: { a: mineS.side, b: theirs } });
      let drawShare = null;
      if (!famC.why) { const A = famC.S[g].a, B = famC.S[g].b; let t = 0; for (let i = 0; i < A.length; i++) if (A[i] + mineS.sure === B[i]) t++; drawShare = t / A.length; }
      const ev = isO(m.held) && fin(m.held.event) ? m.held.event : null, unknown = isO(m.held) && fin(m.held.unknown) ? m.held.unknown : 0;
      const chips = Array.isArray(m.chipsLeft) ? m.chipsLeft : null, CHIP_WORD = { wildcard: "a wildcard", freehit: "a free hit", bboost: "a bench boost", "3xc": "a triple captain" };
      const listOf = (a) => (a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
      // a head-to-head league's knockout round (its round named) has no draw and no league points, as a cup tie has none
      const ko = kind === "cup" || (typeof m.round === "string" && m.round.length > 0);
      const lim = ["Your side is the plan of record's GW" + g + " side" + (mineS.sure ? ", its " + (-mineS.sure / 4) + " hit" + (mineS.sure === -4 ? "" : "s") + " taken off as the " + (kind === "cup" ? "cup" : "league") + " scores the week" : "") + ".",
        "Their side is the best eleven on expected points of the fifteen they " + (m.held && m.held.reverted ? "go back to after their free hit (GW" + ev + "'s)" : "last published" + (ev ? " (GW" + ev + ")" : "")) +
          ", with the armband on its highest expected points; they will pick their own eleven, and any transfers they make before the deadline are not seen.",
        chips === null ? "Their chips were not read; none is played for them here." : chips.length ? "They still hold " + listOf(chips.map((c) => CHIP_WORD[c] || c)) + " in this set; none is played for them here, and a bench boost or a triple captain would lift their total." : "They hold no chip in this set.",
        "Their transfer hits are not counted."]
        .concat(unknown ? [unknown + " of their fifteen " + (unknown === 1 ? "is" : "are") + " not in the engine block and score nothing."] : [])
        .concat([kind === "cup" ? "A level score counts as half a win (it happens in " + (drawShare === null ? "a share of" : shareOf(drawShare)) + " the simulations): the cup settles it on goals scored that week, then fewest conceded, then a coin toss."
          : ko ? "A level score counts as half a win (it happens in " + (drawShare === null ? "a share of" : shareOf(drawShare)) + " the simulations): a knockout round has no draw, and the league settles a level score by its own tie-break."
          : "A drawn match counts as half a win (it happens in " + (drawShare === null ? "a share of" : shareOf(drawShare)) + " the simulations); the league gives three points for a win and one for a draw."]);
      entry(m.entry, { game: "classic", kind, a: myName, b, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given", alt: givenAlt,
        basis: Object.assign({ match: { league: isO(m.league) && fin(m.league.id) ? m.league.id : null, opp: isO(m.opp) && fin(m.opp.entry) ? m.opp.entry : null, held: ev, reverted: !!(m.held && m.held.reverted), knockout: ko } },
          matchBasis(g, mineS.side, theirs, mineS.sure, 0), { draws: drawShare === null ? null : r6(drawShare) }), limits: lim },
        famC, [g], (gg, s) => (s === "a" ? mineS.side : theirs), (gg, s) => (s === "a" ? mineS.sure : 0));
    }));
  }
  return finish();
}

/* The limit an entry carries when one of its weeks is further ahead than the longest horizon measured: the slope is held at
   the floor of the entry's own class and the standard error at that class's last measured horizon (1 Dec 2026: a
   head-to-head, the given class, printed the searched class's floor, and no check read the sentence). Null when every
   week is inside the horizon. */
function horizonLimit(C, K, SK, next, hs) {
  if (!C || !K || !SK || !Array.isArray(hs) || !hs.some((h) => h > K.maxH)) return null;
  return "GW" + (next + K.maxH + 1) + " onward is further ahead than anything measured; the slope is held at its floor (" + SK.betaFloor + ") and its standard error at the last horizon measured (" + C.seAt(SK, K.maxH, K.maxH) + ").";
}
module.exports = { build, c1Arm, LIMITS, N_DRAWS, STOP_AT, horizonLimit, shareOf };

if (require.main === module) {
  const args = process.argv.slice(2), at = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  if (args.includes("--write")) { console.error("certainty.cjs writes no tracked file: pipeline/precompute.cjs folds build() into data/pre.json. Use --out <file>."); process.exit(2); }
  const R = build();
  if (Object.keys(R.entries).some((id) => R.entries[id].ok === false && R.entries[id].why === "time")) {
    console.error("certainty.cjs ran past its hard limit of " + STOP_AT / 1000 + " s (" + R.ms + " ms): nothing it drew is printed or written. Run it again on a quieter machine."); process.exit(3); }
  const o = at("--out"); if (o) fs.writeFileSync(o, JSON.stringify(R, null, 1) + "\n");
  if (args.includes("--print") || !o) {
    const C = require(path.join(__dirname, "..", "src", "mc_certainty.js"));
    console.log("certainty · hash " + R.hash + " · " + Object.keys(R.entries).length + " entries · " + R.ms + " ms · n " + R.n + " · seed " + R.seed);
    Object.keys(R.entries).forEach((id) => { const e = R.entries[id];
      console.log("  " + id + " [" + e.game + "] " + (e.ok ? "p " + e.p.toFixed(3) + " (raw " + e.pRaw.toFixed(3) + ", " + e.word + ") mean " + e.mean + " · 80% " + e.p10 + " to " + e.p90 + " · mcSe " + e.mcSe + " · " + C.fmtLine(e) : "not computed: " + e.why)); });
  }
}
