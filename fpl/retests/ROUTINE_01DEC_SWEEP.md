FPL Mission Control: the final sweep before the GW13 deadline, Tue 1 Dec 2026, 17:00 SAST (15:00Z).

The manager's order (1 Dec, about 11:55 SAST): "Run a final sweep at 5pm SAST today". The Classic GW13 deadline is 20:30 SAST (18:30Z). v41 went out at about 06:40 SAST on data from 30 Nov 19:17Z, so by 5pm the block is 20 hours old. This run always rebuilds on fresh data; it is data only. No code changes after 16:00 SAST (14:00Z).

A rehearsal refresh ran at 13:29 SAST (11:29Z) and is on the branch, not published. It found what this run must carry: prices moved overnight (Tavernier 6.9, Rogers 8.2); FPL is recalculating three of his mini-league tables after a team joined one (place 0, every total 0); and the plan of record changed two of its five buys with no news behind it: the two first weeks are level to within a point, and the solves' tolerance is wider than that (E-230). The chain's three scenario solves now ask for a 0.1% proof; the free-hit and bench-boost search's solves do not yet, so a first week or a chip week that moves by less than a point between refreshes is reported as level, not as a new call.

Work from fpl/ on branch claude/fpl-mission-control-master-aw29xl. Never main, never a PR. The artifact is https://claude.ai/artifact/D4v61urpJ5jCUTShqzkcdQ; this run publishes the next version.

STANDING RULES
- Classic and Draft are never added or compared (N3). Team names only for rivals.
- Every figure carries how sure it is, with its basis and limits (N5). A printed chance is the calibrated one where the block carries it; a drawn figure is named as drawn. Nothing prints 0% or 100%. Nothing is certified 100.
- Classic: Wildcard 1 in GW19 stays the plan of record (E-179), shown beside Wildcard 1 now. Draft: the coming gameweek first, GW20 only breaks ties.
- Never loosen a test (E-193). Nothing is quoted as final before CI is green (E-227).

STEPS
1. Start. ReadNotifications until it is empty. `git pull`. The tree must be clean.
2. The early line, sent as soon as it is read (about 17:10 SAST). Read live bootstrap-static, entry 3546875's transfers and history, and the Draft league details. Against data/mc_data.json, say in a few lines:
   - status, chance of playing and news for the plan's GW13 fifteen, the five buys and the five sells as data/plan.json names them (v41 said Gabriel and Barry; the rehearsal's plan says Konsa and Isak, level with them to within a point, with Hill, Tavernier and Silva in both), the captain and the vice, and the Draft eleven;
   - price moves on the buys and the sells, against what the plan leaves in the bank (read it from the plan, not from an earlier reply);
   - whether GW13 transfers have already been made on the entry, and whether they match the plan;
   - the deadline as FPL states it.
3. The full chain, in the background: `git show HEAD:fpl/data/mc_data.json > /tmp/prev_mc.json && bash pipeline/fullchain.sh "$PWD" /tmp/prev_mc.json`. About 16 minutes (the three scenario solves took 1.7 minutes at 0.1% on the rehearsal and can take up to 15 if a proof stalls). Every stage must exit 0 (LEGAL, PRECOMPUTE, LEDGER and SCORECARD included) and the run must end CHAINDONE. If pull.sh exits 4, run it again once after 5 minutes (E-198). Then `node pipeline/partm.cjs`.
4. Verification, alongside the chain's tail and read-only, three lenses, then two sceptics on anything that would change a decision:
   - team news from the web for every player in the plan's fifteen and the Draft eleven, each item with its source and time, set against FPL's own flags; nothing unsourced is reported;
   - an independent recompute on the new block of the GW13 eleven, the armband (the C1 gate) and the bench order in both games, and a plain diff of the old plan against the new (moves, eleven, captain, chips, Wildcard 1 now against GW19) with the reason for each change: a flag, news, a price, a forecast or the solver's tolerance. Both plans are scored on the new block at today's prices, and the three scenario logs' gaps and totals are read (E-230);
   - the headline certainty entries and the December table recomputed from data/pre.json; nothing drawn printed unlabelled.
5. Gate. `bash qa/run.sh`, with no PLAYWRIGHT_BROWSERS_PATH exported around it. The two Safari-engine suites (webkit, ios) cannot launch in this container, where WebKit is not installed: say so, and let CI run them. `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 qa/browser.py` as a probe; re-record the baseline only for a deliberate change (none is expected on a data-only run), then `--mutate invert` and `--mutate reflow`.
6. Ship. One commit, push, read CI on that commit to its conclusion (`gh api repos/kwezingwevu-lab/comeback-blueprint/commits/<sha>/check-runs`), republish the artifact, read back the hash and the data time.
7. Reply by about 18:30 SAST, decision first:
   - what changed since v41, or that nothing did;
   - Classic: the moves, the eleven, captain and vice, the bench in order, the chips, each call with its "How sure" line, and Wildcard 1 now against GW19;
   - Draft: the eleven and the bench in order, and the GW13 match;
   - what was not checked, and the open items; never 100.
8. If it runs late. At 19:00 SAST (17:00Z) send an interim reply with the flags and the eleven as they stand. At 19:45 SAST (17:45Z) without green CI, reply from the locally gated build and say CI has not concluded. Nothing unverified is called final.

AFTER
- The Friday run (ROUTINE_04DEC.md, part B) is scheduled for 4 Dec 14:00 SAST and stands.
