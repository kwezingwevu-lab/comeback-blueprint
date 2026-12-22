// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 58999d92a197f5d0 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-12-22T14:30:25.570Z, live snapshot 2026-12-22T14:30:21Z.
const WEEKLY = {
  version: 110, gw: 17, written: "2026-12-22", hash: "58999d92a197f5d0",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-22T14:30:25.570Z (export hash 58999d92a197f5d0); data/live.json fetched 2026-12-22T14:30:21Z",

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
    plan: "hold",                                   // "wildcard" | "transfers" | "hold"
    // data/plan.json weeks[0].squad: Ødegaard, Konsa, Rogers, Hill, Tavernier, Janelt, Verbruggen, De Cuyper, Gomez, Muharemović, Calvert-Lewin, Isak, Haaland, Kinsky, Silva.
    // Buys ; sells .
    wildcard15: [15, 31, 40, 60, 68, 98, 109, 115, 127, 334, 346, 379, 411, 496, 566],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [40, 68, 109, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 978,
    captain: 411, vice: 15,                            // Haaland, Ødegaard — the armband the app prints for GW17 (C1 rule 2, then no tie-break); the solver's own: Haaland, Ødegaard
    plan_captain: 411, plan_vice: 15,
    second_view: {"gw":17,"usable":true,"why":"","taken":[]},
    // Without the chip: the plan of record's own GW17 week (no chip is played in it).
    fallback: {
      moves: [],
      captain: 411, vice: 15                            // Haaland, Ødegaard
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [],
    hits: 0, ft_before: 1, ft_after: 2, bank_after: 9,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.00% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 191.36 Classic expected points from GW17 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 1 into GW17, 2 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Rogers, Tavernier, Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW17 for 192.56 Classic expected points to GW19; the plan of record (wildcard GW19) is 191.36, 1.20 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW17) 192.56, later (GW18) 191.53, never 186.64 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (9 changes, 4.72 that week), worth 191.36 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 186.64, so the chip is worth 4.72 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 0.0 and the break-even for waiting at 0.0 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js) before the waiver run, the same call data/pre.json makes. This list was decided by hand on
    // 22 Dec 2026, 15:20 SAST (pipeline/intel.js claims, E-263): Ampadu is banned for GW17 and McBurnie is injured, so they are the two to drop. Mbeumo is kept: he was seen limping on 20 Dec, and if he is ruled out a free agent can still be signed for him between Friday's run and Saturday's deadline. Gonzalo and Welbeck would start on the bench, so their gain reads +0.0: they are cover if a starter is withdrawn late, which the figures do not count.
    // GW17 expected 44.09 with these claims (43.02 as is, 44.12 if every first choice lands); the builder's own list of 6 expects 44.26.
    pool: "api",
    pool_note: "League 46148: the ins are free agents in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). 6 claims, 4 of them backups.",
    claims: [
      { out: 199598, in: 444180, why: "Anthony for Ampadu (MID), first choice: +1.1 Draft expected points in GW17, +1.7 to GW20, stress test: goes to a rival" },
      { out: 199598, in: 696104, why: "Ahoka for Ampadu (MID), backup for Anthony: +1.0 Draft expected points in GW17, +1.3 to GW20, stress test: goes to a rival" },
      { out: 199598, in: 516895, why: "Mainoo for Ampadu (MID), backup for Anthony: +0.8 Draft expected points in GW17, +1.5 to GW20, stress test: lands" },
      { out: 199598, in: 204580, why: "Janelt for Ampadu (MID), backup for Anthony: +0.7 Draft expected points in GW17, +0.9 to GW20, stress test: not reached" },
      { out: 169432, in: 551466, why: "Gonzalo for McBurnie (FWD), first choice: +0.0 Draft expected points in GW17, +0.0 to GW20, stress test: lands" },
      { out: 169432, in: 50175, why: "Welbeck for McBurnie (FWD), backup for Gonzalo: +0.0 Draft expected points in GW17, +0.0 to GW20, stress test: not reached" }
    ],
    // The best eleven of the roster the stress test leaves (src/mc_engine.js bestXI for GW17): 5-4-1, Tzolakis, Silva, Branthwaite, Hill, Mukiele, Elvedi, Gomez, Mainoo, Anderson, Hinshelwood, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 473284,
      def: [483067, 480455, 463981, 200834, 173774],
      mid: [514254, 516895, 215379, 532529],
      fwd: [517052]
    },
    second_view: {"gw":17,"usable":true,"why":"","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: WC GW19."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 15, promote_at_gw: 17 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 0, by_gw38: 0, breakeven_double_gw17: null, breakeven_later_value: 0 },
    solved: { now: 192.56, later: 191.53, later_gw: 18, never: 186.64, latest: 191.36, latest_gw: 19 } }
};
