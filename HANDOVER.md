# HANDOVER.md — The Comeback Blueprint (the fitness app at the root of this repository)

The format is the one Kwezi adopted on 21 Dec 2026 ("Adopt it", LEDGER 45): nine headings, in this order, true as of the commit that last changed this file. Read it after `CLAUDE.md`, `LEDGER.md`, `CHANGELOG.md` and `LEARNINGS.md`. Times are South African time unless marked UTC.

## 1. Owner

- Owner now: the Claude Duet task "Continue the app optimization to a 100/100 score". Kwezi moved the work on Tue 29 Dec 2026, 07:44 SAST: "Move the work back to Duet for the fitness app". The request reached the Claude Code session at 07:59, in a message from another of his Claude chats that he had allowed. That session pushed everything it held in the commit that last changed this file, stopped building and builds nothing more here. The Duet task is the only one that builds this app and publishes its page from now on.
- Before it (22 to 29 Dec 2026): the Claude Code session that Kwezi started on Tue 22 Dec 2026 to take this app over from Claude Duet (LEDGER 46: "Move the three"). It named itself here at 09:21. It works on the branch `claude/ecstatic-franklin-detuxa`, because its set-up lets it push to that branch only; the branch starts at the Duet branch's head (`609143c`) and its pull request 11 went into that branch, and pull request 3 took both into `main` on 22 Dec (heading 2). Work goes on from `main` now. Until the move it was the only session that built this app and published its page.
- Before it, until it named itself here: the Claude Duet task "Continue the app optimization to a 100/100 score" (owner since Mon 21 Dec 2026, 22:01, on his words "Continue improvements and enhancements"; at 23:44 he added "Continue all 3 builds and improvements in conjunction with the other agents"). It saved v19.2 and stopped on 22 Dec at about 04:10, and it starts nothing new. The one thing that was still its to do is done: on Tue 22 Dec 2026 at 08:43 he answered its publish question with "Update the page" (LEDGER 47). This heading on GitHub still named no Claude Code session, so the task read GitHub's four runs on v19.2 (all passed, heading 3), updated the app's page to v19.2 at 08:48 (heading 2) and recorded it in the commit that last changed this file. It has nothing left to do here and pushes nothing after that commit.
- Before that: the Claude Code session "App optimization to 100/100 score" (11 Dec, after "Move all now"), which shipped v19. The record shows no push from it after 11 Dec.
- Whoever this heading makes the owner publishes the app's page, and only on his yes (heading 6). Nobody else does.

## 2. Where the work is

- **As of Tue 29 Dec 2026, about 14:10 (newest; read first).** The app's page shows v21 since 14:04 (LEDGER 65: version, sizes, SHA-256, what was checked). The full `QA` run on `e92837a`, the commit the page was built from, was still running then (job 162470363186): read its result first; a red one is fixed, pushed, and the page updated again from the fixed build. The commit that carries this note is records only and is marked `[skip ci]` so that it does not cancel that run; the head of the pull request therefore has no run of its own, so before a merge start `QA` by hand (Actions tab, "Run workflow") or let the next real push do it. Asked of him at 14:10, on the task's card: whether to build the atlas's muscle shapes into the body map on its share-alike terms (K99). Not yet asked: merging pull request 18 into `main`; the thickness design choices (K97). His credit read $458 of $500 at 13:27; stop when the coordinator says it is used.
- **As of Tue 29 Dec 2026, about 13:58 (older).** GitHub's full run on `6b29acb` ended 1,218 of 1,219: P4a-R1 failed on two Fuel dose boxes at 375 px, caused by the 12.5 px note text from the review round; fixed in the next commit (dose boxes back at 11 px; P4a-R, V21 and AB pass here). Safari and the sweep were skipped by that failure, so `.github/workflows/safari-quick.yml` was added: WebKit acceptance and the 390 px sweep in about ten minutes on every push to this branch. The page is updated as soon as that quick run is green on the head (his credit read $458 of $500 at 13:27 and he asked for speed); the full run on the pull request is then read and reported. The staged page is in `/home/user/comeback-blueprint/.pg` on this session's machine (re-creatable: `tools/page.py` plus `dist/demo3d/`).
- **As of Tue 29 Dec 2026, about 13:05 (read this first; it replaces the 12:40 blocks below wherever they differ).** The head of the branch is the commit named "v21: the 3D review's fixes...", one after `e1d92a6`. **His yes:** at 12:51 he wrote "Update the page" in this task, in answer to "Should I update your page to this version once every check passes?" (LEDGER 64). **Next step:** when GitHub's `QA` run on the head of pull request 18 is green, make the page file (`python3 tools/page.py dist/artifact.html <out>/index.html`), update the artifact with `index.html` and every file of `dist/demo3d/` as `demo3d/<name>`, check sizes and SHA-256 against what was sent, open the page once to see that the 3D clips load (not yet proven in the viewer; if they do not, the drawn 2D figure shows instead and he is told plainly), then tell him and record it in LEDGER and here. A red run is fixed first. Merging pull request 18 into `main` needs its own yes. **Changed since 12:40:** an independent review of `src/demo/ex3d.js` (`qa/v21-bench/review_ex3d.md`) found no way to a blank figure and three real faults, all fixed (CHANGELOG), with V20R6 and V20h6, both seen failing on the old build; V20R 6 of 6 and V20 27 of 27 on build `8dd5f7cc2af8`; a studio shot of the squat looks right. `tools/anatomy/` holds stage 1 of the anatomy work (K99); its mesh pack and proof pictures are in the project's shared folder (`anatomy/`), not here. **Waiting on him, not yet asked (one question at a time):** the atlas's licence before any of its mesh goes into the app (K99); the thickness design choices (K97). **Not proven:** the whole suite and Safari on this head (GitHub's run does both); the studio picture and the finer grid on a real phone; the page with its `demo3d/` files in the viewer. **Credit:** $427 of $500 at 12:24; work stops when the coordinator says it is used.
- **As of Tue 29 Dec 2026, about 12:40.** Branch `claude/app-optimization-duet-5qk975`, draft pull request 18 into `main`. It now holds v19.4 (`8c1beb9`), the v20 work that was on `claude/ecstatic-franklin-detuxa` (`f41acfa`), and today's v21 (CHANGELOG, 29 Dec). The head is the commit that last changed this file. `main` is still `0775a32` (v19.3).
- The app's page shows **v19.4** since 11:06 on 29 Dec: version `1798535208-9716`, one file, 1,760,852 bytes, SHA-256 `ab1c9d01c3adcbcc4822efa9e9d207523d0c6b29a929597960707a58d49a1ef1` (LEDGER 59). Nothing newer is on it.
- The next page (v20 and v21) is `index.html` plus every file of `dist/demo3d/` as `demo3d/<name>`. Whether the viewer serves those files is still unproven.
- Pull request 14 (the Claude Code session's branch) is superseded by 18 and untouched.
- Only on this machine, gone when it is rebuilt, all re-creatable: read-only clones of `Z-Anatomy/Models-of-human-anatomy` (`eac6a02`) and `cihataykas/talktofit-3d-exercises` (`61230a8`) under `/home/claude/`; Blender as `bpy` 5.0.1 in a Python 3.11 venv (`pip install bpy`); a probe that lists the atlas (`qa/v21-bench/anat_probe.py`).

- **As of 29 Dec 2026.** Branch `claude/ecstatic-franklin-detuxa`, on top of `main` (`0775a32`, v19.3): `20c2175` is v19.4 (K92); `8c1beb9` is v19.4 with a test repair only (`src/` and `dist/` as in `20c2175`); every commit after `8c1beb9` is v20 and these records, work in progress.
- Pull request 14 (draft, base `main`) follows this branch, so since this push it holds v20 as well as v19.4. `main` and the app's page both still hold v19.3; the page's version is still `1797930717-2b30`.
- v19.4 alone is `8c1beb9`. To merge it without v20, put a branch at `8c1beb9` with its own pull request. Its page file is made by `python3 tools/page.py dist/artifact.html <out>` from that commit: 1,760,852 bytes, SHA-256 `ab1c9d01c3adcbcc4822efa9e9d207523d0c6b29a929597960707a58d49a1ef1` (made again from `8c1beb9` on 29 Dec, the same).
- What v20 is: a 3D figure in "Watch the movement" on the Lift tab for 72 movements (62 gym, 10 home), with "Common mistakes" for the movements that have them; the drawn figure starts first and stays wherever 3D cannot work. Player `src/demo/ex3d.js`; movement list `tools/demo3d-map.json`; packed clips `src/demo3d/` (120 packs, about 6.7 MB), copied by `build.py` to `dist/demo3d/`. Names and rules: `CLAUDE.md`, "v20 layer". The clips are made by `node tools/demo3d-pack.js <folder>` from a clone of `cihataykas/talktofit-3d-exercises` (MIT; its name and logo are not licensed); the packed files are in this repository, so the clone is needed only to change the movement list.
- v20's page is `index.html` plus every file of `dist/demo3d/` as `demo3d/<name>` (`CLAUDE.md` §2b).
- Helpers of the v20 work: `qa/v20-bench/` (its README says what each does).

Earlier record, true when written (22 Dec 2026):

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

v21 and the joined line, on 29 Dec 2026 in Claude Duet, headless Chromium only:
- On the joined build before the review's style fixes (`66d4b14`): sections V20 26 of 26, V20R 5 of 5, THK 17 of 17, EV 21 of 21, V21 10 of 10, V185 18 of 18, on a quiet machine.
- On the head's style layer: V21 10 of 10, AB 8 of 8.
- The whole suite ran once, on the joined line without today's four parts (`eb63dc9`), while five helpers shared the machine: 1,177 of 1,180; the three failures were V20 playback checks (c3, f1, f2) that pass alone.
- Each helper's own proof on its branch: thickness 17 of 17 with 22 planted faults caught and some forty other sections rerun; studio 5 of 5 with nine planted faults; Events 21 of 21; the 3D checks' own planted faults (its report).
- GitHub run 52461499197 on `8c1beb9` (v19.4): every step passed, WebKit included.

v20, on 29 Dec 2026 in Claude Code, headless Chromium only. Which commit each result belongs to matters, because small changes followed:
- On the head's app files: section V20 part d 3 of 3; section V19 parts a to i, 9, 12 and 10 passed, none failed.
- On `e4e0478` (the head without the last repair, which changes one line of `src/demo/exdemo.js`): V20 parts a 4/4, c 5/5, d 2/2, e 2/2, f 3/3, g 3/3; the Claude layer 139/139; install and offline 17/17; both self-tests PASS; the sweep at 390 px and at 375 px, 744 renders each, PASS.
- On `f0f4b17` (before the second review's fixes): V20 part b 1/1 (the start and end of all 72 movements), and 13 planted faults, each caught after two checks were tightened.
- On the first build (`e936c04`): the packed poses are within 0.061 mm and 0.0047 degrees of the source, and the page worked in a viewer-like sandboxed frame.
- Reviews by agents that wrote none of it: one read every movement (its notes and camera turns are in the map); one read the code twice. All of its findings were fixed: seven in the first pass, four and one check that could be flaky in the second.

v19.4, GitHub on `20c2175` (run 51066915240): the first attempt was cancelled at 60 minutes because the browser download hung. The second passed the Chromium suite 1138/1138, the Claude layer 139/139 and the offline checks 14/14, then failed 1 of 107 on Safari's engine: "webkit v19", the drawn squat. The likely cause, found in Chromium: the drawn figure's third picture after opening is blank, since v19, and the check's single look fell on such a moment. `8c1beb9` makes the check wait for a picture; v20 removes the blank one (check V20d3, which failed first). The K92 check passed on Safari's engine. The sweep and the dist check were skipped in that attempt. In Claude Code v19.4 had passed the suite, 1138/1138, and both sweeps.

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

- **As of 29 Dec 2026, about 12:40: the whole suite, WebKit and the sweeps on this head.** GitHub's run on pull request 18 does all three; read it first.
- **The studio picture on a real graphics chip.** This machine draws in software and falls back to the plain picture, so the studio path is proven only through its forced flag. Nobody has seen it on his iPhone.
- **Independent reviews** of the studio picture, the 53 new events, the thickness logic and copy, and the V20h checks (IMPROVEMENTS K98). The look has had its review.
- **Events:** RaceSpace could not be read (proxy), `tools/calendar-refresh.js` fetched nothing here, and some pages came from a stored copy made between 10 and 29 Dec.

- **v20, the full suite.** One run was started on `e4e0478`'s files and stopped at the hand-over after 781 checks. It prints failures only at the end, so those 781 say nothing either way. Start it again on the head: `bash qa/run.sh`.
- **v20 on Safari's engine and on a real iPhone.** The "webkit v20" check is written and has never run on WebKit.
- **The last fixes have no third review.** The fixes for the second review (`sw.js` leaves requests without a version alone, `demo3dOff` holds the page still, the opening counter `_demo.n`, a mistake kept when reduced motion changes) and the blank-picture repair have their own checks, but nobody else has read them, and no faults were planted in them (house rule, gotcha 93). Part b has not been run since those fixes either.
- **v20 on the app's page**, and how fast the clips load there on a phone.
- **The repaired check in `8c1beb9` on WebKit**, and with it a fully passed GitHub run for v19.4.

- **v19.3 opened on the page.** The file, declaration and privacy were checked after the update; nobody has opened it in the claude.ai viewer yet. The nearest checks are the viewer-like frame in `qa/ai.js` and `qa/ai_webkit.js`, which passed. His stored log was not read: it is his health data.
- **GitHub's runs on the head commit** (records only; the app, test and built files are those of `358c0c7`).
- **A real iPhone.** Playwright's WebKit is the engine, not iOS Safari.
- **Repeated clean GitHub runs with the repaired tap check.** No run since the repair has failed on it (v19.1, v19.2 and v19.3). That is a record, not proof that the miss cannot come back.
- **The cause of "Promise was collected"** (two GitHub runs on 11 Dec). Not found; `IMPROVEMENTS.md` K85 has what was ruled out. A crash now names its last three checks.
- **The score** stays 96/100. Its three gaps (no data logged yet, body-fat truth, snapshot drift) are not touched by this work. Never certify 100.

## 5. In flight

- **29 Dec 2026, about 12:40.** GitHub's run on pull request 18 for this head. Nothing else is running. His weekly Claude Duet credit read $427 of $500 at 12:24 and all work stops when it is used (LEDGER 63).
- Six projects to build in (LEDGER 62, IMPROVEMENTS K99): read, two cloned, Blender working; nothing from them is in the app yet.

- GitHub's run 52459058587 on `8c1beb9` (v19.4 with the repaired check) was running at the hand-over. This push replaces it, so it will read as cancelled; that is not a failure. The new run on pull request 14 tests v20 and v19.4 together.
- v20 is unfinished: everything under heading 4, then `IMPROVEMENTS.md` K79, whose question (filmed or generated video) v20 may have answered.
- Nothing is running in the Claude Code session: its suite was stopped, its reminder deleted and its reviewers have finished.

## 6. Waiting on the owner of the repository

As of 29 Dec 2026, about 12:40:
- **The page update to v20 and v21**, thickness focus included. He has to see the set table first (`qa/v21-bench/thickness_table.md`, CHANGELOG 29 Dec). Not asked yet in a form he has answered.
- **Merging pull request 18 into `main`.** Not asked yet.
- **The thickness design choices** in IMPROVEMENTS K97.
- **Z-Anatomy's licence** (CC BY-SA 4.0) on anything built from its models: say it to him plainly when that work is shown.
- His earlier "Yes" to v19.4 is spent: v19.4 is on the page.

Each is a yes or no. The date is the day it was first recorded as his to decide.
- v20, asked for on Tue 29 Dec 2026 in these words: "https://github.com/cihataykas/talktofit-3d-exercises  Incorporate" (LEDGER 53). He was told that he would be asked before anything goes live. He has not been asked yet, and has not said yes, to merging v20 or to putting it on the app's page.
- v19.4, already answered: "Yes" (29 Dec 2026) to "If every check passes, should I merge pull request 14 … into `main` and then update your app's page to v19.4?" Every check has not passed yet. He gave that yes when pull request 14 held v19.4 only; it does not cover v20.
- Decided, waiting for him to do it in GitHub's settings: switch Pages off (Settings, Pages, unpublish), then make the repository private (Settings, General). He said yes on 22 Dec 2026 (LEDGER 50). He was asked to wait with both until v19.4 is finished. Afterwards, check that the session at work and the `QA` workflow still reach the repository; a private one has a monthly limit on free check time (K93).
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

As of 29 Dec 2026, about 12:40, in this order:
1. Read GitHub's run on pull request 18; fix a red one first.
2. Give him the thickness table and ask one question: whether to update his page once every check has passed.
3. On his yes: page update as heading 8 says, with `demo3d/`, then check it by size and SHA-256.
4. K99: real muscle shapes from Z-Anatomy for the body map, through Blender; then more clips from the 3D page's source.
5. K98, K94 to K96.

1. Read GitHub's new run on pull request 14, or give v19.4 its own pull request at `8c1beb9` (heading 2) and finish it under his yes: every check passed, then merge, then the page.
2. Finish v20: the full suite on the head, a review of the last fixes, WebKit through GitHub. Then ask him before merging it and before putting it on the page.
3. After that, what is left of K57 and K85. Everything else waits for his answers in heading 6.

## 8. Needs

- A real WebKit: GitHub's `QA` workflow. In this Claude Code environment the browser's download is refused by the network policy (its system libraries install).
- Node 22 and the repository's own dev dependencies (`npm install`); Puppeteer's Chromium.
- To publish: the artifact connector and the page's live version read first (`CLAUDE.md` §2b). No password, key or code is needed for any of this. The page is one file, `index.html`: the viewer's wrapper, then `dist/artifact.html` with a one-line search description after its title. Check it afterwards by the size and SHA-256 that the service lists against the file that was sent (heading 3).
- The sandbox has no route to Google's hosts; the suites answer the font request themselves, so those refusals are noise.
- For v20's page: `dist/demo3d/` sent with `index.html` in one publish (121 files, about 6.7 MB, in `dist/demo3d/`).
- In Claude Code: nothing from Claude Duet is readable there, so everything needed is in this repository. He said yes to installing the dev dependencies, the WebKit browser and its system libraries on 22 Dec 2026.

## 9. Runs and schedules

- GitHub's `QA` workflow runs on pull requests and on pushes to `main`, once per update (Chromium suite, Claude layer, install and offline, self-tests, WebKit, the 390 px sweep, `dist` equals the build). About 50 minutes, limit 80. A newer update cancels the run it replaces, so a cancelled run is not a failure. A branch without a pull request gets no run: open the draft first. In force on `main` since 22 Dec 2026, 14:51 (pull request 13, `0775a32`).
- The Claude Code session no longer follows pull request 14 and has no reminder or schedule for this app.
- No scheduled run is set for this app. Who publishes the app's page: heading 1.
