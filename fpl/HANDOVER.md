# HANDOVER: FPL Mission Control (`fpl/`)

The undated hand-over file for this build, in the nine headings of `docs/WORKING_ACROSS_APPS.md` (proposed in pull request 7, adopted by the repository owner on 21 December 2026, 22:24 SAST, in his words: "Adopt it"). Dated copies under `fpl/retests/` are history.

Last written: 21 December 2026, 23:05 SAST (21:05 UTC).

## 1. Owner

Claude Duet, task "Set up your GW17 FPL moves", since 21 December 2026, 22:04 SAST. Before it: the Claude Duet task "Run the GW16 FPL Mission Control refresh in Claude Duet" (16 to 18 December). Before that: the Claude Code session "FPL Mission Control master prompt", which stopped on the weekly usage limit on 19 December at 22:31 UTC.

## 2. Where the work is

- This branch: `claude/project-thread-bu56wk`. It is `claude/project-thread-qr3644` at 33d83d9 (the GW16 block published on 18 December) merged with `main` at 02e4f9b (two commits, the fitness app only) and with 51f49eb (E-257 and E-258, `qa/` only), plus E-260 (`qa/plan_legality.cjs`). The data block in it is still 18 December's.
- `claude/project-thread-qr3644` at 33d83d9: GitHub's `gate` check success (read 21 December 20:20 UTC).
- `claude/fpl-mission-control-master-aw29xl` at 51f49eb: two commits past 33d83d9 (E-257 and E-258, both in `qa/`), pushed by the Claude Code session on 19 December and merged into this branch on 21 December. GitHub's `gate` check on that head failed at step 25, `verify.sh`'s live reconciliation, and the steps after it did not run (read 21 December).
- `claude/fpl-mission-control-master-aw29xl-wip-21dec` at 0294da9: the Claude Code session's unfinished matches feature (its E-259), saved there on 21 December according to the Claude Duet main channel. Not read and not merged here.
- Live page: artifact "FPL Mission Control v110", last published 18 December 13:48 UTC from 66203db (that run's own record; not read back on 21 December).
- Pull requests: pull request 8 is this branch into `main` (opened as a draft on 21 December at 20:29 UTC; GitHub shows it marked ready for review by the owner's account at 20:33 UTC, which this task did not do; merging is the owner's). Pull request 7 holds the convention and the index.

## 3. Proven (21 December, from the game's public feeds, no sign-in)

- `bash pipeline/pull.sh` at 20:06 UTC: 98 feeds fetched, 0 kept, 0 missing, exit 0.
- Deadlines (bootstrap `events`): GW17 Sat 26 Dec 11:00 UTC; GW18 Tue 29 Dec 18:00 UTC; GW19 Fri 1 Jan 18:30 UTC; GW20 Tue 5 Jan 18:00 UTC.
- Draft (draft bootstrap `events`): GW17 waivers run Fri 25 Dec 11:00 UTC; GW18 Mon 28 Dec 18:00 UTC; GW19 Thu 31 Dec 18:30 UTC. The league holds a second draft on 5 Jan 2027 20:00 UTC for GW21 (`league.drafts`, order by rank). Waiver place for GW17: fourth of eight.
- Classic chips played (`history.chips`): Triple Captain GW7, Bench Boost GW14, Free Hit GW15. Wildcard 1 is the only chip of the first set left; it lapses at the GW19 deadline.
- Classic GW16 (`picks16`, `live16`, read 20:28 UTC with Chelsea v Aston Villa in play): 103 points against an average of 62; one transfer (Mbeumo out, Ødegaard in, 19 December 10:56 UTC), no hit, bank 0.9, squad value 100.2. Eleven played: Verbruggen; Muharemović, Hill, Silva, De Cuyper; Ødegaard, Tavernier, Gomez; Haaland (captain), Isak, Calvert-Lewin. Vice Hill. Bench: Kinsky; Rogers, Janelt, Konsa.
- Draft GW16 (`d_tx`, `d_picks16`, `dlive16`): after the waiver run (Elvedi for Murillo, Anderson for Tonali) three free-agent moves were made: Garner for Cunha (18 Dec 12:02 UTC), Ayari for Garner (18 Dec 14:17 UTC), Hinshelwood for Ayari (19 Dec 09:02 UTC). Match score at 20:28 UTC: 57 to 43, the opponent with no player left to play. League place fifth, 19 points before this match.
- Draft roster flags for GW17 (draft bootstrap): Ampadu suspended until 29 December; Isidor 75%; McBurnie injured, no return date.

- The owner's yes to the install, in his words "Install them" (21 December 22:33 SAST): `npm ci` in `fpl/` and scipy 1.17.1 with numpy 2.4.6 in `/home/user/fplvenv` are in place on this task's cloud computer.
- A trial run of `pipeline/fullchain.sh` on the live pull of 21 December 20:42 UTC (never committed): every stage 0 except FORECAST, which exits 1 by design while the game has not closed GW16 ("the block's last finished gameweek is GW15, not the one before GW17"). CHAINDONE.
- `node qa/plan_legality.cjs --plan=data/plan.json`: 66/66 on that trial block and 67/67 on the committed block, after E-260 (two mutation lines restated for a three-week plan; one independent read, its must-fix done).

## 4. Not proven

- GW16 is not final: Chelsea v Aston Villa was in play when this was written, and the game had not yet marked the gameweek's data as checked.
- No GW17 solve on a closed GW16 has been run yet.
- GitHub's `gate` check on this branch is red at `verify.sh`'s live lines (prices, deadline, next gameweek) because the committed block is 18 December's; it clears only with a fresh GW17 block. The steps after `verify.sh` have not run on this branch.
- The trial block's figures are provisional and were not given to the owner as moves.
- The Claude Code session's record before 19 December 03:52 UTC was not read (the transcript is very large).
- The game's signed-in squad and free-transfer screen. The second forecast view (its host is refused from Claude Duet; last copy 11 December).

## 5. In flight

- Nothing of this task's is unpushed.
- The Claude Code session "FPL Mission Control master prompt" holds work its own record marks as not pushed: a weekly matches feature (E-259), part-built. That is its claim, read from its session record on 21 December; this task has not touched that session.

## 6. Waiting on the owner of the repository

- Asked 21 December: should this task install the project's packages on its own cloud computer? Answered yes the same evening ("Install them"). A rebuilt cloud computer needs his yes again.
- Open since 16 December: Wildcard 1, GW17 against GW19. To be put to him with the GW17 solve.

## 7. Next step

Once the game marks GW16 as finished (bootstrap `events[16].finished`), restore `data/forecast_ledger.json` from 66203db, run `pipeline/fullchain.sh` against 66203db's `data/mc_data.json`, and give him the GW17 Draft claims in order before Thu 24 Dec 13:00 SAST.

## 8. Needs

- The install above (his yes each time the cloud computer is rebuilt).
- Hosts: fantasy.premierleague.com and draft.premierleague.com answer from Claude Duet. fpl.solioanalytics.com and www.premierleague.com are refused and are not to be worked around.
- No test browser in Claude Duet: the browser, WebKit and iPhone suites run only in GitHub's `gate` check on the pushed commit.
- No secrets are needed; every feed is public.

## 9. Runs and schedules

- This task sets no routine. Timed checks for GW17 are named to the Claude Duet main channel, which sets them: a claims check before Fri 25 Dec 13:00 SAST, the post-waiver run after it, and a final Classic check on Sat 26 Dec before 13:00 SAST.
- The Claude Code session's own Friday refresh was switched off on 18 December (that week's record). Whether it holds any other routine was not read on 21 December.
- One publisher per run: this task. It republishes the page only on a full local gate and a green `gate` check on the pushed commit.
