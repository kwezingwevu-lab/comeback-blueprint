// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan 74400ffa6672125b (the manager's choice: wildcard GW19 (built from the never plan); free hit GW15 added (pipeline/free_hit.py)), block baked 2026-12-05T00:13:16.528Z, live snapshot 2026-12-05T00:13:13Z.
const WEEKLY = {
  version: 110, gw: 14, written: "2026-12-05", hash: "74400ffa6672125b",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-12-05T00:13:16.528Z (export hash 74400ffa6672125b); data/live.json fetched 2026-12-05T00:13:13Z",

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
    // data/plan.json weeks[0].squad: Konsa, Rogers, Hill, Tavernier, Janelt, Verbruggen, De Cuyper, Gomez, Muharemović, Calvert-Lewin, Isak, Haaland, Mbeumo, Kinsky, Silva.
    // Buys Muharemović; sells Diop.
    wildcard15: [31, 40, 60, 68, 98, 109, 115, 127, 334, 346, 379, 411, 427, 496, 566],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [31, 40, 68, 109, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 989,
    captain: 411, vice: 566,                            // Haaland, Silva — the armband the app prints for GW14 (C1 rule 2, then no tie-break); the solver's own: Haaland, Silva
    plan_captain: 411, plan_vice: 566,
    second_view: {"gw":14,"usable":false,"why":"other-gw","taken":[]},
    // Without the chip: the plan of record's own GW14 week (no chip is played in it).
    fallback: {
      moves: [{out: 259, in: 334}],
      captain: 411, vice: 566                            // Haaland, Silva
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [{out: 259, in: 334}],
    hits: 0, ft_before: 1, ft_after: 1, bank_after: 0,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.10% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 399.81 Classic expected points from GW14 to GW19, 0 hits.",
      "Chips in the plan: FH GW15, BB GW17, WC GW19.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 1 into GW14, 1 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "No flagged player is kept outside the eleven.",
      "Konsa, Rogers, Tavernier, Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW14 for 401.65 Classic expected points to GW19; the plan of record (wildcard GW19) is 399.81, 1.84 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW14) 401.65, later (GW15) 398.99, never 389.72 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (8 changes, 3.96 that week), worth 393.68 Classic expected points, which is 6.13 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 389.72, so the chip is worth 10.09 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 7.2 and the break-even for waiting at 9.4 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW14 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 0 players to sign now; 3 claims for the next waiver run, Fri 11 Dec 15:30 SAST, where you claim between 1st and 4th of 8 (the order is the table after GW14, bottom first, and GW14 is still to be played).",
    claims: [
    ],
    next_run: {
      gw: 15, waivers: "2026-12-11T13:30:00Z", place_min: 1, place_max: 4, order_after: 14, place_known: true, of: 8,
      claims: [
        { out: 173774, in: 215136, why: "N.Williams for Elvedi (DEF), +0.5 Draft expected points in GW15, +0.6 from GW15 to GW20, locked until the next waiver run, Fri 11 Dec 15:30 SAST, so lodge it as a claim before then" },
        { out: 166989, in: 215379, why: "Anderson for Tielemans (MID), +0.2 Draft expected points in GW15, +1.6 from GW15 to GW20, locked until the next waiver run, Fri 11 Dec 15:30 SAST, so lodge it as a claim before then" },
        { out: 430871, in: 432422, why: "Tonali for Cunha (MID), +0.2 Draft expected points in GW15, +0.8 from GW15 to GW20, locked until the next waiver run, Fri 11 Dec 15:30 SAST, so lodge it as a claim before then" }
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW14): 5-4-1, Roefs, Silva, Hill, Branthwaite, Elvedi, Murillo, Mbeumo, Ampadu, Cunha, Tielemans, N.Jackson.
    xi: {
      formation: "5-4-1",
      gk: 498016,
      def: [483067, 463981, 480455, 173774, 575476],
      mid: [446008, 199598, 430871, 166989],
      fwd: [517052]
    },
    second_view: {"gw":14,"usable":false,"why":"other-gw","taken":[]},
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "FH", gw: 15},{set: 1, chip: "BB", gw: 17},{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: FH GW15, BB GW17, WC GW19. free hit GW15, bench boost GW17: the best December weeks (the manager's rule of 30 Nov 2026), the two searched together over 20 pairs of weeks; the squad and bank go back after the free hit."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 12, promote_at_gw: 14 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 9, by_gw38: 12, breakeven_double_gw17: null, breakeven_later_value: 9 },
    solved: { now: 401.65, later: 398.99, later_gw: 15, never: 389.72, latest: 393.68, latest_gw: 19 } }
};
