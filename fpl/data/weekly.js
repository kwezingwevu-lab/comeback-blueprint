// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 24e00f1caa587297 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-12-29T07:10:04.417Z, live snapshot 2026-12-29T07:10:01Z.
const WEEKLY = {
  version: 110, gw: 18, written: "2026-12-29", hash: "24e00f1caa587297",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-29T07:10:04.417Z (export hash 24e00f1caa587297); data/live.json fetched 2026-12-29T07:10:01Z",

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
    // data/plan.json weeks[0].squad: Verbruggen, Hill, Silva, De Cuyper, Muharemović, Ødegaard, Gomez, Calvert-Lewin, Haaland, Isak, Tavernier, Janelt, Konsa, Trafford, Gibbs-White.
    // Buys Trafford, Gibbs-White; sells Kinsky, Rogers.
    wildcard15: [109, 60, 566, 115, 334, 15, 127, 346, 411, 379, 68, 98, 31, 385, 480],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [109, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 985,
    captain: 411, vice: 68,                            // Haaland, Tavernier — the armband the app prints for GW18 (C1 rule 2, then no tie-break); the solver's own: Haaland, Tavernier
    plan_captain: 411, plan_vice: 68,
    second_view: {"gw":18,"usable":false,"why":"other-gw","taken":[]},
    // Without the chip: the plan of record's own GW18 week (no chip is played in it).
    fallback: {
      moves: [{out: 496, in: 385}, {out: 40, in: 480}],
      captain: 411, vice: 68                            // Haaland, Tavernier
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 496, in: 385}, {out: 40, in: 480}],
    hits: 0, ft_before: 2, ft_after: 1, bank_after: 1,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.00% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 122.24 Classic expected points from GW18 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 2 into GW18, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW18 for 121.07 Classic expected points to GW19; the plan of record (wildcard GW19) is 122.24, -1.17 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW18) 121.07, later (GW19) 120.55, never 120.01 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (8 changes, 2.23 that week), worth 122.24 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 120.01, so the chip is worth 2.23 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 0.0 and the break-even for waiting at 0.0 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW18 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 3 players to sign now; 1 claim for the next waiver run, Thu 31 Dec 20:30 SAST, where you claim between 3rd and 5th of 8 (the order is the table after GW18, bottom first, and GW18 is still to be played).",
    claims: [
      { out: 248857, in: 516895, why: "Mainoo for Madueke (MID), +0.6 Draft expected points in GW18, +1.6 to GW20 on your roster if kept, sign now (a free agent until the GW18 deadline)" },
      { out: 514254, in: 215379, why: "Anderson for Gomez (MID), +0.2 Draft expected points in GW18, -0.6 to GW20 on your roster if kept (costs later: kept for GW18 points first), sign now (a free agent until the GW18 deadline)" },
      { out: 200834, in: 575476, why: "Murillo for Mukiele (DEF), +0.0 Draft expected points in GW18, +1.0 to GW20 on your roster if kept, sign now (a free agent until the GW18 deadline)" }
    ],
    next_run: {
      gw: 19, waivers: "2026-12-31T18:30:00Z", place_min: 3, place_max: 5, order_after: 18, place_known: true, of: 8,
      claims: [
        { out: 480455, in: 220627, why: "Justin for Branthwaite (DEF), +0.1 Draft expected points in GW19, -1.4 from GW19 to GW20, locked until the next waiver run, Thu 31 Dec 20:30 SAST, so lodge it as a claim before then" }
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW18): 4-5-1, Tzolakis, Silva, Hill, Elvedi, Branthwaite, Mbeumo, Mainoo, Anthony, Anderson, Ahoka, N.Jackson.
    xi: {
      formation: "4-5-1",
      gk: 473284,
      def: [483067, 463981, 173774, 480455],
      mid: [446008, 516895, 444180, 215379, 696104],
      fwd: [517052]
    },
    second_view: {"gw":18,"usable":false,"why":"other-gw","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: WC GW19."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 16, promote_at_gw: null },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 0, by_gw38: 0, breakeven_double_gw17: null, breakeven_later_value: 0 },
    solved: { now: 121.07, later: 120.55, later_gw: 19, never: 120.01, latest: 122.24, latest_gw: 19 } }
};
