#!/usr/bin/env node
/*
 * qa/certainty.cjs — the certainty layer says what it claims to say (src/mc_certainty.js, pipeline/certainty.cjs,
 * data/certainty_cal.json; the certainty design, section 7).
 *
 *   node qa/certainty.cjs
 *
 * WHAT IT PROVES, each property on a case this suite builds for itself (E-193: a check states its rule, never the day's
 * reading), and each with a mutation of the source that must turn it red (E-070: a check that cannot fail is not one):
 *   1  identical options give exactly p 0.5, pRaw 0.5 and a zero mean, spread and range
 *   2  swapping a and b gives exactly 1 - p and the mirrored range (the canonical side order)
 *   3  a dominated option is favoured: a higher-rated team-mate in the same fixture, or sure points on top
 *   4  one more sure point strictly raises p
 *   5  the same seed gives byte-equal entries; another seed stays within 4 Monte Carlo SEs
 *   6  junk in (twenty kinds, every export and the stage) gives ok false or a neutral value: no throw, no NaN
 *   7  every chance is in [0, 1], p10 <= p50 <= p90, and a printed chance is a whole 1..99%
 *   8  the model-error SD is 0 if and only if no player's weight differs (common players cancel)
 *   9  Classic and Draft entries stay apart (N3): every entry is one game's, by its id
 *   10 the words change exactly at 0.60, 0.75, 0.90 and 0.97, and a printed figure never crosses its word
 *   11 the stage runs inside its 60 s budget, and stops at its hard limit rather than run on
 *   12 the shift and the model error, as design section 3 writes them, on a case built here: the mean moves by
 *      (beta - 1) x c and the model variance is added once
 *   13 one engine call per week scores both options on shared draws; a bench boost week fields all fifteen
 *   14 the draws point the way the expected points do (a against b, not b against a)
 *   15 the armband follows C1 unless the manager fixed the week himself
 *   16 a chance within sampling error of a line is drawn again at four times the draws, and says so if still close
 *   17 the edge shrink follows the decision's class (given: a head-to-head; searched: everything chosen by a search), a class
 *      the constants lack is refused, and the head-to-head names the raw figure published for the same match; each class's
 *      standard error h weeks ahead is its seLine at min(h, maxH) (the jackknife SE of the fitted line, not a straight line
 *      through those SEs), the same figure in the model variance, basis.shrink.se and the limit sentence
 *   18 December's first-place chances carry a calibrated twin (spread widened by k, the plan's level averaged over its
 *      stated judgment) that reduces to the drawn figure with no widening at face value and falls with a lower level; its
 *      range is the chance at the judgment's own 10th and 90th percentiles of level, and its note carries no literal record
 * Plus the contract: PRE.certainty's shape, the entries the block must carry (when their data exists), the flags,
 * the c1Arm copy byte-equal to src/ui.jsx's, and the constants file's drift from its first fit.
 */
"use strict";
const fs = require("fs"), path = require("path"), Module = require("module");

const ROOT = path.resolve(__dirname, "..");
const C = require(path.join(ROOT, "src", "mc_certainty.js"));
const CERT = require(path.join(ROOT, "pipeline", "certainty.cjs"));
const MCE = require(path.join(ROOT, "src", "mc_engine.js"));
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const MC = read("data/mc_data.json"), PLAN = read("data/plan.json"), PRE = read("data/pre.json"), CALF = read("data/certainty_cal.json");
const E = MCE.create(MC), P = E.P, next = MC.gw.next, K = CALF.constants;

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log("PASS " + name + (detail ? " — " + detail : "")); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : "")); return false;
};
const finish = () => { console.log("SUITE certainty " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0); };
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const safe = (f) => { try { return f(); } catch (e) { return { threw: String(e && e.message || e) }; } };

/* A copy of a source with one exact replacement, loaded as a module of its own (the original is untouched). */
function mutant(rel, from, to) {
  const file = path.join(ROOT, rel), why = (e) => String(e && e.message || e).split("\n")[0].slice(0, 90); let src;
  try { src = fs.readFileSync(file, "utf8"); } catch (e) { throw new Error("mutation not applied: " + rel + " could not be read (" + why(e) + ")"); }
  if (src.split(from).length !== 2) throw new Error("mutation anchor not found exactly once in " + rel + ": " + from.slice(0, 60));
  const m = new Module(file + ".mutant", null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  try { m._compile(src.replace(from, to), file); } catch (e) { throw new Error("mutation not applied: the mutated " + rel + " did not load (" + why(e) + ")"); }
  return m.exports;
}
/* A mutation counts only if it was applied: a mutant whose anchor is not in the source, whose file cannot be read or whose
   mutated source does not load throws before anything is tested, and that is a failure of the check, never a bite (found
   1 Dec 2026: an anchor that had moved still printed PASS, and so did a file that was not there and a replacement that
   did not compile). A mutated source that throws while the property runs has gone red and does count. */
const biteVerdict = (run) => { try { return { r: run(), miss: "" }; } catch (e) { const m = String(e && e.message || e); return /^mutation (anchor not found|not applied)/.test(m) ? { r: null, miss: m } : { r: false, miss: "" }; } };
const bites = (name, run) => { const v = biteVerdict(run);
  ok("mutation bites: " + name, v.r === false, v.r === false ? "the property goes red" : v.miss ? "never applied: " + v.miss : "the mutated source still passes"); };
// the harness held to its own rule: a missing anchor is not a bite; a property that goes red is; one that still passes is not
{ const gone = biteVerdict(() => { mutant("src/mc_certainty.js", "an anchor that is not in the source, 1 Dec 2026", "x"); return false; });
  const unread = biteVerdict(() => { mutant("src/mc_certainty_not_there.js", "x", "y"); return false; });
  const broken = biteVerdict(() => { mutant("src/mc_certainty.js", "Math.min(Math.round(h), maxH)", "Math.min(Math.round(h), maxH"); return false; });
  const red = biteVerdict(() => false), crash = biteVerdict(() => { throw new Error("the mutated property threw"); }), still = biteVerdict(() => true);
  ok("the mutation harness: a mutant whose anchor is missing, whose file cannot be read or whose mutated source does not load reads as never applied, not as a bite; a red property and a crash inside it read as bites; a property that still passes does not",
    gone.r === null && /^mutation anchor not found exactly once/.test(gone.miss) && unread.r === null && /^mutation not applied: \S+ could not be read/.test(unread.miss) &&
    broken.r === null && /^mutation not applied: the mutated \S+ did not load/.test(broken.miss) && red.r === false && crash.r === false && still.r === true, [gone.miss, unread.miss, broken.miss].map((s) => s.slice(0, 60)).join(" | ")); }

/* ───────── the cases, built here ───────── */
const squad = E.classicSquad().squad.map((p) => P[p.id]);
const b0 = E.bestXI(squad, next);
const S = { xi: b0.xi, bench: b0.bench, benchGk: b0.benchGk, captain: b0.cap, vice: b0.vice, tc: false };
const Srev = Object.assign({}, S, { xi: S.xi.slice().reverse() });                  // the same choice, listed in another order
const Scap = Object.assign({}, S, { captain: S.vice, vice: S.captain });              // only the armband differs
// a dominated pair, from the whole league: two players of one club and one position (so the same fixture), rated more
// than a point apart, neither in the saved fifteen, each put in the same starter's slot (not the captain's or vice's)
let Sdom = null, Slo = null, swapOut = null, swapIn = null;
{
  const in15 = new Set(S.xi.concat(S.bench, S.benchGk ? [S.benchGk] : []).map((x) => x.id)), groups = {};
  MC.players.forEach((x) => { const p = P[x.id]; if (!p || in15.has(p.id) || !E.fx(p.t, next).length) return; (groups[p.t + "|" + p.p] = groups[p.t + "|" + p.p] || []).push(p); });
  const slotFor = (pos) => S.xi.find((x) => x.p === pos && x.id !== S.captain.id && x.id !== (S.vice && S.vice.id));
  let best = null;
  Object.keys(groups).sort().forEach((k) => {
    const g = groups[k].slice().sort((a, b) => E.ep(b, next) - E.ep(a, next) || a.id - b.id); if (g.length < 2) return;
    const hi = g[0], lo = g[g.length - 1], gap = E.ep(hi, next) - E.ep(lo, next);
    if (gap > 1 && slotFor(hi.p) && (!best || gap > best.gap)) best = { hi, lo, gap };
  });
  if (best) { const slot = slotFor(best.hi.p); swapIn = best.hi; swapOut = best.lo;
    Sdom = Object.assign({}, S, { xi: S.xi.map((x) => (x.id === slot.id ? best.hi : x)) }); Slo = Object.assign({}, S, { xi: S.xi.map((x) => (x.id === slot.id ? best.lo : x)) }); }
}

/* One decision, as the stage makes it: one engine call per week, draws summed, model error added once. */
function decide(Cm, A, B, gws, sure, n, seed) {
  const D = new Float64Array(n), weeks = []; let epDiff = 0;
  for (const g of gws) {
    const r = Cm.simFamily(E, g, [A, B], n, Cm.seedFor(g, seed)); if (!r.ok) return r;
    for (let i = 0; i < n; i++) D[i] += r.scores[0][i] - r.scores[1][i];
    const w = Cm.weights(A, B), ep = {}, nf = {}, team = {};
    Object.keys(w).forEach((id) => { ep[id] = E.ep(P[id], g); nf[id] = E.fx(P[id].t, g).length; team[id] = P[id].t; epDiff += w[id] * ep[id]; });
    let s = 0, c = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], g); if (e >= K.poolMin) { s += e; c++; } });
    weeks.push({ h: g - next, w, ep, nf, team, mbar: s / c });
  }
  return Cm.compare({ D, sure: sure || 0, weeks, cal: K, epDiff });
}
const N = 4000, GW1 = [next], GW2 = [next, next + 1];

/* ───────── 1 identical options ───────── */
const prop1 = (Cm) => { const r = decide(Cm, S, Srev, GW2, 0, N, 11); return r.ok && r.p === 0.5 && r.pRaw === 0.5 && r.mean === 0 && r.sd === 0 && r.p10 === 0 && r.p50 === 0 && r.p90 === 0 && r.sdModel === 0; };
ok("1 identical options (the same eleven in another order) give exactly p 0.5, pRaw 0.5 and a zero mean, spread and range", prop1(C), C.sideKey(S) === C.sideKey(Srev) ? "one key for both" : "keys differ");
bites("ties counted as losses, not half", () => prop1(mutant("src/mc_certainty.js", "s += x > 0 ? 1 : x < 0 ? 0 : 0.5;", "s += x > 0 ? 1 : x < 0 ? 0 : 0;")));

/* ───────── 2 swap ───────── */
const prop2 = (Cm) => { const ab = decide(Cm, Scap, S, GW1, 0, N, 21), ba = decide(Cm, S, Scap, GW1, 0, N, 21);
  return ab.ok && ba.ok && Math.abs(ab.p + ba.p - 1) < 1e-12 && Math.abs(ab.pRaw + ba.pRaw - 1) < 1e-12 && Math.abs(ab.p10 + ba.p90) < 1e-6 && Math.abs(ab.p50 + ba.p50) < 1e-6 && Math.abs(ab.mean + ba.mean) < 1e-9; };
const prop2b = (Cm) => { const A = Sdom || Scap, B = Slo || S, ab = decide(Cm, A, B, GW2, 0, N, 22), ba = decide(Cm, B, A, GW2, 0, N, 22); return ab.ok && ba.ok && Math.abs(ab.p + ba.p - 1) < 1e-12 && Math.abs(ab.p10 + ba.p90) < 1e-6; };
ok("2 swapping a and b gives exactly 1 - p and the mirrored range (armband swap, one week)", prop2(C));
ok("2 the same holds over two weeks for a starter swap", prop2b(C));
bites("the sides go to the engine in the order given, not sorted by key", () => prop2b(mutant("src/mc_certainty.js", "const uniq = Array.from(new Set(keys)).sort();", "const uniq = Array.from(new Set(keys));")));

/* ───────── 3 dominated options ───────── */
const prop3 = (Cm) => { const r = decide(Cm, S, Srev, GW1, 2, N, 31); return r.ok && r.p > 0.5 && r.mean > 0; };
ok("3 an option with sure points on top of an identical one is favoured (p " + safe(() => decide(C, S, Srev, GW1, 2, N, 31).p) + ")", prop3(C));
if (Sdom) {
  const r = decide(C, Sdom, Slo, GW1, 0, N, 32);
  ok("3 a better-rated team-mate in the same fixture is favoured (" + swapIn.n + " against " + swapOut.n + " in one slot: p " + r.p.toFixed(3) + ", mean " + r.mean.toFixed(2) + ")", r.ok && r.p > 0.5 && r.mean > 0);
} else ok("3 some club in the league has two players in one position, outside the saved fifteen, rated more than a point apart", false);
bites("sure points counted against the option that holds them", () => prop3(mutant("src/mc_certainty.js", "let Dw = D, off = ME.shift + sure,", "let Dw = D, off = ME.shift - sure,")));

/* ───────── 4 one more sure point ───────── */
const prop4 = (Cm) => { const a = decide(Cm, Scap, S, GW1, 0, N, 41), b = decide(Cm, Scap, S, GW1, 1, N, 41); return a.ok && b.ok && b.p > a.p && b.mean > a.mean; };
ok("4 one more sure point strictly raises p (" + safe(() => decide(C, Scap, S, GW1, 0, N, 41).p.toFixed(4) + " to " + decide(C, Scap, S, GW1, 1, N, 41).p.toFixed(4)) + ")", prop4(C));
bites("sure points left out of the mixture", () => prop4(mutant("src/mc_certainty.js", "let Dw = D, off = ME.shift + sure,", "let Dw = D, off = ME.shift + 0,")));

/* ───────── the stage: run once, reused below ───────── */
const t0 = Date.now(), R1 = CERT.build({ root: ROOT }), wall = Date.now() - t0;
const R2 = CERT.build({ root: ROOT }), R3 = CERT.build({ root: ROOT, seed: 777 });
const strip = (R) => JSON.stringify(Object.assign({}, R, { at: null, ms: null }));

/* ───────── 5 determinism ───────── */
ok("5 the same seed gives byte-equal output apart from at and ms (" + Object.keys(R1.entries).length + " entries)", strip(R1) === strip(R2));
{
  const far = Object.keys(R1.entries).filter((id) => { const a = R1.entries[id], b = R3.entries[id]; if (!a.ok) return false;
    return !b || !b.ok || Math.abs(a.p - b.p) > 4 * Math.sqrt(a.mcSe * a.mcSe + b.mcSe * b.mcSe) + 1e-9; });
  ok("5 another seed (777) stays within 4 Monte Carlo SEs on every entry", far.length === 0, far.length ? "outside: " + far.join(", ") : "");
}
bites("a seed that moves between calls", () => { const Cm = mutant("src/mc_certainty.js", "return (b + SEED_STEP * g) >>> 0; }", "seedFor.k = (seedFor.k || 0) + 1; return (b + SEED_STEP * g + seedFor.k) >>> 0; }");
  return strip(CERT.build({ root: ROOT, C: Cm, n: 1000 })) === strip(CERT.build({ root: ROOT, C: Cm, n: 1000 })); });

/* ───────── 6 junk ───────── */
const JUNK = [undefined, null, NaN, Infinity, -Infinity, 0, -1, 1e308, "", "x", true, false, [], [null], [NaN, 1], {}, { xi: null }, { xi: [{}] }, function () {}, new Date(0)];
const hasNaN = (v, d) => { if (typeof v === "number") return v !== v; if (!v || typeof v !== "object" || (d || 0) > 6) return false; return Object.keys(v).some((k) => hasNaN(v[k], (d || 0) + 1)); };
const prop6 = (Cm) => {
  let bad = [];
  JUNK.forEach((j, i) => {
    const calls = {
      phi: () => Cm.phi(j), sideKey: () => Cm.sideKey(j), weights: () => Cm.weights(j, j), seedFor: () => Cm.seedFor(j, j), verbal: () => Cm.verbal(j), pct: () => Cm.pct(j), pctDown: () => Cm.pctDown(j),
      fmtLine: () => Cm.fmtLine(j), calOk: () => Cm.calOk(j), modelError: () => Cm.modelError(j, j), modelErrorCal: () => Cm.modelError([j], K),
      simFamily: () => Cm.simFamily(j, j, j, j, j), simFamilyE: () => Cm.simFamily(E, next, [j, S], 50, 1),
      compare: () => Cm.compare(j), compareD: () => Cm.compare({ D: j, cal: K }), compareCal: () => Cm.compare({ D: [1, 2, 3], cal: j }), compareSure: () => Cm.compare({ D: [1, 2, 3], cal: K, sure: j }),
      compareWeeks: () => Cm.compare({ D: [1, 2, 3], cal: K, weeks: j }), compareTotals: () => Cm.compareTotals({ D: [1, 2], cal: K, rest: j }), compareTotalsW: () => Cm.compareTotals({ D: null, cal: K, rest: { dRest: 1, nRest: 1, tolA: 1, tolB: 1, sdWeek: 1 }, window: j })
    };
    Object.keys(calls).forEach((k) => {
      let r; try { r = calls[k](); } catch (e) { bad.push(k + "#" + i + " threw"); return; }
      if (typeof r === "number" && r !== r) bad.push(k + "#" + i + " NaN");
      if (hasNaN(r)) bad.push(k + "#" + i + " NaN inside");
      if (/^(modelError|simFamily|compare)/.test(k) && !(r && r.ok === false && typeof r.why === "string") && !(k === "simFamilyE" && r && r.ok === false)) {
        // a junk side, cal or draws must be refused; the two cases whose junk is a legal value are listed apart
        const legal = (k === "compareSure" && (j === undefined || j === 0 || j === -1 || j === 1e308)) || (k === "compareWeeks" && Array.isArray(j) && j.length === 0) || (k === "compareTotals" && (j === undefined || j === null));
        if (!legal && !(r && r.ok === false)) bad.push(k + "#" + i + " not refused");
      }
      const chance = typeof j === "number" && j >= 0 && j <= 1;   // 0 and 1 are chances, not junk
      if (/^(verbal|fmtLine)$/.test(k) && r !== "" && !(k === "verbal" && chance)) bad.push(k + "#" + i + " said something");
      if (/^(pct|pctDown)$/.test(k) && r !== null && typeof j !== "number") bad.push(k + "#" + i + " printed junk");
    });
  });
  return bad;
};
{ const bad = prop6(C); ok("6 twenty kinds of junk into every export: refused or neutral, no throw, no NaN (" + JUNK.length * 21 + " calls)", bad.length === 0, bad.slice(0, 6).join("; ")); }
{
  const bad = [];
  JUNK.forEach((j, i) => ["MC", "PLAN", "PRE", "STATE", "CAL"].forEach((k) => {
    let R; try { R = CERT.build({ root: ROOT, n: 200, inputs: { [k]: j } }); } catch (e) { bad.push(k + "#" + i + " threw"); return; }
    if (hasNaN(R)) bad.push(k + "#" + i + " NaN");
    if (!R || typeof R.entries !== "object" || !Object.keys(R.entries).length) bad.push(k + "#" + i + " no entries");
    Object.keys(R.entries).forEach((id) => { const e = R.entries[id]; if (e.ok === false && !(typeof e.why === "string" && e.why)) bad.push(id + " no reason"); });
    if ((k === "MC" || k === "CAL") && Object.values(R.entries).some((e) => e.ok)) bad.push(k + "#" + i + " computed on junk");
  }));
  ok("6 the stage on junk inputs (each file in turn, twenty kinds): every entry says ok or why, no throw, no NaN", bad.length === 0, bad.slice(0, 6).join("; "));
}
bites("a printed chance taken from a value that is not a number", () => prop6(mutant("src/mc_certainty.js", "function pct(p) { if (!fin(p)) return null;", "function pct(p) {")).length === 0);

{ const noEdge = (Cm) => { const K2 = Object.assign({}, K); delete K2.maxTested; const r = Cm.compare({ D: [1, 2, 3], weeks: [], cal: K2 }); return !!r && r.ok === false && /maxTested/.test(r.why); };
  ok("6 constants without the edge of the record are refused, never filled in with a figure typed into the code", noEdge(C));
  bites("a missing edge of the record let through", () => noEdge(mutant("src/mc_certainty.js", 'if (!fin(cal.maxTested)) return { ok: false, why: "no edge of the record (maxTested) in the calibration constants" };', ""))); }

/* ───────── 7 ranges ───────── */
const prop7 = (R, Cm) => Object.keys(R.entries).every((id) => { const e = R.entries[id]; if (!e.ok) return true;
  const line = Cm.fmtLine(e), m = /(\d+)% likely/.exec(line), v = m ? Number(m[1]) : -1;
  return e.p >= 0 && e.p <= 1 && e.pRaw >= 0 && e.pRaw <= 1 && e.p10 <= e.p50 && e.p50 <= e.p90 && e.sd >= 0 && e.sdModel >= 0 && e.mcSe >= 0 && v >= 1 && v <= 99; });
const sure1 = Object.assign({ a: "x", b: "y" }, decide(C, S, Srev, GW1, 5, N, 71)), sure0 = Object.assign({ a: "x", b: "y" }, decide(C, S, Srev, GW1, -5, N, 71));
ok("7 every entry: p and pRaw in [0,1], p10 <= p50 <= p90, spreads >= 0, the printed chance a whole 1..99%", prop7(R1, C));
ok("7 a sure thing still prints 99% and a sure loss 99% for the other side, never 100 (p " + sure1.p + " and " + sure0.p + ")", /^y?x?: ?99% likely/.test(C.fmtLine(sure1)) && /^y: 99% likely/.test(C.fmtLine(sure0)), C.fmtLine(sure1));
bites("the printed chance unclamped", () => { const Cm = mutant("src/mc_certainty.js", "return Math.min(99, Math.max(1, Math.floor(q * 100 + 1e-9)));", "return Math.floor(q * 100 + 1e-9);");
  return /99% likely/.test(Cm.fmtLine(sure1)); });

/* ───────── 8 the model-error SD and the weights ───────── */
const prop8 = (Cm) => { const same = decide(Cm, S, Srev, GW1, 0, 500, 81), arm = decide(Cm, Scap, S, GW1, 0, 500, 81), w = Cm.weights(Scap, S);
  return same.ok && arm.ok && same.sdModel === 0 && Object.keys(Cm.weights(S, Srev)).length === 0 && arm.sdModel > 0 && Object.keys(w).length === 2 && w[S.vice.id] === 1 && w[S.captain.id] === -1; };
ok("8 sdModel is 0 for identical options and above 0 when only the armband moves (weights +1 and -1, everyone else cancels)", prop8(C));
if (Sdom) { const w = C.weights(Sdom, Slo); ok("8 a starter swap weighs the two players swapped and no one else", Object.keys(w).length === 2 && w[swapIn.id] === 1 && w[swapOut.id] === -1); }
bites("the armband's extra multiplier forgotten", () => prop8(mutant("src/mc_certainty.js", "if (c !== null && m[c]) m[c] += side.tc === true ? 2 : 1;", "if (c !== null && m[c]) m[c] += 0;")));

/* ───────── 9 N3 ───────── */
const prop9 = (R) => Object.keys(R.entries).every((id) => { const e = R.entries[id]; return (id.startsWith("c-") && e.game === "classic") || (id.startsWith("d-") && e.game === "draft"); });
ok("9 every entry is one game's, by its id (c- Classic, d- Draft); none adds or compares across games", prop9(R1) && !Object.keys(R1.entries).some((id) => !/^[cd]-/.test(id)));
bites("a Draft head-to-head filed as Classic", () => prop9(mutant("pipeline/certainty.cjs", 'entry(id, { game: "draft", kind: "h2h"', 'entry(id, { game: "classic", kind: "h2h"').build({ root: ROOT, n: 300 })));

/* ───────── 10 words ───────── */
const W10 = [[0.599, "coin flip"], [0.6, "leaning"], [0.749, "leaning"], [0.75, "likely"], [0.899, "likely"], [0.9, "very likely"], [0.969, "very likely"], [0.97, "near certain"], [0.401, "coin flip"], [0.4, "leaning"], [0.25, "likely"], [0.03, "near certain"], [0.5, "coin flip"]];
const prop10 = (Cm) => W10.every(([p, w]) => Cm.verbal(p) === w);
ok("10 the words change exactly at 0.60, 0.75, 0.90 and 0.97, on whichever side is favoured", prop10(C), W10.map(([p]) => p + " " + C.verbal(p)).join(" · "));
{
  let crossed = [];
  for (let i = 0; i <= 1000; i++) { const p = i / 1000, line = C.fmtLine({ ok: true, p, p10: -1, p90: 1, a: "a", b: "b" }), v = Number(/(\d+)%/.exec(line)[1]), w = C.verbal(p);
    const wv = v >= 97 ? "near certain" : v >= 90 ? "very likely" : v >= 75 ? "likely" : v >= 60 ? "leaning" : "coin flip"; if (wv !== w) crossed.push(p); }
  ok("10 a printed figure never sits on the other side of its word's threshold (0.596 prints 59%, a coin flip)", crossed.length === 0, crossed.slice(0, 5).join(", "));
}
bites("a threshold read as strictly above", () => prop10(mutant("src/mc_certainty.js", "while (i < SCALE.length && q >= SCALE[i]) i++;", "while (i < SCALE.length && q > SCALE[i]) i++;")));

/* ───────── 11 budget ───────── */
ok("11 the stage runs inside its 60 s budget (" + wall + " ms wall, " + R1.ms + " ms reported, n " + R1.n + ")", wall < 60000 && R1.ms < 60000 && R1.ms <= wall + 50);
const clock = () => { let t = 0; return () => (t += 50000); };
const prop11 = (Cx) => { const R = Cx.build({ root: ROOT, now: clock() }); const v = Object.values(R.entries); return v.length > 0 && v.every((e) => e.ok === false && e.why === "time"); };
ok("11 past its hard limit (45 s) the stage stops: every decision says why \"time\", none runs on", prop11(CERT));
bites("the hard limit taken out", () => prop11(mutant("pipeline/certainty.cjs", "return el > STOP_AT ? { stop: true }", "return false ? { stop: true }")));

/* ───────── 12 the shift and the model error, on the suite's own armband case ───────── */
// design section 3: the mean moves by (beta_h - 1) x c, c = sum of w x (ep - mbar x fixtures); the model variance is
// W x sum w^2 nf + TW x sum over clubs nf (sum w)^2 + PP x sum (w nf)^2 + TP x sum over clubs (sum w nf)^2 + (se_h x c)^2,
// added once. Here only the captain and the vice carry weight (+1 the vice, -1 the captain).
const armExpect = () => {
  const g = next, h = 0, v = S.vice, c = S.captain, beta = Math.max(K.betaFloor, K.beta0 + K.betaSlope * h), se = K.seBeta0 + K.seBetaSlope * h;
  let sm = 0, cn = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], g); if (e >= K.poolMin) { sm += e; cn++; } }); const mb = sm / cn;
  const nv = E.fx(v.t, g).length, nc = E.fx(c.t, g).length;
  const cc = (nv ? E.ep(v, g) - mb * nv : 0) - (nc ? E.ep(c, g) - mb * nc : 0);
  const pl = [[1, nv, v.t], [-1, nc, c.t]].filter((x) => x[1] > 0), clubs = {};
  let V = 0; pl.forEach(([w, nf, t]) => { V += K.W0 * w * w * nf + K.PP * (w * nf) * (w * nf); const k = String(t); clubs[k] = clubs[k] || { w: 0, nf: 0, wnf: 0 }; clubs[k].w += w; clubs[k].nf = Math.max(clubs[k].nf, nf); clubs[k].wnf += w * nf; });
  Object.values(clubs).forEach((k) => { V += K.TW * k.nf * k.w * k.w + K.TP * k.wnf * k.wnf; });
  V += (se * cc) * (se * cc);
  return { shift: (beta - 1) * cc, V, nv, nc };
};
const prop12s = (Cm) => { const r = decide(Cm, Scap, S, GW1, 0, N, 121), x = armExpect(); return r.ok && x.nv > 0 && x.nc > 0 && Math.abs((r.mean - r.meanSim) - x.shift) < 1e-9; };
const prop12v = (Cm) => { const r = decide(Cm, Scap, S, GW1, 0, N, 121), x = armExpect(); return r.ok && x.nv > 0 && x.nc > 0 && Math.abs(r.sdModel * r.sdModel - x.V) < 1e-9 * Math.max(1, x.V); };
{ const x = armExpect(); ok("12 the mean moves by (beta - 1) x c, never away from what the record delivers (shift " + x.shift.toFixed(3) + ")", prop12s(C));
  ok("12 the model variance is added once, as design section 3 writes it (" + x.V.toFixed(3) + ")", prop12v(C)); }
bites("the edge inflated instead of shrunk", () => prop12s(mutant("src/mc_certainty.js", "shift += (beta - 1) * c;", "shift += (1 - beta) * c;")));
bites("the model error counted twice", () => prop12v(mutant("src/mc_certainty.js", "const sig = Math.sqrt(Math.max(0, V));", "const sig = Math.sqrt(Math.max(0, 2 * V));")));

/* ───────── 13 shared draws and the bench boost, seen at the engine ───────── */
const spyBuild = (Cx, Cm, inputs) => {
  const calls = [];
  const R = Cx.build({ root: ROOT, n: 1000, C: Cm, inputs, MCE: { create: (d) => { const E0 = MCE.create(d);
    return Object.assign({}, E0, { simulate: (g, s, n, seed) => { calls.push({ g, k: s.length, xi: s.map((x) => x.xi.length), bench: s.map((x) => (x.bench || []).length) }); return E0.simulate(g, s, n, seed); } }); } } });
  return { R, calls };
};
const prop13 = (Cx, Cm) => {
  const { calls } = spyBuild(Cx, Cm), gws = PLAN.plan.weeks.map((w) => w.gw), fam = calls.slice(0, gws.length);
  if (!calls.length || !calls.every((c) => c.k >= 2)) return false;                                  // never one option alone
  if (fam.map((c) => c.g).join() !== gws.join()) return false;                                        // the wildcard family: one call per week
  /* Restated 4 Dec 2026 (E-233): the rule is per family. A bench boost week of any path a family draws fields all fifteen in
     that family's call for the week. The check used to read every timing path against the wildcard family's calls, which
     held only while every path with a bench boost was drawn there; Bench Boost now is drawn in a family of its own (last,
     two sides a week), so each family is now read against its own paths. */
  const T = PLAN.timing || {};
  const bbOf = (paths) => { const b = new Set(); paths.filter((q) => q && Array.isArray(q.weeks)).forEach((q) => q.weeks.forEach((w) => { if (w.chip === "bboost") b.add(w.gw); })); return [...b]; };
  const fields15 = (F, weeks) => weeks.every((g) => { const c = F.find((x) => x.g === g); return !!c && c.xi.some((x, i) => x === 15 && c.bench[i] === 0); });
  const wcBb = bbOf([PLAN.plan, T.nowFh, T.now, T.latest, T.never]);
  if (!(wcBb.length > 0 && fields15(fam, wcBb))) return false;
  if (!(T.bbNow && Array.isArray(T.bbNow.weeks))) return true;
  // its own family is the last one drawn: the trailing calls over the plan's weeks in order (a week in which both paths
  // field the same side needs no call), two sides each
  const own = []; for (let i = calls.length - 1; i >= gws.length; i--) { const c = calls[i]; if (gws.indexOf(c.g) < 0 || (own.length && c.g >= own[0].g)) break; own.unshift(c); }
  const ownBb = bbOf([PLAN.plan, T.bbNow]);
  return own.length > 0 && own.every((c) => c.k === 2) && ownBb.indexOf(gws[0]) >= 0 && ownBb.every((g) => own.some((c) => c.g === g)) && fields15(own, ownBb);
};
ok("13 every engine call scores at least two options on shared draws, the wildcard family once per week, Bench Boost now in a family of its own, and a bench boost week fields all fifteen in the family that draws it", prop13(CERT, C));
bites("one engine call per option, each on its own draws", () => prop13(CERT, mutant("src/mc_certainty.js", "const S = E.simulate(gw, bySide, N, fin(seed) ? seed : seedFor(gw));",
  "const S = bySide.map((s, j) => E.simulate(gw, [s], N, (fin(seed) ? seed : seedFor(gw)) + j)[0]);")));
bites("a bench boost week scoring only its eleven", () => prop13(mutant("pipeline/certainty.cjs", "return { side: { xi: all.map((i) => P[i]), bench: [],", "return { side: { xi: w.xi.map((i) => P[i]), bench: [],"), C));

/* ───────── 14 direction ───────── */
const prop14 = (R) => {
  const es = Object.keys(R.entries).map((id) => R.entries[id]).filter((e) => e.ok && Math.abs(e.meanEp) >= 3);
  if (!es.length || !es.every((e) => Math.sign(e.meanSim) === Math.sign(e.meanEp))) return false;
  const T = PLAN.timing && PLAN.timing.nowFh, e = R.entries["c-wc-nowfh"];
  return !(T && e && e.ok && Math.abs(T.total - PLAN.plan.total) >= 1) || Math.sign(e.meanEp) === Math.sign(T.total - PLAN.plan.total);
};
ok("14 the draws point the way the expected points do on every entry with a gap of 3 or more, and the wildcard's gap has the solver's sign", prop14(R1));
bites("a and b reversed in the draws", () => prop14(mutant("pipeline/certainty.cjs", "for (let i = 0; i < n; i++) D[i] += SA[i] - SB[i];", "for (let i = 0; i < n; i++) D[i] += SB[i] - SA[i];").build({ root: ROOT, n: 1000 })));

/* ───────── 15 C1 ───────── */
const prop15 = (Cx) => {
  const w0 = PLAN.plan.weeks[0], def = w0.xi.find((id) => P[id] && P[id].p === 2 && id !== w0.cap && id !== w0.vice); if (!def) return false;
  const P2 = JSON.parse(JSON.stringify(PLAN)); P2.plan.weeks[0].cap = def; delete P2.plan.fixedWeek;
  const P0 = JSON.parse(JSON.stringify(PLAN)); delete P0.plan.fixedWeek;
  const base = Cx.build({ root: ROOT, n: 1000, inputs: { PLAN: P0 } }), moved = Cx.build({ root: ROOT, n: 1000, inputs: { PLAN: P2 } });
  if (JSON.stringify(base.entries) !== JSON.stringify(moved.entries)) return false;                   // C1 sets the armband, not the stored one
  P2.plan.fixedWeek = { gw: w0.gw };
  const fixed = Cx.build({ root: ROOT, n: 1000, inputs: { PLAN: P2 } }).entries["c-armband-" + w0.gw];
  return !!fixed && fixed.a === P[def].n + " captain";                                                // a week he fixed keeps his armband
};
ok("15 the armband follows C1 (a defender stored as captain changes nothing), and a week the manager fixed keeps his own", prop15(CERT));
bites("the stored captain kept, C1 skipped", () => prop15(mutant("pipeline/certainty.cjs", "if (!fixedWk(w.gw)) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }", "if (false) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }")));

/* ───────── 16 near a line ───────── */
// built here: the edge of the record is set to exactly an entry's own chance at 1,000 draws, so that entry sits on a line
const prop16 = (Cx) => {
  const id = "c-armband-" + PLAN.plan.weeks[0].gw, b = Cx.build({ root: ROOT, n: 1000 }), e0 = b.entries[id]; if (!e0 || !e0.ok) return false;
  const CAL2 = JSON.parse(JSON.stringify(CALF)); CAL2.constants.maxTested = Math.max(e0.p, 1 - e0.p);
  const R = Cx.build({ root: ROOT, n: 1000, inputs: { CAL: CAL2 } }), e = R.entries[id]; if (!e || !e.ok || e.basis.n !== 4000) return false;
  const still = Math.abs(Math.max(e.p, 1 - e.p) - CAL2.constants.maxTested) < 2 * e.mcSe;
  if (still !== e.basis.limits.some((x) => /within sampling error of the edge/.test(x))) return false;
  if (!e.basis.limits.some((x) => /^Drawn 4000 times, not 1000/.test(x))) return false;
  // an entry left at 1,000 draws is far from every line; an entry redrawn says why
  return Object.keys(R.entries).every((k) => { const x = R.entries[k]; if (!x.ok) return true; const q = Math.max(x.p, 1 - x.p);
    if (x.basis.n === 1000) return !C.SCALE.concat([CAL2.constants.maxTested]).some((t) => Math.abs(q - t) < 2 * x.mcSe);
    return x.basis.n === 4000 && x.basis.limits.some((y) => /^Drawn 4000 times, not 1000/.test(y)); });
};
ok("16 a chance on a line is drawn again at four times the draws and says whether it is still within sampling error; others are not redrawn", prop16(CERT));
bites("no redraw near a line", () => prop16(mutant("pipeline/certainty.cjs", "if (nearLines(run.r).length && fam.sides && fam.n === nBase) {", "if (false) {")));

/* ───────── the contract ───────── */
const TOP = ["at", "hash", "n", "seed", "ms", "cal", "scale", "entries"];
const ENTRY = ["ok", "game", "kind", "a", "b", "favours", "p", "pRaw", "word", "beyondRecord", "mean", "meanSim", "meanEp", "p10", "p50", "p90", "sd", "sdSim", "sdModel", "mcSe", "basis"];
const BASIS = ["n", "weeks", "seed", "differing", "approx", "limits"];
const CALK = ["window", "origins", "playerWeeks", "beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope", "TP", "TW", "PP", "W0", "W1", "poolMin", "k", "kSe", "rmse", "benchRmse", "calSd", "maxTested", "reliability", "coverage80", "commits"];
const APPROX = ["bench-weight-0", "bestXI-sides", "normal-rest", "beta-extrapolated"];
{
  const bad = [];
  if (JSON.stringify(Object.keys(R1).sort()) !== JSON.stringify(TOP.slice().sort())) bad.push("top keys " + Object.keys(R1).join(","));
  CALK.forEach((k) => { if (!(k in R1.cal)) bad.push("cal." + k); });
  if (JSON.stringify(R1.scale) !== JSON.stringify([0.6, 0.75, 0.9, 0.97])) bad.push("scale");
  Object.keys(R1.entries).forEach((id) => { const e = R1.entries[id];
    ENTRY.forEach((k) => { if (!(k in e)) bad.push(id + "." + k); });
    BASIS.forEach((k) => { if (!e.basis || !(k in e.basis)) bad.push(id + ".basis." + k); });
    if (e.ok) {
      if (!(e.favours === "a" || e.favours === "b") || (e.p >= 0.5) !== (e.favours === "a")) bad.push(id + " favours");
      if (e.word !== C.verbal(e.p)) bad.push(id + " word");
      if (!Array.isArray(e.basis.limits) || !e.basis.limits.length || !e.basis.limits.every((s) => typeof s === "string" && s.length > 20)) bad.push(id + " limits");
      if (!e.basis.approx.every((x) => APPROX.includes(x))) bad.push(id + " approx " + e.basis.approx);
      if (typeof e.a !== "string" || typeof e.b !== "string" || !e.a || !e.b) bad.push(id + " labels");
      if (e.basis.n < 1000 || !Array.isArray(e.basis.weeks) || !e.basis.weeks.length) bad.push(id + " basis");
    } else if (typeof e.why !== "string" || !e.why) bad.push(id + " no why");
  });
  ok("contract: PRE.certainty's shape (top level, cal, every entry and its basis; words, favours and approximations as fixed)", bad.length === 0, bad.slice(0, 8).join("; "));
}
{
  // the entries the block must carry, derived from the inputs (never a list typed in): the Wildcard 1 now path only when
  // the plan carries timing.nowFh, its season twin only when data/pre.json is on the same data and has that path too
  const hasNowFh = !!(PLAN.timing && PLAN.timing.nowFh), hasSeason = hasNowFh && PRE.hash === PLAN.hash && !!(PRE.season && PRE.season.paths && PRE.season.paths.nowfh);
  const want = ["c-armband-" + PLAN.plan.weeks[0].gw, "c-moves-" + PLAN.plan.weeks[0].gw].concat(hasNowFh ? ["c-wc-nowfh"] : [], hasSeason ? ["c-wc-nowfh-season"] : []);
  const absent = ["c-wc-nowfh", "c-wc-nowfh-season"].filter((id) => want.indexOf(id) < 0);
  ok("contract: a wildcard entry whose data is absent is kept with ok false and its reason (" + (absent.join(", ") || "none absent today") + ")", absent.every((id) => R1.entries[id] && R1.entries[id].ok === false && typeof R1.entries[id].why === "string" && R1.entries[id].why.length > 0));
  { const P2 = JSON.parse(JSON.stringify(PLAN)); if (P2.timing) delete P2.timing.nowFh; const R = CERT.build({ root: ROOT, n: 200, inputs: { PLAN: P2 } });
    ok("contract: with no timing.nowFh both Wildcard 1 now entries are kept, ok false, with a reason", ["c-wc-nowfh", "c-wc-nowfh-season"].every((id) => R.entries[id] && R.entries[id].ok === false && /nowFh/.test(R.entries[id].why)), ["c-wc-nowfh", "c-wc-nowfh-season"].map((id) => R.entries[id] && R.entries[id].why).join(" · ")); }
  (MC.draft.matches || []).filter((m) => !m.fin && m.gw >= next && m.gw <= E.CFG.draftEnd && (m.a === MC.draft.me || m.b === MC.draft.me)).forEach((m) => want.push("d-h2h-" + m.gw));
  (PRE.claims.now || []).forEach((l) => want.push("d-signnow-" + l.add + "-" + l.drop));
  ((PRE.claims.next && PRE.claims.next.claims) || []).forEach((l) => want.push("d-claim-" + l.add + "-" + l.drop));
  const missing = want.filter((id) => !R1.entries[id] || !R1.entries[id].ok);
  ok("contract: every decision the block holds has a computed entry (" + want.length + ": the wildcard now and its season, the armband, the moves, " + want.filter((x) => x.startsWith("d-h2h")).length + " head-to-heads, " + want.filter((x) => /^d-(claim|signnow)/.test(x)).length + " sheet lines)", missing.length === 0, missing.join(", "));
  const s = R1.entries["c-wc-nowfh-season"];
  if (hasSeason) {
    ok("contract: the season entry says its later weeks are a normal approximation and runs to GW38", s && s.ok && s.basis.approx.includes("normal-rest") && s.basis.weeks[s.basis.weeks.length - 1] === PRE.season.to);
    const seas = Object.keys(R1.entries).filter((id) => /-season$/.test(id) && R1.entries[id].ok).map((id) => R1.entries[id]);
    ok("contract: every season entry says its model figure holds the unsimulated outcome spread of the later weeks", seas.length > 0 && seas.every((e) => e.basis.limits.some((x) => /outcome spread of GW\d+ to GW\d+, which is not simulated/.test(x))));
  } else ok("contract: with no season path the season entry is kept, ok false, with a reason", s && s.ok === false && typeof s.why === "string" && s.why.length > 0);
  // the bench flag, by construction: an armband swap keeps the bench; two Draft rosters never share a bench player
  const arm = R1.entries["c-armband-" + PLAN.plan.weeks[0].gw];
  const benchFlag = (R) => { const hh = Object.keys(R.entries).filter((id) => id.startsWith("d-h2h-") && R.entries[id].ok).map((id) => R.entries[id]), a = R.entries["c-armband-" + PLAN.plan.weeks[0].gw];
    return hh.length > 0 && hh.every((e) => e.basis.approx.includes("bench-weight-0")) && (!a || !a.ok || !a.basis.approx.includes("bench-weight-0")); };
  ok("contract: \"bench-weight-0\" is set when the benches differ (every head-to-head) and not when they cannot (the armband)", benchFlag(R1), arm && arm.ok ? "armband " + JSON.stringify(arm.basis.approx) : "");
  bites("the bench flag never set", () => benchFlag(mutant("pipeline/certainty.cjs", "if (benchDiffers(A, B)) bw0 = true;", "if (false) bw0 = true;").build({ root: ROOT, n: 1000 })));
  const h = Object.keys(R1.entries).filter((id) => id.startsWith("d-h2h-")).map((id) => R1.entries[id]);
  ok("contract: every head-to-head names Yoh-Nited's team as a and says a draw counts half", h.length > 0 && h.every((e) => e.a === MC.draft.me && e.basis.limits.some((x) => /draw/.test(x))));
}
{
  const ext = (src) => { const i = src.indexOf("function c1Arm("); if (i < 0) return null; let d = 0; for (let k = src.indexOf("{", i); k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return null; };
  const a = ext(fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8")), b = ext(fs.readFileSync(path.join(ROOT, "pipeline", "certainty.cjs"), "utf8"));
  ok("contract: the c1Arm copy in pipeline/certainty.cjs is byte-equal to src/ui.jsx's (C1 rule 2, one rule in two places)", !!a && a === b);
}
{
  const F = CALF, bad = [];
  ["asOf", "window", "constants", "se", "origins", "playerWeeks", "commits", "provenance", "limits", "reliability", "coverage80"].forEach((k) => { if (!(k in F)) bad.push(k); });
  if (!C.calOk(F.constants)) bad.push("constants");
  if (Object.keys(F.commits || {}).length !== F.origins) bad.push("commits");
  ok("data/certainty_cal.json carries its constants with provenance (window, origins, player-weeks, standard errors, commits, date)", bad.length === 0, bad.join(", "));
  // the shipped constants are the script's refit; each stays within 1.5 of its own SE of the first fit it is kept beside
  const se = isObj(F.se) ? F.se : {}, ff = isObj(F.firstFit) ? F.firstFit : {}, keys = Object.keys(se), drift = keys.filter((k) => !(Math.abs(F.constants[k] - ff[k]) <= 1.5 * se[k]));
  ok("data/certainty_cal.json: every refit constant with an SE is within 1.5 SE of the first fit (" + keys.length + ": " + keys.join(", ") + ")", keys.length >= 8 && drift.length === 0, drift.map((k) => k + " " + F.constants[k] + " v " + ff[k] + " (SE " + se[k] + ")").join("; "));
}

/* ───────── 17 the edge shrink by class (conformance of 30 Nov 2026, finding 2) ───────── */
// a "given" decision is shrunk by the given class's slope, a "searched" one by the searched class's, each read from the
// constants file; the shift is (beta_class - 1) x c on the suite's own armband case, so the two classes move the mean apart
const SH = K.shrink || {};
const shiftFor = (Cm, cls) => { const r = (function () { const D = new Float64Array(N), w = Cm.weights(Scap, S), ep = {}, nf = {}, team = {}; let epDiff = 0;
  const f = Cm.simFamily(E, next, [Scap, S], N, Cm.seedFor(next, 171)); if (!f.ok) return f; for (let i = 0; i < N; i++) D[i] = f.scores[0][i] - f.scores[1][i];
  Object.keys(w).forEach((id) => { ep[id] = E.ep(P[id], next); nf[id] = E.fx(P[id].t, next).length; team[id] = P[id].t; epDiff += w[id] * ep[id]; });
  let s = 0, c = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], next); if (e >= K.poolMin) { s += e; c++; } });
  return Cm.compare({ D, weeks: [{ h: 0, w, ep, nf, team, mbar: s / c }], cal: K, epDiff, shrink: cls }); })(); return r.ok ? r.mean - r.meanSim : NaN; };
const prop17 = (Cm) => { const x = armExpect(), cc = x.shift / (Math.max(K.betaFloor, K.beta0) - 1);           // c, from the searched case built in 12
  const g = shiftFor(Cm, "given"), s = shiftFor(Cm, "searched");
  return isObj(SH.given) && isObj(SH.searched) && Math.abs(g - (SH.given.beta0 - 1) * cc) < 1e-9 && Math.abs(s - (SH.searched.beta0 - 1) * cc) < 1e-9 && Math.abs(g - s) > 1e-6; };
ok("17 the edge shrink follows the decision's class: given " + (SH.given && SH.given.beta0) + ", searched " + (SH.searched && SH.searched.beta0) + " (shifts " + safe(() => shiftFor(C, "given").toFixed(4)) + " and " + safe(() => shiftFor(C, "searched").toFixed(4)) + ")", prop17(C));
bites("the class ignored (every decision shrunk by the top-level fit)", () => prop17(mutant("src/mc_certainty.js", "const SK = shrinkOf(cal, cls); if (!SK)", "const SK = shrinkOf(cal, null); if (!SK)")));
const prop17b = (Cm) => { const K2 = JSON.parse(JSON.stringify(K)); delete K2.shrink.given; const r = Cm.compare({ D: [1, 2, 3], weeks: [], cal: K2, shrink: "given" }), q = Cm.compare({ D: [1, 2, 3], weeks: [], cal: K, shrink: "drafted" });
  const K3 = JSON.parse(JSON.stringify(K)); K3.shrink.given.seLine = (K3.shrink.given.seLine || [0.3]).slice(0, 2); const t = Cm.compare({ D: [1, 2, 3], weeks: [], cal: K3, shrink: "given" });
  const K4 = JSON.parse(JSON.stringify(K)); K4.shrink.searched.seLine = (K4.shrink.searched.seLine || []).map((x, i) => (i === 1 ? "x" : x)); const u = Cm.compare({ D: [1, 2, 3], weeks: [], cal: K4, shrink: "searched" });
  return !!r && r.ok === false && /given/.test(r.why) && !!q && q.ok === false && !!t && t.ok === false && !!u && u.ok === false; };
ok("17 a class the constants do not carry, or a class that does not exist, or a class whose seLine is there but short or not numbers, is refused, never filled in from the other class or the straight line", prop17b(C));
// the class's own standard error: at one week ahead the two classes' model variances differ only in (se x c)^2, so the gap
// between them is (seGiven^2 - seSearched^2) x c^2 on the same case
const sdFor = (Cm, cls, hh) => { const D = new Float64Array(N), w = Cm.weights(Scap, S), ep = {}, nf = {}, team = {}; let epDiff = 0;
  const f = Cm.simFamily(E, next, [Scap, S], N, Cm.seedFor(next, 171)); if (!f.ok) return NaN; for (let i = 0; i < N; i++) D[i] = f.scores[0][i] - f.scores[1][i];
  Object.keys(w).forEach((id) => { ep[id] = E.ep(P[id], next); nf[id] = E.fx(P[id].t, next).length; team[id] = P[id].t; epDiff += w[id] * ep[id]; });
  let s0 = 0, c0 = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], next); if (e >= K.poolMin) { s0 += e; c0++; } });
  const r = Cm.compare({ D, weeks: [{ h: hh || 0, w, ep, nf, team, mbar: s0 / c0 }], cal: K, epDiff, shrink: cls }); return r.ok ? r.sdModel : NaN; };
// restated (E-193) when the SE became the jackknife SE of the fitted line at each horizon (seLine) in place of a straight line
// through those SEs, which runs under them one week ahead: at one week ahead, two weeks ahead and beyond the longest horizon
// measured (held at maxH) the two classes' model variances differ by exactly (seLine_given[i]² − seLine_searched[i]²) × c²,
// i = min(h, maxH), on the armband case; and the stored seLine is the fit's own jackknife SEs (measured.seBetaLine,
// shrink.given.seBetaLine), maxH + 1 of them
const HS = [0, 2, K.maxH + 2], seIdx = (h) => Math.min(h, K.maxH);
const prop17se = (Cm) => { const x = armExpect(), cc = x.shift / (Math.max(K.betaFloor, K.beta0) - 1), G2 = SH.given && SH.given.seLine, S2 = SH.searched && SH.searched.seLine;
  if (!Array.isArray(G2) || !Array.isArray(S2) || G2.length !== K.maxH + 1 || S2.length !== K.maxH + 1) return false;
  if (JSON.stringify(S2) !== JSON.stringify(CALF.measured.seBetaLine) || JSON.stringify(G2) !== JSON.stringify(CALF.shrink.given.seBetaLine)) return false;
  return HS.every((h) => { const i = seIdx(h), want = (G2[i] * G2[i] - S2[i] * S2[i]) * cc * cc, g = sdFor(Cm, "given", h), s0 = sdFor(Cm, "searched", h);
    return isFinite(g) && isFinite(s0) && Math.abs(want) > 1e-6 && Math.abs((g * g - s0 * s0) - want) < 1e-9 * Math.max(1, Math.abs(want)); }); };
ok("17 each class carries its own standard error, its seLine at the horizon: one week ahead given " + (SH.given.seLine || [])[0] + " (the straight line's " + SH.given.seBeta0 + "), searched " + (SH.searched.seLine || [])[0] + " (" + SH.searched.seBeta0 +
  "); the two model variances differ by (seLine_given² − seLine_searched²) × c² at h " + HS.join(", ") + " on the armband case", prop17se(C));
bites("every class given the top-level standard error", () => prop17se(mutant("src/mc_certainty.js", "se = seAt(SK, h, cal.maxH)", "se = cal.seBeta0 + cal.seBetaSlope * h")));
bites("the straight line through the jackknife SEs used in place of seLine", () => prop17se(mutant("src/mc_certainty.js", "se = seAt(SK, h, cal.maxH)", "se = SK.seBeta0 + SK.seBetaSlope * h")));
bites("seLine read past maxH (the straight line beyond the longest horizon measured)", () => prop17se(mutant("src/mc_certainty.js", "Math.min(Math.round(h), maxH)", "Math.round(h)")));
bites("seLine stored as the straight line's values (planted in the constants this suite reads)", () => { const keep = SH.searched.seLine;
  SH.searched.seLine = keep.map((x, h) => Math.round((SH.searched.seBeta0 + SH.searched.seBetaSlope * h) * 1000) / 1000); try { return prop17se(C); } finally { SH.searched.seLine = keep; } });
bites("a malformed seLine read instead of refused", () => prop17b(mutant("src/mc_certainty.js", "!S.seLine.every((x) => fin(x) && x >= 0)) return null;", "!S.seLine.every((x) => fin(x) && x >= 0)) return out;")));
bites("a missing class filled in from the top-level fit", () => prop17b(mutant("src/mc_certainty.js", "if (!S || !SHRINK_KEYS.every((k) => fin(S[k]))) return null;", "if (!S || !SHRINK_KEYS.every((k) => fin(S[k]))) return shrinkOf(cal, null);")));
const prop17c = (R) => { const es = Object.keys(R.entries).filter((id) => R.entries[id].ok);
  return es.length > 0 && es.every((id) => { const e = R.entries[id], b = e.basis.shrink, want = /^d-h2h-/.test(id) ? "given" : "searched", S2 = SH[want];
    const se = S2.seLine[Math.min(b.h, K.maxH)];
    return b && b.class === want && Math.abs(b.beta - Math.max(S2.betaFloor, S2.beta0 + S2.betaSlope * b.h)) < 6e-4 && b.se === Math.round(se * 1000) / 1000 &&
      e.basis.limits.some((x) => x.indexOf("the " + want + " class's fit") >= 0 && x.indexOf("(SE " + Math.round(se * 1000) / 1000 + ")") >= 0); }); };
ok("17 the stage: every head-to-head takes the given class, every move, wildcard path, armband and claim the searched class, and each entry's basis names its class and its shrink", prop17c(R1),
  Object.keys(R1.entries).filter((id) => R1.entries[id].ok).map((id) => id + ":" + (R1.entries[id].basis.shrink || {}).class).slice(0, 6).join(" "));
bites("a head-to-head passed as a searched choice", () => prop17c(mutant("pipeline/certainty.cjs", 'approx: ["bestXI-sides"], shrink: "given",', 'approx: ["bestXI-sides"], shrink: "searched",').build({ root: ROOT, n: 1000 })));
bites("the straight line's SE printed in basis.shrink.se and the limit sentence", () => prop17c(mutant("pipeline/certainty.cjs", "seAt = C.seAt(SK, h0, K.maxH);", "seAt = SK.seBeta0 + SK.seBetaSlope * h0;").build({ root: ROOT, n: 1000 })));
// the horizon sentence, held (1 Dec 2026: a head-to-head, the given class, printed the searched class's floor, and no check
// read the sentence). On constants of its own, where the two classes' floors and last standard errors all differ, so the
// rule rests neither on the day's fit nor on which entries the day's block has past the horizon: an entry with a week past
// maxH carries the sentence with its own class's floor and its own class's seLine at maxH; one wholly inside carries none.
const HZK = (() => { const k = JSON.parse(JSON.stringify(K)), line = (b) => (x, h) => Math.round((b + h / 100) * 1000) / 1000; k.betaFloor = 0.111; k.shrink.searched.betaFloor = 0.111; k.shrink.given.betaFloor = 0.222;
  k.shrink.searched.seLine = k.shrink.searched.seLine.map(line(0.31)); k.shrink.given.seLine = k.shrink.given.seLine.map(line(0.41)); return k; })();
const hzWant = (k, cls, nx) => { const S2 = k.shrink[cls]; return "GW" + (nx + k.maxH + 1) + " onward is further ahead than anything measured; the slope is held at its floor (" + S2.betaFloor + ") and its standard error at the last horizon measured (" + S2.seLine[k.maxH] + ")."; };
const prop17d = (M) => ["given", "searched"].every((cls) => { const SK = C.shrinkOf(HZK, cls);
  return !!SK && M.horizonLimit(C, HZK, SK, 30, [0, HZK.maxH + 1]) === hzWant(HZK, cls, 30) && M.horizonLimit(C, HZK, SK, 30, [0, HZK.maxH + 3]) === hzWant(HZK, cls, 30) &&
    M.horizonLimit(C, HZK, SK, 30, [0, HZK.maxH]) === null && M.horizonLimit(C, HZK, SK, 30, []) === null; });
ok("17 past the longest horizon measured the limit names the entry's own class, its floor and its standard error at maxH (on constants built here: given " + HZK.shrink.given.betaFloor + " and " + HZK.shrink.given.seLine[HZK.maxH] + ", searched " + HZK.shrink.searched.betaFloor + " and " + HZK.shrink.searched.seLine[HZK.maxH] + "), and an entry wholly inside the horizon carries no such sentence",
  prop17d(CERT), safe(() => String(CERT.horizonLimit(C, HZK, C.shrinkOf(HZK, "given"), 30, [HZK.maxH + 1]))));
bites("the searched class's floor printed for a given-class entry", () => prop17d(mutant("pipeline/certainty.cjs", 'the slope is held at its floor (" + SK.betaFloor + ")', 'the slope is held at its floor (" + K.betaFloor + ")')));
bites("the standard error read at the entry's first week, not at the last horizon measured", () => prop17d(mutant("pipeline/certainty.cjs", 'the last horizon measured (" + C.seAt(SK, K.maxH, K.maxH) + ").";', 'the last horizon measured (" + C.seAt(SK, 0, K.maxH) + ").";')));
bites("the sentence carried by an entry whose last week is exactly the longest horizon measured", () => prop17d(mutant("pipeline/certainty.cjs", "!hs.some((h) => h > K.maxH)) return null;", "!hs.some((h) => h >= K.maxH)) return null;")));
bites("the gameweek named is the entry's furthest week, not the first one past the horizon", () => prop17d(mutant("pipeline/certainty.cjs", 'return "GW" + (next + K.maxH + 1) + " onward is further ahead', 'return "GW" + (next + Math.max.apply(null, hs)) + " onward is further ahead')));
// and the stage on the day's block: every entry carries exactly that sentence for its class when one of its simulated weeks
// is past maxH, and none otherwise (how many are past the horizon depends on the day; the rule above does not). A season
// entry simulates its window only: its later weeks are solved totals, named by a sentence of their own, not by this one.
const prop17e = (R) => { let past = 0; const es = Object.keys(R.entries).filter((id) => R.entries[id].ok);
  const good = es.length > 0 && es.every((id) => { const e = R.entries[id], SK = C.shrinkOf(K, e.basis.shrink.class), hs = (e.basis.weeks || []).map((g) => g - next);
    const got = e.basis.limits.filter((x) => x.indexOf("is further ahead than anything measured") >= 0);
    if (/-season$/.test(id)) { const sib = R.entries[id.replace(/-season$/, "")];
      if (!e.basis.limits.some((x) => x.indexOf("exist only as solved totals") >= 0)) return false; if (!sib || !sib.ok) return true;
      const wantS = CERT.horizonLimit(C, K, SK, next, (sib.basis.weeks || []).map((g) => g - next)); if (wantS !== null) past++;
      return wantS === null ? got.length === 0 : got.length === 1 && got[0] === wantS; }
    const want = CERT.horizonLimit(C, K, SK, next, hs);
    if (want === null) return got.length === 0; past++;
    return got.length === 1 && got[0] === want && got[0].indexOf("(" + SK.betaFloor + ")") >= 0 && got[0].indexOf("(" + SK.seLine[K.maxH] + ")") >= 0; });
  return { good, past }; };
{ const v = safe(() => prop17e(R1)); ok("17 the stage: each entry with a week past GW" + (next + K.maxH) + " carries the horizon sentence with its own class's floor and last standard error, once, and no other entry carries it (a season entry is held on its simulated window, its sibling's weeks: its later weeks are solved totals with a sentence of their own; " + (v.past || 0) + " past the horizon on this block)", v.good === true, v.threw || ""); }
{ const h = R1.entries["d-h2h-" + next], H = PRE.h2h;
  const raw = (R) => { const e = R.entries["d-h2h-" + next]; return !!e && e.ok && !!e.basis.raw && e.basis.raw.p === H.win && e.basis.limits.some((x) => /bare simulation/.test(x)); };
  if (H && H.game === "draft" && H.gw === next && PRE.hash === PLAN.hash) {
    ok("17 the head-to-head entry names the bare win chance published for the same match (PRE.h2h.win " + H.win + ") as raw, beside its own " + (h && h.p), raw(R1));
    bites("the raw figure left unnamed", () => raw(mutant("pipeline/certainty.cjs", 'basis: HH ? { raw: { source: "PRE.h2h.win"', 'basis: false ? { raw: { source: "PRE.h2h.win"').build({ root: ROOT, n: 1000 })));
  } else ok("17 PRE.h2h is not this week's match on this plan's data, so there is no raw twin to name", true);
}
// the head-to-head's alternative: the outside measurement on whole elevens (and each end of its interval) in place of the given
// class's one-week slope, recomputed here on the entry's own draws; first the same recompute with nothing swapped gives p
{ const OUT = CALF.shrink && CALF.shrink.given && CALF.shrink.given.outside, id = "d-h2h-" + next;
  const recompute = (e, b) => { const m = (MC.draft.matches || []).find((x) => x.gw === next && (x.a === MC.draft.me || x.b === MC.draft.me)); if (!m || !e || !e.ok) return NaN;
    const opp = m.a === MC.draft.me ? m.b : m.a, A = E.sideFromRoster(E.draftRoster(), next), B = E.sideFromRoster(E.draftRoster(opp), next), n = e.basis.n;
    const f = C.simFamily(E, next, [A, B], n, C.seedFor(next, e.basis.seed)); if (!f.ok) return NaN; const D = new Float64Array(n); for (let i = 0; i < n; i++) D[i] = f.scores[0][i] - f.scores[1][i];
    const w = C.weights(A, B), ep = {}, nf = {}, team = {}; let epDiff = 0; Object.keys(w).forEach((k) => { ep[k] = E.ep(P[k], next); nf[k] = E.fx(P[k].t, next).length; team[k] = P[k].t; epDiff += w[k] * ep[k]; });
    let s0 = 0, c0 = 0; Object.keys(P).forEach((k) => { const v = E.ep(P[k], next); if (v >= K.poolMin) { s0 += v; c0++; } });
    const K2 = JSON.parse(JSON.stringify(K)); if (b !== null) K2.shrink.given.beta0 = b;
    const r = C.compare({ D, sure: 0, weeks: [{ h: 0, w, ep, nf, team, mbar: s0 / c0 }], cal: K2, epDiff, nWeeks: 1, shrink: "given" }); return r.ok ? r.p : NaN; };
  const altOk = (R) => { const e = R.entries[id], a = e && e.basis && e.basis.alt; if (!a || !OUT) return false;
    const p0 = recompute(e, null), p = recompute(e, OUT.b), lo = recompute(e, OUT.ci95[0]), hi = recompute(e, OUT.ci95[1]);
    return Math.abs(p0 - e.p) < 2e-6 && a.beta0 === OUT.b && Math.abs(a.p - p) < 2e-6 && Math.abs(a.lo - Math.min(lo, hi)) < 2e-6 && Math.abs(a.hi - Math.max(lo, hi)) < 2e-6 && a.lo <= a.p && a.p <= a.hi &&
      /outside measurement/.test(a.source) && e.basis.limits.some((x) => /outside walk-forward on whole elevens/.test(x) && x.indexOf(Math.round(a.p * 100) + "% (" + Math.round(a.lo * 100) + "–" + Math.round(a.hi * 100) + "%)") >= 0); };
  const e13 = R1.entries[id];
  ok("17 the head-to-head stores and prints the chance on the outside slope for whole elevens (" + (OUT && OUT.b) + ", " + (OUT && OUT.ci95.join("–")) + "): " + (e13 && e13.basis.alt ? e13.basis.alt.p + " (" + e13.basis.alt.lo + "–" + e13.basis.alt.hi + ") beside " + e13.p : "none") + ", each recomputed here on the entry's own draws", altOk(R1));
  bites("the alternative left out", () => altOk(mutant("pipeline/certainty.cjs", "shrink: \"given\", alt: givenAlt,", "shrink: \"given\", alt: null,").build({ root: ROOT, n: 1000 })));
}
// a fresh build as precompute runs it (clock frozen, the block without its certainty) gives data/pre.json's entries, id for id
{ const fresh = (Cm) => CERT.build({ root: ROOT, now: () => 0, C: Cm, inputs: { MC, PLAN, PRE: Object.assign({}, PRE, { certainty: null }) } });
  const same = (R) => { const A = R.entries, B = PRE.certainty && PRE.certainty.entries; if (!B) return false; const ids = Object.keys(B);
    return ids.length > 0 && ids.length === Object.keys(A).length && ids.every((k) => A[k] && A[k].ok === B[k].ok && A[k].p === B[k].p && A[k].pRaw === B[k].pRaw && A[k].sdModel === B[k].sdModel && JSON.stringify(A[k].basis.alt || null) === JSON.stringify(B[k].basis.alt || null)); };
  ok("17 data/pre.json's certainty entries are a fresh build's: p, pRaw, sdModel and the alternative, id for id (" + Object.keys((PRE.certainty && PRE.certainty.entries) || {}).length + " entries)", PRE.hash === PLAN.hash && same(fresh(C)));
  bites("every class given the top-level standard error (seen against the block)", () => same(fresh(mutant("src/mc_certainty.js", "se = seAt(SK, h, cal.maxH)", "se = cal.seBeta0 + cal.seBetaSlope * h")))); }
{ const F = CALF, bad = [];
  ["searched", "given"].forEach((c) => { const k = F.constants.shrink && F.constants.shrink[c], d = F.shrink && F.shrink[c];
    if (!isObj(k) || !["beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope"].every((x) => typeof k[x] === "number" && isFinite(k[x]))) bad.push("constants.shrink." + c);
    if (!isObj(d) || typeof d.what !== "string" || typeof d.fittedOn !== "string" || !(d.se > 0)) bad.push("shrink." + c); });
  if (F.constants.shrink && F.constants.shrink.searched && F.constants.shrink.searched.beta0 !== F.constants.beta0) bad.push("searched is not the top-level fit");
  const g = F.shrink && F.shrink.given;
  if (!g || !(g.pairs > 0) || !isObj(g.outside) || !/outside measurement/.test(g.outside.source) || !Array.isArray(g.outside.ci95)) bad.push("given's pairs or its outside measurement");
  // the given fit is the within-position single-player slope on its pool: the three pools are kept with their SEs, the one used
  // is the top pool, and the text says what the sample is (player-weeks, not independent pairs)
  const bp = g && g.byPool; if (!isObj(bp) || !["top", "rated25", "rated30"].every((k) => isObj(bp[k]) && typeof bp[k].beta0 === "number" && bp[k].se > 0 && bp[k].playerWeeksH0 > 0)) bad.push("given.byPool");
  else { if (bp.top.beta0 !== F.constants.shrink.given.beta0 || bp.top.beta0 !== g.beta0) bad.push("given is not the top pool's fit"); if (bp.rated25.beta0 === bp.top.beta0) bad.push("the pools do not differ"); }
  if (!g || !/single-player slope/.test(g.fittedOn) || !/player-weeks/.test(g.fittedOn) || !(g.playerWeeksH0 > 0) || !isObj(g.poolSizes)) bad.push("given's fittedOn or its sample");
  ok("data/certainty_cal.json carries both shrink classes with their SEs and samples, the given class as the within-position slope on the top-rated pool (" + (g && g.playerWeeksH0) + " player-weeks one week ahead; " + (bp ? ["top", "rated25", "rated30"].map((k) => k + " " + (bp[k] && bp[k].beta0)).join(", ") : "no pools") + ") and the outside measurement kept apart, labelled as one", bad.length === 0, bad.join(", "));
}

/* ───────── 18 December's calibrated first-place chances (conformance of 30 Nov 2026, the blocker) ───────── */
{
  const DEC = require(path.join(ROOT, "pipeline", "december.cjs")), LIVE = read("data/live.json");
  const run = (Dm, o) => Dm.decemberRace(E, MC, PLAN, LIVE, Object.assign({ draws: 600 }, o || {}));
  const r0 = run(DEC);
  const shape = (R) => R.ok && R.leagues.length > 0 && R.leagues.every((L) => ["held", "chips"].every((v) => { const S2 = L[v], c = S2 && S2.firstCal;
    return c && [c.p, c.lo, c.hi].every((x) => typeof x === "number" && x >= 0 && x <= 1) && c.lo <= c.hi && c.n === DEC.LEVEL_GRID && typeof c.note === "string" && /judgment/.test(c.note) && /every 4% of level/.test(c.note) && c.k === K.k; }));
  ok("18 every league, held and with the rivals' chips, carries firstCal {p, lo, hi, n, note} beside its raw first, with the measured spread factor (k " + K.k + ") and the level judgment named", shape(r0));
  // with no widening (k 1) and the level held at face value (f exactly 1) the calibrated figure is the drawn one; the shared
  // ties of whole-number totals may split differently by rounding, so within a hundredth
  const id = run(DEC, { k: 1, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } });
  const idOk = (R) => R.ok && R.leagues.every((L) => ["held", "chips"].every((v) => Math.abs(L[v].firstCal.p - L[v].first) <= 0.01 && L[v].firstCal.lo === L[v].firstCal.hi));
  ok("18 with no widening and the level at face value the calibrated chance is the drawn one in every league (" + id.leagues.map((L) => L.held.first + "/" + L.held.firstCal.p).join(", ") + ")", idOk(id));
  bites("the rivals' chips and transfers left out of the calibrated race", () => idOk(mutant("pipeline/december.cjs", "const v = m + KR * (a[i] - m) + sh;", "const v = m + KR * (a[i] - m);").decemberRace(E, MC, PLAN, LIVE, { draws: 600, k: 1, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } })));
  const wide = run(DEC, { k: 1, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } }), wk = run(DEC, { k: K.k, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } });
  ok("18 the spread factor moves the chance on its own (level at face value: k 1 against k " + K.k + ": " + wide.leagues.map((L, i) => L.held.firstCal.p + "/" + wk.leagues[i].held.firstCal.p).join(", ") + ")", wide.leagues.some((L, i) => L.held.firstCal.p !== wk.leagues[i].held.firstCal.p));
  // his own spread on its own: the rivals left unwidened (kRivals 1), his side widened by k against not, the level at face value
  const ownK = (Dm) => { const a = run(Dm, { k: K.k, kRivals: 1, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } }), b = run(Dm, { k: 1, kRivals: 1, prior: { mean: 1, sd: 0, lo: 1, hi: 1 } });
    return a.ok && b.ok && a.leagues.some((L, i) => L.held.firstCal.p !== b.leagues[i].held.firstCal.p); };
  ok("18 his own spread moves the chance with the rivals' held (k " + K.k + " on his side only, against none)", ownK(DEC));
  bites("his own side never widened", () => ownK(mutant("pipeline/december.cjs", "const m = lvl + kk * myDev[i];", "const m = lvl + myDev[i];")));
  // the level matters: a lower judgment of the plan's level lowers every first-place chance, and 4% of level moves it
  const lower = run(DEC, { prior: { mean: 0.86, sd: 0.07, lo: 0.65, hi: 1.07 } });
  const lvl = (A, B) => A.leagues.every((L, i) => B.leagues[i].held.firstCal.p <= L.held.firstCal.p && B.leagues[i].chips.firstCal.p <= L.chips.firstCal.p) && A.leagues.some((L, i) => B.leagues[i].held.firstCal.p < L.held.firstCal.p) && A.leagues.every((L) => L.held.firstCal.per4 >= 0);
  ok("18 a lower judgment of the plan's level lowers every league's calibrated chance (0.93 to 0.86: " + r0.leagues.map((L, i) => L.held.firstCal.p + "→" + lower.leagues[i].held.firstCal.p).join(", ") + ")", lvl(r0, lower));
  bites("the plan's level never applied", () => { const Dm = mutant("pipeline/december.cjs", "const lvl = myBank + f * (myMean - myBank);", "const lvl = myBank + 1 * (myMean - myBank);"); return lvl(run(Dm), run(Dm, { prior: { mean: 0.86, sd: 0.07, lo: 0.65, hi: 1.07 } })); });
  // the range: lo and hi are the chance at the judgment's own 10th and 90th percentiles of level (mean + sd x the normal's
  // 10th and 90th percentile, each held to the judgment's bounds), which, the chance rising with the level, are the chance's
  // own 10th and 90th percentiles; each is recomputed here as the whole chance under a judgment fixed at that level
  const PR = DEC.LEVEL_PRIOR, lv = (t) => Math.min(PR.hi, Math.max(PR.lo, PR.mean + PR.sd * DEC.invNorm(t))), L10 = lv(0.1), L90 = lv(0.9);
  const at10 = run(DEC, { prior: { mean: L10, sd: 0, lo: L10, hi: L10 } }), at90 = run(DEC, { prior: { mean: L90, sd: 0, lo: L90, hi: L90 } });
  const rangeOk = (R) => R.ok && R.leagues.length > 0 && R.leagues.every((L, i) => ["held", "chips"].every((v) => L[v].firstCal.lo === at10.leagues[i][v].firstCal.p && L[v].firstCal.hi === at90.leagues[i][v].firstCal.p && L[v].firstCal.lo <= L[v].firstCal.hi));
  ok("18 firstCal's range is the chance at the judgment's 10th and 90th percentiles of level (" + L10.toFixed(4) + " and " + L90.toFixed(4) + "), recomputed here in every league held and with chips: " + r0.leagues.map((L) => L.held.firstCal.lo + "–" + L.held.firstCal.hi).join(", "), rangeOk(r0));
  bites("the range read off the grid's mid-point quantiles (the 10.4th and 89.6th percentiles)", () => rangeOk(run(mutant("pipeline/december.cjs", "lo: r3(Math.min(a10, a90)), hi: r3(Math.max(a10, a90)),",
    "lo: r3(ps.slice().sort((x, y) => x - y)[Math.round(0.1 * (ps.length - 1))]), hi: r3(ps.slice().sort((x, y) => x - y)[Math.round(0.9 * (ps.length - 1))]),"))));
  // the note names the judgment and no figure for the plan's record that the script does not read
  const noteOk = (R) => R.ok && R.leagues.every((L) => ["held", "chips"].every((v) => { const nt = L[v].firstCal.note; return /record so far, which is below its forecast/.test(nt) && !/about 0\.\d/.test(nt) && !/0\.8\d/.test(nt); }));
  ok("18 firstCal's note says the plan's record is below its forecast without a literal figure for it", noteOk(r0));
  bites("a literal record figure in the note", () => noteOk(run(mutant("pipeline/december.cjs", "between its record so far, which is below its forecast, and 1,", "between its record (about 0.86 of expected points) and 1,"))));
  // the block's own figures are a fresh run's: precompute folds exactly what decemberRace writes, raw beside calibrated
  const fresh = DEC.decemberRace(E, MC, PLAN, LIVE), pd = PRE.december;
  ok("18 data/pre.json's December block is a fresh run's, field for field (raw first and firstCal side by side, " + (pd && pd.leagues ? pd.leagues.length : 0) + " leagues)", PRE.hash === PLAN.hash && JSON.stringify(fresh) === JSON.stringify(pd));
  const D2 = (MC.draft && MC.draft.matches) ? pd && pd.draft : null;
  ok("18 the Draft December block publishes per-match win chances only, no month first-place figure, so there is no Draft figure of the same kind to correct", !!D2 && !("first" in D2) && Array.isArray(D2.matches) && D2.matches.every((m) => !("first" in m)));
}

/* 19 · Bench Boost now (E-233, 4 Dec 2026). The rule: the entry c-bb-now exists exactly when the plan carries timing.bbNow;
   it is a Classic chip-timing entry of Bench Boost now against the plan of record over the plan's own weeks; its expected
   gap is the two plans' own gap (so the bench boost week fields all fifteen on both sides); the draws point the way that gap
   does; and it is drawn in a family of its own, so with or without it every other entry is the same to the last digit. */
{
  const BBN = PLAN.timing && PLAN.timing.bbNow;
  const prop19 = (Cx) => {
    const P2 = JSON.parse(JSON.stringify(PLAN)); if (P2.timing) delete P2.timing.bbNow;
    const A = Cx.build({ root: ROOT, n: 2000 }), B = Cx.build({ root: ROOT, n: 2000, inputs: { PLAN: P2 } }), e = A.entries["c-bb-now"];
    if ("c-bb-now" in B.entries || "c-bb-now-season" in A.entries) return false;
    if (!Object.keys(B.entries).every((id) => JSON.stringify(B.entries[id]) === JSON.stringify(A.entries[id]))) return false;
    if (!BBN) return !e && Object.keys(A.entries).length === Object.keys(B.entries).length;
    const gap = BBN.total - PLAN.plan.total, weeks = PLAN.plan.weeks.map((w) => w.gw);
    if (!(!!e && e.ok === true && e.game === "classic" && e.kind === "chip-timing" && e.a === "Bench Boost now" && e.b === "the plan of record" && JSON.stringify(e.basis.weeks) === JSON.stringify(weeks) &&
      e.basis.shrink.class === "searched" && Object.keys(A.entries).length === Object.keys(B.entries).length + 1 && Math.abs(e.meanEp - gap) < 0.5)) return false;
    // the limits: the unpriced bench risk, said with today's flags on that bench, and that the comparison stops at the chip stop
    const w0 = BBN.weeks[0], bench = (w0.bench || []).concat(w0.gk2 ? [w0.gk2] : []), byId = {}; MC.players.forEach((q) => { byId[q.id] = q; });
    const flagged = bench.filter((i) => byId[i] && (byId[i].st !== "a" || (typeof byId[i].cop === "number" && byId[i].cop < 100))), stop = weeks[weeks.length - 1];
    if (!(e.basis.limits.some((l) => /not priced, so this leans towards waiting/.test(l) && (flagged.length ? flagged.every((i) => l.indexOf(byId[i].n) >= 0) && /carries a flag today/.test(l) : /carries no flag today/.test(l))) &&
      e.basis.limits.some((l) => l.indexOf("Compared to GW" + stop + " only. What each path hands into GW" + (stop + 1)) === 0 && /this choice has no figure for the rest of the season/.test(l)))) return false;
    // the way the draws point, read off a path made plainly worse (the same path with its bench boost taken away): its draws
    // and its expected points must both fall by about the bench's worth and favour the plan. A fixed window between the two
    // means on the real block only held while the plans' own gap was wide (4 Dec review).
    const P3 = JSON.parse(JSON.stringify(PLAN)); P3.timing.bbNow.weeks[0].chip = null;
    const x = Cx.build({ root: ROOT, n: 2000, inputs: { PLAN: P3 } }).entries["c-bb-now"];
    const benchEp = (() => { const E0 = MCE.create(MC); return bench.reduce((s, i) => s + (E0.P[i] ? E0.ep(E0.P[i], w0.gw) : 0), 0); })();
    return !!x && x.ok === true && benchEp > 4 && x.favours === "b" && x.meanSim < 0 && x.meanEp < 0 && Math.abs((e.meanEp - x.meanEp) - benchEp) < 0.5 * benchEp && e.meanSim - x.meanSim > 0.5 * benchEp;
  };
  const e19 = R1.entries["c-bb-now"];
  ok("19 Bench Boost now has an entry exactly when the plan carries that path (" + (BBN ? "it does: " + (e19 && e19.ok ? Math.floor(Math.max(e19.p, 1 - e19.p) * 100) + "% for " + (e19.favours === "a" ? e19.a : e19.b) + ", " + e19.word + ", expected gap " + e19.meanEp + " against the plans' " + (Math.round((BBN.total - PLAN.plan.total) * 100) / 100) : "not ok") : "it does not") +
    "), a Classic chip-timing entry over the plan's weeks, and every other entry is the same with or without it", prop19(CERT));
  if (BBN) {
    bites("Bench Boost now and the plan reversed in its entry", () => prop19(mutant("pipeline/certainty.cjs", 'kind: "chip-timing", a, b: planLabel, ka: "bbNow", kb: "plan"', 'kind: "chip-timing", a, b: planLabel, ka: "plan", kb: "bbNow"')));
    bites("Bench Boost now drawn inside the wildcard family, moving every figure drawn there", () => prop19(mutant("pipeline/certainty.cjs", "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; });",
      "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; const wz = isO(T.bbNow) && Array.isArray(T.bbNow.weeks) ? T.bbNow.weeks.find((x) => x.gw === g) : null, sz = wz ? pathSide(wz) : null; if (sz) famSides[g].zz = sz.side; });")));
    bites("the bench boost week of that path scored as an eleven", () => prop19(mutant("pipeline/certainty.cjs", "BBN.weeks.forEach((w) => { const s = pathSide(w);", "BBN.weeks.forEach((w) => { const s = pathSide(Object.assign({}, w, { chip: null }));")));
    bites("the bench boost week of that path scored as an eleven, seen at the engine by rule 13's own-family check", () => prop13(mutant("pipeline/certainty.cjs", "BBN.weeks.forEach((w) => { const s = pathSide(w);", "BBN.weeks.forEach((w) => { const s = pathSide(Object.assign({}, w, { chip: null }));"), C));
    { const MC2 = JSON.parse(JSON.stringify(MC)), b0 = (BBN.weeks[0].bench || [])[0], nb = (MC.players.find((q) => q.id === b0) || {}).n; MC2.players.forEach((q) => { if (q.id === b0) { q.st = "d"; q.cop = 75; } });
      const e2 = CERT.build({ root: ROOT, n: 500, inputs: { MC: MC2 } }).entries["c-bb-now"];
      ok("19 with a flag planted on the bench Bench Boost now would boost (" + nb + ", doubtful at 75%), its limit names him and says the bench carries a flag today", !!e2 && e2.ok && e2.basis.limits.some((l) => /carries a flag today/.test(l) && l.indexOf(nb) >= 0) && !e2.basis.limits.some((l) => /carries no flag today/.test(l))); }
    bites("the limit that says the bench carries no flag printed whatever the flags are", () => { const MC2 = JSON.parse(JSON.stringify(MC)), b0 = (BBN.weeks[0].bench || [])[0]; MC2.players.forEach((q) => { if (q.id === b0) { q.st = "d"; q.cop = 75; } });
      const R = mutant("pipeline/certainty.cjs", '(flagged.length ? "The bench this path would boost carries a flag today ("', '(false ? "The bench this path would boost carries a flag today ("').build({ root: ROOT, n: 500, inputs: { MC: MC2 } }), e = R.entries["c-bb-now"];
      return !!e && e.ok && e.basis.limits.some((l) => /carries a flag today/.test(l)); });
  }
}

finish();
