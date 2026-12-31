#!/usr/bin/env node
/*
 * qa/mc_optimisers.cjs — the searches respect the rules they are given, and what ships is what they return
 * (v110 §5 B4, B7, E1 "optimisers"; the kit's qa.js group 8, lines 128–146, with the waiver lines 165–169, the
 * claims-sheet lines 221–230, the price-stress lines 246–248 and the plan-versus-greedy line 196).
 *
 *   node qa/mc_optimisers.cjs
 *
 * WHAT IT PROVES, on data/mc_data.json, data/plan.json and data/pre.json through src/mc_engine.js and
 * src/mc_analysis.js
 *   Classic transfers (the greedy search, up to min(free transfers, cap) moves, as src/mc_analysis.js runs it):
 *     inside the budget with the bank replayed from selling and buying prices; like for like; at most three a club;
 *     never buying a player already owned, nor the same player twice; every move improving the horizon; the squad
 *     worth more after them; no more moves than the free transfers allow — and data/pre.json's transfers are this
 *     search's answer, field for field
 *   Classic wildcard (the heuristic, the kit's 18 per position): fifteen, 2/5/5/3, inside the budget the selling
 *     prices give, at most three a club, nobody ruled out, its cost the sum of its prices, and it beats the squad
 *     it replaces
 *   The solved plan beats the quick greedy search (kit 196, within the kit's one point)
 *   Draft moves: ranked by what they add; each adds a claimable player and drops one of mine; a shortlist never
 *     uses a player twice nor adds and drops the same man
 *   Waivers: only the managers ahead of me in the order are treated as rivals for claims, and their likely claims
 *     are real free players dropping their own; data/pre.json's moves, managers ahead and backups are this search's
 *   The claims sheet (data/pre.json, and rebuilt here): every line adds a claimable player and drops one of mine,
 *     like for like; nobody asked for twice; each backup sits under a first choice for the same drop and is wanted
 *     by no rival; no flagged player lodged and every held-back pair flagged (Part N2 "Flags before claims"); each
 *     gain measured to the Draft horizon (E-126); the stress-test value between today's and the all-land ceiling;
 *     the ordering kept is the one the deterministic stress test values higher, with the four Monte Carlo
 *     orderings reported beside it (Part N2 "Lodging order"); every landing chance a probability; a first choice
 *     and its backup never landing more than once between them; the expected roster between today and the
 *     ceiling; the stress-test roster 2/5/5/3 — and the sheet is buildClaimSheet's answer on the shipped data
 *   On both kinds of block (the fix of 30 Nov 2026, round two; qa/lib_prerun.cjs): the pre-run claims rules on a pre-run
 *     sheet (the shipped one, or buildDraftSheet's on the block rebuilt from the run's log), the B7 horizon rules on the
 *     claims part of a settled sheet, the sign-now rules on a settled sheet that has lines whatever the week holds, an empty
 *     sign-now part as shipped proved empty by an independent search, and the next run's claims measured from the week they
 *     first count to the Draft horizon (on the shipped sheet, or a copy with its signings locked when it has none); and the
 *     settled sheet's rules that need no sign-now line run again on the shipped settled block when it is not the block with
 *     lines (round three), while a mutation the week cannot feed is fed by a planted qualifier (qa/lib_prerun.cjs)
 *   The claim list before the run (E-240, 11 Dec 2026), on the live pre-run block and on a FROZEN copy of the block of
 *     11 Dec 2026 (qa/fixtures/draft/claims_gw15, with its manifest): (a) no unlisted backup, at any place behind the first
 *     choice for its drop, gives a list that raises the gameweek, or is level on it and better to the Draft horizon;
 *     (b) every list the search took was taken by the rule, recomputed here step by step: a gameweek step raises the
 *     gameweek mean, a horizon step is level on it and never lowers it by more than MC_LIST_STEP; (c) two builds give the
 *     same bytes; the labels, the lists-tried counts and the bound on the work are the builder's own. Mutations, on copies
 *     of src/mc_analysis.js built on the frozen block: the append-only builder, the builder with no horizon tie-break, the
 *     tie-break without its gameweek guard; a copy that does not load is a failure, never a bite. Three clauses no real
 *     block's figures decide are held by planted scores (the builder run on the frozen block's real first choices and
 *     backups, with M.claimsMC answering from a planted table): the horizon tie-break inside a gameweek step, the level
 *     guard's peak and first-choices floor, and the drop move; each with its mutant (tie-break removed; the guard cut to the
 *     list in hand alone, or without its peak, or without its floor; the drop move removed)
 *   Trades: data/pre.json's trades are this search's, split both-gain first, and every trade meets the thresholds
 *   Price watch (on the plan's first week, with the bank from PLAN.replay, never the solver's field — §6): the
 *     shortfall is never negative, and a suggested fix is like for like, frees enough and keeps the club cap
 *
 * WHERE THE KIT AND THE REPO DIFFER, ON PURPOSE
 *   The kit (qa.js 226) kept whichever of four orderings had the highest Monte Carlo mean. The repo's rule (Part N2,
 *   "Lodging order") keeps the order that lands the most value under the league's own processing — the
 *   deterministic stress test decides — and reports the Monte Carlo orderings beside it. This suite holds the
 *   repo's rule and prints both numbers.
 *
 * ALREADY PROVED ELSEWHERE, CITED AND NOT PORTED TWICE
 *   golden greedy transfers move for move, the claims sheet against golden and the reference line for line .. qa/parity.cjs B4, B7
 *   every week of the solved plan legal; the plan at least as good as keeping the wildcard; the gap .......... qa/plan_legality.cjs
 *   the Draft solve's roster, adds, drops and the contested version ........................................ qa/plan_legality.cjs
 *   the round-by-round waiver model against the league's own log, 74/74 (kit 207–220) ...................... qa/waiver_log.cjs
 *   the solved plan's legality, chips, free-hit weeks and Draft roster (kit 172–205, bar 196 ported here) ... qa/plan_legality.cjs
 *   the timing verdict describing the plan actually shown (kit 197–198) is the Plan tab's copy ............ qa/components.cjs D2
 *   the walk-forward backtest and the corrections it licenses (kit 233–243) ................................ qa/calibration.cjs
 *   colour contrast in light and dark (kit 252–261) ......................................................... qa/visual.cjs audit_contrast
 *   render, actions and the page (kit 263–298) .... qa/components.cjs, qa/mc_render.cjs, qa/smoke.cjs, qa/buttons.cjs, qa/verify.sh
 *
 * NO FROZEN LIVE VALUES (E-084, E-094)
 *   Every expectation is read from the blocks, the plan, the precompute or the engine; the thresholds are the
 *   kit's and src/mc_analysis.js's exported constants, and the shapes are rules (frozen-ok).
 *
 * MUTATION
 *   The club-cap check on the transfer search's squad is re-run with a fourth player from one club planted in it,
 *   and must go red; its red line is quoted (E-070).
 *
 * PRIVACY
 *   Draft entries appear as team names only.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const ENG = require(path.join(ROOT, "src", "mc_engine.js"));
const AN = require(path.join(ROOT, "src", "mc_analysis.js"));
const LP = require(path.join(__dirname, "lib_prerun.cjs"));

let pass = 0, fail = 0;
const ok = (name, cond, detail, show) => {
  if (cond) { pass++; console.log("PASS " + name + (show && detail ? " — " + detail : "")); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : ""));
  return false;
};
const redLine = (name, cond, detail) => (cond ? null : "RED " + name + (detail ? " — " + detail : ""));
const finish = () => { console.log("SUITE mc_optimisers " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0); };
const readJson = (rel) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")); } catch (e) { return null; } };
const r1 = (x) => Math.round(x * 10) / 10;
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
const who = (p) => (p ? p.n + "|" + p.t : "?");

const SHAPE = { 1: 2, 2: 5, 3: 5, 4: 3 };      // frozen-ok: Part N1/N2, 2/5/5/3
const SQUAD = 15;                              // frozen-ok: Part N1/N2
const WC_PER_POS = 18;                         // frozen-ok: kit qa.js line 136, the wildcard's candidates per position
const PLAN_VS_GREEDY = 1;                      // frozen-ok: kit qa.js line 196, the plan within a point of the greedy search or better
const SHORT_N = 4, SHORT_MIN = 0.5, MOVES_PER_POS = 6;   // frozen-ok: kit qa.js line 143
const AHEAD_TAKES = 3;                         // frozen-ok: pipeline/precompute.cjs, three modelled takes a manager ahead

const MC = readJson("data/mc_data.json"), PLAN = readJson("data/plan.json"), PRE = readJson("data/pre.json");
ok("the baked block, the solved plan and the precomputed results are readable", !!MC && !!PLAN && !!PRE && !!PRE.claims && !!PRE.transfers, [!!MC, !!PLAN, !!PRE].join(","));
if (!MC || !PLAN || !PRE) finish();
const M = ENG.create(MC), H = AN.mcHorizon(M, MC), next = H.next, cEnd = H.cEnd, dEnd = H.dEnd, P = M.P;
const CAP = MC.rules.clubLimit;
const shapeOk = (list) => { const c = { 1: 0, 2: 0, 3: 0, 4: 0 }; list.forEach((p) => { c[p.p]++; }); return list.length === SQUAD && [1, 2, 3, 4].every((k) => c[k] === SHAPE[k]); };
const clubOver = (list) => { const c = {}; list.forEach((p) => { c[p.t] = (c[p.t] || 0) + 1; }); return Object.keys(c).filter((t) => c[t] > CAP).map((t) => t + " " + c[t]); };

/* ---------------------------------------------------------------- Classic transfers */
const cs = M.classicSquad();
{
  const G = AN.greedyTransfers(M, MC), tr = M.classicTransfers(cs, next, cEnd, G.maxMoves), own = new Set(cs.squad.map((p) => p.id));
  let bank = cs.bank; tr.moves.forEach((m) => { bank = r1(bank + m.out.sell - m.inn.pr); });
  ok("the transfer search stays inside the budget: bank £" + f1(tr.bank) + "m, replayed from selling and buying prices", tr.bank >= -1e-9 && Math.abs(bank - tr.bank) < 1e-9, "replayed " + bank);
  ok("every transfer swaps like for like (" + tr.moves.map((m) => who(m.out) + " → " + who(m.inn)).join(", ") + ")", tr.moves.every((m) => m.out.p === m.inn.p), "");
  const N_CLUB = "the squad after the transfers keeps at most " + CAP + " a club";
  ok(N_CLUB, clubOver(tr.squad).length === 0, clubOver(tr.squad).join(", "));
  const ins = tr.moves.map((m) => m.inn.id), outs = tr.moves.map((m) => m.out.id);
  ok("no transfer buys a player already owned, and none buys or sells the same player twice", ins.every((i) => !own.has(i)) && new Set(ins).size === ins.length && new Set(outs).size === outs.length, "");
  ok("every transfer improves the horizon to GW" + cEnd + " (" + tr.moves.map((m) => "+" + f1(m.gain)).join(", ") + ")", tr.moves.every((m) => m.gain > 0), "");
  const base = M.squadValue(cs.squad, next, cEnd, true);
  ok("the squad is worth more after them: " + f1(tr.value) + " against " + f1(base), tr.value >= base - 1e-6, "");
  ok("no more moves than the free transfers allow (" + tr.moves.length + " of at most " + G.maxMoves + " = min(" + cs.ft + " free, cap " + MC.rules.maxFt + "))",
    tr.moves.length <= G.maxMoves && G.maxMoves === Math.min(cs.ft, MC.rules.maxFt), "");
  ok("data/pre.json's Classic transfers are this search's answer, field for field", JSON.stringify(PRE.transfers) === JSON.stringify(G), "");
  ok("the solved plan beats the quick greedy search: " + f1(PLAN.plan.total) + " against " + f1(PRE.transfers.value) + " (the kit's " + PLAN_VS_GREEDY + "-point tolerance)", PLAN.plan.total >= PRE.transfers.value - PLAN_VS_GREEDY, "");
  /* mutation: a fourth player from one club planted in the transfer search's squad */
  const club = tr.squad[0].t, planted = tr.squad.slice(); let k = 0;
  for (let i = 0; i < planted.length && k < CAP; i++) {
    if (planted[i].t === club || planted[i].p === 1) continue;
    const same = MC.players.find((p) => p.t === club && p.p === planted[i].p && planted.indexOf(p) < 0); if (same) { planted[i] = same; k++; }
  }
  const over = clubOver(planted), line = redLine(N_CLUB, over.length === 0, over.join(", "));
  ok("mutation: " + k + " more " + club + " players planted in the squad turn the club-cap check red", k > 0 && line !== null, line ? "red: " + line : "the check stayed green", true);
}

/* ---------------------------------------------------------------- Classic wildcard */
{
  const budget = cs.squad.reduce((s, p) => s + p.sell, 0) + cs.bank, w = M.wildcard(budget, next, cEnd, { perPos: WC_PER_POS });
  ok("the wildcard squad is fifteen, 2/5/5/3", !!w && shapeOk(w.squad), w ? w.squad.length + " players" : "no squad");
  ok("the wildcard fits the budget the selling prices give: £" + (w ? w.cost : "?") + "m of £" + (w ? w.budget : "?") + "m, its cost the sum of its prices",
    !!w && w.cost <= w.budget + 1e-9 && Math.abs(r1(w.squad.reduce((s, p) => s + p.pr, 0)) - w.cost) < 1e-9 && Math.abs(w.budget - r1(budget)) < 1e-9, "");
  ok("the wildcard keeps at most " + CAP + " a club and picks nobody ruled out", !!w && clubOver(w.squad).length === 0 && w.squad.every((p) => p.st !== "u"), w ? clubOver(w.squad).join(",") : "");
  const base = M.squadValue(cs.squad, next, cEnd, true);
  ok("the wildcard beats the squad it replaces: " + (w ? f1(w.value) : "?") + " against " + f1(base) + " to GW" + cEnd, !!w && w.value > base, "");
}

/* ---------------------------------------------------------------- Draft moves and waivers */
const roster = M.draftRoster(), mine = new Set(roster.map((p) => p.id)), poolIds = new Set(M.waiverPool().map((p) => p.id));
{
  const mv = M.draftMoves(roster, next, dEnd, { perPos: MOVES_PER_POS }), dist = M.bestDistinctMoves(mv, SHORT_N, SHORT_MIN);
  ok("Draft claims are ranked by what they add to GW" + dEnd + " (" + mv.length + " moves, best +" + (mv[0] ? f1(mv[0].gain) : "?") + ")", mv.every((m, i) => i === 0 || mv[i - 1].gain >= m.gain - 1e-9), "");
  ok("every Draft move adds a claimable player and drops one of mine", mv.every((m) => poolIds.has(m.add.id) && mine.has(m.drop.id)), "");
  ok("a shortlist never uses the same player twice, nor adds and drops the same man (" + dist.map((m) => who(m.add) + " for " + who(m.drop)).join(", ") + ")",
    new Set(dist.map((m) => m.add.id)).size === dist.length && new Set(dist.map((m) => m.drop.id)).size === dist.length && dist.every((m) => m.add.id !== m.drop.id), "");
  const ct = M.contested(next, dEnd, AHEAD_TAKES), order = M.waiverOrder(), at = order.indexOf(MC.draft.me);
  ok("only the managers ahead of me in the waiver order are treated as rivals for claims (" + (ct.ahead.join(", ") || "none") + ")",
    ct.ahead.length === at && ct.ahead.every((n) => order.indexOf(n) < at) && Object.keys(ct.picks).sort().join("|") === ct.ahead.slice().sort().join("|"), "");
  const badPicks = []; Object.keys(ct.picks).forEach((nm) => ct.picks[nm].forEach((m) => { if (!poolIds.has(m.add) || (MC.draft.rosters[nm] || []).indexOf(m.drop) < 0) badPicks.push(nm + " " + m.add + ">" + m.drop); }));
  ok("their likely claims are real free players, dropping their own", badPicks.length === 0, badPicks.join("; "));
  const pk = (a) => a.map((m) => ({ add: m.add.id, drop: m.drop.id, how: m.how || M.howToGet(m.add), gain: m.gain, gainNext: m.gainNext }));
  const taken = new Set([].concat.apply([], Object.values(ct.picks).map((v) => v.map((m) => m.add))));
  const top = pk(M.bestDistinctMoves(M.draftMoves(roster, next, dEnd), PRE.draftMoves.top.length, SHORT_MIN));
  const backups = taken.size ? pk(M.bestDistinctMoves(M.draftMoves(roster, next, dEnd, { pool: M.waiverPool().filter((p) => !taken.has(p.id)) }), PRE.draftMoves.top.length, SHORT_MIN)) : [];
  ok("data/pre.json's Draft moves, the managers ahead and the backups are this search's (" + top.length + " moves, " + backups.length + " backups)",
    JSON.stringify(PRE.draftMoves.top) === JSON.stringify(top) && JSON.stringify(PRE.draftMoves.ahead) === JSON.stringify(ct.ahead) &&
    JSON.stringify(PRE.draftMoves.contested) === JSON.stringify(ct.picks) && JSON.stringify(PRE.draftMoves.backups) === JSON.stringify(backups) && PRE.draftMoves.horizonEnd === dEnd, "");
}

/* ---------------------------------------------------------------- a claim list's two measures, rebuilt here
   The rivals' draws as M.claimsMC draws them (seeded mulberry; each rival as active as the league's log shows, lodging about as
   many claims as they usually do, picked from their eight best moves to the horizon), rebuilt in this suite and never taken
   from the builder, and a list's two measures over them: the next gameweek's best eleven and the Draft value to the horizon,
   with how often each line lands. The E-225 and E-240 rules read lists through this. */
const listMeasures = (Mx, MCx, g, hzE, runs, seed) => {
  const Px = Mx.P, ids0 = Mx.draftRoster().map((p) => p.id), order = Mx.waiverOrder();
  const cW = new Map(), cH = new Map(), key = (ids) => ids.slice().sort((a, b) => a - b).join(",");
  const wkI = (ids) => { const k = key(ids); if (!cW.has(k)) { const x = Mx.bestXI(ids.map((i) => Px[i]), g); cW.set(k, x ? x.tot : 0); } return cW.get(k); };
  const hzI = (ids) => { const k = key(ids); if (!cH.has(k)) cH.set(k, Mx.squadValue(ids.map((i) => Px[i]), g, hzE, false)); return cH.get(k); };
  const draws = []; { const rnd = Mx.maths.mulberry(seed), act = MCx.draft.activity || {}, top = Mx.rivalClaimLists(g, hzE, 8), tau = 6;
    for (let r = 0; r < runs; r++) { const lists = {};
      Object.keys(top).forEach((nm) => { const a = act[nm] || { runs: 0, active: 0, claims: 0 }, pAct = (a.active + 1) / (a.runs + 2), mean = a.active ? a.claims / a.active : 2;
        if (rnd() >= pAct) { lists[nm] = []; return; }
        let n = 1; const lam = Math.max(0, mean - 1); if (lam > 0) { const Lx = Math.exp(-lam); let pr = 1, k = 0; do { k++; pr *= rnd(); } while (pr > Lx && k < 20); n += k - 1; } n = Math.min(n, top[nm].length);
        const pool = top[nm].slice(), pick = []; while (pick.length < n && pool.length) { const w = pool.map((c) => Math.exp(c.gain / tau)), tot = w.reduce((x, y) => x + y, 0); let u = rnd() * tot, j = 0; while (j < w.length - 1 && u > w[j]) { u -= w[j]; j++; } pick.push(pool.splice(j, 1)[0]); }
        lists[nm] = pick.map((c) => ({ add: c.add, drop: c.drop })); });
      draws.push(lists); } }
  const seen = new Map();
  const evalL = (LL) => { const sig = LL.map((c) => c.add + ":" + c.drop).join("|"); if (seen.has(sig)) return seen.get(sig);
    let sw = 0, sh = 0; const land = {}; LL.forEach((c) => { land[c.add] = 0; });
    draws.forEach((lists) => { const sim = Mx.waiverSim(LL.map((c) => ({ add: c.add, drop: c.drop })), lists, order), after = ids0.slice();
      sim.mine.filter((x) => x.ok).forEach((x) => { const k = after.indexOf(x.drop); if (k >= 0) after[k] = x.add; land[x.add]++; }); sw += wkI(after); sh += hzI(after); });
    Object.keys(land).forEach((k) => { land[k] /= runs; });
    const out = { mean: sw / runs, hz: sh / runs, land: land }; seen.set(sig, out); return out; };
  return { evalL: evalL, wkI: wkI, hzI: hzI, ids0: ids0 };
};
/* E-240 (11 Dec 2026). The claim list the builder lodged on 11 Dec was Mukiele, Tonali, Ajayi; N.Williams directly behind
   Mukiele gave a list level on GW15 and better to GW20 on the sheet's own runs, and the builder could not find it: it only
   appended a backup at the end, and between two lists level on the gameweek it had no horizon tie-break. The rules below are
   the builder's rule (src/mc_analysis.js weekFirstClaims), recomputed here from listMeasures, on any pre-run sheet S:
     fixCands   the backups the rule allows: fit pool players off the roster, like for like, for a first choice's drop or any
                outfield player of mine, each raising GW g as one swap on today's roster by more than MC_WEEK_UP;
     fixPlaces  where one may go: every place behind the first choice for its drop, the end included; every place when no
                first choice uses its drop;
     fixBeaten  (a) the lists that beat S's: an unlisted backup at one of its places that raises the gameweek mean by more than
                MC_LIST_STEP, or leaves it level (not more than MC_LIST_STEP under the list's, under the highest gameweek mean
                of any list on its path, or under the first choices alone) and raises the horizon mean by more than
                MC_LIST_HZ_STEP. `direct` are those directly behind the first choice they back;
     fixPath    (b) what is wrong with the path the search took: every step one legal move from the last (one backup put in at
                one of its places, two adjacent lines swapped, or one backup taken out); a "gameweek" step raises the gameweek
                mean by more than MC_LIST_STEP; a "horizon" step is level on the gameweek (within MC_LIST_STEP of the list
                before it, never more than MC_LIST_STEP under the highest so far, never under the first choices alone) and
                raises the horizon mean by more than MC_LIST_HZ_STEP; the means written on each step are the recomputed ones;
                the path starts at the first choices and ends at the list lodged. */
const fixCands = (Mx, S, g, LM) => { const Px = Mx.P, ids0 = LM.ids0, w0 = LM.wkI(ids0), drops = [];
  S.sheet.filter((l) => l.kind === "first").forEach((l) => { if (drops.indexOf(l.drop) < 0) drops.push(l.drop); });
  Mx.draftRoster().forEach((x) => { if (x.p !== 1 && drops.indexOf(x.id) < 0) drops.push(x.id); });
  const out = []; drops.forEach((d) => Mx.waiverPool().forEach((a) => { if (!a || a.st !== "a" || a.p !== Px[d].p || ids0.indexOf(a.id) >= 0) return;
    if (LM.wkI(ids0.map((i) => i === d ? a.id : i)) - w0 > AN.MC_WEEK_UP) out.push({ add: a.id, drop: d, kind: "backup" }); }));
  return out; };
const fixPlaces = (LL, c) => { const fi = LL.findIndex((x) => x.kind === "first" && x.drop === c.drop), out = []; for (let k = fi + 1; k <= LL.length; k++) out.push(k); return { first: fi, at: out }; };
const fixKinds = (S) => { const kind = {}; S.sheet.forEach((l) => { kind[l.add + ":" + l.drop] = l.kind; }); return kind; };
const fixBeaten = (Mx, S, g, LM) => { const Px = Mx.P, L = S.sheet, base = LM.evalL(L), used = new Set(L.map((c) => c.add));
  const pathW = (S.path || []).map((st) => LM.evalL(st.list).mean), peak = Math.max.apply(null, [base.mean].concat(pathW)), floor = pathW.length ? pathW[0] : base.mean;
  const lo = Math.max(base.mean - AN.MC_LIST_STEP, peak - AN.MC_LIST_STEP, floor), bad = []; let n = 0, direct = 0;
  if (L.length < AN.MC_LIST_MAX) fixCands(Mx, S, g, LM).filter((c) => !used.has(c.add)).forEach((c) => { const pl = fixPlaces(L, c);
    pl.at.forEach((k) => { const t = L.slice(); t.splice(k, 0, c); const m = LM.evalL(t), isDirect = pl.first >= 0 && k === pl.first + 1; n++; if (isDirect) direct++;
      const up = m.mean - base.mean > AN.MC_LIST_STEP, tie = !up && m.mean >= lo && m.hz - base.hz > AN.MC_LIST_HZ_STEP;
      if (up || tie) bad.push({ direct: isDirect, text: who(Px[c.add]) + " for " + who(Px[c.drop]) + " at place " + (k + 1) + (isDirect ? ", directly behind " + who(Px[L[pl.first].add]) : "") + ": GW" + g + " " + m.mean.toFixed(4) + " against " + base.mean.toFixed(4) + ", to the horizon " + m.hz.toFixed(3) + " against " + base.hz.toFixed(3) }); }); });
  return { bad: bad, n: n, direct: direct, base: base }; };
const fixPath = (Mx, S, g, LM) => { const bad = [], PA = Array.isArray(S.path) ? S.path : [], sig = (l) => l.map((c) => c.add + ":" + c.drop).join("|");
  const kind = fixKinds(S), firsts = S.sheet.filter((l) => l.kind === "first"), cands = fixCands(Mx, S, g, LM);
  const isFirst = (c) => firsts.some((f) => f.add === c.add && f.drop === c.drop), isCand = (c) => cands.some((x) => x.add === c.add && x.drop === c.drop);
  if (!PA.length || PA[0].by !== "start") { bad.push("the path does not start at the first choices"); return bad; }
  if (PA[0].list.length !== firsts.length || !PA[0].list.every(isFirst)) bad.push("the path's first list is not the first choices alone");
  if (sig(PA[PA.length - 1].list) !== sig(S.sheet)) bad.push("the path's last list is not the list lodged");
  if (PA.length - 1 > AN.MC_LIST_PASSES) bad.push("more steps than passes allowed");
  const floor = LM.evalL(PA[0].list).mean; let peak = floor;
  PA.forEach((st, i) => { const m = LM.evalL(st.list);
    if (!(Math.abs(m.mean - st.week) < 1e-6 && Math.abs(m.hz - st.horizon) < 1e-6)) bad.push("step " + i + ": its means (" + st.week + ", " + st.horizon + ") are not the recomputed ones (" + m.mean + ", " + m.hz + ")");
    if (i === 0) return;
    const A = PA[i - 1].list, B = st.list, a = LM.evalL(A), tagged = (l) => l.map((c) => Object.assign({ kind: isFirst(c) ? "first" : "backup" }, c));
    // one legal move from the list before
    let legal = false;
    if (B.length === A.length + 1) { for (let k = 0; k < B.length && !legal; k++) { const c = B[k], rest = B.slice(0, k).concat(B.slice(k + 1));
        if (sig(rest) === sig(A) && !isFirst(c) && isCand(c) && fixPlaces(tagged(A), c).at.indexOf(k) >= 0) legal = true; } }
    else if (B.length === A.length) { for (let k = 0; k + 1 < A.length && !legal; k++) { const t = A.slice(), x = t[k]; t[k] = t[k + 1]; t[k + 1] = x; if (sig(t) === sig(B)) legal = true; } }
    else if (B.length === A.length - 1) { for (let k = 0; k < A.length && !legal; k++) { if (!isFirst(A[k]) && sig(A.slice(0, k).concat(A.slice(k + 1))) === sig(B)) legal = true; } }
    if (!legal) bad.push("step " + i + " is not one backup put in at a place it may go, one adjacent swap or one backup taken out");
    if (st.by === "gameweek") { if (!(m.mean - a.mean > AN.MC_LIST_STEP)) bad.push("step " + i + " is called a gameweek step and raises GW" + g + " by " + (m.mean - a.mean).toFixed(4)); }
    else if (st.by === "horizon") {
      if (m.mean < a.mean - AN.MC_LIST_STEP - 1e-9) bad.push("step " + i + " is a horizon step that lowers GW" + g + " by " + (a.mean - m.mean).toFixed(4) + ", more than " + AN.MC_LIST_STEP);
      else if (m.mean > a.mean + AN.MC_LIST_STEP + 1e-9) bad.push("step " + i + " is called a horizon step and raises GW" + g + " by more than " + AN.MC_LIST_STEP);
      if (m.mean < peak - AN.MC_LIST_STEP - 1e-9) bad.push("step " + i + " is a horizon step more than " + AN.MC_LIST_STEP + " under the highest GW" + g + " mean so far");
      if (m.mean < floor - 1e-9) bad.push("step " + i + " is a horizon step under the first choices alone");
      if (!(m.hz - a.hz > AN.MC_LIST_HZ_STEP)) bad.push("step " + i + " is a horizon step that raises the horizon by " + (m.hz - a.hz).toFixed(4) + ", not more than " + AN.MC_LIST_HZ_STEP);
    } else bad.push("step " + i + " is decided by " + st.by);
    peak = Math.max(peak, m.mean); });
  return bad; };
/* the labels every line keeps (first choice, backup for whom, costs later), each line's two figures and its land rate recounted,
   the fit and like-for-like rules, and the first choices being weekFirstSwaps' lines */
const fixLabels = (Mx, S, g, hzE, LM) => { const Px = Mx.P, L = S.sheet, bad = [], F = L.filter((l) => l.kind === "first"), mine = new Set(LM.ids0), poolIds = new Set(Mx.waiverPool().map((x) => x.id));
  const wfx = AN.weekFirstSwaps(Mx, Mx.draftRoster(), Mx.waiverPool().filter((x) => !!x && x.st === "a"), g, hzE);
  if (!(F.length === wfx.lines.length && wfx.lines.every((w) => F.some((f) => f.add === w.add && f.drop === w.drop)))) bad.push("the first choices are not weekFirstSwaps' lines");
  const E0 = LM.evalL(L), sq = (ids) => ids.map((i) => Px[i]); let rf = LM.ids0.slice();
  L.forEach((l) => { const nm = who(Px[l.add]);
    if (l.kind !== "first" && l.kind !== "backup") bad.push(nm + " is neither a first choice nor a backup");
    if (!(poolIds.has(l.add) && mine.has(l.drop) && Px[l.add].p === Px[l.drop].p)) bad.push(nm + " is not like for like from the pool for one of mine");
    if (Px[l.add].st !== "a") bad.push(nm + " is flagged");
    if (l.kind === "backup") { const f = F.find((x) => x.drop === l.drop); if ((f ? f.add : null) !== l.of) bad.push(nm + " does not name the first choice for its drop"); }
    const base = l.kind === "first" ? rf : LM.ids0, t = base.map((i) => i === l.drop ? l.add : i), gH = Mx.squadValue(sq(t), g, hzE, false) - Mx.squadValue(sq(base), g, hzE, false), gW = LM.wkI(t) - LM.wkI(base);
    if (Math.abs(l.gain - gH) > 1e-9 || Math.abs(l.gainWeek - gW) > 1e-9) bad.push(nm + "'s figures are not the swap's");
    if (l.costsLater !== (l.gain < 0)) bad.push(nm + "'s costs-later mark is not its horizon figure's sign");
    if (gW < -AN.MC_WEEK_TIE || (l.kind === "backup" && !(gW > AN.MC_WEEK_UP))) bad.push(nm + " lowers the week or is a backup that does not raise it");
    if (Math.abs(E0.land[l.add] - l.land) > 1e-9) bad.push(nm + "'s land rate is not the recount");
    if (l.kind === "first") rf = t; });
  if (new Set(L.map((l) => l.add)).size !== L.length) bad.push("a player is asked for twice");
  return bad; };
/* the builder run with M.claimsMC counted: how many lists it scored on each measure, and whether any was scored twice */
const fixCount = (An, MCx, pairs, opt) => { const Mx = ENG.create(MCx), orig = Mx.claimsMC, wk = [], hz = [];
  Mx.claimsMC = function (o, q) { (q && typeof q.value === "function" ? wk : hz).push.apply(q && typeof q.value === "function" ? wk : hz, o.map((x) => x.list.map((c) => c.add + ":" + c.drop).join("|"))); return orig(o, q); };
  const S = An.buildDraftSheet(Mx, MCx, pairs, opt || { mc: true, fitOnly: true });
  return { S: S, week: wk.length, horizon: hz.length, twice: wk.length - new Set(wk).size + hz.length - new Set(hz).size }; };
/* a copy of src/mc_analysis.js with one replacement, loaded as a module: null when an anchor is not there exactly once or the
   copy does not load, which the caller reports as a failure and never as a bite (E-231's note on mutants that never loaded) */
const AN_PATH = path.join(ROOT, "src", "mc_analysis.js");
const mutantAN = (label, from, to) => { let f = null;
  try { const src = fs.readFileSync(AN_PATH, "utf8"); if (src.split(from).length !== 2) return null;
    f = path.join(require("os").tmpdir(), "mc_analysis_" + label + "_" + process.pid + ".js"); fs.writeFileSync(f, src.split(from).join(to));
    delete require.cache[f]; const m = require(f); return typeof m.buildDraftSheet === "function" ? m : null;
  } catch (e) { return null; } finally { try { if (f) fs.unlinkSync(f); } catch (e2) { /* nothing to remove */ } } };
const FIX_MUT = {
  appendOnly: ["for (let k = cur.length; k > fi; k--) {", "for (let k = cur.length; k >= cur.length; k--) {"],
  noTieBreak: ['if (hzR(hb.list).mean - h0 > MC_LIST_HZ_STEP) { pick = hb; by = "horizon"; }', 'if (false) { pick = hb; by = "horizon"; }'],
  noGuard: ["return n.w.mean >= lo && !(n.added != null", "return !(n.added != null"],
  overCount: ["tried += needW.length;", "tried += lists.length;"],
  // three clauses no figure of a real block decided (the review of 11 Dec 2026); each is held by a planted case below
  noStepTieBreak: ["if (hzR(hb.list).mean - hzR(top.list).mean > MC_LIST_HZ_STEP) pick = hb;", "if (false) pick = hb;"],
  guardInHand: ["const lo = Math.max(curW - MC_LIST_STEP, peakW - MC_LIST_STEP, floorW);", "const lo = curW - MC_LIST_STEP;"],
  noPeak: ["const lo = Math.max(curW - MC_LIST_STEP, peakW - MC_LIST_STEP, floorW);", "const lo = Math.max(curW - MC_LIST_STEP, floorW);"],
  noFloor: ["const lo = Math.max(curW - MC_LIST_STEP, peakW - MC_LIST_STEP, floorW);", "const lo = Math.max(curW - MC_LIST_STEP, peakW - MC_LIST_STEP);"],
  noDrop: ['cur.forEach(function (c, i) { if (c.kind === "backup") nb.push({ list: cur.slice(0, i).concat(cur.slice(i + 1)), added: null }); });', "/* the drop move removed */"]
};

/* ---------------------------------------------------------------- the claims sheet
   The fix of 30 Nov 2026, round two (after qa/components.cjs, 456477b). On a block baked after the week's waiver run
   PRE.claims carries the two-part sheet: its rule ("week-first") is the sign-now part's, and its `sheet` is the B7 horizon
   sheet buildClaimSheet writes on the settled rosters, with no GW figure on a line and orderings valued to the horizon. The
   E-225 rules, keyed on C.rule, read that horizon sheet as the pre-run week-first sheet and went red on Cunha (no gainWeek)
   and on the orderings (no weekExpected). Restated, never loosened (E-193), by the phase the sheet belongs to:
     - the pre-run rules (E-225, E-126 on the roster's swap, the backups, the list kept) run on a pre-run sheet: the shipped
       one when the block is pre-run, else the one buildDraftSheet writes on the pre-run block rebuilt from the run's log
       (qa/lib_prerun.cjs, the builder's own call, as pipeline/precompute.cjs makes it); a pre-run sheet must be week-first;
     - the settled sheet's claims part runs the B7 horizon rules (E-126 player for player, the ordering the league's own
       processing values higher), each with a mutation, and is buildClaimSheet's horizon sheet field for field;
     - data/pre.json's claims are buildDraftSheet's answer on the shipped data, whatever the phase. */
/* E-255 (18 Dec 2026; E-242's rule, E-193). The swap mutation at the foot of the claims rules took its two lines from the day's
   sheet. After the GW16 waiver run the settled sheet held one sign-now line and nothing else, so the mutation stood on "no
   part with two lines" and went red on a correct sheet. Restated, nothing loosened: the lines swapped are the sheet's own
   where a part has two or more (as before); where none has, a second line is planted in the same part of the builder's
   answer AND of the sheet (the part's own line with add and drop exchanged; two planted lines where the part is empty), the
   two must still be equal with the plant in, the two lines must differ, and only then is the sheet's copy swapped. `eq` is
   sameJson, the one comparison the field-for-field check above it is made with (the independent read of 18 Dec: a mutation
   run on another comparison than the check's own would leave a blind check unseen); the planted shapes after the calls
   show the premise on every part and that a comparison blind to line order, or a sheet that already differs from the
   builder's, is caught on each. */
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sheetParts = (X) => [["sign now", X.phase === "free" ? X.now : null], ["the next run's claims", X.phase === "free" && X.next ? X.next.claims : null], ["the claims sheet", X.sheet]];
const swapProof = (R, Cx, ids, eq) => {
  const r = JSON.parse(JSON.stringify(R)), c = JSON.parse(JSON.stringify(Cx)), pr = sheetParts(r), pc = sheetParts(c), isL = (q) => Array.isArray(q[1]);
  let k = pc.findIndex((q) => isL(q) && q[1].length >= 2), how = "the sheet's own";
  if (k < 0) {
    k = pc.findIndex((q) => isL(q) && q[1].length === 1); if (k < 0) k = pc.findIndex(isL);
    if (k < 0 || !isL(pr[k]) || pr[k][1].length !== pc[k][1].length) return { part: "no part", how: "none", lines: 0, before: false, distinct: false, after: false };
    const plantIn = (L) => { if (L.length) L.push(Object.assign({}, L[0], { add: L[0].drop, drop: L[0].add })); else L.push({ add: ids[0], drop: ids[1] }, { add: ids[1], drop: ids[0] }); };
    plantIn(pr[k][1]); plantIn(pc[k][1]); how = "planted";
  }
  const before = eq(r, c), L = pc[k][1], t = L[0]; L[0] = L[1]; L[1] = t;
  return { part: pc[k][0], how: how, lines: L.length, before: before, distinct: !sameJson(L[0], L[1]), after: !eq(r, c) };
};
const claimsRules = (BLK, sfx) => {
  const prs = BLK.pairs || PLAN.draft.pairs, byHand = !!BLK.C.record;   // E-263: a list decided by hand is held to its figures, not to the builder's order
  const MCx = BLK.MC, Mx = BLK.M, C = BLK.C, Px = Mx.P, Hx = AN.mcHorizon(Mx, MCx), next = Hx.next, dEnd = Hx.dEnd;
  const roster = Mx.draftRoster(), mine = new Set(roster.map((p) => p.id)), poolIds = new Set(Mx.waiverPool().map((p) => p.id));
  const M = Mx, P = Px, ok = (n, c, d, sh) => okBase(n + sfx, c, d, sh);
  const S = C.sheet, firsts = S.filter((e) => e.kind === "first"), backs = S.filter((e) => e.kind === "backup");
  /* Restated 11 Dec 2026 (E-242, E-193). The check demanded at least one line. After a waiver run whose first choices landed, the
     Draft solve names no pair and the settled sheet is rightly empty ("nothing to sign"), so it went red on a correct sheet. The
     rule has two halves and one of them is asserted in every state: a sheet with lines is like for like, claimable players for
     mine; a sheet with none stands only after the run, and only when every pair the solve names is held back by name (none, when
     the solve names none). The line test and the empty-sheet test are each shown to bite on planted cases, whatever the sheet holds. */
  const lineOk = (e) => poolIds.has(e.add) && mine.has(e.drop) && !!P[e.add] && !!P[e.drop] && P[e.add].p === P[e.drop].p;
  const emptyOkOf = (phase, pairs, held) => phase === "free" && (pairs || []).every((q) => (held || []).some((h) => h.add === q.add));
  ok("every claim on the sheet adds a claimable player and drops one of mine, like for like (" + S.length + " lines: " + firsts.length + " first choices, " + backs.length + " backups)" +
    (S.length ? "" : "; an empty sheet stands only after the run, with every solved pair held back by name (" + (prs || []).length + " solved)"),
    S.length > 0 ? S.every(lineOk) : emptyOkOf(C.phase, prs, C.held), "");
  { const pool = Mx.waiverPool(), m0 = roster[0], same = pool.find((p) => p.p === m0.p), cross = pool.find((p) => p.p !== m0.p), same2 = pool.find((p) => p.p === m0.p && same && p.id !== same.id) || same;
    ok("mutation: the line test passes a claimable player for one of mine in his position, and catches a cross-position line, a drop that is not mine and an add that is not claimable",
      !!same && !!cross && lineOk({ add: same.id, drop: m0.id }) && !lineOk({ add: cross.id, drop: m0.id }) && !lineOk({ add: same.id, drop: same2.id }) && !lineOk({ add: m0.id, drop: m0.id }), "");
    ok("mutation: an empty sheet is refused before the run, and after it while a solved pair is not held back; it stands with no solved pair or with each one held back",
      !emptyOkOf("claims", [], []) && !emptyOkOf("free", [{ add: 1, drop: 2 }], []) && !emptyOkOf("free", [{ add: 1, drop: 2 }], [{ add: 3 }]) && emptyOkOf("free", [], []) && emptyOkOf("free", [{ add: 1, drop: 2 }], [{ add: 1 }]), ""); }
  ok("nobody is asked for twice on the sheet", new Set(S.map((e) => e.add)).size === S.length, "");
  const wanted = new Set([].concat.apply([], Object.values(C.rivals)));
  const WF = C.phase !== "free";
  if (WF) ok("a pre-run claims sheet is the week-first sheet (rule " + C.rule + ", " + S.length + " lines, every line with its GW" + next + " figure)",
    C.rule === "week-first" && S.length > 0 && S.every((e) => typeof e.gainWeek === "number" && isFinite(e.gainWeek)), "");
  else {
    // after the run the claims part is buildClaimSheet's B7 horizon sheet on the settled rosters, field for field
    const strip = (X) => { const Y = JSON.parse(JSON.stringify(X)); ["phase", "now", "next", "heldBack", "valueAfter", "rule", "checked", "weekOnly", "nextChecked", "signRecord"].forEach((k) => { delete Y[k]; }); return JSON.stringify(Y); };
    const B7 = AN.buildClaimSheet(Mx, MCx, prs, { mc: true, fitOnly: true });
    ok("after the run the claims part of the sheet is buildClaimSheet's horizon sheet (B7) on the settled rosters, field for field", strip(C) === JSON.stringify(B7) && B7.rule === undefined, "");
  }
  /* E-225 restated (E-193): a week-first sheet adds a backup because it raises the expected next-gameweek points, wanted by a
     rival or not; its `of` names the first choice for the same drop, or is null when no first choice has that drop. The
     horizon sheet (B7) keeps its own rule. */
  const backOk = (bb) => bb.every((b) => b.of == null ? !firsts.some((f) => f.drop === b.drop) : firsts.some((f) => f.add === b.of && f.drop === b.drop));
  if (WF) {
    ok("E-225 each backup names the first choice for the same drop, or none when no first choice has that drop (" + backs.map((b) => who(P[b.add]) + " of " + (b.of == null ? "none" : who(P[b.of]))).join(", ") + ")",
      backOk(backs), "");
    if (backs.length) {
      const other = firsts.find((f) => f.drop !== backs[0].drop);
      const mb = [Object.assign({}, backs[0], { of: other ? other.add : -1 })].concat(backs.slice(1));
      ok("mutation: a backup naming the first choice for another drop is caught", !backOk(mb), "");
    }
  } else
  ok("each backup sits under a first choice for the same drop, and is never a name a rival is modelled to want",
    backs.every((b) => firsts.some((f) => f.add === b.of && f.drop === b.drop) && !wanted.has(b.add)), backs.map((b) => b.add + " of " + b.of).join(", "));
  ok("no flagged player is lodged, and every held-back pair is flagged (" + (C.held || []).map((h) => who(P[h.add]) + " " + h.status + (h.chance != null ? " " + h.chance + "%" : "")).join(", ") + ")",
    S.every((e) => P[e.add].st === "a") && (C.held || []).every((h) => P[h.add] && P[h.add].st !== "a"), "");
  /* E-225 restated (E-193): on a week-first sheet a line's gain is the swap on the roster (to the horizon) and its gainWeek the
     same swap on GW next's best eleven: a first choice on the roster the earlier first choices leave, a backup on today's.
     Both still run GW next to the Draft horizon (E-126), never five gameweeks. */
  const wfOff = (L) => { const ids0 = roster.map((p) => p.id), sq = (ids) => ids.map((i) => P[i]); let rf = ids0.slice(); const bad = [];
    L.forEach((e) => { const base = e.kind === "first" ? rf : ids0, t = base.map((i) => i === e.drop ? e.add : i);
      const g = M.squadValue(sq(t), next, dEnd, false) - M.squadValue(sq(base), next, dEnd, false), w = (M.bestXI(sq(t), next) || { tot: 0 }).tot - (M.bestXI(sq(base), next) || { tot: 0 }).tot;
      if (Math.abs(e.gain - g) > 1e-9 || Math.abs(e.gainWeek - w) > 1e-9) bad.push(who(P[e.add])); if (e.kind === "first") rf = t; }); return bad; };
  const ppOff = (L) => L.filter((e) => Math.abs(e.gain - (M.epRange(P[e.add], next, dEnd) - M.epRange(P[e.drop], next, dEnd))) > 1e-9).map((e) => who(P[e.add]));
  const off = WF ? wfOff(S) : ppOff(S);
  ok("every gain on the sheet is measured to the Draft horizon, GW" + next + " to GW" + dEnd + " (E-126)" + (WF ? ", as the swap on the roster, with the GW" + next + " figure beside it (E-225)" : ", player for player (B7)"), off.length === 0, off.join(","));
  if (WF && S.length) {
    /* mutation: a line's gain as the player-for-player difference (the horizon sheet's measure), planted on the first line whose
       two measures differ; only when they agree on every line is the first line put off by a point (E-257: on the pre-run block
       rebuilt from 19 Dec's feeds the first line was 2.99 both ways and the next four differed). The line says which it used. */
    const ppOf = (e) => M.epRange(P[e.add], next, dEnd) - M.epRange(P[e.drop], next, dEnd);
    const k = S.findIndex((e) => Math.abs(ppOf(e) - e.gain) > 1e-6), j0 = k < 0 ? 0 : k, pp = k < 0 ? S[0].gain + 1 : ppOf(S[k]);
    ok("mutation: a line's gain as the player-for-player difference (the horizon sheet's measure), on the first line where the two differ, or off by a point when they agree on every line, is caught",
      wfOff(S.map((e, j) => (j === j0 ? Object.assign({}, e, { gain: pp }) : e))).length > 0,
      (k < 0 ? "the two measures agree on all " + S.length + " lines, so the first is off by a point: " : "line " + (k + 1) + " of " + S.length + ", the horizon measure ") + f2(pp) + " against " + f2(S[j0].gain), true);
  }
  if (!WF && S.length) {
    // mutation: the first line's gain as the swap on the roster (the week-first sheet's measure), or off by a point when the two agree
    const sq = (ids) => ids.map((i) => P[i]), ids0 = roster.map((p) => p.id), sw = M.squadValue(sq(ids0.map((i) => i === S[0].drop ? S[0].add : i)), next, dEnd, false) - M.squadValue(roster, next, dEnd, false);
    const g2 = Math.abs(sw - S[0].gain) > 1e-6 ? sw : S[0].gain + 1;
    ok("mutation: the first line's gain measured another way (" + f2(g2) + " for " + f2(S[0].gain) + ") is caught", ppOff([Object.assign({}, S[0], { gain: g2 })].concat(S.slice(1))).length > 0,
      g2 === sw ? "the swap on the roster" : "the two measures agree on the first line, so off by a point", true);
  }
  /* E-231 restated (E-193; the manager's rule of 30 Nov 2026, "GW13 points above all", and of 4 Dec, "the maximum possible
     points in GW14"). A week-first list is chosen for the coming gameweek and may give points up later (its "costs later"
     lines), so its values to the horizon are not ordered: on 4 Dec every first choice landing was worth 313.6 to GW20 against
     315.0 for the roster as it stood, and this check, written for the horizon sheet, went red on a list that did what it was
     asked. What a week-first list must order is the week it is chosen on: today's eleven is the floor, every first choice
     landing the ceiling, and the stress test, the expected figure and its 10th to 90th percentile lie between. The horizon
     figures are still reported beside it and must be what they say: the roster's value today and with every first choice in.
     The horizon sheet (B7) keeps the horizon ordering it was written for.
     E-263 (22 Dec 2026, the independent read): a list decided by hand may give the week up as well (a starter sold for cover), so the
     floor and the ceiling are asked of the builder's own list alone. Its figures are held to their source instead, and so are the
     builder's: the expected week and its range are run again here over the sheet's own runs and seed, and the stress test is
     run again on the lines of the sheet and on its first choices alone.
     E-264 (the same day): every first choice landing is the week's ceiling only while every backup drops a player that a
     first choice drops. A backup that drops another player can land beside them all: on the builder's own list for GW17, Mainoo for
     Mbeumo made 44.4330 against 44.4293, and this rule went red on a sound list. So the ceiling is no longer read off the sheet: it
     is worked out here, the best week over every roster the lines could leave, read in lodging order, each claimed player still there or gone
     to a rival. It is an upper bound: any line may be lost in it, whatever the waiver place. It no longer sees a wrong first choice with a
     better backup under it, which the old ceiling did now and then (the read of this change), so the first choices are worked out here too. */
  const idsNow = roster.map((p) => p.id), idsAll = firsts.reduce((a, f) => a.map((i) => i === f.drop ? f.add : i), idsNow.slice());
  const sqv = (ids) => M.squadValue(ids.map((i) => P[i]), next, dEnd, false), wkv = (ids) => (M.bestXI(ids.map((i) => P[i]), next) || { tot: 0 }).tot;
  const weekOuts = (L) => { const out = [], walk = (i, ids, gone) => { for (; i < L.length; i++) { const k = ids.indexOf(L[i].drop); if (k < 0 || gone.indexOf(L[i].add) >= 0 || ids.indexOf(L[i].add) >= 0) continue;
    walk(i + 1, ids.map((x, j) => (j === k ? L[i].add : x)), gone); gone = gone.concat([L[i].add]); } out.push(wkv(ids)); }; walk(0, idsNow, []); return out; };
  const outs = WF && !byHand ? weekOuts(S) : [], top = outs.length ? outs.reduce((m, v) => Math.max(m, v), -Infinity) : NaN;   // not asked of a list by hand, which may be as long as he likes
  /* E-264: the first choices by the manager's rule of 30 Nov 2026 (E-219), worked out here and not with the builder's own weekFirstSwaps: on the roster the choices
     above leave, the swap of one of today's players for a fit unowned one that raises the week most, swaps within 0.005 of it settled by the points to the horizon; when
     none raises the week by more than 0.01, one that leaves it level and is worth a quarter of a point or more to the horizon. Nobody comes in or goes out twice. */
  const ruleFirsts = () => { const fit = Mx.waiverPool().filter((p) => p.st === "a" && !mine.has(p.id)), out = [], used = new Set(), gone = new Set(); let ids = idsNow.slice();
    for (;;) { const w0 = wkv(ids), h0 = sqv(ids), L = []; ids.forEach((d) => { if (mine.has(d) && !gone.has(d)) fit.forEach((a) => { if (a.p !== P[d].p || used.has(a.id)) return; const t = ids.map((x) => (x === d ? a.id : x)); L.push({ add: a.id, drop: d, t, dw: wkv(t) - w0 }); }); });
      const hi = L.reduce((m, x) => Math.max(m, x.dw), -Infinity), up = hi > 0.01, C1 = L.filter((x) => (up ? x.dw >= hi - 0.005 : Math.abs(x.dw) <= 0.005)); C1.forEach((x) => { x.dh = sqv(x.t) - h0; });
      const b = C1.filter((x) => up || x.dh >= 0.25).reduce((m, x) => (!m || x.dh > m.dh ? x : m), null); if (!b) return out; out.push({ add: b.add, drop: b.drop }); ids = b.t; used.add(b.add); gone.add(b.drop); } };
  const wkOrder = (X) => [X.weekNow, X.weekStress, X.weekIfAll, X.weekExpected, X.weekP10, X.weekP90, top].every((v) => typeof v === "number" && isFinite(v))
    && X.weekNow <= X.weekStress + 1e-6 && X.weekStress <= top + 1e-6 && X.weekNow <= X.weekExpected + 1e-6 && X.weekExpected <= top + 1e-6
    && X.weekNow <= X.weekP10 + 1e-6 && X.weekP10 <= X.weekP90 + 1e-9 && X.weekP90 <= top + 1e-6 && X.weekNow <= X.weekIfAll + 1e-6 && X.weekIfAll <= top + 1e-6;
  const figsOk = (X) => Math.abs(X.weekNow - wkv(idsNow)) < 1e-9 && Math.abs(X.weekIfAll - wkv(idsAll)) < 1e-9 && Math.abs(X.valueNow - sqv(idsNow)) < 1e-9 && Math.abs(X.valueAll - sqv(idsAll)) < 1e-9;
  const near = (a, b) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-9;
  // E-264: "the first choices alone" are valued in the order the rule picks them. The builder's search may lodge two of them the other way round, and the run then lands others: a sound list went red here
  const lineOf = (L) => L.map((c) => ({ add: c.add, drop: c.drop })), F0 = WF && !byHand ? ruleFirsts() : firsts;
  const wkBoth = WF && Number.isInteger(C.runs) && C.runs > 0 && Number.isInteger(C.seed) ? M.claimsMC([{ name: "lodged", list: lineOf(S) }, { name: "firsts", list: lineOf(F0) }], { runs: C.runs, seed: C.seed, g0: next, g1: dEnd, value: wkv }).res : [null, null], wkAgain = wkBoth[0], wkFirst = wkBoth[1];
  // the stress test (each rival's four likeliest claims) run again here, on the lines of the sheet and on its first choices alone: read off the sheet's own log, a test run on another list went unseen
  const simOf = (L) => (WF ? M.waiverSim(lineOf(L), M.rivalClaimLists(next, dEnd, 4), M.waiverOrder()).mine : []), endOf = (mine) => { const ids = idsNow.slice(); mine.filter((x) => x.ok).forEach((x) => { const k = ids.indexOf(x.drop); if (k >= 0) ids[k] = x.add; }); return ids; };
  const simS = simOf(S), idsStress = endOf(simS), idsAlone = endOf(simOf(F0)), logOf = (L) => JSON.stringify((L || []).map((x) => [x.add, x.drop, !!x.ok]));
  const logOk = (X) => logOf(X.sim) === logOf(simS) && JSON.stringify(X.landed) === JSON.stringify(simS.filter((x) => x.ok).map((x) => x.add));
  const srcOk = (X) => !!wkAgain && logOk(X) && near(X.weekExpected, wkAgain.mean) && near(X.weekP10, wkAgain.p10) && near(X.weekP90, wkAgain.p90) && X.weekP10 <= X.weekP90 + 1e-9 && near(X.weekStress, wkv(idsStress)) && near(X.valueStress, sqv(idsStress));
  const aloneOk = (X) => { const o = (X.orderings || [])[1]; return !!wkFirst && !!o && near(o.mean, wkFirst.mean) && near(o.p10, wkFirst.p10) && near(o.p90, wkFirst.p90) && near(X.altValue, sqv(idsAlone)); };
  if (WF) {
    ok("E-263 the expected GW" + next + " figure (" + f2(C.weekExpected) + ", " + f2(C.weekP10) + " to " + f2(C.weekP90) + ") is the lodged list's own over the sheet's " + C.runs + " runs, recomputed here, and the stress test's week (" + f2(C.weekStress) + ") and value (" + f1(C.valueStress) + "), its log and the claims it lands, are those of the same test run here on these lines",
      srcOk(C), wkAgain ? f2(wkAgain.mean) + ", " + f2(wkAgain.p10) + " to " + f2(wkAgain.p90) + " · " + f2(wkv(idsStress)) + " · " + f1(sqv(idsStress)) : "no runs or seed on the sheet");
    ok("mutation: an expected week, a range or a stress test a hundredth out is caught, each alone", ["weekExpected", "weekP10", "weekP90", "weekStress", "valueStress"].every((k) => !srcOk(Object.assign({}, C, { [k]: C[k] + 0.01 }))), "");
    ok("mutation: a stress-test log with one line's outcome turned, or the log of another list (the first line left out), is caught", C.sim.length > 0 && !srcOk(Object.assign({}, C, { sim: C.sim.map((x, i) => (i ? x : Object.assign({}, x, { ok: !x.ok }))) })) && !srcOk(Object.assign({}, C, { sim: C.sim.slice(1) })), "");
    ok("E-263 the figures beside it for the first choices alone are theirs, recomputed here: GW" + next + " " + (wkFirst ? f2(wkFirst.mean) + ", " + f2(wkFirst.p10) + " to " + f2(wkFirst.p90) : "none") + " over the same runs, and " + f1(sqv(idsAlone)) + " to GW" + dEnd + " under the stress test", aloneOk(C), "on the sheet " + ((C.orderings || [])[1] ? f2(C.orderings[1].mean) : "none") + " · " + f1(C.altValue));
    ok("mutation: that figure, its range or the value under the stress test a hundredth out is caught, each alone", ["mean", "p10", "p90"].every((k) => !aloneOk(Object.assign({}, C, { orderings: [C.orderings[0], Object.assign({}, C.orderings[1], { [k]: C.orderings[1][k] + 0.01 })] }))) && !aloneOk(Object.assign({}, C, { altValue: C.altValue + 0.01 })), "");
  }
  if (WF && byHand) {
    ok("E-231 on a list decided by hand the floor and ceiling are not asked (today's eleven " + f2(C.weekNow) + ", every first choice landing " + f2(C.weekIfAll) + ", expected " + f2(C.weekExpected) + "); each figure is still the roster's own, today and with every first choice in, for the week and to GW" + dEnd + " (" + f1(C.valueNow) + " and " + f1(C.valueAll) + ")",
      figsOk(C), "figures " + figsOk(C));
    ok("mutation: on that list the ceiling written as today's eleven, or the horizon value of every first choice landing swapped for today's, is caught",
      (Math.abs(C.valueAll - C.valueNow) < 1e-6 || !figsOk(Object.assign({}, C, { valueAll: C.valueNow }))) && (Math.abs(C.weekIfAll - C.weekNow) < 1e-6 || !figsOk(Object.assign({}, C, { weekIfAll: C.weekNow }))), "");
  } else if (WF) {
    ok("E-231 on a week-first sheet the coming gameweek is ordered: today's eleven " + f2(C.weekNow) + " is the floor, the highest of the " + outs.length + " rosters the lines could leave " + f2(top) + " the ceiling (every first choice landing gives " + f2(C.weekIfAll) + "), and the stress test (" + f2(C.weekStress) + "), the expected figure (" + f2(C.weekExpected) + ") and its range (" + f2(C.weekP10) + " to " + f2(C.weekP90) + ") lie between; the values to GW" + dEnd + " beside it are the roster's today (" + f1(C.valueNow) + ") and with every first choice in (" + f1(C.valueAll) + "), in whichever order they fall",
      wkOrder(C) && figsOk(C), "ordered " + wkOrder(C) + " · figures " + figsOk(C));
    { const RF = F0, same = (FF) => FF.length === RF.length && RF.every((w) => FF.some((f) => f.add === w.add && f.drop === w.drop)), say = (L) => L.map((x) => who(P[x.add]) + " for " + who(P[x.drop])).join(", ") || "none";
      ok("E-264 the first choices are the ones the rule of 30 Nov 2026 gives, worked out here and not with the builder's own function (" + say(RF) + ")", same(firsts), "on the sheet " + say(firsts));
      const f0 = firsts[0], alt = f0 ? Mx.waiverPool().filter((p) => p.st === "a" && p.p === P[f0.add].p && !mine.has(p.id) && !firsts.some((f) => f.add === p.id)).map((p) => ({ id: p.id, w: wkv(idsNow.map((i) => (i === f0.drop ? p.id : i))) })).sort((a, b) => b.w - a.w)[0] : null;
      ok("mutation: the first of them brought in for the next best player of his position, or left out" + (alt ? " (" + who(P[alt.id]) + " for " + who(P[f0.drop]) + ")" : "") + ", is caught, each alone",
        !f0 || (!same(firsts.slice(1)) && (!alt || !same([{ add: alt.id, drop: f0.drop }].concat(firsts.slice(1))))), f0 ? "" : "the sheet has no first choice to change", true); }
    ok("mutation: an expected gameweek, the top of its range or every first choice landing a hundredth above the ceiling, or a stress test a hundredth below today's eleven, is caught, each alone",
      ["weekExpected", "weekP90", "weekIfAll"].every((k) => !wkOrder(Object.assign({}, C, { [k]: top + 0.01 }))) && !wkOrder(Object.assign({}, C, { weekStress: C.weekNow - 0.01 })), "");
    ok("mutation: the horizon value of every first choice landing swapped for today's (" + f1(C.valueNow) + " for " + f1(C.valueAll) + "), or the ceiling written as today's eleven, is caught",
      (Math.abs(C.valueAll - C.valueNow) < 1e-6 || !figsOk(Object.assign({}, C, { valueAll: C.valueNow }))) && (Math.abs(C.weekIfAll - C.weekNow) < 1e-6 || !figsOk(Object.assign({}, C, { weekIfAll: C.weekNow }))), "");
  } else
  ok("the stress-test roster (" + f1(C.valueStress) + ") is worth no more than every first choice landing (" + f1(C.valueAll) + ") and no less than today's (" + f1(C.valueNow) + ")",
    C.valueStress <= C.valueAll + 1e-6 && C.valueStress >= C.valueNow - 1e-6, "");
  const best = (C.orderings || []).slice().sort((a, b) => b.mean - a.mean)[0];
  /* E-225 restated (E-193; the manager's rule of 30 Nov 2026, "GW13 points above all"): before the run the list kept is the one
     with the most expected next-gameweek points over the simulated runs, not the one the stress test values most to the
     horizon. The orderings reported are lists valued on that week, the lodged one first and never beaten. */
  const keptWf = (O) => Array.isArray(O) && O.length >= 2 && /lodged/.test(O[0].name) && Math.abs(O[0].mean - C.weekExpected) < 1e-9 && O.every((o) => o.mean <= O[0].mean + 1e-9);
  // E-263: a list decided by hand is reported first under its own name with its own figure, and nothing says that it has the most
  const keptHand = (O) => Array.isArray(O) && O.length >= 2 && O[0].name === "the list decided by hand, lodged" && Math.abs(O[0].mean - C.weekExpected) < 1e-9 && O.slice(1).every((o) => !/lodged/.test(o.name));
  if (WF && byHand) {
    ok("E-263 the list kept is the one decided by hand, named so and with its own expected GW" + next + " figure, beside the first choices alone (" + (C.orderings || []).map((o) => o.name + " " + f1(o.mean)).join(", ") + ")", C.strategy === "week-first" && keptHand(C.orderings), "");
    ok("mutation: that list under the builder's own name, or with another list's figure, is caught", !keptHand([Object.assign({}, C.orderings[0], { name: "the week-first list, lodged" })].concat(C.orderings.slice(1))) && !keptHand([Object.assign({}, C.orderings[0], { mean: C.orderings[0].mean + 0.1 })].concat(C.orderings.slice(1))), "");
  } else if (WF) {
    ok("E-225 the list kept has the most expected GW" + next + " points of the " + (C.orderings || []).length + " lists reported (" + (C.orderings || []).map((o) => o.name + " " + f1(o.mean)).join(", ") + "), strategy week-first",
      C.strategy === "week-first" && keptWf(C.orderings) && !/by hand/.test(C.orderings[0].name), "");
    ok("mutation: a reported list beating the lodged one is caught", !keptWf([C.orderings[0], Object.assign({}, C.orderings[1], { mean: C.orderings[0].mean + 0.1 })]), "");
  } else {
    const keptB7 = (X) => X.valueStress >= X.altValue - 1e-9 && (X.orderings || []).length === 4 && (X.orderings || []).some((o) => Math.abs(o.mean - X.meanValue) < 1e-9) && ["firsts", "paired"].indexOf(X.strategy) >= 0;
    ok("the ordering kept is the one the league's own processing values higher (" + C.strategy + " " + f1(C.valueStress) + " against " + f1(C.altValue) + "), with the " + (C.orderings || []).length + " Monte Carlo orderings reported beside it (kept " + f1(C.meanValue) + ", best " + (best ? best.name + " " + f1(best.mean) : "none") + ")",
      keptB7(C), "");
    ok("mutation: an ordering kept below the one it was weighed against (altValue above valueStress) is caught", !keptB7(Object.assign({}, C, { altValue: C.valueStress + 0.5 })), "");
  }
  ok("every landing chance is a probability (" + Object.keys(C.land || {}).length + ")", Object.values(C.land || {}).every((x) => x >= 0 && x <= 1) && Object.keys(C.land || {}).length === S.length, "");
  ok("a first choice and its backup never land more than once between them",
    firsts.every((f) => { const bk = backs.find((b) => b.of === f.add); return !bk || C.land[f.add] + C.land[bk.add] <= 1 + 1e-9; }), "");
  /* E-231 restated: the horizon sheet's expected roster sits between today and its ceiling; a week-first list's expected value
     to the horizon is reported with its range (ordered, finite) and is not asked to beat today's, which its week is. */
  if (WF) {
    /* The figures are tied to their source, not to an order a mean need not keep (with one long-shot line the mean sits above
       both percentiles): the lodged list is run again here over the sheet's own runs and seed and must give the same three
       numbers; the same runs on a list one first choice short must not. */
    const mcOf = (list) => M.claimsMC([{ name: "lodged", list: list.map((c) => ({ add: c.add, drop: c.drop })) }], { runs: C.runs, seed: C.seed, g0: next, g1: dEnd }).res[0];
    const sameAs = (r) => Math.abs(r.mean - C.meanValue) < 1e-9 && Math.abs(r.p10 - C.p10) < 1e-9 && Math.abs(r.p90 - C.p90) < 1e-9;
    const again = Number.isInteger(C.runs) && C.runs > 0 && Number.isInteger(C.seed) ? mcOf(S) : null;
    ok("E-231 on a week-first sheet the expected value to GW" + dEnd + " (" + f1(C.meanValue) + ", " + f1(C.p10) + " to " + f1(C.p90) + ") is the lodged list's own over the sheet's " + C.runs + " runs on seed " + C.seed + ", recomputed here; it is the week above that is held between today and the ceiling",
      !!again && sameAs(again) && C.p10 <= C.p90 + 1e-9, again ? f1(again.mean) + ", " + f1(again.p10) + " to " + f1(again.p90) : "no runs or seed on the sheet");
    /* E-264 (22 Dec 2026): the line left out was always the last, and on a list decided by hand the last can be cover from the bench, worth
       nothing either way, so the mutation could not bite. Each line is left out in turn until one tells (a list of one is weighed against
       no list, the roster as it is). A list on which none tells passes only when every line of it is worth nothing to the horizon by the
       sheet's own figures, held to the engine above; then the expected value is put a hundredth out instead. Without that condition a
       simulation in which no claim ever lands went unseen (the read of this change), as it had not before. */
    if (again && S.length) { let k = -1, r = null; const none = { mean: C.valueNow, p10: C.valueNow, p90: C.valueNow }, nil = S.every((e) => Math.abs(e.gain) < 1e-9);
      for (let i = S.length - 1; i >= 0 && k < 0; i--) { r = S.length > 1 ? mcOf(S.filter((_, j) => j !== i)) : none; if (!sameAs(r)) k = i; }
      ok("mutation: the same runs on a list one line short give other figures (" + (k >= 0 ? "without line " + (k + 1) + " " + f1(r.mean) + ", " + f1(r.p10) + " to " + f1(r.p90) + " against " + f1(C.meanValue) + ", " + f1(C.p10) + " to " + f1(C.p90) : nil ? "every line is worth nothing to GW" + dEnd + ", so the expected value is put a hundredth out" : "no line tells, and the lines are not worth nothing") + ")",
        k >= 0 || (nil && !sameAs(Object.assign({}, again, { mean: again.mean + 0.01 }))), "", true);
      ok("mutation: a simulation in which no claim ever lands (the expected value and its range are today's roster) is caught, unless no line is worth anything to GW" + dEnd,
        nil || !sameAs(none), "today " + f1(C.valueNow) + ", expected " + f1(C.meanValue), true); }
  } else
  ok("the expected roster (" + f1(C.meanValue) + ", " + f1(C.p10) + " to " + f1(C.p90) + ") sits between today and the ceiling", C.meanValue >= C.valueNow - 1e-6 && C.meanValue <= C.valueAll + 1e-6 && C.p10 <= C.p90, "");
  const after = roster.map((p) => p.id); C.sim.filter((x) => x.ok).forEach((x) => { const k = after.indexOf(x.drop); if (k >= 0) after[k] = x.add; });
  ok("the stress-test roster stays 2/5/5/3 (" + C.landed.length + " claims land)", shapeOk(after.map((i) => P[i])), "");
  // 21 Nov 2026 (E-203): both writers call buildDraftSheet, which is buildClaimSheet's object before the waiver run and that
  // object plus the two parts after it; the sheet is compared with it, field for field.
  const rebuilt = AN.buildDraftSheet(M, MCx, prs, { mc: true, fitOnly: true });
  ok((BLK.shipped ? "data/pre.json's claims are" : "the sheet is") + " buildDraftSheet's answer on " + (BLK.shipped ? "the shipped data" : "this block") + " and the solved pairs, field for field", sameJson(rebuilt, C), "");
  // mutation: two lines swapped, on the part with two or more lines (sign now, the next run's claims, or the claims sheet);
  // where the day's sheet has no such part the second line is planted in the builder's answer and the sheet alike (E-255)
  const SW = swapProof(rebuilt, C, roster.map((p) => p.id), sameJson);
  ok("mutation: the same claims with two lines swapped are not the builder's", SW.before && SW.distinct && SW.after,
    SW.how + " lines, " + SW.lines + " in " + SW.part + (SW.before ? "" : "; the sheet and the builder's answer already differ before the swap") + (SW.distinct ? "" : "; the two lines are the same line") + (SW.after ? "" : "; the swap went unseen"), true);
};
const okBase = ok;
const PRE_BLK = LP.preRun(MC), SHIP_PRE = !PRE_BLK.rewound;
/* E-257 (19 Dec 2026): the rewind takes this gameweek's free-agent moves back out first, newest first, then the run's claims.
   Free agency opens once the run has passed, so a block baked after a free-agent move that drops a player won in the run
   (19 Dec 07:53Z) is not the run's end state, and the rewind as it was threw before any rule here was read. Each state is
   planted on a copy of this block from players it holds (a manager, one of their players and three free agents that no move of
   the gameweek touches); the planted block, rewound, must be this block rewound, its draft and players fields field for field.
   Nothing is typed from a week. Round two (the two reads of the fix) plants the moves that never threw as well, each beside
   the mutation that is the rewind as it was (the move's kind changed, so it is not taken back): a move that touches no player
   the run moved (four on 18 Dec), and a player a claim dropped whom another manager then signs (the game locks such a
   player until the next run today; planted so the rewind does not lean on the lock). And four the rewind must refuse or
   clear: a move the rosters do not show, two managers' moves over one player with their times swapped, a failed row, and a
   full log with nothing older than the gameweek (bake's 40-row window may have cut it). Each refusal must be its own step's;
   two moves with one time are taken back in the log's reverse order. */
{
  const g0 = Number(MC.gw.next), D0 = MC.draft, tx0 = Array.isArray(D0.tx) ? D0.tx : [];
  const touched = new Set(); tx0.filter((t) => t && t.gw === g0).forEach((t) => { touched.add(t.in); touched.add(t.out); });
  const A = Object.keys(D0.rosters).find((k) => D0.rosters[k].some((id) => !touched.has(id)));
  const Y = A == null ? null : D0.rosters[A].find((id) => !touched.has(id));
  const fr = MC.players.filter((p) => !p.do && p.ds === "a" && !touched.has(p.id)).map((p) => p.id), X = fr[0], Z = fr[1], W = fr[2];
  const sk = (v) => (Array.isArray(v) ? v.map(sk) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => { o[k] = sk(v[k]); return o; }, {}) : v);
  const canon = (B) => JSON.stringify(sk({ draft: B.draft, players: B.players }));
  const at = (k) => new Date(Date.parse(MC.asOf) - (10 - k) * 60000).toISOString();
  // after the run and then free agency: A claimed X for Y in the run, then signed Z for X (and, in the chain, W for Z)
  const plant = (chain, timesSwapped, faKind) => {
    const B = JSON.parse(JSON.stringify(MC)), D = B.draft, byId = {}; B.players.forEach((p) => { byId[p.id] = p; });
    const last = chain ? W : Z, r = D.rosters[A], mine = tx0.filter((t) => t && t.gw === g0 && t.kind === "w" && t.who === A);
    r[r.indexOf(Y)] = last; delete byId[Y].do; byId[Y].ds = "l"; byId[X].ds = "l"; byId[last].do = A; byId[last].ds = "o";
    const fa = [{ at: at(2), gw: g0, who: A, in: Z, out: X, kind: faKind, ok: true }].concat(chain ? [{ at: at(3), gw: g0, who: A, in: W, out: Z, kind: faKind, ok: true }] : []);
    if (timesSwapped && fa.length === 2) { const t = fa[0].at; fa[0].at = fa[1].at; fa[1].at = t; }
    D.tx = tx0.concat([{ at: at(1), gw: g0, who: A, in: X, out: Y, kind: "w", ok: true }], fa);
    D.waiversProcessed = true; if (D.league && D.league.mode === "waivers") D.league.mode = "free-agency";
    if (Array.isArray(D.waiverRuns) && D.waiverRuns[D.waiverRuns.length - 1] !== g0) D.waiverRuns = D.waiverRuns.concat([g0]);
    const a = D.activity && D.activity[A];
    if (a) { a.claims += 1; a.won += 1; if (!mine.length) a.active += 1; if (typeof a.free === "number" && faKind === "f") a.free += fa.length; }
    return B;
  };
  const owns = (B) => { const D = B.draft, bad = [], seen = {}, byId = {}; B.players.forEach((p) => { byId[p.id] = p; });
    Object.keys(D.rosters).forEach((k) => D.rosters[k].forEach((id) => { if (seen[id]) bad.push(id + " on two rosters"); seen[id] = k;
      const p = byId[id]; if (!p) bad.push(id + " is no player"); else if (p.do !== k || p.ds !== "o") bad.push(who(P[id]) + " on a roster but owned " + p.do + "/" + p.ds); }));
    B.players.forEach((p) => { if (p.do && seen[p.id] !== p.do) bad.push(who(P[p.id]) + " owned but not on that roster"); if (!p.do && p.ds === "o") bad.push(who(P[p.id]) + " o with no owner"); });
    return bad; };
  if (A == null || Y == null || W == null) ok("E-257 the rewind's free-agent step is planted on this block", false, "no manager's player and three free agents untouched by the gameweek's moves");
  else {
    const tryRewind = (B) => { try { return { R: LP.rewindRun(B), e: "" }; } catch (e) { return { R: null, e: String((e && e.message) || e) }; } };
    const base = tryRewind(MC), one = tryRewind(plant(false, false, "f")), chain = tryRewind(plant(true, false, "f"));
    const runOnly = tryRewind(plant(false, false, "x")), oldestFirst = tryRewind(plant(true, true, "f"));
    ok("E-257 a player won in the run and dropped in free agency after it: the free-agent move is taken back first, and the planted block rewound is this block rewound, field for field (" + who(P[Y]) + " back on the roster, " + who(P[X]) + " and " + who(P[Z]) + " free)",
      !!base.R && !!one.R && canon(one.R) === canon(base.R), base.e || one.e, true);
    ok("E-257 two free-agent moves in a chain (" + who(P[Z]) + " for " + who(P[X]) + ", then " + who(P[W]) + " for " + who(P[Z]) + ") are taken back newest first, then the claim: the planted block rewound is this block rewound",
      !!base.R && !!chain.R && canon(chain.R) === canon(base.R), chain.e, true);
    ok("mutation: the same block with the free-agent move left in place (only the run taken back, the rewind as it was before E-257) throws",
      !runOnly.R && /^the run's claim .* is not on the settled rosters$/.test(runOnly.e), runOnly.e || "no throw", true);
    ok("mutation: the same chain with its two times swapped, so taken back oldest first, throws", !oldestFirst.R && /^the free-agent move .* is not on the settled rosters$/.test(oldestFirst.e), oldestFirst.e || "no throw", true);
    const bad = owns(PRE_BLK.MC);
    ok("E-257 on the " + (SHIP_PRE ? "shipped pre-run" : "rewound") + " block every rostered player is his manager's (o), none is on two rosters, and every owned player is on his owner's roster", bad.length === 0, bad.slice(0, 3).join("; "));
    const mv = JSON.parse(JSON.stringify(PRE_BLK.MC)), ks = Object.keys(mv.draft.rosters), idm = mv.draft.rosters[ks[0]][0];
    mv.draft.rosters[ks[0]] = mv.draft.rosters[ks[0]].slice(1); mv.draft.rosters[ks[1]] = mv.draft.rosters[ks[1]].concat([idm]);
    ok("mutation: one player moved to another manager's roster, his owner left as it was, is caught", owns(mv).length > 0, "");
    // round two: a planted log, each move applied in order to a copy of this block as the game would apply it, then written to tx
    const Bm = Object.keys(D0.rosters).find((k) => k !== A && D0.rosters[k].some((id) => !touched.has(id)));
    const V = Bm == null ? null : D0.rosters[Bm].find((id) => !touched.has(id));
    const plantMoves = (moves) => {
      const B = JSON.parse(JSON.stringify(MC)), D = B.draft, byId = {}, claimed = {}; B.players.forEach((p) => { byId[p.id] = p; });
      moves.forEach((m) => {
        if (m.apply !== false && m.ok !== false) { const r = D.rosters[m.who]; r[r.indexOf(m.out)] = m.in; byId[m.in].do = m.who; byId[m.in].ds = "o"; delete byId[m.out].do; byId[m.out].ds = "l"; }
        const a = D.activity && D.activity[m.who];
        if (a && m.kind === "w") { a.claims += 1; if (m.ok !== false) a.won += 1; claimed[m.who] = true; }
        if (a && m.kind === "f" && typeof a.free === "number") a.free += 1;
      });
      Object.keys(claimed).forEach((k) => { if (!tx0.some((t) => t && t.gw === g0 && t.kind === "w" && t.who === k)) D.activity[k].active += 1; });
      D.tx = tx0.concat(moves.map((m) => ({ at: m.at || at(m.t), gw: g0, who: m.who, in: m.in, out: m.out, kind: m.kind, ok: m.ok !== false })));
      D.waiversProcessed = true; if (D.league && D.league.mode === "waivers") D.league.mode = "free-agency";
      if (Array.isArray(D.waiverRuns) && D.waiverRuns[D.waiverRuns.length - 1] !== g0) D.waiverRuns = D.waiverRuns.concat([g0]);
      return B;
    };
    const same = (o) => !!base.R && !!o.R && canon(o.R) === canon(base.R);
    const p1 = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "f", t: 2 }])), p1x = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "x", t: 2 }]));
    ok("E-257 a free-agent move that touches no player the run moved (" + who(P[X]) + " for " + who(P[Y]) + ") is taken back: the planted block rewound is this block rewound", same(p1), p1.e, true);
    /* E-258 (the third read of E-257): the leftover row of an unknown kind stays in tx whatever the rewind does, so this line
       reads the rosters themselves, as its label says, not only that the rewound block differs */
    const holds = (o) => !!o.R && o.R.draft.rosters[A].indexOf(X) >= 0 && o.R.draft.rosters[A].indexOf(Y) < 0;
    ok("mutation: the same move left in place (the rewind as it was before E-257) is caught: the rewound block still holds it on the rosters (" + who(P[X]) + " on the manager's roster, " + who(P[Y]) + " off it), with no error",
      !!p1x.R && !same(p1x) && holds(p1x), p1x.e || (p1x.R && !holds(p1x) ? "the rosters do not hold the move" : ""), true);
    const failed = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "f", ok: false, t: 2 }]));
    ok("E-257 a failed free-agent row leaves no trace: the planted block rewound is this block rewound (the row out of tx, the manager's free count back)", same(failed), failed.e, true);
    const tie = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "w", t: 1 }, { who: A, in: Z, out: X, kind: "f", t: 2 }, { who: A, in: W, out: Z, kind: "f", t: 2 }]));
    ok("E-257 two free-agent moves with one time (" + who(P[Z]) + " for " + who(P[X]) + ", then " + who(P[W]) + " for " + who(P[Z]) + ") are taken back in the log's reverse order, the later row first: the planted block rewound is this block rewound", same(tie), tie.e, true);
    const ghost = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "f", t: 2, apply: false }]));
    ok("E-257 a free-agent move the rosters do not show is refused, not skipped: the rewind throws", !ghost.R && /^the free-agent move .* is not on the settled rosters$/.test(ghost.e), ghost.e || "no throw", true);
    const cutB = JSON.parse(JSON.stringify(MC)), gRows = tx0.filter((t) => t && t.gw === g0);
    cutB.draft.tx = Array.from({ length: LP.TX_WINDOW }, (_, j) => Object.assign({}, gRows.length ? gRows[j % gRows.length] : { at: at(1), gw: g0, who: A, in: X, out: Y, kind: "w", ok: false }));
    const cut = tryRewind(cutB);
    ok("E-257 a full log with nothing older than this gameweek may have lost the run's earliest claims: the rewind refuses it rather than take back part of the run", !cut.R && /may be cut/.test(cut.e), cut.e || "no throw", true);
    /* E-258 (the third read of E-257): times are compared as times, and a log the rewind cannot read is refused */
    const sec = at(2).replace(/\.\d+Z$/, "Z"), sec5 = sec.replace(/Z$/, ".500000Z");
    const mixed = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "w", t: 1 }, { who: A, in: Z, out: X, kind: "f", at: sec }, { who: A, in: W, out: Z, kind: "f", at: sec5 }]));
    ok("E-258 two free-agent moves in one second, the first time written without a fraction (" + sec.slice(11) + ") and the later with one (" + sec5.slice(11) + "), are taken back by time, not as text: the planted block rewound is this block rewound", same(mixed), mixed.e, true);
    const badGw = (v) => { const B = JSON.parse(JSON.stringify(MC)); B.draft.tx = (B.draft.tx || []).concat([{ at: at(4), gw: v, who: A, in: X, out: Y, kind: "f", ok: false }]);
      const th = (f) => { try { f(B); return "no throw"; } catch (e) { return String((e && e.message) || e); } };
      return Object.assign(tryRewind(B), { pc: th(LP.processedClaims), pf: th(LP.freeMoves) }); };
    const txt = badGw(String(g0)), nul = badGw(null);
    ok("E-258 a log row whose gameweek is text (\"" + g0 + "\") or missing (null) is refused, by the rewind and by the two counts the callers read: the gameweek's rows cannot be told from the rest, so each throws rather than pass the row by",
      !txt.R && !nul.R && [txt.e, nul.e, txt.pc, nul.pc, txt.pf, nul.pf].every((m) => /not a whole number/.test(m)), [txt.e || "no throw", nul.e || "no throw", txt.pc, nul.pc, txt.pf, nul.pf].join(" · "), true);
    if (Bm == null || V == null) ok("E-257 a second manager's moves are planted on this block", false, "no second manager with a player untouched by the gameweek's moves");
    else {
      const p2 = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "w", t: 1 }, { who: Bm, in: Y, out: V, kind: "f", t: 2 }]));
      const p2x = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "w", t: 1 }, { who: Bm, in: Y, out: V, kind: "x", t: 2 }]));
      ok("E-257 a player a claim dropped, then signed in free agency by another manager (" + who(P[Y]) + ", for " + who(P[V]) + "), is taken back first, then the claim: the planted block rewound is this block rewound", same(p2), p2.e, true);
      const two = p2x.R ? owns(p2x.R).filter((x) => / on two rosters$/.test(x)) : [];
      ok("mutation: the same signing left in place (the rewind as it was before E-257) leaves that player on two rosters with no error, and the ownership check catches it", !!p2x.R && two.length > 0, p2x.e || two.join("; "), true);
      const inOrder = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "f", t: 2 }, { who: Bm, in: Y, out: V, kind: "f", t: 3 }]));
      const swapped = tryRewind(plantMoves([{ who: A, in: X, out: Y, kind: "f", t: 3 }, { who: Bm, in: Y, out: V, kind: "f", t: 2 }]));
      ok("E-257 two managers' free-agent moves over one player (" + who(P[Y]) + " dropped by one, then signed by the other) are taken back newest first: the planted block rewound is this block rewound", same(inOrder), inOrder.e, true);
      ok("mutation: the same two moves with their times swapped are refused: the rewind throws rather than leave an ownership the rosters contradict", !swapped.R && /does not match the ownership/.test(swapped.e), swapped.e || "no throw", true);
    }
  }
}
{
  // the pre-run rules on a pre-run sheet: the shipped one, or the one the builder writes on the block rebuilt from the run's log
  const Mr = SHIP_PRE ? M : ENG.create(PRE_BLK.MC);
  const Cr = SHIP_PRE ? PRE.claims : AN.buildDraftSheet(Mr, PRE_BLK.MC, PLAN.draft.pairs, { mc: true, fitOnly: true });
  ok("the pre-run claims rules read a pre-run sheet: " + (SHIP_PRE ? "the shipped one" : "buildDraftSheet's on the pre-run block, " + LP.takenText(PRE_BLK) + " of the league's log") + " (" + (Cr.sheet || []).length + " lines)",
    Cr.phase === undefined && PRE_BLK.MC.draft.waiversProcessed !== true && LP.processedClaims(PRE_BLK.MC).length === 0 && LP.freeMoves(PRE_BLK.MC).length === 0, "", true);
  /* E-258 (the third read of E-257): on a rebuilt block that test holds by construction (rewindRun clears the gameweek's rows),
     so it is paired with the two states it must refuse: one of the gameweek's free-agent moves, or one processed claim, left in the log */
  const preTest = (B) => B.draft.waiversProcessed !== true && LP.processedClaims(B).length === 0 && LP.freeMoves(B).length === 0;
  const leftIn = (kind) => { const Q = JSON.parse(JSON.stringify(PRE_BLK.MC)); Q.draft.tx = (Q.draft.tx || []).concat([{ at: MC.asOf, gw: Number(MC.gw.next), who: "planted", in: 1, out: 2, kind, ok: true }]); return Q; };
  ok("mutation: a pre-run block that still holds one of the gameweek's free-agent moves, or one processed claim, fails that test", preTest(PRE_BLK.MC) && !preTest(leftIn("f")) && !preTest(leftIn("w")), "", true);
  claimsRules({ MC: PRE_BLK.MC, M: Mr, C: Cr, shipped: SHIP_PRE }, SHIP_PRE ? "" : " — on the pre-run block");
  /* E-264 (22 Dec 2026): while the list lodged is one decided by hand, no rule above reads the builder's own list,
     which the page prints beside it and which the next gameweek lodges again. It is built here with the entry taken off and held to
     the same rules, and what the sheet says of it is compared with it. */
  if (Cr.record) { const X = JSON.parse(JSON.stringify(PRE_BLK.MC)); delete X.intel.claims; const Mx = ENG.create(X), Own = AN.buildDraftSheet(Mx, X, PLAN.draft.pairs, { mc: true, fitOnly: true });
    const ownAs = (Q) => JSON.stringify({ list: Q.sheet.map((c) => ({ add: c.add, drop: c.drop })), weekExpected: Q.weekExpected, weekP10: Q.weekP10, weekP90: Q.weekP90, meanValue: Q.meanValue });
    ok("E-264 the builder's own list kept beside the one decided by hand (" + Cr.record.own.list.length + " lines, GW" + next + " " + f2(Cr.record.own.weekExpected) + ", " + f1(Cr.record.own.meanValue) + " to GW" + dEnd + ") is the one it writes with the entry taken off, line for line and figure for figure",
      !Own.record && JSON.stringify(Cr.record.own) === ownAs(Own), "built here: " + (Own.sheet || []).length + " lines, " + f2(Own.weekExpected));
    const O0 = Own.sheet, exO = O0.length > 1 ? [O0[1], O0[0]].concat(O0.slice(2)) : O0.length ? [{ add: O0[0].drop, drop: O0[0].add }] : [{ add: 1, drop: 2 }];   // two lines swapped; on a list of one its two names; on an empty one a line
    ok("mutation: two of its lines swapped (on a list of one its two names, on an empty one a line added), or its expected week a hundredth out, is caught, each alone", ownAs(Object.assign({}, Own, { sheet: exO })) !== JSON.stringify(Cr.record.own) && ownAs(Object.assign({}, Own, { weekExpected: Own.weekExpected + 0.01 })) !== JSON.stringify(Cr.record.own), "");
    // a week in which the builder finds nothing to lodge has no list to hold to the rules of one: the comparison above says it is empty, and today's eleven is all it can expect
    if (O0.length) claimsRules({ MC: X, M: Mx, C: Own, shipped: false }, " — on the builder's own list, the one decided by hand taken off");
    else ok("E-264 the builder finds nothing to lodge on this block, and its expected week is today's eleven", Math.abs(Own.weekExpected - Own.weekNow) < 1e-9 && Math.abs(Own.meanValue - Own.valueNow) < 1e-9, f2(Own.weekExpected) + " against " + f2(Own.weekNow)); }
  // the settled rules on a settled sheet: the shipped one, or the pre-run block marked processed (its claims part is the B7 sheet)
  if (SHIP_PRE) { const X = LP.markProcessed(MC), Mx = ENG.create(X); claimsRules({ MC: X, M: Mx, C: AN.buildDraftSheet(Mx, X, PLAN.draft.pairs, { mc: true, fitOnly: true }), shipped: false }, " — on the block marked processed"); }
  else claimsRules({ MC: MC, M: M, C: PRE.claims, shipped: true }, " — on the settled block as shipped");
}
{
  /* E-255: the swap mutation's premise on every sheet shape, whatever the day's block holds (E-254's rule: a mutation's premise
     is run on more than one shape before its line stands). Each shape is a sheet and the builder's answer to it (the same
     object); the lines are the sheet's own where a part has two, planted where it has one or none. */
  const ln = (a, d, x) => ({ add: a, drop: d, kind: "first", gain: x }), ids = [9001, 9002];
  const SHAPES = [
    ["two sign-now lines", { phase: "free", now: [ln(11, 12, 0.4), ln(13, 14, 0.2)], next: { claims: [] }, sheet: [] }, "the sheet's own", "sign now", 2],
    ["two claims for the next run", { phase: "free", now: [], next: { claims: [ln(11, 12, 0.4), ln(13, 14, 0.2)] }, sheet: [] }, "the sheet's own", "the next run's claims", 2],
    ["one sign-now line over two claims for the next run", { phase: "free", now: [ln(15, 16, 0.1)], next: { claims: [ln(11, 12, 0.4), ln(13, 14, 0.2)] }, sheet: [] }, "the sheet's own", "the next run's claims", 2],
    ["a pre-run sheet of three lines", { sheet: [ln(11, 12, 0.4), ln(13, 14, 0.2), ln(15, 16, 0.1)] }, "the sheet's own", "the claims sheet", 3],
    ["one sign-now line and nothing else (the GW16 sheet after the run)", { phase: "free", now: [ln(11, 12, 0.4)], next: { claims: [] }, sheet: [] }, "planted", "sign now", 2],
    ["one claim for the next run and nothing else", { phase: "free", now: [], next: { claims: [ln(11, 12, 0.4)] }, sheet: [] }, "planted", "the next run's claims", 2],
    ["a pre-run sheet of one line", { sheet: [ln(11, 12, 0.4)] }, "planted", "the claims sheet", 2],
    ["a settled sheet with no line in any part", { phase: "free", now: [], next: { claims: [] }, sheet: [] }, "planted", "sign now", 2],
    ["a settled sheet with no line and no next run", { phase: "free", now: [], next: null, sheet: [] }, "planted", "sign now", 2],
    ["a pre-run sheet with no line", { sheet: [] }, "planted", "the claims sheet", 2]
  ];
  // a comparison blind to line order: every list part sorted before the two are compared
  const sortParts = (X) => { const y = JSON.parse(JSON.stringify(X)); sheetParts(y).forEach((q) => { if (Array.isArray(q[1])) q[1].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)); }); return y; };
  const blind = (a, b) => sameJson(sortParts(a), sortParts(b));
  const got = SHAPES.map((h) => ({ nm: h[0], g: swapProof(h[1], h[1], ids, sameJson), b: swapProof(h[1], h[1], ids, blind), d: swapProof(Object.assign({}, h[1], { valueAfter: 1 }), h[1], ids, sameJson), how: h[2], part: h[3], n: h[4] }));
  const good = got.filter((x) => x.g.before && x.g.distinct && x.g.after && x.g.how === x.how && x.g.part === x.part && x.g.lines === x.n);
  ok("E-255 the swap mutation stands on every sheet shape, on the sheet's own lines where a part has two and on planted lines where none has (" + good.length + " of " + SHAPES.length + " shapes: " + got.map((x) => x.nm + " → " + x.g.how + " in " + x.g.part).join("; ") + ")",
    good.length === SHAPES.length, got.filter((x) => good.indexOf(x) < 0).map((x) => x.nm + ": " + JSON.stringify(x.g)).join("; "));
  const blindSeen = got.filter((x) => x.b.before && !x.b.after), diffSeen = got.filter((x) => !x.d.before);
  ok("mutation: a comparison blind to line order leaves the swap unseen, and a sheet that already differs from the builder's is not taken for equal, on each of the " + SHAPES.length + " shapes (" + blindSeen.length + " and " + diffSeen.length + ")",
    blindSeen.length === SHAPES.length && diffSeen.length === SHAPES.length, "");
  // a part that is a list on the sheet and not in the builder's answer, or of another length, is no ground for a plant
  const odd = [swapProof({ phase: "free", now: null, next: { claims: [] }, sheet: [] }, { phase: "free", now: [], next: { claims: [] }, sheet: [] }, ids, sameJson), swapProof({ sheet: [ln(11, 12, 0.4), ln(13, 14, 0.2)] }, { sheet: [ln(11, 12, 0.4)] }, ids, sameJson), swapProof({ sheet: null }, { sheet: null }, ids, sameJson)];
  ok("mutation: a sheet whose part the builder's answer lacks, a builder's answer a line longer than the sheet, and a sheet with no list part at all each fail the swap check (" + odd.map((x) => x.how).join(", ") + ")",
    odd.every((x) => !(x.before && x.distinct && x.after)), "");
}

/* ---------------------------------------------------------------- a claims list decided by hand (E-263; 22 Dec 2026)
   DATA.intel.claims[gw] (pipeline/intel.js) is lodged as written and valued as the builder values its own list. These rules run on the frozen
   block of 11 Dec 2026 (qa/fixtures/draft/claims_gw15), whatever the week holds: a list is planted there that the builder would not choose. */
{
  const FXD = path.join(__dirname, "fixtures", "draft", "claims_gw15"), rdJ = (f) => { try { return JSON.parse(fs.readFileSync(path.join(FXD, f), "utf8")); } catch (e) { return null; } };
  const FX = rdJ("mc_block.json"), pairsF = rdJ("pairs.json");
  if (!FX || !Array.isArray(pairsF)) ok("E-263 the frozen block is there to plant a list decided by hand on", false, "qa/fixtures/draft/claims_gw15 could not be read");
  else {
    const Mf = ENG.create(FX), Pf = Mf.P, Hf = AN.mcHorizon(Mf, FX), g = Hf.next, hzE = Hf.dEnd, OPT = { mc: true, fitOnly: true }, nk = (p) => p.n + "|" + p.t;
    const withRec = (rec, gw) => { const X = JSON.parse(JSON.stringify(FX)); X.intel = Object.assign({}, X.intel, { claims: { [String(gw == null ? g : gw)]: rec } }); return X; };
    const build = (An, X) => { try { return { S: An.buildDraftSheet(ENG.create(X), X, pairsF, OPT), e: "" }; } catch (e) { return { S: null, e: String(e && e.message || e) }; } };
    // the planted list: my two weakest outfield players this week, in different positions; three fit unowned players for the first, worst first, and one for the second between them
    const mineO = Mf.draftRoster().filter((p) => p.p !== 1).sort((a, b) => Mf.ep(a, g) - Mf.ep(b, g)), d1 = mineO[0], d2 = mineO.find((p) => p.p !== d1.p);
    const poolOf = (d) => Mf.waiverPool().filter((p) => p.st === "a" && p.p === d.p).sort((a, b) => Mf.ep(b, g) - Mf.ep(a, g)), a1 = poolOf(d1).slice(0, 3).reverse(), a2 = poolOf(d2)[0];
    const REC = { at: "11 Dec 2026, 09:00 SAST", why: "planted by the test", list: [[nk(a1[0]), nk(d1)], [nk(a2), nk(d2)], [nk(a1[1]), nk(d1)], [nk(a1[2]), nk(d1)]] };
    const T0 = build(AN, FX), T1 = build(AN, withRec(REC)), LM = T1.S ? listMeasures(Mf, FX, g, hzE, T1.S.runs, T1.S.seed) : null;
    const sayL = (l) => l.map((q) => q[0].split("|")[0] + " for " + q[1].split("|")[0]).join(", ");
    /* what is wrong with a sheet S as the planted list: its lines and their order; the first line for a drop the first choice and the rest its
       backups, each naming it; every figure recomputed here from the engine and the rivals' draws; the roster with every first choice in */
    const handBad = (S, rec) => { if (!S || !Array.isArray(S.sheet)) return ["no sheet"]; const bad = [], sq = (ids) => ids.map((i) => Pf[i]), first = {}; let rf = LM.ids0.slice();
      if (JSON.stringify(S.sheet.map((c) => [nk(Pf[c.add]), nk(Pf[c.drop])])) !== JSON.stringify(rec.list)) bad.push("the lines are not the list, in its order");
      const E0 = LM.evalL(S.sheet);
      if (Math.abs(E0.mean - S.weekExpected) > 1e-6 || Math.abs(E0.hz - S.meanValue) > 1e-6) bad.push("the expected figures are not the list's own (" + S.weekExpected + ", " + S.meanValue + " against " + E0.mean + ", " + E0.hz + ")");
      S.sheet.forEach((l) => { const nm = who(Pf[l.add]), isF = first[l.drop] == null; if (isF) first[l.drop] = l.add;
        if (l.kind !== (isF ? "first" : "backup") || (!isF && l.of !== first[l.drop])) bad.push(nm + " is not labelled by its place in the list");
        const base = isF ? rf : LM.ids0, t = base.map((i) => i === l.drop ? l.add : i);
        if (Math.abs(l.gainWeek - (LM.wkI(t) - LM.wkI(base))) > 1e-9 || Math.abs(l.gain - (Mf.squadValue(sq(t), g, hzE, false) - Mf.squadValue(sq(base), g, hzE, false))) > 1e-9 || l.costsLater !== (l.gain < 0)) bad.push(nm + "'s figures are not the swap's");
        if (Math.abs(E0.land[l.add] - l.land) > 1e-9) bad.push(nm + "'s land rate is not the recount");
        if (isF) rf = t; });
      if (Math.abs(S.weekIfAll - LM.wkI(rf)) > 1e-9 || Math.abs(S.valueAll - Mf.squadValue(sq(rf), g, hzE, false)) > 1e-9) bad.push("the roster with every first choice in is not the list's");
      if (S.rule !== "week-first" || !S.record || S.record.at !== rec.at || S.record.why !== rec.why) bad.push("the sheet does not carry the date and the reason");
      return bad; };
    const b1 = LM ? handBad(T1.S, REC) : [T1.e];
    ok("E-263 a list decided by hand is the sheet, line for line (" + sayL(REC.list) + "), labelled by its own order, with every figure the list's own over the sheet's runs", b1.length === 0, b1.slice(0, 3).join("; "));
    const ownIs = (S) => !!T0.S && !!S && !!S.record && JSON.stringify(S.record.own) === JSON.stringify({ list: T0.S.sheet.map((c) => ({ add: c.add, drop: c.drop })), weekExpected: T0.S.weekExpected, weekP10: T0.S.weekP10, weekP90: T0.S.weekP90, meanValue: T0.S.meanValue });
    ok("E-263 the builder's own list and figures are kept beside it, the ones it gives on the same block with no list decided by hand (" + (T0.S ? T0.S.sheet.length + " lines, GW" + g + " " + T0.S.weekExpected.toFixed(3) : T0.e) + "), and that block's sheet carries no record",
      ownIs(T1.S) && T0.S.record === undefined, "");
    if (LM && T1.S) {
      const cp = () => JSON.parse(JSON.stringify(T1.S)), m1 = cp(), m2 = cp(), m3 = cp(), m4 = cp();
      const x = m1.sheet[2]; m1.sheet[2] = m1.sheet[3]; m1.sheet[3] = x; m2.sheet[2].kind = "first"; delete m2.sheet[2].of; m3.sheet[0].gainWeek += 0.01; m4.record.own.list = m4.sheet.map((c) => ({ add: c.add, drop: c.drop }));
      ok("mutation: two lines exchanged, a backup called a first choice, a figure a hundredth out, and the list by hand passed off as the builder's own are each caught",
        handBad(m1, REC).length > 0 && handBad(m2, REC).length > 0 && handBad(m3, REC).length > 0 && !ownIs(m4) && ownIs(cp()), ""); }
    /* The independent read of 22 Dec: a legal list may give points up in the week itself, and may expect less than its first choices alone (a
       weaker backup lands when the first choice is taken). Rules written for the builder's list went red on such a list, so the shipped
       sheet of a week that needed one could not have passed. One is planted here (a player of mine for a weaker one a rival wants, with a
       weaker backup, and one more for a player nobody wants, so that the first choices alone do not end the stress test on today's roster)
       and every rule a shipped sheet is held to is run on it. */
    const cost = LM && Mf.draftRoster().filter((p) => p.p !== 1).sort((a, b) => Mf.ep(b, g) - Mf.ep(a, g)).map((d) => ({ d: d, L: poolOf(d) })).filter((x) => x.L.length > 3 && Mf.ep(x.L[0], g) < Mf.ep(x.d, g) - 0.05)
      .map((x) => { const o = Mf.draftRoster().filter((p) => p.p !== 1 && p.p !== x.d.p).sort((a, b) => Mf.ep(b, g) - Mf.ep(a, g))[0], Lo = poolOf(o); return [[nk(x.L[0]), nk(x.d)], [nk(x.L[x.L.length - 1]), nk(x.d)], [nk(Lo[Lo.length - 1]), nk(o)]]; })
      .find((L) => { const r = build(AN, withRec({ at: REC.at, why: REC.why, list: L })); return !!r.S && r.S.weekExpected < r.S.weekNow - 1e-6 && r.S.orderings[1].mean > r.S.orderings[0].mean + 1e-6; });
    const RC2 = cost ? { at: REC.at, why: REC.why, list: cost } : null, XC = RC2 ? withRec(RC2) : null, TC = XC ? build(AN, XC) : { S: null, e: "none found" };
    ok("E-263 a list decided by hand that gives points up in the week is planted (" + (cost ? sayL(cost) : "none") + ": " + (TC.S ? "GW" + g + " " + TC.S.weekExpected.toFixed(2) + " expected, " + TC.S.orderings[1].mean.toFixed(2) + " with the first choices alone, " + TC.S.weekNow.toFixed(2) + " as is" : TC.e) + "), lodged as written with its own figures",
      !!TC.S && handBad(TC.S, RC2).length === 0 && Math.abs(TC.S.altValue - TC.S.valueNow) > 1e-6, TC.S ? handBad(TC.S, RC2).slice(0, 3).join("; ") : TC.e);
    if (TC.S) claimsRules({ MC: XC, M: ENG.create(XC), C: TC.S, pairs: pairsF, shipped: false }, " — on a list decided by hand that gives points up");
    // a list the game would refuse, or a reader could not follow, stops the build and names the line
    const flagged = Mf.waiverPool().find((p) => p.st !== "a" && p.p === d1.p), theirs = Object.keys(Pf).map((k) => Pf[k]).find((p) => p.p === d1.p && p.do && p.do !== FX.draft.me && p.st === "a");
    const cross = Mf.waiverPool().find((p) => p.st === "a" && p.p !== d1.p), L1 = REC.list, alt = (o) => Object.assign({}, REC, o);
    const NO = [["a flagged player", alt({ list: [[nk(flagged || d1), nk(d1)]] }), /not a fit unowned player/], ["a rival's player", alt({ list: [[nk(theirs || d1), nk(d1)]] }), /not a fit unowned player/],
      ["a drop that is not mine", alt({ list: [[nk(a1[0]), nk(a1[1])]] }), /not on the roster/], ["a player of another position", alt({ list: [[nk(cross), nk(d1)]] }), /not position for position/],
      ["the same player twice", alt({ list: [L1[0], L1[1], L1[0]] }), /asked for twice/], ["a name nobody carries", alt({ list: [["No Such Player|ZZZ", nk(d1)]] }), /names 0 players/],
      ["a line of one name", alt({ list: [[nk(a1[0])]] }), /not a player in and a player out/], ["no line", alt({ list: [] }), /no line/], ["no date", alt({ at: "" }), /no date or no reason/], ["no reason", alt({ why: undefined }), /no date or no reason/]];
    const got = NO.map((q) => { const r = build(AN, withRec(q[1])); return { nm: q[0], ok: r.S === null && /cannot be lodged: /.test(r.e) && q[2].test(r.e), e: r.e || "built" }; });
    ok("E-263 a list that cannot be lodged as written stops the build by name: " + NO.map((q) => q[0]).join(", ") + " (" + got.filter((x) => x.ok).length + " of " + NO.length + ")", !!flagged && !!theirs && !!cross && got.every((x) => x.ok), got.filter((x) => !x.ok).map((x) => x.nm + ": " + x.e).join("; "));
    // it belongs to its own gameweek and to the time before the run: another gameweek's list is not read, and after the run none is
    const T2 = build(AN, withRec(REC, g + 1)), settle = (X) => LP.markProcessed(X), A0 = build(AN, settle(FX)), A1 = build(AN, settle(withRec(REC))), A2 = build(AN, settle(withRec(alt({ list: [[nk(a1[0]), nk(a1[1])]] }))));
    ok("E-263 a list for another gameweek changes nothing, and after the waiver run the gameweek's own list is not read, even one that could no longer be lodged",
      !!T2.S && JSON.stringify(T2.S) === JSON.stringify(T0.S) && !!A0.S && A0.S.phase === "free" && !!A1.S && !!A2.S && JSON.stringify(A1.S) === JSON.stringify(A0.S) && JSON.stringify(A2.S) === JSON.stringify(A0.S), [T2.e, A0.e, A1.e, A2.e].filter(Boolean).join("; "));
    // copies of the builder with the rule broken: the list ignored; the list lodged without the fitness test; the search run on after the list
    const MUT = { ignored: ["    if (!rec) return own;\n", "    return own;\n"], unfit: ["    if (!open.has(a.id)) no(a.n + \" is not \" + o.who);\n", ""], searched: ["for (let it = 0; !given && it < MC_LIST_PASSES; it++) {", "for (let it = 0; it < MC_LIST_PASSES; it++) {"] };
    const AI = mutantAN("handIgnored", MUT.ignored[0], MUT.ignored[1]), AU = mutantAN("handUnfit", MUT.unfit[0], MUT.unfit[1]), AS = mutantAN("handSearched", MUT.searched[0], MUT.searched[1]);
    const rI = AI && LM ? handBad(build(AI, withRec(REC)).S, REC) : [], rU = AU ? build(AU, withRec(NO[0][1])) : { S: null }, rS = AS && LM ? handBad(build(AS, withRec(REC)).S, REC) : [];
    ok("mutation: a builder that ignores the list, one that lodges a flagged player, and one that goes on searching from the list are each caught (" + [rI[0] || "not caught", rU.S ? "the flagged player was lodged" : "not caught", rS[0] || "not caught"].join("; ") + ")",
      !!AI && !!AU && !!AS && rI.length > 0 && !!rU.S && rS.length > 0, "");
  }
}

/* ---------------------------------------------------------------- the two-part Draft sheet (E-203, E-200; 21 Nov 2026)
   After the week's waiver run the sheet is two parts: free agents to sign now, each the best like-for-like swap left on the
   roster the lines above leave, and the locked players worth a claim at the next run. These checks run on clones in both
   phases, so they run whichever phase the shipped data is in. */
/* The fix of 30 Nov 2026, round two: these checks ran on the shipped block with the flag flipped each way. On a block baked
   after the run the flipped "pre-run" copy already holds the run's claims (a week that never existed), and the sign-now
   part can be empty, so every sign-now mutation was skipped. Restated (E-193): MCp is the pre-run block (the shipped one, or
   the settled one with the run, and the free-agent moves after it, taken back out of the league's log); MCs is a settled block whose sign-now part has lines
   whatever the week holds (the shipped one when it has lines, else the pre-run block marked processed); and a settled
   shipped sheet with no sign-now line gets its own rules below (the part is empty because nothing qualifies, and the next
   run's claims are measured from the week they first count to the Draft horizon). */
const SET_BLK = LP.settledLines(MC, ENG, AN, PLAN.draft.pairs);
ok("a settled block whose sign-now part has lines is rebuilt from this one (" + (SET_BLK ? SET_BLK.source + ", " + SET_BLK.sheet.now.length + " lines" : "none could be built") + ")", !!SET_BLK && SET_BLK.sheet.now.length > 0, "", true);
{
  const clone = (processed) => { const X = JSON.parse(JSON.stringify(MC)); X.draft.waiversProcessed = processed; return X; };
  // E-263: MCp is the block without its list decided by hand, so everything below judges the builder's own list, whatever is lodged this week
  const MCp = JSON.parse(JSON.stringify(PRE_BLK.MC)); if (MCp.intel && MCp.intel.claims) delete MCp.intel.claims[String(MCp.gw.next)];
  const MCs = SET_BLK ? SET_BLK.MC : clone(true), Ms = ENG.create(MCs), Mp = ENG.create(MCp), Hs = AN.mcHorizon(Ms, MCs), nx = Hs.next, hz = Hs.dEnd, Ps = Ms.P;
  const S = AN.buildDraftSheet(Ms, MCs, PLAN.draft.pairs, { fitOnly: true });
  const Sp = AN.buildDraftSheet(Mp, MCp, PLAN.draft.pairs, { fitOnly: true }), Cp = AN.buildClaimSheet(Mp, MCp, PLAN.draft.pairs, { fitOnly: true });
  const NEW = ["phase", "now", "next", "heldBack", "valueAfter"], Hp0 = AN.mcHorizon(Mp, MCp);
  /* E-225 restated (E-193): before the run the sheet the app writes is buildClaimSheet's week-first sheet, byte for byte; the
     parity-proven horizon sheet (B7, no weekFirst) is no longer what it writes. */
  const Cwf = AN.buildClaimSheet(Mp, MCp, PLAN.draft.pairs, { fitOnly: true, weekFirst: true });
  ok("before the waiver run buildDraftSheet is buildClaimSheet's week-first sheet, byte for byte, with none of the two-part keys (constraint d, E-225)",
    JSON.stringify(Sp) === JSON.stringify(Cwf) && Sp.rule === "week-first" && NEW.every((k) => !(k in Sp)), "");
  ok("mutation: the horizon sheet (B7, ranked to the Draft horizon) is not the one written before the run", JSON.stringify(Sp) !== JSON.stringify(Cp) && Cp.rule === undefined, "");
  /* E-263: on the shipped block, the list decided by hand (when the week has one) is the sheet, name for name in the order it was written, and
     the builder's list kept beside it is the one the builder gives on the same block without it. A week with none carries no record. */
  if (SHIP_PRE) {
    const Rw = MC.intel && MC.intel.claims ? MC.intel.claims[String(MC.gw.next)] : null, Rs = PRE.claims.record || null, nk = (id) => P[id].n + "|" + P[id].t;
    const listOf = (S0) => JSON.stringify(S0.sheet.map((c) => [nk(c.add), nk(c.drop)])), ownOf = (S0) => JSON.stringify({ list: S0.sheet.map((c) => ({ add: c.add, drop: c.drop })), weekExpected: S0.weekExpected, weekP10: S0.weekP10, weekP90: S0.weekP90, meanValue: S0.meanValue });
    ok("E-263 the shipped claims sheet " + (Rw ? "is the list decided by hand on " + Rw.at + ", name for name in its order (" + Rw.list.map((q) => q[0].split("|")[0] + " for " + q[1].split("|")[0]).join(", ") + "), with the builder's own list and its figures beside it" : "carries no list decided by hand, and says none"),
      Rw ? !!Rs && Rs.at === Rw.at && Rs.why === Rw.why && listOf(PRE.claims) === JSON.stringify(Rw.list) && JSON.stringify(Rs.own) === ownOf(Sp) : Rs === null && JSON.stringify(PRE.claims.sheet) === JSON.stringify(Sp.sheet), "");
    /* E-264 (22 Dec 2026): a list of one line crashed this mutation, and one equal to the builder's own turned it red. On one line its two
       names are exchanged; and the builder's figure beside it is put a hundredth out, whether or not the two lists are the same */
    if (Rw) { const L0 = PRE.claims.sheet, ex = L0.length > 1 ? [L0[1], L0[0]].concat(L0.slice(2)) : [{ add: L0[0].drop, drop: L0[0].add }], same = listOf(PRE.claims) === listOf(Sp);
      ok("mutation: two lines of that list exchanged (its two names, on a list of one), the builder's figure beside it a hundredth out" + (same ? "" : ", or the by-hand list's own figures passed off as the builder's") + ", are caught, each alone",
        listOf({ sheet: ex }) !== JSON.stringify(Rw.list) && JSON.stringify(Object.assign({}, Rs.own, { weekExpected: Rs.own.weekExpected + 0.01 })) !== ownOf(Sp) && (same || ownOf(PRE.claims) !== ownOf(Sp)), "", true); }
  }
  ok("mutation: after the run the same comparison fails, and all five two-part keys are there", JSON.stringify(S) !== JSON.stringify(AN.buildClaimSheet(Ms, MCs, PLAN.draft.pairs, { fitOnly: true })) && NEW.every((k) => k in S), "");
  /* ---- E-225 (the manager's rule of 30 Nov 2026, "GW13 points above all"): the claims sheet before the run, recomputed here
     from the rule and from the rivals' model (M.claimsMC's draws, rebuilt in this suite with the same seed), not with the builder. */
  {
    const g = Hp0.next, hzE = Hp0.dEnd, Pp = Mp.P, fitP = (p) => !!p && p.st === "a", ids0 = Mp.draftRoster().map((p) => p.id);
    const cW = new Map(), wkI = (ids) => { const k = ids.slice().sort((a, b) => a - b).join(","); if (!cW.has(k)) { const x = Mp.bestXI(ids.map((i) => Pp[i]), g); cW.set(k, x ? x.tot : 0); } return cW.get(k); };
    const L = Sp.sheet, F = L.filter((l) => l.kind === "first"), Bk = L.filter((l) => l.kind === "backup");
    const wfx = AN.weekFirstSwaps(Mp, Mp.draftRoster(), Mp.waiverPool().filter(fitP), g, hzE);
    const sameFirst = (FF) => FF.length === wfx.lines.length && wfx.lines.every((w) => FF.some((f) => f.add === w.add && f.drop === w.drop));
    ok("E-225 the first choices are weekFirstSwaps' lines over the fit waiver pool for GW" + g + " (" + F.map((f) => who(Pp[f.add]) + " for " + who(Pp[f.drop])).join(", ") + ")", Sp.rule === "week-first" && sameFirst(F), "");
    if (F.length) { const o2 = Mp.draftRoster().find((x) => x.p === Pp[F[0].add].p && x.id !== F[0].drop && !F.some((f) => f.drop === x.id));
      if (o2) ok("mutation: the first choice paired with another of my players is caught", !sameFirst([Object.assign({}, F[0], { drop: o2.id })].concat(F.slice(1))), ""); }
    // no line lowers the week: each line's GW figure recomputed (a first choice on the roster the earlier first choices leave)
    const lowers = (LL) => { let rf = ids0.slice(); const bad = []; LL.forEach((l) => { const base = l.kind === "first" ? rf : ids0, t = base.map((i) => i === l.drop ? l.add : i), w = wkI(t) - wkI(base);
      if (w < -AN.MC_WEEK_TIE || Math.abs(w - l.gainWeek) > 1e-9 || (l.kind === "backup" && !(w > AN.MC_WEEK_UP))) bad.push(who(Pp[l.add]) + " " + f1(w)); if (l.kind === "first") rf = t; }); return bad; };
    ok("E-225 no line lowers GW" + g + "'s best eleven, and every GW figure is the swap's (" + L.map((l) => (l.gainWeek >= 0 ? "+" : "") + l.gainWeek.toFixed(2)).join(", ") + ")", lowers(L).length === 0, lowers(L).join("; "));
    { const d0 = Mp.draftRoster().filter((x) => x.p !== 1).sort((a, b) => Mp.ep(b, g) - Mp.ep(a, g))[0], a0 = Mp.waiverPool().filter((x) => fitP(x) && x.p === d0.p).sort((a, b) => Mp.ep(a, g) - Mp.ep(b, g))[0];
      if (d0 && a0) { const w0 = wkI(ids0.map((i) => i === d0.id ? a0.id : i)) - wkI(ids0);
        if (w0 < -AN.MC_WEEK_TIE) ok("mutation: a backup that drops my best outfield player for the pool's worst (" + f1(w0) + " in GW" + g + ") is caught", lowers(L.concat([{ add: a0.id, drop: d0.id, kind: "backup", gainWeek: w0 }])).length > 0, ""); } }
    // the rivals' draws, as M.claimsMC draws them (seeded mulberry; activity; each rival's eight best moves to the horizon)
    const runs = Sp.runs;
    ok("E-225 the list is valued over " + runs + " simulated waiver runs at seed " + Sp.seed + " (between 1,500 and 4,000)", runs >= 1500 && runs <= 4000 && Sp.seed === AN.MC_WEEK_SEED, "");
    const LMp = listMeasures(Mp, MCp, g, hzE, runs, Sp.seed), evalL = LMp.evalL;
    const E0 = evalL(L);
    ok("E-225 the list's expected GW" + g + " points, recomputed over the same draws, are the sheet's (" + E0.mean.toFixed(3) + " against " + Sp.weekExpected.toFixed(3) + ")", Math.abs(E0.mean - Sp.weekExpected) < 1e-6, "");
    const landOk = (LL) => LL.every((l) => Math.abs(E0.land[l.add] - l.land) < 1e-9) && Object.keys(Sp.land).length === LL.length && LL.every((l) => Math.abs(Sp.land[l.add] - l.land) < 1e-12);
    ok("E-225 every land probability matches a recount over the same draws (" + L.map((l) => who(Pp[l.add]) + " " + Math.round(100 * l.land) + "%").join(", ") + ")", landOk(L), "");
    if (L.length >= 2 && Math.abs(L[0].land - L[1].land) > 1e-9) ok("mutation: the first two lines' land probabilities exchanged are caught", !landOk([Object.assign({}, L[0], { land: L[1].land }), Object.assign({}, L[1], { land: L[0].land })].concat(L.slice(2))), "");
    // the candidates a backup may be, rebuilt from the rule: fit pool players off the roster, like for like, for a drop on the list or
    // any outfield player of mine, each raising GW g as one swap on today's roster
    const drops = new Set(F.map((f) => f.drop)); Mp.draftRoster().forEach((x) => { if (x.p !== 1) drops.add(x.id); });
    const cands = []; drops.forEach((d) => Mp.waiverPool().forEach((a) => { if (!fitP(a) || a.p !== Pp[d].p || ids0.indexOf(a.id) >= 0) return; if (wkI(ids0.map((i) => i === d ? a.id : i)) - wkI(ids0) > AN.MC_WEEK_UP) cands.push({ add: a.id, drop: d }); }));
    const better = (LL) => { const base = evalL(LL).mean, used = new Set(LL.map((c) => c.add)), up = [];
      if (LL.length < AN.MC_LIST_MAX) cands.filter((c) => !used.has(c.add)).forEach((c) => { const m = evalL(LL.concat([c])).mean; if (m - base > AN.MC_LIST_STEP) up.push("+" + who(Pp[c.add]) + " for " + who(Pp[c.drop]) + " " + (m - base).toFixed(3)); });
      for (let i = 0; i + 1 < LL.length; i++) { const t = LL.slice(), x = t[i]; t[i] = t[i + 1]; t[i + 1] = x; const m = evalL(t).mean; if (m - base > AN.MC_LIST_STEP) up.push("swap " + (i + 1) + "/" + (i + 2) + " " + (m - base).toFixed(3)); }
      return up; };
    const up0 = better(L);
    ok("E-225 no single appended backup (" + cands.length + " candidates) or adjacent swap raises the list's expected GW" + g + " points by more than " + AN.MC_LIST_STEP, up0.length === 0, up0.slice(0, 3).join("; "));
    if (Bk.length && E0.mean - evalL(L.slice(0, -1)).mean > AN.MC_LIST_STEP) ok("mutation: the list without its last backup is caught (re-adding it raises the week)", better(L.slice(0, -1)).length > 0, "");
    // between today's week and every first choice landing (backups for another drop may add on top)
    const tol = 1e-6 + Bk.filter((b) => b.of == null).reduce((t, b) => t + Math.max(0, b.gainWeek), 0);
    const allUp = F.every((f) => f.gainWeek > AN.MC_WEEK_UP), between = (x) => x >= Sp.weekNow - 1e-9 && x <= Sp.weekIfAll + tol;
    let rA = ids0.slice(); F.forEach((f) => { rA = rA.map((i) => i === f.drop ? f.add : i); });
    ok("E-225 GW" + g + " as is " + Sp.weekNow.toFixed(2) + " and with every first choice " + Sp.weekIfAll.toFixed(2) + " are the roster's, and the expected " + Sp.weekExpected.toFixed(2) + " sits between them" + (allUp ? "" : " (not every first choice raises the week: the bound is not asserted)"),
      Math.abs(Sp.weekNow - wkI(ids0)) < 1e-9 && Math.abs(Sp.weekIfAll - wkI(rA)) < 1e-9 && (!allUp || between(Sp.weekExpected)), "");
    if (allUp) ok("mutation: an expected figure above every first choice landing is caught", !between(Sp.weekIfAll + tol + 0.5), "");
    /* ---- E-240 on this block's pre-run sheet: the rules, whatever the week holds (their mutations bite on the frozen block
       below, where there is always something to bite on, E-237) */
    {
      const nmL = (LL) => LL.map((c) => who(Pp[c.add])).join(", ") || "no line";
      const A = fixBeaten(Mp, Sp, g, LMp);
      ok("E-240 (a) no unlisted backup, at any place behind the first choice for its drop (" + A.n + " lists, " + A.direct + " of them directly behind the first choice they back), raises the list's expected GW" + g + " points by more than " + AN.MC_LIST_STEP +
        ", or leaves them level and adds more than " + AN.MC_LIST_HZ_STEP + " to GW" + hzE, A.bad.length === 0, A.bad.slice(0, 2).map((b) => b.text).join("; "));
      const PB = fixPath(Mp, Sp, g, LMp);
      ok("E-240 (b) every list the search took (" + (Sp.path || []).map((st) => st.by + ": " + nmL(st.list)).join(" → ") + ") is one legal move from the last and was taken by the rule: a gameweek step raises GW" + g + " by more than " + AN.MC_LIST_STEP +
        "; a horizon step is level on GW" + g + ", never lowers it by more than " + AN.MC_LIST_STEP + " and adds more than " + AN.MC_LIST_HZ_STEP + " to GW" + hzE, PB.length === 0, PB.slice(0, 2).join("; "));
      // planted: a horizon step to the list one line short, where that lowers the gameweek by more than the step
      { const shorts = L.map((x, i) => L.slice(0, i).concat(L.slice(i + 1))).filter((t) => E0.mean - evalL(t).mean > AN.MC_LIST_STEP);
        if (shorts.length && Array.isArray(Sp.path)) { const t = shorts[0], m = evalL(t), mut = Object.assign({}, Sp, { path: Sp.path.concat([{ by: "horizon", list: t.map((c) => ({ add: c.add, drop: c.drop })), week: m.mean, horizon: m.hz }]) });
          ok("mutation: a horizon step planted on the path that lowers GW" + g + " by " + (E0.mean - m.mean).toFixed(3) + " is caught", fixPath(Mp, mut, g, LMp).some((b) => /lowers GW/.test(b)), ""); }
        else console.log("SKIP mutation: a planted horizon step that lowers the week — no line of this week's list can be taken out at a cost of more than " + AN.MC_LIST_STEP + " (it bites on the frozen block below)"); }
      const LB = fixLabels(Mp, Sp, g, hzE, LMp);
      ok("E-240 every line keeps its labels (first choice, backup for whom, costs later), its figures and its land rate, fit and like for like, the first choices weekFirstSwaps' own", LB.length === 0, LB.slice(0, 2).join("; "));
      const C1 = fixCount(AN, MCp, PLAN.draft.pairs);
      ok("E-240 (c) a second build, on a fresh engine, gives the same bytes as the first (" + JSON.stringify(Sp).length + " characters)", JSON.stringify(C1.S) === JSON.stringify(Sp), "");
      ok("E-240 the lists-tried counts are honest: " + C1.S.tried + " lists scored on GW" + g + " and " + C1.S.triedHorizon + " of them to GW" + hzE + ", each once, counted here at M.claimsMC; no more than " + AN.MC_LIST_PASSES + " passes of at most candidates × (lines + 1) + 2 × lines lists",
        C1.S.tried === C1.week && C1.S.triedHorizon === C1.horizon && C1.twice === 0 && C1.S.triedHorizon <= C1.S.tried && (C1.S.path || []).length - 1 <= AN.MC_LIST_PASSES &&
          C1.S.tried <= 1 + (C1.S.path || []).length * (C1.S.candidates * (AN.MC_LIST_MAX + 1) + 2 * AN.MC_LIST_MAX), C1.week + " / " + C1.horizon + " counted, " + C1.twice + " scored twice");
    }
  }
  /* ---- E-240 on the frozen block of 11 Dec 2026 (qa/fixtures/draft/claims_gw15: the engine block cut to what the claims
     sheet reads, the day's solved pairs, a manifest). The live block changes every week; the block the defect was found on does
     not, so the mutations always have something to bite on (E-237). Every figure printed is computed here from the fixture. */
  {
    const FXD = path.join(__dirname, "fixtures", "draft", "claims_gw15"), rdF = (f) => { try { return fs.readFileSync(path.join(FXD, f), "utf8"); } catch (e) { return null; } };
    const sha1 = (t) => require("crypto").createHash("sha1").update(t).digest("hex"), pj = (t) => { try { return JSON.parse(t); } catch (e) { return null; } };
    const manT = rdF("MANIFEST.json"), blkT = rdF("mc_block.json"), prsT = rdF("pairs.json"), MAN = manT ? pj(manT) : null, FX = blkT ? pj(blkT) : null, pairsF = prsT ? pj(prsT) : null;
    const fxOk = !!MAN && !!FX && Array.isArray(pairsF) && !!MAN.files && !!MAN.files["mc_block.json"] && MAN.files["mc_block.json"].sha1 === sha1(blkT) && !!MAN.files["pairs.json"] && MAN.files["pairs.json"].sha1 === sha1(prsT) &&
      MAN.captured_at === FX.asOf && MAN.next_gameweek === FX.gw.next && FX.draft.waiversProcessed === false && typeof MAN.source === "object" && /^[0-9a-f]{7,40}$/.test(String(MAN.source.commit)) && /^[0-9a-f]{40}$/.test(String(MAN.source.sha1));
    ok("E-240 the frozen block is the one its manifest names (captured " + (MAN ? MAN.captured_at : "?") + ", from commit " + (MAN && MAN.source ? MAN.source.commit : "?") + "; both files match their sha1), a pre-run block", fxOk, "");
    if (fxOk) {
      const Mf = ENG.create(FX), Hf = AN.mcHorizon(Mf, FX), gF = Hf.next, hzF = Hf.dEnd, Pf = Mf.P, OPT = { mc: true, fitOnly: true };
      const nmF = (LL) => LL.map((c) => who(Pf[c.add])).join(", ") || "no line";
      const C1 = fixCount(AN, FX, pairsF), Sf = C1.S, LMf = listMeasures(Mf, FX, gF, hzF, Sf.runs, Sf.seed);
      const A = fixBeaten(Mf, Sf, gF, LMf), PB = fixPath(Mf, Sf, gF, LMf), LB = fixLabels(Mf, Sf, gF, hzF, LMf);
      ok("E-240 on the frozen block the builder lodges " + nmF(Sf.sheet) + " (GW" + gF + " " + A.base.mean.toFixed(4) + ", to GW" + hzF + " " + A.base.hz.toFixed(3) + "), and (a) no unlisted backup at any place behind its first choice (" + A.n + " lists, " + A.direct + " directly behind) beats it",
        Sf.rule === "week-first" && Sf.sheet.length > 0 && A.bad.length === 0 && A.direct > 0, A.bad.slice(0, 2).map((b) => b.text).join("; "));
      ok("E-240 on the frozen block (b) the path (" + (Sf.path || []).map((st) => st.by + ": " + nmF(st.list)).join(" → ") + ") is taken by the rule, step by step, with a horizon step on it; every line keeps its labels",
        PB.length === 0 && LB.length === 0 && (Sf.path || []).some((st) => st.by === "horizon"), PB.concat(LB).slice(0, 2).join("; "));
      // mutation (a): the append-only builder, the defect itself, and the builder with no horizon tie-break
      const mutSheet = (key) => { const An = mutantAN(key, FIX_MUT[key][0], FIX_MUT[key][1]); if (!An) return null; try { return An.buildDraftSheet(ENG.create(FX), FX, pairsF, OPT); } catch (e) { return null; } };
      const Sa = mutSheet("appendOnly"), Aa = Sa ? fixBeaten(Mf, Sa, gF, LMf) : null;
      ok("mutation: the append-only builder (a copy of src/mc_analysis.js that only puts a backup at the end) lodges " + (Sa ? nmF(Sa.sheet) : "nothing: the copy did not load") + " on the frozen block and is caught by (a)" + (Aa && Aa.bad.length ? ": " + Aa.bad.filter((b) => b.direct).concat(Aa.bad)[0].text : ""),
        !!Sa && JSON.stringify(AN.sheetLines(Sa)) !== JSON.stringify(AN.sheetLines(Sf)) && Aa.bad.some((b) => b.direct), Sa ? Aa.bad.length + " lists beat it" : "the copy did not load");
      const St = mutSheet("noTieBreak"), At = St ? fixBeaten(Mf, St, gF, LMf) : null;
      ok("mutation: the builder with no horizon tie-break between lists level on the gameweek lodges " + (St ? nmF(St.sheet) : "nothing: the copy did not load") + " on the frozen block and is caught by (a)",
        !!St && JSON.stringify(AN.sheetLines(St)) !== JSON.stringify(AN.sheetLines(Sf)) && At.bad.some((b) => b.direct), St ? At.bad.length + " lists beat it" : "the copy did not load");
      // the two lists side by side, on both measures
      if (Sa) { const o = LMf.evalL(Sa.sheet), n = A.base;
        ok("E-240 on the frozen block the builder's list is level or better on GW" + gF + " and better to GW" + hzF + " than the append-only builder's: GW" + gF + " " + n.mean.toFixed(4) + " against " + o.mean.toFixed(4) + ", to GW" + hzF + " " + n.hz.toFixed(3) + " against " + o.hz.toFixed(3),
          n.mean >= o.mean - AN.MC_LIST_STEP && n.hz - o.hz > AN.MC_LIST_HZ_STEP, ""); }
      // mutation (b): the tie-break with its gameweek guard taken out
      const Sg = mutSheet("noGuard"), Pg = Sg ? fixPath(Mf, Sg, gF, LMf) : null, low = Pg ? Pg.filter((b) => /is a horizon step that lowers GW/.test(b)) : [];
      ok("mutation: the horizon tie-break without its gameweek guard (a copy that takes the best list to the horizon whatever it does to the week) is caught by (b) on the frozen block" + (low.length ? ": " + low[0] : ""),
        !!Sg && low.length > 0, Sg ? Pg.slice(0, 1).join("") || "its path is clean" : "the copy did not load");
      // (c) determinism, and the counts
      const S2 = AN.buildDraftSheet(ENG.create(FX), FX, pairsF, OPT);
      ok("E-240 (c) on the frozen block two builds on fresh engines give the same bytes (" + JSON.stringify(Sf).length + " characters), and the append-only copy's bytes are not these", JSON.stringify(Sf) === JSON.stringify(S2) && !!Sa && JSON.stringify(Sa) !== JSON.stringify(Sf), "");
      ok("E-240 on the frozen block the lists-tried counts are honest: " + Sf.tried + " lists scored on GW" + gF + ", " + Sf.triedHorizon + " of them to GW" + hzF + ", each once (" + Sf.candidates + " candidate backups, " + ((Sf.path || []).length - 1) + " steps)",
        Sf.tried === C1.week && Sf.triedHorizon === C1.horizon && C1.twice === 0 && Sf.tried <= 1 + (Sf.path || []).length * (Sf.candidates * (AN.MC_LIST_MAX + 1) + 2 * AN.MC_LIST_MAX), C1.week + " / " + C1.horizon + " counted, " + C1.twice + " scored twice");
      { const An = mutantAN("overCount", FIX_MUT.overCount[0], FIX_MUT.overCount[1]), Cm = An ? fixCount(An, FX, pairsF) : null;
        ok("mutation: a copy that counts a list again each time the search meets it reports " + (Cm ? Cm.S.tried : "nothing: the copy did not load") + " lists tried against " + (Cm ? Cm.week : "?") + " scored, and is caught",
          !!Cm && Cm.S.tried !== Cm.week && JSON.stringify(AN.sheetLines(Cm.S)) === JSON.stringify(AN.sheetLines(Sf)), ""); }
      // the horizon sheet (B7, no weekFirst) is not touched by the fix: the mutants write the same one
      { const B7 = JSON.stringify(AN.buildClaimSheet(ENG.create(FX), FX, pairsF, { mc: true, fitOnly: true })), An = mutantAN("appendOnly", FIX_MUT.appendOnly[0], FIX_MUT.appendOnly[1]);
        ok("E-240 the parity-proven horizon sheet (buildClaimSheet without weekFirst) does not pass through the changed search: the append-only copy writes the same sheet, byte for byte",
          !!An && B7 === JSON.stringify(An.buildClaimSheet(ENG.create(FX), FX, pairsF, { mc: true, fitOnly: true })) && JSON.parse(B7).rule === undefined && JSON.parse(B7).path === undefined, ""); }
      /* ---- E-240, planted (the review of 11 Dec 2026). Three clauses of the rule that the frozen block's own figures never
         decide: (i) inside a gameweek step, among the lists that raise the week and sit within MC_LIST_STEP of the best, the
         horizon picks when it is more than MC_LIST_HZ_STEP better; (ii) a horizon step is never taken more than MC_LIST_STEP under
         the highest gameweek mean any list in hand has had (the peak), nor under the first choices alone (the floor); (iii) a
         backup a better one has made redundant is dropped. Each case runs the real builder (or a mutant copy) on the frozen
         block, its real first choices and its real candidate backups, with M.claimsMC answering from a planted table keyed on
         the list (week mean, horizon mean; every unplanted list far below both): the scores are planted, the search and its rule
         are the builder's own. Every planted figure is a judgment chosen to sit either side of the two steps, never a fact. */
      {
        const sgP = (l) => l.map((c) => c.add + ":" + c.drop).join("|"), byP = (S) => (S && Array.isArray(S.path) ? S.path.map((st) => st.by).join(",") : "no path");
        const F0 = (Sf.path && Sf.path[0] ? Sf.path[0].list : []).map((c) => ({ add: c.add, drop: c.drop, kind: "first" }));
        const CB = fixCands(Mf, Sf, gF, LMf).filter((c) => !F0.some((f) => f.add === c.add));
        const W0 = 40, H0 = 260, LOW = [W0 - 10, H0 - 100];   // planted: the first choices' two means, and every unplanted list's
        const plantRun = (An, table) => { const Mx = ENG.create(FX);
          Mx.claimsMC = function (o, q) { const wk = !!q && typeof q.value === "function";
            return { runs: 1, base: 0, res: o.map((x) => { const t = table[sgP(x.list)] || LOW, v = wk ? t[0] : t[1], land = {}; x.list.forEach((c) => { land[c.add] = 0.5; }); return { name: x.name, list: x.list, mean: v, p10: v, p90: v, land: land }; }) }; };
          try { return An.weekFirstClaims(Mx, FX, pairsF, OPT); } catch (e) { return { err: e.message }; } };
        const at = (L, c, k) => { const t = L.slice(); t.splice(k == null ? t.length : k, 0, c); return t; };
        const tbl = (rows) => { const t = {}; rows.forEach((r) => { t[sgP(r[0])] = [r[1], r[2]]; }); return t; };
        const X = CB[0], Y = CB.find((c) => X && c.add !== X.add), Z = CB.find((c) => X && Y && c.add !== X.add && c.add !== Y.add);
        const Yd = F0.length ? CB.find((c) => c.drop === F0[0].drop) : null, Xd = Yd ? CB.find((c) => c.add !== Yd.add) : null;
        const built = F0.length > 0 && !!X && !!Y && !!Z && !!Yd && !!Xd;
        ok("E-240 planted: the cases are built on the frozen block's own first choices (" + nmF(F0) + ") and real candidate backups (" + CB.length + "; " + (Yd ? who(Pf[Yd.add]) + " for the first choice's drop" : "none for the first choice's drop") + ")", built, "");
        if (built) {
          const caseRun = (title, table, want, wantBy, muts) => {
            const S0 = plantRun(AN, table);
            ok("E-240 planted (" + title + "): the builder lodges " + nmF(want) + " by the path " + wantBy + (S0 && S0.sheet ? " (it lodged " + nmF(S0.sheet) + " by " + byP(S0) + ")" : ""),
              !!S0 && !S0.err && Array.isArray(S0.sheet) && sgP(S0.sheet) === sgP(want) && byP(S0) === wantBy, S0 && S0.err ? "threw: " + S0.err : "");
            muts.forEach((mu) => { const An = mutantAN(mu[0], FIX_MUT[mu[0]][0], FIX_MUT[mu[0]][1]), Sm = An ? plantRun(An, table) : null;
              ok("mutation (" + title + "): " + mu[2] + " lodges " + (Sm && Sm.sheet ? nmF(Sm.sheet) + " by " + byP(Sm) : "nothing: the copy did not load") + " and is caught: it is not the rule's " + nmF(want),
                !!Sm && !Sm.err && Array.isArray(Sm.sheet) && sgP(Sm.sheet) !== sgP(want) && sgP(Sm.sheet) === sgP(mu[1]), Sm && Sm.err ? "threw: " + Sm.err : ""); });
          };
          // (i) two inserts raise the week within MC_LIST_STEP of each other, their horizons more than MC_LIST_HZ_STEP apart
          { const A = at(F0, X), B = at(F0, Y);
            caseRun("i, the horizon tie-break inside a gameweek step", tbl([[F0, W0, H0], [A, W0 + 0.100, H0], [B, W0 + 0.098, H0 + 0.2]]), B, "start,gameweek",
              [["noStepTieBreak", A, "the builder with the horizon tie-break inside a gameweek step removed"]]); }
          // (ii) the peak: after a gameweek step and a horizon step, a second horizon step would sit more than MC_LIST_STEP under the peak
          { const A = at(F0, X), B = at(A, Y), C = at(B, Z);
            caseRun("ii, the level guard's peak", tbl([[F0, W0, H0], [A, W0 + 0.100, H0], [B, W0 + 0.096, H0 + 0.1], [C, W0 + 0.092, H0 + 0.2]]), B, "start,gameweek,horizon",
              [["guardInHand", C, "the level guard cut to the list in hand alone"], ["noPeak", C, "the level guard without its peak"]]); }
          // (ii) the floor: a horizon step from the first choices that would sit under the first choices alone
          { const A = at(F0, X);
            caseRun("ii, the level guard's first-choices floor", tbl([[F0, W0, H0], [A, W0 - 0.003, H0 + 0.2]]), F0, "start",
              [["guardInHand", A, "the level guard cut to the list in hand alone"], ["noFloor", A, "the level guard without its first-choices floor"]]); }
          // (iii) a backup made redundant by a better one: X is taken first (level on the week with Y directly behind the first
          // choice, better later), Y then goes in behind the first choice and raises the week, and with Y there X adds nothing to
          // the week and costs later, so dropping X is a horizon step. Q (Y alone) is one insert from the first choices and two
          // moves from X's list, so only the drop move reaches it from the list in hand.
          { const P1 = at(F0, Xd), P2 = at(P1, Yd, 1), Q = P2.filter((c) => c.add !== Xd.add);
            caseRun("iii, the drop move", tbl([[F0, W0, H0], [P1, W0 + 0.100, H0 + 0.3], [Q, W0 + 0.104, H0], [P2, W0 + 0.108, H0 - 0.1]]), Q, "start,gameweek,gameweek,horizon",
              [["noDrop", P2, "the builder with the drop move removed"]]); }
        }
      }
    }
  }
  const lines = (X) => JSON.stringify(AN.sheetLines(X));
  ok("the written lines do not depend on the Monte Carlo option, in either phase",
    lines(AN.buildDraftSheet(Ms, MCs, PLAN.draft.pairs, { mc: true, fitOnly: true })) === lines(S) && lines(AN.buildDraftSheet(Mp, MCp, PLAN.draft.pairs, { mc: true, fitOnly: true })) === lines(Sp), "");

  const fit = (p) => !!p && p.st === "a", MIN = AN.MC_SIGN_MIN_GAIN, PER = AN.MC_SIGN_PER_POS;
  /* The fix of 30 Nov 2026, round three (the review of 6e44476): the rules of the settled sheet are a function of the settled
     block. They run on the block whose sign-now part has lines (SET_BLK) with every mutation; and, when that is not the
     shipped block (a settled week shipped with an empty sign-now part), again on the shipped settled block with every rule
     that needs no sign-now line (the sign-now replay, the roster after the signings, the exhaustive bound, the next run's
     replay with its place and time, both held-back rules), each named " — on the settled block as shipped". The mutations
     that need a line (the pairing, the order, the first signing undone or flagged, a next-run claim dropping a signing's
     drop, the held-back first version) run on the block with lines only (E-193: the rules on this week's figures stay asserted). */
  const settledPart = (MCs, sfx, full) => {
  const Ms = ENG.create(MCs), Hs = AN.mcHorizon(Ms, MCs), nx = Hs.next, hz = Hs.dEnd, Ps = Ms.P;
  const S = AN.buildDraftSheet(Ms, MCs, PLAN.draft.pairs, { fitOnly: true }), ok = (n, c, d, sh) => okBase(n + sfx, c, d, sh);
  /* E-219 restated (E-193; the manager's rule of 30 Nov 2026, "GW13 points above all"): the sign-now lines are no longer the
     largest gain to the horizon; each is, on the roster the lines above leave, the like-for-like swap from every fit free
     agent that raises this gameweek's best eleven most (above 0.01; swaps within 0.005 of that best tied and broken by the
     larger gain to the horizon), or, when nothing raises the week, a swap that leaves it level (within 0.005) and gains at
     least MIN to the horizon; never one that lowers the week by more than 0.005. After the last line nothing qualifies.
     Replayed here from the rule with the engine's bestXI and squadValue, not with the builder. */
  const wkv = (sq, g) => { const x = Ms.bestXI(sq, g); return x ? x.tot : 0; };
  const replay = (ls, roster, pool, g0) => {
    const bad = [], start = new Set(roster.map((p) => p.id)), dropped = new Set(), added = new Set(); let cur = roster.slice();
    const choose = () => {
      const w0 = wkv(cur, g0), h0 = Ms.squadValue(cur, g0, hz, false), c = [];
      cur.forEach((d, i) => { if (!start.has(d.id) || dropped.has(d.id)) return;
        pool.forEach((a) => { if (a.p !== d.p || added.has(a.id) || start.has(a.id)) return;
          const t = cur.slice(); t[i] = a; const dW = wkv(t, g0) - w0; if (dW < -0.005) return; c.push({ a, d, dW, dH: Ms.squadValue(t, g0, hz, false) - h0 }); }); });
      if (!c.length) return null;
      const mW = Math.max.apply(null, c.map((x) => x.dW));
      const from = mW > 0.01 ? c.filter((x) => x.dW >= mW - 0.005) : c.filter((x) => Math.abs(x.dW) <= 0.005 && x.dH >= MIN);
      return from.reduce((m, x) => !m || x.dH > m.dH ? x : m, null);
    };
    ls.forEach((l, i) => {
      const a = Ps[l.add], d = cur.find((x) => x.id === l.drop), best = choose();
      if (!a || !d || a.p !== d.p) { bad.push("line " + (i + 1) + " is not like for like on the roster"); return; }
      if (!best || best.a.id !== l.add || best.d.id !== l.drop || Math.abs(best.dH - l.gain) > 1e-9 || (l.gainWeek !== undefined && Math.abs(best.dW - l.gainWeek) > 1e-9))
        bad.push("line " + (i + 1) + " " + who(a) + " for " + who(d) + " (week " + f1(l.gainWeek) + ", horizon " + f1(l.gain) + ") is not the week-first swap left" + (best ? " (" + who(best.a) + " for " + who(best.d) + " week " + f1(best.dW) + ", horizon " + f1(best.dH) + ")" : " (none qualifies)"));
      if (l.kind !== undefined || l.of !== undefined) bad.push("line " + (i + 1) + " carries a claims-sheet kind");
      added.add(l.add); dropped.add(l.drop); cur = cur.map((x) => x === d ? a : x);
    });
    const more = choose();
    if (more) bad.push("after the last line " + who(more.a) + " for " + who(more.d) + " still qualifies (week " + f1(more.dW) + ", horizon " + f1(more.dH) + ")");
    return { bad, after: cur };
  };
  const roster = Ms.draftRoster(), fa = Ms.freeAgents().filter(fit), locked = Ms.lockedFreeAgents().filter(fit);
  const r1 = replay(S.now, roster, fa, nx);
  ok("sign now (" + S.now.length + " lines): each is the week-first like-for-like swap left from every fit free agent (this gameweek first, the horizon breaking ties, never lowering the week), and none is left after the last",
    r1.bad.length === 0 && S.now.every((l) => fit(Ps[l.add]) && Ps[l.add].ds === "a"), r1.bad.slice(0, 3).join("; "));
  ok("the roster after the signings (" + f1(S.valueAfter) + ") is today's (" + f1(S.valueNow) + ") plus the lines' gains",
    Math.abs(S.valueAfter - S.valueNow - S.now.reduce((t, l) => t + l.gain, 0)) < 1e-6 && Math.abs(S.valueAfter - Ms.squadValue(r1.after, nx, hz, false)) < 1e-6, "");
  if (full && S.now.length) {
    const other = roster.find((x) => x.p === Ps[S.now[0].add].p && x.id !== S.now[0].drop);
    const mut = [Object.assign({}, S.now[0], { drop: other.id })].concat(S.now.slice(1));
    ok("mutation: the first line paired with another of my players (E-200's pairing) is caught by the replay", replay(mut, roster, fa, nx).bad.length > 0, replay(mut, roster, fa, nx).bad.slice(0, 1).join(""));
  }
  if (full && S.now.length >= 2 && Math.abs(S.now[0].gainWeek - S.now[1].gainWeek) > 0.006) {
    const swp = [S.now[1], S.now[0]].concat(S.now.slice(2));
    ok("mutation: the first two lines in the other order (the horizon's order, not the week's) are caught", replay(swp, roster, fa, nx).bad.length > 0, "");
  }

  // the week the rule puts first, against an exhaustive search: every like-for-like fifteen from my roster and the top PER
  // fit free agents a position by this gameweek's points, scored as bestXI scores an eleven; the signings' week must come
  // within MIN of the best of them (E-219, restated from the horizon search the old rule was held to)
  const groupsOf = (k) => {
    const cands = roster.filter((p) => p.p === k).concat(fa.filter((p) => p.p === k).map((p) => ({ p, v: Ms.ep(p, nx) })).sort((a, b) => b.v - a.v).slice(0, PER).map((x) => x.p));
    const ev = cands.map((p) => Ms.ep(p, nx)), n = cands.length, r = { 1: 2, 2: 5, 3: 5, 4: 3 }[k], out = [];
    const pick = (from, chosen) => {
      if (chosen.length === r) { const v = chosen.map((i) => ev[i]).sort((a, b) => b - a), c = [0]; v.forEach((x) => c.push(c[c.length - 1] + x)); out.push({ ids: chosen.map((i) => cands[i].id), pre: c }); return; }
      for (let i = from; i <= n - (r - chosen.length); i++) pick(i + 1, chosen.concat([i]));
    };
    pick(0, []);
    const keep = []; out.sort((a, b) => b.pre[r] - a.pre[r]);
    out.forEach((g) => { if (!keep.some((h) => h.pre.every((x, j) => x >= g.pre[j] - 1e-12))) keep.push(g); });
    return keep;
  };
  const GK = groupsOf(1), DF = groupsOf(2), MD = groupsOf(3), FW = groupsOf(4), FORM = ENG.FORMATIONS;
  let bestV = -Infinity;
  GK.forEach((g) => DF.forEach((d) => MD.forEach((m) => FW.forEach((f) => {
    let b = -Infinity; FORM.forEach(([x, y, z]) => { const t = d.pre[x] + m.pre[y] + f.pre[z]; if (t > b) b = t; });
    if (g.pre[1] + b > bestV) bestV = g.pre[1] + b;
  }))));
  const weekAfter = wkv(r1.after, nx);
  ok("the signings' GW" + nx + " eleven (" + f2(weekAfter) + ") is within +" + MIN + " of an exhaustive search over " + GK.length + "×" + DF.length + "×" + MD.length + "×" + FW.length + " like-for-like fifteens on that week (" + f2(bestV) + ")",
    isFinite(bestV) && bestV - weekAfter < MIN, "");
  if (full && S.now.length && S.now[0].gainWeek >= MIN + 0.01) {
    const undone = r1.after.map((p) => p.id === S.now[0].add ? Ps[S.now[0].drop] : p);
    ok("mutation: with the first signing undone the same comparison fires", bestV - wkv(undone, nx) >= MIN, "");
  }

  // the next run: locked, fit players, from the gameweek after this one, on the roster the signings leave; its time and
  // the manager's place are the league's own
  const run = nx + 1, ev = (MCs.draft.events || {})[String(run)] || {}, order = Ms.waiverOrder();
  if (run <= hz && typeof ev.wv === "string") {
    const r2 = replay(S.next.claims, r1.after, locked, run);
    ok("next waiver run (" + S.next.claims.length + " claims): each is a fit locked player, the best claim left from GW" + run + " on the roster the signings leave",
      r2.bad.length === 0 && S.next.claims.every((l) => fit(Ps[l.add]) && Ps[l.add].ds === "l"), r2.bad.slice(0, 3).join("; "));
    // E-205 (21 Nov 2026): the place is the range the table after GW(run-1) allows, not today's waiver_pick
    const pr = AN.waiverPlaceRange(MCs, run);
    ok("the next run is GW" + run + " at the league's waiver time, and the place is the range the table after GW" + (run - 1) + " allows (" + S.next.placeMin + " to " + S.next.placeMax + " of " + S.next.of + ")",
      S.next.gw === run && S.next.wv === ev.wv && !!pr && S.next.placeMin === pr.min && S.next.placeMax === pr.max && S.next.orderAfter === run - 1 &&
        S.next.placeKnown === true && S.next.of === order.length && !("place" in S.next), "");
    if (full && S.now.length && S.next.claims.length) {
      const mut = [Object.assign({}, S.next.claims[0], { drop: S.now[0].drop })].concat(S.next.claims.slice(1));
      ok("mutation: a next-run claim that drops a player a signing has already dropped is caught", replay(mut, r1.after, locked, run).bad.length > 0, "");
    }
  } else ok("after the re-draft there is no next run on the sheet", S.next === null, "");
  const inParts = new Set(S.now.map((l) => l.add).concat(S.next ? S.next.claims.map((l) => l.add) : []));
  ok("every held-back player is flagged and in neither part (" + S.heldBack.map((h) => who(Ps[h.add]) + " " + h.status).join(", ") + ")",
    S.heldBack.every((h) => Ps[h.add] && Ps[h.add].st !== "a" && !inParts.has(h.add)), "");
  // E-205: each is priced on the roster BOTH parts leave, from the week he could arrive, and listed only while he adds MIN
  let lastR = r1.after.slice();
  if (S.next) S.next.claims.forEach((l) => { lastR = lastR.map((p) => (p.id === l.drop ? Ps[l.add] : p)); });
  const heldRule = (H, roster) => H.every((h) => {
    const best = Ms.draftMoves(roster, h.from, hz, { pool: [Ps[h.add]] })[0];
    return !!best && best.drop.id === h.drop && Math.abs(best.gain - h.gain) < 1e-9 && h.gain >= MIN && roster.some((p) => p.id === h.drop) && h.from <= hz;
  });
  ok("every held-back player is priced on the roster both parts leave, from the week he could arrive, and adds at least +" + MIN,
    heldRule(S.heldBack, lastR), S.heldBack.map((h) => who(Ps[h.add]) + " for " + who(Ps[h.drop]) + " " + f2(h.gain) + " from GW" + h.from).join(", "));
  if (full && S.heldBack.length && S.next && S.next.claims.length) {
    const first = S.heldBack.map((h) => { const b = Ms.draftMoves(r1.after, h.from, hz, { pool: [Ps[h.add]] })[0]; return Object.assign({}, h, { drop: b ? b.drop.id : h.drop, gain: b ? b.gain : h.gain }); });
    const differs = first.some((h, i) => h.drop !== S.heldBack[i].drop);
    if (differs) ok("mutation: held-back players priced on the roster part one leaves (the first version) fail the rule", !heldRule(first, lastR), "");
  }
  if (full) {
    const firstId = S.now.length ? S.now[0].add : null, MCf = JSON.parse(JSON.stringify(MCs)); MCf.players.forEach((p) => { if (p.id === firstId) { p.st = "d"; p.cop = 75; } });
    const Mf = ENG.create(MCf), Sf = AN.buildDraftSheet(Mf, MCf, PLAN.draft.pairs, { fitOnly: true });
    ok("mutation: flag the first signing and he leaves the sign-now lines", !!firstId && !Sf.now.some((l) => l.add === firstId), firstId ? "" : "no sign-now line");
  }
  };
  settledPart(MCs, "", true);
  /* E-315 (31 Dec 2026): the signings can be decided by hand (intel.signings), and an empty list says sign nobody. The rule is held on the block without
     that list; the list itself is held here: name for name in its order, with the file's date and reason, and the rule's own lines kept beside it as the
     rule gives them on the same block. A gameweek with none carries no record. */
  const MCr = LP.byRule(MC);
  if (MC.draft.waiversProcessed === true && JSON.stringify(MCs) !== JSON.stringify(MCr)) settledPart(MCr, " — on the settled block as shipped", false);
  if (MC.draft.waiversProcessed === true && PRE.claims.phase === "free") {
    const Rw = MC.intel && MC.intel.signings ? MC.intel.signings[String(MC.gw.next)] || null : null, nk = (id) => P[id].n + "|" + P[id].t, cp = (x) => JSON.parse(JSON.stringify(x));
    const Own = AN.buildDraftSheet(ENG.create(MCr), MCr, PLAN.draft.pairs, { mc: true, fitOnly: true });
    const signsBad = (C0) => { const R0 = C0.signRecord || null, bad = [];
      if (!Rw) { if (R0) bad.push("a record with no list behind it"); if (JSON.stringify(C0.now) !== JSON.stringify(Own.now)) bad.push("the lines are not the rule's"); return bad; }
      if (!R0) return ["no record of the list decided by hand"];
      if (R0.at !== Rw.at || R0.why !== Rw.why) bad.push("not the file's date and reason");
      if (JSON.stringify(C0.now.map((x) => [nk(x.add), nk(x.drop)])) !== JSON.stringify(Rw.list)) bad.push("the lines are not the list, in its order");
      if (JSON.stringify(R0.own) !== JSON.stringify(Own.now)) bad.push("the rule's own lines beside it are not the rule's");
      return bad; };
    ok("E-315 the sign-now part as shipped " + (Rw ? "is the list decided by hand on " + Rw.at + " (" + (Rw.list.map((q) => q[0].split("|")[0] + " for " + q[1].split("|")[0]).join(", ") || "sign nobody") + "), with the rule's own " + Own.now.length + " beside it" : "is the rule's own, and carries no record"),
      signsBad(PRE.claims).length === 0, signsBad(PRE.claims).join("; "));
    const X1 = cp(PRE.claims), X2 = cp(PRE.claims), X3 = cp(PRE.claims); X1.signRecord = Object.assign({}, X1.signRecord || { why: "planted", own: [] }, { at: "1 Jan 2020, 09:00 SAST" });
    X2.now = X2.now.concat([{ add: M.freeAgents()[0].id, drop: M.draftRoster()[0].id }]); if (X3.signRecord) X3.signRecord.own = X3.signRecord.own.concat([{ add: 1, drop: 2 }]); else X3.now = X3.now.concat([{ add: 1, drop: 2 }]);
    ok("E-315 mutation: another date, one line more than the list, and one line more in the rule's own are each caught", [X1, X2, X3].every((X) => signsBad(X).length > 0), [X1, X2, X3].map((X) => signsBad(X)[0] || "not caught").join("; "));
  }
  // the order rule itself, on fixtures: bottom on 7 against 9 in an unplayed match is 1st or 2nd; with every match played
  // it is exact, a tie on points broken by points for; a match in the run's own gameweek does not count
  {
    const fx = (st, ms) => ({ draft: { me: "Y", standings: st, matches: ms } });
    const ST = [{ name: "A", pts: 24, pf: 508 }, { name: "B", pts: 12, pf: 418 }, { name: "U", pts: 9, pf: 399 }, { name: "Y", pts: 7, pf: 405 }];
    const open = [{ gw: 11, a: "Y", b: "U", fin: false }, { gw: 11, a: "A", b: "B", fin: false }];
    const done = open.map((m) => Object.assign({}, m, { fin: true }));
    const r = AN.waiverPlaceRange(fx(ST, open), 12);
    ok("waiverPlaceRange: last on 7 against 9 in an unplayed match is 1st or 2nd of 4 (" + JSON.stringify(r) + ")", !!r && r.min === 1 && r.max === 2 && r.of === 4 && r.after === 11 && r.open === 2, "");
    const r2 = AN.waiverPlaceRange(fx(ST, done), 12);
    ok("waiverPlaceRange: with every match played the place is exact", !!r2 && r2.min === 1 && r2.max === 1, JSON.stringify(r2));
    const tie = (pfU) => AN.waiverPlaceRange(fx(ST.map((x) => (x.name === "U" ? Object.assign({}, x, { pts: 7, pf: pfU }) : x)), done), 12);
    ok("waiverPlaceRange: level on points with every match played, points for decides (U ahead on 410: 1st; U behind on 400: 2nd)",
      tie(410).min === 1 && tie(410).max === 1 && tie(400).min === 2 && tie(400).max === 2, JSON.stringify([tie(410), tie(400)]));
    ok("waiverPlaceRange: a match in the run's own gameweek does not move the place",
      JSON.stringify(AN.waiverPlaceRange(fx(ST, open.concat([{ gw: 12, a: "Y", b: "A", fin: false }])), 12)) === JSON.stringify(r), "");
    ok("mutation: today's waiver_pick as the place (1 and 1) is not the range", !(r.min === 1 && r.max === 1), "");
    ok("waiverPlaceRange: no standings for the manager gives null", AN.waiverPlaceRange(fx(ST.filter((x) => x.name !== "Y"), open), 12) === null, "");
  }

  /* The sheet after the run, beyond the block above, replayed from the rule with each block's engine, not with the builder:
     (A) a settled week shipped with an empty sign-now part (30 Nov 19:17Z: no swap raises GW13) is the rule's answer, proved
         by an independent search, and the search is shown not to be vacuous on the roster as it stood before the run;
     (B) the next run's claims are measured from the week they first count (GW<next+1>) to the Draft horizon, on a settled
         sheet whose next-run part has lines whatever the week holds: the shipped one when it has them, else a copy of the
         settled block above with its sign-now players locked (dropped since the last run), as the builder's own call writes it. */
  const engineOf = (X) => {
    const Mt = ENG.create(X), Ht = AN.mcHorizon(Mt, X), hT = Ht.dEnd, Pt = Mt.P;
    const wkT = (sq, g) => { const x = Mt.bestXI(sq, g); return x ? x.tot : 0; };
    // the same week-first choice as `replay` above, on this block's engine
    const chooseT = (cur, start, pool, g0, used) => {
      const w0 = wkT(cur, g0), h0 = Mt.squadValue(cur, g0, hT, false), c = [];
      cur.forEach((d, i) => { if (!start.has(d.id) || used.drop.has(d.id)) return;
        pool.forEach((a) => { if (a.p !== d.p || used.add.has(a.id) || start.has(a.id)) return;
          const t = cur.slice(); t[i] = a; const dW = wkT(t, g0) - w0; if (dW < -0.005) return; c.push({ a, d, dW, dH: Mt.squadValue(t, g0, hT, false) - h0 }); }); });
      if (!c.length) return null;
      const mW = Math.max.apply(null, c.map((x) => x.dW));
      const from = mW > 0.01 ? c.filter((x) => x.dW >= mW - 0.005) : c.filter((x) => Math.abs(x.dW) <= 0.005 && x.dH >= MIN);
      return from.reduce((m, x) => !m || x.dH > m.dH ? x : m, null);
    };
    const replayT = (ls, roster0, pool, g0) => {
      const bad = [], start = new Set(roster0.map((p) => p.id)), used = { add: new Set(), drop: new Set() }; let cur = roster0.slice();
      ls.forEach((l, i) => { const a = Pt[l.add], d = cur.find((x) => x.id === l.drop), b = chooseT(cur, start, pool, g0, used);
        if (!a || !d || a.p !== d.p) { bad.push("line " + (i + 1) + " is not like for like on the roster"); return; }
        if (!b || b.a.id !== l.add || b.d.id !== l.drop || Math.abs(b.dH - l.gain) > 1e-9 || Math.abs(b.dW - l.gainWeek) > 1e-9)
          bad.push("line " + (i + 1) + " " + who(a) + " for " + who(d) + " is not the week-first swap from GW" + g0 + (b ? " (" + who(b.a) + " for " + who(b.d) + ")" : " (none qualifies)"));
        used.add.add(l.add); used.drop.add(l.drop); cur = cur.map((x) => x === d ? a : x); });
      const more = chooseT(cur, start, pool, g0, used);
      if (more) bad.push("after the last line " + who(more.a) + " for " + who(more.d) + " still qualifies from GW" + g0);
      return { bad, after: cur };
    };
    return { M: Mt, g: Ht.next, hz: hT, P: Pt, replayT: replayT, roster: Mt.draftRoster(), fa: Mt.freeAgents().filter(fit), lock: Mt.lockedFreeAgents().filter(fit) };
  };
  // (A) the empty sign-now part as shipped
  const RULED = PRE.claims.signRecord ? PRE.claims.signRecord.own : PRE.claims.now;   // E-315: the rule's own lines, also under a list decided by hand
  if (MC.draft.waiversProcessed === true && PRE.claims.phase === "free" && !RULED.length) {
    const T = PRE.claims, K = engineOf(MC);
    let nPairs = 0; K.roster.forEach((d) => K.fa.forEach((a) => { if (a.p === d.p) nPairs++; }));
    const t1 = K.replayT(RULED, K.roster, K.fa, K.g);
    ok("the sign-now part as shipped is empty because nothing qualifies: no fit free agent (" + K.fa.length + ", " + nPairs + " like-for-like swaps) raises GW" + K.g + "'s best eleven, or keeps it level and adds +" + MIN + " to GW" + K.hz + ", and the sheet's counts are those",
      t1.bad.length === 0 && !!T.checked && T.checked.agents === K.fa.length && T.checked.pairs === nPairs, t1.bad.slice(0, 2).join("; ") + " " + JSON.stringify(T.checked));
    // mutation: on the roster as it stood before the run, with the run's landed claims back in the pool (the pre-run block), the
    // same search finds a swap, so the empty answer above is a finding, not a search that cannot find anything
    // (when that week's pool holds no swap either, a copy with one fit free agent raised above every player of his position
    // in GW<next> is searched instead, and the search must find him: the mutation bites whatever the week holds, E-193)
    const Xr = LP.markProcessed(PRE_BLK.MC), Kr0 = engineOf(Xr), tm0 = Kr0.replayT([], Kr0.roster, Kr0.fa, Kr0.g);
    const pl = tm0.bad.length ? null : LP.plantQualifier(Xr, ENG, Kr0.g, "a"), Kr = pl ? engineOf(pl.MC) : Kr0, tm = pl ? Kr.replayT([], Kr.roster, Kr.fa, Kr.g) : tm0;
    ok("mutation: on the roster before the run, with the run's claims back in the pool" + (pl ? " and " + who(Kr.P[pl.id]) + " planted above every player of his position in GW" + Kr.g : "") + ", the same search finds a swap (an empty part there is caught)",
      PRE_BLK.rewound && tm.bad.length > 0 && (!pl || tm.bad[0].indexOf(who(Kr.P[pl.id])) >= 0), tm.bad.slice(0, 1).join(""));
  }
  // (B) the next run's claims
  {
    const shipNext = MC.draft.waiversProcessed === true && PRE.claims.next && PRE.claims.next.claims.length > 0;
    let Xn = null, Sn = null, how = "";
    if (shipNext) { Xn = MC; Sn = PRE.claims; how = "the sheet as shipped"; }
    else if (SET_BLK) {
      Xn = JSON.parse(JSON.stringify(SET_BLK.MC)); const lockIds = new Set(SET_BLK.sheet.now.map((l) => l.add));
      Xn.players.forEach((p) => { if (lockIds.has(p.id)) p.ds = "l"; });
      how = "a copy of the settled block above with its " + lockIds.size + " sign-now players locked";
      // claims are required only once a fit locked player is shown to qualify from the run week on the roster the signings
      // leave; when none does, one fit outfield player is locked and raised above every player of his position in that week
      Sn = AN.buildDraftSheet(ENG.create(Xn), Xn, PLAN.draft.pairs, { fitOnly: true });
      const K0 = engineOf(Xn), t0 = K0.replayT([], K0.replayT(Sn.now, K0.roster, K0.fa, K0.g).after, K0.lock, K0.g + 1);
      if (!t0.bad.length) { const pl = LP.plantQualifier(Xn, ENG, K0.g + 1, "l");
        if (pl) { Xn = pl.MC; Sn = AN.buildDraftSheet(ENG.create(Xn), Xn, PLAN.draft.pairs, { fitOnly: true }); how += ", and " + who(K0.P[pl.id]) + " locked and planted above every player of his position in GW" + (K0.g + 1); } }
    }
    const K = Xn ? engineOf(Xn) : null, runN = K ? K.g + 1 : NaN, evN = Xn ? ((Xn.draft.events || {})[String(runN)] || {}) : {};
    if (K && runN <= K.hz && typeof evN.wv === "string") {
      const t1 = K.replayT(Sn.now, K.roster, K.fa, K.g), t2 = K.replayT(Sn.next ? Sn.next.claims : [], t1.after, K.lock, runN), NC = Sn.next ? Sn.next.claims : [];
      ok("the next run's claims on " + how + " (" + NC.length + ": " + NC.map((l) => who(K.P[l.add]) + " for " + who(K.P[l.drop]) + " GW" + runN + " " + f2(l.gainWeek) + ", to GW" + K.hz + " " + f2(l.gain)).join("; ") + ") are measured from GW" + runN + ", the week they first count, to the Draft horizon, on the roster the " + Sn.now.length + " signings leave",
        Sn.next.gw === runN && NC.length > 0 && t1.bad.length === 0 && t2.bad.length === 0 && NC.every((l) => fit(K.P[l.add]) && K.P[l.add].ds === "l"), t1.bad.concat(t2.bad).slice(0, 2).join("; "));
      const tw = K.replayT(NC, t1.after, K.lock, K.g);
      ok("mutation: the same claims measured from GW" + K.g + " (this week, when they cannot count) are caught", NC.length > 0 && tw.bad.length > 0, tw.bad.slice(0, 1).join(""));
      const q = NC[0], o2 = q ? t1.after.find((x) => x.p === K.P[q.add].p && x.id !== q.drop) : null;
      ok("mutation: the first next-run claim paired with another of my players is caught", !!o2 && K.replayT([Object.assign({}, q, { drop: o2.id })].concat(NC.slice(1)), t1.after, K.lock, runN).bad.length > 0, "");
      if (Sn.now.length) ok("mutation: a next-run claim that drops a player a signing has already dropped is caught",
        K.replayT([Object.assign({}, q, { drop: Sn.now[0].drop })].concat(NC.slice(1)), t1.after, K.lock, runN).bad.length > 0, "");
    } else ok("after the re-draft there is no next run on the sheet", !Sn || Sn.next === null, Xn ? "" : "no settled block to read");
  }
}

/* ---------------------------------------------------------------- trades */
{
  const T = AN.tradeGroups(AN.findTrades(M, MC)), Q = AN.MC_TRADE, all = T.both.concat(T.ask);
  ok("data/pre.json's trades are this search's, both-gain first (" + T.both.length + " both gain, " + T.ask.length + " ask)", JSON.stringify(PRE.trades) === JSON.stringify(T), "");
  ok("every trade meets the thresholds: I gain at least " + Q.mine + ", they lose no more than " + Math.abs(Q.theirsFloor) + ", and both-gain means they gain more than " + Q.both,
    all.every((t) => t.mine >= Q.mine && t.theirs >= Q.theirsFloor && t.both === t.theirs > Q.both), "");
}

/* ---------------------------------------------------------------- price watch */
{
  const w0 = PLAN.plan.weeks[0], bank = PLAN.replay.weeks[0].bank, st = M.priceStress(w0.squad, w0.in, w0.out, bank, next, cEnd, MC.classic.sell);
  ok("the price-watch shortfall is never negative (GW" + w0.gw + ": " + st.risers.length + " planned buys under rise pressure, " + st.fallers.length + " sales under fall pressure, bank £" + f1(bank) + "m from PLAN.replay, need £" + f1(st.need) + "m)",
    st.need >= 0 && typeof bank === "number", "");
  const fx = st.fix, sq = w0.squad.map((i) => P[i]);
  ok("a suggested budget fix is like for like, frees enough and keeps the club cap (" + (fx ? who(P[fx.out]) + " → " + who(P[fx.inn]) + " saves £" + fx.saves + "m" : "none needed") + ")",
    !fx || (P[fx.out].p === P[fx.inn].p && fx.saves + 1e-9 >= st.need && w0.squad.indexOf(fx.inn) < 0 && clubOver(sq.map((p) => (p.id === fx.out ? P[fx.inn] : p))).length === 0), "");
}

/* ---------------------------------------------------------------- the Draft sheet as text for a reply (E-232, E-233)
   A reply once read the sheet's `gain` (to the re-draft) as the coming gameweek and `gainWeek` as the horizon. The rule:
   pipeline/sheet_text.cjs prints every figure under a label naming the gameweeks it covers, and each labelled number is
   the engine's own for those gameweeks, on the roster the sheet measures that line on: after the run each line on the
   roster the lines above leave; before it a first choice on the roster the first choices above leave and a backup on
   the roster as it is. Checked on the block's own sheet, on a planted sign-now line, and on a planted claims sheet (two
   first choices, the second measured after the first, and a backup), by recomputing the figures from the roster. A copy of
   the tool with the two columns crossed is caught in both phases, a second first choice measured on today's roster is
   caught where the two interact, and no land figure is printed. */
{
  const STP = path.join(ROOT, "pipeline", "sheet_text.cjs"), ST = require(STP), roster0 = M.draftRoster();
  const wkOf = (sq, g) => (M.bestXI(sq, g) || { tot: 0 }).tot, swap = (sq, add, drop) => sq.map((q) => (q.id === drop ? P[add] : q));
  // a line's figures from the engine: the week it first counts, from that week to the re-draft, and to the month's end, on the roster before it
  const truth = (sq, l, g) => { const t = swap(sq, l.add, l.drop), mEnd = ST.monthEnd(MC, g, dEnd), val = (x, to) => M.squadValue(x, g, to, false);
    return { week: wkOf(t, g) - wkOf(sq, g), end: val(t, dEnd) - val(sq, dEnd), month: mEnd === null ? null : val(t, mEnd) - val(sq, mEnd), mEnd }; };
  const num = (text, label) => { const k = text.indexOf(" \u00b7 " + label + " "); if (k < 0) return null; const m = /^([+\u2212])(\d+\.\d\d)/.exec(text.slice(k + label.length + 4)); return m ? (m[1] === "+" ? 1 : -1) * Number(m[2]) : null; };
  const near = (x, y) => x !== null && Math.abs(x - y) < 0.0051;
  const verdict = (tool, pre, sq0) => {   // every row of the printed sheet against the engine, each on the roster the sheet measures it on
    const T = tool.sheetText(pre, MC, ENG); if (!T.ok) return { ok: false, why: T.why, n: 0, bad: [] };
    let sq = sq0.slice(); const bad = [];
    T.rows.forEach((r) => {
      const g = r.gw, base = r.part === "claim" && r.kind === "backup" ? sq0 : sq, tr = truth(base, r, g);
      const w = num(r.text, "gain in GW" + g), e = num(r.text, g === dEnd ? "gain to the re-draft, GW" + dEnd + " alone" : "gain GW" + g + " to GW" + dEnd);
      const hasM = r.figures.some((f) => f.field === "gainMonth"), mo = hasM ? num(r.text, "gain in the FPL month, GW" + g + (tr.mEnd > g ? " to GW" + tr.mEnd : " alone")) : null;
      if (!(near(w, tr.week) && near(e, tr.end) && (!hasM || (tr.mEnd !== null && tr.mEnd !== dEnd && near(mo, tr.month)))))
        bad.push(r.text + " | engine: week " + f2(tr.week) + " · to GW" + dEnd + " " + f2(tr.end) + (hasM ? " · month " + (tr.month === null ? "?" : f2(tr.month)) : ""));
      if (!(r.part === "claim" && r.kind === "backup")) sq = swap(sq, r.add, r.drop);
    });
    return { ok: bad.length === 0, n: T.rows.length, bad, lines: T.lines, rows: T.rows };
  };
  const line = (sq, add, drop, g, extra) => { const tr = truth(sq, { add, drop }, g); return Object.assign({ add, drop, gainWeek: tr.week, gain: tr.end }, tr.month !== null ? { gainMonth: tr.month } : {}, extra || {}); };
  const pool = M.waiverPool().filter((q) => q.st === "a" && !roster0.some((r) => r.id === q.id));
  // the best like-for-like swap whose week and horizon figures differ, so a crossed copy cannot pass by luck
  const bestOn = (sq, skipAdd, skipDrop, pos) => { let b = null; sq.forEach((d) => pool.forEach((x) => { if (x.p !== d.p || (pos && d.p !== pos) || skipAdd.indexOf(x.id) >= 0 || skipDrop.indexOf(d.id) >= 0 || !roster0.some((r) => r.id === d.id)) return;
      const tr = truth(sq, { add: x.id, drop: d.id }, next); if (Math.abs(tr.week - tr.end) > 0.05 && (!b || tr.end > b.tr.end)) b = { add: x.id, drop: d.id, tr }; })); return b; };
  const one = bestOn(roster0, [], [], null);
  const planted = one ? { claims: { phase: "free", checked: { agents: pool.length, pairs: 0 }, now: [line(roster0, one.add, one.drop, next)], next: null } } : null;
  // the planted claims sheet: a first choice, a second first choice in the same position measured after it, and a backup for the first
  const rf = one ? swap(roster0, one.add, one.drop) : null, two = one ? bestOn(rf, [one.add], [one.drop], P[one.add].p) : null;
  const bk = one ? pool.filter((x) => x.p === P[one.add].p && x.id !== one.add && (!two || x.id !== two.add))[0] : null;
  const claimsPre = (secondBase) => (one && two && bk ? { claims: { phase: "claims", land: { [one.add]: 1, [two.add]: 0.004 }, sheet: [
    line(roster0, one.add, one.drop, next, { kind: "first" }), line(secondBase, two.add, two.drop, next, { kind: "first" }), line(roster0, bk.id, one.drop, next, { kind: "backup", of: one.add })] } } : null);
  const cp = claimsPre(rf), onToday = one && two ? truth(roster0, two, next) : null;
  const interacts = !!onToday && (Math.abs(onToday.week - two.tr.week) > 0.0051 || Math.abs(onToday.end - two.tr.end) > 0.0051);
  const live = verdict(ST, PRE, roster0), pl = planted ? verdict(ST, planted, roster0) : { ok: false, n: 0, bad: ["no like-for-like swap whose two figures differ"] };
  const cl = cp ? verdict(ST, cp, roster0) : { ok: false, n: 0, bad: ["no second first choice or backup could be planted"] };
  const clText = cp ? ST.sheetText(cp, MC, ENG).lines.join("\n") : "";
  const junk = [null, 1, "x", [], {}, { claims: 3 }, { claims: { phase: "free", now: [null, 7, { add: "a" }] } }, { claims: { phase: "claims", sheet: "no" } }].map((j) => { try { const t = ST.sheetText(j, MC, ENG); return t && Array.isArray(t.rows) && Array.isArray(t.lines); } catch (e) { return false; } });
  ok("E-233 the Draft sheet as text labels every figure with its gameweeks, and each labelled number is the engine's own on the roster the sheet measures it on (the block's sheet: " + live.n + " lines; a planted sign-now line, " +
    (one ? who(P[one.add]) + " for " + who(P[one.drop]) + ", GW" + next + " " + f2(one.tr.week) + " against " + f2(one.tr.end) + " to GW" + dEnd : "none") + "; a planted claims sheet of " + cl.n + " lines); junk in never throws",
    live.ok && pl.ok && pl.n === 1 && cl.ok && cl.n === 3 && junk.every(Boolean) && /never a Classic figure/.test((live.lines || [""])[0]), (live.bad || []).concat(pl.bad || [], cl.bad || []).slice(0, 2).join(" || ") + (live.why ? " " + live.why : ""));
  /* E-264 (22 Dec 2026): the line that says who decided the list was held by nothing; a copy that said "Chosen by the app on" passed. */
  { const recT = { at: "1 Jan 2027, 09:00 SAST", why: "A reason planted to be read back." }, saysOf = (tool, rec) => { const T = cp ? tool.sheetText({ claims: Object.assign({}, cp.claims, rec ? { record: rec } : {}) }, MC, ENG) : { lines: [] }; return T; };
    // the builder's own list prints its rows and three known lines, and nothing else whatever its words; a list decided by hand prints the same text with its one line more
    const KNOWN = ["Draft sheet for GW" + next + ". Draft expected points; never a Classic figure and never added to one.", "Before the waiver run: lodge in this order. A first choice is measured on the roster the first choices above it leave; a backup on the roster as it is.",
      "How likely each is to land: read the app's Lands column (the record of lodged claims). The model's own land odds are not quoted."];
    const saysOk = (tool) => { const W = saysOf(tool, recT).lines || [], T = saysOf(tool, null), N = T.lines || [], rows = (T.rows || []).map((r) => "  " + r.text), line = "Decided by hand on " + recT.at + ". " + recT.why;
      return rows.length > 0 && JSON.stringify(N) === JSON.stringify(KNOWN.slice(0, 2).concat(rows, KNOWN.slice(2))) && W.filter((l) => l === line).length === 1 && JSON.stringify(W.filter((l) => l !== line)) === JSON.stringify(N); };
    const rec0 = PRE.claims ? (PRE.claims.phase !== "free" ? PRE.claims.record : PRE.claims.signRecord) || null : null, liveSays = (live.lines || []).filter((l) => /by hand/i.test(l));
    ok("E-264 the text says that a list was decided by hand, when and why, once and in those words (" + (rec0 ? "the block's: " + rec0.at : "the block has none, and the text says none") + "), and says nothing of it on the builder's own list",
      !!cp && saysOk(ST) && (rec0 ? liveSays.length === 1 && liveSays[0] === "Decided by hand on " + rec0.at + ". " + rec0.why : liveSays.length === 0), liveSays.join(" | ").slice(0, 160));
    const src = fs.readFileSync(STP, "utf8"), mutT = (from, to, tag) => { if (src.split(from).length !== 2) return null; const f = path.join(require("os").tmpdir(), "sheet_text_hand_" + tag + "_" + process.pid + ".cjs");
      fs.writeFileSync(f, src.split(from).join(to).replace(/require\((["'])\.\.?\//g, (m) => m.replace(/\.\.?\/$/, path.join(ROOT, /\.\.\/$/.test(m) ? "" : "pipeline") + "/"))); try { return require(f); } catch (e) { return null; } finally { try { fs.unlinkSync(f); } catch (e) { /* gone already */ } } };
    /* E-315: the signings carry the same sentence after the run, once, and a sheet without the record none */
    { const freeT = (rec) => (ST.sheetText({ claims: Object.assign({ phase: "free", checked: { agents: 1, pairs: 1 }, now: [], next: null }, rec ? { signRecord: Object.assign({ own: [] }, rec) } : {}) }, MC, ENG).lines || []), F1 = freeT(recT), F0 = freeT(null), line = "Decided by hand on " + recT.at + ". " + recT.why;
      ok("E-315 the text says once, after the run, that the signings were decided by hand, when and why, and says nothing of it without the record", F1.filter((l) => l === line).length === 1 && JSON.stringify(F1.filter((l) => l !== line)) === JSON.stringify(F0) && F0.length > 0, F1.join(" | ").slice(0, 200)); }
    const m1 = mutT('"Decided by hand on " + C.record.at', '"Chosen by the app on " + C.record.at', "words"), m2 = mutT('+ C.record.at + ". " + C.record.why', '+ C.record.at + "."', "why");
    // the read of this change: a line in other words beside the right one, and one on the builder's own list, passed; and nothing showed that a copy left alone passes
    const m0 = mutT('"Decided by hand on " + C.record.at', '"Decided by hand on " + C.record.at', "same"), hook = 'lines.push("Before the waiver run: lodge in this order.', m3 = mutT(hook, 'if (isO(C.record)) lines.push("The app ranks this list best."); ' + hook, "beside"), m4 = mutT(hook, 'if (!isO(C.record)) lines.push("Decided by the manager."); ' + hook, "own"), m5 = mutT(hook, 'lines.push("The app ranks this list best."); ' + hook, "always");
    ok("mutation: a copy that says the app chose the list, leaves the reason out, adds a line in other words beside it, says on the builder's own list that somebody decided it, or prints one more sentence on every list, is caught, each alone; the same copy with nothing changed passes",
      [m0, m1, m2, m3, m4, m5].every(Boolean) && saysOk(m0) && [m1, m2, m3, m4, m5].every((m) => !saysOk(m)), [["unchanged", m0], ["words", m1], ["reason", m2], ["beside", m3], ["own list", m4], ["every list", m5]].filter((x) => !x[1]).map((x) => "the " + x[0] + " copy did not load").join("; "), true); }
  ok("E-233 before the run the text says how each line is measured, prints no chance of landing (the planted odds are 100% and 0%) and points to the app's Lands column; the next run's time is in South African time",
    /first choice is measured on the roster the first choices above it leave; a backup on the roster as it is/.test(clText) && !/\d\s?%/.test(clText) && /Lands column/.test(clText) && !/lands \d|chance it lands/.test(clText) &&
      ST.sast("2026-12-11T13:30:00Z") === "Fri 11 Dec 15:30 SAST" && ST.sast("junk") === null && (!(PRE.claims.next && PRE.claims.next.wv) || live.lines.join(" ").indexOf(ST.sast(PRE.claims.next.wv)) >= 0), clText.slice(0, 200));
  /* E-255 (18 Dec 2026; E-242's rule): the check above read the next run's time off the day's sheet, and the tool dropped the
     run's gameweek, time and place whenever that run held no claim, a state no refresh had been in until the GW16 run left one
     line to sign and nobody locked worth a claim. The tool now says all three either way, and the rule stands on planted
     sheets whatever the day's holds (E-254's rule, and the independent read of 18 Dec): a next run with a claim and with none;
     a run whose time the block lacks; a place the block does not know yet (said as not yet known, never as "1 to 8 of 8"),
     with a claim and with none; a place that is one figure; a place whose upper end the block lacks; and no next run. Two
     copies of the tool as it was, each a real file, are each caught on the shapes its fault touches and on no other. */
  const WV = "2026-12-25T11:00:00Z", nxGw = Math.min(next + 1, dEnd), d0 = roster0.find((r) => pool.some((x) => x.p === r.p)), a0 = d0 ? pool.find((x) => x.p === d0.p) : null;
  const nxOf = (claims, wv, extra) => ({ claims: { phase: "free", now: [], next: claims === null ? null : Object.assign({ gw: nxGw, placeMin: 3, placeMax: 4, of: 8, placeKnown: true, claims: claims }, wv ? { wv: wv } : {}, extra || {}) } });
  const nxLine = a0 ? [line(roster0, a0.id, d0.id, nxGw)] : [], AT = "Fri 25 Dec 13:00 SAST", UNK = { placeMin: 1, placeMax: 8, placeKnown: false };
  // each case: its name, the sheet, the words the run's line must carry between its brackets (null: no line about a next run at all), and whether it holds a claim
  const NX_CASES = [
    ["a claim", nxOf(nxLine, WV), "first counts in GW" + nxGw + "; " + AT + "; place 3 to 4 of 8", true],
    ["no claim", nxOf([], WV), "first counts in GW" + nxGw + "; " + AT + "; place 3 to 4 of 8", false],
    ["no time in the block, no claim", nxOf([], null), "first counts in GW" + nxGw + "; its time is not in the block; place 3 to 4 of 8", false],
    ["a place not yet known, a claim", nxOf(nxLine, WV, UNK), "first counts in GW" + nxGw + "; " + AT + "; place not yet known (of 8)", true],
    ["a place not yet known, no claim", nxOf([], WV, UNK), "first counts in GW" + nxGw + "; " + AT + "; place not yet known (of 8)", false],
    ["a place of one figure, no claim", nxOf([], WV, { placeMin: 3, placeMax: 3 }), "first counts in GW" + nxGw + "; " + AT + "; place 3 of 8", false],
    ["a place with no upper end, a claim", nxOf(nxLine, WV, { placeMax: undefined }), "first counts in GW" + nxGw + "; " + AT + "; place 3 of 8", true],
    ["no place in the block, no claim", nxOf([], WV, { placeMin: undefined, placeMax: undefined, of: undefined, placeKnown: undefined }), "first counts in GW" + nxGw + "; " + AT, false],
    ["no next run", nxOf(null, null), null, false]
  ];
  const nxRule = (tool) => { const bad = []; if (tool.sast(WV) !== AT) bad.push("the time reads " + tool.sast(WV));
    NX_CASES.forEach((k) => { const t = tool.sheetText(k[1], MC, ENG), runLines = (t.lines || []).filter((l) => /next waiver run/.test(l)), all = (t.lines || []).join(" ");
      const want = k[2] === null ? null : "Claim at the next waiver run (" + k[2] + (k[3] ? "; each line on the roster the lines above leave):" : "): none.");
      const good = t.ok && !/undefined|NaN/.test(all) && (want === null ? runLines.length === 0 : runLines.length === 1 && runLines[0] === want && (t.rows || []).length === (k[3] ? 1 : 0) && (!k[3] || (t.rows[0].part === "next" && t.rows[0].gw === nxGw)));
      if (!good || (k[3] && !nxLine.length)) bad.push(k[0]); });
    return bad; };
  const nxBad = nxRule(ST), nxNames = (f) => NX_CASES.filter(f).map((k) => k[0]);
  ok("E-255 after the run the text gives the next waiver run's gameweek, its South African time and the place in it whether that run holds a claim or none, on " + NX_CASES.length + " planted sheets (a run at " + ST.sast(WV) + ", with " + (a0 ? who(P[a0.id]) + " for " + who(P[d0.id]) : "no line") + " and with no claim; no time in the block; a place not yet known; a place of one figure; no upper end; no place; no next run)",
    nxBad.length === 0, "wrong on: " + nxBad.join("; "));
  const mutantTool = (tag, from, to) => { let v = null;
    try { const src = fs.readFileSync(STP, "utf8"); if (src.split(from).length !== 2) throw new Error("anchor");
      const f = path.join(require("os").tmpdir(), "sheet_text_" + tag + "_" + process.pid + ".cjs");
      fs.writeFileSync(f, src.split(from).join(to).split('path.join(__dirname, "..")').join(JSON.stringify(ROOT)));
      delete require.cache[f]; v = nxRule(require(f)); fs.unlinkSync(f); } catch (e) { v = null; }
    return v; };
  const untimed = mutantTool("untimed", '"Claim at the next waiver run (" + run + "): none."', '"Claim at the next waiver run: none."'), wantUntimed = nxNames((k) => k[2] !== null && !k[3]);
  ok("mutation: a copy of the tool that names a next run with no claim and leaves out its gameweek, time and place (the tool as it was) is caught on each of the " + wantUntimed.length + " planted runs with no claim, and on no sheet with a claim or with no next run",
    Array.isArray(untimed) && JSON.stringify(untimed) === JSON.stringify(wantUntimed), untimed === null ? "the copy could not be made" : "caught on: " + untimed.join("; "));
  const ranged = mutantTool("ranged", 'NX.placeKnown === false ? "; place not yet known"', 'false ? "; place not yet known"'), wantRanged = nxNames((k) => k[1].claims.next && k[1].claims.next.placeKnown === false);
  ok("mutation: a copy of the tool that prints a place the block does not know as a range (1 to 8 of 8) is caught on the " + wantRanged.length + " planted sheets with a place not yet known, and on no other",
    Array.isArray(ranged) && wantRanged.length === 2 && JSON.stringify(ranged) === JSON.stringify(wantRanged), ranged === null ? "the copy could not be made" : "caught on: " + ranged.join("; "));
  // a second first choice measured on today's roster, not on the roster the first one leaves, is caught wherever the two interact
  const wrongBase = cp && interacts ? verdict(ST, claimsPre(roster0), roster0).ok : null;
  ok("E-233 a second first choice measured on today's roster is caught where the two interact (" + (two ? who(P[two.add]) + " for " + who(P[two.drop]) + ": GW" + next + " " + f2(two.tr.week) + " after the first, " + (onToday ? f2(onToday.week) : "?") + " on today's roster; to GW" + dEnd + " " + f2(two.tr.end) + " against " + (onToday ? f2(onToday.end) : "?") : "no second line") + ")",
    wrongBase === false || (wrongBase === null && !!cp && !interacts), interacts ? String(wrongBase) : "the planted pair does not interact on this block, so the rule rests on the first check");
  const crossedOn = (pre) => { let v = null;
    try { const src = fs.readFileSync(STP, "utf8"), from1 = 'field: "gainWeek", value: l.gainWeek });', from2 = 'field: "gain", value: l.gain });';
      if (src.split(from1).length !== 2 || src.split(from2).length !== 2) throw new Error("anchor");
      const f = path.join(require("os").tmpdir(), "sheet_text_crossed_" + process.pid + ".cjs");
      fs.writeFileSync(f, src.split(from1).join('field: "gainWeek", value: l.gain });').split(from2).join('field: "gain", value: l.gainWeek });').split('path.join(__dirname, "..")').join(JSON.stringify(ROOT)));
      delete require.cache[f]; v = pre ? verdict(require(f), pre, roster0).ok : null; fs.unlinkSync(f); } catch (e) { v = null; }
    return v; };
  ok("E-233 mutation: a copy of the tool with the gameweek and horizon columns crossed is caught after the run and before it", crossedOn(planted) === false && crossedOn(cp) === false, crossedOn(planted) + " " + crossedOn(cp));
  /* E-240 (11 Dec 2026): the text printed a backup's negative figure to the re-draft and never the words "costs later" that
     the app's sheet and data/weekly.js carry. A row ends with those words exactly when its figure to the re-draft, recomputed
     from the engine on the roster the sheet measures it on, is negative; once, at the end, and the row's own flag says the same.
     Checked on the block's sheet and on two planted lines, one that loses points to the re-draft and one that gains them. */
  const laterBad = (tool, pre, sq0) => { const T = tool.sheetText(pre, MC, ENG); if (!T.ok) return ["no text: " + T.why]; let sq = sq0.slice(); const bad = [];
    T.rows.forEach((r) => { const base = r.part === "claim" && r.kind === "backup" ? sq0 : sq, tr = truth(base, r, r.gw), marked = / \u00b7 costs later$/.test(r.text);
      if (marked !== (tr.end < 0) || r.costsLater !== marked || (r.text.match(/costs later/g) || []).length !== (marked ? 1 : 0)) bad.push(r.text);
      if (!(r.part === "claim" && r.kind === "backup")) sq = swap(sq, r.add, r.drop); });
    return bad; };
  const freeSheet = (q) => ({ claims: { phase: "free", checked: { agents: pool.length, pairs: 0 }, now: [line(roster0, q.add, q.drop, next)], next: null } });
  // the planted losing line: the pool's weakest player to the re-draft for my strongest outfield player of his position
  let worst = null; roster0.forEach((d) => { if (d.p === 1) return; pool.forEach((x) => { if (x.p !== d.p) return; const q = M.epRange(x, next, dEnd) - M.epRange(d, next, dEnd); if (!worst || q < worst.q) worst = { add: x.id, drop: d.id, q: q }; }); });
  const wTr = worst ? truth(roster0, worst, next) : null, gains = one && one.tr.end > 0 ? one : null;
  const lostText = worst ? ST.sheetText(freeSheet(worst), MC, ENG).lines.join("\n") : "", liveRows = ST.sheetText(PRE, MC, ENG).rows || [];
  ok("E-240 the Draft sheet as text ends a line with the words costs later exactly when its figure to the re-draft is negative (the block's sheet: " + liveRows.filter((r) => r.costsLater).length + " of " + liveRows.length + " lines marked; a planted line that loses " +
    (wTr ? f2(-wTr.end) : "?") + " to GW" + dEnd + ", " + (worst ? who(P[worst.add]) + " for " + who(P[worst.drop]) : "none") + ": marked" + (gains ? "; a planted line that gains " + f2(gains.tr.end) + ": not marked" : "") + ")",
    laterBad(ST, PRE, roster0).length === 0 && !!worst && wTr.end < 0 && laterBad(ST, freeSheet(worst), roster0).length === 0 && / \u00b7 costs later$/m.test(lostText) && (!gains || (laterBad(ST, freeSheet(gains), roster0).length === 0 && !/costs later/.test(ST.sheetText(freeSheet(gains), MC, ENG).lines.join("\n")))),
    laterBad(ST, PRE, roster0).concat(worst ? laterBad(ST, freeSheet(worst), roster0) : ["no losing line could be planted"]).slice(0, 2).join(" || "));
  const unmarked = (() => { let v = null;
    try { const src = fs.readFileSync(STP, "utf8"), from = '(later ? " \u00b7 costs later" : "")';
      if (src.split(from).length !== 2 || !worst) throw new Error("anchor");
      const f = path.join(require("os").tmpdir(), "sheet_text_unmarked_" + process.pid + ".cjs");
      fs.writeFileSync(f, src.split(from).join('""').split('path.join(__dirname, "..")').join(JSON.stringify(ROOT)));
      delete require.cache[f]; v = laterBad(require(f), freeSheet(worst), roster0).length > 0; fs.unlinkSync(f); } catch (e) { v = null; }
    return v; })();
  ok("mutation: a copy of the tool that prints the negative figure without the words (the tool as it was) is caught", unmarked === true, String(unmarked));
}

finish();
