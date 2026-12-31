// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan afa4be03a5ec7d73 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-12-31T20:13:21.080Z, live snapshot 2026-12-31T20:13:17Z.
const WEEKLY = {
  version: 110, gw: 19, written: "2026-12-31", hash: "afa4be03a5ec7d73",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-31T20:13:21.080Z (export hash afa4be03a5ec7d73); data/live.json fetched 2026-12-31T20:13:17Z",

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
    // data/plan.json weeks[0].squad: Gabriel, Verbruggen, Van Hecke, De Cuyper, Groß, João Pedro, Muharemović, Calvert-Lewin, Wirtz, Szoboszlai, Isak, Trafford, Barnes, Gibbs-White, Silva.
    // Buys Gabriel, Van Hecke, Groß, João Pedro, Wirtz, Szoboszlai, Barnes, Gibbs-White; sells Janelt, Tavernier, Rogers, Ødegaard, Konsa, Haaland, Hill, Gomez.
    wildcard15: [4, 109, 112, 115, 124, 165, 334, 346, 366, 368, 379, 385, 453, 480, 566],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [109, 115, 124],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 987,
    captain: 379, vice: 4,                            // Isak, Gabriel — the armband the app prints for GW19 (C1 rule 2, then no tie-break); the solver's own: Isak, Gabriel
    plan_captain: 379, plan_vice: 4,
    second_view: {"gw":19,"usable":true,"why":"","taken":[]},
    // Without the chip: the optimiser's no-wildcard scenario, week one (data/plan.json noWildcard, 59.51 Classic expected points to GW19).
    fallback: {
      moves: [],
      captain: 379, vice: 411                            // Isak, Haaland
    },
    chip: "wildcard",
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 60, in: 4}, {out: 31, in: 112}, {out: 40, in: 366}, {out: 15, in: 480}, {out: 68, in: 368}, {out: 127, in: 453}, {out: 98, in: 124}, {out: 411, in: 165}],
    hits: 0, ft_before: 2, ft_after: 2, bank_after: 1,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.00% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 64.69 Classic expected points from GW19 to GW19, 0 hits.",
      "Chips in the plan: WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 2 into GW19, 2 after it, because a wildcard week keeps the count.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Verbruggen, De Cuyper, Groß are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW19 for 65.94 Classic expected points to GW19; the plan of record (wildcard GW19) is 64.69, 1.25 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW19) 65.94, later (GWundefined) 59.51, never 59.51 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the fifteen rebuilt this week, from the squad as it stands (8 changes, 5.18 that week), worth 64.69 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 59.51, so the chip is worth 5.18 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 0.0 and the break-even for waiting at 0.0 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    // The signings were decided by hand on 31 Dec 2026, 21:50 SAST (pipeline/intel.js signings, E-315): Drawn 40,000 times with Murillo out for gameweek 19 on his five yellow cards. Justin for Murillo adds about 1.1 expected points in GW19 and costs about 1.7 in GW20, when Murillo is back at about 90%, so the two gameweeks together lose about 0.6. Nobody is signed. Read again on Fri 1 Jan at 14:00 SAST.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW19 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 0 players to sign now; 0 claims for the next waiver run, Mon 4 Jan 20:00 SAST, where you claim 4th or 5th of 8 (the order is the table after GW19, bottom first, and GW19 is still to be played).",
    claims: [
    ],
    next_run: {
      gw: 20, waivers: "2027-01-04T18:00:00Z", place_min: 4, place_max: 5, order_after: 19, place_known: true, of: 8,
      claims: [
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW19): 4-5-1, Roefs, Silva, Mukiele, Elvedi, Branthwaite, Mac Allister, Hinshelwood, Gomez, Mainoo, Mbeumo, N.Jackson.
    xi: {
      formation: "4-5-1",
      gk: 498016,
      def: [483067, 200834, 173774, 480455],
      mid: [243016, 532529, 514254, 516895, 446008],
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
    solved: { now: 65.94, later: 59.51, later_gw: null, never: 59.51, latest: 64.69, latest_gw: 19 } }
};
