# HANDOVER: FPL Mission Control (`fpl/`)

The undated hand-over file for this build, in the nine headings of `docs/WORKING_ACROSS_APPS.md` (proposed in pull request 7, adopted by the repository owner on 21 December 2026, 22:24 SAST, in his words: "Adopt it"). Dated copies under `fpl/retests/` are history.

Last written: 22 December 2026, 10:26 SAST (08:26 UTC), by the Claude Code session. Sections 1, 4, 5, 6, 8 and 9 are its own; the figures in sections 2, 3 and 7 are the Claude Duet task's unless a line says otherwise. Written so that a session on a new machine can carry on from this file alone.

## 1. Owner

**Claude Code, session "FPL Mission Control GW17"** (session_019TnFN9Zm7afVbu1n1zgATL), since 22 December 2026, 10:25 SAST. It is the only owner and the only publisher. The Claude Duet task "Set up your GW17 FPL moves" owned the work from 21 December 2026, 22:04 SAST until then.

The owner of the repository asked for the move on 22 December at 01:52 SAST, in his words: "Move GW17 FPL and the Deal Spotter/Scrapper to Claude Code as well", and at 10:12 SAST: "Restart the FPL build in Claude Code".

- A timed wake that still reaches the Claude Duet task reads this file on GitHub first, sees this line, does nothing, and says in its thread that the work has moved.
- Only one owner publishes the page in a run.

Before it: the Claude Duet task "Run the GW16 FPL Mission Control refresh in Claude Duet" (16 to 18 December). Before that: the Claude Code session "FPL Mission Control master prompt", which stopped on the weekly usage limit on 19 December at 22:31 UTC and has since been archived (the Claude Duet main channel's record).

**The owner's standing rules, in his words where he gave them:**

- "From here on in until the end of the season you will dictate every micro small to the largest moves tactics strategies etc to maximise points scoring" (16 December). So: exact moves, never a menu of options. He makes every move in the game himself; nothing here signs in to the game.
- "for draft the focus is maximising each individual gameweek points" (11 December). Applies to every Draft claim, pick and eleven.
- Classic and Draft are kept apart. Their points are never added together or reported as one figure.
- "Make sure emphasis is out on getting the granular detail 100% right and that it will work 100% and 100% of the time" (11 December). So: every figure proved at its source, what could not be proved named, and 100% never promised.
- "Use all available resources agents plug ins mcpcs connectors skills tools etc use absolutely everything" (16 December). Nothing is bought.
- "Quality is the priority. Efficiency is secondary" (21 December).
- No kit zip unless he asks for one. Team news comes from independent media and analysts, each item with its time. South African English. No hyperlinks in what he is sent.
- Merging, publishing outside the rule in section 7, installs and any spend wait for his own yes.

## 2. Where the work is

- **This branch: `claude/project-thread-bu56wk`.** It is `claude/project-thread-qr3644` at 33d83d9 (the GW16 block published on 18 December) merged with `main` at 02e4f9b (two commits, the fitness app only) and with 51f49eb (E-257 and E-258, `qa/` only), plus E-260 (`qa/plan_legality.cjs`) and this file. **The data block in `fpl/data` is still 18 December's**, byte for byte the block of 66203db (`git diff --stat 66203db HEAD -- fpl/data` prints nothing).
- Pull request 8 is this branch into `main`. Opened as a draft on 21 December at 20:29 UTC; GitHub shows it marked ready for review by the owner's account at 20:33 UTC, which the task did not do. Not merged. Merging is the owner's. It carries one comment (21 December 21:04 UTC) explaining the red check below.
- `claude/project-thread-qr3644` at 33d83d9: GitHub's `gate` check success (read 21 December 20:20 UTC).
- `claude/fpl-mission-control-master-aw29xl` at 51f49eb: merged into this branch on 21 December.
- **`claude/fpl-mission-control-master-aw29xl-wip-21dec` at 0294da9** (head read on GitHub 21 December 23:57 UTC): the archived Claude Code session's unfinished weekly matches feature, its E-259. By the Claude Duet main channel's record it needs one fix and four wording fixes. **Not read, not merged and not picked up here**: the GW17 moves come first. E-259 is that work's number; the next free number in `fpl/ERRORS.md` on this branch is E-261.
- Live page: the artifact titled "FPL Mission Control v110", last published 18 December 13:48 UTC from 66203db (that run's own record; not read back since). Its address is not written here because this repository is public; find it by its title in the owner's artifacts.
- Pull request 7 holds the hand-over convention and its index. Not merged; merging is the owner's.

## 3. Proven (from the game's public feeds, no sign-in)

**Deadlines** (Classic `bootstrap-static` `events` and Draft `bootstrap-static` `events`, both read 21 December 23:57 UTC; SAST is two hours later):

| Gameweek | Classic deadline (UTC) | Draft waivers run (UTC) | Draft trades close (UTC) |
|---|---|---|---|
| GW17 | Sat 26 Dec 11:00 | Fri 25 Dec 11:00 | Thu 24 Dec 11:00 |
| GW18 | Tue 29 Dec 18:00 | Mon 28 Dec 18:00 | Sun 27 Dec 18:00 |
| GW19 | Fri 1 Jan 18:30 | Thu 31 Dec 18:30 | Wed 30 Dec 18:30 |
| GW20 | Tue 5 Jan 18:00 | Mon 4 Jan 18:00 | Sun 3 Jan 18:00 |

- The Draft league holds a second draft on 5 January 2027 at 20:00 UTC for GW21 (`league.drafts`, order by rank; read 21 December 20:06 UTC). The roster horizon is therefore GW17 to GW20. Waiver place for GW17: fourth of eight.
- **GW16 was still open at 23:57 UTC on 21 December**: the event with id 16 read `finished` false and `data_checked` false, average 65; the Draft game read `current_event_finished` false.
- Classic chips played (`history.chips`): Triple Captain GW7, Bench Boost GW14, Free Hit GW15. **Wildcard 1 is the only chip of the first set left; it lapses at the GW19 deadline.**
- Classic GW16 (`picks16`, `live16`, read 20:28 UTC with one match in play): 103 points against an average of 62; overall rank about 2.65 million, from 3.90 million; one transfer (Mbeumo out, Ødegaard in, 19 December 10:56 UTC), no hit, bank 0.9, squad value 100.2, one free transfer into GW17. Eleven played: Verbruggen; Muharemović, Hill, Silva, De Cuyper; Ødegaard, Tavernier, Gomez; Haaland (captain, 13), Isak, Calvert-Lewin (11). Vice Hill. Bench: Kinsky; Rogers, Janelt, Konsa. Last five: GW12 34 (average 46), GW13 55 (43), GW14 66 (48), GW15 68 (55), GW16 103 so far (62).
- Draft GW16 (`d_tx`, `d_picks16`, `dlive16`): after the waiver run (Elvedi for Murillo, Anderson for Tonali) three free-agent moves were made: Garner for Cunha (18 Dec 12:02 UTC), Ayari for Garner (18 Dec 14:17 UTC), Hinshelwood for Ayari (19 Dec 09:02 UTC). Match score at 20:28 UTC: 57 to 43, the opponent with no player left to play. League place fifth, 19 points before this match; last six W L W W W W.
- Draft roster going into GW17: Roefs, Tzolakis; Branthwaite, Elvedi, Mukiele, Hill, Silva; Ampadu, Anderson, Hinshelwood, Gomez, Mbeumo; N.Jackson, Isidor, McBurnie. Flags (draft bootstrap, 20:06 UTC): **Ampadu suspended until 29 December; Isidor 75%; McBurnie injured, no return date.** Draft opponents by entry id: GW17 269437 (fourth), GW18 373509, GW19 279242, GW20 274325.
- How GW16's two plans compared: both gave Mbeumo out, Ødegaard in, captain Haaland. He played the Claude Code eleven (Calvert-Lewin started, Rogers benched, vice Hill); the Claude Duet eleven had Rogers starting, Calvert-Lewin benched, vice Tavernier.

**Proven on the Claude Duet task's cloud computer (it does not carry over to a new machine):**

- `bash pipeline/pull.sh` at 20:06 UTC: 98 feeds fetched, 0 kept, 0 missing, exit 0.
- A trial run of `pipeline/fullchain.sh` on the live pull of 21 December 20:42 UTC (never committed): every stage 0 except FORECAST, which exits 1 by design while the game has not closed GW16 (`pipeline/forecast.cjs`: "the block's last finished gameweek is GW15, not the one before GW17"). CHAINDONE, about six minutes.
- `node qa/plan_legality.cjs --plan=data/plan.json`: 66/66 on that trial block and 67/67 on the committed block, after E-260 (two mutation lines restated for a three-week plan; one independent read, its must-fix done; the final wording was not read a second time).
- **Provisional figures of that trial block, on in-play data, never given to the owner as moves:** the plan of record (Wildcard 1 in GW19) makes no transfer in GW17 or GW18, captain Haaland, vice Ødegaard, GW17 60.82. Timing over GW17 to GW19: Wildcard 1 in GW17 191.71, in GW18 190.75, in GW19 191.16, never 187.05; the plan 191.18. Draft sheet: Murillo for Elvedi (+0.45 this week, +3.95 to GW20), Janelt for Hinshelwood (+1.62, +2.46), then Van den Berg for Elvedi and Anthony for Hinshelwood as backups. The sheet did not yet deal with Ampadu's suspension or McBurnie's injury. All of it is to be read again on the real run.

## 4. Not proven

- **GW16 was still open at 10:24 SAST (08:24 UTC) on 22 December**, read by the Claude Code session: event 16 `finished` false, `data_checked` false, average 65; all ten matches at 90 minutes with `finished_provisional` true and `finished` false; `event-status` shows bonus not added for 19, 20 and 21 December; the Draft game `current_event_finished` false. The GW17 to GW20 deadlines and waiver times in section 3 were read again at the same time and have not moved.
- GW16 is not final (see section 3). Final scores for Rogers and N.Jackson, and the final Classic rank, are still to be read.
- No GW17 solve on a closed GW16 has been run. No moves for GW17 have been given to the owner.
- **GitHub's `gate` check on this branch is red** on every head so far (02738ac, 58f5d4c, 5972259, 2e8ff1d, and it will be on this commit): steps 1 to 24 pass, step 25 (`verify.sh`, the reconciliation against the live game) fails on its live lines only (prices, ownership, player status, entry points, next deadline), steps 26 to 49 do not run, step 50 fails. The cause is the 18 December block, not this branch's changes. It clears only with a fresh GW17 block.
- The full local gate, the two-build hash check, the cross-check and the privacy check have not been run on a GW17 block.
- The archived Claude Code session's record before 19 December 03:52 UTC was not read.
- The game's signed-in squad and free-transfer screen. The second forecast view: its host was refused from Claude Duet; it answers from the Claude Code session (HTTP 200, 08:24 UTC on 22 December), so the SOLIO stage should refresh it. That changes the inputs against the trial run and is to be said in the record.

## 5. In flight

- **Ready on the Claude Code machine (22 December, 10:25 SAST):** a clean clone on this branch; `/tmp/prev_mc_data_66203db.json` rebuilt from the repository (502,874 bytes, sha256 18429a6e...2e9b9, as section 7 step 4 gives it); `data/forecast_ledger.json` equal to 66203db's. `/tmp` may not survive a restart of the machine: check the hash again before the chain. Installed on the owner's yes (22 December, "Yes to all"): `npm ci` in `fpl/` and the venv at `/home/user/fplvenv` (scipy 1.17.1, numpy 2.4.6).
- **Rehearsal of the closed-GW16 build (22 December, simulated, never committed):** every chain stage 0, FORECAST included (with the polish stage once; the final order, with it twice, was then run to LEGAL, every stage 0). The page has not been rebuilt on these fixes: the GW17 build does that. It turned six gate suites red; the faults and the fixes are E-261 (a new chain stage, `pipeline/polish.py`) and E-262, with one independent read. The changes made after that read were not read again.
- Nothing of the Claude Duet task's is unpushed. Its trial block, logs and review mirrors live only on its cloud computer and are not needed again.
- The matches feature on the `-wip-21dec` branch (section 2) is in nobody's hands.

## 6. Waiting on the owner of the repository

- **Wildcard 1: GW17 against GW19.** Open since 16 December. To be put to him as a call, not a question, with the GW17 solve.
- Asked by the Claude Duet main channel on 21 December, not yet answered: whether it was he who marked pull requests 7 and 8 ready for review.
- Merging pull request 8 (and 7) is his. Nothing here asks him to.

## 7. Next step

**The GW17 solve, in this order. Do not skip ahead; the claims list goes to the owner before the gate, not after.**

0. Read this file's section 1 on GitHub. If the Owner line names another session, stop.
1. **Has the game closed GW16?** `curl -s https://fantasy.premierleague.com/api/bootstrap-static/` and read the event whose `id` is 16 (the sixteenth entry of `events`). `finished` must be true; the chain's FORECAST stage refuses to run otherwise. If it is false, stop, say when it was read, and name a time to try again. If `finished` is true but `data_checked` is false, the run may go, but say that GW16's bonus points are not yet confirmed.
2. **Tools** (section 8). On a new machine, ask the owner once, then install.
3. **Workspace.** A clone of this repository on `claude/project-thread-bu56wk`, `git pull`. Read the `gate` check on the head (expected red at step 25 until the new block is in). Everything below runs in `fpl/`.
4. **The earlier data file, rebuilt from the repository:** `git show 66203db:fpl/data/mc_data.json > /tmp/prev_mc_data_66203db.json` (502,874 bytes, sha256 18429a6ed49ed00d96e001a0abb24a01e19e873af4fd406d16b8aa9ebbb2e9b9). 66203db is the last published commit and is an ancestor of this branch.
5. **The forecast ledger.** `data/forecast_ledger.json` must equal the last published commit's before a chain run (`git diff --quiet 66203db -- data/forecast_ledger.json`). On a fresh clone it does. After any chain run that was not published, restore the whole block first: `git checkout -- data`.
6. **The chain** (on the Claude Code machine first run `export NODE_USE_ENV_PROXY=1 NODE_OPTIONS="--disable-warning=UNDICI-EHPA"` in the same shell, section 8): `PATH=/home/user/fplvenv/bin:$PATH nohup bash pipeline/fullchain.sh "$PWD" /tmp/prev_mc_data_66203db.json > /tmp/chain_gw17.log 2>&1; echo "EXIT $?" >> /tmp/chain_gw17.log`. It pulls the 98 feeds itself. Every stage must print 0 (PULL, FETCH, BAKE, CALIBRATE, EXPORT, STATE, SOLIO, SOLVE, TIMING, SCENARIOS, POLISH_1, LATEST, POLISH, FREEHIT, FREEHIT_NOW, HORIZONS, PLAN, LEGAL, SEASON_EP, SEASON, WEEKLY, CERTAINTY_CAL, FORECAST_CAL, FORECAST, PRECOMPUTE, LEDGER, SCORECARD, BUILD) and the log must end CHAINDONE. A stage that is not 0 is a stop: find the cause, record it in `ERRORS.md` if something is fixed, and run again from step 5.
7. **The claims list first.** `node pipeline/sheet_text.cjs`, read the Draft sheet and the Draft eleven, and give the owner his GW17 claims in exact order, with what each claim is for. Deal with Ampadu's suspension, McBurnie's injury and Isidor's 75% by name. Add team news from independent media, each item timed. **Due before Thursday 24 December 13:00 SAST** (the waiver run is Friday 25 December 13:00 SAST). Do not wait for the gate to send it; say that the app follows.
8. `node pipeline/partm.cjs; node pipeline/sheet_text.cjs; node retests/gw16_rehearsal/xcheck.cjs "$PWD" --json /tmp/xcheck_gw17.json`. Then `node build.cjs` twice: the sha256 of `dist/index.html`, `dist/sw.js` and `app/FPL_Mission_Control.jsx` must not move between the two builds.
9. The quick set on the final tree, each with its exit code: `node qa/components.cjs`; `node qa/smoke_wk.cjs`; `PATH=/home/user/fplvenv/bin:$PATH bash qa/verify.sh`; `node qa/no_frozen.cjs`; `node --stack-size=4000 qa/mc_full.cjs 3000`. Then `node qa/privacy.cjs`.
10. **The full gate** (same two settings as step 6 on the Claude Code machine): `PATH=/home/user/fplvenv/bin:$PATH bash qa/run.sh > /tmp/gate_gw17.log 2>&1`, read with `node retests/gw16_rehearsal/gate_read.cjs /tmp/gate_gw17.log 42`. 42 local steps; where no test browser can be installed, the seven browser suites are read from GitHub instead and must be named as not run locally.
11. **Records in the same commit:** `retests/RETEST_v110.md` always; `ERRORS.md` only if something was found and fixed (append-only, next number E-263); `node pipeline/partm.cjs` has already rewritten Part M of `fpl/CLAUDE.md`; this file. One commit, author `Claude <noreply@anthropic.com>`, no model name in the message. Never commit `pipeline/feeds/` (ignored). Never write a rival manager's personal name; team names and entry ids only.
12. **Push to this branch only.** Never force-push, never merge. Then GitHub's check: `bash retests/gw16_rehearsal/ci_read.sh kwezingwevu-lab/comeback-blueprint <sha> 40` (50 steps, about 29 minutes).
13. **Publish only on a clean local gate and a green `gate` check on the pushed commit.** Read the live version of the artifact, send only the files whose hash differs (`index.html` and `sw.js` as a rule) with the live version as base, keeping its title and its public sharing. Read back: the live page carries the built page byte for byte inside the host's wrapper, and `sw.js` is identical. Prices move overnight, so a block solved one day goes red at `verify.sh` the next: pull and solve again before pushing.
14. Report to the owner: the moves, what was proved (counts), what was not and why, and the next timed check.

**After the solve, for GW17:** the post-waiver Draft eleven (after Friday 25 December 13:00 SAST, from a fresh pull's `d_tx`), then the Classic transfer, captain, eleven, bench and the Wildcard 1 call before Saturday 26 December 13:00 SAST, with a last check about three hours before it (flags, press conferences from independent media, prices). Then GW16's and GW17's post-mortems, Classic and Draft apart.

**Before the GW18 block is built** (after the GW17 deadline), each with an independent read: the OPEN lists of E-254 and E-260 (a one-week window crashes two mutation lines), E-255's tie band, E-256's notes, and the retirement of the Wildcard 1 season block, its two certainty entries and the E-239-B planted checks. If he plays Wildcard 1 in GW17, the first block after it fails those planted lines whatever the page prints.

## 8. Needs

- **Tools, as installed on the Claude Duet task's cloud computer on 21 December (on his yes):** Node 22 (v22.24.0 there; the `gate` workflow uses 22); `npm ci` in `fpl/` (37 entries in `node_modules`); Python 3 (3.13 there; the workflow uses 3.11) with `python3 -m venv /home/user/fplvenv` and `/home/user/fplvenv/bin/pip install -r pipeline/requirements.txt`, which pins scipy 1.17.1 and numpy 2.4.6. The Node stages use built-ins only; the solver needs scipy and numpy; the build needs the npm packages. If the venv sits elsewhere, change the `PATH=` prefix in section 7 to match.
- **Hosts that must answer:** fantasy.premierleague.com and draft.premierleague.com (public feeds, no sign-in), the npm and PyPI registries for the install, and github.com. From Claude Duet, fpl.solioanalytics.com and www.premierleague.com are refused and are not worked around; the chain then keeps the last second-view copy and marks it stale. If a new machine reaches them, the SOLIO stage refreshes that view, which changes the inputs against the trial run: say so in the record.
- **The Claude Code machine:** Node 22.24.0, Python 3.13.18. Its cloud environment is "FPL Mission Control" (created on the owner's approval, 22 December 10:24 SAST), which allows fantasy.premierleague.com, draft.premierleague.com, fpl.solioanalytics.com and the package registries; the Default environment it started on refused all of the game's hosts. A new session for this work should be started on that environment. **Node's own `fetch` ignores this machine's proxy unless told:** set `export NODE_USE_ENV_PROXY=1 NODE_OPTIONS="--disable-warning=UNDICI-EHPA"` before the chain, `qa/verify.sh`, `qa/smoke_wk.cjs` and `qa/run.sh`. Without the first setting FETCH exits 1, SOLIO gets no answer, WEEKLY exits 4 and the live checks read as offline; without the second, `verify.sh`'s tdz-check line goes red on Node's warning text. The chain takes about 12 minutes here.
- **Test browser:** Chromium build 1243, the one Playwright 1.63.0 looks for, came with the Claude Code machine under `/opt/pw-browsers`; nothing to install for the Chromium suites. `buttons`, `smoke`, `smoke_wk` and `realistic` have run on it (22 December). WebKit is not there: `qa/webkit.js` and `qa/ios.cjs` are read from GitHub unless the owner agrees to an install. None in Claude Duet.
- No secrets. Every feed is public. Nothing signs in to the game.
- The helper scripts are in the repository: `retests/gw16_rehearsal/ci_read.sh`, `gate_read.cjs` and `xcheck.cjs`.

## 9. Runs and schedules

**The Claude Code session's own four one-off timed wakes are set** (22 December, 10:25 SAST). Each one wakes this session itself, which holds the repository.

| When (SAST) | UTC | Identifier | What it does |
|---|---|---|---|
| Tue 22 Dec 17:30 | 15:30 | trig_017BvJ8zkofYvaozzpv9uUda | The GW17 solve (section 7), if the game has closed GW16. If not, a wake is set for Wed 23 Dec 08:00, and after that a later time is named and set. |
| Thu 24 Dec 09:00 | 07:00 | trig_01FHFLgZQuxtVtc5pTJkGrdC | The final Draft claims, before 13:00 SAST: a fresh pull, flags and news since the solve, the list confirmed or changed. |
| Fri 25 Dec 13:15 | 11:15 | trig_01Qm52w8ofDNRdmKNeWsnS68 | After the waiver run: which claims landed, the Draft eleven for GW17, the page republished on a full pass. |
| Sat 26 Dec 10:00 | 08:00 | trig_01TKEMTKbG8EsVGtVZqH1KgQ | The final Classic check before 13:00 SAST: transfer, captain, eleven, bench and the Wildcard 1 call. |

- **The Claude Duet checks can now be switched off.** Read on 22 December at 10:23 SAST, four were still enabled in its main channel: Tuesday 17:30 (trig_01AiubTCt5CKeoYUmsgT95B9), Thursday 09:00 (trig_012tP3wZTnMKVNrL5kiCsKdc), Friday 13:15 (trig_01V3eYUYEvdgk73M1bcuh8zU) and Saturday 10:00 (trig_01RBGNhkqHP56PJCYHDUnPLH). This session does not touch them. If one still fires, section 1 tells the task to do nothing.
- The archived Claude Code session's own Friday refresh was switched off on 18 December (that week's record). Whether it held any other routine was not read.
- One publisher per run. The page is republished only on a full local gate and a green `gate` check on the pushed commit.
