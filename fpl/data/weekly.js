// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 0725e2e2c555e0a2 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2027-01-01T06:23:27.771Z, live snapshot 2027-01-01T06:23:07Z.
const WEEKLY = {
  version: 110, gw: 19, written: "2027-01-01", hash: "0725e2e2c555e0a2",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2027-01-01T06:23:27.771Z (export hash 0725e2e2c555e0a2); data/live.json fetched 2027-01-01T06:23:07Z",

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
    plan: "wildcard",                                   // "wildcard" | "transfers" | "hold"
    // data/plan.json weeks[0].squad: Ødegaard, Thiago, Groß, Thomas, O'Shea, Muharemović, Szoboszlai, Isak, Trafford, Haaland, Murillo, Gibbs-White, Kinsky, Silva, Ahoka.
    // Buys Thiago, Groß, Thomas, O'Shea, Szoboszlai, Murillo, Gibbs-White, Kinsky, Ahoka; sells Janelt, Tavernier, Rogers, Verbruggen, Konsa, De Cuyper, Calvert-Lewin, Hill, Gomez.
    wildcard15: [15, 106, 124, 173, 304, 334, 368, 379, 385, 411, 472, 480, 496, 566, 613],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [124, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 986,
    captain: 379, vice: 411,                            // Isak, Haaland — the armband the app prints for GW19 (C1 rule 2, then no tie-break); the solver's own: Isak, Haaland
    plan_captain: 379, plan_vice: 411,
    second_view: {"gw":19,"usable":true,"why":"","taken":[]},
    // Without the chip: the optimiser's no-wildcard scenario, week one (data/plan.json noWildcard, 59.20 Classic expected points to GW19).
    fallback: {
      moves: [],
      captain: 379, vice: 411                            // Isak, Haaland
    },
    chip: "wildcard",
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 109, in: 496}, {out: 60, in: 472}, {out: 115, in: 173}, {out: 31, in: 304}, {out: 40, in: 480}, {out: 68, in: 368}, {out: 127, in: 124}, {out: 98, in: 613}, {out: 346, in: 106}],
    hits: 0, ft_before: 2, ft_after: 2, bank_after: 0,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.00% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 64.90 Classic expected points from GW19 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 2 into GW19, 2 after it, because a wildcard week keeps the count.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Groß, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW19 for 65.66 Classic expected points to GW19; the plan of record (wildcard GW19) is 64.90, 0.76 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW19) 65.66, later (GWundefined) 59.20, never 59.20 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the fifteen rebuilt this week, from the squad as it stands (9 changes, 5.70 that week), worth 64.90 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 59.20, so the chip is worth 5.70 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 0.0 and the break-even for waiting at 0.0 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    // The signings were decided by hand on 1 Jan 2027, 03:46 SAST (pipeline/intel.js signings, E-315): All four waivers were accepted. The current squad remains in place. Review free agents separately before the GW19 deadline.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW19 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 0 players to sign now; 0 claims for the next waiver run, Mon 4 Jan 20:00 SAST, where you claim 4th or 5th of 8 (the order is the table after GW19, bottom first, and GW19 is still to be played).",
    claims: [
    ],
    next_run: {
      gw: 20, waivers: "2027-01-04T18:00:00Z", place_min: 4, place_max: 5, order_after: 19, place_known: true, of: 8,
      claims: [
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW19): 5-4-1, Roefs, Murillo, Silva, Mukiele, Elvedi, Branthwaite, Mac Allister, Hinshelwood, Gomez, Mainoo, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 498016,
      def: [575476, 483067, 200834, 173774, 480455],
      mid: [243016, 532529, 514254, 516895],
      fwd: [517052]
    },
    second_view: {"gw":19,"usable":true,"why":"","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: WC GW19."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 17, promote_at_gw: null },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 0, by_gw38: 0, breakeven_double_gw17: null, breakeven_later_value: 0 },
    solved: { now: 65.66, later: 59.2, later_gw: null, never: 59.2, latest: 64.9, latest_gw: 19 } }
};
