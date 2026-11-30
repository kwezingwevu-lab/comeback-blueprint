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
 * Plus the contract: PRE.certainty's shape, the entries the block must carry, and the c1Arm copy byte-equal to
 * src/ui.jsx's.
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
const safe = (f) => { try { return f(); } catch (e) { return { threw: String(e && e.message || e) }; } };

/* A copy of a source with one exact replacement, loaded as a module of its own (the original is untouched). */
function mutant(rel, from, to) {
  const file = path.join(ROOT, rel), src = fs.readFileSync(file, "utf8");
  if (src.split(from).length !== 2) throw new Error("mutation anchor not found exactly once in " + rel + ": " + from.slice(0, 60));
  const m = new Module(file + ".mutant", null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src.replace(from, to), file); return m.exports;
}
const bites = (name, run) => { let r; try { r = run(); } catch (e) { r = false; } ok("mutation bites: " + name, r === false, r === false ? "the property goes red" : "the mutated source still passes"); };

/* ───────── the cases, built here ───────── */
const squad = E.classicSquad().squad.map((p) => P[p.id]);
const b0 = E.bestXI(squad, next);
const S = { xi: b0.xi, bench: b0.bench, benchGk: b0.benchGk, captain: b0.cap, vice: b0.vice, tc: false };
const Srev = Object.assign({}, S, { xi: S.xi.slice().reverse() });                  // the same choice, listed in another order
const Scap = Object.assign({}, S, { captain: S.vice, vice: S.captain });              // only the armband differs
// a dominated eleven: one starter replaced by a better-rated team-mate in the same position (so the same fixture)
let Sdom = null, swapOut = null, swapIn = null;
for (const p of S.xi) {
  if (!E.fx(p.t, next).length) continue;
  const inXi = new Set(S.xi.concat(S.bench, S.benchGk ? [S.benchGk] : []).map((x) => x.id));
  const q = MC.players.map((x) => P[x.id]).filter((x) => x && x.t === p.t && x.p === p.p && !inXi.has(x.id) && E.ep(x, next) > E.ep(p, next) + 1).sort((a, b) => E.ep(b, next) - E.ep(a, next))[0];
  if (q && p.id !== S.captain.id && p.id !== (S.vice && S.vice.id)) { Sdom = Object.assign({}, S, { xi: S.xi.map((x) => (x.id === p.id ? q : x)) }); swapOut = p; swapIn = q; break; }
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
const prop2b = (Cm) => { const A = Sdom || Scap, ab = decide(Cm, A, S, GW2, 0, N, 22), ba = decide(Cm, S, A, GW2, 0, N, 22); return ab.ok && ba.ok && Math.abs(ab.p + ba.p - 1) < 1e-12 && Math.abs(ab.p10 + ba.p90) < 1e-6; };
ok("2 swapping a and b gives exactly 1 - p and the mirrored range (armband swap, one week)", prop2(C));
ok("2 the same holds over two weeks for a starter swap", prop2b(C));
bites("the sides go to the engine in the order given, not sorted by key", () => prop2b(mutant("src/mc_certainty.js", "const uniq = Array.from(new Set(keys)).sort();", "const uniq = Array.from(new Set(keys));")));

/* ───────── 3 dominated options ───────── */
const prop3 = (Cm) => { const r = decide(Cm, S, Srev, GW1, 2, N, 31); return r.ok && r.p > 0.5 && r.mean > 0; };
ok("3 an option with sure points on top of an identical one is favoured (p " + safe(() => decide(C, S, Srev, GW1, 2, N, 31).p) + ")", prop3(C));
if (Sdom) {
  const r = decide(C, Sdom, S, GW1, 0, N, 32);
  ok("3 a better-rated team-mate in the same fixture is favoured (" + swapIn.n + " for " + swapOut.n + ": p " + r.p.toFixed(3) + ", mean " + r.mean.toFixed(2) + ")", r.ok && r.p > 0.5 && r.mean > 0);
} else ok("3 a better-rated team-mate exists in the saved eleven's clubs to build the dominated case", false);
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
if (Sdom) { const w = C.weights(Sdom, S); ok("8 a starter swap weighs the two players swapped and no one else", Object.keys(w).length === 2 && w[swapIn.id] === 1 && w[swapOut.id] === -1); }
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
  // the entries the block must carry, derived from the inputs (never a list typed in)
  const want = ["c-wc-nowfh", "c-wc-nowfh-season", "c-armband-" + PLAN.plan.weeks[0].gw, "c-moves-" + PLAN.plan.weeks[0].gw];
  (MC.draft.matches || []).filter((m) => !m.fin && m.gw >= next && m.gw <= E.CFG.draftEnd && (m.a === MC.draft.me || m.b === MC.draft.me)).forEach((m) => want.push("d-h2h-" + m.gw));
  (PRE.claims.now || []).forEach((l) => want.push("d-signnow-" + l.add + "-" + l.drop));
  ((PRE.claims.next && PRE.claims.next.claims) || []).forEach((l) => want.push("d-claim-" + l.add + "-" + l.drop));
  const missing = want.filter((id) => !R1.entries[id] || !R1.entries[id].ok);
  ok("contract: every decision the block holds has a computed entry (" + want.length + ": the wildcard now and its season, the armband, the moves, " + want.filter((x) => x.startsWith("d-h2h")).length + " head-to-heads, " + want.filter((x) => /^d-(claim|signnow)/.test(x)).length + " sheet lines)", missing.length === 0, missing.join(", "));
  const s = R1.entries["c-wc-nowfh-season"];
  ok("contract: the season entry says its later weeks are a normal approximation and runs to GW38", s && s.ok && s.basis.approx.includes("normal-rest") && s.basis.weeks[s.basis.weeks.length - 1] === PRE.season.to);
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
}

finish();
