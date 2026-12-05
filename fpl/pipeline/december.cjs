#!/usr/bin/env node
/* pipeline/december.cjs — the month's mini-league race (the manager's ask of 30 Nov 2026: "make sure I win all my mini
   leagues for the month of December 2026").

   No plan can make sure of a league: rivals' teams score too. What this does is measure, for each of his Classic leagues,
   where the plan of record stands against every rival over the weeks of the month, and name what decides it.

   How. For each gameweek of the FPL month that holds the first planned week, mc_engine.simulate draws the gameweek's
   scorelines once and scores every side on the same draw (team-mates and opponents move together, so two squads that
   share players share their luck). His side is the plan of record's week: its eleven, bench, armband and chip (the free
   hit's own fifteen; the bench boost scores all fifteen). Each rival's side is the best eleven of his last published
   fifteen on that week's expected points with the armband on his best player, held through the month (they will make
   transfers, so this is the floor of their month). The second line adds what the rivals still hold: a bench boost played in
   the rival's best bench week and a triple captain in his best armband week (both simulated), and, as stated assumptions
   added after the draws, one free transfer's worth a week (TRANSFER_PER_WEEK, an assumption), a free hit and a first
   wildcard if still in hand. The last two are the plan's own model's, read from the plan file (chipWorth): the free hit is
   what it adds to his plan over holding it; the wildcard what the solver's wildcard-now plan adds over never playing it,
   per week of the window.
   The review of 30 Nov 2026 fixed four things. A rival who played the free hit in his last published week is held on the
   fifteen he goes back to (the week before's picks, fetched for exactly those rivals), never the free-hit fifteen; without
   those picks he is counted unread. A player the model does not carry scores nothing, rather than dropping the rival from
   the race. The triple captain goes to the rival's best armband week other than his bench-boost week. Points already
   banked in the month (weeks before the first planned one) are added to every side, and the race waits while such a week
   is still in play. Every league says how many rivals were unread, and with none read the race refuses.
   Results are the expected month total, the chance of finishing first in each league's month table (ties shared), the
   rank band (10th to 90th percentile) and the rival to beat. Classic only; the Draft December matches are reported apart
   and never added (N3).
   The first-place chance as drawn (first) takes the plan's level at face value and the simulated spread as it is; both
   are wrong in a known direction (the decision-level calibration of 30 Nov 2026: real score differences spread wider than
   the draws, and the plan's own sides have scored below their expected points). So each figure carries firstCal beside
   it, the one the app prints instead: every side's month deviations widened by the measured spread factor (constants.k in
   data/certainty_cal.json) and the plan's level f, which multiplies his simulated month (banked points apart), averaged
   over a stated judgment, f ~ Normal(0.93, 0.07) held to 0.72–1.14, read at LEVEL_GRID fixed quantiles (no random draw):
   { p (the average over the grid), lo, hi (the chance at the judgment's own 10th and 90th percentiles of level, mean + sd x
   the normal's 10th and 90th percentile, each held to the judgment's bounds: the chance rises with the level, so these are
   the 10th and 90th percentiles of the chance itself), n (points of the judgment), per4 (how many points of chance 4% of
   level moves, read at 0.91 and 0.95), k, prior, note }.

   node pipeline/december.cjs [--draws N]   (prints the race; pipeline/precompute.cjs calls decemberRace() for data/pre.json) */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const TRANSFER_PER_WEEK = 1.0, DRAWS = 3000, SEED = 20261201;
/* The plan's level, a judgment (not a fit): between its record so far, which is below its forecast, and 1 (the plan at
   face value), centred on 0.93 with SD 0.07, held to three SDs either side. The record's own ratio is not read here, and
   so is not printed: the note names the judgment, not a measurement. */
const LEVEL_PRIOR = { mean: 0.93, sd: 0.07, lo: 0.72, hi: 1.14 }, LEVEL_GRID = 101;
/* The inverse normal (Acklam), for the judgment's fixed quantiles. */
function invNorm(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], lo = 0.02425;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - lo) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function levelGrid(P, n) { const out = []; for (let j = 0; j < n; j++) { const f = P.mean + P.sd * invNorm((j + 0.5) / n); out.push(Math.min(P.hi, Math.max(P.lo, f))); } return out; }
/* The measured spread factor: data/certainty_cal.json constants.k (the root's own file), or none. */
function spreadK(root) { try { const F = JSON.parse(fs.readFileSync(path.join(root || ROOT, "data", "certainty_cal.json"), "utf8")); const k = F && F.constants && F.constants.k; return typeof k === "number" && isFinite(k) && k >= 1 ? k : null; } catch (e) { return null; } }
// the free hit's and the first wildcard's worth, read from the plan's own model when it carries them (fallbacks: 30 Nov)
function chipWorth(PLAN) {
  const T = (PLAN && PLAN.timing) || {}, F = T.freehit, n = ((PLAN && PLAN.plan && PLAN.plan.weeks) || []).length || 7;
  const fh = F && F.best && F.base && isFinite(F.best.total - F.base.total) ? Math.max(0, F.best.total - F.base.total) : 4.8;
  const wc = T.now && T.never && isFinite(T.now.total - T.never.total) ? Math.max(0, (T.now.total - T.never.total) / n) : 1.8;
  return { fh: Math.round(fh * 100) / 100, wcPerWeek: Math.round(wc * 100) / 100 };
}

function monthOf(MC, gw) { return ((MC.gw && MC.gw.phases) || []).find((x) => x && x.start <= gw && gw <= x.stop) || null; }

function decemberRace(M, MC, PLAN, LIVE, opts) {
  opts = opts || {};
  const n = opts.draws || DRAWS, P = M.P, worth = chipWorth(PLAN), FREEHIT_GAIN = worth.fh, WILDCARD_GAIN_PER_WEEK = worth.wcPerWeek;
  const weeks = (PLAN && PLAN.plan && PLAN.plan.weeks) || [];
  if (!weeks.length) return { ok: false, why: "no plan of record" };
  const mo = monthOf(MC, weeks[0].gw);
  if (!mo) return { ok: false, why: "no FPL month holds GW" + weeks[0].gw };
  const gws = weeks.map((w) => w.gw).filter((g) => g >= mo.start && g <= mo.stop);
  const me = LIVE.entry && LIVE.entry.id, rivals = LIVE.rivals || {};
  // the weeks of the month already behind the plan: their points are banked for every side, once each is finished
  const bankedGws = []; for (let g = mo.start; g < gws[0]; g++) bankedGws.push(g);
  const evById = {}; (LIVE.events || []).forEach((e) => { evById[e.id] = e; });
  const unfinished = bankedGws.filter((g) => !(evById[g] && evById[g].finished === true));
  if (unfinished.length) return { ok: false, why: "GW" + unfinished.join(", GW") + " of " + mo.name + " is still in play; the month's table waits for it" };
  const netOf = (rows, g) => { const r = (rows || []).find((x) => x[0] === g); return r ? r[1] - r[2] : null; };
  const myRows = ((LIVE.history && LIVE.history.current) || []).map((h) => [h.event, Number(h.points) || 0, Number(h.event_transfers_cost) || 0]);
  const myBank = bankedGws.reduce((s, g) => s + (netOf(myRows, g) || 0), 0);
  const pl = (id) => P[id] || null;
  // his side, week by week, from the plan of record
  const mine = {};
  // E-236 A7: the first week's armband is the one every surface prints (C1 rule 2, then any Solio Analytics tie-break), passed in by
  // precompute.cjs as opts.arm0; the later weeks keep the solver's own (a limit the month's view states)
  const A0 = opts.arm0 && P[opts.arm0.cap] ? opts.arm0 : null;
  const capOf = (w) => (A0 && w === weeks[0] ? A0.cap : w.cap), viceOf = (w) => (A0 && w === weeks[0] && P[A0.vice] ? A0.vice : w.vice);
  weeks.filter((w) => gws.includes(w.gw)).forEach((w) => {
    const xi = w.xi.map(pl).filter(Boolean), bench = w.bench.map(pl).filter(Boolean), gk2 = w.gk2 != null ? pl(w.gk2) : null;
    mine[w.gw] = w.chip === "bboost" ? { xi: xi.concat(bench, gk2 ? [gk2] : []), bench: [], benchGk: null, captain: pl(capOf(w)), vice: pl(viceOf(w)), tc: false, chip: w.chip }
      : { xi, bench, benchGk: gk2, captain: pl(capOf(w)), vice: pl(viceOf(w)), tc: w.chip === "3xc", chip: w.chip || null };
  });
  const cEnd = M.CFG.classicEnd;
  // each rival: his last published fifteen, held; what set-one chips he still holds
  const side = {}, held = {}, info = {};
  Object.keys(rivals).forEach((id) => {
    const r = rivals[id]; if (!r) return;
    // a free hit reverts: hold the fifteen he goes back to, or count him unread
    const picks = r.active_chip === "freehit" ? r.prevPicks : r.picks;
    if (!Array.isArray(picks) || picks.length < 15) return;
    // a player the model does not carry scores nothing (an empty slot), rather than dropping the rival from the race
    const squad = picks.map((k) => pl(k.element)).filter(Boolean), unknown = picks.length - squad.length;
    if (squad.length < 11) return;
    const banked = bankedGws.reduce((s, g) => { const v = netOf(r.gws, g); return v === null || s === null ? null : s + v; }, 0);
    if (banked === null) return;   // a banked week with no history row: unread
    const used = (r.chips || []).filter((c) => c.event <= cEnd).map((c) => c.name);
    const left = ["wildcard", "freehit", "bboost", "3xc"].filter((c) => used.indexOf(c) < 0);
    const per = {}; gws.forEach((g) => { per[g] = M.bestXI(squad, g); });
    const bbWeek = left.includes("bboost") ? gws.slice().sort((a, b) => benchEp(per[b], b) - benchEp(per[a], a))[0] : null;
    const tcPool = gws.length > 1 && bbWeek !== null ? gws.filter((g) => g !== bbWeek) : gws;   // one chip a week
    const tcWeek = left.includes("3xc") && !(gws.length === 1 && bbWeek !== null) ? tcPool.slice().sort((a, b) => (per[b] ? per[b].capV : 0) - (per[a] ? per[a].capV : 0))[0] : null;
    side[id] = {}; held[id] = {};
    gws.forEach((g) => {
      const b = per[g]; if (!b) return;
      held[id][g] = { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice, tc: false };
      side[id][g] = g === bbWeek ? { xi: b.xi.concat(b.bench, b.benchGk ? [b.benchGk] : []), bench: [], benchGk: null, captain: b.cap, vice: b.vice, tc: false }
        : { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice, tc: g === tcWeek };
    });
    const cap = picks.find((k) => k.is_captain);
    info[id] = { left, bbWeek, tcWeek, savedCaptain: cap ? cap.element : null, owns: new Set(picks.map((k) => k.element)), unknown, banked, reverted: r.active_chip === "freehit",
      shift: TRANSFER_PER_WEEK * gws.length + (left.includes("freehit") ? FREEHIT_GAIN : 0) + (left.includes("wildcard") ? WILDCARD_GAIN_PER_WEEK * gws.length : 0) };
  });
  function benchEp(b, g) { return b ? b.bench.concat(b.benchGk ? [b.benchGk] : []).reduce((s, p) => s + M.ep(p, g), 0) : 0; }
  // one simulation per week with every side on the same draws; totals per draw summed over the weeks
  const ids = Object.keys(side), tot = { me: new Float64Array(n).fill(myBank), held: {}, chips: {} };
  ids.forEach((id) => { tot.held[id] = new Float64Array(n).fill(info[id].banked); tot.chips[id] = new Float64Array(n).fill(info[id].banked); });
  const anyRival = (LIVE.leagues || []).some((L) => (L.standings || []).some((s) => String(s.entry) !== String(me)));
  if (anyRival && !ids.length) return { ok: false, why: "no rival's fifteen could be read" };
  gws.forEach((g, gi) => {
    if (!mine[g]) return;
    const sides = [mine[g]], keyOf = [["me"]];
    ids.forEach((id) => { if (held[id][g]) { sides.push(held[id][g]); keyOf.push(["held", id]); } if (side[id][g]) { sides.push(side[id][g]); keyOf.push(["chips", id]); } });
    const S = M.simulate(g, sides, n, SEED + 97 * gi);
    S.forEach((arr, k) => { const [kind, id] = keyOf[k]; const t = kind === "me" ? tot.me : tot[kind][id]; for (let i = 0; i < n; i++) t[i] += arr[i]; });
  });
  const mean = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
  const myMean = mean(tot.me);
  // the calibrated first-place chance: deviations widened by k on every side, his level averaged over the judgment
  // opts.kRivals widens the rivals by another factor than his own side (the suite's check that his own spread counts; default k)
  const PRIOR = opts.prior || LEVEL_PRIOR, K = opts.k !== undefined ? opts.k : spreadK(opts.root), KR = opts.kRivals !== undefined ? opts.kRivals : K, grid = levelGrid(PRIOR, LEVEL_GRID), r3 = (x) => Math.round(x * 1000) / 1000;
  const myDev = new Float64Array(n); for (let i = 0; i < n; i++) myDev[i] = tot.me[i] - myMean;
  const firstAt = (f, maxR, cntR, kk) => { const lvl = myBank + f * (myMean - myBank); let s = 0; for (let i = 0; i < n; i++) { const m = lvl + kk * myDev[i]; s += m > maxR[i] ? 1 : m === maxR[i] ? 1 / (cntR[i] + 1) : 0; } return s / n; };
  const firstCal = (inRace, kind) => {
    if (!(typeof K === "number" && isFinite(K) && K >= 1)) return { p: null, lo: null, hi: null, n: 0, why: "no measured spread factor (data/certainty_cal.json constants.k)" };
    const maxR = new Float64Array(n).fill(-Infinity), cntR = new Float64Array(n);
    inRace.forEach((e) => { const a = tot[kind][e], m = mean(a), sh = kind === "chips" ? info[e].shift : 0;
      for (let i = 0; i < n; i++) { const v = m + KR * (a[i] - m) + sh; if (v > maxR[i]) { maxR[i] = v; cntR[i] = 1; } else if (v === maxR[i]) cntR[i]++; } });
    const ps = grid.map((f) => firstAt(f, maxR, cntR, K)), avg = ps.reduce((a, x) => a + x, 0) / ps.length;
    // the range: the chance at the judgment's 10th and 90th percentiles of level (the chance is monotone in the level, so
    // these are the chance's own percentiles), not read off the grid's mid-point quantiles
    const lvAt = (t) => Math.min(PRIOR.hi, Math.max(PRIOR.lo, PRIOR.mean + PRIOR.sd * invNorm(t)));
    const a10 = firstAt(lvAt(0.1), maxR, cntR, K), a90 = firstAt(lvAt(0.9), maxR, cntR, K);
    const per4 = Math.round((firstAt(0.95, maxR, cntR, K) - firstAt(0.91, maxR, cntR, K)) * 100);
    return { p: r3(avg), lo: r3(Math.min(a10, a90)), hi: r3(Math.max(a10, a90)), n: grid.length, per4, k: K, prior: { mean: PRIOR.mean, sd: PRIOR.sd, lo: PRIOR.lo, hi: PRIOR.hi },
      note: "The plan's level is a judgment, not a fit: between its record so far, which is below its forecast, and 1, taken as " + PRIOR.mean + " give or take " + PRIOR.sd + ", with every side's spread widened by " + K + "; every 4% of level moves this chance about " + Math.abs(per4) + " points." };
  };
  const myWeek = {}; gws.forEach((g) => { const w = weeks.find((x) => x.gw === g); myWeek[g] = w ? w.epNet : null; });
  const leagues = (LIVE.leagues || []).map((L) => {
    const ents = (L.standings || []).map((s) => String(s.entry)).filter((e) => e !== String(me));
    const inRace = ents.filter((e) => tot.held[e]), missing = ents.filter((e) => !tot.held[e]);
    const scen = (kind) => {
      let first = 0; const ranks = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const m = tot.me[i]; let above = 0, ties = 0;
        inRace.forEach((e) => { const v = tot[kind][e][i] + (kind === "chips" ? info[e].shift : 0); if (v > m) above++; else if (v === m) ties++; });
        ranks[i] = above + 1; if (above === 0) first += 1 / (ties + 1);
      }
      const sorted = Array.from(ranks).sort((a, b) => a - b), q = (p) => sorted[Math.min(n - 1, Math.floor(p * n))];
      const rivalsMean = inRace.map((e) => ({ entry: Number(e), name: ((L.standings || []).find((s) => String(s.entry) === e) || {}).entry_name || e,
        mean: Math.round((mean(tot[kind][e]) + (kind === "chips" ? info[e].shift : 0)) * 10) / 10, chipsLeft: info[e].left })).sort((a, b) => b.mean - a.mean);
      return { first: Math.round(first / n * 1000) / 1000, firstCal: firstCal(inRace, kind), rankMedian: q(0.5), rankP10: q(0.1), rankP90: q(0.9), toBeat: rivalsMean[0] || null, top: rivalsMean.slice(0, 3) };
    };
    // the levers: who his captain is shared with, and which of his players the league does not own
    const w0 = weeks[0], capId = capOf(w0);
    const capShared = inRace.filter((e) => info[e].savedCaptain === capId).length;
    const ownShare = (id) => inRace.length ? inRace.filter((e) => info[e].owns.has(id)).length / inRace.length : 0;
    const diffs = w0.xi.filter((id) => ownShare(id) <= 0.25).map((id) => ({ id, name: P[id] ? P[id].n : String(id), own: Math.round(ownShare(id) * 100) }));
    const template = w0.xi.filter((id) => ownShare(id) >= 0.75).map((id) => ({ id, name: P[id] ? P[id].n : String(id), own: Math.round(ownShare(id) * 100) }));
    return { id: L.id, name: L.name, size: L.size || (L.standings || []).length, rivals: inRace.length, missing: missing.length,
      reverted: inRace.filter((e) => info[e].reverted).length, unknownPlayers: inRace.reduce((s, e) => s + info[e].unknown, 0),
      held: scen("held"), chips: scen("chips"),
      captain: { id: capId, name: P[capId] ? P[capId].n : String(capId), sharedBy: capShared, of: inRace.length },
      differentials: diffs, template };
  });
  // the Draft December matches, apart (N3)
  let draft = null;
  try {
    const D = MC.draft, dme = D.me, roster = M.draftRoster();
    const games = D.matches.filter((m) => !m.fin && gws.includes(m.gw) && (m.a === dme || m.b === dme));
    const rows = games.map((m, i) => {
      const opp = m.a === dme ? m.b : m.a, mineD = M.sideFromRoster(roster, m.gw), theirs = M.sideFromRoster(M.draftRoster(opp), m.gw);
      if (!mineD || !theirs) return { gw: m.gw, opp, ok: false };
      const h = M.h2h(m.gw, mineD, theirs, Math.min(n, 2000), SEED + 13 * i);
      return { gw: m.gw, opp, ok: true, win: Math.round(h.win * 1000) / 1000, draw: Math.round(h.draw * 1000) / 1000, me: Math.round(h.me.mean * 10) / 10, them: Math.round(h.them.mean * 10) / 10 };
    });
    draft = { game: "draft", matches: rows, expectedWins: Math.round(rows.filter((r) => r.ok).reduce((s, r) => s + r.win, 0) * 10) / 10 };
  } catch (e) { draft = { game: "draft", error: String(e && e.message || e) }; }
  return { ok: true, game: "classic", month: { id: mo.id, name: mo.name, start: mo.start, stop: mo.stop }, gws, banked: bankedGws, liveAt: LIVE.fetched_at || null, draws: n, seed: SEED,
    me: { mean: Math.round(myMean * 10) / 10, banked: myBank, planEp: Math.round(gws.reduce((s, g) => s + (myWeek[g] || 0), 0) * 100) / 100, chips: weeks.filter((w) => gws.includes(w.gw) && w.chip).map((w) => ({ gw: w.gw, chip: w.chip })) },
    assumptions: { transferPerWeek: TRANSFER_PER_WEEK, freeHitGain: FREEHIT_GAIN, wildcardGainPerWeek: WILDCARD_GAIN_PER_WEEK },
    leagues, draft };
}

module.exports = { decemberRace, levelGrid, invNorm, LEVEL_PRIOR, LEVEL_GRID };

if (require.main === module) {
  const argv = process.argv.slice(2), i = argv.indexOf("--draws");
  const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  const MC = read("data/mc_data.json"), PLAN = read("data/plan.json"), LIVE = read("data/live.json");
  const M = require(path.join(ROOT, "src", "mc_engine.js")).create(MC);
  const t0 = Date.now(), R = decemberRace(M, MC, PLAN, LIVE, { draws: i >= 0 ? Number(argv[i + 1]) : DRAWS });
  if (!R.ok) { console.log("december.cjs: " + R.why); process.exit(3); }
  console.log(R.month.name + " GW" + R.gws[0] + "–" + R.gws[R.gws.length - 1] + " · plan " + R.me.mean + " simulated (" + R.me.planEp + " expected) · " + R.draws + " draws · " + (Date.now() - t0) + " ms");
  R.leagues.forEach((L) => console.log("  " + L.name + ": first as drawn " + Math.round(L.held.first * 100) + "%, calibrated " + (L.held.firstCal.p === null ? "-" : Math.round(L.held.firstCal.p * 100) + "% (" + Math.round(L.held.firstCal.lo * 100) + "–" + Math.round(L.held.firstCal.hi * 100) + "%, 4% of level = " + L.held.firstCal.per4 + " points)") +
    " · with their chips " + Math.round(L.chips.first * 100) + "%, calibrated " + (L.chips.firstCal.p === null ? "-" : Math.round(L.chips.firstCal.p * 100) + "% (" + Math.round(L.chips.firstCal.lo * 100) + "–" + Math.round(L.chips.firstCal.hi * 100) + "%)")));
  R.leagues.forEach((L) => console.log("  " + L.name + " (" + L.rivals + " rivals" + (L.missing ? ", " + L.missing + " unread" : "") + (L.reverted ? ", " + L.reverted + " back from a free hit" : "") + (L.unknownPlayers ? ", " + L.unknownPlayers + " players unknown to the model scored as 0" : "") + "): rivals hold → first " + Math.round(L.held.first * 100) + "%, rank " + L.held.rankP10 + "–" + L.held.rankP90 + " (median " + L.held.rankMedian + "), to beat " + (L.held.toBeat ? L.held.toBeat.name + " " + L.held.toBeat.mean : "-") +
    " · with their chips and transfers → first " + Math.round(L.chips.first * 100) + "%, rank " + L.chips.rankP10 + "–" + L.chips.rankP90 + ", to beat " + (L.chips.toBeat ? L.chips.toBeat.name + " " + L.chips.toBeat.mean + " (" + L.chips.toBeat.chipsLeft.join("/") + ")" : "-") +
    " · captain " + L.captain.name + " shared by " + L.captain.sharedBy + "/" + L.captain.of + " · differentials " + (L.differentials.map((d) => d.name + " " + d.own + "%").join(", ") || "none")));
  if (R.draft && R.draft.matches) console.log("  Draft: " + R.draft.matches.map((m) => "GW" + m.gw + " v " + m.opp + (m.ok ? " " + Math.round(m.win * 100) + "%" : " -")).join(" · ") + " · expected wins " + R.draft.expectedWins);
}
