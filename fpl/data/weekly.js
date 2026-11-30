// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan dff83c16b0e64450 (the manager's choice: wildcard GW19 (built from the never plan); free hit GW15 added (pipeline/free_hit.py)), block baked 2026-11-30T15:28:12.155Z, live snapshot 2026-11-30T15:28:05Z.
const WEEKLY = {
  version: 110, gw: 13, written: "2026-11-30", hash: "dff83c16b0e64450",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-11-30T15:28:12.155Z (export hash dff83c16b0e64450); data/live.json fetched 2026-11-30T15:28:05Z",

  // The plan this block replaces, recorded rather than deleted (v89 rule). `previous` carries the one before it.
  superseded: {
    "version": 89,
    "gw": 6,
    "plan": "wildcard",
    "what": "Play Wildcard 1 in GW6 with Haaland, Groß, De Cuyper, Bogle, Gvardiol, Guéhi, Schade, Janelt, Tarkowski, Tzolakis, Cunha, Tavernier, A.Becker, Emersonn, Isak; captain Groß, vice Schade.",
    "outcome": "Superseded on 2026-09-27, before the GW6 deadline, by the v110 solved plan; never played.",
    "measured": "src/mc_engine.js squadValue, each fifteen held unchanged from GW6 to GW19 with its best eleven and captain every week: v89's 805.4 Classic expected points against v110's 856.1 (the v110 plan's own total, with its later transfers and chips, is 902.96).",
    "evidence": "data/plan.json hash cef80183f9a5a2ae · v89 was written 2026-09-26 from src/engine.js on data/live.json fetched 2026-09-26T10:49:45Z",
    "previous": {
      "version": 88,
      "gw": 4,
      "plan": "wildcard",
      "what": "Play Wildcard 1 in GW4 with Tzolakis, Raya, Calafiori, Ajayi, Tarkowski, Bogle, Mendy, Janelt, Saka, Scott, Rogers, Barnes, João Pedro, Haaland, Barry; captain João Pedro.",
      "outcome": "Never played. He kept his fifteen, captained Haaland and scored 71 against a field average of 69.",
      "measured": "state/kwezi.json ledger, GW4 chip row: the fifteen of record scored 96 across all fifteen and 102 as its best legal eleven in hindsight with João Pedro captained, against the 71 he played. The regret is an upper bound because a squad that was never played has no played eleven.",
      "evidence": "history.chips === [] · history.current[].event_transfers === [0,0,0,0,1]"
    }
  },

  classic: {
    plan: "transfers",                                   // "wildcard" | "transfers" | "hold"
    // data/plan.json weeks[0].squad: Gabriel, Rogers, Hill, Tavernier, Janelt, Verbruggen, De Cuyper, Gomez, Barry, Diop, Calvert-Lewin, Haaland, Mbeumo, Kinsky, Silva.
    // Buys Gabriel, Hill, Tavernier, Barry, Silva; sells Guéhi, Tarkowski, Brobbey, Saka, van Ewijk.
    wildcard15: [4, 40, 60, 68, 98, 109, 115, 127, 249, 259, 346, 411, 427, 496, 566],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [40, 68, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 968,
    captain: 411, vice: 40,                            // Haaland, Rogers — the plan's own armband for GW13
    // Without the chip: src/engine.js transferProtocol (CLAUDE.md C2), because the optimiser's no-wildcard week brings in 3 from one club; 5 moves, 0 hits, confidence HIGH.
    fallback: {
      moves: [{out: 552, in: 79}, {out: 12, in: 366}, {out: 229, in: 334}, {out: 175, in: 60}, {out: 388, in: 4}],
      captain: 79, vice: 366                            // Evanilson, Wirtz
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 229, in: 4}, {out: 388, in: 60}, {out: 175, in: 566}, {out: 12, in: 68}, {out: 552, in: 249}],
    hits: 0, ft_before: 5, ft_after: 1, bank_after: 22,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.30% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 461.01 Classic expected points from GW13 to GW19, 0 hits.",
      "Chips in the plan: FH GW15, BB GW17, WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 5 into GW13, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Rogers, Tavernier, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW13 for 466.87 Classic expected points to GW19; the plan of record (wildcard GW19) is 461.01, 5.86 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW13) 466.87, later (GW14) 462.75, never 452.62 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (5 changes, 2.97 that week), worth 455.58 Classic expected points, which is 5.43 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 452.62, so the chip is worth 8.39 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 40.9 and the break-even for waiting at 61.0 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js) before the waiver run, the same call data/pre.json makes. Week-first (E-225, the manager's
    // rule of 30 Nov 2026, "GW13 points above all"): the first choices are the swaps that raise GW13's best eleven most, the
    // points to GW20 only breaking ties; backups are added while they raise the expected GW13 points over 2000 simulated
    // waiver runs (each rival as active as the league's log shows). Lodge in exactly this order.
    // GW13 expected 44.80 with these claims (43.33 as is, 45.06 if every first choice lands).
    // Mean GW13 points by list: the week-first list, lodged 44.80; the first choices alone 44.39.
    pool: "api",
    pool_note: "League 46148: the ins are free agents in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). 5 claims, 2 of them backups.",
    claims: [
      { out: 204580, in: 446008, why: "Mbeumo for Janelt (MID), first choice: +0.8 Draft expected points in GW13, +5.5 to GW20, lands in 100% of 2000 simulated waiver runs, stress test: lands" },
      { out: 430871, in: 614071, why: "Manzambi for Cunha (MID), first choice: +0.5 Draft expected points in GW13, +2.0 to GW20, lands in 38% of 2000 simulated waiver runs, stress test: taken first" },
      { out: 200834, in: 480455, why: "Branthwaite for Mukiele (DEF), first choice: +0.4 Draft expected points in GW13, +1.0 to GW20, lands in 13% of 2000 simulated waiver runs, stress test: taken first" },
      { out: 200834, in: 231065, why: "Pinnock for Mukiele (DEF), backup for Branthwaite: +0.5 Draft expected points in GW13, -3.1 to GW20 (costs later: kept for GW13 points first), lands in 87% of 2000 simulated waiver runs, stress test: lands" },
      { out: 430871, in: 432422, why: "Tonali for Cunha (MID), backup for Manzambi: +0.2 Draft expected points in GW13, -1.2 to GW20 (costs later: kept for GW13 points first), lands in 62% of 2000 simulated waiver runs, stress test: lands" }
    ],
    // The best eleven of the roster the stress test leaves (src/mc_engine.js bestXI for GW13): 5-3-2, Tzolakis, Murillo, Hill, Silva, N.Williams, Pinnock, Mbeumo, McAtee, Tonali, N.Jackson, McBurnie.
    xi: {
      formation: "5-3-2",
      gk: 473284,
      def: [575476, 463981, 483067, 215136, 231065],
      mid: [446008, 432714, 432422],
      fwd: [517052, 169432]
    },
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "FH", gw: 15},{set: 1, chip: "BB", gw: 17},{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: FH GW15, BB GW17, WC GW19. free hit GW15, bench boost GW17: the best December weeks (the manager's rule of 30 Nov 2026), the two searched together over 30 pairs of weeks; the squad and bank go back after the free hit."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 11, promote_at_gw: 13 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 61, by_gw38: 75, breakeven_double_gw17: null, breakeven_later_value: 61 },
    solved: { now: 466.87, later: 462.75, later_gw: 14, never: 452.62, latest: 455.58, latest_gw: 19 } }
};
