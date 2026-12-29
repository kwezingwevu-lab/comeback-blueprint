# Builder report: Draft claims list (review not finished)

## Draft claims builder fix: done, committed, not pushed

The builder now derives the expected list on today's block (nothing hard-coded): Mukiele, N.Williams, Tonali, Ajayi.

**Branch and sha:** `worktree-wf_3f5b997e-9e7-1`, commit `81ea248fa8c5e40b4d2416f100d48b80a5b16463`, parent `03d5b91`. Worktree: `/home/user/comeback-blueprint/.claude/worktrees/wf_3f5b997e-9e7-1`.

**Committed (8 files, source, tests and fixture only):**
- `fpl/src/mc_analysis.js`
- `fpl/pipeline/sheet_text.cjs`
- `fpl/pipeline/weekly.cjs`
- `fpl/qa/mc_optimisers.cjs`
- `fpl/qa/smoke_wk.cjs`
- `fpl/qa/fixtures/draft/claims_gw15/MANIFEST.json`, `mc_block.json`, `pairs.json`

**Left uncommitted in the worktree, regenerated there:** `data/pre.json`, `data/weekly.js`, `app/`, `dist/`.

**Before you merge:**
- On the old `data/` the new rules are red by design: `pre.json` lacks the fourth line and the path, and `weekly.js` still carries the land odds.
- Re-run in this order: `weekly.cjs`, then `precompute.cjs`, then `build.cjs`. Precompute refuses while `weekly.js` is stale.
- I used the marker `FIX-11DEC` in code and test names because I could not read the main checkout's ledger number. Replace it with the E-number you assign.

### The rule as implemented (`weekFirstClaims` only)

Every list is scored once on the same 2000 runs at seed 909, on two measures: the gameweek (`claimsMC` with the value function) and the horizon (the same call without it).

- **Start:** the `weekFirstSwaps` lines.
- **Each pass tries three moves from the list in hand:**
  - insert every unused candidate backup at every place behind the first choice for its drop, the end included (every place when no first choice uses its drop);
  - swap two adjacent lines;
  - drop one backup, never a first choice. This is my addition beyond your spec, so a backup made redundant by a better one can go.
- **Accept, gameweek first:** the best list is taken when it raises the gameweek mean by more than `MC_LIST_STEP` (0.005). Among lists that also clear that bar and sit within 0.005 of the best, the highest horizon mean wins if it is more than `MC_LIST_HZ_STEP` above the best's.
- **Otherwise the horizon breaks the tie:** of the lists level on the gameweek, the highest horizon mean is taken when it is more than `MC_LIST_HZ_STEP` (0.05, new, exported) above the list in hand.
- **"Level" is guarded three ways:** within 0.005 of the list in hand, never more than 0.005 under the highest gameweek mean any list in hand has had, and never under the first choices alone. The last two are stricter than your spec; they stop a slow ratchet down and keep the existing "lodged list has the most GW points" rule green.
- **Never:** a list whose gameweek mean is lower by more than 0.005.
- **Bounded work:** at most `MC_LIST_PASSES` (40) passes, each scoring at most candidates × (lines + 1) + 2 × lines lists. A list seen before is not scored again. Every gameweek step sets a new highest gameweek mean and every tie-break raises the horizon mean, so no list is taken twice.
- **Deterministic:** common random numbers; enumeration is end-first, so on exact ties the appended variant wins as before.
- **Untouched:** candidates, `fitOnly`, like-for-like, line labels (`kind`, `of`, `gainWeek`, `gain`, `land`, `costsLater`), and `buildClaimSheet` without `weekFirst`. `src/mc_engine.js` is not edited.
- **New sheet fields:** `triedHorizon` and `path` (the lists taken, each with what decided it and its two means). `tried` is now the count of distinct lists scored on the gameweek.

### The list it builds on today's block (`node pipeline/sheet_text.cjs`)

```
Draft sheet for GW15. Draft expected points; never a Classic figure and never added to one.
Before the waiver run: lodge in this order. A first choice is measured on the roster the first choices above it leave; a backup on the roster as it is.
  1. Mukiele for Elvedi · gain in GW15 +1.06 · gain GW15 to GW20 +1.82
  2. N.Williams for Elvedi (backup for Mukiele) · gain in GW15 +0.49 · gain GW15 to GW20 −0.27 · costs later
  3. Tonali for Tielemans · gain in GW15 +0.04 · gain GW15 to GW20 +0.14
  4. Ajayi for Elvedi (backup for Mukiele) · gain in GW15 +0.47 · gain GW15 to GW20 −3.09 · costs later
How likely each is to land: read the app's Lands column (the record of lodged claims). The model's own land odds are not quoted.
```

| Sheet figure | New list | Old list (Mukiele, Tonali, Ajayi) |
|---|---|---|
| GW15 expected | 44.1767 (p10 43.75, p90 44.31) | 44.1723 |
| To GW20 mean | 269.507 (p10 268.08, p90 270.03) | 268.925 (p10 265.44) |

- GW15 as is 43.2174; every first choice landing 44.3138; first choices alone 44.0580.
- Stress test: GW15 43.75, to GW20 268.077; today's roster 268.067; first choices alone under stress 268.210.
- Stress run: Mukiele taken first, N.Williams lands in round 1, Tonali in round 2, Ajayi not reached.
- Path: start [Mukiele, Tonali] 44.0580 / 269.594, then a gameweek step [+Ajayi at the end] 44.1723 / 268.925, then a horizon step [+N.Williams behind Mukiele] 44.1767 / 269.507.
- Five other seeds (1 to 5) give the same four lines in the same order.
- Model draws, not the record, not for the manager: Mukiele 75.9%, N.Williams 22.1%, Tonali 100%, Ajayi 2.1%.

### Lists tried and time

| | Before | After |
|---|---|---|
| Lists scored, today's block | 54 | 171 on the gameweek, 72 of them to the horizon |
| One sheet build, today's block | about 1.2 s | about 2.8 s |
| Precompute stage, three runs each (shared machine) | 12.1, 13.7, 13.8 s | 15.1, 15.7, 16.5 s (another run 14.7 s) |
| Heavier case: GW14 pre-run block rebuilt from the 5 Dec data | 58 lists, 2.0 s | 285 / 116 lists, 5.1 s |

On that GW14 block the new builder lodges eight lines against the old five: GW14 48.9908 against 48.9855, to GW20 310.911 against 309.536.

### Also fixed

- **`pipeline/sheet_text.cjs`:** a line whose horizon figure is negative now ends with " · costs later", and the row data carries `costsLater`. It uses the app's own rule (gain < 0), in both phases.
- **`pipeline/weekly.cjs`:** the model's land odds are dropped from the claim `why` strings, not relabelled, because the app prints that line and one read 100%. The generated comment above the claims now states the new rule.

### Tests and mutations

`node qa/mc_optimisers.cjs`: 123/123 (was 104/104), about 48 s (was 12 s).

New rules, each run on the live pre-run block and on the frozen fixture:
- **(a)** No unlisted backup at any place behind its first choice raises the gameweek, or is level on it and better to the horizon. 68 lists checked, 7 directly behind a first choice. Green on both blocks.
- **(b)** Every step on the path is one legal move and was taken by the rule, recomputed independently from the suite's own draws. Green on both blocks.
- **(c)** Two builds on fresh engines give the same bytes. Green on both blocks.
- Labels, figures and land rates recounted; lists-tried counts checked against a count taken at `M.claimsMC`; the horizon sheet shown not to pass through the changed search.

Mutations are copies of `src/mc_analysis.js` built on the frozen block; a copy that fails to load is a failure, never a bite:
- **Append-only builder:** lodges Mukiele, Tonali, Ajayi and is caught by (a). It names N.Williams directly behind Mukiele, 44.1767 against 44.1723 and 269.507 against 268.925.
- **No horizon tie-break:** lodges the same old list and is caught by (a).
- **Tie-break without its gameweek guard:** caught by (b), "step 2 is a horizon step that lowers GW15 by 0.1142".
- **Over-counting `tried`:** reports 176 against 171 scored and is caught.
- **Planted horizon step on the live path** that lowers GW15 by 0.432: caught. It prints SKIP by name in a week where no line can be taken out at a cost.
- **`sheet_text` without the words "costs later":** caught on a planted losing line.
- **`smoke_wk`, a line with the land odds written back in:** caught, in either phase.

The fixture is the block of 03d5b91 cut to what the sheet reads (251 KB, from 490 KB); the sheet built on it is byte-identical to the full block's. The player table could not be cut: removing one unowned player moved other players' expected points in 8 of 33 trials.

Other runs on the final tree:
- `node --check` on all five touched files: clean. `tdz_check` on `src/mc_analysis.js`: clean; self-test 10/10.
- `waiver_log` 10/10 (74/74 claims). `parity` 51/51, untouched. `mc_full` 3000: 391/391.
- `mc_separation` 48/48, `mc_simulation` 15/15, `no_frozen` 6/6, `privacy` 25/25.
- `smoke_wk` 44/45: the one failure, the Classic `margin-against-a-genuinely-different-plan`, is identical on pristine 03d5b91.
- `components` 667/683: the same 16 failures as pristine 03d5b91, none on the claims sheet.
- The suite on the settled 5 Dec block with the new code: 131/131 (112/112 with the old code), so the post-run path is exercised.
- Not run: `verify.sh`, the other browser suites, `mc_all`.

### Open

- **`MC_LIST_HZ_STEP` = 0.05 is a judgment.** The nearest miss today is Janelt for Ampadu at place 3: GW15 level (0.0000), +0.016 to GW20. A step of 0.01 would add it as a fifth line.
- **The backups cost a little later, by the manager's rule.** The first choices alone are worth more to GW20 (269.594 against 269.507); the two backups buy +0.119 in GW15.
- **Candidate rule unchanged:** a backup must still raise the week as a single swap, so a backup that is level this week and better later is never a candidate.
- **A backup that lands in none of the runs is not removed.** It changes no figure.
- **Suite and stage time are up:** `mc_optimisers` by about 36 s, precompute by about 2 to 3 s (about 3 s in a heavy week).
- **Downstream copy not regenerated:** Part M and anything else that prints the claims (the landing's "4 Draft claims … then 3 more") come from the chain.
- **Docs not edited, as instructed:** `CLAUDE.md` N2 "Lodging order" still says backups are appended.

### Ledger notes

- **CAUSE:** `weekFirstClaims` only appended a backup at the end of the list, and between two lists level on the gameweek it had no horizon tie-break. Where a backup sits decides the round it is tried in, so N.Williams landed in 4% of runs at the end against 22% directly behind Mukiele. On 11 Dec it lodged Mukiele, Tonali, Ajayi (44.1723 / 268.925) when Mukiele, N.Williams, Tonali, Ajayi was level on GW15 (44.1767) and +0.58 to GW20 (269.507) on its own runs. Two smaller debts: `sheet_text` printed a negative horizon figure without "costs later", and `weekly.js` claim lines carried the model's land odds (one read 100%).
- **CAUGHT:** an independent check on 11 Dec, before the waiver run; reproduced by `<session scratchpad, not in the repository>/gw15/draft/backups.cjs`.
- **RULE:** as in "The rule as implemented" above. Also: a line the app prints carries no model land odds; the sheet text marks "costs later" exactly when the horizon figure is negative.
- **TEST:** `qa/mc_optimisers.cjs` FIX-11DEC (a), (b), (c), labels and counts, on the live pre-run block and on the frozen block `qa/fixtures/draft/claims_gw15`, with the seven mutations above; `qa/smoke_wk.cjs` for the land-odds wording. A mutation that needs something to bite on runs on the frozen block, never the live one (E-237).
