#!/usr/bin/env node
/* pipeline/forecast.cjs — the finishing forecast, rebuilt from the block on every refresh (the manager's asks of 4 Dec 2026:
   "Update finishing forecast to today", "Rebuild the forecast inside the refresh chain"). It replaces the hand-built snapshot
   of 30 Nov (an analysis outside the chain) with the same method, ported, and writes data/forecast.json in the schema the app
   already reads (at, dataAt, basis, source, classic {basis, sections, cup}, draft {basis, sections, cup}); precompute.cjs folds
   it into PRE.forecast. Classic and Draft are forecast apart and never added, averaged or compared (N3).

   INPUTS. data/mc_data.json (the engine block: ownership, E.ep, E.bestXI, the Draft league), data/live.json (the six
   mini-leagues, every rival's weeks and chips, his own history, the published averages, and the optional forecastFeed:
   the game's chip counts, the Classic head-to-head tables and his fixtures, a sample of the overall table, the cup's
   schedule), data/plan.json (the plan of record to its chip stop), data/solver_season.json (GW20–38 of the plan, used only
   when it was solved on this data for this plan) and data/forecast_cal.json (the record's constants, refitted offline by
   pipeline/forecast_cal.cjs from every deadline with an engine block in git).

   THE MODEL (the 30 Nov shared model, recomputed here each run):
     field      mean[g] = kappa × the engine's ownership-weighted squad EP (players flagged today held at today's share) +
                the field's chips still to come; spread sd_cross = cv × mean; weekly noise sd_idio = √(sd_cross² − tau²)
     rivals     base[g] + beta(n) × excess + chips: excess is the rival's own net points against the base, chips out, over the
                weeks played; beta(n) = n·tau²/(n·tau² + sigma²) from the rivals' own weeks (one-way ANOVA); a lasting term
                N(0, √(1−beta)·tau) drawn once a simulation; each chip still held played with RIVAL_USE in its half
     central    he follows the plan of record: its expected points × the factor his plan's elevens earned on the record
                (forecast_cal plan.factor), with that factor's uncertainty drawn once a simulation (relativeSd)
     floor      his own record carried forward by the same rule as every rival, with his plan's chips at the record's gains
     shared     one kappa draw moves everyone; rivals' weekly noise correlates at rho (measured on the rivals); the weekly
                shock every manager shares is left out of ranks and kept for points
   Chances are as drawn by this model, not calibrated. Nothing prints 0% or 100%. What the forecast ledger
   (pipeline/score_ledger.cjs forecastRows) scores as it resolves: the 10th–90th ranges of each mini-league place it can match
   to a league in the block by its place now, of the overall rank (Central case) and of his points, at GW19 and GW38; and on
   the Draft side the place and head-to-head points ranges and the Top 3 and Last chances. Not scored yet: every Classic chance
   (first, top 3, a rival's chance to win, "higher than today", the knockout's reach and win, the cup), the floor and scenario
   rows, the Draft "First" row, and the Classic head-to-head rows (the block carries no head-to-head league to match them to).

   Deterministic: fixed seeds, no clock; `at` and `dataAt` are the block's own time (mc_data.json asOf). Two runs give the same
   bytes. build(opts) returns the object; opts.tweak is for the tests only (a planted level, a rival's points, a failed feed).
     node pipeline/forecast.cjs                 write data/forecast.json
     node pipeline/forecast.cjs --print         build and print the headline, write nothing
     node pipeline/forecast.cjs --out PATH      write somewhere else
     node pipeline/forecast.cjs --live PATH     read another live.json (a scratch fetch) */
"use strict";
const fs = require("fs"), path = require("path");

const CHIPS = ["wildcard", "freehit", "bboost", "3xc"];
/* Named constants, each dated with its source. Everything else is computed from the block or from data/forecast_cal.json. */
const K = {
  FIELD_ACTIVE: { v: 0.6, src: "30 Nov 2026 rank analysis: 25 of 40 managers sampled across the overall table made a transfer or played a chip in GW8–12" },
  FIELD_USE: { v: 0.9, src: "assumption of 30 Nov 2026: an active manager plays a chip he holds before it expires 9 times in 10" },
  RIVAL_USE: { v: 0.95, src: "assumption of 30 Nov 2026: a mini-league or head-to-head rival plays each chip he holds before it expires" },
  FIELD_REL: { tau: 2.97, sigma: 11.26, beta12: 0.367, src: "30 Nov 2026 rank analysis: 40 managers sampled across the overall table, 30 with all 12 weeks; ANOVA 0.454 and split-half 0.278 at 12 weeks, beta = their mean, scaled by n weeks with the same tau and sigma" },
  BIG_WEEK_SD: { v: 1.15, src: "assumption of 30 Nov 2026: a bench-boost or triple-captain week is 15% more spread" },
  WC_WEEKS: { v: 4, src: "30 Nov 2026 rank analysis: a wildcard's gain is measured over its week and the three after it, against the four before" },
  KO_SEEDING: { v: [[0, 7], [3, 4], [1, 6], [2, 5]], src: "assumption of 30 Nov 2026: the head-to-head knockout seeds 1v8, 4v5, 2v7, 3v6 from the table, the AVERAGE row cannot qualify" },
  DRAFT_WIN_SHARES: { v: [0.45, 0.55, 0.6], src: "30 Nov 2026 forecast: what the re-draft is worth at a 45%, 55% and 60% win share, beside the coin flip" },
  FIELD_TRANSFERS: { v: 2, src: "30 Nov 2026 forecast: a scenario in which the field's own transfers are worth 2 points a week, which the held ownership does not see" },
};
const SIMS = { leagues: 50000, field: 200000, me: 20000, h2h: 10000, draft: 40000 };
const SEED = { leagues: 20261201, overall: 20261202, h2h: 20261203, draft: 20261204 };

/* ───────────── small helpers ───────────── */
function rng(seed) {
  let a = seed >>> 0, spare = null;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => { if (spare !== null) { const s = spare; spare = null; return s; } let x = u(); while (x === 0) x = u(); const y = u(), r = Math.sqrt(-2 * Math.log(x)); spare = r * Math.sin(2 * Math.PI * y); return r * Math.cos(2 * Math.PI * y); };
  return { u, n };
}
const sum = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const sdev = (a) => { if (a.length < 2) return NaN; const m = mean(a); let s = 0; for (const x of a) s += (x - m) * (x - m); return Math.sqrt(s / (a.length - 1)); };
const range = (a, b) => { const o = []; for (let g = a; g <= b; g++) o.push(g); return o; };
function quant(arr, p) { const s = Float64Array.from(arr).sort(); if (!s.length) return NaN; return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]; }
function q3(arr) { const s = Float64Array.from(arr).sort(), n = s.length, at = (p) => s[Math.min(n - 1, Math.max(0, Math.ceil(p * n) - 1))]; return { p10: at(0.1), p50: at(0.5), p90: at(0.9) }; }
function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
const Phi = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
const ord = (n) => { n = Math.round(n); const t = n % 100, d = n % 10; return n + (t >= 11 && t <= 13 ? "th" : d === 1 ? "st" : d === 2 ? "nd" : d === 3 ? "rd" : "th"); };
/* A chance as printed: never 0% or 100% (N5). */
function pct(p) {
  if (!(p >= 0.001)) return "under 0.1%";
  if (p > 0.999) return "over 99.9%";
  return (p < 0.1 || p > 0.9 ? (Math.round(p * 1000) / 10).toFixed(1) : String(Math.round(p * 100))) + "%";
}
function rk(r) { r = Math.round(r); if (r >= 1e6) return (Math.round(r / 1e4) / 100).toFixed(2) + "m"; if (r >= 1e3) return Math.round(r / 1e3) + "k"; return String(Math.max(1, r)); }
const placeCell = (q) => ord(q.p50) + " (" + Math.round(q.p10) + "–" + Math.round(q.p90) + ")";
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const grp = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const signed = (x) => (x >= 0 ? "+" : "−") + r1(Math.abs(x));
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WORDS = ["no", "one", "two", "three", "four", "five", "six"];

/* ───────────── the record: chip gains, reliability, spread (the rivals' own weeks) ───────────── */
function chipGains(pop, avg) {
  const res = { "3xc": [], bboost: [], freehit: [], wildcard: [] };
  pop.forEach((m) => {
    const ex = {}; Object.keys(m.w).forEach((g) => { ex[g] = m.w[g][0] - avg[g]; });
    const plain = Object.keys(ex).filter((g) => !m.chips[g]).map(Number); if (plain.length < 4) return;
    const base = mean(plain.map((g) => ex[g]));
    Object.keys(m.chips).map(Number).forEach((g) => { const c = m.chips[g]; if (!(g in ex)) return;
      if (c !== "wildcard") { if (res[c]) res[c].push(ex[g] - base); return; }
      const after = range(g, g + 3).filter((h) => h in ex && (h === g || !m.chips[h])).map((h) => ex[h]);
      const before = range(g - 4, g - 1).filter((h) => h in ex && !m.chips[h]).map((h) => ex[h]);
      if (after.length >= 2 && before.length >= 2) res.wildcard.push(mean(after) - mean(before)); });
  });
  const out = {}; Object.keys(res).forEach((c) => { const v = res[c]; out[c] = { n: v.length, mean: v.length ? mean(v) : 0, se: v.length > 1 ? sdev(v) / Math.sqrt(v.length) : null }; });
  return out;
}
function reliability(pop, weeks, avg, gain) {
  const rows = pop.filter((m) => weeks.every((g) => g in m.w)).map((m) => weeks.map((g) => { const c = m.chips[g]; return m.w[g][0] - avg[g] - (c && c !== "wildcard" ? gain[c] : 0); }));
  const n = rows.length, k = weeks.length; if (n < 10 || k < 4) return null;
  const means = rows.map(mean), grand = mean(means);
  const msb = k * sum(means.map((x) => (x - grand) ** 2)) / (n - 1);
  let ssw = 0; rows.forEach((r, i) => r.forEach((v) => { ssw += (v - means[i]) ** 2; })); const msw = ssw / (n * (k - 1));
  const tau2 = Math.max(0, (msb - msw) / k);
  // rivals in his leagues move a little together beyond the field: the average pairwise correlation of the weekly residuals
  let tot = 0, diag = 0; for (let w = 0; w < k; w++) { let s = 0; rows.forEach((r, i) => { const e = r[w] - means[i]; s += e; diag += e * e; }); tot += s * s; }
  const rho = Math.min(0.3, Math.max(0, (tot - diag) / ((n - 1) * diag)));
  return { n, k, tau: Math.sqrt(tau2), sigma: Math.sqrt(msw), rho };
}

/* ───────────── build ───────────── */
function build(opts) {
  opts = opts || {};
  const root = path.resolve(opts.root || path.join(__dirname, ".."));
  const rd = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
  const tryRd = (rel) => { try { return rd(rel); } catch (e) { return null; } };
  const MC = opts.mc || rd("data/mc_data.json"), LIVE = opts.live || rd("data/live.json"), PLAN = opts.plan || rd("data/plan.json");
  const CAL = opts.cal !== undefined ? opts.cal : tryRd("data/forecast_cal.json");
  const SS = opts.season !== undefined ? opts.season : tryRd("data/solver_season.json");
  const ENG = opts.engine || require(path.join(root, "src", "mc_engine.js"));
  const tweak = opts.tweak || {};
  const sims = Object.assign({}, SIMS, opts.sims || {});
  const meShift = Number(tweak.meShift) || 0, floorShift = Number(tweak.floorShift) || 0, rivalAdd = tweak.rivalAdd || {};

  if (!MC || !MC.gw || !Number.isInteger(MC.gw.next)) throw new Error("data/mc_data.json carries no next gameweek");
  if (typeof MC.asOf !== "string") throw new Error("data/mc_data.json carries no time (asOf)");
  if (!CAL || !CAL.constants || !CAL.constants.plan || !CAL.constants.kappaIncl) throw new Error("data/forecast_cal.json is missing or has no plan factor: run node pipeline/forecast_cal.cjs --write");
  const next = MC.gw.next, ME = LIVE.entry && LIVE.entry.id;
  const pw = PLAN && PLAN.plan && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks : [];
  if (!pw.length || pw[0].gw !== next) throw new Error("the plan of record starts at GW" + (pw[0] && pw[0].gw) + " but the block is for GW" + next);
  const E = ENG.create(MC);

  /* the published record */
  const EVS = LIVE.events || [], avg = {}; EVS.forEach((e) => { avg[e.id] = Number(e.average_entry_score); });
  const fin = EVS.filter((e) => e.finished === true).map((e) => e.id).sort((a, b) => a - b), last = fin[fin.length - 1];
  if (last !== next - 1) throw new Error("the block's last finished gameweek is GW" + last + ", not the one before GW" + next);
  const feed = tweak.feed !== undefined ? tweak.feed : (LIVE.forecastFeed || null);
  const feedWhy = !feed ? "this refresh's live data carries no forecast feed" : feed.why ? "the forecast feed failed (" + feed.why + ")" : null;
  const fev = {}; if (feed && Array.isArray(feed.events)) feed.events.forEach((e) => { if (e && Number.isInteger(e.id) && e.ranked > 0) fev[e.id] = e; });
  const haveChipCounts = fin.every((g) => fev[g] && fev[g].chips);

  const asPop = (r, chips) => { const w = {}; (r.gws || []).forEach((x) => { if (fin.includes(x[0])) w[x[0]] = [Number(x[1]) || 0, Number(x[2]) || 0]; }); const c = {}; (chips || []).forEach((x) => { if (x && CHIPS.includes(x.name)) c[x.event] = x.name; }); return { w, chips: c }; };
  const POP = Object.keys(LIVE.rivals || {}).filter((k) => Array.isArray(LIVE.rivals[k].gws)).map((k) => Object.assign({ id: +k }, asPop(LIVE.rivals[k], LIVE.rivals[k].chips)));
  const CG = chipGains(POP, avg); const GAIN = { "3xc": CG["3xc"].mean, bboost: CG.bboost.mean, freehit: CG.freehit.mean, wildcard: CG.wildcard.mean * K.WC_WEEKS.v };
  const REL = reliability(POP, fin, avg, GAIN); if (!REL) throw new Error("too few rivals with every finished week to measure their reliability");
  const betaR = (n) => n * REL.tau * REL.tau / (n * REL.tau * REL.tau + REL.sigma * REL.sigma), resR = (n) => Math.sqrt(1 - betaR(n)) * REL.tau;
  const rho = REL.rho;
  // the spread across managers in one week, chip weeks stripped, as a share of the week's mean
  const cvW = fin.map((g) => { const xs = POP.filter((m) => g in m.w).map((m) => { const c = m.chips[g]; return m.w[g][0] - (c && c !== "wildcard" ? GAIN[c] : 0); }); return xs.length > 5 ? sdev(xs) / avg[g] : NaN; }).filter(Number.isFinite);
  const CV = mean(cvW);

  /* the field's chips inside each published average (the game's own counts), and kappa without them.
     Without the game's counts (no feed, a failed feed, or one with no chip counts) the field's chips are estimated from the
     rivals' own, the rivals standing for the active share of the field (FIELD_ACTIVE). Before 4 Dec 2026 that path set them to
     none and fell back to kappa with the chips inside, so each rival's base already carried the field's average chips and his
     own held chips were added on top, while the field lost its chips still to come (review of E-234). The notes say which
     source was used. */
  const chipSource = haveChipCounts ? "game" : "rivals";
  const popShare = (g, c) => { const xs = POP.filter((m) => g in m.w); return xs.length ? xs.filter((m) => m.chips[g] === c).length / xs.length : 0; };
  const boostPast = {}; fin.forEach((g) => { if (!haveChipCounts) { let b = 0; ["3xc", "bboost", "freehit"].forEach((k) => { b += popShare(g, k) * GAIN[k]; });
      range(Math.max(1, g - K.WC_WEEKS.v + 1), g).forEach((h) => { b += popShare(h, "wildcard") * GAIN.wildcard / K.WC_WEEKS.v; });
      boostPast[g] = K.FIELD_ACTIVE.v * b; return; }
    const c = fev[g].chips; let b = 0; ["3xc", "bboost", "freehit"].forEach((k) => { b += (c[k] || 0) * GAIN[k]; });
    range(Math.max(1, g - K.WC_WEEKS.v + 1), g).forEach((h) => { if (fev[h]) b += (fev[h].chips.wildcard || 0) * GAIN.wildcard / K.WC_WEEKS.v; });
    boostPast[g] = b / fev[g].ranked; });
  const basePast = {}; fin.forEach((g) => { basePast[g] = avg[g] - boostPast[g]; });
  const CR = (CAL.rows || []).filter((r) => r.field && r.field.ep > 0 && Number.isFinite(r.field.avg));
  let kappa, kSe, shock;
  if (CR.length >= 3 && CR.every((r) => r.gw in boostPast)) {
    kappa = sum(CR.map((r) => r.field.avg - boostPast[r.gw])) / sum(CR.map((r) => r.field.ep));
    kSe = sdev(CR.map((r) => (r.field.avg - boostPast[r.gw]) / r.field.ep)) / Math.sqrt(CR.length);
    shock = sdev(CR.map((r) => r.field.avg - boostPast[r.gw] - kappa * r.field.ep));
  } else { kappa = CAL.constants.kappaIncl.value; kSe = CAL.constants.kappaIncl.se; shock = CAL.constants.commonShockIncl ? CAL.constants.commonShockIncl.value : 0; }

  /* the field's expected points to GW38 on today's ownership */
  const G = range(next, 38), H1 = G.filter((g) => g <= 19), H2 = G.filter((g) => g >= 20);
  const FENG = {}, FLAG = {}, FADJ = {};
  G.forEach((g) => { let s = 0, f = 0; (MC.players || []).forEach((p) => { const w = (Number(p.own) || 0) / 100; if (!w) return; const e = E.ep(p, g); if (!Number.isFinite(e)) return; s += w * e; if (p.st !== "a") f += w * e; }); FENG[g] = s; FLAG[g] = f; });
  G.forEach((g) => { FADJ[g] = FENG[g] - Math.max(0, FLAG[g] - FLAG[next]); });
  // the field's chips still to come: set one by GW19, set two by GW38, active managers only
  let boost1 = 0, boost2 = 0, left1 = null;
  if (haveChipCounts) {
    const N0 = fev[last].ranked; left1 = {};
    CHIPS.forEach((c) => { const played = fin.filter((g) => g <= 19).reduce((s, g) => s + (fev[g].chips[c] || 0), 0); left1[c] = Math.max(0, 1 - played / N0 / K.FIELD_ACTIVE.v); });
  } else {   // the active share still holding each set-one chip, read off the rivals
    left1 = {}; CHIPS.forEach((c) => { left1[c] = POP.length ? mean(POP.map((m) => (Object.keys(m.chips).some((g) => m.chips[g] === c && +g <= 19) ? 0 : 1))) : 1; });
  }
  boost1 = H1.length ? K.FIELD_ACTIVE.v * K.FIELD_USE.v * sum(CHIPS.map((c) => left1[c] * GAIN[c])) / H1.length : 0;
  boost2 = K.FIELD_ACTIVE.v * K.FIELD_USE.v * sum(CHIPS.map((c) => GAIN[c])) / 19;
  const base = {}, fmean = {}, sdi = {}, boostF = {};
  G.forEach((g) => { base[g] = kappa * FADJ[g]; boostF[g] = g <= 19 ? boost1 : boost2; fmean[g] = base[g] + boostF[g]; sdi[g] = Math.sqrt(Math.max(1, (CV * fmean[g]) ** 2 - REL.tau * REL.tau)); });

  /* the manager: the plan of record, GW20–38 from the season solve when it was solved for this plan on this data */
  const model = {}, chip = {}; pw.forEach((w) => { model[w.gw] = Number(w.epNet); chip[w.gw] = w.chip || null; });
  const lastPlan = pw[pw.length - 1].gw; let seasonOk = false, seasonWhy = "";
  try {
    const pk = require(path.join(root, "pipeline", "season_ep.cjs")).planKey(PLAN);
    const P = SS && SS.paths && SS.paths.plan;
    if (!SS) seasonWhy = "no season solve"; else if (SS.hash !== PLAN.hash) seasonWhy = "the season solve is on other data"; else if (SS.planKey !== pk) seasonWhy = "the season solve is for another plan";
    else if (!P || !Array.isArray(P.windows) || !P.windows.length || P.windows[0].from !== lastPlan + 1 || P.windows[P.windows.length - 1].to !== 38) seasonWhy = "the season solve does not run from GW" + (lastPlan + 1) + " to GW38";
    else {
      const bbw = pw.find((w) => w.chip === "bboost"), benchIds = bbw ? (bbw.bench || []).concat(bbw.gk2 ? [bbw.gk2] : []) : [];
      P.windows.forEach((win) => { const wk = range(win.from, win.to), bumps = {};
        (win.chips || []).forEach((c) => { chip[c.gw] = c.chip;
          if (c.chip === "3xc") { let m = 0; (MC.players || []).forEach((p) => { const e = E.ep(p, c.gw); if (e > m) m = e; }); bumps[c.gw] = m; }
          if (c.chip === "bboost") bumps[c.gw] = benchIds.length ? sum(benchIds.map((id) => (E.P[id] ? E.ep(E.P[id], c.gw) : 0))) : 0; });
        const b = win.total - sum(Object.values(bumps)), fs_ = sum(wk.map((g) => FADJ[g]));
        wk.forEach((g) => { model[g] = b * FADJ[g] / fs_ + (bumps[g] || 0); chip[g] = chip[g] || null; }); });
      seasonOk = true;
    }
  } catch (e) { seasonWhy = "the season solve could not be read (" + e.message + ")"; }
  if (!seasonOk) { const plain = pw.filter((w) => !w.chip), rate = sum(plain.map((w) => w.epNet)) / sum(plain.map((w) => FADJ[w.gw]));
    G.filter((g) => g > lastPlan).forEach((g) => { model[g] = rate * FADJ[g]; chip[g] = null; }); }
  G.forEach((g) => { if (!(g in chip)) chip[g] = null; });
  const myChips = (LIVE.history && LIVE.history.chips || []).filter((c) => CHIPS.includes(c.name));
  const hasSet2 = (c) => myChips.some((x) => x.name === c && x.event >= 20) || H2.some((g) => chip[g] === c);
  // set-two chips the season solve does not play (it has no free hit) are added once at the record's gain, week unknown
  const extra2 = H2.length ? CHIPS.filter((c) => !hasSet2(c)).reduce((s, c) => s + GAIN[c], 0) : 0, extra2Names = H2.length ? CHIPS.filter((c) => !hasSet2(c)) : [];
  const PC = CAL.constants.plan, factor = PC.factor, relSd = PC.relativeSd;
  const cal = {}, face = {}, lvl = {}, sdw = {}, rule = {};
  const myRows = (LIVE.history && LIVE.history.current || []).filter((c) => fin.includes(c.event));
  const myNet = sum(myRows.map((c) => c.points - c.event_transfers_cost)), nMe = myRows.length;
  const meEx = (myNet - sum(myRows.map((c) => basePast[c.event])) - sum(myChips.filter((c) => c.event <= last).map((c) => GAIN[c.name]))) / nMe;
  G.forEach((g) => {
    cal[g] = factor * model[g] + meShift; face[g] = model[g] + meShift; lvl[g] = relSd * model[g];
    sdw[g] = sdi[g] * (chip[g] === "bboost" || chip[g] === "3xc" ? K.BIG_WEEK_SD.v : 1);
    const wc = range(g - K.WC_WEEKS.v + 1, g).some((h) => chip[h] === "wildcard") ? GAIN.wildcard / K.WC_WEEKS.v : 0;
    rule[g] = base[g] + betaR(nMe) * meEx + (chip[g] && chip[g] !== "wildcard" ? GAIN[chip[g]] : 0) + wc + floorShift;
  });
  const myTotal = myRows.length ? myRows[myRows.length - 1].total_points : null, myRankNow = myRows.length ? myRows[myRows.length - 1].overall_rank : null;

  /* every rival in the six mini-leagues: his lasting level and the chips he still holds */
  const rivalOf = {}, unread = [];
  const rivalLevel = (id) => {
    if (rivalOf[id]) return rivalOf[id];
    const r = LIVE.rivals && LIVE.rivals[String(id)];
    let o;
    if (r && Array.isArray(r.gws)) { const m = asPop(r, r.chips), ws = Object.keys(m.w).map(Number), n = ws.length;
      const net = sum(ws.map((g) => m.w[g][0] - m.w[g][1])), used = Object.keys(m.chips).map(Number).filter((g) => g <= last).map((g) => GAIN[m.chips[g]]);
      const ex = n ? (net - sum(ws.map((g) => basePast[g])) - sum(used)) / n : 0;
      const usedSet = (lo, hi) => Object.keys(m.chips).map(Number).filter((g) => g >= lo && g <= hi).map((g) => m.chips[g]);
      o = { known: true, n, shrunk: n ? betaR(n) * ex : 0, res: n ? resR(n) : REL.tau, set1: CHIPS.filter((c) => usedSet(1, 19).indexOf(c) < 0), set2: CHIPS.filter((c) => usedSet(20, 38).indexOf(c) < 0) };
    } else { unread.push(id); o = { known: false, n: 0, shrunk: 0, res: REL.tau, set1: CHIPS.slice(), set2: CHIPS.slice() }; }
    rivalOf[id] = o; return o;
  };
  const heldCounts = { set1: 0, rivals: 0 };

  const gaps = [];
  const out = { at: MC.asOf, dataAt: MC.asOf,
    basis: "A model, not a promise. Classic and Draft are forecast apart and never added together.",
    source: "rebuilt by the refresh chain (pipeline/forecast.cjs) from the block of " + MC.asOf.slice(0, 16).replace("T", " ") + "Z, on constants refitted from the record of every deadline with an engine block (GW" + CAL.window.from + "–" + CAL.window.to + ", data/forecast_cal.json)",
    classic: null, draft: null };

  /* ═════════════ Classic: the six mini-leagues ═════════════ */
  const W = [H1, H2].filter((w) => w.length);
  const wsum = (o, w) => sum(w.map((g) => o[g]));
  const Wd = W.map((w, i) => ({ gws: w, h: w.length, base: wsum(base, w), varI: sum(w.map((g) => sdi[g] * sdi[g])), meVar: sum(w.map((g) => sdw[g] * sdw[g])), lvl: wsum(lvl, w),
    cen: wsum(cal, w) + (w[0] >= 20 ? extra2 : 0), face: wsum(face, w) + (w[0] >= 20 ? extra2 : 0), floor: wsum(rule, w) + (w[0] >= 20 ? extra2 : 0), set: w[0] >= 20 ? "set2" : "set1" }));
  const iMid = W.findIndex((w) => w[w.length - 1] === 19);   // the window that ends at GW19, if any
  const leagues = (LIVE.leagues || []).map((L) => {
    const rows = L.standings || [], mine = rows.find((r) => r.entry === ME);
    const recalc = !mine || !(mine.rank > 0) || rows.every((r) => !r.total);
    // the gameweek the league counts from: the first week from which his own net points sum to his league total
    let start = null; if (mine) for (let s = 1; s <= last; s++) { if (sum(myRows.filter((c) => c.event >= s).map((c) => c.points - c.event_transfers_cost)) === mine.total) { start = s; break; } }
    return { id: L.id, name: L.name, size: rows.length, rank: mine ? mine.rank : null, total: mine ? mine.total : 0, recalc, start,
      others: rows.filter((r) => r.entry !== ME).map((r) => ({ entry: r.entry, team: r.entry_name, total: r.total + (Number(rivalAdd[r.entry]) || 0) })) };
  });
  const rivIds = []; leagues.forEach((L) => L.others.forEach((o) => { if (rivIds.indexOf(o.entry) < 0) rivIds.push(o.entry); }));
  rivIds.forEach((id) => { const o = rivalLevel(id); heldCounts.rivals++; heldCounts.set1 += o.set1.length; });
  const RV = rivIds.map(rivalLevel), NR = RV.length, ri = {}; rivIds.forEach((id, i) => { ri[id] = i; });
  const LG = leagues.map((L) => ({ L, idx: Int32Array.from(L.others.map((o) => ri[o.entry])), tot: Float64Array.from(L.others.map((o) => o.total)) }));
  const N1 = sims.leagues, R = rng(SEED.leagues);
  const res = LG.map(() => ({ c19: new Int16Array(N1), c38: new Int16Array(N1), f19: new Int16Array(N1), f38: new Int16Array(N1), win: new Int32Array(0), winC: null, winF: null }));
  LG.forEach((x, k) => { res[k].winC = new Float64Array(x.idx.length + 1); res[k].winF = new Float64Array(x.idx.length + 1); });
  const chipsPlayedRival = new Float64Array(NR);
  const mid = new Float64Array(NR), fin38 = new Float64Array(NR);
  const kRatio = kSe / kappa;
  for (let i = 0; i < N1; i++) {
    const s = 1 + kRatio * R.n(), z = R.n(), uMe = R.n() * resR(nMe);
    let mC = 0, mF = 0, mL = 0, mC19 = 0, mL19 = 0;
    const Fw = W.map((w, j) => Math.sqrt(rho * Wd[j].varI) * R.n());
    W.forEach((w, j) => { const d = Wd[j], e = R.n(), Fv = Fw[j];
      const c = d.cen * s + z * d.lvl + Fv + Math.sqrt(Math.max(0, d.meVar - rho * d.varI)) * e;
      const f = d.face * s + z * d.lvl + Fv + Math.sqrt(Math.max(0, d.meVar - rho * d.varI)) * e;
      const l = d.floor + (s - 1) * d.base + d.h * uMe + Fv + Math.sqrt((1 - rho) * d.varI) * e;
      mC += c; mF += f; mL += l; if (j === iMid) { mC19 = mC; mL19 = mL; } });
    for (let j = 0; j < NR; j++) {
      const o = RV[j], u = R.n() * o.res; let tot = 0, t19 = 0;
      for (let w = 0; w < W.length; w++) { const d = Wd[w]; let ch = 0; const held = o[d.set];
        for (let c = 0; c < held.length; c++) if (R.u() < K.RIVAL_USE.v) { ch += GAIN[held[c]]; chipsPlayedRival[j] += 1; }
        const v = d.base * s + d.h * (o.shrunk + u) + ch + Fw[w] + Math.sqrt((1 - rho) * d.varI) * R.n();
        tot += v; if (w === iMid) t19 = tot; }
      mid[j] = t19; fin38[j] = tot;
    }
    for (let k = 0; k < LG.length; k++) {
      const x = LG[k], me0 = x.L.total; let a19 = 0, a38 = 0, b19 = 0, b38 = 0, best = -1e9, bestF = -1e9, wi = -1, wf = -1;
      const my19 = me0 + mC19, my38 = me0 + mC, fl19 = me0 + mL19, fl38 = me0 + mL, fa38 = me0 + mF;
      for (let q = 0; q < x.idx.length; q++) { const j = x.idx[q], t19 = x.tot[q] + mid[j], t38 = x.tot[q] + fin38[j];
        if (t19 > my19) a19++; if (t38 > my38) a38++; if (t19 > fl19) b19++; if (t38 > fl38) b38++;
        if (t38 > best) { best = t38; wi = q; } if (t38 > bestF) { bestF = t38; wf = q; } }
      res[k].c19[i] = 1 + a19; res[k].c38[i] = 1 + a38; res[k].f19[i] = 1 + b19; res[k].f38[i] = 1 + b38;
      if (my38 >= best) res[k].winC[x.idx.length]++; else res[k].winC[wi]++;
      if (fa38 >= bestF) res[k].winF[x.idx.length]++; else res[k].winF[wf]++;
    }
  }
  const per = (arr, f) => { let c = 0; for (let i = 0; i < arr.length; i++) if (f(arr[i])) c++; return c / arr.length; };
  let favFace = 0, favCount = 0;
  const leagueRows = LG.map((x, k) => {
    const L = x.L, r = res[k];
    if (L.recalc) return { k: L.name, cells: ["recalculating", "", "", ""], note: "FPL is recalculating this table, so it is not forecast on this refresh." };
    const now = ord(L.rank) + " of " + L.size;
    const g19 = iMid >= 0 ? q3(r.c19) : null, g38 = q3(r.c38), f19 = iMid >= 0 ? quant(r.f19, 0.5) : null, f38 = quant(r.f38, 0.5);
    const pF = per(r.c38, (v) => v === 1), p3 = per(r.c38, (v) => v <= 3), fLast = per(r.f38, (v) => v === L.size);
    const n = x.idx.length, winP = Array.from(r.winC, (v) => v / N1), top = [...Array(n).keys()].sort((a, b) => winP[b] - winP[a] || a - b)[0];
    const meLikeliest = winP[n] >= winP[top];
    const faceP = Array.from(r.winF, (v) => v / N1); favCount++; if (faceP[n] >= Math.max(...faceP.slice(0, n))) favFace++;
    let note = "GW38: first " + pct(pF) + (meLikeliest ? ", the likeliest winner" : "") + "; top 3 " + pct(p3) + (meLikeliest ? "" : "; " + L.others[top].team + " " + pct(winP[top]) + " to win") + ".";
    if (L.start && L.start > 1) note += " Counts from GW" + L.start + ".";
    if (f19 !== null) note += " GW19 floor " + ord(f19) + (f19 > L.rank ? ", below today" : "") + (fLast >= 0.1 ? "; floor last at GW38 " + pct(fLast) : "") + ".";
    else if (fLast >= 0.1) note += " Floor last at GW38 " + pct(fLast) + ".";
    return { k: L.name, cells: [now, g19 ? placeCell(g19) : "", placeCell(g38), ord(f38)], note };
  });
  const edgePlan = mean(G.map((g) => cal[g] - meShift - fmean[g])) + extra2 / G.length, edgeRec = mean(G.map((g) => rule[g] - floorShift - fmean[g])) + extra2 / G.length;
  const miniSection = { title: "Mini-leagues: your place", cols: ["Now"].concat(iMid >= 0 ? ["GW19"] : []).concat(["GW38", "GW38 floor"]), rows: leagueRows.map((r) => (iMid >= 0 ? r : Object.assign({}, r, { cells: [r.cells[0], r.cells[2], r.cells[3]] }))),
    notes: ["The biggest unknown is whether the plan's edge is real: " + signed(edgePlan) + " a week over the field on the plan, " + signed(edgeRec) + " a week on your record so far. At the engine's face value you would be the favourite in " + favFace + " of " + favCount + ".",
      "The field is held at today's ownership while your plan keeps transferring, which tilts the central case in your favour."] };
  const chipNote = "The game's chip counts were not read on this refresh, so the field's chips are estimated from your rivals' own (taken as the active " + Math.round(K.FIELD_ACTIVE.v * 100) + " in 100 of the field): the field's level, and with it the edge, is less sure than usual.";
  if (!haveChipCounts) miniSection.notes.push(chipNote);
  if (unread.length) miniSection.notes.push(unread.length + " rival" + (unread.length > 1 ? "s" : "") + " whose season could not be read count at the field's level with every chip in hand.");

  /* ═════════════ Classic: the overall table ═════════════ */
  const overallRows = []; let overallNotes = [];
  const pageRows = feed && feed.overall && Array.isArray(feed.overall.pages) ? feed.overall.pages.reduce((a, p) => a.concat(Array.isArray(p.rows) ? p.rows : []), []) : [];
  const ovWhy = feedWhy || (!feed.overall ? "the overall table was not sampled" : feed.overall.why ? "the overall table could not be read (" + feed.overall.why + ")" : pageRows.length < 100 ? "too few rows of the overall table were read" : null);
  const Nr = (() => { const o = (MC.classic && MC.classic.leagues || []).find((l) => l.id === 314); return o && o.n > 0 ? o.n : (feed && feed.overall && feed.overall.ranked) || LIVE.total_players; })();
  const TP = LIVE.total_players || Nr;
  // his totals, central with the shared shock (points are absolute), and the rank draws when the table is known
  const RO = rng(SEED.overall), NM = sims.me;
  const hor = [{ g: 19, gws: H1 }, { g: 38, gws: G }].filter((h) => h.gws.length && h.gws[h.gws.length - 1] === h.g);
  const hd = hor.map((h) => ({ g: h.g, gws: h.gws, n: h.gws.length, base: wsum(base, h.gws), cen: wsum(cal, h.gws) + (h.g === 38 ? extra2 : 0), face: wsum(face, h.gws) + (h.g === 38 ? extra2 : 0),
    floor: wsum(rule, h.gws) + (h.g === 38 ? extra2 : 0), lvl: wsum(lvl, h.gws), noise: Math.sqrt(sum(h.gws.map((g) => sdw[g] * sdw[g]))), noiseF: Math.sqrt(sum(h.gws.map((g) => sdi[g] * sdi[g]))) }));
  const draws = hd.map(() => ({ c: new Float64Array(NM), pts: new Float64Array(NM), f: new Float64Array(NM), fa: new Float64Array(NM), s: new Float64Array(NM) }));
  for (let i = 0; i < NM; i++) {
    const s = 1 + kRatio * RO.n(), z = RO.n(), uMe = RO.n() * resR(nMe), e1 = RO.n(), e2 = RO.n(), c1 = RO.n(), c2 = RO.n();
    hd.forEach((h, j) => {
      // GW38 noise is the GW19 noise plus the rest, so one draw path runs through both horizons
      const d19 = hd.find((x) => x.g === 19);
      let noise, noiseF, cs;
      if (h.g === 19 || !d19) { noise = h.noise * e1; noiseF = h.noiseF * e1; cs = Math.sqrt(h.n) * shock * c1; }
      else { noise = d19.noise * e1 + Math.sqrt(Math.max(0, h.noise * h.noise - d19.noise * d19.noise)) * e2; noiseF = d19.noiseF * e1 + Math.sqrt(Math.max(0, h.noiseF * h.noiseF - d19.noiseF * d19.noiseF)) * e2;
        cs = Math.sqrt(d19.n) * shock * c1 + Math.sqrt(h.n - d19.n) * shock * c2; }
      draws[j].c[i] = myTotal + h.cen * s + z * h.lvl + noise; draws[j].pts[i] = draws[j].c[i] + cs;
      draws[j].fa[i] = myTotal + h.face * s + z * h.lvl + noise;
      draws[j].f[i] = myTotal + h.floor + (s - 1) * h.base + h.n * uMe + noiseF; draws[j].s[i] = s;
    });
  }
  const ptsCells = hd.map((h, j) => { const q = q3(draws[j].pts); return Math.round(q.p50) + " (" + Math.round(q.p10) + "–" + Math.round(q.p90) + ")"; });
  const cellAt = (arr, g) => { const j = hd.findIndex((h) => h.g === g); return j >= 0 ? arr[j] : ""; };
  const ovCols = ["Now"].concat(hd.map((h) => "GW" + h.g));
  if (ovWhy) {
    gaps.push("overall: " + ovWhy);
    overallRows.push({ k: "Central case", cells: [myRankNow ? rk(myRankNow) : ""].concat(hd.map(() => "")), note: "Not forecast on this refresh: " + ovWhy + ", so your place among " + rk(Nr) + " cannot be drawn. Your points below do not need it." });
    overallRows.push({ k: "Your points", cells: [String(myTotal)].concat(ptsCells) });
  } else {
    /* the table now: G(x) = how many entries have a total above x, log-linear between the sampled rows and his own */
    const above = {}; pageRows.forEach((r) => { const t = r[1]; above[t] = Math.min(above[t] === undefined ? Infinity : above[t], r[0] - 1); });
    if (myRankNow && myTotal !== null) above[myTotal] = Math.min(above[myTotal] === undefined ? Infinity : above[myTotal], myRankNow - 1);
    const kt = Object.keys(above).map(Number).sort((a, b) => a - b), kx = [-1].concat(kt), ky = [Nr].concat(kt.map((t) => above[t]));
    for (let j = 1; j < ky.length; j++) ky[j] = Math.min(ky[j], ky[j - 1]);   // monotone: a higher total never has more above it
    const tmax = kt[kt.length - 1] + 1; kx.push(tmax); ky.push(0);
    const ly = ky.map((y) => Math.log(Math.max(y, 0.5)));
    const invert = (c) => { const lc = Math.log(Math.max(c, 0.5)); for (let j = 0; j < kx.length - 1; j++) { if (ly[j] >= lc && lc >= ly[j + 1]) { const d = ly[j + 1] - ly[j]; return d === 0 ? kx[j] : kx[j] + (lc - ly[j]) / d * (kx[j + 1] - kx[j]); } } return lc > ly[0] ? kx[0] : tmax; };
    // the field, stratified on today's table: each synthetic entry stands for Nr / M entries
    const M = sims.field, wt = Nr / M, n = last;
    const b12 = 12 * K.FIELD_REL.tau ** 2 / (12 * K.FIELD_REL.tau ** 2 + K.FIELD_REL.sigma ** 2), scale = K.FIELD_REL.beta12 / b12;
    const betaF = scale * n * K.FIELD_REL.tau ** 2 / (n * K.FIELD_REL.tau ** 2 + K.FIELD_REL.sigma ** 2), resF = Math.sqrt(1 - betaF) * K.FIELD_REL.tau;
    const used = haveChipCounts ? sum(CHIPS.map((c) => fin.reduce((s, g) => s + (fev[g].chips[c] || 0), 0) / Nr * GAIN[c])) : K.FIELD_ACTIVE.v * mean(POP.map((m) => sum(Object.values(m.chips).map((c) => GAIN[c]))));
    const left = left1 || (() => { const o = {}; CHIPS.forEach((c) => { o[c] = mean(POP.map((m) => (Object.keys(m.chips).some((g) => m.chips[g] === c && +g <= 19) ? 0 : 1))); }); return o; })();
    const sumBase = sum(fin.map((g) => basePast[g]));
    const X = hd.map(() => new Float64Array(M));
    const d19 = hd.find((h) => h.g === 19);
    for (let i = 0; i < M; i++) {
      const T = invert((i + 0.5) / M * Nr), ex = (T - sumBase - used) / n, Lv = betaF * ex + resF * RO.n(), act = RO.u() < K.FIELD_ACTIVE.v;
      let ch1 = 0, ch2 = 0; CHIPS.forEach((c) => { if (act && RO.u() < left[c] * K.FIELD_USE.v && H1.length) ch1 += GAIN[c]; if (act && RO.u() < K.FIELD_USE.v) ch2 += GAIN[c]; });
      const e1 = RO.n(), e2 = RO.n();
      hd.forEach((h, j) => { let v;
        if (h.g === 19 || !d19) v = T + h.n * Lv + (h.g === 19 ? ch1 : ch1 + ch2) + h.noiseF * e1;
        else v = T + h.n * Lv + ch1 + ch2 + d19.noiseF * e1 + Math.sqrt(Math.max(0, h.noiseF ** 2 - d19.noiseF ** 2)) * e2;
        X[j][i] = v; });
    }
    X.forEach((a) => a.sort());
    const countAbove = (a, thr) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] > thr) hi = m; else lo = m + 1; } return a.length - lo; };
    const rankDraws = (j, key, shift) => { const a = X[j], h = hd[j], o = new Float64Array(NM); for (let i = 0; i < NM; i++) o[i] = 1 + wt * countAbove(a, draws[j][key][i] - draws[j].s[i] * h.base - (shift || 0)); return o; };
    const ranks = hd.map((h, j) => ({ c: rankDraws(j, "c"), f: rankDraws(j, "f"), fa: rankDraws(j, "fa"), t2: rankDraws(j, "c", K.FIELD_TRANSFERS.v * h.n) }));
    const rc = (a) => { const q = q3(a); return rk(q.p50) + " (" + rk(q.p10) + "–" + rk(q.p90) + ")"; };
    const better = (a) => per(a, (v) => v < myRankNow);
    const topP = (r) => (Math.round(r / TP * 1000) / 10).toFixed(1) + "%";
    const cq = ranks.map((x) => q3(x.c));
    overallRows.push({ k: "Central case", cells: [rk(myRankNow)].concat(ranks.map((x) => rc(x.c))),
      note: "Top " + topP(myRankNow) + " now; " + hd.map((h, j) => "top " + topP(cq[j].p50) + " at GW" + h.g).join(", ") + ". Higher than today: " + hd.map((h, j) => pct(better(ranks[j].c)) + " at GW" + h.g).join(", ") + ", on the plan." });
    overallRows.push({ k: "Your points", cells: [String(myTotal)].concat(ptsCells) });
    overallRows.push({ k: "Floor: your record", cells: [rk(myRankNow)].concat(ranks.map((x) => rc(x.f))), note: "Higher than today on the floor: " + hd.map((h, j) => pct(better(ranks[j].f)) + " at GW" + h.g).join(", ") + "." });
    overallRows.push({ k: "If the field's transfers are worth " + K.FIELD_TRANSFERS.v + " a week", cells: [""].concat(ranks.map((x) => rk(quant(x.t2, 0.5)))) });
    overallRows.push({ k: "Engine at face value", cells: [""].concat(ranks.map((x, j) => (hd[j].g === 19 ? rc(x.fa) : rk(quant(x.fa, 0.5))))), note: "Reference only: the plan's elevens scored " + PC.ratio.toFixed(3) + " of forecast in GW" + CAL.window.from + "–" + CAL.window.to + "." });
    // how many places one point is worth near his median total, and where the GW38 band's width comes from
    const perPt = hd.map((h, j) => { const thr = quant(draws[j].c, 0.5) - h.base; return wt * (countAbove(X[j], thr - 5) - countAbove(X[j], thr + 5)) / 10; });
    const j38 = hd.findIndex((h) => h.g === 38), lvlShare = j38 >= 0 ? hd[j38].lvl ** 2 / (hd[j38].lvl ** 2 + hd[j38].noise ** 2) : 0;
    const fmtPer = (v) => grp(v >= 1000 ? Math.round(v / 1000) * 1000 : v);
    if (j38 >= 0) overallNotes.push("Near your GW38 total one point is worth about " + fmtPer(perPt[j38]) + " places" + (hd.length > 1 ? " (" + fmtPer(perPt[0]) + " at GW" + hd[0].g + ")" : "") + ", so the GW38 band is wide. Most of its width is " + (lvlShare >= 0.5 ? "the open question of the plan's edge, not weekly luck." : "weekly luck, not the open question of the plan's edge."));
    overallNotes.push("Late joiners are carried forward as if they had played every week; the sample is " + pageRows.length + " rows of the table read on this refresh.");
    if (!haveChipCounts) overallNotes.push(chipNote);
  }
  const overallSection = { title: "Overall rank", cols: ovCols, rows: overallRows, notes: overallNotes };

  /* ═════════════ Classic: the head-to-head leagues ═════════════ */
  const h2hRows = [], h2hNotes = [];
  const h2hList = feed && Array.isArray(feed.h2h) ? feed.h2h : null;
  const usedRate = {}; CHIPS.forEach((c) => { usedRate[c] = POP.length ? mean(POP.map((m) => (Object.keys(m.chips).some((g) => m.chips[g] === c && +g <= 19) ? 1 : 0))) : 0.5; });
  const koLines = [];
  if (feedWhy || !h2hList || !h2hList.length) {
    const why = feedWhy || (!h2hList ? "the head-to-head leagues were not read" : "you are in no Classic head-to-head league");
    gaps.push("h2h: " + why);
    h2hRows.push({ k: "Classic head-to-head leagues", cells: ["", "", ""], note: "Not forecast on this refresh: " + why + "." });
  } else {
    h2hList.forEach((lg, li) => {
      const st = Array.isArray(lg.standings) ? lg.standings : [], me = st.find((r) => r.entry === ME);
      if (lg.why || !me || !Array.isArray(lg.mine)) { const why = lg.why ? "its table or fixtures could not be read (" + lg.why + ")" : "you are not in its table"; gaps.push("h2h " + lg.name + ": " + why);
        h2hRows.push({ k: lg.name, cells: [me ? ord(me.rank) + " of " + st.length : "", "", ""], note: "Not forecast on this refresh: " + why + "." }); return; }
      const out1 = simH2H(lg, st, me, li);
      h2hRows.push(out1.row); if (out1.ko) koLines.push(lg.name);
    });
    h2hNotes.push("Your own fixtures are the published ones; every other pairing is drawn at random each week.");
  }
  function simH2H(lg, st, me, li) {
    const Nn = st.length, idx = new Map(); st.forEach((r, i) => idx.set(r.entry, i)); const mi = idx.get(ME), avgI = st.findIndex((r) => r.entry === null);
    const myOpp = {}; lg.mine.forEach((m) => { if (m.event >= next && !m.bye) myOpp[m.event] = { opp: m.opp === null ? avgI : idx.has(m.opp) ? idx.get(m.opp) : -1, ko: !!m.ko }; });
    const regular = Object.keys(myOpp).map(Number).filter((g) => !myOpp[g].ko).sort((a, b) => a - b), lastReg = regular.length ? regular[regular.length - 1] : 38;
    const ko = lg.ko > 0 ? lg.ko : 0, koWeeks = ko ? range(lastReg + 1, lastReg + ko).filter((g) => g <= 38) : [], seeds = ko ? 2 ** ko : 0;
    const wn = Math.max(1, last - (lg.start || 1) + 1), weeks = range(next, Math.max(lastReg, koWeeks.length ? koWeeks[koWeeks.length - 1] : lastReg));
    const mem = st.map((r, i) => { if (i === mi || i === avgI) return null; const known = r.entry !== null && LIVE.rivals && LIVE.rivals[String(r.entry)] && Array.isArray(LIVE.rivals[String(r.entry)].gws);
      if (known) { const o = rivalLevel(r.entry); return { shrunk: o.shrunk, res: o.res, set1: o.set1, p1: null, set2: o.set2 }; }
      const expUsed = sum(CHIPS.map((c) => usedRate[c] * GAIN[c])), ex = (Number(r.points_for) - sum(range(lg.start || 1, last).map((g) => basePast[g] || 0)) - expUsed) / wn;
      return { shrunk: betaR(wn) * ex, res: resR(wn), set1: null, p1: CHIPS.map((c) => 1 - usedRate[c]), set2: CHIPS.slice() }; });
    const Ns = sims.h2h, RH = rng(SEED.h2h + 97 * li), nW = weeks.length, gi = {}; weeks.forEach((g, k) => { gi[g] = k; });
    const set1W = weeks.filter((g) => g <= 19), set2W = weeks.filter((g) => g >= 20), fh2W = set2W.filter((g) => !chip[g]);
    const meanW = new Float64Array(Nn * nW), sdW = new Float64Array(Nn * nW), score = new Float64Array(Nn * nW), myF = new Float64Array(nW);
    const r19c = [], r19f = [], rFc = [], rFf = [], winsC = [], koQ = [0, 0], koW = [0, 0], firstCount = new Float64Array(Nn);
    const ptsC = new Float64Array(Nn), pfC = new Float64Array(Nn), ptsF = new Float64Array(Nn), pfF = new Float64Array(Nn);
    const rankOf = (pts, pf, i) => { let a = 1; for (let j = 0; j < Nn; j++) if (j !== i && (pts[j] > pts[i] || (pts[j] === pts[i] && pf[j] > pf[i]))) a++; return a; };
    const rest = []; for (let i = 0; i < Nn; i++) if (i !== mi) rest.push(i);
    for (let sIx = 0; sIx < Ns; sIx++) {
      const s = 1 + kRatio * RH.n(), z = RH.n(), uMe = RH.n() * resR(nMe);
      for (let i = 0; i < Nn; i++) { const m = mem[i]; if (!m) continue; const u = RH.n() * m.res;
        for (let k = 0; k < nW; k++) { meanW[i * nW + k] = base[weeks[k]] * s + m.shrunk + u; sdW[i * nW + k] = sdi[weeks[k]]; }
        const held1 = m.set1 ? m.set1 : CHIPS.filter((c, ci) => RH.u() < m.p1[ci]);
        [[held1, set1W], [m.set2, set2W]].forEach(([held, ws]) => { held.forEach((c) => { const pick = ws.length ? ws[Math.floor(RH.u() * ws.length)] : null; if (RH.u() >= K.RIVAL_USE.v || pick === null) return;
          if (c === "wildcard") { for (let t = 0; t < K.WC_WEEKS.v; t++) { const g = pick + t; if (g in gi) meanW[i * nW + gi[g]] += GAIN.wildcard / K.WC_WEEKS.v; } }
          else { meanW[i * nW + gi[pick]] += GAIN[c]; if (c === "bboost" || c === "3xc") sdW[i * nW + gi[pick]] *= K.BIG_WEEK_SD.v; } }); }); }
      const fh2 = fh2W.length && extra2 ? fh2W[Math.floor(RH.u() * fh2W.length)] : null;
      for (let k = 0; k < nW; k++) { const g = weeks[k], c = shock * RH.n(), f = RH.n(), sr = Math.sqrt(rho), sq = Math.sqrt(1 - rho);
        for (let i = 0; i < Nn; i++) { if (i === mi) continue; if (i === avgI) { score[i * nW + k] = Math.max(0, Math.round(base[g] * s + boostF[g] + c)); continue; }
          score[i * nW + k] = Math.max(0, Math.round(meanW[i * nW + k] + c + sdW[i * nW + k] * (sr * f + sq * RH.n()))); }
        const e = RH.n(), add = g === fh2 ? extra2 : 0, noise = c + sdw[g] * (sr * f + sq * e);
        score[mi * nW + k] = Math.max(0, Math.round(cal[g] * s + z * lvl[g] + add + noise));
        myF[k] = Math.max(0, Math.round(rule[g] + (s - 1) * base[g] + uMe + add + c + sdi[g] * (sr * f + sq * e))); }
      st.forEach((r, i) => { ptsC[i] = ptsF[i] = Number(r.total) || 0; pfC[i] = pfF[i] = Number(r.points_for) || 0; });
      let w19 = 0;
      for (let k = 0; k < nW; k++) { const g = weeks[k]; if (g > lastReg) break;
        const mo = myOpp[g], pool = rest.filter((i) => !mo || i !== mo.opp);
        for (let a = pool.length - 1; a > 0; a--) { const b = Math.floor(RH.u() * (a + 1)), t = pool[a]; pool[a] = pool[b]; pool[b] = t; }
        const pairs = []; if (mo && mo.opp >= 0) pairs.push([mi, mo.opp]); for (let a = 0; a + 1 < pool.length; a += 2) pairs.push([pool[a], pool[a + 1]]);
        pairs.forEach(([a, b]) => { [[ptsC, pfC, false], [ptsF, pfF, true]].forEach(([pts, pf, fl]) => {
          const sa = a === mi && fl ? myF[k] : score[a * nW + k], sb = b === mi && fl ? myF[k] : score[b * nW + k];
          pf[a] += sa; pf[b] += sb; if (sa > sb) pts[a] += 3; else if (sb > sa) pts[b] += 3; else { pts[a]++; pts[b]++; }
          if (!fl && a === mi && g <= 19 && sa > sb) w19++; }); });
        if (g === 19) { r19c.push(rankOf(ptsC, pfC, mi)); r19f.push(rankOf(ptsF, pfF, mi)); }
      }
      rFc.push(rankOf(ptsC, pfC, mi)); rFf.push(rankOf(ptsF, pfF, mi)); winsC.push(w19);
      let lead = 0; for (let i = 1; i < Nn; i++) if (ptsC[i] > ptsC[lead] || (ptsC[i] === ptsC[lead] && pfC[i] > pfC[lead])) lead = i; firstCount[lead]++;
      if (ko && koWeeks.length === ko) { [[ptsC, pfC, false], [ptsF, pfF, true]].forEach(([pts, pf, fl], v) => {
        const order = []; for (let i = 0; i < Nn; i++) if (i !== avgI) order.push([pts[i] * 1e5 + pf[i] + RH.u() * 0.5, i]); order.sort((x, y) => y[0] - x[0]);
        let alive = order.slice(0, seeds).map((x) => x[1]); if (alive.indexOf(mi) >= 0) koQ[v]++;
        const sc = (i, k) => (i === mi && fl ? myF[k] : score[i * nW + k]);
        let round = seeds === 8 ? K.KO_SEEDING.v.map(([a, b]) => [alive[a], alive[b]]) : alive.reduce((a, x, q) => (q < alive.length / 2 ? a.concat([[alive[q], alive[alive.length - 1 - q]]]) : a), []);
        for (let rnd = 0; rnd < ko; rnd++) { const k = gi[koWeeks[rnd]], won = round.map(([a, b]) => { const sa = sc(a, k), sb = sc(b, k); return sa > sb || (sa === sb && RH.u() < 0.5) ? a : b; });
          if (rnd === ko - 1) { if (won[0] === mi) koW[v]++; } else { round = []; for (let q = 0; q + 1 < won.length; q += 2) round.push([won[q], won[q + 1]]); } } }); }
    }
    const has19 = r19c.length === Ns;
    const cells = [ord(me.rank) + " of " + Nn, has19 ? placeCell(q3(r19c)) : "", placeCell(q3(rFc))];
    const f19 = has19 ? quant(r19f, 0.5) : null, fF = quant(rFf, 0.5), wk19 = range(next, 19).filter((g) => myOpp[g] && !myOpp[g].ko && myOpp[g].opp >= 0).length;
    const winsTxt = wk19 ? " GW" + next + "–19: " + r1(mean(winsC)) + " wins expected of " + wk19 + "." : "";
    let note;
    if (ko && koWeeks.length === ko) {
      note = "The table is final after GW" + lastReg + "; the top " + seeds + " then play a " + (WORDS[ko] || ko) + "-round knockout in GW" + koWeeks[0] + "–" + koWeeks[ko - 1] + ". Reach it " + pct(koQ[0] / Ns) + ", win it " + pct(koW[0] / Ns) +
        " (floor " + pct(koQ[1] / Ns) + " and " + pct(koW[1] / Ns) + ")." + winsTxt + " Floor: " + (f19 !== null ? ord(f19) + " at GW19" + (f19 === fF ? " and at the end." : ", " + ord(fF) + " at the end.") : ord(fF) + " at the end.");
    } else {
      const topK = Math.max(1, Math.floor(0.1 * Nn)), pTop = per(rFc, (v) => v <= topK);
      const lead3 = [...Array(Nn).keys()].filter((i) => i !== avgI).sort((a, b) => firstCount[b] - firstCount[a] || a - b).slice(0, 3);
      note = "Top " + topK + " at GW" + lastReg + ": " + pct(pTop) + ". Likeliest winners: " + lead3.map((i) => (i === mi ? "you" : st[i].entry_name) + " " + pct(firstCount[i] / Ns)).join(", ") + "." + winsTxt +
        " Floor: " + (f19 !== null ? ord(f19) + " at GW19, " : "") + ord(fF) + " at GW" + lastReg + ".";
    }
    return { row: { k: lg.name, cells, note }, ko: ko && koWeeks.length === ko };
  }
  const h2hSection = { title: "Head-to-head leagues", cols: ["Now", "GW19", "Final"], rows: h2hRows, notes: h2hNotes };

  /* ═════════════ Classic: the cup line (a conditional: no date is assumed) ═════════════ */
  const typical = G.filter((g) => !chip[g]);
  const pOne = (zz, series, lv) => mean(typical.map((g) => Phi((series[g] - fmean[g] + zz * lv(g)) / Math.sqrt(sdw[g] ** 2 + sdi[g] ** 2 + REL.tau ** 2))));
  const zg = []; for (let t = -4; t <= 4.0001; t += 0.05) zg.push(t); const wz = zg.map((t) => Math.exp(-t * t / 2)), wzs = sum(wz);
  const expZ = (f) => sum(zg.map((t, i) => wz[i] * f(t))) / wzs;
  const cup = (() => {
    const confirmed = feed && !feed.why && feed.cup &&
      require("./cup_results.cjs").result(feed.cup.rounds, ME, LIVE.events);
    if (confirmed) return confirmed;
    if (!typical.length) return "No ordinary week is left in the season to price a cup match.";
    const lvC = (g) => lvl[g], lvF = () => resR(nMe);
    const pC = expZ((t) => pOne(t, cal, lvC)), pLo = pOne(-1.2816, cal, lvC), pHi = pOne(1.2816, cal, lvC), pF = expZ((t) => pOne(t, rule, lvF));
    const p5 = expZ((t) => pOne(t, cal, lvC) ** 5), p5F = expZ((t) => pOne(t, rule, lvF) ** 5);
    const odds = "If a round falls in a typical no-chip week you win one match " + pct(pC) + " (" + pct(pLo).replace("%", "") + "–" + pct(pHi) + ") on the plan, " + pct(pF) + " on your record so far; through five rounds " + pct(p5) + " (floor " + pct(p5F) + ").";
    const koTxt = koLines.length ? " The one knockout that exists is " + koLines[0] + "'s, above." : "";
    const cu = feed && !feed.why ? feed.cup : null;
    if (!cu) { const why = feedWhy || "the feed carries no cup fields"; gaps.push("cup: " + why); return "The cup's schedule was not read on this refresh: " + why + ". " + odds + koTxt; }
    if (cu.start === null || cu.start === undefined) return "This forecast has no verified Overall Cup draw. The odds below are hypothetical. " + odds + koTxt;
    return "The FPL cup starts in GW" + cu.start + "; its draw is not modelled here. " + odds + koTxt;
  })();

  out.classic = {
    basis: "Central case: you follow the plan of record, with its expected points scaled to " + factor.toFixed(3) + ", what its elevens actually scored against forecast in GW" + CAL.window.from + "–" + CAL.window.to + " (shrunk towards the engine's record on the field). Floor: your GW1–" + last + " record carried forward by the same rule every rival gets. Medians, with 10th–90th percentiles in brackets; " + grp(N1) + " simulations of the mini-leagues. Every chance is as drawn, not calibrated.",
    sections: [miniSection, overallSection, h2hSection], cup };
  if (!seasonOk) out.classic.sections[0].notes.push("GW20–38 runs at the plan's own rate to GW19 (" + seasonWhy + ").");

  /* ═════════════ Draft ═════════════ */
  out.draft = draftForecast();
  function draftForecast() {
    const D = MC.draft, DC = CAL.constants.draft;
    if (!D || !Array.isArray(D.entries) || !D.entries.length || !Array.isArray(D.matches) || !D.me) return { basis: "The Draft league is not in this block, so it is not forecast.", sections: [], cup: "" };
    if (!DC) return { basis: "The record has too few Draft matches to size the forecast, so it is not drawn.", sections: [], cup: "" };
    const names = D.entries.map((e) => e.name), me = D.me, NT = names.length, ix = {}; names.forEach((n, i) => { ix[n] = i; });
    const tbl = names.map((n) => { const s = (D.standings || []).find((x) => x.name === n) || {}; return { pts: Number(s.pts) || 0, pf: Number(s.pf) || 0, rank: s.rank }; });
    const rem = D.matches.filter((m) => !m.fin && m.gw >= next).slice().sort((a, b) => a.gw - b.gw);
    const done = D.matches.filter((m) => m.fin);
    const redraft = D.league && D.league.redraft && Number.isInteger(D.league.redraft.fromGw) ? D.league.redraft.fromGw : (E.CFG.draftEndApi + 1);
    const rEnd = redraft - 1, preW = range(next, rEnd);
    const ep = names.map((n) => { const r = E.draftRoster(n), o = {}; preW.forEach((g) => { const b = E.bestXI(r, g); o[g] = b && Number.isFinite(b.tot) ? b.tot : 0; }); return o; });
    const wkMean = {}; preW.forEach((g) => { wkMean[g] = mean(names.map((n, i) => ep[i][g])); });
    const dr = done.length ? done.filter((m) => m.ap === m.bp).length / done.length : 0;
    const byT = {}; done.forEach((m) => { (byT[m.a] = byT[m.a] || []).push(m.ap); (byT[m.b] = byT[m.b] || []).push(m.bp); });
    const all = [].concat(...Object.values(byT)), lgMean = mean(all); let ss = 0, nn = 0; Object.values(byT).forEach((a) => { const m = mean(a); a.forEach((x) => { ss += (x - m) ** 2; nn++; }); });
    const lgSd = Math.sqrt(ss / Math.max(1, nn - Object.keys(byT).length));
    const mi = ix[me], Nd = sims.draft;
    const runDraft = (variant, winShare, seed) => {
      const RD = rng(seed), o = { p19: [], p38: [], pts19: [], pts38: [], f19: 0, t19: 0, l19: 0, f38: 0, t38: 0, l38: 0, wins: [], mw: {} };
      const last19 = rem.filter((m) => m.gw <= 19).length;
      for (let i = 0; i < Nd; i++) {
        const pts = tbl.map((t) => t.pts), pf = tbl.map((t) => t.pf), cw = {}; let w = 0, played = 0;
        const rkOf = () => { let a = 1; for (let j = 0; j < NT; j++) if (j !== mi && (pts[j] > pts[mi] || (pts[j] === pts[mi] && pf[j] > pf[mi]))) a++; return a; };
        const snap = (tag) => { const r = rkOf(); o["p" + tag].push(r); o["pts" + tag].push(pts[mi]); if (r === 1) o["f" + tag]++; if (r <= 3) o["t" + tag]++; if (r === NT) o["l" + tag]++; };
        for (let q = 0; q < rem.length; q++) {
          const m = rem[q], a = ix[m.a], b = ix[m.b]; let sa, sb;
          if (m.gw <= rEnd) {
            if (!(m.gw in cw)) cw[m.gw] = DC.sdCommon * RD.n();
            const mu = (i2) => (variant === "flat" ? DC.level * wkMean[m.gw] + DC.slope * (ep[i2][m.gw] - wkMean[m.gw]) : DC.level * ep[i2][m.gw]);
            const sdv = variant === "flat" ? DC.sdAtSlope : DC.sdAtLevel;
            sa = Math.max(0, Math.round(mu(a) + cw[m.gw] + sdv * RD.n())); sb = Math.max(0, Math.round(mu(b) + cw[m.gw] + sdv * RD.n()));
          } else {
            const x = Math.max(0, Math.round(lgMean + lgSd * RD.n())), y = Math.max(0, Math.round(lgMean + lgSd * RD.n())), u = RD.u();
            const mine = a === mi || b === mi, pA = winShare !== null && mine ? (a === mi ? winShare : 1 - dr - winShare) : (1 - dr) / 2;
            if (u < dr) { sa = sb = Math.round((x + y) / 2); }
            else { const hi = Math.max(x, y), lo = Math.min(x, y), aw = u < dr + pA; if (hi === lo) { sa = hi + (aw ? 1 : 0); sb = lo + (aw ? 0 : 1); } else { sa = aw ? hi : lo; sb = aw ? lo : hi; } }
          }
          pf[a] += sa; pf[b] += sb; if (sa > sb) pts[a] += 3; else if (sb > sa) pts[b] += 3; else { pts[a]++; pts[b]++; }
          if (m.gw <= 19 && (a === mi || b === mi)) { const won = (a === mi && sa > sb) || (b === mi && sb > sa); if (won) w++; const key = m.gw + "|" + (a === mi ? m.b : m.a); o.mw[key] = (o.mw[key] || 0) + (won ? 1 : 0); }
          played++; if (played === last19 && last19 > 0) snap("19");
        }
        snap("38"); o.wins.push(w);
      }
      return o;
    };
    const C = runDraft("level", null, SEED.draft), F = runDraft("flat", null, SEED.draft + 1);
    const has19 = C.p19.length === Nd;
    const strength = names.map((n, i) => ({ n, v: mean(preW.map((g) => ep[i][g])) })).sort((a, b) => b.v - a.v);
    const sRank = strength.findIndex((x) => x.n === me) + 1, lead = Math.max(...tbl.map((t) => t.pts)), gap = lead - tbl[mi].pts, games19 = rem.filter((m) => m.gw <= 19 && (m.a === me || m.b === me)).length;
    const now = ord(tbl[mi].rank || 1) + " of " + NT, mid = (arr) => { const q = q3(arr); return Math.round(q.p50) + " (" + Math.round(q.p10) + "–" + Math.round(q.p90) + ")"; };
    const rows = [
      { k: "Place", cells: [now, has19 ? placeCell(q3(C.p19)) : "", placeCell(q3(C.p38))],
        note: "Yours is the " + (sRank === 1 ? "strongest" : ord(sRank) + " strongest") + " roster to GW" + rEnd + " on expected points (" + r1(mean(preW.map((g) => ep[mi][g]))) + " a week)" + (gap > 0 ? ", and you are " + gap + " H2H points behind the leader with " + games19 + " games to GW19." : gap === 0 ? ", level on points with the leader." : ".") },
      { k: "First", cells: ["", has19 ? pct(C.f19 / Nd) : "", pct(C.f38 / Nd)] },
      { k: "Top 3", cells: ["", has19 ? pct(C.t19 / Nd) : "", pct(C.t38 / Nd)] },
      { k: "Last", cells: [tbl[mi].rank === NT ? ord(NT) : "", has19 ? pct(C.l19 / Nd) : "", pct(C.l38 / Nd)] },
      { k: "H2H points", cells: [String(tbl[mi].pts), has19 ? mid(C.pts19) : "", mid(C.pts38)] },
      { k: "Flatter version", cells: ["", has19 ? ord(quant(F.p19, 0.5)) + ", last " + pct(F.l19 / Nd) : "", ord(quant(F.p38, 0.5)) + ", last " + pct(F.l38 / Nd)],
        note: "Expected points have predicted results only partly in this league (within-week slope " + DC.slope.toFixed(2) + " in GW" + CAL.window.from + "–" + CAL.window.to + ", standard error " + DC.slopeSe.toFixed(2) + "), so this version shrinks each roster's edge to that slope." } ];
    const mm = rem.filter((m) => m.gw <= 19 && (m.a === me || m.b === me));
    const notes = [];
    if (mm.length) notes.push("Match chances GW" + mm[0].gw + "–" + mm[mm.length - 1].gw + " as this forecast's own simulation drew them, not calibrated (the calibrated ones are in the Draft tab's month table): " +
      mm.map((m) => { const opp = m.a === me ? m.b : m.a; return opp + " " + pct((C.mw[m.gw + "|" + opp] || 0) / Nd); }).join(", ") + "; about " + r1(mean(C.wins)) + " wins of " + mm.length + ".");
    const shareRows = [K.DRAFT_WIN_SHARES.v[0], null, K.DRAFT_WIN_SHARES.v[1], K.DRAFT_WIN_SHARES.v[2]].map((p, q) => {
      const o = p === null ? C : runDraft("level", p, SEED.draft + 11 + q), lab = p === null ? "Win " + Math.round((1 - dr) / 2 * 100) + "% (the forecast's coin flip)" : q === 0 ? "Win " + Math.round(p * 100) + "% of matches" : "Win " + Math.round(p * 100) + "%";
      return { k: lab, cells: [placeCell(q3(o.p38)), pct(o.t38 / Nd)] }; });
    const rdAt = D.league && D.league.redraft && typeof D.league.redraft.at === "string" ? new Date(Date.parse(D.league.redraft.at)) : null;
    const month = rdAt && isFinite(rdAt) ? MONTHS[rdAt.getUTCMonth()] + " " : "";
    const lgName = D.league && D.league.name ? D.league.name : "The Draft league";
    return {
      basis: lgName + ", head-to-head, on today's rosters (any team's later signings are not seen). Each side scores its best eleven's expected points at the level the record shows (" + DC.level.toFixed(3) + " in GW" + CAL.window.from + "–" + CAL.window.to + "), with the record's spread. The league re-drafts at GW" + redraft + ", so from then every team counts as equal strength: each match is a coin flip. Medians, with 10th–90th percentiles; " + grp(Nd) + " simulations. Every chance is as drawn, not calibrated.",
      sections: [{ title: me + ": league place", cols: ["Now", "GW19", "GW38"], rows, notes },
        { title: "After the re-draft: what drafting well is worth", cols: ["GW38 place", "Top 3"], rows: shareRows, notes: ["Not forecasts: these show what the " + month + "draft is worth either way."] }],
      cup: "No cup: all " + D.matches.length + " fixtures in this league's schedule are league matches."
    };
  }

  // for the tests: the inputs each figure rests on (never written to the file)
  Object.defineProperty(out, "_debug", { enumerable: false, value: { GAIN, REL, CV, kappa, kSe, shock, chipSource, boostPast, boostF, factor, relSd, base, fmean, cal, rule, model, chip, extra2, extra2Names, leagues, rivals: rivIds.map((id, j) => ({ id, ...RV[j], played: chipsPlayedRival[j] / N1 })), N1, gaps, seasonOk, seasonWhy, haveChipCounts, res, LG, heldCounts } });
  return out;
}

if (require.main === module) {
  const argv = process.argv.slice(2), arg = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : null; };
  const root = path.join(__dirname, ".."), t0 = Date.now();
  const live = arg("--live") ? JSON.parse(fs.readFileSync(arg("--live"), "utf8")) : undefined;
  const F = build({ root, live });
  const txt = JSON.stringify(F, null, 1) + "\n";
  const C = F.classic.sections;
  console.log("forecast: block " + F.at + "; " + C[0].rows.map((r) => r.k + " " + r.cells.join(" | ")).join("; "));
  console.log("  overall: " + C[1].rows.map((r) => r.k + " " + r.cells.join(" | ")).join("; "));
  console.log("  h2h: " + C[2].rows.map((r) => r.k + " " + r.cells.join(" | ")).join("; "));
  console.log("  draft: " + (F.draft.sections[0] ? F.draft.sections[0].rows.map((r) => r.k + " " + r.cells.join(" | ")).join("; ") : F.draft.basis));
  if (F._debug.gaps.length) console.log("  not done: " + F._debug.gaps.join("; "));
  if (!argv.includes("--print")) { const o = arg("--out") || path.join(root, "data", "forecast.json"); fs.writeFileSync(o, txt); console.log("wrote " + path.relative(process.cwd(), o) + " (" + Buffer.byteLength(txt) + " bytes) in " + ((Date.now() - t0) / 1000).toFixed(1) + " s"); }
}
module.exports = { build, K, SIMS, pct, ord, rk };
