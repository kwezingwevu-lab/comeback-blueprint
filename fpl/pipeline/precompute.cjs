#!/usr/bin/env node
/*
 * pipeline/precompute.cjs — data/pre.json: the heavy searches, run once when the app is built (v110 D0).
 *
 *   node pipeline/precompute.cjs [--dry-run]            (build.cjs calls it before assembling)
 *
 * WHY IT EXISTS
 *   The v111 kit ran its expensive searches in build.js so the page opens on a phone without waiting for them
 *   (/home/claude/app/build.js lines 9-33). The repo ships the same engine (src/mc_engine.js) and the same analysis
 *   layer (src/mc_analysis.js), so the same searches run here, once per build, and the app reads their results
 *   from the PRECOMPUTED block (CONTRACT §2) as `PRE`. Every search can still be re-run in the page on `props.mc.E`.
 *
 * WHAT IT WRITES — { at, hash, claims, trades, transfers, classicSim, h2h, review, draftMoves, changes, december, season, draftAssault,
 *                    forecast, calibration, solio, nextPlan, matchups, certainty, bbSubs }
 *   matchups    pipeline/matchups.cjs (E-259): every cup and head-to-head match, week by week, each game on its own half, with
 *               the id of the certainty entry that chances each Classic match; folded before the certainty build, which draws
 *               them. Pure and on a fresh engine. The Classic half says why when data/live.json carries no matchup feed.
 *   solio       pipeline/solio.cjs fold (E-236): Solio Analytics' copy (data/solio.json), its record, and the one tie-break result
 *               (tieBreaks) every surface prints; pipeline/weekly.cjs makes the identical call, and this script refuses (exit 4)
 *               when data/weekly.js prints another armband or Draft eleven on the same hash.
 *   hash        the export hash of data/mc_data.json (pipeline/export.js buildInput): the data this was computed on.
 *   claims      buildDraftSheet(M, MC, PLAN.draft.pairs, { mc: true, fitOnly: true }) — the Draft claims sheet in
 *               lodging order with the Monte Carlo orderings; no flagged player lodged, the held pairs in .held.
 *               After the week's waiver run it also carries phase "free", now (the free agents to sign, in order),
 *               next (the next run's time, the manager's place and the locked players worth a claim), heldBack and
 *               valueAfter (E-203). pipeline/weekly.cjs makes exactly this call, so data/weekly.js writes these lines
 *               line for line, and this script refuses to write when the two disagree on the same hash.
 *   trades      tradeGroups(findTrades(M, MC)) — like-for-like swaps with every rival, "both gain" apart from "ask".
 *   transfers   greedyTransfers(M, MC) — the kit's greedy Classic transfer search, moves named out -> in.
 *   classicSim  classicGameweekSim(M, MC) — the Classic gameweek in focus, simulated (fixed draws and seed).
 *   h2h         headToHead(M, MC) — the Draft head-to-head in focus, simulated (fixed draws and seed).
 *   review      reviewSummary(M, MC, { weeks: 5 }) — each game's last five finished gameweeks, on its own.
 *   draftMoves  the top distinct Draft moves over the waiver pool, the managers who claim ahead of this one with the
 *               moves they are modelled to take, and the distinct moves left if they take them (build.js 25-33).
 *   changes     data/changes.json — what this build changed, in SA English, with no figure a reader cannot check.
 *   Every result carries its game where it has one; nothing here adds a Classic figure to a Draft figure (§1.1).
 *
 * DETERMINISTIC. Every simulation runs on the analysis layer's fixed seeds, and the only clock is `at`, which sits
 * outside what verify.sh compares. `at` changes only when the payload does: a re-run on identical inputs rewrites
 * nothing, so `node build.cjs` still reproduces the tree byte for byte.
 *
 * REFUSES (exit 3, nothing written) when data/plan.json's hash is not the export hash of data/mc_data.json: a
 * precompute on a plan solved for other data is a lie (E-101: content, never clocks). Refuses (exit 4) when the
 * WEEKLY block carries the same hash and lodges a different claims sheet — two sheets for one plan is a defect.
 * A WEEKLY block written from an older plan is reported, not refused: qa/verify.sh I23 holds the four hashes equal.
 */
"use strict";

const fs = require("fs"), path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "data", "pre.json");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

/* The kit's own method parameters (build.js lines 25, 31 and 33), named rather than typed inline. None is a fact
   about the season: the number of distinct moves listed, how different two moves must be to count as distinct,
   and how many moves each manager claiming ahead is modelled to take. */
const TOP_MOVES = 5, DISTINCT_MIN = 0.5, AHEAD_TAKES = 3;
const REVIEW_WEEKS = 5;

class Refusal extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

function compute() {
  const MC = readJson("data/mc_data.json"), PLAN = readJson("data/plan.json");
  const CHANGES = fs.existsSync(path.join(ROOT, "data", "changes.json")) ? readJson("data/changes.json") : [];
  if (!Array.isArray(CHANGES) || !CHANGES.every((c) => typeof c === "string" && c.trim())) throw new Refusal("data/changes.json must be an array of non-empty strings", 3);
  const MCE = require(path.join(ROOT, "src", "mc_engine.js"));
  const AN = require(path.join(ROOT, "src", "mc_analysis.js"));
  const { buildInput } = require(path.join(ROOT, "pipeline", "export.js"));
  const M = MCE.create(MC);

  const hash = buildInput(MC, M).hash;
  if (PLAN.hash !== hash) {
    throw new Refusal("data/plan.json was solved on " + PLAN.hash + " but data/mc_data.json exports " + hash +
      " — a precompute on a plan solved for other data is a lie; re-run the solve and pipeline/plan.cjs first", 3);
  }
  if (!PLAN.draft || !PLAN.draft.ok || !Array.isArray(PLAN.draft.pairs)) throw new Refusal("data/plan.json carries no solved Draft roster", 3);

  const H = AN.mcHorizon(M, MC);
  const claims = AN.buildDraftSheet(M, MC, PLAN.draft.pairs, { mc: true, fitOnly: true });
  /* E-236 (5 Dec 2026, the manager's ask: Solio Analytics as a second view and a tie-break from GW15). The copy and its record come from
     the chain's SOLIO stage (data/solio.json, data/solio_record.json); the tie-breaks are made here by the one function
     (pipeline/solio.cjs tieBreaks, on a fresh engine), the same call pipeline/weekly.cjs makes. Never throws: a missing or
     mismatched copy is folded as ok false with its reason, and every lineup is then printed as before. */
  const SOL = require(path.join(ROOT, "pipeline", "solio.cjs"));
  let STATE = null; try { STATE = readJson("state/kwezi.json"); } catch (e) { STATE = null; }
  const solio = SOL.fold({ MC, PLAN, STATE, sheet: claims, root: ROOT, hash });
  const trades = AN.tradeGroups(AN.findTrades(M, MC));
  const transfers = AN.greedyTransfers(M, MC);
  const classicSim = AN.classicGameweekSim(M, MC);
  const h2h = AN.headToHead(M, MC);
  const review = AN.reviewSummary(M, MC, { weeks: REVIEW_WEEKS });

  const roster = M.draftRoster(), all = M.draftMoves(roster, H.next, H.dEnd);
  const pack = (a) => a.map((m) => ({ add: m.add.id, drop: m.drop.id, how: m.how || M.howToGet(m.add), gain: m.gain, gainNext: m.gainNext }));
  const ct = M.contested(H.next, H.dEnd, AHEAD_TAKES);
  const taken = new Set([].concat.apply([], Object.values(ct.picks).map((v) => v.map((m) => m.add))));
  const backups = taken.size
    ? pack(M.bestDistinctMoves(M.draftMoves(roster, H.next, H.dEnd, { pool: M.waiverPool().filter((p) => !taken.has(p.id)) }), TOP_MOVES, DISTINCT_MIN))
    : [];
  const draftMoves = { game: "draft", gw: H.next, horizonEnd: H.dEnd, top: pack(M.bestDistinctMoves(all, TOP_MOVES, DISTINCT_MIN)),
    ahead: ct.ahead, contested: ct.picks, backups: backups };

  /* The month's mini-league race (pipeline/december.cjs, the manager's ask of 30 Nov 2026) and the full-season view of
     the first wildcard (pipeline/season.py, folded only when it was solved on this data). Both optional: absent is said. */
  let december = null, season = null;
  try { december = require(path.join(ROOT, "pipeline", "december.cjs")).decemberRace(M, MC, PLAN, readJson("data/live.json"), { arm0: SOL.printedArmband(solio.tieBreaks, PLAN, MC) }); }
  catch (e) { december = { ok: false, why: String(e && e.message || e) }; }
  if (fs.existsSync(path.join(ROOT, "data", "solver_season.json"))) {
    const SS = readJson("data/solver_season.json");
    const pk = require(path.join(ROOT, "pipeline", "season_ep.cjs")).planKey(PLAN);
    if (SS.hash === hash && SS.planKey === pk) {
      const slimPath = (r) => Object.assign({ label: r.label, window: r.window, rest: r.rest, season: r.season, tol: r.tol, proven: r.proven, chipsPlayed: r.chipsPlayed,
        windows: r.windows.map((w) => ({ from: w.from, to: w.to, total: w.total, gap: w.gap, chips: w.chips })) }, typeof r.sameAs === "string" ? { sameAs: r.sameAs } : {});
      const paths = {}; ["plan", "latest", "solver", "never", "nowfh"].forEach((k) => { if (SS.paths[k]) paths[k] = slimPath(SS.paths[k]); });
      // E-251: whether the free hit is still in hand (older season files say nothing and read as held), and which paths are one plan
      season = { from: SS.from, to: SS.to, proven: SS.proven, delta: SS.delta, paths, fhHeld: SS.fhHeld !== false, same: SS.same && typeof SS.same === "object" ? SS.same : {} };
    } else season = { ok: false, why: SS.hash !== hash ? "solved on other data (" + SS.hash + ")" : "solved for another plan on this data (" + SS.planKey + ", this plan " + pk + ")" };
  }
  /* The Draft full assault (pipeline/draft_assault.cjs, the manager's ask of 30 Nov 2026): the best fifteen, the month's weekly
     signings, the trade asks apart, and the month's head-to-heads on today's roster and the assault's. Draft only. */
  let draftAssault = null;
  try { draftAssault = require(path.join(ROOT, "pipeline", "draft_assault.cjs")).draftAssault(M, MC, PLAN, { claims, trades }, AN); }
  catch (e) { draftAssault = { ok: false, why: String(e && e.message || e) }; }
  /* The finishing forecast (the manager's asks of 30 Nov 2026: "predict the rank in mini leagues and overall", "at the end of
     GW19 and at the end of GW38", "also H2H and Cup"): data/forecast.json, rebuilt from the block on every refresh by
     pipeline/forecast.cjs (the chain's FORECAST stage, E-234; until 4 Dec 2026 a snapshot written outside the chain), folded
     here as it stands with its own time, never recomputed here. Optional: absent is said. */
  let forecast = null;
  if (fs.existsSync(path.join(ROOT, "data", "forecast.json"))) {
    try { const F = readJson("data/forecast.json"); forecast = F && typeof F === "object" && typeof F.at === "string" ? F : { ok: false, why: "no time on the forecast" }; }
    catch (e) { forecast = { ok: false, why: String(e && e.message || e) }; }
  }
  /* The next gameweek's plan (29 Dec 2026, the manager: "Merge this with the current live app"): data/next_plan.json, written by
     hand from handover/gw19-plan, folded as it stands with its own time. Player ids only; each part carries the instant it
     lapses (`until`), and the interface draws nothing after it. Optional: absent or unreadable draws nothing. */
  let nextPlan = null;
  if (fs.existsSync(path.join(ROOT, "data", "next_plan.json"))) {
    try { const N = readJson("data/next_plan.json"); nextPlan = N && typeof N === "object" && N.schema === 2 && typeof N.made === "string" ? N : null; }
    catch (e) { nextPlan = null; }
  }
  /* E-228 (30 Nov 2026, the manager's asks on statistical certainty and calibration).
     The calibration scorecard is measured by its own chain stage (pipeline/calibration.cjs --write: data/calibration.json) and
     folded only when it was measured on this block (the same hash); a scorecard from other data draws nothing. */
  let calibration = null;
  if (fs.existsSync(path.join(ROOT, "data", "calibration.json"))) {
    try { const CB = readJson("data/calibration.json"); calibration = CB && typeof CB === "object" && CB.hash === hash && Array.isArray(CB.rows) ? CB : null; }
    catch (e) { calibration = null; }
  }
  /* E-259 (19 Dec 2026, the manager: "winning every weekly fpl cup and H2H game", "a permanent part of the app and GW by GW
     objectives"): every match, week by week, folded before the certainty build so it can draw the Classic ones. Pure, on a
     fresh engine; never throws: each half is worked out on its own, and a failure of the stage itself (the module did not load)
     folds both halves ok false with a plain reason. The raw message goes to this log, never to the page (19 Dec 2026's second
     read: it can name a file). */
  let matchups = null;
  const muLog = function (m) { console.warn("precompute: " + m); };
  try {
    let LIVE = null; try { LIVE = readJson("data/live.json"); } catch (e) { LIVE = null; }
    matchups = require(path.join(ROOT, "pipeline", "matchups.cjs")).matchups(MCE.create(MC), MC, LIVE, muLog);
  } catch (e) {
    muLog("the matches could not be worked out: " + String(e && e.message || e).split("\n")[0].slice(0, 200));
    const why = "the matches could not be worked out in this build";
    matchups = { classic: { game: "classic", ok: false, why, record: [], weeks: [], later: [] }, draft: { game: "draft", ok: false, why, record: null, weeks: [], later: [] } };
  }
  const payload = { hash, claims, trades, transfers, classicSim, h2h, review, draftMoves, changes: CHANGES, december, season, draftAssault, forecast, calibration, solio, nextPlan, matchups, certainty: null, bbSubs: null };
  /* How sure each call is (pipeline/certainty.cjs): built last, from the block above and the plan, on fixed seeds. Its clock is
     held still and its time is the data's own, so the payload is the same bytes on every run (precompute writes only on change). */
  try {
    const CT = require(path.join(ROOT, "pipeline", "certainty.cjs")).build({ root: ROOT, now: function () { return 0; }, inputs: { MC: MC, PLAN: PLAN, PRE: payload } });
    if (CT && typeof CT === "object" && CT.entries && typeof CT.entries === "object") { CT.at = typeof MC.asOf === "string" ? MC.asOf : null; CT.ms = 0; payload.certainty = CT; }
  } catch (e) { payload.certainty = null; }

  /* E-233 (4 Dec 2026, the manager: "show the substitution-adjusted Bench Boost gain in the table"): the Bench Boost's gain in its
     week on expected points (the figure the table prints) and counted with the game's automatic substitutions (the bench covers
     a starter who does not play, with or without the chip). One shared-draw family per week on the certainty block's own
     engine call and seeds, 20,000 draws. Player ids only. Never throws: any failure is null and the interface prints what it
     printed before. */
  try { payload.bbSubs = bbSubsBlock(MC, PLAN, payload.solio && payload.solio.tieBreaks); } catch (e) { payload.bbSubs = null; }

  /* The WEEKLY block lodges the same sheet: same call, same plan. Compared by Draft code, as the block writes it. */
  let weeklyNote = "";
  try {
    const W = (new Function(fs.readFileSync(path.join(ROOT, "data", "weekly.js"), "utf8") + "\n;return WEEKLY;"))();
    if (W.hash === hash) {
      const LIVE = readJson("data/live.json"), codeOf = {};
      (LIVE.elements || []).forEach((e) => { codeOf[e.id] = Number(e.code); });
      const LN = AN.sheetLines(claims), seq = (a) => a.map((q) => codeOf[q.drop] + ">" + codeOf[q.add]).join(",");
      const written = (a) => (a || []).map((c) => Number(c.out) + ">" + Number(c.in)).join(",");
      const mine = seq(LN.now), theirs = written(W.draft && W.draft.claims);
      if (mine !== theirs) throw new Refusal("the Draft sheet (" + LN.now.length + " lines) is not the one data/weekly.js writes on the same hash " + hash + " — re-run pipeline/weekly.cjs", 4);
      if (LN.phase === "free") {
        const nr = W.draft ? W.draft.next_run : undefined;
        if (nr === undefined || seq(LN.next) !== written(nr && nr.claims) || (claims.next === null) !== (nr === null)) throw new Refusal("the next waiver run's claims are not the ones data/weekly.js writes on the same hash " + hash + " — re-run pipeline/weekly.cjs", 4);
      }
      /* E-236: data/weekly.js prints the same armband and Draft eleven as PRE.solio's tie-breaks (the claims-sheet pattern) */
      const wa = SOL.weeklyAgrees(W, payload.solio.tieBreaks, PLAN, MC, codeOf);
      if (!wa.ok) throw new Refusal("data/weekly.js prints " + wa.why + " on the same hash " + hash + ", not PRE.solio's tie-breaks — re-run pipeline/weekly.cjs", 4);
      weeklyNote = (LN.phase === "free" ? "sign-now lines and next-run claims equal data/weekly.js line for line (" + LN.now.length + " + " + LN.next.length + ")" : "claims equal data/weekly.js line for line (" + LN.now.length + ")");
    } else {
      weeklyNote = "data/weekly.js carries hash " + W.hash + ", not " + hash + " — re-run pipeline/weekly.cjs (qa/verify.sh I23 is red until then)";
    }
  } catch (e) {
    if (e instanceof Refusal) throw e;
    weeklyNote = "data/weekly.js could not be read back: " + e.message;
  }
  return { payload, weeklyNote };
}

/* The Bench Boost week's gain with and without the game's substitutions (E-233). Sides are built as pipeline/certainty.cjs
   pathSide builds them: the chip fields all fifteen with the armband on the best unflagged attacker of its best eleven (C1);
   the base is the same fifteen without the chip (the plan's own bench boost week) or the plan's own side that week (Bench
   Boost now). The engine is a fresh one, so no other analysis can have moved its state. */
const BBS_N = 20000;
/* E-236: TB (PRE.solio.tieBreaks, default null) gives the armband of the plan's first week where a tie-break moved it; it matters only
   when the plan's Bench Boost week is weeks[0]. */
function bbSubsBlock(MC, PLAN, TB) {
  const CT = require(path.join(ROOT, "src", "mc_certainty.js")), { c1Arm } = require(path.join(ROOT, "pipeline", "certainty.cjs"));
  const E = require(path.join(ROOT, "src", "mc_engine.js")).create(MC), P = E.P;
  const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v), fin = (v) => typeof v === "number" && isFinite(v);
  if (!isO(PLAN) || !isO(PLAN.plan) || !Array.isArray(PLAN.plan.weeks)) return null;
  const FX = isO(PLAN.plan.fixedWeek) && fin(PLAN.plan.fixedWeek.gw) ? PLAN.plan.fixedWeek : null;
  const fixedWk = (g) => !!FX && g >= FX.gw && g <= (fin(FX.lastGw) ? FX.lastGw : FX.gw);
  const known = (id) => fin(id) && isO(P[id]);
  const fifteen = (w) => w.xi.concat(Array.isArray(w.bench) ? w.bench : [], known(w.gk2) ? [w.gk2] : []);
  const legal = (w) => isO(w) && fin(w.gw) && Array.isArray(w.xi) && w.xi.length === 11 && w.xi.every(known) && (Array.isArray(w.bench) ? w.bench : []).every(known);
  const epOf = (side, gw) => { const e = (p) => Number(E.ep(p, gw)) || 0; let t = side.xi.reduce((s, p) => s + e(p), 0); t += e(side.captain) * (side.tc ? 2 : 1); return t; };
  // the chip side: all fifteen score, the armband through C1 on the best eleven of them (unless the manager fixed the week)
  const SOL = require(path.join(ROOT, "pipeline", "solio.cjs"));
  const tbArm = (w) => { const f = SOL.lineupFor(TB || null, "classic", "plan", w.gw, w.chip || "-", SOL.fifteenOf(w)); return f && known(f.cap) ? f : null; };
  const chipSide = (w) => {
    let cap = w.cap, vice = w.vice;
    const T0 = tbArm(w);
    if (T0) { cap = T0.cap; vice = T0.vice; }
    else if (!fixedWk(w.gw)) { const b = E.bestXI(fifteen(w).map((i) => P[i]), w.gw), eleven = b && b.xi.length === 11 ? b.xi.map((p) => p.id) : w.xi; const a = c1Arm(eleven, w.gw, E); cap = a.cap; vice = a.vice; }
    if (!known(cap)) return null;
    return { xi: fifteen(w).map((i) => P[i]), bench: [], benchGk: null, captain: P[cap], vice: known(vice) ? P[vice] : null, tc: false };
  };
  // a week as the app prints it: its eleven, bench and second keeper, the armband through C1 unless fixed
  const lineSide = (w) => {
    let cap = w.cap, vice = w.vice;
    const T0 = tbArm(w);
    if (T0) { cap = T0.cap; vice = T0.vice; }
    else if (!fixedWk(w.gw)) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }
    if (!known(cap)) return null;
    const bench = Array.isArray(w.bench) ? w.bench : [];
    return { xi: w.xi.map((i) => P[i]), bench: bench.map((i) => P[i]), benchGk: known(w.gk2) ? P[w.gk2] : null, captain: P[cap], vice: known(vice) ? P[vice] : null, tc: false };
  };
  // the same fifteen without the chip: the best legal eleven on that week's points, its bench in the order bestXI gives
  const noChipSide = (w) => {
    const b = E.bestXI(fifteen(w).map((i) => P[i]), w.gw); if (!b || b.xi.length !== 11) return null;
    const xi = b.xi.map((p) => p.id), a = c1Arm(xi, w.gw, E); if (!known(a.cap)) return null;
    return { xi: b.xi, bench: b.bench || [], benchGk: b.benchGk || null, captain: P[a.cap], vice: known(a.vice) ? P[a.vice] : null, tc: false };
  };
  const ids = (side) => ({ xi: side.xi.map((p) => p.id), bench: side.bench.map((p) => p.id), benchGk: side.benchGk ? side.benchGk.id : null, captain: side.captain.id, vice: side.vice ? side.vice.id : null });
  const one = (path_, w, mk) => {
    if (!legal(w)) return null;
    const chip = chipSide(w), base = mk(w); if (!chip || !base) return null;
    const r = CT.simFamily(E, w.gw, [chip, base], BBS_N, CT.seedFor(w.gw, CT.BASE_SEED)); if (!r.ok) return null;
    const a = r.scores[0], b = r.scores[1], n = a.length; let m = 0, q = 0;
    for (let i = 0; i < n; i++) m += a[i] - b[i]; m /= n;
    for (let i = 0; i < n; i++) { const d = a[i] - b[i] - m; q += d * d; }
    const r3 = (x) => Math.round(x * 1e3) / 1e3;
    return { path: path_, gw: w.gw, epGain: r3(epOf(chip, w.gw) - epOf(base, w.gw)), simGain: r3(m), simSe: r3(Math.sqrt(q / (n - 1) / n)), chipSide: ids(chip), baseSide: ids(base) };
  };
  const weeks = [], PW = PLAN.plan.weeks;
  const bw = PW.filter((w) => isO(w) && w.chip === "bboost")[0];
  if (bw) { const x = one("plan", bw, noChipSide); if (x) weeks.push(x); }
  const BN = isO(PLAN.timing) ? PLAN.timing.bbNow : null;
  if (isO(BN) && Array.isArray(BN.weeks) && isO(BN.weeks[0]) && BN.weeks[0].chip === "bboost") {
    const pw = PW.filter((w) => isO(w) && w.gw === BN.weeks[0].gw)[0];
    if (pw && legal(pw)) { const x = one("bbNow", BN.weeks[0], () => lineSide(pw)); if (x) weeks.push(x); }
  }
  if (!weeks.length) return null;
  return { n: BBS_N, seed: CT.BASE_SEED, weeks: weeks };
}

/* Writes only when the payload changed, so `at` moves with the content and never with the clock. */
function precompute(opts) {
  opts = opts || {};
  const t0 = Date.now();
  const r = compute();
  const ms = Date.now() - t0;
  let prev = null;
  try { prev = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (e) { prev = null; }
  const same = !!prev && (function () { const p = Object.assign({}, prev); delete p.at; return JSON.stringify(p) === JSON.stringify(r.payload); })();
  const out = Object.assign({ at: same ? prev.at : new Date().toISOString() }, r.payload);
  const wrote = !same && !opts.dry;
  if (wrote) fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
  return { out, ms, wrote, same, weeklyNote: r.weeklyNote };
}

/* E-236 A5: each game's count on its own (N3), or why the second view was not used */
function solioSummary(S) {
  if (!S || typeof S !== "object") return "Solio: none";
  if (!S.ok) return "Solio not used (" + S.why + ")";
  const T = S.tieBreaks || {};
  return "Solio GW" + S.gw + ": " + (S.usable ? "Classic " + (T.taken ? T.taken.classic : 0) + ", Draft " + (T.taken ? T.taken.draft : 0) + " tie-break(s)" : "not used (" + S.unusable + ")");
}
function summary(res) {
  const p = res.out, c = p.claims;
  return "data/pre.json · hash " + p.hash + " · " + (res.wrote ? "written" : res.same ? "unchanged, at " + p.at + " kept" : "dry run, not written") +
    " · " + res.ms + " ms · Draft " + (c.phase === "free" ? "sign now " + c.now.length + ", next run " + (c.next ? c.next.claims.length : "none") + ", held " + c.heldBack.length : "claims " + c.sheet.length + " (" + c.strategy + ", held " + c.held.length + ")") + " · Draft trades " +
    p.trades.both.length + " both-gain / " + p.trades.ask.length + " ask · Classic transfers " + (p.transfers ? p.transfers.moves.length : 0) +
    " · Classic sim GW" + (p.classicSim ? p.classicSim.gw : "-") + " · Draft h2h GW" + (p.h2h ? p.h2h.gw : "-") +
    " · Draft moves " + p.draftMoves.top.length + " · changes " + p.changes.length + " · " + solioSummary(p.solio) + " · " + res.weeklyNote;
}

module.exports = { precompute, summary, bbSubsBlock, Refusal, TOP_MOVES, DISTINCT_MIN, AHEAD_TAKES, REVIEW_WEEKS };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const bad = argv.filter((a) => a !== "--dry-run");
  if (bad.length) { console.log("precompute.cjs refused: unknown argument " + bad[0] + " (expected --dry-run)"); process.exit(2); }
  try {
    console.log(summary(precompute({ dry: argv.indexOf("--dry-run") >= 0 })));
  } catch (e) {
    console.log("precompute.cjs refused: " + (e && e.message ? e.message : String(e)));
    process.exit(e instanceof Refusal ? e.code : 1);
  }
}
