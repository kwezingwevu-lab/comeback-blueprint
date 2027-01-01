# HANDOVER.md — The Comeback Blueprint (the fitness app at the root of this repository)

The format is the one Kwezi adopted on 21 Dec 2026 ("Adopt it", LEDGER 45): nine headings, in this order, true as of the commit that last changed this file. Read it after `CLAUDE.md`, `LEDGER.md`, `CHANGELOG.md` and `LEARNINGS.md`. Times are South African time unless marked UTC.

## 1. Owner

- Codex prepared the combined review branch `codex/fitness-v19-4-integration`. Publishing stays with the owner below.
- Owner of the K57 folds: the Grok session Kwezi started on Sat 26 Dec 2026 with "Continue all builds" (16:21 SAST). It works on `grok/k57-scoreboard-fold`, off `main`. It builds only this fold. It does not publish the page and it does not merge. A later version still needs his yes before it goes to the page (heading 6).
- The Claude Code session below remains the session that has published this app. It is not removed. Two sessions must not publish.

- Owner: the Claude Code session that Kwezi started on Tue 22 Dec 2026 to take this app over from Claude Duet (LEDGER 46: "Move the three"). It named itself here at 09:21. It works on the branch `claude/ecstatic-franklin-detuxa`, because its set-up lets it push to that branch only; the branch starts at the Duet branch's head (`609143c`) and its pull request 11 went into that branch, and pull request 3 took both into `main` on 22 Dec (heading 2). Work goes on from `main` now. It is the only session that builds this app and the only one that publishes the app's page.
- Before it, until it named itself here: the Claude Duet task "Continue the app optimization to a 100/100 score" (owner since Mon 21 Dec 2026, 22:01, on his words "Continue improvements and enhancements"; at 23:44 he added "Continue all 3 builds and improvements in conjunction with the other agents"). It saved v19.2 and stopped on 22 Dec at about 04:10, and it starts nothing new. The one thing that was still its to do is done: on Tue 22 Dec 2026 at 08:43 he answered its publish question with "Update the page" (LEDGER 47). This heading on GitHub still named no Claude Code session, so the task read GitHub's four runs on v19.2 (all passed, heading 3), updated the app's page to v19.2 at 08:48 (heading 2) and recorded it in the commit that last changed this file. It has nothing left to do here and pushes nothing after that commit.
- Before that: the Claude Code session "App optimization to 100/100 score" (11 Dec, after "Move all now"), which shipped v19. The record shows no push from it after 11 Dec.
- Whoever this heading makes the owner publishes the app's page, and only on his yes (heading 6). Nobody else does.

## 2. Where the work is

- 29 Dec, Codex review branch only. The manual backup includes edits rejected by a full device store. If another tab saved the same log first, download the backup from the warning tab before reloading. Compare copies before using Restore. The three editions on the same site share a log in one browser profile. Use one at a time. Run `node --test qa/backup_recovery.cjs` for the storage checks.

- 29 Dec, Codex review branch only. Guide me follows Continue to the first exercise without a logged set. Both engines check this path in `qa/guided_resume.js`.

- 29 Dec, Codex review branch only. Track clears all five tape fields after saving and protects later entries during Delete and Undo. Both browser suites run the shared checks in `qa/track_recovery.js`.

- 29 Dec, Codex review branch only. The Lift grid now identifies its removal target and protects later edits during Undo. The shared checks in `qa/lift_set_recovery.js` run in both browser suites. The exercise library, training plan and stored keys are unchanged. Full hosted QA and physical device checks are separate from these focused local checks.

- Repository `kwezingwevu-lab/comeback-blueprint` (public). `main` holds v19.3 since Tue 22 Dec 2026, 11:16 (`6e3c17e`), and passed every step on GitHub there. This session's branch is `claude/ecstatic-franklin-detuxa`; since the merge it holds records only on top of `main`.
- Head: the commit that last changed this file (records only: the update of the app's page to v19.3). Under it: `358c0c7` (the tested commit; one older check brought up to date), `41f2dfb` (v19.3 as built: the review's fixes and the records), `65286e6` (this session named here) and `769a4d9` (the first build of v19.3). v19.2 is `29cd01a`, v19.1 `210ca79`, v19 `5cbd80b`.
- Pull requests 11 and 3: merged on 22 Dec 2026 on his "Merge both pull requests" (LEDGER 49): 11 into the Duet branch (`e49436c`), then 3 into `main` (`6e3c17e`). `main` was compared with the tested branch afterwards: no file differs.
- Pull request 12 (the records, and the K32 test repair): merged on 22 Dec 2026 on his "Yes to both" (`8f7d100`); it had passed every step on GitHub twice.
- Pull request 13 (K93, one run per update): merged on 22 Dec 2026 at 14:51 on his "Go with your recommendations" (`0775a32`, LEDGER 52).
- v19.4 (K92) is on this branch, in the open pull request; the app's page and `main` hold v19.3.
- GitHub Pages publishes `main` to the web, and has since 11 Sep 2026 (runs of "pages build and deployment" on 11 Sep, 13 Dec and 22 Dec). The merge therefore put v19.3 and these records where the September copy was. His logs are not in it: they live in his browser and his Claude account. Whether it stays on is his (heading 6).
- Before the merge, `main` (`02e4f9b`) held a September copy of this app (its own suite has 159 checks; this branch's has 1,113) plus one later commit, `a1c9e0f`, which rewrote twelve lines of copy to say there is no running. Running came back on 4 Nov 2026 (LEDGER 1, 31, 32), so that edit is superseded here. `main` and this branch are identical under `fpl/`. The merge commit records `main` as merged and keeps this branch's files unchanged, so that pull request 3 can be merged without conflicts; nothing outside the app is lost by it (checked with `git diff --quiet HEAD origin/main -- fpl` and `git rev-list HEAD..origin/main`, 21 Dec 23:40).
- Closed on his word on 22 Dec 2026 at 11:19, unmerged, their branches kept: 4 `build/fitness-ci`, 6 `copilot/github-pages-pwa`, 9 `build/fitness-full-browser-ci`, 10 `copilot/complete-fitness-backlog`. Each was read first. 4, 6 and 10 hold nothing the app lacks (10's reminder counts down to the March 2027 milestone, retired on 4 Nov 2026); 9 had one idea to keep, queued as K93. Still open: 7 (the hand-over convention, in conflict in `HANDOVER.md`) and 8 (the FPL branch); neither is this session's.
- The app's page (LEDGER 29) shows v19.3, build `d7ca471458d5`, version `1797930717-2b30`, since Tue 22 Dec 2026 at 11:11, on his "Update the page once everything passes" (LEDGER 48). It is one file, `index.html`, 1,757,472 bytes, SHA-256 `88b081b779811069f484944e921ffe48aa0dee44bc1c6edf19590c0d8a2ed820`, made by `python3 tools/page.py dist/artifact.html <out>` from `358c0c7`. Private to him (`read: owner`), with the same declaration as before (`CLAUDE.md` §2b). Before it: v19.2, build `9345881c070c`, version `1797922139-c94d`.

## 3. Proven

On the combined review branch, all 17 V194 checks passed in Chromium, including the scoreboard focus check. Six checks for dates, meals and guidance and all 14 offline checks also passed. The WebKit demo check now waits for playback after the initial resize before measuring the same 600 ms of motion.

v19.4 (K92), on 22 Dec 2026 in Claude Code:
- Section V194 passes 10 of 10. Of its first six checks five fail on v19.3; three of the four added after the review fail on the first build of v19.4, and two, as they stand now, on the second.
- Planted faults: 21, each caught after three checks were tightened (V194-1f, 2b, 2c). One that got past at first showed a real fault: the patch looked up `#gmQuests` in the whole page and found Home's.
- Independent review by an agent that wrote none of it: three faults in the first build, one of them serious (after midnight a weigh-in could replace yesterday's), all fixed and each with its check. Its second pass found four in those fixes (one could delete the wrong strength test); two of the fixes were then rewritten rather than patched, and it read them a third time: the four closed, one fault already found by a planted fault, and one rare one left and recorded in K92.
- The full suite and GitHub's run: see the pull request; they are not written here before they have been read.

v19.3, build `d7ca471458d5`, on 22 Dec 2026 in Claude Code unless a line says GitHub:
- GitHub on `358c0c7`, both runs (51008979943 on the push, 51008987424 on the pull request), every step passed: `ALL PASS` `RESULT: 1128/1128`, `AI RESULT: 139/139`, `PWA RESULT: 14/14`, both self-tests PASS, `WEBKIT ALL PASS` `WEBKIT RESULT: 106/106` (the real Safari engine), `SWEEP ALL PASS (744 renders at 390 px)`, `dist` equals the build.
- Here on `41f2dfb` (the same app files): 1127/1128, 139/139, 14/14, both self-tests, and the sweep at 390 px and at 375 px, 744 renders each. The one failure was GMS9, an older check that still expected the race-week sentence as it read before v19.3; corrected in `358c0c7`, where its section passes 64 of 64.
- The new checks fail on v19.2 (11 of the first 13; V193-3a and V193-2c pass there, see the CHANGELOG).
- Independent review by an agent that wrote none of it: one fault that had to be fixed (Undo could store a Strava run twice after a sync), fixed with V193-2d, which failed first. The race-week count matched its separately written rule on 6,000 random cases with no mismatch. It planted 28 faults and one got past the checks; that one is closed. Its second pass, on the fixes, was clean; of 11 more faults one got past, closed by V193-2e.
- The app's page after the update: the artifact service lists `index.html` at the size and SHA-256 in heading 2. `tools/page.py` was proved first: run on `29cd01a` it gives the v19.2 page byte for byte.

v19.2, build `9345881c070c` (this branch's `dist/`), on 22 Dec 2026 in the Claude Duet workspace:
- `bash qa/run.sh` on the tree of `29cd01a` (v19.2; the two commits above it change only `HANDOVER.md`, `LEDGER.md` and `CHANGELOG.md`, and the checks that read the records, STRIP, STRIP2, WKLINE and section K77, were run again on them: `RESULT: 26/26`): `ALL PASS`, `RESULT: 1113/1113`, `AI ALL PASS`, `AI RESULT: 132/132`, `PWA ALL PASS`, `PWA RESULT: 14/14`, both self-tests PASS, exit 0. These counts were written here before the run, and the commit was made only after the run printed exactly them. Two earlier trees had passed the same suite: the one before the first review's changes (build `720c23fce2c0`) at 1109/1109, 126/126 and 14/14, and the one before the later reviews' changes (build `4ae631e5a7e5`) at 1113/1113, 129/129 and 14/14.
- Planted faults, each applied exactly once to the built file after a no-fault baseline: 12 in the run-day rule on build `720c23fce2c0`; 10 on build `4ae631e5a7e5` (4 in the app, 6 in the Claude layer); and on this build 4 in the run-day rule and 32 in the Claude layer (31 in the log reader, one in the run-history answer). `weekRunDone` and `dayDone` are the same text in all three builds. Every one failed a check written for its rule. These are the author's choice of faults: three reviewers planted eighteen of their own in the log reader and sixteen got past the earlier checks; the fifteen that still apply are now among the 32.
- The run-day rule (`weekRunDone`) against a separately written version on 48,000 random weeks (plan weeks 3, 6, 10, 11 and 28, twelve dates): the same ticks every time; no tile ticked for today or a later day without its own run, the race only by a run on race day, never more run tiles than days with a run.
- Independent reviews, each by an agent that wrote none of the code and could change none of it. The second review of K77 found the faults v19.2 fixes and matched the lift tick against the counter on 9,000 random logs. The review of v19.2 itself found no wrong tick on any log the app can write (47 hand-built cases, 90,000 random logs, 30,000 logs against the previous commit); of the 15 faults it planted in the engine three survived, and each now has its check (K77-10h, K77-10i, K77-10j). It also found two claims in the first draft of these records that did not hold; both are corrected. A second review, of those fixes, found nothing that had to be fixed and showed five smaller things in the log reader, its checks and the records. A third, of the fix for those, found one fault that had to be fixed before anything was saved: the reworked rule filed the plan's own walk title ("Easy walk — 30-45 min") as an easy run, which would have ticked a run day. A fourth, of that fix, found nothing that had to be fixed and showed two special cases that could still turn a walk into a run; both were taken out. The rule now has no special case: with no word for a run in the name, a walk word anywhere makes a walk, every walk and run title in the plan is one of its checks (S4d, S4g), and on 60,000 generated names it differed from the two tries before it only by filing more names as walks. A fifth review, of that simpler rule, found nothing that had to be fixed in it: among three million generated names, the only ones it files as runs where the try before filed walks are of two made-up shapes ("rUN walk", "hikewalkbreak"). What the rule still gets wrong on purpose is in the CHANGELOG, and K91 queues the fix that ends the guessing.
- Read at 390 px, with Legs A and a 5 km run both logged on Sat 19 Dec 2026: on Sunday the strip ticks Saturday, by its Legs A, and leaves Sunday open; on Monday Sunday is ticked too. A run never ticks a lift day.
- GitHub on v19.1 (`8aecd24`): both runs passed every step, WebKit and the 390 px sweep included.
- GitHub on v19.2: its four runs passed every step, as read on 22 Dec at 08:44 and 08:51: the Chromium suite with the offline acceptance, WebKit (the Safari engine), the 390 px sweep and the dist check. On `29cd01a` (the app): run 50948703106 on the push and run 50948709814 on the pull request. On `695d7d9` (records only; the same app, test and built files): runs 50950154307 and 50950161888.
- The app's page after the update (22 Dec, 08:48): the artifact service lists `index.html` at 1,754,297 bytes with SHA-256 `d71e8fdfdfe1d7ce4d87e11f24086cf086709c60f555339cabc0e7dec3b40b8c`, the same as the file built here, whose app part was compared with `dist/artifact.html` of `29cd01a` and is identical. The page's declaration (its database, the account copy, downloads, Claude calls with pictures, the two Strava tools and the web fetch) and its privacy (`read: owner`) read the same before and after. The wrapper was proved before the update: the same wrapper around `dist/artifact.html` of `5cbd80b`, with no search description, reproduces the page as it stood (1,747,747 bytes, SHA-256 `223d81b1e0dabf25797a0e9e3182165e78f11bfa78450c4481d33e03cee7e2a3`), which also shows that nobody had changed the page since v19. v19.2 stores under the same key names as v19 (28 names, the same `BACKUP_KEYS`), so the log he has on the page is read as before.

v19.1, build `6b5c2bb70902` (this branch's `dist/`), on 21 and 22 Dec 2026 in the Claude Duet workspace unless a line says GitHub:
- `QA_TRACE=1 bash qa/run.sh` on the final tree: `ALL PASS`, `RESULT: 1099/1099`, `AI ALL PASS`, `AI RESULT: 123/123`, `PWA ALL PASS`, `PWA RESULT: 14/14`, both self-tests PASS, no FAIL and no NOTE line, exit 0 (finished on 22 Dec at 00:30).
- The same command one step earlier (the build before the review's fixes, `b12c02fddff8`): `ALL PASS`, `RESULT: 1095/1095`, `AI RESULT: 120/120`, `PWA RESULT: 14/14`, both self-tests PASS, exit 0.
- Planted faults, each applied exactly once to the built file and run against the checks: 14 in the app against section K77 (run 1: nine, run 2: five) and 6 against the Claude-layer suites (`AI_ONLY=core,log node qa/ai.js`, baseline 111 of 111). Every one failed the check written for it. The runners are in the Duet workspace, not in the repository.
- The new checks fail on the old app: the first run of section K77 went against a v19 copy by mistake and failed 6 of 8.
- Records check K77-9 fails when `package.json` is dated 2026.12.20 (run once, then restored).
- The tap repair (`gmTap`, `gmTapW`): section GM 64 of 64; a forced miss passes with its NOTE line; a tap that always misses FAILS after six tries; a planted app fault still FAILS. The cause was reproduced first: an aim taken during the Regions figure's 1.6-second opening turn lands on another muscle.
- The Safari-engine suite run under Chromium with the repair (`_wk_chromium.js`, a workspace copy): 79 of 82; the three failures are Chromium-only (a hairline check, and two blocks that start real WebKit). This is not a WebKit result.
- Independent review of the K77 change by an agent that wrote none of it (read-only): one must-fix (the Fallback week) and seven smaller points, fixed in this build; it matched the lift tick against the counter on 12,000 random logs with no mismatch.
- Read at 390 px: the week strip (Sat ticked, a walk on Sunday not ticked, a moved Push A ticked), the Strava line ("1 Strava run in your run log, next to 1 logged by hand and 1 walk.") and the Runs list with its walk row.
- Four complete runs of the v19 suite, two at a time beside other suites: no crash; 1,088 of 1,089 each, the one failure being "P7-7 Python caches", which needs a git checkout and the copies were not one. In one of them the storage repair of 11 Dec printed its NOTE line and the scenario passed on its second go.
- GitHub, as read on 21 Dec: the push run on `5cbd80b` (v19) passed every step, WebKit and the 390 px sweep included.

## 4. Not proven

- Verify the combined v19.4 Track, scoreboard and run-day changes on an iPhone. The full standalone QA runs for the source branches do not cover the combined tree.
- **v19.3 opened on the page.** The file, declaration and privacy were checked after the update; nobody has opened it in the claude.ai viewer yet. The nearest checks are the viewer-like frame in `qa/ai.js` and `qa/ai_webkit.js`, which passed. His stored log was not read: it is his health data.
- **GitHub's runs on the head commit** (records only; the app, test and built files are those of `358c0c7`).
- **A real iPhone.** Playwright's WebKit is the engine, not iOS Safari.
- **Repeated clean GitHub runs with the repaired tap check.** No run since the repair has failed on it (v19.1, v19.2 and v19.3). That is a record, not proof that the miss cannot come back.
- **The cause of "Promise was collected"** (two GitHub runs on 11 Dec). Not found; `IMPROVEMENTS.md` K85 has what was ruled out. A crash now names its last three checks.
- **The score** stays 96/100. Its three gaps (no data logged yet, body-fat truth, snapshot drift) are not touched by this work. Never certify 100.

## 5. In flight

- The scoreboard fold (26 Dec 2026) and the run-day fold (29 Dec 2026), on `grok/k57-scoreboard-fold`, not on `main` and not on the page. GitHub's QA on the scoreboard commit passed (run 51963380806, 26 Dec). The run-day fold has a browser read here; the full suite on that commit is GitHub's run.
- v19.3 is on the page. GitHub's runs on the head commit of `main` (records only): heading 4.

## 6. Waiting on the owner of the repository

Each is a yes or no. The date is the day it was first recorded as his to decide.
- Decided, waiting for him to do it in GitHub's settings: switch Pages off (Settings, Pages, unpublish), then make the repository private (Settings, General). He said yes on 22 Dec 2026 (LEDGER 50). Afterwards, check that this session and the `QA` workflow still reach the repository; a private one has a monthly limit on free check time (K93).
- K69 and K71 (one decision): on the race-week Wednesday, should the whole 04:30 line read "only if you lift today", with the full beta-alanine at 20:00 when he does not lift? (5 Dec 2026.)
- K70: should the Electrolytes card move from Tier 3 to Tier 2 now that its pick is a nightly item? (11 Dec 2026.)
- K78: should the two rear-delt sets move from Pull A to Upper B, since Pull A is about 98 minutes at the gym? (11 Dec 2026.)
- K79: does he want filmed or generated video for the main lifts as well as the animated figure? It would spend credits. (11 Dec 2026.)
- K81: should the 20:00 milk option be raised to about a litre, or be named the smaller option? (5 Dec 2026.)
- K82: does "days off caffeine" on run days include the morning coffee? (5 Dec 2026.)
- K83, built without his word: a run done on another day now covers a run day that has passed (v19.2). It was recorded on 21 Dec as his to decide and built on 22 Dec because the strip and the "Runs" count contradicted each other. Should a run tile go back to being tied to its date? It is one function, `weekRunDone`. (22 Dec 2026.)
- K88: should a walk tick a run day that the weekly review has reworded as "an easy run or a walk"? v19 ticked that day; v19.1 and v19.2 do not, and the "Runs" count never counted it. (22 Dec 2026.)
- K89: should a spare run cover a missed run day of another type (a quality run covering the long-run tile), and should today's run tile tick once the week's count is full? As built: the earliest missed day first, and never today's tile. (22 Dec 2026.)

Answered since the last hand-over, and done: the app's page shows v19.3 ("Update the page once everything passes", Tue 22 Dec 2026, LEDGER 48; headings 2 and 3). His yes covered that one version; a later one is asked for again before it goes to the page (LEDGER 45).

## 7. Next step

This review build combines the last v19.4 commit (8c1beb9), Track and Events updates from #15 (ec23e79), and the two K57 folds from #17 (f9433bb). The v20 work is separate. K93 remains on main. Merging and publishing both require the owner's approval. Remaining work includes the #d1Lift note, the Numbers gain-card title, the GUIDE2 fixture and K85 if a crash identifies itself. Other decisions are in heading 6.

## 8. Needs

- A real WebKit: GitHub's `QA` workflow. In this Claude Code environment the browser's download is refused by the network policy (its system libraries install).
- Node 22 and the repository's own dev dependencies (`npm install`); Puppeteer's Chromium.
- To publish: the artifact connector and the page's live version read first (`CLAUDE.md` §2b). No password, key or code is needed for any of this. The page is one file, `index.html`: the viewer's wrapper, then `dist/artifact.html` with a one-line search description after its title. Check it afterwards by the size and SHA-256 that the service lists against the file that was sent (heading 3).
- The sandbox has no route to Google's hosts; the suites answer the font request themselves, so those refusals are noise.
- In Claude Code: nothing from Claude Duet is readable there, so everything needed is in this repository. He said yes to installing the dev dependencies, the WebKit browser and its system libraries on 22 Dec 2026.

## 9. Runs and schedules

- GitHub's `QA` workflow runs on pull requests and on pushes to `main`, once per update (Chromium suite, Claude layer, install and offline, self-tests, WebKit, the 390 px sweep, `dist` equals the build). About 50 minutes. A newer update cancels the run it replaces, so a cancelled run is not a failure. A branch without a pull request gets no run: open the draft first. In force on `main` since 22 Dec 2026, 14:51 (pull request 13, `0775a32`).
- This session follows its own open pull request and is woken by its results.
- No scheduled run is set for this app. Who publishes the app's page: heading 1.
