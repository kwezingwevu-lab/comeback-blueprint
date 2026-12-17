// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 4cd8100e52beee57 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-12-17T00:43:12.180Z, live snapshot 2026-12-17T00:43:08Z.
const WEEKLY = {
  version: 110, gw: 16, written: "2026-12-17", hash: "4cd8100e52beee57",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-17T00:43:12.180Z (export hash 4cd8100e52beee57); data/live.json fetched 2026-12-17T00:43:08Z",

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
    // data/plan.json weeks[0].squad: Ødegaard, Konsa, Rogers, Hill, Tavernier, Janelt, Verbruggen, De Cuyper, Gomez, Muharemović, Calvert-Lewin, Isak, Haaland, Kinsky, Silva.
    // Buys Ødegaard; sells Mbeumo.
    wildcard15: [15, 31, 40, 60, 68, 98, 109, 115, 127, 334, 346, 379, 411, 496, 566],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [40, 68, 109, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 978,
    captain: 411, vice: 68,                            // Haaland, Tavernier — the armband the app prints for GW16 (C1 rule 2, then no tie-break); the solver's own: Haaland, Tavernier
    plan_captain: 411, plan_vice: 68,
    second_view: {"gw":16,"usable":false,"why":"other-gw","taken":[]},
    // Without the chip: the plan of record's own GW16 week (no chip is played in it).
    fallback: {
      moves: [{out: 427, in: 15}],
      captain: 411, vice: 68                            // Haaland, Tavernier
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 427, in: 15}],
    hits: 0, ft_before: 1, ft_after: 1, bank_after: 9,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.01% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 259.05 Classic expected points from GW16 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 1 into GW16, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Rogers, Tavernier, Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW16 for 263.82 Classic expected points to GW19; the plan of record (wildcard GW19) is 259.05, 4.77 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW16) 263.82, later (GW17) 260.56, never 253.77 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (10 changes, 5.29 that week), worth 259.05 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 253.77, so the chip is worth 5.28 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 7.0 and the break-even for waiting at 6.6 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js) before the waiver run, the same call data/pre.json makes. Week-first (E-225, the manager's
    // rule of 30 Nov 2026, "GW16 points above all"): the first choices are the swaps that raise GW16's best eleven most, the
    // points to GW20 only breaking ties; a backup is tried at every place behind its first choice and kept where it raises the
    // expected GW16 points over 2000 simulated waiver runs (each rival as active as the league's log shows); between lists
    // level on GW16 the points to GW20 decide, and no list that lowers GW16 is taken. Lodge in exactly this order.
    // GW16 expected 48.16 with these claims (44.71 as is, 48.47 if every first choice lands).
    // Mean GW16 points by list: the week-first list, lodged 48.16; the first choices alone 47.90.
    pool: "api",
    pool_note: "League 46148: the ins are free agents in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). 9 claims, 6 of them backups.",
    claims: [
      { out: 575476, in: 173774, why: "Elvedi for Murillo (DEF), first choice: +2.0 Draft expected points in GW16, +0.3 to GW20, stress test: taken first" },
      { out: 432422, in: 215379, why: "Anderson for Tonali (MID), first choice: +1.4 Draft expected points in GW16, +2.0 to GW20, stress test: lands" },
      { out: 575476, in: 199798, why: "Konsa for Murillo (DEF), backup for Elvedi: +1.5 Draft expected points in GW16, +1.0 to GW20, stress test: taken first" },
      { out: 432422, in: 232928, why: "Garner for Tonali (MID), backup for Anderson: +1.0 Draft expected points in GW16, +2.2 to GW20, stress test: taken first" },
      { out: 575476, in: 444765, why: "Van den Berg for Murillo (DEF), backup for Elvedi: +1.3 Draft expected points in GW16, -0.8 to GW20 (costs later: kept for GW16 points first), stress test: lands" },
      { out: 432422, in: 204580, why: "Janelt for Tonali (MID), backup for Anderson: +1.0 Draft expected points in GW16, +1.9 to GW20, stress test: taken first" },
      { out: 430871, in: 509416, why: "Ayari for Cunha (MID), first choice: +0.3 Draft expected points in GW16, +0.1 to GW20, stress test: lands" },
      { out: 575476, in: 171314, why: "Rúben for Murillo (DEF), backup for Elvedi: +1.4 Draft expected points in GW16, -2.7 to GW20 (costs later: kept for GW16 points first), stress test: not reached" },
      { out: 432422, in: 448047, why: "Enzo for Tonali (MID), backup for Anderson: +1.0 Draft expected points in GW16, +1.1 to GW20, stress test: not reached" }
    ],
    // The best eleven of the roster the stress test leaves (src/mc_engine.js bestXI for GW16): 5-4-1, Roefs, Hill, Silva, Mukiele, Branthwaite, Van den Berg, Gomez, Anderson, Ampadu, Ayari, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 498016,
      def: [463981, 483067, 200834, 480455, 444765],
      mid: [514254, 215379, 199598, 509416],
      fwd: [517052]
    },
    second_view: {"gw":16,"usable":false,"why":"other-gw","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: WC GW19."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 14, promote_at_gw: 16 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 7, by_gw38: 10, breakeven_double_gw17: null, breakeven_later_value: 7 },
    solved: { now: 263.82, later: 260.56, later_gw: 17, never: 253.77, latest: 259.05, latest_gw: 19 } }
};
