/* src/mc_certainty.js — how sure a decision is: the chance one option beats the other, with its range and its basis.
 *
 * WHAT IT IS
 *   Pure functions over numbers the engine has already drawn. A decision compares option a with option b over some
 *   gameweeks. The engine scores both options on the same scoreline draws (common random numbers), and the difference
 *   per draw, summed over the weeks, is D. Two things the draws do not hold are then added once, analytically:
 *     - the discrimination slope beta: across GW6-12 a one-point edge in expected points delivered beta0 of a point
 *       next week (the constants file holds the figure and its SE), less further out, so the mean of D is shrunk
 *       towards what the record says it delivers; the slope is read by the decision's class ("searched" when one
 *       option was chosen by a search, "given" for two sides nobody searched against each other). The edge it is
 *       charged on is the rated gap of the differing players plus the bench's own effect (E-244, modelError): the
 *       record was fitted on one-man sides with no bench, and where a substitute comes on for a starter who does not
 *       play (or the vice takes the armband) the draws hold points the rated gap does not see. That part is measured
 *       as the difference between two scorings of the same sides on the same draws, with the bench and with none
 *       (simFamily's bench0, benchEffectOf); with nothing to stand in it is exactly 0 and the edge is the rated gap,
 *       the fit as made. How far the bench's part should be shrunk is the model's own: the record holds no benches;
 *     - model error: the spread the simulation lacks (the constants file's coverage80 shows how far short the bare 80%
 *       ranges fell over one week and over three), split into a team part and a player part, each with a week-only
 *       and a persistent piece.
 *   A player both options field the same way has weight 0 and cancels exactly. Sure points (a -4 hit) shift D and are
 *   never scaled.
 *   The constants come from data/certainty_cal.json (pipeline/certainty_cal.cjs rebuilds them from git history).
 *
 * WHAT IT RETURNS
 *   p      = P(D > 0) + half of P(D = 0), after calibration: the chance a is the better call. Stored unclamped; a
 *            printed figure is clamped to 1%..99%.
 *   pRaw   = the same share from the bare draws. Stored for comparison, never the headline: over three-week sums the bare
 *            draws scored worse than a coin flip on the record.
 *   mean, p10, p50, p90, sd of D with the model error in; meanSim, sdSim from the draws alone; sdModel the model part;
 *   mcSe the Monte Carlo standard error of p.
 *
 * WHAT IT IS NOT
 *   Not bundled into the app (build.cjs does not read it): pipeline/certainty.cjs runs it and writes PRE.certainty.
 *   It never adds a Classic number to a Draft number: every comparison is inside one game (N3).
 *   Every export is total: junk in gives { ok: false, why } or a neutral value, never a throw and never NaN.
 */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.MCCertainty = factory(); })(typeof self !== "undefined" ? self : this, function () {
"use strict";

const SCALE = [0.60, 0.75, 0.90, 0.97];
const WORDS = ["coin flip", "leaning", "likely", "very likely", "near certain"];
const BASE_SEED = 20261201, SEED_STEP = 7919;

function isO(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function fin(v) { return typeof v === "number" && isFinite(v); }
function num(v, d) { return fin(v) ? v : d; }
function isArr(v) { return Array.isArray(v) || (typeof Float64Array !== "undefined" && v instanceof Float64Array); }

/* The normal distribution function, Abramowitz and Stegun 26.2.17 (error under 7.5e-8). Phi(-x) is 1 - Phi(x) by
   construction, so swapping a and b gives exactly 1 - p. */
function phiPos(x) {
  const t = 1 / (1 + 0.2316419 * x), d = 0.3989422804014327 * Math.exp(-0.5 * x * x);
  return 1 - d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
}
function phi(x) {
  if (typeof x !== "number" || x !== x) return 0.5;
  if (x === Infinity) return 1; if (x === -Infinity) return 0;
  if (x === 0) return 0.5;                  // exactly: a tie is half, and swapping a and b gives exactly 1 - p
  return x > 0 ? phiPos(x) : 1 - phiPos(-x);
}

function idOf(v) { return isO(v) ? (fin(v.id) ? v.id : null) : fin(v) ? v : null; }
function ids(list) { return isArr(list) ? Array.from(list).map(idOf) : null; }

/* The key two sides are ordered by. Two sides with the same key are the same choice: the same eleven, the same bench in
   the same order, the same second keeper, the same armband. "" for anything that is not a side. */
function sideKey(side) {
  try {
    if (!isO(side)) return "";
    const xi = ids(side.xi); if (!xi || !xi.length || xi.some((x) => x === null)) return "";
    const bench = side.bench == null ? [] : ids(side.bench); if (!bench || bench.some((x) => x === null)) return "";
    return JSON.stringify([xi.slice().sort((a, b) => a - b), bench, idOf(side.benchGk), idOf(side.captain), idOf(side.vice), side.tc === true]);
  } catch (e) { return ""; }
}

/* What each player counts for in a side: 1 in the eleven (all fifteen on a bench boost, which a side carries as its
   eleven), 2 with the armband, 3 with the triple captain, 0 on the bench. The vice and the bench enter only through the
   draws (automatic substitutions), never the model-error term: a stated approximation. */
function mults(side) {
  const m = {}; if (!isO(side)) return m;
  (ids(side.xi) || []).forEach((id) => { if (id !== null) m[id] = 1; });
  const c = idOf(side.captain); if (c !== null && m[c]) m[c] += side.tc === true ? 2 : 1;
  return m;
}
/* weights(a, b): { id: mult in a - mult in b } for every player whose weight is not 0. */
function weights(a, b) {
  try {
    const ma = mults(a), mb = mults(b), w = {};
    Object.keys(ma).concat(Object.keys(mb)).forEach((k) => { const v = (ma[k] || 0) - (mb[k] || 0); if (v !== 0) w[k] = v; });
    return w;
  } catch (e) { return {}; }
}

/* The seed of gameweek gw's draws: fixed, so the same data gives the same figures. */
function seedFor(gw, base) { const b = fin(base) ? base : BASE_SEED, g = fin(gw) ? gw : 0; return (b + SEED_STEP * g) >>> 0; }

/* A side as it stands with nothing behind its eleven: no bench, no second keeper, no vice. A starter who does not play
   scores 0 and the armband does not pass. This is the side as the record measured players (one-man sides, no bench). */
function benchless(side) { return isO(side) ? Object.assign({}, side, { bench: [], benchGk: null, vice: null }) : side; }

/* One engine call scores every distinct side of a family on the same draws. The sides go in sorted by key, because the
   engine deals random numbers in side order: scoring [a, b] and [b, a] would otherwise be different draws. Sides with
   the same key share one array; a family with one distinct side needs no call (every difference is exactly 0).
   opts.bench0 (E-244): the same call also scores each distinct side benchless (see benchless), appended after the sides
   themselves. The copies bring no player the sides do not, so the engine deals exactly the random numbers it deals
   without them: the sides' own scores are byte for byte what they are without the copies, and each copy is scored on
   the same scorelines and the same minutes as its side. (A second call on the same seed would not do: the engine deals
   numbers to the players it is handed, so dropping the bench players changes every draw after the first.)
   Returns { ok, scores: [Float64Array per input side], scores0 (with opts.bench0): [Float64Array per input side], calls } . */
function simFamily(E, gw, sides, n, seed, opts) {
  try {
    if (!isO(E) || typeof E.simulate !== "function") return { ok: false, why: "no engine" };
    if (!fin(gw) || !Array.isArray(sides) || !sides.length) return { ok: false, why: "no sides" };
    const N = fin(n) && n >= 1 ? Math.floor(n) : 0; if (!N) return { ok: false, why: "no draws" };
    const keys = sides.map(sideKey); if (keys.some((k) => !k)) return { ok: false, why: "a side is not a legal side" };
    const uniq = Array.from(new Set(keys)).sort();
    const b0 = isO(opts) && opts.bench0 === true;
    if (uniq.length < 2) { const z = new Float64Array(N), out = { ok: true, scores: sides.map(() => z), calls: 0 }; if (b0) out.scores0 = sides.map(() => z); return out; }
    const sided = uniq.map((k) => sides[keys.indexOf(k)]), U = uniq.length;
    const bySide = b0 ? sided.concat(sided.map(benchless)) : sided;
    const S = E.simulate(gw, bySide, N, fin(seed) ? seed : seedFor(gw));
    if (!Array.isArray(S) || S.length !== bySide.length) return { ok: false, why: "the engine returned no draws" };
    const out = { ok: true, scores: keys.map((k) => S[uniq.indexOf(k)]), calls: 1 };
    if (b0) out.scores0 = keys.map((k) => S[U + uniq.indexOf(k)]);
    return out;
  } catch (e) { return { ok: false, why: "simulation failed: " + String(e && e.message || e) }; }
}

/* The bench's own effect on one week's difference a - b (E-244): the mean over the draws of the difference with the bench
   in place less the difference with none (benchless), both on the same draws. Where no substitution and no vice is in
   play on either side, the two differences are equal draw by draw and this is exactly 0. 0 for anything unusable. */
function benchEffectOf(SA, SB, SA0, SB0) {
  try {
    if (![SA, SB, SA0, SB0].every(isArr)) return 0;
    const n = SA.length; if (!n || SB.length !== n || SA0.length !== n || SB0.length !== n) return 0;
    let s = 0; for (let i = 0; i < n; i++) s += (SA[i] - SB[i]) - (SA0[i] - SB0[i]);
    const m = s / n; return fin(m) && m !== 0 ? m : 0;
  } catch (e) { return 0; }
}

/* The calibration constants, checked. Anything missing or not a number refuses: a half-read table would print a wrong
   certainty with a straight face. */
const CAL_KEYS = ["beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope", "TP", "TW", "PP", "W0", "W1", "restBeta", "restSeBeta", "maxH"];
function calOk(cal) { return isO(cal) && CAL_KEYS.every((k) => fin(cal[k])) && cal.TP >= 0 && cal.TW >= 0 && cal.PP >= 0 && cal.W0 >= 0 && cal.W1 >= 0; }

/* The edge shrink a decision takes, by its class (data/certainty_cal.json constants.shrink):
     "searched"  one option was chosen by a search or on expected points (a plan against holding, a transfer, a wildcard
                 path, an armband, a claim)
     "given"     two sides nobody searched against each other (a Draft head-to-head between two rosters as they stand)
   No class named: the top-level figures (the searched fit, as every caller before the split used). A class named that
   the constants do not carry is refused, never filled in from the other class.
   A class may carry seLine, the week-jackknife SE of its fitted line at each horizon 0..maxH: the jackknife errors bend
   upward with h, so a straight line through them runs under the measured SE one week ahead. Where seLine is there it is
   the SE used (seAt); a seLine that is there but not maxH + 1 finite non-negative numbers refuses the class. */
const SHRINK_KEYS = ["beta0", "betaSlope", "betaFloor", "seBeta0", "seBetaSlope"];
function shrinkOf(cal, cls) {
  if (cls === undefined || cls === null) return { cls: null, beta0: cal.beta0, betaSlope: cal.betaSlope, betaFloor: cal.betaFloor, seBeta0: cal.seBeta0, seBetaSlope: cal.seBetaSlope };
  if (cls !== "searched" && cls !== "given") return null;
  const S = isO(cal.shrink) && isO(cal.shrink[cls]) ? cal.shrink[cls] : null;
  if (!S || !SHRINK_KEYS.every((k) => fin(S[k]))) return null;
  const out = { cls, beta0: S.beta0, betaSlope: S.betaSlope, betaFloor: S.betaFloor, seBeta0: S.seBeta0, seBetaSlope: S.seBetaSlope };
  if (S.seLine !== undefined) {
    if (!Array.isArray(S.seLine) || !fin(cal.maxH) || S.seLine.length !== cal.maxH + 1 || !S.seLine.every((x) => fin(x) && x >= 0)) return null;
    out.seLine = S.seLine.slice();
  }
  return out;
}
/* The SE of a class's edge shrink h weeks ahead: its seLine at min(h, maxH) where it carries one, else the straight line. */
function seAt(SK, h, maxH) {
  if (Array.isArray(SK.seLine) && fin(maxH)) { const i = Math.max(0, Math.min(Math.round(h), maxH)); if (fin(SK.seLine[i])) return SK.seLine[i]; }
  return SK.seBeta0 + SK.seBetaSlope * h;
}

/* The model error the draws lack, for weeks = [{ h, w: {id: weight}, ep: {id: expected points}, nf: {id: fixtures},
   team: {id: team}, mbar, benchEffect }]. A player with no fixture that week counts for nothing. cls is the decision's
   shrink class (see shrinkOf). Returns { ok, shift, V, differing, extrapolated, shrink, benchEffect } where shift moves
   the mean of D and V is its added variance.
   THE EDGE THE SLOPE IS CHARGED ON (E-244). The record fitted actual = simulated + (beta - 1)(rating - mbar) on one-man
   sides with no bench, so each week's rated edge is c = sum of w (ep - mbar nf) over the differing players. A side with a
   bench gets more than its eleven's ratings: when a starter does not play the draws bring a substitute on (and the vice
   takes the armband), and c does not see it. benchEffect is that part, measured in the draws as a difference of two
   draws of the same sides on the same scorelines (benchEffectOf), and the slope and its SE are charged on c + benchEffect.
   Where nothing stands in, benchEffect is exactly 0 and the edge is c, the fit as made. Absent or not a number means 0,
   so a caller that does not measure it gets the rated edge alone, as before. The bench's part is the model's own: the
   record holds no benches, so how far it should be shrunk is untested; it is shrunk like the rated edge. */
function modelError(weeks, cal, cls) {
  try {
    if (!calOk(cal)) return { ok: false, why: "no calibration constants" };
    if (!Array.isArray(weeks)) return { ok: false, why: "no weeks" };
    const SK = shrinkOf(cal, cls); if (!SK) return { ok: false, why: "no edge shrink for the class " + String(cls) + " in the calibration constants" };
    let shift = 0, sbe = 0, V = 0, bench = 0, extrapolated = false; const per = {}, perTeam = {}, diff = new Set();
    for (const wk of weeks) {
      if (!isO(wk) || !isO(wk.w) || !fin(wk.h) || wk.h < 0) return { ok: false, why: "a week is not described" };
      const h = wk.h, beta = Math.max(SK.betaFloor, SK.beta0 + SK.betaSlope * h), se = seAt(SK, h, cal.maxH), W = h === 0 ? cal.W0 : cal.W1;
      if (h > cal.maxH) extrapolated = true;
      const mbar = num(wk.mbar, 0), teamW = {}, teamNf = {}; let c = 0;
      for (const id of Object.keys(wk.w)) {
        const w = wk.w[id], nf = isO(wk.nf) ? wk.nf[id] : 0;
        if (!fin(w) || w === 0) continue;
        if (!fin(nf) || nf <= 0) continue;
        const ep = isO(wk.ep) && fin(wk.ep[id]) ? wk.ep[id] : 0, t = isO(wk.team) ? wk.team[id] : undefined, tk = t === undefined || t === null ? "?" + id : String(t);
        diff.add(id);
        c += w * (ep - mbar * nf);
        V += W * w * w * nf;
        teamW[tk] = (teamW[tk] || 0) + w; teamNf[tk] = Math.max(teamNf[tk] || 0, nf);
        per[id] = (per[id] || 0) + w * nf; perTeam[tk] = (perTeam[tk] || 0) + w * nf;
      }
      Object.keys(teamW).forEach((tk) => { V += cal.TW * teamNf[tk] * teamW[tk] * teamW[tk]; });
      const be = fin(wk.benchEffect) ? wk.benchEffect : 0;
      if (be !== 0) { c += be; bench += be; }
      shift += (beta - 1) * c; sbe += se * c;
    }
    Object.keys(per).forEach((id) => { V += cal.PP * per[id] * per[id]; });
    Object.keys(perTeam).forEach((tk) => { V += cal.TP * perTeam[tk] * perTeam[tk]; });
    V += sbe * sbe;
    if (!fin(V) || !fin(shift) || V < 0) return { ok: false, why: "model error did not compute" };
    return { ok: true, shift, V, differing: diff.size, extrapolated, shrink: SK, benchEffect: bench };
  } catch (e) { return { ok: false, why: "model error failed: " + String(e && e.message || e) }; }
}

function meanVar(D) { const n = D.length; let m = 0; for (let i = 0; i < n; i++) m += D[i]; m /= n; let v = 0; for (let i = 0; i < n; i++) v += (D[i] - m) * (D[i] - m); return { m, v: n > 1 ? v / n : 0 }; }
function empQ(sorted, q) { const n = sorted.length; const i = Math.min(n - 1, Math.max(0, (n - 1) * q)), lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }

/* The mixture of the draws with a normal error of SD sig around each: p, its Monte Carlo SE and the quantiles. With
   sig = 0 it is the draws themselves, ties counted half. */
function mixture(D, off, sig, qs) {
  const n = D.length; let s = 0, s2 = 0, mn = Infinity, mx = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = D[i] + off, t = sig > 0 ? phi(x / sig) : x > 0 ? 1 : x < 0 ? 0 : 0.5;
    s += t; s2 += t * t; if (D[i] < mn) mn = D[i]; if (D[i] > mx) mx = D[i];
  }
  const p = s / n, mcSe = n > 1 ? Math.sqrt(Math.max(0, s2 / n - p * p) / n) : 0, q = {};
  if (sig > 0) {
    qs.forEach((qq) => {
      let lo = mn + off - 6 * sig, hi = mx + off + 6 * sig;
      for (let it = 0; it < 50; it++) { const mid = (lo + hi) / 2; let F = 0; for (let i = 0; i < n; i++) F += phi((mid - D[i] - off) / sig); if (F / n < qq) lo = mid; else hi = mid; }
      q[qq] = (lo + hi) / 2;
    });
  } else {
    const a = Float64Array.from(D, (x) => x + off).sort();
    qs.forEach((qq) => { q[qq] = empQ(a, qq); });
  }
  return { p, mcSe, q };
}
function tiesHalf(D, add) { let s = 0; for (let i = 0; i < D.length; i++) { const x = D[i] + add; s += x > 0 ? 1 : x < 0 ? 0 : 0.5; } return s / D.length; }

/* compare(spec): spec = { D: per-draw difference a - b summed over the weeks (or null with rest only), sure: points
   certain on a's side minus b's (hits), weeks: the model-error descriptors (see modelError; required with D, [] for
   none), cal, epDiff: the
   summed expected-points difference, rest (optional, see compareTotals), shrink: the edge shrink's class ("searched"
   or "given"; none named takes the top-level searched fit) }.
   Returns { ok, p, pRaw, favours, word, beyondRecord, mean, meanSim, meanEp, p10, p50, p90, sd, sdSim, sdModel, mcSe,
   differing, approx: [] } or { ok: false, why }. */
function compare(spec) { return compareTotals(spec); }

/* compareTotals(spec): as compare, and when spec.rest = { dRest, nRest, tolA, tolB, sdWeek } carries a later horizon
   known only as solved totals (GW20-38), that part is a normal approximation added to every draw:
     D_rest ~ Normal(restBeta * dRest, nRest * sdWeek^2 + (restSeBeta * dRest)^2 + (tolA^2 + tolB^2) / 3)
   sdWeek is one week's SD of D from the simulated window (sim and model). With no window draws (spec.D null), the
   window is spec.window = { mean, sd } taken as normal. Flagged "normal-rest". */
function compareTotals(spec) {
  try {
    if (!isO(spec)) return { ok: false, why: "nothing to compare" };
    const cal = spec.cal; if (!calOk(cal)) return { ok: false, why: "no calibration constants" };
    if (!fin(cal.maxTested)) return { ok: false, why: "no edge of the record (maxTested) in the calibration constants" };
    const sure = spec.sure === undefined ? 0 : spec.sure; if (!fin(sure)) return { ok: false, why: "sure points are not a number" };
    const R = spec.rest === undefined || spec.rest === null ? null : spec.rest;
    if (R !== null && !(isO(R) && fin(R.dRest) && fin(R.nRest) && R.nRest >= 0 && fin(R.tolA) && fin(R.tolB) && fin(R.sdWeek) && R.sdWeek >= 0)) return { ok: false, why: "the later horizon is not described" };
    let D = spec.D;
    if (D === null || D === undefined) {
      if (R === null || !isO(spec.window) || !fin(spec.window.mean) || !fin(spec.window.sd) || spec.window.sd < 0) return { ok: false, why: "no draws" };
      D = null;
    } else {
      if (!isArr(D) || D.length < 2) return { ok: false, why: "no draws" };
      for (let i = 0; i < D.length; i++) if (!fin(D[i])) return { ok: false, why: "a draw is not a number" };
    }
    if (D && !Array.isArray(spec.weeks)) return { ok: false, why: "no weeks to add the model error to (an empty list says there are none)" };
    const ME = D ? modelError(spec.weeks, cal, spec.shrink) : (shrinkOf(cal, spec.shrink) ? { ok: true, shift: 0, V: 0, differing: 0, extrapolated: false } : { ok: false, why: "no edge shrink for the class " + String(spec.shrink) + " in the calibration constants" });
    if (!ME.ok) return { ok: false, why: ME.why };
    const approx = [];
    let Dw = D, off = ME.shift + sure, V = ME.V, rawSig = 0, rawAdd = sure;
    if (!D) {                                  // the window known only as a normal: one exact point and a normal spread
      Dw = new Float64Array([0, 0]); off = spec.window.mean + sure; V = spec.window.sd * spec.window.sd; rawAdd = sure + spec.window.mean;
    }
    const sim = meanVar(Dw);
    if (R !== null) {
      const Vr = R.nRest * R.sdWeek * R.sdWeek + Math.pow(cal.restSeBeta * R.dRest, 2) + (R.tolA * R.tolA + R.tolB * R.tolB) / 3;
      off += cal.restBeta * R.dRest; V += Vr; rawAdd += R.dRest;
      rawSig = Math.sqrt(Math.max(0, R.nRest * (D ? sim.v / Math.max(1, num(spec.nWeeks, 1)) : 0)));
      approx.push("normal-rest");
    }
    if (ME.extrapolated || (R !== null && R.nRest > 0)) approx.push("beta-extrapolated");
    const sig = Math.sqrt(Math.max(0, V));
    const M = mixture(Dw, off, sig, [0.1, 0.5, 0.9]);
    const pRaw = rawSig > 0 ? mixture(Dw, rawAdd, rawSig, []).p : tiesHalf(Dw, rawAdd);
    const p = M.p, qf = Math.max(p, 1 - p);
    const out = {
      ok: true, p, pRaw, favours: p >= 0.5 ? "a" : "b", word: verbal(p), beyondRecord: qf > cal.maxTested,
      mean: sim.m + off, meanSim: sim.m + rawAdd, meanEp: fin(spec.epDiff) ? spec.epDiff + sure + (R !== null ? R.dRest : 0) : null,
      p10: M.q[0.1], p50: M.q[0.5], p90: M.q[0.9], sd: Math.sqrt(sim.v + V), sdSim: Math.sqrt(sim.v), sdModel: sig, mcSe: D ? M.mcSe : 0,
      differing: ME.differing, approx
    };
    for (const k of Object.keys(out)) if (typeof out[k] === "number" && !fin(out[k])) return { ok: false, why: k + " did not compute" };
    return out;
  } catch (e) { return { ok: false, why: "comparison failed: " + String(e && e.message || e) }; }
}

/* The word for a chance, read on the favoured side: q = max(p, 1 - p). Under 0.60 is inside about one calibration SD
   (calSd in data/certainty_cal.json) of a coin plus the Monte Carlo error, so it is called a coin flip. "" for anything that is not a chance. */
function verbal(p) {
  if (!fin(p) || p < 0 || p > 1) return "";
  const q = Math.max(p, 1 - p); let i = 0; while (i < SCALE.length && q >= SCALE[i]) i++;
  return WORDS[i];
}

/* A printed percentage: whole, clamped to 1..99. Never 0 and never 100: nothing here is certain. The favoured side's
   chance is rounded down, so a printed figure never overstates and never crosses a word's threshold (0.596 prints 59%,
   a coin flip, not 60%). */
function pct(p) { if (!fin(p)) return null; return Math.min(99, Math.max(1, Math.round(p * 100))); }
function pctDown(q) { if (!fin(q)) return null; return Math.min(99, Math.max(1, Math.floor(q * 100 + 1e-9))); }
function pts(x) { const r = Math.round(x); return r > 0 ? "+" + r : r < 0 ? "−" + Math.abs(r) : "0"; }

/* The line a panel prints, naming the favoured option:
   "Wildcard 1 now: 57% likely the better call (coin flip); 80% range −44 to +34 points."
   The range is the favoured option's margin. "" when the entry is not a usable one. */
function fmtLine(entry) {
  try {
    if (!isO(entry) || entry.ok !== true || !fin(entry.p) || !fin(entry.p10) || !fin(entry.p90)) return "";
    const fa = entry.p >= 0.5, name = fa ? entry.a : entry.b, q = fa ? entry.p : 1 - entry.p;
    const lo = fa ? entry.p10 : -entry.p90, hi = fa ? entry.p90 : -entry.p10;
    const lead = typeof name === "string" && name.trim() ? name.trim() + ": " : "";
    return lead + pctDown(q) + "% likely the better call (" + verbal(entry.p) + "); 80% range " + pts(lo) + " to " + pts(hi) + " points." +
      (entry.beyondRecord === true ? " That is beyond anything the record has tested." : "");
  } catch (e) { return ""; }
}

return { SCALE, WORDS, BASE_SEED, SEED_STEP, CAL_KEYS, phi, sideKey, weights, seedFor, benchless, simFamily, benchEffectOf, calOk, shrinkOf, seAt, modelError, compare, compareTotals, verbal, pct, pctDown, fmtLine };
});
