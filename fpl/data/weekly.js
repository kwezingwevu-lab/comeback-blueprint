// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan b9023159931a492a (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-12-18T12:08:05.469Z, live snapshot 2026-12-18T12:08:02Z.
const WEEKLY = {
  version: 110, gw: 16, written: "2026-12-18", hash: "b9023159931a492a",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-18T12:08:05.469Z (export hash b9023159931a492a); data/live.json fetched 2026-12-18T12:08:02Z",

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
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.01% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 258.45 Classic expected points from GW16 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 1 into GW16, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "Kept but flagged, so not in the eleven unless cleared: Calvert-Lewin d 75%.",
      "Rogers, Tavernier, Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW16 for 263.86 Classic expected points to GW19; the plan of record (wildcard GW19) is 258.45, 5.41 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW16) 263.86, later (GW17) 259.57, never 253.15 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (10 changes, 5.30 that week), worth 258.45 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 253.15, so the chip is worth 5.30 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 7.9 and the break-even for waiting at 7.6 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW16 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 1 player to sign now; 0 claims for the next waiver run, Fri 25 Dec 13:00 SAST, where you claim 3rd or 4th of 8 (the order is the table after GW16, bottom first, and GW16 is still to be played).",
    claims: [
      { out: 232928, in: 509416, why: "Ayari for Garner (MID), +0.1 Draft expected points in GW16, -0.7 to GW20 on your roster if kept (costs later: kept for GW16 points first), sign now (a free agent until the GW16 deadline)" }
    ],
    next_run: {
      gw: 17, waivers: "2026-12-25T11:00:00Z", place_min: 3, place_max: 4, order_after: 16, place_known: true, of: 8,
      claims: [
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW16): 5-4-1, Roefs, Hill, Silva, Mukiele, Elvedi, Branthwaite, Gomez, Anderson, Ampadu, Ayari, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 498016,
      def: [463981, 483067, 200834, 173774, 480455],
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
  timing: { now_vs_later: { by_gw19: 8, by_gw38: 12, breakeven_double_gw17: null, breakeven_later_value: 8 },
    solved: { now: 263.86, later: 259.57, later_gw: 17, never: 253.15, latest: 258.45, latest_gw: 19 } }
};
