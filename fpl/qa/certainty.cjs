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
 *   3  a dominated option is favoured: sure points on top; the league's widest-rated pair of team-mates in one slot of the
 *      saved eleven, bench in place (the original fixture, at its original strength); the better-rated of two team-mates
 *      player against player with no bench (3b); invariance: with no bench to stand in, the bench's effect is exactly 0
 *      and every census pair is the rated fit byte for byte (3i); and the census with the bench in place: the calibrated
 *      mean keeps the simulated mean's sign where the draws tell it from 0 (elsewhere a coin flip, E-281), the shift is (beta - 1) x (rated gap + bench effect), and no pair is called
 *      beyond a coin flip for the worse-rated player (3n)
 *   4  one more sure point strictly raises p
 *   5  the same seed gives byte-equal entries; another seed stays within 4 Monte Carlo SEs
 *   6  junk in (twenty kinds, every export and the stage) gives ok false or a neutral value: no throw, no NaN
 *   7  every chance is in [0, 1], p10 <= p50 <= p90, and a printed chance is a whole 1..99%
 *   8  the model-error SD is 0 if and only if no player's weight differs (common players cancel)
 *   9  Classic and Draft entries stay apart (N3): every entry is one game's, by its id
 *   10 the words change exactly at 0.60, 0.75, 0.90 and 0.97, and a printed figure never crosses its word
 *   11 the stage runs inside its 60 s budget; the clock never changes what it prints (a slow clock short of the hard limit
 *      gives the frozen clock's block, byte for byte); past the hard limit it fails whole, every decision saying "time",
 *      those drawn before the limit too
 *   12 the shift and the model error, as design section 3 writes them, on a case built here: the mean moves by
 *      (beta - 1) x c and the model variance is added once; with the bench's effect measured, (beta - 1) x (c + benchEffect)
 *   13 one engine call per week scores every option of a family on shared draws; a side fields all fifteen exactly in a
 *      bench boost week of a path its family draws (none, once the chip is played), and Bench Boost now is a family of
 *      its own, drawn last
 *   14 the draws point the way the expected points do (a against b, not b against a)
 *   15 the armband follows C1 unless the manager fixed the week himself, with a second view folded for the plan, with none,
 *      with data/pre.json as it stands and with a second view planted for the plan before the week was fixed
 *   16 a chance within sampling error of a line is drawn again at four times the draws, and says so if still close
 *   17 the edge shrink follows the decision's class (given: a head-to-head; searched: everything chosen by a search), a class
 *      the constants lack is refused, and the head-to-head names the raw figure published for the same match; each class's
 *      standard error h weeks ahead is its seLine at min(h, maxH) (the jackknife SE of the fitted line, not a straight line
 *      through those SEs), the same figure in the model variance, basis.shrink.se and the limit sentence
 *   18 December's first-place chances carry a calibrated twin (spread widened by k, the plan's level averaged over its
 *      stated judgment) that reduces to the drawn figure with no widening at face value and falls with a lower level; its
 *      range is the chance at the judgment's own 10th and 90th percentiles of level, and its note carries no literal record
 * Plus the contract: PRE.certainty's shape, the entries the block must carry (when their data exists), the flags,
 * the c1Arm copy byte-equal to src/ui.jsx's, the drift alarm (every refit constant within 1.5 of its own standard errors of the
 * anchor in force, the latest of a dated list whose history is kept and read back from git), and the record rules (every issued
 * origin's commit holds its own gameweek's block and is the last before its deadline; the issued origins cover every deadline from
 * the first engine block to the last finished gameweek; the rebuilt origins are labelled so and precede the first issued; the
 * adopted fit is the one the rule picks; LIMITS[0] states the counts and window the file holds), each with a mutation.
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
// team-mate pairs, from the whole league: two players of one club and one position (so the same fixture), rated more than a
// point apart, neither in the saved fifteen, each put in the same starter's slot (not the captain's or vice's). The widest of
// each kind is kept: any two (the swap and weight cases below), both rated inside the calibration pool (K.poolMin and over,
// the players the record was fitted on), and the better one inside it with the other outside (every such pair is kept too)
let Sdom = null, Slo = null, swapOut = null, swapIn = null;
const PAIRS = { any: null, pool: null, out: null, outAll: [], poolAll: [], anyAll: [] };
const slotFor = (pos) => S.xi.find((x) => x.p === pos && x.id !== S.captain.id && x.id !== (S.vice && S.vice.id));
const seat = (Sx, pair, who) => { const slot = slotFor(pair.hi.p); return Object.assign({}, Sx, { xi: Sx.xi.map((x) => (x.id === slot.id ? who : x)) }); };
{
  const in15 = new Set(S.xi.concat(S.bench, S.benchGk ? [S.benchGk] : []).map((x) => x.id)), groups = {};
  MC.players.forEach((x) => { const p = P[x.id]; if (!p || in15.has(p.id) || !E.fx(p.t, next).length) return; (groups[p.t + "|" + p.p] = groups[p.t + "|" + p.p] || []).push(p); });
  const ep = (p) => E.ep(p, next), pair = (hi, lo) => ({ hi, lo, gap: ep(hi) - ep(lo) }), wider = (a, b) => (!a || b.gap > a.gap ? b : a);
  Object.keys(groups).sort().forEach((k) => {
    const g = groups[k].slice().sort((a, b) => ep(b) - ep(a) || a.id - b.id); if (g.length < 2 || !slotFor(g[0].p)) return;
    const a = pair(g[0], g[g.length - 1]); if (a.gap > 1) { PAIRS.any = wider(PAIRS.any, a); PAIRS.anyAll.push(a); }
    if (!(ep(g[0]) >= K.poolMin)) return;
    const inside = g.filter((p) => ep(p) >= K.poolMin), outside = g.filter((p) => ep(p) < K.poolMin);
    if (inside.length >= 2) { const b = pair(g[0], inside[inside.length - 1]); if (b.gap > 1) { PAIRS.pool = wider(PAIRS.pool, b); PAIRS.poolAll.push(b); } }
    if (outside.length) { const c = pair(g[0], outside[outside.length - 1]); if (c.gap > 1) { PAIRS.out = wider(PAIRS.out, c); PAIRS.outAll.push(c); } }
  });
  if (PAIRS.any) { swapIn = PAIRS.any.hi; swapOut = PAIRS.any.lo; Sdom = seat(S, PAIRS.any, swapIn); Slo = seat(S, PAIRS.any, swapOut); }
}

/* One decision: one engine call per week, draws summed, model error added once. decide() hands the model error the rated
   edge alone (no benchEffect: the unit checks below keep the meaning they had); decideB() is the decision as the stage
   makes it since E-244: the same engine call scores both sides benchless too (simFamily's bench0), and each week carries
   the bench's own effect (benchEffectOf). decideB returns { r, be, c, weeks } (be and c summed over the weeks); each week
   also carries simMean, the week's simulated mean of a - b, which the model error never reads (the rejected design's copy
   below does). */
const mbarAt = (g) => { let s = 0, c = 0; Object.keys(P).forEach((id) => { const e = E.ep(P[id], g); if (e >= K.poolMin) { s += e; c++; } }); return s / c; };
function decideB(Cm, A, B, gws, sure, n, seed, bench) {
  const D = new Float64Array(n), weeks = []; let epDiff = 0, beT = 0, cT = 0;
  for (const g of gws) {
    const r = bench ? Cm.simFamily(E, g, [A, B], n, Cm.seedFor(g, seed), { bench0: true }) : Cm.simFamily(E, g, [A, B], n, Cm.seedFor(g, seed)); if (!r.ok) return { r };
    let sm = 0; for (let i = 0; i < n; i++) { const d = r.scores[0][i] - r.scores[1][i]; D[i] += d; sm += d; }
    const w = Cm.weights(A, B), ep = {}, nf = {}, team = {}, mbar = mbarAt(g);
    Object.keys(w).forEach((id) => { ep[id] = E.ep(P[id], g); nf[id] = E.fx(P[id].t, g).length; team[id] = P[id].t; epDiff += w[id] * ep[id]; if (nf[id] > 0) cT += w[id] * (ep[id] - mbar * nf[id]); });
    const wk = { h: g - next, w, ep, nf, team, mbar };
    if (bench) { if (!Array.isArray(r.scores0)) return { r: { ok: false, why: "no benchless draws" } }; const be = Cm.benchEffectOf(r.scores[0], r.scores[1], r.scores0[0], r.scores0[1]); if (be !== 0) { wk.benchEffect = be; beT += be; } wk.simMean = sm / n; }
    weeks.push(wk);
  }
  return { r: Cm.compare({ D, sure: sure || 0, weeks, cal: K, epDiff }), be: beT, c: cT, weeks };
}
function decide(Cm, A, B, gws, sure, n, seed) { return decideB(Cm, A, B, gws, sure, n, seed, false).r; }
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
/* The team-mate half (E-244, 11 Dec 2026). The league's widest-rated pair of team-mates, seated in one slot of the saved
   eleven, bench and all, the better man is favoured: p above 0.5 and a positive mean. That is the check as it stood before
   the morning of 11 Dec (cecce58), at its original strength and on its original fixture. It failed by a hair (p 0.499) on
   a real defect: the worse man is rated as not playing, the bench brings a substitute on for him, and the edge shrink was
   charged on the whole rated gap. The edge is now the rated gap plus the bench's own effect, measured in the draws
   (mc_certainty.modelError, E-244), and decideB below is the decision as the stage makes it.
     3b  player against player with no bench to stand in, as the record measured it (one-man sides): the better-rated
         team-mate is favoured, on the widest pair rated inside the calibration pool and on the widest with the other man
         outside it. Kept as it was.
     3i  invariance: on every census pair (the widest of each club and position, of every kind) seated with no bench, the
         bench's effect is exactly 0 and the decision is byte for byte the rated fit (the same weeks with no benchEffect):
         where nothing stands in, the shrink is the record's fit as made.
     3n  the census with the bench in place (every pair of a club and position whose better man is rated inside the pool and
         the other outside it): the calibrated mean has the sign of the simulated mean where the draws tell that from 0, and
         elsewhere the call is a coin flip (E-281); it is no further from zero
         wherever the edge the slope is charged on (rated gap plus bench effect) has the simulated mean's sign, the shift is
         exactly (beta - 1) x that edge, and no pair is called beyond a coin flip for the worse-rated player. */
const S0 = Object.assign({}, S, { bench: [], benchGk: null });                       // the same eleven with no bench to stand in
const duelB = (Cm, Sx, pr, bench) => decideB(Cm, seat(Sx, pr, pr.hi), seat(Sx, pr, pr.lo), GW1, 0, N, 32, bench);
const duel = (Cm, Sx, pr) => duelB(Cm, Sx, pr, true).r;
const favoured = (r) => !!r && r.ok === true && r.p > 0.5 && r.mean > 0;
const sayPair = (pr) => pr.hi.n + " " + E.ep(pr.hi, next).toFixed(2) + " against " + pr.lo.n + " " + E.ep(pr.lo, next).toFixed(2);
const sayDuel = (r) => (r && r.ok ? "p " + r.p.toFixed(3) + ", raw " + r.pRaw.toFixed(3) + ", mean " + r.mean.toFixed(2) + ", simulated " + r.meanSim.toFixed(2) : "not computed");
const swapDraws = () => mutant("src/mc_certainty.js", "scores: keys.map((k) => S[uniq.indexOf(k)])", "scores: keys.map((k) => S[uniq.length - 1 - uniq.indexOf(k)])");
const overShrink = () => mutant("src/mc_certainty.js", "shift += (beta - 1) * c;", "shift += (beta - 2) * c;");
// the copies the bench rules must catch: today's code (the bench's effect ignored), the benchless copies drawn on another
// seed, the same seed in a second engine call (the engine deals numbers to the players it is handed, so a call without the
// bench players is other draws), and the rejected design (the slope charged on the simulated mean, not the rated edge)
const ANCHOR_BE = "if (be !== 0) { c += be; bench += be; }";
const ANCHOR_SIM = "const S = E.simulate(gw, bySide, N, fin(seed) ? seed : seedFor(gw));";
const ignoresBench = () => mutant("src/mc_certainty.js", ANCHOR_BE, "if (false) { c += be; bench += be; }");
const otherSeed = () => mutant("src/mc_certainty.js", ANCHOR_SIM, "const S0_ = fin(seed) ? seed : seedFor(gw), S = b0 ? E.simulate(gw, sided, N, S0_).concat(E.simulate(gw, sided.map(benchless), N, (S0_ + 1) >>> 0)) : E.simulate(gw, bySide, N, S0_);");
const secondCall = () => mutant("src/mc_certainty.js", ANCHOR_SIM, "const S0_ = fin(seed) ? seed : seedFor(gw), S = b0 ? E.simulate(gw, sided, N, S0_).concat(E.simulate(gw, sided.map(benchless), N, S0_)) : E.simulate(gw, bySide, N, S0_);");
const copiesFirst = () => mutant("src/mc_certainty.js", "const bySide = b0 ? sided.concat(sided.map(benchless)) : sided;", "const bySide = b0 ? sided.map(benchless).concat(sided) : sided;");
const onSimMean = () => Object.assign({}, C, { compare: (spec) => C.compare(Object.assign({}, spec, { weeks: (spec.weeks || []).map((wk) => {
  let c = 0, wnf = 0; Object.keys(wk.w).forEach((id) => { const nf = wk.nf[id]; if (nf > 0) { c += wk.w[id] * (wk.ep[id] - wk.mbar * nf); wnf += wk.w[id] * nf; } });
  return Object.assign({}, wk, { benchEffect: (wk.simMean - wk.mbar * wnf) - c }); }) })) });
const prop3 = (Cm) => { const r = decide(Cm, S, Srev, GW1, 2, N, 31); return r.ok && r.p > 0.5 && r.mean > 0; };
ok("3 an option with sure points on top of an identical one is favoured (p " + safe(() => decide(C, S, Srev, GW1, 2, N, 31).p) + ")", prop3(C));
bites("sure points counted against the option that holds them", () => prop3(mutant("src/mc_certainty.js", "let Dw = D, off = ME.shift + sure,", "let Dw = D, off = ME.shift - sure,")));
// 3, the original fixture and strength (cecce58): the widest pair of all, seated in the saved eleven with its bench
const prop3t = (Cm) => { const x = decideB(Cm, Sdom, Slo, GW1, 0, N, 32, true); return favoured(x.r); };
if (Sdom) {
  const x = decideB(C, Sdom, Slo, GW1, 0, N, 32, true), r = x.r;
  ok("3 a better-rated team-mate in the same fixture is favoured (" + swapIn.n + " against " + swapOut.n + " in one slot, the bench in place: p " + (r.ok ? r.p.toFixed(3) : "?") + ", mean " + (r.ok ? r.mean.toFixed(2) : "?") + ")", prop3t(C),
    r.ok ? "rated gap c " + x.c.toFixed(2) + ", the bench's effect " + x.be.toFixed(2) + ", the edge charged " + (x.c + x.be).toFixed(2) + ", simulated " + r.meanSim.toFixed(2) : "");
  // the code before E-244 failed this check on the 11 Dec block (p 0.499) and passed it on the 5 Dec one (p 0.528): whether it
  // can tell the two apart depends on the block (E-242's rule: say which). Where it cannot, the census (3n) carries the bite.
  { const old = safe(() => decideB(ignoresBench(), Sdom, Slo, GW1, 0, N, 32, true).r);
    if (old && old.ok === true && favoured(old)) console.log("SKIP mutation 3 the bench's effect ignored: on this block the code before E-244 also favours " + swapIn.n + " here (p " + old.p.toFixed(3) + ", mean " + old.mean.toFixed(2) + "), so this fixture cannot tell the two apart; the census rule 3n asserts the same mutation below");
    else bites("3 the bench's effect ignored (the code before E-244)", () => prop3t(ignoresBench())); }
  bites("3 each option handed the other's draws", () => prop3t(swapDraws()));
  bites("3 the whole rated edge taken off on top of the shrink", () => prop3t(overShrink()));
} else ok("3 some club in the league has two players in one position, outside the saved fifteen, rated more than a point apart", false);
const prop3b = (Cm, pr) => favoured(duelB(Cm, S0, pr, true).r);
if (!PAIRS.pool && !PAIRS.out) ok("3b some club in the league has two players in one position, outside the saved fifteen, rated more than a point apart, the better one inside the calibration pool", false);
[["pool", "both rated inside the calibration pool, " + K.poolMin + " and over"], ["out", "the other man rated outside the pool"]].forEach(([k, what]) => {
  const pr = PAIRS[k];
  if (!pr) { if (PAIRS.pool || PAIRS.out) console.log("SKIP 3b (" + what + "): no club has such a pair outside the saved fifteen with a fixture in GW" + next + ", so there is nothing to seat; the other pair's rule runs"); return; }
  ok("3b player against player with no bench to stand in, the better-rated team-mate is favoured: " + what + " (" + sayPair(pr) + ": " + sayDuel(duel(C, S0, pr)) + ")", prop3b(C, pr));
  bites("3b (" + what + ") each option handed the other's draws", () => prop3b(swapDraws(), pr));
  bites("3b (" + what + ") the whole rated edge taken off on top of the shrink", () => prop3b(overShrink(), pr));
});
// 3s: the benchless pass is the same draws. A family of one side with a bench and one with nothing behind its eleven (no
// bench, no vice): the second side's benchless copy is itself, so its benchless scores are its own scores draw for draw; and
// the sides' own scores are byte for byte the call without the copies. On every census pair, both orders.
const S00 = Object.assign({}, S, { bench: [], benchGk: null, vice: null });
const sameDraws = (Cm) => PAIRS.outAll.concat(PAIRS.poolAll).every((pr) => [[seat(S, pr, pr.hi), seat(S00, pr, pr.lo)], [seat(S00, pr, pr.hi), seat(S, pr, pr.lo)]].every((two) => {
  const f = Cm.simFamily(E, next, two, 1000, Cm.seedFor(next, 33), { bench0: true }), g = Cm.simFamily(E, next, two, 1000, Cm.seedFor(next, 33)), j = two[0].bench.length ? 1 : 0;
  if (!f.ok || !g.ok || !Array.isArray(f.scores0)) return false;
  const eq = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  return eq(f.scores0[j], f.scores[j]) && eq(f.scores[0], g.scores[0]) && eq(f.scores[1], g.scores[1]); }));
ok("3s the benchless pass is drawn on the same draws: a side with nothing behind its eleven scores the same in both passes, draw for draw, and the copies change nothing the sides score (" + (PAIRS.outAll.length + PAIRS.poolAll.length) + " census pairs, both orders)", sameDraws(C));
bites("3s the benchless copies drawn on another seed", () => sameDraws(otherSeed()));
bites("3s the benchless copies drawn in a second engine call on the same seed (the engine deals numbers to the players it is handed)", () => sameDraws(secondCall()));
bites("3s the benchless copies dealt before the sides", () => sameDraws(copiesFirst()));
// 3i: every census pair of every kind, seated benchless; the rated fit is the same decision with the bench's effect left out
const CENSUS_ALL = (() => { const seen = new Set(), out = []; [PAIRS.any, PAIRS.pool].concat(PAIRS.poolAll, PAIRS.outAll, PAIRS.anyAll).forEach((q) => { if (!q) return; const k = q.hi.id + "-" + q.lo.id; if (!seen.has(k)) { seen.add(k); out.push(q); } }); return out; })();
const prop3i = (Cm) => CENSUS_ALL.length > 0 && CENSUS_ALL.every((pr) => { const x = duelB(Cm, S0, pr, true), y = duelB(C, S0, pr, false);
  return x.r.ok === true && x.be === 0 && x.weeks.every((wk) => !("benchEffect" in wk)) && JSON.stringify(x.r) === JSON.stringify(y.r); });
ok("3i invariance: on every census pair seated with no bench (" + CENSUS_ALL.length + " pairs), the bench's effect is exactly 0 and the decision is byte for byte the rated fit", prop3i(C));
bites("3i the benchless copies drawn on another seed", () => prop3i(otherSeed()));
// (a second engine call on the same seed is the same draws when the sides have no bench, so 3i cannot see it; 3s does)
bites("3i the slope charged on the simulated mean (the rejected design)", () => prop3i(onSimMean()));
// 3n: the census with the bench in place
const censusRows = (Cm) => PAIRS.outAll.map((q) => { const x = duelB(Cm, S, q, true); return { q, x, r: x.r }; });
const beta0h = Math.max(K.betaFloor, K.beta0 + K.betaSlope * 0);
// E-281: a simulated mean within 3 of its own standard errors of 0 has no readable sign (another seed gives the other), so there the
// rule asks for a coin flip in both directions; everywhere else the calibrated mean must keep the sign.
const signWhy = (r, n, half) => { const se = r.sdSim / Math.sqrt(n);
  if (!(se > 0)) return "no simulation error to read the sign against";
  if (Math.abs(r.meanSim) > 3 * se) return Math.sign(r.mean) !== Math.sign(r.meanSim) ? "sign " + r.mean.toFixed(3) + " against simulated " + r.meanSim.toFixed(3) + " (error " + se.toFixed(3) + ")" : "";
  return r.p > 1 - half && r.p < half ? "" : "p " + r.p.toFixed(3) + " is a call, on a simulated mean of " + r.meanSim.toFixed(3) + " that is not told apart from 0 (error " + se.toFixed(3) + ")"; };
const readable = (r, n) => Math.abs(r.meanSim) > 3 * r.sdSim / Math.sqrt(n);
{ const h = C.SCALE[0], t = (meanSim, mean, p) => signWhy({ meanSim, mean, p, sdSim: 2.9 }, 4000, h) === "";
  ok("3n the sign rule on made-up pairs: a readable mean that changes sign is refused, one that keeps it passes, an unreadable one passes as a coin flip and is refused as a call for either side",
    !t(0.5, -0.1, 0.49) && !t(-0.5, 0.1, 0.51) && t(0.5, 0.1, 0.51) && t(-0.049, 0.024, 0.504) && !t(-0.049, 0.024, 0.65) && !t(-0.049, 0.024, 0.35), ""); }
// the bench's effect itself, worked out here from four plain means on made-up scores whose answer is not a whole number: the census
// takes the effect from the code under test, so a wrong one would agree with itself there (E-281, the reviewer's finding)
const mean3n = (v) => v.reduce((t, x) => t + x, 0) / v.length;
const prop3n0 = (Cm) => [[7, 5, 3], [11, 4, 9], [5, 13, 2]].every(([a, b, k]) => { const n = 1000, mk = (m, q) => Array.from({ length: n }, (_, i) => 40 + (i * q) % m);
  const A0 = mk(a, k), B0 = mk(b, k + 1), A = A0.map((v, i) => v + (i % 3 === 0 ? 1 : 0)), B = B0.map((v, i) => v + (i % 7 === 0 ? 4 : 0));
  const want = (mean3n(A) - mean3n(B)) - (mean3n(A0) - mean3n(B0)); return want !== Math.trunc(want) && Math.abs(Cm.benchEffectOf(A, B, A0, B0) - want) < 1e-9 && Math.abs(Cm.benchEffectOf(B, A, B0, A0) + want) < 1e-9; });
ok("3n the bench's effect is the difference with the bench less the difference without it, fractions kept, and turns sign with the sides", prop3n0(C));
bites("3n the bench's effect cut to whole points", () => prop3n0(mutant("src/mc_certainty.js", "const m = s / n; return fin(m) && m !== 0 ? m : 0;", "const m = Math.trunc(s / n); return fin(m) && m !== 0 ? m : 0;")));
bites("3n the bench's effect read from the first option alone", () => prop3n0(mutant("src/mc_certainty.js", "s += (SA[i] - SB[i]) - (SA0[i] - SB0[i]);", "s += SA[i] - SA0[i];")));
const census3n = (Cm) => { const rows = censusRows(Cm), bad = [];
  rows.forEach(({ q, x, r }) => {
    const edge = x.c + x.be, why = [];
    if (r.ok !== true) why.push("not computed");
    else {
      const sw = signWhy(r, N, Cm.SCALE[0]); if (sw) why.push(sw);
      if (Math.sign(edge) === Math.sign(r.meanSim) && Math.abs(r.mean) > Math.abs(r.meanSim)) why.push("further from zero (" + r.mean.toFixed(3) + " against " + r.meanSim.toFixed(3) + ")");
      if (!(Math.abs((r.mean - r.meanSim) - (beta0h - 1) * edge) < 1e-9)) why.push("shift " + (r.mean - r.meanSim).toFixed(4) + " not (beta - 1) x " + edge.toFixed(4));
      if (!(r.p > 1 - Cm.SCALE[0])) why.push("p " + r.p.toFixed(3) + ", beyond a coin flip for " + q.lo.n);
    }
    if (why.length) bad.push(sayPair(q) + ": " + why.join(", "));
  });
  const read = rows.filter((y) => y.r.ok === true && readable(y.r, N)).length;
  return { rows, bad, read, ok: rows.length > 0 && bad.length === 0 && read * 2 > rows.length }; };
if (PAIRS.outAll.length) {
  const z = census3n(C), fav = z.rows.filter((y) => y.r.ok && y.r.pRaw > 0.5 && y.r.meanSim > 0), turned = fav.filter((y) => y.r.p < 0.5);
  const away = z.rows.filter((y) => y.r.ok && Math.abs(y.r.mean) > Math.abs(y.r.meanSim));
  const lowest = z.rows.filter((y) => y.r.ok).sort((a, b) => a.r.p - b.r.p)[0];
  ok("3n the census with the bench in place (" + z.rows.length + " pairs, " + z.read + " of them with a simulated mean the draws tell apart from 0): there the calibrated mean has its sign, elsewhere the call is a coin flip; no further from zero wherever the edge charged has that sign, the shift exactly (beta - 1) x the edge, and no pair beyond a coin flip for the worse-rated player", z.ok,
    (z.bad.slice(0, 4).join("; ") || "where the draws favour the better-rated player (" + fav.length + "), the calibrated call points to the other on " + turned.length +
      "; lowest p " + (lowest ? lowest.r.p.toFixed(3) + " (" + sayPair(lowest.q) + ")" : "?") + "; " + away.length + " pair" + (away.length === 1 ? "" : "s") + " moved away from zero, each where the edge charged has the other sign from a simulated mean near 0" +
      (away.length ? " (" + away.map((y) => y.q.hi.n + " " + y.r.meanSim.toFixed(3) + " to " + y.r.mean.toFixed(3) + ", edge " + (y.x.c + y.x.be).toFixed(3)).join("; ") + ")" : "")));
  bites("3n the bench's effect ignored (the code before E-244)", () => census3n(ignoresBench()).ok);
  bites("3n each option handed the other's draws", () => census3n(swapDraws()).ok);
} else console.log("SKIP 3n: no club has a starter rated inside the pool with a team-mate rated outside it (outside the saved fifteen, with a fixture in GW" + next + "); rule 3i runs on the pairs there are");

/* ───────── 4 one more sure point ───────── */
const prop4 = (Cm) => { const a = decide(Cm, Scap, S, GW1, 0, N, 41), b = decide(Cm, Scap, S, GW1, 1, N, 41); return a.ok && b.ok && b.p > a.p && b.mean > a.mean; };
ok("4 one more sure point strictly raises p (" + safe(() => decide(C, Scap, S, GW1, 0, N, 41).p.toFixed(4) + " to " + decide(C, Scap, S, GW1, 1, N, 41).p.toFixed(4)) + ")", prop4(C));
bites("sure points left out of the mixture", () => prop4(mutant("src/mc_certainty.js", "let Dw = D, off = ME.shift + sure,", "let Dw = D, off = ME.shift + 0,")));

/* ───────── the stage: run once, reused below ───────── */
const t0 = Date.now(), R1 = CERT.build({ root: ROOT }), wall = Date.now() - t0;
const R2 = CERT.build({ root: ROOT }), R3 = CERT.build({ root: ROOT, seed: 777 });
const strip = (R) => JSON.stringify(Object.assign({}, R, { at: null, ms: null }));

/* ───────── 5 determinism ───────── */
{ const timed = (R) => Object.values(R.entries).some((e) => e.ok === false && e.why === "time");
  ok("5 the same seed gives byte-equal output apart from at and ms (" + Object.keys(R1.entries).length + " entries)", strip(R1) === strip(R2),
    strip(R1) === strip(R2) ? "" : timed(R1) || timed(R2) ? "a build ran past the stage's 45 s hard limit and failed whole (" + R1.ms + " ms and " + R2.ms + " ms): the machine was busy; run the suite again alone before believing this" : "neither build ran out of time: the output itself differs"); }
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
bites("the hard limit taken out", () => prop11(mutant("pipeline/certainty.cjs", "if (!timedOut && now() - t0 > STOP_AT) timedOut = true;", "if (false) timedOut = true;")));
/* The clock never changes what the stage prints (11 Dec 2026). Check 5 failed once on a busy machine and passed alone: until
   then the decisions left after 30 s drew half the draws and said so, and those after 45 s stopped one by one, so two builds
   of the same data could differ. The rule, on clocks built here (each reads 0 for its first k calls, then a set time):
     b  a clock that reads 31 s or 44 s from any point on, short of the hard limit, gives the frozen clock's block byte for byte
     c  a clock that passes the hard limit part-way gives no part of a block: the same decisions, every one ok false with
        why "time" and no figure, those drawn before the limit too */
const clockAfter = (k, t) => { let c = 0; return () => (++c <= k ? 0 : t); };
const prop11b = (Cx) => { const base = strip(Cx.build({ root: ROOT, n: 1000, now: () => 0 }));
  return [31000, 44000].every((t) => [1, 2, 3, 6].every((k) => strip(Cx.build({ root: ROOT, n: 1000, now: clockAfter(k, t) })) === base)); };
const prop11c = (Cx) => { const ids = Object.keys(Cx.build({ root: ROOT, n: 1000, now: () => 0 }).entries).sort().join();
  return [2, 3, 6].every((k) => { const R = Cx.build({ root: ROOT, n: 1000, now: clockAfter(k, 50000) }), v = Object.keys(R.entries).map((id) => R.entries[id]);
    return Object.keys(R.entries).sort().join() === ids && v.every((e) => e.ok === false && e.why === "time" && e.p === null && e.mean === null && e.basis.n === 0); }); };
ok("11 the clock never changes what the stage prints: a clock reading 31 s or 44 s from its 2nd, 3rd, 4th or 7th call on gives the frozen clock's block, byte for byte", prop11b(CERT));
bites("fewer draws once the clock passes 30 s (the old soft limit put back)", () => prop11b(mutant("pipeline/certainty.cjs", "return { stop: timedOut, n: nBase }; };", "return { stop: timedOut, n: now() - t0 > 30000 ? Math.floor(nBase / 2) : nBase }; };")));
ok("11 a clock that passes the hard limit part-way leaves no part of a block: the same decisions, every one ok false with why \"time\" and no figure, those drawn before the limit too", prop11c(CERT));
bites("the decisions drawn before the hard limit still printed beside the ones that ran out of time", () => prop11c(mutant("pipeline/certainty.cjs", "if (timedOut) Object.keys(E_).forEach(", "if (false) Object.keys(E_).forEach(")));
/*   d  the same at the stage's own draw count (10,000, as precompute builds it): a slow clock gives either the frozen
        clock's block byte for byte or a block that failed whole, nothing between. At 1,000 draws (b above) the old soft
        limit, Math.min(5,000, n) past 30 s, drew exactly as many as before, so the old code itself could not be told
        apart there; at the stage's own count it halves the later decisions, and that, as it was written, is the mutation. */
const prop11d = (Cx) => { const base = strip(Cx.build({ root: ROOT, now: () => 0 }));
  return [[3, 31000], [3, 50000]].every(([k, t]) => { const R = Cx.build({ root: ROOT, now: clockAfter(k, t) }), v = Object.keys(R.entries).map((id) => R.entries[id]);
    return strip(R) === base || (v.length > 0 && v.every((e) => e.ok === false && e.why === "time" && e.p === null)); }); };
ok("11 at the stage's own draw count a slow clock gives the frozen clock's block byte for byte or a block that failed whole, never part of one (31 s and 50 s from the 4th call on)", prop11d(CERT));
bites("the old soft limit as it was written put back (Math.min(5000, n) draws once the clock passes 30 s)", () => prop11d(mutant("pipeline/certainty.cjs", "return { stop: timedOut, n: nBase }; };", "return { stop: timedOut, n: now() - t0 > 30000 ? Math.min(5000, nBase) : nBase }; };")));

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
// 12b (E-244): the same case as the stage draws it, the bench's own effect measured. When the captain does not play the vice
// takes the armband, so the effect is not 0 here; the slope and its SE are charged on c + benchEffect, and nothing else moves
const prop12b = (Cm) => { const x = decideB(Cm, Scap, S, GW1, 0, N, 121, true), r = x.r, a = armExpect(), h = 0, beta = Math.max(K.betaFloor, K.beta0 + K.betaSlope * h), se = K.seBeta0 + K.seBetaSlope * h;
  const cc = a.shift / (beta - 1), edge = cc + x.be, V = a.V - (se * cc) * (se * cc) + (se * edge) * (se * edge);
  return r.ok === true && x.be !== 0 && Math.abs((r.mean - r.meanSim) - (beta - 1) * edge) < 1e-9 && Math.abs(r.sdModel * r.sdModel - V) < 1e-9 * Math.max(1, V); };
{ const x = decideB(C, Scap, S, GW1, 0, N, 121, true);
  ok("12b with the bench's effect measured (" + (x.be || 0).toFixed(3) + ": the vice takes the armband when the captain does not play), the mean moves by (beta - 1) x (c + benchEffect) and the SE term is charged on the same edge", prop12b(C)); }
bites("12b the bench's effect ignored (the code before E-244)", () => prop12b(ignoresBench()));
bites("12b the bench's effect in the shift but not in the SE term", () => prop12b(mutant("src/mc_certainty.js", "shift += (beta - 1) * c; sbe += se * c;", "shift += (beta - 1) * c; sbe += se * (c - be);")));

/* ───────── 13 shared draws and the bench boost, seen at the engine ───────── */
const clone = (x) => JSON.parse(JSON.stringify(x));
/* E-244: every call scores its family's sides and then each side's benchless copy (the same eleven in the same order, the same
   captain and triple captain, no bench, no second keeper, no vice) on the same draws. The spy counts the sides as the options
   and says whether the copies are there, exactly. */
const idsOf = (l) => JSON.stringify((Array.isArray(l) ? l : []).map((x) => (isObj(x) ? x.id : x)));
const isCopies = (s) => { if (!Array.isArray(s) || s.length < 2 || s.length % 2) return false; const h = s.length / 2;
  return s.slice(h).every((x, j) => { const o = s[j]; return isObj(x) && isObj(o) && idsOf(x.xi) === idsOf(o.xi) && Array.isArray(x.bench) && x.bench.length === 0 && x.benchGk === null && x.vice === null &&
    (x.captain ? x.captain.id : null) === (o.captain ? o.captain.id : null) && (x.tc === true) === (o.tc === true); }); };
const spyBuild = (Cx, Cm, inputs) => {
  const calls = [];
  const R = Cx.build({ root: ROOT, n: 1000, C: Cm, inputs, MCE: { create: (d) => { const E0 = MCE.create(d);
    return Object.assign({}, E0, { simulate: (g, s, n, seed) => { const h = isCopies(s), o = h ? s.slice(0, s.length / 2) : s;
      calls.push({ g, k: o.length, n, xi: o.map((x) => x.xi.length), bench: o.map((x) => (x.bench || []).length), copies: h }); return E0.simulate(g, s, n, seed); } }); } } });
  return { R, calls };
};
const bbWeeksOf = (paths) => { const b = new Set(); paths.filter((q) => q && Array.isArray(q.weeks)).forEach((q) => q.weeks.forEach((w) => { if (w.chip === "bboost") b.add(w.gw); })); return [...b]; };
const everyPath = (PL) => [PL.plan].concat(Object.keys(PL.timing || {}).map((k) => PL.timing[k]));
/* The Bench Boost state, kept under test once the chip is played (E-237's rule: a rule that depends on a chip in hand is
   restated for the state after it; E-193: the state before it stays covered). While the block's own plan plays the Bench
   Boost and carries timing.bbNow, the block is the case. Once it does not (the manager played the chip in GW14, so no path
   of the 11 Dec plan holds one), the case is planted here on the block's own plan: the Bench Boost on its first later week
   with no chip, and a Bench Boost now path beside it, which is one of the plan's own timing paths that plays no chip in
   the first week (the saved fifteen held, as a real Bench Boost now would hold it) with the chip put there, or failing
   that the plan itself with the chip on its first week instead of whatever it plays. One player of the planted path's
   first-week bench then gives way to a fit player no path of the wildcard family fields that week (the best-rated of his
   position with a fixture, no flag, his club not already three strong in the fifteen): a real Bench Boost now path may
   field players the family does not, and without one a mutation that draws the path inside the family has no draw to
   move (11 Dec 2026: the path was a copy of a family path, so that mutation could never be asserted on it). The planted
   path's total is set so that the two paths' gap is their own as solved, plus the bench the path boosts (as planted) and
   less the bench the plan boosts; the plan's total is left as solved, so its season twin still matches. */
const BB = (() => {
  const T = PLAN.timing || {}, own = bbWeeksOf([PLAN.plan]);
  if (T.bbNow && Array.isArray(T.bbNow.weeks) && own.length) return { PL: PLAN, planted: false, why: "the block's own plan plays the Bench Boost in GW" + own.join(", GW") + " and carries timing.bbNow" };
  const PL = clone(PLAN), gws = PL.plan.weeks.map((w) => w.gw).join(); PL.timing = PL.timing || {}; delete PL.timing.bbNow;
  const benchEp = (w) => (w.bench || []).concat(w.gk2 ? [w.gk2] : []).reduce((s, i) => s + (P[i] ? E.ep(P[i], w.gw) : 0), 0);
  const strip = (weeks) => { let off = 0; weeks.forEach((w) => { if (w.chip === "bboost") { off += benchEp(w); w.chip = null; } }); return off; };   // a bench boost already there comes off, with its bench's worth
  const key = ["latest", "never", "later", "now", "nowFh"].find((q) => T[q] && Array.isArray(T[q].weeks) && T[q].weeks.map((w) => w.gw).join() === gws && !T[q].weeks[0].chip && typeof T[q].total === "number");
  if (!key && PL.plan.weeks[0].chip === "3xc") PL.plan.weeks[0].chip = null;       // the fallback copies the plan: a triple captain is the one chip a fifteen does not carry
  const offPlan = strip(PL.plan.weeks), k = PL.plan.weeks.findIndex((w, i) => i > 0 && !w.chip);
  if (k < 0) return { PL: null, planted: false, why: "the plan has no later week without a chip to plant the Bench Boost on" };
  const src = key ? clone(T[key]) : { weeks: clone(PL.plan.weeks), total: PL.plan.total - offPlan }, offSrc = key ? strip(src.weeks) : 0;
  src.weeks[0].chip = "bboost"; PL.plan.weeks[k].chip = "bboost";
  const w0 = src.weeks[0], fifteen = (w) => w.xi.concat(w.bench || [], w.gk2 ? [w.gk2] : []), fam = new Set(); let brought = null;
  [PL.plan].concat(["nowFh", "now", "latest", "never"].map((q) => PL.timing[q])).filter((q) => q && Array.isArray(q.weeks)).forEach((q) => { const x = q.weeks.find((y) => y.gw === w0.gw); if (x) fifteen(x).forEach((i) => fam.add(i)); });
  for (let j = (w0.bench || []).length - 1; j >= 0 && !brought; j--) {
    const out = P[w0.bench[j]]; if (!out) continue;
    const mine = fifteen(w0), clubs = {}; mine.forEach((i) => { if (i !== out.id && P[i]) clubs[P[i].t] = (clubs[P[i].t] || 0) + 1; });
    const inn = MC.players.map((q) => P[q.id]).filter((x) => x && x.p === out.p && x.st === "a" && !(typeof x.cop === "number" && x.cop < 100) && E.fx(x.t, w0.gw).length && !fam.has(x.id) && mine.indexOf(x.id) < 0 && (clubs[x.t] || 0) < 3)
      .sort((a, b) => E.ep(b, w0.gw) - E.ep(a, w0.gw) || a.id - b.id)[0];
    if (inn) { w0.bench[j] = inn.id; brought = { inn: inn.n, out: out.n }; }
  }
  PL.timing.bbNow = { weeks: src.weeks, total: PL.plan.total + (src.total - offSrc + benchEp(src.weeks[0])) - (PL.plan.total - offPlan + benchEp(PL.plan.weeks[k])) };
  return { PL, planted: true, brought, why: "the Bench Boost planted on the plan's GW" + PL.plan.weeks[k].gw + " and a Bench Boost now path planted beside it (" + (key ? "timing." + key : "the plan itself") + " with the chip on GW" + src.weeks[0].gw +
    (brought ? ", " + brought.inn + " on its bench for " + brought.out + ": a fit player no path of the wildcard family fields that week" : ", its bench as it was: no fit player outside the family's fifteens could be seated") + ")" };
})();
/* Restated 11 Dec 2026 (E-193). The rule, for every state of the chip:
     a  every engine call scores at least two options on the same draws, and the wildcard family is drawn first, once per
        planned week
     b  a side fields more than eleven only as all fifteen with no bench, and only in a week some path of the plan plays the
        Bench Boost. With the chip played and no path holding one, that reads: no call anywhere fields fifteen
     c  every bench boost week of a path the wildcard family draws fields all fifteen in that family's call for the week
     d  when the plan carries timing.bbNow it is drawn last, in a family of its own: the calls made without that path are
        exactly the first calls made with it, and the calls it adds score two sides each, over the plan's weeks, with all
        fifteen fielded in every bench boost week of the two paths, the first planned week among them
   The check used to demand a bench boost week on the day's block (wcBb.length > 0) and went red the first refresh after
   the chip was played. 4 Dec 2026 (E-233) had already made the rule per family; that reading is kept in c and d. */
const has15 = (c) => c.xi.some((x, i) => x === 15 && c.bench[i] === 0);
const callSig = (c) => JSON.stringify([c.g, c.k, c.n, c.xi, c.bench]);
const rule13 = (Cx, Cm, PL) => {
  const bad = [], T = PL.timing || {}, gws = PL.plan.weeks.map((w) => w.gw);
  const calls = spyBuild(Cx, Cm, { PLAN: PL }).calls, fam = calls.slice(0, gws.length);
  if (!calls.length) bad.push("no engine call was made");
  if (!calls.every((c) => c.k >= 2)) bad.push("an option was scored alone, on draws of its own");
  if (!calls.every((c) => c.copies)) bad.push("a call scores its options without each one's benchless copy after them on the same draws (E-244)");
  if (fam.map((c) => c.g).join() !== gws.join()) bad.push("the first calls are not the wildcard family, one per planned week (GW" + fam.map((c) => c.g).join() + ")");
  const anyBb = bbWeeksOf(everyPath(PL));
  calls.forEach((c, i) => c.xi.forEach((x, j) => { if (x > 11 && !(x === 15 && c.bench[j] === 0 && anyBb.indexOf(c.g) >= 0))
    bad.push("call " + i + " fields " + x + " with a bench of " + c.bench[j] + " in GW" + c.g + (anyBb.indexOf(c.g) < 0 ? ", a week no path plays the Bench Boost" : "")); }));
  bbWeeksOf([PL.plan, T.nowFh, T.now, T.latest, T.never]).forEach((g) => { const c = fam.find((x) => x.g === g);
    if (!(c && has15(c))) bad.push("the wildcard family's GW" + g + " call fields no fifteen, though a path it draws plays the Bench Boost that week"); });
  if (T.bbNow && Array.isArray(T.bbNow.weeks)) {
    const P2 = clone(PL); delete P2.timing.bbNow;
    const base = spyBuild(Cx, Cm, { PLAN: P2 }).calls, own = calls.slice(base.length), ownBb = bbWeeksOf([PL.plan, T.bbNow]);
    if (!(base.length < calls.length && base.every((c, i) => callSig(c) === callSig(calls[i])))) bad.push("the calls made without the Bench Boost now path are not the first calls made with it: it is not drawn last, in a family of its own");
    else {
      if (!own.every((c) => c.k === 2 && gws.indexOf(c.g) >= 0)) bad.push("a call of Bench Boost now's own family does not score two sides over the plan's weeks");
      if (ownBb.indexOf(gws[0]) < 0) bad.push("Bench Boost now does not play the chip in the first planned week");
      ownBb.forEach((g) => { const cs = own.filter((c) => c.g === g); if (!cs.length || !cs.every(has15)) bad.push("Bench Boost now's own family fields no fifteen in GW" + g + ", a bench boost week of its two paths"); });
    }
  }
  return bad;
};
{
  const liveBb = bbWeeksOf(everyPath(PLAN)), hasNow = !!(PLAN.timing && PLAN.timing.bbNow), b = safe(() => rule13(CERT, C, PLAN));
  ok("13 on the block: every engine call scores at least two options on shared draws, the wildcard family once per planned week, and a side fields all fifteen only in a week a path plays the Bench Boost (" +
    (liveBb.length ? "GW" + liveBb.join(", GW") + ", and every such week of a family does" : "no path of this plan plays it, so no call fields fifteen") + (hasNow ? "; Bench Boost now is drawn last, in a family of its own" : "") + ")", Array.isArray(b) && b.length === 0, Array.isArray(b) ? b.slice(0, 4).join("; ") : b.threw);
  bites("one engine call per option, each on its own draws", () => rule13(CERT, mutant("src/mc_certainty.js", "const S = E.simulate(gw, bySide, N, fin(seed) ? seed : seedFor(gw));",
    "const S = bySide.map((s, j) => E.simulate(gw, [s], N, (fin(seed) ? seed : seedFor(gw)) + j)[0]);"), PLAN).length === 0);
  bites("a week with no Bench Boost scored as one, all fifteen fielded (and a bench boost week as its eleven)", () => rule13(mutant("pipeline/certainty.cjs", 'if (w.chip === "bboost") {', 'if (w.chip !== "bboost") {'), C, PLAN).length === 0);
  if (!BB.PL) console.log("SKIP 13 with a Bench Boost in the plan (rules c and d, and their mutations): " + BB.why + "; rules a and b ran on the block above");
  else {
    if (BB.planted) {
      console.log("SKIP 13 rules c and d on the block itself: " + (liveBb.length ? "its plan carries no timing.bbNow path" : "no path of its plan plays the Bench Boost (played: " + ((MC.classic && MC.classic.chipsUsed) || []).filter((c) => c.name === "bboost").map((c) => "GW" + c.gw).join(", ") + ")") + ". Both run below on the plan with " + BB.why + ".");
      const p = safe(() => rule13(CERT, C, BB.PL));
      ok("13 with " + BB.why + ": the wildcard family fields all fifteen in the plan's bench boost week, and Bench Boost now is drawn last in a family of its own, two sides a call, all fifteen in each bench boost week of its two paths",
        Array.isArray(p) && p.length === 0, Array.isArray(p) ? p.slice(0, 4).join("; ") : p.threw);
    }
    const on = BB.planted ? " (planted plan)" : "";
    bites("a bench boost week scoring only its eleven" + on, () => rule13(mutant("pipeline/certainty.cjs", "return { side: { xi: all.map((i) => P[i]), bench: [],", "return { side: { xi: w.xi.map((i) => P[i]), bench: [],"), C, BB.PL).length === 0);
    bites("the bench boost week of the Bench Boost now path scored as an eleven, seen in its own family" + on, () => rule13(mutant("pipeline/certainty.cjs", "BBN.weeks.forEach((w) => { const s = pathSide(w);", "BBN.weeks.forEach((w) => { const s = pathSide(Object.assign({}, w, { chip: null }));"), C, BB.PL).length === 0);
    bites("Bench Boost now drawn inside the wildcard family, not last in one of its own" + on, () => rule13(mutant("pipeline/certainty.cjs", "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; });",
      "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; const wz = isO(T.bbNow) && Array.isArray(T.bbNow.weeks) ? T.bbNow.weeks.find((x) => x.gw === g) : null, sz = wz ? pathSide(wz) : null; if (sz) famSides[g].zz = sz.side; });"), C, BB.PL).length === 0);
  }
}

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
/* Restated 11 Dec 2026 (E-193). The stage takes the plan's first week as the tie-break stage printed it (PRE.solio, E-236),
   and precompute folds that for the same plan in the same run. The check used to plant a fixed week in the plan and hand
   the stage data/pre.json as it stood, whose tie-breaks were made for the plan before the plant. That passed while no
   second view was usable (nothing to look up) and went red on the first block with one, 11 Dec 2026. Each planted plan is
   now run on the block the chain would hand over for it: the second view folded for that plan by the one function
   (pipeline/solio.cjs fold, precompute's own call), and beside it the block with no second view at all, which is every
   block before 11 Dec 2026. The rule, in both:
     a  C1 sets the armband of every week the manager did not fix: a defender stored as captain, in the first planned week
        and in a later one, changes no entry
     b  a week the manager fixed keeps his own captain, whatever C1 or a tie-break would choose (N6: a fixed week is never
        touched)
   Two more blocks since 11 Dec 2026 (the review of that day: N6 then rested on the chain's call order alone, and the one
   fixture that showed it was gone). The stage has a fixed-week guard of its own in front of the tie-break lineup, so both
   rules hold on a block that was NOT folded for the planted plan:
     data/pre.json as it stands   the old fixture: its tie-breaks were made for the plan before the plant, and fixing a
                                  week does not move the data hash, so the stage would look that lineup up
     a second view planted here   one that prints the plan's first week with another captain and calls the armband a
                                  tie-break taken; with the week not fixed the stage prints that captain (so the planted
                                  view is live), with it fixed it prints the manager's own captain against his own vice.
                                  This holds the guard on every block, whatever the day's second view prints. */
let SOL = null; try { SOL = require(path.join(ROOT, "pipeline", "solio.cjs")); } catch (e) { SOL = null; }
const STATE = read("state/kwezi.json");
const preFor = (PL, SOLm) => { const S2 = SOLm || SOL; return S2 && typeof S2.fold === "function" ? Object.assign({}, PRE, { solio: S2.fold({ MC, PLAN: PL, STATE, sheet: PRE.claims, root: ROOT, hash: PL.hash }) }) : PRE; };
const preBare = () => Object.assign({}, PRE, { solio: null });
const defIn = (w) => w.xi.find((id) => P[id] && P[id].p === 2 && id !== w.cap && id !== w.vice);
// whether this block's second view prints the plan's first week (then a lookup happens, and the tie-break stage has a say)
const secondView = (() => { const w0 = PLAN.plan.weeks[0], TB = PRE.solio && PRE.solio.tieBreaks;
  return !!(SOL && TB && PRE.hash === PLAN.hash && SOL.lineupFor(TB, "classic", "plan", w0.gw, w0.chip || "-", SOL.fifteenOf(w0))); })();
const rule15 = (Cx, SOLm, only) => {   // only: one block by name ("folded", "none", "stands", "planted"); none named runs all four
  // the later week is one that is not a bench boost week (there the armband is read off the best eleven of the fifteen); a
  // plan of one week has none, and the first week then carries the rule alone
  const bad = [], ws = PLAN.plan.weeks, w0 = ws[0], d0 = defIn(w0), k = ws.findIndex((w, i) => i > 0 && w.chip !== "bboost" && defIn(w) !== undefined);
  if (d0 === undefined) return ["no defender outside the armband in the first planned week"];
  const run = (PL, pre) => Cx.build({ root: ROOT, n: 300, inputs: { PLAN: PL, PRE: pre } });
  const P0 = clone(PLAN); delete P0.plan.fixedWeek;
  const P2 = clone(P0); P2.plan.weeks[0].cap = d0; if (k > 0) P2.plan.weeks[k].cap = defIn(ws[k]);
  const P3 = clone(P0); P3.plan.weeks[0].cap = d0; P3.plan.fixedWeek = { gw: w0.gw };
  [["folded", "the second view folded for the plan", (PL) => preFor(PL, SOLm)], ["none", "no second view", preBare], ["stands", "data/pre.json as it stands", () => PRE]].filter((x) => !only || x[0] === only).forEach(([, what, pre]) => {
    if (JSON.stringify(run(P0, pre(P0)).entries) !== JSON.stringify(run(P2, pre(P2)).entries)) bad.push("a defender stored as captain (GW" + w0.gw + (k > 0 ? " and GW" + ws[k].gw : "") + ") moved an entry, with " + what);
    const e = run(P3, pre(P3)).entries["c-armband-" + w0.gw];
    if (!(e && e.a === P[d0].n + " captain")) bad.push("the fixed week's armband entry names " + (e ? e.a : "nothing") + ", not his own " + P[d0].n + " captain, with " + what);
  });
  // the planted second view: made for the plan before the week was fixed, it prints the first week under another captain
  // (capX) and says the armband was a tie-break taken against a third player (oursX)
  if (only && only !== "planted") return bad;
  const PV = plantedView(w0, d0);
  if (!PV) bad.push("no second view could be planted for the plan's first week (no two attackers in its eleven apart from the stored armband, or pipeline/solio.cjs is not in this tree)");
  else {
    const free = run(P0, PV.pre()).entries["c-armband-" + w0.gw], e = run(P3, PV.pre()).entries["c-armband-" + w0.gw];
    if (!(free && free.a === P[PV.capX].n + " captain")) bad.push("with the week not fixed the planted second view is not printed (" + (free ? free.a : "nothing") + ", not " + P[PV.capX].n + " captain), so the planted block tests nothing");
    if (!(e && e.a === P[d0].n + " captain")) bad.push("the fixed week's armband entry names " + (e ? e.a : "nothing") + ", not his own " + P[d0].n + " captain, with a second view planted for the plan before the week was fixed");
    if (!(e && e.b === P[w0.vice].n + " captain")) bad.push("the fixed week's armband is set against " + (e ? e.b : "nothing") + ", not his own vice " + P[w0.vice].n + ", with a second view planted for the plan before the week was fixed");
  }
  return bad;
};
/* A second view built here for the plan's first week (pipeline/solio.cjs's own key and shape): usable, for that gameweek,
   one Classic plan lineup holding the week's fifteen with the armband on capX, vice the stored captain, and one armband
   decision marked taken whose own choice was oursX. capX and oursX are the eleven's attackers that are not the stored
   captain, the stored vice or the planted defender. Null when the eleven has no two such players. */
function plantedView(w0, d0) {
  if (!SOL || typeof SOL.solioKey !== "function") return null;
  const att = w0.xi.filter((id) => P[id] && (P[id].p === 3 || P[id].p === 4) && id !== w0.cap && id !== w0.vice && id !== d0);
  if (att.length < 2) return null;
  const capX = att[0], oursX = att[1], chip = w0.chip || "-", f = SOL.fifteenOf(w0);
  const fin_ = { xi: w0.xi.slice(), bench: (w0.bench || []).slice(), gk2: w0.gk2 ? [w0.gk2] : [], cap: capX, vice: w0.cap };
  const L = { key: SOL.solioKey("classic", "plan", w0.gw, chip, f), game: "classic", source: "plan", gw: w0.gw, fifteen: f, fixed: false, chip, hypothetical: false,
    base: Object.assign({}, fin_, { cap: w0.cap, vice: w0.vice }), final: fin_, decisions: [{ kind: "armband", outcome: "taken", ours: oursX, other: capX, chosen: capX, stake: 0.1 }] };
  const TB = { gw: w0.gw, planHash: PLAN.hash, usable: true, why: "", classic: { lineups: [L] }, draft: { lineups: [] }, taken: { classic: 1, draft: 0 } };
  return { capX, oursX, pre: () => Object.assign({}, PRE, { hash: PLAN.hash, solio: Object.assign({}, PRE.solio || {}, { tieBreaks: TB }) }) };
}
{
  const TB = PRE.solio && PRE.solio.tieBreaks;
  if (SOL && TB && PRE.hash === PLAN.hash) ok("15 the block the suite hands the stage for a plan is the chain's: the second view folded here for the plan of record is data/pre.json's own, tie-break for tie-break (" + (TB.usable ? "usable" : "not usable: " + TB.why) + ")",
    JSON.stringify(preFor(PLAN).solio.tieBreaks) === JSON.stringify(TB));
  else console.log("SKIP 15 the folded second view against data/pre.json's: " + (!SOL ? "pipeline/solio.cjs is not in this tree" : !TB ? "data/pre.json carries no second view" : "data/pre.json was computed on other data") + "; the rule below runs on what the fold gives");
  const b = safe(() => rule15(CERT));
  ok("15 the armband follows C1 in every week the manager did not fix (a defender stored as captain in the first week and in a later one changes nothing), and a week he fixed keeps his own; with the second view folded for each plan (" +
    (secondView ? "it prints this plan's first week" : "it prints nothing for this plan's first week") + "), with none, with data/pre.json as it stands (tie-breaks made for the plan before the plant), and with a second view planted for the plan before the week was fixed, where the fixed week also keeps his own vice", Array.isArray(b) && b.length === 0, Array.isArray(b) ? b.join("; ") : b.threw);
  bites("the stored captain kept, C1 skipped", () => rule15(mutant("pipeline/certainty.cjs", "if (!fixedWk(w.gw)) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }", "if (false) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }")).length === 0);
  bites("a week the manager fixed re-judged by C1", () => rule15(mutant("pipeline/certainty.cjs", "if (!fixedWk(w.gw)) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }", "if (true) { const a = c1Arm(w.xi, w.gw, E); cap = a.cap; vice = a.vice; }")).length === 0);
  bites("the stage's own fixed-week guard taken off the tie-break lineup (a block made for the plan before the week was fixed re-judges it: caught on the planted second view" + (secondView ? " and on data/pre.json as it stands" : "") + ")",
    () => rule15(mutant("pipeline/certainty.cjs", "const TL = plan0 && !fixedWk(w.gw) ? tbLine(w) : null;", "const TL = plan0 ? tbLine(w) : null;")).length === 0);
  bites("the stage's own fixed-week guard taken off the armband's tie-break (the fixed week's armband set against the tie-break's player, not his own vice)",
    () => rule15(mutant("pipeline/certainty.cjs", "const L0 = w0 && !fixedWk(w0.gw) ? tbLineup(w0) : null,", "const L0 = w0 ? tbLineup(w0) : null,")).length === 0);
  { // the old fixture on its own, where it applies: data/pre.json as it stands prints this plan's first week, so the lineup guard alone decides it
    const asStands = (Cx) => { const ws = PLAN.plan.weeks, w0 = ws[0], d0 = defIn(w0), P3 = clone(PLAN); P3.plan.weeks[0].cap = d0; P3.plan.fixedWeek = { gw: w0.gw };
      const e = Cx.build({ root: ROOT, n: 300, inputs: { PLAN: P3, PRE } }).entries["c-armband-" + w0.gw]; return !!e && e.a === P[d0].n + " captain"; };
    if (secondView) { ok("15 the old fixture: a planted fixed week with the stage handed data/pre.json as it stands keeps the manager's own captain", asStands(CERT));
      bites("the old fixture: the fixed-week guard taken off the tie-break lineup, on data/pre.json as it stands", () => asStands(mutant("pipeline/certainty.cjs", "const TL = plan0 && !fixedWk(w.gw) ? tbLine(w) : null;", "const TL = plan0 ? tbLine(w) : null;"))); }
    else console.log("SKIP 15 the old fixture's own mutation (data/pre.json as it stands): this block's second view prints nothing for the plan's first week (" + (TB ? (TB.usable ? "no plan lineup" : "not usable: " + TB.why) : "no second view") +
      "), so there is no lineup for the stage to look up there; the rule ran on it inside 15 above, and the guard is held on the planted second view by the two mutations above"); }
  /* Two guards stand in front of a fixed week on the block the chain folds: the tie-break stage marks the week fixed and
     decides nothing (pipeline/solio.cjs, held by qa/solio.cjs), and the stage looks no lineup up for it (above). Until
     11 Dec 2026 only the first stood, and taking it out turned this rule red through the stage. Now either one alone
     keeps the week his, and the rule goes red only with both out; stated as that, on the folded block, where it applies. */
  if (secondView) {
    const solOpen = () => mutant("pipeline/solio.cjs", "if (fixedWk(FX, g)) { out.fixed = true; return out; }", "if (false) { out.fixed = true; return out; }");
    const certOpen = () => mutant("pipeline/certainty.cjs", "const TL = plan0 && !fixedWk(w.gw) ? tbLine(w) : null;", "const TL = plan0 ? tbLine(w) : null;");
    const one = safe(() => [rule15(CERT, solOpen(), "folded"), rule15(certOpen(), SOL, "folded")]);
    ok("15 two guards, either one enough, on the second view folded for the plan: with the tie-break stage's fixed-week guard taken out the stage's own keeps the fixed week the manager's, and with the stage's own taken out the tie-break stage's does",
      Array.isArray(one) && one[0].length === 0 && one[1].length === 0, Array.isArray(one) ? one[0].concat(one[1]).join("; ") : one.threw);
    bites("both fixed-week guards taken out, the tie-break stage's and the stage's own: the folded block re-judges the fixed week, printed through the stage", () => rule15(certOpen(), solOpen(), "folded").length === 0);
  } else console.log("SKIP 15 two guards on the folded block, and the mutation with both taken out: this block's second view prints nothing for the plan's first week (" + (TB ? (TB.usable ? "no plan lineup" : "not usable: " + TB.why) : "no second view") +
    "), so the fold hands the stage no lineup to look up, with or without the tie-break stage's guard; the stage's own guard is held on the planted second view by the mutations above");
}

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
/* The drift alarm and its anchors. The alarm's measure is the one it had before 11 Dec 2026, to the letter: every constant
   that carries a standard error sits within 1.5 of the refit's own standard errors of the figure it is measured from, and
   there are at least eight of them. What it is measured from is the anchor in force: the latest dated entry of the list
   pipeline/certainty_cal.cjs types (ANCHORS) and writes into the file (anchors, anchor).
   WHY ANCHORS. On 11 Dec 2026 the alarm rang on PP (1.055 against the first fit's 1.35, 1.54 of the refit's own SE). It was
   answered that morning by swapping the measure for a pooled, familywise bound (2.73) under which it no longer rang: an
   alarm widened on the day it rang. The review showed the refit holds the first fit's weeks, so on the error of the
   difference between nested fits the move is about 3.4: the constant had really moved and the alarm was right. The answer
   is a dated decision, not a wider measure: the refit was accepted and became the anchor (ERRORS.md has the decision; the
   stage's ANCHORS comment has its figures). The rules, each with mutations:
     alarm    every constant with an SE is within 1.5 SE of the anchor in force; eight or more are judged
     anchors  the file's list is the stage's; every entry is a dated fit with its eight figures, their standard errors,
              the deadlines it rests on and its reason; dates rise; the anchor in force is the latest dated one and is the
              file's `anchor`; the first entry is the first fit (the file's firstFit figures, with the standard errors of
              the record as first committed); every later entry is a refit the record produced (some committed
              data/certainty_cal.json, or today's file, holds exactly its figures and standard errors on its window and
              deadlines); and the committed file's list is the start of today's (an anchor never leaves and is never
              rewritten). An anchor whose record runs past this tree's own (its recordAsOf later than the file's asOf: an
              older block checked out under a newer stage) cannot be in this history; it is named and not looked for
   The detail prints, and does not assert, each constant's move on three measures: the refit's own SE (the alarm's), the
   two SEs pooled as if the fits were independent, and the error of the difference between nested fits, sqrt(anchor SE² −
   refit SE²), where the anchor's SE is the larger; then the same for every earlier anchor against the one that replaced it. */
const ALARM_SE = 1.5, ANCHOR_KEYS = ["beta0", "betaSlope", "TP", "TW", "PP", "W0", "W1", "k"];
const anchorOf = (F) => { const L = Array.isArray(F.anchors) ? F.anchors.filter((a) => isObj(a) && typeof a.date === "string") : []; return L.reduce((m, a) => (m === null || a.date > m.date ? a : m), null); };
const alarmOf = (F) => {
  const A = anchorOf(F), ff = A && isObj(A.fit) ? A.fit : {};
  const se = isObj(F.se) ? F.se : {}, keys = Object.keys(se), drift = keys.filter((k) => !(Math.abs(F.constants[k] - ff[k]) <= 1.5 * se[k]));   // the measure, as it was
  return { A, keys, drift, ok: keys.length >= 8 && drift.length === 0 };
};
const movesOf = (fit, se, A) => ANCHOR_KEYS.map((k) => { const d = fit[k] - A.fit[k], own = se[k], a = A.se[k], n2 = a * a - own * own;
  return { k, d, own: d / own, pooled: d / Math.sqrt(own * own + a * a), nested: n2 > 0 ? d / Math.sqrt(n2) : null }; });
const sayMoves = (rows, from, to) => { const f = (x) => (x === null || !isFinite(x) ? "n/a" : (x < 0 ? "−" : "+") + Math.abs(x).toFixed(2));
  return rows.map((r) => r.k + " " + to[r.k] + " v " + from[r.k] + " " + f(r.own) + " / " + f(r.pooled) + " / " + f(r.nested)).join(" · "); };
function anchorProblems(M, F, git, today) {
  const bad = [], L = F.anchors, fin2 = (x) => typeof x === "number" && isFinite(x);
  if (!Array.isArray(L) || !L.length) return ["the file carries no anchors (the stage writes them: node pipeline/certainty_cal.cjs --write)"];
  if (JSON.stringify(L) !== JSON.stringify(M.ANCHORS)) bad.push("the file's anchors are not the stage's list");
  L.forEach((a, i) => {
    if (!(isObj(a) && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && isObj(a.fit) && isObj(a.se) && JSON.stringify(Object.keys(a.fit)) === JSON.stringify(ANCHOR_KEYS) && JSON.stringify(Object.keys(a.se)) === JSON.stringify(ANCHOR_KEYS) &&
      ANCHOR_KEYS.every((k) => fin2(a.fit[k]) && fin2(a.se[k]) && a.se[k] > 0) && Number.isInteger(a.origins) && a.origins > 0 && a.origins === a.originsIssued + a.originsRebuilt && /^GW\d+–\d+$/.test(a.window) &&
      /^\d{4}-\d{2}-\d{2}$/.test(a.recordAsOf) && a.recordAsOf <= a.date && typeof a.why === "string" && a.why.length > 40))
      { bad.push("anchor " + (i + 1) + " is not a dated fit with its eight figures, their standard errors, the deadlines it rests on and its reason"); return; }
    if (i > 0 && !(L[i - 1].date < a.date)) bad.push("anchor " + (i + 1) + " (" + a.date + ") is not dated after the one before it (" + L[i - 1].date + ")");
  });
  if (bad.length) return bad;
  const A = anchorOf(F), last = L[L.length - 1];
  if (A !== last || JSON.stringify(F.anchor) !== JSON.stringify(last)) bad.push("the anchor in force is not the latest dated one (the file's anchor is dated " + (isObj(F.anchor) ? F.anchor.date : "nothing") + ", the list ends " + last.date + ")");
  // the first anchor is the first fit
  if (!(isObj(F.firstFit) && ANCHOR_KEYS.every((k) => L[0].fit[k] === F.firstFit[k]) && L[0].origins === 7 && L[0].window === "GW6–12")) bad.push("the first anchor is not the first fit (the file's firstFit figures, seven deadlines, GW6–12)");
  if (git) {
    const rec = safe(() => git.firstCal());
    if (!isObj(rec) || !isObj(rec.se)) bad.push("the first committed data/certainty_cal.json could not be read");
    else {
      if (!(rec.origins === 7 && rec.window === "GW6–12")) bad.push("the first committed record is " + rec.origins + " origins over " + rec.window + ", not the first fit's seven over GW6–12");
      ANCHOR_KEYS.forEach((k) => { if (L[0].se[k] !== rec.se[k]) bad.push("the first anchor's standard error for " + k + " is " + L[0].se[k] + ", the record as first committed has " + rec.se[k]); });
    }
    // every later anchor is a refit the record produced
    const recs = safe(() => git.everyCal()), pool = (Array.isArray(recs) ? recs : []).concat(today ? [today] : []);
    bad.ahead = L.slice(1).filter((a) => !(typeof F.asOf === "string" && a.recordAsOf <= F.asOf));
    L.slice(1).filter((a) => bad.ahead.indexOf(a) < 0).forEach((a) => { if (!pool.some((R) => isObj(R) && isObj(R.constants) && isObj(R.se) && R.origins === a.origins && R.originsIssued === a.originsIssued && R.window === a.window && ANCHOR_KEYS.every((k) => R.constants[k] === a.fit[k] && R.se[k] === a.se[k])))
      bad.push("the anchor of " + a.date + " is not a refit the record produced: no committed data/certainty_cal.json, nor today's, holds its figures and standard errors on " + a.origins + " deadlines, " + a.window); });
    // the committed list is the start of today's
    const head = safe(() => git.headCal()), HL = isObj(head) && Array.isArray(head.anchors) ? head.anchors : null;
    if (HL && !(HL.length <= L.length && HL.every((a, i) => JSON.stringify(a) === JSON.stringify(L[i])))) bad.push("the committed file's anchors (" + HL.map((a) => a && a.date).join(", ") + ") are not the start of today's list (" + L.map((a) => a.date).join(", ") + "): an anchor left or was rewritten");
  }
  return bad;
}
{
  const F = CALF, bad = [];
  ["asOf", "window", "constants", "se", "origins", "originsIssued", "originsRebuilt", "originList", "targetWeeks", "playerWeeks", "commits", "rebuilt", "fits", "adoption", "provenance", "limits", "reliability", "coverage80", "firstFit", "anchors", "anchor"].forEach((k) => { if (!(k in F)) bad.push(k); });
  if (!C.calOk(F.constants)) bad.push("constants");
  ok("data/certainty_cal.json carries its constants with provenance (window, origins issued and rebuilt, player-weeks, standard errors, commits, both fits and the adoption, date, the first fit and the drift alarm's anchors); what the origins and the anchors must be is held by the record rules below", bad.length === 0, bad.join(", "));
  // the alarm, measured from the anchor in force
  const al = alarmOf(F), A = al.A;
  if (!A) ok("data/certainty_cal.json: every refit constant with an SE is within 1.5 SE of the anchor in force", false, "the file carries no anchor to measure from (the stage writes them: node pipeline/certainty_cal.cjs --write)");
  else {
    const rows = movesOf(F.constants, F.se, A), hist = (F.anchors || []).slice(0, -1).map((a, i) => { const b = F.anchors[i + 1]; return a.date + " to " + b.date + ": " + sayMoves(movesOf(b.fit, b.se, a), a.fit, b.fit); });
    ok("data/certainty_cal.json: every refit constant with an SE is within 1.5 SE of the anchor in force, the fit of " + A.date + " on " + A.origins + " deadlines (" + A.window + (A.originsRebuilt ? ": " + A.originsIssued + " issued, " + A.originsRebuilt + " rebuilt" : "") + "; the record to " + A.recordAsOf + ") (" + al.keys.length + ": " + al.keys.join(", ") + ")",
      al.ok, (al.drift.length ? "ALARM, answer it in the ledger (reject the refit, or accept it and add a dated anchor), never by widening the measure: " + al.drift.map((k) => k + " " + F.constants[k] + " v " + A.fit[k] + " (SE " + F.se[k] + ")").join("; ") + " · " : "") +
        "each constant's move from the anchor on the refit's own SE / pooled with the anchor's / on the error of the difference between nested fits (not asserted): " + sayMoves(rows, A.fit, F.constants) +
        (hist.length ? " · the anchors before it, each against the one that replaced it: " + hist.join(" · ") : ""));
    const planted = (k, n) => { const F2 = JSON.parse(JSON.stringify(F)); F2.constants[k] = A.fit[k] + n * F2.se[k]; return F2; };
    ok("the alarm on fits built here: a constant 1.4 of its SE from the anchor is inside it (each of the " + al.keys.length + " in turn, above and below, the others on the anchor)",
      al.keys.every((k) => { const base = JSON.parse(JSON.stringify(F)); al.keys.forEach((q) => { base.constants[q] = A.fit[q]; }); return [1.4, -1.4].every((n) => { const F2 = JSON.parse(JSON.stringify(base)); F2.constants[k] = A.fit[k] + n * F2.se[k]; return alarmOf(F2).ok; }); }));
    bites("a constant planted 2 of its standard errors from the anchor (each of the " + al.keys.length + " in turn, above and below)", () => !al.keys.every((k) => !alarmOf(planted(k, 2)).ok && !alarmOf(planted(k, -2)).ok));
    bites("a standard error dropped from the file, so one constant is not judged", () => { const F2 = JSON.parse(JSON.stringify(F)); delete F2.se.PP; return alarmOf(F2).ok; });
    bites("the anchor's figure for a constant missing from the file", () => { const F2 = JSON.parse(JSON.stringify(F)); delete anchorOf(F2).fit.k; return alarmOf(F2).ok; });
    bites("the alarm measured from the first anchor while a later one is in force (the latest anchor's figures planted on the first, the latest moved 2 SE off)", () => { const F2 = JSON.parse(JSON.stringify(F)), L = F2.anchors;
      if (L.length < 2) { const add = JSON.parse(JSON.stringify(L[0])); add.date = "9999-12-31"; L.push(add); }
      const lastA = anchorOf(F2); ANCHOR_KEYS.forEach((k) => { L[0].fit[k] = F2.constants[k]; lastA.fit[k] = F2.constants[k] + 2 * F2.se[k]; }); return alarmOf(F2).ok; });
  }
}

/* ───────── the record behind the constants (the manager's ask of 4 Dec 2026: "use all deadlines for record") ───────── */
// The rules (E-193: each is stated as the rule it stands for, every figure derived from git, data/live.json and the file):
//   issued   every issued origin's commit holds a block whose gw.next is that origin's gameweek, and is the last commit to
//            touch data/mc_data.json before that gameweek's deadline (the block the app published for it)
//   cover    the issued origins cover every deadline from the first engine block in git to the last finished gameweek
//   rebuilt  every rebuilt origin is labelled rebuilt, precedes the first issued one, has no block in git before its own
//            deadline, and is cut back from the first issued origin's block; the gameweeks below the calibration floor
//            (two earlier weeks to rate players from) are not rebuilt
//   adopted  the file's constants are the fit the rule picks (all-deadline when its beta0 is within two standard errors of the
//            issued-only fit's), and both fits are stored
//   limit    pipeline/certainty.cjs's first limit states the counts and the window the file holds
const cp = require("child_process");
const STORE = require(path.join(ROOT, "pipeline", "origin_store.cjs"));
const CALM = require(path.join(ROOT, "pipeline", "certainty_cal.cjs"));
const LIVEF = read("data/live.json"), DEADLINE = {}; LIVEF.events.forEach((e) => { DEADLINE[e.id] = e.deadline_time; });
const LAST_FINISHED = Math.max.apply(null, LIVEF.events.filter((e) => e.finished).map((e) => e.id));
const CAL_FLOOR = Number((/g >= (\d+)/.exec(fs.readFileSync(path.join(ROOT, "pipeline", "calibrate.js"), "utf8")) || [])[1]);   // pipeline/calibrate.js starts at the first week with two earlier ones
const FIT_KEYS_Q = ["beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope", "TP", "TW", "PP", "W0", "W1", "k", "rmse"];
// git, when the clone has its history (a shallow clone has none: those checks then say so and are not counted).
// After a squash merge onto main the origin commits are no longer ancestors of HEAD: the same figures are then
// read from the committed snapshots in data/origins/, and the checks still run.
const H = (() => {
  try {
    const out = (args) => cp.execFileSync("git", ["-C", ROOT].concat(args), { maxBuffer: 1 << 29, stdio: ["ignore", "pipe", "pipe"] }).toString();
    if (out(["rev-parse", "--is-shallow-repository"]).trim() === "true") return null;
    const memo = {};
    const nextOf = (sha) => (memo["n" + sha] = memo["n" + sha] !== undefined ? memo["n" + sha] : JSON.parse(STORE.readAtText(ROOT, sha, "data/mc_data.json")).gw.next);
    const firstInfo = STORE.firstEngineNext(ROOT);
    if (!firstInfo) return null;
    return { nextOf, firstNext: firstInfo.next, first: firstInfo.sha,
      lastBefore: (g) => {
        let gitLb = "";
        try { gitLb = out(["log", "-1", "--format=%H", "--before=" + DEADLINE[g], "--", "data/mc_data.json"]).trim(); } catch (e) { gitLb = ""; }
        if (gitLb) { try { if (nextOf(gitLb) === g) return gitLb; } catch (e) { /* snapshot below */ } }
        const o = STORE.originForDeadline(ROOT, g, DEADLINE[g]);
        return o && o.source === "archive" ? o.commit : (gitLb || "");
      },
      anyBefore: (g) => {
        try { if (out(["log", "-1", "--format=%H", "--before=" + DEADLINE[g], "--", "data/mc_data.json", "src/mc_engine.js"]).trim() !== "") return true; } catch (e) { /* snapshot below */ }
        return STORE.archiveHas(ROOT, g);
      },
      firstCal: () => STORE.firstCal(ROOT),
      everyCal: () => STORE.everyCal(ROOT),
      headCal: () => STORE.headCal(ROOT) };
  } catch (e) { return null; }
})();
function recordProblems(M, F, git) {
  const P = { shape: [], issued: [], cover: [], rebuilt: [], adopted: [] };
  const issued = Object.keys(M.ORIGINS).map(Number).sort((a, b) => a - b), reb = M.REBUILT.slice().sort((a, b) => a - b), all = reb.concat(issued);
  // the file is this script's output
  if (JSON.stringify(F.commits) !== JSON.stringify(M.ORIGINS)) P.shape.push("commits in the file are not the script's issued origins");
  if (F.originsIssued !== issued.length || F.originsRebuilt !== reb.length || F.origins !== all.length) P.shape.push("counts " + F.origins + "/" + F.originsIssued + "/" + F.originsRebuilt + " v " + all.length + "/" + issued.length + "/" + reb.length);
  const lst = Array.isArray(F.originList) ? F.originList : [];
  if (JSON.stringify(lst.map((o) => o.gw + o.kind)) !== JSON.stringify(all.slice().sort((a, b) => a - b).map((g) => g + (reb.indexOf(g) >= 0 ? "rebuilt" : "issued")))) P.shape.push("originList is not the origins labelled issued or rebuilt");
  const tw = F.targetWeeks || {};
  if (!(tw.from === Math.min.apply(null, all) && tw.to === LAST_FINISHED && tw.n === tw.to - tw.from + 1 && F.window === "GW" + tw.from + "–" + tw.to)) P.shape.push("window " + F.window + " / targetWeeks " + JSON.stringify(tw) + " are not the first origin to GW" + LAST_FINISHED);
  // issued: the block each commit holds, and that it is the last one before the deadline
  issued.forEach((g) => {
    const e = lst.find((o) => o.gw === g), d = DEADLINE[g - 1], t = e && e.asOf && Date.parse(e.asOf);
    if (!(t && t < Date.parse(DEADLINE[g]) && t > Date.parse(d))) P.issued.push("GW" + g + " data time " + (e && e.asOf) + " is not between the deadlines of GW" + (g - 1) + " and GW" + g);
    if (git) {
      if (git.nextOf(M.ORIGINS[g]) !== g) P.issued.push("GW" + g + " " + M.ORIGINS[g] + " holds a block for GW" + git.nextOf(M.ORIGINS[g]));
      const lb = git.lastBefore(g); if (!(lb && (lb.startsWith(M.ORIGINS[g]) || M.ORIGINS[g].startsWith(lb)))) P.issued.push("GW" + g + " " + M.ORIGINS[g] + " is not the last block committed before its deadline (" + lb.slice(0, 7) + ")");
    }
  });
  // cover: the first engine block to the last finished gameweek, every deadline
  const lo = git ? git.firstNext : issued[0], want = []; for (let g = lo; g <= LAST_FINISHED; g++) want.push(g);
  if (JSON.stringify(issued) !== JSON.stringify(want)) P.cover.push("issued GW" + issued.join(",") + " against every deadline GW" + lo + " to GW" + LAST_FINISHED + (git ? " (the first engine block is for GW" + git.firstNext + ")" : " (from the first origin; no git history)"));
  // rebuilt
  const rb = (F.rebuilt && F.rebuilt.origins) || [];
  if (!reb.length || reb.some((g) => !(g < issued[0]))) P.rebuilt.push("a rebuilt origin does not precede the first issued one (GW" + issued[0] + "): " + reb.join(","));
  if (JSON.stringify(reb) !== JSON.stringify(rb) || lst.filter((o) => o.kind === "rebuilt").some((o) => o.commit !== M.ORIGINS[issued[0]] || o.cutBackTo !== o.gw) || !F.rebuilt || F.rebuilt.from !== M.ORIGINS[issued[0]]) P.rebuilt.push("the file does not label them rebuilt from the first issued origin's block");
  if (!(reb[0] === CAL_FLOOR && reb[reb.length - 1] === issued[0] - 1)) P.rebuilt.push("rebuilt GW" + reb.join(",") + " are not every week from the calibration floor GW" + CAL_FLOOR + " to GW" + (issued[0] - 1));
  if (!(F.provenance && /rebuilt/.test(F.provenance.rebuilt || "") && /GW1 and GW2 cannot be rebuilt/.test(F.provenance.rebuilt || "")) || !(F.limits || []).some((s) => /rebuilt/.test(s))) P.rebuilt.push("provenance and limits do not say they are rebuilt, and why GW1 and GW2 are not");
  if (git) reb.forEach((g) => { if (git.anyBefore(g)) P.rebuilt.push("GW" + g + " has an issued block in git before its deadline, so it is not rebuilt"); });
  // adopted
  const fi = F.fits && F.fits.issued, fa = F.fits && F.fits.all;
  if (!fi || !fa || !F.adoption) P.adopted.push("both fits and the adoption are not stored");
  else {
    const a = M.adopt(fi.constants.beta0, fi.constants.seBeta0, fa.constants.beta0), cs = F.adoption.adopted === "all" ? fa : fi;
    if (F.adoption.adopted !== a.adopted) P.adopted.push("adopted " + F.adoption.adopted + " but the rule picks " + a.adopted);
    if (FIT_KEYS_Q.some((k) => F.constants[k] !== cs.constants[k]) || F.origins !== cs.origins || F.window !== cs.window || F.playerWeeks !== cs.playerWeeks) P.adopted.push("the file's constants are not the " + F.adoption.adopted + " fit");
    if (!(typeof F.adoption.why === "string" && F.adoption.why.length > 40 && F.adoption.within === (a.adopted === "all"))) P.adopted.push("the reason is missing or contradicts the choice");
    if (fi.originsRebuilt !== 0 || fa.originsRebuilt !== reb.length || fi.originsIssued !== issued.length) P.adopted.push("the two fits do not hold issued only, and all");
    // the rule itself, on cases built here (an inside, an outside and the edge)
    const c = [M.adopt(0.7, 0.2, 0.75).adopted, M.adopt(0.7, 0.2, 1.2).adopted, M.adopt(0.7, 0.2, 0.3).adopted, M.adopt(0.7, 0.2, 1.1).adopted];
    if (JSON.stringify(c) !== JSON.stringify(["all", "issued", "all", "all"])) P.adopted.push("the rule on built cases gave " + c.join(","));
  }
  return P;
}
const flat = (P) => [].concat.apply([], Object.keys(P).map((k) => P[k]));
{
  const P = recordProblems(CALM, CALF, H);
  const stamp = () => (H ? "" : " (git history not in this clone: the commit and first-block parts of this rule were not run)");
  if (!H) console.log("SKIP record rules that read git (shallow clone or no git): the commit, last-block-before-deadline, first-engine-block and no-block-before-GW3-to-5 parts; the file-only parts run below");
  ok("record, shape: the file's counts, origin list, window and target weeks are the script's origins from the first to the last finished gameweek (" + CALF.origins + " origins: " + CALF.originsIssued + " issued, " + CALF.originsRebuilt + " rebuilt, " + CALF.window + ")", P.shape.length === 0, P.shape.join("; "));
  ok("record, issued: every issued origin's commit holds a block for its own gameweek and is the last committed before its deadline; its data time falls between the previous deadline and its own" + stamp(), P.issued.length === 0, P.issued.join("; "));
  ok("record, cover: the issued origins cover every deadline from the first engine block to the last finished gameweek (GW" + (H ? H.firstNext : "?") + " to GW" + LAST_FINISHED + ", derived from git and data/live.json)" + stamp(), P.cover.length === 0, P.cover.join("; "));
  ok("record, rebuilt: every rebuilt origin is labelled rebuilt, precedes the first issued one, has no issued block before its deadline, and is cut back from that origin's block; GW1 and GW2 (below the calibration floor GW" + CAL_FLOOR + ") are not rebuilt" + stamp(), P.rebuilt.length === 0, P.rebuilt.join("; "));
  ok("record, adopted: the constants are the fit the rule picks (all-deadline when its beta0 is within 2 SE of the issued-only fit's), both fits are stored, and the rule gives the inside, the outside and the edge as built here (" + CALF.adoption.adopted + ": " + CALF.adoption.difference + " against " + CALF.adoption.limit + ")", P.adopted.length === 0, P.adopted.join("; "));
  bites("an origin dropped from the script (GW9)", () => flat(recordProblems(mutant("pipeline/certainty_cal.cjs", '9: "4cef5b7", ', ""), CALF, H)).length === 0);
  bites("an issued origin pointing at the commit of another gameweek (GW8 given GW9's)", () => flat(recordProblems(mutant("pipeline/certainty_cal.cjs", '8: "d790a04"', '8: "4cef5b7"'), CALF, H)).length === 0);
  bites("the rule's choice inverted", () => flat(recordProblems(mutant("pipeline/certainty_cal.cjs", 'adopted: diff <= lim ? "all" : "issued"', 'adopted: diff <= lim ? "issued" : "all"'), CALF, H)).length === 0);
  bites("a rebuilt origin that does not precede the first issued one (GW6 listed as rebuilt)", () => flat(recordProblems(mutant("pipeline/certainty_cal.cjs", "const REBUILT = [3, 4, 5]", "const REBUILT = [3, 4, 5, 6]"), CALF, H)).length === 0);
  bites("a rebuilt origin dropped (GW4)", () => flat(recordProblems(mutant("pipeline/certainty_cal.cjs", "const REBUILT = [3, 4, 5]", "const REBUILT = [3, 5]"), CALF, H)).length === 0);
  // the anchors the alarm is measured from: the stage's list, in the file, with its history
  const ap = safe(() => anchorProblems(CALM, CALF, H, CALF)), L = Array.isArray(CALF.anchors) ? CALF.anchors : [];
  ok("record, anchors: the file's anchors are the stage's dated list (" + (L.map((a) => a.date + " on " + a.origins + " deadlines").join(", ") || "none") + "), each a dated fit with its figures, standard errors, deadlines and reason, dates rising, the one in force the latest; the first is the first fit" +
    (H ? " with the standard errors of the record as first committed, every later one a refit some committed record (or today's) holds, and the committed list is the start of today's" : " (git history not in this clone: the parts that read the committed records were not run)"),
    Array.isArray(ap) && ap.length === 0, Array.isArray(ap) ? ap.join("; ") : ap.threw);
  if (!H) console.log("SKIP record, anchors, the parts that read git (no git history in this clone): the first anchor's standard errors against the record as first committed, every later anchor against the committed records, and the committed list as the start of today's; the file-only parts ran above");
  else if (Array.isArray(ap) && Array.isArray(ap.ahead) && ap.ahead.length) console.log("SKIP record, anchors, one part: the anchor" + (ap.ahead.length > 1 ? "s" : "") + " of " + ap.ahead.map((a) => a.date).join(", ") + " rest" + (ap.ahead.length > 1 ? "" : "s") + " on a record to " + ap.ahead.map((a) => a.recordAsOf).join(", ") +
    ", later than this tree's own (to " + CALF.asOf + "): a refit on that record cannot be in this tree's history, so it is not looked for here; every other part ran above");
  if (L.length) {
    const both = (f) => { const F2 = JSON.parse(JSON.stringify(CALF)), M2 = { ANCHORS: null }; f(F2); M2.ANCHORS = JSON.parse(JSON.stringify(F2.anchors)); return anchorProblems(M2, F2, H, CALF).length === 0; };   // the stage and the file changed together: a silent edit
    bites("an anchor silently replaced, history dropped (only the latest kept, in the stage and the file)", () => both((F2) => { F2.anchors = F2.anchors.slice(-1); if (F2.anchors.length === 1 && L.length === 1) F2.anchors[0].fit.PP += 0.1; F2.anchor = F2.anchors[0]; }));
    bites("the first anchor rewritten with today's figures, its date kept", () => both((F2) => { ANCHOR_KEYS.forEach((k) => { F2.anchors[0].fit[k] = F2.constants[k] + (L.length === 1 ? 0.001 : 0); }); F2.anchor = F2.anchors[F2.anchors.length - 1]; }));
    bites("the file's anchor in force left on an earlier one (or on none) while the list ends later", () => both((F2) => { F2.anchor = F2.anchors.length > 1 ? F2.anchors[0] : null; }));
    bites("a new anchor dated before the one in force", () => both((F2) => { const add = JSON.parse(JSON.stringify(F2.anchors[F2.anchors.length - 1])); add.date = "2026-01-01"; F2.anchors.push(add); F2.anchor = add; }));
    bites("an anchor without a standard error for one constant", () => both((F2) => { delete F2.anchors[F2.anchors.length - 1].se.PP; F2.anchor = F2.anchors[F2.anchors.length - 1]; }));
    bites("the file's anchors edited away from the stage's list (the stage untouched)", () => { const F2 = JSON.parse(JSON.stringify(CALF)); F2.anchors[F2.anchors.length - 1].fit.PP += 0.01; F2.anchor = F2.anchors[F2.anchors.length - 1]; return anchorProblems(CALM, F2, H, CALF).length === 0; });
    if (H) {
      bites("a first-anchor standard error typed smaller than the record's as first committed (PP 0.19)", () => both((F2) => { F2.anchors[0].se.PP = 0.19; if (F2.anchors.length === 1) F2.anchor = F2.anchors[0]; }));
      bites("an anchor the committed file holds is gone from today's list (the committed record read as holding one more than today's)", () => { const more = JSON.parse(JSON.stringify(L)), add = JSON.parse(JSON.stringify(L[L.length - 1])); add.date = "9999-12-31"; more.push(add);
        return anchorProblems(CALM, CALF, Object.assign({}, H, { headCal: () => ({ anchors: more }) }), CALF).length === 0; });
      bites("an anchor the committed file holds was rewritten (the committed record read with another figure on its first anchor)", () => { const other = JSON.parse(JSON.stringify(L)); other[0].fit.PP += 0.01;
        return anchorProblems(CALM, CALF, Object.assign({}, H, { headCal: () => ({ anchors: other }) }), CALF).length === 0; });
      bites("a new anchor typed with figures no record ever produced", () => both((F2) => { const add = JSON.parse(JSON.stringify(F2.anchors[F2.anchors.length - 1])); add.date = "9999-12-31"; add.recordAsOf = F2.asOf; add.fit.PP += 0.05; F2.anchors.push(add); F2.anchor = add; }));
    } else console.log("SKIP mutations on the anchors that need git (no git history in this clone): a first-anchor standard error typed smaller than the record's, and a new anchor typed with figures no record produced");
  }
}
/* E-234 (4 Dec 2026): the record grows by itself (pipeline/certainty_cal.cjs laterOrigins). Four rules, each with mutations:
   the reviewed typed list never shrinks; the git rule reproduces every reviewed origin from the real history; on a small
   repository built here with decoys (a re-commit of last week's block before a deadline, a block committed after its
   deadline) the rule keeps only the true origin; and on a shallow clone it takes the later origins back from the file. */
{
  const os = require("os");
  const T = CALM.TYPED_ORIGINS || {}, tg = Object.keys(T).map(Number).sort((a, b) => a - b);
  const typedOk = (M) => { const k = Object.keys(M.TYPED_ORIGINS || {}).map(Number).sort((a, b) => a - b); return k.length > 0 && k[k.length - 1] >= 13 && k.every((g, i) => g === k[0] + i); };
  ok("E-234 record: the reviewed typed list runs without a gap from GW" + tg[0] + " to GW" + tg[tg.length - 1] + " and never ends before GW13, the last deadline reviewed by hand (4 Dec 2026)", typedOk(CALM), tg.join(","));
  bites("the typed list's last origin (GW13) dropped, to be re-derived from git", () => typedOk(mutant("pipeline/certainty_cal.cjs", ', 13: "d73d131" }', " }")));
  if (H) {
    const re = CALM.laterOrigins(ROOT, { last: tg[0] - 1, quiet: true }), bad = tg.filter((g) => re[g] !== T[g]);
    ok("E-234 record: the git rule, run from before the first typed gameweek, reproduces every reviewed origin exactly (" + tg.map((g) => "GW" + g + " " + re[g]).join(", ") + ")", bad.length === 0, bad.map((g) => "GW" + g + " " + re[g] + " against " + T[g]).join("; "));
  } else console.log("SKIP E-234 record: the git rule against the reviewed origins (no git history in this clone)");
  /* a small repository with decoys */
  let dir = null, shallow = null;
  try {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "e234-")); const g = (args, env) => cp.execFileSync("git", ["-C", dir, "-c", "user.name=qa", "-c", "user.email=qa@example.invalid"].concat(args), { env: Object.assign({}, process.env, env || {}), stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    cp.execFileSync("git", ["init", "-q", dir]); fs.mkdirSync(path.join(dir, "data"));
    const D = ["2026-01-10T12:00:00Z", "2026-01-17T12:00:00Z", "2026-01-24T12:00:00Z"];
    fs.writeFileSync(path.join(dir, "data", "live.json"), JSON.stringify({ events: D.map((d, i) => ({ id: i + 1, finished: true, deadline_time: d })) }));
    const commit = (next, at, extra) => { fs.writeFileSync(path.join(dir, "data", "mc_data.json"), JSON.stringify({ gw: { next }, k: at })); if (extra) fs.writeFileSync(path.join(dir, "data", "certainty_cal.json"), JSON.stringify(extra)); g(["add", "-A"]); g(["commit", "-q", "-m", "block " + next + " at " + at], { GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at }); return g(["log", "-1", "--format=%h"]); };
    const c1 = commit(1, "2026-01-10T10:00:00Z");                    // GW1's block before its deadline: the origin
    commit(1, "2026-01-17T09:00:00Z");                               // decoy: last week's block re-committed before GW2's deadline
    const c3 = commit(3, "2026-01-24T14:00:00Z", { commits: { 1: c1, 2: "abcdef1" } });   // decoy: GW3's block after its deadline
    const want = JSON.stringify({ 1: c1 });
    const run = (M, o) => JSON.stringify(M.laterOrigins(dir, Object.assign({ quiet: true }, o)));
    ok("E-234 record, built repository: the rule keeps only the block committed for its own gameweek before its deadline (GW1 " + c1 + "), and leaves out a re-commit of last week's block (GW2) and a block committed after its deadline (GW3)", run(CALM, { last: 0 }) === want && run(CALM, { last: 1 }) === "{}", run(CALM, { last: 0 }) + " / " + run(CALM, { last: 1 }));
    bites("the gameweek guard removed (a block for another gameweek accepted)", () => run(mutant("pipeline/certainty_cal.cjs", "if (M.gw.next !== e.id) {", "if (false) {"), { last: 0 }) === want);
    bites("the after-the-typed-list filter widened (e.id >= last)", () => run(mutant("pipeline/certainty_cal.cjs", "e.finished === true && e.id > last &&", "e.finished === true && e.id >= last &&"), { last: 1 }) === "{}");
    bites("the last block before the deadline read as the first after it", () => run(mutant("pipeline/certainty_cal.cjs", '"--before=" + e.deadline_time', '"--after=" + e.deadline_time'), { last: 0 }) === want);
    /* a shallow clone of it: no history, so the later origins come back from the file it carries */
    shallow = fs.mkdtempSync(path.join(os.tmpdir(), "e234s-")); fs.rmdirSync(shallow);
    cp.execFileSync("git", ["clone", "-q", "--depth", "1", "file://" + dir, shallow], { stdio: ["ignore", "pipe", "ignore"] });
    const fromFile = JSON.stringify(CALM.laterOrigins(shallow, { last: 0, quiet: true }));
    ok("E-234 record, shallow clone: with no history the later origins are the committed record's own (" + fromFile + "), so the file and the script agree on CI's kind of checkout", fromFile === JSON.stringify({ 1: c1, 2: "abcdef1" }), fromFile);
    bites("the shallow-clone fallback removed", () => JSON.stringify(mutant("pipeline/certainty_cal.cjs", 'if (git(["rev-parse", "--is-shallow-repository"]) === "true") return fromFile("a shallow clone");', "").laterOrigins(shallow, { last: 0, quiet: true })) === fromFile);
  } catch (e) { ok("E-234 record: the built repository and its shallow clone could be made", false, String(e && e.message || e).slice(0, 160)); }
  finally { [dir, shallow].forEach((d) => { try { if (d) fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* left in the temp folder */ } }); }
}
{
  // limit: certainty.cjs's first limit is written from the file, here and for a file with other counts
  const lim = (CM, F) => {
    const bad = [], s = CM.LIMITS[0], w = F.targetWeeks;
    [F.origins + " deadlines", "GW" + w.from + " to GW" + w.to, F.originsIssued + " issued", F.originsRebuilt + " rebuilt", "about " + w.n + " weeks"].forEach((x) => { if (s.indexOf(x) < 0) bad.push("LIMITS[0] lacks \"" + x + "\""); });
    const F2 = JSON.parse(JSON.stringify(F)); F2.origins = F.origins + 1; F2.originsIssued = F.originsIssued + 1; F2.targetWeeks = { from: w.from, to: w.to + 1, n: w.n + 1 };
    const R = CM.build({ root: ROOT, n: 200, inputs: { CAL: F2 } }), ids = Object.keys(R.entries), t = ids.length ? R.entries[ids[0]].basis.limits[0] : "";
    [F2.origins + " deadlines", "GW" + w.from + " to GW" + (w.to + 1), F2.originsIssued + " issued", "about " + F2.targetWeeks.n + " weeks"].forEach((x) => { if (t.indexOf(x) < 0) bad.push("an entry's first limit lacks \"" + x + "\" for a file that says so"); });
    return bad;
  };
  const b = lim(CERT, CALF);
  ok("record, limit: LIMITS[0] states the counts and the window the file holds (" + CERT.LIMITS[0].slice(0, 150) + "...), and follows a file with other counts into every entry's first limit", b.length === 0, b.join("; "));
  bites("LIMITS[0] typed with the old count", () => lim(mutant("pipeline/certainty.cjs", "const limitsFor = (F) => [sampleLimit(F)].concat(LIMITS_REST);", 'const limitsFor = (F) => ["Calibrated on one season so far: seven deadlines, GW6 to GW12. Decisions share players, so the effective sample is about seven weeks."].concat(LIMITS_REST);'), CALF).length === 0);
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
  // E-259: a Classic cup or head-to-head match is given too: neither side was chosen against the other
  return es.length > 0 && es.every((id) => { const e = R.entries[id], b = e.basis.shrink, want = /^(d-h2h-|c-h2h-|c-cup-)/.test(id) ? "given" : "searched", S2 = SH[want];
    const se = S2.seLine[Math.min(b.h, K.maxH)];
    return b && b.class === want && Math.abs(b.beta - Math.max(S2.betaFloor, S2.beta0 + S2.betaSlope * b.h)) < 6e-4 && b.se === Math.round(se * 1000) / 1000 &&
      e.basis.limits.some((x) => x.indexOf("the " + want + " class's fit") >= 0 && x.indexOf("(SE " + Math.round(se * 1000) / 1000 + ")") >= 0); }); };
ok("17 the stage: every head-to-head takes the given class, every move, wildcard path, armband and claim the searched class, and each entry's basis names its class and its shrink", prop17c(R1),
  Object.keys(R1.entries).filter((id) => R1.entries[id].ok).map((id) => id + ":" + (R1.entries[id].basis.shrink || {}).class).slice(0, 6).join(" "));
bites("a Draft head-to-head passed as a searched choice", () => prop17c(mutant("pipeline/certainty.cjs", 'game: "draft", kind: "h2h", a: me, b: opp, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given",',
  'game: "draft", kind: "h2h", a: me, b: opp, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "searched",').build({ root: ROOT, n: 1000 })));
/* E-259 (19 Dec 2026): every Classic cup and head-to-head match takes the given class too. The committed snapshot carries no
   cup or head-to-head feed until a refresh reads one, so the stage is run on the feed qa/lib_matchups.cjs plants on it, the
   matches built by the pipeline's own call; passed as a searched choice, a Classic match is caught. The entries held are
   exactly the ones the planted feed implies to the chip stop (expected()), never a floor the calendar moves (19 Dec 2026's
   review: ">= 6" went red one refresh on, and from GW20, while the chip stop is GW19, no Classic match is chanced at all). */
const LMU = require("./lib_matchups.cjs"), MUP = require(path.join(ROOT, "pipeline", "matchups.cjs"));
const MU_LIVE = (() => { try { return LMU.plantLive(read("data/live.json")); } catch (e) { return null; } })();
const MU_WANT = MU_LIVE ? LMU.expected(MU_LIVE.matchupFeed, MCE.create(MC).CFG.classicEnd).classic.slice().sort() : [];
const PRE_MU = (() => { try { const P2 = JSON.parse(JSON.stringify(PRE)); P2.matchups = MUP.matchups(MCE.create(MC), MC, MU_LIVE); return P2.matchups.classic.ok === true ? P2 : null; } catch (e) { return null; } })();
const RMU = PRE_MU ? CERT.build({ root: ROOT, n: 1000, inputs: { PRE: PRE_MU } }) : null;
const muIds = (R) => (R ? Object.keys(R.entries).filter((id) => /^c-(h2h|cup)-/.test(id) && R.entries[id].ok) : []);
const muAll = (R) => muIds(R).slice().sort().join() === MU_WANT.join();
ok("17 on the planted cup and head-to-head feed every Classic match takes the given class (" + muIds(RMU).length + " matches drawn, " + MU_WANT.length + " implied by the feed to the chip stop)", !!RMU && muAll(RMU) && prop17c(RMU),
  RMU ? (muAll(RMU) ? "" : "drawn «" + muIds(RMU).sort().join() + "» for «" + MU_WANT.join() + "»; ") + muIds(RMU).map((id) => id + ":" + (RMU.entries[id].basis.shrink || {}).class).slice(0, 4).join(" ") : "the planted feed did not build");
if (MU_WANT.length) bites("a Classic cup or head-to-head match passed as a searched choice", () => { const R = mutant("pipeline/certainty.cjs", 'entry(m.entry, { game: "classic", kind, a: myName, b, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given",',
  'entry(m.entry, { game: "classic", kind, a: myName, b, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "searched",').build({ root: ROOT, n: 1000, inputs: { PRE: PRE_MU } }); return muAll(R) && prop17c(R); });
else ok("17 no Classic match is chanced on this block (the next deadline is past the chip stop, GW" + MCE.create(MC).CFG.classicEnd + "), so there is no Classic match to pass as a searched choice", !!RMU && muIds(RMU).length === 0);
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
    // E-259: the basis also carries the match's sides and swing, so the raw twin is assigned into it
    bites("the raw figure left unnamed", () => raw(mutant("pipeline/certainty.cjs", 'basis: Object.assign(HH ? { raw: { source: "PRE.h2h.win"', 'basis: Object.assign(false ? { raw: { source: "PRE.h2h.win"').build({ root: ROOT, n: 1000 })));
  } else ok("17 PRE.h2h is not this week's match on this plan's data, so there is no raw twin to name", true);
}
// the head-to-head's alternative: the outside measurement on whole elevens (and each end of its interval) in place of the given
// class's one-week slope, recomputed here on the entry's own draws; first the same recompute with nothing swapped gives p
{ const OUT = CALF.shrink && CALF.shrink.given && CALF.shrink.given.outside, id = "d-h2h-" + next;
  // the limit prints each figure rounded and held to 1..99 (N5, N7; E-259's second read)
  const pcAlt = (x) => Math.min(99, Math.max(1, Math.round(x * 100)));
  const recompute = (e, b) => { const m = (MC.draft.matches || []).find((x) => x.gw === next && (x.a === MC.draft.me || x.b === MC.draft.me)); if (!m || !e || !e.ok) return NaN;
    const opp = m.a === MC.draft.me ? m.b : m.a, A = E.sideFromRoster(E.draftRoster(), next), B = E.sideFromRoster(E.draftRoster(opp), next), n = e.basis.n;
    // as the stage draws it since E-244: the same call scores both sides benchless too, and the week carries the bench's own effect
    const f = C.simFamily(E, next, [A, B], n, C.seedFor(next, e.basis.seed), { bench0: true }); if (!f.ok || !Array.isArray(f.scores0)) return NaN; const D = new Float64Array(n); for (let i = 0; i < n; i++) D[i] = f.scores[0][i] - f.scores[1][i];
    const be = C.benchEffectOf(f.scores[0], f.scores[1], f.scores0[0], f.scores0[1]);
    const w = C.weights(A, B), ep = {}, nf = {}, team = {}; let epDiff = 0; Object.keys(w).forEach((k) => { ep[k] = E.ep(P[k], next); nf[k] = E.fx(P[k].t, next).length; team[k] = P[k].t; epDiff += w[k] * ep[k]; });
    let s0 = 0, c0 = 0; Object.keys(P).forEach((k) => { const v = E.ep(P[k], next); if (v >= K.poolMin) { s0 += v; c0++; } });
    const K2 = JSON.parse(JSON.stringify(K)); if (b !== null) K2.shrink.given.beta0 = b;
    const wk = { h: 0, w, ep, nf, team, mbar: s0 / c0 }; if (be !== 0) wk.benchEffect = be;
    const r = C.compare({ D, sure: 0, weeks: [wk], cal: K2, epDiff, nWeeks: 1, shrink: "given" }); return r.ok ? r.p : NaN; };
  const altOk = (R) => { const e = R.entries[id], a = e && e.basis && e.basis.alt; if (!a || !OUT) return false;
    const p0 = recompute(e, null), p = recompute(e, OUT.b), lo = recompute(e, OUT.ci95[0]), hi = recompute(e, OUT.ci95[1]);
    return Math.abs(p0 - e.p) < 2e-6 && a.beta0 === OUT.b && Math.abs(a.p - p) < 2e-6 && Math.abs(a.lo - Math.min(lo, hi)) < 2e-6 && Math.abs(a.hi - Math.max(lo, hi)) < 2e-6 && a.lo <= a.p && a.p <= a.hi &&
      /outside measurement/.test(a.source) && e.basis.limits.some((x) => /outside walk-forward on whole elevens/.test(x) && x.indexOf(pcAlt(a.p) + "% (" + pcAlt(a.lo) + "–" + pcAlt(a.hi) + "%)") >= 0); };
  const e13 = R1.entries[id];
  ok("17 the head-to-head stores and prints the chance on the outside slope for whole elevens (" + (OUT && OUT.b) + ", " + (OUT && OUT.ci95.join("–")) + "): " + (e13 && e13.basis.alt ? e13.basis.alt.p + " (" + e13.basis.alt.lo + "–" + e13.basis.alt.hi + ") beside " + e13.p : "none") + ", each recomputed here on the entry's own draws", altOk(R1));
  // E-259: the Classic matches carry the same alternative, so the anchor names the Draft head-to-head's own call
  bites("the alternative left out", () => altOk(mutant("pipeline/certainty.cjs", "a: me, b: opp, ka: \"a\", kb: \"b\", approx: [\"bestXI-sides\"], shrink: \"given\", alt: givenAlt,",
    "a: me, b: opp, ka: \"a\", kb: \"b\", approx: [\"bestXI-sides\"], shrink: \"given\", alt: null,").build({ root: ROOT, n: 1000 })));
  /* E-259, the review's T2: every Classic cup and head-to-head match carries the same alternative, on the same outside
     measurement: its slope and interval, p inside its own range, the source named, and the limit sentence printing that p and
     range. The Draft check above recomputes p on the entry's own draws; a Classic match's sides are the plan's eleven and the
     opponent's held fifteen, built inside the stage, so here the alternative is held to the measurement it names. */
  const altClassic = (R) => { const ids = muIds(R); return ids.length > 0 && !!OUT && ids.every((cid) => { const e = R.entries[cid], a = e.basis && e.basis.alt;
    return isObj(a) && a.beta0 === OUT.b && JSON.stringify(a.ci95) === JSON.stringify(OUT.ci95) && [a.p, a.lo, a.hi].every((x) => typeof x === "number" && isFinite(x) && x >= 0 && x <= 1) &&
      a.lo <= a.p && a.p <= a.hi && /outside measurement/.test(a.source) &&
      e.basis.limits.some((x) => /outside walk-forward on whole elevens/.test(x) && x.indexOf(pcAlt(a.p) + "% (" + pcAlt(a.lo) + "–" + pcAlt(a.hi) + "%)") >= 0); }); };
  if (MU_WANT.length) {
    ok("17 every Classic cup and head-to-head match on the planted feed stores and prints the chance on the same outside slope (" + muIds(RMU).length + " matches)", !!RMU && altClassic(RMU),
      RMU && muIds(RMU).length ? muIds(RMU).slice(0, 3).map((cid) => { const a = RMU.entries[cid].basis.alt; return cid + " " + (a ? a.p + " (" + a.lo + "–" + a.hi + ")" : "none"); }).join("; ") : "no Classic match drawn");
    bites("the Classic matches' alternative left out", () => altClassic(mutant("pipeline/certainty.cjs", 'entry(m.entry, { game: "classic", kind, a: myName, b, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given", alt: givenAlt,',
      'entry(m.entry, { game: "classic", kind, a: myName, b, ka: "a", kb: "b", approx: ["bestXI-sides"], shrink: "given", alt: null,').build({ root: ROOT, n: 1000, inputs: { PRE: PRE_MU } })));
  } else ok("17 no Classic match is chanced on this block (past the chip stop), so no Classic alternative to hold", !!RMU && muIds(RMU).length === 0);
  /* E-259, the second read: a lopsided match never prints 0% or 100% on the outside slope (N5, N7). The planted cup tie's
     opponent is held on the legal fifteen of the lowest expected points in its week (2/5/5/3, three a club at most), so the
     chance on the outside slope rounds to 100 before the hold; its limit sentence prints 99 instead, the range held the same. */
  const LOP = (() => { if (!PRE_MU) return { why: "the planted feed did not build" }; try {
    const P2 = JSON.parse(JSON.stringify(PRE_MU)), E0 = MCE.create(MC), wk = P2.matchups.classic.weeks[0], cup = wk && (wk.matches || []).find((m) => m.kind === "cup" && m.entry);
    if (!cup) return { why: "no chanced cup tie in the plant's first week" };
    const g0 = wk.gw, need = { 1: 2, 2: 5, 3: 5, 4: 3 }, club = {}, pick = [];
    Object.keys(E0.P).map(Number).map((pid) => E0.P[pid]).filter((p) => p && need[p.p] !== undefined).map((p) => ({ p, ep: Number(E0.ep(p, g0)) || 0 }))
      .sort((x, y) => x.ep - y.ep || x.p.id - y.p.id)
      .forEach((x) => { if (pick.length < 15 && need[x.p.p] > 0 && (club[x.p.t] || 0) < 3) { pick.push(x.p.id); need[x.p.p]--; club[x.p.t] = (club[x.p.t] || 0) + 1; } });
    if (pick.length !== 15) return { why: "no legal fifteen of the lowest expected points" };
    cup.held = Object.assign({}, cup.held, { fifteen: pick, unknown: 0 });
    return { P2, id: cup.entry }; } catch (e) { return { why: "it threw: " + String(e && e.message || e).slice(0, 80) }; } })();
  const lopOk = (R) => { const e = R && LOP && R.entries[LOP.id], a = e && e.ok && e.basis && e.basis.alt; if (!isObj(a)) return false;
    const L = e.basis.limits.find((x) => /outside walk-forward on whole elevens/.test(x)) || "";
    // the premise first: unheld, the top of the range would print 100%; then no figure prints 0% or 100% and the held ones print
    const T2 = e.basis.limits.join(" ");
    return Math.round(a.hi * 100) === 100 && !/(^|[^0-9])(100|0)%/.test(L) && L.indexOf(pcAlt(a.p) + "% (" + pcAlt(a.lo) + "–" + pcAlt(a.hi) + "%)") >= 0 &&
      /of the simulations/.test(T2) && !/(^|[^0-9.])(0|100)% of the simulations/.test(T2); };
  if (MU_WANT.length && LOP && !LOP.why) {
    const RL = CERT.build({ root: ROOT, n: 1000, inputs: { PRE: LOP.P2 } }), eL = RL.entries[LOP.id], aL = eL && eL.basis && eL.basis.alt;
    ok("17 a lopsided match (the planted cup tie against the weakest legal fifteen) prints its outside-slope chance and range held to 1..99, and its share of level scores, never 0% or 100% (N5, N7)", lopOk(RL),
      aL ? LOP.id + " " + aL.p + " (" + aL.lo + "–" + aL.hi + "): " + ((eL.basis.limits.find((x) => /outside walk-forward/.test(x)) || "").match(/about [^.]*\)/) || ["no limit"])[0] : "no alternative drawn");
    bites("the outside-slope figures left unheld", () => lopOk(mutant("pipeline/certainty.cjs", "pc = (x) => Math.min(99, Math.max(1, Math.round(x * 100)));", "pc = (x) => Math.round(x * 100);").build({ root: ROOT, n: 1000, inputs: { PRE: LOP.P2 } })));
  // with a chanced cup tie the lopsided match must be planted: a plant that could not be built says why and fails (19 Dec 2026's
  // third read: the branch passed whenever the plant was missing, under a label that said no cup tie was chanced)
  } else ok(MU_WANT.length ? "17 a lopsided match is planted on the chanced cup tie" : "17 no planted cup tie is chanced on this block (past the chip stop), so no lopsided match to hold",
    !MU_WANT.length, LOP && LOP.why ? "not planted: " + LOP.why : "");
  /* the share of level scores a limit prints, on its own (a check that rested on one block's share being 0 would be
     vacuous on a block where it is 0.1): to one decimal, and at the ends "fewer than 0.1%" or "more than 99.9%", never 0% or 100% */
  const shareHeld = (f) => typeof f === "function" && f(0) === "fewer than 0.1% of" && f(0.0004) === "fewer than 0.1% of" && f(0.001) === "0.1% of" &&
    f(0.023) === "2.3% of" && f(0.9994) === "99.9% of" && f(0.9996) === "more than 99.9% of" && f(1) === "more than 99.9% of";
  ok("17 a limit's share of level scores prints to one decimal, and at the ends as fewer than 0.1% or more than 99.9%, never 0% or 100% (N5)", shareHeld(CERT.shareOf),
    typeof CERT.shareOf === "function" ? [0, 0.023, 1].map((x) => CERT.shareOf(x)).join(" · ") : "no shareOf exported");
  bites("a share printed as 0% or 100%", () => shareHeld(mutant("pipeline/certainty.cjs", 'return v <= 0 ? "fewer than 0.1% of" : v >= 100 ? "more than 99.9% of" : v + "% of"; };', 'return v + "% of"; };').shareOf));
  /* and each site prints the share its own match kept (basis.draws) through shareOf (19 Dec 2026's third read: only the cup tie's
     sentence was read, so the Draft head-to-head's, a league match's and a knockout round's could each have printed "0% of the
     simulations" with every check green). Each kind is held where the block chances one; each site's own mutant bites. */
  const SHARE_RE = /it happens in (.*?) the simulations/;
  const dIds = (R) => Object.keys(R.entries).filter((id) => /^d-h2h-/.test(id) && R.entries[id].ok);
  const shareSites = (Rc, Rd) => { const out = { cup: 0, ko: 0, league: 0, draft: 0, bad: [] };
    const look = (R, ids, kindOf) => ids.forEach((id) => { const e = R.entries[id]; if (!e || !e.ok) return;
      const k = kindOf(e), L = (e.basis.limits || []).find((x) => SHARE_RE.test(x)); out[k]++;
      if (typeof e.basis.draws !== "number" || !L || SHARE_RE.exec(L)[1] !== CERT.shareOf(e.basis.draws)) out.bad.push(id + " «" + (L ? SHARE_RE.exec(L)[1] : "no sentence") + "» for " + e.basis.draws); });
    if (Rc) look(Rc, muIds(Rc), (e) => (e.kind === "cup" ? "cup" : e.basis.match && e.basis.match.knockout ? "ko" : "league"));
    if (Rd) look(Rd, dIds(Rd), () => "draft");
    return out; };
  const shareAll = (Rc, Rd) => { const s = shareSites(Rc, Rd);
    return s.bad.length === 0 && (MU_WANT.length ? s.cup > 0 && s.ko > 0 && s.league > 0 : true) && (dIds(R1).length ? s.draft > 0 : true); };
  { const s = shareSites(RMU, R1);
    ok("17 each match prints the share of level scores it kept through shareOf: a cup tie " + s.cup + ", knockout rounds " + s.ko + ", league matches " + s.league + ", Draft head-to-heads " + s.draft +
      (MU_WANT.length ? "" : " (no Classic match is chanced past the chip stop)") + (dIds(R1).length ? "" : " (no Draft head-to-head is drawn: " + ((R1.entries["d-h2h-" + next] || {}).why || "no entry for GW" + next) + ")"), shareAll(RMU, R1),
      s.bad.join("; ") || "every sentence is shareOf of its own share"); }
  const unheld = (anchor, tail) => [anchor, "(drawShare * 100).toFixed(2) + \"% of\"" + tail];
  if (MU_WANT.length) {
    [["the cup tie's", "shareOf(drawShare)) + \" the simulations): the cup settles it", ") + \" the simulations): the cup settles it"],
     ["a knockout round's", "shareOf(drawShare)) + \" the simulations): a knockout round has no draw", ") + \" the simulations): a knockout round has no draw"],
     ["a league match's", "shareOf(drawShare)) + \" the simulations); the league gives three points", ") + \" the simulations); the league gives three points"]].forEach(([what, anchor, tail]) => {
      bites(what + " share printed without shareOf", () => shareAll(mutant("pipeline/certainty.cjs", anchor, unheld(anchor, tail)[1]).build({ root: ROOT, n: 1000, inputs: { PRE: PRE_MU } }), R1)); });
  }
  /* Each site's bite reads the other game's block beside it as it stands, so only the mutated site can turn it red, and a control,
     the same build with the anchor put back unchanged, holds the property, so the red is the mutation's own (19 Dec 2026's fourth
     read: the Draft site's bite read no Classic block, so while a Classic match was chanced it was red before any Draft sentence
     was read). */
  if (MU_WANT.length) { const A0 = "shareOf(drawShare)) + \" the simulations): the cup settles it";
    ok("17 control: the Classic share sites rebuilt unchanged hold the property beside the committed Draft block",
      shareAll(mutant("pipeline/certainty.cjs", A0, A0).build({ root: ROOT, n: 1000, inputs: { PRE: PRE_MU } }), R1)); }
  const DRAFT_SHARE = "\" (it happens in \" + shareOf(drawShare) + \" the simulations).\")";
  if (dIds(R1).length) {
    ok("17 control: the Draft share site rebuilt unchanged holds the property beside the planted Classic block",
      shareAll(RMU, mutant("pipeline/certainty.cjs", DRAFT_SHARE, DRAFT_SHARE).build({ root: ROOT, n: 1000 })));
    bites("the Draft head-to-head's share printed without shareOf", () => shareAll(RMU, mutant("pipeline/certainty.cjs", DRAFT_SHARE,
      "\" (it happens in \" + (drawShare * 100).toFixed(2) + \"% of the simulations).\")").build({ root: ROOT, n: 1000 })));
  }
}
/* The stage's why when no Draft head-to-head is left (19 Dec 2026's fourth read: E-259's two whys were read by no check): planted
   on copies of the block with his unfinished head-to-heads taken out, one with a re-draft to come and one with none left, so it
   holds whatever the calendar; the why never reaches the page (a failed entry draws nothing), but it is the stage's own record. */
{ const strip = (rd) => { const M = JSON.parse(JSON.stringify(MC)); M.draft.matches = (M.draft.matches || []).filter((m) => m.fin || (m.a !== M.draft.me && m.b !== M.draft.me));
    M.draft.league.redraft = rd; return M; };
  const RD_TO = Math.min(38, next + 2), M_SOON = strip({ at: "2027-01-05T20:00:00Z", fromGw: RD_TO, done: false, order: "rank" }), M_NONE = strip(null);
  const whyOf = (Cx, M) => { const e = Cx.build({ root: ROOT, n: 1000, inputs: { MC: M } }).entries["d-h2h-" + next]; return e && !e.ok ? e.why : "drawn"; };
  const leftHeld = (Cx) => whyOf(Cx, M_SOON) === "no head-to-head left before the re-draft (GW" + (RD_TO - 1) + ")" && whyOf(Cx, M_NONE) === "no head-to-head left this season";
  ok("17 with no Draft head-to-head left the stage says why: before the re-draft while one is to come, this season once none is (" + whyOf(CERT, M_SOON) + "; " + whyOf(CERT, M_NONE) + ")", leftHeld(CERT));
  bites("the season's why dropped (always before the re-draft)", () => leftHeld(mutant("pipeline/certainty.cjs",
    'isO(DR.league) && isO(DR.league.redraft) ? "no head-to-head left before the re-draft (GW" + dEnd + ")" : "no head-to-head left this season"',
    '"no head-to-head left before the re-draft (GW" + dEnd + ")"'))); }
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
   does; and it is drawn in a family of its own, so with or without it every other entry is the same to the last digit.
   Restated 11 Dec 2026 (E-193, E-237's rule): the rule is held on the block as it is (today: no such path, so no entry and
   nothing else moved by one) and, once the chip is played, on the plan with the path planted (BB above), so the entry's own
   rules and their mutations keep biting after the state they were written for has passed. */
{
  const prop19 = (Cx, PL) => {
    const BBN = PL.timing && PL.timing.bbNow, IN = (pl) => ({ PLAN: pl });
    const P2 = clone(PL); if (P2.timing) delete P2.timing.bbNow;
    const A = Cx.build({ root: ROOT, n: 2000, inputs: IN(PL) }), B = Cx.build({ root: ROOT, n: 2000, inputs: IN(P2) }), e = A.entries["c-bb-now"];
    if ("c-bb-now" in B.entries || "c-bb-now-season" in A.entries) return false;
    if (!Object.keys(B.entries).every((id) => JSON.stringify(B.entries[id]) === JSON.stringify(A.entries[id]))) return false;
    if (!BBN) return !e && Object.keys(A.entries).length === Object.keys(B.entries).length;
    const gap = BBN.total - PL.plan.total, weeks = PL.plan.weeks.map((w) => w.gw);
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
    const P3 = clone(PL); P3.timing.bbNow.weeks[0].chip = null;
    const x = Cx.build({ root: ROOT, n: 2000, inputs: IN(P3) }).entries["c-bb-now"];
    const benchEp = (() => { const E0 = MCE.create(MC); return bench.reduce((s, i) => s + (E0.P[i] ? E0.ep(E0.P[i], w0.gw) : 0), 0); })();
    return !!x && x.ok === true && benchEp > 4 && x.favours === "b" && x.meanSim < 0 && x.meanEp < 0 && Math.abs((e.meanEp - x.meanEp) - benchEp) < 0.5 * benchEp && e.meanSim - x.meanSim > 0.5 * benchEp;
  };
  const say19 = (PL, e) => { const BBN = PL.timing && PL.timing.bbNow;
    return BBN ? "it does: " + (e && e.ok ? Math.floor(Math.max(e.p, 1 - e.p) * 100) + "% for " + (e.favours === "a" ? e.a : e.b) + ", " + e.word + ", expected gap " + e.meanEp + " against the plans' " + (Math.round((BBN.total - PL.plan.total) * 100) / 100) : "not ok") : "it does not"; };
  ok("19 Bench Boost now has an entry exactly when the plan carries that path (" + say19(PLAN, R1.entries["c-bb-now"]) + "), a Classic chip-timing entry over the plan's weeks, and every other entry is the same with or without it", prop19(CERT, PLAN));
  if (!BB.PL) console.log("SKIP 19 with a Bench Boost now path (the entry's own rules and their mutations): " + BB.why);
  else {
    const PL = BB.PL, BBN = PL.timing.bbNow, on = BB.planted ? " (planted plan)" : "";
    if (BB.planted) ok("19 with " + BB.why + " (" + say19(PL, safe(() => CERT.build({ root: ROOT, n: 2000, inputs: { PLAN: PL } }).entries["c-bb-now"])) + "): the entry is there, its expected gap is the two paths' own, its limits say the bench's flags and where the comparison stops, the path without its chip is plainly worse, and every other entry is the same with or without it", prop19(CERT, PL));
    bites("Bench Boost now and the plan reversed in its entry" + on, () => prop19(mutant("pipeline/certainty.cjs", 'kind: "chip-timing", a, b: planLabel, ka: "bbNow", kb: "plan"', 'kind: "chip-timing", a, b: planLabel, ka: "plan", kb: "bbNow"'), PL));
    /* Drawn inside the wildcard family, the path moves the figures drawn there only when it changes what the engine draws:
       the engine deals each draw's random numbers player by player, over the players the family's sides field, so a path
       that fields no one new in any week leaves every draw as it was. The mutation is asserted at the entries where the
       path brings a player the family does not field; rule 13d holds it at the engine in every state. */
    const fifteen = (w) => w.xi.concat(w.bench || [], w.gk2 ? [w.gk2] : []);
    const brings = BBN.weeks.filter((w) => { const fam = new Set(); [PL.plan].concat(["nowFh", "now", "latest", "never"].map((q) => PL.timing[q])).filter((q) => q && Array.isArray(q.weeks)).forEach((q) => { const x = q.weeks.find((y) => y.gw === w.gw); if (x) fifteen(x).forEach((i) => fam.add(i)); });
      return fifteen(w).some((i) => !fam.has(i)); }).map((w) => w.gw);
    if (brings.length) bites("Bench Boost now drawn inside the wildcard family, moving every figure drawn there" + on + " (it fields a player the family does not in GW" + brings.join(", GW") + ")", () => prop19(mutant("pipeline/certainty.cjs", "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; });",
      "gwsPlan.forEach((g) => { famSides[g] = { plan: planSides[g].side }; const wz = isO(T.bbNow) && Array.isArray(T.bbNow.weeks) ? T.bbNow.weeks.find((x) => x.gw === g) : null, sz = wz ? pathSide(wz) : null; if (sz) famSides[g].zz = sz.side; });"), PL));
    else console.log("SKIP mutation 19: Bench Boost now drawn inside the wildcard family, moving every figure drawn there" + on + " — this path fields no player the wildcard family's paths do not field the same week, so drawing it there changes no draw and no entry; the mutant is held at the engine by rule 13d above, where it goes red");
    bites("the bench boost week of that path scored as an eleven" + on, () => prop19(mutant("pipeline/certainty.cjs", "BBN.weeks.forEach((w) => { const s = pathSide(w);", "BBN.weeks.forEach((w) => { const s = pathSide(Object.assign({}, w, { chip: null }));"), PL));
    { const MC2 = JSON.parse(JSON.stringify(MC)), b0 = (BBN.weeks[0].bench || [])[0], nb = (MC.players.find((q) => q.id === b0) || {}).n; MC2.players.forEach((q) => { if (q.id === b0) { q.st = "d"; q.cop = 75; } });
      const e2 = CERT.build({ root: ROOT, n: 500, inputs: { MC: MC2, PLAN: PL } }).entries["c-bb-now"];
      ok("19 with a flag planted on the bench Bench Boost now would boost (" + nb + ", doubtful at 75%), its limit names him and says the bench carries a flag today" + on, !!e2 && e2.ok && e2.basis.limits.some((l) => /carries a flag today/.test(l) && l.indexOf(nb) >= 0) && !e2.basis.limits.some((l) => /carries no flag today/.test(l))); }
    bites("the limit that says the bench carries no flag printed whatever the flags are" + on, () => { const MC2 = JSON.parse(JSON.stringify(MC)), b0 = (BBN.weeks[0].bench || [])[0]; MC2.players.forEach((q) => { if (q.id === b0) { q.st = "d"; q.cop = 75; } });
      const R = mutant("pipeline/certainty.cjs", '(flagged.length ? "The bench this path would boost carries a flag today ("', '(false ? "The bench this path would boost carries a flag today ("').build({ root: ROOT, n: 500, inputs: { MC: MC2, PLAN: PL } }), e = R.entries["c-bb-now"];
      return !!e && e.ok && e.basis.limits.some((l) => /carries a flag today/.test(l)); });
  }
}

finish();
