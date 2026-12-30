#!/usr/bin/env node
/* pipeline/draft_assault.cjs — the Draft "full assault" (the manager's ask of 30 Nov 2026: "best possible draft squad for a
   full on assault to score the maximum points"; his scope: free agents, with trade asks listed apart).

   What it is. Every number here comes from the parity-proven engine (src/mc_engine.js) and the analysis module
   (src/mc_analysis.js); nothing new is modelled and solve.py is not touched.
     best     the fifteen to field, by the waiver phase, exactly as the claims sheet lodges it (E-217 review). Before the
              run: today's roster with the Draft solve's pairs the sheet can lodge (AN.claimablePairs: fit adds only; a
              flagged add is held back and named, never counted), each a claim with its modelled chance of landing
              (PRE.claims.land). After the run: the sheet's two parts, the sign-now lines from this week and the next
              run's claims (locked players) from the week after, never from this week (E-203).
     weekly   the streaming plan: from the fifteen, every week to the re-draft, the like-for-like signings that add most
              over the next L weeks (AN.greedySwaps over [week, week+L-1]), re-worked each week. L, the look-ahead, is
              searched (1 to 6 weeks, and the whole horizon) and the plan that scores most to the re-draft is kept.
              Fit free agents only; nobody is signed twice, and nobody dropped is signed back (he goes to waivers).
              Before the run, the players the build's own waiver model hands to rivals at it (M.waiverSim of the sheet
              against each rival's likeliest claims) are left out; after it, a locked player enters from the week after.
     trades   the trade search's "ask" trades (PRE.trades.ask), best five for this roster: they need a rival's yes, so they
              are listed apart and never counted in any headline.
     h2h      the month's head-to-heads, one simulation per match with three sides (today's eleven, the assault's eleven
              that week, the opponent's: M.simulate), so both win chances read the same draws of the opponent (paired);
              and the league race to the re-draft on today's roster and on the fifteen held (M.titleRace takes one
              roster for every week, so the race does not see the weekly signings, and says so).
     place    before the run, the run's own order; after it, the next run's place as a range (AN.waiverPlaceRange, E-205).
     values   Draft points (each week's best eleven, no captain: M.squadValue) to the month's end and to the re-draft,
              for today's roster, the fifteen (each change counted from its own week), and the weekly plan. Draft only:
              never added to a Classic figure.
   It is a model: rivals claim and sign too, and the weekly plan assumes tonight's claims land and that the players it
   names are still free when their week comes. The script says so in its own note.

   node pipeline/draft_assault.cjs      prints it on data/mc_data.json + data/plan.json + data/pre.json
   pipeline/precompute.cjs calls draftAssault() and folds the result into PRE.draftAssault. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const SEED = 20261201, H2H_DRAWS = 2000, RACE_DRAWS = 4000, RACE_SEED = 19, TRADE_TOP = 5;

function monthOf(MC, gw) { return ((MC.gw && MC.gw.phases) || []).find((x) => x && x.start <= gw && gw <= x.stop) || null; }

function draftAssault(M, MC, PLAN, parts, AN) {
  parts = parts || {};
  const P = M.P, r1 = (x) => Math.round(x * 10) / 10, r3 = (x) => Math.round(x * 1000) / 1000;
  const D = PLAN && PLAN.draft;
  if (!D || D.ok !== true || !Array.isArray(D.roster) || D.roster.length !== 15) return { ok: false, why: "no solved Draft roster in the plan file" };
  const H = AN.mcHorizon(M, MC), g0 = H.next, dEnd = H.dEnd;
  const mo = monthOf(MC, g0), mEnd = mo ? Math.min(mo.stop, dEnd) : dEnd;
  const me = MC.draft.me, roster0 = M.draftRoster(), ids0 = new Set(roster0.map((p) => p.id));
  if (roster0.length !== 15) return { ok: false, why: "today's Draft roster has " + roster0.length + " players" };
  const val = (sq, a, b) => r1(M.squadValue(sq, a, b, false));

  if (g0 > dEnd) return { ok: false, why: "no Draft gameweek is left before the re-draft (GW" + g0 + " is after the horizon, GW" + dEnd + ")" };
  const processed = !!MC.draft.waiversProcessed, run = processed ? g0 + 1 : g0, order = M.waiverOrder();
  const fit = (p) => !!p && p.st === "a";
  const like = (q) => P[q.add] && P[q.drop] && P[q.add].p === P[q.drop].p;

  // 1. the fifteen, phase by phase, exactly as the claims sheet above it lodges (E-203, E-217 review):
  //    before the run, today's roster with the solved pairs the sheet can lodge (fit only; a flagged add is held back,
  //    named, and never counted); after it, the sheet's own two parts: the sign-now lines from this week, and the
  //    next run's claims (locked players) from the week after.
  const land = parts.claims && parts.claims.land && !processed ? parts.claims.land : {};
  let pairs = [], held = [], sheetChecked = null, sheetNextChecked = null;
  if (!processed) {
    const cp = AN.claimablePairs(M, D.pairs || []);
    // E-225: the week-first sheet's first choices are the claims it lodges (the solver's pairs only for an older sheet)
    const wfS = parts.claims && parts.claims.rule === "week-first" && Array.isArray(parts.claims.sheet) ? parts.claims.sheet.filter((c) => c && c.kind === "first") : null;
    pairs = (wfS || cp.pairs).filter((q) => like(q) && ids0.has(q.drop) && !ids0.has(q.add) && fit(P[q.add])).map((q) => ({ add: q.add, drop: q.drop, from: g0, when: "claim" }));
    held = cp.held.filter((h) => P[h.add] && P[h.drop]).map((h) => ({ add: h.add, drop: h.drop, status: h.status, chance: h.chance }));
  } else {
    const S = parts.claims && parts.claims.phase === "free" ? parts.claims : AN.buildDraftSheet(M, MC, D.pairs || [], { fitOnly: true });
    (Array.isArray(S.now) ? S.now : []).filter(like).forEach((l) => pairs.push({ add: l.add, drop: l.drop, from: g0, when: "sign" }));
    if (S.next && Array.isArray(S.next.claims)) S.next.claims.filter(like).forEach((l) => pairs.push({ add: l.add, drop: l.drop, from: S.next.gw, when: "next" }));
    held = (Array.isArray(S.heldBack) ? S.heldBack : []).filter((h) => P[h.add]).map((h) => ({ add: h.add, drop: h.drop, status: h.status, chance: h.chance }));
    sheetChecked = S.checked || null; sheetNextChecked = S.nextChecked || null;
  }
  // a roster week by week: today's, with each pair applied from its week; a drop already swapped out by an earlier line
  // is followed to the player who replaced him (the same position)
  const apply = (cur, q, repl) => { let t = q.drop; while (!cur.some((p) => p.id === t) && repl[t] != null) t = repl[t]; const k = cur.findIndex((p) => p.id === t); if (k < 0) return false; repl[t] = q.add; cur[k] = P[q.add]; return true; };
  const bestAt = (g) => { const cur = roster0.slice(), repl = {}; pairs.filter((q) => q.from <= g).forEach((q) => apply(cur, q, repl)); return cur; };
  if (bestAt(dEnd).length !== 15 || new Set(bestAt(dEnd).map((p) => p.id)).size !== 15) return { ok: false, why: "the fifteen could not be built from the sheet's lines" };
  const valOf = (rosterFor, a, b) => { let v = 0; for (let g = a; g <= b; g++) v += M.squadValue(rosterFor(g), g, g, false); return r1(v); };

  // 2. the weekly streaming plan, from the fifteen, with the look-ahead searched. The pool is fit free agents, less the
  //    players the build's own waiver model hands to rivals at this run (before it: the sheet against each rival's
  //    likeliest claims, M.waiverSim, as buildClaimSheet runs it). After the run, a locked player can come in from the
  //    week after only.
  let rivalTaken = [];
  if (!processed) {
    const RL = M.rivalClaimLists(g0, dEnd, AN.MC_RIVAL_TOP || 4);
    const mine = (parts.claims && Array.isArray(parts.claims.sheet) ? parts.claims.sheet : pairs).filter((c) => c && P[c.add] && P[c.drop]).map((c) => ({ add: c.add, drop: c.drop }));
    rivalTaken = M.waiverSim(mine, RL, order).log.filter((x) => x.ok && x.who !== me).map((x) => x.add);
  }
  // a player this roster dropped this gameweek is on waivers, never signed back (the audit of 30 Nov: after the run the
  // plan signed back the player dropped at it)
  const droppedHere = (MC.draft.tx || []).filter((t) => t && t.who === me && t.gw === g0 && t.ok !== false && P[t.out]).map((t) => t.out);
  const out0 = new Set(rivalTaken.concat(droppedHere));
  const poolAll = M.waiverPool().filter((p) => fit(p) && !ids0.has(p.id) && !out0.has(p.id));
  const openAt = (p, g) => !(processed && p.ds === "l" && g < run);
  const stream = (L) => {
    const signedEver = new Set(pairs.map((q) => q.add)), droppedEver = new Set(pairs.map((q) => q.drop));
    let cur = bestAt(g0); const repl = {}; pairs.filter((q) => q.from <= g0).forEach((q) => { repl[q.drop] = q.add; });
    const weekly = [], rosterAt = {}; let total = 0, n = 0;
    for (let g = g0; g <= dEnd; g++) {
      if (g > g0) pairs.filter((q) => q.from === g).forEach((q) => apply(cur, q, repl));
      // this week belongs to the claims sheet above (tonight's claims, or its sign-now part); the weekly plan starts the week
      // after, so the panel never gives a second answer to "what do I do this week" (the audit of 30 Nov)
      const avail = g === g0 ? [] : poolAll.filter((p) => openAt(p, g) && !signedEver.has(p.id) && !droppedEver.has(p.id) && !cur.includes(p));
      const sw = AN.greedySwaps(M, cur, avail, g, Math.min(dEnd, g + L - 1));
      const lines = sw.lines.map((l) => ({ add: l.add, drop: l.drop, gain: r3(l.gain), how: M.howToGet(P[l.add]) }));
      lines.forEach((l) => { signedEver.add(l.add); droppedEver.add(l.drop); repl[l.drop] = l.add; }); n += lines.length;
      cur = sw.after; rosterAt[g] = cur.slice();
      const x = M.bestXI(cur, g); total += x ? x.tot : 0;
      weekly.push({ gw: g, moves: lines, xi: x ? r1(x.tot) : 0 });
    }
    return { L, total, moves: n, weekly, rosterAt, end: cur };
  };
  const span = dEnd - g0 + 1, Ls = [1, 2, 3, 4, 5, 6, span].filter((L, i, a) => L >= 1 && L <= span && a.indexOf(L) === i);
  /* 11 Dec 2026 (page review finding 1): a next-run claim the weekly plan drops in the very week it lands, before he plays a
     week, is a claim spent for nothing: on 11 Dec the sheet claimed Enzo for Cunha at the GW16 run and the weekly plan signed
     Ayari, a free agent, for Enzo in GW16, so Enzo never played and the claim's GW16 gain was never collected. The manager's
     rule (each gameweek's points first, E-219, E-225) decides between the two: the weekly line scores more in that very week
     (greedySwaps only signs a line that raises it), so the weekly plan is right and the claim is the one to go. The pair
     collapses: the claim leaves the fifteen (and, through best.collapsed, the sheet the app prints, the landing's count and
     Part M), and the weekly plan is searched again without it, so the free agent goes straight in for the original drop when
     that is still the best line. Repeated until no claim is dropped on arrival (at most once per claim). */
  const collapsed = [];
  let tried = Ls.map(stream), pick = tried.slice().sort((a, b) => b.total - a.total || a.moves - b.moves)[0];
  for (let it = 0; it < 15; it++) {
    const hit = pairs.find((q) => q.when === "next" && q.from > g0 && ((pick.weekly.find((w) => w.gw === q.from) || {}).moves || []).some((l) => l.drop === q.add));
    if (!hit) break;
    const by = pick.weekly.find((w) => w.gw === hit.from).moves.find((l) => l.drop === hit.add);
    const before = { week: r1(pick.weekly.find((w) => w.gw === hit.from).xi), total: r1(pick.total) };
    pairs = pairs.filter((q) => q !== hit);
    tried = Ls.map(stream); pick = tried.slice().sort((a, b) => b.total - a.total || a.moves - b.moves)[0];
    const wk = pick.weekly.find((w) => w.gw === hit.from) || { moves: [], xi: 0 }, line = wk.moves.find((l) => l.drop === hit.drop) || null;
    collapsed.push({ add: hit.add, drop: hit.drop, gw: hit.from, by: by.add, byHow: by.how, byGain: by.gain,
      // what the plan does instead for the original drop that week (null when the new search keeps him), and the plan's own
      // figures that week and to the re-draft with the claim and without it: the collapse never lowers either
      instead: line ? { add: line.add, drop: line.drop, how: line.how, gain: line.gain } : null,
      week: { with: before.week, without: r1(wk.xi) }, total: { with: before.total, without: r1(pick.total) } });
  }
  const weekly = pick.weekly, rosterAt = pick.rosterAt, end = pick.end;
  const best = bestAt(dEnd);
  const moves = pairs.map((q) => ({ add: q.add, drop: q.drop, pos: P[q.add].p, how: M.howToGet(P[q.add]), when: q.when, from: q.from,
    land: q.when === "claim" && typeof land[q.add] === "number" ? land[q.add] : null, fit: fit(P[q.add]) }));

  // 3. trade asks, apart
  // flags before trades too (the audit of 30 Nov: the top asks were a player at 25%): an ask for a flagged player is left out
  // and counted; each ask carries the gameweek it first counts (the league's trade time)
  const askAll = (parts.trades && Array.isArray(parts.trades.ask) ? parts.trades.ask : []).filter((t) => P[t.get] && P[t.give]);
  const asks = askAll.filter((t) => P[t.get].st === "a").slice().sort((a, b) => b.mine - a.mine).slice(0, TRADE_TOP)
    .map((t) => ({ rival: t.rival, get: t.get, give: t.give, mine: r3(t.mine), theirs: r3(t.theirs), from: typeof t.from === "number" ? t.from : g0 }));
  const asksFlagged = askAll.filter((t) => P[t.get].st !== "a").length;

  // 4. the month's head-to-heads: one simulation per match with three sides (today's eleven, the assault's eleven that
  //    week, the opponent's), so both win chances are read off the very same draws of the opponent (paired)
  const games = (MC.draft.matches || []).filter((m) => !m.fin && m.gw >= g0 && m.gw <= mEnd && (m.a === me || m.b === me)).sort((x, y) => x.gw - y.gw);
  const h2h = games.map((m, i) => {
    const opp = m.a === me ? m.b : m.a, theirs = M.sideFromRoster(M.draftRoster(opp), m.gw);
    const a0 = M.sideFromRoster(roster0, m.gw), a1 = M.sideFromRoster(rosterAt[m.gw] || end, m.gw);
    if (!theirs || !a0 || !a1) return { gw: m.gw, opp, ok: false };
    const n = H2H_DRAWS, S = M.simulate(m.gw, [a0, a1, theirs], n, SEED + 13 * i);
    let w0 = 0, w1 = 0; for (let k = 0; k < n; k++) { if (S[0][k] > S[2][k]) w0++; if (S[1][k] > S[2][k]) w1++; }
    const mean = (A) => { let s = 0; for (let k = 0; k < n; k++) s += A[k]; return s / n; };
    return { gw: m.gw, opp, ok: true, winNow: r3(w0 / n), winAssault: r3(w1 / n), meNow: r1(mean(S[0])), meAssault: r1(mean(S[1])), them: r1(mean(S[2])), seed: SEED + 13 * i, draws: n };
  });
  const okH = h2h.filter((r) => r.ok), sumWin = (k) => (okH.length ? r1(okH.reduce((s, r) => s + r[k], 0)) : null);
  // the league race takes one roster for every week (M.titleRace), so it is run on the fifteen held, not the weekly plan,
  // and says so
  let race = null;
  try {
    const R0 = M.titleRace(g0, dEnd, RACE_DRAWS, RACE_SEED), R1 = M.titleRace(g0, dEnd, RACE_DRAWS, RACE_SEED, best);
    const mine = (R) => R.find((x) => x.name === me) || null, a = mine(R0), b = mine(R1);
    if (a && b) race = { to: dEnd, on: "the fifteen held", nextRunFromNow: pairs.some((q) => q.from > g0), firstNow: r3(a.first), firstBest: r3(b.first), top3Now: r3(a.top3), top3Best: r3(b.top3), posNow: r1(a.pos), posBest: r1(b.pos) };
  } catch (e) { race = null; }
  // the place: before the run it is the run's own order; after it, the next run's place is a range until the gameweek
  // before it is played (E-205), never today's pick
  // this gameweek with the signings (the manager's rule of 30 Nov 2026, E-219: "GW13 points above all"): the best eleven of
  // today's roster and of the fifteen fielded this week, their points this week, the paired win chance against this week's
  // opponent (the head-to-head row above: one M.simulate with [today, fifteen, opponent]), and the league race to the
  // re-draft on both rosters (expected place and top three)
  const weekNow = (function () {
    const fifteen = rosterAt[g0] || bestAt(g0), x0 = M.bestXI(roster0, g0), x1 = M.bestXI(fifteen, g0);
    if (!x0 || !x1) return null;
    const hr = h2h.find((h) => h.gw === g0 && h.ok) || null;
    return { gw: g0, ptsNow: r1(x0.tot), ptsHeld: r1(x1.tot), xiNow: x0.xi.map((p) => p.id), xiHeld: x1.xi.map((p) => p.id),
      opp: hr ? hr.opp : null, winNow: hr ? hr.winNow : null, winHeld: hr ? hr.winAssault : null,
      race: race ? { to: race.to, posNow: race.posNow, posHeld: race.posBest, top3Now: race.top3Now, top3Held: race.top3Best } : null,
      checked: sheetChecked, nextChecked: sheetNextChecked };
  })();
  // each horizon alone (the manager's ask of 30 Nov 2026, "most points from any player, in each gameweek, month and the full
  // season"): this gameweek, the month, the re-draft. As is: today's roster. Your plan: the rosters the plan fields, week by week
  // (this week: the sheet's lines). Best: the most that window alone reaches with fit free agents (AN.windowBestSwaps), floored
  // at the plan (when the plan scores more, best is the plan, and says so). Its cost: what that best gives up on the other two.
  // The action rule stays this gameweek first; trades are never counted.
  const horizons = (function () {
    if (typeof AN.windowBestSwaps !== "function") return null;
    const W = [{ key: "week", a: g0, b: g0, label: "GW" + g0 }, { key: "month", a: g0, b: mEnd, label: (mo ? mo.name : "Month") + " (GW" + g0 + "–" + mEnd + ")" },
      { key: "redraft", a: g0, b: dEnd, label: "To GW" + dEnd }];
    const fa = M.freeAgents().filter((p) => fit(p) && !ids0.has(p.id));
    const planAt = (g) => rosterAt[g] || end;
    const rows = W.map((w) => {
      const S = AN.windowBestSwaps(M, roster0, fa, w.a, w.b), plan = valOf(planAt, w.a, w.b);
      const fromPlan = plan > r1(S.value);   // both on the one-decimal rounding the row prints
      return { key: w.key, label: w.label, a: w.a, b: w.b, asIs: val(roster0, w.a, w.b), plan, best: fromPlan ? plan : r1(S.value), bestFrom: fromPlan ? "plan" : "search",
        lines: fromPlan ? [] : S.lines.map((l) => ({ add: l.add, drop: l.drop, gain: r3(l.gain) })), _after: S.after, _fromPlan: fromPlan };
    });
    rows.forEach((r) => {
      r.cost = {};
      rows.forEach((o) => { if (o === r) return; const on = r._fromPlan ? valOf(planAt, o.a, o.b) : r1(M.squadValue(r._after, o.a, o.b, false)); r.cost[o.key] = r1(on - o.best); });
    });
    rows.forEach((r) => { delete r._after; delete r._fromPlan; });
    return { rows, rule: "week-first", note: "Best is what each horizon alone would choose, from fit free agents; the action rule stays GW" + g0 + " first. Trades are never counted." };
  })();
  const pr = processed ? AN.waiverPlaceRange(MC, run) : null, mine0 = order.indexOf(me) + 1;
  const place = processed ? (pr ? { run, min: pr.min, max: pr.max, of: pr.of, after: pr.after, known: pr.min === pr.max } : { run, min: 1, max: order.length, of: order.length, after: run - 1, known: false })
    : { run, min: mine0, max: mine0, of: order.length, after: null, known: mine0 > 0 };

  return { ok: true, game: "draft", gw: g0, monthEnd: mEnd, month: mo ? mo.name : null, dEnd, me,
    waiversProcessed: processed, waiverOrder: order, place,
    best: { roster: best.map((p) => p.id), moves, held, solved: D.roster.slice(), collapsed }, weekly, lookahead: pick.L, lookaheads: tried.map((t) => ({ L: t.L, total: r1(t.total), moves: t.moves })),
    rosterAt: Object.fromEntries(Object.keys(rosterAt).map((g) => [g, rosterAt[g].map((p) => p.id)])), rivalTaken,
    end: end.map((p) => p.id), trades: asks, tradesFlagged: asksFlagged, droppedHere, h2h,
    // the eleven to set this week with the fifteen (the audit of 30 Nov: df-xi and df-asis both show today's roster's)
    xiNow: (function () { const x = M.bestXI(rosterAt[g0] || bestAt(g0), g0); return x ? { gw: g0, xi: x.xi.slice().sort((a, b) => a.p - b.p).map((p) => p.id), bench: (x.benchGk ? [x.benchGk] : []).concat(x.bench || []).map((p) => p.id), tot: r1(x.tot) } : null; })(),
    winsNow: sumWin("winNow"), winsAssault: sumWin("winAssault"), race, weekNow, gw13: weekNow, horizons,
    values: { month: { asIs: val(roster0, g0, mEnd), best: valOf(bestAt, g0, mEnd), weekly: valOf((g) => rosterAt[g] || end, g0, mEnd) },
      toRedraft: { asIs: val(roster0, g0, dEnd), best: valOf(bestAt, g0, dEnd), weekly: valOf((g) => rosterAt[g] || end, g0, dEnd) } },
    note: "A model: it assumes " + (processed ? "the sign-now lines are made before the deadline and the next run's claims land" : "the claims above land") +
      ", and that each weekly signing is still a free agent when its week comes; players the waiver model expects rivals to claim " + (processed ? "are not modelled after the run" : "at this run are left out") +
      ". Rivals sign too. Trade asks need the rival's agreement and are never counted." };
}

module.exports = { draftAssault };

if (require.main === module) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  const MC = read("data/mc_data.json"), PLAN = read("data/plan.json"), PRE = fs.existsSync(path.join(ROOT, "data", "pre.json")) ? read("data/pre.json") : {};
  const M = require(path.join(ROOT, "src", "mc_engine.js")).create(MC), AN = require(path.join(ROOT, "src", "mc_analysis.js"));
  const R = draftAssault(M, MC, PLAN, { claims: PRE.claims, trades: PRE.trades }, AN);
  if (!R.ok) { console.log("draft_assault.cjs: " + R.why); process.exit(3); }
  const n = (id) => (M.P[id] ? M.P[id].n : String(id));
  console.log("Draft assault GW" + R.gw + "–" + R.monthEnd + " (" + R.month + "), GW" + R.place.run + " run place " + (R.place.known ? R.place.min : R.place.min + "–" + R.place.max) + " of " + R.place.of + (R.waiversProcessed ? " (waivers settled)" : " (waivers to come)"));
  (R.best.collapsed || []).forEach((c) => console.log("  collapsed: the GW" + c.gw + " claim " + n(c.add) + " for " + n(c.drop) + " leaves the sheet (the weekly plan signed " + n(c.by) + " for him that week); instead " + (c.instead ? n(c.instead.add) + " for " + n(c.instead.drop) + " (" + c.instead.how + ")" : "keep " + n(c.drop)) + ", GW" + c.gw + " best XI " + c.week.with + " → " + c.week.without + ", to the re-draft " + c.total.with + " → " + c.total.without));
  if (R.best.held.length) console.log("  held back (flagged): " + R.best.held.map((h) => n(h.add) + " " + h.status).join(", "));
  if (R.rivalTaken.length) console.log("  left out of the weekly plan (the model gives them to rivals at this run): " + R.rivalTaken.map(n).join(", "));
  console.log("  best fifteen: " + (R.best.moves.map((m) => m.when + (m.from > R.gw ? " GW" + m.from : "") + " " + n(m.add) + " for " + n(m.drop) + (m.land != null ? " (" + Math.round(m.land * 100) + "%)" : "")).join(", ") || "no change"));
  console.log("  look-ahead kept: " + R.lookahead + " weeks (" + R.lookaheads.map((t) => t.L + "w " + t.total + "/" + t.moves).join(", ") + ")");
  R.weekly.forEach((w) => console.log("  GW" + w.gw + ": " + (w.moves.map((m) => n(m.add) + " for " + n(m.drop) + " +" + m.gain.toFixed(1)).join(", ") || "hold") + " · best XI " + w.xi.toFixed(1)));
  console.log("  values, month: as is " + R.values.month.asIs + " · best " + R.values.month.best + " · weekly " + R.values.month.weekly + "; to GW" + R.dEnd + ": " + R.values.toRedraft.asIs + " · " + R.values.toRedraft.best + " · " + R.values.toRedraft.weekly);
  console.log("  head-to-heads: " + R.h2h.map((h) => "GW" + h.gw + " v " + h.opp + " " + (h.ok ? Math.round(h.winNow * 100) + "%→" + Math.round(h.winAssault * 100) + "%" : "-")).join(" · ") + " · wins " + R.winsNow + "→" + R.winsAssault);
  if (R.gw13) console.log("  GW" + R.gw13.gw + " with the signings: " + R.gw13.ptsHeld + " (" + R.gw13.ptsNow + " as is)" + (R.gw13.opp ? ", win " + Math.round(R.gw13.winNow * 100) + "%→" + Math.round(R.gw13.winHeld * 100) + "% v " + R.gw13.opp : "") + (R.gw13.checked ? ", checked " + R.gw13.checked.agents + " agents / " + R.gw13.checked.pairs + " swaps" : ""));
  if (R.horizons) R.horizons.rows.forEach((h) => console.log("  " + h.label + ": as is " + h.asIs + " · plan " + h.plan + " · best " + h.best + " (" + h.bestFrom + ") · cost " + JSON.stringify(h.cost)));
  if (R.race) console.log("  league to GW" + R.race.to + ": first " + Math.round(R.race.firstNow * 100) + "%→" + Math.round(R.race.firstBest * 100) + "%, top three " + Math.round(R.race.top3Now * 100) + "%→" + Math.round(R.race.top3Best * 100) + "%");
  console.log("  trade asks: " + (R.trades.map((t) => n(t.get) + " from " + t.rival + " for " + n(t.give) + " (+" + t.mine.toFixed(1) + ")").join(", ") || "none"));
}
