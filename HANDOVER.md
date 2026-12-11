# HANDOVER.md — The Comeback Blueprint, 11 Dec 2026

This work ran in Claude Duet on 11 Dec 2026 and moved to Claude Code the same day at Kwezi's word ("Move all now"), before the last proof was complete. Read this file after `CLAUDE.md`, `LEDGER.md`, `CHANGELOG.md` and `LEARNINGS.md`. Delete it once every open item below is closed and recorded in those files.

His steer for this work, in his words: "Push as fast as possible without compromising quality" and "Make sure emphasis is out on getting the granular detail 100% right and that it will work 100% and 100% of the time".

## 1. What is saved, and where

- Repository `kwezingwevu-lab/comeback-blueprint`, branch `claude/app-optimization-duet-5qk975`, draft pull request 3 against `main`. Nothing is merged. Nothing under `fpl/` was touched.
- Commits on the branch, oldest first:
  - `32cca06` v18.3 (where the earlier Claude Code session had got to; v18.4 and v18.5 were approved on 5 Dec but never saved).
  - `8e1cc1b` v18.4: the five supplement and deload changes (LEDGER 42), rebuilt from the earlier session's record.
  - `9e8e6c4` v18.5: the Wednesday walk, two more delt sets after the block, the leave lunch window (LEDGER 43), rebuilt the same way. Build id `13a673a79fd1`.
  - The commit that adds this file: test harness only (`qa/qa_full.js`, `qa/blindprobe.js`, `qa/blindprobe.html`) plus `CHANGELOG.md`, `LEARNINGS.md`, `CLAUDE.md`. `src/` and `dist/` are the same as in `9e8e6c4`.
- The app's page (LEDGER 29) shows **v18.4**, build `cf49d0532826`, published 11 Dec 2026 at 12:37 UTC as version `1796992669-bc86`. **v18.5 is not published.**

## 2. What is proven, and how

v18.4 (`8e1cc1b`)
- GitHub run 48776334262 (push): 1,039 of 1,039 functional checks, AI layer 118 of 118, install and offline 14 of 14, both self-tests, WebKit 100 of 100, the 390 px sweep (744 renders) and the dist check all passed.
- GitHub run 48776406455 (pull request, same commit): 1,038 of 1,039. The one failure was "AD-S1 mirrors: inside Claude, restoring an older backup…". The steps after it (WebKit, sweep, dist) did not run in that job.
- Section V184: 21 checks, each proven by a mutation of the app (21 of 21 caught).

v18.5 (`9e8e6c4`)
- One full `bash qa/run.sh` in the Duet workspace before the commit: 1,057 of 1,057, AI layer 118 of 118, install and offline 14 of 14, calendar and price self-tests PASS, exit 0.
- Section V185: 18 checks, proven by 38 mutations of the app, every one caught. 25 older checks whose premise changed carry a dated note.
- The touched screens were read at 390 px (Fuel midday window, Today card, lateral raise, Runs pane walk note, week fold, leave card, the Guide's delt note, Fuel's "Today" line on Sun 13 Dec).

The failing check's cause
- Measured with a page that holds no app code (`qa/blindprobe.html`, driven by `qa/blindprobe.js`, five busy loops beside it): a reloaded file:// page in headless Chromium started with an empty localStorage in 10 of 1,000 reloads (private context, the page reloads itself), 10 of 1,000 (DevTools reloads it), 9 of 1,000 (a second page holding the store open), 5 of 1,000 (default context). In those documents `window.name` and sessionStorage were intact, and the next reload saw the localStorage data again.
- In the app's own scenario the same probe at document start read `len=0 seeded=null` on the failing run and `len=17 seeded=1` on good runs.
- The shipped file holds no `localStorage.clear()` and no `window.name` (now asserted by the check "AD-S1 harness premise").

The repair in this commit (section AD-S1 of `qa/qa_full.js`: `CLOUDP`'s `__lsBlind`, `blindQ()`, `cloudRun()`)
- Section AD-S1 run alone with the repair: 35 of 35 (one run).
- Four planted faults, each run once on a copy, section AD-S1 only:
  - App: `applyRestoreText` without its `DB.save()` → the restore check FAILS (`vault` 2). Caught.
  - App: `setPref` without its `cloudQueue()` → the nutrition-mode check FAILS (`acct` "max"). Caught.
  - Harness: the probe forced to say blind every time → both checks FAIL after 8 attempts, each with its NOTE line. Caught, in bounded time.
  - Harness: a simulated empty store on every other mock-account page → 35 of 35, with two NOTE lines (one thrown-away run per check). Recovered as designed.
- In two of those four runs the real fault happened by itself in the restore scenario (four sections ran side by side); the run was thrown away, the scenario ran again and the planted fault was still caught.

## 3. What is NOT proven

1. **WebKit and the 390 px sweep on v18.5.** GitHub runs 48791056210 (push) and 48791063780 (pull request) on `9e8e6c4` were still in their Chromium step at hand-over. `9e8e6c4` does not hold the repair, so either run can fail on the AD-S1 restore check alone; that is the fault above. Any other failure is real and comes first.
2. **The whole suite with the repair.** Only section AD-S1 was run. `bash qa/run.sh` should print `ALL PASS`, `RESULT: 1058/1058`, and now and then a `NOTE:` line.
3. **That the repaired checks pass every time.** No stress loop was run on them. The earlier loop on the unrepaired check failed 4 of 24, 5 of 30 and 1 of 30 under five busy loops.
4. **Repeated clean runs on GitHub** on the commit that holds the repair. The push of this commit starts the first two.
5. **The 375 px sweep on v18.5**, and WebKit in a workspace (the WebKit download is refused in Duet; CLAUDE.md §2b says it installs in the Claude Code sandbox).
6. **The other checks that reload** (search `qa/qa_full.js` for `waitForNavigation` and `.reload(`: the Restore box, the game layer's restore, rewards, the P2 pages, the leave fold) are not blind-aware. They have stayed green because the app restores an empty device from its vault, so a blind run there tests the vault path, not the reload path (LEARNINGS, 11 Dec 2026).
7. **Whether anything prevents the fault.** Two control variants did not finish: a 300 ms pause before the reload, and Chrome with `RenderDocument`, `ThirdPartyStoragePartitioning` or `BackForwardCache` switched off. `http://127.0.0.1` in place of file:// and `--allow-file-access-from-files` were not tried.

## 4. Next steps, in order

1. Read the four GitHub runs on the branch (two on `9e8e6c4`, two on this commit). Fix a real failure before anything else.
2. `npm install`, `npx playwright install webkit && npx playwright install-deps webkit`, then `bash qa/run.sh` and `node qa/webkit.js`, and `node qa/sweep.js qa/ComebackBlueprint.html 390` and `375`.
3. Finish the proof of the repair: loop section AD-S1 at least 100 times under CPU load (a runner cut from `// ===== AD-S1.` to `// ===== AD-S2.` takes about 80 seconds) and expect no FAIL and some NOTE lines; then at least three clean GitHub runs in a row.
4. Decide with the evidence from step 3 whether the other reload checks get the same probe (item 6 above).
5. Only then publish v18.5: `dist/artifact.html` to the LEDGER 29 link with the capabilities in CLAUDE.md §2b, over version `1796992669-bc86` (read the live version first). Add the "Verified" line for WebKit to the v18.5 entry in `CHANGELOG.md`.
6. Bring Kwezi the open decisions: K77 (the AI run context and the strip tick still treat a logged walk as a row) and K78 (Pull A at about 98 minutes with the new delt sets) in `IMPROVEMENTS.md`; K69 and K70 from v18.4. The wording of K71 and K75 could not be recovered from the earlier session.
7. The pull request stays a draft; merging into `main` is Kwezi's decision.

## 5. The score

96/100, unchanged, with its three named gaps: no data logged yet, body-fat truth, snapshot drift. Nothing in this work closes a gap, so the score does not move. Never certify 100.

## 6. Notes for whoever picks this up

- Nobody is watching pull request 3 from Duet any more; the Duet session stopped at this commit.
- The batches that built v18.4 and v18.5 lived in the Duet workspace and are not in the repository; the commits are the record.
- Without the Artifact tool, publishing goes through the artifact connector with a whole page built around `dist/artifact.html` (LEARNINGS, 11 Dec 2026). Claude Code has the Artifact tool, so CLAUDE.md §2b applies as written.
