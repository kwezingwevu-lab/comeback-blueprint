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
 *       rosters' elevens; scoring a finished week fills outcomes from the block (and an unfinished week fills none),
 *       scores one row per match, never pools Classic with Draft (a pooling copy is caught)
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
      "p-start", "p-60", "p-play", "p-cs", "match-odds", "p-big6", "p-big10", "range-random", "range-best"];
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
    const ledKeys = Object.keys(R.ledger).sort().join(",");
    ok("(f) every note, the ledger note and every limit fit the card (at most 400 characters), and the ledger summary carries the contract's keys only (" + ledKeys + ")",
      R.rows.every((r) => r.note.length <= 400) && R.ledger.note.length <= 400 && R.limits.every((l) => l.length <= 400) && ledKeys === "brier,coverage80,note,resolved,rows",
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
      const a1 = LED.append(root2, pre, o), bytes1 = fs.readFileSync(path.join(root2, "data", "forecast_ledger.json"), "utf8"), a2 = LED.append(root2, pre, o), bytes2 = fs.readFileSync(path.join(root2, "data", "forecast_ledger.json"), "utf8");
      ok("(j) append adds today's forecasts once per (id, hash) and a second append adds none, leaving the file's bytes as they were (" + a1.added + " rows; PRE without certainty accepted)",
        a1.added > 0 && a2.added === 0 && a2.total === a1.total && bytes1 === bytes2 && !("certainty" in pre), a1.added + " then " + a2.added);
      const seeded = readJson(LEDJ), again = LED.rowsFrom(pre, { DATA: block, PLAN: plan, FORECAST: fc }).rows;
      ok("(j) the committed ledger is exactly what append writes from the committed data/pre.json (" + seeded.rows.length + " rows, hash " + pre.hash + ")",
        JSON.stringify(seeded.rows) === JSON.stringify(again) && seeded.rows.every((r) => r.hash === pre.hash && r.outcome === null && r.scoredAt === null && (Number.isFinite(r.p) || (r.range && r.range.p10 <= r.range.p50 && r.range.p50 <= r.range.p90))), seeded.rows.length + " v " + again.length);
      const g = block.gw.next, me = block.draft.me, mt = block.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)), opp = mt && (mt.a === me ? mt.b : mt.a), w0 = plan.plan.weeks[0];
      const P = {}; block.players.forEach((p) => { P[p.id] = p; });
      const withCert = Object.assign(clone(pre), { hash: "test-cert", certainty: { entries: {
        ["d-h2h-" + g]: { ok: true, game: "draft", kind: "h2h", a: me, b: opp, p: 0.7, basis: { weeks: [g] } },
        ["c-armband-" + g]: { ok: true, game: "classic", kind: "armband", a: P[w0.cap].n, b: P[w0.vice].n, p: 0.55, basis: { weeks: [g] } },
        "c-wc-nowfh-season": { ok: true, game: "classic", kind: "wildcard", a: "now", b: "plan", p: 0.6, basis: { weeks: [g] } },
        "d-assault": { ok: false, game: "draft", p: 0.5 } } } });
      const a3 = LED.append(root2, withCert, o), L3 = LED.load(root2), cert = L3.rows.filter((r) => /^cert:/.test(r.id));
      ok("(j) with PRE.certainty present, the entries that settle on points are logged (" + cert.map((r) => r.id).join(", ") + ") and the season one and the failed one are not",
        cert.length === 2 && cert.some((r) => r.id === "cert:d-h2h-" + g) && cert.some((r) => r.id === "cert:c-armband-" + g) && a3.skipped.some((s) => /c-wc-nowfh-season/.test(s)), a3.skipped.join(" · "));
      // a finished week: the block with GW g played, a win for me, the captain outscoring the vice
      const done = clone(block); done.gw.lastDone = g; done.asOf = "2026-12-08T00:00:00Z";
      const dm = done.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)); dm.fin = true; if (dm.a === me) { dm.ap = 50; dm.bp = 40; } else { dm.ap = 40; dm.bp = 50; }
      const DP = {}; done.players.forEach((p) => { DP[p.id] = p; }); DP[w0.cap].h = DP[w0.cap].h || {}; DP[w0.cap].h[g] = [90, 9, 0, 0, 0, 1, 1, 0, 0, 0]; DP[w0.vice].h = DP[w0.vice].h || {}; DP[w0.vice].h[g] = [90, 2, 0, 0, 0, 1, 0, 0, 0, 0];
      const early = LED.score(root2, block), filled = LED.fill(LED.load(root2), done), byId = {}; filled.rows.forEach((r) => { byId[r.id + "|" + r.hash] = r; });
      const at = (id, hs) => byId[id + "|" + (hs || pre.hash)];
      const due = filled.rows.filter((r) => r.resolveGw <= g), notDue = filled.rows.filter((r) => r.resolveGw > g);
      const S = LED.summarise(filled, done);
      // one row per match (event) per publish, recounted here: a certainty entry first, then the unconditional row
      const pick = {}; filled.rows.filter((r) => r.outcome != null && Number.isFinite(r.p)).forEach((r) => { const k = r.game + "|" + (r.event || r.id) + "|" + r.hash, pr = /^cert:/.test(r.id) ? 0 : r.cond ? 2 : 1;
        if (pr < 2 && (!pick[k] || pr < pick[k].pr)) pick[k] = { pr, r }; });
      const brierOf = (g) => { const L = Object.values(pick).filter((x) => x.r.game === g).map((x) => x.r); return L.length ? L.reduce((s, r) => s + (r.p - r.outcome) * (r.p - r.outcome), 0) / L.length : null; };
      const mineD = brierOf("draft"), mineC = brierOf("classic"), P2 = filled.rows.filter((r) => r.outcome != null && Number.isFinite(r.p)), pooled = P2.reduce((s, r) => s + (r.p - r.outcome) * (r.p - r.outcome), 0) / P2.length;
      ok("(j) scoring a finished week fills its outcomes from the block — the head-to-heads " + (at("h2h-" + g) || {}).outcome + ", the certainty pair " + (at("cert:d-h2h-" + g, "test-cert") || {}).outcome + ", the armband " + (at("cert:c-armband-" + g, "test-cert") || {}).outcome +
        " — stamped with the block's time, and leaves every later week empty (" + due.length + " due, " + notDue.length + " later); the summary's Brier score recounted here matches",
        early.resolved === 0 && at("h2h-" + g).outcome === 1 && at("assault-h2h-" + g + "-now").outcome === 1 && at("cert:d-h2h-" + g, "test-cert").outcome === 1 && at("cert:c-armband-" + g, "test-cert").outcome === 1 &&
        due.every((r) => r.outcome != null && r.scoredAt === done.asOf) && notDue.every((r) => r.outcome === null) && S.resolved === due.length,
        JSON.stringify(S));
      const nD = Object.values(pick).filter((x) => x.r.game === "draft").length;
      ok("(j) one row per match per publish is scored: " + P2.filter((r) => r.game === "draft").length + " settled Draft chances on " + nD + " matches-and-publishes give " + S.byGame.draft.chances + " scored; Draft Brier " + (S.byGame.draft.brier) + " and Classic " + S.byGame.classic.brier +
        " recounted here; with both games settled the top-level Brier is null and the note keeps them apart (pooled, every row once, it would read " + pooled.toFixed(4) + ")",
        S.byGame.draft.chances === nD && Math.abs(S.byGame.draft.brier - mineD) < 1e-6 && Math.abs(S.byGame.classic.brier - mineC) < 1e-6 && S.brier === null && S.logLoss === null && /never pooled/.test(S.note) && S.note.length <= 400 &&
        Math.abs(pooled - mineD) > 1e-6, JSON.stringify(S.byGame));
      let pool = null, perr = ""; try { const src = fs.readFileSync(LEDP, "utf8"), anchor = "const both = (k) => byGame.classic[k] && byGame.draft[k]"; if (src.split(anchor).length !== 2) throw new Error("anchor not found once");
        const f = path.join(tmp2, "score_ledger_pooled.cjs"); fs.writeFileSync(f, src.split(anchor).join("const both = (k) => false")); pool = require(f); } catch (e) { perr = e.message; }
      const PS = pool && pool.summarise(filled, done);
      ok("(j) mutation: a copy that lets one game's figure stand for both when both are settled is caught (it reports Brier " + (PS && PS.brier) + " where the rule says null)", !!PS && PS.brier !== null, perr);
      // the roster a conditional row assumes: met only when it is the fifteen fielded
      const asIsRow = filled.rows.find((r) => r.id === "assault-h2h-" + g + "-now" && r.hash === pre.hash), fielded = clone(done);
      fielded.draft.myGws = (fielded.draft.myGws || []).filter((x) => x.gw !== g).concat([{ gw: g, picks: asIsRow.resolve.roster.map((id, i) => ({ id, pos: i + 1, pts: 0 })) }]);
      const other = clone(fielded); other.draft.myGws.find((x) => x.gw === g).picks[0].id = -1;
      ok("(j) a conditional head-to-head row counts only when its roster is the fifteen fielded that week: met " + LED.condMet(asIsRow, fielded) + " with the same fifteen, " + LED.condMet(asIsRow, other) + " with one changed, unknown (" + LED.condMet(asIsRow, done) + ") before the week's picks are in the block",
        LED.condMet(asIsRow, fielded) === true && LED.condMet(asIsRow, other) === false && LED.condMet(asIsRow, done) === null, "");
      const drawn = clone(done); const dmm = drawn.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)); dmm.ap = 50; dmm.bp = 50;
      const fd = LED.fill(LED.load(root2), drawn), bd = {}; fd.rows.forEach((r) => { bd[r.id + "|" + r.hash] = r; });
      ok("(j) a draw settles the strict win chance as 0 and the ties-half certainty pair as 0.5, as each row's target says",
        bd["h2h-" + g + "|" + pre.hash].outcome === 0 && bd["cert:d-h2h-" + g + "|test-cert"].outcome === 0.5, "");
      // leagues: a forecast's league is the block's only when its place now matches; the row settles on that league's id
      const leagueRows = seeded.rows.filter((r) => r.resolve.type === "classic-league"), LG = {}; block.classic.leagues.forEach((l) => { LG[l.id] = l; });
      const nowOf = (name) => { let cell = null; fc.classic.sections.forEach((s2) => { const j = s2.cols.findIndex((c) => String(c).trim() === "Now"); s2.rows.forEach((r) => { if (r.k === name && j >= 0) cell = r.cells[j]; }); }); return cell; };
      const matched = leagueRows.every((r) => { const l = LG[r.resolve.id], m = /^(\d+)\D+of\s+(\d+)$/.exec(String(nowOf(r.resolve.name)).trim()); return l && m && l.rank === +m[1] && l.n === +m[2]; });
      const stray = fc.classic.sections.filter((s2) => /^Head-to-head/i.test(s2.title)).reduce((a, s2) => a.concat(s2.rows.map((r) => r.k)), []).filter((k) => !leagueRows.some((r) => r.resolve.name === k));
      const anyL = block.classic.leagues.find((l) => l.type === "x"), sfx = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
      ok("(j) every league row settles on a league id whose place and size now are the forecast's own (" + leagueRows.length + " rows); the head-to-head leagues the block does not carry, or carries under another place, are not logged (" + stray.join(", ") + "); the matcher finds a league given its true place",
        leagueRows.length > 0 && matched && stray.length > 0 && LED.leagueFor(anyL.name, sfx(anyL.rank) + " of " + anyL.n, block).id === anyL.id && LED.leagueFor(anyL.name, sfx(anyL.rank + 1) + " of " + anyL.n, block).id == null, "");
      // a claim settles on the two rosters' best elevens, the event the certainty entry forecasts
      const line = (pre.claims && pre.claims.sheet || [])[0], cl = line && Object.assign(clone(pre), { hash: "test-claim", certainty: { entries: { ["d-claim-" + line.add + "-" + line.drop]: { ok: true, game: "draft", kind: "claim", a: "x", b: "y", p: 0.6, basis: { weeks: [g + 1, g + 2] } } } } });
      const a4 = cl ? LED.append(root2, cl, o) : null, crow = cl ? LED.load(root2).rows.find((r) => r.id === "cert:d-claim-" + line.add + "-" + line.drop) : null;
      const sides = crow && crow.resolve.type === "sides" && [g + 1, g + 2].every((w) => { const sp = crow.resolve.weeks[w]; return sp && sp.a.xi.length === 11 && sp.b.xi.length === 11 && sp.a.c === null; });
      const withAdd = crow && [g + 1, g + 2].some((w) => crow.resolve.weeks[w].a.xi.concat(crow.resolve.weeks[w].a.bench).includes(line.add)) && [g + 1, g + 2].every((w) => !crow.resolve.weeks[w].b.xi.concat(crow.resolve.weeks[w].b.bench).includes(line.add));
      ok("(j) a Draft claim row settles on the roster with the swap against the roster as it is, each week's best eleven with the game's substitutions, as the certainty entry forecasts (not on the two players alone)", !!sides && !!withAdd, a4 ? a4.skipped.join(" · ") : "no sheet line");
      // a corrected republish under the same input hash is recorded
      const fixed = clone(pre); fixed.h2h.win = Math.round((pre.h2h.win - 0.05) * 1e4) / 1e4; const before = LED.load(root2).rows.length, a5 = LED.append(root2, fixed, o), a6 = LED.append(root2, fixed, o);
      ok("(j) a republish with the same input hash but a changed figure is logged once (" + a5.added + " row), and repeating it adds none", a5.added === 1 && a6.added === 0 && LED.load(root2).rows.length === before + 1, a5.added + " then " + a6.added);
    }
    try { fs.rmSync(tmp2, { recursive: true, force: true }); } catch (e) { /* leave it */ }
  }
}

console.log("SUITE calibration " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
