// WEEKLY STRATEGY ENGINE — decisions only (CONTRACT §4). WRITTEN BY pipeline/weekly.cjs — do not edit by hand;
// change the inputs and re-run it after pipeline/plan.cjs. Classic entries are FPL element ids; Draft entries are
// player codes (join on code, never on id). The figures in the comments and the why lines are the plan's own at
// the moment of writing; the app's engines recompute every figure it shows.
// Plan d124125fa8a15576 (the manager's choice: wildcard GW19 (built from the never plan)), block baked 2026-11-27T07:15:00.505Z, live snapshot 2026-11-27T07:14:57Z.
const WEEKLY = {
  version: 110, gw: 12, written: "2026-11-27", hash: "d124125fa8a15576",
  source: "pipeline/plan.cjs on data/mc_data.json baked 2026-11-27T07:15:00.505Z (export hash d124125fa8a15576); data/live.json fetched 2026-11-27T07:14:57Z",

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
    // data/plan.json weeks[0].squad: Verbruggen, De Cuyper, van Ewijk, Tarkowski, Guéhi, Gomez, Mbeumo, Rogers, Janelt, Calvert-Lewin, Haaland, Kinsky, Diop, Saka, Brobbey.
    // Buys ; sells .
    wildcard15: [109, 115, 175, 229, 388, 127, 427, 40, 98, 346, 411, 496, 259, 12, 552],
    // Rule C1.6's only exemption, declared (smoke_wk reads it): the fifteen's players at or over the 60% rival-ownership
    // gate. The plan keeps them because they maximise expected points (v110 §1.2).
    locks: [40, 109, 115, 411],
    // The fifteen's cost at today's prices, recorded so the Plan tab reads it out of the block (E-088).
    wildcard15_cost_written: 966,
    captain: 127, vice: 427,                            // Gomez, Mbeumo — the plan's own armband for GW12
    // Without the chip: the plan of record's own GW12 week (no chip is played in it).
    fallback: {
      moves: [],
      captain: 127, vice: 427                            // Gomez, Mbeumo
    },
    chip: null,
    // The week's own ledger, replayed from the rules (data/plan.json replay), never the solver's variables (E-180).
    transfers: [],
    hits: 0, ft_before: 4, ft_after: 5, bank_after: 27,
    manager_choice: "wildcard GW19",
    notes: [
      "The plan of record is the manager's choice (wildcard GW19): the optimiser's no-wildcard plan (pipeline/solve.py, HiGHS), proved within 0.39% of the best plan without a wildcard, with the fifteen rebuilt in GW19: 509.32 Classic expected points from GW12 to GW19, 1 hits.",
      "Chips in the plan: BB GW16, WC GW19; the best free-hit week is GW15 at +5.37, not taken.",
      "Free transfers come from the replayed ledger (data/plan.json replay), never the solver's own variables: 4 into GW12, 5 after it.",
      "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).",
      "Kept but flagged, so not in the eleven unless cleared: Tarkowski s 0%, Saka i 0%, Brobbey i 0%.",
      "Rogers, Verbruggen, De Cuyper, Haaland are at or over the 60% rival-ownership gate and kept on purpose; the rule-pure search on the Plan tab prices the difference."
    ],
    why: [
      "The cost of the manager's rules: the solver's own best plan under the GW13 rule plays the wildcard in GW13 for 527.87 Classic expected points to GW19; the plan of record (wildcard GW19) is 509.32, 18.55 less.",
      "Timing (data/plan.json timing): wildcard at the solver's week (GW13) 527.87, later (GW14) 524.92, never 507.17 Classic expected points to GW19.",
      "The wildcard as late as the rules allow, GW19 (the last deadline before set one expires): the no-wildcard plan to the week before, then the fifteen rebuilt for that week (6 changes, 2.15 that week), worth 509.32 Classic expected points, which is 0.00 below the plan, so waiting to the end costs at most that plus the proof tolerance. It is a plan built from a proven one and replayed against the rules, and a floor, not a proved best. Points are counted only to GW19, so a wildcard played in the last week is credited with that week alone and none after it: the cost is what waiting gives up, not the whole comparison.",
      "Without the wildcard the best plan found is 516.77, so the chip is worth -7.45 over the window.",
      "The app's own timing model (src/engine.js wildcardTiming) puts the five-gameweek deficit of the current fifteen at 39.7 and the break-even for waiting at 63.9 by GW19."
    ]
  },

  draft: {
    // buildDraftSheet (src/mc_analysis.js), the same call data/pre.json makes. This gameweek's waivers have settled (E-203): claims
    // holds only free agents to sign before the deadline, each with the drop that costs least, in this order; next_run holds the
    // locked players worth a claim at the next waiver run, each drop taken from the roster those signings leave.
    pool: "api",
    pool_note: "League 46148: the ins are players in the league's own feed, and the waiver model reproduces the league's claim log (qa/waiver_log.cjs). Waivers for GW12 have settled, so a free agent is signed instantly until the deadline and a player dropped in that run is locked until the next. 4 players to sign now; 2 claims for the next waiver run, Mon 30 Nov 20:30 SAST, where you claim between 1st and 3rd of 8 (the order is the table after GW12, bottom first, and GW12 is still to be played).",
    claims: [
      { out: 442299, in: 427623, why: "Richards for Affengruber (DEF), +0.8 Draft expected points in GW12, -2.3 to GW20 on your roster if kept (costs later: kept for GW12 points first) (a next-run claim below swaps him out after GW12), sign now (a free agent until the GW12 deadline)" },
      { out: 109745, in: 498016, why: "Roefs for Arrizabalaga (GKP), +0.2 Draft expected points in GW12, +1.7 to GW20 on your roster if kept, sign now (a free agent until the GW12 deadline)" },
      { out: 432422, in: 199598, why: "Ampadu for Tonali (MID), +0.0 Draft expected points in GW12, +1.1 to GW20 on your roster if kept (a next-run claim below swaps him out after GW12), sign now (a free agent until the GW12 deadline)" },
      { out: 204580, in: 215379, why: "Anderson for Janelt (MID), +0.0 Draft expected points in GW12, +0.3 to GW20 on your roster if kept, sign now (a free agent until the GW12 deadline)" }
    ],
    next_run: {
      gw: 13, waivers: "2026-11-30T18:30:00Z", place_min: 1, place_max: 3, order_after: 12, place_known: true, of: 8,
      claims: [
        { out: 427623, in: 171314, why: "Rúben for Richards (DEF), +0.5 Draft expected points in GW13, +2.0 from GW13 to GW20, locked until the next waiver run, Mon 30 Nov 20:30 SAST, so lodge it as a claim before then" },
        { out: 199598, in: 614071, why: "Manzambi for Ampadu (MID), +0.1 Draft expected points in GW13, +0.3 from GW13 to GW20, locked until the next waiver run, Mon 30 Nov 20:30 SAST, so lodge it as a claim before then" }
      ]
    },
    // The best eleven of the roster the sign-now lines leave (src/mc_engine.js bestXI for GW12): 5-3-2, Roefs, Hill, Silva, Murillo, Richards, Mukiele, Gomez, McAtee, Ampadu, N.Jackson, McBurnie.
    xi: {
      formation: "5-3-2",
      gk: 498016,
      def: [463981, 483067, 575476, 427623, 200834],
      mid: [514254, 432714, 199598],
      fwd: [517052, 169432]
    },
    watchlist: []
  },

  chips: {
    set1_expires_gw: 19,
    planned: [{set: 1, chip: "BB", gw: 16},{set: 1, chip: "WC", gw: 19}],
    rule: "No chip before GW13 (the manager's rule of 22 Oct 2026: chips are kept for his last-man-standing league too) and Wildcard 1 in GW19 (his choice of 20 Oct 2026).", chips_from_gw: 13, wc1_gw: 19,
    note: "Chips from data/plan.json: BB GW16, WC GW19. The free hit is held; its best week is GW15."
  },

  // tournament(live) on data/live.json: notes only; the engine recomputes them every render.
  tournament: { leader: "player_xg", transitions: 10, promote_at_gw: 12 },

  // wildcardTiming(ctx) — the app engine's note; `solved` is the optimiser's (data/plan.json timing).
  timing: { now_vs_later: { by_gw19: 64, by_gw38: 73, breakeven_double_gw17: null, breakeven_later_value: 64 },
    solved: { now: 527.87, later: 524.92, later_gw: 14, never: 507.17, latest: 509.32, latest_gw: 19 } }
};
