# HANDOVER.md — The Comeback Blueprint (the fitness app at the root of this repository)

The format is the one Kwezi adopted on 21 Dec 2026 ("Adopt it", LEDGER 45): nine headings, in this order, true as of the commit that last changed this file. Read it after `CLAUDE.md`, `LEDGER.md`, `CHANGELOG.md` and `LEARNINGS.md`. Times are South African time unless marked UTC.

## 1. Owner

- Next owner: a fresh Claude Code session, which Kwezi starts. On Tue 22 Dec 2026 at 01:50 he wrote "Move the three" (ORCA, this app and eGoli go from Claude Duet to Claude Code; LEDGER 46) and at 01:59 "Push as fast as possible to move everything over to Claude code without compromising on quality". That session changes this heading to name itself, with the time, in its first commit and pushes it straight away. From then on it is the only session that pushes to this branch and the only one that publishes the app's page.
- Until this heading on GitHub names that session: the Claude Duet task "Continue the app optimization to a 100/100 score" (owner since Mon 21 Dec 2026, 22:01, on his words "Continue improvements and enhancements"; at 23:44 he added "Continue all 3 builds and improvements in conjunction with the other agents"). It saved v19.2 and stopped on 22 Dec at about 04:10, and it starts nothing new. One thing is still its to do, and only while this heading has not changed: if he answers its publish question (heading 6, first item) with a yes, it reads GitHub's run on v19.2, publishes only on a pass, records the page's new version here in one commit, and tells him.
- Before that: the Claude Code session "App optimization to 100/100 score" (11 Dec, after "Move all now"), which shipped v19. The record shows no push from it after 11 Dec.
- Whoever this heading makes the owner publishes the app's page, and only on his yes (heading 6). Nobody else does.

## 2. Where the work is

- Repository `kwezingwevu-lab/comeback-blueprint` (public). Branch `claude/app-optimization-duet-5qk975`.
- Head: the commit that last changed this file (the hand-over for the move to Claude Code; it changes this file and `LEDGER.md` and nothing else). Under it: `29cd01a` (v19.2: the app, its checks and its records), `8aecd24` (the hand-over file as it stood at v19.1), `095920c` (a merge of `main` that keeps this branch's files, see below) and `210ca79` (v19.1). v19 is `5cbd80b`.
- Pull request 3: this branch into `main`. Not merged; merging is his.
- `main` (`02e4f9b`) holds a September copy of this app (its own suite has 159 checks; this branch's has 1,113) plus one later commit, `a1c9e0f`, which rewrote twelve lines of copy to say there is no running. Running came back on 4 Nov 2026 (LEDGER 1, 31, 32), so that edit is superseded here. `main` and this branch are identical under `fpl/`. The merge commit records `main` as merged and keeps this branch's files unchanged, so that pull request 3 can be merged without conflicts; nothing outside the app is lost by it (checked with `git diff --quiet HEAD origin/main -- fpl` and `git rev-list HEAD..origin/main`, 21 Dec 23:40).
- Other open pull requests that touch this app, as read on GitHub on 22 Dec at 03:15, none of them from this task: 9 `build/fitness-full-browser-ci` (draft; a browser workflow for the app on `main`), 10 `copilot/complete-fitness-backlog` (changes `src/app_full.js` on `main`'s September copy; its description lists lift charts, next-load suggestions, a DEXA import, a calendar helper and a coach export, all of which this branch's app already has in its own form), 4 `build/fitness-ci`, 6 `copilot/github-pages-pwa`. Pull request 7 holds the hand-over convention and 8 the FPL branch; neither is this task's.
- The app's page (LEDGER 29) shows v19, build `3ab1671025ec`, version `1797024261-7daa`, read on 21 Dec at about 22:10; the page showed the same version on 22 Dec at 03:59. v19.1 and v19.2 are not published.

## 3. Proven

v19.2, build `9345881c070c` (this branch's `dist/`), on 22 Dec 2026 in the Claude Duet workspace:
- `bash qa/run.sh` on the tree of `29cd01a` (v19.2; the head commit changes `HANDOVER.md` and `LEDGER.md` after it, and the checks that read the records, STRIP, STRIP2, WKLINE and section K77, were run again on them: `RESULT: 26/26`): `ALL PASS`, `RESULT: 1113/1113`, `AI ALL PASS`, `AI RESULT: 132/132`, `PWA ALL PASS`, `PWA RESULT: 14/14`, both self-tests PASS, exit 0. These counts were written here before the run, and the commit was made only after the run printed exactly them. Two earlier trees had passed the same suite: the one before the first review's changes (build `720c23fce2c0`) at 1109/1109, 126/126 and 14/14, and the one before the later reviews' changes (build `4ae631e5a7e5`) at 1113/1113, 129/129 and 14/14.
- Planted faults, each applied exactly once to the built file after a no-fault baseline: 12 in the run-day rule on build `720c23fce2c0`; 10 on build `4ae631e5a7e5` (4 in the app, 6 in the Claude layer); and on this build 4 in the run-day rule and 32 in the Claude layer (31 in the log reader, one in the run-history answer). `weekRunDone` and `dayDone` are the same text in all three builds. Every one failed a check written for its rule. These are the author's choice of faults: three reviewers planted eighteen of their own in the log reader and sixteen got past the earlier checks; the fifteen that still apply are now among the 32.
- The run-day rule (`weekRunDone`) against a separately written version on 48,000 random weeks (plan weeks 3, 6, 10, 11 and 28, twelve dates): the same ticks every time; no tile ticked for today or a later day without its own run, the race only by a run on race day, never more run tiles than days with a run.
- Independent reviews, each by an agent that wrote none of the code and could change none of it. The second review of K77 found the faults v19.2 fixes and matched the lift tick against the counter on 9,000 random logs. The review of v19.2 itself found no wrong tick on any log the app can write (47 hand-built cases, 90,000 random logs, 30,000 logs against the previous commit); of the 15 faults it planted in the engine three survived, and each now has its check (K77-10h, K77-10i, K77-10j). It also found two claims in the first draft of these records that did not hold; both are corrected. A second review, of those fixes, found nothing that had to be fixed and showed five smaller things in the log reader, its checks and the records. A third, of the fix for those, found one fault that had to be fixed before anything was saved: the reworked rule filed the plan's own walk title ("Easy walk — 30-45 min") as an easy run, which would have ticked a run day. A fourth, of that fix, found nothing that had to be fixed and showed two special cases that could still turn a walk into a run; both were taken out. The rule now has no special case: with no word for a run in the name, a walk word anywhere makes a walk, every walk and run title in the plan is one of its checks (S4d, S4g), and on 60,000 generated names it differed from the two tries before it only by filing more names as walks. A fifth review, of that simpler rule, found nothing that had to be fixed in it: among three million generated names, the only ones it files as runs where the try before filed walks are of two made-up shapes ("rUN walk", "hikewalkbreak"). What the rule still gets wrong on purpose is in the CHANGELOG, and K91 queues the fix that ends the guessing.
- Read at 390 px, with Legs A and a 5 km run both logged on Sat 19 Dec 2026: on Sunday the strip ticks Saturday, by its Legs A, and leaves Sunday open; on Monday Sunday is ticked too. A run never ticks a lift day.
- GitHub on v19.1 (`8aecd24`): both runs passed every step, WebKit and the 390 px sweep included.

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

- **WebKit (the Safari engine) and the 390 px sweep on v19.2.** Claude Duet's computers refuse the browser download, so GitHub's run on the pushed commit is the proof. GitHub's two runs on v19.1 (`8aecd24`, runs 50915346092 and 50915357409) passed every step on 22 Dec: the Chromium suite with the offline acceptance, WebKit, the 390 px sweep and the dist check. Its two runs on `29cd01a` (v19.2: run 50948703106 on the push and run 50948709814 on the pull request, both started on 22 Dec at 03:53) were still going when this file was written, at about 04:10. This commit starts two more, on the same app, test and built files. Reading them is the next step (heading 7).
- **The 375 px sweep on v19.1 and v19.2.** Not run anywhere.
- **Repeated clean GitHub runs with the repaired tap check.** Two runs on one commit (v19.1, `8aecd24`) passed; two runs are not a record yet.
- **The cause of "Promise was collected"** (two GitHub runs on 11 Dec). Not found; `IMPROVEMENTS.md` K85 has what was ruled out. A crash now names its last three checks.
- **The tick rules in WebKit** (K84): no WebKit check reads the strip's ticks.
- **Race week's "Runs" count** (K87): it can read 4 of 4 before the race is run, and the week then reads complete over an open Race tile. A fault that was there before v19.2, found by its review and not fixed in it; to fix before race week opens on Sat 6 Feb 2027.
- **The score** stays 96/100. Its three gaps (no data logged yet, body-fat truth, snapshot drift) are not touched by this work. Never certify 100.

## 5. In flight

- Nothing is in flight in the code. v19.1 (`210ca79`) and v19.2 (`29cd01a`) are on the branch, the working tree was clean when this file was written, and the push is checked against the remote after it is made. The batches that made them (a1 to a14, h1 and h2), their inputs, the run logs and the planted-fault runners stay in Claude Duet (its workspace and this task's notes folder, under `v191/`, `v192b/`, `v192e/` and `v192g/`), which a Claude Code session cannot read; the commits and these records are what it needs.
- GitHub's runs on `29cd01a` and on the head commit: see heading 4.

## 6. Waiting on the owner of the repository

Each is a yes or no. The date is the day it was first recorded as his to decide.
- Should the app's page be updated to v19.2 once GitHub's Safari-engine run on it has passed? (21 Dec 2026 for v19.1. Since LEDGER 45 a publish is asked for first.) Put to him in the Claude Duet task on Tue 22 Dec 2026 at 03:56, as "Should I update the app's page to version 19.2 once the Safari check passes?"; not answered when this file was written. Heading 1 says who acts on his answer.
- Should `main` take the app from this branch, by merging pull request 3? Until it does, pull requests 9 and 10 build on the September copy. (21 Dec 2026.)
- Should the repository be made private? It is public, `CLAUDE.md` names the estate and the app holds home coordinates. (Raised on 21 Dec 2026 by another Claude Duet task, as the main channel's notes record; visibility read again by this task at 23:50.)
- K69 and K71 (one decision): on the race-week Wednesday, should the whole 04:30 line read "only if you lift today", with the full beta-alanine at 20:00 when he does not lift? (5 Dec 2026.)
- K70: should the Electrolytes card move from Tier 3 to Tier 2 now that its pick is a nightly item? (11 Dec 2026.)
- K78: should the two rear-delt sets move from Pull A to Upper B, since Pull A is about 98 minutes at the gym? (11 Dec 2026.)
- K79: does he want filmed or generated video for the main lifts as well as the animated figure? It would spend credits. (11 Dec 2026.)
- K81: should the 20:00 milk option be raised to about a litre, or be named the smaller option? (5 Dec 2026.)
- K82: does "days off caffeine" on run days include the morning coffee? (5 Dec 2026.)
- K83, built without his word: a run done on another day now covers a run day that has passed (v19.2). It was recorded on 21 Dec as his to decide and built on 22 Dec because the strip and the "Runs" count contradicted each other. Should a run tile go back to being tied to its date? It is one function, `weekRunDone`. (22 Dec 2026.)
- K88: should a walk tick a run day that the weekly review has reworded as "an easy run or a walk"? v19 ticked that day; v19.1 and v19.2 do not, and the "Runs" count never counted it. (22 Dec 2026.)
- K89: should a spare run cover a missed run day of another type (a quality run covering the long-run tile), and should today's run tile tick once the week's count is full? As built: the earliest missed day first, and never today's tile. (22 Dec 2026.)

## 7. Next step

The Claude Code session that takes over changes heading 1 to name itself, with the time, in its first commit, and pushes it. Then it reads GitHub's runs on `29cd01a` and on the head commit. If a step fails, fix that first. If they pass, v19.2 waits only for his yes to publish (heading 6); read the page's live version before publishing, because the Claude Duet task publishes on his answer if it comes before heading 1 has changed, and the page then already shows build `9345881c070c`. The next items that need no decision are K87 (race week's "Runs" count, before 6 Feb 2027), K57 (the small first-sight items), K86 (a stored list that holds an empty row), K90 (the run list's delete) and K91 (a type picker on the run row of the log's preview, so the type no longer rests on reading words).

## 8. Needs

- A real WebKit: GitHub's `QA` workflow, or Claude Code (`npx playwright install webkit && npx playwright install-deps webkit`). Not available in Claude Duet.
- Node 22 and the repository's own dev dependencies (`npm install`); Puppeteer's Chromium.
- To publish: the artifact connector and the page's live version read first (`CLAUDE.md` §2b). No password, key or code is needed for any of this.
- The sandbox has no route to Google's hosts; the suites answer the font request themselves, so those refusals are noise.
- In Claude Code: nothing from Claude Duet is readable there, so everything needed is in this repository. Ask him once before installing anything (the dev dependencies, the WebKit browser and its system libraries); until he answers, do what needs no install.

## 9. Runs and schedules

- GitHub's `QA` workflow runs on every push to this branch and on pull request 3 (Chromium suite, Claude layer, install and offline, self-tests, WebKit, the 390 px sweep, `dist` equals the build).
- The Claude Duet task stopped following pull request 3's activity on 22 Dec 2026, after pushing this commit, so GitHub's results wake nobody. The owner reads them (heading 7) and follows the pull request itself if it wants to be woken.
- No scheduled run is set for this app. Who publishes the app's page: heading 1.
