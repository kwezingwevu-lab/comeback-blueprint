#!/usr/bin/env node
/* pipeline/certainty_cal.cjs — rebuilds data/certainty_cal.json, the constants src/mc_certainty.js adds to the engine's
   draws, from the engine's own record. Offline: it reads git history, so pipeline/certainty.cjs (which runs in
   precompute) never calls it. Run it once a gameweek after the results are in.

   THE BACKTEST. For each origin (the last commit before a deadline, ORIGINS below) the engine and data/mc_data.json are
   read as they stood at that commit (git show) and every player rated at least poolMin expected points is simulated as a
   one-man side, in one E.simulate call per target week (shared draws), for every target week from the origin to the last
   finished one. Actual points come from data/live.json (gw[g].elements[id][2], minutes [0]). Each player-week gives the
   rating (ep), the simulated mean and variance, and the actual score.

   WHAT IT FITS (all on the same weeks; the jackknife drops one target week at a time for the standard errors):
     beta_h    the slope of actual on rating within each origin and week, pooled per horizon h = target - origin, then a
               straight line in h (beta0 + betaSlope h), floored at its value at the longest horizon measured (maxH)
     e         the model error: actual - simulated mean - (beta_h - 1)(rating - the week's mean rating). The mean shift is
               applied separately (src/mc_certainty.js), so it is taken out of the error first and never counted twice.
     tau2      mean e^2 minus the simulated variance: the spread the draws lack, at h = 0 and at h >= 1
     covPD     same player, two different weeks of one origin            = PP + TP
     covTD     team-mates, two different weeks of one origin             = TP
     covTS     team-mates, the same week, beyond the draws' own covariance = TP + TW
     W0, W1    tau2 minus PP + TP + TW, at h = 0 and h >= 1
     k         RMSE / simulated SD at h = 0 (stored for display; never applied on top of the components)
   SHRINK BY CLASS. beta above is the "searched" class (one option chosen by a search or on expected points); the
   "given" class (two sides nobody searched against each other, a Draft head-to-head) is the same within-position slope on
   the pool such sides come from, the top 14/44/44/22 by rating (fitGiven below), stored beside it in constants.shrink with
   the fit on two other pools (byPool) and an outside measurement on whole elevens kept for comparison, never used.
   THE CHECK. Pseudo-decisions, player A against player B on shared draws, A the higher rated: one week ahead (constants
   refitted without the week tested: out of sample) and three-week sums from one origin (in sample). Reliability by the
   favourite's stated chance, 80% range coverage (raw and calibrated), the Brier score against a coin, and calSd, the
   spread across origins of how often the calibrated 60%-and-over calls came in.

   THE RECORD. Origins are ISSUED (the last block committed before each deadline, GW6 on) or REBUILT (GW3 to GW5: the earliest
   issued block cut back with pipeline/backtest.js truncate, since nothing was issued before GW6). Both fits are made, issued
   origins only and all of them, and the one the rule in adopt() picks is the file's constants (see "THE TWO FITS" below);
   the other is stored beside it, as `fits`, with `adoption` saying which and why.

     node pipeline/certainty_cal.cjs --print           fit and print, write nothing
     node pipeline/certainty_cal.cjs --out <file>      write the JSON to a file you name
     node pipeline/certainty_cal.cjs --write           write data/certainty_cal.json (the frozen constants)
   build(opts) returns the object; opts.root is the fpl directory. Deterministic: fixed seeds, no clock in the output. */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), Module = require("module");
const STORE = require("./origin_store.cjs");

/* ISSUED origins: for each deadline, the last commit that touched data/mc_data.json before it, the block the app published
   for that deadline (qa/certainty.cjs derives the same commit from git and the deadline times, nothing here is trusted).
   GW8 is d790a04 (23 Oct 06:29Z, data of 05:38:54Z, the block the plan and the app were built on). The file once named
   1df02de there, a later commit of the same day (15:13Z; its own message says "not pushed", E-187). Both hold the same
   mc_data.json (blob 00714e4) and the same src/mc_engine.js (blob c46e628), because nothing was pulled again after 05:38Z
   (E-187, E-188): the later commits re-solved the plan on the same block. Every row is therefore identical under either
   name; d790a04 is kept because it is the last commit to touch the block before the deadline, which is the rule. */
const TYPED_ORIGINS = { 6: "61bc0fd", 7: "aa7be27", 8: "d790a04", 9: "4cef5b7", 10: "0cf58b5", 11: "20351fc", 12: "5a9ea6c", 13: "d73d131" };
/* E-234 (4 Dec 2026, "the calibration record only grows with each deadline"): every finished deadline after the last typed
   one joins the record by itself, found the way the typed ones were (the last commit touching data/mc_data.json before the
   deadline, kept only when that block is for the gameweek), so the chain's refit stage (pipeline/fullchain.sh CERTAINTY_CAL)
   grows the record each week with no hand edit. The typed list stays the reviewed record and is never overridden.
   A finished deadline that has no such block (no block committed before it, or the last one is for another gameweek) is
   not an origin: it is said on stderr with its reason, never invented, and qa/certainty.cjs's cover check then goes red.
   With no usable git history (a shallow clone, or no git), the later origins the committed record already holds
   (data/certainty_cal.json, its issued commits after the typed list) are taken back from the file and that is said, so
   the record and the script agree on a checkout without history; the record's own git checks run where history is.
   opts (for tests): last (the last typed gameweek), quiet. Total: any failure gives {} or the file's origins. */
function laterOrigins(root, opts) {
  const o = opts || {}, say = (m) => { if (!o.quiet) process.stderr.write("certainty_cal: " + m + "\n"); };
  const last = Number.isFinite(o.last) ? o.last : Math.max.apply(null, Object.keys(TYPED_ORIGINS).map(Number));
  const fromFile = (why) => {
    try {
      const F = JSON.parse(fs.readFileSync(path.join(root, "data", "certainty_cal.json"), "utf8")), out = {};
      Object.keys(F.commits || {}).map(Number).filter((g) => g > last).forEach((g) => { out[g] = F.commits[g]; });
      say(why + ": the later origins are taken from the committed record (" + (Object.keys(out).map((g) => "GW" + g).join(", ") || "none") + ")");
      return out;
    } catch (err) { say(why + ", and the committed record could not be read: no later origin"); return {}; }
  };
  const opt = { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }, git = (args) => cp.execFileSync("git", ["-C", root].concat(args), opt).toString().trim();
  let LIVE, pre;
  try { if (git(["rev-parse", "--is-shallow-repository"]) === "true") return fromFile("a shallow clone"); pre = git(["rev-parse", "--show-prefix"]); }
  catch (err) { return fromFile("no git history"); }
  try { LIVE = JSON.parse(fs.readFileSync(path.join(root, "data", "live.json"), "utf8")); } catch (err) { say("data/live.json could not be read: no later origin"); return {}; }
  const out = {};
  (Array.isArray(LIVE.events) ? LIVE.events : []).filter((e) => e && e.finished === true && e.id > last && typeof e.deadline_time === "string").sort((x, y) => x.id - y.id).forEach((e) => {
    let c = "";
    try { c = git(["log", "--full-history", "-1", "--before=" + e.deadline_time, "--format=%h", "HEAD", "--", "data/mc_data.json"]); } catch (err) { c = ""; }
    if (!c) {
      const snap = STORE.originForDeadline(root, e.id, e.deadline_time);
      if (snap && snap.source === "archive") { say("GW" + e.id + ": git ancestry has no pre-deadline block; origin taken from the committed snapshot (" + snap.commit + ")"); out[e.id] = snap.commit; return; }
      say("GW" + e.id + ": no engine block was committed before its deadline, so it is not an origin"); return;
    }
    let M = null; try { M = JSON.parse(STORE.readAtText(root, c, "data/mc_data.json")); } catch (err) { M = null; }
    if (!(M && M.gw)) { say("GW" + e.id + ": the block at " + c + " could not be read, so it is not an origin"); return; }
    if (M.gw.next !== e.id) {
      const snap = STORE.originForDeadline(root, e.id, e.deadline_time);
      if (snap && snap.source === "archive") { say("GW" + e.id + ": git ancestry's last block is for GW" + M.gw.next + "; origin taken from the committed snapshot (" + snap.commit + ")"); out[e.id] = snap.commit; return; }
      say("GW" + e.id + ": the last block before its deadline (" + c + ") is for GW" + M.gw.next + ", so it is not an origin"); return;
    }
    out[e.id] = c;
  });
  return out;
}
const ORIGINS = Object.assign({}, TYPED_ORIGINS, laterOrigins(path.join(__dirname, "..")));
/* REBUILT origins: no engine block is in git before the GW6 deadline (the first commit holding both data/mc_data.json and
   src/mc_engine.js is ade4ca4, 27 Sep, for GW6), so GW3, GW4 and GW5 are made as the engine would have made them: the
   earliest issued block (GW6's commit) cut back with pipeline/backtest.js truncate(DATA, k), no later matches, no injury
   flags, no odds, on that commit's engine, with the live price exponents and no position corrections (the way
   pipeline/calibration.cjs rebuilds every week). Labelled "rebuilt" wherever they appear. GW1 and GW2 cannot be rebuilt: GW3 is
   the first week with two earlier weeks to rate players from (pipeline/calibrate.js starts at GW3 for the same reason). */
const REBUILT = [3, 4, 5], REBUILT_SOURCE = ORIGINS[6];
/* The figures of the first fit of this backtest (30 Nov 2026, before this script existed), kept beside every refit so a
   drift is seen; the refit's own figures are the ones used. */
const FIRST_FIT = { beta0: 0.767, betaSlope: -0.073, betaFloor: 0.33, seBeta0: 0.26, seBetaSlope: 0.022, TP: 0.36, TW: 0.53, PP: 1.35, W0: 0.49, W1: 0.76, k: 1.174, kSe: 0.026, rmse: 3.2, calSd: 0.09, maxTested: 0.77,
  coverage80: { w1: 0.79, w3: 0.82, raw1: 0.76, raw3: 0.68 }, brierW3: { cal: 0.233, raw: 0.2397, coin: 0.2386 } };
/* THE ANCHORS OF THE DRIFT ALARM. qa/certainty.cjs holds every refit to within 1.5 of its own standard errors of the anchor
   in force, on each of the eight constants that carry one (ANCHOR_KEYS). The anchor in force is the latest dated entry of
   this list. An alarm that rings is answered by a dated decision in the ledger (ERRORS.md): the refit is rejected, or it
   is accepted and typed here as the next anchor. The measure is never widened to quieten it, an anchor is never edited,
   and an earlier anchor never leaves the list: it is the history the alarm is read against. Every entry is a fit this
   record produced, with the jackknife standard errors the file of that day held (qa/certainty.cjs reads both back from
   git); `origins` is how many deadlines it rests on.
     2026-11-30  the first fit, seven issued deadlines, GW6 to GW12: FIRST_FIT's figures (typed before this script
                 existed), with the script's own standard errors on that record as first committed.
     2026-12-11  the refit on twelve deadlines, GW3 to GW14 (nine issued, three rebuilt; the record to the GW14 deadline
                 of 5 Dec 2026), accepted on the day the alarm rang on PP: 1.055 against 1.35, 1.54 of the refit's own
                 standard errors. The refit holds the first fit's seven deadlines, so the two are not independent: on the
                 error of the difference between nested fits the move is about 3.4, a real one. The persistent player part
                 fell and the week-only part rose by about as much (W0 0.49 to 0.961); the total one-week model variance,
                 TP + TW + PP + W0, is 2.73 against 2.671, and the 80% ranges held 79.2% one week ahead and 79.9% over
                 three. The alarm now reads zero and rings on the next move of 1.5 standard errors from here. */
const ANCHOR_KEYS = ["beta0", "betaSlope", "TP", "TW", "PP", "W0", "W1", "k"];
const ANCHORS = [
  { date: "2026-11-30", window: "GW6–12", origins: 7, originsIssued: 7, originsRebuilt: 0, recordAsOf: "2026-11-30",
    why: "The first fit of this backtest: the figures every later refit was first kept beside.",
    fit: ANCHOR_KEYS.reduce((o, k) => { o[k] = FIRST_FIT[k]; return o; }, {}),
    se: { beta0: 0.2403, betaSlope: 0.0541, TP: 0.3787, TW: 0.1986, PP: 0.2104, W0: 0.4752, W1: 0.644, k: 0.0254 } },
  { date: "2026-12-11", window: "GW3–14", origins: 12, originsIssued: 9, originsRebuilt: 3, recordAsOf: "2026-12-05",
    why: "The alarm rang on PP (1.055 against 1.35: 1.54 of the refit's own standard errors, about 3.4 on the error of the difference between nested fits). The refit was accepted and the alarm re-anchored on it: the adoption rule's own fit on the longer record, the total one-week model variance steady (2.73 to 2.671, the persistent player part down and the week-only part up), the 80% ranges holding as before.",
    fit: { beta0: 0.711, betaSlope: -0.056, TP: 0.22, TW: 0.435, PP: 1.055, W0: 0.961, W1: 0.888, k: 1.165 },
    se: { beta0: 0.1236, betaSlope: 0.0297, TP: 0.2091, TW: 0.2074, PP: 0.1917, W0: 0.4799, W1: 0.4389, k: 0.0281 } }
];
/* The anchor in force: the latest dated one (a date is YYYY-MM-DD, so the text order is the date order). */
function anchorInForce(list) { const L = Array.isArray(list) ? list.filter((a) => a && typeof a.date === "string") : []; return L.reduce((m, a) => (m === null || a.date > m.date ? a : m), null); }
/* How far a fit's constants sit from an anchor, per constant: the move, and its size on the fit's own standard error (the
   alarm's measure), on the two pooled as if independent, and on the error of the difference between nested fits (defined
   only where the anchor's standard error is the larger). For the stage's own line and for anyone reading the file. */
function driftFrom(anchor, constants, se) {
  return ANCHOR_KEYS.map((k) => { const d = constants[k] - anchor.fit[k], own = se[k], a = anchor.se[k], n2 = a * a - own * own;
    return { k, d, own: d / own, pooled: d / Math.sqrt(own * own + a * a), nested: n2 > 0 ? d / Math.sqrt(n2) : null }; });
}
const ALARM_SE = 1.5;
const DRAWS = 4000, KEEP = 2000, SEED = 20261130, POOL_MIN = 2.5, MAX_H = 6;
/* The given class is fitted on the top 14 keepers, 44 defenders, 44 midfielders and 22 forwards by rating each week (124,
   about the 120 players eight Draft rosters of fifteen hold), the pool the sides of a Draft head-to-head come from; the
   same fit on every player rated POOL_MIN+ and on 3.0+ is stored beside it (byPool), since the slope turns on the pool. */
const TOP_POOL = { 1: 14, 2: 44, 3: 44, 4: 22 };
const GIVEN_POOLS = { top: "the top 14/44/44/22 by rating (keepers, defenders, midfielders, forwards) each week", rated25: "every player rated " + POOL_MIN + "+", rated30: "every player rated 3.0+" };
const r3 = (x) => Math.round(x * 1000) / 1000, r4 = (x) => Math.round(x * 10000) / 10000;

function gitShow(root, commit, rel) {
  return STORE.readAtText(root, commit, rel);
}
function loadEngine(src, tag) { const m = new Module("mce_" + tag); m.paths = []; m._compile(src, "/virtual/mc_engine_" + tag + ".js"); return m.exports; }

function backtest(root, opts) {
  const C = require(path.join(root, "src", "mc_certainty.js"));
  const LIVE = JSON.parse(fs.readFileSync(path.join(root, "data", "live.json"), "utf8"));
  const finished = new Set((LIVE.events || []).filter((e) => e.finished).map((e) => e.id));
  const act = (id, g) => { const r = LIVE.gw && LIVE.gw[g] && LIVE.gw[g].elements && LIVE.gw[g].elements[id]; return r ? { y: r[2], min: r[0] } : { y: 0, min: 0 }; };
  const issued = Object.keys(ORIGINS).map(Number).sort((a, b) => a - b);
  const origins = REBUILT.concat(issued), kind = {}; REBUILT.forEach((g) => { kind[g] = "rebuilt"; }); issued.forEach((g) => { kind[g] = "issued"; });
  const lastG = Math.max.apply(null, issued.filter((g) => finished.has(g)));
  const BT = require(path.join(root, "pipeline", "backtest.js"));
  const recs = [], tw = [], cells = [], draws = {}, asOf = {};
  origins.forEach((o) => {
    let M, E;
    if (kind[o] === "issued") {
      M = JSON.parse(gitShow(root, ORIGINS[o], "data/mc_data.json"));
      if (!M.gw || M.gw.next !== o) throw new Error("origin GW" + o + " (" + ORIGINS[o] + ") holds data for GW" + (M.gw && M.gw.next));
      asOf[o] = M.asOf || null;
      E = loadEngine(gitShow(root, ORIGINS[o], "src/mc_engine.js"), ORIGINS[o]).create(M);
    } else {
      // rebuilt: the earliest issued block, cut back to what was known before GW o's deadline, on that commit's own engine
      const full = JSON.parse(gitShow(root, REBUILT_SOURCE, "data/mc_data.json")), Eng = loadEngine(gitShow(root, REBUILT_SOURCE, "src/mc_engine.js"), REBUILT_SOURCE + "_r" + o);
      if (!full.gw || o >= full.gw.next) throw new Error("rebuilt origin GW" + o + " is not before the first issued block (GW" + (full.gw && full.gw.next) + ")");
      const live = Eng.create(full, { noCalib: true }), fixedK = { ka: live.calib.ka, kd: live.calib.kd };
      M = BT.truncate(full, o); asOf[o] = null;
      E = Eng.create(M, { fixedK, noCalib: true });
    }
    // horizons past MAX_H are never fitted, so they are not simulated
    for (let g = o; g <= Math.min(lastG, o + MAX_H); g++) {
      if (!finished.has(g)) continue;
      const pool = M.players.map((p) => E.P[p.id]).filter((p) => p && E.fx(p.t, g).length && E.ep(p, g) >= POOL_MIN).sort((a, b) => a.id - b.id);
      if (pool.length < 2) continue;
      const S = E.simulate(g, pool.map((p) => ({ xi: [p] })), DRAWS, (SEED + 100 * o + g) >>> 0);
      const ci = cells.length, idx = [];
      pool.forEach((p, k) => {
        const a = S[k]; let m = 0; for (let i = 0; i < DRAWS; i++) m += a[i]; m /= DRAWS; let v = 0; for (let i = 0; i < DRAWS; i++) v += (a[i] - m) * (a[i] - m); v /= DRAWS;
        const A = act(p.id, g); idx.push(recs.length);
        recs.push({ o, g, h: g - o, id: p.id, t: p.t, pos: p.p, ep: E.ep(p, g), m, v, y: A.y, min: A.min, cell: ci, nf: E.fx(p.t, g).length });
      });
      // team-mates in the same week: the draws' own covariance, to take out of the error products
      const byT = {}; pool.forEach((p, k) => { (byT[p.t] = byT[p.t] || []).push(k); });
      Object.keys(byT).forEach((t) => { const ks = byT[t]; for (let x = 0; x < ks.length; x++) for (let z = x + 1; z < ks.length; z++) {
        const A = S[ks[x]], B = S[ks[z]], ra = recs[idx[ks[x]]], rb = recs[idx[ks[z]]]; let c = 0; for (let i = 0; i < DRAWS; i++) c += (A[i] - ra.m) * (B[i] - rb.m);
        tw.push({ i: idx[ks[x]], j: idx[ks[z]], sc: c / DRAWS, g }); } });
      if (g - o <= 2) draws[ci] = pool.map((p, k) => Float32Array.from(S[k].subarray(0, KEEP)));
      // the given class's pool: the top TOP_POOL by rating per position among every player with a fixture that week (about the
      // players eight Draft rosters of fifteen hold); members rated under POOL_MIN are not in recs and are simulated apart below
      const inPool = {}; pool.forEach((p, k) => { inPool[p.id] = idx[k]; });
      const top = [], extra = [];
      [1, 2, 3, 4].forEach((pos) => { M.players.map((q) => E.P[q.id]).filter((p) => p && p.p === pos && E.fx(p.t, g).length).sort((a, b) => E.ep(b, g) - E.ep(a, g) || a.id - b.id).slice(0, TOP_POOL[pos])
        .forEach((p) => { if (p.id in inPool) top.push(recs[inPool[p.id]]); else { const A = act(p.id, g), r = { o, g, h: g - o, id: p.id, t: p.t, pos: p.p, ep: E.ep(p, g), m: null, y: A.y, min: A.min }; top.push(r); extra.push([p, r]); } }); });
      cells.push({ o, g, h: g - o, idx, top, extra });
    }
    // the top pool's members under POOL_MIN, simulated after the origin's own calls (their own seed) so recs keep their draws
    cells.filter((c) => c.o === o).forEach((c) => {
      if (c.extra.length) { const S2 = E.simulate(c.g, c.extra.map(([p]) => ({ xi: [p] })), DRAWS, (SEED + 100 * o + c.g + 50000) >>> 0);
        c.extra.forEach(([, r], k) => { const a = S2[k]; let m = 0; for (let i = 0; i < DRAWS; i++) m += a[i]; r.m = m / DRAWS; }); }
      c.extra = c.extra.length;
    });
  });
  return { recs, tw, cells, draws, asOf, lastG, C, kind, origins };
}

/* The same record restricted to the origins keep(o) is true for: records, cells, pair lists and draws re-indexed so fit(),
   the checks and the given-class pairs run on it exactly as on the whole. Records are copied (their cell index moves). */
function subsetB(B, keep) {
  const cells = [], draws = {}, recs = [], map = new Map();
  B.cells.forEach((c, ci) => { if (!keep(c.o)) return; const nc = cells.length;
    const idx = c.idx.map((i) => { map.set(i, recs.length); recs.push(Object.assign({}, B.recs[i], { cell: nc })); return recs.length - 1; });
    if (B.draws[ci]) draws[nc] = B.draws[ci]; cells.push(Object.assign({}, c, { idx })); });
  const tw = B.tw.filter((q) => map.has(q.i)).map((q) => Object.assign({}, q, { i: map.get(q.i), j: map.get(q.j) }));
  const asOf = {}; Object.keys(B.asOf).forEach((o) => { if (keep(Number(o))) asOf[o] = B.asOf[o]; });
  return Object.assign({}, B, { recs, cells, draws, tw, asOf, origins: B.origins.filter(keep), _given: undefined });
}

/* The fit on every record whose target week is not `excl`. */
function fit(B, excl) {
  const { recs, tw, cells } = B, keep = (r) => r.g !== excl;
  const H = MAX_H + 1, sxy = new Array(H).fill(0), sxx = new Array(H).fill(0), cellMean = {};
  cells.forEach((c, ci) => { const rs = c.idx.map((i) => recs[i]); let m = 0; rs.forEach((r) => { m += r.ep; }); cellMean[ci] = m / rs.length; });
  cells.forEach((c, ci) => { if (c.g === excl || c.h > MAX_H) return; const rs = c.idx.map((i) => recs[i]); let my = 0; rs.forEach((r) => { my += r.y; }); my /= rs.length;
    rs.forEach((r) => { const dx = r.ep - cellMean[ci]; sxy[c.h] += dx * (r.y - my); sxx[c.h] += dx * dx; }); });
  const bh = sxx.map((x, h) => (x > 0 ? sxy[h] / x : null));
  // a straight line in h, weighted by each horizon's information
  let W = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0; bh.forEach((b, h) => { if (b === null) return; const w = sxx[h]; W += w; Sx += w * h; Sy += w * b; Sxx += w * h * h; Sxy += w * h * b; });
  const slope = (W * Sxy - Sx * Sy) / (W * Sxx - Sx * Sx), b0 = (Sy - slope * Sx) / W, floor = b0 + slope * MAX_H;
  const beta = (h) => Math.max(floor, b0 + slope * h);
  const e = recs.map((r) => r.y - r.m - (beta(r.h) - 1) * (r.ep - cellMean[r.cell]));
  const acc = () => ({ s: 0, n: 0 }), add = (a, x) => { a.s += x; a.n++; }, mean = (a) => (a.n ? a.s / a.n : 0);
  const m0 = acc(), v0 = acc(), m1 = acc(), v1 = acc(), raw0 = acc(), pd = acc(), td = acc(), ts = acc(), xs = acc();
  recs.forEach((r, i) => { if (!keep(r)) return; if (r.h === 0) { add(m0, e[i] * e[i]); add(v0, r.v); add(raw0, (r.y - r.m) * (r.y - r.m)); } else if (r.h <= MAX_H) { add(m1, e[i] * e[i]); add(v1, r.v); } });
  // pairs across different weeks of one origin
  const byO = {}; recs.forEach((r, i) => { if (keep(r) && r.h <= MAX_H) (byO[r.o] = byO[r.o] || []).push(i); });
  Object.keys(byO).forEach((o) => { const L = byO[o], byId = {}, byT = {};
    L.forEach((i) => { (byId[recs[i].id] = byId[recs[i].id] || []).push(i); (byT[recs[i].t] = byT[recs[i].t] || []).push(i); });
    Object.values(byId).forEach((ls) => { for (let x = 0; x < ls.length; x++) for (let z = x + 1; z < ls.length; z++) add(pd, e[ls[x]] * e[ls[z]]); });
    Object.values(byT).forEach((ls) => { for (let x = 0; x < ls.length; x++) for (let z = x + 1; z < ls.length; z++) { const a = recs[ls[x]], b = recs[ls[z]]; if (a.g !== b.g && a.id !== b.id) add(td, e[ls[x]] * e[ls[z]]); } }); });
  // team-mates in the same week, at h = 0 only: next week's draws, where the record is cleanest (3,379 pairs on GW6-12)
  tw.forEach((q) => { if (q.g !== excl && recs[q.i].h === 0) add(ts, e[q.i] * e[q.j] - q.sc); });
  cells.forEach((c) => { if (c.g === excl || c.h !== 0) return; const L = c.idx; for (let x = 0; x < L.length; x++) for (let z = x + 1; z < L.length; z++) if (recs[L[x]].t !== recs[L[z]].t) add(xs, e[L[x]] * e[L[z]]); });
  const tau0 = mean(m0) - mean(v0), tau1 = mean(m1) - mean(v1);
  const TP = Math.max(0, mean(td)), TW = Math.max(0, mean(ts) - TP), PP = Math.max(0, mean(pd) - TP);
  return { beta0: b0, betaSlope: slope, betaFloor: floor, betaH: bh, tau0, tau1, covPD: mean(pd), covTD: mean(td), covTS: mean(ts), covX: mean(xs), nPD: pd.n, nTD: td.n, nTS: ts.n, nX: xs.n,
    TP, TW, PP, W0: Math.max(0, tau0 - PP - TP - TW), W1: Math.max(0, tau1 - PP - TP - TW),
    rmse: Math.sqrt(mean(raw0)), sdSim: Math.sqrt(mean(v0)), k: Math.sqrt(mean(raw0)) / Math.sqrt(mean(v0)), n0: m0.n, n1: m1.n, cellMean };
}

/* The edge shrink for two GIVEN sides (nobody searched one against the other): the slope of the actual gap on the rated
   gap between two legal elevens, one a random eleven of the pool (formation drawn, at most three a club) and the other
   the same eleven with one to five like-for-like swaps drawn at random. No search is behind either side. The gap of a
   sum of like-for-like swaps is a sum of single-player gaps within a position, so this is the within-position
   single-player slope on that pool, weighted as the swaps fall: it is not a measurement on whole elevens, and its
   sample is the pool's player-weeks, not the pairs. No armband. Fitted per horizon and then as a straight line in h,
   weighted by each horizon's information, as the searched fit is; the jackknife drops one target week at a time. */
const GIVEN_PAIRS = 1500, GIVEN_SEED = 20261203;
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const FORMS = []; for (let d = 3; d <= 5; d++) for (let m = 2; m <= 5; m++) for (let f = 1; f <= 3; f++) if (d + m + f === 10) FORMS.push([d, m, f]);
function poolOf(B, c, key) {
  if (key === "top") return c.top;
  const all = c.idx.map((i) => B.recs[i]); return key === "rated30" ? all.filter((r) => r.ep >= 3) : all;
}
function givenPairs(B, key) {
  key = key || "top"; B._given = B._given || {}; if (B._given[key]) return B._given[key];
  const { cells } = B, out = [];
  cells.forEach((c) => {
    if (c.h > MAX_H) return;
    const rnd = mulberry((GIVEN_SEED + 1000 * c.o + c.g) >>> 0), byPos = {}, members = poolOf(B, c, key);
    members.forEach((r) => { (byPos[r.pos] = byPos[r.pos] || []).push(r); });
    let sxy = 0, sxx = 0, syS = 0, sxS = 0, n = 0;
    for (let q = 0; q < GIVEN_PAIRS; q++) {
      const f = FORMS[Math.floor(rnd() * FORMS.length)], need = { 1: 1, 2: f[0], 3: f[1], 4: f[2] }, clubs = {}, inA = new Set(), xi = []; let ok = true;
      for (const pos of [1, 2, 3, 4]) {
        const L = byPos[pos] || []; let got = 0;
        for (let t = 0; t < 60 && got < need[pos]; t++) { const r = L[Math.floor(rnd() * L.length)]; if (!r || inA.has(r.id) || (clubs[r.t] || 0) >= 3) continue; inA.add(r.id); clubs[r.t] = (clubs[r.t] || 0) + 1; xi.push(r); got++; }
        if (got < need[pos]) { ok = false; break; }
      }
      if (!ok) continue;
      const m = 1 + Math.floor(rnd() * 5), slots = []; while (slots.length < m) { const k = Math.floor(rnd() * 11); if (slots.indexOf(k) < 0) slots.push(k); }
      let dEp = 0, dY = 0, dS = 0, swapped = 0; const used = new Set(inA);
      slots.forEach((k) => { const a = xi[k], L = byPos[a.pos] || [];
        for (let t = 0; t < 60; t++) { const b = L[Math.floor(rnd() * L.length)]; if (!b || used.has(b.id) || (b.t !== a.t && (clubs[b.t] || 0) >= 3)) continue;
          used.add(b.id); if (b.t !== a.t) { clubs[b.t] = (clubs[b.t] || 0) + 1; clubs[a.t]--; } dEp += a.ep - b.ep; dY += a.y - b.y; dS += a.m - b.m; swapped++; break; } });
      if (!swapped) continue;
      sxy += dEp * dY; sxx += dEp * dEp; syS += dS * dY; sxS += dS * dS; n++;
    }
    out.push({ g: c.g, h: c.h, sxy, sxx, syS, sxS, n, members: members.length });
  });
  B._given[key] = out; return out;
}
function fitGiven(B, excl, key) {
  const P = givenPairs(B, key), H = MAX_H + 1, sxy = new Array(H).fill(0), sxx = new Array(H).fill(0), n = new Array(H).fill(0);
  P.forEach((c) => { if (c.g === excl) return; sxy[c.h] += c.sxy; sxx[c.h] += c.sxx; n[c.h] += c.n; });
  const bh = sxx.map((x, h) => (x > 0 ? sxy[h] / x : null));
  let W = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0; bh.forEach((b, h) => { if (b === null) return; const w = sxx[h]; W += w; Sx += w * h; Sy += w * b; Sxx += w * h * h; Sxy += w * h * b; });
  const slope = (W * Sxy - Sx * Sy) / (W * Sxx - Sx * Sx), b0 = (Sy - slope * Sx) / W;
  // the same pairs on the simulated gap's scale (the outside measurement's scale), at one week ahead, for the record only
  let yS = 0, xS = 0; P.forEach((c) => { if (c.g !== excl && c.h === 0) { yS += c.syS; xS += c.sxS; } });
  return { beta0: b0, betaSlope: slope, betaFloor: b0 + slope * MAX_H, betaH: bh, pairs: n.reduce((a, x) => a + x, 0), pairsH0: n[0], simScaleH0: xS > 0 ? yS / xS : null,
    playerWeeksH0: P.filter((c) => c.g !== excl && c.h === 0).reduce((a, c) => a + c.members, 0) };
}
/* The jackknife SE of a fitted line in h, then a straight line through those SEs (as the searched fit carries it). */
function lineSe(J) {
  const seLine = []; for (let h = 0; h <= MAX_H; h++) seLine.push(jackSe(J.map((f) => f.beta0 + f.betaSlope * h)));
  const hs = seLine.map((s, h) => [h, s]), mh = hs.reduce((t, x) => t + x[0], 0) / hs.length, ms = hs.reduce((t, x) => t + x[1], 0) / hs.length;
  const seSlope = hs.reduce((t, x) => t + (x[0] - mh) * (x[1] - ms), 0) / hs.reduce((t, x) => t + (x[0] - mh) * (x[0] - mh), 0);
  return { seLine, se0: ms - seSlope * mh, seSlope };
}
/* calib_result5 (30 Nov 2026, section 2): the same slope measured on its own walk-forward of legal-eleven pairs, kept
   beside this fit as an outside check, never used in its place. */
const GIVEN_OUTSIDE = { b: 0.89, ci95: [0.58, 1.18], se: 0.161, pairs: "about 79,600 legal-eleven pairs, GW3–12 rebuilt before each deadline (10 weeks)", asShipped: { b: 0.908, ci95: [0.531, 1.328], weeks: "GW6–12 as committed" },
  source: "decision-level calibration analysis of 30 Nov 2026 (calib_result5, section 2); an outside measurement, not rebuilt by this script" };

function jackSe(vals) { const n = vals.length, m = vals.reduce((s, x) => s + x, 0) / n; return Math.sqrt((n - 1) / n * vals.reduce((s, x) => s + (x - m) * (x - m), 0)); }

/* Pseudo-decisions: A (higher rated) against B on shared draws. */
function pseudo(B, F, Fby, C) {
  const { recs, cells, draws } = B, out = { w1: [], w3: [] };
  // the check names the searched class, so its standard error is the jackknife line the decisions use (seLine), not the
  // straight line through it, which runs under it one week ahead
  const consts = (f) => ({ beta0: f.beta0, betaSlope: f.betaSlope, betaFloor: f.betaFloor, seBeta0: f.seBeta0, seBetaSlope: f.seBetaSlope, TP: f.TP, TW: f.TW, PP: f.PP, W0: f.W0, W1: f.W1, restBeta: 0, restSeBeta: 0, maxH: MAX_H,
    shrink: { searched: { beta0: f.beta0, betaSlope: f.betaSlope, betaFloor: f.betaFloor, seBeta0: f.seBeta0, seBetaSlope: f.seBetaSlope, seLine: f.seLine } } });
  const one = (D, wk, cal, yA, yB) => {
    // the same arithmetic as mc_certainty.compare, without its quantiles (a pair needs only p and where the outcome fell)
    const me = C.modelError(wk, cal, "searched"); if (!me.ok) return null;
    const y = yA - yB, o = y > 0 ? 1 : y < 0 ? 0 : 0.5, sig = Math.sqrt(me.V), off = me.shift, n = D.length;
    // p, and the PIT of the outcome: calibrated (normal mixture), raw (closed interval on the draws)
    let p = 0, pRaw = 0, F = 0, lo = 0, eq = 0;
    for (let i = 0; i < n; i++) { const d = D[i]; p += C.phi((d + off) / sig); pRaw += d > 0 ? 1 : d < 0 ? 0 : 0.5; F += C.phi((y - d - off) / sig); if (d < y) lo++; else if (d === y) eq++; }
    p /= n; pRaw /= n; F /= n; const Flo = lo / n, Fhi = (lo + eq) / n;
    return { p, pRaw, o, cov: F >= 0.1 && F <= 0.9 ? 1 : 0, covRaw: Flo <= 0.9 && Fhi >= 0.1 ? 1 : 0 };
  };
  const wk = (f, rs, h) => { const w = {}, ep = {}, nf = {}, team = {}; rs.forEach((r, k) => { const s = k === 0 ? 1 : -1; w[r.id] = s; ep[r.id] = r.ep; nf[r.id] = r.nf; team[r.id] = r.t; }); return { h, w, ep, nf, team, mbar: f.cellMean[rs[0].cell] }; };
  cells.forEach((c, ci) => {
    if (c.h !== 0 || !draws[ci]) return;
    const f = Fby[c.g], cal = consts(f), L = c.idx.map((i) => recs[i]);
    for (let x = 0; x < L.length; x++) for (let z = x + 1; z < L.length; z++) {
      let A = L[x], Bb = L[z], ka = x, kb = z; if (Bb.ep > A.ep) { [A, Bb] = [Bb, A]; [ka, kb] = [kb, ka]; }
      const da = draws[ci][ka], db = draws[ci][kb], D = new Float64Array(KEEP); for (let i = 0; i < KEEP; i++) D[i] = da[i] - db[i];
      const q = one(D, [wk(f, [A, Bb], 0)], cal, A.y, Bb.y); if (q) { q.o0 = c.o; out.w1.push(q); }
    }
  });
  // three-week sums from one origin, in sample
  const cal = consts(F), origins = Array.from(new Set(cells.map((c) => c.o)));
  origins.forEach((o) => {
    const cs = [0, 1, 2].map((h) => cells.findIndex((c) => c.o === o && c.h === h)); if (cs.some((ci) => ci < 0 || !draws[ci])) return;
    const pos = cs.map((ci) => { const m = {}; cells[ci].idx.forEach((i, k) => { m[recs[i].id] = k; }); return m; });
    const ids = Object.keys(pos[0]).filter((id) => id in pos[1] && id in pos[2]).map(Number);
    const rec = (id, h) => recs[cells[cs[h]].idx[pos[h][id]]];
    const tot = (id) => rec(id, 0).ep + rec(id, 1).ep + rec(id, 2).ep;
    for (let x = 0; x < ids.length; x++) for (let z = x + 1; z < ids.length; z++) {
      let a = ids[x], b = ids[z]; if (tot(b) > tot(a)) [a, b] = [b, a];
      const D = new Float64Array(KEEP), wks = [];
      for (let h = 0; h < 3; h++) { const da = draws[cs[h]][pos[h][a]], db = draws[cs[h]][pos[h][b]]; for (let i = 0; i < KEEP; i++) D[i] += da[i] - db[i]; wks.push(wk(F, [rec(a, h), rec(b, h)], h)); }
      const yA = rec(a, 0).y + rec(a, 1).y + rec(a, 2).y, yB = rec(b, 0).y + rec(b, 1).y + rec(b, 2).y;
      const q = one(D, wks, cal, yA, yB); if (q) { q.o0 = o; out.w3.push(q); }
    }
  });
  return out;
}

function summarise(list, horizon) {
  const edges = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 1.0001], rel = [], relRaw = [];
  const bin = (key, arr) => { for (let b = 0; b + 1 < edges.length; b++) { const s = list.filter((q) => { const f = Math.max(q[key], 1 - q[key]); return f >= edges[b] && f < edges[b + 1]; });
    if (!s.length) continue; const pr = s.reduce((t, q) => t + Math.max(q[key], 1 - q[key]), 0) / s.length, ob = s.reduce((t, q) => t + (q[key] >= 0.5 ? q.o : 1 - q.o), 0) / s.length;
    arr.push({ lo: edges[b], hi: Math.min(1, edges[b + 1]), n: s.length, predicted: r4(pr), observed: r4(ob), horizon }); } };
  bin("p", rel); bin("pRaw", relRaw);
  const brier = (k) => list.reduce((t, q) => t + Math.pow(q[k] - q.o, 2), 0) / list.length;
  const coin = list.reduce((t, q) => t + Math.pow(0.5 - q.o, 2), 0) / list.length;
  const fav = list.map((q) => Math.max(q.p, 1 - q.p)).sort((a, b) => a - b);
  return { n: list.length, rel, relRaw, brier: r4(brier("p")), brierRaw: r4(brier("pRaw")), brierCoin: r4(coin),
    cover80: r4(list.reduce((t, q) => t + q.cov, 0) / list.length), cover80Raw: r4(list.reduce((t, q) => t + q.covRaw, 0) / list.length), favQ99: fav.length ? fav[Math.floor(0.99 * (fav.length - 1))] : null };
}

/* The fit and its week-jackknife on one record (the whole of B, or the issued origins of it). */
function core(B) {
  const weeks = Array.from(new Set(B.recs.map((r) => r.g))).sort((a, b) => a - b);
  const F = fit(B, null), J = weeks.map((g) => fit(B, g));
  // per horizon, for the record; the SE used is that of the fitted line itself at each h (jackknife of beta0 + slope h),
  // which every target week informs, then a straight line in h through those
  const seBetaH = []; for (let h = 0; h <= MAX_H; h++) { const v = J.map((f) => f.betaH[h]).filter((x) => x !== null && isFinite(x)); seBetaH.push(v.length > 2 ? jackSe(v) : null); }
  const seLine = []; for (let h = 0; h <= MAX_H; h++) seLine.push(jackSe(J.map((f) => f.beta0 + f.betaSlope * h)));
  const hs = seLine.map((s, h) => [h, s]);
  const mh = hs.reduce((t, x) => t + x[0], 0) / hs.length, ms = hs.reduce((t, x) => t + x[1], 0) / hs.length;
  const seSlope = hs.reduce((t, x) => t + (x[0] - mh) * (x[1] - ms), 0) / hs.reduce((t, x) => t + (x[0] - mh) * (x[0] - mh), 0), se0 = ms - seSlope * mh;
  const withSe = (f) => Object.assign(f, { seBeta0: se0, seBetaSlope: seSlope, seLine: seLine.slice() });
  withSe(F); J.forEach(withSe);
  const Fby = {}; weeks.forEach((g, i) => { Fby[g] = J[i]; });
  return { weeks, F, J, seBetaH, seLine, seSlope, se0, Fby };
}

/* Everything the file reports, on one record (the origins it holds, issued and rebuilt, are B.origins). */
function report(B, root) {
  const C = B.C, { weeks, F, J, seBetaH, seLine, seSlope, se0, Fby } = core(B);
  const PS = pseudo(B, F, Fby, C), S1 = summarise(PS.w1, 1), S3 = summarise(PS.w3, 3);
  // the given-sides class: eleven-level pairs nobody searched, the same weeks and the same jackknife
  const G = fitGiven(B, null, "top"), JG = weeks.map((g) => fitGiven(B, g, "top")), GS = lineSe(JG);
  const seG = (k) => r4(jackSe(JG.map((f) => f[k])));
  // the same fit on each pool, for the record: the slope turns on the pool (higher for the better-rated), so all three are kept
  const byPool = {}; Object.keys(GIVEN_POOLS).forEach((key) => { const Gp = fitGiven(B, null, key), Jp = weeks.map((g) => fitGiven(B, g, key)), sp = (k) => r4(jackSe(Jp.map((f) => f[k])));
    byPool[key] = { pool: GIVEN_POOLS[key], beta0: r3(Gp.beta0), se: sp("beta0"), betaSlope: r3(Gp.betaSlope), seSlope: sp("betaSlope"), simScaleH0: r3(Gp.simScaleH0), simScaleH0Se: sp("simScaleH0"), playerWeeksH0: Gp.playerWeeksH0 }; });
  // calSd: across origins, how often the calibrated three-week calls of 60% and over came in
  const byO = {}; PS.w3.forEach((q) => { const f = Math.max(q.p, 1 - q.p); if (f < 0.6) return; const g = (byO[q.o0] = byO[q.o0] || { n: 0, hit: 0, pr: 0 }); g.n++; g.pr += f; g.hit += q.p >= 0.5 ? q.o : 1 - q.o; });
  const rates = Object.keys(byO).sort((a, b) => a - b).map((o) => ({ origin: Number(o), n: byO[o].n, predicted: r4(byO[o].pr / byO[o].n), observed: r4(byO[o].hit / byO[o].n) }));
  const se = (k) => r4(jackSe(J.map((f) => f[k])));
  // the highest calibrated band with at least 50 calls behind it, in either check: nothing above it has been tested
  const maxTested = S1.rel.concat(S3.rel).filter((x) => x.n >= 50).reduce((m, x) => Math.max(m, x.hi), 0.5);
  const sd = (xs) => { const m = xs.reduce((t, x) => t + x, 0) / xs.length; return Math.sqrt(xs.reduce((t, x) => t + (x - m) * (x - m), 0) / (xs.length - 1)); };
  const LIVE = JSON.parse(fs.readFileSync(path.join(root, "data", "live.json"), "utf8"));
  const nIssued = B.origins.filter((o) => B.kind[o] === "issued").length, nRebuilt = B.origins.length - nIssued;
  const issuedCommits = {}; B.origins.filter((o) => B.kind[o] === "issued").sort((a, b) => a - b).forEach((o) => { issuedCommits[o] = ORIGINS[o]; });
  const oAt = (h) => new Set(B.recs.filter((r) => r.h === h).map((r) => r.o)).size;
  return {
    // E-234: the date of the last deadline in the record, not the day of the run, so a refit with no new deadline writes the same bytes
    asOf: (((Array.isArray(LIVE.events) ? LIVE.events : []).find((e) => e && e.id === weeks[weeks.length - 1]) || {}).deadline_time || "").slice(0, 10) || null,
    window: "GW" + weeks[0] + "–" + weeks[weeks.length - 1],
    constants: {
      beta0: r3(F.beta0), betaSlope: r3(F.betaSlope), betaFloor: r3(F.betaFloor), seBeta0: r3(F.seBeta0), seBetaSlope: r3(F.seBetaSlope),
      TP: r3(F.TP), TW: r3(F.TW), PP: r3(F.PP), W0: r3(F.W0), W1: r3(F.W1), poolMin: POOL_MIN,
      restBeta: r3(F.betaFloor), restSeBeta: r3(F.seBeta0 + F.seBetaSlope * MAX_H), maxH: MAX_H,
      k: r3(F.k), kSe: se("k"), rmse: r3(F.rmse), benchRmse: 3.05, calSd: rates.length > 1 ? r3(sd(rates.map((x) => x.observed))) : null, maxTested,
      /* the edge shrink by class (src/mc_certainty.js modelError reads the class the decision names): "searched" when one
         option was chosen by a search or on expected points (the single-player fit above, the same figures as beta0 to
         seBetaSlope), "given" for two sides nobody searched against each other (eleven-level pairs). seLine is the
         week-jackknife SE of the fitted line at each horizon 0..maxH, the SE modelError uses: those SEs bend upward with h,
         so the straight line through them (seBeta0 + seBetaSlope h, kept for the record) runs under them one week ahead */
      shrink: {
        searched: { beta0: r3(F.beta0), betaSlope: r3(F.betaSlope), betaFloor: r3(F.betaFloor), seBeta0: r3(F.seBeta0), seBetaSlope: r3(F.seBetaSlope), seLine: seLine.map(r3) },
        given: { beta0: r3(G.beta0), betaSlope: r3(G.betaSlope), betaFloor: r3(Math.max(F.betaFloor, G.betaFloor)), seBeta0: r3(GS.se0), seBetaSlope: r3(GS.seSlope), seLine: GS.seLine.map(r3) }
      }
    },
    shrink: {
      searched: { what: "one option chosen by a search or on expected points: a plan against holding, a transfer, a wildcard path, an armband, a claim", fittedOn: "single players rated " + POOL_MIN + "+ against each other within each origin and week (the fit of beta0 above)",
        beta0: r3(F.beta0), se: se("beta0"), playerWeeks: B.recs.filter((r) => r.h <= MAX_H).length,
        agrees: "calib_result5's swaps chosen as the best of 20 delivered 0.735 (0.39–1.06); calib_result6's EP-chosen options 0.866 (0.665–1.032)" },
      given: { what: "two sides nobody searched against each other: a Draft head-to-head between two rosters as they stand",
        pool: GIVEN_POOLS.top, poolSizes: TOP_POOL, poolWhy: "the pool the sides of a Draft head-to-head come from: eight rosters of fifteen hold about 120 players",
        fittedOn: "the within-position single-player slope of the actual on the rated points, summed over swaps: random legal elevens of the pool against the same eleven with one to five random like-for-like swaps (" + GIVEN_PAIRS + " pairs per origin and week, seed " + GIVEN_SEED + "). A sum of like-for-like swaps has the single-player slope by construction, so the fit rests on " + G.playerWeeksH0 + " player-weeks one week ahead, not on " + G.pairs + " independent pairs; it is not a measurement on whole elevens.",
        beta0: r3(G.beta0), se: seG("beta0"), betaSlope: r3(G.betaSlope), seSlope: seG("betaSlope"), pairs: G.pairs, pairsH0: G.pairsH0, playerWeeksH0: G.playerWeeksH0, betaByH: G.betaH.map((b) => (b === null ? null : r3(b))), seBetaLine: GS.seLine.map(r3),
        byPool, byPoolNote: "the same fit on three pools, each with its week-jackknife SE: the slope rises with the pool's rating, so a side with players outside the pool used is credited on a slope fitted elsewhere",
        scale: "the slope of the actual gap on the RATED gap (expected points), the units src/mc_certainty.js shifts the mean in, as the searched fit is",
        simScaleH0: r3(G.simScaleH0), simScaleH0Se: seG("simScaleH0"), simScaleNote: "the same pairs one week ahead regressed on the SIMULATED gap instead, the scale the outside measurement used",
        searchedVsGiven: "the two classes differ by " + r3(Math.abs(F.beta0 - G.beta0)) + " at one week ahead against SEs of about " + r3(Math.max(se("beta0"), seG("beta0"))) + (Math.abs(F.beta0 - G.beta0) < 2 * Math.max(se("beta0"), seG("beta0")) ? ": this record cannot tell them apart" : ", beyond two SEs") + "; they share most of their player-weeks, so the difference is the pool's, not a second measurement",
        floor: "held at the searched fit's floor or above, whichever is higher, beyond the horizons measured", outside: GIVEN_OUTSIDE }
    },
    se: { beta0: se("beta0"), betaSlope: se("betaSlope"), TP: se("TP"), TW: se("TW"), PP: se("PP"), W0: se("W0"), W1: se("W1"), k: se("k") },
    origins: B.origins.length,
    originsIssued: nIssued,
    originsRebuilt: nRebuilt,
    originList: B.origins.slice().sort((a, b) => a - b).map((o) => B.kind[o] === "issued" ? { gw: o, kind: "issued", commit: ORIGINS[o], asOf: B.asOf[o] || null } : { gw: o, kind: "rebuilt", commit: REBUILT_SOURCE, cutBackTo: o }),
    targetWeeks: { from: weeks[0], to: weeks[weeks.length - 1], n: weeks.length },
    playerWeeks: B.recs.filter((r) => r.h <= MAX_H).length,
    playerWeeksH0: F.n0,
    pairs: { samePlayerTwoWeeks: F.nPD, teamMatesTwoWeeks: F.nTD, teamMatesSameWeek: F.nTS, otherTeamsSameWeek: F.nX },
    measured: { tau2h0: r3(F.tau0), tau2h1: r3(F.tau1), covSamePlayer: r3(F.covPD), covTeamTwoWeeks: r3(F.covTD), covTeamSameWeek: r3(F.covTS), covOtherTeams: r3(F.covX),
      sdSim: r3(F.sdSim), betaByH: F.betaH.map((b) => (b === null ? null : r3(b))), seBetaByH: seBetaH.map((s) => (s === null ? null : r3(s))), seBetaLine: seLine.map(r3) },
    reliability: S1.rel.concat(S3.rel),
    reliabilityRaw: S1.relRaw.concat(S3.relRaw),
    coverage80: { w1: S1.cover80, w3: S3.cover80, raw1: S1.cover80Raw, raw3: S3.cover80Raw },
    brier: { w1: S1.brier, w1Raw: S1.brierRaw, w1Coin: S1.brierCoin, w3: S3.brier, w3Raw: S3.brierRaw, w3Coin: S3.brierCoin },
    pseudoDecisions: { w1: S1.n, w3: S3.n, w1OutOfSample: true, w3OutOfSample: false },
    byOrigin60: rates,
    firstFit: FIRST_FIT,
    /* the drift alarm's anchors, oldest first, and the one in force (the latest dated): see ANCHORS above */
    anchors: ANCHORS, anchor: anchorInForce(ANCHORS),
    commits: issuedCommits,
    rebuilt: nRebuilt ? { from: REBUILT_SOURCE, origins: B.origins.filter((o) => B.kind[o] === "rebuilt").sort((a, b) => a - b) } : null,
    dataAsOf: B.asOf,
    provenance: {
      method: "For each issued origin the engine (src/mc_engine.js) and data/mc_data.json were read from the commit listed (git show), every player rated at least " + POOL_MIN + " expected points simulated as a one-man side, one E.simulate call per target week up to " + MAX_H + " weeks on (" + DRAWS + " draws, seed " + SEED + " + 100 origin + week); actual points from data/live.json.",
      rebuilt: nRebuilt ? "Rebuilt origins (GW" + B.origins.filter((o) => B.kind[o] === "rebuilt").sort((a, b) => a - b).join(", GW") + "): no engine block was issued before the GW" + Math.min.apply(null, B.origins.filter((o) => B.kind[o] === "issued")) + " deadline, so each is the block of commit " + REBUILT_SOURCE + " cut back with pipeline/backtest.js truncate(DATA, k) (no later matches, no injury flags, no odds) and run on that commit's engine with its live price exponents and no position corrections, as pipeline/calibration.cjs rebuilds every week. They are rebuilt, not issued: they judge the engine's ratings, not a plan the app published. GW1 and GW2 cannot be rebuilt: there are no earlier weeks to rate players from." : "No rebuilt origins in this fit.",
      model: "The mean shift (beta) is fitted first and taken out of the error, so the variance components are what is left after it: nothing is counted twice. k is stored for display only.",
      se: "Standard errors are jackknife over the target weeks (one dropped at a time).",
      check: "One-week pseudo-decisions use constants refitted without the week tested (out of sample); three-week sums use the full fit (in sample). The model error in the check is the searched class's, with its jackknife standard errors by horizon, as the decisions use it.",
      checkShrink: "searched, seLine",
      script: "pipeline/certainty_cal.cjs",
      games: "Fitted on Classic player points; Draft scoring is the same apart from a goalkeeper goal. Classic and Draft decisions are never added or compared."
    },
    limits: [
      "One season so far: " + B.origins.length + " origins (" + nIssued + " issued" + (nRebuilt ? ", " + nRebuilt + " rebuilt" : "") + "), target weeks GW" + weeks[0] + " to GW" + weeks[weeks.length - 1] + ". The same players recur, so player-weeks are not independent, and a target week is forecast from several origins.",
      "Horizons of four to six weeks rest on " + oAt(4) + ", " + oAt(5) + " and " + oAt(6) + " origins.",
      nRebuilt ? "The rebuilt origins are the first issued block cut back, not blocks the app published: no flags and no odds, so they test the ratings rather than the plan as published." : "Every origin is a block the app issued.",
      "The variance components were fitted on the weeks they were tested on; only the one-week check is out of sample.",
      "The pseudo-decisions are single-player swaps, not whole elevens with an armband.",
      "The edge shrink comes in two classes: searched (single players rated " + POOL_MIN + "+, " + r3(F.beta0) + ") and given (the same within-position slope on the top 14/44/44/22 by rating, " + r3(G.beta0) + "; " + byPool.rated25.beta0 + " on every player rated " + POOL_MIN + "+, " + byPool.rated30.beta0 + " on 3.0+). Both are single-player slopes; neither is measured on whole elevens. An outside walk-forward on whole elevens measured " + GIVEN_OUTSIDE.b + " (" + GIVEN_OUTSIDE.ci95[0] + "–" + GIVEN_OUTSIDE.ci95[1] + ") on the simulated gap's scale, where this record's given pool gives " + r3(G.simScaleH0) + ".",
      "No double or blank gameweek is in the sample."
    ]
  };
}

/* THE TWO FITS AND WHICH ONE IS USED. The whole record (every issued and rebuilt origin) and the issued origins alone are
   each fitted. The all-deadline fit is adopted when its beta0 lies within ADOPT_SE standard errors of the issued-only fit's
   beta0 (the issued-only fit's own seBeta0): the record then cannot tell the two apart, and the longer record is the better
   estimate. Otherwise the issued-only fit is adopted and the all-deadline fit is stored beside it with the reason. Both are
   always stored. The comparison is made on the stored figures (3 decimals), in thousandths, so the file alone decides it again. */
const ADOPT_SE = 2;
const FIT_KEYS = ["beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope", "TP", "TW", "PP", "W0", "W1", "k", "rmse"];
function adopt(issuedBeta0, issuedSe, allBeta0) {
  const diff = Math.round(Math.abs(allBeta0 - issuedBeta0) * 1000), lim = Math.round(ADOPT_SE * issuedSe * 1000);
  return { adopted: diff <= lim ? "all" : "issued", difference: diff / 1000, limit: lim / 1000, within: diff <= lim };
}
function fitSummary(X, c) {
  const se = (k) => r4(jackSe(c.J.map((f) => f[k]))), cons = {}; FIT_KEYS.forEach((k) => { cons[k] = r3(c.F[k]); });
  const nI = X.origins.filter((o) => X.kind[o] === "issued").length;
  return { window: "GW" + c.weeks[0] + "–" + c.weeks[c.weeks.length - 1], origins: X.origins.length, originsIssued: nI, originsRebuilt: X.origins.length - nI,
    playerWeeks: X.recs.filter((r) => r.h <= MAX_H).length, playerWeeksH0: c.F.n0, constants: cons, se: { beta0: se("beta0"), betaSlope: se("betaSlope"), TP: se("TP"), TW: se("TW"), PP: se("PP"), W0: se("W0"), W1: se("W1"), k: se("k") } };
}
function build(opts) {
  opts = opts || {};
  const root = opts.root || path.join(__dirname, "..");
  const B = backtest(root, opts), Bi = subsetB(B, (o) => B.kind[o] === "issued");
  const ci = core(Bi), ca = core(B), fi = fitSummary(Bi, ci), fa = fitSummary(B, ca);
  const a = adopt(fi.constants.beta0, fi.constants.seBeta0, fa.constants.beta0);
  const R = report(a.adopted === "all" ? B : Bi, root);
  R.fits = { issued: fi, all: fa };
  R.adoption = { adopted: a.adopted, rule: "The all-deadline fit is adopted when its beta0 lies within " + ADOPT_SE + " standard errors (the issued-only fit's seBeta0) of the issued-only fit's beta0; otherwise the issued-only fit is adopted and the all-deadline fit is kept beside it.",
    beta0Issued: fi.constants.beta0, beta0All: fa.constants.beta0, seBeta0Issued: fi.constants.seBeta0, difference: a.difference, limit: a.limit, within: a.within,
    why: a.within ? "beta0 is " + fa.constants.beta0 + " on all " + fa.origins + " origins (" + fa.window + ") and " + fi.constants.beta0 + " on the " + fi.origins + " issued ones (" + fi.window + "): they differ by " + a.difference + ", inside " + a.limit + " (" + ADOPT_SE + " standard errors of " + fi.constants.seBeta0 + "), so the record cannot tell them apart and the longer record is used (a weak test: beta0 alone, against the standard error of " + fi.origins + " issued origins; the slope and the variance components are not compared)."
      : "beta0 is " + fa.constants.beta0 + " on all " + fa.origins + " origins (" + fa.window + ") and " + fi.constants.beta0 + " on the " + fi.origins + " issued ones (" + fi.window + "): they differ by " + a.difference + ", beyond " + a.limit + " (" + ADOPT_SE + " standard errors of " + fi.constants.seBeta0 + "), so the issued blocks alone are used and the all-deadline fit is kept beside them." };
  return R;
}

module.exports = { build, backtest, fit, ORIGINS, TYPED_ORIGINS, REBUILT, adopt, laterOrigins, FIRST_FIT, ANCHORS, ANCHOR_KEYS, ALARM_SE, anchorInForce, driftFrom };

if (require.main === module) {
  const args = process.argv.slice(2), at = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const t0 = Date.now(), R = build();
  const txt = JSON.stringify(R, null, 1) + "\n";
  if (at("--out")) fs.writeFileSync(at("--out"), txt);
  if (args.includes("--write")) {   // E-234: written only when the bytes differ, and said either way
    const out = path.join(__dirname, "..", "data", "certainty_cal.json"); let old = null; try { old = fs.readFileSync(out, "utf8"); } catch (e) { old = null; }
    if (old === txt) console.log("certainty_cal: unchanged (" + txt.length + " bytes)"); else { fs.writeFileSync(out, txt); console.log("certainty_cal: written (" + txt.length + " bytes)"); }
    STORE.snapshotOrigins(path.join(__dirname, ".."), ORIGINS);
    STORE.snapshotCal(path.join(__dirname, ".."));
  }
  { // the drift from the anchor in force, said on every run; a ring is for the ledger to answer, never for this line to hide
    const A = R.anchor, rows = driftFrom(A, R.constants, R.se), rung = rows.filter((r) => !(Math.abs(r.d) <= ALARM_SE * R.se[r.k])), f = (x) => (x === null ? "n/a" : (x < 0 ? "−" : "+") + Math.abs(x).toFixed(2));
    console.log("certainty_cal: drift from the anchor of " + A.date + " (" + A.origins + " deadlines, " + A.window + "), in the refit's own standard errors: " + rows.map((r) => r.k + " " + f(r.own)).join(" · ") +
      (rung.length ? " · ALARM, beyond " + ALARM_SE + " on " + rung.map((r) => r.k).join(", ") + ": answer it in the ledger (reject the refit, or accept it and add a dated anchor), never by widening the measure" : " · inside " + ALARM_SE + " on all " + rows.length)); }
  if (args.includes("--print") || (!at("--out") && !args.includes("--write"))) {
    console.log("certainty_cal · " + R.window + " · " + R.origins + " origins (" + R.originsIssued + " issued, " + R.originsRebuilt + " rebuilt) · " + R.playerWeeks + " player-weeks (" + R.playerWeeksH0 + " at h=0) · " + (Date.now() - t0) + " ms");
    console.log("  adopted " + R.adoption.adopted + " · " + R.adoption.why);
    console.log("  fit issued " + JSON.stringify(R.fits.issued.constants));
    console.log("  fit all    " + JSON.stringify(R.fits.all.constants));
    console.log("  constants " + JSON.stringify(R.constants));
    console.log("  se " + JSON.stringify(R.se));
    console.log("  measured " + JSON.stringify(R.measured));
    console.log("  pairs " + JSON.stringify(R.pairs));
    console.log("  coverage80 " + JSON.stringify(R.coverage80) + " · brier " + JSON.stringify(R.brier));
    console.log("  by origin (3-week calls >= 60%) " + JSON.stringify(R.byOrigin60));
    R.reliability.forEach((x, i) => console.log("  cal  h" + x.horizon + " " + x.lo + "-" + x.hi + " n " + x.n + " said " + x.predicted + " came in " + x.observed));
    R.reliabilityRaw.forEach((x) => console.log("  raw  h" + x.horizon + " " + x.lo + "-" + x.hi + " n " + x.n + " said " + x.predicted + " came in " + x.observed));
  }
}
