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
 *   (f) shape: every row in the shared contract's shape, every interval holding its own point, every verdict the rule's
 *   (g) determinism: the committed data/calibration.json is a fresh run's bytes; two small in-process runs are byte-equal,
 *       and a copy of the module with an unseeded draw is caught
 *   (h) maps: the isotonic map is monotone (a shuffled map is caught); a three-week block gives identity everywhere (the
 *       minimum-sample rule, and with the rule switched off the same block does not); no leakage (week k's out-of-sample
 *       figure does not move when week k's outcomes do, and the leak mutation is caught)
 *   (i) recounts made here, independently of the module: the raw Brier score of the chance of starting, and the raw 80%
 *       coverage of the random elevens, from the block's own minutes and points
 *   (j) the ledger: append is idempotent, accepts a PRE without certainty and one with it, and scoring a finished week
 *       fills outcomes from the block (and an unfinished week fills none)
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
    const VERD = ["within error", "corrected", "off", "cannot be scored yet"], METH = ["identity", "linear", "isotonic", "beta", "spread", "conformal", "none", "platt"];
    const ivOk = (b) => b === null || (b && [b.v, b.lo, b.hi].every(Number.isFinite));
    const badShape = R.rows.filter((r) => !(typeof r.id === "string" && ["both", "classic", "draft"].includes(r.game) && typeof r.what === "string" && typeof r.metric === "string" &&
      (r.target === null || Number.isFinite(r.target)) && ivOk(r.raw) && ivOk(r.cal) && r.n && Number.isInteger(r.n.weeks) && Number.isInteger(r.n.obs) && METH.includes(r.method) && VERD.includes(r.verdict) && typeof r.note === "string" && r.note.length > 20));
    ok("(f) every row carries id, game, what, metric, target, raw {v, lo, hi}, cal or null, n {weeks, obs}, method, verdict and a note (" + R.rows.length + " rows)", badShape.length === 0, badShape.map((r) => r.id).join(" · "));
    const ids = R.rows.map((r) => r.id), want = ["ep-level-all", "ep-level-gk", "ep-level-def", "ep-level-mid", "ep-level-fwd", "ep-slope", "ep-top15", "p-start", "p-60", "p-cs", "match-odds", "p-big6", "p-big10", "range-random", "range-best"];
    ok("(f) the nine kinds of row are all there, each once (" + want.length + " ids)", want.every((i) => ids.filter((x) => x === i).length === 1) && new Set(ids).size === ids.length, want.filter((i) => !ids.includes(i)).join(","));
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
    const thin = three.rows.filter((r) => /^p-/.test(r.id));
    const loose = CAL.build({ root: ROOT, weeks: W.slice(0, 3).map((w) => w.k), nsim: 300, nrand: 20, nbest: 10, minWeeks: 0, minObs: 0 }).rows.filter((r) => /^p-/.test(r.id));
    ok("(h) a three-week block gives identity in every chance row (" + thin.length + " rows: " + thin.map((r) => r.method).join(", ") + "); mutation: with the minimum-sample rule switched off the same three weeks keep a map (" + loose.map((r) => r.id + " " + r.method).join(", ") + ")",
      thin.length >= 5 && thin.every((r) => r.method === "identity" && r.cal === null) && loose.some((r) => r.method !== "identity"), loose.map((r) => r.method).join(","));
    const h = 4, flip = obsStart.map((o) => (o.w === h ? { w: o.w, p: o.p, y: 1 - o.y } : o));
    const same = (u, v) => obsStart.every((o, i) => o.w !== h || Math.abs(u[i] - v[i]) < 1e-12);
    const clean = ["platt", "beta", "isotonic"].every((m) => same(CAL.lowoPredict(obsStart, W.length, m), CAL.lowoPredict(flip, W.length, m)));
    const leaky = ["platt", "beta", "isotonic"].filter((m) => !same(CAL.lowoPredict(obsStart, W.length, m, { leak: true }), CAL.lowoPredict(flip, W.length, m, { leak: true })));
    ok("(h) no leakage: week " + W[h].k + "'s leave-one-week-out figures do not move when its own outcomes are reversed, for all three maps; mutation: with the week wrongly kept in its own fit they move (" + leaky.join(", ") + ")",
      clean && leaky.length === 3, "clean " + clean + " leaky " + leaky.join(","));

    /* (i) independent recounts */
    { const live = E.create(block, { noCalib: true }), fixedK = { ka: live.calib.ka, kd: live.calib.kd }; let n = 0, s = 0;
      W.forEach((wk) => { const D = B.truncate(block, wk.k), M = E.create(D, { fixedK, noCalib: true });
        D.players.forEach((q) => { if (q.mins <= 0 || !M.fx(q.t, wk.k).length) return; let none = 1; M.parts(q, wk.k).det.forEach((d) => { none *= 1 - d.pStart; });
          const full = block.players.find((x) => x.id === q.id), hh = full.h && full.h[wk.k], y = hh && hh[5] > 0 ? 1 : 0; n++; s += (1 - none - y) * (1 - none - y); }); });
      const got = R.maps["p-start"].params.brier.raw, mine = s / n;
      ok("(i) the raw Brier score of the chance of starting, recounted here from the block (" + n + " forecasts): " + mine.toFixed(4) + " against the scorecard's " + got, Math.abs(mine - got) < 6e-5 && n === R.rows.find((r) => r.id === "p-start").n.obs, mine + " v " + got);
    }
    { const P = {}; block.players.forEach((p) => { P[p.id] = p; }); let n = 0, inn = 0, agree = 0;
      W.forEach((wk) => (wk.sim ? wk.sim.random : []).forEach((t) => {
        const hh = (id) => P[id].h && P[id].h[wk.k], pl = (id) => !!(hh(id) && hh(id)[0] > 0), pt = (id) => (hh(id) ? hh(id)[1] : 0);
        let y = 0; t.ids.xi.forEach((id) => { y += pt(id); });                         // random elevens carry no bench, so no substitution can happen
        if (t.ids.c != null && pl(t.ids.c)) y += pt(t.ids.c); else if (t.ids.v != null && pl(t.ids.v)) y += pt(t.ids.v);
        n++; if (y === t.y) agree++; if (y >= t.q[1] - 1e-9 && y <= t.q[5] + 1e-9) inn++; }));
      const row = R.rows.find((r) => r.id === "range-random");
      ok("(i) the raw 80% coverage of the random elevens, recounted here from the block's own points (" + n + " team-weeks): " + (inn / n).toFixed(4) + " against the scorecard's " + row.raw.v + "; every actual score agrees (" + agree + "/" + n + ")",
        n > 0 && agree === n && Math.abs(inn / n - row.raw.v) < 6e-5 && n === row.n.obs, inn / n + " v " + row.raw.v);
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
      const S = LED.summarise(filled, done), P2 = filled.rows.filter((r) => r.outcome != null && Number.isFinite(r.p)), mine = P2.reduce((s, r) => s + (r.p - r.outcome) * (r.p - r.outcome), 0) / P2.length;
      ok("(j) scoring a finished week fills its outcomes from the block — the head-to-heads " + (at("h2h-" + g) || {}).outcome + ", the certainty pair " + (at("cert:d-h2h-" + g, "test-cert") || {}).outcome + ", the armband " + (at("cert:c-armband-" + g, "test-cert") || {}).outcome +
        " — stamped with the block's time, and leaves every later week empty (" + due.length + " due, " + notDue.length + " later); the summary's Brier score recounted here matches",
        early.resolved === 0 && at("h2h-" + g).outcome === 1 && at("assault-h2h-" + g + "-now").outcome === 1 && at("cert:d-h2h-" + g, "test-cert").outcome === 1 && at("cert:c-armband-" + g, "test-cert").outcome === 1 &&
        due.every((r) => r.outcome != null && r.scoredAt === done.asOf) && notDue.every((r) => r.outcome === null) && S.resolved === due.length && Math.abs(S.brier - mine) < 1e-6,
        JSON.stringify(S));
      const drawn = clone(done); const dmm = drawn.draft.matches.find((m) => m.gw === g && (m.a === me || m.b === me)); dmm.ap = 50; dmm.bp = 50;
      const fd = LED.fill(LED.load(root2), drawn), bd = {}; fd.rows.forEach((r) => { bd[r.id + "|" + r.hash] = r; });
      ok("(j) a draw settles the strict win chance as 0 and the ties-half certainty pair as 0.5, as each row's target says",
        bd["h2h-" + g + "|" + pre.hash].outcome === 0 && bd["cert:d-h2h-" + g + "|test-cert"].outcome === 0.5, "");
    }
    try { fs.rmSync(tmp2, { recursive: true, force: true }); } catch (e) { /* leave it */ }
  }
}

console.log("SUITE calibration " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
