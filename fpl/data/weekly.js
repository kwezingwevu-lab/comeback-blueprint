// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 4cef94a1742d309b (the manager's choice: wildcard GW19 (built from the never plan); free hit GW15 added (pipeline/free_hit.py)), block baked 2026-12-11T08:34:02.894Z, live snapshot 2026-12-11T08:33:55Z.
const WEEKLY = {
  version: 110, gw: 15, written: "2026-12-11", hash: "4cef94a1742d309b",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-11T08:34:02.894Z (export hash 4cef94a1742d309b); data/live.json fetched 2026-12-11T08:33:55Z",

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
    // data/plan.json weeks[0].squad: Gabriel, Van Hecke, De Cuyper, Groß, N.Jackson, Kusi-Asare, Crooks, Haaland, B.Fernandes, Barnes, Murillo, Yates, Dubravka, Vuskovic, Tzolakis.
    // Buys Gabriel, Van Hecke, Groß, N.Jackson, Kusi-Asare, Crooks, B.Fernandes, Barnes, Murillo, Yates, Dubravka, Vuskovic, Tzolakis; sells Verbruggen, Muharemović, Konsa, Hill, Silva, Mbeumo, Tavernier, Calvert-Lewin, Isak, Kinsky, Rogers, Gomez, Janelt.
    wildcard15: [4, 112, 115, 124, 166, 272, 289, 411, 426, 453, 472, 489, 497, 504, 572],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [115, 124, 166, 411, 453],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 982,
    captain: 411, vice: 426,                            // Haaland, B.Fernandes — the armband the app prints for GW15 (C1 rule 2, then no tie-break); the solver's own: Haaland, B.Fernandes
    plan_captain: 411, plan_vice: 426,
    second_view: {"gw":15,"usable":true,"why":"","taken":[]},
    // Without the chip: src/engine.js transferProtocol (CLAUDE.md C2), because the optimiser's no-wildcard week buys Dubravka, who has not started recently; sells Konsa, protected by the Konsa rule; sells Mbeumo, protected by the Konsa rule; sells Tavernier, protected by the Konsa rule; buys Kusi-Asare, who has not started recently; 2 moves, 1 hit, confidence HIGH.
    fallback: {
      moves: [{out: 60, in: 4}, {out: 379, in: 79}],
      captain: 411, vice: 127                            // Haaland, Gomez
    },
    chip: "freehit",
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 109, in: 572}, {out: 496, in: 497}, {out: 60, in: 4}, {out: 334, in: 472}, {out: 566, in: 504}, {out: 31, in: 112}, {out: 40, in: 426}, {out: 427, in: 124}, {out: 68, in: 453}, {out: 127, in: 289}, {out: 98, in: 489}, {out: 379, in: 166}, {out: 346, in: 272}],
    hits: 0, ft_before: 1, ft_after: 1, bank_after: 6,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.10% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 321.32 Classic expected points from GW15 to GW19, 0 hits.",
      "Chips in the plan: FH GW15, WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 1 into GW15, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "De Cuyper, Groß, N.Jackson, Haaland, Barnes are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW15 for 319.57 Classic expected points to GW19; the plan of record (wildcard GW19) is 321.32, -1.75 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW15) 319.57, later (GW16) 316.93, never 311.12 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (9 changes, 2.95 that week), worth 314.07 Classic expected points, which is 7.25 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 311.12, so the chip is worth 10.20 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 2.1 and the break-even for waiting at 2.4 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js) before the waiver run, the same call data/pre.json makes. Week-first (E-225, the manager's
    // rule of 30 Nov 2026, "GW15 points above all"): the first choices are the swaps that raise GW15's best eleven most, the
    // points to GW20 only breaking ties; a backup is tried at every place behind its first choice and kept where it raises the
    // expected GW15 points over 2000 simulated waiver runs (each rival as active as the league's log shows); between lists
    // level on GW15 the points to GW20 decide, and no list that lowers GW15 is taken. Lodge in exactly this order.
    // GW15 expected 44.18 with these claims (43.22 as is, 44.31 if every first choice lands).
    // Mean GW15 points by list: the week-first list, lodged 44.18; the first choices alone 44.06.
    pool: "api",
    pool_note: "League 46148: the ins are free agents in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). 4 claims, 2 of them backups.",
    claims: [
      { out: 173774, in: 200834, why: "Mukiele for Elvedi (DEF), first choice: +1.1 Draft expected points in GW15, +1.8 to GW20, stress test: taken first" },
      { out: 173774, in: 215136, why: "N.Williams for Elvedi (DEF), backup for Mukiele: +0.5 Draft expected points in GW15, -0.3 to GW20 (costs later: kept for GW15 points first), stress test: lands" },
      { out: 166989, in: 432422, why: "Tonali for Tielemans (MID), first choice: +0.0 Draft expected points in GW15, +0.1 to GW20, stress test: lands" },
      { out: 173774, in: 146426, why: "Ajayi for Elvedi (DEF), backup for Mukiele: +0.5 Draft expected points in GW15, -3.1 to GW20 (costs later: kept for GW15 points first), stress test: not reached" }
    ],
    // The best eleven of the roster the stress test leaves (src/mc_engine.js bestXI for GW15): 5-4-1, Tzolakis, Murillo, Hill, Silva, Branthwaite, N.Williams, Mbeumo, Cunha, Gomez, Tonali, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 473284,
      def: [575476, 463981, 483067, 480455, 215136],
      mid: [446008, 430871, 514254, 432422],
      fwd: [517052]
    },
    second_view: {"gw":15,"usable":true,"why":"","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "FH", gw: 15},{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: FH GW15, WC GW19. free hit GW15: the best December weeks (the manager's rule of 30 Nov 2026); the squad and bank go back after the free hit."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 13, promote_at_gw: 15 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 2, by_gw38: 4, breakeven_double_gw17: null, breakeven_later_value: 2 },
    solved: { now: 319.57, later: 316.93, later_gw: 16, never: 311.12, latest: 314.07, latest_gw: 19 } }
};
