# Fixer report: qa/certainty.cjs (not reviewed)

## qa/certainty.cjs: all four red checks closed as outgrown checks, restated; one open defect reported

**Branch** `worktree-wf_bbb998bb-2b5-2`, **commit** `e18696940ed5b24c921944ab4a431a79ce34df20` (on top of 03d5b91). One file: `fpl/qa/certainty.cjs` (+285 −77). No src/ or pipeline/ file touched, so no build, mc_full or tdz run was due. `node --check fpl/qa/certainty.cjs` passes.

**Suite counts**

| State | Old suite | New suite | Named skips |
|---|---|---|---|
| Today (03d5b91, worktree) | 116/120 | **145/145**, exit 0, 70 mutations bite | 2 |
| Previous (cecce58, `git archive` scratch, no git) | 125/125 | **140/140**, exit 0, 69 mutations bite | 4 |
| Previous (cecce58, scratch clone with history) | not run | **143/143**, exit 0, 70 mutations bite | 1 |

- Today's skips: 13 rules c and d on the block itself (no path plays the Bench Boost; they run on the planted plan), and one check-19 mutation on the planted path (below).
- The git-less scratch skips three git-reading checks by name (record rules, the E-234 git rule, the new "record, first fit"). That is why I ran the clone with history as well.
- Both previous-state runs skip one mutation by name: the tie-break stage re-judging a fixed week (second view "not usable: other-gw" there).
- No date-dependent check failed in any run.
- Runtime on this machine rose from 98 s to about 150 s.

### Check 3 (team-mate favoured): outgrown check, plus an OPEN defect
- **Evidence.** The fixture is the widest-rated pair in the league, which is always a starter against a team-mate rated 0.00. With the bench in place the draws bring a substitute on for him. On B.Fernandes 6.08 v Ugarte 0.00: simulated margin 2.25, shrink charged on the full 6.08 gap (−1.76), calibrated mean +0.49, p50 −0.008, p 0.4993.
- Same pair on 5 Dec passed by a hair (p 0.528). So the pair did not change; the bench did.
- With no bench (player against player, which is what the record measured: one-man sides) every pair is favoured: 12/12 in-pool and 64/64 out-of-pool today, 13/13 and 62/62 on 5 Dec. B.Fernandes v Ugarte is then p 0.777.
- **Restated.**
  - **3b:** benchless, the better-rated team-mate is favoured (p > 0.5, mean > 0) on the widest in-pool pair (Gabriel v J.Timber, p 0.660) and the widest out-of-pool pair (p 0.777).
  - **3c:** the old fixture with the bench. Draws favour the better-rated player (pRaw > 0.5, meanSim > 0, meanEp equals the gap), the substitution is in the draws, and the calibrated call is never beyond a coin flip for the worse-rated one within 2 mcSe. Skipped by name if no substitute stands in.
- **Mutations**, each on 3b (both pairs) and 3c, all red: each option handed the other's draws; `(beta − 2) * c`.
- **OPEN defect, not fixed.** When a side starts a player rated as not playing and the bench stands in, the shrink is still charged on his whole rated gap.
  - Today, of 48 out-of-pool pairs where the draws favour the better-rated player, the calibrated call points the other way on 37 (31 of 48 on 5 Dec).
  - Furthest: Dewsbury-Hall 3.68 v Nørgaard 0.00 at 60% "leaning" for the worse-rated (raw 0.533, simulated mean +0.12, calibrated −0.94).
  - With the bench it also reaches in-pool pairs: Rayan v Scott on 5 Dec, raw 0.545, calibrated 0.479.
  - 3c prints this census in its detail every run; it is counted, not asserted.
  - Exposure today: none of the 16 printed entries seats a 0.00-rated player. Three Draft head-to-heads (GW17, GW18, GW20) differ on an opposing starter rated 1.64 to 2.47.
  - Why no fix: it needs the shift computed on who actually scores in the slot. That changes design section 3, property 12 and every printed figure, so it is not small or local.

### Check 13 (shared draws, bench boost): outgrown check
- **Evidence.** It required a bench boost week on the day's block (`wcBb.length > 0`). No path holds one after GW14; all 19 engine calls field 11.
- **Restated as `rule13`, for every chip state:**
  - a. Every call scores at least two options, and the wildcard family is drawn once per planned week.
  - b. A side fields fifteen only with no bench and only in a week some path plays the Bench Boost. Today that reads: no call fields fifteen.
  - c. Every bench boost week of a wildcard-family path fields fifteen in that family's call.
  - d. Bench Boost now is drawn last in a family of its own: the calls without it are exactly the first calls with it.
- **Old state kept covered** by a planted plan (`BB`): Bench Boost on the plan's GW16, and a Bench Boost now path built from timing.latest with the chip on GW15. On cecce58 the block itself is the case and nothing is planted.
- **Mutations, all red.**
  - On the block: one call per option; a week with no Bench Boost scored as fifteen (new, bites today).
  - On the Bench Boost case: bench boost week scored as its eleven; the Bench Boost now week scored as an eleven; Bench Boost now drawn inside the wildcard family.

### Check 15 (C1 armband, fixed week): outgrown check
- **Evidence.** The check planted a fixed week but handed the stage data/pre.json as it stood, whose tie-breaks were made for the unfixed plan. With today's usable second view the stage looked up that lineup and printed Haaland, not the planted Gabriel. With `solio: null` it prints Gabriel.
- In the chain, precompute folds the second view for the same plan in the same run, and the fold marks a fixed week fixed. So the pipeline is not at fault.
- **Restated as `rule15`.** Each planted plan runs on the block the chain would hand over (`SOL.fold`, precompute's own call) and on a block with no second view. A defender stored as captain in week 1 and a later non-bench-boost week changes no entry; a fixed week keeps his own.
- New anchor check: the fold here for the live plan equals data/pre.json's tie-breaks.
- **Mutations.** C1 skipped: red. A fixed week re-judged by C1 (new): red. The tie-break stage's fixed-week guard removed, as an in-memory mutant of pipeline/solio.cjs: red today.
- **Not changed:** pipeline/certainty.cjs trusts the plan lineup in PRE.solio without checking the fixed week itself. That is safe only through precompute's same-run fold. A one-line guard is yours to decide.

### Calibration drift (PP 1.055 v 1.35): outgrown check; the alarm was not right to ring
- **Evidence.**
  - Eight two-sided tests at 1.5 SE ring by chance about 68% of the time with nothing wrong.
  - The old measure left out the first fit's own error (PP ±0.2104 on seven deadlines).
  - PP on its own SE: −1.17 on the 4 Dec record, −1.54 today. Your 1.30 is last week's gap over today's SE.
  - Total one-week model variance per player is steady: 2.73 at the first fit, 2.67 today. The split moved (PP down, W0 up).
  - coverage80 is unchanged (w1 0.792, w3 0.799).
- **Printed effect** (measured by rebuilding with PP swapped):
  - Against 1.35: largest move in any chance 0.0014; ranges 1 to 2 points narrower; sdModel up to 7.3%; one word changes (d-h2h-18, 59% coin flip to 60% leaning, sitting on the line).
  - Against last week's 1.101: 0.0002, no word changes, two ranges by one point.
  - Nothing needs printing about PP.
- **Restated.** Each constant's drift is measured over the pooled SE of refit and first fit, and held inside the familywise 5% bound z(1 − 0.05/2m), 2.73 at m = 8. The detail prints both z-scores for all eight every run. Today PP is −1.04 pooled (−1.54 own); the rest are within ±0.70.
- The first fit's SEs are typed in the suite (`FIRST_SE`) and checked against the first committed data/certainty_cal.json by a new "record, first fit" check.
- **Mutations, all red:** each of the eight planted ±4 SE; a dropped SE; a missing first-fit figure; a typed first-fit SE altered.
- **Limits.** Pooling treats the fits as independent, so the bound errs quiet; it is a gross tripwire. `FIRST_SE` belongs in `FIRST_FIT` in pipeline/certainty_cal.cjs, which I do not own.

### Check 19 (not red, restated with 13)
Its five mutations sat inside `if (BBN)` and vanished silently today. It now runs on the block and on the planted plan. One mutation is skipped by name there: "drawn inside the wildcard family, moving every figure". The planted path fields no new player, so no draw changes. Rule 13d holds that mutant at the engine, and on cecce58 it is asserted and bites.

### Not closed
1. The substitute and shrink defect above.
2. The certainty.cjs fixed-week hardening.
3. The planted Bench Boost case is a stage-level case, not a legal game state.
4. The qa/run.sh comment still says "about 40 s" for this suite.

### Ledger notes for ERRORS.md
- **CAUSE.** Four checks asserted the previous state or a day's reading:
  - 3 took its fixture from the live block at the edge of the model (a 0.00-rated man with a bench behind him).
  - 13 demanded a bench boost week on the day's block.
  - 15 planted a plan without the block the chain would fold for it.
  - The drift alarm held eight constants each to 1.5 of the refit's SE and left out the first fit's own error.
- **RULE.**
  - A planted plan is run on the block the chain would hand over for it.
  - A property about two players is tested player against player; what a bench does to it is a second rule.
  - A joint alarm over m figures uses a familywise bound on the error of the difference and prints every z.
  - A chip-dependent rule keeps its old state under test on a planted case.
  - A mutation is asserted only where it can change the outcome, else skipped by name.
- **TEST.** qa/certainty.cjs: 3b, 3c with census, `rule13` a to d with the planted Bench Boost case, `rule15` with the fold and the anchor check, the pooled familywise drift rule with "record, first fit", and 19 on the planted path.
- **OPEN.** Items 1 to 4 above.

Scratch evidence is in `<session scratchpad, not in the repository>/gw15/fixes/certainty/`: `today_run3.log`, `prev_final.log`, `prevgit_final.log`, `prev_baseline.log`, and the probes `probe3c.cjs` and `probe_expo.cjs`.
