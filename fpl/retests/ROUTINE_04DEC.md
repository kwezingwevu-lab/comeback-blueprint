FPL Mission Control: the Friday waiver run, 4 Dec 2026 (GW14), and the Tuesday flag check before it.

Work from fpl/ on branch claude/fpl-mission-control-master-aw29xl. Never main, never a PR. The artifact is https://claude.ai/artifact/D4v61urpJ5jCUTShqzkcdQ (v41 went out on 1 Dec, about 01:00 SAST, with the certainty lines and the calibration scorecard).

THE MANAGER'S STANDING ORDERS
- Draft: "GW13 points above all" became the weekly rule: the coming gameweek first, GW20 only breaks ties, nothing that lowers the coming week is signed or claimed.
- Classic: Wildcard 1 in GW19 stays the plan of record (E-179), shown beside Wildcard 1 now. His call each week.
- Every figure carries how sure it is, with its basis and limits (N5, E-228, E-229). Nothing is certified 100.
- Classic and Draft are never added or compared (N3). Team names only for rivals.
- Routing: plan and review on the strongest tier; mechanical runs (suites, chain stages, commits, CI reads) on the cheapest tier that clears verification first time.

A. TUESDAY 1 DEC, 15:00Z (17:00 SAST): FLAGS BEFORE THE CLASSIC GW13 DEADLINE (18:30Z)
1. `bash pipeline/pull.sh` into a scratch copy, or read bootstrap-static directly. Compare status, chance of playing and news for the plan's GW13 fifteen (the five buys Gabriel, Hill, Tavernier, Barry, Silva included), the captain and vice, and the Draft eleven, against data/mc_data.json.
2. Nothing changed: reply in two lines and stop. Do not rebuild.
3. A starter or a buy is newly flagged: run `bash pipeline/fullchain.sh "$PWD" <prev mc_data.json>`, gate, commit, push, read CI to green, republish, and reply decision first with what changed and its certainty line.

B. FRIDAY 4 DEC, 12:00Z (14:00 SAST): BEFORE THE DRAFT WAIVER RUN (14:00Z, 16:00 SAST)
1. Read ReadNotifications until it is empty. `git pull`.
2. Run the full chain on fresh data: `git show HEAD:fpl/data/mc_data.json > /tmp/prev_mc.json && bash pipeline/fullchain.sh "$PWD" /tmp/prev_mc.json`.
   - Stages now include LEGAL (after PLAN), PRECOMPUTE, LEDGER (score, then append) and SCORECARD before BUILD. Every stage must exit 0 and the run must end with CHAINDONE.
   - The ledger scores GW13's forecasts now that the week is played: read `data/forecast_ledger.json`'s summary and quote what settled (one row per event in each series; under eight resolved gameweeks it says "too few to say").
   - Then `node pipeline/partm.cjs` (Part M of CLAUDE.md).
3. Gate: `bash qa/run.sh`; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 qa/browser.py` (probe first; re-record the baseline only for a deliberate change, then --mutate invert and --mutate reflow). Never loosen a test (E-193).
4. Commit and push once. Read CI on that commit to its conclusion (`gh api repos/kwezingwevu-lab/comeback-blueprint/commits/<sha>/check-runs`). Nothing is quoted as final before CI is green (E-227).
5. Republish the artifact and read it back: the hash, the data time, the claims sheet in lodging order with its Lands column (fractions from the record, never 100%), the December table (calibrated), the scorecard.
6. Reply, decision first, Classic and Draft apart:
   - Draft: the claims to lodge before 16:00 SAST, in order, each with its GW14 gain, its points to GW20 and its "How sure" line; the eleven and bench for GW14.
   - Classic: GW14's move, captain and vice with their certainty lines; Wildcard 1 now against GW19 as it stands.
   - What GW13 did to the forecasts (the ledger), in two lines.
   - The score with its named gaps; never 100.
7. Re-arm the next run for after the Friday waiver run settles (about 15:00Z), then for the GW14 deadline.

KNOWN LIMITS TO CARRY
- The plan's level (0.93 give or take 0.07) is a judgment, not a fit; December's chances are scored when the month's table closes.
- The land-odds record is 16 claims at six runs, replayed outside the chain.
- Nothing above a 75% chance has been tested on the record.
