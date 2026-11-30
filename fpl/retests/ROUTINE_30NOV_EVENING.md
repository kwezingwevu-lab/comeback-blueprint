FPL Mission Control refresh, about 23 hours before the gameweek deadline. The manager's standing rule of 31 Oct 2026: one fresh run only, 24 hours or less before each deadline, and no other runs. For GW13 he chose "now and tonight" (30 Nov). The 07:12Z pre-waiver run gave the Draft claim and the December plan; this run is the post-waiver one that ships.

On 30 Nov he re-sent "full-on assault on the December month to maximise points" with ultracode on. He then asked:
- for "a view on the points delta for the full season if I take the first wildcard after gw18 but before gw19 deadline";
- to "make sure I win all my mini leagues for the month of December 2026";
- for the app to be "logical and intuitive immediately at very first sight by anyone".

At about 11:00Z he added:
- "Best possible draft squad for a full on assault to score the maximum points";
- "Juxtapose taking wildcard 1 now vs before gw19 deadline. This needs to look at the full season points impact of using wc now vs gw19 on the total points scored in the entire season";
- "Provide estimated remaining time".

His instruction on the plan: "Prioritise draft. Only refresh and update classic after 9pm SAST". The Draft half shipped in the afternoon. This run is the Classic half; it may not start Classic work before 19:00Z.

His answers:
- Wildcard: "Show both; I decide". The plan of record stays Wildcard 1 in GW19 (E-179). Show both side by side with the verdict; the choice is his before the Tue 1 Dec 20:30 SAST deadline.
- Draft: "Free agents, plus trade asks". Asks are listed apart and never counted.

This run is exhaustive and adversarially verified. Since 20 Nov 2026 it is armed for the deadline minus 23 hours, an hour after the Draft waiver run starts (E-198). Do the whole refresh in one session. Work from fpl/ on branch claude/fpl-mission-control-master-aw29xl, never on main, and never open a PR.

THE CODE (30 Nov):
- 9b9dd0d: E-209, E-210.
- 1ff3cf8: E-211 (the free hit and bench boost searched as a pair) and E-212 (the Part M NaN guard).
- c986ab1: E-213 to E-216. The full-season view: season_ep.cjs and season.py, four paths compared like for like. The December race (december.cjs, folded by precompute). fetch_live fetching rivals' previous picks after a free hit. The first-sight app.
- e3d653c: E-217, the Draft full assault. pipeline/draft_assault.cjs writes PRE.draftAssault through precompute. df-assault is PRIMARY.draft and shows: tonight's step, the fifteen to field, the values as is / fifteen / weekly, the week-by-week signings, the head-to-heads before and after, and the trade asks.

All were reviewed, two skeptics per finding, and fixed. CI on them fails only on the stale 27 Nov block's live checks; no republish rests on them. The 07:12Z and 11:05Z morning blocks are not committed and are superseded by this pull.

TIMING: FPL prices change overnight at about 01:30Z. This run must be committed, pushed and CI-green before then. Do not leave it uncommitted overnight. Hard stop about 01:00Z: if the WC-now code is not proven by then, ship the refresh without it and say so.
IN-PLAY GUARD: before pulling, read bootstrap events[is_current].finished. If it is false, bake nothing, re-arm this routine with run_once_at 60 minutes from now, and end the turn.

1. Read ReadNotifications until it is empty. Then `git pull` and read:
   - the 30 Nov RETEST_v110 section, rounds 1 to 4 and the reviews;
   - the last 300 lines of fpl/ERRORS.md (E-195 to E-217);
   - CLAUDE.md N1 (the 30 Nov rule, the E-211 joint search, the season and month notes) and N2 (the full assault), and N2b.
   In a new container run `npm ci`, `python3 -m pip install -r pipeline/requirements.txt` and `python3 -m pip install playwright==<the Node playwright package's version>` first.
2. Pull and bake in ONE step (E-163):
   - pull.sh;
   - `node data/fetch_live.cjs --draft-league 46148`;
   - bake.js with --prev set to a copy of git show HEAD:fpl/data/mc_data.json;
   - calibrate.js, then export.js.
   If pull.sh exits 4 (E-198), bake nothing, re-arm in 20 minutes and end the turn. Then run `node pipeline/state.cjs` and list the transfers it prints.
3. Solve chain, one solve per core:
   - solve.py 240; chip_timing (TL 240);
   - solve_scenario.py now, later and never (900, --gap 0.004);
   - latest_wildcard.py;
   - `python3 pipeline/free_hit.py`: it must exit 0, write pairsComplete true and 30 pairs, every re-solve Optimal or within gap;
   - horizons.py season, month and gameweek.
3b. WILDCARD 1 NOW vs GW19, LIKE FOR LIKE WITH THE FREE HIT AND BENCH BOOST IN BOTH (new code; the manager's ask)
   free_hit.py --base=now, using route (a) from the solve scout:
   - It reads `--base=now` or `FH_BASE=now` (solve.ARGS treats a leading number as the time limit).
   - The base is the kept timing.now. Refuse, naming why, if its wildcard week is not before every candidate free-hit week, or if a week is fixed.
   - wc_gw is the base's wildcard week. solve_window(..., wc_spent=True) skips latest_wildcard.py.
   - The suffix carries wildcard=False once the wildcard is played.
   - Pinned bench-boost bases are built on a shifted input after the GW13 wildcard week, with the wildcard off so no swap is possible, and the prefix is joined.
   - The "latest" literals become the base key.
   - It writes timing.freehitNow, never timing.freehit. The grid is the same 5 pinned bases plus 20 pairs (about 30 to 45 s).
   Then fold and compare:
   - plan.cjs folds it as timing.nowFh. Check it against timing.now: same base, the prefix, the wildcard week, December, every gap under 0.01. It writes top-level weeks. The plan of record does not change.
   - season_ep.cjs adds a fifth path, nowfh. planKey is extended only when nowfh is present, so committed blocks keep their digest.
   - season.py runs five paths and adds:
     - wc_timing_fh = plan − nowfh (Wildcard 1 GW19 against GW13, both with the free hit and bench boost in their best December pair);
     - freehit_now = nowfh − now.
   - precompute.cjs and partm.cjs lead with it.
   App, Plan tab: plan-wcnow replaces the plan-season block under the strip in the primary panel. Two .pst cards:
   - "Wildcard 1 GW13 (now)": season total, to GW19, GW20 to 38, and this week's action (a 15-man rebuild);
   - "Wildcard 1 GW19 (your rule)": the same, with this week's transfers.
   One verdict line reads wc_timing_fh against the proofs' tolerance and says the choice is his. Label or point the duplicate numbers in plan-choice, the strip card and the landing's Why at it. It reads "now" only when the solver's week equals MC.gw.next.
   Tests, each with a mutation, never loosened:
   - plan_legality nowFhVerdict: the replay, one wildcard in now's week, the free hit and bench boost in December, the prefix, the total, a complete grid, best = max. pairsOk is parameterised by block.
   - components: the season rule over five paths; plan-wcnow render checks; MCP_SEASON gains nowfh.
   Morning reference (07:12Z, free hit held in every path): GW19 against GW13 −6.28 (−9.73 to GW19, +3.45 after, inside the proofs). Expect the like-for-like with the free hit in both to differ; report it honestly whichever way it falls.
   Then run plan.cjs (it must log "free hit folded ... pairs of weeks") and `node pipeline/season_ep.cjs`. Then run `python3 pipeline/season.py 600`: it must print five paths and both like-for-like lines, and exit 0 with every window gap under 0.01. Then `weekly.cjs --version 110` and build.cjs. Check data/pre.json carries:
   - december.ok true, with 0 rivals unread;
   - a season block with five paths, not a "solved for another plan" refusal;
   - draftAssault.ok true on post-waiver data, with every move labelled "free" (sign) or locked.
4. Chips: no chip before GW13 (E-181); Wildcard 1 in GW19 unless the manager says otherwise (E-179); the free hit and bench boost in their best December pair (E-209, E-211).
   Morning result (07:12Z, joint search):
   - free hit GW15, bench boost GW18, 465.83 to GW19. Next best: GW15 with BB GW16 or GW17, 464.98. Holding the free hit: 461.05.
   - GW13 moves: Gabriel, Hill, Tavernier, Barry and Silva in for Guéhi, Tarkowski, Brobbey, Saka and van Ewijk. Captain Haaland, vice Rogers, £2.2m left.
   Season (morning, like for like, free hit held in every path): Wildcard 1 GW19 against the solver's GW13 −6.28; against none +1.01; the free hit +5.35; the plan against the solver's best −0.93.
   December first-place chances, rival chips counted (held in brackets):
   - Forecast to Glory 47% (68);
   - Nineteen45 27% (71);
   - Marvelous Matchups 35% (63);
   - CL Mini 21% (50);
   - Gentlemen's 18% (63);
   - CL!! 21% (50).
   New flags since the morning: Vuskovic d 75 (in the morning's GW15 free-hit fifteen), Bogle s. Report every change against the morning.
5. Gate: run `bash qa/run.sh` alone. Then run `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 qa/browser.py`: probe first, re-record with --write-baseline only for deliberate changes (plan-wcnow is one), then run --mutate invert and --mutate reflow.
   - plan_legality must pass E-206, E-209, E-211, nowFhVerdict and their mutations.
   - components must pass E-212, E-217 and the first-sight checks (E-213 to E-216, the season rule with five paths).
   A live check pinned to a past week is restated as its rule; never loosen one. WebKit and iOS run on CI only.
6. DECEMBER AUDIT WORKFLOW (ultracode, read-only, about 12 agents, before the commit). Five auditors, then two skeptics on each finding that would change a decision:
   - (a) Classic flags and prices. Check every planned buy, the captain and vice, and the free-hit fifteen against the live feed. Check both GW13 actions (five transfers, or the GW13 wildcard rebuild) against net transfers and cost_change_event. Advise whether to act tonight before the 01:30Z price change; this is a judgement, labelled so.
   - (b) Chip weeks. Read back both pair grids (all proven, the best truly best). Check blanks or doubles in the free-hit and bench-boost weeks.
   - (c) Captaincy per December week, and the GW13 survivor-league risk band (survivorView).
   - (d) Draft. Read back with the engine's own functions only:
     - the waiver outcome (the claim was Mbeumo in for Anderson; Yoh-Nited was 1st of 8);
     - the sign-now list and its order, and the eleven after signing;
     - the assault recomputed after waivers (GW13's "after tonight's waivers, sign Manzambi for Janelt" line, if he is still free);
     - the next run's claims, with the place range.
   - (e) The December race, the season view and plan-wcnow. Check:
     - rv-december: chips never above held, 0 rivals unread, the toBeat teams, the levers;
     - the season deltas equal the path differences, and wc_timing_fh equals plan − nowfh.
   Fold in the pre-ship checks:
   - live Draft signability;
   - live Classic flags;
   - the render against weekly.js;
   - 390px screenshots of the landing, Rivals, Plan (plan-wcnow), Chips and Draft (df-assault), read by eye.
   Fix what survives, then re-run the touched suites.
7. Ship:
   - partm.cjs --replaced d124125fa8a15576 (the committed Part M is still that plan's);
   - finish the 30 Nov RETEST section: the evening run, both pair grids, the WC-now juxtaposition, the season and month figures, the audit, the waiver outcome, gate counts, CI;
   - `node qa/privacy.cjs`;
   - ONE commit and push, then read CI on it to its conclusion.
   Republish https://claude.ai/artifact/D4v61urpJ5jCUTShqzkcdQ as version 37 ONLY when CI is green (E-199). Read it back: the hash, the data time, "Free Hit GW", "who wins each league", "Full assault", "Wildcard 1 GW13 (now)". If red, fix and push again. If it cannot be green in time, do not republish and say so.
8. Reply, decision first (E-188), Classic and Draft kept separate. Lead with Wildcard 1 NOW vs GW19 over the full season, like for like with the free hit and bench boost in both:
   - the season totals, to GW19, and GW20 to 38;
   - this week's action under each;
   - the verdict against the proofs' tolerance;
   - "your call before Tue 1 Dec 20:30 SAST".
   Then give:
   - the held-free-hit deltas (against the solver's week and against none), the free hit's own worth, and the plan against the solver's best;
   - each December league's chance of first, held and with rival chips. Say it honestly: no plan can guarantee first in all six. Give the levers that are his;
   - the December chip calendar, with the next-best pairs;
   - GW13 moves, captain, vice, eleven and bench;
   - the as-is elevens read off the app (sq-asis, df-asis);
   - transfer-timing advice and flags.
   Draft:
   - the Mon 30 Nov waiver outcome first (the claim was Mbeumo in for Anderson);
   - the sign-now part in order and the next-run part as the sheet lists it;
   - the assault after waivers: the fifteen, the weekly plan, the head-to-heads before and after, the trade asks;
   - the month's six head-to-heads.
   Also give:
   - the GW12 Classic and Draft results;
   - Saka out to about 20 Dec, Tarkowski suspended to 13 Dec, Brobbey out;
   - what changed in the app at first sight;
   - the score, with its named gaps.
9. Re-arm this routine with run_once_at set to the next gameweek's deadline minus 23 hours, from events[is_next]. For GW14 the deadline is 2026-12-05T11:00Z, so 2026-12-04T12:00Z unless the feed says otherwise. Leave the tree clean.

Never certify 100. Never add a Classic figure to a Draft figure. Never commit a rival manager's personal name.
