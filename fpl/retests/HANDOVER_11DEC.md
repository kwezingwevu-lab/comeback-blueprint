# Handover: the GW15 refresh, stopped part-way on Fri 11 Dec 2026 at 10:20Z (12:20 SAST)

The manager asked for this session's work to be pushed, finished or not, and for the session to stop. This file says exactly
what is on the branch, what was verified, and what is not done. Nothing here is a release: the published app is still
version 45 (data of 4 Dec 19:47Z).

## Deadlines

- Draft waiver run: Fri 11 Dec 13:30Z (15:30 SAST). He claims 3rd of 8.
- Classic GW15: Sat 12 Dec 13:30Z (15:30 SAST).

## What the manager has already been told (11 Dec, about 09:10Z)

- **Draft, lodge in this order:** Mukiele for Elvedi; N.Williams for Elvedi (backup); Tonali for Tielemans; Ajayi for Elvedi
  (second backup, costs later). Figures as `node pipeline/sheet_text.cjs` prints them on this tree.
- **Classic, provisional:** play the Free Hit in GW15. Tzolakis; Gabriel, Murillo, De Cuyper, Van Hecke, Vuskovic; B.Fernandes,
  Barnes, Groß; Haaland (captain), N.Jackson; vice B.Fernandes; bench Yates, Crooks, Kusi-Asare; reserve keeper Dubravka.
  Then Wildcard 1 in GW19. He was told the final call follows Friday's press conferences and the run after the waivers.
- **GW14:** Classic 66 against an average of 48 with the Bench Boost played (overall rank about 4.31m); Draft won 59 to 34
  against Muggles & Wizards, now 6th of 8.
- **Solio Analytics, GW14 scored:** on its 60 listed players ours led narrowly (rank correlation 0.13 against 0.09), within
  chance. One tie-break taken this week, on the as-is Classic fifteen only (Rogers for Silva); none on the Free Hit eleven.

## What is on the branch after cecce58, in order

1. **b14226e** the data refresh of 11 Dec 08:34Z, before the waiver run (plan hash 4cef94a1742d309b), full chain to CHAINDONE,
   and `qa/plan_legality.cjs` restated for the state after the Bench Boost is played (E-237; 86/86, and 98/98 on last week's plan).
2. **f552285** `data/validate_live.cjs`, `qa/calibration.cjs`, `qa/unit_engine.cjs`: five outgrown checks restated.
   Fixer's counts: 145/145, 118/118, 282/282 with 3 named skips. **Not reviewed.**
3. **026cb73** `qa/certainty.cjs`: checks 3, 13, 15 and the calibration drift alarm restated. Fixer's count 145/145 with 2 named
   skips. **Not reviewed.** It reports an open defect (below).
4. **5adffb2** the Draft claims builder (`src/mc_analysis.js` weekFirstClaims): a backup is tried at every place behind its first
   choice and the horizon breaks a gameweek tie; `sheet_text.cjs` says "costs later"; the model's land odds are out of
   `data/weekly.js`; a frozen GW15 fixture and rules in `qa/mc_optimisers.cjs`. **Its review was stopped before it finished.**
5. **This commit**, work in progress gathered from two fixers that were stopped mid-task, plus the regenerated outputs:
   - `qa/solio.cjs` and `qa/fixtures/solio/gw14/`: the suite's rule cases moved onto a frozen GW14 state. 72/72 here with
     **14 named skips**; unfinished and not reviewed (the skips have not been read).
   - `src/ui.jsx`, `src/mc_ui.jsx`, `qa/components.cjs`, `qa/mc_render.cjs`: the Review ledger's older rows behind a reveal
     (first paint was 509 words), one formatter for the week table and the runway, and restated components rules.
     components 726/726 here. **Unfinished and not reviewed**; its comments cite E-238, which is not in ERRORS.md yet.
   - `data/pre.json`, `data/weekly.js` regenerated with the new claims builder; Part M rewritten; `app/` and `dist/` rebuilt.

Reports and evidence are in `retests/gw15_handover/`: the three finished fixers' own reports, the gate's failure list at 08:43Z,
the 40 verification findings, and the sourced team news as of about 08:50Z (links removed).

## Not done

- **The gate has not been re-run on this tree.** Only solio and components were run after gathering (both green, see above).
  Not re-run: validate_live, calibration, unit_engine, certainty, mc_optimisers (their fixers ran them in their own trees),
  smoke, smoke_wk, browser.py, visual, buttons, mc_full, verify.sh, and the two Safari suites (CI only).
- **The smoke fixer never started.** Still red as at 08:43Z unless a change above fixed it: smoke
  `C1-flagged-player-is-absent-from-the-recommendation`, `locking-the-premiums…(E-180)` (its name pattern stops at the full
  stop in "B.Fernandes", and it assumes a transfer week), `V4D-the-type-floor…`; smoke_wk
  `margin-against-a-genuinely-different-plan`; the landing's word count (103 in components, 101 in smoke) was not re-measured;
  browser.py's baseline was not re-recorded.
- **No reviewer finished.** Every restated check above still needs the E-193 question answered by someone other than its
  author: was anything loosened, and does each mutation bite in both states.
- **The second round was not started:** `retests/gw15_handover/verification_findings.json`, 40 findings, 14 major. The majors:
  - leftover Bench Boost copy on the Plan tab, the Rivals lever line and Part M (`src/ui.jsx`, `pipeline/partm.cjs`);
  - Plan "This week's transfers, no chip" is wrong in a Free Hit week (two moves on one free transfer shown with no hit, the
    Free Hit's bank printed as theirs);
  - December: the horizons candidates leave out the Wildcard-now path with the Free Hit (`pipeline/plan.cjs`), so "the best
    found for December" is 1.8 short of a path the same tab prints; one label carries two figures (253.5 and 375); the Rivals
    lead says GW13–14 are not counted when they are;
  - the Draft "As is" panel, its pitch and "Draft XI" print the quick engine's eleven, not the plan engine's best
    (`asIsDraft` passes player codes where element ids are wanted; present since E-222);
  - the Draft second-view table is headed "your eleven" but lists the roster the stress test leaves;
  - Review counts 4 avoidable points in the Bench Boost week, when all fifteen scored.
- **The run after the waivers was not made.** The data here is from before the run, so the Draft sheet is a claims sheet.
  Friday's press conferences are not in it (most had not happened at 08:50Z).
- **Nothing was published.** Versions 46 (the drawn views) and 47 (the second view) are on the branch only. CI is red on
  cecce58 and b14226e (live-date checks, then the checks above); the iPhone suite has never run on the second-view sections.
- **The ledger is behind.** ERRORS.md ends at E-237. Still to write: the entry the app fixes cite as E-238; the claims
  builder's entry (its code tags it FIX-11DEC); the notes in each fixer report. CLAUDE.md N2 "Lodging order" still says a
  backup is appended. RETEST_v110.md has no 11 Dec section.

## Open defects reported today and not fixed

- **Certainty, a substitute standing in:** when one side starts a player rated as not playing, the shrink is charged on his
  whole rated gap although the draws bring a substitute on. Of 48 such pairs today the calibrated call points the other way
  on 37; the furthest prints 60% "leaning" for the worse-rated player. It can reach in-pool pairs. See the certainty report.
- **The Free Hit solver's budget** (`solve.py` one_week_best, a protected function) charges a kept player today's price, not
  his selling value: about 0.3 points this week, level within the tolerance. Not changed.
- The rest are in `verification_findings.json`.

## Scheduled work

- The one scheduled task bound to this session (the refresh an hour after the waiver run, 14:30Z today) was **disabled, not
  deleted**, at the manager's instruction. The app's refresh button still points at that task (`REFRESH_ROUTINE` in `src/ui.jsx`).
- Nothing else is queued. The background fix and review runs were stopped; their worktrees under `.claude/worktrees` are
  local to the stopped session and are not on the remote.
