# HANDOVER (index)

This file is the index for every session that opens this repository, whichever app started it.
It names each build's live branch and its current owner. The detail lives in `HANDOVER.md` on the live branch.
The convention is in `docs/WORKING_ACROSS_APPS.md`.

Read at source on 21 December 2026, 22:17 SAST. Branch heads move: read them again before relying on one.

## Why this file exists

A new session starts from `main`, and `main` is behind every live line of work in this repository.
`CLAUDE.md` on `main` describes the fitness app as it stood in September and FPL Mission Control at v87.
Start from the live branch below, not from `main`.

## Build 1: The Comeback Blueprint (repository root)

| Item | State |
|---|---|
| Live line | `claude/app-optimization-100-score-yb0bmv` at 5cbd80b (v19, 11 December). 53 commits ahead of `main`. GitHub's `qa` check on that head: success. |
| Second line | `claude/app-optimization-duet-5qk975` at 51a4cf4 (v18.5 and test-harness fixes), draft pull request 3. Being brought up to v19. |
| Owner | The Claude Duet task "Continue the app optimization to a 100/100 score", since 21 December. |
| Previous owner | The Claude Code session "Comeback Blueprint app: v19 build and fixes". It showed as archived on 21 December and its record shows no work left unpushed. |
| Hand-over file | `HANDOVER.md` on `claude/app-optimization-duet-5qk975` (dated 11 December). |
| Checks | `qa.yml` and `pages.yml` exist on the two app branches only, not on `main`. |

## Build 2: FPL Mission Control (`fpl/`)

| Item | State |
|---|---|
| Live line | `claude/fpl-mission-control-master-aw29xl` at 51f49eb (v110, 19 December). 211 commits ahead of `main`. GitHub's `gate` check on that head: failure. |
| Other branches | `claude/project-thread-qr3644` at 33d83d9 (the GW16 run of 18 December). |
| Owner | Claude Duet, since 16 December. The current task is "Set up your GW17 FPL moves". |
| Previous owner | The Claude Code session "FPL Mission Control master prompt". It stopped on the weekly usage limit on 19 December. Its record marks work as not pushed, with a matches feature part-built. |
| Hand-over files | `fpl/retests/HANDOVER_11DEC.md` and `fpl/retests/HANDOVER_DUET_GW16_REHEARSAL_11DEC.md` on the live line. Both are dated copies; no undated file exists yet. |
| Checks | `gate.yml` runs on changes under `fpl/`. `refresh.yml` exists on the live line only, so GitHub cannot run it yet. |

## Open pull requests

- 3 (draft): `claude/app-optimization-duet-5qk975` into `main`.
- 4 (draft): `build/fitness-ci` into `main`, a root check for the fitness app, opened 13 December.
- 6: `copilot/github-pages-pwa` into `main`, opened 13 December.

`main` itself is at 02e4f9b. Pull request 5 was merged into it on 13 December, so the two Claude lines above are each 2 commits behind `main` as well as ahead of it.

## Not yet done under the convention

- No live branch carries an undated `HANDOVER.md` with the nine headings.
- `CLAUDE.md` on `main` does not point here. The proposed first lines are in the pull request that adds this file.
