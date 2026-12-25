# Handover: the GW16 refresh rehearsal in Claude Duet, stopped on Fri 11 Dec 2026 at 13:46Z (15:46 SAST)

The manager asked on 11 Dec for the Gameweek 16 refresh to run in Claude Duet, then for it to be rehearsed there the same
afternoon ("Rehearse now", 13:13Z), and at 13:36Z for every build to move to Claude Code ("Move all now"). This file is what
the rehearsal proved, what it found red, what it could not prove, and what the GW16 refresh on Fri 18 Dec needs. Nothing here
is a release. The rehearsal published nothing, merged nothing and opened no pull request.

Every figure below was read from a log or a feed named beside it. Where something was not run, it says so.

**Updated 13:55Z (second save, d808434), after the first save (f9d13be):** the GitHub check on f9d13be was read to its end and is red at
`calibration`, 116/118, on two checks that fail on any tree built after a waiver run. It is the likeliest thing to stop
Friday's publish. See section 3, first bullet, and section 5, item 1.

## 1. What is on this branch

- Branch `claude/project-thread-qr3644`, cut from `claude/fpl-mission-control-master-aw29xl` at 6c7b86d (the tip at 13:12Z).
- One commit on top of it: the full chain's outputs on live data pulled at 13:37:54Z, **after** the GW15 Draft waiver run
  settled, plus this file and `retests/gw16_rehearsal/`. No source file, suite or rule was edited (`src/`, `qa/`,
  `pipeline/*.js|cjs|py|sh` and `data/*.cjs` are byte-identical to 6c7b86d).
- Block baked 2026-12-11T13:37:57.656Z, live snapshot 13:37:54Z, plan hash e666ce74224b5daf, `waiversProcessed` true.
  Part M of CLAUDE.md was rewritten by `pipeline/partm.cjs` from this plan.
- The second view (Solio Analytics) on this branch is the 08:34Z copy, marked stale by the SOLIO stage: the Claude Duet
  computer is not allowed to reach that host. A run from Claude Code will read it fresh.
- This tree carries every defect 6c7b86d carried (HANDOVER_11DEC.md, 40 findings, 14 major). It is evidence, not a
  candidate: take the tools and the findings from it, and re-run the chain where the fixes are.

## 2. What the rehearsal proved

Two full runs, both on live feeds from the Claude Duet cloud computer (4 cores, Node 22.23.5, Python 3.13.18,
scipy 1.17.1, numpy 2.4.6 in a venv, `npm ci` from the lockfile).

| | Shake-out, before the waiver run | Rehearsal, after the waiver run |
|---|---|---|
| Pull | 13:16:17Z, 90 feeds fetched, 0 kept, 0 missing | 13:37:54Z, every feed fetched |
| Chain (`pipeline/fullchain.sh`) | every stage 0, CHAINDONE, 13:16:01 to 13:23:06Z (7 min 05 s) | every stage 0, CHAINDONE, 13:37:38 to 13:45:26Z (7 min 48 s) |
| Independent reconciliation (`xcheck.cjs`) | 14 of 14 groups, 13,748 field comparisons, 0 differ | 14 of 14 groups, 13,716 field comparisons, 0 differ |
| Gate (`qa/run.sh`, 3000 dev count) | 42 of 42 steps ran in 14 min 20 s: 34 green, 7 browser suites could not start, 1 red that is an artefact (below) | **not run** (stopped at step 3 when the work moved) |
| After the stop | | `node build.cjs` re-run whole, `tdz_check` CLEAN, `validate_live` 145/145, `plan_legality` 86/86, reconciliation re-run: all pass |

What follows from that:

1. **The whole data chain runs clean from a fresh checkout in under eight minutes**, twice, with no stage skipped: pull, fetch,
   bake, calibrate, export, state, second view, solve, timing, three scenarios, latest wildcard, free hit twice, three
   horizons, plan, legality, season, weekly, both calibration refits, forecast, precompute, ledger, scorecard, build.
   Every solve closed (largest gap about 0.10%).
2. **The waiver guard works as written.** `/api/game` read `waivers_processed false, processing_status "w"` from 13:30Z and
   `true, "n"` at 13:37:38Z, so the run took between six and eight minutes today. The hour between the run and the refresh
   is ample. The pull's own E-198 guard then passed.
3. **The block matches the game, field for field.** `xcheck.cjs` shares no code with the pipeline: it works every expected
   value out from the raw feeds and compares it with `data/mc_data.json`, `data/weekly.js`, `state/kwezi.json`, `data/plan.json`
   and the built page. Its 14 groups: the calendar and all 38 deadlines; all 380 fixtures; price, status, chance, points,
   minutes, club, position, name and ownership of all 580 players in the block; every Classic gameweek's points, total, rank,
   bank, value, transfers, hits and bench; the picks of all 14 gameweeks; purchase and selling price of the fifteen by the
   game's rule, and the free transfers replayed and proved against the hits charged; every league rank; the saved state;
   the Draft table, waiver order, 152 matches and every Draft deadline, waiver and trade time; all eight rosters and every
   player's owner through the code join; his Draft fifteen of every gameweek; the legality of the Classic week on today's
   prices and flags (shape, club cap, budget, hits, captain); the Draft sheet (every claim unowned, like for like, fit, his
   own drop, never lowering the coming gameweek); and that the page carries this block's time and this plan's hash.
4. **The `qa/calibration.cjs` check that is red on 6c7b86d is green after a fresh full chain.** On 6c7b86d the suite is
   117/118 and the red line is "(j) the committed ledger is append-only over publishes" (read from that run's log,
   run 48762402995): the committed ledger did not match the committed `data/pre.json`. After a fresh chain that line
   passes, on the shake-out tree (118/118) and on this branch's commit. That red belonged to the half-regenerated
   committed tree, not to the code. The suite is still red on this branch's commit for a different reason: section 3.
5. **Every suite that needs no browser passed on the shake-out tree**: privacy 27/27, no_frozen 6/6, visual 57/57,
   validate_live 145/145, waiver_log 13/13 (152/152 claims), prices 12/12, parity 51/51, bake 52/52, export_hash 36/36,
   calibration 118/118, certainty 145/145, forecast 23/23, solio 72/72 (14 named skips), plan_legality 86/86 and 79/79,
   pull_guard 29/29, solver_smoke 7/7, unit_engine 282/282, components 726/726, mc_render 69/69, mc_data 27/27,
   mc_maths 19/19, mc_projections 15/15, mc_rules 46/46, mc_separation 48/48, mc_property 12/12, mc_simulation 15/15,
   mc_optimisers 123/123, mc_full 392/392 at 3000, mc_all 136 invariants at 1,000,000 with 0 failures. verify.sh was 35/36:
   its one red, `dist-bundle-built-in-the-main-tree`, came from the shake-out copy's symlinked `node_modules` and is not a
   defect of the tree. Its live reconciliations passed.
6. **The GW15 waiver result, from the league's own transactions feed at 13:37:54Z:** Mukiele for Elvedi accepted; Tonali for
   Tielemans accepted; N.Williams for Elvedi and Ajayi for Elvedi void (the drop had already gone). Five rival claims were
   accepted in the same run. The post-waiver sheet from `node pipeline/sheet_text.cjs` on this tree says "Sign now: none"
   and lists two claims for the next run, both marked "costs later". It is quoted here as the output of an uncertified tree.
7. **GW16's times, read from both games' feeds:** Draft waiver run Fri 18 Dec 11:00Z (13:00 SAST); Classic and Draft
   deadline Sat 19 Dec 11:00Z (13:00 SAST); Draft trades close Thu 17 Dec 11:00Z.

## 3. What is red

- **`qa/calibration.cjs` is red on every tree built after a waiver run: 116/118 on this branch's commit.** Read from the
  GitHub check on f9d13be (run 48795742717, step 19, 13:50Z) and reproduced here with `node qa/calibration.cjs`
  (`evidence/postwaiver_calibration_1354z.log`). The two red lines are "(j) a Draft claim row settles on the roster with
  the swap…" and "(k) a land row written before a run carries the sheet's drop and line number…", both ending "no sheet
  line". Each takes its claim from `(pre.claims.sheet || [])[0]` of the committed `data/pre.json` (`qa/calibration.cjs`
  lines 698 to 702 and 754 to 756). After a waiver run the precompute writes `claims.phase "free"` with an empty
  `claims.sheet` (and here an empty `claims.now`); the next run's claims are in `claims.next.claims` (two lines today).
  Before the run the sheet held four lines and both checks passed (the shake-out tree, 118/118). So the suite passes or
  fails on the day of the week the tree was built, not on the code. `gate.yml` stops there and skips steps 20 to 49, so
  this push again shows no browser result. Friday's refresh is built an hour after the GW16 waiver run: the same state.
  Whether `claims.sheet` is also empty when a free agent is worth signing was not checked.
- **The GitHub check has failed on the last three pushes of the working branch**: cecce58 (5 Dec), b14226e and 6c7b86d
  (11 Dec). The last green one is 5bf4419 (5 Dec 00:41Z). On 6c7b86d it stops at `calibration`. `gate.yml` is fail-fast, so
  one red step skips everything after it, the seven browser suites included: a red early step hides the browser results.
- **`smoke_wk` `margin-against-a-genuinely-different-plan`** is red on the shake-out tree with no page needed: "best plan 5.16
  (Hill→Gabriel, Isak→Evanilson), next genuinely different none, margin 5.16 → HIGH". `E.transferProtocol` returns moves
  with an empty `alternatives`. It was already on the 08:43Z failure list and has no fixer yet.
- **`smoke_wk` `captain-in-the-xi-on-the-transfer-path-(E-180)`** printed red here, but it reads the landing page, which
  never rendered without a browser. Judge it where the page renders.
- **The 40 verification findings** in `retests/gw15_handover/verification_findings.json` (14 major) are untouched.
- Still open from HANDOVER_11DEC.md and not looked at here: the smoke reds (`C1-flagged-player…`, `locking-the-premiums…`,
  `V4D-the-type-floor…`), the landing word count, browser.py's baseline, the review of the restated checks.

## 4. What the rehearsal could not prove

- **Any browser suite**: smoke, the page checks in smoke_wk, realistic, buttons, webkit, ios, browser.py. Claude Duet
  switches the test browser's download off (`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`, the download host pointed at a dead
  address). That is a setting, not a fault, and it was not worked around.
- **The gate on the post-waiver tree.** Only the five quick checks in the table ran on it.
- **Anything after step 19 of the GitHub check on this branch's commit.** The check on f9d13be was read to its end
  (`bash retests/gw16_rehearsal/ci_read.sh kwezingwevu-lab/comeback-blueprint <sha>`): steps 1 to 18 green, `calibration`
  red (section 3), steps 20 to 49 skipped. The first save of this file expected this run to get past `calibration` and
  show browser results. It did not, and that expectation was wrong.
- **Publishing.** Nothing was sent to the artifact. Note that the published page changed at about 13:24Z today (artifact
  version 1796983956-3d34 at 13:17Z, 1796995464-7167 at 13:37Z) from another session, not from this rehearsal: read the
  live version before any publish and never publish over a version you have not read.
- **GW16's own state.** Both runs were GW15's state (Free Hit planned, Bench Boost played). Several checks were restated
  this week because the state outgrew them; whether GW16's state outgrows another cannot be known until GW15 is played.

## 5. What the GW16 refresh on Fri 18 Dec needs

In order of how likely each is to stop a publish:

1. **Make `qa/calibration.cjs` checks (j) and (k) independent of the live claim sheet.** As they stand, Friday's tree is
   built after the waiver run with an empty `claims.sheet`, the check stops at step 19 and nothing can publish. Both
   checks test the ledger's handling of a claim line, so each can build its line itself when the live sheet is empty
   (for example from `pre.claims.next.claims[0]`, or from one unowned fit player and one of his own from the block),
   keep its mutation, and say in its name which source it used. Not by skipping the check or passing it empty (E-193);
   reviewed by someone other than its author. Then prove it on a tree in each state: this branch's commit (after a run,
   empty sheet) and a pre-run tree (the shake-out outputs were not committed; 6c7b86d's `data/pre.json` is pre-run).
   This was found on the saved commit, not fixed here: the rehearsal was stopped and changes no suite.
2. **A green tree before Friday.** Nothing publishes until the check is green on the commit being published (E-227), and it
   has been red since 5 Dec. Close the reds in section 3 and the majors in the findings file, have each restated check
   reviewed by someone other than its author (E-193), and get one green run of `gate.yml` on the working branch.
3. **A dry run on GW16's state before Friday.** Once GW15 is final (the last match and the bonus points, by Tue 15 Dec),
   run the full chain and the full gate on a scratch copy without publishing. A check outgrown by the new state then shows
   with days in hand, not an hour after the waiver run with a day to the deadline.
4. **Friday's run, as ROUTINE_04DEC.md section B, with four additions proved here:**
   - wait for `waivers_processed true` before the pull (today six to eight minutes after the run's time), and stop with
     nothing baked if it has not settled within the hour;
   - if the pull misses a feed (exit 1, 2 or 3), put the tree back to HEAD and pull again, up to three times; never bake a
     partial pull; exit 4 is the waiver guard and is not retried;
   - after CHAINDONE and Part M, run `node retests/gw16_rehearsal/xcheck.cjs "$PWD"` and stop on any FAIL: it is a second,
     independent reading of the feeds and takes two seconds;
   - read the GitHub check on the pushed commit to its end, every step, before the page is republished.
5. **Publish all of `dist/`**: the artifact holds fifteen files (index.html, sw.js, manifest.webmanifest, icon.svg and
   eleven PNGs). Read the page back and compare the hash and the data time.
5. **The manager's standing rules for the reply and the sheet**: Classic and Draft are never added or compared; for Draft
   the aim is the most points in each single gameweek, for every claim, signing and eleven; any Draft figure quoted comes
   from `node pipeline/sheet_text.cjs`; no kit zip; team news from independent outlets, dated.
6. **One refresh for GW16, from one place.** A one-off routine for the same run exists in Claude Duet for Fri 18 Dec 12:00Z.
   Whether it stays is the manager's call; two sessions must not both publish.

`retests/gw16_rehearsal/duet_refresh.sh <checkout> <out dir>` runs steps 3's preflight, waiver wait, chain with pull
retries, Part M, freshness and reconciliation in one go and then the gate, and leaves `verdict.json`. Its stages up to the
reconciliation ran end to end today; its gate stage was started and stopped, and its reader (`gate_read.cjs`) was run
only against the shake-out gate's log. Treat it as a draft to check, not as a proved tool.

## 6. If a refresh ever runs in Claude Duet again

- A scheduled run there cannot install the project's packages (`npm ci`, scipy, numpy): that needs the manager's word at
  the time, so the run has to be started by him, not by the clock.
- The browser suites can only come from the GitHub check, so the tree must be green before the run, and the run's
  instructions must count "read green on the pushed commit's check" as the browser result, not "ran here".
- `fpl.solioanalytics.com` is not on that computer's allowed hosts: the second view goes stale until it is added.
- Its commits land on its own branch, not the working branch, and the calibration records are refit from git history
  (E-234): each week's run must start from whichever branch holds the last published refresh.

## 7. Files

- `retests/gw16_rehearsal/xcheck.cjs` — the independent reconciliation (`node xcheck.cjs <fpl dir> [--json out]`).
- `retests/gw16_rehearsal/duet_refresh.sh`, `gate_read.cjs`, `ci_read.sh` — the runner, the gate-log reader, the check reader.
- `retests/gw16_rehearsal/evidence/` — both chain logs, both reconciliation results, the shake-out gate's step, suite and
  failure lines and its summary.
  Added at the second save: `ci_f9d13be_1350z.log` (the GitHub check's steps on f9d13be and its two red lines) and
  `postwaiver_calibration_1354z.log` (the same two red lines reproduced here).
