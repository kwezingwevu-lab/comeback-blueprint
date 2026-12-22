# HANDOVER (index)

This file is the index for every session that opens this repository, whichever app started it.
It names each build's live branch and its current owner. The detail lives in `HANDOVER.md` on the live branch.
The convention is in `docs/WORKING_ACROSS_APPS.md`.

Read at source on 22 December 2026, 09:40 SAST. Branch heads move: read them again before relying on one.

## Why this file exists

A new session starts from `main`, and `main` is behind every live line of work in this repository.
`CLAUDE.md` on `main` describes the fitness app as it stood in September and FPL Mission Control at v87.
Start from the live branch below, not from `main`.

## Build 1: The Comeback Blueprint (repository root)

| Item | State |
|---|---|
| Live line | `claude/ecstatic-franklin-detuxa` at 65286e6 (22 December, v19.3 in progress). 61 commits ahead of `main`. Draft pull request 11 takes it into `claude/app-optimization-duet-5qk975`. GitHub's `qa` check on that head was still running when this was read. |
| Line under it | `claude/app-optimization-duet-5qk975` at 609143c (v19.2). 59 commits ahead of `main`. Pull request 3 takes it into `main`. |
| Owner | The Claude Code session started on 22 December 2026 for this app, by heading 1 of the hand-over file on the live line. |
| Previous owner | The Claude Duet task "Continue the app optimization to a 100/100 score", 21 to 22 December. It saved v19.2 and stopped. |
| Hand-over file | `HANDOVER.md` on the live line, in the nine headings. |
| Older line | `claude/app-optimization-100-score-yb0bmv` at 5cbd80b (v19, 11 December). Everything on it is in the line under the live one. |
| Checks | `qa.yml` and `pages.yml` exist on the two lines above only, not on `main`. |

## Build 2: FPL Mission Control (`fpl/`)

| Item | State |
|---|---|
| Live line | `claude/project-thread-bu56wk` at ad27117 (22 December, the GW17 working branch). 218 commits ahead of `main`, 9 ahead of the line under it. Pull request 8 takes it into `main`. GitHub's `gate` check on that head: failure. |
| Line under it | `claude/fpl-mission-control-master-aw29xl` at 51f49eb (v110, 19 December). |
| Parked work | `claude/fpl-mission-control-master-aw29xl-wip-21dec` at 0294da9: a part-built matches feature, saved by the previous Claude Code session on 21 December. |
| Owner | The Claude Duet task "Set up your GW17 FPL moves", since 21 December, by heading 1 of `fpl/HANDOVER.md` on the live line. That heading says a Claude Code session takes over once it names itself there. None had when this was read. |
| Previous owner | The Claude Code session "FPL Mission Control master prompt". It stopped on the weekly usage limit on 19 December and is archived. |
| Hand-over file | `fpl/HANDOVER.md` on the live line, in the nine headings. |
| Checks | `gate.yml` runs on changes under `fpl/`. `refresh.yml` exists on the two FPL lines only, so GitHub cannot run it from `main`. |

## Open pull requests

- 3: `claude/app-optimization-duet-5qk975` into `main`.
- 4 (draft): `build/fitness-ci` into `main`.
- 6: `copilot/github-pages-pwa` into `main`.
- 7: this index and the convention, into `main`.
- 8: `claude/project-thread-bu56wk` into `main`.
- 9 (draft): `build/fitness-full-browser-ci` into `main`.
- 10: `copilot/complete-fitness-backlog` into `main`. It changes the September copy of the app on `main`.
- 11 (draft): `claude/ecstatic-franklin-detuxa` into `claude/app-optimization-duet-5qk975`.

`main` itself is at 02e4f9b, unchanged since 13 December.

## Not yet done under the convention

- `CLAUDE.md` on `main` does not point here. The proposed first lines are in the pull request that adds this file.
- This index is not on `main` until pull request 7 is merged.
