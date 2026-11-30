FPL Mission Control: post-waiver run, Mon 30 Nov 2026, shipped as v41 as soon as it is gated (v40 carried E-225 at about 19:00 SAST) (about 22:30 SAST). v39 (17:48 data plus the iPhone menu fix, E-224) went out at about 18:20 SAST; v38 went out at 17:48 SAST on the manager's word ("Publish app as at right now"), from a pre-waiver refresh at 17:28 SAST (f85f44c).

Scheduled task trig_01QuZE4jqj5L9gq3dPhYFNfr fires into session_01Nkqc6yjcoMDTrXm34s8E4S at 19:30Z (21:30 SAST). The manager moved it on 30 Nov (about 16:40 SAST): "Rather leave the scheduled refresh to a full hour after the deadline has closed", meaning the Draft waiver deadline of 20:30 SAST. This supersedes the earlier 21:45 SAST push.

Work from fpl/ on branch claude/fpl-mission-control-master-aw29xl. Never main, never a PR.

THE MANAGER'S ORDERS FOR TONIGHT (30 Nov)
- "The two still to do items should both be pushed at 21:45" SAST. They are:
  - the Draft refresh after the 20:30 SAST waiver run;
  - the Classic comparison of Wildcard 1 now against before the GW19 deadline.
- Draft: "check all the remaining free agents that can improve my team for primarily GW13 and secondarily to get as close to the top of my pool by GW20". His answer: "GW13 points above all". Any signing that raises GW13 is made even at a later cost. GW20 only breaks ties. Nothing that lowers GW13 is signed.
- Classic: "maximise points scored by GW38 … clear comparison between taking the WC 1 now or before GW19 deadline". It is his call before Tue 1 Dec 20:30 SAST. The plan of record stays Wildcard 1 in GW19 (E-179).
- Both games:
  - "maximise points scored every week every month and up until the end of the season";
  - "hyperfocus on the best 11 and bench order for each discreet gameweek";
  - "score the most out of all players in a particular GW, Month and the full season". His answer: "Most points, any player" (expected points, not rank-seeking).

THE CODE (all on the branch before this run)
- b10277c, c0c50d9: E-220, Wildcard 1 now against GW19 like for like (FH_BASE=now, timing.nowFh, five season paths, plan-wcnow).
- b785bcf, 618d752: E-221.
  - Every Classic week's eleven, armband and bench order (plan-week-xi). The Bench Boost week shows the best eleven.
  - The horizons table with the season to GW38.
  - Each lens's eleven.
- The Draft merge: E-219.
  - GW13-first sign-now over every fit free agent: weekFirstSwaps, checked counts, and a "costs later" mark.
  - Each week's eleven and bench GW13–GW20 (df-signnow-xi, df-assault-xiweeks).
  - df-horizons: GW13, December and to the re-draft, with As is, Your plan, Best and Its cost.

STEPS
1. Read ReadNotifications until it is empty. Then `git pull`.
2. **Confirm the waiver run has settled.** Read https://draft.premierleague.com/api/game. If `waivers_processed` is still false, poll every 2 minutes and do not pull before it is true. If it is still false at 20:15Z, run on what is there and say so.
3. **Run the full chain** in the repo with the previous block:
   `git show HEAD:fpl/data/mc_data.json > /tmp/prev_mc.json && bash pipeline/fullchain.sh "$PWD" /tmp/prev_mc.json`
   It takes about 12 minutes, plus about 3.5 for season.py with five paths.
   - Every stage must print exit code 0, and the run must end with CHAINDONE.
   - If pull.sh exits 4 (E-198), re-run it once after 5 minutes.
   - Check data/pre.json for:
     - draftAssault.ok true, with waiversProcessed true;
     - season with five paths, nowfh included;
     - december.ok true;
     - the plan's horizons with the lenses' first-week xi.
4. **Gate:**
   - `bash qa/run.sh`.
   - `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 qa/browser.py`: probe first; re-record with --write-baseline only for the deliberate Plan and Draft changes (plan-week-xi, the horizons season row, plan-wcnow, df-horizons, df-assault-xiweeks); then --mutate invert and --mutate reflow.
   - components and plan_legality must pass E-219, E-220 and E-221 with their mutations.
   - Never loosen a test; restate a live check as its rule (E-193).
   - **GW12 flag:** if FPL still has events[12].finished false (all 10 GW12 fixtures were finished by 29 Nov 18:30Z, so only the flag lags), validate_live and bake A6 stay red. Name them and do not fake them.
5. **Commit and push once,** then read CI on that commit to its conclusion.
6. **As soon as the gate and CI are read (about 20:30Z):** republish https://claude.ai/artifact/D4v61urpJ5jCUTShqzkcdQ as v41 (the artifact numbers each publish).
   - FPL marked GW12 finished at about 15:00Z, so the GW12 checks should be green; name any that are not.
   - Read it back for: the hash, the data time, "Wildcard 1 GW13 (now)", "Every fit free agent checked", "Bench in order", and "Season, to GW38".
7. **Reply, decision first (E-188), with Classic and Draft kept separate.** Never add a Classic figure to a Draft figure.
   - **Draft:**
     - the waiver outcome (the claim lodged was Mbeumo in for Anderson);
     - the sign-now list in order, each line with its GW13 and To-GW20 gains and any "costs later" mark;
     - GW13's best eleven and bench in order;
     - each week's eleven and bench, GW14–GW20;
     - df-horizons: GW13, December and to the re-draft, with as is, plan and best;
     - the head-to-heads.
   - **Classic:**
     - Wildcard 1 GW13 against GW19, each week, December, to GW19, GW20–38 and the season, with the verdict against the proofs' tolerance;
     - this week's action under each;
     - every week's eleven, captain, vice and bench order;
     - the horizons table (GW13, December, to GW19, season);
     - flags.
   - Give the score with its named gaps. Never certify 100.
8. **Re-arm this task** for the GW14 deadline minus 23 hours (2026-12-04T12:00Z, unless the feed says otherwise). Leave the tree clean.

Team names only; never a rival manager's personal name. The user's email stays private.
