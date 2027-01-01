#!/usr/bin/env node
/* pipeline/calibration.cjs — the calibration scorecard (PRE.calibration): how far each kind of forecast the app makes has
   landed from what happened, measured on the baked block and shown with its error. The manager's asks of 30 Nov 2026:
   "include a statistically grounded measure of certainty and state the assumptions or limitations behind it". House law
   (CLAUDE.md A2): calibration is measured and shown with its error, and nothing is ever certified "100".

   HOW. The walk-forward of pipeline/backtest.js: for each finished gameweek k from the floor pipeline/calibrate.js uses
   (GW3) to gw.lastDone, the block is cut back to what was known before k's deadline (backtest.truncate: no later
   matches, no injury flags, no later odds), the engine is rebuilt on it with the live price exponents (fixedK) and
   WITHOUT the position corrections (noCalib), and its forecasts for k are scored against what k produced. Every figure is
   a sum over weeks, so every interval is a bootstrap that resamples WEEKS (2000 resamples, one fixed seed), the honest
   unit when the same players recur week after week. Each row says how many weeks and observations it rests on.

   Rows. Expected points: level (actual / expected, all and by position, and for players with no minutes yet), slope (all
   likely players, then starters with the start given), and the top of the forecast (the optimiser's 2/5/5/3 top fifteen,
   the top five attackers, the armband pick). Chance of starting, of playing, of 60 minutes, of a clean sheet, of a 6+ and
   a 10+ score: calibration error in ten bins above what chance alone gives, with the Brier score beside it; maps
   (identity, two- and three-parameter beta, isotonic) are chosen on leave-one-week-out log loss. Match result odds:
   ranked probability score, against the base rate and, where the block has them, bookmaker prices de-vigged. Team score
   ranges: 200 random legal elevens and 100 best elevens of random fifteens a week, simulated, the central 50/80/90%
   ranges counted against what they scored (a tie at the edge split by the simulated mass); a spread factor and
   split-conformal ranges are scored out of sample, simplest first.

   THE RULES. Every map is fitted without the week it is scored on, and is shown as the corrected figure only on at least
   MIN_WEEKS weeks and MIN_OBS observations (and, where maps compete, only when the richer one wins by more than one
   bootstrap standard error). No map is offered on the flag-blind chance of starting or of playing (START_NO_MAP,
   PLAY_NO_MAP). Intervals: 2000 week resamples, percentile, each half-width widened by t(W − 1) / z. A row that cannot be
   scored is left out of rows and named in limits. Methods are the contract's names only.

   WHAT IT NEVER DOES. Nothing here touches the solver's inputs or the engine: DATA.model.calib stays the only correction
   the engine applies, and every map below is reported beside it (the promotion rule, CLAUDE.md Part J: three transitions
   ahead and a two-week hold-out before anything drives). It writes no tracked file unless --write is passed.

   node pipeline/calibration.cjs --print            the scorecard, one line a row
   node pipeline/calibration.cjs --out <file>       the object as JSON
   node pipeline/calibration.cjs --write            also data/calibration.json (without at and ms, so two runs give the same bytes)
   module: build({ root }) returns the object. */
"use strict";
const fs = require("fs"), path = require("path");

const SEED = 20261130, BOOT = 2000, NSIM = 2000, NRAND = 200, NBEST = 100, NHALF = 50;
/* Waiver land odds (no rebuild here: the block has no per-run roster archive): the walk-forward replay of claimsMC on the
   claims he actually lodged (the decision-level calibration analysis of 30 Nov 2026, section 4), carried as an outside
   measurement with its provenance until the forecast ledger scores its own. */
const LAND_ODDS = { n: 16, landed: 12, flat: 0.75, lo: 0.51, hi: 0.90, brierModel: 0.273, brierFlat: 0.188, brierCoin: 0.250, runs: 6, certainLanded: 9, certainN: 10, rivalTargetHit: 0.37,
  certainByRule: "first in the order and first on the list",
  source: "walk-forward replay of the claims model on the claims lodged at six waiver runs (rosters rebuilt 88 of 88 team-weeks, order 11 of 11), decision-level calibration analysis of 30 Nov 2026, section 4; not rebuilt by this script" };
const QS = [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
const LEVELS = [{ a: 0.5, lo: 2, hi: 4 }, { a: 0.8, lo: 1, hi: 5 }, { a: 0.9, lo: 0, hi: 6 }];
const EPS = 1e-3, MIN_WEEKS = 6, MIN_OBS = 300, SHAPE = { 1: 2, 2: 5, 3: 5, 4: 3 };
/* Rows where no map is offered whatever the selection says: the walk-forward wipes injury flags, and on the seven blocks
   published before the GW6–12 deadlines (flags present, current engine) the chance of starting ran the other way: said
   minus happened −0.018 (week bootstrap 90% −0.022 to −0.014, 3,131 player-weeks), and the beta map fitted here raised
   that Brier score from 0.1291 to 0.1301 (worse in 5 of 7 weeks). Checked 30 Nov 2026 (calib_result4 and its review). */
const START_NO_MAP = { note: "No map offered: fitted here it has the wrong sign for the forecasts as issued with flags, which under-stated starts in GW6–12 and which the map made worse.",
  why: "flag-blind sample: a map fitted here has the wrong sign for the forecasts as issued", evidence: { issued: "GW6–12, the seven blocks published before each deadline", saidMinusHappened: -0.018, interval90: [-0.022, -0.014], brierAsIssued: 0.1291, brierWithThisMap: 0.1301, weeksWorse: "5 of 7", checked: "2026-11-30" } };
const PLAY_NO_MAP = { note: "No map offered while the sample is flag-blind; the fault sits with players who have not yet appeared.",
  why: "flag-blind sample; the error sits in the never-appeared group, a fault for the engine's rates rather than an output map", evidence: { checked: "2026-11-30", source: "calib_result4: never-appeared players said about 0.43, happened about 0.05" } };

/* ─────────────── small maths ─────────────── */
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const clip = (p) => clamp(p, EPS, 1 - EPS);
const rd = (x, d) => (x == null || !Number.isFinite(x) ? null : Math.round(x * Math.pow(10, d == null ? 4 : d)) / Math.pow(10, d == null ? 4 : d));
const logitOf = (p) => { const q = clip(p); return Math.log(q / (1 - q)); };
const sig = (z) => 1 / (1 + Math.exp(-z));
const ll1 = (y, p) => { const q = clip(p); return -(y * Math.log(q) + (1 - y) * Math.log(1 - q)); };
function quantile(sorted, q) { if (!sorted.length) return NaN; const i = clamp((sorted.length - 1) * q, 0, sorted.length - 1), lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
const iv = (b) => (b ? { v: rd(b.v), lo: rd(b.lo), hi: rd(b.hi) } : null);
const inside = (t, b) => !!b && b.lo <= t && t <= b.hi;
/* A percentile bootstrap over ten weeks runs narrow; each half-width is widened by the t(W − 1) to normal ratio at 95%
   (1.833 / 1.645 on ten weeks), the small-sample allowance calib_result2 section 3 recommends. */
const TQ = [NaN, 6.314, 2.920, 2.353, 2.132, 2.015, 1.943, 1.895, 1.860, 1.833, 1.812, 1.796, 1.782, 1.771, 1.761, 1.753, 1.746, 1.740, 1.734, 1.729, 1.725, 1.721, 1.717, 1.714, 1.711, 1.708, 1.706, 1.703, 1.701, 1.699, 1.697];
const Z95 = 1.6449;
const tq95 = (df) => (df < TQ.length ? TQ[df] : Z95 + (Z95 * Z95 * Z95 + Z95) / (4 * df));
const widenOf = (W) => (W >= 2 ? tq95(W - 1) / Z95 : 1);
const enoughFor = (o, weeks, obs) => weeks >= (o && o.minWeeks != null ? o.minWeeks : MIN_WEEKS) && obs >= (o && o.minObs != null ? o.minObs : MIN_OBS);

/* The bootstrap: whole weeks drawn with replacement, the same draws for every row on the same number of weeks. Every
   statistic here is a function of sums over weeks, so a resample is a sum of week vectors. The interval is the 5th to
   95th percentile; where the point estimate falls outside it (a skewed few-week statistic can) the interval is widened
   to reach it and `widened` says so. */
const IDX = new Map(); let WIDENED = 0;
function drawIdx(W, B, seed) { const key = W + ":" + B + ":" + seed; if (IDX.has(key)) return IDX.get(key);
  const r = mulberry(seed), out = []; for (let b = 0; b < B; b++) { const row = new Int32Array(W); for (let i = 0; i < W; i++) row[i] = Math.floor(r() * W); out.push(row); } IDX.set(key, out); return out; }
function bootstrap(perWeek, fn, opts) {
  opts = opts || {}; const W = perWeek.length; if (!W) return null;
  const L = perWeek[0].length, tot = new Float64Array(L); perWeek.forEach((v) => { for (let j = 0; j < L; j++) tot[j] += v[j]; });
  const v = fn(tot); if (!Number.isFinite(v)) return null;
  const vals = [], s = new Float64Array(L);
  const sq = new Uint8Array(L), cnt = new Float64Array(W); (opts.sq || []).forEach((j) => { sq[j] = 1; });
  drawIdx(W, opts.boot || BOOT, opts.seed || SEED).forEach((row) => { s.fill(0); cnt.fill(0); for (let i = 0; i < W; i++) cnt[row[i]] += 1;
    for (let i = 0; i < W; i++) { const c = cnt[i]; if (!c) continue; const w = perWeek[i]; for (let j = 0; j < L; j++) s[j] += (sq[j] ? c * c : c) * w[j]; }
    const x = fn(s); if (Number.isFinite(x)) vals.push(x); });
  vals.sort((a, b) => a - b); let m = 0; vals.forEach((x) => { m += x; }); m /= Math.max(1, vals.length); let sd = 0; vals.forEach((x) => { sd += (x - m) * (x - m); }); sd = Math.sqrt(sd / Math.max(1, vals.length - 1));
  const lo0 = quantile(vals, 0.05), hi0 = quantile(vals, 0.95), f = opts.noWiden ? 1 : widenOf(W);
  if (lo0 > v || hi0 < v) WIDENED++;
  const lo = Math.min(lo0, v), hi = Math.max(hi0, v);
  return { v, lo: v - f * (v - lo), hi: v + f * (hi - v), se: sd, widened: lo0 > v || hi0 < v, pLo: lo0, pHi: hi0 };
}

/* ─────────────── recalibration maps ─────────────── */
function solve(H, g) { const n = g.length, A = H.map((r, i) => r.concat([g[i]]));
  for (let c = 0; c < n; c++) { let piv = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]]; if (Math.abs(A[c][c]) < 1e-12) return null;
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
  return A.map((r, i) => r[n] / r[i]); }
function fitLogistic(X, y, w0) {                         // Newton's method on the log-likelihood, a whisker of ridge for stability
  let w = w0.slice(); const d = w.length;
  for (let it = 0; it < 60; it++) { const g = new Array(d).fill(0), H = Array.from({ length: d }, () => new Array(d).fill(0));
    for (let i = 0; i < X.length; i++) { let z = 0; for (let j = 0; j < d; j++) z += w[j] * X[i][j]; const p = sig(z), r = y[i] - p, v = Math.max(1e-9, p * (1 - p));
      for (let j = 0; j < d; j++) { g[j] += r * X[i][j]; for (let k = 0; k < d; k++) H[j][k] += v * X[i][j] * X[i][k]; } }
    for (let j = 0; j < d; j++) { g[j] -= 1e-6 * w[j]; H[j][j] += 1e-6; }
    const step = solve(H, g); if (!step) break; let mx = 0; for (let j = 0; j < d; j++) { w[j] += step[j]; mx = Math.max(mx, Math.abs(step[j])); } if (mx < 1e-10) break; }
  return w; }
function fitIsotonic(ps, ys) {                           // pool-adjacent-violators on (forecast, outcome), equal weights
  const idx = ps.map((p, i) => i).sort((a, b) => ps[a] - ps[b] || a - b), B = [];
  idx.forEach((i) => { B.push({ n: 1, sy: ys[i], sp: ps[i] }); while (B.length > 1 && B[B.length - 2].sy / B[B.length - 2].n >= B[B.length - 1].sy / B[B.length - 1].n) { const b = B.pop(), a = B[B.length - 1]; a.n += b.n; a.sy += b.sy; a.sp += b.sp; } });
  return { x: B.map((b) => b.sp / b.n), y: B.map((b) => b.sy / b.n) }; }
function isoPredict(m, p) { const x = m.x, y = m.y; if (!x.length) return p; if (p <= x[0]) return y[0]; if (p >= x[x.length - 1]) return y[y.length - 1];
  let lo = 0, hi = x.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x[mid] <= p) lo = mid; else hi = mid; }
  const t = x[hi] > x[lo] ? (p - x[lo]) / (x[hi] - x[lo]) : 0; return y[lo] + t * (y[hi] - y[lo]); }
function isMonotone(m) { if (!m || !Array.isArray(m.x) || !Array.isArray(m.y) || m.x.length !== m.y.length) return false;
  for (let i = 1; i < m.x.length; i++) if (!(m.x[i] >= m.x[i - 1] - 1e-12) || !(m.y[i] >= m.y[i - 1] - 1e-12)) return false; return true; }
const MAPS = {
  identity: { fit: () => ({}), pred: (m, p) => p },
  platt: { fit: (ps, ys) => { const w = fitLogistic(ps.map((p) => [1, logitOf(p)]), ys, [0, 1]); return { a: w[0], b: w[1] }; }, pred: (m, p) => sig(m.a + m.b * logitOf(p)) },
  beta: { fit: (ps, ys) => {                             // three parameters: c + a ln p − b ln(1 − p); a coefficient below 0 is dropped and refitted
      const F = (p) => [1, Math.log(clip(p)), -Math.log(1 - clip(p))]; let keep = [0, 1, 2], w = null;
      for (let t = 0; t < 3; t++) { const X = ps.map((p) => keep.map((j) => F(p)[j])); w = fitLogistic(X, ys, keep.map((j) => (j === 0 ? 0 : 1))); const neg = keep.findIndex((j, i) => j > 0 && w[i] < 0); if (neg < 0) break; keep = keep.filter((_, i) => i !== neg); }
      const full = [0, 0, 0]; keep.forEach((j, i) => { full[j] = w[i]; }); return { c: full[0], a: full[1], b: full[2] }; },
    pred: (m, p) => sig(m.c + m.a * Math.log(clip(p)) - m.b * Math.log(1 - clip(p))) },
  isotonic: { fit: fitIsotonic, pred: isoPredict },
};
/* Leave one week out: each week's forecasts are recalibrated by a map fitted on the OTHER weeks only. `leak` puts the
   week back into its own fit — the mistake the QA mutation plants to prove the guard bites. */
function lowoPredict(obs, W, name, opts) {
  opts = opts || {}; const M = MAPS[name], out = new Float64Array(obs.length);
  for (let h = 0; h < W; h++) { if (!obs.some((o) => o.w === h)) continue; const tr = opts.leak ? obs : obs.filter((o) => o.w !== h); if (!tr.length) continue;
    const m = M.fit(tr.map((o) => o.p), tr.map((o) => o.y)); obs.forEach((o, i) => { if (o.w === h) out[i] = clip(M.pred(m, o.p)); }); }
  return out; }

/* ─────────────── scoring a set of probabilities ─────────────── */
// per-week vector: ten bins × [n, Σp, Σy, Σp(1−p)], then [N, ΣBrier, Σlog loss, Σy]
const BV = 44, VAR_IDX = [3, 7, 11, 15, 19, 23, 27, 31, 35, 39];   // the Bernoulli variances: a week drawn c times adds c² of its own noise variance, not c
function binVec(perW, w, p, y) { const v = perW[w], b = Math.min(9, Math.floor(p * 10)); v[b * 4] += 1; v[b * 4 + 1] += p; v[b * 4 + 2] += y; v[b * 4 + 3] += p * (1 - p); v[40] += 1; v[41] += (p - y) * (p - y); v[42] += ll1(y, p); v[43] += y; }
const eceOf = (s) => { let e = 0; for (let b = 0; b < 10; b++) e += Math.abs(s[b * 4 + 2] - s[b * 4 + 1]); return e / s[40]; };
const eceChance = (s) => { let e = 0; for (let b = 0; b < 10; b++) e += Math.sqrt(2 / Math.PI * s[b * 4 + 3]); return e / s[40]; };   // E|Σy − Σp| per bin if the forecasts were exactly right
const eceExcess = (s) => eceOf(s) - eceChance(s);
function scoreSet(obs, W, preds) {
  const perW = Array.from({ length: W }, () => new Float64Array(BV));
  obs.forEach((o, i) => binVec(perW, o.w, preds ? preds[i] : o.p, o.y));
  const tot = new Float64Array(BV); perW.forEach((v) => { for (let j = 0; j < BV; j++) tot[j] += v[j]; });
  const bins = []; for (let b = 0; b < 10; b++) if (tot[b * 4]) bins.push({ lo: b / 10, hi: (b + 1) / 10, n: tot[b * 4], said: rd(tot[b * 4 + 1] / tot[b * 4]), happened: rd(tot[b * 4 + 2] / tot[b * 4]) });
  return { perW, ece: eceOf(tot), chance: eceChance(tot), brier: tot[41] / tot[40], logLoss: tot[42] / tot[40], rate: tot[43] / tot[40], bins, excess: bootstrap(perW, eceExcess, { sq: VAR_IDX }) };
}
function analyseBinary(obs, W, opts) {
  opts = opts || {}; const N = obs.length, weeksWith = new Set(obs.map((o) => o.w)).size;
  const minW = opts.minWeeks != null ? opts.minWeeks : MIN_WEEKS, minN = opts.minObs != null ? opts.minObs : MIN_OBS;
  const raw = scoreSet(obs, W, null), cand = {}, lowo = {};
  ["platt", "beta", "isotonic"].forEach((m) => { lowo[m] = lowoPredict(obs, W, m, opts); });
  const llW = (preds) => { const v = Array.from({ length: W }, () => [0, 0]); obs.forEach((o, i) => { v[o.w][0] += 1; v[o.w][1] += ll1(o.y, preds ? preds[i] : o.p); }); return v; };
  const idW = llW(null);
  ["platt", "beta", "isotonic"].forEach((m) => { const mw = llW(lowo[m]); const perW = idW.map((v, w) => [v[0], v[1], mw[w][1]]);
    cand[m] = { logLoss: mw.reduce((a, v) => a + v[1], 0) / Math.max(1, N), gain: bootstrap(perW, (s) => (s[1] - s[2]) / s[0]) }; });
  const idLL = idW.reduce((a, v) => a + v[1], 0) / Math.max(1, N);
  let best = null; Object.keys(cand).forEach((m) => { const g = cand[m].gain; if (g && (!best || g.v > cand[best].gain.v)) best = m; });
  const enough = weeksWith >= minW && N >= minN, beats = !!best && cand[best].gain.v > cand[best].gain.se;
  const chosen = enough && beats ? best : "identity";
  const cal = chosen === "identity" ? null : scoreSet(obs, W, lowo[chosen]);
  const fitAll = MAPS[chosen].fit(obs.map((o) => o.p), obs.map((o) => o.y));
  const whyShort = !best ? "no map could be scored" : !enough ? "too few weeks or observations for a map" : !beats ? "no map beats identity out of sample by more than one standard error" : "";
  const why = !best ? "no candidate could be scored" : !enough ? "fewer than " + minW + " weeks or " + minN + " observations (" + weeksWith + " weeks, " + N + " observations): the minimum-sample rule keeps identity" :
    !beats ? "the best map (" + best + ") does not beat identity by more than one bootstrap standard error out of sample" : best + " beats identity out of sample by more than one bootstrap standard error";
  return { N, weeks: weeksWith, raw, cal, chosen, fitAll, lowo, why, whyShort, selection: { identity: rd(idLL), platt: rd(cand.platt.logLoss), beta: rd(cand.beta.logLoss), isotonic: rd(cand.isotonic.logLoss), best, gain: best ? rd(cand[best].gain.v, 5) : null, se: best ? rd(cand[best].gain.se, 5) : null } };
}

/* ─────────────── sides for the team-range test ─────────────── */
function shuffled(list, rnd) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pickN(list, n, rnd, clubs) { const out = []; for (const p of shuffled(list, rnd)) { if (out.length >= n) break; if ((clubs[p.t] || 0) >= 3) continue; clubs[p.t] = (clubs[p.t] || 0) + 1; out.push(p); } return out.length === n ? out : null; }
function randomEleven(byPos, rnd, FORMS, epOf) {
  for (let t = 0; t < 20; t++) { const f = FORMS[Math.floor(rnd() * FORMS.length)], need = { 1: 1, 2: f[0], 3: f[1], 4: f[2] }, clubs = {}; let xi = [], ok = true;
    for (const pos of [1, 2, 3, 4]) { const got = pickN(byPos[pos] || [], need[pos], rnd, clubs); if (!got) { ok = false; break; } xi = xi.concat(got); }
    if (!ok) continue; const arm = xi.slice().sort((a, b) => epOf(b) - epOf(a) || a.id - b.id); return { xi, bench: [], benchGk: null, captain: arm[0], vice: arm[1] }; }
  return null; }
function randomFifteen(byPos, rnd) { const clubs = {}; let sq = []; for (const pos of [1, 2, 3, 4]) { const got = pickN(byPos[pos] || [], SHAPE[pos], rnd, clubs); if (!got) return null; sq = sq.concat(got); } return sq; }
/* What a side actually scored: the engine's own automatic substitutions and armband rule, on the block's minutes. */
function actualScore(s, hk) {
  const played = (p) => { const h = hk(p.id); return !!(h && h[0] > 0); }, pts = (p) => { const h = hk(p.id); return h ? h[1] : 0; };
  let xi = s.xi.slice(); const bench = (s.bench || []).slice();
  xi.forEach((p, idx) => { if (played(p)) return; if (p.p === 1) { if (s.benchGk && played(s.benchGk)) xi[idx] = s.benchGk; return; }
    for (let b = 0; b < bench.length; b++) { const c = bench[b]; if (!c || !played(c)) continue; const trial = xi.slice(); trial[idx] = c; const cnt = { 2: 0, 3: 0, 4: 0 }; trial.forEach((x) => { if (x.p > 1) cnt[x.p]++; }); if (cnt[2] >= 3 && cnt[3] >= 2 && cnt[4] >= 1) { xi = trial; bench[b] = null; break; } } });
  let t = 0; xi.forEach((p) => { t += pts(p); });
  if (s.captain) { if (played(s.captain) && xi.some((x) => x.id === s.captain.id)) t += pts(s.captain); else if (s.vice && played(s.vice) && xi.some((x) => x.id === s.vice.id)) t += pts(s.vice); }
  return t; }

/* ─────────────── the walk ─────────────── */
function collect(ctx) {
  const { DATA, E, B, ks, o } = ctx;
  const live = E.create(DATA, { noCalib: true }), fixedK = { ka: live.calib.ka, kd: live.calib.kd };
  const CAL = (DATA.model && DATA.model.calib) || {}, FULL = {}; DATA.players.forEach((p) => { FULL[p.id] = p; });
  return ks.map((k, w) => {
    const D = B.truncate(DATA, k), M = E.create(D, { fixedK, noCalib: true });
    const hk = (id) => (FULL[id] && FULL[id].h && FULL[id].h[k]) || null;
    const players = [];
    D.players.forEach((q) => { if (!M.fx(q.t, k).length) return; const pa = M.parts(q, k); let app = 0, ns = 1, n60 = 1, npl = 1;
      pa.det.forEach((d) => { app += d.app; ns *= 1 - d.pStart; n60 *= 1 - d.p60; npl *= 1 - d.pPlay; });
      const h = hk(q.id);
      players.push({ id: q.id, pos: q.p, t: q.t, ep: pa.ep, app, epCal: app + (CAL[q.p] || 1) * (pa.ep - app), ps: 1 - ns, p60: 1 - n60, pp: 1 - npl, prior: q.mins > 0,
        pts: h ? h[1] : 0, mins: h ? h[0] : 0, started: h && h[5] > 0 ? 1 : 0 }); });
    // points given a start (backtest.js's own rows): the engine rebuilt with every actual starter's start made certain
    const starters = DATA.players.filter((p) => p.h && p.h[k] && p.h[k][5] > 0), Dg = JSON.parse(JSON.stringify(D));
    Dg.intel.start = { [k]: {} }; starters.forEach((p) => { Dg.intel.start[k][p.n + "|" + p.t] = { p: 1 }; });
    const Mg = E.create(Dg, { fixedK, noCalib: true }), Pg = {}; Dg.players.forEach((p) => { Pg[p.id] = p; });
    const startRows = []; starters.forEach((p) => { const q = Pg[p.id]; if (!q || !M.fx(p.t, k).length) return; startRows.push({ id: p.id, pos: p.p, ep: Mg.ep(q, k), pts: p.h[k][1] }); });
    const before = DATA.fixtures.filter((f) => f.fin && f.gw < k && f.hs != null), base = [1, 1, 1];
    before.forEach((f) => { base[f.hs > f.as ? 0 : f.hs === f.as ? 1 : 2] += 1; }); const bs = base[0] + base[1] + base[2];
    const bk = ((DATA.intel || {}).odds || {})[k] || [];
    const fixtures = DATA.fixtures.filter((f) => f.gw === k && f.fin && f.hs != null).map((f) => {
      const L = M.lambdas(f.h, { o: f.a, ha: "H" }, k), od = M.matchOdds(L.lf, L.la), r = bk.find((x) => x[0] === f.h && x[1] === f.a), dv = r ? M.devig(r[2], r[3], r[4]) : null;
      return { lh: L.lf, la: L.la, f: [od.h, od.d, od.a], base: [base[0] / bs, base[1] / bs, base[2] / bs], bk: dv ? [dv.h, dv.d, dv.a] : null, out: f.hs > f.as ? 0 : f.hs === f.as ? 1 : 2, hs: f.hs, as: f.as }; });
    let sim = null, simErr = null;
    if (o.nsim > 0) try {
      const rnd = mulberry((SEED + 7919 * k) >>> 0), P = M.P, epOf = (p) => M.ep(p, k);
      const byPosXI = {}, byPosSq = {}; players.forEach((x) => { const p = P[x.id]; if (x.pp >= 0.5) (byPosXI[x.pos] = byPosXI[x.pos] || []).push(p); if (x.prior) (byPosSq[x.pos] = byPosSq[x.pos] || []).push(p); });
      const randoms = [], bests = [];
      for (let i = 0; i < o.nrand; i++) { const s = randomEleven(byPosXI, rnd, E.FORMATIONS, epOf); if (s) randoms.push(s); }
      for (let i = 0; i < o.nbest; i++) { const sq = randomFifteen(byPosSq, rnd); if (!sq) continue; const b = M.bestXI(sq, k); if (b) bests.push({ xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice }); }
      const oneIdx = players.map((x, i) => i).filter((i) => players[i].prior), ones = oneIdx.map((i) => ({ xi: [P[players[i].id]] }));
      const sides = randoms.concat(bests, ones), S = M.simulate(k, sides, o.nsim, (SEED + 104729 * k) >>> 0), n = o.nsim;
      const team = (s, arr) => { const a = Array.from(arr).sort((x, y) => x - y); let m = 0; a.forEach((x) => { m += x; }); m /= n; let v = 0; a.forEach((x) => { v += (x - m) * (x - m); });
        const y = actualScore(s, hk); let below = 0, at = 0; a.forEach((x) => { if (x < y) below++; else if (x === y) at++; });
        return { w, m, sd: Math.sqrt(v / n), q: QS.map((q) => quantile(a, q)), y, pl: below / n, pe: (below + at) / n, ids: { xi: s.xi.map((p) => p.id), bench: (s.bench || []).map((p) => p.id), gk: s.benchGk ? s.benchGk.id : null, c: s.captain ? s.captain.id : null, v: s.vice ? s.vice.id : null } }; };
      const big = oneIdx.map((pi, j) => { const arr = S[randoms.length + bests.length + j]; let a6 = 0, a10 = 0; for (let i = 0; i < n; i++) { if (arr[i] >= 6) a6++; if (arr[i] >= 10) a10++; } return { p6: a6 / n, p10: a10 / n, pts: players[pi].pts }; });
      sim = { random: randoms.map((s, i) => team(s, S[i])), best: bests.map((s, i) => team(s, S[randoms.length + i])), big };
      /* top-rated elevens (heavily selected, as the plan's own eleven is): the best eleven of the whole pool of likely players
         (the top-EP eleven) and best elevens of random halves of the pool, simulated in a call of their own so the rows
         above keep their draws; like the analysis's, they ignore the club cap */
      if (o.nhalf > 0) {
        const rh = mulberry((SEED + 15485863 + 7919 * k) >>> 0), poolXI = [].concat(byPosXI[1] || [], byPosXI[2] || [], byPosXI[3] || [], byPosXI[4] || []).sort((a, b) => a.id - b.id), tops = [];
        const asSide = (b) => (b ? { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice } : null);
        const t0 = asSide(M.bestXI(poolXI, k)); if (t0) tops.push(t0);
        for (let i = 0; i < o.nhalf; i++) { const half = poolXI.filter(() => rh() < 0.5), b = asSide(M.bestXI(half, k)); if (b && b.xi.length === 11) tops.push(b); }
        if (tops.length) { const ST = M.simulate(k, tops, o.nsim, (SEED + 32452843 + 104729 * k) >>> 0); sim.top = tops.map((s, i) => Object.assign(team(s, ST[i]), { kind: i === 0 && t0 ? "top-ep" : "half-pool" })); }
      }
    } catch (e) { sim = null; simErr = String(e && e.message || e); }
    return { k, w, players, startRows, fixtures, sim, simErr };
  });
}

/* ─────────────── the rows ─────────────── */
function verdictOf(target, raw, cal) {
  if (target == null || !raw) return "cannot be scored yet";
  if (inside(target, raw)) return "within error";
  if (cal && inside(target, cal)) return "corrected";
  return "off"; }
/* E-233 (4 Dec 2026): the card prints a note, the ledger note and each limit in at most NOTE_MAX characters (QA (f)). These
   lines carry the block's own figures, so one that fits today can run over on the next block: ep-level-gk reached 416 on
   the noon block of 4 Dec 2026 and stopped that refresh. Nothing is dropped. fitNote keeps the whole sentences that fit,
   ends the note by saying where the rest is, and hands the rest back; build() prints it in the limits under the row's name.
   splitFit turns one long line into consecutive lines, each inside the limit. A line inside the limit comes back byte for
   byte. noteMax is NOTE_MAX outside the QA, which lowers it to watch the guard work on the real block. */
const NOTE_MAX = 400, NOTE_MORE = " The rest is in the limits below.", NOTE_REST = new WeakMap();
let noteMax = NOTE_MAX;
const maxOf = (m) => (Number.isInteger(m) && m >= 2 * NOTE_MORE.length ? m : NOTE_MAX);
function fitNote(note, max) {
  const s = typeof note === "string" ? note : "", M = maxOf(max);
  if (s.length <= M) return { note: s, rest: "" };
  const parts = s.split(/(?<=[.!?])\s+/), keep = []; let len = 0;
  for (const p of parts) { const add = (keep.length ? 1 : 0) + p.length; if (len + add + NOTE_MORE.length > M) break; keep.push(p); len += add; }
  if (!keep.length) {   // one sentence longer than the card: cut at a word
    const room = M - NOTE_MORE.length - 1, sp = s.lastIndexOf(" ", room), at = sp > 0 ? sp : room;
    return { note: s.slice(0, at) + "\u2026" + NOTE_MORE, rest: s.slice(at).trim() };
  }
  return { note: keep.join(" ") + NOTE_MORE, rest: parts.slice(keep.length).join(" ") };
}
function splitFit(text, max) {
  const s = typeof text === "string" ? text : "", M = maxOf(max), out = []; let cur = "";
  if (s.length <= M) return s ? [s] : [];
  s.split(/(?<=[.!?])\s+/).forEach((p0) => {
    let p = p0;
    while (p.length > M) { const sp = p.lastIndexOf(" ", M - 2), at = sp > 0 ? sp : M - 1; if (cur) { out.push(cur); cur = ""; } out.push(p.slice(0, at) + "\u2026"); p = p.slice(at).trim(); }
    if (!cur) cur = p; else if (cur.length + 1 + p.length <= M) cur += " " + p; else { out.push(cur); cur = p; }
  });
  if (cur) out.push(cur);
  return out;
}
function rowOf(id, game, what, metric, target, raw, cal, n, method, verdict, note) {
  const f = fitNote(note, noteMax), row = { id, game, what, metric, target, raw: iv(raw), cal: iv(cal), n, method, verdict, note: f.note };
  if (f.rest) NOTE_REST.set(row, f.rest);
  return row; }
/* A row that cannot be scored is left out of rows (the contract's raw is always {v, lo, hi}) and named in the limits. */
function unscored(skipped, id, what, why) { skipped.push(what + " (" + id + "): " + why); }
const f2 = (x) => (x == null ? "–" : (Math.round(x * 100) / 100).toFixed(2)), f3 = (x) => (x == null ? "–" : (Math.round(x * 1000) / 1000).toFixed(3)), pc = (x) => (x == null ? "–" : Math.round(x * 100) + "%");
const ivs = (b, f) => (b ? (f || f3)(b.v) + " (" + (f || f3)(b.lo) + " to " + (f || f3)(b.hi) + ")" : "–");

/* Out-of-sample fits, each for week h from the other weeks only. `leak` keeps week h in its own fit: the mistake the QA
   mutations plant to prove the guards bite. Exported so the QA can move one week's outcomes and watch the fit hold. */
function ratioFit(pairs, h, opts) { const leak = !!(opts && opts.leak); let a = 0, e = 0; pairs.forEach((u, w) => { if (w !== h || leak) { a += u[0]; e += u[1]; } }); return e > 0 ? a / e : 1; }
function levelFactors(posSums, h, opts) {   // the engine's own rule (backtest.js): halfway to the ratio, held to 0.85–1.15
  const leak = !!(opts && opts.leak), f = {}; [1, 2, 3, 4].forEach((q) => { let a = 0, e = 0; posSums.forEach((s, w) => { if (w !== h || leak) { a += s[q][0]; e += s[q][1]; } });
    f[q] = e > 0 ? Math.round(clamp(1 + 0.5 * (a / e - 1), 0.85, 1.15) * 1000) / 1000 : 1; }); return f; }
const slopeOf = (s) => (s[4] - s[1] * s[2] / s[0]) / (s[3] - s[1] * s[1] / s[0]);
const abOf = (s) => { const b = slopeOf(s); return { a: (s[2] - b * s[1]) / s[0], b }; };
function slopeFit(sums, h, opts) { const leak = !!(opts && opts.leak), s = new Float64Array(5); sums.forEach((v, w) => { if (w !== h || leak) for (let j = 0; j < 5; j++) s[j] += v[j]; }); return abOf(s); }
function rangeFit(zAll, h, opts) {          // one spread factor and the split-conformal quantiles of the standardised errors
  const leak = !!(opts && opts.leak), r = []; let a = 0; zAll.forEach((Z, w) => { if (w !== h || leak) Z.forEach((z) => { r.push(z); a += z * z; }); });
  r.sort((x, y) => x - y); const N = r.length;
  return { k: N ? Math.sqrt(a / N) : 1, conf: LEVELS.map((L) => { if (!N) return [0, 0]; const li = clamp(Math.floor((N + 1) * (1 - L.a) / 2) - 1, 0, N - 1), hi = clamp(Math.ceil((N + 1) * (1 + L.a) / 2) - 1, 0, N - 1); return [r[li], r[hi]]; }) }; }

/* Expected-points rows: actual / expected, or a slope, with a straight-line map fitted without the week it is scored on.
   A map is shown as cal only under the minimum-sample rule (MIN_WEEKS weeks and MIN_OBS observations). */
function slopeRow(id, what, sums, W, nObs, o, rows, maps, note) {
  const raw = bootstrap(sums, slopeOf), ok = enoughFor(o, W, nObs);
  const fits = sums.map((_, h) => slopeFit(sums, h, o));
  const all = new Float64Array(5); sums.forEach((v) => { for (let j = 0; j < 5; j++) all[j] += v[j]; }); const ab = abOf(all);
  return { fits, finish: (mapped) => {
    const lowo = bootstrap(mapped, slopeOf), cal = ok ? lowo : null;
    rows.push(rowOf(id, "both", what, "slope of actual on expected (pooled least squares)", 1, raw, cal, { weeks: W, obs: nObs }, ok ? "linear" : "identity", verdictOf(1, raw, cal), note(raw, lowo, ok)));
    maps[id] = { method: ok ? "linear" : "identity", params: { a: rd(ab.a), b: rd(ab.b), form: "actual ≈ a + b × expected", applied: false, outOfSample: iv(lowo) }, fittedOn: { weeks: W, obs: nObs } }; } };
}
function ratioRow(id, what, metric, pairs, W, nObs, o, rows, maps, note, extra) {
  const per = pairs.map((v, h) => new Float64Array([v[0], v[1], ratioFit(pairs, h, o) * v[1]]));
  const raw = bootstrap(per, (s) => s[0] / s[1]), lowo = bootstrap(per, (s) => s[0] / s[2]), ok = enoughFor(o, W, nObs), cal = ok ? lowo : null;
  rows.push(rowOf(id, "both", what, metric, 1, raw, cal, { weeks: W, obs: nObs }, ok ? "linear" : "identity", verdictOf(1, raw, cal), note(raw, lowo, ok)));
  maps[id] = { method: ok ? "linear" : "identity", params: Object.assign({ factor: rd(ratioFit(pairs, -1, {})), applied: false, outOfSample: iv(lowo), form: "actual ≈ factor × expected, refitted without the week scored" }, extra || {}), fittedOn: { weeks: W, obs: nObs } };
}
const gateWhy = (ok) => (ok ? "" : " Too few observations for the minimum-sample rule, so no map is shown as corrected.");

function epRows(weeks, W, ctx, rows, maps, o) {
  const CAL = (ctx.DATA.model && ctx.DATA.model.calib) || {}, bt = (ctx.DATA.model && ctx.DATA.model.backtest) || {};
  const pop = weeks.map((wk) => wk.players.filter((x) => x.pp >= 0.5)), nObs = pop.reduce((a, p) => a + p.length, 0);
  const groups = [["all", null, "all positions"], ["gk", 1, "goalkeepers"], ["def", 2, "defenders"], ["mid", 3, "midfielders"], ["fwd", 4, "forwards"]];
  const posSums = weeks.map((_, w) => { const s = {}; [1, 2, 3, 4].forEach((q) => { s[q] = [0, 0]; }); pop[w].forEach((x) => { s[x.pos][0] += x.pts; s[x.pos][1] += x.ep; }); return s; });
  const lowoF = weeks.map((_, h) => levelFactors(posSums, h, o));
  groups.forEach(([key, pos, label]) => {
    const per = pop.map((P, w) => { const v = new Float64Array(4); P.forEach((x) => { if (pos && x.pos !== pos) return; v[0] += x.pts; v[1] += x.ep; v[2] += x.epCal; v[3] += x.app + lowoF[w][x.pos] * (x.ep - x.app); }); return v; });
    const obs = pop.reduce((a, P) => a + P.filter((x) => !pos || x.pos === pos).length, 0);
    const raw = bootstrap(per, (s) => s[0] / s[1]), ins = bootstrap(per, (s) => s[0] / s[2]), lowo = bootstrap(per, (s) => s[0] / s[3]);
    const ok = enoughFor(o, W, obs), cal = ok ? lowo : null, id = "ep-level-" + key;
    rows.push(rowOf(id, "both", "Expected points: level, " + label, "actual / expected", 1, raw, cal, { weeks: W, obs }, ok ? "linear" : "identity", verdictOf(1, raw, cal),
      "Player-weeks given better than an even chance of playing, forecast before each deadline. Raw " + ivs(raw) + ". Refitted halfway to the ratio on these player-weeks without the week scored: " + ivs(lowo) +
      ". The engine's shipped factors were fitted on these same weeks, so with them it is in sample: " + ivs(ins) + "." + gateWhy(ok)));
    maps[id] = { method: ok ? "linear" : "identity", params: { factors: CAL, source: "the engine's own position factors (DATA.model.calib), applied to every part but the appearance points; not refitted here", inSample: iv(ins), outOfSample: iv(lowo),
      rule: "halfway to the ratio on these player-weeks, held to 0.85–1.15, refitted without the week scored" }, fittedOn: { weeks: W, obs } };
  });
  // players the engine had never seen play: no row above holds them
  { const fr = weeks.map((wk) => wk.players.filter((x) => !x.prior)), nF = fr.reduce((a, p) => a + p.length, 0), nAll = weeks.reduce((a, wk) => a + wk.players.length, 0);
    if (nF) { const per = fr.map((P) => { const v = new Float64Array(4); P.forEach((x) => { v[0] += x.pts; v[1] += x.ep; if (x.pos === 1) { v[2] += x.pts; v[3] += x.ep; } }); return v; });
      const raw = bootstrap(per, (s) => s[0] / s[1]), t = new Float64Array(4); per.forEach((v) => { for (let j = 0; j < 4; j++) t[j] += v[j]; });
      rows.push(rowOf("ep-level-fringe", "both", "Expected points: level, players with no minutes yet", "actual / expected", 1, raw, null, { weeks: W, obs: nF }, "identity", verdictOf(1, raw, null),
        "Players with no minutes before the week: " + nF + " of " + nAll + " player-weeks (" + pc(nF / nAll) + "). Said " + Math.round(t[1]) + " expected points, scored " + Math.round(t[0]) + "; keepers " + Math.round(t[3]) + " against " + Math.round(t[2]) +
        ". This drives bench, second-keeper and Bench Boost values. No map: the rebuilt weeks carry no injury flags."));
      maps["ep-level-fringe"] = { method: "identity", params: { expected: rd(t[1], 1), actual: rd(t[0], 1), keepers: { expected: rd(t[3], 1), actual: rd(t[2], 1) }, share: rd(nF / nAll) }, fittedOn: { weeks: W, obs: nF } }; }
    else unscored(o.skipped, "ep-level-fringe", "Expected points of players with no minutes yet", "no such player-weeks in the window"); }
  // slope of actual on expected: every likely player, then starters with the start given
  const sumsOf = (P) => { const v = new Float64Array(5); P.forEach((x) => { v[0] += 1; v[1] += x.ep; v[2] += x.pts; v[3] += x.ep * x.ep; v[4] += x.ep * x.pts; }); return v; };
  const mappedOf = (lists, fits) => lists.map((P, h) => { const m = fits[h], v = new Float64Array(5); P.forEach((x) => { const p = m.a + m.b * x.ep; v[0] += 1; v[1] += p; v[2] += x.pts; v[3] += p * p; v[4] += p * x.pts; }); return v; });
  { const S = slopeRow("ep-slope", "Expected points: slope, all likely players", pop.map(sumsOf), W, nObs, o, rows, maps, (raw, cal, ok) =>
      "Every player given better than an even chance of playing, so the slope is dominated by who plays rather than by how many a starter scores (the next row). Raw " + ivs(raw) + (ok ? "; a straight-line map fitted without the week scored gives " + ivs(cal) : "") + ". Reported, not applied." + gateWhy(ok));
    S.finish(mappedOf(pop, S.fits)); }
  { const st = weeks.map((wk) => wk.startRows || []), nS = st.reduce((a, p) => a + p.length, 0);
    if (nS) { const S = slopeRow("ep-slope-start", "Expected points: slope, players who started", st.map(sumsOf), W, nS, o, rows, maps, (raw, cal, ok) =>
        "Players who started, forecast with the start given (as backtest.js does). Below 1: gaps between likely starters are overstated, high forecasts run high. Raw " + ivs(raw) + (ok ? "; a straight-line map fitted without the week scored gives " + ivs(cal) : "") + ". Reported, not applied." + gateWhy(ok));
      S.finish(mappedOf(st, S.fits)); }
    else unscored(o.skipped, "ep-slope-start", "Expected points: slope, players who started", "no starters could be rebuilt"); }
  // the top of the forecast: the optimiser's pick, the top attackers, the armband
  const topBy = (P, shape) => { const out = []; Object.keys(shape).forEach((q) => { P.filter((x) => x.pos === +q).sort((a, b) => b.ep - a.ep || a.id - b.id).slice(0, shape[q]).forEach((x) => out.push(x)); }); return out; };
  const attack = (P, n) => P.filter((x) => x.pos >= 3).sort((a, b) => b.ep - a.ep || a.id - b.id).slice(0, n);
  const pairOf = (L) => [L.reduce((a, x) => a + x.pts, 0), L.reduce((a, x) => a + x.ep, 0)];
  const t15 = weeks.map((wk) => topBy(wk.players, SHAPE)), e15 = weeks.map((wk) => { const out = []; [1, 2, 3, 4].forEach((q) => { wk.players.filter((x) => x.pos === q).sort((a, b) => b.epCal - a.epCal || a.id - b.id).slice(0, SHAPE[q]).forEach((x) => out.push(x)); }); return [out.reduce((a, x) => a + x.pts, 0), out.reduce((a, x) => a + x.epCal, 0)]; });
  const eng = bootstrap(e15.map((v) => new Float64Array(v)), (s) => s[0] / s[1]);
  ratioRow("ep-top15", "Expected points of the players an optimiser would pick", "actual / expected, top 2/5/5/3 by expected points each week", t15.map(pairOf), W, W * 15, o, rows, maps, (raw, lowo, ok) =>
    "A whole 2/5/5/3 top fifteen, keepers and defenders included, so the attackers' shortfall (next two rows) is diluted. Raw " + ivs(raw) + "; with the engine's factors " + ivs(eng) + "; refitted without the week scored " + ivs(lowo) + ". Never applied to the solver." + gateWhy(ok),
    { withEngineFactors: iv(eng) });
  const tA = weeks.map((wk) => attack(wk.players, 5)), started5 = tA.reduce((a, L) => a + L.filter((x) => x.started).length, 0);
  ratioRow("ep-top-attack", "Expected points of the top five attackers", "actual / expected, top five midfielders and forwards by expected points each week", tA.map(pairOf), W, W * 5, o, rows, maps, (raw, lowo, ok) =>
    "The players the plan leans on hardest. Raw " + ivs(raw) + "; " + started5 + " of " + W * 5 + " started, so this is not unseen injuries. A factor refitted without the week scored gives " + ivs(lowo) + ". The shipped midfield and forward factors push these picks higher still. Reported, not applied." + gateWhy(ok));
  const tC = weeks.map((wk) => attack(wk.players, 1)), cnt = {}; tC.forEach((L) => L.forEach((x) => { cnt[x.id] = (cnt[x.id] || 0) + 1; }));
  const topId = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a - b)[0], started1 = tC.reduce((a, L) => a + L.filter((x) => x.started).length, 0);
  const topName = (ctx.DATA.players.find((p) => String(p.id) === String(topId)) || {}).n || "one player";
  ratioRow("ep-armband", "Expected points of the armband pick", "actual / expected, the top midfielder or forward by expected points each week", tC.map(pairOf), W, W, o, rows, maps, (raw, lowo, ok) =>
    "Raw " + ivs(raw) + "; " + started1 + " of " + W + " started. " + topName + " is " + cnt[topId] + " of the " + W + " picks, so this is close to one player's record. A factor refitted without the week scored gives " + ivs(lowo) + ". Reported, not applied." + gateWhy(ok),
    { mostPicked: { id: +topId, weeks: cnt[topId] } });
}

/* Chance rows. A map is offered only by the selection rule; `noMap` withholds one where the sample is known to mislead
   (flag-blind rows whose fitted map has the wrong sign for the forecasts as issued). The two-parameter logistic map is
   the beta map with a = b, and is reported as "beta" with params.form "two-parameter" (the contract's method names). */
function binaryRow(id, what, obs, W, rows, maps, opts, extra, noMap) {
  if (!obs.length) { unscored(opts.skipped, id, what, "no forecasts of this kind could be rebuilt on the block"); return null; }
  const A = analyseBinary(obs, W, opts), chosen = noMap ? "identity" : A.chosen, Scal = chosen === "identity" ? null : A.cal, raw = A.raw.excess, cal = Scal ? Scal.excess : null;
  const method = chosen === "platt" ? "beta" : chosen, line = (S) => "Brier " + f3(S.brier) + ", calibration error " + f3(S.ece) + " against " + f3(S.chance) + " from chance alone";
  rows.push(rowOf(id, "both", what, "calibration error in ten bins above what chance alone gives", 0, raw, cal, { weeks: A.weeks, obs: A.N }, method, verdictOf(0, raw, cal),
    (extra ? extra + " " : "") + "Raw: " + line(A.raw) + " (base rate alone: Brier " + f3(A.raw.rate * (1 - A.raw.rate)) + ")." +
    (noMap ? " " + noMap.note : Scal ? " Recalibrated (" + (chosen === "platt" ? "two-parameter beta" : chosen) + ", without the week scored): " + line(Scal) + "." : " Kept as it is: " + A.whyShort + ".")));
  const fitted = Object.assign({ map: A.chosen === "platt" ? "beta" : A.chosen }, mapParams(A.chosen, A.fitAll));
  const params = Object.assign(noMap ? { flagBlindOnly: Object.assign(fitted, { evidence: noMap.evidence }) } : mapParams(chosen, A.fitAll), {
      brier: { raw: rd(A.raw.brier), cal: A.cal ? rd(A.cal.brier) : null, baseRate: rd(A.raw.rate * (1 - A.raw.rate)) }, logLoss: { raw: rd(A.raw.logLoss), cal: A.cal ? rd(A.cal.logLoss) : null },
      ece: { raw: rd(A.raw.ece), chance: rd(A.raw.chance), cal: A.cal ? rd(A.cal.ece) : null }, reliability: A.raw.bins,
      selection: Object.assign({ by: "leave-one-week-out log loss; kept only if it beats identity by more than one bootstrap standard error, on at least " + MIN_WEEKS + " weeks and " + MIN_OBS + " observations", why: noMap ? noMap.why : A.why }, A.selection) });
  maps[id] = { method, params, fittedOn: { weeks: A.weeks, obs: A.N } };
  return A;
}
function mapParams(name, m) {
  if (name === "platt") return { a: rd(m.b), b: rd(m.b), c: rd(m.a), form: "two-parameter: c + a × logit p (the beta map with a = b)" };
  if (name === "beta") return { a: rd(m.a), b: rd(m.b), c: rd(m.c), form: "three-parameter: c + a ln p − b ln(1 − p)" };
  if (name === "isotonic") return { x: m.x.map((v) => rd(v)), y: m.y.map((v) => rd(v)) };
  return {};
}

function matchRow(weeks, W, rows, maps, o) {
  const fx = weeks.map((wk) => wk.fixtures);
  if (!fx.some((f) => f.length)) { unscored(o.skipped, "match-odds", "Match result odds", "no finished matches in the window"); return; }
  const rps = (F, r) => { const c1 = F[0], c2 = F[0] + F[1], o1 = r === 0 ? 1 : 0, o2 = r <= 1 ? 1 : 0; return 0.5 * ((c1 - o1) * (c1 - o1) + (c2 - o2) * (c2 - o2)); };
  const erps = (F) => { const c1 = F[0], c2 = F[0] + F[1]; return 0.5 * (c1 * (1 - c1) + c2 * (1 - c2)); };
  const per = fx.map((F) => { const v = new Float64Array(7); F.forEach((m) => { v[0] += 1; v[1] += rps(m.f, m.out); v[2] += erps(m.f); v[3] += rps(m.base, m.out); if (m.bk) { v[4] += 1; v[5] += rps(m.bk, m.out); v[6] += rps(m.f, m.out); } }); return v; });
  const raw = bootstrap(per, (s) => (s[1] - s[2]) / s[0]), skill = bootstrap(per, (s) => 1 - s[1] / s[3]);
  const tot = new Float64Array(7); per.forEach((v) => { for (let j = 0; j < 7; j++) tot[j] += v[j]; });
  const bkWeeks = weeks.filter((wk) => wk.fixtures.some((m) => m.bk)).map((wk) => wk.k), n = tot[0];
  const bkLine = tot[4] ? " Bookmaker prices de-vigged (GW" + bkWeeks.join(", GW") + ", " + tot[4] + " matches): " + f3(tot[5] / tot[4]) + " against the engine's " + f3(tot[6] / tot[4]) + ", too few for an interval." : " No bookmaker prices in the window.";
  rows.push(rowOf("match-odds", "both", "Match result odds", "ranked probability score above what the odds themselves expect", 0, raw, null, { weeks: W, obs: n }, "none", verdictOf(0, raw, null),
    "Home, draw and away chances from the fixture rates, before each deadline. Ranked probability score " + f3(tot[1] / n) + " against " + f3(tot[3] / n) + " for the base rate (skill " + ivs(skill) + "; above 0 is better)." + bkLine));
  maps["match-odds"] = { method: "none", params: { rps: rd(tot[1] / n), rpsBase: rd(tot[3] / n), skill: iv(skill), bookmaker: tot[4] ? { weeks: bkWeeks, matches: tot[4], rps: rd(tot[5] / tot[4]), engineRps: rd(tot[6] / tot[4]) } : null }, fittedOn: { weeks: W, obs: n } };
}

/* Team ranges. Coverage of the ranges as simulated splits a tie at the range's edge by the simulated mass (a whole-number
   score often lands exactly on a 10th or 90th percentile; counting the closed range would over-cover by about two points).
   Maps are tried simplest first (identity, then one spread factor, then split-conformal ranges) and a richer map is kept
   only when its out-of-sample gain in mean distance from nominal exceeds one bootstrap standard error, under the
   minimum-sample rule. */
function rangeRow(id, label, sets, Wn, rows, maps, o) {
  const W = sets.length, n = sets.reduce((a, s) => a + s.length, 0);
  if (W < 2 || !n) { unscored(o.skipped, id, "Team score ranges: " + label, "the simulation could not be rebuilt for enough weeks"); return; }
  const closed = (lo, hi, y) => (y >= lo - 1e-9 && y <= hi + 1e-9 ? 1 : 0);
  const split = (t, a) => { const lo = (1 - a) / 2, hi = (1 + a) / 2; if (t.pe > t.pl) return Math.max(0, Math.min(t.pe, hi) - Math.max(t.pl, lo)) / (t.pe - t.pl); return t.pl >= lo && t.pl <= hi ? 1 : 0; };
  const zAll = sets.map((S) => S.map((t) => (t.sd > 0 ? (t.y - t.m) / t.sd : 0)));
  const per = [], perClosed = [];          // per week: [n, identity ×3, spread ×3, conformal ×3]
  sets.forEach((S, h) => { const F = rangeFit(zAll, h, o), v = new Float64Array(10), c = new Float64Array(4);
    S.forEach((t) => { v[0]++; c[0]++; LEVELS.forEach((L, j) => { v[1 + j] += split(t, L.a); c[1 + j] += closed(t.q[L.lo], t.q[L.hi], t.y);
      v[4 + j] += closed(t.m + F.k * (t.q[L.lo] - t.m), t.m + F.k * (t.q[L.hi] - t.m), t.y); v[7 + j] += closed(t.m + t.sd * F.conf[j][0], t.m + t.sd * F.conf[j][1], t.y); }); });
    per.push(v); perClosed.push(c); });
  const OFF = { identity: 1, spread: 4, conformal: 7 }, devOf = (s, off) => LEVELS.reduce((a, L, j) => a + Math.abs(s[off + j] / s[0] - L.a), 0) / LEVELS.length;
  const tot = new Float64Array(10); per.forEach((v) => { for (let j = 0; j < 10; j++) tot[j] += v[j]; });
  const cov = {}; Object.keys(OFF).forEach((m) => { cov[m] = LEVELS.map((L, j) => tot[OFF[m] + j] / tot[0]); });
  const ok = enoughFor(o, W, n), steps = []; let chosen = "identity";
  ["spread", "conformal"].forEach((m) => { const cur = chosen, g = bootstrap(per, (s) => devOf(s, OFF[cur]) - devOf(s, OFF[m]), { noWiden: true });
    const take = ok && !!g && g.v > g.se; steps.push({ from: cur, to: m, gain: g ? rd(g.v, 5) : null, se: g ? rd(g.se, 5) : null, kept: take }); if (take) chosen = m; });
  const pick = (s, off) => s[off + 1] / s[0], raw = bootstrap(per, (s) => pick(s, OFF.identity)), cal = chosen === "identity" ? null : bootstrap(per, (s) => pick(s, OFF[chosen]));
  const cT = new Float64Array(4); perClosed.forEach((v) => { for (let j = 0; j < 4; j++) cT[j] += v[j]; });
  const trip = (c) => c.map((x) => pc(x)).join(" / "), all = rangeFit(zAll, -1, {});
  rows.push(rowOf(id, "both", "Team score ranges: " + label, "share of actual scores inside the central 80% range (a tie at the edge split by the simulated mass)", 0.8, raw, cal, { weeks: W, obs: n }, chosen, verdictOf(0.8, raw, cal),
    "Unselected and lightly optimised elevens only. Inside the central 50 / 80 / 90% ranges: " + trip(cov.identity) + " as simulated (" + trip(LEVELS.map((L, j) => cT[1 + j] / cT[0])) + " counting the closed range). Fitted without the week scored: one spread factor " + trip(cov.spread) + ", conformal " + trip(cov.conformal) +
    ". Kept: " + (chosen === "identity" ? "the ranges as simulated" : chosen === "spread" ? "the spread factor, k " + f2(all.k) : "the conformal ranges") + (ok ? "" : " (too few weeks for a map)") + "."));
  maps[id] = { method: chosen, params: { k: rd(all.k), conformal: Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), [rd(all.conf[j][0]), rd(all.conf[j][1])]])),
      coverage: Object.fromEntries(Object.keys(cov).map((m) => [m, Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cov[m][j])]))])),
      closedCoverage: Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cT[1 + j] / cT[0])])),
      steps, chosenBy: "simplest first; a richer map is kept only when its out-of-sample gain in mean distance from nominal (50, 80 and 90%) exceeds one bootstrap standard error, on at least " + MIN_WEEKS + " weeks and " + MIN_OBS + " observations",
      scope: "unselected and lightly optimised elevens only; not the plan's own eleven, a wildcard eleven or any top-rated eleven (range-top)" },
    fittedOn: { weeks: W, obs: n } };
}

/* Top-rated elevens: the plain ranges and what the two widenings above (the best-of-fifteen spread factor, the random elevens'
   conformal quantiles) would do to them. No map is fitted or offered here: the row says whether the plain ranges hold,
   gives the centre (actual / simulated) with its interval over all of them, and the same ratio on the top-EP elevens alone
   with their count, which are too few to say anything (stored as maps[id].params.topEpLevel). */
function topRow(id, sets, rows, maps, o, kBest, confRandom) {
  const W = sets.length, n = sets.reduce((a, s) => a + s.length, 0);
  if (W < 2 || !n) { unscored(o.skipped, id, "Team score ranges: top-rated elevens", "the simulation could not be rebuilt for enough weeks"); return; }
  const closed = (lo, hi, y) => (y >= lo - 1e-9 && y <= hi + 1e-9 ? 1 : 0);
  const split = (t, a) => { const lo = (1 - a) / 2, hi = (1 + a) / 2; if (t.pe > t.pl) return Math.max(0, Math.min(t.pe, hi) - Math.max(t.pl, lo)) / (t.pe - t.pl); return t.pl >= lo && t.pl <= hi ? 1 : 0; };
  const per = sets.map((S) => { const v = new Float64Array(14); S.forEach((t) => { v[0]++; v[10] += t.y; v[11] += t.m; if (t.kind === "top-ep") { v[12] += t.y; v[13] += t.m; } LEVELS.forEach((L, j) => { v[1 + j] += split(t, L.a);
    if (kBest) v[4 + j] += closed(t.m + kBest * (t.q[L.lo] - t.m), t.m + kBest * (t.q[L.hi] - t.m), t.y);
    if (confRandom) v[7 + j] += closed(t.m + t.sd * confRandom[j][0], t.m + t.sd * confRandom[j][1], t.y); }); }); return v; });
  const tot = new Float64Array(14); per.forEach((v) => { for (let j = 0; j < 14; j++) tot[j] += v[j]; });
  const cov = (off) => LEVELS.map((L, j) => tot[off + j] / tot[0]), trip = (c) => c.map((x) => pc(x)).join(" / ");
  const raw = bootstrap(per, (s) => s[2] / s[0]), level = bootstrap(per, (s) => s[10] / s[11]);
  // Format the centre from the same four-place interval stored in the map.
  const nTop = sets.reduce((a, s) => a + s.filter((t) => t.kind === "top-ep").length, 0), topLv = tot[13] > 0 ? tot[12] / tot[13] : null;
  rows.push(rowOf(id, "both", "Team score ranges: top-rated elevens (the top-EP eleven and best elevens of half the pool)", "share of actual scores inside the central 80% range (a tie at the edge split by the simulated mass)", 0.8, raw, null, { weeks: W, obs: n }, "identity", verdictOf(0.8, raw, null),
    "Inside the central 50 / 80 / 90% ranges as simulated: " + trip(cov(1)) + "; widened by the spread factor " + trip(cov(4)) + ", conformal " + trip(cov(7)) + ". No map: the plain ranges " + (inside(0.8, raw) ? "hold" : "miss their 80%") +
    ". The centre (actual / simulated) over all " + n + " elevens is " + ivs(iv(level)) + (inside(1, level) ? ", on target" : level.v < 1 ? ", low" : ", high") + "; on the " + nTop + " top-EP elevens alone it is " + f3(topLv) + ", too few to say."));
  maps[id] = { method: "identity", params: { coverage: { identity: Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cov(1)[j])])),
      spread: kBest ? Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cov(4)[j])])) : null, conformal: confRandom ? Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cov(7)[j])])) : null },
      widenedBy: { spreadK: kBest ? rd(kBest) : null, from: "range-best's spread factor and range-random's conformal quantiles, fitted on other elevens" }, level: iv(level), topEp: nTop, halfPool: n - nTop,
      topEpLevel: { v: topLv === null ? null : rd(topLv), n: nTop, say: "too few to say", what: "actual / simulated on the top-EP elevens alone, one a week" },
      scope: "the plan's own eleven, a wildcard eleven and any top-rated eleven: do not widen their ranges with range-random or range-best", applied: false },
    fittedOn: { weeks: W, obs: n } };
}

/* Waiver land odds: an outside measurement (LAND_ODDS) until the ledger has its own; no map is applied, and the app's helper
   says what to print for any claim not certain by rule. */
function landRow(rows, maps) {
  const L = LAND_ODDS;
  rows.push(rowOf("land-odds", "draft", "Waiver land odds, claims not certain by rule", "share of the lodged claims not certain by rule that landed (the flat rate printed in place of the model's odds)", null,
    { v: L.landed / L.n, lo: L.lo, hi: L.hi }, null, { weeks: L.runs, obs: L.n }, "none", verdictOf(null, { v: 0 }, null),
    "Too few to say. On " + L.n + " lodged claims the model's odds scored Brier " + L.brierModel.toFixed(3) + " against " + L.brierFlat.toFixed(3) + " for a flat three in four and " + L.brierCoin.toFixed(3) + " for a coin; " + L.landed + " of " + L.n + " landed. Claims shown as certain landed " + L.certainLanded + " in " + L.certainN + ". An outside replay, not rebuilt here."));
  maps["land-odds"] = { method: "none", params: { flat: L.flat, lo: L.lo, hi: L.hi, n: L.n, certainByRule: L.certainByRule,
      print: "about 3 in 4 (" + Math.round(L.lo * 100) + "–" + Math.round(L.hi * 100) + "%, " + L.n + " claims) for any claim not certain by rule; never 100%",
      brier: { model: L.brierModel, flat: L.brierFlat, coin: L.brierCoin }, certain: { landed: L.certainLanded, of: L.certainN }, rivalTargetHit: L.rivalTargetHit, applied: false, source: L.source },
    fittedOn: { weeks: L.runs, obs: L.n, outside: true } };
}

/* ─────────────── build ─────────────── */
function build(opts) {
  opts = opts || {}; const t0 = Date.now(), root = opts.root || path.join(__dirname, ".."); WIDENED = 0;
  noteMax = maxOf(opts.noteMax);
  try { return build1(opts, t0, root); } finally { noteMax = NOTE_MAX; }
}
function build1(opts, t0, root) {
  const DATA = opts.data || JSON.parse(fs.readFileSync(path.join(root, "data", "mc_data.json"), "utf8"));
  const E = require(path.join(root, "src", "mc_engine.js")), B = require(path.join(root, "pipeline", "backtest.js"));
  let floor = 3; try { const m = /g >= (\d+) && g <= DATA\.gw\.lastDone/.exec(fs.readFileSync(path.join(root, "pipeline", "calibrate.js"), "utf8")); if (m) floor = +m[1]; } catch (e) { /* the default floor */ }
  const ks = opts.weeks || DATA.gw.withData.filter((g) => g >= floor && g <= DATA.gw.lastDone);
  let hash = null; try { const { buildInput } = require(path.join(root, "pipeline", "export.js")); hash = buildInput(DATA, E.create(DATA)).hash; } catch (e) { hash = null; }
  const o = { nsim: opts.nsim != null ? opts.nsim : NSIM, nrand: opts.nrand != null ? opts.nrand : NRAND, nbest: opts.nbest != null ? opts.nbest : NBEST, nhalf: opts.nhalf != null ? opts.nhalf : NHALF };
  const weeks = collect({ DATA, E, B, ks, o }), W = weeks.length, rows = [], maps = {};
  const skipped = [], bopts = { minWeeks: opts.minWeeks, minObs: opts.minObs, leak: opts.leak, skipped };

  epRows(weeks, W, { DATA }, rows, maps, bopts);
  const pl = (fn) => { const out = []; weeks.forEach((wk) => wk.players.forEach((x) => { const r = fn(x); if (r) out.push({ w: wk.w, p: r[0], y: r[1] }); })); return out; };
  const FB = "Rebuilt without injury flags, which the live engine sees.";
  binaryRow("p-start", "Chance of starting", pl((x) => (x.prior ? [x.ps, x.started] : null)), W, rows, maps, bopts, "Players with minutes before the week. " + FB, START_NO_MAP);
  binaryRow("p-60", "Chance of 60 minutes", pl((x) => (x.prior ? [x.p60, x.mins >= 60 ? 1 : 0] : null)), W, rows, maps, bopts, "The same players. " + FB);
  { const all = pl((x) => [x.pp, x.mins > 0 ? 1 : 0]), nNew = weeks.reduce((a, wk) => a + wk.players.filter((x) => !x.prior).length, 0);
    binaryRow("p-play", "Chance of playing at all", all, W, rows, maps, bopts, "Every player with a fixture; " + nNew + " of " + all.length + " player-weeks are players with no minutes yet, where the error sits. " + FB, PLAY_NO_MAP); }
  const cs = []; weeks.forEach((wk) => wk.fixtures.forEach((m) => { cs.push({ w: wk.w, p: Math.exp(-m.la), y: m.as === 0 ? 1 : 0 }); cs.push({ w: wk.w, p: Math.exp(-m.lh), y: m.hs === 0 ? 1 : 0 }); }));
  binaryRow("p-cs", "Clean-sheet chance", cs, W, rows, maps, bopts, "One per side per match, from the fixture rates.");
  matchRow(weeks, W, rows, maps, bopts);
  const simWeeks = weeks.filter((wk) => wk.sim), simIdx = new Map(simWeeks.map((wk, i) => [wk.w, i])), Ws = simWeeks.length;
  const big = (key, cut) => { const out = []; simWeeks.forEach((wk) => wk.sim.big.forEach((b) => out.push({ w: simIdx.get(wk.w), p: b[key], y: b.pts >= cut ? 1 : 0 }))); return out; };
  const simNote = "Simulated, " + o.nsim + " draws a week, each player with minutes before the week alone; draw error under 0.012. " + FB + (W > Ws ? " " + (W - Ws) + " week(s) left out." : "");
  if (Ws) { binaryRow("p-big6", "A score of 6 or more", big("p6", 6), Ws, rows, maps, bopts, simNote); binaryRow("p-big10", "A score of 10 or more", big("p10", 10), Ws, rows, maps, bopts, simNote); }
  else { unscored(skipped, "p-big6", "A score of 6 or more", "the simulation could not be rebuilt for any week"); unscored(skipped, "p-big10", "A score of 10 or more", "the simulation could not be rebuilt for any week"); }
  rangeRow("range-random", "random legal elevens with an armband", simWeeks.map((wk) => wk.sim.random), W, rows, maps, bopts);
  rangeRow("range-best", "best elevens of random fifteens", simWeeks.map((wk) => wk.sim.best), W, rows, maps, bopts);
  { const topWeeks = simWeeks.filter((wk) => Array.isArray(wk.sim.top) && wk.sim.top.length), mb = maps["range-best"], mr = maps["range-random"];
    topRow("range-top", topWeeks.map((wk) => wk.sim.top), rows, maps, bopts, mb ? mb.params.k : null, mr ? LEVELS.map((L) => mr.params.conformal[String(Math.round(L.a * 100))]) : null); }
  landRow(rows, maps);

  // the contract's ledger keys only; the per-game split and the log loss stay in score_ledger's own summary
  let ledger = { rows: 0, resolved: 0, brier: null, coverage80: null, note: "The forecast ledger could not be read.", series: [] };
  try { const S = require(path.join(root, "pipeline", "score_ledger.cjs")).score(root, DATA); ledger = { rows: S.rows, resolved: S.resolved, brier: S.brier, coverage80: S.coverage80, note: S.note, series: S.series }; }
  catch (e) { ledger.note = "The forecast ledger could not be scored: " + String(e && e.message || e).slice(0, 300); }

  const nWide = WIDENED, teams = (DATA.teams || []).map((t) => t.s), odd = [];
  ks.forEach((k) => teams.forEach((t) => { const n = DATA.fixtures.filter((f) => f.gw === k && (f.h === t || f.a === t)).length; if (n !== 1) odd.push(t + " GW" + k + " (" + n + ")"); }));
  const bkW = weeks.filter((wk) => wk.fixtures.some((m) => m.bk)).map((wk) => wk.k);
  const limits = [
    "This rests on " + W + " gameweeks (GW" + ks[0] + " to GW" + ks[ks.length - 1] + ") of one season; every interval is wide. A bootstrap over so few weeks runs narrow, so each half-width is widened by the t to normal ratio (" + f3(widenOf(W)) + ").",
    "Weeks are the unit: the same players recur week after week, so player-weeks are not independent and are never resampled one by one.",
    "Forecasts are rebuilt as the engine would have made them before each deadline, but without that week's injury flags, team news or desk research, which the live engine sees; part of any gap is that.",
    "No map is offered for the chance of starting or of playing: without flags the rebuilt forecasts over-state starts, while as issued with flags in GW6–12 they under-stated them, so a map fitted here has the wrong sign.",
    "Prices in the rebuilt weeks are today's (the cut-back block keeps current prices), so the price-based priors look slightly ahead; the effect measured on the chance of starting is small.",
    "Maps are fitted leave-one-week-out, which uses later weeks to fit earlier ones; a forward-only check on the chance of starting agrees with it.",
    "The engine's position factors were fitted on these same weeks, so the figures with them are in sample; the out-of-sample figures refit them without the week scored.",
    odd.length ? "The window holds " + odd.length + " blank or double team-week(s) (" + odd.slice(0, 4).join(", ") + (odd.length > 4 ? ", …" : "") + "), too few to say how the forecasts behave in one." : "No double or blank gameweek falls in the window, so nothing here speaks for one.",
    "Every map here is reported beside the forecasts, never applied to the solver's inputs: a correction drives only after three transitions ahead and a two-week hold-out.",
    "Team ranges are tested on random and optimised elevens, not on the manager's own picks week by week, which are too few to score.",
    (function () { const T = maps["range-top"] && maps["range-top"].params.coverage, w = T ? [T.spread && T.spread["90"], T.conformal && T.conformal["90"]].filter((x) => x != null) : [];
      return "Do not apply these ranges to the plan's own eleven or a wildcard eleven: for top-rated elevens the plain 90% range held " + (T ? pc(T.identity["90"]) + " here" : "about 92%") + " (92%, 88–96, in an outside check) and the widened ones " + (w.length ? w.map(pc).join(" and ") : "94–96%") + "; their open error is the centre, which runs low for the plan's sides, and the conformal range leans high."; })(),
    "Claim-by-claim land odds have shown no skill on " + LAND_ODDS.n + " lodged claims (Brier " + LAND_ODDS.brierModel.toFixed(3) + " against " + LAND_ODDS.brierFlat.toFixed(3) + " for a flat three in four); a claim shown as certain has landed " + LAND_ODDS.certainLanded + " times in " + LAND_ODDS.certainN + ".",
    bkW.length ? "Bookmaker prices are in the block for " + bkW.length + " gameweek(s) only (GW" + bkW.join(", GW") + "), too few to say whether the engine or the market is better calibrated." : "The block carries no bookmaker prices in the window, so there is no market benchmark.",
    "Classic and Draft forecasts are scored apart and never added together; the player-level rows above serve both games.",
    nWide ? "Where a few-week statistic fell outside its percentile interval, the interval was widened to reach it (" + nWide + " statistic(s))." : "Every point estimate fell inside its own percentile interval; none had to be widened.",
  ];
  weeks.filter((wk) => wk.simErr).forEach((wk) => limits.push("GW" + wk.k + "'s simulation could not be rebuilt (" + String(wk.simErr).slice(0, 200) + "), so the simulated rows leave it out."));
  skipped.forEach((s) => limits.push("Not scored: " + s + "."));
  // E-233: what a note could not hold is printed here under the row's name, and every line fits the card
  rows.forEach((r) => { const rest = NOTE_REST.get(r); if (rest) limits.push("From the note on " + r.what + " (" + r.id + "): " + rest); });
  { const f = fitNote(ledger.note, noteMax); if (f.rest) { ledger.note = f.note; limits.push("From the ledger's note: " + f.rest); } }
  { const fit = []; limits.forEach((l) => splitFit(l, noteMax).forEach((x) => fit.push(x))); limits.length = 0; fit.forEach((x) => limits.push(x)); }

  const out = { at: new Date().toISOString(), hash, window: { from: ks[0], to: ks[ks.length - 1], weeks: W }, seed: SEED, ms: Date.now() - t0, rows, maps, ledger, limits };
  if (opts.keep) Object.defineProperty(out, "_debug", { value: { weeks }, enumerable: false });
  Object.defineProperty(out, "_asOf", { value: typeof DATA.asOf === "string" ? DATA.asOf : null, enumerable: false });
  return out;
}
/* The file form: `at` is the block's own time (so the contract's at is present and two runs give the same bytes), no ms.
   The integrator may fold either this file or build()'s object (which carries the run's time). */
const stable = (o) => { const c = Object.assign({}, o); if (o._asOf) c.at = o._asOf; else delete c.at; delete c.ms; return JSON.stringify(c, null, 1) + "\n"; };

module.exports = { build, stable, analyseBinary, lowoPredict, fitIsotonic, isoPredict, isMonotone, bootstrap, MAPS, actualScore, eceOf, eceChance, SEED, BOOT,
  ratioFit, levelFactors, slopeFit, rangeFit, widenOf, tq95, MIN_WEEKS, MIN_OBS, fitNote, splitFit, NOTE_MAX, NOTE_MORE };

if (require.main === module) {
  const argv = process.argv.slice(2), root = path.join(__dirname, ".."), r = build({ root });
  if (argv.includes("--write")) fs.writeFileSync(path.join(root, "data", "calibration.json"), stable(r));
  const oi = argv.indexOf("--out"); if (oi >= 0 && argv[oi + 1]) fs.writeFileSync(argv[oi + 1], JSON.stringify(r, null, 1) + "\n");
  if (argv.includes("--print") || (!argv.includes("--write") && oi < 0)) {
    console.log("calibration · hash " + r.hash + " · GW" + r.window.from + "–" + r.window.to + " (" + r.window.weeks + " weeks) · " + (r.ms / 1000).toFixed(1) + " s");
    r.rows.forEach((x) => console.log("  " + x.id.padEnd(14) + " raw " + (x.raw ? f3(x.raw.v) + " [" + f3(x.raw.lo) + ", " + f3(x.raw.hi) + "]" : "–").padEnd(26) + " cal " + (x.cal ? f3(x.cal.v) + " [" + f3(x.cal.lo) + ", " + f3(x.cal.hi) + "]" : "–").padEnd(26) +
      " n " + (x.n.weeks + "w/" + x.n.obs).padEnd(10) + " " + x.method.padEnd(9) + " " + x.verdict));
    console.log("  ledger: " + r.ledger.rows + " rows, " + r.ledger.resolved + " resolved · " + r.ledger.note);
  }
  if (argv.includes("--write")) console.log("wrote data/calibration.json");
}
