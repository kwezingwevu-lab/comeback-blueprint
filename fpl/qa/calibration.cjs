#!/usr/bin/env node
/*
 * qa/calibration.cjs — the calibration stage reproduces the kit's model block (v110 §1.4; GAP_v110 A9).
 *
 *   node qa/calibration.cjs
 *
 * WHAT THE STAGE IS
 *   `node pipeline/calibrate.js [data/mc_data.json]` runs the walk-forward backtest (pipeline/backtest.js) on the
 *   baked block and writes DATA.model = { calib, backtest, at } into it. The engine (src/mc_engine.js) reads
 *   model.calib through its CAL hook and scales every points component by the position's factor. The stage is in
 *   the v111 kit and absent from v109's spec, and it is what makes the exported solver input hash equal to the
 *   kit's: without the block the two differ in every player's expected points (ERRORS.md E-101, GAP A8).
 *
 * WHAT IT PROVES
 *   Parity        calibrate.js on a COPY of data/mc_data.json writes calib factors that equal
 *                 qa/fixtures/v111_model.json's exactly, and a backtest — points rho / rhoNaive / n, minutes Brier /
 *                 naive / n and the five buckets, the team-goals log-likelihood and n, byPos ratio / lo / hi / rho /
 *                 mae / n, weeks, fixedK — equal to the fixture's within 1e-9. The walk-forward is deterministic
 *                 (its bootstrap draws from a seeded generator), so 1e-9 is the tolerance of summation order, not of
 *                 the model. The fixture is the kit's own output on the same block, computed by the reference
 *                 implementation; nothing here is typed.
 *   Committed     the block that ships, data/mc_data.json, carries the model the stage computes FROM THAT BLOCK: the
 *                 stage's output on the committed data equals the committed model (calib exactly, backtest within
 *                 1e-9), and its weeks are the block's own finished gameweeks. A re-bake that skipped the stage, or
 *                 a model calibrated on other data, goes red here. The block is NOT compared with the kit's fixture:
 *                 the game revises finished matches' xG and other feeds after the fact, so the committed block's
 *                 backtest legitimately drifts from the kit's by about 1e-4 on every refresh (ERRORS.md E-130); that
 *                 drift is printed as a NOTE, never asserted.
 *   The fixture   is the kit's output on the KIT's block, reference/v111/app/data.json, which never changes. Every
 *                 check that compares with the fixture runs on that block: the reproduction is proved on the input
 *                 the fixture was made from, not on whatever the feeds say today.
 *   Uncalibrated  the backtest runs with opts.noCalib, so the corrections never feed their own evidence. Proved
 *                 three ways: the engine's CAL is empty under noCalib on a block that carries a model and equal to
 *                 model.calib without it; backtest.run on the block WITH its model gives the same factors and
 *                 metrics as on the block without one (calibrating twice equals calibrating once); and a copy of
 *                 backtest.js with noCalib removed makes the two runs differ.
 *   Shape         model.at is an ISO instant; backtest.weeks is exactly the finished gameweeks from the script's
 *                 own floor to gw.lastDone, derived from the block's events; every factor is a finite number in
 *                 [0.5, 2] and there is one per position.
 *   Mutations     on copies of pipeline/backtest.js loaded in this process: the shrink that applies the corrections
 *                 only halfway (1 + 0.5 × (ratio − 1)) set to the full ratio moves the factors, and the parity
 *                 comparator above reports them; the last week dropped from the walk moves the metrics and the
 *                 comparator reports them. A parity check that survives both is not comparing anything (E-070).
 *
 * NO FROZEN LIVE VALUES (E-084, E-094)
 *   Every expectation is read from qa/fixtures/v111_model.json or data/mc_data.json, or is derived from the object
 *   under test. The floor of the walk (the first gameweek that can be scored) is read out of pipeline/calibrate.js,
 *   not typed here.
 *
 * PRIVACY
 *   Nothing here prints a rival manager's personal name. The block's draft and league entries are never read.
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const BLOCK = path.join(ROOT, "data", "mc_data.json");
const FIXTURE = path.join(ROOT, "qa", "fixtures", "v111_model.json");
const CALIBRATE = path.join(ROOT, "pipeline", "calibrate.js");
const BACKTEST = path.join(ROOT, "pipeline", "backtest.js");
const ENGINE = path.join(ROOT, "src", "mc_engine.js");
/* E-242 (11 Dec 2026, E-193): the Draft line the ledger's claim checks stand on. They took the block's first sheet line; after a
   waiver run with nothing to sign the sheet is empty (the next run's claims are in claims.next.claims), and both checks went red
   with nothing to assert. The rules are the ledger's and hold in every state, so the line is the sheet's first where the block
   has one (as before), else the next run's first claim, else one planted from the block itself (a player no side owns for a
   rostered player in his position). Each check now names the line it stood on and carries a mutation. */
function claimLineOf(pre, block) {
  const c = (pre && pre.claims) || {}, s = (c.sheet || [])[0], n = ((c.next && c.next.claims) || [])[0];
  if (s && Number.isFinite(+s.add) && Number.isFinite(+s.drop)) return { add: +s.add, drop: +s.drop, from: "the sheet's first line" };
  if (n && Number.isFinite(+n.add) && Number.isFinite(+n.drop)) return { add: +n.add, drop: +n.drop, from: "the next run's first claim; the sheet is empty after the run" };
  const M = require(ENGINE).create(block), R0 = M.draftRoster(), owned = new Set([].concat(...Object.values((block.draft && block.draft.rosters) || {})));
  for (const d of R0) { const a = Object.values(M.P).find((q) => q.p === d.p && !owned.has(q.id)); if (a) return { add: a.id, drop: d.id, from: "a line planted from the block; it names no claim" }; }
  return null;
}
const TOL = 1e-9;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log("PASS " + name); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : ""));
  return false;
};
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return null; } };
const clone = (x) => JSON.parse(JSON.stringify(x));
const fmt = (v) => (typeof v === "number" ? String(v) : JSON.stringify(v));

/* Path-for-path comparison. Numbers within `tol` are equal; everything else must be identical. Returns the
   differing paths with both values, so a red names what moved. `leaves` counts the numeric leaves compared,
   so a comparator that compared nothing cannot read as a pass. */
function diff(a, b, tol, at, out, stat) {
  at = at || "$"; out = out || []; stat = stat || { leaves: 0 };
  if (typeof a === "number" && typeof b === "number") {
    stat.leaves++;
    if (!(Number.isFinite(a) && Number.isFinite(b)) || Math.abs(a - b) > tol) out.push(at + " got " + a + " want " + b);
    return { out, stat };
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) { out.push(at + " got " + fmt(a) + " want " + fmt(b)); return { out, stat }; }
    a.forEach((v, i) => diff(v, b[i], tol, at + "[" + i + "]", out, stat));
    return { out, stat };
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).sort();
    keys.forEach((k) => {
      if (!(k in a)) out.push(at + "." + k + " missing (want " + fmt(b[k]) + ")");
      else if (!(k in b)) out.push(at + "." + k + " unexpected (got " + fmt(a[k]) + ")");
      else diff(a[k], b[k], tol, at + "." + k, out, stat);
    });
    return { out, stat };
  }
  if (a !== b) out.push(at + " got " + fmt(a) + " want " + fmt(b));
  return { out, stat };
}
const head = (arr, n) => arr.slice(0, n || 6).join(" · ") + (arr.length > (n || 6) ? " · +" + (arr.length - (n || 6)) + " more" : "");

/* The backtest module, or a mutant of it, loaded from a copy so pipeline/backtest.js is never edited.
   backtest.js has no requires of its own — the engine is passed into run() — so a copy anywhere loads. */
function loadBacktest(dir, tag, edits) {
  let src = fs.readFileSync(BACKTEST, "utf8");
  for (const [from, to, times] of edits || []) {
    const n = src.split(from).length - 1;
    if (n !== (times || 1)) throw new Error("mutation anchor " + JSON.stringify(from) + " found " + n + " times, expected " + (times || 1));
    src = src.split(from).join(to);
  }
  const file = path.join(dir, "backtest_" + tag + ".js");
  fs.writeFileSync(file, src);
  return require(file);
}

const fixture = readJson(FIXTURE);
const block = readJson(BLOCK);
const KIT = path.join(ROOT, "reference", "v111", "app", "data.json");
const kit = readJson(KIT);
const F = fixture && fixture.model;

ok("the fixture, the kit's block, the committed block, the stage and the engine are all present",
  !!F && !!F.calib && !!F.backtest && !!block && !!block.gw && !!kit && !!kit.gw && fs.existsSync(CALIBRATE) && fs.existsSync(BACKTEST) && fs.existsSync(ENGINE),
  [!!F, !!kit, !!block, fs.existsSync(CALIBRATE), fs.existsSync(BACKTEST), fs.existsSync(ENGINE)].join(","));

if (F && block && kit) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "calibration-"));
  const E = require(ENGINE);
  const B = require(BACKTEST);

  /* The floor of the walk is the script's own rule (a week is scored on the weeks before it), read from the script. */
  const calSrc = fs.readFileSync(CALIBRATE, "utf8");
  const floorM = /g >= (\d+) && g <= DATA\.gw\.lastDone/.exec(calSrc);
  const FLOOR = floorM ? +floorM[1] : NaN;
  ok("the walk's first scored gameweek is read out of pipeline/calibrate.js", Number.isFinite(FLOOR), "the filter `g >= N && g <= DATA.gw.lastDone` was not found");
  const finished = (block.gw.events || []).filter((e) => e.fin).map((e) => e.id);
  const weeksWanted = finished.filter((g) => g >= FLOOR && g <= block.gw.lastDone);
  const kitFinished = (kit.gw.events || []).filter((e) => e.fin).map((e) => e.id);
  const kitWeeks = kitFinished.filter((g) => g >= FLOOR && g <= kit.gw.lastDone);

  /* ================================================================ (a) parity: the stage on a copy */
  const copy = path.join(tmp, "copy.json");
  fs.writeFileSync(copy, fs.readFileSync(KIT));
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [CALIBRATE, copy], { cwd: ROOT, encoding: "utf8", timeout: 90000 });
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  ok("pipeline/calibrate.js runs on a copy of the kit's block and exits 0 (" + secs + " s)", r.status === 0, "exit " + r.status + " " + String(r.stderr || "").trim().split("\n")[0]);
  const got = readJson(copy);
  const gotModel = got && got.model;
  ok("the stage writes model = {calib, backtest, at} into the block and nothing else in the block changes",
    !!gotModel && !!gotModel.calib && !!gotModel.backtest && typeof gotModel.at === "string" &&
    diff(Object.assign({}, got, { model: null }), Object.assign({}, kit, { model: null }), 0).out.length === 0,
    gotModel ? Object.keys(gotModel).join(",") : "no model block written");
  ok("the stage reports the weeks it walked on stdout",
    !!gotModel && new RegExp("backtest GW" + gotModel.backtest.weeks.join(",")).test(r.stdout || ""),
    String(r.stdout || "").split("\n")[0]);

  if (gotModel) {
    const dc = diff(gotModel.calib, F.calib, 0);
    ok("(a) the calib factors equal the fixture's exactly, position for position (" + dc.stat.leaves + " factors)",
      dc.out.length === 0 && dc.stat.leaves > 0, head(dc.out));
    const db = diff(gotModel.backtest, F.backtest, TOL);
    ok("(a) the backtest equals the fixture's within 1e-9 — points rho / rhoNaive / n, minutes Brier / naive / n and buckets, team-goals log-likelihood, byPos ratio / lo / hi / rho / mae (" + db.stat.leaves + " numeric leaves)",
      db.out.length === 0 && db.stat.leaves > 50, head(db.out));
    /* The named metrics are asserted by name as well, so a fixture that lost a key could not pass by absence. */
    const named = ["points.all.rho", "points.all.rhoNaive", "points.all.n", "minutes.brier", "minutes.brierNaive", "minutes.n", "goals.logLik", "goals.n"];
    const pick = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
    const missing = named.filter((p) => typeof pick(gotModel.backtest, p) !== "number" || typeof pick(F.backtest, p) !== "number");
    const posKeys = Object.keys(F.backtest.points.byPos);
    const posMissing = posKeys.filter((k) => ["ratio", "lo", "hi", "rho", "mae", "n"].some((f) => typeof pick(gotModel.backtest, "points.byPos." + k + "." + f) !== "number"));
    ok("(a) every named metric is present as a number on both sides (" + named.length + " overall, " + posKeys.length + " positions × 6)",
      missing.length === 0 && posMissing.length === 0 && posKeys.length > 0, missing.concat(posMissing).join(" · "));
  }

  /* ================================================================ (b) the committed block */
  {
    const m = block.model;
    ok("(b) the committed data/mc_data.json carries a model block", !!m && !!m.calib && !!m.backtest, m ? Object.keys(m).join(",") : "none");
    if (m) {
      /* The model must be what the stage computes from THIS block, re-derived here on a copy with the model removed. */
      const bare = clone(block); delete bare.model;
      const rc = B.run(bare, E, weeksWanted);
      const dc = diff(rc.calib, m.calib, 0), db = diff(rc, m.backtest, TOL);
      ok("(b) the committed block's model.calib is exactly what the stage computes from the committed data (" + dc.stat.leaves + " factors)", dc.out.length === 0 && dc.stat.leaves > 0, head(dc.out));
      ok("(b) the committed block's backtest is what the stage computes from the committed data, within 1e-9 (" + db.stat.leaves + " numeric leaves)", db.out.length === 0 && db.stat.leaves > 50, head(db.out));
      ok("(b) its weeks are the committed block's own finished gameweeks from the floor (" + FLOOR + ") to gw.lastDone (" + block.gw.lastDone + ")",
        JSON.stringify(m.backtest.weeks) === JSON.stringify(weeksWanted) && weeksWanted.length > 0, "weeks " + JSON.stringify(m.backtest.weeks) + " wanted " + JSON.stringify(weeksWanted));
      const fdc = diff(m.calib, F.calib, 0), fdb = diff(m.backtest, F.backtest, TOL);
      console.log("NOTE the committed block's model against the kit's fixture: " + fdc.out.length + " of " + fdc.stat.leaves + " factors differ and " + fdb.out.length + " of " + fdb.stat.leaves +
        " backtest leaves differ beyond 1e-9 — feed revisions since the kit's block (" + kit.asOf + " → " + block.asOf + "); printed, never asserted (E-130)");
    }
  }

  /* ================================================================ (c) uncalibrated: the corrections never feed their own evidence */
  {
    const withModel = clone(block);
    const noModel = clone(block); delete noModel.model;
    const calOn = E.create(clone(withModel), {}).CAL, calOff = E.create(clone(withModel), { noCalib: true }).CAL, calNone = E.create(clone(noModel), {}).CAL;
    ok("(c) the engine's CAL reads model.calib from the block, is empty under opts.noCalib, and is empty when the block has no model",
      diff(calOn, withModel.model.calib, 0).out.length === 0 && Object.keys(calOff).length === 0 && Object.keys(calNone).length === 0,
      "with " + JSON.stringify(calOn) + " · noCalib " + JSON.stringify(calOff) + " · no model " + JSON.stringify(calNone));
    const r1 = B.run(clone(withModel), E, weeksWanted), r2 = B.run(clone(noModel), E, weeksWanted);
    const dc = diff(r1.calib, r2.calib, 0), db = diff(r1, r2, TOL);
    ok("(c) backtest.run on the block WITH its model gives the same factors as on the block without one — calibrating twice equals once",
      dc.out.length === 0 && dc.stat.leaves > 0, head(dc.out));
    ok("(c) and the same metrics within 1e-9 (" + db.stat.leaves + " numeric leaves)", db.out.length === 0, head(db.out));
    const kitBare = clone(kit); delete kitBare.model;
    const rk = B.run(kitBare, E, kitWeeks);
    ok("(c) the in-process run on the kit's block reproduces the fixture's factors and backtest too, so the stage and the module agree",
      diff(rk.calib, F.calib, 0).out.length === 0 && diff(rk, F.backtest, TOL).out.length === 0, head(diff(rk, F.backtest, TOL).out));

    /* Mutation. The module keeps the corrections out of their own evidence twice over: truncate() deletes the
       block's model from every cut-back copy, and every engine it builds is created with noCalib. Removing one
       defence changes nothing — the other still holds, which is the point of having two — so the mutant removes
       both, and then the block's own factors scale the forecasts and the second calibration differs from the first. */
    let mutant = null, err = "";
    try { mutant = loadBacktest(tmp, "nocalib", [["noCalib: true", "noCalib: false", 3], ["delete D.model; return D;", "return D;", 1]]); } catch (e) { err = e.message; }
    const m1 = mutant && mutant.run(clone(withModel), E, weeksWanted), m2 = mutant && mutant.run(clone(noModel), E, weeksWanted);
    ok("(c) mutation: with noCalib removed and truncate() keeping the model, the run on the block WITH its model differs from the run without — the corrections would feed their own evidence, and the check above would go red",
      !!mutant && diff(m1.calib, m2.calib, 0).out.length > 0 && diff(m2.calib, r2.calib, 0).out.length === 0,
      err || ("with " + JSON.stringify(m1 && m1.calib) + " · without " + JSON.stringify(m2 && m2.calib)));
    let half = null; err = "";
    try { half = loadBacktest(tmp, "nocalib_only", [["noCalib: true", "noCalib: false", 3]]); } catch (e) { err = e.message; }
    const h1 = half && half.run(clone(withModel), E, weeksWanted);
    ok("(c) and with noCalib alone removed the factors still hold, because truncate() strips the model on its own — two defences, each proved to carry the rule",
      !!half && diff(h1.calib, r2.calib, 0).out.length === 0, err || JSON.stringify(h1 && h1.calib));
  }

  /* ================================================================ (d) shape */
  if (gotModel) {
    ok("(d) model.at is an ISO instant", ISO_RE.test(gotModel.at) && !isNaN(Date.parse(gotModel.at)), String(gotModel.at));
    ok("(d) backtest.weeks is exactly the finished gameweeks from the script's floor (" + FLOOR + ") to gw.lastDone (" + kit.gw.lastDone + "), derived from the block's events",
      JSON.stringify(gotModel.backtest.weeks) === JSON.stringify(kitWeeks) && kitWeeks.length > 0 &&
      JSON.stringify(kitWeeks) === JSON.stringify(kit.gw.withData.filter((g) => g >= FLOOR && g <= kit.gw.lastDone)),
      "weeks " + JSON.stringify(gotModel.backtest.weeks) + " finished " + JSON.stringify(kitFinished));
    const factors = Object.entries(gotModel.calib);
    const bad = factors.filter(([, v]) => !(typeof v === "number" && Number.isFinite(v) && v >= 0.5 && v <= 2));
    const positions = Object.keys(gotModel.backtest.points.byPos);
    ok("(d) every factor is a finite number in [0.5, 2], one per position in the backtest (" + factors.length + ")",
      bad.length === 0 && factors.length > 0 && JSON.stringify(factors.map(([k]) => k).sort()) === JSON.stringify(positions.sort()),
      bad.map(([k, v]) => k + "=" + v).join(" · ") + " positions " + positions.join(","));
    ok("(d) the block's model.calib is the backtest's own calib — one set of factors, not two",
      diff(gotModel.calib, gotModel.backtest.calib, 0).out.length === 0, head(diff(gotModel.calib, gotModel.backtest.calib, 0).out));
  }

  /* ================================================================ (e) mutations on a copy of backtest.js */
  {
    const noModel = clone(kit); delete noModel.model;   // the mutants are compared with the fixture, so they run on the fixture's own input
    /* The shrink: the corrections are applied only halfway, 1 + 0.5 × (ratio − 1). Set to the full ratio. */
    let shrink = null, err = "";
    try { shrink = loadBacktest(tmp, "shrink", [["1 + 0.5 * (s.ratio - 1)", "1 + 1.0 * (s.ratio - 1)", 1]]); } catch (e) { err = e.message; }
    const rs = shrink && shrink.run(clone(noModel), E, kitWeeks);
    const ds = rs ? diff(rs.calib, F.calib, 0) : { out: [] };
    ok("(e) mutation: the shrink set to the full ratio moves the factors and the parity comparator names them — (a) goes red",
      !!rs && ds.out.length > 0, err || "the factors did not move: " + JSON.stringify(rs && rs.calib));
    /* The last week dropped from the walk. */
    let dropped = null; err = "";
    try { dropped = loadBacktest(tmp, "drop", [["ks.forEach((k) => {", "ks.slice(0, -1).forEach((k) => {", 1]]); } catch (e) { err = e.message; }
    const rd = dropped && dropped.run(clone(noModel), E, kitWeeks);
    const dd = rd ? diff(rd, F.backtest, TOL) : { out: [] };
    ok("(e) mutation: the last week dropped from the walk moves the metrics and the comparator names them — (a) goes red",
      !!rd && dd.out.length > 0 && rd.points.all.n !== F.backtest.points.all.n,
      err || "n " + (rd && rd.points.all.n) + " against the fixture's " + F.backtest.points.all.n + "; " + head(dd.out));
    /* And the comparator itself: it cannot pass on an empty object or on a fixture with a key removed. */
    const lost = clone(F.backtest); delete lost.points.all.rho;
    ok("(e) the comparator is red on a fixture that lost a key and on an empty object, so it is comparing something",
      diff(F.backtest, lost, TOL).out.length > 0 && diff({}, F.backtest, TOL).out.length > 0 && diff(F.backtest, F.backtest, 0).out.length === 0,
      "");
  }

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* leave it */ }
}

/* ================================================================================================================
 * PART 2 (v42, 30 Nov 2026) — the calibration scorecard (pipeline/calibration.cjs → data/calibration.json, PRE.calibration)
 * and the forecast ledger (pipeline/score_ledger.cjs → data/forecast_ledger.json). The manager's asks of 30 Nov 2026: a
 * statistically grounded measure of certainty with its assumptions stated; CLAUDE.md A2: shown with its error, never "100".
 *
 *   (f) shape: every row in the shared contract's shape (the contract's method names only, notes and limits short enough
 *       for the card), every interval holding its own point, every verdict the rule's, the minimum-sample rule on every
 *       row, no map offered on the flag-blind start and play chances, the ledger summary in the contract's keys
 *   (g) determinism: the committed data/calibration.json is a fresh run's bytes; two small in-process runs are byte-equal,
 *       and a copy of the module with an unseeded draw is caught
 *   (h) maps: the isotonic map is monotone (a shuffled map is caught); a three-week block gives identity in every row (the
 *       minimum-sample rule, and with the rule switched off the same block does not); no leakage (week k's out-of-sample
 *       inputs, for the chance maps, the level factors, the ratio and slope maps and the range maps, do not move when
 *       week k's outcomes do, and the leak mutation is caught); intervals: every one has width, an independent week
 *       resample reproduces one, a player-row resample gives a different width, and a copy that stops resampling is caught
 *   (i) recounts made here, independently of the module: the raw Brier score of the chance of starting, and the raw 80%
 *       coverage of the random elevens (a tie at the edge split by the simulated mass), from the block's own points
 *   (j) the ledger: append is idempotent, accepts a PRE without certainty and one with it, logs a corrected republish,
 *       logs a league only when the forecast's own place now matches the block's league, settles a claim on the two
 *       rosters' elevens; scoring a finished week settles every row due from the block, with an outcome or, for a claim's
 *       land odds, a void with its reason, each stamped (both states planted in every run: the sheet lodged as published and
 *       a claim never lodged; an unstamped void, a void on any other row and a row left open are caught), an unfinished
 *       week fills none, scores one row per match in each series, never pools Classic with Draft (a pooling copy is caught)
 *   (k) the conformance fixes (30 Nov 2026): a claim not lodged as written is void, not a miss; the armband settles on the two
 *       sides; December's first-place chances are logged raw and calibrated; pRaw beside p; the summary per series and
 *       horizon with its reference, a week-jackknife SE and "too few to say" under eight weeks; the top-rated elevens' ranges
 *       recounted (its mutation on the smallest window, from four weeks up, where the widened figure is not the plain one);
 *       the two range rows scoped; the land-odds row and the helper the screens print. Each with a mutation.
 * No frozen live values: every expectation is derived from the block or from the object under test. Nothing here prints
 * or stores a manager's personal name; (f) checks the two files for the one the block carries.
 * ================================================================================================================ */
{
  const CALP = path.join(ROOT, "pipeline", "calibration.cjs"), LEDP = path.join(ROOT, "pipeline", "score_ledger.cjs");
  const CALJ = path.join(ROOT, "data", "calibration.json"), LEDJ = path.join(ROOT, "data", "forecast_ledger.json");
  const have = fs.existsSync(CALP) && fs.existsSync(LEDP) && fs.existsSync(CALJ) && fs.existsSync(LEDJ) && !!block;
  ok("(f) pipeline/calibration.cjs, pipeline/score_ledger.cjs, data/calibration.json and data/forecast_ledger.json are present", have);
  if (have) {
    const CAL = require(CALP), LED = require(LEDP), E = require(ENGINE), B = require(BACKTEST);
    const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), "calibration2-"));
    const t0 = Date.now(), R = CAL.build({ root: ROOT, keep: true }), secs = (Date.now() - t0) / 1000;
    const W = R._debug.weeks;
    ok("(f) the full scorecard runs inside its 90 s budget (" + secs.toFixed(1) + " s, " + R.rows.length + " rows on " + R.window.weeks + " weeks)", secs < 90 && R.rows.length >= 12, secs + " s");

    /* (f) shape */
    const VERD = ["within error", "corrected", "off", "cannot be scored yet"], METH = ["identity", "linear", "isotonic", "beta", "spread", "conformal", "none"];
    const ivOk = (b) => b === null || (b && [b.v, b.lo, b.hi].every(Number.isFinite));
    const badShape = R.rows.filter((r) => !(typeof r.id === "string" && ["both", "classic", "draft"].includes(r.game) && typeof r.what === "string" && typeof r.metric === "string" &&
      (r.target === null || Number.isFinite(r.target)) && ivOk(r.raw) && ivOk(r.cal) && r.n && Number.isInteger(r.n.weeks) && Number.isInteger(r.n.obs) && METH.includes(r.method) && VERD.includes(r.verdict) && typeof r.note === "string" && r.note.length > 20));
    ok("(f) every row carries id, game, what, metric, target, raw {v, lo, hi}, cal or null, n {weeks, obs}, method, verdict and a note (" + R.rows.length + " rows)", badShape.length === 0, badShape.map((r) => r.id).join(" · "));
    const ids = R.rows.map((r) => r.id), want = ["ep-level-all", "ep-level-gk", "ep-level-def", "ep-level-mid", "ep-level-fwd", "ep-level-fringe", "ep-slope", "ep-slope-start", "ep-top15", "ep-top-attack", "ep-armband",
      "p-start", "p-60", "p-play", "p-cs", "match-odds", "p-big6", "p-big10", "range-random", "range-best", "range-top", "land-odds"];
    ok("(f) every kind of row is there, each once (" + want.length + " ids)", want.every((i) => ids.filter((x) => x === i).length === 1) && new Set(ids).size === ids.length, want.filter((i) => !ids.includes(i)).join(","));
    ok("(f) window, seed, hash, maps, ledger and limits are in the contract's shape",
      R.window.from === W[0].k && R.window.to === W[W.length - 1].k && R.window.weeks === W.length && R.window.to === block.gw.lastDone && Number.isInteger(R.seed) && typeof R.hash === "string" &&
      ids.every((i) => R.maps[i] && typeof R.maps[i].method === "string" && R.maps[i].params && R.maps[i].fittedOn && Number.isInteger(R.maps[i].fittedOn.weeks)) &&
      ["rows", "resolved", "note"].every((k) => k in R.ledger) && "brier" in R.ledger && "coverage80" in R.ledger && Array.isArray(R.limits) && R.limits.length >= 8 && R.limits.every((s) => typeof s === "string" && s.length > 20),
      JSON.stringify(R.window));
    const holds = (rows) => rows.filter((r) => [r.raw, r.cal].some((b) => b && !(b.lo <= b.v && b.v <= b.hi)));
    const outside = holds(R.rows);
    const planted = clone(R.rows); planted[0].raw.lo = planted[0].raw.v + 0.01;
    ok("(f) every interval holds its own point estimate (" + R.rows.length * 2 + " intervals checked); mutation: a row with its point below its interval is caught", outside.length === 0 && holds(planted).length === 1, outside.map((r) => r.id).join(" · "));
    const inside = (t, b) => !!b && b.lo <= t && t <= b.hi;
    const vbad = R.rows.filter((r) => r.target !== null && r.raw && ((r.verdict === "within error") !== inside(r.target, r.raw) || (r.verdict === "corrected" && !inside(r.target, r.cal)) || (r.verdict === "off" && (inside(r.target, r.raw)))));
    ok("(f) every verdict follows the rule: within error exactly when the target sits in the raw interval; corrected only when it sits in the corrected one", vbad.length === 0, vbad.map((r) => r.id + " " + r.verdict).join(" · "));
    const binRows = R.rows.filter((r) => /^p-/.test(r.id));
    ok("(f) a recalibration map is kept only by the rule: identity unless it beats identity out of sample by more than one standard error on at least 6 weeks and 300 observations",
      binRows.every((r) => r.method === "identity" || (r.n.weeks >= 6 && r.n.obs >= 300 && R.maps[r.id].params.selection.gain > R.maps[r.id].params.selection.se)) && binRows.every((r) => (r.method === "identity") === (r.cal === null)),
      binRows.map((r) => r.id + ":" + r.method).join(" · "));
    const MINW = CAL.MIN_WEEKS, MINN = CAL.MIN_OBS;
    const ungated = R.rows.filter((r) => !["identity", "none"].includes(r.method) && !(r.n.weeks >= MINW && r.n.obs >= MINN));
    ok("(f) the minimum-sample rule holds on every row, not only the chances: a map (and a corrected figure) only on at least " + MINW + " weeks and " + MINN + " observations; identity and none carry no corrected figure",
      ungated.length === 0 && R.rows.every((r) => !["identity", "none"].includes(r.method) || r.cal === null), ungated.map((r) => r.id + " " + r.method).join(" · "));
    const fb = ["p-start", "p-play"].map((i) => R.rows.find((r) => r.id === i));
    ok("(f) no map is offered on the flag-blind chance of starting or of playing (fitted here a map has the wrong sign for the forecasts as issued); the fitted map is kept apart under flagBlindOnly and the note says so",
      fb.every((r) => r && r.method === "identity" && r.cal === null && R.maps[r.id].params.flagBlindOnly && /No map offered/.test(r.note)), fb.map((r) => r && r.id + ":" + r.method).join(" "));
    const ledKeys = Object.keys(R.ledger).sort().join(","), ledOk = (Lg) => Object.keys(Lg).sort().join(",") === "brier,coverage80,note,resolved,rows,series" && Array.isArray(Lg.series) &&
      Lg.series.every((x) => typeof x.series === "string" && ["classic", "draft"].includes(x.game) && typeof x.say === "string" && Number.isInteger(x.logged) && Number.isInteger(x.scored) && Number.isInteger(x.weeks));
    ok("(f) every note, the ledger note and every limit fit the card (at most 400 characters), and the ledger summary carries the contract's keys plus series, an array of per-series lines (" + ledKeys + "; " + (R.ledger.series || []).length + " series); mutation: a planted extra key is caught",
      R.rows.every((r) => r.note.length <= 400) && R.ledger.note.length <= 400 && R.limits.every((l) => l.length <= 400) && ledOk(R.ledger) && !ledOk(Object.assign({ extra: 1 }, R.ledger)) && (R.ledger.series || []).length > 0,
      R.rows.filter((r) => r.note.length > 400).map((r) => r.id + " " + r.note.length).concat(R.limits.filter((l) => l.length > 400).map((l) => l.slice(0, 40))).join(" · "));
    const fileObj = readJson(CALJ);
    ok("(f) the committed file carries the contract's at (the block's own time, so two runs give the same bytes) and no ms",
      !!fileObj && fileObj.at === block.asOf && ISO_RE.test(String(fileObj.at).replace(/\.\d+Z$/, "Z")) && !("ms" in fileObj) && typeof R.at === "string" && Number.isFinite(R.ms), String(fileObj && fileObj.at));
    const txt = fs.readFileSync(CALJ, "utf8") + fs.readFileSync(LEDJ, "utf8"), mgr = block.classic && block.classic.mgr;
    ok("(f) neither file carries the manager's personal name (read from the block, not typed here)", !!mgr && mgr.split(/\s+/).every((w) => w.length < 3 || txt.indexOf(w) < 0), "");
    const toEngine = fs.readFileSync(path.join(ROOT, "pipeline", "export.js"), "utf8") + fs.readFileSync(ENGINE, "utf8");
    ok("(f) nothing is applied to the solver's inputs: the engine and the export never read calibration.json or the ledger", !/calibration\.json|forecast_ledger/.test(toEngine), "");

    /* (g) determinism */
    const fresh = CAL.stable(R), committed = fs.readFileSync(CALJ, "utf8");
    ok("(g) the committed data/calibration.json is byte for byte what a fresh run writes (two runs, two processes, identical bytes; " + committed.length + " bytes)", fresh === committed,
      "differs at char " + [...fresh].findIndex((c, i) => c !== committed[i]));
    const small = { root: ROOT, weeks: W.slice(-4).map((w) => w.k), nsim: 200, nrand: 20, nbest: 10 };
    const s1 = CAL.stable(CAL.build(small)), s2 = CAL.stable(CAL.build(small));
    /* E-233 (4 Dec 2026): the guard behind (f)'s 400 characters. A note carries the block's figures, so its length moves
       with the data (ep-level-gk reached 416 on a block that never shipped). The rule: every note, the ledger note and
       every limit fit, whatever the block says, and nothing is dropped to make them fit: what a note cannot hold is printed
       in the limits. Proved three ways: lines inside the limit come back byte for byte; every shipped note doubled, and one
       unbroken sentence three limits long, still fit and lose no text; and the real block built at half the limit keeps
       every word of every note between the note and the limits. Two copies of the builder without the guard are caught. */
    {
      const M = CAL.NOTE_MAX, MORE = CAL.NOTE_MORE, ELL = "\u2026", norm = (t) => String(t).replace(/\s+/g, " ").trim();
      const body = (n) => (n.endsWith(MORE) ? n.slice(0, -MORE.length) : n);
      const whole = (f) => { const b = body(f.note); return norm(b.endsWith(ELL) ? b.slice(0, -1) + " " + f.rest : b + " " + f.rest); };
      const notes = R.rows.map((r) => r.note).concat([R.ledger.note]).concat(R.limits);
      const kept = notes.every((n) => { const f = CAL.fitNote(n); return f.note === n && f.rest === "" && CAL.splitFit(n).length === 1 && CAL.splitFit(n)[0] === n; });
      const longOne = Array.from({ length: 3 * M / 8 }, (_, i) => "figure" + (i % 10)).join(" ") + ".";
      const worst = R.rows.map((r) => r.note + " " + r.note).concat([longOne, longOne + " " + R.rows[0].note]);
      const badW = worst.filter((n) => { const f = CAL.fitNote(n), sp = CAL.splitFit(n); return !(n.length > M && f.note.length <= M && f.note.endsWith(MORE) && f.rest.length > 0 && whole(f) === norm(n) &&
        sp.length > 1 && sp.every((x) => x.length <= M) && norm(sp.join(" ").split(ELL + " ").join(" ")) === norm(n)); });
      ok("E-233 a note, the ledger note and a limit inside " + M + " characters come back byte for byte (" + notes.length + " lines), and the worst cases (" + worst.length + ": every note doubled, one unbroken sentence of " + longOne.length + " characters) fit with no text lost",
        kept && badW.length === 0, kept ? badW.length + " bad, the first «" + (badW[0] || "").slice(0, 80) + "»" : "a line inside the limit was changed");
      const half = M / 2, joinL = (X) => norm(X.limits.join(" ").split(ELL + " ").join(" "));
      const holds = (X, R0) => { const L = joinL(X); const over = R0.rows.filter((r) => r.note.length > half);
        const lost = over.filter((r0) => { const rs = X.rows.find((x) => x.id === r0.id); if (!rs || rs.note.length > half) return true; const b = body(rs.note), cut = b.endsWith(ELL), head = norm(cut ? b.slice(0, -1) : b), full = norm(r0.note);
          return !(rs.note.endsWith(MORE) && full.indexOf(head) === 0 && L.indexOf(norm(full.slice(head.length))) >= 0 && L.indexOf("From the note on " + r0.what + " (" + r0.id + "):") >= 0); });
        return { over: over.length, lost: lost.map((r) => r.id), fits: X.rows.every((r) => r.note.length <= half) && X.ledger.note.length <= half && X.limits.every((l) => l.length <= half) }; };
      // R0 is the same build with the limit lifted out of reach, so its notes are the text as written; RH is the build at half
      const R0 = CAL.build(Object.assign({}, small, { noteMax: 1000000 })), RH = CAL.build(Object.assign({}, small, { noteMax: half })), hv = holds(RH, R0);
      const over400 = R0.rows.filter((r) => r.note.length > M).map((r) => r.id + " " + r.note.length), RS = JSON.parse(s1);
      ok("E-233 the real block built at half the limit (" + half + " characters): every note, the ledger note and every limit fit, and each of the " + hv.over + " notes that ran over keeps all its text between the note and the limits, under its own name; on four weeks " +
        over400.length + " notes run past " + M + " as written (" + over400.slice(0, 3).join(", ") + ") and the build at the card's own limit holds them too",
        hv.over > 0 && hv.fits && hv.lost.length === 0 && CAL.stable(CAL.build(small)) === s1 && RS.rows.every((r) => r.note.length <= M) && RS.limits.every((l) => l.length <= M) && RS.ledger.note.length <= M,
        hv.over + " over · fits " + hv.fits + " · lost " + hv.lost.join(" "));
      [["the builder writes the note as given, with no guard", "const f = fitNote(note, noteMax), row =", "const f = { note: note, rest: \"\" }, row =", "noguard"],
        ["the guard shortens the note and throws the rest away", "if (rest) limits.push(\"From the note on \" + r.what + \" (\" + r.id + \"): \" + rest);", "if (rest) rest.trim();", "norest"]].forEach(([name, from, to, tag]) => {
        let caught = null;
        try { const src = fs.readFileSync(CALP, "utf8"); if (src.split(from).length !== 2) throw new Error("anchor");
          const f = path.join(tmp2, "calibration_" + tag + ".cjs"); fs.writeFileSync(f, src.split(from).join(to)); const hm = holds(require(f).build(Object.assign({}, small, { noteMax: half })), R0); caught = !hm.fits || hm.lost.length > 0; } catch (e) { caught = null; }
        ok("E-233 mutation: " + name + " is caught", caught === true, String(caught));
      });
    }
    let mut = null, err = "";
    try { const src = fs.readFileSync(CALP, "utf8"), anchor = "(SEED + 104729 * k) >>> 0";
      if (src.split(anchor).length !== 2) throw new Error("anchor not found once"); const f = path.join(tmp2, "calibration_unseeded.cjs"); fs.writeFileSync(f, src.split(anchor).join("(Math.random() * 1e9) >>> 0")); mut = require(f); } catch (e) { err = e.message; }
    const m1 = mut && CAL.stable(mut.build(small)), m2 = mut && CAL.stable(mut.build(small));
    ok("(g) two in-process runs on the same block give identical bytes; mutation: a copy whose simulation seed is drawn at random gives two different files, so the comparison bites",
      s1 === s2 && !!mut && m1 !== m2, err || "");

    /* (h) maps */
    const obsStart = []; W.forEach((wk) => wk.players.forEach((x) => { if (x.prior) obsStart.push({ w: wk.w, p: x.ps, y: x.started }); }));
    const iso = CAL.fitIsotonic(obsStart.map((o) => o.p), obsStart.map((o) => o.y));
    const grid = []; for (let i = 0; i <= 100; i++) grid.push(CAL.isoPredict(iso, i / 100));
    const shuf = { x: iso.x.slice(), y: iso.y.slice() }; let a = 0, z = shuf.y.length - 1; while (a < z && shuf.y[a] === shuf.y[z]) { a++; z--; } [shuf.y[a], shuf.y[z]] = [shuf.y[z], shuf.y[a]];
    ok("(h) the isotonic map (pool-adjacent-violators on the chance of starting, " + iso.x.length + " steps) is monotone and so is every prediction on a grid of 101; mutation: the map with two steps swapped is caught",
      CAL.isMonotone(iso) && grid.every((v, i) => i === 0 || v >= grid[i - 1] - 1e-12) && iso.x.length > 2 && !CAL.isMonotone(shuf), iso.x.length + " steps");
    { // E-262: two steps averaged from the same forecast can differ in the sixteenth decimal; that is one place, not a fall. A real fall is.
      const t = { x: [0.5, 0.98 + 8e-16, 0.98 + 3e-16], y: [0.1, 0.6, 0.9] }, back = { x: [0.5, 0.98, 0.97], y: [0.1, 0.6, 0.9] };
      ok("(h) two steps at one forecast, apart only by rounding, are monotone; mutation: a step a hundredth back is caught", CAL.isMonotone(t) && t.x[2] < t.x[1] && !CAL.isMonotone(back), ""); }
    const kept = Object.keys(R.maps).filter((k) => R.maps[k].method === "isotonic");
    ok("(h) and every isotonic map the scorecard keeps is monotone (" + kept.length + " kept)", kept.every((k) => CAL.isMonotone(R.maps[k].params)), kept.join(","));
    const three = CAL.build({ root: ROOT, weeks: W.slice(0, 3).map((w) => w.k), nsim: 300, nrand: 20, nbest: 10 });
    const thin = three.rows;
    const loose = CAL.build({ root: ROOT, weeks: W.slice(0, 3).map((w) => w.k), nsim: 300, nrand: 20, nbest: 10, minWeeks: 0, minObs: 0 }).rows.filter((r) => !["identity", "none"].includes(r.method));
    ok("(h) a three-week block gives identity (or none) and no corrected figure in every row, the ranges and expected-points rows included (" + thin.length + " rows); mutation: with the minimum-sample rule switched off the same three weeks keep a map (" + loose.map((r) => r.id + " " + r.method).join(", ") + ")",
      thin.length >= 15 && thin.every((r) => ["identity", "none"].includes(r.method) && r.cal === null) && loose.some((r) => /^range-|^ep-/.test(r.id)) && loose.some((r) => /^p-/.test(r.id)), thin.filter((r) => !["identity", "none"].includes(r.method)).map((r) => r.id + " " + r.method).join(","));
    const h = 4, flip = obsStart.map((o) => (o.w === h ? { w: o.w, p: o.p, y: 1 - o.y } : o));
    const same = (u, v) => obsStart.every((o, i) => o.w !== h || Math.abs(u[i] - v[i]) < 1e-12);
    const clean = ["platt", "beta", "isotonic"].every((m) => same(CAL.lowoPredict(obsStart, W.length, m), CAL.lowoPredict(flip, W.length, m)));
    const leaky = ["platt", "beta", "isotonic"].filter((m) => !same(CAL.lowoPredict(obsStart, W.length, m, { leak: true }), CAL.lowoPredict(flip, W.length, m, { leak: true })));
    ok("(h) no leakage: week " + W[h].k + "'s leave-one-week-out figures do not move when its own outcomes are reversed, for all three maps; mutation: with the week wrongly kept in its own fit they move (" + leaky.join(", ") + ")",
      clean && leaky.length === 3, "clean " + clean + " leaky " + leaky.join(","));
    { // the level factors, the ratio and slope maps and the range maps: week h's inputs from the other weeks only
      const same2 = (a, b) => JSON.stringify(a) === JSON.stringify(b), hh = 4;
      const posSums = W.map((wk) => { const s = {}; [1, 2, 3, 4].forEach((q) => { s[q] = [0, 0]; }); wk.players.forEach((x) => { if (x.pp >= 0.5) { s[x.pos][0] += x.pts; s[x.pos][1] += x.ep; } }); return s; });
      const posMoved = clone(posSums); [1, 2, 3, 4].forEach((q) => { posMoved[hh][q][0] = posMoved[hh][q][0] * 2 + 7; });
      const pairs = W.map((wk) => { const t = wk.players.filter((x) => x.pos >= 3).sort((a, b) => b.ep - a.ep || a.id - b.id).slice(0, 5); return [t.reduce((a, x) => a + x.pts, 0), t.reduce((a, x) => a + x.ep, 0)]; });
      const pairsMoved = clone(pairs); pairsMoved[hh][0] += 40;
      const sums = W.map((wk) => { const v = [0, 0, 0, 0, 0]; (wk.startRows || []).forEach((x) => { v[0] += 1; v[1] += x.ep; v[2] += x.pts; v[3] += x.ep * x.ep; v[4] += x.ep * x.pts; }); return v; });
      const sumsMoved = clone(sums); sumsMoved[hh][2] += 300; sumsMoved[hh][4] += 300 * 6;
      const zAll = W.map((wk) => (wk.sim ? wk.sim.random : []).map((t) => (t.sd > 0 ? (t.y - t.m) / t.sd : 0))), zMoved = zAll.map((Z, w) => (w === hh ? Z.map((z) => z + 1.5) : Z));
      const fits = [["level factors", (o, m) => CAL.levelFactors(m ? posMoved : posSums, hh, o)], ["ratio map", (o, m) => CAL.ratioFit(m ? pairsMoved : pairs, hh, o)],
        ["slope map", (o, m) => CAL.slopeFit(m ? sumsMoved : sums, hh, o)], ["spread factor and conformal quantiles", (o, m) => CAL.rangeFit(m ? zMoved : zAll, hh, o)]];
      const held = fits.filter(([, f]) => same2(f({}, false), f({}, true))).map(([n]) => n), moved = fits.filter(([, f]) => !same2(f({ leak: true }, false), f({ leak: true }, true))).map(([n]) => n);
      ok("(h) no leakage in the other maps: week " + W[hh].k + "'s level factors, ratio map (the top-fifteen, attackers and armband factor), slope map and range map (spread factor, conformal quantiles) do not move when its outcomes move (" + held.join(", ") + "); mutation: with the week kept in its own fit all four move",
        held.length === 4 && moved.length === 4, "held " + held.join(",") + " · moved " + moved.join(","));
      // and the scorecard really scores each week with the fit that left it out: its out-of-sample figures recomputed here
      let cin = 0, cn = 0; W.forEach((wk, h) => { const F = CAL.rangeFit(zAll, h, {}); (wk.sim ? wk.sim.random : []).forEach((t) => { cn++; const lo = t.m + F.k * (t.q[1] - t.m), hi = t.m + F.k * (t.q[5] - t.m); if (t.y >= lo - 1e-9 && t.y <= hi + 1e-9) cin++; }); });
      let A = 0, E2 = 0; pairs.forEach((u, h) => { A += u[0]; E2 += CAL.ratioFit(pairs, h, {}) * u[1]; });
      const ms = [0, 0, 0, 0, 0]; W.forEach((wk, h) => { const f = CAL.slopeFit(sums, h, {}); (wk.startRows || []).forEach((x) => { const q = f.a + f.b * x.ep; ms[0] += 1; ms[1] += q; ms[2] += x.pts; ms[3] += q * q; ms[4] += q * x.pts; }); });
      const slope = (ms[4] - ms[1] * ms[2] / ms[0]) / (ms[3] - ms[1] * ms[1] / ms[0]);
      let ma = 0, me2 = 0; W.forEach((wk, h) => { const f = CAL.levelFactors(posSums, h, {}); wk.players.forEach((x) => { if (x.pp >= 0.5 && x.pos === 3) { ma += x.pts; me2 += x.app + f[3] * (x.ep - x.app); } }); });
      const got = { spread80: R.maps["range-random"].params.coverage.spread["80"], attack: R.maps["ep-top-attack"].params.outOfSample.v, slope: R.maps["ep-slope-start"].params.outOfSample.v, mid: R.maps["ep-level-mid"].params.outOfSample.v };
      const mine2 = { spread80: cin / cn, attack: A / E2, slope, mid: ma / me2 };
      ok("(h) the scorecard scores each week with the fit that left it out: its out-of-sample spread coverage, attackers' factor, starters' slope map and midfield level, recomputed here week by week, agree (" +
        Object.keys(got).map((k) => k + " " + got[k] + " v " + mine2[k].toFixed(4)).join(", ") + "); a call site fitted on every week would differ",
        Object.keys(got).every((k) => Math.abs(got[k] - mine2[k]) < 6e-5), JSON.stringify(mine2));
    }
    { // intervals: width, an independent week resample, the clustering, and a copy that stops resampling
      const flat = R.rows.filter((r) => !(r.raw.hi > r.raw.lo) || (r.cal && !(r.cal.hi > r.cal.lo)));
      let x = 0x9E3779B9 >>> 0; const xs = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
      const tCF = (df) => { const z = 1.6449; return z + (z * z * z + z) / (4 * df) + (5 * Math.pow(z, 5) + 16 * z * z * z + 3 * z) / (96 * df * df); }, fW = tCF(W.length - 1) / 1.6449;
      const wk = (pos) => W.map((w) => { let a = 0, e = 0; w.players.forEach((p) => { if (p.pp >= 0.5 && (!pos || p.pos === pos)) { a += p.pts; e += p.ep; } }); return [a, e]; });
      const pct = (vals) => { vals.sort((a, b) => a - b); const q = (f) => { const i = (vals.length - 1) * f, lo = Math.floor(i); return vals[lo] + (vals[Math.ceil(i)] - vals[lo]) * (i - lo); }; return [q(0.05), q(0.95)]; };
      const weekBoot = (pw) => { const out = []; for (let b = 0; b < 4000; b++) { let a = 0, e = 0; for (let i = 0; i < pw.length; i++) { const u = pw[Math.floor(xs() * pw.length)]; a += u[0]; e += u[1]; } out.push(a / e); } return pct(out); };
      const allW = wk(null), v0 = allW.reduce((s, u) => s + u[0], 0) / allW.reduce((s, u) => s + u[1], 0), [l0, h0] = weekBoot(allW), mine = [v0 - fW * (v0 - l0), v0 + fW * (h0 - v0)], row = R.rows.find((r) => r.id === "ep-level-all");
      // defenders who started, forecast with the start given (calib_result2's population, where player-weeks cluster most)
      const defW = W.map((w) => { let a = 0, e = 0; (w.startRows || []).forEach((p) => { if (p.pos === 2) { a += p.pts; e += p.ep; } }); return [a, e]; }), [dl, dh] = weekBoot(defW), defRows = [];
      W.forEach((w) => (w.startRows || []).forEach((p) => { if (p.pos === 2) defRows.push([p.pts, p.ep]); }));
      const rowB = []; for (let b = 0; b < 1000; b++) { let a = 0, e = 0; for (let i = 0; i < defRows.length; i++) { const u = defRows[Math.floor(xs() * defRows.length)]; a += u[0]; e += u[1]; } rowB.push(a / e); } const [rl, rh] = pct(rowB);
      let mut = null, err = ""; try { const src = fs.readFileSync(CALP, "utf8"), anchor = "row[i] = Math.floor(r() * W);"; if (src.split(anchor).length !== 2) throw new Error("anchor not found once");
        const f = path.join(tmp2, "calibration_noresample.cjs"); fs.writeFileSync(f, src.split(anchor).join("row[i] = i;")); mut = require(f); } catch (e) { err = e.message; }
      const mr = mut && mut.build({ root: ROOT, weeks: W.slice(-4).map((w) => w.k), nsim: 200, nrand: 20, nbest: 10 }).rows, mflat = mr ? mr.filter((r) => !(r.raw.hi > r.raw.lo)).length : 0;
      ok("(h) every interval has width (" + R.rows.length + " rows); an independent week resample here (another generator, the same t allowance) gives ep-level-all " + mine.map((v) => v.toFixed(3)).join("–") + " against the row's " + row.raw.lo + "–" + row.raw.hi +
        "; defenders who started: 90% width " + (dh - dl).toFixed(3) + " resampling weeks against " + (rh - rl).toFixed(3) + " resampling player-weeks, so weeks are the unit that matters; mutation: a copy that stops resampling collapses " + mflat + " of " + (mr ? mr.length : 0) + " intervals and is caught",
        flat.length === 0 && Math.abs(mine[0] - row.raw.lo) < 0.005 && Math.abs(mine[1] - row.raw.hi) < 0.005 && Math.abs((dh - dl) - (rh - rl)) / (dh - dl) > 0.1 && !!mr && mflat > mr.length / 2,
        err || flat.map((r) => r.id).join(","));
    }

    /* (i) independent recounts */
    { const live = E.create(block, { noCalib: true }), fixedK = { ka: live.calib.ka, kd: live.calib.kd }; let n = 0, s = 0;
      W.forEach((wk) => { const D = B.truncate(block, wk.k), M = E.create(D, { fixedK, noCalib: true });
        D.players.forEach((q) => { if (q.mins <= 0 || !M.fx(q.t, wk.k).length) return; let none = 1; M.parts(q, wk.k).det.forEach((d) => { none *= 1 - d.pStart; });
          const full = block.players.find((x) => x.id === q.id), hh = full.h && full.h[wk.k], y = hh && hh[5] > 0 ? 1 : 0; n++; s += (1 - none - y) * (1 - none - y); }); });
      const got = R.maps["p-start"].params.brier.raw, mine = s / n;
      ok("(i) the raw Brier score of the chance of starting, recounted here from the block (" + n + " forecasts): " + mine.toFixed(4) + " against the scorecard's " + got, Math.abs(mine - got) < 6e-5 && n === R.rows.find((r) => r.id === "p-start").n.obs, mine + " v " + got);
    }
    { const P = {}; block.players.forEach((p) => { P[p.id] = p; }); let n = 0, inn = 0, agree = 0, closedIn = 0;
      W.forEach((wk) => (wk.sim ? wk.sim.random : []).forEach((t) => {
        const hh = (id) => P[id].h && P[id].h[wk.k], pl = (id) => !!(hh(id) && hh(id)[0] > 0), pt = (id) => (hh(id) ? hh(id)[1] : 0);
        let y = 0; t.ids.xi.forEach((id) => { y += pt(id); });                         // random elevens carry no bench, so no substitution can happen
        if (t.ids.c != null && pl(t.ids.c)) y += pt(t.ids.c); else if (t.ids.v != null && pl(t.ids.v)) y += pt(t.ids.v);
        n++; if (y === t.y) agree++; if (y >= t.q[1] - 1e-9 && y <= t.q[5] + 1e-9) closedIn++;
        const lo = 0.1, hi = 0.9; inn += t.pe > t.pl ? Math.max(0, Math.min(t.pe, hi) - Math.max(t.pl, lo)) / (t.pe - t.pl) : (t.pl >= lo && t.pl <= hi ? 1 : 0); }));
      const row = R.rows.find((r) => r.id === "range-random"), cc = R.maps["range-random"].params.closedCoverage["80"];
      ok("(i) the raw 80% coverage of the random elevens, recounted here from the block's own points (" + n + " team-weeks), a tie at the range's edge split by the simulated mass: " + (inn / n).toFixed(4) + " against the scorecard's " + row.raw.v +
        "; counting the closed range " + (closedIn / n).toFixed(4) + " (the scorecard's " + cc + "), higher, as the note says; every actual score agrees (" + agree + "/" + n + ")",
        n > 0 && agree === n && Math.abs(inn / n - row.raw.v) < 6e-5 && Math.abs(closedIn / n - cc) < 6e-5 && closedIn / n > inn / n && n === row.n.obs, inn / n + " v " + row.raw.v);
    }

    /* (j) the ledger */
    { const root2 = path.join(tmp2, "root"); fs.mkdirSync(path.join(root2, "data"), { recursive: true }); fs.mkdirSync(path.join(root2, "src"));
      fs.copyFileSync(ENGINE, path.join(root2, "src", "mc_engine.js"));
      const pre = readJson(path.join(ROOT, "data", "pre.json")), plan = readJson(path.join(ROOT, "data", "plan.json")), fc = readJson(path.join(ROOT, "data", "forecast.json"));
      const o = { data: block, plan, forecast: fc };
      // the fixture's own time (1 Dec 2026): a row takes its time from PRE.at, and a row stamped at or after the deadline of
      // the gameweek it was made for is never scored, so a data/pre.json rebuilt after that deadline on a block not pulled
      // again turned this part red on correct code. The appends use a copy stamped an hour before the deadline of the block's
      // next gameweek; the committed-ledger key check below stays on data/pre.json itself (a row's key carries no time).
      const dlJ = (() => { const e = ((block.gw && block.gw.events) || []).find((x) => x && x.id === block.gw.next); return e && e.dl ? Date.parse(e.dl) : NaN; })();
      const preJ = Object.assign(clone(pre), Number.isFinite(dlJ) ? { at: new Date(dlJ - 3600000).toISOString() } : {});
      const a1 = LED.append(root2, preJ, o), bytes1 = fs.readFileSync(path.join(root2, "data", "forecast_ledger.json"), "utf8"), a2 = LED.append(root2, preJ, o), bytes2 = fs.readFileSync(path.join(root2, "data", "forecast_ledger.json"), "utf8");
      const noCert = Object.assign(clone(preJ), { hash: "test-nocert" }); delete noCert.certainty;
      const root3 = path.join(tmp2, "root3"); fs.mkdirSync(path.join(root3, "data"), { recursive: true }); fs.mkdirSync(path.join(root3, "src")); fs.copyFileSync(ENGINE, path.join(root3, "src", "mc_engine.js"));
      const a0 = LED.append(root3, noCert, o), certIn0 = LED.load(root3).rows.filter((r) => /^cert:/.test(r.id)).length;
      ok("(j) append adds today's forecasts once per (id, hash, figure and settlement) and a second append adds none, leaving the file's bytes as they were (" + a1.added + " rows from the committed PRE, with its certainty entries); a PRE without certainty is accepted too (" + a0.added + " rows, none a certainty row)",
        a1.added > 0 && a2.added === 0 && a2.total === a1.total && bytes1 === bytes2 && "certainty" in pre && a1.ledger.rows.some((r) => /^cert:/.test(r.id)) && a0.added > 0 && certIn0 === 0, a1.added + " then " + a2.added);
      const seeded = readJson(LEDJ), again = LED.rowsFrom(pre, { DATA: block, PLAN: plan, FORECAST: fc, E: require(ENGINE) }).rows;
      // The rule, restated on 1 Dec 2026 (E-193). The check held every ledger row to the day's input hash and to no outcome at
      // all, a photograph of the ledger's first day: a second refresh before the deadline put a second hash in the ledger and
      // turned it red on correct code, and the first settled gameweek would have done the same. The ledger is append-only over
      // publishes, so: (1) every row the committed PRE gives is in it by its key, and some row carries this PRE's hash;
      // (2) no key is there twice; (3) every row is a chance between 0 and 1 or an ordered range; (4) rows under an earlier
      // hash stay; (5) nothing is settled before its week: a row carries an outcome or a void only once its gameweek is done on
      // the block (a claim's land odds settle with their waiver run, as fill() says), and an outcome carries the time it was scored.
      const keysIn = (L) => new Set(L.map(LED.keyOf)), missingFrom = (L) => again.filter((r) => !keysIn(L).has(LED.keyOf(r))).length;
      const dropped = seeded.rows.filter((r) => LED.keyOf(r) !== LED.keyOf(again[0]));
      const doneGw = (block.gw && block.gw.lastDone) || 0, isLand = (r) => !!(r.resolve && r.resolve.type === "land");
      const soundRow = (r) => (Number.isFinite(r.p) ? r.p >= 0 && r.p <= 1 : !!(r.range && r.range.p10 <= r.range.p50 && r.range.p50 <= r.range.p90));
      const beforeWeek = (L) => L.filter((r) => (r.outcome != null || r.void) && !(r.resolveGw <= doneGw) && !isLand(r)).length, unstamped = (L) => L.filter((r) => r.outcome != null && r.scoredAt == null).length;
      const ledgerRule = (L) => missingFrom(L) === 0 && keysIn(L).size === L.length && L.every(soundRow) && beforeWeek(L) === 0 && unstamped(L) === 0 && L.some((r) => r.hash === pre.hash);
      const byHash = {}; seeded.rows.forEach((r) => { byHash[r.hash] = (byHash[r.hash] || 0) + 1; });
      const settledEarly = clone(seeded.rows), ahead = settledEarly.find((r) => r.resolveGw > doneGw && !isLand(r)); if (ahead) { ahead.outcome = 1; ahead.scoredAt = block.asOf || null; }
      const twice = seeded.rows.concat([clone(seeded.rows[0])]), unsound = clone(seeded.rows); { const x = unsound.find((r) => Number.isFinite(r.p)); if (x) x.p = 1.2; }
      ok("(j) the committed ledger is append-only over publishes: it holds every row append writes from the committed data/pre.json (" + again.length + " of " + seeded.rows.length + " rows; by input hash " + Object.keys(byHash).map((h) => String(h).slice(0, 6) + " " + byHash[h]).join(", ") + "; this PRE's is " + String(pre.hash).slice(0, 6) + "), each key once, every row a sound chance or range, and nothing settled before its week (GW" + doneGw + " is the last done); mutations: one of today's rows taken out (" + missingFrom(dropped) + " missing), a row settled before its week, a key written twice, a chance above 1",
        ledgerRule(seeded.rows) && missingFrom(dropped) === 1 && !ledgerRule(dropped) && !!ahead && !ledgerRule(settledEarly) && !ledgerRule(twice) && !ledgerRule(unsound), seeded.rows.length + " v " + again.length);
      const g = block.gw.next, me = block.draft.me, mt = block.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)), opp = mt && (mt.a === me ? mt.b : mt.a), w0 = plan.plan.weeks[0];
      const P = {}; block.players.forEach((p) => { P[p.id] = p; });
      const withCert = Object.assign(clone(preJ), { hash: "test-cert", certainty: { entries: {
        ["d-h2h-" + g]: { ok: true, game: "draft", kind: "h2h", a: me, b: opp, p: 0.7, basis: { weeks: [g] } },
        ["c-armband-" + g]: { ok: true, game: "classic", kind: "armband", a: P[w0.cap].n, b: P[w0.vice].n, p: 0.55, basis: { weeks: [g] } },
        "c-wc-nowfh-season": { ok: true, game: "classic", kind: "wildcard", a: "now", b: "plan", p: 0.6, basis: { weeks: [g] } },
        "d-assault": { ok: false, game: "draft", p: 0.5 } } } });
      const a3 = LED.append(root2, withCert, o), L3 = LED.load(root2), cert = L3.rows.filter((r) => /^cert:/.test(r.id) && r.hash === "test-cert");
      ok("(j) with PRE.certainty present, the entries that settle on points are logged (" + cert.map((r) => r.id).join(", ") + ") and the season one and the failed one are not",
        cert.length === 2 && cert.some((r) => r.id === "cert:d-h2h-" + g) && cert.some((r) => r.id === "cert:c-armband-" + g) && a3.skipped.some((s) => /c-wc-nowfh-season/.test(s)), a3.skipped.join(" · "));
      // a finished week: the block with GW g played, a win for me, the captain outscoring the vice
      const done = clone(block); done.gw.lastDone = g; done.asOf = "2026-12-08T00:00:00Z";
      const dm = done.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)); dm.fin = true; if (dm.a === me) { dm.ap = 50; dm.bp = 40; } else { dm.ap = 40; dm.bp = 50; }
      const DP = {}; done.players.forEach((p) => { DP[p.id] = p; }); DP[w0.cap].h = DP[w0.cap].h || {}; DP[w0.cap].h[g] = [90, 9, 0, 0, 0, 1, 1, 0, 0, 0]; DP[w0.vice].h = DP[w0.vice].h || {}; DP[w0.vice].h[g] = [90, 2, 0, 0, 0, 1, 0, 0, 0, 0];
      /* E-311 (31 Dec 2026, E-193's class). The finished week needs what a finished week has. The block of a week still to come
         carries no Classic row for it, and a Classic head-to-head or cup match settles from the matchup feed (score_ledger.cjs,
         E-259), which no block had asked of this fixture before the GW19 one. Both are planted: a row where the block has none,
         and a won match for every such row due. */
      if (!done.classic.gws.some((x) => x.gw === g)) { const l = done.classic.gws[done.classic.gws.length - 1]; done.classic.gws.push(Object.assign(clone(l), { gw: g, total: l.total + 60 })); }
      const XD = { LIVE: { matchupFeed: { h2h: [], cups: [] } } };
      LED.load(root2).rows.filter((r) => r.resolve && r.resolve.type === "classic-match").forEach((r) => { const cup = r.resolve.kind === "cup";
        XD.LIVE.matchupFeed[cup ? "cups" : "h2h"].push({ id: r.resolve.league, league: r.resolve.league, rows: [{ event: r.resolve.gw, opp: r.resolve.opp, done: true, result: "W" }] }); });
      const early = LED.score(root2, block), filled = LED.fill(LED.load(root2), done, XD), byId = {}; filled.rows.forEach((r) => { byId[r.id + "|" + r.hash] = r; });
      const at = (id, hs) => byId[id + "|" + (hs || pre.hash)];
      const due = filled.rows.filter((r) => r.resolveGw <= g), notDue = filled.rows.filter((r) => r.resolveGw > g);
      const S = LED.summarise(filled, done);
      // one row per match (event) in each series (the row's kind) and horizon, recounted here: the unconditional row first, the
      // latest of them whatever input hash it was published under; the raw win chance and the certainty entry for one match are
      // two series, each scored. Restated (E-193) when a refresh under a second hash before the deadline stopped counting twice
      // (E-229's open finding): the recount keyed on the hash was the defect's own rule.
      const pick = {}; filled.rows.filter((r) => r.outcome != null && Number.isFinite(r.p)).forEach((r) => { const k = r.game + "|" + (r.event || r.id) + "|" + r.kind + "|" + (r.resolveGw - LED.madeOf(r, done)), pr = r.cond ? 2 : 1;
        if (pr < 2 && (!pick[k] || pr < pick[k].pr || (pr === pick[k].pr && String(r.at) > String(pick[k].r.at)))) pick[k] = { pr, r }; });
      const brierOf = (g) => { const L = Object.values(pick).filter((x) => x.r.game === g).map((x) => x.r); return L.length ? L.reduce((s, r) => s + (r.p - r.outcome) * (r.p - r.outcome), 0) / L.length : null; };
      const mineD = brierOf("draft"), mineC = brierOf("classic"), P2 = filled.rows.filter((r) => r.outcome != null && Number.isFinite(r.p)), pooled = P2.reduce((s, r) => s + (r.p - r.outcome) * (r.p - r.outcome), 0) / P2.length;
      /* The settlement rule, restated on 11 Dec 2026 (E-193's class). The check asked for an outcome on every row due in the
         finished week and for resolved === due. That is the rule of a week with no claim's land odds due in it, which is every
         state the fixture had met: the first claims sheet published before its waiver run (GW15) put land rows in the
         fixture's finished week, the fixture's block holds no run for that week, and fill() settles them as it should, void
         "claim_not_lodged", stamped, counted apart (score_ledger.cjs header). The check read that as rows left unscored.
         What must hold in every state:
           · every row due is settled exactly one way: an outcome, or a void; never neither and never both;
           · a void is a claim's land odds only, with one of the two reasons the ledger gives; no other row is ever void;
           · whichever it is, it is stamped with the block's time;
           · every later row is untouched: no outcome, no void, no stamp;
           · the summary's resolved and voided counts are the two counts made here, and together they are the rows due.
         Both states are then planted in every run, so the rule bites whichever one the day's ledger is in: the sheet lodged
         as published (nothing void: the check as it stood, verbatim) and a claim never lodged (void). */
      const VOID_WHY = ["claim_not_lodged", "claim_order_changed"], hasOut = (r) => r.outcome != null && Number.isFinite(r.outcome), isVoid = (r) => r.void != null;
      /* 29 Dec 2026 (E-288, E-193's class again). The fixture's finished week is the block's next gameweek, and GW18 is the last
         week of December, so December's first-place rows fell due in the fixture for the first time. They settle from the
         league's month table, which the fixture's block does not carry (no published block has yet): fill() leaves them open,
         as score_ledger.cjs says it will ("each waits until the block carries the league's month table"), and summarise()
         counts them as past their week. The rule above read them as rows left unscored. Restated: a month row that is due
         waits, with no outcome, no void and no stamp, while the block carries no table for exactly its month, and is in
         neither of the summary's two counts; once the block carries the table it settles like any other row. Both states
         are planted in every run, at the end of this part. */
      const isMonth = (r) => !!(r.resolve && r.resolve.type === "classic-league-month");
      const monthHeld = (r, D) => { const L = ((D.classic && D.classic.leagues) || []).find((x) => x.id === r.resolve.id), M = L && L.month; return !!(M && M.from === r.resolve.from && M.to === r.resolve.to && Number.isFinite(M.rank)); };
      const waits = (r, D) => isMonth(r) && !monthHeld(r, D);
      const settleFaults = (rows, D, Sm) => { const f = [], dueR = rows.filter((r) => r.resolveGw <= g);
        dueR.forEach((r) => { if (waits(r, D)) { if (hasOut(r) || isVoid(r) || r.scoredAt != null) f.push({ code: "waited", id: r.id }); return; }
          if (hasOut(r) === isVoid(r)) f.push({ code: hasOut(r) ? "both" : "open", id: r.id });
          else if (isVoid(r) && !(isLand(r) && VOID_WHY.includes(r.void))) f.push({ code: "void", id: r.id });
          if ((hasOut(r) || isVoid(r)) && r.scoredAt !== D.asOf) f.push({ code: "stamp", id: r.id }); });
        rows.filter((r) => r.resolveGw > g).forEach((r) => { if (r.outcome !== null || isVoid(r) || r.scoredAt != null) f.push({ code: "early", id: r.id }); });
        const nOut = dueR.filter(hasOut).length, nVoid = dueR.filter(isVoid).length, nWait = dueR.filter((r) => waits(r, D) && !hasOut(r) && !isVoid(r)).length;
        if (Sm.resolved !== nOut || Sm.voided !== nVoid || Sm.resolved + Sm.voided !== dueR.length - nWait) f.push({ code: "count", id: "summary " + Sm.resolved + " resolved + " + Sm.voided + " void against " + nOut + " + " + nVoid + " of " + dueR.length + " due, " + nWait + " waiting on a month table" });
        return f; };
      const codesOf = (f) => f.map((x) => x.code).filter((c, i, a) => a.indexOf(c) === i).sort().join(","), sayF = (f) => f.slice(0, 6).map((x) => x.code + " " + x.id).join(" · ");
      const jf = settleFaults(filled.rows, done, S), nOutJ = due.filter(hasOut).length, voidJ = due.filter(isVoid), waitJ = due.filter((r) => waits(r, done)).length;
      ok("(j) scoring a finished week settles every row that is due, from the block — the head-to-heads " + (at("h2h-" + g) || {}).outcome + ", the certainty pair " + (at("cert:d-h2h-" + g, "test-cert") || {}).outcome + ", the armband " + (at("cert:c-armband-" + g, "test-cert") || {}).outcome +
        " — each with an outcome, or for a claim's land odds a void with its reason (" + due.length + " due: " + nOutJ + " with an outcome, " + voidJ.length + " void" + (voidJ.length ? ", " + voidJ.map((r) => r.void).filter((c, i, a) => a.indexOf(c) === i).join(" and ") + ": the fixture's week holds no waiver run" : "") +
        (waitJ ? "; " + waitJ + " more wait, a month's first-place rows on a block that carries no month table" : "") +
        "), each stamped with the block's time; every later week is untouched (" + notDue.length + " later); the summary's resolved and voided counts are these and add up to the rows due",
        early.resolved === 0 && at("h2h-" + g).outcome === 1 && at("assault-h2h-" + g + "-now").outcome === 1 && at("cert:d-h2h-" + g, "test-cert").outcome === 1 && at("cert:c-armband-" + g, "test-cert").outcome === 1 &&
        jf.length === 0 && due.length > 0 && notDue.length > 0,
        sayF(jf) + " " + JSON.stringify(S).slice(0, 300));
      { // the two states, planted. A is the claims of the fixture's week lodged exactly as the sheet wrote them (or, when the day's
        // ledger holds no claim due, one planted claim lodged as written): nothing is void, so the check as it stood holds verbatim.
        // B is a waiver run in which he lodged another claim: every land row due is void, with its reason and its stamp.
        const A1 = 9101, B1 = 9102, X1 = 9103, Y1 = 9104, ledNow = LED.load(root2), dueLand = ledNow.rows.filter((r) => r.resolveGw <= g && isLand(r));
        const plantedRow = { id: "land-" + g + "-planted", at: preJ.at, hash: "test-plant", game: "draft", kind: "waiver-land", event: "land-" + g + "-planted", cond: null, resolveGw: g, p: 0.8, ref: 0.75, outcome: null, scoredAt: null, resolve: { type: "land", gw: g, add: A1, drop: B1, order: 1, me } };
        const withSheet = dueLand.find((r) => Array.isArray(r.resolve.sheet));
        const lines = withSheet ? withSheet.resolve.sheet : dueLand.length ? dueLand.slice().sort((x, y) => x.resolve.order - y.resolve.order).map((r) => [r.resolve.add, r.resolve.drop]).filter((l, i, a) => a.findIndex((m) => m[0] === l[0] && m[1] === l[1]) === i) : [[A1, B1]];
        // the month rows due (29 Dec 2026, E-288): the planted runs carry the table of the latest month due, first place in one
        // league and not in the others, so those rows settle here and the two checks below stand as they were written; on a
        // block with no table they wait, which the last two checks of this part plant
        const monthDue = ledNow.rows.filter((r) => r.resolveGw <= g && isMonth(r)), lastTo = monthDue.length ? Math.max.apply(null, monthDue.map((r) => r.resolve.to)) : null;
        const withMonths = (D0) => { const d = clone(D0), seen = {}; let k = 0; monthDue.filter((r) => r.resolve.to === lastTo).forEach((r) => { if (seen[r.resolve.id]) return; seen[r.resolve.id] = true;
          const bl = ((d.classic && d.classic.leagues) || []).find((x) => x.id === r.resolve.id); if (bl) { bl.month = { from: r.resolve.from, to: r.resolve.to, rank: k === 0 ? 1 : k + 2 }; k++; } }); return d; };
        // (E-291) a month row may wait in a planted run only where the run could not plant its table: an earlier month, or a league the block does not hold
        const strayWait = (rows, D) => rows.filter((r) => waits(r, D) && r.resolve.to === lastTo && ((D.classic && D.classic.leagues) || []).some((x) => x.id === r.resolve.id)).length;
        const run = (list) => { const d = withMonths(done); d.draft.tx = list.map(([i, o2, ok2]) => ({ at: "x", gw: g, who: me, in: i, out: o2, kind: "w", ok: ok2 })); d.draft.waiverRuns = [g - 1, g]; return d; };
        const rowsA = () => clone(ledNow.rows).concat(dueLand.length ? [] : [clone(plantedRow)]), rowsB = () => clone(ledNow.rows).concat([clone(plantedRow)]);
        const doneA = run(lines.map((l, i) => [l[0], l[1], i === 0])), doneB = run([[X1, Y1, true]]);
        const FA = LED.fill({ v: 1, rows: rowsA() }, doneA, XD), SA = LED.summarise(FA, doneA), dueA = FA.rows.filter((r) => r.resolveGw <= g), landA = dueA.filter(isLand);
        ok("(j) planted, the sheet lodged as published (" + landA.length + " land row" + (landA.length === 1 ? "" : "s") + " on " + lines.length + " lodged line" + (lines.length === 1 ? "" : "s") + (dueLand.length ? "" : ", one of them planted: the day's ledger holds no claim due in the fixture's week") +
          "): every row due has an outcome" + (monthDue.length ? " (" + dueA.filter((r) => isMonth(r) && hasOut(r)).length + " of them a month's first-place rows, settled from the month table planted on the block" + (dueA.some((r) => waits(r, doneA)) ? "; " + dueA.filter((r) => waits(r, doneA)).length + " of an earlier month wait" : "") + ")" : "") +
          ", none is void, and the summary's resolved count is the rows due (" + SA.resolved + " of " + dueA.length + "), the check as it stood before a claim's odds were ever due",
          dueA.length > 0 && landA.length > 0 && dueA.every((r) => (waits(r, doneA) ? r.outcome === null && r.scoredAt == null : r.outcome != null && r.scoredAt === doneA.asOf)) && FA.rows.filter((r) => r.resolveGw > g).every((r) => r.outcome === null) && SA.resolved === dueA.length - dueA.filter((r) => waits(r, doneA)).length && strayWait(dueA, doneA) === 0 && SA.voided === 0 &&
          landA.every((r) => r.outcome === (r.resolve.add === lines[0][0] && r.resolve.drop === lines[0][1] ? 1 : 0)) && settleFaults(FA.rows, doneA, SA).length === 0, sayF(settleFaults(FA.rows, doneA, SA)) + " " + landA.map((r) => r.id + " " + (r.void || r.outcome)).join(", "));
        const fillB = (M) => { const F = M.fill({ v: 1, rows: rowsB() }, doneB, XD); return { F, S: M.summarise(F, doneB), faults: settleFaults(F.rows, doneB, M.summarise(F, doneB)) }; };
        const VB = fillB(LED), dueB = VB.F.rows.filter((r) => r.resolveGw <= g), landB = dueB.filter(isLand), pl = VB.F.rows.find((r) => r.id === plantedRow.id);
        ok("(j) planted, a run in which another claim was lodged: every land row due is void as not lodged, with the block's stamp and no outcome (" + landB.length + " of " + dueB.length + " due), every other row due keeps its outcome, and the rule holds with the summary counting " + VB.S.resolved + " resolved and " + VB.S.voided + " void",
          VB.faults.length === 0 && landB.length > 0 && landB.every((r) => r.void === "claim_not_lodged" && r.outcome === null && r.scoredAt === doneB.asOf) && !!pl && pl.void === "claim_not_lodged" && VB.S.voided === landB.length && VB.S.resolved === dueB.length - landB.length - dueB.filter((r) => waits(r, doneB)).length && strayWait(dueB, doneB) === 0 && VB.S.resolved > 0, sayF(VB.faults));
        // mutations, each on the planted run and each required to fail on its own fault
        let unst = null, uerr = ""; try { const src = fs.readFileSync(LEDP, "utf8"), an = "r.void = o.void; r.scoredAt = at; return;"; if (src.split(an).length !== 2) throw new Error("anchor not found once");
          const f = path.join(tmp2, "score_ledger_unstamped.cjs"); fs.writeFileSync(f, src.split(an).join("r.void = o.void; return;")); unst = fillB(require(f)); } catch (e) { uerr = e.message; }
        ok("(j) mutation: a copy that leaves a void unstamped is caught (faults: " + (unst ? codesOf(unst.faults) : "no copy") + ")", !!unst && codesOf(unst.faults) === "stamp", uerr);
        const mutRows = (fn) => { const rows = clone(VB.F.rows); fn(rows); const L = { v: 1, rows }; return settleFaults(rows, doneB, LED.summarise(L, doneB)); };
        const scoredDue = (rows) => rows.find((r) => r.resolveGw <= g && !isLand(r) && hasOut(r));
        const mVoid = mutRows((rows) => { const r = scoredDue(rows); r.outcome = null; r.void = "claim_not_lodged"; });
        const mOpen = mutRows((rows) => { const r = scoredDue(rows); r.outcome = null; r.scoredAt = null; });
        const mWhy = mutRows((rows) => { rows.find((r) => r.id === plantedRow.id).void = "because"; });
        const mBoth = mutRows((rows) => { rows.find((r) => r.id === plantedRow.id).outcome = 0; });
        const mEarly = mutRows((rows) => { const r = rows.find((x) => x.resolveGw > g); r.void = "claim_not_lodged"; r.scoredAt = doneB.asOf; });
        ok("(j) mutations: a head-to-head row voided instead of scored (" + codesOf(mVoid) + "), a row due left open (" + codesOf(mOpen) + "), a void with no reason the ledger gives (" + codesOf(mWhy) + "), a void that also carries an outcome (" + codesOf(mBoth) + ") and a later row voided before its week (" + codesOf(mEarly) + ") are each caught on their own fault",
          codesOf(mVoid) === "void" && codesOf(mOpen) === "count,open" && codesOf(mWhy) === "void" && codesOf(mBoth) === "both,count" && codesOf(mEarly) === "count,early", [mVoid, mOpen, mWhy, mBoth, mEarly].map(sayF).join(" | "));
        /* The month rows, both states planted in every run (29 Dec 2026, E-288). W: the block carries no month table, as every
           published block so far: a month row due waits, with no outcome, no void and no stamp, and is in neither of the
           summary's counts. T: the block carries the table: the row settles, 1 where the planted place is first and 0
           elsewhere. When the day's ledger holds no month row due, one is planted on the block's first league. */
        const mLg = ((done.classic && done.classic.leagues) || [])[0];
        const plantedMonth = mLg ? { id: "dec-first-planted", at: preJ.at, hash: "test-plant-month", game: "classic", kind: "december-first:held:raw", event: "dec-first-planted", cond: null, resolveGw: g, p: 0.4, ref: 0.1, outcome: null, scoredAt: null,
          resolve: { type: "classic-league-month", id: mLg.id, from: g - 1, to: g } } : null;
        const rowsM = () => clone(ledNow.rows).concat(monthDue.length || !plantedMonth ? [] : [clone(plantedMonth)]), mDue0 = rowsM().filter((r) => r.resolveGw <= g && isMonth(r));
        const withTables = (D0) => { if (monthDue.length || !mLg) return withMonths(D0); const d = clone(D0), bl = d.classic.leagues.find((x) => x.id === mLg.id); bl.month = { from: g - 1, to: g, rank: 1 }; return d; };
        const fillM = (M, D) => { const F = M.fill({ v: 1, rows: rowsM() }, D, XD), Sm = M.summarise(F, D); return { F, S: Sm, D, faults: settleFaults(F.rows, D, Sm), month: F.rows.filter((r) => r.resolveGw <= g && isMonth(r)) }; };
        // W is planted too (E-291): the block with every month table taken off, so the state holds once a published block carries one
        const noTables = (D0) => { const d = clone(D0); ((d.classic && d.classic.leagues) || []).forEach((l) => { delete l.month; }); return d; };
        const doneW = noTables(done), doneT = withTables(doneW), W = fillM(LED, doneW), T = fillM(LED, doneT);
        const placeOf = (r) => { const bl = ((doneT.classic && doneT.classic.leagues) || []).find((x) => x.id === r.resolve.id); return bl && bl.month && bl.month.from === r.resolve.from && bl.month.to === r.resolve.to ? bl.month.rank : null; };
        const held = T.month.filter((r) => placeOf(r) !== null);
        ok("(j) a month's first-place rows due in the fixture's week (" + mDue0.length + (monthDue.length ? "" : ", planted: the day's ledger holds none due") + "): on a block with no month table each waits, with no outcome, no void and no stamp, and is in neither of the summary's counts (" + W.S.resolved + " resolved of " + W.F.rows.filter((r) => r.resolveGw <= g).length +
          " due); with the table on the block each settles, 1 where the planted place is first and 0 elsewhere (" + held.filter((r) => r.outcome === 1).length + " and " + held.filter((r) => r.outcome === 0).length + "), stamped with the block's time",
          mDue0.length > 0 && W.faults.length === 0 && W.month.length === mDue0.length && W.month.every((r) => r.outcome === null && !r.void && r.scoredAt == null) &&
          T.faults.length === 0 && held.length > 0 && held.every((r) => r.outcome === (placeOf(r) === 1 ? 1 : 0) && r.scoredAt === doneT.asOf) && held.some((r) => r.outcome === 1) && (monthDue.length === 0 || (held.some((r) => r.outcome === 0) && strayWait(T.month, doneT) === 0)) &&
          T.S.resolved === W.S.resolved + held.length, sayF(W.faults) + " | " + sayF(T.faults));
        const mutM = (res, fn) => { const rows = clone(res.F.rows); fn(rows); return settleFaults(rows, res.D, LED.summarise({ v: 1, rows }, res.D)); };
        const mWaited = mutM(W, (rows) => { const r = rows.find((x) => x.resolveGw <= g && isMonth(x)); if (r) { r.outcome = 1; r.scoredAt = doneW.asOf; } });
        const mMonthOpen = mutM(T, (rows) => { const r = rows.find((x) => x.resolveGw <= g && isMonth(x) && hasOut(x)); if (r) { r.outcome = null; r.scoredAt = null; } });
        let fromRank = null, ferr = ""; try { const src = fs.readFileSync(LEDP, "utf8"), an = "return M && M.from === R.from && M.to === R.to && Number.isFinite(M.rank) ? (M.rank === 1 ? 1 : 0) : null; }"; if (src.split(an).length !== 2) throw new Error("anchor not found once");
          const f = path.join(tmp2, "score_ledger_monthrank.cjs"); fs.writeFileSync(f, src.split(an).join("return L && Number.isFinite(L.rank) ? (L.rank === 1 ? 1 : 0) : null; }")); fromRank = fillM(require(f), doneW); } catch (e) { ferr = e.message; }
        ok("(j) mutations: a month row given an outcome on a block with no month table (" + codesOf(mWaited) + "), a month row left open on a block that carries its table (" + codesOf(mMonthOpen) + ") and a copy of the ledger that settles the month from the league's overall place (" + (fromRank ? codesOf(fromRank.faults) : "no copy") + ") are each caught on their own fault",
          codesOf(mWaited) === "waited" && codesOf(mMonthOpen) === "count,open" && !!fromRank && codesOf(fromRank.faults) === "waited", [mWaited, mMonthOpen, fromRank ? fromRank.faults : []].map(sayF).join(" | ") + " " + ferr);
      }
      const nD = Object.values(pick).filter((x) => x.r.game === "draft").length;
      ok("(j) one row per match in each series and horizon is scored, whatever hash it was published under: " + P2.filter((r) => r.game === "draft").length + " settled Draft chances on " + nD + " match-series give " + S.byGame.draft.chances + " scored; Draft Brier " + (S.byGame.draft.brier) + " and Classic " + S.byGame.classic.brier +
        " recounted here; with both games settled the top-level Brier is null and the note keeps them apart (pooled, every row once, it would read " + pooled.toFixed(4) + ")",
        S.byGame.draft.chances === nD && Math.abs(S.byGame.draft.brier - mineD) < 1e-6 && Math.abs(S.byGame.classic.brier - mineC) < 1e-6 && S.brier === null && S.logLoss === null && /never pooled/.test(S.note) && S.note.length <= 400 &&
        Math.abs(pooled - mineD) > 1e-6, JSON.stringify(S.byGame));
      let pool = null, perr = ""; try { const src = fs.readFileSync(LEDP, "utf8"), anchor = "const both = (k) => byGame.classic[k] && byGame.draft[k]"; if (src.split(anchor).length !== 2) throw new Error("anchor not found once");
        const f = path.join(tmp2, "score_ledger_pooled.cjs"); fs.writeFileSync(f, src.split(anchor).join("const both = (k) => false")); pool = require(f); } catch (e) { perr = e.message; }
      const PS = pool && pool.summarise(filled, done, { minWeeks: 0 });
      ok("(j) mutation: a copy that lets one game's figure stand for both when both are settled is caught (it reports Brier " + (PS && PS.brier) + " where the rule says null)", !!PS && PS.brier !== null, perr);
      // and the rule that made the fixture need its own time, stated here: the same forecasts stamped half an hour after that
      // deadline settle with the week and are never scored (the copy without the lock is part (k)'s mutation)
      { const root4 = path.join(tmp2, "root4"); fs.mkdirSync(path.join(root4, "data"), { recursive: true }); fs.mkdirSync(path.join(root4, "src")); fs.copyFileSync(ENGINE, path.join(root4, "src", "mc_engine.js"));
        const preLate = Object.assign(clone(pre), Number.isFinite(dlJ) ? { at: new Date(dlJ + 30 * 60000).toISOString() } : {}); LED.append(root4, preLate, o);
        const fl = LED.fill(LED.load(root4), done, XD), SL = LED.summarise(fl, done), settledL = fl.rows.filter((r) => r.outcome != null).length;
        ok("(j) the same forecasts stamped half an hour after the deadline of the gameweek they were made for settle and are never scored (" + settledL + " settled, " + SL.scored + " scored), which is why this part's rows carry a time of their own",
          Number.isFinite(dlJ) && preJ.at !== preLate.at && Date.parse(preJ.at) < dlJ && settledL > 0 && SL.scored === 0 && SL.resolved === settledL && S.scored > 0 &&
          new RegExp(", " + settledL + " logged after the deadline[.;]").test(SL.note) && !/not scored as a repeat/.test(SL.note) && !/(^|[\s,(])-\d/.test(SL.note) && SL.note.length <= 400, SL.note); }
      // the roster a conditional row assumes: met only when it is the fifteen fielded
      const asIsRow = filled.rows.find((r) => r.id === "assault-h2h-" + g + "-now" && r.hash === pre.hash), fielded = clone(done);
      fielded.draft.myGws = (fielded.draft.myGws || []).filter((x) => x.gw !== g).concat([{ gw: g, picks: asIsRow.resolve.roster.map((id, i) => ({ id, pos: i + 1, pts: 0 })) }]);
      const other = clone(fielded); other.draft.myGws.find((x) => x.gw === g).picks[0].id = -1;
      ok("(j) a conditional head-to-head row counts only when its roster is the fifteen fielded that week: met " + LED.condMet(asIsRow, fielded) + " with the same fifteen, " + LED.condMet(asIsRow, other) + " with one changed, unknown (" + LED.condMet(asIsRow, done) + ") before the week's picks are in the block",
        LED.condMet(asIsRow, fielded) === true && LED.condMet(asIsRow, other) === false && LED.condMet(asIsRow, done) === null, "");
      const drawn = clone(done); const dmm = drawn.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)); dmm.ap = 50; dmm.bp = 50;
      const fd = LED.fill(LED.load(root2), drawn, XD), bd = {}; fd.rows.forEach((r) => { bd[r.id + "|" + r.hash] = r; });
      ok("(j) a draw settles the strict win chance as 0 and the ties-half certainty pair as 0.5, as each row's target says",
        bd["h2h-" + g + "|" + pre.hash].outcome === 0 && bd["cert:d-h2h-" + g + "|test-cert"].outcome === 0.5, "");
      // leagues: a forecast's league is the block's only when its place now matches; the row settles on that league's id
      // Restated on 1 Dec 2026 (E-193): the rows held are the ones this PRE writes on this block. The check read every league
      // row in the ledger against the day's block, so rows logged the night before for a league FPL has since begun to
      // recalculate (a new team joined: place 0, every total 0, one more in its size) turned it red on correct code. Those
      // rows stay in the ledger and settle on the league's id at their gameweek; today's publish must not log that league,
      // and no row may settle on a league the block carries without a place.
      const leagueRows = again.filter((r) => r.resolve.type === "classic-league"), LG = {}; block.classic.leagues.forEach((l) => { LG[l.id] = l; });
      const noPlace = block.classic.leagues.filter((l) => l.type === "x" && !(l.rank > 0)), fcLeagues = fc.classic.sections.filter((s2) => !/^Head-to-head/i.test(s2.title) && s2.cols.some((c) => String(c).trim() === "Now")).reduce((a, s2) => a.concat(s2.rows.map((r) => r.k)), []);
      const unlogged = fcLeagues.filter((k, i) => fcLeagues.indexOf(k) === i && block.classic.leagues.some((l) => l.name === k) && !leagueRows.some((r) => r.resolve.name === k));
      const nowOf = (name) => { let cell = null; fc.classic.sections.forEach((s2) => { const j = s2.cols.findIndex((c) => String(c).trim() === "Now"); s2.rows.forEach((r) => { if (r.k === name && j >= 0) cell = r.cells[j]; }); }); return cell; };
      const matched = leagueRows.every((r) => { const l = LG[r.resolve.id], m = /^(\d+)\D+of\s+(\d+)$/.exec(String(nowOf(r.resolve.name)).trim()); return l && m && l.rank === +m[1] && l.n === +m[2]; });
      const stray = fc.classic.sections.filter((s2) => /^Head-to-head/i.test(s2.title)).reduce((a, s2) => a.concat(s2.rows.map((r) => r.k)), []).filter((k) => !leagueRows.some((r) => r.resolve.name === k));
      const anyL = block.classic.leagues.find((l) => l.type === "x" && l.rank > 0), sfx = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
      /* Restated on 4 Dec 2026 (E-231, E-193). The check asked for at least one league row from every publish. data/forecast.json is
         a snapshot made on one day's tables (30 Nov, before GW13); once a gameweek has been played every place in its Now column
         has moved, so a later publish rightly logs no league row from it (the rows it earned were logged the day it was made),
         and the check went red on correct code. The rule is the matcher's, in both directions: this publish logs a row for exactly
         the forecast's leagues whose place and size now are still the block's, and for no other; and the same forecast with its
         Now column re-pointed to the block's own tables logs every league the block carries with a place, and stops logging one
         whose place is then moved by one. */
      const slugT = (x) => String(x).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const fcMini = fc.classic.sections.filter((s2) => /^Mini-leagues/i.test(s2.title)).reduce((a, s2) => a.concat(s2.rows.map((r) => r.k)), []).filter((k, i, a) => a.indexOf(k) === i);
      const twin = (k, cell) => { const m = /^\s*(\d+)(?:st|nd|rd|th)\s+of\s+(\d+)\s*$/.exec(String(cell || "")); if (!m) return null;
        const hit = block.classic.leagues.filter((x) => { const sx = slugT(x.name), w = slugT(k); return sx === w || sx.indexOf(w + "-") === 0; }).filter((x) => x.rank === +m[1] && x.n === +m[2]); return hit.length === 1 ? hit[0] : null; };
      const wantNames = fcMini.filter((k) => !!twin(k, nowOf(k))).sort();
      const gotNames = leagueRows.map((r) => r.resolve.name).filter((k, i, a) => a.indexOf(k) === i).sort();
      const repoint = (shiftName) => { const F2 = clone(fc); F2.classic.sections.forEach((s2) => { if (!/^Mini-leagues/i.test(s2.title)) return; const j = s2.cols.findIndex((c) => String(c).trim() === "Now"); if (j < 0) return;
        s2.rows.forEach((r) => { const l = block.classic.leagues.find((x) => x.name === r.k); if (l && l.rank > 0) r.cells[j] = sfx(l.rank + (r.k === shiftName ? 1 : 0)) + " of " + l.n; }); }); return F2; };
      const rowsOn = (F2) => LED.rowsFrom(pre, { DATA: block, PLAN: plan, FORECAST: F2, E: require(ENGINE) }).rows.filter((r) => r.resolve.type === "classic-league");
      const placed = fcMini.filter((k) => block.classic.leagues.some((l) => l.name === k && l.rank > 0)).sort();
      const fresh = rowsOn(repoint(null)), freshNames = fresh.map((r) => r.resolve.name).filter((k, i, a) => a.indexOf(k) === i).sort();
      const moved = placed.length ? rowsOn(repoint(placed[0])).map((r) => r.resolve.name) : [];
      ok("(j) a forecast re-pointed to the block's own tables logs a row for every league the block carries with a place (" + freshNames.length + " of " + placed.length + "), each on that league's id; with one league's place moved by one that league is no longer logged and the rest still are",
        placed.length > 0 && JSON.stringify(freshNames) === JSON.stringify(placed) && fresh.every((r) => LG[r.resolve.id] && LG[r.resolve.id].name === r.resolve.name) && moved.indexOf(placed[0]) < 0 && placed.slice(1).every((k) => moved.indexOf(k) >= 0), "");
      ok("(j) every league row this publish writes settles on a league id whose place and size now are the forecast's own (" + leagueRows.length + " rows, for " + (gotNames.join(", ") || "no league: the forecast of " + String(fc.dataAt).slice(0, 10) + " predates the tables in this block") + "); the head-to-head leagues the block does not carry are not logged (" + stray.join(", ") + "), nor is a league the block carries under another place or with no place while FPL recalculates its table (" + (unlogged.join(", ") || "none today") + "; " + noPlace.length + " with no place); the matcher finds a league given its true place and not one place off",
        JSON.stringify(gotNames) === JSON.stringify(wantNames) && matched && stray.length > 0 && leagueRows.every((r) => LG[r.resolve.id] && LG[r.resolve.id].rank > 0) && noPlace.every((l) => !leagueRows.some((r) => r.resolve.id === l.id)) && !!anyL &&
        LED.leagueFor(anyL.name, sfx(anyL.rank) + " of " + anyL.n, block).id === anyL.id && LED.leagueFor(anyL.name, sfx(anyL.rank + 1) + " of " + anyL.n, block).id == null &&
        noPlace.every((l) => LED.leagueFor(l.name, sfx(l.last || 1) + " of " + l.n, block).id == null), "");
      // a claim settles on the two rosters' best elevens, the event the certainty entry forecasts
      const line = claimLineOf(pre, block), cl = line && Object.assign(clone(preJ), { hash: "test-claim", certainty: { entries: { ["d-claim-" + line.add + "-" + line.drop]: { ok: true, game: "draft", kind: "claim", a: "x", b: "y", p: 0.6, basis: { weeks: [g + 1, g + 2] } } } } });
      const a4 = cl ? LED.append(root2, cl, o) : null, crow = cl ? LED.load(root2).rows.find((r) => r.id === "cert:d-claim-" + line.add + "-" + line.drop) : null;
      const sides = crow && crow.resolve.type === "sides" && [g + 1, g + 2].every((w) => { const sp = crow.resolve.weeks[w]; return sp && sp.a.xi.length === 11 && sp.b.xi.length === 11 && sp.a.c === null; });
      const withAdd = crow && [g + 1, g + 2].some((w) => crow.resolve.weeks[w].a.xi.concat(crow.resolve.weeks[w].a.bench).includes(line.add)) && [g + 1, g + 2].every((w) => !crow.resolve.weeks[w].b.xi.concat(crow.resolve.weeks[w].b.bench).includes(line.add));
      ok("(j) a Draft claim row settles on the roster with the swap against the roster as it is, each week's best eleven with the game's substitutions, as the certainty entry forecasts (not on the two players alone); the line: " + (line ? line.from : "none"), !!sides && !!withAdd, a4 ? a4.skipped.join(" · ") : "no line could be built");
      // a corrected republish under the same input hash is recorded
      const fixed = clone(preJ); fixed.h2h.win = Math.round((pre.h2h.win - 0.05) * 1e4) / 1e4; const before = LED.load(root2).rows.length, a5 = LED.append(root2, fixed, o), a6 = LED.append(root2, fixed, o);
      ok("(j) a republish with the same input hash but a changed figure is logged once (" + a5.added + " row), and repeating it adds none", a5.added === 1 && a6.added === 0 && LED.load(root2).rows.length === before + 1, a5.added + " then " + a6.added);
    }

    /* (k) the conformance fixes of 30 Nov 2026: voided claims, the armband on two sides, December logged raw and calibrated,
       the summary per series and horizon, pRaw beside p, the top-rated elevens' ranges and the land-odds row */
    {
      const pre = readJson(path.join(ROOT, "data", "pre.json")), plan = readJson(path.join(ROOT, "data", "plan.json")), fc = readJson(path.join(ROOT, "data", "forecast.json"));
      const ctx = { DATA: block, PLAN: plan, FORECAST: fc, E: require(ENGINE) }, rows0 = LED.rowsFrom(pre, ctx).rows, g = block.gw.next, me = block.draft.me;
      const mutLed = (anchor, to, tag) => { const src = fs.readFileSync(LEDP, "utf8"); if (src.split(anchor).length !== 2) throw new Error("anchor not found once: " + anchor.slice(0, 50));
        const f = path.join(tmp2, "score_ledger_" + tag + ".cjs"); fs.writeFileSync(f, src.split(anchor).join(to)); return require(f); };

      // (k1) a claim never lodged, or lodged with another drop or at another place, is void, not a miss
      const A = 9001, B = 9002, X = 9003, Y = 9004, Z = 9005;
      const landRow = () => ({ id: "land-t", at: "2026-12-01T00:00:00Z", hash: "t", game: "draft", kind: "waiver-land", event: "land-t", cond: null, resolveGw: g, p: 0.8, ref: 0.75, outcome: null, scoredAt: null, resolve: { type: "land", gw: g, add: A, drop: B, order: 2, me } });
      const tx = (list) => { const d = clone(block); d.gw.lastDone = g; d.asOf = "2026-12-08T00:00:00Z"; d.draft.tx = list.map(([i, o2, ok2]) => ({ at: "x", gw: g, who: me, in: i, out: o2, kind: "w", ok: ok2 })); return d; };
      const cases = [["none", tx([[X, Y, true]])], ["other drop", tx([[X, Y, false], [A, Z, true]])], ["other place", tx([[A, B, true], [X, Y, false]])], ["landed", tx([[X, Y, false], [A, B, true]])], ["lost", tx([[X, Y, true], [A, B, false]])]];
      const settleAll = (M) => cases.map(([name, d]) => { const L = M.fill({ v: 1, rows: [landRow()] }, d), r = L.rows[0]; return { name, outcome: r.outcome, void: r.void || null, S: M.summarise(L, d) }; });
      const voidOk = (res) => res[0].void === "claim_not_lodged" && res[0].outcome === null && res[1].void === "claim_order_changed" && res[2].void === "claim_order_changed" && res[3].outcome === 1 && res[4].outcome === 0 && !res[3].void &&
        res.slice(0, 3).every((x) => x.S.voided === 1 && x.S.resolved === 0 && x.S.scored === 0 && !/past their week/.test(x.S.note) && /void/.test(x.S.note));
      const v0 = settleAll(LED);
      ok("(k) a land-odds row settles 1 or 0 only on the claim lodged as the sheet wrote it; not lodged, another drop or another place is void (counted apart, not waiting, not lapsed, never scored): " + v0.map((x) => x.name + " " + (x.void || x.outcome)).join(", "), voidOk(v0));
      let vm = null; try { vm = settleAll(mutLed('const hits = tx.filter((t) => t.in === R.add); if (!hits.length) return { void: "claim_not_lodged" };', "const hits = tx.filter((t) => t.in === R.add); if (!hits.length) return 0;", "lodged")); } catch (e) { vm = null; }
      ok("(k) mutation: a copy that scores an unlodged claim as a miss is caught", !!vm && !voidOk(vm));

      // (k1b) the block keeps only the league's last TX_WINDOW transactions: a run it no longer holds, or holds from the window's
      // first row (perhaps cut), waits; it is never voided for rows the block dropped. A sheet's claim is judged against the
      // sheet: an extra claim of his above it voids it only if it landed. The odds settle once the run is in, before the week.
      const Q = 9006, Rr = 9007, TXW = LED.TX_WINDOW, later = (n) => Array.from({ length: n }, (_, i) => ({ at: "y", gw: g + 1, who: "another", in: 8000 + i, out: 8100 + i, kind: "f", ok: true }));
      const win = (list, opts2) => { const d = tx(list); d.draft.waiverRuns = (opts2 && opts2.runs) || [g - 1, g]; if (opts2 && opts2.pad) d.draft.tx = d.draft.tx.concat(later(TXW - d.draft.tx.length)); if (opts2 && opts2.gone) d.draft.tx = later(TXW); return d; };
      const sheetRow = () => { const r = landRow(); r.resolve.sheet = [[X, Y], [A, B]]; return r; };
      const one1 = (M, row, d) => { const L = M.fill({ v: 1, rows: [row] }, d); return { outcome: L.rows[0].outcome, void: L.rows[0].void || null, S: M.summarise(L, d) }; };
      const early = (() => { const d = win([[X, Y, false], [A, B, true]]); d.gw.lastDone = g - 1; d.gw.next = g; d.draft.waiversProcessed = true; return d; })();
      const winCases = (M) => ({
        gone: one1(M, landRow(), win([], { gone: true })),                                         // the run is out of the window
        cut: one1(M, landRow(), win([[A, B, true]], { pad: true })),                               // the run starts at a full window's first row
        failedExtra: one1(M, sheetRow(), win([[X, Y, false], [Q, Rr, false], [A, B, true]])),      // his own extra line failed: scored
        landedExtra: one1(M, sheetRow(), win([[X, Y, false], [Q, Rr, true], [A, B, true]])),       // his own extra line landed: void
        early: one1(M, landRow(), early),                                                          // processed, the week not yet played
        notYet: one1(M, landRow(), (() => { const d = clone(early); d.draft.waiversProcessed = false; return d; })()) });
      const winOk = (c) => c.gone.outcome === null && c.gone.void === null && c.gone.S.voided === 0 && c.cut.outcome === null && c.cut.void === null &&
        c.failedExtra.outcome === 1 && !c.failedExtra.void && c.landedExtra.void === "claim_order_changed" && c.early.outcome === 1 && c.notYet.outcome === null && c.notYet.void === null;
      const wc = winCases(LED);
      ok("(k) a run the block no longer holds, or holds from a full window's first row, waits (never void); an extra claim above a sheet line voids it only if it landed; the odds settle once the run is in (" + Object.keys(wc).map((k) => k + " " + (wc[k].void || wc[k].outcome)).join(", ") + ")", winOk(wc));
      [["a run gone from the window voided as not lodged", 'if (i0 < 0) return runs.indexOf(R.gw) >= 0 ? null : { void: "claim_not_lodged" };', 'if (i0 < 0) return { void: "claim_not_lodged" };', "gone"],
        ["a run cut at the window's edge settled on part of it", "if (i0 === 0 && all.length >= TX_WINDOW && runs[0] !== R.gw) return null;", "", "cut"],
        ["an extra claim that failed counted as a change of order", "if (above.some((x) => !onSheet(x) && x.ok)) return { void: \"claim_order_changed\" };", "if (above.some((x) => !onSheet(x))) return { void: \"claim_order_changed\" };", "extra"],
        ["the odds held back until the gameweek is played", '(!!r.resolve && r.resolve.type === "land" && landRunProcessed(r.resolve, D))', "false", "early"]].forEach(([name, from, to, tag]) => {
        let mm = null; try { mm = winCases(mutLed(from, to, "win_" + tag)); } catch (e) { mm = null; }
        ok("(k) mutation: " + name + " is caught", !!mm && !winOk(mm)); });
      { const p2 = clone(pre), d2 = clone(block), line = claimLineOf(p2, block); d2.draft.waiversProcessed = false;
        if (line && !(p2.claims.sheet || []).length) p2.claims.sheet = [{ add: line.add, drop: line.drop }];   // E-242: the block's sheet is empty, so the line stands at place 1 of a planted sheet
        const landOf = (M) => line ? (p2.claims.land = { [line.add]: 0.8 }, M.rowsFrom(p2, Object.assign({}, ctx, { DATA: d2 })).rows.find((r) => r.kind === "waiver-land")) : null;
        const landOk = (r) => !!r && r.resolve.drop === line.drop && r.resolve.order === 1 && r.ref === 0.75;
        const got = landOf(LED);
        ok("(k) a land row written before a run carries the sheet's drop and line number to settle by, and a flat three in four as its reference; the line: " + (line ? line.from : "none"), landOk(got), got ? JSON.stringify(got.resolve) : "no line could be built");
        let lm = null; try { lm = landOf(mutLed("drop: line ? +line.drop : null, order: line ? at + 1 : null", "drop: null, order: null", "land_line")); } catch (e) { lm = null; }
        ok("(k) mutation: a copy that writes the land row without the sheet's drop and line number is caught", !!lm && !landOk(lm));
        // the claim row of (j) again, from the rows alone, so it can be mutated here (E-242)
        const wk = [g + 1, g + 2], cid = line ? "d-claim-" + line.add + "-" + line.drop : "";
        const clm = line && Object.assign(clone(pre), { hash: "test-claim-mut", certainty: { entries: { [cid]: { ok: true, game: "draft", kind: "claim", a: "x", b: "y", p: 0.6, basis: { weeks: wk } } } } });
        const claimOf = (M) => clm ? M.rowsFrom(clm, ctx).rows.find((r) => r.id === "cert:" + cid) : null;
        const claimOk = (r) => !!r && r.resolve.type === "sides" && wk.every((w) => { const sp = r.resolve.weeks[w]; return sp && sp.a.xi.length === 11 && sp.b.xi.length === 11; }) &&
          wk.some((w) => r.resolve.weeks[w].a.xi.concat(r.resolve.weeks[w].a.bench).includes(line.add)) && wk.every((w) => !r.resolve.weeks[w].b.xi.concat(r.resolve.weeks[w].b.bench).includes(line.add));
        let cm = null; try { cm = claimOf(mutLed("const a = draftSide(M.bestXI(R1, g)), b = draftSide(M.bestXI(R0, g));", "const a = draftSide(M.bestXI(R0, g)), b = draftSide(M.bestXI(R0, g));", "claim_sides")); } catch (e) { cm = null; }
        ok("(k) the claim row of (j) built from the rows alone has the swap on one side only, and mutation: a copy that never makes the swap (both sides the roster as it is) is caught", claimOk(claimOf(LED)) && !!cm && !claimOk(cm)); }

      // (k2) the armband row compares the two sides: the plan's week with the armband one way and the other
      const w0 = plan.plan.weeks[0], arm = (rows) => rows.find((r) => r.id === "cert:c-armband-" + w0.gw);
      const capOut = clone(block); capOut.gw.lastDone = w0.gw; capOut.asOf = "2026-12-08T00:00:00Z"; { const vp = capOut.players.find((p) => p.id === w0.vice); vp.h = vp.h || {}; vp.h[w0.gw] = [90, 5, 0, 0, 0, 1, 0, 0, 0, 0]; }
      const armOutcome = (rows) => { const r = arm(rows); if (!r) return null; const L = LED.fill({ v: 1, rows: [clone(r)] }, capOut); return L.rows[0].outcome; };
      const ar = arm(rows0);
      ok("(k) the armband row settles on the two sides (" + (ar && ar.resolve.type) + "), the armband swapped and nothing else; a captain who does not play passes it on and the two tie (" + armOutcome(rows0) + ")",
        !!ar && ar.resolve.type === "sides" && (() => { const s2 = ar.resolve.weeks[w0.gw]; return s2 && s2.a.c === s2.b.v && s2.a.v === s2.b.c && JSON.stringify(s2.a.xi) === JSON.stringify(s2.b.xi); })() && armOutcome(rows0) === 0.5);
      let am = null; try { am = mutLed('row({ type: "sides", weeks: { [g]: { a, b } } }, "Classic GW" + g + ": the plan\'s side with "', 'row({ type: "players", gw: g, a: w.cap, b: w.vice }, "Classic GW" + g + ": the plan\'s side with "', "arm"); } catch (e) { am = null; }
      ok("(k) mutation: a copy that settles the armband on the two players' points scores that tie as a loss and is caught (" + (am ? armOutcome(am.rowsFrom(pre, ctx).rows) : "no copy") + ")", !!am && armOutcome(am.rowsFrom(pre, ctx).rows) === 0);
      // the latest republish of one row is the one scored: the committed ledger's two armband rows under one hash (the first
      // settling on the two players, the republish on the two sides), else a synthetic pair; on a week the captain misses,
      // the two players' row scores 0 and the two sides' row 0.5
      { const led = readJson(LEDJ), pair = ((led && led.rows) || []).filter((r) => r.id === "cert:c-armband-" + w0.gw && r.resolve && (r.resolve.type === "players" || r.resolve.type === "sides"));
        // both rows before the lock by the block's own calendar, and scored with it (1 Dec 2026: the later row was dated after
        // the deadline and passed only because the calendar was left out of the call)
        const dlOf = (id) => { const e = ((capOut.gw && capOut.gw.events) || []).find((x) => x && x.id === id); return e && e.dl ? Date.parse(e.dl) : NaN; };
        const iso = (ms, fallback) => (Number.isFinite(ms) ? new Date(ms).toISOString() : fallback), dlAr = dlOf(ar.made);
        const two = pair.length === 2 && pair[0].hash === pair[1].hash && pair[0].at !== pair[1].at && !LED.lateRow(pair[0], capOut) && !LED.lateRow(pair[1], capOut) ? clone(pair) :
          (() => { const nu = clone(ar); nu.at = iso(dlAr - 3600000, "2026-12-01T12:00:00Z"); const old = clone(ar); old.at = iso(dlAr - 2 * 3600000, "2026-12-01T00:00:00Z"); old.resolve = { type: "players", gw: w0.gw, a: w0.cap, b: w0.vice }; return [old, nu]; })();
        const latestOut = (M) => { const L = M.fill({ v: 1, rows: clone(two) }, capOut), S2 = M.scoredRows(L.rows, capOut); return S2.out.length === 1 ? S2.out[0].outcome : null; };
        const lastAt = two.map((r) => r.at).sort().pop(), want = two.find((r) => r.at === lastAt).resolve.type === "sides" ? 0.5 : 0;
        ok("(k) of two rows for one event under one hash the later is scored (" + two.map((r) => r.at.slice(11, 19) + " " + r.resolve.type).join(" then ") + ": scored " + latestOut(LED) + ")", want === 0.5 && latestOut(LED) === 0.5 && two.every((r) => LED.lateRow(r, capOut) === false));
        let lm = null; try { lm = mutLed("if (x !== null && y !== null && x !== y) return x > y ? -1 : 1; ", "if (x !== null && y !== null && x !== y) return x > y ? 1 : -1; ", "latest"); } catch (e) { lm = null; }
        ok("(k) mutation: a copy that scores the earliest republish is caught", !!lm && latestOut(lm) !== 0.5);
        // "the later" is the later in time, not the greater string: the earlier row here is written with a +02:00 offset and its
        // string sorts above the later row's, which is written in Z
        const offPair = (() => { const nu = clone(ar); nu.hash = "hash-z"; nu.at = iso(dlAr - 2.5 * 3600000, ""); const old = clone(ar); old.hash = "hash-offset"; old.at = iso(dlAr - 3 * 3600000 + 2 * 3600000, "").replace(/Z$/, "+02:00");
          old.resolve = { type: "players", gw: w0.gw, a: w0.cap, b: w0.vice }; return [old, nu]; })();
        const offOut = (M) => { const L = M.fill({ v: 1, rows: clone(offPair) }, capOut), S2 = M.scoredRows(L.rows, capOut); return S2.out.length === 1 ? S2.out[0].hash : null; };
        ok("(k) the later of two rows is the later in time whatever notation each is written in (" + offPair.map((r) => r.at).join(" then ") + ": scored " + offOut(LED) + ")",
          Number.isFinite(dlAr) && Date.parse(offPair[0].at) < Date.parse(offPair[1].at) && String(offPair[0].at) > String(offPair[1].at) && offPair.every((r) => LED.lateRow(r, capOut) === false) && offOut(LED) === "hash-z");
        let lt = null; try { lt = mutLed("if (x !== null && y !== null && x !== y) return x > y ? -1 : 1; ", "", "laterstring"); } catch (e) { lt = null; }
        ok("(k) mutation: a copy that orders the two times as strings scores the earlier row and is caught", !!lt && offOut(lt) === "hash-offset");
        // the rule, restated for a refresh before the deadline: one event, one series, one horizon is scored once whatever input
        // hash each row was published under, and the row kept is the latest; a row made a week earlier for the same event is
        // another horizon and is scored in its own line. Built here: the same armband event under two hashes at two times
        // (the earlier settling on the two players, 0 on a week the captain misses; the later on the two sides, 0.5), and a
        // third under a third hash made one gameweek earlier.
        const hashed = (() => { const a1 = clone(ar), a2 = clone(ar), a0 = clone(ar);
          a1.hash = "hash-one"; a1.at = "2026-12-01T09:00:00Z"; a1.resolve = { type: "players", gw: w0.gw, a: w0.cap, b: w0.vice };
          a2.hash = "hash-two"; a2.at = "2026-12-01T15:00:00Z";
          a0.hash = "hash-zero"; a0.at = "2026-11-24T09:00:00Z"; a0.made = a1.made - 1; return [a1, a2, a0]; })();
        const twoHash = (M) => { const L = M.fill({ v: 1, rows: clone(hashed) }, capOut), S2 = M.scoredRows(L.rows, capOut), h = (r) => r.resolveGw - r.made;
          const same = S2.out.filter((r) => h(r) === h(hashed[0])), early = S2.out.filter((r) => h(r) === h(hashed[2]));
          return S2.out.length === 2 && same.length === 1 && same[0].hash === "hash-two" && same[0].outcome === 0.5 && early.length === 1 && S2.counter.length === 1 && S2.counter[0].hash === "hash-one" &&
            M.summarise(L, capOut).scored === 2; };
        ok("(k) one event refreshed under two input hashes before its deadline is scored once, the later row's outcome (" + hashed.slice(0, 2).map((r) => r.hash + " " + r.at.slice(11, 16) + " " + r.resolve.type).join(" then ") +
          "), the earlier counted as a repeat; the same event made a week earlier is its own horizon and scored apart", twoHash(LED));
        let hm = null; try { hm = mutLed('const k = (r.event || r.id) + "|" + (r.kind || "") + "|"', 'const k = (r.event || r.id) + "|" + r.hash + "|" + (r.kind || "") + "|"', "hashkey"); } catch (e) { hm = null; }
        ok("(k) mutation: a copy that puts the input hash back in the key scores the one event twice and is caught", !!hm && !twoHash(hm));
        let hz = null; try { hz = mutLed('+ "|" + (m === null ? "?" : r.resolveGw - m) + "|" + (Number.isFinite(r.p) ? "p" : "r")', '+ "|" + (Number.isFinite(r.p) ? "p" : "r")', "horizonkey"); } catch (e) { hz = null; }
        ok("(k) mutation: a copy that drops the horizon from the key merges the two horizons and is caught", !!hz && !twoHash(hz));
        // the lock, checked: a third row for the same event and horizon published half an hour after that gameweek's deadline
        // (a republish after the lock on a block not pulled again) is the latest, and is still not the row scored
        const evDl = ((capOut.gw && capOut.gw.events) || []).find((e) => e && e.id === hashed[0].made), dlMs = evDl && evDl.dl ? Date.parse(evDl.dl) : NaN;
        const lateSet = (() => { const a3 = clone(hashed[1]); a3.hash = "hash-late"; a3.at = Number.isFinite(dlMs) ? new Date(dlMs + 30 * 60000).toISOString() : ""; a3.resolve = { type: "players", gw: w0.gw, a: w0.cap, b: w0.vice }; return [clone(hashed[0]), clone(hashed[1]), a3]; })();
        const lateRule = (M) => { const L = M.fill({ v: 1, rows: clone(lateSet) }, capOut), S2 = M.scoredRows(L.rows, capOut);
          return S2.out.length === 1 && S2.out[0].hash === "hash-two" && S2.out[0].outcome === 0.5 && S2.counter.length === 2 && S2.counter.some((r) => r.hash === "hash-late") && M.summarise(L, capOut).scored === 1; };
        ok("(k) a row published after its gameweek's deadline is counted and never scored: the last row before the lock stands (deadline " + (evDl ? evDl.dl : "not in the block") + ", late row " + lateSet[2].at.slice(11, 16) + ")",
          Number.isFinite(dlMs) && Date.parse(hashed[1].at) < dlMs && lateRule(LED) && typeof LED.lateRow === "function" && LED.lateRow(lateSet[2], capOut) === true && LED.lateRow(lateSet[1], capOut) === false && LED.lateRow(lateSet[2], undefined) === false);
        let lk = null; try { lk = mutLed("const best = list.filter((r) => !lateRow(r, D)).sort(", "const best = list.slice().sort(", "latelock"); } catch (e) { lk = null; }
        ok("(k) mutation: a copy that lets a row published after the lock be the one scored is caught", !!lk && !lateRule(lk));
        // the lock is the deadline of the gameweek a row was made for, not of the one it settles at: a row made a week earlier
        // and stamped half an hour after that earlier deadline is late, though the week it settles at had not locked
        const dlPrev = dlOf(hashed[2].made), lateEarly = clone(hashed[2]); lateEarly.hash = "hash-late-early"; lateEarly.at = iso(dlPrev + 30 * 60000, "");
        const earlyRule = (M) => { const L = M.fill({ v: 1, rows: [clone(hashed[2]), clone(lateEarly)] }, capOut), S2 = M.scoredRows(L.rows, capOut);
          return M.lateRow(lateEarly, capOut) === true && M.lateRow(hashed[2], capOut) === false && S2.out.length === 1 && S2.out[0].hash === "hash-zero" && S2.counter.length === 1 && S2.counter[0].hash === "hash-late-early"; };
        ok("(k) the lock is the deadline of the gameweek a row was made for: made for GW" + hashed[2].made + " and stamped half an hour after that deadline it is late, though GW" + hashed[2].resolveGw + ", where it settles, had not locked (" + lateEarly.at + ")",
          Number.isFinite(dlPrev) && Number.isFinite(dlMs) && Date.parse(lateEarly.at) < dlMs && earlyRule(LED));
        let le = null; try { le = mutLed(".find((x) => x && x.id === m), dl = e && e.dl ? Date.parse(e.dl) : NaN, at = r.at", ".find((x) => x && x.id === r.resolveGw), dl = e && e.dl ? Date.parse(e.dl) : NaN, at = r.at", "lateresolve"); } catch (e) { le = null; }
        ok("(k) mutation: a copy that reads the deadline of the gameweek the row settles at is caught", !!le && !earlyRule(le));
        // the lock compares times, not strings: a row stamped at the deadline to the millisecond is late, one a millisecond
        // before it written with a +02:00 offset is not (a deadline carries no milliseconds, so string order gets both wrong)
        const atDl = clone(hashed[1]); atDl.at = iso(dlMs, "");
        const justBefore = clone(hashed[1]); justBefore.at = iso(dlMs - 1 + 2 * 3600000, "").replace(/Z$/, "+02:00");
        const edge = (M) => M.lateRow(atDl, capOut) === true && M.lateRow(justBefore, capOut) === false && M.lateRow(lateSet[2], capOut) === true && M.lateRow(hashed[1], capOut) === false;
        ok("(k) the lock is a comparison of times: a row stamped at the deadline to the millisecond is late, one a millisecond before it written with a +02:00 offset is not (" + atDl.at + ", " + justBefore.at + ")", Number.isFinite(dlMs) && edge(LED));
        let ls = null; try { ls = mutLed("return Number.isFinite(dl) && Number.isFinite(at) && at >= dl;", "return !!(e && e.dl && r.at) && String(r.at) >= String(e.dl);", "latestring"); } catch (e) { ls = null; }
        ok("(k) mutation: a copy that orders the row's time and the deadline as strings is caught", !!ls && !edge(ls));
        let lgt = null; try { lgt = mutLed("return Number.isFinite(dl) && Number.isFinite(at) && at >= dl;", "return Number.isFinite(dl) && Number.isFinite(at) && at > dl;", "latestrict"); } catch (e) { lgt = null; }
        ok("(k) mutation: a copy that lets a row stamped exactly at the deadline through is caught", !!lgt && !edge(lgt));
        // and so does the gameweek a row without one of its own is taken to be logged for
        const noMade = (at) => { const r = clone(hashed[1]); delete r.made; r.at = at; return r; };
        const madeEdge = (M) => M.madeOf(noMade(iso(dlMs + 500, "")), capOut) !== hashed[1].made && M.madeOf(noMade(iso(dlMs, "")), capOut) !== hashed[1].made && M.madeOf(noMade(justBefore.at), capOut) === hashed[1].made && M.madeOf(noMade(iso(dlMs - 3600000, "")), capOut) === hashed[1].made;
        ok("(k) a row with no gameweek of its own takes the first deadline after its time, as times: at GW" + hashed[1].made + "'s deadline to the millisecond and half a second after it, it is no longer that gameweek's; a millisecond before it (written +02:00) it is", Number.isFinite(dlMs) && madeEdge(LED));
        let ms2 = null; try { ms2 = mutLed("Date.parse(e.dl) > Date.parse(r.at)", "e.dl > r.at", "madestring"); } catch (e) { ms2 = null; }
        ok("(k) mutation: a copy that orders the deadline and the row's time as strings is caught", !!ms2 && !madeEdge(ms2));
        let ms3 = null; try { ms3 = mutLed("Date.parse(e.dl) > Date.parse(r.at)", "Date.parse(e.dl) >= Date.parse(r.at)", "madeinstant"); } catch (e) { ms3 = null; }
        ok("(k) mutation: a copy that still gives a row stamped exactly at the deadline to that gameweek is caught", !!ms3 && !madeEdge(ms3));
        // and such a row, which settles on a gameweek before the one it is taken to be logged for, is late: it was published
        // at or after the lock of the week it forecasts, so it is counted and never scored
        const afterOwn = noMade(iso(dlMs + 500, "")), atOwn = noMade(iso(dlMs, ""));
        const ownRule = (M) => M.lateRow(afterOwn, capOut) === true && M.lateRow(atOwn, capOut) === true && M.lateRow(noMade(iso(dlMs - 3600000, "")), capOut) === false &&
          M.scoredRows(M.fill({ v: 1, rows: [clone(afterOwn)] }, capOut).rows, capOut).out.length === 0 && M.scoredRows(M.fill({ v: 1, rows: [noMade(iso(dlMs - 3600000, ""))] }, capOut).rows, capOut).out.length === 1;
        ok("(k) a row with no gameweek of its own, stamped at or after the lock of the week it settles at, is late and never scored; an hour before that lock it is scored", Number.isFinite(dlMs) && ownRule(LED));
        let lg2 = null; try { lg2 = mutLed("if (Number.isFinite(r.resolveGw) && r.resolveGw < m) return true;", "", "lateguard"); } catch (e) { lg2 = null; }
        ok("(k) mutation: a copy without that rule scores a forecast made after its own week had locked and is caught", !!lg2 && !ownRule(lg2));
        // what the summary says of them: late rows under a count of their own, and a series whose only settled row is late
        // says "none scored", not "nothing settled yet"
        const noteRule = (M) => { const L = M.fill({ v: 1, rows: clone(lateSet) }, capOut), S3 = M.summarise(L, capOut), L1 = M.fill({ v: 1, rows: [clone(lateSet[2])] }, capOut), S1 = M.summarise(L1, capOut);
          return /, 1 not scored as a repeat or a roster not fielded, 1 logged after the deadline[.;]/.test(S3.note) && S3.note.length <= 400 && S1.scored === 0 && S1.series.length === 1 && S1.series[0].say === "none scored" &&
            /, 1 logged after the deadline[.;]/.test(S1.note) && !/not scored as a repeat/.test(S1.note); };
        ok("(k) the summary counts rows published after the deadline apart from repeats, and a series whose only settled row is one says \"none scored\", not \"nothing settled yet\"", noteRule(LED), (() => { try { return LED.summarise(LED.fill({ v: 1, rows: clone(lateSet) }, capOut), capOut).note; } catch (e) { return String(e && e.message || e); } })());
        let ln = null; try { ln = mutLed("const nLate = S.counter.filter((r) => lateRow(r, D)).length", "const nLate = 0", "latenote"); } catch (e) { ln = null; }
        ok("(k) mutation: a copy that counts a late row as a repeat is caught", !!ln && !noteRule(ln));
        let lsay = null; try { lsay = mutLed('x.all.some((r) => r.outcome != null) ? "none scored" : "nothing settled yet"', '"nothing settled yet"', "latesay"); } catch (e) { lsay = null; }
        ok("(k) mutation: a copy whose series says \"nothing settled yet\" over settled rows it did not score is caught", !!lsay && !noteRule(lsay)); }

      // (k2b) the armband row is logged only when the entry names the plan week's captain as a and its vice as b; either one
      // not the plan's and it is not logged, with the reason
      { const armId = "c-armband-" + w0.gw, withAB = (a, b) => { const p2 = clone(pre); if (a !== null) p2.certainty.entries[armId].a = a; if (b !== null) p2.certainty.entries[armId].b = b; return p2; };
        const armRule = (M) => { const run = (p2) => M.rowsFrom(p2, ctx), base0 = run(pre), noV = run(withAB(null, "Nobody-of-the-plan captain")), noC = run(withAB("Nobody-of-the-plan captain", null));
          const skippedFor = (r) => r.skipped.some((x) => x === armId + " (its captain is not the plan's)"), hasRow = (r) => r.rows.some((x) => x.id === "cert:" + armId);
          return hasRow(base0) && !skippedFor(base0) && !hasRow(noV) && skippedFor(noV) && !hasRow(noC) && skippedFor(noC); };
        ok("(k) the armband row is logged only when the entry names the plan week's captain (a) and vice (b); an entry whose vice is not the plan's is not logged, with the reason, as one whose captain is not", armRule(LED));
        let vm2 = null; try { vm2 = mutLed(" || String(e.b).indexOf(P[w.vice].n) < 0", "", "vice"); } catch (e) { vm2 = null; }
        ok("(k) mutation: a copy that checks the captain and not the vice logs the row and is caught", !!vm2 && !armRule(vm2)); }

      // (k3) December: raw and calibrated first-place chances, rivals held and with their chips, logged to wait for the month's table
      const DEC = pre.december, dec = rows0.filter((r) => /^december-first:/.test(r.kind));
      const decOk = (rows) => !!DEC && DEC.ok && rows.length === DEC.leagues.length * 4 && DEC.leagues.every((L) => ["held", "chips"].every((v) => {
        const raw = rows.find((r) => r.id === "dec-first-" + DEC.month.id + "-" + L.id + "-" + v + "-raw"), cal = rows.find((r) => r.id === "dec-first-" + DEC.month.id + "-" + L.id + "-" + v + "-cal");
        return raw && cal && raw.p === L[v].first && cal.p === L[v].firstCal.p && raw.event === cal.event && raw.kind !== cal.kind && raw.resolveGw === DEC.month.stop &&
          raw.resolve.type === "classic-league-month" && raw.resolve.id === L.id && raw.resolve.from === DEC.month.start && raw.resolve.to === DEC.month.stop && Math.abs(raw.ref - 1 / (L.rivals + 1)) < 1e-6; }));
      const monthEnd = clone(block); monthEnd.gw.lastDone = DEC ? DEC.month.stop : 18;
      const L0 = DEC && DEC.leagues[0], one = dec.filter((r) => L0 && r.resolve.id === L0.id), waitOut = LED.fill({ v: 1, rows: clone(one) }, monthEnd).rows.map((r) => r.outcome);
      const withTable = clone(monthEnd); if (L0) { const bl = withTable.classic.leagues.find((x) => x.id === L0.id); if (bl) bl.month = { from: DEC.month.start, to: DEC.month.stop, rank: 1 }; }
      const tableOut = LED.fill({ v: 1, rows: clone(one) }, withTable).rows.map((r) => r.outcome);
      ok("(k) December's first-place chances are logged before the month, raw and calibrated as separate rows in separate series for both rival cases (" + dec.length + " rows), each waiting for the league's month table: none settles without it, all settle 1 when it says first",
        decOk(dec) && waitOut.every((x) => x === null) && tableOut.length === 4 && tableOut.every((x) => x === 1), dec.length + " rows · " + waitOut.join(",") + " · " + tableOut.join(","));
      let dm = null; try { dm = mutLed('if (DEC && DEC.ok && DEC.game === "classic"', 'if (false && DEC && DEC.ok && DEC.game === "classic"', "dec"); } catch (e) { dm = null; }
      ok("(k) mutation: a copy that skips December again is caught", !!dm && !decOk(dm.rowsFrom(pre, ctx).rows.filter((r) => /^december-first:/.test(r.kind))));

      // (k4) pRaw beside p on every certainty row
      const certRows = rows0.filter((r) => /^cert:/.test(r.id)), praw = (rows) => rows.length > 0 && rows.every((r) => { const e = pre.certainty.entries[r.id.slice(5)]; return e && r.pRaw === e.pRaw && r.p === e.p; });
      ok("(k) every certainty row stores the bare-draws chance (pRaw) beside the calibrated one, so the two are scored on the same events (" + certRows.length + " rows)", praw(certRows));
      let pm = null; try { pm = mutLed("Number.isFinite(e.pRaw) ? { pRaw: e.pRaw } : {}", "{}", "praw"); } catch (e) { pm = null; }
      ok("(k) mutation: a copy that drops pRaw is caught", !!pm && !praw(pm.rowsFrom(pre, ctx).rows.filter((r) => /^cert:/.test(r.id))));

      // (k5) the summary per series and horizon: a synthetic ledger of nine weeks in two series on the same events and three weeks in a third
      const syn = []; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let w = 1; w <= 9; w++) { const y = rnd() < 0.6 ? 1 : 0, p = 0.55 + 0.3 * rnd();
        syn.push({ id: "cert:t" + w, at: "2026-01-01T00:00:00Z", hash: "s", game: "draft", kind: "certainty:h2h", event: "e" + w, cond: null, resolveGw: w, made: w, p, pRaw: Math.min(0.99, p + 0.1), outcome: y, resolve: {} });
        syn.push({ id: "h2h-" + w, at: "2026-01-01T00:00:00Z", hash: "s", game: "draft", kind: "h2h-win", event: "e" + w, cond: null, resolveGw: w, made: w, p: Math.min(0.99, p + 0.1), outcome: y, resolve: {} }); }
      for (let w = 1; w <= 3; w++) syn.push({ id: "land-" + w, at: "2026-01-01T00:00:00Z", hash: "s", game: "draft", kind: "waiver-land", event: "l" + w, cond: null, resolveGw: w, made: w, p: 0.9, ref: 0.75, outcome: 1, resolve: {} });
      const Dsyn = { gw: { lastDone: 20, events: [] }, draft: { entries: [] } };
      const sumOk = (M) => { const S2 = M.summarise({ v: 1, rows: syn }, Dsyn), c = S2.series.find((x) => x.series === "certainty:h2h"), hw = S2.series.find((x) => x.series === "h2h-win"), ld = S2.series.find((x) => x.series === "waiver-land");
        const cr = syn.filter((r) => r.kind === "certainty:h2h"), br = (L, k) => L.reduce((a, r) => a + (r[k] - r.outcome) * (r[k] - r.outcome), 0) / L.length;
        const jk = (() => { const v = cr.map((r) => br(cr.filter((x) => x !== r), "p")), m = v.reduce((a, x) => a + x, 0) / v.length; return Math.sqrt((v.length - 1) / v.length * v.reduce((a, x) => a + (x - m) * (x - m), 0)); })();
        return !!c && !!hw && !!ld && c.horizon === 0 && c.scored === 9 && hw.scored === 9 && c.weeks === 9 && Math.abs(c.brier - br(cr, "p")) < 1e-6 && Math.abs(c.brierRaw - br(cr, "pRaw")) < 1e-6 && Math.abs(c.refBrier - 0.25) < 1e-6 && c.reference === 0.5 &&
          Math.abs(c.se - jk) < 1e-6 && ld.brier === null && ld.say === "too few to say" && ld.reference === 0.75 && ld.weeks === 3 && S2.series.every((x) => x.brier === null || x.weeks >= 8) && !/Brier \d/.test(S2.note); };
      ok("(k) the summary scores each series and horizon apart: nine weeks of a certainty series give its Brier, its raw Brier on the same events, a coin's 0.25 and a week-jackknife SE, all recounted here; the raw win chances on the same matches are their own series; three weeks say \"too few to say\" with no figure; the note carries no pooled Brier", sumOk(LED));
      let gm = null; try { gm = mutLed("enough = weeks >= minWeeks && R.length > 0", "enough = R.length > 0", "gate"); } catch (e) { gm = null; }
      ok("(k) mutation: a copy without the eight-week rule prints a figure on three weeks and is caught", !!gm && !sumOk(gm));

      // (k6) the scorecard: top-rated elevens, the scope of the two range rows, the limits, and the land-odds row and helper
      const top = R.rows.find((r) => r.id === "range-top"), sp = (t) => (t.pe > t.pl ? Math.max(0, Math.min(t.pe, 0.9) - Math.max(t.pl, 0.1)) / (t.pe - t.pl) : (t.pl >= 0.1 && t.pl <= 0.9 ? 1 : 0));
      const recount = (Wk) => { let n = 0, s2 = 0; Wk.forEach((wk) => ((wk.sim && wk.sim.top) || []).forEach((t) => { n++; s2 += sp(t); })); return n ? s2 / n : NaN; };
      ok("(k) range-top: the top-EP eleven and best elevens of half the pool each week, raw 80% coverage recounted here " + recount(W).toFixed(4) + " against " + (top && top.raw.v) + ", no map and no corrected figure, the widened coverages and the scope reported",
        !!top && Math.abs(recount(W) - top.raw.v) < 6e-5 && top.method === "identity" && top.cal === null && /spread factor/.test(top.note) && /conformal/.test(top.note) && /do not widen/.test(R.maps["range-top"].params.scope) && R.maps["range-top"].params.topEp === W.length);
      const smallOf = (n) => ({ root: ROOT, weeks: W.slice(-n).map((w) => w.k), nsim: 300, nrand: 20, nbest: 10, nhalf: 10, keep: true }), small2 = smallOf(4);
      /* The window, by rule (11 Dec 2026; E-237's class, a mutation with nothing to bite on). The mutant reports a widened 80%
         coverage where the plain one belongs, so it can be told from the honest build only on a window where the two differ.
         The window was the last four weeks outright, a fixture picked from the day's data: on the GW15 block the plain and the
         spread-widened 80% figures of those four weeks are the same number (0.7955 each), so the mutant's row was the honest
         row and the check had nothing to tell apart. Now: the smallest window, from four weeks up, on which the honest build's own stored
         widened figure (maps["range-top"].params.coverage) differs from its plain one by more than 0.002, the spread factor
         first and the conformal quantiles second. The recount check itself is unchanged, and the honest build must pass that
         same recount on that same window. If no window has a target for either widening, this fails and says so. */
      const MIN_TARGET = 0.002, WIDENINGS = [["spread", "s[5]", "the spread factor"], ["conformal", "s[8]", "the conformal quantiles"]], honest = {};
      const honestOn = (n) => honest[n] || (honest[n] = CAL.build(smallOf(n)));
      let pickT = null; const seen = [];
      WIDENINGS.forEach(([key, slot, say]) => { for (let n = 4; n <= W.length && !pickT; n++) { const cv = (honestOn(n).maps["range-top"] || { params: {} }).params.coverage, a = cv && cv.identity ? cv.identity["80"] : null, b = cv && cv[key] ? cv[key]["80"] : null;
        seen.push(key + " " + n + " wk " + a + " v " + b); if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) > MIN_TARGET) pickT = { key, slot, say, n, plain: a, wide: b }; } });
      let tm = null, terr = ""; try { if (!pickT) throw new Error("no window has a target"); const src = fs.readFileSync(CALP, "utf8"), an = "raw = bootstrap(per, (s) => s[2] / s[0]), level"; if (src.split(an).length !== 2) throw new Error("anchor");
        const f = path.join(tmp2, "calibration_topwide.cjs"); fs.writeFileSync(f, src.split(an).join("raw = bootstrap(per, (s) => " + pickT.slot + " / s[0]), level")); tm = require(f); } catch (e) { tm = null; terr = e.message; }
      const hb = pickT ? honestOn(pickT.n) : null, htop = hb && hb.rows.find((r) => r.id === "range-top");
      const tr = tm && tm.build(smallOf(pickT.n)), ttop = tr && tr.rows.find((r) => r.id === "range-top");
      ok("(k) mutation: a copy that reports the widened ranges as the plain ones for top-rated elevens is caught by the recount" +
        (pickT ? " (widened by " + pickT.say + ", on the last " + pickT.n + " weeks: the smallest window from four up where the honest build's widened 80% figure, " + pickT.wide + ", is not its plain one, " + pickT.plain + "; the honest build passes the same recount there)"
          : " — NO TARGET: on every window from 4 to " + W.length + " weeks both widenings leave the 80% figure where it was, so the mutant cannot be told from the honest build"),
        !!ttop && Math.abs(recount(tr._debug.weeks) - ttop.raw.v) > 1e-3 && !!htop && Math.abs(recount(hb._debug.weeks) - htop.raw.v) < 6e-5, terr + " " + seen.join("; "));
      // the note says what its own figures say: the plain ranges hold exactly when 80% is inside the row's interval; the centre
      // over all the elevens with its interval ("on target" exactly when 1 is inside it, and then no "open error" named); the
      // ratio on the top-EP elevens alone, recounted here, with their count and "too few to say", stored in the map
      const f3q = (x) => (Math.round(x * 1000) / 1000).toFixed(3);
      const topNoteOk = (row, mp, Wk) => { if (!row || !mp) return false; const lv = mp.params.level, te = mp.params.topEpLevel, hold = row.raw.lo <= 0.8 && 0.8 <= row.raw.hi, on = lv.lo <= 1 && 1 <= lv.hi;
        let y = 0, m = 0, k = 0; Wk.forEach((wk) => ((wk.sim && wk.sim.top) || []).forEach((t) => { if (t.kind === "top-ep") { y += t.y; m += t.m; k++; } }));
        return row.note.indexOf("No map: the plain ranges " + (hold ? "hold" : "miss their 80%")) >= 0 && row.note.indexOf(f3q(lv.v) + " (" + f3q(lv.lo) + " to " + f3q(lv.hi) + ")") >= 0 &&
          (on ? /on target/.test(row.note) && !/open error/.test(row.note) : !/on target/.test(row.note)) && !!te && te.n === k && k === mp.params.topEp && m > 0 && Math.abs(te.v - y / m) < 6e-5 && te.say === "too few to say" &&
          row.note.indexOf("on the " + k + " top-EP elevens alone it is " + f3q(y / m) + ", too few to say") >= 0 && row.note.length <= 400; };
      ok("(k) range-top's note says whether the plain ranges hold by its own interval (" + (top && top.raw.lo) + " to " + (top && top.raw.hi) + "), gives the centre " + (R.maps["range-top"] && JSON.stringify(R.maps["range-top"].params.level)) + " over all the elevens and, recounted here, " +
        (R.maps["range-top"] && R.maps["range-top"].params.topEpLevel ? R.maps["range-top"].params.topEpLevel.v + " on the " + R.maps["range-top"].params.topEpLevel.n + " top-EP elevens alone (too few to say)" : "no top-EP ratio") + "; the limits keep the plan's own sides' sentence",
        topNoteOk(top, R.maps["range-top"], W) && R.limits.some((l) => /their open error is the centre, which runs low for the plan's sides/.test(l)));
      [["the old note, naming the centre as the open error beside a centre on target", '". No map: the plain ranges " + (inside(0.8, raw) ? "hold" : "miss their 80%") +', '". No map: the open error for these elevens is the centre, not the width" +', "topnote"],
        ["the top-EP ratio taken over every eleven", 'if (t.kind === "top-ep") { v[12] += t.y; v[13] += t.m; }', "v[12] += t.y; v[13] += t.m;", "topall"]].forEach(([name, from, to, tag]) => {
        let mm = null; try { const src = fs.readFileSync(CALP, "utf8"); if (src.split(from).length !== 2) throw new Error("anchor");
          const f = path.join(tmp2, "calibration_" + tag + ".cjs"); fs.writeFileSync(f, src.split(from).join(to)); const mr = require(f).build(small2); mm = topNoteOk(mr.rows.find((r) => r.id === "range-top"), mr.maps["range-top"], mr._debug.weeks); } catch (e) { mm = null; }
        ok("(k) mutation: " + name + " is caught", mm === false); });
      const scoped = ["range-random", "range-best"].every((i) => /^Unselected and lightly optimised elevens only/.test(R.rows.find((r) => r.id === i).note) && /not the plan's own eleven/.test(R.maps[i].params.scope));
      const lim = R.limits.some((l) => /^Do not apply these ranges to the plan's own eleven or a wildcard eleven/.test(l)) && R.limits.some((l) => /land odds have shown no skill on 16 lodged claims/.test(l));
      ok("(k) the two range rows are scoped to unselected and lightly optimised elevens, and the limits say not to widen the plan's own or a wildcard eleven and that land odds have shown no skill", scoped && lim);
      const lr = R.rows.find((r) => r.id === "land-odds"), lm = R.maps["land-odds"];
      ok("(k) land-odds: a Draft row, too few to say, with the flat rate and its interval on 16 claims; maps[\"land-odds\"] carries the helper the screens print (about 3 in 4, never 100%) and its provenance as an outside replay",
        !!lr && lr.game === "draft" && lr.method === "none" && lr.cal === null && lr.raw.v === 0.75 && lr.raw.lo === 0.51 && lr.raw.hi === 0.9 && lr.n.obs === 16 && /^Too few to say/.test(lr.note) &&
        !!lm && lm.method === "none" && lm.params.flat === 0.75 && lm.params.lo === 0.51 && lm.params.hi === 0.9 && lm.params.n === 16 && lm.params.certainByRule === "first in the order and first on the list" && /never 100%/.test(lm.params.print) && lm.fittedOn.outside === true);
    }

    try { fs.rmSync(tmp2, { recursive: true, force: true }); } catch (e) { /* leave it */ }
  }
}

console.log("SUITE calibration " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
