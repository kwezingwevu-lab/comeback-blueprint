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

   Rows. Expected points: level (actual / expected, all and by position, raw and with DATA.model.calib), slope (actual on
   expected), the optimiser's pick (the top 2/5/5/3 by expected points each week: the optimiser's-curse test). Chance of
   starting, of 60 minutes, of a clean sheet, of a 6+ and a 10+ score: calibration error in ten bins above what chance
   alone would give, with the Brier score and log loss beside it; four maps are tried (identity, Platt, beta, isotonic)
   and the one kept is chosen on leave-one-week-out log loss under the minimum-sample rule. Match result odds: ranked
   probability score, against the base rate and, where the block carries bookmaker prices, against those prices de-vigged.
   Team score ranges: 200 random legal elevens and 100 best elevens of random fifteens a week, simulated, with the central
   50/80/90% ranges counted against what they scored; a spread factor and split-conformal ranges are scored out of sample.

   WHAT IT NEVER DOES. Nothing here touches the solver's inputs or the engine: DATA.model.calib stays the only correction
   the engine applies, and every map below is reported beside it (the promotion rule, CLAUDE.md Part J: three transitions
   ahead and a two-week hold-out before anything drives). It writes no tracked file unless --write is passed.

   node pipeline/calibration.cjs --print            the scorecard, one line a row
   node pipeline/calibration.cjs --out <file>       the object as JSON
   node pipeline/calibration.cjs --write            also data/calibration.json (without at and ms, so two runs give the same bytes)
   module: build({ root }) returns the object. */
"use strict";
const fs = require("fs"), path = require("path");

const SEED = 20261130, BOOT = 2000, NSIM = 2000, NRAND = 200, NBEST = 100;
const QS = [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
const LEVELS = [{ a: 0.5, lo: 2, hi: 4 }, { a: 0.8, lo: 1, hi: 5 }, { a: 0.9, lo: 0, hi: 6 }];
const EPS = 1e-3, MIN_WEEKS = 6, MIN_OBS = 300, SHAPE = { 1: 2, 2: 5, 3: 5, 4: 3 };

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
  const lo = quantile(vals, 0.05), hi = quantile(vals, 0.95);
  if (lo > v || hi < v) WIDENED++;
  return { v, lo: Math.min(lo, v), hi: Math.max(hi, v), se: sd, widened: lo > v || hi < v };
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
  for (let i = 1; i < m.x.length; i++) if (!(m.x[i] >= m.x[i - 1]) || !(m.y[i] >= m.y[i - 1] - 1e-12)) return false; return true; }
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
  const why = !best ? "no candidate could be scored" : !enough ? "fewer than " + minW + " weeks or " + minN + " observations (" + weeksWith + " weeks, " + N + " observations): the minimum-sample rule keeps identity" :
    !beats ? "the best map (" + best + ") does not beat identity by more than one bootstrap standard error out of sample" : best + " beats identity out of sample by more than one bootstrap standard error";
  return { N, weeks: weeksWith, raw, cal, chosen, fitAll, lowo, why, selection: { identity: rd(idLL), platt: rd(cand.platt.logLoss), beta: rd(cand.beta.logLoss), isotonic: rd(cand.isotonic.logLoss), best, gain: best ? rd(cand[best].gain.v, 5) : null, se: best ? rd(cand[best].gain.se, 5) : null } };
}
function mapParams(name, m) {
  if (name === "platt") return { a: rd(m.a), b: rd(m.b) };
  if (name === "beta") return { a: rd(m.a), b: rd(m.b), c: rd(m.c) };
  if (name === "isotonic") return { x: m.x.map((v) => rd(v)), y: m.y.map((v) => rd(v)) };
  return {};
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
        return { w, m, sd: Math.sqrt(v / n), q: QS.map((q) => quantile(a, q)), y: actualScore(s, hk), ids: { xi: s.xi.map((p) => p.id), bench: (s.bench || []).map((p) => p.id), gk: s.benchGk ? s.benchGk.id : null, c: s.captain ? s.captain.id : null, v: s.vice ? s.vice.id : null } }; };
      const big = oneIdx.map((pi, j) => { const arr = S[randoms.length + bests.length + j]; let a6 = 0, a10 = 0; for (let i = 0; i < n; i++) { if (arr[i] >= 6) a6++; if (arr[i] >= 10) a10++; } return { p6: a6 / n, p10: a10 / n, pts: players[pi].pts }; });
      sim = { random: randoms.map((s, i) => team(s, S[i])), best: bests.map((s, i) => team(s, S[randoms.length + i])), big };
    } catch (e) { sim = null; simErr = String(e && e.message || e); }
    return { k, w, players, fixtures, sim, simErr };
  });
}

/* ─────────────── the rows ─────────────── */
function verdictOf(target, raw, cal, calOk) {
  if (target == null || !raw) return "cannot be scored yet";
  if (inside(target, raw)) return "within error";
  if (cal && inside(target, cal) && calOk !== false) return "corrected";
  return "off"; }
function rowOf(id, game, what, metric, target, raw, cal, n, method, verdict, note) {
  return { id, game, what, metric, target, raw: iv(raw), cal: iv(cal), n, method, verdict, note }; }
function unscored(id, game, what, metric, target, why, n) { return { id, game, what, metric, target, raw: null, cal: null, n: n || { weeks: 0, obs: 0 }, method: "none", verdict: "cannot be scored yet", note: why }; }
const f2 = (x) => (x == null ? "–" : (Math.round(x * 100) / 100).toFixed(2)), f3 = (x) => (x == null ? "–" : (Math.round(x * 1000) / 1000).toFixed(3)), pc = (x) => (x == null ? "–" : Math.round(x * 100) + "%");
const ivs = (b, f) => (b ? (f || f3)(b.v) + " (" + (f || f3)(b.lo) + " to " + (f || f3)(b.hi) + ")" : "–");

function epRows(weeks, W, ctx, rows, maps) {
  const CAL = (ctx.DATA.model && ctx.DATA.model.calib) || {}, bt = (ctx.DATA.model && ctx.DATA.model.backtest) || {};
  const pop = weeks.map((wk) => wk.players.filter((x) => x.pp >= 0.5)), nObs = pop.reduce((a, p) => a + p.length, 0);
  const groups = [["all", null, "all positions"], ["gk", 1, "goalkeepers"], ["def", 2, "defenders"], ["mid", 3, "midfielders"], ["fwd", 4, "forwards"]];
  // the engine's own rule (backtest.js: halfway to the ratio, held to 0.85–1.15), refitted without each week in turn
  const posSums = weeks.map((_, w) => { const s = {}; [1, 2, 3, 4].forEach((q) => { s[q] = [0, 0]; }); pop[w].forEach((x) => { s[x.pos][0] += x.pts; s[x.pos][1] += x.ep; }); return s; });
  const lowoF = weeks.map((_, h) => { const f = {}; [1, 2, 3, 4].forEach((q) => { let a = 0, e = 0; posSums.forEach((s, w) => { if (w !== h) { a += s[q][0]; e += s[q][1]; } }); f[q] = e > 0 ? Math.round(clamp(1 + 0.5 * (a / e - 1), 0.85, 1.15) * 1000) / 1000 : 1; }); return f; });
  groups.forEach(([key, pos, label]) => {
    const per = pop.map((P, w) => { const v = new Float64Array(4); P.forEach((x) => { if (pos && x.pos !== pos) return; v[0] += x.pts; v[1] += x.ep; v[2] += x.epCal; v[3] += x.app + lowoF[w][x.pos] * (x.ep - x.app); }); return v; });
    const obs = pop.reduce((a, P) => a + P.filter((x) => !pos || x.pos === pos).length, 0);
    const raw = bootstrap(per, (s) => s[0] / s[1]), cal = bootstrap(per, (s) => s[0] / s[2]), lowo = bootstrap(per, (s) => s[0] / s[3]);
    const id = "ep-level-" + key, verdict = verdictOf(1, raw, cal, inside(1, lowo));
    rows.push(rowOf(id, "both", "Expected points: level, " + label, "actual / expected", 1, raw, cal, { weeks: W, obs }, "linear", verdict,
      "Player-weeks the engine gave better than an even chance of playing, forecast before each deadline. Raw " + ivs(raw) + "; with the engine's position factors " + ivs(cal) +
      " — those factors were fitted on these same weeks, so that figure is in sample; refitted by the same rule without the week it is scored on, " + ivs(lowo) + "."));
    maps[id] = { method: "linear", params: { factors: CAL, source: "the engine's own position factors (DATA.model.calib), applied to every part but the appearance points; not refitted here", outOfSample: iv(lowo), rule: "halfway to the ratio, held to 0.85–1.15, refitted without the week" },
      fittedOn: { weeks: (bt.weeks || []).length, obs: (bt.points && bt.points.all && bt.points.all.n) || 0 } };
  });
  // slope of actual on expected, pooled least squares
  const slope = (s) => (s[4] - s[1] * s[2] / s[0]) / (s[3] - s[1] * s[1] / s[0]);
  const sums = pop.map((P) => { const v = new Float64Array(5); P.forEach((x) => { v[0] += 1; v[1] += x.ep; v[2] += x.pts; v[3] += x.ep * x.ep; v[4] += x.ep * x.pts; }); return v; });
  const raw = bootstrap(sums, slope);
  const fitAB = (s) => { const b = slope(s); return { a: (s[2] - b * s[1]) / s[0], b }; };
  const per2 = pop.map((P, h) => { const s = new Float64Array(5); sums.forEach((v, w) => { if (w !== h) for (let j = 0; j < 5; j++) s[j] += v[j]; }); const m = fitAB(s), v = new Float64Array(5);
    P.forEach((x) => { const p = m.a + m.b * x.ep; v[0] += 1; v[1] += p; v[2] += x.pts; v[3] += p * p; v[4] += p * x.pts; }); return v; });
  const cal = bootstrap(per2, slope), all = new Float64Array(5); sums.forEach((v) => { for (let j = 0; j < 5; j++) all[j] += v[j]; }); const ab = fitAB(all);
  rows.push(rowOf("ep-slope", "both", "Expected points: slope", "slope of actual on expected (pooled least squares)", 1, raw, cal, { weeks: W, obs: nObs }, "linear", verdictOf(1, raw, cal),
    "Below 1 means the forecasts spread wider than the outcomes: high forecasts run high and low ones low. Raw " + ivs(raw) + "; a straight-line map (actual ≈ a + b × expected) fitted without the week it is scored on gives " + ivs(cal) + ". Reported, not applied."));
  maps["ep-slope"] = { method: "linear", params: { a: rd(ab.a), b: rd(ab.b), form: "actual ≈ a + b × expected", applied: false }, fittedOn: { weeks: W, obs: nObs } };
  // the optimiser's pick: top 2/5/5/3 by expected points each week
  const top = (P, key) => { const out = []; [1, 2, 3, 4].forEach((q) => { P.filter((x) => x.pos === q).sort((a, b) => b[key] - a[key] || a.id - b.id).slice(0, SHAPE[q]).forEach((x) => out.push(x)); }); return out; };
  const tw = weeks.map((wk) => { const r = top(wk.players, "ep"), c = top(wk.players, "epCal"); return [r.reduce((a, x) => a + x.pts, 0), r.reduce((a, x) => a + x.ep, 0), c.reduce((a, x) => a + x.pts, 0), c.reduce((a, x) => a + x.epCal, 0)]; });
  const per3 = tw.map((v, h) => { let a = 0, e = 0; tw.forEach((u, w) => { if (w !== h) { a += u[0]; e += u[1]; } }); return new Float64Array([v[0], v[1], (a / e) * v[1], v[2], v[3]]); });
  const r3 = bootstrap(per3, (s) => s[0] / s[1]), c3 = bootstrap(per3, (s) => s[0] / s[2]), e3 = bootstrap(per3, (s) => s[3] / s[4]);
  rows.push(rowOf("ep-top15", "both", "Expected points of the players an optimiser would pick", "actual / expected, top 2/5/5/3 by expected points each week", 1, r3, c3, { weeks: W, obs: W * 15 }, "linear", verdictOf(1, r3, c3),
    "The optimiser's-curse test: if the players ranked highest were the ones the forecast overrated, this would sit below 1. Raw " + ivs(r3) + "; picked and forecast with the engine's position factors " + ivs(e3) +
    ". The shrink that would remove the shortfall is " + f3(r3 && r3.v) + " on the top fifteen's expected points; fitted without the week it is scored on it gives " + ivs(c3) + ". Reported beside the plan, never applied to the solver."));
  maps["ep-top15"] = { method: "linear", params: { shrink: rd(r3 && r3.v), applied: false, withEngineFactors: iv(e3) }, fittedOn: { weeks: W, obs: W * 15 } };
}

function binaryRow(id, what, obs, W, rows, maps, opts, extra) {
  if (!obs.length) { rows.push(unscored(id, "both", what, "calibration error in ten bins above chance", 0, "No forecasts of this kind could be rebuilt on the block.")); return null; }
  const A = analyseBinary(obs, W, opts), raw = A.raw.excess, cal = A.cal ? A.cal.excess : null;
  const line = (S) => "Brier " + f3(S.brier) + ", log loss " + f3(S.logLoss) + ", calibration error " + f3(S.ece) + " against " + f3(S.chance) + " from chance alone";
  rows.push(rowOf(id, "both", what, "calibration error in ten bins above what chance alone gives", 0, raw, cal, { weeks: A.weeks, obs: A.N }, A.chosen, verdictOf(0, raw, cal),
    (extra ? extra + " " : "") + "Raw: " + line(A.raw) + " (the base rate alone scores Brier " + f3(A.raw.rate * (1 - A.raw.rate)) + ")." +
    (A.cal ? " Recalibrated by " + A.chosen + ", fitted without the week it is scored on: " + line(A.cal) + "." : " Kept as it is: " + A.why + ".")));
  maps[id] = { method: A.chosen, params: Object.assign(mapParams(A.chosen, A.fitAll), {
      brier: { raw: rd(A.raw.brier), cal: A.cal ? rd(A.cal.brier) : null, baseRate: rd(A.raw.rate * (1 - A.raw.rate)) }, logLoss: { raw: rd(A.raw.logLoss), cal: A.cal ? rd(A.cal.logLoss) : null },
      ece: { raw: rd(A.raw.ece), chance: rd(A.raw.chance), cal: A.cal ? rd(A.cal.ece) : null }, reliability: A.raw.bins,
      selection: Object.assign({ by: "leave-one-week-out log loss; kept only if it beats identity by more than one bootstrap standard error, on at least " + MIN_WEEKS + " weeks and " + MIN_OBS + " observations", why: A.why }, A.selection) }),
    fittedOn: { weeks: A.weeks, obs: A.N } };
  return A;
}

function matchRow(weeks, W, rows, maps) {
  const fx = weeks.map((wk) => wk.fixtures);
  if (!fx.some((f) => f.length)) { rows.push(unscored("match-odds", "both", "Match result odds", "ranked probability score above what the odds expect", 0, "No finished matches in the window.")); return; }
  const rps = (F, o) => { const c1 = F[0], c2 = F[0] + F[1], o1 = o === 0 ? 1 : 0, o2 = o <= 1 ? 1 : 0; return 0.5 * ((c1 - o1) * (c1 - o1) + (c2 - o2) * (c2 - o2)); };
  const erps = (F) => { const c1 = F[0], c2 = F[0] + F[1]; return 0.5 * (c1 * (1 - c1) + c2 * (1 - c2)); };
  const per = fx.map((F) => { const v = new Float64Array(7); F.forEach((m) => { v[0] += 1; v[1] += rps(m.f, m.out); v[2] += erps(m.f); v[3] += rps(m.base, m.out); if (m.bk) { v[4] += 1; v[5] += rps(m.bk, m.out); v[6] += rps(m.f, m.out); } }); return v; });
  const raw = bootstrap(per, (s) => (s[1] - s[2]) / s[0]), skill = bootstrap(per, (s) => 1 - s[1] / s[3]);
  const tot = new Float64Array(7); per.forEach((v) => { for (let j = 0; j < 7; j++) tot[j] += v[j]; });
  const bkWeeks = weeks.filter((wk) => wk.fixtures.some((m) => m.bk)).map((wk) => wk.k), n = tot[0];
  const bkLine = tot[4] ? " Bookmaker prices are in the block for GW" + bkWeeks.join(" and GW") + " (" + tot[4] + " matches): de-vigged, they score " + f3(tot[5] / tot[4]) + " against the engine's " + f3(tot[6] / tot[4]) + " on the same matches (lower is better; too few to give an interval)." :
    " The block carries no bookmaker prices for these weeks, so there is no market benchmark.";
  rows.push(rowOf("match-odds", "both", "Match result odds", "ranked probability score above what the odds themselves expect", 0, raw, null, { weeks: W, obs: n }, "none", verdictOf(0, raw, null),
    "Home, draw and away chances from the fixture rates, before each deadline. Ranked probability score " + f3(tot[1] / n) + " against " + f3(tot[3] / n) + " for the base rate of the matches before (skill " + ivs(skill) + ", above 0 means better than the base rate)." + bkLine));
  maps["match-odds"] = { method: "none", params: { rps: rd(tot[1] / n), rpsBase: rd(tot[3] / n), skill: iv(skill), bookmaker: tot[4] ? { weeks: bkWeeks, matches: tot[4], rps: rd(tot[5] / tot[4]), engineRps: rd(tot[6] / tot[4]) } : null }, fittedOn: { weeks: W, obs: n } };
}

function rangeRow(id, label, sets, Wn, rows, maps) {
  const W = sets.length, n = sets.reduce((a, s) => a + s.length, 0);
  if (W < 2 || !n) { rows.push(unscored(id, "both", "Team score ranges: " + label, "share inside the central 80% range", 0.8, "The simulation could not be rebuilt for enough weeks.", { weeks: W, obs: n })); return; }
  const cover = (lo, hi, y) => (y >= lo - 1e-9 && y <= hi + 1e-9 ? 1 : 0);
  const zAll = sets.map((S) => S.map((t) => (t.sd > 0 ? (t.y - t.m) / t.sd : 0)));
  const kOf = (skip) => { let a = 0, c = 0; zAll.forEach((Z, w) => { if (w === skip) return; Z.forEach((z) => { a += z * z; c++; }); }); return c ? Math.sqrt(a / c) : 1; };
  const confOf = (skip) => { const r = []; zAll.forEach((Z, w) => { if (w !== skip) Z.forEach((z) => r.push(z)); }); r.sort((a, b) => a - b); const N = r.length;
    return LEVELS.map((L) => { const li = clamp(Math.floor((N + 1) * (1 - L.a) / 2) - 1, 0, N - 1), hi = clamp(Math.ceil((N + 1) * (1 + L.a) / 2) - 1, 0, N - 1); return [r[li], r[hi]]; }); };
  const per = { identity: [], spread: [], conformal: [] };
  sets.forEach((S, h) => { const k = kOf(h), cf = confOf(h), vi = new Float64Array(4), vs = new Float64Array(4), vc = new Float64Array(4);
    S.forEach((t) => { vi[0]++; vs[0]++; vc[0]++; LEVELS.forEach((L, j) => { vi[j + 1] += cover(t.q[L.lo], t.q[L.hi], t.y); vs[j + 1] += cover(t.m + k * (t.q[L.lo] - t.m), t.m + k * (t.q[L.hi] - t.m), t.y); vc[j + 1] += cover(t.m + t.sd * cf[j][0], t.m + t.sd * cf[j][1], t.y); }); });
    per.identity.push(vi); per.spread.push(vs); per.conformal.push(vc); });
  const cov = {}, dev = {}; Object.keys(per).forEach((m) => { const t = new Float64Array(4); per[m].forEach((v) => { for (let j = 0; j < 4; j++) t[j] += v[j]; }); cov[m] = LEVELS.map((L, j) => t[j + 1] / t[0]); dev[m] = LEVELS.reduce((a, L, j) => a + Math.abs(cov[m][j] - L.a), 0) / LEVELS.length; });
  const chosen = ["identity", "spread", "conformal"].reduce((b, m) => (dev[m] < dev[b] - 1e-12 ? m : b), "identity");
  const raw = bootstrap(per.identity, (s) => s[2] / s[0]), cal = chosen === "identity" ? null : bootstrap(per[chosen], (s) => s[2] / s[0]);
  const trip = (c) => c.map((x) => pc(x)).join(" / "), kAll = kOf(-1), cAll = confOf(-1);
  rows.push(rowOf(id, "both", "Team score ranges: " + label, "share of actual scores inside the central 80% range", 0.8, raw, cal, { weeks: W, obs: n }, chosen, verdictOf(0.8, raw, cal),
    "Inside the central 50 / 80 / 90% ranges: " + trip(cov.identity) + " as simulated. Fitted without the week each is scored on: one spread factor gives " + trip(cov.spread) + ", split-conformal ranges " + trip(cov.conformal) +
    ". Kept: " + (chosen === "identity" ? "the ranges as simulated, nearest to nominal" : chosen === "spread" ? "the spread factor, nearest to nominal" : "the conformal ranges, nearest to nominal") + ". Whole-number scores land on a range's edge often, so closed ranges over-cover a little." +
    (Wn > W ? " " + (Wn - W) + " week(s) left out: the simulation could not be rebuilt." : "")));
  maps[id] = { method: chosen, params: { k: rd(kAll), conformal: Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), [rd(cAll[j][0]), rd(cAll[j][1])]])),
      coverage: Object.fromEntries(Object.keys(cov).map((m) => [m, Object.fromEntries(LEVELS.map((L, j) => [String(Math.round(L.a * 100)), rd(cov[m][j])]))])), chosenBy: "mean distance from nominal over the 50, 80 and 90% ranges, out of sample" },
    fittedOn: { weeks: W, obs: n } };
}

/* ─────────────── build ─────────────── */
function build(opts) {
  opts = opts || {}; const t0 = Date.now(), root = opts.root || path.join(__dirname, ".."); WIDENED = 0;
  const DATA = opts.data || JSON.parse(fs.readFileSync(path.join(root, "data", "mc_data.json"), "utf8"));
  const E = require(path.join(root, "src", "mc_engine.js")), B = require(path.join(root, "pipeline", "backtest.js"));
  let floor = 3; try { const m = /g >= (\d+) && g <= DATA\.gw\.lastDone/.exec(fs.readFileSync(path.join(root, "pipeline", "calibrate.js"), "utf8")); if (m) floor = +m[1]; } catch (e) { /* the default floor */ }
  const ks = opts.weeks || DATA.gw.withData.filter((g) => g >= floor && g <= DATA.gw.lastDone);
  let hash = null; try { const { buildInput } = require(path.join(root, "pipeline", "export.js")); hash = buildInput(DATA, E.create(DATA)).hash; } catch (e) { hash = null; }
  const o = { nsim: opts.nsim != null ? opts.nsim : NSIM, nrand: opts.nrand != null ? opts.nrand : NRAND, nbest: opts.nbest != null ? opts.nbest : NBEST };
  const weeks = collect({ DATA, E, B, ks, o }), W = weeks.length, rows = [], maps = {};
  const bopts = { minWeeks: opts.minWeeks, minObs: opts.minObs, leak: opts.leak };

  epRows(weeks, W, { DATA }, rows, maps);
  const pl = (fn) => { const out = []; weeks.forEach((wk) => wk.players.forEach((x) => { const r = fn(x); if (r) out.push({ w: wk.w, p: r[0], y: r[1] }); })); return out; };
  binaryRow("p-start", "Chance of starting", pl((x) => (x.prior ? [x.ps, x.started] : null)), W, rows, maps, bopts, "Every player with minutes before the week and a fixture in it.");
  binaryRow("p-60", "Chance of 60 minutes", pl((x) => (x.prior ? [x.p60, x.mins >= 60 ? 1 : 0] : null)), W, rows, maps, bopts, "The same players; 60 minutes or more in the week.");
  const cs = []; weeks.forEach((wk) => wk.fixtures.forEach((m) => { cs.push({ w: wk.w, p: Math.exp(-m.la), y: m.as === 0 ? 1 : 0 }); cs.push({ w: wk.w, p: Math.exp(-m.lh), y: m.hs === 0 ? 1 : 0 }); }));
  binaryRow("p-cs", "Clean-sheet chance", cs, W, rows, maps, bopts, "One per side per match, from the fixture rates.");
  matchRow(weeks, W, rows, maps);
  const simWeeks = weeks.filter((wk) => wk.sim), simIdx = new Map(simWeeks.map((wk, i) => [wk.w, i])), Ws = simWeeks.length;
  const big = (key, cut) => { const out = []; simWeeks.forEach((wk) => wk.sim.big.forEach((b) => out.push({ w: simIdx.get(wk.w), p: b[key], y: b.pts >= cut ? 1 : 0 }))); return out; };
  const simNote = "Simulated, " + o.nsim + " draws a week, every player with minutes before the week as a one-man side; Monte Carlo error in each chance is under 0.012." + (W > Ws ? " " + (W - Ws) + " week(s) left out: the simulation could not be rebuilt." : "");
  if (Ws) { binaryRow("p-big6", "A score of 6 or more", big("p6", 6), Ws, rows, maps, bopts, simNote); binaryRow("p-big10", "A score of 10 or more", big("p10", 10), Ws, rows, maps, bopts, simNote); }
  else { rows.push(unscored("p-big6", "both", "A score of 6 or more", "calibration error in ten bins above chance", 0, "The simulation could not be rebuilt for any week.")); rows.push(unscored("p-big10", "both", "A score of 10 or more", "calibration error in ten bins above chance", 0, "The simulation could not be rebuilt for any week.")); }
  rangeRow("range-random", "random legal elevens with an armband", simWeeks.map((wk) => wk.sim.random), W, rows, maps);
  rangeRow("range-best", "best elevens of random fifteens", simWeeks.map((wk) => wk.sim.best), W, rows, maps);

  let ledger = { rows: 0, resolved: 0, brier: null, logLoss: null, coverage80: null, note: "The forecast ledger could not be read." };
  try { ledger = require(path.join(root, "pipeline", "score_ledger.cjs")).score(root, DATA); } catch (e) { ledger.note = "The forecast ledger could not be scored: " + String(e && e.message || e); }

  const nWide = WIDENED, teams = (DATA.teams || []).map((t) => t.s), odd = [];
  ks.forEach((k) => teams.forEach((t) => { const n = DATA.fixtures.filter((f) => f.gw === k && (f.h === t || f.a === t)).length; if (n !== 1) odd.push(t + " GW" + k + " (" + n + ")"); }));
  const bkW = weeks.filter((wk) => wk.fixtures.some((m) => m.bk)).map((wk) => wk.k);
  const limits = [
    "This rests on " + W + " gameweeks (GW" + ks[0] + " to GW" + ks[ks.length - 1] + ") of one season; every interval is wide, and a bootstrap over so few weeks runs a little narrow.",
    "Weeks are the unit: the same players recur week after week, so player-weeks are not independent and are never resampled one by one.",
    "Forecasts are rebuilt as the engine would have made them before each deadline, but without that week's injury flags, team news or desk research, which the live engine sees; part of any gap is that.",
    "The engine's position factors were fitted on these same weeks, so the figures with them are in sample; the out-of-sample figures refit them without the week scored.",
    odd.length ? "The window holds " + odd.length + " blank or double team-week(s) (" + odd.slice(0, 4).join(", ") + (odd.length > 4 ? ", …" : "") + "), too few to say how the forecasts behave in one." : "No double or blank gameweek falls in the window, so nothing here speaks for one.",
    "Every map here is reported beside the forecasts, never applied to the solver's inputs: a correction drives only after three transitions ahead and a two-week hold-out.",
    "Team ranges are tested on random and optimised elevens, not on the manager's own picks week by week, which are too few to score.",
    bkW.length ? "Bookmaker prices are in the block for " + bkW.length + " gameweek(s) only (GW" + bkW.join(", GW") + "), too few to say whether the engine or the market is better calibrated." : "The block carries no bookmaker prices in the window, so there is no market benchmark.",
    "Classic and Draft forecasts are scored apart and never added together; the player-level rows above serve both games.",
    nWide ? "Where a few-week statistic fell outside its percentile interval, the interval was widened to reach it (" + nWide + " statistic(s))." : "Every point estimate fell inside its own percentile interval; none had to be widened.",
  ];
  weeks.filter((wk) => wk.simErr).forEach((wk) => limits.push("GW" + wk.k + "'s simulation could not be rebuilt (" + wk.simErr + "), so the simulated rows leave it out."));

  const out = { at: new Date().toISOString(), hash, window: { from: ks[0], to: ks[ks.length - 1], weeks: W }, seed: SEED, ms: Date.now() - t0, rows, maps, ledger, limits };
  if (opts.keep) Object.defineProperty(out, "_debug", { value: { weeks }, enumerable: false });
  return out;
}
const stable = (o) => { const c = Object.assign({}, o); delete c.at; delete c.ms; return JSON.stringify(c, null, 1) + "\n"; };

module.exports = { build, stable, analyseBinary, lowoPredict, fitIsotonic, isoPredict, isMonotone, bootstrap, MAPS, actualScore, eceOf, eceChance, SEED, BOOT };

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
