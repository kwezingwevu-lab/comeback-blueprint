# ERRORS.md — FPL Mission Control error ledger

Purpose: the second law (CLAUDE.md A2) is "never the same error twice". This file is read at the start of every session and appended at every fix. It is the project's memory of what went wrong, how it was caught, the rule that now prevents it and the test that proves the rule.

Fixed shape, one entry per error:

```
### E-NNN · vNN · symptom
CAUSE: what was actually wrong
CAUGHT: how it was found (suite, review, MC, user)
RULE: the rule that now prevents it
TEST: the assertion that proves the rule (suite and check)
```

Append-only. Never edit or delete an earlier entry; a correction is a new entry. A recurrence is a new entry referencing the old one (for example "recurrence of E-010"), and the RULE is strengthened until it cannot recur. Entries E-001 to E-025 are the seed from CLAUDE.md Part L, expanded into the shape above with the wording carried over as written; where Part L recorded no CAUGHT value the line says so rather than guessing. E-012 is still open.

---

### E-001 · v63 · refresh "unexpected error" on first click
CAUSE: `max_tokens:1000` with web search; response truncated before the JSON
CAUGHT: by realistic.cjs after weeks of misdiagnosis
RULE: 4000 tokens with tools; name `max_tokens` stops
TEST: realistic #2

### E-002 · v82 · sections flicker/reset on every state change
CAUSE: components defined inside `App`
CAUGHT: by a failing edge-panel test
RULE: module-level components, props not closures
TEST: smoke "sections open, close, persist"

### E-003 · v76 · 40 players rendered from a corrupt store
CAUSE: `sanitiseState` never capped/deduped
CAUGHT: by mc_full fuzz
RULE: cap 15, dedupe on id
TEST: mc_full sanitise group

### E-004 · v58 · transfers recommended at FT=0
CAUSE: optimiser ignored FT budget
CAUGHT: by mc_all
RULE: FT gate
TEST: mc_all #12

### E-005 · v58 · illegal 4th player from one club
CAUSE: paired path skipped club cap
CAUGHT: mc_all
RULE: legal15 on every candidate
TEST: mc_all #3

### E-006 · v58 · zero-minute player over a fit one
CAUSE: tie on zero score
CAUGHT: mc_all
RULE: starts tiebreak
TEST: mc_all #19

### E-007 · v65 · third buy 5p over budget
CAUSE: bank from display-rounded `bankAfter`
CAUGHT: mc_all
RULE: raw prices only
TEST: mc_all #22

### E-008 · v65 · "margin 0.00 LOW" from the same pair swapped
CAUSE: degenerate tie
CAUGHT: mc_all
RULE: margin vs genuinely different
TEST: mc_all #24

### E-009 · v67 · three Hull defenders proposed
CAUSE: no correlation guard
CAUGHT: review
RULE: ≤2 incoming per club
TEST: mc_all #27

### E-010 · v66 · Konsa sold the week he started
CAUSE: raw gain overrode the rule
CAUGHT: review
RULE: never sell a returning starter
TEST: smoke_wk sells

### E-011 · v74 · Hull rated best defence
CAUSE: strength on goals not xG
CAUGHT: captaincy inverted
RULE: xG drives, goals explain
TEST: smoke_wk TS sane

### E-012 · v88 · Konsa/N.Jackson moves missed
CAUSE: name-keyed matching
CAUGHT: GW review
RULE: key on element id; BLOCK on mismatch
STATUS: **closed in v88**, the last of the seed entries to close. Roadmap item F1 shipped in v87 and was hardened in v88: `detectSquadChange(stateSquadIds, picks)` compares element ids only, `buildCtx` carries the result as `ctx.block`, and every recommendation panel is replaced by the block notice until the manager confirms. The draft half of the same hazard is closed separately by E-026 (join on `code`, never on id or name), because the draft API's ids are a different id space again — 59 of 656 players carry a different id there, so a name or an id would both have been wrong.
TEST: `qa/smoke.cjs` "E012-D3-a-squad-that-differs-from-the-entry-picks-blocks-the-landing", "E012-D3-every-recommendation-panel-is-suppressed-until-confirmed" (all eleven guarded panels) and "E012-D3-confirming-the-API-squad-clears-the-block"; `qa/mc_all.cjs` I89 "detectSquadChange blocks exactly when the ids differ" and I90 "never blocks on empty picks", over randomly generated squads; `qa/unit_engine.cjs` carries the Konsa/N.Jackson-shaped mismatch directly.

### E-013 · v78 · TDZ checker false positives
CAUSE: comment-blind scan
CAUGHT: not recorded in Part L
RULE: comment/string-aware
TEST: tdz self-check

### E-014 · v77 · false failures for a session
CAUSE: stale suites after workspace reset
CAUGHT: not recorded in Part L
RULE: suites live in outputs and repo
TEST: verify invariant 9

### E-015 · v65 · `PLAYBOOK` deleted
CAUSE: regex end-anchor was the next `const`
CAUGHT: not recorded in Part L
RULE: START/END markers
TEST: verify invariant

### E-016 · v86 · closing tag and sentence swallowed
CAUSE: replacement spanned a block
CAUGHT: esbuild + div-depth trace
RULE: count==1 and diff review
TEST: esbuild gate

### E-017 · v83 · smoke cascade
CAUSE: loop threw without navigating back
CAUGHT: not recorded in Part L
RULE: `finally` to Command
TEST: smoke structure

### E-018 · v84 · "refresh bar did not clear"
CAUSE: mocked a 500 (retried)
CAUGHT: not recorded in Part L
RULE: mock 400 for clears
TEST: realistic #8

### E-019 · v73 · captaincy on FDR (GW2 −8)
CAUSE: fixture over quality
CAUGHT: not recorded in Part L
RULE: xG EV captaincy
TEST: smoke_wk captain

### E-020 · v70 · "99% to win"
CAUSE: 5-GW compounding
CAUGHT: not recorded in Part L
RULE: direction only <8 GWs
TEST: mc_all variance cap

### E-021 · v68 · Bruno recommended
CAUSE: convergence ignored
CAUGHT: MC against rivals
RULE: ≥60% excluded
TEST: smoke_wk convergence

### E-022 · v64 · simple mode opened on a pre-season checklist
CAUSE: wrong card
CAUGHT: not recorded in Part L
RULE: both modes share `GwActionCard`
TEST: smoke #1

### E-023 · v75 · 151 elements at 9px
CAUSE: no type floor
CAUGHT: not recorded in Part L
RULE: 11px floor
TEST: smoke type floor

### E-024 · v85 · 21px buttons
CAUSE: no touch floor
CAUGHT: not recorded in Part L
RULE: floors per class
TEST: smoke touch

### E-025 · v84 · 86 colour literals
CAUSE: no tokens
CAUGHT: not recorded in Part L
RULE: 21 tokens, 0 hex
TEST: smoke tokens

### E-026 · v87 · draft roster keyed by classic id
CAUSE: draft element ids differ from classic ids for 59 of 655 players (checked 11 Sep 2026 against draft bootstrap-static)
CAUGHT: rebuild recon before code
RULE: join draft↔classic on code, never id or name
TEST: unit_engine "E026-synthetic-draft-ids-differ-and-the-code-join-is-the-truth", "E026-live-59-draft-ids-differ-from-their-classic-ids", "E026-joining-by-code-resolves-the-same-player-joining-by-id-does-not" (the maps) and "E026-draftEl-joins-on-code-so-both-halves-are-the-same-footballer", "E026-draftWaivers-claims-are-named-and-priced-off-the-code-join", "E026-watchlistAudit-resolves-shifted-codes-and-applies-the-three-start-rule", "E026-draftXI-picks-a-legal-eleven-from-a-roster-of-codes", "E026-draftEl-resolves-every-shifted-code-to-one-player-while-the-id-join-lands-on-another", "E026-watchlistAudit-and-draftXI-and-draftWaivers-all-resolve-the-shifted-codes" (the consumers — see E-048); smoke_wk "draft-claims-join-on-code-not-id"

### E-027 · v87 · Playwright 1.63 looks for Chromium build 1243; the sandbox has 1194
CAUSE: version drift between the pinned playwright and the preinstalled browser
CAUGHT: harness launch failure during recon
RULE: launch with executablePath /opt/pw-browsers/chromium, never run playwright install
TEST: smoke "E027-harness-launched-a-real-chromium-and-says-which-build" (asserts the browser is connected and prints the build and which install it came from, before any UI claim is made)

Note (E-027, contract edit, 11 Sep 2026): the CI runner has no `/opt/pw-browsers`. `.github/workflows/gate.yml` runs `npx playwright install --with-deps chromium` before the browser suites, and CONTRACT.md §8 now carries one added sentence requiring `qa/harness.cjs` `launch()` to fall back to Playwright's default Chromium when `/opt/pw-browsers/chromium` does not exist. The sandbox rule above is unchanged: never run `playwright install` in the sandbox.

### E-028 · v87 · transfer panels stayed open while GW4 was being played
CAUSE: `inLiveWindow()` in `src/ui.jsx` keyed the live window on the snapshot's `current_event`. A snapshot pulled on the Friday still says `current_event: 3` all through Saturday, so with `now` between the GW4 deadline (2026-09-12T12:30Z) and the last GW4 kick-off the app measured GW3's window, found it long past, and kept showing "Play Wildcard 1", the transfer list, the wildcard fifteen and the fallback moves — the one thing CLAUDE.md C6 and CONTRACT §7 forbid on a match day.
CAUGHT: qa/smoke.cjs LIVE-window checks, written against CONTRACT §7 (the engine's own `gamePhase()` had it right all along; only the UI helper was wrong)
RULE: the live window comes from the clock — the last event whose deadline has passed, with at least one of its fixtures unfinished — never from `current_event`; `plan.kind === "live"` hides every panel that instructs a transfer (`plan-tx`, `plan-wc`, `plan-fb`)
TEST: smoke "LIVE-window-landing-shows-live-points-and-no-transfer-instruction", "LIVE-window-hides-every-transfer-panel", "LIVE-window-is-keyed-on-the-clock-not-on-the-snapshot-current_event"

### E-029 · v87 · a reload test that could never pass
CAUSE: `qa/harness.cjs` `open()` installs its storage seed with `page.addInitScript`, which re-runs on every navigation. A suite that seeded `mode` and then reloaded had `mc_ui` rewritten to `{mode}` alone before the app booted, so the saved tab was always lost and the persistence gate read as a UI defect that was not there. `addInitScript` also accumulates across `open()` calls on one page, and `localStorage` is shared inside a BrowserContext.
CAUGHT: qa/smoke.cjs persistence check failing against a UI that passed the same steps by hand
RULE: a reload test seeds nothing — it drives the real controls and lets the app write its own `mc_ui`; every scenario gets its own `BrowserContext`, never a reused page
TEST: smoke "E002-E022-saved-tab-and-open-sections-survive-a-reload", "reveals-survive-a-reload"

### E-030 · v87 · nineteen engine helpers threw on junk input although the file promises totality
CAUSE: `src/engine.js` opens with "every function is total — bad input yields a safe empty result — except parseJson and applyRefresh". Nineteen helpers did not honour it: `uniq`, `sum` (both the list and the callback), `quantile`, `combos`, `posCounts`, `openClosers`, `salvageJson`, `poisson`, `binomial`, `posRates`, `playerRates`, `likelyXI`, `fixtureDraws`, `entryPoints`, `squadOrder`, `wcPool`, `wcSolve`, `ranksOf` and `pickXI` read `.forEach`, `.length`, `ctx.els` or a callback straight off the argument. A corrupt `mc_state` restored from storage reaches `sanitiseState` and then these helpers; the same class of gap produced E-003.
CAUGHT: qa/mc_full.cjs property group P01, first run — 48 of 155 top-level functions threw on the 20 junk kinds
RULE: a guard clause is part of the signature: list arguments go through `arr()`, element tables through `elMap()`, contexts through `okCtx()`, callbacks through `typeof x === "function"`, and an rng that is not a function returns the zero draw
TEST: mc_full P01 (nothing throws) over every extracted top-level function

### E-031 · v87 · "undefined", "NaN" and "[object Object]" rendered into user-visible strings
CAUSE: `errMsg` fell through to `String(e)` for a non-Error throw, `refreshRequest` interpolated a missing pair as `unknown pair 'undefined'`, `nameOf`/`codeName` built `"id undefined"` and `"code NaN"`, and `Section`/`Reveal` built `data-testid="sec-undefined"`. Every one of those reaches the screen — the refresh error line is shown verbatim by contract (§7, first 140 characters).
CAUGHT: qa/mc_full.cjs property group P07
RULE: no string the app can render is ever built by concatenating an unchecked value; the fallback names what is missing in words
TEST: mc_full P07 (no returned string contains undefined / NaN / [object Object])

### E-032 · v87 · formationOf invented a shape out of players it could not resolve
CAUSE: `formationOf(ids, els)` counted unresolved ids into `posCounts().unknown` and still returned `c[2] + "-" + c[3] + "-" + c[4]`, so eleven ids against an empty element table produced "0-0-0" — a formation that does not exist, and one the eleven-player gate would have rejected.
CAUGHT: qa/mc_full.cjs property group P17
RULE: "" is the documented answer for anything that is not a readable eleven with exactly one goalkeeper
TEST: mc_full P17, mc_all I14/I15

### E-033 · v87 · the alternatives panel could show the shipped transfer plan back to the manager
CAUSE: `transferProtocol` measured the margin against the first plan whose `ins`/`outs` arrays differed *in order* (`p.ins.join(",") !== best.ins.join(",")`). Two swaps paired the other way round — out A→in X, out B→in Y versus out A→in Y, out B→in X — are the same plan, so it could be counted as the runner-up (margin 0.00) and `alternatives` (a raw `plans.slice(1,4)`) could list it a second time. This is the display half of E-008, which the RULE had only closed for the margin.
CAUGHT: qa/mc_all.cjs invariant I64 over randomly generated universes (the fixed synthetic squad in unit_engine never produced the collision)
RULE: "genuinely different" is the sorted SET of ids out and the sorted SET of ids in; the margin and the alternatives list both use that one key
TEST: mc_all I64, unit_engine "TP-margin-is-measured-against-a-genuinely-different-plan-E008"

### E-034 · v87 · two draft claims could share one React key
CAUSE: `checkClaims` in `src/ui.jsx` built each row's key as `String(c.out) + "-" + String(c.in)`. A malformed claim (no codes) gives every such row the key `"undefined-undefined"`, so React reconciles two different claims onto one row — and the same two values were printed to the screen as `"code undefined"`.
CAUGHT: qa/mc_full.cjs property group P07
RULE: a list key is the row's own position in the written order, never a concatenation of values that may be missing; names on screen go through `codeName`/`nameOf`, which say "unknown player" when they cannot resolve one
TEST: mc_full P07

### E-035 · v87 · an unbounded loop in the Monte Carlo sampler
CAUSE: `binomial(n, p, rng)` in `src/engine.js` took its trial count straight off the argument (`n = Math.max(0, intOf(n, 0))`) and then looped `n` times. A corrupt or absurd count — `1e308`, `Infinity`, `Number.MAX_SAFE_INTEGER` — is not a wrong answer, it is a hang: the app stops responding with no error and no way back. `poisson` was already bounded at 60 draws; `wcSolve`'s `maxPasses` had the same open shape.
CAUGHT: qa/mc_full.cjs — the 25 000-iteration release run stopped producing output. The fuzz suite cannot time out a synchronous loop from inside the same thread, so an unbounded loop shows up as a suite that never finishes, not as a P04 failure. That is the signal.
RULE: every loop bound that comes from an argument is clamped at the top of the function — `BINOMIAL_MAX_N` 5000 for Bernoulli trials, 60 passes for the wildcard local search, the existing 20 000 for `mcSquad`/`mcLeague`
TEST: mc_all I109 (binomial and poisson terminate on an absurd count), mc_full P04

### E-036 · v87 · clamp returned NaN
CAUSE: `clamp(v, lo, hi)` coerced only `v` (`v = num(v, lo)`) and compared it against `lo`/`hi` as given. A non-finite bound made every comparison false and the "clamped" value came back as NaN — from the one helper the engine uses to guarantee a range (`clamp(p, 0, 1)` for probabilities, `clamp(intOf(iters, 1000), 1, 20000)` for the Monte Carlo iteration cap).
CAUGHT: qa/mc_full.cjs property group P05, only at the 25 000-iteration release count — the 3 000-iteration dev count never drew the (junk value, NaN low bound) pair. The release count earns its place.
RULE: clamp coerces all three arguments, orders the pair, and always returns a number inside a real range
TEST: mc_full P05 at 25 000 iterations

### E-037 · v87 · a hold week handed the manager an empty list of steps
CAUSE: `transferProtocol` built `res.order` inside the shipping branch only. The no-plan branch (no swap clears the sell rule, or a forced sell has no legal replacement) returned before the captain and vice steps were appended, so `order` came back `[]` on every path that did not ship a transfer — the exact weeks when the only thing left to do IS set the captain. Probed against Kwezi's own state with the candidate pool restricted to his fifteen: order was `[]`.
CAUGHT: adversarial read of C2 step 5 against the code, then reproduced with a pool-restricted context
RULE: `order` is built on one code path — `var newSquad = squad;` is hoisted, the plan branch is an `else`, and the captain and vice steps are appended last on every path that reaches an eleven, hold included
TEST: unit_engine "TP-the-hold-path-still-lists-the-captain-and-the-vice-as-steps", "TP-the-shipping-path-ends-its-order-with-the-captain-then-the-vice"; mc_all I112

### E-038 · v87 · the wildcard search stopped before it had finished improving
CAUSE: `wcSolve`'s 1-swap pass looked only at the top-30 slice of each position pool and stopped after a fixed twelve improvements, so the fifteen it returned was not a local optimum even under its own rules — and nothing in the suite asked whether it was. There was also no shared definition of the pool, the feasibility test and the budget: the solver had one and any audit of it would have had to write another.
CAUGHT: adversarial review of C3 against the code; then by the new acceptance test, which found improving swaps in the answer the old search returned
RULE: the 1-swap pass runs to a fixed point over the WHOLE eligible pool; `wcCost`/`wcSetup`/`wcFeasible` are extracted so the search and its audit share one pool, one feasibility and one budget; a spend-the-bank pair step sells one player down to fund a dearer upgrade elsewhere
TEST: unit_engine "WC-the-returned-fifteen-is-a-one-swap-local-optimum", "WC-the-local-optimum-test-fails-on-a-deliberately-worsened-fifteen" (the negative control), "LIVE-wildcardSolver-returns-a-one-swap-local-optimum-over-the-whole-pool"; mc_all I117, I110

### E-039 · v87 · the app's wildcard fifteen and the written plan disagreed with nothing priced
CAUSE: rule C1.6 keeps any player at ≥0.60 rival ownership out of the solver. Four of the manager's own written fifteen (Raya 60%, Calafiori 82%, Haaland 86%, João Pedro 100%) are above that line, so the landing card's solved fifteen and the plan in `data/weekly.js` were different squads — and the app showed one of them without ever saying what the other was worth. A manager cannot choose between a rule and his own plan when only one of them carries a number.
CAUGHT: review of the landing card against data/weekly.js during the fix round
RULE: the conflict is surfaced priced, never resolved silently — `wildcardOptions(ctx, opts)` scores the rule-pure solve, the same solve with the written fifteen's convergent players locked in, and the written fifteen itself under one objective and one legality test; the locks are derived as written15 ∩ convergenceRisk, never hard-coded; the solver default and rule C1.6 are unchanged
TEST: unit_engine "WC-wildcardOptions-leaves-the-solver-default-exactly-where-it-was", "WC-wildcardOptions-locks-only-what-the-written-plan-and-the-ownership-data-both-say", "LIVE-wildcardOptions-prices-all-three-fifteens", "LIVE-wildcardOptions-derives-its-locks-from-the-written-plan-and-the-ownership-data", "LIVE-wildcardOptions-does-not-move-the-default-solver-answer-or-rule-C1.6"; mc_all I111

### E-040 · v87 · an API error arriving with a 200 status was read as an empty reply
CAUSE: the Anthropic API can answer 200 with an error-shaped body (`{type:"error", error:{message}}`). The refresh path checked the status first, found it fine, then looked for text blocks, found none, and told the manager "no text in the reply" — hiding the real message ("Your credit balance is too low…"), which is the one thing D4 says must reach the screen.
CAUGHT: suggested by the suite review, then written as realistic.cjs check 7
RULE: the error shape is inspected before the content blocks, whatever the status code; the first 140 characters of the API's own message are what the manager sees
TEST: realistic "error-object-surfaces-its-real-message"

### E-041 · v87 · waiver claims were ordered by roster position, not by what they are worth
CAUSE: `draftWaivers` put the forced replacements first (correct, C5) but left each group in the order the roster happened to be in. A waiver list is submitted in priority order and every claim is contested, so the biggest gain has to be at the top of its group or the rivals take it.
CAUGHT: suggested by the suite review, then written as a smoke_wk check
RULE: forced replacements first, then upgrades; within each group, descending `EV_in − EV_out`; `priority` is the position in that final order
TEST: smoke_wk "draft-claims-forced-replacements-first"; unit_engine "E026-draftWaivers-claims-are-named-and-priced-off-the-code-join"

### E-042 · v87 · the two wildcard-timing horizons were a gameweek out of step
CAUSE: `wildcardTiming` computed the GW19 window as `19 - nextEvent` and the GW38 window as `38 - nextEvent + 1`, so one headline excluded its end gameweek and the other included it. The two numbers the manager compares were measured on different rulers.
CAUGHT: adversarial read of C4 against the code
RULE: both horizons include their end gameweek — `Math.max(0, end - nextEvent + 1)` — and when two horizons return the same total the result says why, through `saturated {saturates, weeks, gw, note}`: after that gameweek the free transfers have made every swap and the deficit stops growing
TEST: unit_engine "TIMING-both-headline-horizons-include-their-own-end-gameweek", "TIMING-two-equal-horizons-are-explained-by-saturation-not-left-as-a-coincidence", "LIVE-timing-horizons-both-include-their-end-gameweek-and-saturation-is-named"

### E-043 · v87 · fxMult answered 1 whether it had computed one or given up
CAUSE: `fxMult(fixture, teamId, TS)` takes a fixture OBJECT (CLAUDE.md H2 names this trap). Handed a fixture id it has nothing to look up and returns the neutral 1 — indistinguishable from a genuine multiplier of 1 — so every xp1/xp5 built on it falls back to the shrunk baseline with no sign that anything went wrong.
CAUGHT: adversarial review of the H2 signature traps
RULE: `fxMult` keeps the neutral answer (`teamMults` sums over real fixtures and depends on it), and `fxMultInfo(fixture, teamId, TS)` → `{mult, resolved, reason}` says whether the 1 was computed or is the unresolved default; callers and suites read `resolved`, and the reason names the argument kind instead of printing "undefined"
TEST: unit_engine "XP-fxMult-answers-from-a-fixture-object-and-not-from-a-fixture-id", "XP-fxMultInfo-marks-the-neutral-answer-as-unresolved"; mc_all I116

### E-044 · v87 · the fence strip ate text inside the JSON it was cleaning
CAUSE: `parseJson` removed code fences with a global `/```/g` replace, which also ran inside string VALUES. A player news line containing a backtick run came back with the run silently deleted — the parser corrupting the data it was there to read.
CAUGHT: adversarial review of D4 step 4
RULE: `stripFences(text)` removes a leading fence line and a trailing fence line and touches nothing in between; `parseJson` uses it
TEST: unit_engine "REFRESH-parseJson-strips-code-fences", "REFRESH-parseJson-keeps-a-code-fence-that-sits-inside-a-string-value", "REFRESH-stripFences-only-touches-the-opening-and-the-closing-fence"

### E-045 · v87 · ftAvailable gave two different answers for the same history
CAUSE: `ftAvailable` accepts the history object or its rows array, but read the chips list off the object only. A wildcard or free-hit week does not spend a free transfer; given the rows array the function could not see the chip and counted the week as a spend, so the object form and the array form disagreed on the same data.
CAUGHT: adversarial review of B2 against the code, then over 200 generated histories
RULE: chips come from the history object, from the new third argument, or are inferred from a gameweek whose free-transfer count exceeds the cap of five (only a wildcard or free hit can produce that); the two accepted shapes must agree
TEST: unit_engine "FT-the-object-and-the-rows-array-agree-on-a-chip-week", "FT-the-two-shapes-agree-over-two-hundred-generated-histories"; mc_all I113

### E-046 · v87 · one Monte Carlo draw reported with the full shape of a distribution
CAUSE: `mcSquad(..., iters, ...)` clamped its iteration count from below at 1. An `iters` of 0 or a negative came back as a single draw wearing the field names of a converged run — sd 0, q10 = q50 = q90 — which reads on screen as certainty.
CAUGHT: qa/mc_full fuzz over the iteration argument
RULE: the iteration count is floored at the documented constant `MC_MIN_ITERS` (100); one draw is never presented as a distribution
TEST: unit_engine "MC-squad-never-presents-a-single-draw-as-a-distribution"; mc_all I114

### E-047 · v87 · the tournament compared MAEs measured in different units
CAUSE: the eight walk-forward models predict on their own scales — BPS-rate predicts in the hundreds, per-90 in fractions — and the MAE was taken against points without rescaling. The BPS model's MAE was an order of magnitude above the rest for a reason that has nothing to do with accuracy, so the table invited the wrong conclusion (E5 promotion reads the tournament).
CAUGHT: adversarial review of E5 against the printed table (bps_rate raw MAE 11.23 against a field of 2.3–4.1)
RULE: every predictor is rescaled by mean(points)/mean(prediction) over its own source gameweek (guarded on a zero or non-positive mean) before the MAE is taken; the result carries `maeUnits:"points"`, `maeRaw` and `maeScale` so the rescaling is visible; Spearman is untouched
TEST: unit_engine "TOURNAMENT-calibrateToPoints-puts-a-ten-times-predictor-back-into-points", "TOURNAMENT-calibrateToPoints-refuses-to-scale-a-zero-mean-predictor", "TOURNAMENT-the-reported-MAEs-are-inside-one-order-of-magnitude-of-each-other", "LIVE-the-BPS-rate-model-is-the-one-the-rescaling-moves"; mc_all I115

### E-048 · v87 · the E-026 regression guard did not guard a single consumer
CAUSE: the checks written for E-026 asserted on the MAP only (`ctx.draft.byCode` against `ctx.draft.els`). `draftEl(code, ctx)` — the one function `draftWaivers`, `watchlistAudit` and `draftXI` all go through — had no assertion at all. An adversarial verifier copied the repo to a scratch directory, changed `draftEl`'s join from `ctx.byCode[c] / ctx.draft.byCode[c]` to `ctx.els[c] / ctx.draft.els[c]`, and `node qa/unit_engine.cjs` still printed 158/158 and exited 0, with every draft recommendation in the app silently empty.
CAUGHT: adversarial verification of the suite itself (mutate the source, re-run, see whether anything goes red)
RULE: a regression guard names the CONSUMER, not the data structure — the id join must change the ANSWER a suite reads, through `draftEl` and through each of the three functions built on it, on codes whose draft id belongs to a different player
TEST: unit_engine "E026-draftEl-joins-on-code-so-both-halves-are-the-same-footballer", "E026-draftWaivers-claims-are-named-and-priced-off-the-code-join", "E026-watchlistAudit-resolves-shifted-codes-and-applies-the-three-start-rule", "E026-draftXI-picks-a-legal-eleven-from-a-roster-of-codes", "E026-draftEl-resolves-every-shifted-code-to-one-player-while-the-id-join-lands-on-another", "E026-watchlistAudit-and-draftXI-and-draftWaivers-all-resolve-the-shifted-codes"; the mutation above now turns six checks red (195/201) while the two map checks stay green

### E-049 · v87 · twelve required engine functions had no direct assertion anywhere
CAUSE: `grep -c "E\.<name>\b" qa/unit_engine.cjs` returned 0 for `fxMult`, `xp1`, `xp5`, `teamStrength`, `tsXg`, `sellCandidates`, `chipWindows`, `chipRegret`, `wildcardTiming`, `draftWaivers`, `watchlistAudit` and `draftXI` — every one a CONTRACT §5 required name, two of them (`fxMult`, `chipRegret`) the exact signature traps CLAUDE.md H2 warns about. They were exercised only indirectly, through callers that would have gone on producing a plausible number if the formula underneath had changed.
CAUGHT: adversarial verification of the suite itself
RULE: every CONTRACT §5 required name carries at least one direct assertion that fails when its contract is broken — a formula reconciled independently, a rule with a control that goes the other way, or a named error instead of a score
TEST: unit_engine "XP-xp5-is-shrunkPps-times-P(start)-times-the-decayed-fixture-run-for-every-element", "XP-xp1-is-the-next-fixture-only-and-is-zero-on-a-blank-gameweek", "TS-teamStrength-shrinks-att-and-def-towards-1-with-K-6-on-the-snapshot-xG", "TS-tsXg-is-Lbar-times-att-times-def-times-the-home-or-away-factor", "SELL-candidates-name-the-dead-and-the-unavailable-and-nobody-else", "SELL-E010-a-returning-starter-is-listed-as-protected-never-as-a-forced-sell", "CHIPS-no-double-and-no-blank-is-reported-as-nothing-scheduled-not-as-a-recommendation", "CHIPS-a-real-double-and-a-real-blank-are-found-in-the-right-gameweeks", "CHIPS-chipRegret-prices-a-double-at-twice-the-single-week-and-says-hold", "CHIPS-chipRegret-names-an-unknown-chip-instead-of-scoring-it", plus the E-026 draft checks and the existing fxMult and timing checks

### E-050 · v87 · four checks whose assertion could not fail for the reason their name gave
CAUSE: "MC-simPlayer-may-be-negative-and-that-is-correct" asserted only `isFinite(min)` — true of a sampler clamped at zero. "TP-margin-is-measured-against-a-genuinely-different-plan-E008" asserted `margin >= 0`, which is true by construction. "XI-never-starts-a-sub-0.5-player-ahead-of-a-0.75-one" swept a fifteen in which no player starts below 0.5, so the loop body never ran. "TP-an-optional-sell-needs-a-five-week-gain-above-4" filtered a list of optional moves that was empty, because the fixture's plan is driven by a forced sell.
CAUGHT: adversarial verification of the suite itself
RULE: a check whose name makes a claim has to contain a fixture in which that claim can be false — the negative must be reachable, the identity must be recomputed independently, the rule must be put in conflict with the score, and the opportunity the rule declines must exist in the universe
TEST: the same four checks, rewritten; each was then mutated into failure and back — simPlayer clamped at 0, `res.margin = best.value`, pickXI's non-violating preference removed, `SELL_GAIN_MIN` dropped to 0 — and each turned red on its own (200/201) and green again on revert

### E-051 · v87 · the TDZ gate reported a clean pass on a file whose exported function throws
CAUSE: `qa/tdz_check.cjs` reported "TDZ CLEAN … evaluated with const/let semantics intact" for `function boot(){ const read = function(){ return CONF.k; }; const v = read(); const CONF = { k: 1 }; return v; }` although calling `boot()` throws a real ReferenceError. The dynamic pass evaluated the module top level and never called a function; the static scan skips references inside nested function bodies on purpose (the E-013 leniency). Neither covered the case, and the wording claimed more than either had done.
CAUGHT: adversarial verification of the gate itself, with a control file
RULE: the gate runs three passes and its output names all three — same-scope static, nested-body static (a function expression bound to a const/let that is called by name in the same scope before the declaration it reads), and a dynamic pass that calls every exported function once with no arguments. A parameter of the same name shadows the outer binding and is never a finding (E-013 leniency kept, now pinned). The checker carries a `--self-test` of six control files, three that must be found and three that must stay clean, and `qa/run.sh` runs it before the sources.
TEST: `node qa/tdz_check.cjs --self-test` (TDZ SELF-TEST 6/6, run as part of the tdz step in qa/run.sh); the control file above is now reported by both the nested-body scan and the dynamic pass, exit 1

### E-052 · v87 · two silent-pass paths in the shared browser harness
CAUSE: `open()` caught and discarded the `.mc-root` `waitForSelector` timeout, so a page that never mounted was handed to the suite as if it had opened and every later assertion measured an empty document. `done(suite)` exited 0 whenever `fail === 0`, including a total of 0 — a suite that threw before its first assert printed a green SUITE line.
CAUGHT: adversarial verification of the harness itself
RULE: `open()` throws, naming the timeout and what the page actually contained, unless the caller passes `allowNoMount:true` and reads `page.mcMounted` itself; `done()` treats a total of 0 as a failure and says so
TEST: reproduced directly — `H.done("suite_that_asserted_nothing")` now prints "FAIL … 0/0 is not a pass" and exits 1, and `H.open` on a page with no `.mc-root` throws "harness: the app never mounted — .mc-root did not appear within 1500ms (#root present, 0 children; body empty)"

### E-053 · v87 · the TDZ step scanned the previous build's assembled file
CAUSE: `qa/run.sh` ran `tdz_check` on `src/engine.js`, `src/ui.jsx` AND `app/FPL_Mission_Control.jsx` as step 1 — before `build.cjs` had run. The verdict on the assembled file was a verdict on the artefact from the last run, which is the one file every browser suite then loads.
CAUGHT: reading the gate's own order during the fix round
RULE: the sources are scanned before the build, the assembled app is scanned immediately after it; the gate is 12 steps, not 11
TEST: qa/run.sh step 1 "tdz_check (self-test + sources)" and step 4 "tdz_check (freshly built app)"

### E-054 · v87 · the written tournament leader and the walk-forward disagreed
CAUSE: CLAUDE.md Part M and `data/weekly.js` both record `leader: "bps_rate"` from v86. Recomputed on the 11 Sep snapshot the walk-forward puts `component_xp` first on Spearman — the model E6 lists as failed three times. Neither number may drive anything (the promotion gate is three transitions and there are two), but a written leader that is quoted as current is a claim the data does not support.
CAUGHT: reading the live tournament print-out against Part M during the fix round
RULE: the written plan's tournament block is a note about what was true when it was written, never an input; the app reports the leader it computed from the snapshot, with the transition count and the promotion gate beside it, and nothing is promoted below three transitions
TEST: unit_engine "LIVE-the-tournament-leader-is-computed-from-the-snapshot-not-read-from-the-written-plan", "LIVE-tournament-has-eight-models-and-is-not-promotable-yet", "TOURNAMENT-promotion-needs-three-transitions"

### E-055 · v87 · quantile returned the string "[object Object]NaN" (recurrence of E-031)
CAUSE: `quantile(sorted, q)` coerced its `q` argument but read the two interpolation endpoints straight off the array — `sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)`. Given a list of anything but numbers the `+` is string concatenation, so the helper that produces `mcSquad`'s q10/q50/q90 returned a STRING. Those three numbers are rendered, which is the same class of defect as E-031 ("no string the app can render is ever built by concatenating an unchecked value") in a helper E-030 had already guarded at the top but not in the body.
CAUGHT: qa/mc_full.cjs property group P07, 3000-iteration gate run on 11 Sep 2026 — "quantile — 40-element array|function → return = \"[object Object]NaN\""
RULE: a guard clause covers the VALUES a function reads, not only the arguments it is handed: every element quantile interpolates goes through `num(…, 0)`; the arithmetic for real numbers (including the numeric strings the API sends) is unchanged
TEST: unit_engine "MC-quantile-always-returns-a-number-never-a-concatenated-string-E055"; mc_full P07

### E-056 · v87 · the countdown printed half a sentence once the deadline passed
CAUSE: `hoursText()` in `src/ui.jsx` returned the bare word "closed" and every call site appended its own suffix, so after a deadline the header read "closed to deadline", the landing read "closed left, nobody flagged." and the draft waivers row did the same. A snapshot age could render the same way.
CAUGHT: the UI verifier, rendering at a mocked `2026-09-12T13:00:00Z`
RULE: a helper returns a magnitude; the complete phrase belongs to the call site, and no rendered sentence is built by appending a suffix to a word that might already be the whole answer
TEST: smoke "no-half-sentence-copy-once-the-deadline-has-passed", "the-header-says-the-deadline-is-closed-in-a-whole-phrase", "the-landing-deadline-panel-reads-as-a-sentence-after-the-deadline"

### E-057 · v87 · eight elements carried data-tab and one of them was not a tab
CAUSE: the root element carried `data-tab` alongside the seven tab buttons, so "command" appeared twice and any selector counting tabs counted eight.
CAUGHT: the test agent, measuring the rendered page end to end through the harness
RULE: `data-tab` marks a tab button and nothing else; the root carries `data-view`
TEST: smoke "exactly-seven-elements-carry-data-tab"

### E-058 · v87 · the shipped page carried colour outside the token block
CAUSE: `build.cjs` wrote a shell `<style>` with `background:#0b0e13;color:#e9eef6` — the values of `--bg` and `--text` duplicated outside the token definitions, free to drift from them.
CAUGHT: the UI verifier, counting hex literals per style block in the rendered page
RULE: every colour in the shipped page resolves through a token; the shell block carries layout only
TEST: verify "dist-shell-style-block-has-no-hex", smoke "exactly-one-style-block-in-the-page-carries-hex-colour"

### E-059 · v87 · the assembler could drop an import without saying so
CAUSE: `splitImports()` in `build.cjs` stopped collecting at the first non-import statement and silently dropped any import below it; the inner import check inside its blank/comment branch was unreachable dead code.
CAUGHT: the UI verifier, reading the assembler against its own contract
RULE: the assembler throws with the line number when an import survives below the first statement, and a check proves every source import reaches the assembled file
TEST: verify "every-ui-import-survives-the-assembler"

### E-060 · v87 · the lock control moved a heading and nothing else
CAUSE: locking the convergent premiums rewrote only the headline inside "Three fifteens, priced". The landing card and the Wildcard fifteen panel kept the rule-pure solve, so the control appeared to do nothing where the manager actually reads the decision. `wildcardOptions().locked` also returns `xi` as a plain array of ids with `captain`/`vice` beside it, not the solver's `{ids, capId, viceId}`, so the first wiring produced a wildcard recommendation with no captain at all.
CAUGHT: the orchestrator, driving the real page in both lock states after the fix round
RULE: a control that changes the answer changes it everywhere the answer is shown; when two engine functions return the same thing in different shapes, the caller normalises once at the boundary and never reads a shape it has not checked
TEST: smoke "locking-the-premiums-changes-the-landing-fifteen-and-keeps-a-captain"

### E-061 · v87 · a list of names built by joining unchecked values
CAUSE: `andList()` in `src/ui.jsx` joined whatever it was handed, so an array of objects rendered "[object Object], 1, 2 …" into a sentence on the landing card. Recurrence of E-031 in a helper written after that rule was set.
CAUGHT: mc_full property group P07 on the first run after the helper was added
RULE: a string helper that feeds the screen filters its input to renderable scalars before it joins anything — the rule from E-031 applies to every new helper, not only the ones that existed when it was written
TEST: mc_full P07 (no returned string contains undefined / NaN / [object Object])

### E-062 · v88 · "WebKit is not installed" — a limitation that was never measured
CAUSE: the repo addendum in `fpl/CLAUDE.md` and the v87 sandbox notes stated WebKit was unavailable, so every browser suite was written for Chromium only and `RETEST_v87.md` §6 carried "Never opened in Safari" as an honest limitation and −3 under Test coverage. The statement was wrong: `require("playwright").webkit.launch()` returns 26.6 in this sandbox once `npx playwright install-deps webkit` has been run. What actually fails is `npx playwright install webkit` (download validation), and that single failure had been generalised into "WebKit is not installed" without launching the browser to check.
CAUGHT: v88, by launching `playwright.webkit` directly instead of trusting the note
RULE: an environment claim in the memory files is a measurement, not a recollection — state the command that produced it and its output, and when one command fails do not widen its failure into a capability claim. A limitation that is cheap to test is tested before it is written down.
TEST: `qa/webkit.js` check "webkit-launched-and-reports-its-version" prints the engine version; the suite is a gate step in `qa/run.sh` and in `.github/workflows/gate.yml`, so the claim cannot silently go stale again

### E-063 · v88 · the draft league's ownership was keyed on the wrong id space
CAUSE: `element_status[].owner` was read as a league-entry id, which is what `standings` and `matches` speak and what the brief for this round said it was. It is not: it is the team's ENTRY id. In the two public leagues recorded as fixtures, three of fourteen owners in league 1 and seven of nine in league 100 are values that appear nowhere in `league_entries[].id`. Keyed that way the rosters of exactly those teams came back empty, so `h2hProjection` could not build the opponent's eleven and three of fourteen teams silently lost their head-to-head projection — the failure looked like a missing fixture rather than a wrong join.
CAUGHT: v88, by the first end-to-end run across all fourteen teams of league 1; three of them reported "no opponent projection" while their fixtures were plainly in `matches`
RULE: two id spaces that overlap for most rows must be separated by evidence, not by the field name. Before keying on an id, check that every value of the field is a member of the set it is supposed to index — and pick a fixture where the two sets differ, because one where they coincide proves nothing. The translation happens once, at the shaping boundary (`data/draft_league.cjs`), so nothing downstream has to know.
TEST: unit_engine "E063-element-status-owner-is-an-entry-id-and-is-translated" (fails the fixture itself if the recorded league stops containing an owner that is not a league-entry id, so the check cannot go quiet); smoke_wk "draft-league-endpoints-are-public-and-shaped-as-documented" asserts the same against the live API; mc_all I119 proves the rosters partition the owned codes

### E-064 · v88 · a dated observation asserted as an invariant
CAUSE: three checks asserted "59 of 655 draft ids differ from the classic id" as a constant. On the evening of 11 September 2026 the game added a player, both tables became 656 long, and `smoke_wk` went red on a snapshot that was entirely correct. The number was a measurement of a moment written down as a law.
CAUGHT: v88, on the first gate run after refreshing `data/live.json` (the refresh was itself forced by a real red: three overnight price changes against the 14:05Z snapshot)
RULE: a count taken from a live source is reconciled against that source, never frozen. The invariant is the property — every draft element joins to a classic element by code — and the count is reported beside it. Where a suite can reach the source it compares the two and says which it used.
TEST: smoke_wk "draft-ids-differ-from-classic-and-the-count-reconciles-live" (snapshot against a fresh pull, and it says so when the API is unreachable); unit_engine "E026-live-every-draft-element-joins-by-code-and-the-id-shift-is-real"; validate_live prints the shift instead of pinning it

### E-065 · v88 · a variance tilt kept for a side that had not changed
CAUSE: the C5 head-to-head rule builds a second eleven tilted towards ceiling or floor and keeps it only when it beats the first on the quantile that matters. It was keeping tilts that changed nothing real: `entryPoints` walks the starters in the order it is handed when it fills in for a player who did not appear, so a reshuffle of the same eleven moved the simulated distribution. A draft eleven is a set; only the bench is ordered.
CAUGHT: v88, by unit_engine "DRAFT-C5-variance-rule-leans-up-when-behind-and-down-when-ahead" on the refreshed snapshot — "AC FC is marked tilted but neither the eleven nor the bench changed"
RULE: a Monte Carlo comparison between two selections must depend only on what a selection actually is. `mcDraftXI` and `mcH2H` sort the eleven into a canonical order before simulating and leave the bench order alone, because the bench order is a real decision and the starting order is not.
TEST: unit_engine "DRAFT-C5-variance-rule-leans-up-when-behind-and-down-when-ahead" (a tilt marked kept must have changed the eleven or the bench, and `tiltChangedXI` must agree); mc_all I122

### E-066 · v88 · a check that could not fail
CAUSE: `draftPool` listed the snapshot's `freeAgents` array and carried a second guard that re-checked each code against the ownership map. The guard could never fire, because the array it filtered was built from that same map — mutating the guard away left the suite green at 217/217. The guard read like protection and was decoration.
CAUGHT: v88, by mutation-testing the new checks one by one: every other mutation turned a check red, this one turned nothing red
RULE: every new check is mutation-proven before it is counted — break the behaviour it claims to protect and watch exactly that check go red. A guard nothing can exercise is removed, and the thing it pretended to protect is made structural instead: the pool is now DERIVED from ownership, so a wrong `freeAgents` list cannot put an owned player in front of the manager at all.
TEST: unit_engine "DRAFT-a-wrong-free-agent-list-cannot-put-an-owned-player-in-the-pool" (a rostered code is pushed into `freeAgents` and must not surface), plus "DRAFT-pool-is-free-agents-only-and-excludes-every-rostered-code" and mc_all I118, both of which go red when the derivation stops filtering owners

### E-067 · v88 · a hold week reported three transfers it was not making
CAUSE: `transferProtocol` wrote `k`, `hits`, `value` and `bankAfter` from the best plan it had found **before** deciding whether to ship it. On a hold — plans exist, the margin is under 0.8 and nothing is forced — `moves` stayed empty while `k` kept the best plan's swap count, so the landing card read "No hit: 3 of your 3 free transfers. Bank afterwards £1.5m" under a recommendation to make no transfer at all, and `hits` could be non-zero with nothing bought.
CAUGHT: v88, by mc_all I55 ("the number of moves matches k") on a randomly generated universe — "0 moves for k 3". The invariant had existed since v58 and had never fired: the universes that reach a hold **with** plans on the table only appeared once the F4/F5/F8 invariants shifted the shared random stream.
RULE: every field that describes the shipped plan is written on the ship path and nowhere else. A hold ships nothing: `k` 0, `hits` 0, `value` 0, the bank untouched. What was considered stays in `alternatives`, which carries its own `k`, `hits` and `value`, and `margin` still reports the comparison.
TEST: unit_engine "E067-a-hold-reports-no-transfers-no-hit-and-an-untouched-bank" (a fixture with two numerically identical replacement midfielders, so two genuinely different plans tie, the margin is 0 and the protocol holds with plans on the table) and "E067-every-transfer-plan-reports-as-many-moves-as-its-k" across five contexts; mc_all I54, I55, I56. Mutation-proven: restoring the pre-ship assignment turns both checks red with "k is 1 on a hold; value is 7.11 on a hold; bankAfter 39 against a bank of 40".

### E-068 · v88 · a Free Hit silently worth nothing in a deep blank
CAUSE: the first `bestElevenForEvent` capped its candidate pool at three players per club before handing it to `pickXI`, reasoning that a Free Hit squad obeys the same club cap. With four clubs playing that leaves twelve candidates, which need not contain one goalkeeper, three defenders, two midfielders and a forward — `pickXI` then returns `ok:false` and the chip is priced at zero. A Free Hit reported as worth nothing in the deepest blank of the season is exactly the wrong answer in exactly the week the chip exists for, and it would have been a zero with no error attached to it.
CAUGHT: v88, while writing the unit fixture for it: the synthetic blank leaves four of six clubs playing and the check "F8-free-hit-is-the-best-available-eleven-minus-your-own" went red on `free.ok === false` before the value was ever compared.
RULE: a constraint that can make the answer unrepresentable is not applied silently. The pool is the highest-scoring players whose club plays, with no club cap and no budget, and every place the number appears — the engine's `note`, `chipValue`'s `detail`, the Chips panel and its reveal — says it is an upper bound on both counts.
TEST: unit_engine "F8-free-hit-is-the-best-available-eleven-minus-your-own-and-is-labelled-an-upper-bound" (asserts `legalXI` on the returned eleven, that nobody in it is blank, and that both words "budget" and "three-per-club" appear in the note); smoke "F8-the-chip-panel-states-both-set-expiries-and-the-Free-Hit-upper-bound"

### E-069 · v88 · a walk-forward that scores a past gameweek with today's injury flags
CAUSE: `pStart` folds the current `status` and `chance_of_playing_next_round` into its answer, and the snapshot carries exactly one of each per player — the value as at the moment of the pull, with no per-gameweek history. Scoring GW2 from GW1 therefore applies a flag that was set after GW3 was played. Left unsaid, the incumbent's Brier would look better or worse than it really was for a reason that has nothing to do with the model.
CAUGHT: v88, while building F4's walk-forward: there was no honest way to fit a flag coefficient from a field with no history.
RULE: the flag is applied, never fitted, and both models carry it identically so the comparison is like for like. Every fold also reports the pair with the flag peeled back out (`noFlag`), so its contribution is visible rather than assumed, and `minutesTerms` declares `flag` and `european_load` as terms that exist and were not fitted, each with the reason — the fixture list this app pulls is the Premier League list and carries no midweek European load at all.
TEST: unit_engine "F4-minutesModel-declares-the-flag-and-the-European-load-as-terms-it-did-not-fit" and "F4-minutesModel-drives-nothing-and-says-the-Laplace-rate-is-the-driver" (the 75% doubt must multiply the fitted probability by exactly 0.75); smoke "F4-the-lab-panel-says-the-flag-and-the-European-load-were-not-fitted"; the live block prints the no-flag pair beside every fold

### E-070 · v88 · the shipped markup carries `class=""` on the captain and vice rows
CAUSE: `MoveList` computes `const tone = o.action === "sell" ? "out" : (o.action === "buy" ? "go" : "")` and passes it straight to `<span className={tone}>`. For the two actions that are neither a sell nor a buy — captain and vice — that is the empty string, and React writes the attribute out as `class=""`. Every other tone in the app is built as `"base" + (tone ? " " + tone : "")`, which can never be empty; this one has no base class at all, so the element ships with an attribute that says nothing and a styling hook that is not there.
CAUGHT: v88, by the first run of `qa/components.cjs`, which renders each component on its own through `react-dom/server` and scans the markup. Reproducing input, no mocks: `buildCtx(LIVE, sanitiseState(state/kwezi.json), "2026-09-12T06:00:00Z")` → `transferProtocol(null, ctx)` (order: sell,sell,sell,buy,buy,buy,captain,vice) → `renderToStaticMarkup(<MoveList ctx tp/>)` contains exactly two occurrences, `<span class="">Captain</span>` and `<span class="">Vice</span>`. `TabPlan` inherits both. No browser suite could see it: `smoke.cjs` scans rendered markup for hex literals and token counts, never for empty attributes.
RULE: a className built by a ternary must never be able to evaluate to the empty string. Either give it a base class or pass `undefined`, which React omits. Fix: `className={tone || undefined}` in `src/ui.jsx`.
STATUS: **fixed**, same round, by the session that owns `src/ui.jsx`: `className={tone || undefined}`. The `KNOWN_EMPTY_CLASS` pin has been deleted from `qa/components.cjs`, so any empty class attribute anywhere is now a plain FAIL with nothing allow-listed.
TEST: `qa/components.cjs` "A-no-component-ships-an-empty-class-attribute-E070", which counts every empty class attribute across every pass-A render and fails on one. Mutation-proven twice: restoring `className={tone}` takes the suite from 133/133 to 123/133 and names "6 empty class attribute(s)". The first replacement for the pin was itself dead — it asserted a counter nothing incremented any more, and passed with the defect reintroduced — so the accumulator was wired to the real offender count and the mutation re-run. A check that has not been seen to fail has not been written.

### E-071 · v88 · twenty-one React components were fuzzed on their inputs and never on their output
CAUSE: `mc_full` group P03 asserts the components *reject* junk props with a TypeError. That is a statement about what they refuse, not about what they draw, and it was the only component-level assertion in the suite. The browser suites measure the assembled page — word counts, type floors, touch floors, tokens — so a component that rendered `undefined`, `NaN`, `[object Object]` or an empty attribute inside an open panel could ship with every suite green. E-070 is the proof: it was in the shipped file through the whole of v87 and no suite could see it.
CAUGHT: v88, by the Part I "test coverage" deduction ("the 21 React components are fuzzed under a props contract, not on their output"), and then immediately by the suite written to close it.
RULE: a component's contract is its markup. Every component renders on its own, from the real snapshot, and the markup is asserted: non-empty, free of `undefined` / `NaN` / `[object Object]` / an empty `class`, free of hex colour outside the one `<style>` block, and carrying every `data-testid` it owns. The ownership map is scanned out of the shipped file rather than typed, so a testid added to the app cannot drift away from the suite; the four testids only a user event can produce are named with the browser suite that clicks each one, so nothing falls between the two.
TEST: `qa/components.cjs`, 132 checks, a gate step in `qa/run.sh`. **`.github/workflows/gate.yml` lists its suites one by one and does not yet name `components.cjs` (nor `data/validate_live.cjs`); that file is outside `fpl/` and was not edited this round, so CI is one suite behind the local gate until someone adds the line.** Each new check was mutation-proven: emptying the pin turns the empty-class checks red, dropping the league-loaded TabDraft variant turns the testid check red, removing `importErr` from TabLab's declared TEXT slots turns the leak check red, and a deliberately broken ctx turns six B checks red.

### E-072 · v88 · the fuzz suite could not fail on an unbounded loop, only hang on one
CAUSE: `mc_full` ran in one thread, so it could not time out a synchronous call from inside itself. Property group P04 ("every call terminates inside two seconds") is measured after the call returns, which is no use when the call never returns. E-035 — `binomial(1e308, p)` looping without bound — was therefore found by a human noticing that the suite had not finished, not by the suite. A CI runner would have reported a timeout with no name attached to it.
CAUGHT: v88, from the suite's own documented limit, written into its header by whoever hit it.
RULE: the thing that measures a run cannot be inside the run. The fuzz loop now executes in a worker thread and writes the function name and the junk kinds into a `SharedArrayBuffer` before every trial; the parent thread watches the heartbeat and turns a trial that has not returned inside `MC_WATCHDOG_MS` (10000) into `FAIL mc_full-watchdog — «<function> [<kinds>]»`, terminates the worker and exits 1. Iteration counts, seeds and per-trial timings are unchanged.
TEST: `mc_full-watchdog-self-test-names-an-unbounded-loop` runs a worker that really does spin for ever and requires the watchdog to name it (1.5 s budget; it named it in 1.8 s), and its result is carried into the suite's own assertion counts so the mechanism cannot be silently disabled; `mc_full-the-fuzz-loop-runs-under-that-watchdog` fails if the suite is run on the main thread. Mutation-proven against the real loop: a `while(true)` injected at trial 120 produced `FAIL mc_full-watchdog — «fixtureDraws [valid|valid]» did not return within 3000 ms (trial 121)` and exit 1.

### E-073 · v88 · a million iterations against twenty-nine worlds
CAUSE: `mc_all` rebuilt its universe pool every `max(2000, ITERS/24)` iterations, so the 1,000,000-iteration release run generated 29 universes in total and every invariant saw only those. For the cheap invariants that is ample. For the expensive ones it was the binding constraint and the iteration count was buying nothing: an invariant that solves a wildcard runs a few hundred times in the whole suite, and running it three hundred times against twenty-nine worlds is thirty times less evidence than the headline "1,000,000 iterations" suggests. The suite reported iterations and never reported worlds, so the gap was invisible.
CAUGHT: v88, by reading what the fuzz suites themselves reported after the v87 release run.
RULE: report the dimension that is actually binding. Every invariant now prints the number of distinct universes it ran against, and the suite fails if an expensive one (dispatch weight ≤ 5, 22 of them) saw fewer than 25 or any other saw fewer than 5. Those expensive invariants draw from their own three-slot bank, one slot of which is replaced with a brand-new universe every 24 deep draws — about 700 extra universes and 15 s at the release count. Measured at 200,000 iterations on one machine: 29 universes generated and 20–27 seen per expensive invariant before, 243 generated and 38–154 seen after, 71.3 s → 75.6 s.
TEST: `qa/mc_all.cjs` prints "N runs over M universes" per invariant and adds the two floors to `failCount`; `MC_DEEP_W=0` restores the old behaviour so the before and after are measurable rather than arguable.

### E-074 · v88 · `minutesFeatureVector` throws on a null history row
CAUSE: `src/engine.js` line 3013 reads `num(last3[last3.length - 1].min, 0)` — it dereferences the last of the three history rows directly. Every other row access in the same function uses the `r && r.min` guard (lines 3011, 3018, 3021); this one does not, so any `null` or `undefined` row among the last three throws a TypeError out of a function the engine's header declares total. It is reachable from real data: `sanitiseState` does not guarantee dense history rows and `arr()` keeps holes.
CAUGHT: v88, by `mc_full` at the **25000 release count**, first run of `bash qa/run.sh --release`. `P01 nothing throws (total functions) · 25000 checks, 1 failed · minutesFeatureVector — array of null|Infinity|valid`. The 3000 dev count had passed the same code clean twelve minutes earlier — which is the whole argument for the release mode being a named gate rather than an environment variable somebody remembers. Minimal repro, no mocks: `minutesFeatureVector([null], 4, {})` and `minutesFeatureVector([{gw:1,games:1,min:90,starts:1}, null], 4, {})`, both `TypeError: Cannot read properties of null (reading 'min')`.
RULE: a total function guards every element of every array it is handed, not just the ones the happy path reaches. Fixed one level up rather than one call site at a time: the history is filtered to objects once, at the top of the function (`var h = arr(hist).filter(isObj);`), so a null row is treated as no row at all — which is what it is — and every reader below can assume an object. A null row is not a gameweek of zero minutes.
STATUS: **fixed**, same round, by the agent that owns `src/engine.js`, from the repro handed over above. Both repro calls now return the five bounded terms; nine junk histories (null-only, null-last, mixed, string, empty, non-array) were checked by hand before the suite was touched.
TEST: `qa/mc_full.cjs` group P01 at the release count, which is what found it; and unit_engine "F4-minutesFeatureVector-is-bounded-on-any-history-and-starts-with-the-intercept", whose case list now carries six null-row and junk-row histories among its twelve, so the defect is caught deterministically at every count rather than only when the fuzzer happens to draw that junk kind. The real lesson is the count: this is the third defect the release count found that the dev count could not (E-035, E-036), and a tag is cut only after `bash qa/run.sh --release`.

### E-075 · v89 · a new invariant went red on the comment that explains it (recurrence of E-013)
CAUSE: the first version of `qa/verify.sh` I20, the service-worker invariant, asserted that `dist/sw.js` never names `api.anthropic.com` — the D4 refresh path must never be served from a cache. It tested the whole file, comments included, and the generated worker opens with a header comment that says in plain words why that origin is never cached. The comment was correct and the check was wrong: `SUITE verify 30/31 — red: pwa-service-worker-precaches-this-build-only`, on a worker that behaves exactly as intended. This is E-013 again in a different file: a scan that cannot tell a comment from a statement.
CAUGHT: v89, on the first run of the new invariant, before anything shipped.
RULE: a check on what code DOES reads the code with the comments stripped. I20 now builds `code` by removing block and line comments from `sw.js` and runs all three behavioural greps (non-GET skipped, cross-origin skipped, the refresh origin not named) against that, and prints how many code lines it scanned so the stripping is visible rather than assumed. The wider rule from E-013 stands and now has a second test behind it: never assert on source text without deciding first whether comments are part of what you are asserting.
TEST: `qa/verify.sh` I20 "pwa-service-worker-precaches-this-build-only", which prints "sw.js parses (51 code lines after comments are stripped)". Mutation-proof of the stripping itself: putting `api.anthropic.com` back into the worker's header comment leaves the check green, and putting it into a statement turns it red.

> Numbering note (v89): two sessions appended to this file in the same round. When the entries
> below were drafted, `qa/verify.sh` I20 already carried a comment citing **E-075** and that entry
> had not yet been written, so these were numbered from E-076 rather than claim a number another
> agent was holding. E-075 landed while they were being written, which is the outcome the choice
> was made for: the numbering held and nothing was overwritten. Append-only means the number you
> take is the number nobody else can be taking.

### E-076 · v89 · the app shipped a manifest naming three icons the repository did not carry
CAUSE: `build.cjs` generates four PWA icons into `dist/`, and the repository root `.gitignore`
carries `*.png` on line 4 for the sibling fitness project's screenshots. That rule swallowed
`icon-192.png`, `icon-512.png` and `icon-maskable-512.png`, so the commit that added the PWA
carried `dist/manifest.webmanifest` naming all four icons, `dist/sw.js` precaching all four, and
`dist/icon.svg` — and none of the three PNGs. A host serving the committed `dist/` would have
answered 404 three times: `apple-touch-icon` gone, so an iPhone "Add to Home Screen" falls back to
a screenshot of the page, which is the exact device this feature was built for; two of the four
manifest icons gone; and the service worker skipping them at install through the `catch` that is
there so one missing file cannot abort the precache — silently, by design, for the wrong reason.
CAUGHT: v89, by `git ls-files fpl/dist` printing four paths where seven files exist on disk, and
then `git check-ignore -v` naming `.gitignore:4:*.png`. No suite could see it: every PWA check ran
against the working tree, where `node build.cjs` had just written the files.
RULE: a generated file the app names is a file the repository must carry, and "it exists on disk
after a build" is not that. `fpl/.gitignore` re-includes `dist/*.png` (`!dist/*.png`, which is
scoped so `qa/shots/*.png` stays ignored), and verify.sh asserts the property rather than the
patch: for every file the manifest names, `git check-ignore -q` must say it is not excluded. The
assertion is "not excluded", not "already tracked" — a file generated a second ago is legitimately
uncommitted, while a file an ignore rule has quietly removed from the repository is wrong at any
moment — and uncommitted files are named in the detail so they are visible rather than silent.
TEST: `qa/verify.sh` I22 "pwa-no-shipped-file-is-gitignored", which reads the icon list out of the
shipped manifest rather than a typed list, so a fifth icon is covered the day it is added.
Mutation-proven: with `fpl/.gitignore` moved aside the suite goes 33/33 → 32/33 with
"excluded from the repository: dist/icon-192.png(.gitignore:4:*.png) dist/icon-512.png(…)
dist/icon-maskable-512.png(…)", and restoring it returns 33/33.

### E-077 · v89 · a deadline that had just passed made the scheduled refresh decline for the wrong reason
CAUSE: `.github/workflows/refresh.yml` reads the hours to the next deadline in node, hands the
number back to bash, and the first version let bash hand it to a second `node -e` for the
"is it inside 36 hours" comparison. The FPL API can still report a gameweek whose deadline has
just passed as `is_next`, so that argument can be `-0.2`, and node reads a leading dash as a
command-line option: `node: bad option: -0.2`. The comparison then produced an empty string, the
`= "true"` test failed, and the run declined with the message "outside the 36-hour window" for a
deadline twelve minutes in the past — a wrong answer wearing a plausible explanation, in the one
window the second daily run exists for.
CAUGHT: v89, before the workflow ran anywhere, by testing the gate at seven deadline positions
(+334.8 h, +36.0, +35.9, +20, +0.5, −0.2, −4.0 and no `is_next` at all). The two negative cases
printed `node: bad option`; the five others were correct, which is why reading the code was not
going to find it.
RULE: a number crosses the shell boundary once, or not at all. The window decision now lives in
`gate.cjs` beside the arithmetic that produces the number, which emits `inside_window=1|0` and the
window itself as text; bash reads the flag and never re-derives it. The window is stated as 36
hours ahead to 3 hours behind, and the trailing edge is deliberate: it keeps the run going through
the minutes after a deadline locks.
TEST: the gate helper was run against the live API (GW6, deadline 2026-10-10T10:00:00Z, 334.8 h,
`inside_window=0`) and against four synthetic bootstraps — deadline 12 minutes past → `hours=-0.2
inside_window=1`; 4 hours past → `-4.0`, `0`; 20 hours ahead → `1`; no `is_next` → empty hours,
`0`. The workflow is validated with `python3 -c "import yaml; yaml.safe_load(...)"` and both
embedded helpers are extracted and `node --check`ed.

### E-078 · v89 · two agents edited build.cjs and it declared serviceWorker twice
CAUSE: two sessions were given the PWA half of v89 at the same time. One had already written the
manifest, worker and icon generator into `build.cjs`; the other had read `build.cjs` before that
landed, built its edit as an atomic batch against the bytes it had read, and applied it. Every
`assert count == 1` in the batch passed, because the anchors it matched were still there — the
other agent's code had been added around them, not over them. The result compiled, `node --check`
passed, and the file declared `function serviceWorker` twice, at lines 372 and 709. Function
declarations hoist, the later one wins, so every call resolved to the version that took one
argument and the `shell` array the call site passed was dropped on the floor.
CAUGHT: v89, by review, from the duplicate `const zlib = require("zlib")` that the same batch
produced one line below an identical declaration — that one is a `SyntaxError` and stopped
`node --check` immediately, which is the only reason the silent duplicate beside it was looked for.
A duplicate `function` declaration is legal JavaScript and no gate in this project can see it.
RULE: recon is not a step you do once. An atomic batch is only atomic against a file nobody else
is writing, so the last thing before applying one is re-reading the target — and `assert
count == 1` on an anchor proves the anchor is unique, never that the file is the one you read.
When a collision is found the other agent's work is restored first and the merge is deliberate;
the resolution here was to keep their implementation whole and drop the duplicate wholesale.
`grep -o '^function [A-Za-z0-9_]*' build.cjs | sort | uniq -c | awk '$1>1'` prints nothing on a
clean file and is the check that would have caught it in one line.
TEST: no suite assertion — this one is a working-practice rule, and pretending otherwise would be
worse than saying so. What is verified is the end state: `build.cjs` declares each of its 24
top-level functions exactly once, and `verify.sh` I20 recomputes the worker's cache name from the
shipped page, manifest and icons, so a worker built by the wrong code path cannot match it.

### E-079 · v89 · a red check that could not say what was wrong
CAUSE: `verify.sh` I20 and I21 both read the worker's `SHELL` array with `JSON.parse` on a regex
capture. When that literal is malformed the exception escapes the `node -e`, bash captures a stack
trace and keeps its first line, and the suite prints `FAIL pwa-service-worker-precaches-this-
build-only — <anonymous_script>:1`. The check was right to go red and told the reader nothing.
It matters more than it looks: `.github/workflows/refresh.yml` copies these `FAIL` lines straight
into a GitHub issue, and an unreadable weekly failure is how a scheduled job gets muted.
CAUGHT: v89, by an invalid first attempt at mutation-proving I21 — the mutation removed an array
element and left a trailing comma, so both checks failed on the parse instead of the logic. The
bad mutation was the useful one.
RULE: a check reports what it found, not that it fell over. Both parses are wrapped and print the
JSON error and the first 160 characters of the offending literal. A mutation that turns a check red
for a different reason than the one being proven has not proven it; re-mutate.
TEST: the trailing-comma mutation now yields "the SHELL literal in sw.js is not valid JSON
(Unexpected token ']' …): [\"./\",\"./index.html\",…,]" on both checks, and the clean mutation —
one element removed, list still valid JSON — turns I21 red alone (33/33 → 32/33, "named by the
manifest and NOT precached by the worker: icon-maskable-512.png") while I20 stays green, which is
the proof that I21 covers a gap I20 could not see.

### E-080 · v89 · the refresh job sourced API-derived text as shell (recurrence of E-077's class)
CAUSE: `gate.cjs` prints `key=value` lines and the workflow read them back with `. "$LOGS/gate.env"`.
Two things are wrong with that and the second is the serious one. First, one of the values is a
sentence — `window=36h ahead to 3h behind` — and sourcing it runs `ahead`, `to`, `3h` and `behind`
as commands, leaving `window` set to `36h` and four "command not found" lines in the log of a job
whose whole job is to be readable. Second, every value in that file was derived from a public HTTP
response. `deadline` is a string the FPL API chose. Sourcing API-derived text is a shell-injection
path, and it does not need a hostile API to go wrong — it needs one unexpected character.
CAUGHT: v89, by reading the shipped text after fixing E-077, looking for other values crossing the
same boundary. It had not run anywhere yet.
RULE: read, never source. A `key=value` file produced for a shell is parsed with
`sed -n "s/^key=//p"` into a variable, which evaluates nothing, tolerates spaces, and cannot run a
command whatever the API returns. Nothing that came off the network is ever `.`-sourced, `eval`-ed
or interpolated into a position where the shell would evaluate it.
TEST: the gate step's shipped text is extracted from the YAML with only the `curl` line swapped for
a fixture, and executed for six scenarios against real and synthetic bootstraps — morning far from
a deadline (`proceed=1`), afternoon far (`proceed=0`, "334.7h away, outside the 36h ahead to 3h
behind window", which is the sentence-valued variable surviving the read), afternoon 19.9h ahead
(`1`), afternoon 0.3h past (`1`), afternoon 4.1h past (`0`), and no `is_next` at all (`0`, "the
afternoon run needs a next deadline and the API reports none").

### E-081 · v89 · a green run would have failed on the red it inherited
CAUSE: the refresh job runs `validate_live` twice — once on the committed snapshot before fetching,
to tell "this fetch broke something" apart from "this assertion is frozen to a past gameweek", and
once afterwards as a gate. Both logs went into `$LOGS`, and a later step sweeps `$LOGS` for `^FAIL `
and fails the job on a hit. So the baseline measurement, whose entire purpose is to record failures
that are *not* this run's fault, would have failed the run for them — and it would have done it on
every single run, because today the committed snapshot carries eleven of them. A diagnostic that
fails the thing it is diagnosing is worse than no diagnostic.
CAUGHT: v89, before the workflow ran anywhere, while working out what it would do against the real
tree: `data/validate_live.cjs` is 76/87 on the 26 Sep snapshot with all eleven failures frozen to
12 September, so the sweep would have hit eleven `FAIL` lines on a job whose own suites were green.
RULE: measurements and results do not share a directory. `$LOGS` holds only what this run produced
and is what the sweep and the failure issue read; `$HELPERS` holds inputs and evidence about the
previous state. The rule generalises past this workflow: any "no FAIL anywhere" sweep has to be
told exactly what "anywhere" means, or it will eventually be handed a log of expected failures.
TEST: the step's shipped text is extracted and run against the real 76/87 snapshot twice. With the
true baseline it reports "0 check(s) NEWLY broken by this fetch, 11 already failing on the committed
snapshot", prints every one as a `before:`/`after:` pair, exits 1 and commits nothing. With one
check removed from the baseline it reports "1 newly broken, 10 pre-existing", lists
`FAIL next_event 4 — 6` under "the snapshot this job just wrote is the suspect", and annotates the
run with both counts.

### E-082 · v89 · a protocol check allowed two of the three reasons the rules give for a sell
CAUSE: `qa/smoke_wk.cjs` asserted that every sell `transferProtocol` proposes either has no starts
in three or gains more than the hit plus a margin — C1 rule 1 — and ignored `m.forced`. C2 step 1
is explicit that a sell is also justified when the player is unavailable ("status != 'a'"), and a
75% doubt is a status that is not "a". The check encoded two of the three justifications, so it was
bound to go red the first week the engine did something it was entitled to do.
CAUGHT: v89, the first week the protocol forced out a player who was starting — Brobbey, status d,
three starts of three, a gain of only 2.44. The recommendation was right and the check could not
express it.
RULE: a check on a rule reproduces every branch of that rule, or it is a check on a different rule.
Selling a starter on a doubt is the aggressive end of the protocol, so the third justification is
allowed only when the reason is on screen with the player's name against it.
TEST: `qa/smoke_wk.cjs` step 3 accepts a forced sell only when the landing copy names the player
and the reason, and still requires the margin on an unforced one.

### E-083 · v89 · a check named "on the fallback path" read the wildcard captain
CAUSE: `qa/smoke_wk.cjs` step 14 asserts the captain is in the eleven on the fallback path, where
no chip is played, and read `WEEKLY.classic.captain` — the captain of the WILDCARD fifteen. It
passed through v87 and v88 only because the same player captained both paths.
CAUGHT: v89, the moment the two paths differed: the wildcard fifteen captains Groß, who is not in
the fallback fifteen at all, so a correct plan turned the check red.
RULE: a check reads the field belonging to the path it is named for. Where one plan carries two
paths, each path's captain and vice are asserted separately.
TEST: step 14 reads `fallback.captain` and `fallback.vice` and asserts both are in the fallback
eleven and differ; the wildcard captain is asserted in its own check above it.

### E-084 · v89 · eleven snapshot assertions frozen to a past gameweek (a recurrence of E-064)
CAUSE: `data/validate_live.cjs` asserted the 11 September observation as an invariant — three
finished gameweeks ("1,2,3"), 79 rivals, `ft_available === 3`, `next_event 4`, `current_event 3`,
the literal deadline `2026-09-12T12:30:00Z`, the GW4 draft waiver time, and the six mini-league
sizes. Refreshing the snapshot to GW5 turned eleven of them red on data that was entirely correct.
E-064 recorded this exact class in v88 and the rule did not reach this file, which is the part that
matters: a ledger entry that does not get applied everywhere the class lives is a note, not a rule.
CAUGHT: v110 preflight. The baseline gate came back `RED: 5 of 15 steps` with `validate_live 76/87`,
`unit_engine 246/255`, `smoke 51/60`, `smoke_wk 26/36` and `components 128/133`, and every failure
inspected was the same class: an expectation frozen to 12 September against a snapshot whose next
deadline is 10 October.
RULE: derive, never freeze. What is invariant is the snapshot's internal consistency with its own
events, history and picks — the gameweek keys are exactly the finished events, `ft_available` is
the replayed ledger, the deadline is the `is_next` event's own — not the values any one pull
happened to carry. A dated observation is reported in the detail string, never asserted.
  E-064 already said that in prose, and prose did not reach this file. So the rule is now
  something a machine checks, and it is stated in a form that cannot be satisfied by wording:
  **no check anywhere in `qa/` or `data/` compares a live-sourced field, or the length of a
  live-sourced collection, to a literal number or a literal ISO instant.** A line may carry
  `frozen-ok: <reason>` where the constant is a rule of the competition rather than an
  observation (twenty clubs, 380 fixtures) or where the literal is a synthetic fixture's own
  input; the reason is required and every exemption is printed on every run, so they stay
  visible instead of accumulating unread.
TEST: `qa/no_frozen.cjs`, 6/6 over 16 files, 0 offenders and 5 exemptions each with its reason.
It is mutation-proven on 16 cases: it flags a frozen gameweek number, free-transfer count,
deadline instant, collection length and `Object.keys(...).length`, and does not flag a game rule
(a squad is fifteen), a derived comparison, a range with the value reported, an object literal
building a fixture, an assignment, a locally computed array or a commented-out line. It also
caught a defect while being written: lifting the league-count check above `WANT_IDS` put the
constant in its own temporal dead zone, which `node --check` cannot see (E-004's class).
Alongside it, `data/validate_live.cjs` is 86/86 with every check derived from the file under
test, and `qa/verify.sh` reconciles the same fields against the live API. A future refresh moves
the numbers in the detail strings and changes no assertion.
FOLLOW-THROUGH (same round): the rule was then carried to every other place the class lived, which
is the part E-084's own CAUSE says gets missed. `qa/unit_engine.cjs` had four more — "59 shifted
codes", Hull's "xGA per game above 1.5", Arsenal's "def 0.73 ± 0.02" and the F4/F5 gate verdicts
pinned as "shut" — each replaced by the property it stood for or by the gate's own arithmetic.
`qa/smoke.cjs` had three mocked clocks frozen to the GW4 weekend, now derived from
`events[is_next]`, and its flag pair named one player, now chosen from the snapshot.
`qa/webkit.js` had the last one: `NOW = "2026-09-11T08:00:00Z"`, so its Safari screenshots were
counting down to a deadline fifteen days in the past ("29d to deadline" on a GW6 snapshot). It is
derived too, and the same shot now reads "26h to deadline".

### E-085 · v110 · rival managers' personal names were committed, and a suite held them in place
CAUSE: `data/fetch_live.cjs` mapped `player_name` straight from the Classic league standings into
`data/live.json`, and `data/draft_league.cjs` built a `manager` field from `player_first_name` and
`player_last_name`. 115 name fields holding 84 distinct real people went into the snapshot and
from there into `app/FPL_Mission_Control.jsx` and `dist/index.html` — 345 occurrences in the
shipped tree — plus 50 more and 24 league-entry `short_name` values, which are managers'
initials, in the recorded fixtures under `qa/fixtures/draft/`. Nothing rendered them, which is why
nobody saw them; the rule is about committing, not rendering. Worse, `data/validate_live.cjs`
asserted that `player_name` was PRESENT, so the suite was holding the violation in place and
reporting green.
CAUGHT: v110 preflight, reading the snapshot's shape against the privacy clause. Not by any suite,
and not by the interface, because neither was looking.
RULE: scrub at the write, not at the display — a display filter leaves the names on disk, in the
built page and in git history. `data/scrub.cjs` drops the three name keys everywhere and
`short_name` only from an object that identifies a league entry, because a Classic team's
`short_name` is a club ("ARS") and a Draft entry's is a person ("KN"). The whole payload goes
through it at the write, so a field added to a feed tomorrow cannot leak a name in by default.
TEST: `qa/privacy.cjs`, first among the suites in `qa/run.sh` and `.github/workflows/gate.yml`:
22/22 over 92 files and 12,650,291 bytes, 0 name keys and 0 league-entry initials where there were
345 and 24. It matches quoted, single-quoted and BARE key positions — the first version insisted on
double quotes and read `dist/index.html` as clean while that file carried 115 names, because the
build inlines its data as a JavaScript object literal. It plants a violation in each encoding and
asserts the scanner finds it, and asserts it does not fire on the key name used in prose, so a
scanner that stops looking cannot pass (E-070's lesson). `data/validate_live.cjs` now requires the
standings row's keys to be exactly {entry, entry_name, total, rank}.

### E-086 · v89 · a tournament field called `promotable` that meant something else
CAUSE: `tournament(live)` returned a top-level `promotable` boolean that was set to
`transitions >= TOURNAMENT_PROMOTE_AT` — the transition-COUNT half of the promotion gate, and
nothing about any model passing it. On the GW5 snapshot it read `true` while all nine models'
own `promotable` flags read `false`, and the Lab panel rendered it as "Promotable: yes" under a
table in which nothing was promotable. The word said one thing and the value meant another, which
is the A2 law-1 failure mode in a field name rather than in a number.
CAUGHT: v89, reading the Lab tournament panel against the engine's own per-model gates on the
refreshed snapshot: `tournament(LIVE).promotable === true` with
`tournament(LIVE).models.every(m => m.promotable === false)`.
RULE: a field is named for what it means. The transition-count half is `decidable` — enough
transitions exist for the gate to be DECIDED — and `promotable` now means what the word reads as:
at least one model's own gate is open (`models.some(m => m.promotable)`). Per model, `promotable`
stays that model's own `promotionGate` verdict, so the two never disagree in the same direction.
The engine's `note` states both in words, and the panel, which renders the top-level flag, became
correct without being edited: it now reads "Promotable: not yet" because no model has passed.
TEST: `qa/mc_all.cjs` I97 asserts the two separately over random universes —
`decidable === (transitions >= 3)`, `promotable === models.some(...)`, and a model may never pass
a gate that is not even decidable; `qa/unit_engine.cjs`
"LIVE-tournament-has-nine-models-and-separates-decidable-from-promotable" asserts the same
arithmetic on the shipped snapshot with the transition count derived from its finished gameweeks.
Mutation-proven: setting `res.promotable = res.decidable` again turns I97 and both unit checks red
with "promotable true while 0 models are past their gate".

### E-087 · v89 · the minutes gate opened and nothing in the app noticed
CAUSE: F4's `minutesModel` returns `driving: false` and `driver: "pStart"` as literals. They were
written in v88 when the walk-forward had one fittable transition against a gate that wants three,
so the literal and the gate agreed and nobody had to look again. Five finished gameweeks make four
folds, three of them fittable, three of them won by the logistic and a three-gameweek trailing
hold-out, so `minutesWalkForward(LIVE).gate.promotable` is now **true** — the shared
`promotionGate` says the challenger may be promoted — and the engine still reports that it is not
driving anything, because the flag is a constant rather than a read of the gate. Measured on the
26 September snapshot: Laplace Brier 0.1142 · 0.0954 · 0.0953 · 0.0968, logistic — · 0.0874 ·
0.0768 · 0.0764, so the logistic is ahead on every fold it can be fitted on.
CAUGHT: v89, by rewriting the two v88 checks that had frozen the gate as shut. The arithmetic came
out the other way and the model's own report had not moved with it.
RULE: a flag that answers a question the engine can compute is computed, not typed. `driving` must
be derived from the gate that decides it, and promoting P(start) from the Laplace rate to the
logistic changes every recommendation in the app, so it is a deliberate act with its own round,
its own before-and-after on the shipped plan, and its own retest — not a side effect of a suite fix.
STATUS: **closed in v110, and the answer is the third option neither of those two allowed for.**
`driving` is computed, and the promotion decision turned out to be three questions rather than one:
`eligible` (the gate AND a tail condition), `routed` (whether production actually asks the model),
and `driving` (the conjunction). Reporting `driving: true` for a model nothing calls would be this
entry inverted and no better than it, so the code answers each separately and the note says which
word is false.
  On Part J and Spearman: Spearman is the right score for a model that RANKS players by points; a
minutes model predicts a binary event, for which Brier is the right score and Spearman is not
defined. So the gate is appropriate, and the objection this entry raised does not hold. What the
gate could not see is a tail: it is a mean over every scored row, and a handful of rows where the
challenger has almost no evidence is exactly what moves a transfer recommendation. Promotion now
also requires that, for every player whose incumbent probability is at the floor, the challenger
stays below an even chance.
  Measured like for like on the 26 September snapshot — and "like for like" is the correction this
entry needed, because comparing the model's raw `pModel` against the flag-adjusted incumbent invents
disagreements out of nothing: the first version of this analysis claimed a 0.000 to 0.627 jump for
Fatawu that was entirely the flag factor and not the model. Corrected, over 421 players the two
disagree by a mean of 0.104, median 0.035, p90 0.304, max 0.598. Of 138 players at the incumbent
floor the challenger's highest RAW probability is 0.497 against the 0.50 limit — it holds by 0.003,
which is close, and the engine says so rather than rounding it away. Flag-adjusted the same row is
0.305.
  So the challenger is ELIGIBLE and is NOT routed. v110 §5 B3 replaces this minutes model outright —
recent starts weighted, flags, parsed return dates and dated overrides — and the tournament
re-scores against that, so routing production through a model about to be replaced would spend a
round's worth of before-and-after on the shipped plan twice. `MINUTES_PRODUCTION_ROUTED` is a named
constant beside the reason, and flipping it means routing the xp path and putting the
before-and-after in the retest, because every recommendation in the app moves with it.
TEST: `qa/unit_engine.cjs`, three checks, 263/263 on the suite.
"LIVE-F4-driving-is-computed-from-eligibility-and-routing-not-typed" asserts
`eligible === (gate.promotable && tail.ok)`, `driving === (eligible && routed)`,
`minutesModel.driving === promotion.driving`, that the driver name follows, and that `routed` is the
named constant — so no part of the verdict can be typed.
"LIVE-F4-the-tail-condition-binds-on-the-raw-probability-of-a-thin-row" asserts there are thin rows
to check at all, that every one was scored, that the condition is exactly `max <= limit`, that the
raw maximum is at least the flag-adjusted one, and that the reported margin is the arithmetic.
"LIVE-F4-an-eligible-model-that-production-does-not-use-is-recorded-in-the-ledger" keeps the
decision tied to this entry: eligible-and-not-routed passes only while the heading stands.
"LIVE-F4-both-models-are-scored-and-the-gate-is-arithmetic" asserts
`gate.promotable === (comparable >= 3 && wins >= 3 && holdout >= 2)` at any gameweek instead of
pinning the verdict. Mutation-proven: demoting the E-087 heading turns the third check red with
"IS MISSING from ERRORS.md". The first version of that check searched for the substring "E-087",
which this entry's own body carries several times, so it could not fail — E-066's lesson, caught by
running the mutation rather than by reasoning about it. It matches the heading.

### E-088 · v89 · the Plan tab quotes a price that is typed into the markup
CAUSE: `src/ui.jsx` renders, in the "Fallback, without the chip" panel, `The written plan quotes
{money(978)} for that fifteen. Today it is {money(fbCost)}…`. The 978 is a literal: it was the
£97.8m of the v86 Part M wildcard fifteen. Every other number in that panel is computed from the
snapshot; this one is a September fact welded into the markup, and the fifteen it described has been
replaced. With the v89 plan of record the line reads "the written plan quotes £97.8m … today it is
£98.8m", which invites the manager to read a £1.0m price move that never happened: the fifteen
changed, not its price. A number with no source in shipped copy is an A2 law-1 breach whatever its
size.
CAUGHT: v89, while rewriting `data/weekly.js`. Not by any suite — the Part G copy gates count words,
measure type and touch floors and scan for hex, and none of them asks where a number came from.
RULE: a figure in the markup comes from the data or it does not appear. `data/weekly.js` now records
`classic.wildcard15_cost_written` (988 tenths on the 26 September snapshot), so the panel can read
the cost out of the plan it is describing.
STATUS: **closed in v110.** `src/ui.jsx` now reads
`money(WEEKLY.classic.wildcard15_cost_written)`, so the sentence is true for every future plan
without anyone remembering to retype it. The check passes on its first branch — the panel reads the
block — rather than on the ledger branch, which is the outcome that branch existed to reach.
TEST: `qa/unit_engine.cjs`
"LIVE-the-fallback-panel-quotes-the-written-fifteen's-own-recorded-cost" passes when the panel reads
the figure out of the block, or when the literal equals the recorded cost, or while this entry
stands. Mutation-proven: demoting the E-088 heading turns it red with "they disagree, and E-088 IS
MISSING from ERRORS.md", and setting `wildcard15_cost_written: 978` turns it green for the right
reason (they agree), which is the second thing the check is for.

### E-089 · v110 · the waiver model matched 72 of 74 because two denial reasons were checked in the wrong order
CAUSE: a waiver claim can fail two ways at once — its target has already gone to a manager ahead in
the order, AND the player it was going to drop has already left the roster on an earlier claim of
the same manager's. The game reports one reason, and it reports "already claimed" first. A model
that checks "drop already gone" first agrees with the game on every claim where only one reason
applies and disagrees on every claim where both do.
CAUGHT: v110, by replaying this league's own transaction log rather than reasoning about it. With
the order wrong the model reproduces 72 of 74 claims; with it right, 74 of 74. Two claims is the
entire signal, which is exactly why this needed a log and not a code review — a model at 97% looks
like a model that works.
RULE: the settlement order is not inferred from what seems reasonable. Every rule in `waiverSim` is
one the log forced, and the function documents which: claims settle in rounds; a manager keeps
trying their own claims, in the order lodged, until one lands; "already claimed" is checked before
"drop already gone"; nobody moves to the bottom after a success; a failed claim is consumed and not
retried.
TEST: `qa/waiver_log.cjs`, 13/13, replaying **74 of 74 claims across four gameweeks** on both the
committed snapshot and the live log pulled today, with each week's processing order read off the
log's own `index` rather than from today's `waiver_pick` — the picks move as the table moves, and
these are past weeks. Four mutations prove the fit is the rules and not luck: denial order reversed
scores 72/74, a manager rotating to the bottom after a success 73/74, one attempt per manager per
round 62/69, and the processing order reversed 52/74. A model that still scored 74 with a rule
broken would be fitting something else.

### E-090 · v89 · "at most 3 transfers this week" printed beside "FT 4"
CAUSE: `transferProtocol` computes `maxK = Math.min(FT + 1, MAX_SWAPS)` — C2 step 2 searches one to
three swaps and no more — and when there are more forced sells than slots it pushes the reason
`forced.length + " forced sells but at most " + maxK + " transfers this week; the lowest-xp forced
sells go first"`. The cap is the protocol's own search limit, not the week's. On the GW6 snapshot he
holds **four** free transfers, so the Plan tab prints "4 forced sells but at most 3 transfers this
week" directly under a header that reads "FT 4". Both statements are true about different things
and the sentence makes them look like the same thing: the manager is told he cannot do something
the rules plainly allow.
CAUGHT: v89, reading the shipped Transfers panel against the header after the state file was
corrected. No suite could see it — `smoke_wk` asserts that the reasons are shown, never that they
agree with the free-transfer count.
RULE: a message names the constraint that actually bound — but the wording was the smaller half of
this, and fixing only the wording would have been the wrong fix. The entry as first written proposed
rephrasing the reason to blame `MAX_SWAPS`. That would have made a true sentence out of a real
limitation: with four free transfers in hand the engine was structurally unable to use the fourth,
and telling the manager so more precisely is not the same as letting him do it. The rule is that a
search limit is not allowed to masquerade as a rule of the game. C2's three-swap ceiling was written
when free transfers could not exceed three; they bank to five (v110 §4), so the week's limit is
FT + 1 with one hit, capped at five, and the search reaches it.
  How, without an exhaustive search nobody can run: exhaustive stays at three, because C(15,4)
out-sets times the candidates per slot is not a search a phone finishes. Past three the search is
greedy, which is what v110 §5 B4 asks for — take the best plan so far and add the single best
further swap, and only while it pays. `weekLimit` and `searchLimit` are both reported, so the two
numbers can never be confused again.
  A second rule fell out of it. On the GW6 snapshot the five-swap plan declines the fourth forced
sell (Semenyo, status d, 75%) because two unforced upgrades pay more, and nothing on screen said so.
E-082's rule cuts both ways: selling a starter on a doubt needs the reason on screen with his name,
and so does KEEPING one. `keptForced` names every forced sell the plan does not make, with its
reason.
STATUS: **closed in v110.** Measured on the 26 September snapshot: the plan goes from 3 swaps worth
37.54 at LOW confidence to **5 swaps worth 54.01 at HIGH**, with one hit — Hughes→Gomez,
van Ewijk→Bogle, Brobbey→Emersonn, Konsa→De Cuyper, Szoboszlai→Schade — and Semenyo named as kept
despite the flag. 46 ms.
TEST: `qa/unit_engine.cjs` 266/266, three checks.
"LIVE-the-transfer-plan-reaches-the-week's-limit-not-the-search's" sweeps FT 0 to 5 and asserts
`weekLimit === min(FT + 1, 5)`, `searchLimit === min(weekLimit, 3)`, `k <= weekLimit`, that a hit is
charged for every transfer beyond the free ones, and — the part that would have failed before the
fix — that at four free transfers the plan gets past three swaps.
"LIVE-growing-a-plan-past-three-swaps-never-lowers-its-value" asserts the greedy extension is
monotone, so it cannot spend points to look busy.
"LIVE-a-forced-sell-the-plan-keeps-is-named-with-its-reason" asserts `keptForced` is exactly the
forced sells not in the plan, and that the reason reaches the copy.
`qa/smoke_wk.cjs` "ft-budget-respected" had pinned the three-swap limit itself, so a correct plan
turned it red; it reads `E.MAX_GREEDY_SWAPS` now and asserts the week's limit instead of the
search's — which is E-084's rule applied to a constant rather than to a date.

### E-091 · v110 · the privacy fix's own next commit committed 489 personal names
CAUSE: `pipeline/pull.sh` writes raw API feeds, which carry `player_first_name`,
`player_last_name`, `player_name` and league-entry `short_name` exactly as the endpoints return
them, so they must never be tracked. The ignore rule was written as `pipeline/feeds/` INSIDE
`pipeline/.gitignore` — where patterns are relative to the file's own directory, so it meant
`pipeline/pipeline/feeds/` and matched nothing at all. `git add -A` then tracked 53 feeds carrying
**489 personal-name fields** across thirteen mini-league tables, the Draft league details and two
entry feeds. One commit after closing E-085, in a commit whose own message described the feeds as
gitignored.
  Two failures, and the second is the one that matters. `qa/privacy.cjs` walked the WORKING TREE,
so `pipeline/feeds/` looked like untracked scratch to it whether it was tracked or not. A suite that
cannot tell tracked from untracked cannot check a rule about committing.
CAUGHT: by `qa/pull_guard.cjs`, on its last assertion — "and no feed is tracked", which runs
`git ls-files pipeline/feeds` — inside the full gate run, minutes after the commit. Not by review,
and not by the suite whose whole subject this is.
RULE: two rules, because one would not have caught it.
  1. "Committed" means TRACKED. `qa/privacy.cjs` takes its scope from `git ls-files`, then adds
     anything in scope on disk that is not yet tracked, so a file is checked before it is committed
     and a tracked file is checked whether or not it is still on disk.
  2. An ignore rule is proved, not read. The suite runs `git check-ignore --no-index` against a path
     under `pipeline/feeds/` and fails if git does not agree, because a pattern that looks right and
     matches nothing is the whole defect.
TEST: `qa/privacy.cjs` 25/25 — "no raw feed is tracked: they come straight off the API with names in
them" and "the ignore rule genuinely matches, proved with git rather than by reading the pattern",
alongside the existing key and initials scans. `qa/pull_guard.cjs` keeps its independent check from
the other side, so neither suite is the only thing standing between a raw feed and a commit. The
leak was removed from the branch as well as from the tree: the commit that introduced it was
rewritten before it went any further, because a name that has been pushed is not un-shipped by a
later deletion.

### E-092 · v110 · the greedy transfer extension counted from a constant instead of from the plan it was growing
CAUSE: the extension that takes a transfer plan past three swaps ran `for (gk = MAX_SWAPS + 1; gk <= weekK; gk++)`
while the plan it grows from is whatever won the exhaustive search — and that winner is often a one- or two-swap
plan, because a k-swap out-set is forced to carry min(forced, k) forced sells, and two forced sells plus one
high-gain choice can beat three forced sells. Growing a two-swap plan therefore produced three moves labelled
k = 4. Three consequences, all shipped: `moves.length !== k`; a hit charged at four points for a transfer nobody
made, because the hit is priced off the same k; and the last free transfer left unused, because the counter ran out
before the plan did. A plan whose moves disagree with its k is not a plan, it is a lie with a price on it.
CAUGHT: v110, by `qa/mc_all.cjs` I55 — 82 failures across its synthetic universes. My own first attempt to
reproduce it on the live snapshot failed and I reported that it did not reproduce there: I swept FT 0–5 against
bank 0–40 tenths in steps of ten and got 0 mismatches in 36 states. Stepping the bank by one instead finds **27 of
246 live states**, every one at a tight bank (FT 3, bank 1–9; FT 4, bank 1–9). At the shipped bank of 16 it does
not fire. A coarse sweep is not a reproduction, and "it does not reproduce on live data" was the wrong conclusion
drawn from too few samples.
RULE: two rules, and the second is the one that makes it impossible.
  1. A loop that grows a structure counts from that structure, never from the constant that bounded the previous
     stage. The step now reads `grown.moves`: the base pairs come from the moves the plan actually reports, the new
     k is one more than that count, and the loop runs while that count is below the week's limit.
  2. `evalPlan` refuses to return a plan whose moves length differs from its k. The pairing already refuses an out
     whose position has no candidate left; this is the backstop for any caller that miscounts the swaps it asked
     for, so no future caller can reintroduce the same class from outside.
TEST: `qa/mc_all.cjs` I55 and I54, and `qa/unit_engine.cjs`'s three E-090 checks — the week-limit sweep across
FT 0–5, the monotonicity of the greedy extension, and the naming of a forced sell the plan keeps. 266/266 and
`mc_full` 246/246 with 114,013 assertions. The reproduction harness drove mc_all's own universe generator at its
own seed rather than inventing one, so the failing shapes are the suite's own: u32 (gwN 8, FT 4, bank 8, three
forced sells → k=4 with 3 moves) and u63 (gwN 3, FT 5, bank 18 → k=5 with 4 moves).

### E-093 · v110 · the check that what ships was built from the sources compared clocks, not content
CAUSE: `qa/verify.sh` I8 was `find src data build.cjs -type f -newer dist/index.html`. Four faults, each measured
rather than argued:
  · mtime is not content. Append a line to `src/engine.js`, do not rebuild, then `touch dist/index.html`: the old
    form went GREEN on a page missing that line. Any `cp -p`, checkout or touch hands it a fresh clock over a stale
    artefact.
  · it over-reached. `find data` covers `data/validate_live.cjs` and `data/fetch_live.cjs`, which the build never
    reads, so touching a validator reported the shipped page as stale.
  · it under-reached. It never looked at `app/FPL_Mission_Control.jsx`, so a build that assembled the app and then
    died before writing the page read GREEN.
  · its verdict moved under its own feet — red inside a gate run, green seconds later by hand — because a second
    overlapping gate run rebuilt `dist/` in between. Both readings were true of the clock at the instant they were
    taken; neither was a reading of the artefact.
CAUGHT: v110. The flap is what drew attention, and the flap was the least of it: the mutation that matters is the
one where the old check passed a page that genuinely did not contain the code it claimed to ship.
RULE: compare content, not clocks, wherever the contract makes content comparable. CONTRACT §2 fixes the assembled
file as a verbatim concatenation, so the engine, the weekly block and the ui body must stand in
`app/FPL_Mission_Control.jsx` byte for byte, and the LIVE literal must parse to the same data as `data/live.json`.
That reads 1.1 MB against 1.1 MB in 40 ms and no clock can flatter it. `dist/index.html` is esbuild output and
cannot be compared to its input without restating build.cjs's bundler options — a second copy that would call a
fresh page stale the day those options change — so that last hop stays a clock comparison, between the two files
one build writes in a fixed order, and only the app STRICTLY newer than the page is a fault.
  Nothing is tolerated away. A red first reading is simply taken again, unchanged, four seconds later: build.cjs
writes the app 0.82–0.90 s before the page across five measured builds, so a sample taken inside another gate's
build sees the app ahead of the page or catches the 1.1 MB app half-written, while a real fault is still there
afterwards. This is not a tolerance on the gap, and the proper cure for overlapping runs is a lock in `qa/run.sh`,
which is still open.
TEST: `bash qa/verify.sh` 33/33, with the mutation that the old form could not fail: append a line to
`src/engine.js`, touch `dist/index.html`, and I8 goes red naming the byte offset where the engine diverges —
"engine differs from byte 75695 (source 334243B, shipped 330613B)".

### E-094 · v110 · two suites published a cap that was a search limit and a model count that was a photograph
CAUSE: `qa/mc_full.cjs` CAPS typed `moves: 3` and `models: 9`. `moves: 3` was `MAX_SWAPS`, the exhaustive search's
own limit, standing in for the week's limit — and free transfers bank to five, so a five-move plan is correct
(E-090). `models: 9` counted the tournament's challengers before `hier_pool` was registered as the tenth. `P29` in
mc_full and `I95` in mc_all each pinned the nine v88 model keys as a literal array, which was never an invariant
about the engine, only a photograph of one release. Two further instances of the same staleness were found in the
same files and were not yet red: `P22` asserted against `min(ft + 1, 3)`, and `CAPS.order` was `2 × 3 + 2`, the
three-swap execution list plus the captain and vice steps.
CAUGHT: v110, by the full gate: P12 12 failures, P29 12, I95 1777 of 1777 runs. A correct engine change turned
three suites red, which is the signature of the class.
RULE: E-084's rule applies to a constant exactly as it applies to a date. A published cap is a limit the engine
declares, read from the engine — `MAX_SWAPS`, `MAX_GREEDY_SWAPS`, `TOURNAMENT_MODELS.length` — never a number
retyped in a suite. Registering an eleventh challenger is then one line in the engine and no churn in the suites.
TEST: `qa/mc_full.cjs` 246/246 at 114,013 assertions and `qa/mc_all.cjs`'s I95, both reading the registry; and
`qa/no_frozen.cjs` 6/6, which is the machine-checked form of the rule. Mutation-proven by reverting one registry
read to a literal and confirming the check goes red again.

### E-096 · v110 · cross-position Draft trades were proposed
CAUSE: the trade search paired every player on my roster with every player on a rival's and scored
the swap on expected points alone. Nothing checked that the two men played the same position, so a
midfielder for a forward could top the list. A Draft squad must stay 2/5/5/3 (v110 §4, CLAUDE.md
Part N2), so the game refuses such a swap — the proposal was advice that could not be followed, and
the same hole sat in front of the claims sheet, which took solved pairs on trust.
CAUGHT: in the v109 build outside this repository, by reading the Trades panel against the rules
(spec §7.3). In the repository it is closed before it can occur: the check lands with the port.
RULE: position for position, everywhere a swap is proposed. `findTrades` in `src/mc_analysis.js`
skips any pair whose positions differ, and `buildClaimSheet` refuses a cross-position pair by name
rather than lodging it, because a claim the game will reject is worse than no claim — it burns the
slot in the processing order.
TEST: `qa/parity.cjs` E-096 — every trade is position for position and never takes from my own
roster; every claim on the sheet swaps like for like; the trade list equals the reference
implementation's pair for pair (23 trades); and a cross-position pair fed to the sheet throws an
error naming both players. Mutation-proven: with the position check removed from the trade search
the list grows from 23 to 53 pairs and two checks go red (49/51).

### E-097 · v110 · players dropped this week were labelled "sign now"
CAUSE: the "how to get him" label read only the player's ownership status. `a` meant available, so
it said "sign now" — but before the waiver run settles, every unowned player is a claim, whatever his
status says, and a player marked `l` (dropped since the last run) stays a claim even after it. A
label that ignores the phase tells the manager to do something the game will not let him do until
Friday noon.
CAUGHT: in the v109 build outside this repository, on the Free Agents table (spec §7.4). In the
repository it is closed with the port.
RULE: the label is phase-aware. `howToGet` in `src/mc_engine.js` returns "waiver" for every unowned
player while `/api/game` reports `waivers_processed == false`, and "waiver" for status `l` after
that; only an `a` player after the run is "free". `claimability` in `src/mc_analysis.js` names the
phase ("claims" or "free") beside every label so the interface cannot show one without the other.
TEST: `qa/parity.cjs` B5 — all 442 players in the reference pool are "waiver" before the run; on a
copy of the data with the run settled and one player set to `l`, the `a` player is "free" and the
`l` player is "waiver"; the reference engine agrees on every label. Mutation-proven: a phase-blind
label (`l` → "waiver", everything else → "free") calls 442 claimable players "free" and the check
goes red.

### E-099 · v110 · a wildcard week was assumed to add a free transfer
CAUSE: `ftAvailable` in `src/engine.js` replays the ledger with `if (chipWeeks[r.event] ...) { ft = Math.min(FT_CAP, ft + 1) }`:
a wildcard or free-hit week spends nothing, which E-045 fixed, but the week's arrival still lands, so the count
after a chip week reads one higher than the game's. The rule is that the count is kept exactly as it was — nothing
spent, nothing added (Fantasy Football Scout, 20 Jul 2026; v110 §4 Classic, §6, CLAUDE.md Part N1). The same
`+ 1` sits on the rows-array inference path (`freeUsed > FT_CAP`). No chip has been played on this snapshot, so no
screen has yet shown the wrong number, which is why it sat unnoticed: the defect is in the code, and only a
history with a chip in it can surface it.
CAUGHT: v110, porting the bake. The v111 kit's ledger keeps the count (`ft = chip ? ft : ...`), the A5 unit test
was written against that rule on synthetic weeks, and the "wildcard adds one" mutant the test refuses is exactly
what the engine's replay does. The bake's own `ftNext` matches `golden.classic.ftNext` either way, because the
manager has played no chip; on a chipped history the two would disagree by one.
RULE: on a wildcard or free-hit week the free-transfer count is carried forward unchanged. The cap is
`1 + game_settings.max_extra_free_transfers`, read from bootstrap and never typed. The ledger the bake ships is
`ftLedger()` in `pipeline/bake.js`, exported so the suite runs the code the bake runs; `ftAvailable()` in
`src/engine.js` still adds one on a chip week and is outside this item's files — it takes the same rule, and its
E-045 tests ("the object and the rows array agree on a chip week") must then agree on the kept count, not on the
added one.
TEST: `qa/bake.cjs` A5 — `ftNext` equals `golden.classic.ftNext` with `ftSure` true; the block's value is what the
exported `ftLedger` returns on its own weeks; five rule checks on synthetic histories (a wildcard week keeps the
count, a free-hit week likewise, an ordinary week adds one, the cap is 1 + max_extra_free_transfers, a hit week
leaves 1); and the mutation check that a ledger where the wildcard week adds one disagrees with `ftLedger` on the
wildcard history while agreeing on the plain one. Suite 42/42.

### E-100 · v110 · a 10px tab label shipped under the 11px type floor, inside a media query no gate could reach
CAUSE: `src/ui.jsx` carries `@media (max-width:380px){ .tabi{min-width:37px;font-size:10px;padding:4px 0} … }`,
written to keep seven tabs on one row on a 375px phone (the iPhone SE and mini class). The type floor is E-023's
rule (11px, CLAUDE.md Part G) and it is measured by `qa/smoke.cjs` (E023-type-floor) and `qa/webkit.js`
(G-type-floor) at a 390x844 viewport, where a max-width:380px rule never applies. The only narrower width either
suite visits is 360px, for the horizontal-scroll check, after the floor has already been measured; `qa/browser.py`
renders at 390 and 320 and measures overflow, not type. So the rule sat in the shipped file with every suite
green. A floor measured in one viewport is a statement about that viewport: E-084's class, applied to a width
instead of a date or a count.
CAUGHT: 27 September 2026, by the first run of `qa/visual.cjs` audit_layout, which reads every font-size in every
rule of every media query out of the stylesheet instead of measuring one rendering of it.
RULE: the type floor is a property of the stylesheet, not of a viewport. Every `font-size`, the size in every
`font` shorthand and every `fontSize` prop in markup, in every rule inside every media query, is at least 11px,
held by a static scan that needs no browser. The browser measurement stays as the check that the rendered page
agrees with the stylesheet, never as the only check.
TEST: `qa/visual.cjs` — "11px type floor in every rule, every media query and every markup fontSize (33
declarations)". It is RED on this tree, naming `.tabi @media (max-width:380px): font-size 10px = 10px`, and it is
left red because the fix belongs in `src/ui.jsx`, which the suite's author was not to edit. The fix is one number:
at 11px the seven tabs still fit, since the same suite computes 7×37 + 6×4 + 16 = 299px against the 360px width
the browser suites use. Proven on a copy of the source with the rule raised to 11px: the check passes and the
suite reads 42/42; on the source as it stands, 41/42.

### E-101 · v110 · the solved plan was dropped after a harmless re-bake
CAUSE: the kit's build guard once compared the plan's solve time with the block's `asOf`, so any bake after the
solve read as "solved on different data". A re-pull moves fields no optimiser reads — transfer counts, ownership,
price pressure, league ranks, the intel notes, the delta block and the clock itself — and the guard threw away a
plan that was still the optimal plan for the block being shipped. It is E-093's fault in the solver's clothes: a
clock says when, never what. The port measured the boundary rather than describing it: on the 26 Sep feeds the
kit's data.json and this repository's bake differ in 1,156 player-level fields (`tin`, `tout`, `press`, `own`),
the league ranks, `asOf` and `delta`, and the solver input hashes the same for both once the one real input
difference — the kit's `model.calib` block, which `CAL` applies to every points component — is removed.
CAUGHT: v110 spec §7.7, the kit's own record, confirmed while porting `app/export.js`: the reference solver input's
hash recomputes from its own payload with the clock fields left out, which is only true of a content hash.
RULE: the guard is a content hash. `pipeline/export.js` writes `hash` = the first 16 hex characters of the sha1 of
the JSON of the solver payload {next, gws, cEnd, dEnd, classic, draft, players}, exactly as the kit computes it,
and the two clock fields `at` and `dataAsOf` sit outside it. A solved plan ships only when its hash equals
`buildInput(DATA, M).hash` on the block being shipped. A re-bake that changes no input keeps the hash; a price, a
status or flag, a start override, a fixture, a calibration block or a squad change drops it. No stage compares
clocks to decide whether a plan is current, and the shipped `data/solver_in.json` must be the export of the
committed `data/mc_data.json`, so a re-bake that changes an input is followed by `npm run export` or the gate says so.
TEST: `qa/export_hash.cjs` 36/36 in 5.2 s — the export reproduces `reference/v109/app/solver_in.json` path for
path with the same hash (`dde282bdf39bd757`, from the ported engine and from the reference engine run in the same
process); the hash recomputes from the file's own payload; it is kept under a changed asOf, delta, intel.notes and
every player's transfer counts, ownership and price pressure, and moved by one price (0.1), one status, one start
override's probability and one fixture's home side; the shipped input is the export of the committed block.
Written first and run red (2/3, `Cannot find module pipeline/export.js`). File-level mutations, each restored byte
for byte and each 31/36: three-decimal rounding cut to two names `$.players[0].ep[1] ref 4.088 got 4.09`; the hash
cut to 15 hex is red with the payload path-equal; `did` dropped from the player row names
`$.players[0].did missing from the export`.

### E-108 · v110 · the Draft horizon was assumed to end at GW18 while the league re-drafts at GW21
CAUSE: the v107–v109 kit planned the Draft roster to a typed horizon of GW18. The league's own settings,
`/api/league/{id}/details` → `league.drafts`, carry an unfinished draft whose `event` is 21: the new rosters start
in GW21, so the last gameweek the current roster plays is GW20. Two gameweeks of expected points were left out of
every Draft valuation, and a plan that stops at the wrong week does not fail — it looks finished. A number the feed
carries was typed instead of read, which is E-084's class applied to a league setting rather than to a date.
CAUGHT: in the v109 build outside this repository (v110 spec §7.12); the spec's ground truth lists the re-draft on
5 Jan 2027, effective GW21, so the Draft plans to GW20. In the repository it is closed with the port:
`pipeline/bake.js` reads `league.drafts` into `draft.league.drafts[]` and `redraft` (the unfinished one), the
engine's `CFG.draftEnd` and the export's `dEnd` are `redraft.fromGw − 1`, and CLAUDE.md Part N2 carries the rule
without the number.
RULE: the Draft horizon is read from `league.drafts`, never typed. The unfinished draft's `event` is the first
gameweek of the new rosters; the horizon is that gameweek minus one. No file in the repository states the horizon as
a number, and no test compares it to one.
TEST: `qa/bake.cjs` A7 §7.12 — three checks: the reference bake's `redraft.fromGw` is the unfinished draft's `event`
read from `d_details.json`, with one `drafts[]` row per draft; the repository block's redraft is its own unfinished
draft and its horizon starts after the next gameweek; and the mutation — the unfinished draft moved one gameweek
later in a copy of the feed moves the block's horizon with it (read, not typed). `qa/export_hash.cjs` — `dEnd` is
`redraft.fromGw − 1` on the reference export and on the export of the committed block.

### E-109 · v110 · the TDZ checker read a loop variable reused across two for-headers as a same-scope TDZ (recurrence of E-013's class)
CAUSE: `collectDecls` in `qa/tdz_check.cjs` gave every `const`/`let` the scope of the nearest enclosing brace. A
declaration in a for-header — `for (let i = 0; …)`, `for (const x of …)` — sits inside parentheses, not braces, so it
was attributed to the function body around it, and a second loop in the same function that reused the name read as
"i read before its let declaration": the first loop's use of its own variable, charged against the second loop's
declaration. JavaScript scopes a for-header declaration to its loop; two loops are two bindings, and no TDZ exists.
CAUGHT: 27 September 2026, porting the v111 kit engine to `src/mc_engine.js`. `node qa/tdz_check.cjs
/home/claude/app/engine.js` reported four findings on clean code — `lh` and `la` in `fitRates` (the coarse grid and
the polish grid, lines 69–70) and `i` twice in the formation loop (line 166) — and the port renamed the polish loop's
counters to `ph`/`pa` and the formation loop's to `j`/`k` to get past the gate. A gate that is satisfied by a rename
has checked the rename, not the code (E-013: false positives for a session; E-075: the same class on a comment).
RULE: a for-header declaration is scoped to its loop. `forHeaderOf` in `qa/tdz_check.cjs` recognises a declaration
whose keyword follows `for (` or `for await (`, opens its scope at the header's parenthesis, and records the loop's
range (header and body, braced or a single statement); the same-scope scan skips a read that sits inside a loop whose
own header binds that name. Nothing else moved: a header that reads a const declared after the loop is still a
finding, as is a plain read before a declaration beside two loops, and the nested-body and dynamic passes are
untouched.
TEST: `node qa/tdz_check.cjs --self-test` 10/10 — four new control files: the kit's shape (a counter reused across
two for-headers, braced and unbraced, and a nested pair reusing two names) is clean; a const declared after a loop
that used the same name is clean; a for-header that reads a const declared after the loop is still found; a plain
same-scope read beside two loops is still found. The checker as it stood before the fix reports 4 findings on the
first two of those files. `node qa/tdz_check.cjs /home/claude/app/engine.js` (the kit, unrenamed) now reads TDZ
CLEAN; `src/engine.js`, `src/ui.jsx`, `src/mc_engine.js`, `src/mc_analysis.js` and `app/FPL_Mission_Control.jsx`
stay CLEAN; a control file with a genuine same-scope TDZ still fails with two findings (static and dynamic).

### E-102 · v110 · the free-transfer count showed lower than real after a wildcard week
CAUSE: the optimiser's free-transfer variables are upper bounds, not a ledger. In `classic()` the row
`used[t] <= ft[t]` and the carry rows `ft[t+1] <= ft[t] - used[t] + 1` and `ft[t+1] <= ft[t] + 5·wc[t]` let the
solver pick ANY `ft` at or below the true count wherever a lower value costs nothing — and after a wildcard week,
where nothing is spent, it often does. Read off the solution, the count after the wildcard came out one or two
below what the game would show; the plan's moves were legal, the number beside them was not (spec §7.1).
CAUGHT: v110, porting the optimiser. The reference's own `classic()` already rebuilds `ftBefore`, `used`, `hits`
and `bank` after the solve, and the port keeps that; the port then adds a second, independent replay outside the
solver so the interface never depends on a solver field at all.
RULE: replay the ledger from the rules of the game (CLAUDE.md Part N1; v110 §4 Classic) and display only the
replay. `pipeline/plan.cjs` recomputes, week by week from `data/mc_data.json`'s own state: free transfers before
the week (one added per ordinary week; a wildcard or free-hit week keeps the count exactly as it was, nothing
spent and nothing added; cap `1 + max_extra_free_transfers` as `rules.maxFt` carries it; floor 1), transfers used
= |in|, hits = 4 × max(0, used − free) and only once every free transfer is used, and the bank from selling prices
for the original fifteen and purchase prices for anyone bought inside the window. It writes the result as
`replay` in `data/plan.json`, which is the block the interface reads (§6); the solver's `ftBefore`, `used`, `hits`
and `bank` stay in the file for comparison only. If the replay disagrees with the solver's fields anywhere,
`plan.cjs` prints the gameweek and both values and exits 2, so the stage goes red rather than shipping a number
the rules do not give.
TEST: `qa/plan_legality.cjs` — its own third replay of the same rules must agree with the solver's fields on every
week ("free transfers" and "hits" in the per-week checks) and with `plan.json`'s replay block week for week ("the
plan's replay block agrees with this suite's own replay of the rules"). On the reference plan: 14 weeks, 14 rules
each, 49/49. Mutation-proven twice: a solver `hits` moved by one goes red on 'hits'; and a copy of `plan.cjs` in
which a wildcard week ADDS a free transfer (E-099's mutant) exits 2 naming GW7, GW8 and GW9 (`ftBefore: replay 5
· solver 4`), and the file it wrote is refused by the suite at 48/49 with `agrees is false`.

### E-103 · v110 · a background solve died silently
CAUSE: a full solve takes about ten minutes and was started as a background job from a shell call; the job is
killed when the call that started it ends, and a run that wrote its output only at the end left nothing behind
(spec §7.2). The reference's `solve.py` already saves after every stage; what was missing in the port was the
proof that it does, and a launcher that survives the shell.
CAUGHT: v110, porting the optimiser. The v111 kit's own `solve.log` shows every stage line, which is the record
§7.2 asks for; the port keeps that and adds an observed check.
RULE: start a full run detached — `setsid nohup python3 pipeline/solve.py 240 > solve.log 2>&1 &` — and write the
output as soon as each stage finishes. `pipeline/solve.py` dumps `data/solver_out.json` after the plan, after the
no-wildcard plan, after the free-hit pricing, after each Draft roster and after the optional sensitivity, each
write to a temporary file moved into place so a reader never sees a half-written stage; `chip_timing()` writes the
timing file after each of now, later and never. `done: true` lands only at the end, and `pipeline/plan.cjs`
refuses (exit 3) a file without it, so a partial run is inspectable but never shipped.
TEST: `qa/solver_smoke.sh` watches the output path while a 30-second solve runs and asserts the file appeared
BEFORE the run ended, carrying the plan stage and no `done` flag: on the dev machine it was first seen 22.6 s
before the end with keys `at,hash,plan` (and 14.6 s before the end on the 20-second run that found no incumbent, the
file still carrying the failed plan stage). The stage lines are echoed into the gate log as the run log §7.2 names.
`qa/plan_legality.cjs` refuses a plan whose source lacks `done` through `plan.cjs`'s exit 3 (proved: a copy of the
reference output with `done` removed is refused and nothing is written).

### E-104 · v110 · the all-binary optimiser stalled at a 24.6% gap
CAUSE: the first formulation made every decision binary — squad membership, the eleven, the captain, the triple
captain, the bench boost, buy and sell — and HiGHS could not close the bound: 24.6% after the full time limit
(spec §7.9). A plan with a gap that wide is a guess with a solver attached.
CAUGHT: v109, outside this repository; recorded here with the port so the formulation is never "tidied" back.
RULE: only squad membership is integer. Given a whole-number squad, the eleven, the armband and the buy/sell
flows form a totally unimodular constraint system, so the linear relaxation is integral and the optimum comes out
whole on its own; the models in `pipeline/solve.py` (class Model, classic, one_week_best, draft) are byte for
byte `reference/v109/app/solve.py`'s and carry the comment at the line that does it. On the reference input the
proof closes at gap 0.01297 in 240 s. The gap is checked, never assumed: a committed plan must carry `gap` under
0.03, and the 30-second smoke skips that check by an explicit flag and says so, because a short solve is asked to
be legal, not to prove its gap.
TEST: `qa/plan_legality.cjs` — "the plan is proven close to the best possible (gap under 0.03, §7.9)" on the
committed plan, and "C2 the proven gap is the one golden records" on the reference plan (0.012967284891281062,
equal to `golden.classic.plan.gap`); and "pipeline/solve.py's model functions … are byte-identical to
reference/v109/app/solve.py's", which went red (48/49) when one byte of `classic()`'s signature was changed and
green again after a sha1-verified restore. `qa/solver_smoke.sh` runs the same formulation in 30 s and reports the
gap it saw beside the SKIP line.

### E-105 · v110 · the solver sold Haaland on the wildcard and bought him back
CAUSE: nothing in the first model forbade selling a player in one week and buying him back later in the window.
Prices move and the plan is one the manager is meant to follow; a sell-then-rebuy is a move nobody makes, and it
also lets the model bank a phantom free transfer by churning (spec §7.10).
CAUGHT: v109, reading the wildcard change list against the later weeks; carried into this repository as a rule
the plan must pass every time it is built.
RULE: no rebuy inside the window. `classic(no_rebuy=True)` adds `SO[i,t1] + BI[i,t2] <= 1` for every player and
every t1 < t2 in the detailed window, and the legality suite checks the shipped plan independently: a player who
appears in any week's `out` may not appear in a later week's `in`.
TEST: `qa/plan_legality.cjs` — "no rebuy" in every week's checks on `data/plan.json` (and on
`data/plan_reference.json` until the solve stage lands). Mutation-proven on a copy of the reference plan: Gabriel,
sold in GW6, bought back in GW7 for Thomas goes red on 'no rebuy: bought back after being sold inside the window:
Gabriel', and the same break trips the bank and the free-transfer replay downstream (39/49).


### E-106 · v110 · the golden acceptance held a re-solve to a time-limited incumbent's bench-boost week, fifteen, total and gap
CAUSE: `golden.classic.plan` was recorded from a 240-second solve that stopped on the clock at a 1.3% gap (HiGHS
status 13), and the acceptance in `qa/plan_legality.cjs` compared a fresh solve to that file exactly: its chip weeks
and captains, its GW6 fifteen, its total to 0.05 and its gap to 1e-6. The spec says the solve is time-limited and
asks for tolerance (§5 C acceptance: total 878 ± 2%, wildcard GW6, triple captain GW7, no hits). On an idle core
the same model on the same input proves optimal within 0.5% (status 7) in 265.5 s: objective 661.74 against the
incumbent's 658.74, total 882.72 against 878.28 (+0.51%), the bench boost in GW9 with Haaland where the incumbent
boosts in GW10 with Saka, Affengruber and Janelt where it holds Diop and Stach. The 240-second run on this machine
gave 874.35 at a 1.65% gap and the same GW9 bench boost. An exact match of a recorded incumbent is a property of
that file, not of the optimiser, and a proven solve that beats the incumbent cannot reproduce it.
CAUGHT: v110 solve stage, 27 Sep 2026, running the C acceptance on the reference input twice (240 s, then 480 s
as the retry allows). Both inside 2% on the total, both with the wildcard and triple-captain weeks and captains,
both without hits, both reproducing the Draft roster exactly; both red on the same five checks (44/49).
RULE: a re-solve is accepted at the spec's tolerance — total within 2%, the wildcard and triple-captain weeks and
captains, no hits, the Draft roster — and its gap is required to be under 3%, never equal to another run's. Exact
reproduction of a recorded output (its fifteen, its bench-boost week, its total to 0.05, its gap) is proved by
running that output through `pipeline/plan.cjs`, not by re-solving; `reference/v109` is read-only, so the recorded
incumbent stays what it is and the acceptance carries the tolerance.
TEST: `node qa/plan_legality.cjs --plan=data/plan_reference.json --data=reference/v109/app/data.json
--golden=reference/v109/app/golden.json` on the proven re-solve: 44/49, red on 'C1 the chip weeks and their
captains', 'C1 the first week's squad', 'C1 the hit count … reproduce the golden total' (882.74 vs 878.28), 'C2 the
proven gap is the one golden records' (0.004996 vs 0.012967) and 'C4 wildcard timing' (now 882.72 vs 878.28); green
on every legality rule, the replay, the gap under 0.03 and the Draft roster. The step stays red in `qa/run.sh` and
`gate.yml` until the acceptance encodes the rule above; `pipeline/logs/ref_solve.log` and
`pipeline/logs/ref_solve_480.log` carry the two runs stage by stage.

### E-107 · v110 · two source fixes were committed while the shipped page still carried the defects they fixed
CAUSE: commits 3e1838b (E-099, `ftAvailable` in `src/engine.js`) and 1935890 (E-100, the 11px tab label in `src/ui.jsx`)
changed the sources and not the build outputs. The last commit that wrote `app/FPL_Mission_Control.jsx` was 4f0606a
(26 Sep), so at HEAD the assembled app and `dist/index.html` still added a free transfer on a wildcard week and still
set `.tabi` to 10px under the narrow media query — the two defects the commit messages said were closed. Nothing
reported it, because the gate builds at step 3 and verify.sh's I8, the content comparison of the app against the
sources, runs at step 17: by then the build has replaced the stale file, and I8 reads the regeneration, not the
commit. A check that runs after the thing it checks has been rebuilt cannot fail on a stale commit.
CAUGHT: 27 Sep 2026, the adversarial review's single gate run. `git status` after step 3 showed
`app/FPL_Mission_Control.jsx`, `dist/index.html` and `dist/sw.js` modified — 7 insertions, 9 deletions: the two
source edits and the service worker's content-hash cache key — on a tree that had been clean apart from the solve
stage's files. `git log -1 -- app/FPL_Mission_Control.jsx` named 4f0606a.
RULE: a commit that changes `src/`, `data/weekly.js`, `data/live.json` or `build.cjs` carries the rebuilt `app/` and
`dist/` in the same commit, and its proving number is measured on that build (CLAUDE.md H3: bump → build → suites →
commit). The gate must be able to see a stale commit: the committed app is compared with a fresh build BEFORE the
build step overwrites it, as a step ahead of step 3 in `qa/run.sh` and `gate.yml`, or I8 moves ahead of the build.
TEST: this session's measurement — `node build.cjs` on HEAD (a17a5dc) changes three tracked files, and `git diff`
on the rebuilt app shows the E-099 `return;` and the `font-size:11px` rule. The pre-build comparison is not yet
written; until it lands, the rebuilt `app/` and `dist/` ship with this wave's commits and the rule is held by the
commit discipline above, which is a weaker guard than a check and is named as such.

### E-110 · v110 · a suite typed the number of Draft claims (six) where it should read the block's own length (recurrence of E-084's class, after E-094 and E-106)
CAUSE: `qa/smoke_wk.cjs` checked the written Draft claims with `claims.length === 6` in two places and wrote "all
twelve codes" into a detail line. Six was how many claims the v89 block happened to carry; the v110 claim sheet lodges
thirteen, every one with a backup under its first choice. The first honest refresh would have turned two checks red
for writing better advice, and the detail line would have printed a wrong count while green.
CAUGHT: 27 Sep 2026, reading the suite before writing the v110 weekly block, alongside the E-106 correction.
RULE: a suite reads counts of decisions from the thing it checks. The E-084 test applies to every literal in a check:
could the next honest run change this number? If yes, derive it (`claims.length >= 1`, `2 * claims.length` codes) and
let the content checks (every code resolves on both sides, every claim valid against the live Draft API) carry the
weight. E-106 closes on the same day: `qa/plan_legality.cjs`'s acceptance is the spec's (total within 2%, wildcard and
triple-captain weeks and captains, one bench boost, no hits, gap under 3%, timing within 2%, Draft pairs) plus an
objective at least the recorded incumbent's, read from `reference/v109/app/solver_out.json`.
TEST: `node qa/plan_legality.cjs --plan=data/plan_reference.json --data=reference/v109/app/data.json
--golden=reference/v109/app/golden.json` 55/55, six new mutations each red on its named check; the smoke suite's two
claim checks read the block's own length and its detail prints the derived code count.

### E-111 · v110 · selling prices read off a Transfers screenshot went stale within days (spec §7.13)
CAUSE: the selling prices that fund a wildcard were taken from a screenshot of the manager's Transfers page. A
screenshot is a photograph of one moment: prices move after every deadline, and the half-of-any-rise rule means a
rise changes what a player sells for, so the numbers were wrong within days while still looking exact to the tenth.
CAUGHT: v108–v109, outside this repository, as the v110 spec records it (§7.13); logged with the port so the
screenshot never returns as a source. In this repository the v89 Draft path had the same habit for rosters
(CLAUDE.md: the Draft API "replaces screenshot ingestion").
RULE: compute the selling price from the rule of the game on every bake: the price paid plus half of any rise,
rounded down to £0.1m, a fall taken in full; the price paid is `now_cost − cost_change_start` for the original
fifteen and `element_in_cost` from `/api/entry/{id}/transfers/` for anyone bought since. A screenshot may confirm a
number once; it never supplies one (CLAUDE.md Part N; spec §6 forbids screenshot selling prices for display).
TEST: `qa/prices.cjs` 12/12 — the fifteen against the reference's recorded numbers, a synthetic buy after a rise
where the transfer log must win over the start price, the half-rise arithmetic at every boundary, and each of the
four arithmetic rules broken in turn (the price paid ignored leaves 3 of 15 wrong).

### E-125 · v110 · the live validator pinned the Draft league id to null after the manager had supplied it (E-084's class)
CAUSE: `data/validate_live.cjs` asserted "draft league_id null in the shipped snapshot" because, when it was
written, the manager's league id was unknown and inventing one would have been a ledger offence. On 27 Sep the
Draft ground truth landed (commit ade4ca4: `state/kwezi.json` gained league 46148 and entry 279275), but
`data/live.json` was not re-fetched, and the check kept passing on a snapshot that no longer agreed with the state
it was supposed to reflect. It could not see the disagreement because it compared the snapshot with a remembered
fact rather than with the file that holds the fact.
CAUGHT: 27 Sep 2026, the refresh: `npm run fetch` read the saved league from the state and wrote it into the
snapshot (8 teams, 547 free agents, the manager's entry found by entry id), and the validator went red 86/87 on
the first honest snapshot since the league was supplied.
RULE: a check on a value the manager supplies reads it from where he supplied it. The shipped snapshot's league id
must equal `state/kwezi.json` `draft.league_id` (null while there is none), and when a league is present the
manager's own entry must be found in it by the entry id he supplied. Nothing is invented and nothing is pinned.
TEST: `node data/validate_live.cjs` 88/88 on today's snapshot; the 26 Sep snapshot (league_id null) now goes red
on both new checks (85/87: "null vs state 46148", "null vs state entry 279275").
THE SAME PHOTOGRAPH IN FOUR MORE PLACES, found by running the suites on the first snapshot with the league in it:
`qa/verify.sh` I15 required `league_id === null` (now: equal to the state's, the league present and his entry found
when there is one, every field empty when there is none); `qa/unit_engine.cjs` built its "without a league" context
from the shipped snapshot (two reds: hasPool true "without a league"), now built explicitly from the fetcher's own
`emptyDraftLeague()` with the state's ids cleared; `qa/smoke_wk.cjs` check 36 rendered the shipped app and demanded
the "pool unknown" notice (now it branches on the state: without a league the notice and assumed claims, with one
the league's own free-agent count on screen, no unknown-pool notice and every engine claim labelled api); and
`qa/components.cjs` rendered TabDraft's no-league branch only because the shipped snapshot happened to have no
league (`rev-df-eng` missing, 132/133), now a constructed no-league variant renders it every time. After the fixes:
verify 33/33, unit_engine 266/266, smoke_wk 37/37, components 135/135. A no-league path that only exists because
of today's data is untested the day the data changes; every suite now builds the case it means to test.

### E-126 · v110 · the Draft claims check measured gains over five gameweeks while the law plans the Draft game to GW20, and a flagged player reached the claims sheet
CAUSE: two things surfaced together when `pipeline/weekly.cjs` first wrote the v110 claims sheet into the weekly
block. (1) `qa/smoke_wk.cjs` check 28 accepted a written claim only if it was forced or a gain under
`src/engine.js` `draftEV`, whose EV is xp5 × P(start) — five gameweeks (CLAUDE.md C5). v110 law §1.2 fixes the
Draft objective to the re-draft, GW20, read from `league.drafts` (§7.12), and the claims sheet (§5 B7, parity 13/13
lines against golden) ranks claims to that horizon. On 26 Sep's block the five-week view called seven of thirteen
sheet lines "no gain" — Hill for Bogle −8.91, Mainoo for Janelt −11.28 — every one a positive gain to GW20 under the
engine that ranks them. The check was measuring the wrong horizon, and would have failed every sheet the spec asks
for. (2) The Draft solve's pairs included Mainoo (status d, 75%), and the sheet's backup search could pick him again
once removed as a first choice: nothing between the solver and the page applied CLAUDE.md D2 ("any flag → the
recommendation touching that player is re-evaluated before anything else"), which check 28 enforces as status "a".
CAUGHT: 27 Sep 2026, the first dry run of `pipeline/weekly.cjs` on the 26 Sep block and plan (hash
d812652812be50a7): eight conflicts printed, seven of them the horizon, one the flag.
RULE: a check on a decision uses the horizon the law gives that decision. Check 28 now measures the gain with
`src/mc_engine.js` from the next gameweek to the Draft horizon, still requires every incoming player to be status
"a", still names every shortfall on screen, and prints the five-week engine's disagreements rather than hiding them.
It gained two guards the old check never had: the written claims must be the claims sheet line for line, and the
weekly block, the plan and the baked data must share one content hash, so a stale block is red instead of audited.
Flags are handled before the sheet is built: `buildClaimSheet(…, { fitOnly: true })` holds a flagged player back as
first choice and as backup and returns him in `held` with his status; the default path is unchanged, so parity stays
51/51. `data/weekly.js` and `data/pre.json` make the same call, so the two sheets cannot differ. The fallback path gets
the same discipline: the optimiser's no-wildcard week is written only when it passes every hard rule the app
enforces on a written fallback (the Konsa rule, two incoming per club, buys fit and starting, captain and vice in the
app's eleven, bank not negative), otherwise the app's rule-bound C2 protocol is written and the block says why.
TEST: `node qa/smoke_wk.cjs` check 28 on the written block; `node qa/parity.cjs` 51/51 with fitOnly added; the 26 Sep
dry run: twelve claims, Mainoo held back ("d 75%"), zero conflicts, and the fallback switched to the C2 protocol
because the optimiser's no-wildcard week sold Shaw, whom the Konsa rule protects.

### E-123 · v110 · the suites' top-level-function scanners read the ported engine's inner functions as module scope
CAUSE: `qa/mc_full.cjs` and `qa/components.cjs` find "every top-level function" in the assembled file with one
regex, `^(?:export\s+default\s+)?function\s+NAME\s*\(` on multiline source — column 0, not scope. The D0
integration ships `src/mc_engine.js` verbatim (CONTRACT §2 item 3), and the kit writes its UMD factory's inner
functions at column 0: `clamp`, `poisPmf`, `poisTail`, `expFloorDiv`, `mulberry`, `rPois`, `rBinom`, `rNorm`,
`quantile`, `create`. In the assembled file they sit inside the wrapper function and the factory, so they are not
in module scope, and the source may not be re-indented because verify.sh I8 holds it byte for byte. mc_full asserts
that every extracted name is a function in the evaluated module ("mc_full-no-extracted-name-is-missing-from-the-
evaluated-scope") and then fuzzes each one; eight of the ten are nowhere at module scope (`clamp` and `quantile` are
found only because `src/engine.js` declares its own), so the suite would have gone red on an app that is correct,
and would have fuzzed `null`.
CAUGHT: 27 Sep 2026, D0 integration, before any gate run: a replica of mc_full's extraction and evaluation on the
first assembled file listed 259 names with 8 missing from module scope; with the MC ENGINE block left out of the
scan, 249 names and 0 missing. mc_full itself was not run by the integration agent (the orchestrator runs it).
RULE: a scan for top-level declarations is a scan of top-level code. Both scanners now blank the `// MC ENGINE —
START` … `END` block (one wrapper, verbatim source, no module-scope declarations by construction) before they
extract names; nothing else about either suite changed. A future block that ships a module inside a wrapper is
added to the same exclusion, never re-indented to dodge the regex.
TEST: `qa/components.cjs` 153/153 on the integrated file; mc_full's extraction reproduced out of the suite (249
names, 0 missing); the orchestrator's `qa/mc_full.cjs` run is the gate.

### E-116 · v110 · the Odds tab would have named a price the manager typed as a bookmaker's goal and clean-sheet price
CAUSE: the ported engine tags a match's goals by where they came from — `lambdas(...).src` is "odds" for a baked
match price (the INTEL row carries `from: "odds"`), "market" for anything else in its MARKET table, "model" otherwise.
A price the manager adds on the Odds tab reaches that table through `setMarket` as `{ xg }` with no `from`, so the
engine tags it "market", the same tag as the baked goal and clean-sheet anchors. The kit's vOdds (ui.js 320–332, the
executable spec for this tab's copy) maps "market" to "bookmaker goal and clean-sheet prices", so a straight port
names a match price the manager typed himself as a goal or clean-sheet price from a bookmaker. That is one wrong
label next to a number he is about to act on, and the "your price is active" note depends on the same knowledge.
CAUGHT: 27 Sep 2026, building D4, before any build: tracing an override through `setMarket` and `lambdas` while
writing the round trip in qa/mc_render.cjs.
RULE: provenance comes from the store that holds it. A match either of whose sides carries a price in
`ctx.state.market` is labelled "bookmaker match prices, added by you", whatever the engine's tag (`mcOddsRows` in
src/mc_ui.jsx). The engine's tag decides only for the baked prices. The engine is not changed: `src/mc_engine.js`
ships byte for byte (verify.sh I8).
TEST: `qa/mc_render.cjs` "trip-first-paint-names-the-price-as-yours-and-shows-its-goals". The apply button's own
onClick writes both sides through an App-equivalent `on.market`, and the next first paint must carry that label.
Mutation: labelling from the engine's tag alone (`const src = L.src`) → 64/65, red on that check.

### E-117 · v110 · the kit's Review copy carried two Draft league facts as prose
CAUSE: the kit's vReview (ui.js 333–356) is the executable spec for the Review tab's copy, and it writes two facts
about the Draft table as fixed words. The no-win note says points scored "sits in the bottom two of the league". The
bench note says "In a head-to-head league decided by two points twice already, that is the whole season". Both were
true of the table the day they were written, and neither is derived from it. Ported verbatim, both go false the
first week the table moves. This is the class spec §1.7, §6 and §7.6 forbid ("seven points off the lead" when the
gap was eight), and E-084 / E-094 caught the same class in tests.
CAUGHT: 27 Sep 2026, building D5, reading vReview line by line before porting its copy.
RULE: a league fact in copy is computed at render time or it is not written. The no-win note quotes the manager's
points scored and their rank among the league's points-for, both read from `MC.draft.standings`. The bench note
counts the losses by `MC_UI_CFG.closeLoss` points or fewer from the review rows. The threshold is a definition, stated
as a number, not a fact about the season. The free-transfer bank the Classic note quotes is `PLAN.replay`'s
`ftBefore` for the next gameweek, never the solver's field or the bake's.
TEST: `qa/mc_render.cjs` "review-league-facts-in-the-notes-are-computed-from-the-table-(E-117)" asks for the notes
with the conditions forced, then again on a table where the manager's points-for is moved to the top; the quoted
rank must follow (rank 7 of 8, then 1 of 8). "review-the-free-transfer-bank-quoted-is-PLAN.replay's-and-follows-it"
moves the replay's bank and the note must follow. Mutations: the kit's "bottom two" prose → 64/65; the bank read from
`MC.classic.ftNext` → 64/65. Each is red on its own check.

### E-112 · v110 · two suites read the plan tab's old primary section as if it were always open
CAUSE: v110 §5 D2 makes the solved Classic plan (`plan-solved`) the plan tab's PRIMARY, so Transfers (`plan-tx`) is
closed on first paint. Two suites assumed the old primary. `qa/smoke.cjs` typed its own copy of PRIMARY with
`plan: "plan-tx"`. `qa/smoke_wk.cjs` read `plan-tx`'s innerText straight after opening the tab, without opening the
section. A closed Section renders no body, so the check "sells … are unavailable and say so" then read only the
title. It went red on a panel that does name the status once opened. A suite that reads a section's text without
opening it is testing the open/closed state, not the copy.
CAUGHT: 27 Sep 2026, building D2. The pre-migration `qa/smoke_wk.cjs`, run against the new build in a scratch copy
of the tree, gave 36/37: "Brobbey is sold on a status of d and the panel does not say so". The migrated check gives
37/37 on the same build.
RULE: a suite that reads a section's text opens it first and waits for its body to show. It never relies on which
section is PRIMARY. A suite that pins PRIMARY changes with the app's table in the same change.
`qa/components.cjs` already reads PRIMARY out of the assembled file.
TEST: `qa/smoke_wk.cjs` 37/37. It clicks `sec-plan-tx` when that section is closed, then waits for
`[data-section="plan-tx"] .sec-b` to show text. Only then does it read the panel, so a panel that never opens
times out instead of passing empty. `qa/smoke.cjs` 62/62 with `plan: "plan-solved"`, "every tab first paint opens
exactly its PRIMARY". `qa/components.cjs` "D2-first-paint-opens-the-solved-plan-first-and-leaves-transfers-closed-…".

### E-118 · v110 · the Command and Plan tabs show Classic figures with no game named in the row, its section or its tab (§1.1, Part N3)
CAUSE: v110 §1.1 and Part N3 say every number the app shows is labelled with its game. The repo's own stat rows
predate that law. The Command tab's first section, "Where the season stands" (`cmd-stand`, open at first paint on the
first tab), lists overall rank, season points, the last gameweek's points, points left on the bench and squad value.
All five are Classic, and neither the rows, the section title nor the tab ("Now") names the game. "What the engine
checked" (`cmd-checks`) adds two more, flags on the fifteen and free transfers. The Plan tab's older sections
(`plan-tx`, `plan-wc`, `plan-opts`, `plan-xi`, `plan-time`, `plan-fb`) carry sixteen more rows the same way. The
port's own panels are labelled: the solved-plan strip sits under a Classic tag, and every Draft figure sits on the
tab named Draft. No figure is summed or compared across the games, so no number is wrong. But both games score
"points", and a manager reading the first tab cannot tell from the page which game a number belongs to. That is
the confusion the law exists to prevent.
CAUGHT: 27 Sep 2026, porting the kit's separation group (qa.js 89–93 and 273) as `qa/mc_separation.cjs`. The suite
resolves each stat row's game from its own text, the nearest heading above it inside its section, a `data-game`
attribute, or the tab it sits on. Five rows at first paint and 23 with everything open resolve to no game. Every
strip stat resolves to exactly one.
RULE: a stat row or strip cell names its game in its own text, in a heading above it inside its section, or
through the tab it sits on. It is never left to the reader to infer. A section that shows one game's figures
carries a Classic or Draft tag in its first line, as `plan-solved` does.
TEST: `qa/mc_separation.cjs` "every strip stat on the … is labelled with exactly one game" is armed on the landing
card and the Command, Plan and Draft tabs, at first paint and with everything open. Its mutation, the Plan strip
without its tag, goes red. The row count is printed by "no stat row or strip cell names both games at once (… 5 at
first paint, 23 with everything open — ERRORS.md E-118)", but it does not fail the suite yet. The fix is in
`src/ui.jsx` (TabCommand's `cmd-stand` and `cmd-checks`, and TabPlan's older sections), which the E1 item may not
edit. Open. Once each of those sections carries a Classic tag in its first line, the count reaches zero and the
check is armed as `unlabelled.first === 0 && unlabelled.open === 0`.

### E-113 · v110 · smoke_wk read the Draft tab's old primary, and the free-agent panel's first rows by index, as if neither could move (recurrence of E-112's class)
CAUSE: v110 §5 D3 makes the Draft claims sheet (`df-claims`) the draft tab's PRIMARY, so the app's own claim search
(`df-waivers`, now titled "Quick check: the app's own claim search") is closed on first paint. `qa/smoke_wk.cjs`
waited twice for "waivers process" in `df-waivers` straight after opening the tab, without opening the section, and a
closed Section renders no body. The same change puts the ported engine's ranking to the Draft horizon first in the
free-agent panel, with the phase-aware "how to get him", and keeps the app's own five-week rows behind the
`df-pool-app` reveal (§1.4: the proven answer shows, the repo's stays as a labelled Reveal). Check 34 read every
`.row` in `df-pool` by position, so the first twelve rows it compared would have been the new ranking's. E-112 wrote
the rule ("a suite that reads a section's text opens it first") and applied it to the plan tab only; the two Draft
reads in the same file still relied on which section is PRIMARY.
CAUGHT: 27 Sep 2026, building D3. The unmigrated `qa/smoke_wk.cjs`, run from a temporary copy against the new build,
gave 29/37. The draft wait timed out in both page passes, so eight checks read a page that never finished opening.
Four are the Draft checks (28, 34, 35 and 36). The other four are the deadline, sells, captain and timing checks,
which share the first pass's session with the draft tab. The migrated file gives 37/37 on the same build.
RULE: every read of a Section in a browser suite opens it first and waits for its body, whichever section is PRIMARY.
A read of rows inside a panel is scoped to the element that owns them, a data-testid, never to the section's first
N `.row` elements, because a panel can gain a table above them. A suite that pins PRIMARY changes with the app's
table in the same change.
TEST: `qa/smoke_wk.cjs` 37/37. In both page passes it clicks `sec-df-waivers` when that section is closed, then waits
for "waivers process". Check 34 opens `rev-df-pool-app` and reads only `[data-testid="df-pool-app"] .row`, in order.
`qa/smoke.cjs` 62/62 with `draft: "df-claims"`. `qa/components.cjs` has two matching checks,
"D3-first-paint-opens-the-claims-sheet-alone-and-keeps-the-app's-own-search-closed-as-a-quick-check" and
"D3-free-agents-rank-to-the-horizon-with-how-to-get-him-and-keep-the-app's-own-rows-behind-a-reveal". The second one
counts the reveal's rows against `draftPool(ctx)`.

### E-119 · v110 · the committed refresh workflow could never have started, and the check it was validated with could not see why
CAUSE: the v89 `.github/workflows/refresh.yml` (committed in baac4bc) set `LOGS: ${{ runner.temp }}/logs` and
`HELPERS: ${{ runner.temp }}/helpers` in the job-level `env:`. GitHub provides only the github, needs, strategy,
matrix, vars, secrets and inputs contexts there; `runner` exists from the steps on. A workflow that names a context
where it is not available is rejected when it is loaded, so the first scheduled morning after a merge to main would
have failed before any step ran, and the failure-issue step, being a step, would not have run either: a red badge
and nothing else, which is the muted failure the file's own header was written to prevent. The v89 validation was
`python3 -c "import yaml; yaml.safe_load(...)"` (E-077's TEST). That checks YAML syntax, not the workflow schema or
where each context may be used, and it printed nothing wrong for the invalid file.
CAUGHT: 27 Sep 2026, v110 E7, before the rewrite: actionlint 1.7.12 (installed into a scratch folder from PyPI's
actionlint-py, not a project dependency) on the committed file reports `context "runner" is not allowed here` at
lines 65 and 66; the same file passes `yaml.safe_load`. main carries no workflow, and a schedule runs only on the
default branch, so it never ran.
RULE: a workflow file is validated with actionlint, which also runs shellcheck on every `run:` block;
`yaml.safe_load` is the first line of that check, never the whole of it. A path under the runner's temp folder is
set by a step through `$GITHUB_ENV`, never in the job's `env:`. A `run:` block is executed once before it is
trusted: the E7 rewrite was rehearsed step by step, with its own text extracted from the YAML, in a scratch copy of
the tree.
TEST: actionlint over the rewritten `refresh.yml` with shellcheck on: 0 findings (the first draft had one, SC1087,
fixed); `gate.yml` 0 schema findings (shellcheck's one info-level SC2012 in its Playwright step predates this item
and is left alone); the v89 file 2 errors. No repo suite runs actionlint yet: it is a Go binary and the project
takes no new dependency without a decision, so the rule is held by practice until `gate.yml` gains a step for it.
This entry names that gap rather than calling it closed.

### E-120 · v110 · the kit's deadline board draws its chalk circle through the countdown, and a suite pinned 26 hours out could never see it (D7)
CAUSE: the kit's styles.css draws the Today board's big circle as `.board:before` (240px, `right:-120px;top:-120px`,
a 2px chalk border), and sets the countdown beside it in `.board .big` at `clamp(2.6rem,11vw,4.6rem)` with no width
limit. So the circle's clipped box, the board's top-right 124px, overlaps the countdown whenever the countdown text is
long, and at 390 that means any reading with a two-digit hour and a two-digit minute: roughly half the hours of any
gameweek. Every browser suite pins its clock 26 hours before
the deadline, where the text reads "1d 2h 0m", one of its narrowest forms. The kit is the executable spec for Today's
layout, so a verbatim port would have shipped a D7 breach that no existing suite could see.
CAUGHT: 27 Sep 2026, E5/D7, before the Today board landed. The board was transplanted from the kit's stylesheet into
the app with the snapshot's own fixtures (`python3 qa/browser.py --mutate kit-board`), and the countdown was also
measured on a kit-faithful scratch page (Chromium, sandbox fonts). At 390 the pinned "1d 2h 0m" ends at x 219.4,
clear of the circle's box, which starts at 252. "1d 23h 59m", "3d 12h 30m" and "6d 23h 59m" all end at 267.9, and
"12d 22h 10m" at 292.2, and every one of them crosses; "5d 18h 0m" (243.7) and "2d 3h 4m" (219.4) clear. The stroke
itself crosses the text too, not just the box. At 320 even "1d 2h 0m" crosses. In the app on the long clock,
"21d 16h 29m" crosses at 390 and at 320, in both schemes. Nothing shipped: no decorative line renders in today's
build.
RULE: no decorative line's box intersects a text node's client rect, at 390 or at 320. On Today this is measured
again on the long clock, one minute after the previous deadline, where the countdown is at its widest, because the
pinned clock shows its narrowest form. A port of the kit's board keeps the countdown's box clear of the circle's
box, by limiting the countdown's width or by moving or shrinking the circle. It is measured by the suite, not judged
by eye.
TEST: `qa/browser.py` checks `browser-d7-<tab>-<scheme>-chalk-lines-clear-of-text-at-390/-320` on every tab, and
`browser-d7-command-long-clock-<scheme>-chalk-lines-clear-of-text-at-390/-320`. Decorative lines are found by class
and as every empty-content ::before/::after that paints a border or background. `--mutate kit-board` is red at 320
on every tab and on the long clock at 390 and 320. `--mutate chalk-cross` is red at 390. Today, with no decorative
line in the build, the check prints a SKIP with its reason and runs the moment one renders.

### E-122 · v110 · copy said "seven points off the lead" when the gap was eight (spec §7.6)
CAUSE: the v109 Today copy wrote the Draft league's gap to the leader as prose. It was true of the table the day it was
written, and a table moves every gameweek while prose does not, so it read "seven points off the lead" when the gap was
eight. The class is E-117's (two Draft league facts in the kit's Review copy) and, in tests, E-084's and E-094's.
CAUGHT: spec §7.6, carried into v110 as a required entry, and checked on 27 Sep 2026 while porting the kit's vToday
(v110 §5 D1): a grep of this file found §7.6 cited only as a class inside E-117, with no entry and no test of its own.
On the baked table of 27 Sep the gap is eight again (Yoh-Nited on 4 league points, the leader on 12), which is the
number a typed "seven" would have kept printing.
RULE: a league-table figure in copy (a position, a points total, a gap to the leader, a lead over second) is computed
from the table when the panel draws and is never written as prose. On the landing card and the Command tab it comes
from one helper, `draftTableView(MC)` in `src/ui.jsx`, reading `MC.draft.standings`: the position is the table's own
rank, the gap is the rank-1 entry's league points minus the manager's, and the top-of-the-table and level cases are
worded by the same computation. The Classic rank move on the Command tab is read from `MC.classic.gws` the same way.
TEST: `qa/components.cjs` "D1-E122-every-league-table-figure-on-the-landing-and-the-Command-tab-is-read-from-the-table-and-moves-with-it"
renders the landing's Draft panel and `cmd-last`'s table row on the baked table and then on three moved copies of it
(the leader three points further on, the manager's rank swapped with third, the manager top by two). Each render must
carry the moved figure and not the old one: «7th of 8, 8 off the lead» on the baked table, «1st of 8, top of the table,
2 clear» on the last copy. "D1-cmd-last-reads-each-game's-last-gameweek-from-the-baked-block-and-moves-with-it" moves
the last Classic gameweek's score and average and requires the copy to follow. Mutation: the gap typed as
"7 off the lead" → 237/238, red on the E-122 check alone.

### E-114 · v110 · three browser checks read the landing card as if only the app's own search could fill it (recurrence of E-112's class)
CAUSE: v110 §5 D1 makes the landing card show the solved plan's first week whenever `PLAN.plan` exists, `PLAN.hash`
equals `PRE.hash`, that week is the snapshot's next gameweek and its deadline is still ahead. The app's own card
(`buildPlan`) now answers only when that plan is set aside. Three browser checks were written when the app's own search
was the only thing the landing could show. smoke's "C1-flagged-player-is-absent-from-the-recommendation" lifts one flag
in the snapshot and expects the landing to name that player; the solved plan is fixed at build time and does not move
with the snapshot's flags, so the control half could no longer pass on a correct app. smoke_wk's check 13
"captain-in-the-xi-on-the-wildcard-path" expects the landing to name the app's own wildcard captain. smoke's
"locking-the-premiums-changes-the-landing-fifteen-and-keeps-a-captain" compared the app's own unlocked fifteen with the
locked one. A fourth suite, `qa/buttons.cjs`, resolves the landing's names against the fifteens the app's own engine can
show, and the solved fifteen carries a web_name ("Thomas") that two elements share.
CAUGHT: 27 Sep 2026, building D1. The pre-migration `qa/smoke.cjs`, run from a temporary copy against the new build,
gave 61/62, red on "control with the flag lifted names him = false; shipped names him = false" (subject Semenyo). The
pre-migration `qa/smoke_wk.cjs` gave 36/37, red on check 13 ("captain Groß … the landing card does not"). buttons.cjs's
resolver, replayed in Node on the solved fifteen, leaves "Thomas" unresolved without the plan's ids and resolves all
fifteen names to the plan's own ids with them; buttons.cjs itself was not run (not permitted in this item).
RULE: a browser check that reads the landing names the card it expects, by `data-plan="solved"` or `data-plan="app"` on
`.landing`, and asserts that card's property. The app's own card is reached with the one setting that sets the solved
plan aside and leaves the app's own engine untouched: a match price typed on the Odds tab (`state.market`, which
`src/engine.js` never reads). A check migrated this way keeps every property it had, never a weaker comparison, and the
solved card gets its own, stronger assertion.
TEST: `qa/smoke.cjs` 64/64. "C1-flagged-player-is-absent-from-the-recommendation" and a new app's-own half of
"C1-flagged-player-is-never-captain-nor-vice" run on pages opened with the app's seeded state plus one typed price, and
both pages must read `data-plan="app"`. The new "C1-the-solved-landing-names-only-unflagged-players-and-a-new-flag-on-one-sets-it-aside"
requires the solved card exactly when the data says so, every player it recommends unflagged and named on it, and a
flag on its vice to hand the card to the app's own search without naming him. "locking-the-premiums-…" also reads the
app's own unlocked card and requires the lock to set the solved card aside. `qa/smoke_wk.cjs` 37/37: check 13 asserts,
on the solved card, that PLAN week one's captain is named, sits in PLAN week one's eleven and in this engine's `bestXI`
of that fifteen, and keeps today's assertion on the app's own card read with a typed price; checks 15 and 18 add the
solved captain, fifteen and vice to the recommendations they hold to the flag rule. `qa/buttons.cjs` prefers the plan's
first-week ids when it resolves a duplicated name.

### E-127 · v110 · E-118 closed: the Plan tab's six older sections name their game, and the check that only counted now fails
CAUSE: the wave logged E-118 open because `qa/mc_separation.cjs` could print how many stat rows carried a number and
no game (5 at first paint, 16 with everything open) but was not allowed to fail on it: the fix sat in `src/ui.jsx`,
which the suite's author did not own. The Command tab's two older sections were tagged Classic by the Today item; the
Plan tab's six (`plan-tx`, `plan-wc`, `plan-opts`, `plan-xi`, `plan-time`, `plan-fb`) were not.
CAUGHT: 28 Sep 2026, reading the full-gate log after the wave landed: the count still stood at 16 with everything
open and the entry was still open.
RULE: a section that shows one game's figures carries that game's tag in its first line, and the count of unlabelled
rows is an assertion, not a report. Each of the six sections now opens with a Classic line that names what it shows
and carries no figure, so no copy can drift; the check is armed as `unlabelled.first === 0 && unlabelled.open === 0`.
TEST: `node qa/mc_separation.cjs` 31/31, the count 0 at first paint and 0 with everything open; removing the
`plan-time` line from a copy of the source turns the armed check red ("0 at first paint, 5 with everything open").
components 252/252, mc_render 65/65, visual 42/42 and unit_engine 272/272 on the rebuilt page. The browser suites run
in the gate that follows the refresh, since the solver was using the machine when this was committed.

### E-128 · v110 · the kept plan reported the gap of the solve that produced it, though a sibling solve of the same problem had proved a tighter bound
CAUSE: `pipeline/plan.cjs` keeps the best plan by objective among the main solve, the long solve and the timing file's
"wildcard now", and copied the gap of whichever solve won. Those three are one integer programme: `classic()` with its
default arguments. A dual bound proved by any of them bounds the best plan of all of them, so the winner's honest gap
is the tightest bound over its own objective, not its own solve's clock-limited gap. On the 28 Sep refresh the three
solves gave objectives 671.63, 672.02 and 673.06 at gaps 4.4%, 1.0% and 5.8%. The best plan (673.06) came from the
solve with the loosest gap, and reported as it stood it would have failed the 3% ceiling (§7.9) while being provably
within 0.84% of the best possible, by the long solve's bound (672.02 × 1.01 = 678.7).
CAUGHT: 28 Sep 2026, reading the solve logs during the second refresh: a timing solve with the best incumbent and a
5.8% gap was about to become the kept plan.
RULE: each solve proves bound = objective × (1 + gap). The kept plan's gap is min(bound) over the solves whose
recorded `params` equal the kept plan's (checked, never assumed), divided by the kept plan's objective, less one. It is
never tighter than that bound and never looser than the kept solve's own gap; `gapOwn`, `gapFrom` and `gapBound`
record what supplied it. A solve with other parameters shares nothing. The 3% ceiling itself is unchanged.
TEST: `qa/plan_legality.cjs` "the plan's gap is no tighter than the tightest bound the raw solves prove", which
recomputes the floor from the raw solver files the plan names and fails on a missing file, a hash from other data or a
claim below the floor; its mutation (a gap of 0.00001) goes red. On the committed 27 Sep solver files the same plan
(weeks identical) is certified at 0.2467% by the long solve's bound instead of 0.4851% (41/41 on the old and the new
plan file); changing the long solve's `tau` in a copy makes `plan.cjs` fall back to the plan's own 0.4851% gap.

### E-129 · v110 · the 240 s timing solves stopped at 4% to 11% gaps on a changed input, and the gate never looked at the scenarios' proofs
CAUSE: `chip_timing(TL=240)` (the kit's setting) solves "now", "later" and "never" once each on a 240 s clock. On the
27 Sep input they proved to 0.49% (main plan) and optimal in 165 s ("never"). One player's price moved (Barry £5.6m →
£5.7m, which also moved the wildcard's £0.1m of headroom to nil) and two flags changed, and on the 28 Sep input the same
stages stopped on the clock: main plan 4.4%, "now" 5.8%, "never" 11.3% (883.78 against 892.26 the day before). Clean
re-solves on an otherwise idle machine proved the same problems within 0.4%: "now" in 247.5 s (900.83), "never" in
426.4 s (889.69), and the full problem at 0.22% in 474.3 s (903.39). Nothing in the gate read a timing scenario's own
gap: `plan_legality` held the kept plan to 3% and the timing block only for its shape, so a verdict built on an 11%
"never" would have shipped, with the timing note saying nothing about it.
CAUGHT: 28 Sep 2026, reading the solve logs during the second refresh, while a "now" incumbent at a 5.8% gap was
about to become the kept plan (E-128). Contention could not be separated from the clock: I had run builds and suites
beside the solves, but "later" ran through the same window and proved to 0.4% in 212.8 s, so the honest finding is
that 240 s is too short for these problems on this input, not that the machine was busy.
RULE: after `chip_timing`, any scenario above a 1% gap is re-solved with
`python3 pipeline/solve_scenario.py <now|later|never> 900 --gap 0.004` (idle machine, one scenario per core) before
`plan.cjs` runs; the script folds a result in only when its objective is higher and the input hash matches, and
re-reads the timing file just before writing, so two scenarios may run side by side. Solves run on a machine with
nothing else on it, and a suite is not started beside a time-limited solve.
TEST: `qa/plan_legality.cjs` "timing: 'later' and 'never' are each proven within the 0.03 ceiling", through one function
`timingProved` that the check and its mutation both call (the mutation, a "never" at an 11% gap, goes red); 43/43 on the
committed plan, 59/59 on the reference plan.

### E-130 · v110 · the calibration suite pinned the committed block's backtest to the kit's fixture to 1e-9, and the game revised its own data
CAUSE: `qa/calibration.cjs` (E-084's class again) ran the ported stage on a copy of `data/mc_data.json` and compared the
result with `qa/fixtures/v111_model.json`, the kit's output on the kit's own block, to 1e-9; and asserted the committed
block's stored backtest equal to the same fixture. That was true only while the committed block was the kit's. The game
revises finished matches' xG and other feeds after the fact: on the 28 Sep bake the four calibration factors were
unchanged (1.117, 1.076, 1.048, 1) but 27 of the 89 backtest leaves had moved by about 1e-4 (goals log-likelihood
−92.3523 → −92.3546, minutes Brier 0.130510 → 0.130509), so three checks went red on a correct refresh.
CAUGHT: 28 Sep 2026, the second full gate run: calibration 22/25 on the refreshed tree, everything else green.
RULE: a reproduction check runs on the input the fixture was made from. Every comparison with the fixture now uses the
kit's saved block, `reference/v111/app/data.json`, which never changes; the committed block is held to consistency
instead: its `model` must equal what the stage computes from that block (calib exactly, backtest within 1e-9, weeks the
block's own finished gameweeks), which a re-bake that skipped the stage, or a model calibrated on other data, cannot pass.
The drift against the fixture is printed as a NOTE, never asserted.
TEST: `node qa/calibration.cjs` 25/25 (0 of 4 factors and 27 of 89 leaves differ from the fixture, printed); on a copy,
corrupting the stored `points.all.rho` by 0.001 and changing a stored factor each turn the (b) check red on the named
leaf.

### E-131 · v110 · the timing verdict's "proved, but only just" branch omitted the tolerance the spec says to state
CAUSE: spec §5 D2 says the timing verdict states the solver's tolerance and calls the choice clear only when the gap
exceeds it. The copy has two "level" branches: one names the edge and the tolerance ("inside the tolerance of about N
points"), and the other, taken when the wildcard-now plan is proved ahead of every later week in objective space,
said "ahead of every later week in the proof as well, but only just" and then "treat the two weeks as level" with no
tolerance. Yesterday's numbers took the first branch. The 28 Sep numbers (now 903.39, later 901.52, edge 1.9 against
a tolerance of about 4; now's objective 677.53 above later's best possible 675.66) took the second, and the D2 check
reported "the tolerance, about 4 points" missing.
CAUGHT: 28 Sep 2026, the full gate: components 251/252.
RULE: every branch of the verdict states the edge and the tolerance; the test reads the tolerance from the plan, not from
the copy. The branch now reads "ahead of every later week in the proof as well, but only just: +1.9 against GW7, inside
the tolerance of about 4 points".
TEST: components D2 "the timing verdict says proved worse only on the objective proof and settled only beyond the
tolerance", 252/252, which reaches this branch on the shipped plan.

### E-095 · v110 · verify.sh derived the service worker's cache name from a hard-coded four-icon list (E-084's class), and the entry its own fix comment cites was never written
CAUSE: `qa/verify.sh`'s check `pwa-service-worker-precaches-this-build-only` recomputes the worker's cache name from the
shipped page, the manifest and the icons, exactly as `build.cjs` does. The suite hashed a typed list of four icon files;
`build.cjs` hashes every icon it writes. On 26 Sep the icon set grew from four files to eleven, the two derivations
disagreed and a correct build read red. A frozen list in a suite was standing in for what the build produces.
CAUGHT: 26 Sep 2026, commit 4f0606a (the contrast fix and the full icon set), the run after the icon set grew. The fix
comment in `qa/verify.sh` names this entry, and the entry was not written until now: a fixed error with no ledger line.
RULE: the list is read off `dist/` itself, every `icon*.png` and `icon*.svg` there, sorted, which is what `build.cjs` walks,
so a file added to the set is hashed by both sides or by neither. A fix comment that cites a ledger number is not done
until the entry exists: `qa/verify.sh` now has a reason to be read next to this one.
TEST: `bash qa/verify.sh` check `pwa-service-worker-precaches-this-build-only` (34/34 on the 28 Sep tree; the cache name
it recomputes equals the one in `dist/sw.js` over all eleven icons).
NUMBERING, for anyone reading the ledger in order: entries E-096 to E-111 and E-122 were reserved by the v110 spec's
section 7 order and by the agents that wrote them, and are appended in the order they were written, so the file is not in
numeric order. E-098 was never used. Nothing is missing, and nothing is renumbered, because an append-only ledger keeps
the numbers its commits already cite.

### E-132 · v110 · the plan's Reduce Motion rule left the press scale on every button
CAUSE: PLAN.md IOS27-12 says to add `.btn:active,.btn-sm:active,.tabi:active,.sec-h:active,.menu-i:active,.inp:active,.reveal:active{transform:none}`
inside `@media (prefers-reduced-motion: reduce)`. The scale it cancels is set by a base rule whose selector list also carries
`.mc-root button:active` (specificity 0,2,1), which matches every `<button class="btn">`; the plan's `.btn:active` is 0,2,0 and loses.
Measured in the sandbox WebKit on a copy of dist carrying the plan's wording, through the CSSOM route ios IOS27-12 uses, with Reduce Motion
emulated: the plan's rule left `matrix(0.97, 0, 0, 0.97, 0, 0)` on a pressed `.btn`; the shipped rule gives `none`. Nothing that shipped carried
the plan's wording.
CAUGHT: 28 Sep 2026, while writing the rule: the specificity of the two selector lists was compared, then measured with a probe. Not caught by a
suite, because the only check was written against the plan's wording.
RULE: an override of a state rule takes the specificity of the strongest selector it must beat (here the `.mc-root` prefix on every selector), and the
static check asks for a twin of equal or higher specificity for every base rule, never for a rule that merely has the same name.
TEST: visual `Reduce Motion: every :active press-scale rule has a transform:none twin of equal or higher specificity inside prefers-reduced-motion`
(11 press-scale selectors, 11 twins; with the plan's wording the same check finds 7 twins and names the four `.mc-root` selectors left without one) and
ios IOS27-12 `a pressed .btn is not scaled`.

### E-134 · v110 · the plan typed "mounts within 4 s" for a navigation that waits 3 s before it falls back to the cache
CAUSE: PLAN.md IOS27-17 and the ios check written from it asserted that `.mc-root` mounts within 4 s while `index.html` is held for 10 s. The
plan's own design is a 3 s race, so the answer that beats it cannot start before 3 s, and the cached shell then has to boot. The bound was a
number typed before anything was measured; the adversarial verifier of ios.cjs measured a controlled reload that opens straight from the cache
at 3.47 s in this sandbox, so 3 s + that boot is beyond 4 s for any correct worker, and a cache-first one as well. The check could not have
passed, whatever the worker did.
CAUGHT: 28 Sep 2026, by the verifier's measurement, before the worker was written. This is the first change this chain makes to a check, made
under the rule that a check may change only when it is proved wrong against its source, and the replacement asserts the same property at least as
strictly.
RULE: a time bound in a check is derived from the timer it tests plus a boot measured in the same run, never typed. Here the property is that the
page opens from the cached shell without waiting for the network: `.mc-root` mounts no earlier than `RACE_MS` (read out of `dist/sw.js`; the
network was still held), no later than `RACE_MS` plus the controlled-reload boot plus 1 s, and before the held response is released (read from the
server's own log). The boot is measured four times, twice before the held reload and twice after it, and the largest is used, because the pool runs three
WebKit contexts at once and the same reload took 1.3 s alone (standalone probe: prompt 1.34 s, held reload mounted at 4.35 s with the race at
3.01 s) and up to 2.9 s beside them. Every number is printed.
TEST: ios `IOS27-17 slow network: ... mounts from the cached shell after the race and before the held response is released, within race +
controlled-reload boot + 1 s`; with the race removed from `dist/sw.js` (the fetch awaited alone) the page mounts only when the held response is
released and the check is red.

### E-135 · v110 · the app wrote objects to a store Anthropic documents as text only, and every test double accepted them
CAUSE: `store.set` passed the raw state object to `window.storage.set`; Anthropic documents artifact storage as text only. Every double in this
repository (the harness's two, the webkit suite's, the dist shim) JSON-encoded whatever it was given, so a write the real store may refuse could
not fail here, and the read side returned an object where the real store returns `{ key, value: <string> }`. The doubles were written from what the
adapter did, not from what the platform documents, which is how the mismatch stayed invisible through every suite.
CAUGHT: 27 Sep 2026 by the iOS 27 research (plan IOS27-04), from the support page's own words; fixed 28 Sep. Found by reading the documentation,
not by a suite: no suite could have seen it.
RULE: a test double keeps the contract of what it stands in for, and refuses what the platform refuses. The harness's `window.storage` and the webkit
suite's now take text only, throw a TypeError on a non-string and count it on `window.__STORAGE_NONTEXT__`; `get` answers `{ key, value: <text> }`.
The app writes `JSON.stringify(value)` and reads a string with a guard (unreadable text or a non-object reads as null); an object an older build saved
still loads, and the harness seeds objects on purpose so every test that seeds state proves it.
TEST: smoke `IOS27-04-the-app-writes-text-only-to-window-storage-and-reads-its-first-save-back` and its two webkit twins (`IOS27-04-storage-window-storage-...`,
`IOS27-04-storage-localStorage-...`); ios `IOS27-04 shell A (strict text-only window.storage)`. With `store.set` passing the object again, smoke
counts the refused writes and goes red.

### E-136 · v110 · the dist storage shim reported success on a write that failed, and the app never looked at the result
CAUSE: `build.cjs`'s shim wrapped `localStorage.setItem` in a `try` whose `catch` was empty and then resolved `true`; `store.set` returned that
value, and the two save effects in `useBoot` ignored the promise altogether. A full store, Safari's private browsing and a sandboxed frame all throw
on `setItem`, so the app lost every change and showed nothing. Measured on the shipped dist before this change: with `setItem` throwing
QuotaExceededError, `await window.storage.set('k', {a: 1})` resolved `true`.
CAUGHT: 27 Sep 2026 by the iOS 27 research (plan IOS27-05), measured on the shipped dist; fixed 28 Sep.
RULE: a storage layer that can fail says so. The shim resolves `false` on a throw and keeps `{ name, message }` on `window.storage.__error`; `store.set`
resolves `{ ok, reason, mode }`; the app shows "Last change not saved (<reason>). Export now." until the next good write of that key, and, when the first
save of `mc_ui` does not come back on a read, "This copy is not saving on this device. Export before you close it." (`storeMode`, on `.mc-root` as
`data-store`). `navigator.storage.persist()` is asked for once, after the first save that was read back in local mode, where it exists.
TEST: ios `IOS27-05 dist shim: window.storage.set resolves false when localStorage.setItem throws QuotaExceededError`, `IOS27-05 a failed save shows
'Last change not saved (<reason>). Export now.'`, `IOS27-05 navigator.storage.persist() is called exactly once after the first save`, and shells B and C of
IOS27-04; with the shim's `catch` resolving `true` again the first two go red.

### E-137 · v110 · the visually-hidden recipe put the status region one pixel outside the viewport, and its sibling recipe for a file input left an unseen control with no edge
CAUSE: the one status region for IOS27-11 (`Announcer`) took its class from the recipe copied everywhere for screen-reader-only text:
`position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0)`. The `margin:-1px` moves the box to x = -1 from the left edge
of the page, so the element walk in qa/ios.cjs (the qa/browser.py walk, ported) read `div.vh[announce] left +1` as horizontal overflow on every
tab of every context. The same first draft made the file picker for IOS27-14 a 1px clipped `<input type="file">` inside its 44px label; under forced
colours the audit counted it as a control with no border or outline (2 of 231 controls), although nothing about it can be seen.
CAUGHT: 28 Sep 2026, by the first ios run against the behaviour work (76/78; the two reds were exactly these). Not caught by a static gate: nothing
read the rule.
RULE: a node that has to stay in the accessibility tree and off the screen is `position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;
clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap`, and never carries a negative margin or offset: the clip already hides it, and a negative
offset only moves it out of the page. A control a person is meant to use is not made invisible by shrinking it: the file input is laid over its 44px
label at full size with `opacity:0` (the label's border is the edge people see, `.filebtn:focus-within` its focus ring), so the tap lands on the input
itself, a screen reader gets a full-size frame, and the audits, which skip a control with no opacity, do not see a control with no edge.
TEST: components `IOS27-11-the-visually-hidden-rule-clips-to-one-pixel-and-has-no-negative-margin-or-offset-E-137` (red with `margin:-1px` restored,
proved on a mutated build) and ios `IOS27-01 ... no horizontal overflow by document width, strip scroll box or element walk` and `IOS27-13 forced
colours 'active' ... every control keeps a border or an outline` (78/78 after the change).

### E-138 · v110 · the word gates were counted with innerText, which a WebKit release moves, and the harness's own visibleText had no caller
CAUSE: Part G's landing (under 110) and tab (under 500) gates count words in `innerText`. Safari 27 changed `innerText` to keep the text of every
`<option>` inside a `<select>` (WebKit 175006854), so a count taken with it can rise by a whole option list on a WebKit update with no change to
what a person sees; measured here, appending a 200-option select moves Chromium's `innerText` count from 2890 to 3090 while the visible words move by
the one selected value. `qa/harness.cjs` exported `visibleText(page)` for exactly this and returned `innerText`, and nothing called it: the suites
that gate on words (qa/smoke.cjs at lines 182, 256, 310 and 1014-1039, qa/webkit.js at 164, 338, 408 and 958, qa/smoke_wk.cjs) each read `innerText`
on their own.
CAUGHT: 27 Sep 2026 by the iOS 27 research (plan IOS27-16), from the Safari 27 release notes; the ios suite already counts with a text-node walk.
RULE: a word gate counts what a person can see, from a walk over text nodes that skips `<style>`, `<script>`, `<template>`, `[hidden]` and aria-hidden
subtrees, nodes whose parent has no client rects or is not `visibility:visible`, and every unselected `<option>` (a visible select's selected option
counts once). `harness.visibleText(page)` is now that walk (text in one block container joined, each new block a new line, so it splits into the
same words) and `harness.visibleWords(page)` counts it. Measured through the harness in Chromium at 402x874 on the landing and all nine tabs,
first paint and every section open (18 readings), it equals the ios suite's counter on every one, and the 200-option fixture moves it by +1 where
`innerText` moves by +200. The thresholds are unchanged.
NOT DONE HERE: the gates in qa/smoke.cjs, qa/webkit.js and qa/smoke_wk.cjs still count `innerText`; they are outside this change's file list and are
named so they are switched to this walk (webkit.js has its own page shell and does not require the harness, so the walk has to be inlined there).
TEST: components `IOS27-16-harness-visibleText-walks-text-nodes-and-never-reads-innerText-E-138` (red when the function returns `innerText` again,
proved on a mutated copy) and ios `IOS27-16 parity` and `IOS27-16 stability`.

### E-141 · v110 · the "no FAIL" sweeps matched the word anywhere in a line, so the mutation proofs made CI red on every run
CAUSE: gate.yml's last step ran `grep -n "FAIL"` over the combined log, and refresh.yml's sweep did the same over its gate logs. The E1 suites prove
each check by mutation and print the check they turned red, `PASS mutation: … — red: FAIL <check> …`, so ten PASS lines carried the word. Every
suite step of fpl-gate runs #25 to #34 was green and the run was red on this step alone; refresh.yml could therefore never open its pull request.
qa/run.sh decides by exit codes, so it printed ALL PASS on the same tree: the two runners disagreed about what red means. The ledger described the
refresh sweep as `^FAIL ` while the shipped file was unanchored (a recurrence of E-081's sweep-scope lesson).
CAUGHT: 28 Sep 2026 by the v110 audit (findings F01, G-01, SEC-01), from the GitHub job log of run 36489278425.
RULE: one sweep, in one file: `qa/fail_scan.sh` matches only a line that starts with FAIL or TDZ FAIL, which is how every suite prints a failure, and
both workflows call it. A mutation proof prints `RED <check>`, never the word FAIL. The sweep proves itself before it runs.
TEST: `bash qa/fail_scan.sh --self-test` (a quoted FAIL inside a PASS line must not count; a line-start FAIL and a TDZ FAIL must), run by both
workflows before their sweep.

### E-142 · v110 · a rival manager's full name sat in fpl/CLAUDE.md, and the privacy suite only looked for key names
CAUSE: the Draft league row in CLAUDE.md named the league admin. qa/privacy.cjs scanned data, built files and fixtures for the personal-name KEYS
(`player_first_name` and the rest), never for name VALUES, and never prose, so a name typed into markdown passed it. The repository is public and
the file is served, so the name is in the history of `main` and the branch from the commit that added it; removing the line does not remove that.
CAUGHT: 28 Sep 2026 by the v110 audit (P-04, F-01, SEC-03).
RULE: no rival's name in any tracked file, prose included. The line now says "the league's own admin entry". The privacy suite reads every rival's
first and last name from the raw feeds at run time (they are ignored by git, and the names are never written down) and searches every tracked text
file for each full name, word-bounded; the manager's own name and names that are part of a team label are left out. On a checkout without the
feeds (CI) it says plainly that the by-value scan did not run. Purging the name from history (a rewrite of a public `main`, or a GitHub support
request) is the manager's decision and is not done here.
TEST: privacy `no rival manager's full name, read from the raw feeds, appears in any tracked file` (red on the old CLAUDE.md line: it found it there
and, before the word-boundary and team-label rules, in 70 more files) and `mutation: a name from the feeds planted in prose is found`.

### E-143 · v110 · the minutes tail condition scored every thin row against gameweek zero, and its test could only agree with itself
CAUSE: minutesPromotion built each thin row's features with `intOf(panel.nextEvent, 0)`, but minutesPanel carries no nextEvent, so the target
gameweek was 0 and the days-since-last-start feature was wrong. On the 1 Oct snapshot the worst thin row (Fatawu) read 0.4967, under the 0.50 limit,
so the logistic was reported ELIGIBLE; scored for the real next gameweek it is 0.6273 and the tail condition fails. Nothing in production moved:
MINUTES_PRODUCTION_ROUTED is false, so P(start) was and is the Laplace rate. The unit check compared the function's fields with each other
(`t.ok === (t.max <= t.limit)` and so on), so it held whatever the function computed. E-087's wording ("eligible") rested on the wrong number.
CAUGHT: 28 Sep 2026 by the v110 audit (G-11).
RULE: the target gameweek comes from the snapshot's next_event (or the event marked is_next), as minutesModel uses ctx.nextEvent. A check on a
derived figure needs an oracle outside the function: the worst row's raw probability must equal minutesModel's pModel for the same player on a
context built from the same snapshot, and the limit is the literal 0.50 the ledger names. E-087 stands corrected by this entry: the logistic is not
eligible on this snapshot.
TEST: unit_engine `LIVE-F4-the-tail-condition-binds-on-the-raw-probability-of-a-thin-row` (with the gameweek-zero line restored the promotion reads
0.4967 against minutesModel's 0.6273 and the oracle disagrees, proved on a scratch copy).

### E-144 · v110 · the Chips, Rivals and older Plan panels spoke for the app's own fifteen while the landing spoke for the solved plan
CAUSE: the landing card shows the solved plan when its hash matches (D1), but the Chips tab, the Rivals tab and the Plan tab's wildcard fifteen,
priced options, best eleven and timing sections were built on buildPlan, the app's own quick model. On 28 Sep the phone named Saka as captain on
the landing and Groß on Rivals, gave the wildcard's worth as 13.7, 1.9 and 136.4 in three places, and said Bench Boost and Triple Captain "wait for a
confirmed window" while the plan played them in GW7 and GW8. The Draft head-to-head showed the phone's 400-draw check, not the 30 000-draw result baked
into the build. Squad, Rivals and Chips named no game on their figures, and the separation suite never rendered them.
CAUGHT: 28 Sep 2026 by the v110 audit (F-02, F-03, F-05, F-06).
RULE: one test decides whether the solved plan stands (landingPlanView), and every surface that shows a fifteen, a captain or a chip verdict follows
it. Where the plan stands, the Rivals checks read its fifteen, buys, captain and vice; the Chips tab and the four older Plan sections open with one
line naming the plan's chips and captain and calling what follows the app's own quick model; the Draft head-to-head shows the baked result when it
was made on this build's data for the next gameweek, with the phone's check behind a reveal. Each section on Squad, Rivals and Chips carries a
Classic tag in its header.
TEST: mc_separation renders Squad, Rivals and Chips (seven surfaces) with the unlabelled count armed over all of them.

### E-145 · v110 · the in-app refresh let a web-search reply move the official deadline and any price, and showed it as fact
CAUSE: applyRefresh accepted any now_cost from 30 to 250 and replaced the next event's deadline_time with any string Date.parse read. Run in memory
on the 1 Oct snapshot, a reply two hours out moved the deadline the whole app counts down to, and a reply cutting a premium by £6.0m was applied;
the message said only "Applied 1 update". The refresh's job (D4) is flags and prices; the deadline belongs to the official snapshot.
CAUGHT: 28 Sep 2026 by the v110 audit (SEC-02).
RULE: a refresh never changes the deadline: a reply within 15 minutes of the official one is a confirmation, anything further is skipped with its
reason. A price may move at most £0.3m per refresh; a larger move skips that one field and the rest of the reply still applies. Every patched
player carries refresh_src "model", the refresh record carries src "model", and the message says the values came from a Claude web search,
unverified, and that the deadline is never changed.
TEST: unit_engine `REFRESH-applyRefresh-keeps-the-official-deadline-and-bounds-a-price-move-SEC-02` (red on the old function: the deadline moved
to 14:30 and the price to 56).

### E-146 · v110 · every screen said v89, and the version check compared two readings of the same number
CAUSE: package.json stayed at 89.0.0 through the v110 work, so the header, the page title and the service-worker cache name said v89. verify.sh
I6 compared APP_VERSION with package.json, which build.cjs derives it from, so it could not disagree; and it decided by grepping "dist stamped",
which it printed whether or not the versions matched.
CAUGHT: 28 Sep 2026 by the v110 audit (F05, F-08).
RULE: the version a build ships is checked against an independent source, the version the weekly block was written for (data/weekly.js), and
the check decides on its own verdict, not on a phrase it always prints. package.json is 110.0.0.
TEST: verify.sh `app-version-stamped-and-equals-package-major` (red with package.json at 89.0.0 against weekly version 110).

### E-147 · v110 · the spoken refresh message printed "[object Object]" when handed a value that was not text
CAUSE: refreshMessage (IOS27-11, the status line a screen reader speaks) built its text with String(err) and "GW" + gw, so an error object or a
non-numeric gameweek came out as "[object Object]" or "GWundefined". Nothing in App passes such values today; the fuzzer does, by design.
CAUGHT: 1 Oct 2026 by mc_full P07 in the first gate run on the v110 tree (3 of 3000 cases).
RULE: a message slot accepts a string or an Error as its reason and a whole positive number as a gameweek, and leaves out what it cannot say.
TEST: mc_full P07 (302/302 at 3000 after the fix).

### E-148 · v110 · the slow-network mount bound used a fixed 1 s slack over boot readings that vary by more than that
CAUSE: IOS27-17 bounds the mount from the cached shell at race + the largest of four controlled-reload boot readings + 1 s. The held reload's own boot
is not one of the readings. On the 1 Oct release run it mounted at 6.32 s against a 6.11 s limit (readings 1.73 to 2.11 s); run alone twice
straight after, it passed with readings 1.67 to 2.55 s. The property it exists for held every time: mounted after the 3 s race and seconds before
the held response (11.59 s). A bound tighter than the noise of the thing it measures fails on load, not on a defect.
CAUGHT: 1 Oct 2026 by `qa/run.sh --release` (ios 77/78).
RULE: a timing bound carries the noise measured in the same run. The slack is 1 s plus the spread of the run's own four boot readings, and the
detail prints it. The ordering checks (after the race, before the release) are unchanged and are the ones that would catch a worker that waits for
the network.
TEST: ios IOS27-17 (78/78 three times after the change, once inside the full release gate).

### E-149 · v110 · the first attempt at "wildcard as late as possible" edited the reference's solver and did not converge
CAUSE: the request was a fourth timing scenario, the first wildcard in the last week before set one expires (GW19). The optimiser plans the first
eight weeks week by week and holds the squad after that, and a chip cannot be played in a held week, so solve.classic cannot place a wildcard there.
The first attempt added `wc_at` and `detail` arguments to classic() and opened all fourteen weeks. Two things were wrong. classic() is the
reference's, byte for byte, and qa/plan_legality.cjs checks it; the edit would have turned that check red (found by re-reading the rule, not by a
suite). And the wide solve did not converge: the scenario and its wildcard-free base each ran 1800 s on an idle machine and stopped at gaps of 3.1%
and 4.9%, with incumbents (888.2 and 904.0) below plans already in hand (the never plan, 889.9, and the plan at 904.07), so it proved nothing and
was worse than useless as a comparison. The same session killed its own shell with `pgrep -f <pattern>` inside the command that held the pattern
(exit 144), an old trap (see E-129).
CAUGHT: 2 Oct 2026, by reading the legality suite's byte-identity check before running the gate, and by the two solve logs.
RULE: a scenario the optimiser cannot express is built from proven plans with the routines that already exist, flagged `constructed`, with no gap
it did not earn, and called a floor. The model region of solve.py is never edited. `latest` is the proven never plan to the week before the last
with the wildcard played in the last week (`pipeline/latest_wildcard.py`, using one_week_best under the held squad's budget, nobody re-bought):
894.63 on 1 Oct's data, 4.77 above never playing it and 9.44 below the plan. Processes are matched by their own fields (`ps -eo pid,args | awk`),
never `pgrep -f` or `pkill -f`, which match the shell that contains the pattern.
TEST: plan_legality 51/51 (four checks on `latest` and four mutations: the wildcard moved to week one, an earlier week no longer the never plan's, a
last week whose bank the rules do not give, a total that is not the sum), the standing byte-identity check on solve.py, and components `D2-the-timing-note-carries-the-wildcard-played-as-late-as-the-rules-allow…` with three mutations.

### E-150 · v110 · the app's own budget check charged a kept player today's price, and called a legal £0.0m-bank wildcard £0.1m over
CAUSE: legal15 costs each entry at its `purchase` if one is given and at today's price otherwise, and the callers (wildcardOptions,
wcSolve's final check, unit_engine's weekly check, smoke_wk check 9) passed bare ids, so every player in the new fifteen was charged
today's price, kept players included, against a budget of the bank plus the selling value of the fifteen owned. FPL does not sell and
re-buy a kept player: a wildcard moves money only for players sold (at their selling price) and bought (at today's price). The two
differ for anyone kept who has risen since he was bought. On 2 Oct the solved wildcard kept Haaland (selling price 15.5, price 15.6)
and spent to £0.0m; the old check said 99.6 against 99.5. The optimiser and qa/plan_legality's rule replay, which both cost transfers
the FPL way, said the plan was legal, and they were right. Every earlier plan had at least £0.1m of slack, which hid it.
CAUGHT: 2 Oct 2026, by the release gate after the refresh (unit_engine LIVE-WEEKLY, wildcardOptions "written", smoke_wk check 9).
RULE: a proposed fifteen is costed with `costedSquad(ids, ctx)`: a kept player at his selling price, a new one at today's price, so
the check against ctx.budget is exactly "the bank after the transfers is not negative". The budget is never loosened to pass.
TEST: unit_engine `BUDGET-a-kept-player-costs-his-selling-price-and-a-new-player-costs-todays-price` (hand-checked: bought at 50, now 53,
selling price 51), and the three checks above, now on costedSquad.

### E-151 · v110 · baking twice in one session made the "since the last build" delta compare a bake with itself
CAUSE: bake.js takes the previous block for its delta from the file it is about to overwrite. The 2 Oct refresh baked once on the
feeds and again after the desk research, so the second bake's "previous" was the first bake of the same morning, and the delta was
empty: the Command tab dropped its changes section, and Mykolenko's new flag (the one change since the 1 Oct plan) was not shown.
CAUGHT: 2 Oct 2026, by components `A-TabCommand-renders-every-testid-it-owns` (cmd-delta missing).
RULE: a refresh that bakes more than once passes `--prev` the last COMMITTED block (`git show HEAD:fpl/data/mc_data.json`), so the
delta is what changed since the plan of record. The export hash does not read the delta, so this never forces a re-solve.
TEST: components `A-TabCommand-renders-every-testid-it-owns`; the 2 Oct block's delta lists Mykolenko a → d 75%.

### E-152 · v110 · the 30-second solver smoke stopped being a margin on the 2 Oct input
CAUSE: qa/solver_smoke.sh solves the plan with a short limit and requires a legal plan back. On 27 Sep HiGHS found its first feasible
solution at 21.5 s, so 30 s was the limit (the spec's 20 s, E6, cannot return a plan on this model at all, and that deviation was
already recorded). On the 2 Oct input the first incumbent came at 30.1 s on an idle machine, and inside the release gate not at all
within 30 s: plan.ok false, the step red, every other step green. A limit set at the edge of what the solver needs makes the gate's
verdict depend on machine load.
CAUGHT: 2 Oct 2026, by `qa/run.sh --release` (38/39), then the same script alone (7/7, incumbent at 30.1 s).
RULE: the smoke's limit keeps a margin over the measured time to the first incumbent on the current input: the default is 45 s. What it
asserts is unchanged (a legal plan from the whole chain). gate.yml's step label still reads "a 30-second solve"; its command runs the
script's default, so the behaviour follows the script.
TEST: solver_smoke 7/7 twice alone at the new default after the change.

### E-153 · v110 · the release gate ran beside two research agents and two wall-clock bounds went red
CAUSE: on 2 Oct the afternoon release gate ran while a two-agent news sweep used the same four cores. Two checks that bound time went
red: webkit IOS27-04 read `data-store` 800 ms after the reload and found it still "pending" (the first save's read-back had not landed),
and mc_full P04 saw one App render take 2,049 ms against its 2,000 ms watchdog. Neither names a defect: both suites pass alone on the
same tree (webkit 58/58, mc_full 308/308 at 25,000), and the same tree is green on GitHub's own runner. The solve rule already says a
timed solve runs on an idle machine (E-129); the gate had no such rule written down.
CAUGHT: 2 Oct 2026, release gate (37/39), then the two suites alone.
RULE: the gate runs on an idle machine: no solves, no agents, no second gate beside it (the lock already stops the last). A check that
waits for the app to reach a state waits on that state with a generous ceiling, never on a fixed sleep: IOS27-04 now waits up to 15 s for
`data-store` to leave "pending" and fails on "pending" if it never does. The 2 s watchdog in mc_full stays as it is: it exists to catch
a hang, and a render that takes 2.05 s on a loaded machine is not one; a run that trips it on a busy machine is re-run alone.
TEST: webkit IOS27-04 (both storage flavours) and mc_full P04, alone, after the change.
Amended the same day: mc_full P04 tripped again alone (App 2,039 ms). The watchdog's purpose is a hang, and App's junk render paints the whole page
on the real block; it has grown from 1.4 s (28 Sep) to 2.0 s. App's cap is now 5 s; every other call keeps 2 s. The Command tab also now says
"no price or flag has changed" when the delta is empty, so the comparison is visible either way, and every time in the desk research carries its
date, because the Lab converts a dated time to SAST and shows a bare one as UTC, which D6 forbids.

### E-154 · v110 · weekly.cjs reported the solved wildcard fifteen as over budget (£99.5m of £99.4m)
CAUSE: weekly.cjs priced every player in the planned fifteen at `now_cost`, but the budget counts kept players at their selling price. Saka, Gabriel and Haaland had risen since purchase, so the check charged the rises the manager never gets. Same class as E-150; that fix reached the engine (`costedSquad`) but not this caller.
CAUGHT: the 9 Oct refresh, on the first run of weekly.cjs after the price moves.
RULE: every legal15 call on a squad that keeps owned players goes through `costedSquad`, and so does every cost figure printed beside a budget.
TEST: weekly.cjs refuses on any conflict; the 9 Oct plan (£99.3m of £99.4m, selling prices) passes it.

### E-155 · v110 · the Command tab's "since the last build" line vanished without a word
CAUSE: `git show HEAD~1:data/mc_data.json` run from `fpl/` needs the repo-root path (`fpl/data/…`); it failed into a 0-byte file and bake.js swallowed the parse error, baking an empty delta.
CAUGHT: components A-TabCommand (missing cmd-delta) on the 9 Oct run.
RULE: an explicit `--prev` that cannot be parsed stops the bake (exit 2); `--prev none` is the only way to bake without a delta.
TEST: bake.js on a 0-byte --prev exits 2 with the reason (run 9 Oct).

### E-156 · v110 · eleven Draft render checks failed once the week's waivers had run
CAUSE: the build was baked after waivers settled (9 Oct 12:00 SAST), so the app correctly showed "sign now" and no claims sheet; the suite photographed the pre-settle panels from the shipped block.
CAUGHT: components D1/D3/A-TabDraft on the 9 Oct run.
RULE: the suite renders the pre-settle phase from the shipped block and reaches the settled phase by moving the data, whichever phase the build is in; the app is never changed to satisfy a phase photograph.
TEST: components.cjs logs when it flips the phase; D3-moved-once-waivers-settle still asserts the settled panels.

### E-157 · v110 · the browser self-check rejected "fresh" as a snapshot age
CAUSE: qa/browser.py pins the clock 26 h before the deadline and assumed the feed was always pulled before that moment. The 9 Oct pull (10:32Z, 23.5 h before the deadline) is stamped after the pinned clock, and the app rightly calls a snapshot stamped ahead of the clock "fresh".
CAUGHT: browser.py, both schemes, on the 9 Oct run.
RULE: the check derives which answer is right from the snapshot's own `fetched_at` against the pinned clock: "fresh" when the feed is ahead of it, an age otherwise. A test never assumes when the manager refreshes.
TEST: browser-self-check-{dark,light}-snapshot-age-is-an-age.

### E-158 · v110 · two Draft checks failed after the 9 Oct waiver run
CAUSE: smoke_wk's claims check compared each drop against the saved state's roster, which the waiver run had moved on (the engine correctly reads the league's live roster); components' Draft head expected "N claims" and the app rightly wrote "1 claim".
CAUGHT: the 9 Oct 16:20Z refresh.
RULE: a check compares against the source the engine reads (`draftRoster`), and count words are pluralised as the app pluralises them.
TEST: smoke_wk draft-claims-forced-replacements-first; components D3-the-solved-roster-lists-every-pair….

### E-159 · v110 · CLAUDE.md E7 credited six numbers to a paper that prints none of them as a ranking
CAUSE: E7 ("Evidence-ranked edge (PLOS ONE 2021, 901,912 managers)") was written from memory of the paper and never checked against it. The paper (O'Brien, Gleeson and O'Sullivan, PLoS ONE 16(3): e0246698, 2021) exists and the sample is right, but it ranks no sources of edge: two of the six numbers can be rebuilt from its Figure 3 as descriptive tier gaps, one is a regression slope in another unit, and three are not in it. Law A2.1 (never hallucinate; every number carries a tier) was broken in the master prompt itself.
CAUGHT: 15 Oct 2026, when the manager asked to use every relevant connector; a literature check through the Consensus connector and the article page.
RULE: a citation in this file is checked against the source before it is relied on, and a number the source does not print is labelled with how it was derived or as the app's own estimate. The manager's text stays as written; the correction sits beside it, dated.
TEST: none automated (prose); the dated note under E7 records the check.

### E-160 · v110 · the scheduled refresh ran for five days without the repository
CAUSE: the routine (created 10 Oct through the remote-session tool, which cannot attach a repository) fires sessions tagged no-git-repo. They rebuilt and republished the app every four hours, but nothing they did reached the branch: each run began again from the 9 Oct commit, re-solved from scratch, and the first one, unable to read the artifact, created a second copy of the app. The code and data in the repository stayed at 9 Oct.
CAUGHT: 15 Oct 2026, from the branch history (no commit since 9 Oct) and the routine's session record.
RULE: a routine whose work must persist attaches the repository with push access before it does anything (add_repo in its prompt, or a repository selected when it is created), and the first run is checked for a commit on the branch before the routine is trusted. A run that cannot push says so in its summary instead of publishing as if it had.
TEST: the routine's prompt now begins with add_repo and ends by checking that its commit is on the remote branch.

### E-161 · v110 · the landing's flagged-captain check failed on a name the card prints as dropped
CAUSE: components D1 flags the solved plan's captain and asserts his name appears nowhere on the app's fallback card. On the 15 Oct data the fallback is the app's own wildcard card, whose "Not your written fifteen" panel says "The convergence rule drops Haaland (100% rival-owned)": the card naming him as out, which is right.
CAUGHT: 15 Oct 2026, a build on a test solve whose captain was Haaland.
RULE: assert on the role, not on the absence of a name: the flagged player is never the captain, a pick or a buy; the one sentence that lists who the convergence rule drops may name him.
TEST: components D1-the-solved-card-steps-aside-… (the flag case now prints where the name appears when it fails).

### E-162 · v110 · the Plan tab's wildcard-week parts are reachable only when the plan plays the wildcard first
CAUSE: plan-timing and the latest-wildcard reveal render only when the plan's first week is a wildcard week. The 15 Oct plan starts from a squad with five free transfers, where the chip may fall later or not at all, and "renders every testid it owns" would then fail for a state the data has moved past (E-156's class).
CAUGHT: 15 Oct 2026, the test build.
RULE: a part that only one shape of plan reaches is reached by moving the data in the suite, never by assuming the shipped plan's shape.
TEST: components TabPlan's variants carry MCP_WC (the shipped PLAN with its first week marked a wildcard week) whenever the shipped plan does not play it first.

### E-163 · v110 · a re-bake without a pull stamped the 18:41Z feeds as pulled at 22:47Z
CAUSE: `pipeline/bake.js` stamps `asOf` with its own clock (`new Date()`), and the Lab and the landing read `asOf` as "feeds pulled". A bake run alone, hours after `pipeline/pull.sh`, to carry a two-word fix in `pipeline/intel.js`, made four-hour-old feeds read as fresh.
CAUGHT: 15 Oct 2026 22:47Z, the diff of the re-baked block against the one before it (`asOf`, `intel.sources`, `model.at` moved; nothing else), before anything was built or shipped.
RULE: a bake always follows a pull in the same sitting, so `asOf` is the feeds' time to within minutes; any change to the desk research is shipped by pull, fetch, bake, calibrate and export together. The pull that fixed it found a new flag (Chilwell), which moved the input hash and forced the re-solve the stale bake would have hidden.
TEST: pipeline/README.md stage 2 states the rule; the routine's prompt runs pull, fetch and bake in one step.

### E-164 · v110 · intermediate "feed pull" commits turned the CI gate red four times
CAUSE: on 28 Sep, 2 Oct and twice on 9 Oct a commit carried freshly pulled data before the plan was re-solved on it. Every hash-guarded suite then refuses the build (correctly), so `fpl-gate` failed on those commits even though the next commit, carrying the re-solve, was green.
CAUGHT: 15 Oct 2026, reading the repository's failure notifications (Gmail) and the Actions history: runs 45 and 47 red on the pull commits, 46 and 48 green on the re-solves.
RULE: a commit is pushed only when the whole gate passes on it; data and the plan solved on it travel in one commit. The local replay of `.github/workflows/gate.yml` runs before every push.
TEST: the 16 Oct push carries data, plan, build and suites together after the local replay of every gate step.

### E-165 · v110 · a negative check matched the honest sentence it was guarding
CAUSE: the Draft route's test required the section to contain "never a chance of winning" and also not to match /chance of (winning|first)/, which that very sentence matches. The check contradicted itself and failed on correct copy.
CAUGHT: 15 Oct 2026, the first components run of the route tests.
RULE: a check that copy shows no probability tests for the probability itself (a number followed by %), never for words the copy uses to say it shows none.
TEST: components R-route-draft-…-no-chance-of-winning-is-shown and R-route-classic-…-no-section-shows-a-chance-of-winning test /\d\s*%/.

### E-166 · v110 · a mutation check passed vacuously once the free transfers reached the cap
CAUSE: mc_rules proves the N1 ledger by mutating it (a wildcard week that adds one free transfer) and requiring the mutated ledger to disagree with PLAN.replay. With five free transfers banked into the GW7 wildcard week, one more is capped back to five, so the two ledgers agree and the check went red on a state the data had legitimately reached; its old fallback ("the plan has no wildcard week") was vacuous.
CAUGHT: 15 Oct 2026, the local replay of the CI gate before pushing.
RULE: a mutation is shown where it can show. When no wildcard week in the plan starts below the cap, the same leaky ledger runs on the built history (wildcard at two free transfers), where it must disagree and the honest ledger must agree. Never a pass with nothing tested.
TEST: mc_rules "mutation: a ledger in which the wildcard week adds a free transfer disagrees with …" names which ledger it used.

### E-167 · v110 · E-161 recurred in the browser twin of the check it fixed
CAUSE: E-161 narrowed the components check that a flagged captain leaves the card (a name inside "The convergence rule drops …" is the card saying he is out) but not smoke's C1-flagged-player-is-never-captain-nor-vice, which reads the same card in a browser. With Haaland flagged the app's own card prints "The convergence rule drops Haaland (100% rival-owned) …", and smoke failed on it.
CAUGHT: 15 Oct 2026, the local gate replay; diagnosed by printing both flagged landings in full.
RULE: a check narrowed in one suite is narrowed in every twin in the same commit: grep the check's stem across qa/ (components, smoke, webkit, ios) before closing the entry. The narrowing is the same regex in each.
TEST: smoke C1 cuts the sentence with the same /The convergence rule drops [^.]*\./ the components twin uses.

### E-168 · v110 · in Inter, the app's own face, "Review" was clipped at 390px
CAUSE: the sandbox now resolves Inter locally, where earlier runs fell back to Liberation Sans (36.08px for "Review"). In Inter the label measures 37.19px; the 2px gaps left each of the nine cells 36.89px at 390. A phone that loads Inter from Google Fonts clipped it the same way.
CAUGHT: 15 Oct 2026, smoke tab-strip-fits-with-labels-above-380px-and-icon-only-at-360 in the local gate replay.
RULE: the strip's gap is 1px (eight gaps return 8px, 0.89px a cell); Part G records the change and why. A layout check is believed over an earlier screenshot taken in a fallback face.
TEST: smoke and webkit tab-strip-fits-… at 360, 390 and 430.

### E-169 · v110 · two new formatting helpers were not total
CAUSE: `nameList` and `chipList`, written on 15 Oct for the route views, assumed an array of strings: a non-array threw, and a list holding objects printed "[object Object]". The views only ever pass them clean lists, but they are top-level functions, and the app's rule is that every top-level function is total.
CAUGHT: 15 Oct 2026, mc_full 3000 (P01 nothing throws, P07 no "undefined/NaN/[object Object]" in a returned string), before anything shipped.
RULE: a helper added at module level is written total from the start: inputs are filtered to the type it formats (`strList`), and a non-list has its own stated output.
TEST: mc_full P01 and P07 over every top-level function, 319 of 319.

### E-170 · v110 · this container has no WebKit build and no Python Playwright
CAUSE: the session's container was rebuilt (its fonts date from 3 Oct 2026): `/opt/pw-browsers` now holds only Chromium 1194, so `qa/webkit.js` and `qa/ios.cjs` cannot launch WebKit, and `python3 -c "import playwright"` fails, so `qa/browser.py` cannot start. The 9 Oct gate ran all three.
CAUGHT: 15 Oct 2026, the local gate replay (each stops at launch, 0 of 1).
RULE: a suite that did not run is reported as not run, with the reason, never as a pass. Installing either is a dependency install the manager has asked to approve first, so it is not done unasked; CI installs both on its runner and runs all three on every push, and that run is read before the work is called done.
TEST: the RETEST section of 16 Oct names the three steps as not run locally and gives the CI run that ran them.

### E-171 · v110 · the app showed 8-hour-old data although a refresh was scheduled every four hours
CAUSE: two faults together. (1) The scheduled routine fired fresh sessions with no repository attached ("config:no-git-repo"); attaching one unattended needs the owner's in-person confirmation, so the 00:09Z and 04:09Z runs on 16 Oct stopped within two minutes having pulled nothing (E-160's class: the prompt fix of 15 Oct told the run to attach the repository, but the run had no way to). (2) By design a run that found nothing decision-relevant moved neither committed nor republished, so the page's data age kept climbing even when a run had checked. And the app's own refresh button ran the old web-search path, which cannot pull the FPL feeds from a page (the browser's origin rules).
CAUGHT: 16 Oct 2026 07:21 SAST, the manager's screenshot: "Data is 8 hours stale".
RULE: the refresh routine fires into the Claude Code session that holds the repository and push access (trigger "FPL Mission Control refresh (master session)", every two hours), never into a fresh session that must attach one; every run republishes the page from fresh feeds, re-solving only when the input hash moved; and the page itself reaches that routine through the viewer's Claude Code Remote connector (the artifact `mcp` capability): opening it starts a refresh when the data is over two hours old and nothing started in the last hour, and the refresh button starts one at any time. Each connector failure that has its own fix says so.
TEST: components R-refresh-… (seven checks: the payload read, the open-time rule, one sentence per failure, the Lab line, the Lab and header with the routine on); smoke E171-… (four browser checks through a stand-in connector) and its WebKit twin.

### E-172 · v110 · a new smoke block left the suite's shared page in simple mode
CAUSE: the E171 checks reused smoke's shared `context`/`page` and left them on a simple-mode page, so the next check (the tab strip at 360, 390 and 430) found no tabs.
CAUGHT: 16 Oct 2026, the first smoke run of the new block.
RULE: a block that needs its own page opens its own browser context and closes it; it never reassigns the suite's shared page (CLAUDE.md H2: a check depends on nothing it did not set up).
TEST: smoke 73/73 with the block in place, tab-strip check included.

### E-173 · v110 · the manager was told Isidor belongs to a Draft rival; he is on the manager's own roster
CAUSE: reading `data/mc_data.json` by hand in chat, `"ds":"o","do":"Yoh-Nited"` was taken as "owned by another team". Yoh-Nited is the manager's own Draft team (CLAUDE.md A1), and his roster (league entry 281896) carries Isidor. The app itself was right; only the chat message was wrong, and it told him a 25%-chance forward on his own roster did not affect him.
CAUGHT: 16 Oct 2026 10:25Z, when this session listed league entry 281896's roster after waivers.
RULE: before saying whose player someone is in the Draft, resolve the owner against the manager's league entry id (`live.draft.me.leagueEntryId`) and the roster under that key, never against a team name read by eye. In any message, a Draft owner is "you" or "a rival", never a raw name.
TEST: none added: the defect was in a chat message, not in code the suites run; the rule binds the session's reporting.

### E-174 · v110 · Friday morning's team news was filed under gameweek 6, overwriting a played week's record, and the 16 Oct plan was solved without it
CAUSE: the edit that folded the 16 Oct 07:50Z desk research into `pipeline/intel.js` anchored on the first line starting `"Brobbey|SUN"`. That line was in the gameweek 6 block (`start[6]`), not gameweek 7's. So the new Brobbey text replaced gameweek 6's record ("OUT for gameweek 6", p 0.01), and Isidor, Meunier, Mateta and Kesler-Hayden landed in a block the engine never reads for gameweek 7 (`avail` reads `start[gw]`). The edit asserted the anchor was unique but never checked which block it was in. `node --check`, the bake and the gate were all green, because every line was well formed. Commit aa7be27 and its RETEST section said the four were folded; they were not.
CAUGHT: 16 Oct 2026 11:10Z, when this session listed the gameweek 7 overrides for the next sweep and four were missing.
RULE: an override is written into the block for the gameweek it speaks to, and an edit to `intel.js` anchors inside that block (find `    N: {`, then the key between it and the block's closing `    },`), never on the first match in the file. A played gameweek's block is a record and is never edited. And mechanically: no override in `start[N]` may cite reporting published after gameweek N's deadline.
TEST: qa/bake.cjs A7 "every start override cites only reporting published before its own gameweek's deadline (E-174)" and its mutation twin. It fails on aa7be27's intel.js, naming the five misfiled lines (GW6 Brobbey, Isidor, Meunier, Mateta, Kesler-Hayden), and passes with gameweek 6 restored byte for byte from aa7be27~1 and the five moved into gameweek 7. bake 46/46.

### E-175 · v110 · CI run 51 red: browser.py's Command histogram drifted past tolerance, because Command listed every desk note ever written
CAUSE: the Command tab's "What this build knows" printed all of `INTEL.notes`. The notes are append-only (every refresh adds a dated note, and none is retired), so the section grew with every refresh: 3,961 css px of a 7,265 px tab on aa7be27, mostly GW5 and GW6 news (the international break, GW6 pressers, GW6 captaincy) shown on the GW7 screen. The extra dark background area moved browser.py's full-page luminance histogram on Command by 5.00 points against a 4.5 tolerance in both colour schemes (CI run 51, 183/185). The baseline was recorded on 9 Oct; e3fca83 had already drifted most of the way (3.7 points measured in a replica here) and passed. This container cannot run browser.py (E-170), so the drift was first seen on CI.
CAUGHT: 16 Oct 2026 14:35Z, reading CI run 51 (fpl-gate) on aa7be27. A replica of browser.py's capture in Node (the same HIST_JS and INIT_JS read out of browser.py, the same clock, menu path, every section and reveal opened, DSF 3), run on e3fca83, aa7be27 and the fix, reproduced the direction (bin 1 up, bin 2 down) and named the section that grew.
RULE: Command shows the desk notes dated after the last deadline (the gameweek being planned) and counts the rest, which stay in pipeline/intel.js, the dated record. The Lab lists `intel.sources`, not the notes, so the line names the record, not the Lab. A suite that only CI can run is read on every push before the work is called finished, not after. And the baseline is not re-recorded to absorb content that should not be on screen: the tolerance stays at 4.5.
TEST: components D1-cmd-notes-…-earlier-notes-counted: derives this week's notes from the block with its own date parse, requires each on Command, requires every older note absent from Command, and requires the count line. It fails on aa7be27's UI ("a played week's note still on Command") and passes with the fix (components 329/329). The replica measures Command's histogram on aa7be27's data with the fix at max bin delta 2.39 against the baseline (5.78 without it, on the same machine). browser.py on CI is the gate.

### E-176 · v110 · the app showed 16 Oct data for four days and the GW7 deadline passed unrefreshed, although the routine fired every two hours
CAUSE: the routine fired into the master session as designed (E-171), but that session was parked in plan mode, which permits only reading. Each firing arrived as a queued notification, the session read none of them and took no action, and 41 firings (16 Oct 16:32Z to 20 Oct 04:32Z) stacked up. The design assumed the bound session is always free to act; nothing checked that it was. The working tree was also left mid-refresh: data re-baked on 16 Oct but never solved, so a plain build refused (precompute: plan solved on aee46c31, data exporting 0ceeabb3).
CAUGHT: 20 Oct 2026 04:35Z, when this session finally exited plan mode and read the backlog.
RULE: (1) a session the routine is bound to must never end a turn idle with notifications queued; it reads them and runs one refresh (a backlog collapses to one run; the 45-minute rule covers duplicates). (2) It never sits in plan mode or awaits approval while bound: either it exits plan mode and acts, or the routine is pointed elsewhere by the manager. (3) A refresh is never left half-done in the tree: bake, solve, plan, build and commit land together or the tree is reset to HEAD.
TEST: none in code can see a session's mode; the guard on the page is the existing data-age line in the header (E-171), which said "4 days" throughout. The rule binds the session and is written into CLAUDE.md D4.

### E-177 · v110 · the "wildcard as late as the rules allow" case and the chip windows used GW19, a week the manager will not play a set-1 chip in
CAUSE: the set-1 chip stop was read from bootstrap (`chips[].stop_event` 19) and used both as the planning horizon and as the last chip week, and CLAUDE.md B2/N1 said set 1 "can be used up to the GW19 deadline". The game does allow GW19; the manager's own rule is stricter: "The first wildcard will only be played before gw19" (20 Oct 2026), i.e. GW18 at the latest.
CAUGHT: 20 Oct 2026, the manager's message.
RULE: the planning window still runs to the chip stop (cEnd), but no set-1 chip is placed after `solve.SET1_LAST` (18). The solver's model functions stay byte-identical to the reference kit (plan_legality checks it), so the limit is not a model constraint: plan_legality refuses any kept plan with a chip after GW18 (a red there means re-solve with the limit), and `latest_wildcard.py` plays the wildcard in GW18 and holds the rebuilt fifteen in GW19. A game rule and a manager rule are kept apart in code and in copy.
TEST: plan_legality "no set-1 chip is played after GW18 (the manager's limit, E-177)". latest_wildcard rebuilt on the 20 Oct data: GW18, 725.47 against never 722.51.

### E-178 · v110 · a refresh every two hours and on every app open, against the manager's wish
CAUSE: E-171 made the routine fire every two hours and the app start one whenever its data was over two hours old. The manager does not want that: "Going forward only run a refresh or update 48 hours before the gw deadline" (20 Oct 2026).
CAUGHT: 20 Oct 2026, the manager's message.
RULE: one scheduled refresh per gameweek, at the deadline minus 48 hours: the routine (trig_01QuZE4jqj5L9gq3dPhYFNfr) is a one-shot that re-arms itself to the next deadline − 48 h at the end of each run, read from `events[is_next]`; opening the app starts nothing (`REFRESH_ROUTINE.autoOnOpen` false); ↻ stays as a manual override.
TEST: components R-refresh case "off"; smoke E171-opening-stale-data-reads-the-routine-and-starts-nothing-(48-hour-rule) and its WebKit twin.

### E-179 · v110 · E-177 read the manager's limit one week too early; he wants Wildcard 1 played in GW19
CAUSE: the manager's first message ("only be played before gw19") was taken as GW18 at the latest. His correction the same day: "The first wildcard will only be played before gw20. So play it for gw 19." So the limit is GW19, the game's own, and he chooses to play Wildcard 1 in GW19 rather than the solver's GW8.
CAUGHT: 20 Oct 2026, the manager's correction.
RULE: `solve.SET1_LAST` is 19 and plan_legality refuses any chip after GW19. `plan.cjs` (WC1_GW = 19) keeps the GW19 wildcard plan from `latest_wildcard.py` as the plan of record (the proven never plan to GW18, then the wildcard in GW19, carrying the never solve's proof), and keeps the solver's plan beside it as timing.now so the cost of the choice stays visible. On the 20 Oct data: 725.24 against the solver's 740.93 (wildcard GW8), −15.69 expected points to GW19.
TEST: plan_legality 50/50 on the 20 Oct data with the choice applied (the E-128 proof read from the never solve; the timing check accepts the GW19 plan as kept).

### E-180 · v110 · the app cannot show a plan whose first week is a transfer week (the manager's GW19 wildcard)
CAUSE: the app, the weekly block and their suites were built while every plan of record played the wildcard in its first week. The weekly block names the first week's fifteen `wildcard15` and holds it to the wildcard rules (status "a" only, legal inside the selling value), and the Plan tab's solved panels key on that shape. With the manager's choice (E-179, wildcard GW19), GW8 is a transfer week: the fifteen keeps Janelt (suspended) and Brobbey (75%) on the bench, which is legal there, but the block reports it as a wildcard breach, and components (296/325), smoke (71/73), smoke_wk and unit_engine go red.
CAUGHT: 21 Oct 2026 19:30 SAST, the first 48-hour refresh (data hash 4b44830282387203). plan_legality 50/50 and verify 34/34 held on that plan.
RULE: the first week of the plan of record may be a transfer week; the weekly block, the Plan tab and the suites must read the first week's chip and apply the wildcard rules only when it is a wildcard week. Until that is built, a refresh whose plan opens with a transfer week does not republish the app: the plan goes to the manager in the reply, and the tree is left at HEAD.
TEST: none yet; the rebuild of the weekly block and the Plan tab for a transfer-week opening needs its own checks.

### E-181 · v110 · chips could be planned before GW13, against the manager's new rule
CAUSE: the solver gated Bench Boost and Triple Captain only by "still in hand", and the GW19 wildcard plan copied the never plan's chip weeks, so the 21 Oct plan carried Bench Boost GW11. The manager, 22 Oct 2026: "Only use all remaining chips from gw 13 onwards as they'll be required as I am also in a last man standing / survivor league as well."
CAUGHT: 22 Oct 2026, the manager's message.
RULE: no chip of any kind before GW13. In the solver this is a model constraint, the first ever made inside the reference region: classic() takes `chip_from` (default `solve.SET1_FROM`, 13) and `no_chip`, and records both in `params` as `chipFrom` and `noChip`. plan_legality declares the change as four exact string pairs (E181_DELTA), applies them to the reference region and still demands byte identity, so any other edit inside the region goes red. Three mutations prove it: a one-byte edit, the delta missing, and a pair the reference does not contain. The never case keeps GW19 free (`no_chip=(19,)`) so the manager's GW19 wildcard can always be built. The free hit is priced only in GW13–19. A stored solve whose params differ is always replaced (`solve.replaces`) and never folded into the plan (plan.cjs compares params). The app holds the same numbers in `MANAGER_CHIPS` (src/engine.js), apart from the game's `CHIP_SETS`, and `chipSolver` applies them unless asked for `gameOnly`.
TEST: plan_legality: "no chip is played before GW13", the free-hit window, the whole-file check over the plan, the timing cases and the horizon lenses and candidates, each with a mutation, and the region check with its three mutations; unit_engine F8-E181.

### E-182 · v110 · the saved squad stayed at GW6 for a week, so the D3 guard blanked the app
CAUSE: nothing wrote `state/kwezi.json` after the 15 Oct export. The manager made five transfers in GW7, the API's picks moved, the saved fifteen did not (`confirmed_gw` 6), and D3 blocked every recommendation on the 21 Oct build.
CAUGHT: 21 Oct 2026, the first 48-hour refresh (E-180's run).
RULE: `node pipeline/state.cjs` runs after the bake on every refresh. It writes the squad from the picks for the gameweek in play, keyed by id, with purchase prices from the transfers feed (`element_in_cost` of the latest transfer in, else `now_cost − cost_change_start`), plus bank, free transfers and `confirmed_gw`. It prints the players in and out, and the reply lists them. It never writes silently, and it writes nothing when the file already matches the feed.
TEST: unit_engine LIVE-STATE (the saved fifteen equals picks[current_event], `confirmed_gw` equals current_event, the free transfers equal the feed's).

### E-183 · v110 · the 20 Oct "no chip after GW19" check could never fail
CAUSE: the check filtered `weeks`, the per-week check records, which carry no `chip` field, so it passed on any plan.
CAUGHT: 22 Oct 2026, reading the suite for E-181 (the design review).
RULE: a plan rule reads the plan's own weeks (`pf.plan.weeks`). Every plan-level rule ships with a mutation that turns it red.
TEST: plan_legality mutation "the last week relabelled GW20 with a chip goes red".

### E-184 · v110 · the 48-hour data was blind to a Thursday flag on the armband
CAUSE: the 21 Oct refresh (deadline − 48 h, the manager's rule E-178) ran before Wednesday's European games. Saka came off at Bayern on 21 Oct, and on 23 Oct the feed has him d 50%. He is captain or vice in most weeks of the plan solved on the 21 Oct data.
CAUGHT: 23 Oct 2026 05:35Z, the live check (D2) before shipping.
RULE: D2 binds over the schedule. A new flag on a player the plan recommends (a buy, the captain or the vice) sends the plan back for one fresh pull and re-solve before the deadline. That is the only exception to the 48-hour rule, and the reply names it.
TEST: weekly.cjs refuses (a conflict, exit 4) a transfer week whose buys, captain or vice are flagged; unit_engine LIVE-WEEKLY-transfer-week-buys-captain-and-vice-are-unflagged-(E-180).

### E-185 · v110 · open · the solved GW8 eleven starts Saka (d 50%) ahead of Barry, against C1 rule 3
CAUSE: the solver chooses the eleven on expected points, and the flag scales Saka's expected points (3.16) but not the solver's start probability (`start` 0.98). C1 rule 3 says a player under P(start) 0.5 never starts ahead of one at 0.75 or more. Saka is 0.98 × 0.50 ≈ 0.49 and Barry 0.94, so the rule puts Barry in. The autosub makes the difference small, but the rule is a hard gate.
CAUGHT: 23 Oct 2026, the 390 px screenshot of the Plan tab before shipping.
RULE: until the eleven is re-picked under rule 3 in the pipeline (weekly.cjs re-ordering the solved eleven with the engine's bestXI, or the export carrying the flag-scaled start probability), the reply names the rule-3 eleven for the gameweek. Open: fix in the next session, with a smoke_wk check that no solved eleven breaks rule 3.
TEST: smoke_wk "first-week-eleven-follows-C1-rule-3-no-sub-half-start-over-a-fit-bench-player-(E-185)" (added 23 Oct 2026; passes on the GW8 eleven). The pipeline still does not re-pick the eleven from flags that arrive after the snapshot: see E-187.

### E-186 · v110 · the plan ignored the manager's last-man-standing league
CAUSE: the six tracked leagues were fixed on 11 Sep (`LEAGUE_IDS`). Champions League Survivor (id 817455, 26 managers, from GW7) was never read. Its rule, from the manager on 23 Oct 2026: the lowest GW score after hits is eliminated each week. A −8 week is a survival risk the season objective cannot see. On the 23 Oct feeds the −8 plan was 42.8 expected in GW8, about 5.5% to finish last of 26; one free transfer was 49.0, about 2.1% (scratch model: rivals' GW7 squads, standard deviation 13).
CAUGHT: 23 Oct 2026, the manager's screenshot of his leagues.
RULE: the manager chose survival first for GW8, with one free transfer (Semenyo out, Mbeumo in). `pipeline/fixed_week.cjs` takes a week the manager fixes: the eleven and armband come from engine.js (C1 rules 2 and 3), the solve runs from the week after, and the result is stitched as never and latest. No change to classic(). On these feeds the result is 729.58 to GW19, against the −8 plan's 727.14 and the solver's 728.59, so survival costs nothing measurable. E-185 does not arise in this squad (no bench player at 0.75 or more behind Saka). CORRECTION, 23 Oct 14:56Z (the manager): the survivor league only eliminates from GW13, so GW8 carried no survival risk and the 2.1% vs 5.5% figures are withdrawn as a reason. The GW8 week stands on points alone: of every legal one-transfer move, Semenyo to Mbeumo gains most to GW19 (+39.7 against +32.0 for the next, Semenyo to Tavernier or Palmer). Open: the survivor league in the app (its data, elimination replay, weekly risk), to be built before the GW9 refresh. BUILT 31 Oct 2026: fetch_live `survivor` block, engine `survivorReplay`/`survivorLowest`/`survivorBacktest`/`survivorView`, and the Rivals `rv-survivor` panel. Tests: unit_engine SURVIVOR-* (2), components SURVIVOR-panel-*, validate_live survivor block. Its data arrives with the next 24-hour refresh.
TEST: plan_legality "the plan's first week is the week the manager fixed (E-186)" and its mutation.

### E-187 · v110 · smoke_wk went red at the hard stop on a flag the snapshot had never seen
CAUSE: the plan was solved on the 05:38Z feeds. At 13:00Z the official feed flagged Calvert-Lewin d 50% ("Foot injury"), and by 15:05Z it had moved Saka from d 50% to i 0% ("Thigh injury – Unknown return date"). 24 flags changed between the snapshot and 15:05Z. smoke_wk check 18 compares every recommendation against the live feed, not the snapshot. Calvert-Lewin is in the engine's wildcard fifteen and the GW8 eleven, so the check failed. It had passed at 06:xx because the flag did not exist yet. The suite was right, and nothing in the code was wrong. For 15 minutes the failure was treated as a possible engine bug (ctx.flags, intel overrides) before the snapshot and the feed were compared.
CAUGHT: 23 Oct 2026 15:00Z, the local gate before the planned ship.
RULE: when a live suite goes red near a deadline, first diff the snapshot's flags against the live feed, and read the failure as a new flag before reading it as a bug. A new flag on a held player who is not the buy, the captain or the vice does not trigger a re-solve (E-184's trigger is narrower). It is answered in the reply with the eleven re-picked by engine.js bestXI and captainPick on a context patched with the live flags. Done that way for GW8: Saka benched, Brobbey in, Calvert-Lewin still starts (no forward at 0.75 or more on the bench), captain Haaland, vice Mbeumo. Semenyo to Mbeumo was re-ranked on the same flags and still leads (+42.8 to GW19 against +30.5). The gate cannot go green without a fresh pull, and a fresh pull forces a full re-solve, so the app is not republished and nothing is pushed until a fresh pull and green gate (the 29 Oct refresh). CI runs the same live check. The commit is held locally until then.
TEST: smoke_wk check 18 itself, unchanged. It is the alarm, and it worked.

### E-188 · v110 · the refreshed GW8 plan missed the deadline
CAUSE: at 15:00Z on 23 Oct the full re-solve was estimated at 60–70 minutes from memory. The morning's own logs showed 13 minutes, and that estimate held the app back (E-187). When the manager asked for the best possible, the pull and solve ran 15:42–15:53Z. A 48-agent news workflow running at the same time spent about 1.9M tokens. The session hit its usage limit at about 15:55Z and returned at 17:30Z, the deadline. The GW8 guidance had already gone to the manager in chat at 15:13Z, and he played it (Semenyo to Mbeumo, confirmed by the GW8 picks).
CAUGHT: 23 Oct 2026, 17:30Z.
RULE: time a stage from its log timestamps, never from memory. Near a deadline keep fan-out small: one researcher per group, and verify only claims that could change a decision. Put the decision in the reply before any app work. The manager's rule from 31 Oct replaces the 48-hour one: one fresh run only, 24 hours or less before each deadline.
TEST: none (process rule).

### E-189 · v110 · two checks assumed a wildcard card and a week with odds
CAUSE: smoke C1 chose its subject from the engine's wildcard fifteen. In a transfer week the card names only buys and the armband, so no subject could ever be named (23 Oct, left unfixed when the manager stopped the session). components D6, with no odds for the next week in the block (31 Oct, no desk research), expected the phrase "no longer priced", which the app has never printed.
CAUGHT: the local gates of 23 and 31 Oct.
RULE: D6 now asserts that the coverage line is absent when no odds exist. Smoke C1 now picks the first flagged candidate the card names once unflagged, and falls back to flagging the card's own buy (with the flag he must leave the card, without it he must be on it). Both are in qa/smoke.cjs, and smoke is 73/73 on the 31 Oct data (corrected 31 Oct 09:25Z; the earlier line called it unapplied).
TEST: components D6, 329/329.

### E-190 · v110 · a junk gameweek bound froze the survivor replay; two old functions passed NaN through
CAUSE:
- survivorReplay and survivorBacktest looped up to whatever bound they were given. mc_full fed in a huge number, and the worker hung (watchdog, trial 1872).
- routeOvertake returned NaN from Infinity − Infinity.
- routeWord passed a junk argument straight back.
- Both NaN cases had been latent. They surfaced when adding functions shifted the fuzz seeds.

CAUGHT: mc_full, 31 Oct 2026.
RULE:
- Every loop over gameweeks is bounded by the 38-week season, whatever bound it is handed.
- A function that returns a number or a word returns one of its own making, never a junk input.

TEST: mc_full P04 (terminates) and P05 (no NaN), 335/335.


### E-191 · v110 · the Draft XI picker benched the higher-xP striker, ignoring Draft auto-subs
CAUSE: pickXI (src/engine.js) sorts each position by start tier before expected points (`tierOf`: ≥0.75 is tier 2). On the GW10 roster it started McBurnie (P(start) 0.95, xp1 2.02) and benched N.Jackson (P(start) 0.72, xp1 3.09; season model 3.91 vs 2.34). xp1 already prices the non-start, and Draft auto-subs bring the bench striker in on a zero-minute week. So starting the higher-xP player with the safer one first on the bench dominates. The tier rule cost about 1 xP here.
CAUGHT: the GW10 Draft-only check, 5 Nov 2026 18:41Z. The reply overrode the engine by hand; the app was not rebuilt (the manager asked for the Draft team only).
RULE: Open. For Draft (auto-subs, no captain), order by xp1 within position. Keep the tier only as a tie-break, or only where no valid bench cover exists.
TEST: none yet. The fix lands with a components check: a tier-1 forward with the higher xp1 starts, and a tier-2 forward of the same position is first on the bench.
CLOSED (5 Nov 2026, 19:35Z): pickXI now holds back only P(start) < 0.5 (`(b.tier > 0) - (a.tier > 0)` before the points), which is C1 rule 3 as written; between 0.5 and 0.75 the expected points decide, in Classic `bestXI` and Draft `draftXIBase` alike. TEST: unit_engine `E191-C1R3-a-0.72-starter-with-more-xp-starts-and-a-sub-0.5-one-never-does` (fails on the old engine, 277/278; passes on the fix, 278/278); it also holds that a 0.30 defender with the most xp never starts.

### E-192 · v110 · a locked player was advised as an instant signing
CAUSE: the GW10 Draft-only check used an ad-hoc scratch script. It treated "owner null" as signable and never read element-status `status`. Mbeumo had been dropped by a rival during that night's waiver run, which gave him status `l` (locked: unsignable until the next waiver run). The reply of 5 Nov 18:41Z told the manager to sign him instantly. The app was not affected: src/engine.js already requires owner null and status "a" (line 115).
CAUGHT: the manager's own screenshot of the available-players list (20:44 SAST). Mbeumo was absent from it.
RULE: never reimplement the engine's Draft free-agent rule in a scratch script. Use the engine's own function. If a script must read element-status directly, a free agent is owner null AND status "a". Players dropped in a waiver run are `l` until the next one.
TEST: none new. The engine path is already correct, and the error was outside the shipped code.

### E-193 · v110 · two live checks froze a dated observation again (a recurrence of E-084)
CAUSE: on the 5 Nov 2026 feeds, unit_engine went red on two LIVE checks while the app was right.
- `LIVE-Hull-...` asserted Hull's UNDER tag. The tag needs conceding 0.5 a game below xGA, and by GW9 Hull were 0.37 below (10 from 13.29).
- `LIVE-Joao-Pedro-is-convergent...` asserted at least 0.60 rival ownership. CLAUDE.md E3's September figure was 89–92%; by GW9 the most any league's rivals held was 0.46.
Both encoded a fact about the world at one date, not a rule of the app.
CAUGHT: the GW10 refresh, 5 Nov 2026.
RULE: E-084's rule, applied to two more checks: a live check asserts the property, never the reading of the day.
- The Hull check now asserts that the tag follows the published ±0.5 threshold, and that conceding under xGA makes the goals model rate the defence better than xG does (E-011).
- The João Pedro check (renamed `...-convergence-flag-follows-the-0.60-rule`) asserts that the convergence flag fires exactly when rival ownership reaches 0.60 (C1.6).
TEST: both pass on the 5 Nov data; unit_engine 278/278.

### E-194 · v110 · three gate checks assumed this week would look like the last one
CAUSE: the GW10 refresh (5 Nov 2026) put a manager-fixed week of one free transfer into the plan. Three checks went red although the app was right.
- **smoke C1 (solved landing).** It flags the plan's vice and wants his name gone from the card. On 31 Oct the vice was a buy (Gabriel); now he is an owned player (Mbeumo). Flagged, he becomes a forced sale (C2 step 1), and the card correctly reads "Sell Mbeumo".
- **plan_legality ("at least as good as keeping the wildcard").** It compared the plan with the solver's unconstrained no-wildcard plan. With the first week fixed by the manager, the like-for-like plan is the no-wildcard plan solved from that same week (timing.never, 619.42). On 23 Oct (E-186) the fixed week happened to win, so the gap never showed.
- **mc_separation (no Classic+Draft sum on screen).** It matched the sum 884 inside "out 6 884", the transfers-out count 6,884 written with a space as the thousands separator.

CAUGHT: `bash qa/run.sh`, 5 Nov 2026 19:50Z (RED 6 of 39: these three, plus WebKit, iOS and browser.py, which are CI-only, E-170).
RULE: a check asserts the rule, never a feature of the week it was written in.
- A flagged owned player may be named as a sale, but never as captain, vice or a buy.
- A manager-fixed plan is compared with the plan solved from the same fixed week. The unconstrained total is still printed, so the cost of his choice shows.
- A number search ignores the tail of a grouped number: a digit followed by a separator before the match.

TEST: smoke 73/73, plan_legality 61/61 and mc_separation 43/43 on the 5 Nov data. Each fix keeps its failure case: a flagged vice still named as captain or vice goes red; a fixed plan below its own never plan goes red; "total 884 points" is still found.

### E-195 · v110 · the manager's rule: no free transfers until after GW12 (5 Nov 2026)
CAUSE: a rule, not a fault. At about 20:25Z on 5 Nov the manager wrote "Actually, no free transfers will be used until after GW12". It replaced his ask from an hour earlier (one free transfer in GW10, as aggressively as possible), whose plan (Guéhi out, Gabriel in, 622.02 to GW19) had shipped as app version 29.
CAUGHT: the manager.
RULE:
- No transfer in GW10, GW11 or GW12. The free transfers bank to the cap of 5 for GW13.
- `pipeline/fixed_week.cjs` takes `--weeks K`: the first fixed week may carry moves, and the rest are holds.
  - The solve starts after the last fixed week, with its detailed window cut so that GW19 stays a held week. latest_wildcard.py builds the GW19 wildcard only on a held week.
  - On the 5 Nov data the hold plan is 607.37 to GW19, against 622.02 for the one-transfer plan and 626.18 for the solver's unconstrained no-wildcard plan. The app and the reply state that cost; they never hide it.
- Re-pin after every pull until the GW12 deadline (CLAUDE.md N1).

TEST: plan_legality `the plan's first week is the week the manager fixed (E-186), and each later fixed week is a hold (E-195)`, with its mutation `a transfer in a held week goes red (E-195)`. The no-rebuy mutation now uses the first week that sells, not week 0, so a hold opening no longer leaves it unbuildable. plan_legality 62/62, reference 67/67.
- components: the Plan tab's transfer and price-watch panels (plan-changes, pl-changes, plan-price) do not render on a hold week, so components 331/331 went red on `A-TabPlan-renders-every-testid-it-owns` (5 Nov 20:15Z).
- The fixture now adds `MCP_MOVES`, a variant rendered from the solver's own plan for the same data (timing.now, which opens with transfers), so those panels stay tested while the shipped plan holds. Green again on the 6 Nov data.

### E-196 · v110 · the C2 protocol sold a returning starter because he carried a doubt
CAUSE: sellCandidates (src/engine.js) marked any status other than "a" as a forced sale, and transferProtocol protects a Konsa-rule player only when he is not forced. On the 20 Nov 2026 feeds Guéhi started GW10 after missing GW9 (konsa true) and carries d 75%, so the GW11 protocol proposed selling him for Gabriel.
CAUGHT: smoke_wk `sells-respect-the-konsa-rule`, 20 Nov 2026 11:30Z.
RULE: a doubt (status d) does not outrank C1 rule 1. A player who started his club's last match after a spell out stays protected unless the feed rules him out (i, s, u, n).
TEST: smoke_wk `sells-respect-the-konsa-rule` on the 20 Nov data (red before, green after).

### E-197 · v110 · one iPhone-suite check read a first-launch note before the app had loaded its saved state
CAUSE: qa/ios.cjs read `importNote` straight after `.mc-root` mounted (mount() waits for the selector only). src/ui.jsx useBoot paints `.mc-root` at once and sets `fresh` only after two awaited `store.get` calls, so a read made before they resolve finds no note. With three jobs sharing the CI runner, one SIM context of twelve lost that race on the run for e5e7091 (20 Nov 2026: "11/12 SIM contexts"); the same two files had passed the two runs before. The check printed only the first three contexts, so the failing one was never named. Class: E-153.
CAUGHT: the CI run, read at 16:45Z on 20 Nov, five hours after the push and after the page had been republished (E-199).
RULE:
- A suite reads boot-dependent state (the saved tab and mode, the first-launch note, the not-saving note) only after the app's own state says boot has settled: `data-store` off "pending", the E-153 wait, never a sleep and never the bare mount.
- A check that samples many contexts names the failing ones first.

TEST: qa/ios.cjs IOS27-10 SIM. The assertion is unchanged (twelve contexts, the note present, under 110 words); the read now follows the wait, and the detail lists failing contexts with their data-store. Provable only on CI (E-170).
OPEN: a code review on 20 Nov found the same read-before-boot pattern elsewhere, none of it red: qa/ios.cjs Shell A, B and C and goFull straight after mount; qa/webkit.js's file:// boot and three fixed 700 ms waits; qa/smoke.cjs reload reads; qa/harness.cjs open(). Each is to move to the same wait. The sister check "a Safari-tab first launch does not show the app-only import note" read the same pre-boot value and could pass without testing anything; it now reads after the wait.

### E-198 · v110 · the refresh baked a snapshot taken in the middle of the Draft waiver run
CAUSE: the routine was armed for the deadline minus 24 hours, which in this league is the moment the waiver run starts (the Draft event's waivers_time). On 20 Nov 2026 the pull at about 11:05Z read /api/game five minutes into the run: waivers_processed false, processing_status "w". Nothing in the pipeline looked at the phase, so the bake, the solve and weekly.cjs built a claims sheet after claims had closed. Version 32 told the manager to claim eight players; three of them (two first choices and a backup) went to rivals when the run settled, and twelve ownership rows had changed by 16:41Z. No claim had been lodged, so the stale sheet cost no claim, but it was wrong for five and a half hours and the gate could not see it: no suite reads the league's ownership or /api/game at test time.
CAUGHT: the manager's screenshots at 16:35Z, then a live read of /api/game and element-status.
RULE:
- A snapshot taken while waivers are due and unprocessed is never baked. pipeline/pull.sh exits 4 and names it; a d_game.json kept from an earlier pull is refused by its next_event. The caller bakes nothing, leaves the tree at HEAD and tries again later with a one-shot re-arm, never a sleeping session (E-176).
- The routine is armed after the waiver run: the deadline minus 23 hours.
- After waivers settle, the reply and the sheet say "sign now", from the engine's own free-agent functions on the fresh ownership (E-192).

TEST: qa/pull_guard.cjs: due and unprocessed exits 4 and names the gameweek; processed exits 0; not yet due exits 0; a game feed kept from the gameweek before is refused; mutation: with the guard cut out the same feeds exit 0. 29/29.

### E-199 · v110 · the page was republished before CI on the pushed commit had been read
CAUSE: the routine's step 7 reads "push, read CI, and republish". On 20 Nov the session pushed e5e7091 at 11:43Z and republished the page (version 32) straight away; the run was then interrupted and CI was never read. CI finished red at 11:56Z on one iPhone-suite check (E-197). The three browser suites that cannot run in the container (E-170) are the ones a local gate cannot vouch for, so the publish went out on a gate nobody had seen whole.
CAUGHT: the next session, 16:45Z, reading the run before anything else.
RULE: the republish is the last act and waits for the CI run on the pushed commit to conclude green. A red or unread run means no republish: the decision goes in the reply and the page keeps its last green build (law 3; the E-180 and E-187 precedents).
TEST: none in code; the publish is a session act. The routine's prompt says it in step 7, and every RETEST section names the CI run that was read (E-175).

### E-200 · v110 · open · a held-back pair leaves the Draft sheet dropping the wrong player
CAUSE: the Draft solve returns the best fifteen, and solve.py's draft() zips adds to drops within a position in list order. On the 20 Nov 17:39Z data its fifteen brings two defenders in (Mukiele, N.Williams) for two out (Affengruber, Robinson) and pairs Mukiele with Affengruber. buildClaimSheet's fitOnly then holds back N.Williams (flagged d 75%, and locked until the next waiver run), which leaves the sheet dropping Affengruber and keeping Robinson. On the same engine Mukiele for Robinson is worth +7.9 Draft expected points to GW20 against +2.3 for the pair as written. The written Draft eleven also takes a backup as a signing (Palacios for Bobb) and so leaves out Tonali, the best single add for the gameweek on both engines.
CAUGHT: the GW11 reply, 20 Nov 2026, setting the sheet against a search over like-for-like swaps on the same engine (retests/RETEST_v110.md, 20 Nov 17:39Z section).
RULE (to build): within a position the best add is paired with the worst drop, so a held-back or failed pair costs the least valuable swap, and the pairs are re-ranked once one is held back. The pairing belongs in the sheet builder that weekly.cjs and precompute.cjs both call, not in solve.py: draft() is byte for byte the reference's.
TEST: none yet. Until it lands the reply states the better pairing beside the sheet.
CLOSED for the settled phase, 21 Nov 2026 (with E-203): after the waiver run the sheet's sign-now lines come from src/mc_analysis.js buildDraftSheet, which picks each swap on the roster (M.draftMoves on squadValue to the horizon), so the drop is always the one that costs least for that add; on the 20 Nov 17:39Z data it writes Mukiele for Robinson +7.9, and the written Draft eleven holds only owned players and those signings (Tonali in, Palacios out). Tests: qa/mc_optimisers.cjs "sign now (n lines)" replays every line as the best swap left, with the mutation "the first line paired with another of my players (E-200's pairing)"; qa/smoke_wk.cjs draft-eleven-holds-only-owned-or-signable-players-after-waivers tightened, with E200-mutation-a-free-agent-who-is-not-a-signing-in-the-eleven-goes-red.
OPEN: before a waiver run the claims sheet is still buildClaimSheet's, byte for byte (parity B7), so a held-back pair there keeps the solver's list-order drop. The routine runs after the waiver run (E-198), so only a refresh made before the run sees it. The fix named for it: re-pair a position's remaining adds onto its worst drops inside claimablePairs, behind fitOnly (parity holds only the path with no options).

### E-201 · v110 · CI run 71 red: the Review tab's full-page histogram had drifted past tolerance against a baseline recorded six weeks earlier
CAUSE: qa/browser.py compares each tab's full-page luminance histogram with a baseline recorded on 9 Oct 2026, with five gameweeks played. Since then the app gained panels on purpose (the as-is elevens on Squad and Draft, the survivor panel on Rivals) and the season's record grew: Review carries a row per played gameweek, thirteen now across its two sections. The baseline was never re-recorded, because the suite could not run in this container (E-170) and `--write-baseline` with it. Every tab had crept toward the 4.5-point tolerance (measured here against the old baseline: Command 3.9, Chips 3.1, Rivals 2.5, Lab 4.6); with GW10's row Review reached 4.60 on CI and 4.66 here, in both colour schemes. The morning's CI run never showed it: it stopped at the iPhone suite, so browser.py was skipped (E-197).
CAUGHT: CI run 71 on 3d2bf8d, read at 18:15Z on 20 Nov before any republish (E-199 held).
RULE:
- The suite runs in this container again: `python3 -m pip install playwright==<the version of the Node playwright package>` drives the preinstalled Chromium (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 qa/browser.py`). It is part of every local gate, which corrects E-170 for this one suite; webkit.js and ios.cjs remain CI's.
- The baseline is re-recorded with `--write-baseline` in the same commit as any deliberate change to what a tab paints, and the mutation proofs are run against the new one.
- It is never re-recorded to absorb content that should not be on screen (E-175): a probe of section heights names what grew first. Here it was Review's two sections, one row per played gameweek, nothing stale.
- The tolerance stays at 4.5.

TEST: qa/browser.py 185/185 on the re-recorded baseline. `--mutate invert` fires all 36 signature and histogram checks (Review 77.44 points against 4.5). `--mutate reflow` fires none of them while the overflow walk fires, as designed.
OPEN: Review and Lab grow with the season, so a fixed full-page histogram becomes a clock for them again within weeks (E-084's class). The check needs a growth-proof form for those two tabs, for example the histogram of a fixed-height region or of the page with the per-gameweek rows collapsed. Until then the drift is read on every run and a re-record comes with a section probe beside it.

### E-202 · v110 · open · the season model's start rate under-rates a player who has only just become a starter
CAUSE: mc_engine's rateOf() reads P(start) as a recency-weighted season rate (the last gameweek counts 2, the one before 1.5, every other 1, from the player's first appearance) plus one price-based prior. An outfield player who has started three in a row after weeks on the bench therefore reads about 0.5. Measured walk-forward on this season's own history (targets GW5 to GW10, the rate rebuilt from data up to the gameweek before, outfield players who started the three gameweeks before the target): the 20 cases rated below 0.60 (15 players, mean rate 0.54) started the next match 14 times, 0.70 (Wilson interval 0.48 to 0.85); three gameweeks on, only 1 of 4 was still starting. The 0.60 to 0.80 group is calibrated (85 of 115, 0.74 against a mean rate of 0.74). The group above 0.80 is over-rated a little (619 of 701, 0.88 against 0.92).
CAUGHT: 20 Nov 2026, when the manager sent the Draft site's available players sorted by form, ten a position. Madueke (ARS: four starts in ten, 90 minutes in each of GW8, GW9 and GW10 while Saka is out) ranked below every midfielder on the roster at a start rate of 0.48. A first sensitivity run that floored every such player at 0.85 made him the best midfield signing (+0.92 in GW11, +7.21 to GW20 for King). The calibration above showed that 0.85 is the pooled rate of all three groups, almost all of it from players the model already rates above 0.80. At 0.70 up to Saka's return (GW11 to GW16, from the feed's return date) and the plain rate after, Madueke for King is +0.40 in GW11 and -0.11 to GW20, and the best four-signing set that includes him is 1.98 below the advice given (436.44 against 438.42). The uncalibrated figure was never given as advice.
RULE (open until the rate is re-fitted):
- No lens drives a recommendation, and a lens value is measured before it is quoted: the walk-forward split above is the measurement, re-run on the day's data.
- A reply that sets a form list against the model names the players the start rate may be under-rating and prices each at the measured rate for his group, only up to the return date of the team-mate whose absence made the place (the feed's `ret`), and at the plain rate after it.
- An intel start override replaces the rate outright and bypasses the availability flag (avail()), so a blanket floor would lower every player already above it. A lens is applied as the larger of the two, on a copy of the block, and is never written to pipeline/intel.js without a dated source for that player and that gameweek.

TEST: none yet. Re-fitting rateOf with a term for the current run of starts needs the F4 gate's own proof: Brier against the present rate on the walk-forward, and the tail condition. The sample is thin (20 cases, 4 at three gameweeks ahead).

### E-203 · v110 · open · after the waiver run the Draft sheet still leads with players who cannot be signed
CAUSE: the sheet builder writes waiver claims whatever the phase: each first choice ranked by its gain, each backup lodged for the same drop. Before a waiver run that is right. After it (waivers_processed true) a first choice can be locked (status l) while only its backup can be signed, so the 20 Nov 17:39Z sheet opened with "Gibbs-White for Xhaka, first choice ... locked until the next waiver run" and "Schade for Bobb, first choice ... locked until the next waiver run", named N.Williams as held back, and showed the players that could be signed as "backup for Gibbs-White" and "backup for Schade". Each line's label is true (E-192 holds); the order and the words "first choice" read as the instruction. A backup signed now also uses up the drop its first choice was written for, so the locked line cannot be followed at the next run as written either (E-200's class).
CAUGHT: the manager, 20 Nov 2026 at about 19:35Z: "Williams Gibbs white and Schade are unavailable". The live Draft feed at 19:38Z had all three at status l, unowned, and his roster unchanged.
RULE (to build with E-200, in the sheet builder that weekly.cjs and precompute.cjs share):
- When waivers have processed, the sheet has two parts. "Sign now" comes first: only players at status a and fit, each paired with the worst drop in its position, in order of gain, none of them called a backup. "Cannot be signed this week" comes second: each locked player worth a claim, with the day and time of the next waiver run, the manager's place read from waiver_pick, and a drop chosen from the roster as it stands after the sign-now lines.
- The reply does the same: a locked name appears only under the next run's claims, never among this week's moves.
- The routine runs after the waiver run (E-198), so it cannot advise the claims lodged for that run. The reply gives the next run's claims a week ahead and says they rest on that day's flags; a re-check before the waiver time is the manager's call.

TEST: none yet. To add with the build: a smoke_wk check that, with waiversProcessed true, no locked line sits above a sign-now line and no sign-now line says "backup", with its mutation.
CLOSED 21 Nov 2026. src/mc_analysis.js buildDraftSheet returns buildClaimSheet's object untouched before the waiver run; after it, the same object plus phase "free", now (fit free agents to sign, chosen one at a time as the largest like-for-like gain to the Draft horizon on the roster the lines above leave, until none adds 0.25), next (the next run's gameweek, waiver time and the manager's place from waiver_pick, and the fit locked players worth a claim from that gameweek on the roster the signings leave), heldBack and valueAfter. Both writers call it; data/weekly.js writes now as claims ("sign now", never a backup or a first choice) and next as next_run; precompute refuses on any difference in either part; Part M, the Draft tab (df-signnow, df-nextrun), the landing line and the checklist follow it, and the tab hides the sheet when a line no longer matches the block's ownership or the deadline has passed. On the 20 Nov 17:39Z data: sign now Mukiele for Robinson +7.9, McAtee for King +6.0, Janelt for Xhaka +3.1, Tonali for Bobb +2.4 (419.0 to 438.4 to GW20); next run Thu 26 Nov 20:30 SAST, 1st of 8: Gibbs-White for Tonali +11.4, Schade for Janelt +0.7; held back N.Williams (d 75%). An exhaustive search over every like-for-like fifteen from the roster and the top 14 fit free agents a position finds the same 438.42.
TESTS: qa/smoke_wk.cjs draft-lines-match-the-waiver-phase (re-stated) with E203-mutation-a-player-who-cannot-be-signed-among-the-sign-now-lines-goes-red and E203-mutation-a-sign-now-line-called-a-backup-goes-red; draft-claims-are-valid-against-the-draft-api (re-stated: the builder's lines, gains replayed on the roster) with E203-mutation-two-written-lines-swapped-are-not-the-builder's; draft-next-run-claims-carry-the-league's-own-waiver-time-and-place with two mutations. qa/mc_optimisers.cjs: the pre-run phase byte for byte, the Monte Carlo option changing no line, the greedy replay, the exhaustive search, the next run and the held-back rules, each with its mutation. qa/components.cjs D3-settled-the-sheet-has-two-parts-…, D3-settled-after-the-deadline-…, D1-settled-the-landing-Draft-line-…, and the rewritten D3-moved-once-waivers-settle-…, each with its mutation. qa/mc_rules.cjs and qa/mc_separation.cjs cover the two parts. Three "at least one claim" guards became "the builder's count" after the run, because a week with nothing to sign is legitimate (E-194's class), each guarded by a mutation.
OPEN: weekly.js and Part M say "until the GW<n> deadline" but are not marked stale once it passes (the app's tab is). Part two has no rival model: with pick 1 the first claim is safe, lower places are not modelled. The exhaustive check sees the same top 14 a position as the greedy pass.

### E-204 · v110 · closed · a live check required a fourth affordable swap to exist (E-193's class again)
CAUSE: qa/unit_engine.cjs LIVE-the-transfer-plan-reaches-the-week's-limit-not-the-search's ended with `rows[4].k > E.MAX_SWAPS`: at four free transfers, on the live data, the plan had to make four or more swaps. That pins a fact of the day, namely that an affordable fourth swap passing C1 rule 1 (gain above 4) exists, inside a check whose rule is "the week's limit decides, not the search's" (E-090, E-092). After the overnight price drops of 21 Nov the bank after three swaps (Saka for Wirtz, Brobbey for Barry, van Ewijk for Gabriel; 45.36) is £0.6m and no fourth swap is affordable, so the plan stops at three at FT3, FT4 and FT5 alike. Nothing in the engine changed.
CAUGHT: gate run 6 on 21 Nov 2026 at about 06:55Z, after the manager's fresh pull (hash 64cda385a664778d). A probe on the same state with £10m more in the bank made five swaps at FT4 (54.55), which showed money, not the search limit, was what bound.
RULE: a live check states its rule, never the day's outcome (E-193, E-194). Re-stated: every per-row condition stays (week limit = min(FT+1, MAX_GREEDY_SWAPS), search limit = min(week, MAX_SWAPS), k within the week, hits = 4 per paid swap), and at FT4 either the plan goes past three swaps or the same search with the budget lifted by £10m goes past three. The probe is a probe: it is never quoted as advice.
TEST: the re-stated check, plus LIVE-E204-mutation-the-E090-cap-put-back-fails-the-week's-limit-rule, which loads a copy of src/engine.js with MAX_GREEDY_SWAPS set to MAX_SWAPS (the E-090 cap) and requires the rule to go red on both the live state and the budget-lifted probe. unit_engine 279/279.

### E-205 · v110 · closed · the next waiver run's place was today's waiver_pick, and its claims vanished at the deadline
CAUSE: the two-part sheet (E-203, 20351fc) wrote the manager's place at the next waiver run as today's waiver_pick, read through M.waiverOrder(). That is the order of the run that has just happened. This league orders each run by the table after the previous gameweek, bottom first: the league's own log fits that rule at every run from GW2 to GW11, with two exact ties as the only cases it cannot separate, and does not fit the order kept from the run before (five misses). On 21 Nov the manager (8th, 7 points) plays Unique Stars (7th, 9 points) in GW11. A win makes him 2nd at the Thu 26 Nov run, and Unique Stars' best claim there is Gibbs-White, the sheet's first claim. Every surface said "you claim 1st of 8" as fact. Separately, the Draft tab hid the whole sheet once the GW11 deadline passed, next-run claims included, so from Saturday to Thursday nothing on screen said what to lodge (no rebuild falls between).
CAUGHT: 21 Nov 2026, 07:30Z to 08:10Z, by a read-only pre-ship workflow on 20351fc. It ran a live Draft check (all four signings still signable at 07:32Z), a live Classic check (nothing moved since 06:41Z), a render check, and two code reviews. Each of the 11 review findings went to two skeptics told to refute it. Nine survived both: the place, the deadline hide, the held-back drop priced on the roster part one leaves (it could clash with a next-run drop), the held-back fallback to the solver's list-order drop when he could not arrive before the horizon (E-200's pairing again), the closed section title falling back to "Claims to lodge", the landing putting the four signings' total gain beside the first signing's name, the flag watch missing held-back players, the empty-case headings, and a free held-back player listed under "Cannot be signed this week". Two were refuted: the sign-now gain wording (a presentation choice) and the loose sign-now validation (not reachable on shipped data). Both were tightened anyway. Version 34 went live at 07:46Z with the corrected sign-now sheet, because these findings concern Thursday's claims and version 33 was worse on both.
RULE:
- The place at a waiver run is waiverPlaceRange (src/mc_analysis.js). While matches before the run are unplayed, every win, draw and loss is tried, and a tie on points counts both ways because points for still moves. Once every match is played the place is exact. It is written as place_min, place_max, order_after and place_known, never as a single place. Every surface says "1st or 2nd of 8, set by the table after GW11" while that gameweek is unplayed.
- After this gameweek's deadline the sign-now part closes, with a note, but the next run's claims stay on the Draft tab, in the landing line and in the checklist (due at that run) until the run's own waiver time. Then the sheet steps aside.
- A held-back player is priced on the roster both parts leave, from the week he could arrive, and listed only while he adds MC_SIGN_MIN_GAIN before the horizon.
TESTS:
- qa/mc_optimisers.cjs: the builder's place equals waiverPlaceRange. Six fixture checks cover the range (an unplayed match gives 1st or 2nd; all played gives an exact place; a tie broken by points for; the run's own gameweek ignored; null without standings; today's pick as the place is not the range). The held-back rule has its mutation (part-one pricing fails).
- qa/smoke_wk.cjs 28b, re-stated: the range is recomputed independently from data/live.json's raw standings and matches, by recursion rather than the builder's counter. Mutations: a place the table does not allow, and today's waiver_pick written as the place.
- qa/components.cjs, each with its mutation:
  - after the deadline, the sign-now part closes and the claims stay; an hour after the run, the sheet steps aside;
  - the after-deadline landing line;
  - the closed title;
  - three tampered sheets (a rival's player, your own player, a drop already gone) hide the sheet;
  - the next-run checklist item.
- An after-deadline fixture renders df-signnow-closed.

### E-206 · v110 · closed · once GW19 entered the solved window, the manager's GW19 wildcard plan was silently dropped
CAUSE: pipeline/latest_wildcard.py builds the plan of record under the manager's choice (Wildcard 1 in GW19, E-179). It takes the proven never plan and plays the wildcard in GW19. It assumed GW19 was a held week, because the optimiser plans the first eight weeks and holds the squad after them. From GW12 the window (GW12 to GW19) is eight weeks, so GW19 is a solved week, and the script refused: "GW19 of the never plan is not a held week; nothing to rebuild". plan.cjs then logged "no GW19 wildcard plan in the timing file; the solver's plan is kept", and the solver's plan plays the wildcard in GW13. No check tested that the choice was kept: plan_legality's timing check accepts the solver's plan whenever managerChoice is absent.
CAUGHT: 26 Nov 2026, 19:37Z, on the GW12 run, from the solve chain's exit code (LATEST 1) and the log line. fixed_week.cjs, which calls the script on the shifted GW13-GW19 input, ran after the fix, so nothing wrong was written.
RULE: a held GW19 starts from its own squad. A solved GW19 starts from the squad GW18 leaves (its selling values plus GW18's bank). The never plan's own GW19 moves are replaced by the wildcard, which can reach any fifteen they could. Every week before GW19 stays the never plan's own, so plan.cjs's fold check and plan_legality's latest checks still hold. Under the manager's rules (the never case keeps GW19 free, noChip [19]) the plan of record must be his GW19 wildcard plan.
ADDENDUM (27 Nov 2026, the pre-ship review): the first fix still exited when GW19 is the first week of the window, which is the GW19 run itself, the week the wildcard is played. Two skeptics failed to refute it. That case now starts from the input squad at its selling values, with the input bank. The plan's note says so, and so do the Plan tab and the weekly block ("rebuild the fifteen this week, from the squad as it stands"); before the fix-round review on 27 Nov, those two still said "the no-wildcard plan to the week before". No test can reach it before the GW19 run: the window only shrinks to one week then. In that run the E-206 check below covers it.
TEST: qa/plan_legality.cjs E-206 checks that the plan of record plays the wildcard in GW19 with managerChoice set whenever the never case carries noChip 19. Its mutation, the solver's own plan kept, goes red. The existing latest checks replay the rebuilt GW19 under the full rules. GW12 result: GW19 wildcard 508.47 against never 505.69.

### E-207 · v110 · closed · three checks rested on the day's data, and one of them held a false rule
CAUSE: the first gate on the GW12 data (26 Nov) went red on three checks. None of them was a fault in the app.
- qa/components.cjs, A-TabDraft-renders-every-testid-it-owns, needed df-signnow-closed and df-held to be drawn by some fixture. The only fixture that drew them, MCP_SETTLED, is built from the live block. On 26 Nov the sheet has no next-run claim and no held-back player, so nothing drew either testid. The check was testing the day's sheet, not the component.
- qa/mc_render.cjs held that the review's avoidable points never exceed what the bench scored. That is false. Avoidable points are the best legal eleven less the eleven played, and a starter's minus points widen that gap. In GW11 Tarkowski started and scored -4 (a red card) while Kinsky scored 7 on the bench: 9 avoidable against 7 on the bench. The Review tab's copy made the same claim: "the bench scored X, of which Y was avoidable" and "Y of them were avoidable".
- qa/mc_rules.cjs builds a Draft roster with three midfielders from one club, to show that Draft has no club limit. It took the first club with four midfielders in the pool and did not check the roster. On 26 Nov that club was Arsenal, and Arrizabalaga, signed that week, made the built roster hold four Arsenal players.
CAUGHT: 26 Nov 2026, about 19:50Z, by the first full gate on the GW12 run (run 9), before anything was committed. The pre-ship review on 27 Nov (07:30Z to 07:50Z, two skeptics per finding) then found four more faults in the first fix:
- The bound it wrote, bench plus starters' minus points, was still false: "the bench scored" is a net figure, so a bench player's own minus points lower it without lowering what a better eleven gains.
- The two Review notes that today's data draws still said "avoidable bench points". The fix-round review (08:05Z to 08:20Z, two skeptics per finding) also found the Review tab's Draft footer still saying it ("Avoidable points are bench points the best legal eleven would have played"), and the new notes' wording did not parse.
- "and 1 were avoidable" was not pluralised.
- The constructed copy was skipped in a week with no next waiver run (the GW20 build), which would have put the coverage check red on data again.
RULE:
- A check states its rule and builds the case it needs. It never relies on what the day's data happens to hold (E-193, E-194).
- Avoidable points are bounded, pick by pick, by every bench player's points above zero plus every starter's points below zero, because a swap gains at most max(0, in) + max(0, -out). Every surface that prints them says so, or calls them simply avoidable points, never bench points.
TESTS:
- qa/components.cjs: MCP_SETTLED_RICH, a copy of the settled block built to hold one next-run claim (a fit free agent at status l, claimed for a roster player of the same position the signings leave) and one held-back player (a flagged free agent against another drop). TabDraft is drawn on it before and after the deadline, so df-held and df-signnow-closed are always reached. It is built by richFrom(). When the day's sheet has no next run, it stands in one, using the league's waiver time for that gameweek and the length of the waiver order, so the view's own checks pass. A second copy built with next set to null is drawn after the deadline. E-207-the-constructed-settled-copies-are-built-with-and-without-a-next-run and E-207-a-week-with-no-next-run-still-draws-df-signnow-closed-and-df-held-from-the-stand-in hold both. The second check failed (closed false, held false) until the stand-in carried the league's waiver time: the proof that it can go red.
- qa/mc_render.cjs: avoidable points stay within the per-pick bound in each played gameweek of both games, in the totals and in the data-avoid table. The mutation, an avoidable past that bound, goes red. review-a-bench-player's-own-minus-points-do-not-lower-the-bound tests the reviewer's case: a bench of 6 and -1 (net 5) with a 0-point starter. The best eleven gains 6; the bound allows it, and the net-bench rule refused it.
- qa/mc_rules.cjs: the club is one the roster holds nobody from, so the built roster carries exactly three of it.

### E-208 · v110 · closed · after the run, the Draft phase paragraph still gave one place for the next run (E-205 again), and the empty next-run panel gave none
CAUSE:
- E-205 fixed the sheet's next-run line, but not the phase paragraph. Once waivers settle, that paragraph listed today's waiver_pick as "The order for that run" and said "You are 2nd of 8". Read with the sentence before it ("locked until the next waiver run"), that is a single place for the next run. The place is a range until the gameweek before the run is played. The paragraph's next sentence said so ("set by the table after GW12"), so the page contradicted itself.
- When the next run had no claims, the panel said only "Nobody locked is worth a claim at the next waiver run, Mon 30 Nov 20:30 SAST" and gave no place at all. Part M's sentence for that case did the same.
CAUGHT: 27 Nov 2026, 07:45Z, by the render check of the pre-ship review (the version 36 build, before commit). It read the Draft tab with every section open, at 390 px.
RULE: a recurrence of E-205. After the run, today's order is named as the order at the run just gone ("You were 2nd of 8 there"), never as the next run's. Every surface that names the next run gives its place as the range: the sheet, the empty panel, the phase paragraph and Part M. Before the run, "You are" stays: the order then is the coming run's.
ADDENDUM (27 Nov 2026, the fix-round review): the first checks for this entry rested on the day's sheet, so they tested only one branch a day. The E-205 mutation also ran a copied predicate on a constant, so it could never fail. Two more texts were wrong in branches today's data does not draw. When the range had collapsed to one place, or the next run fell after the re-draft, the paragraph still said "a range". When the place was unknown, the panel read "where you pick a place not yet known of 8". The paragraph now follows the sheet's next run: a range while it is one, "so you pick 2nd of 8 there" once it is exact, and "The next waiver run falls after the re-draft" when there is none. An unknown place reads "where your place is not known yet" on the panel and in the weekly block.
TEST: qa/components.cjs, all on constructed copies of the settled block:
- E-205-E-208-after-the-run-the-phase-paragraph-names-the-run-just-gone-and-says-only-what-the-next-run-supports, over four cases: a range, an exact place, an unknown place and no next run.
- E-208-the-next-run-panel-gives-the-place-in-words-with-claims-without-and-when-unknown, over four cases.
- Their two mutations run the same predicate functions on the 26 Nov wording, and both go red.
D3-the-waiver-paragraph-names-the-full-order-your-place-and-the-settle-time-in-SAST still holds "You are" before the run.

### E-209 · v110 · closed · the free hit was only ever priced as a lens, so the plan held it to GW19, where it is lost; and both replays would have mis-scored a plan that played it
CAUSE: the manager's rule of 30 Nov 2026: "Wildcard needs to be take for gw19 in order to prime the squad for maximising points scored. The other chips should be taken in December but in the gw that maximises points scored." solve.classic models the wildcard, the bench boost and the triple captain, not the free hit, and its reference region is byte-checked, so the free hit was priced week by week as a one-week lens (solve.py's one_week_best against the solver's own plan) and the plan of record held it. Set one expires at the GW19 deadline, so a held free hit is simply lost. Building a free-hit plan exposed a latent defect in both rule replays (plan.cjs replayLedger and qa/plan_legality.cjs): each set the squad to the week's fifteen after every week, so the week after a free hit was replayed from the free-hit fifteen, with ten "transfers", nine hits, a wrong bank and false "rebuys". No plan had played the free hit before, so nothing had gone red.
CAUGHT: 30 Nov 2026, 07:20Z, on the GW13 pre-waiver run, while pricing the December chips by hand (scratch fh_scan.py): every December week for the free hit beat holding it, by 0.4 to 3.9 points to GW19. The replay defect showed on the first plan_legality run over the free-hit plan (GW16 "10 moves, 9 hits", GW17–19 bank −0.4).
RULE: (1) pipeline/free_hit.py, run after latest_wildcard.py, builds for every week of the month holding the first planned week (GW13 to GW18, the wildcard week excluded) the GW19 wildcard plan with the free hit in that week: the plan of record before it, the best fifteen for the week under the held squad's selling values plus the bank, then every later week solved again (solve_scenario.py never, 900 s, gap 0.004, then latest_wildcard.py, both unchanged, on a shifted input) from the squad and bank the free hit hands back, the count kept. It keeps the week whose plan scores most to GW19 and names a month-best week that differs. plan.cjs step 4b3 folds it over the GW19 wildcard plan (managerChoice stays "wildcard GW19"; chipChoice and freeHitGw say what was added); the bench boost is the re-solve's own week. Each plan is built from proofs, not solved jointly, so it is a floor. (2) In both replays a free-hit week spends nothing and adds nothing, and the next week starts from the squad and the bank as they were before it; the free hit's fifteen is not a purchase in the model's no-rebuy sense and its outs come back. (3) Lesson: a chip outside the optimiser needs its own legality model before it enters a plan.
TEST: qa/plan_legality.cjs E-209 checks that, under the manager's rules with the free hit in hand, the plan of record plays the free hit and any bench boost inside the month (by GW18) and the wildcard in GW19, and that its total is the best of the weeks built. Two mutations: the GW19 wildcard plan still holding the free hit goes red, and a week after the free hit that keeps the free-hit fifteen goes red on "transfer lists". The free-hit window mutation used the plan's first week, which stopped being outside the window once the data reached GW13; it now takes the week before the window (E-207's class: a rule, not the day's data). GW13 pre-waiver result: free hit GW15, bench boost GW16, wildcard GW19, 464.98 to GW19 against 461.05 holding it (GW13 462.62, GW14 462.75, GW16 461.47, GW17 463.20, GW18 462.55), every re-solve HiGHS Optimal.

ADDENDUM (30 Nov 2026, the pre-ship code review, 10 agents, two skeptics per finding, none refuted): seven minor defects, none reachable on today's plan, all fixed before shipping. (1) A week the manager fixed with fixed_week.cjs could take the free hit, and the fold cleared plan.fixedWeek, which silenced the E-186/E-195 checks: free_hit.py now leaves his own weeks out, and 4b3 carries fixedWeek and refuses a free hit on one. (2) Nothing tied the free-hit block to the GW19 wildcard plan it was folded over: the block now records that plan (total and weeks), plan.cjs refuses a mismatch, and plan_legality checks it with a mutation. (3) The shifted input cleared the bench boost when the weeks before played it, but not the triple captain: every set-1 chip flag is now rebuilt from those weeks. (4) plan_legality's buy-back mutation could pick the free-hit week as its selling week and go red on a legal plan: it skips that week. (5) The E-209 "held" mutation would have gone red in the GW19 run, where the check does not apply: it runs only where the check applies. (6) The Plan tab priced the GW19 wildcard against a plan that plays the free hit (5.8) instead of like for like (9.7, both holding it): the cost is now like for like and says so, and the landing says the solver's plan holds the free hit. (7) A plan that opens with the free hit (the GW15 run, if GW15 stays best) gave wrong copy: Part M's "no-wildcard plan to GW14", the Plan tab's "9 transfers with 1 free, no hit", and the weekly fallback's "no chip is played in it". Each now names the free-hit week, and the whole free-hit fifteen must be fit. Still open: data/weekly.js labels a free-hit first week `plan: "transfers"` (the field's three values have no free hit); the GW15 run should check its wording.

### E-210 · v110 · closed · two first-paint checks rested on the day's data: the Draft head-to-head while a gameweek is in play, and the landing's word count in a five-transfer week
CAUSE: (1) df-h2h-pre draws the build's head-to-head only when it is for the app's next deadline. On 30 Nov at 07:12Z every GW12 match had kicked off but FPL had not yet marked the week finished, so the build's focus (mcHorizon: the week in play) was GW12 while the app's next deadline was GW13; the panel rightly stayed away, and A-TabDraft-renders-every-testid-it-owns failed because no fixture reached that panel. No earlier run had been built inside that window. (2) The landing's move list joined its ten steps with " · ", and the word counter counts each middot, so the first five-transfer week (GW13) reached 104 words against the D1 limit of 100.
CAUGHT: 30 Nov 2026, 08:30Z, components on the GW13 pre-waiver build (349/351).
RULE: a check that depends on where the calendar sits gets a constructed copy that states its rule (E-207's class): components builds MCP_H2H_NEXT, the same block with its head-to-head moved to the next deadline, as a TabDraft variant. The landing's steps are joined with commas; the limit is unchanged.
TEST: components 352/352 on the same data: A-TabDraft-renders-every-testid-it-owns through the new variant, and D1's word check at its old limit (the GW13 landing now well under 100).

### E-211 · v110 · closed · the free hit and the bench boost were placed one after the other, not searched as a pair
CAUSE: E-209's free_hit.py tried the free hit in each December week and let the re-solve after that week choose the bench boost. A bench boost before the free-hit week was frozen where the GW19 wildcard plan had put it (GW16), and the GW19 wildcard plan itself was solved with the bench boost free, never with the free hit in view. The manager's rule asks for each chip "in the gw that maximises points scored", so the pair has to be searched as a pair. On the 30 Nov 07:12Z block the joint search found free hit GW15 with bench boost GW18 at 465.83, against 464.98 for GW15 with GW16. That margin (0.85) is inside the proofs' tolerance, so it is the best pair found, not a proven better one. The GW13 moves change with it (Barry and Silva in place of Konsa and Evanilson).
CAUGHT: 30 Nov 2026, 09:00Z, planning the second December pass with ultracode on, before anything shipped.
RULE: for every open week b of the month the GW19 wildcard plan is solved again with the bench boost allowed only in b (solve.classic's own allow and no_chip arguments; classic() untouched), and the free hit is placed in every other week on that plan, the weeks after it re-solved with the bench boost pinned to b when b comes later. Every pair is kept (timing.freehit.pairs), with the best per free-hit week (cands) and the best of all (best, with the plan it was built on). plan.cjs folds a pinned winner against that plan and carries the larger of the three proofs' gaps. 36 pairs and 6 pinned plans take about 47 s, three solves at a time.
TEST: qa/plan_legality.cjs E-211 checks that every pair is built and proven under 0.01 (its re-solve and its base) and that the plan of record is the best pair. Two mutations run the same predicate: a pair proven only to 5% goes red, and a pair better than the plan of record goes red. 64/64 on the 30 Nov block. components 352/352 and browser 185/185 on the joint plan's build.
ADDENDUM (30 Nov 2026, the pre-ship review of E-211, two reviewers and two skeptics per finding): ten findings, all fixed before shipping.
- The grid check passed with no grid or an incomplete one. It now requires the full grid wherever the joint search is due: the bench boost in hand, the triple captain spent, no fixed week, and two or more open weeks. Every pinned pair must be present. Two more mutations cover these cases.
- The pinned plans were solved on the unshifted input, so they could not hold the manager's fixed weeks. The joint search is now skipped when any week is fixed, and says why (pinSkip).
- A relative --in path made every pinned plan fail, because the child process runs in pipeline/. The path is now made absolute.
- no_chip also confines an unspent triple captain to week b, so the search is skipped while the triple captain is in hand. Each pinned plan now records whether it actually plays the bench boost in b.
- The bench-boost guard could never fire, and it is removed.
- The GW18 run with both chips held is out of scope: one open week, so there is no pairing.
- "36 pairs" counted plans built. There are 30 distinct pairs of weeks, and the copy now says so, without repeats.
- A pinned winner's Part M sentence and solve time named the never solve. Both now name the pinned solve.
- The broken Part M sentence is E-212.

### E-212 · v110 · closed · Part M printed "GW15NaN0.33%)": a stray unary plus in an E-209 fix, with every suite green
CAUSE: the review fix for a plan that opens with the free hit (E-209 addendum, item 7) left `... : ", the free hit this week") +  + ", every week after it ..."` in pipeline/partm.cjs. The second `+` is unary, so the string literal became NaN, and the sentence lost its middle. It was committed in 9b9dd0d. No suite reads Part M's text: partm.cjs writes CLAUDE.md and nothing checks what it writes.
CAUGHT: 30 Nov 2026, about 09:30Z, by the E-211 code review (a reviewer ran partm.cjs --print on a scratch copy). It never reached a published page.
RULE: partm.cjs refuses, with exit 3, any block carrying NaN, undefined or "[object Object]". The pattern has no word boundaries, because "GW15NaN0" has none around NaN. The first guard used \bNaN\b, which would have missed the very bug it was written for; its own mutation caught that.
TEST: components E-212-Part-M-prints-without-NaN-undefined-or-an-object-name runs partm.cjs --print on the committed data. Its mutation feeds the 30 Nov sentence to the same pattern and must be caught. 354/354.

### E-213 · v110 · closed · the landing and the Now tab called a week still in play "scored", from a stale history row
CAUSE: the standing line under the landing card printed "GW12 scored 10 against 11." on 30 Nov at 07:12Z. GW12 was still in play: FPL had not marked it finished, the entry's own live figure was 29, the history row for GW12 was stale at 10, and the average of 11 was provisional. The Now tab's `cmd-stand` printed the same row as "GW12 points 10 of 11 field". Both read the last history row and the event's average, and neither asked whether the week had finished.
CAUGHT: 30 Nov 2026, about 09:40Z, by the first-sight audit workflow (four personas at 390px, two critics). Every suite was green.
RULE: while the current event is not finished, both places say "so far" and read `live.entry.summary_event_points` when `entry.current_event` is that week. They never call the week scored, and the history row for it is not read. Once the week is finished they report the history row against the final average. The logic is `standingText(ctx)` and the `cmd-stand` branch in src/ui.jsx.
TEST: components first-sight-standing-line-* runs the rule on the committed data and on two constructed weeks: in play, where the history says 10 and the live figure 29, it must say "so far: 29 ... not final"; finished, it must say "scored 47 against an average of 11." first-sight-Now-tab-* checks the same on cmd-stand. The 30 Nov line is a mutation and must fail the rule.

### E-214 · v110 · closed · the Squad tab showed selling prices seeded from the season start, not FPL's own
CAUSE: TabSquad priced each sale with `sellPrice(now_cost, ctx.purchase[id])`. On a fresh device `seedState` seeds the purchase price from the season-start price, so a player bought since then showed the wrong figure: De Cuyper showed "sell £5.0m" where FPL's transfer record gives paid £5.1m and sell £5.3m. The solver and the plan were not affected; they use `MC.classic.sell`, baked from `/api/entry/{id}/transfers/`.
CAUGHT: 30 Nov 2026, by the first-sight audit (Audit 4, item P7), confirmed against data/mc_data.json.
RULE: the Squad tab reads `MC.classic.sell[id].sell` wherever the block carries it and falls back to the seeded figure only where it does not. The app's own quick search still seeds as before; that is a separate path and was left alone.
TEST: components first-sight-Squad-sell-prices-are-FPL's-own checks every row against the baked figure. Its mutation moves one baked price by £0.7m, and the row must move with it.

### E-215 · v110 · closed · the landing put the job due first last, and its tests pinned the old card word for word
CAUSE: the GW13 card opened with the Classic transfers, due Tue 1 Dec 20:30. The Draft claim, due nine hours earlier (Mon 30 Nov 20:30), sat in the fourth panel as a 24-word sentence. Ten "Sell"/"Buy" verbs ran together in one comma list. The December chips sat inside a closed reveal. The Chips tab showed the quick model's "no chip" in plain view under the plan's Free Hit GW15 and Bench Boost GW18. Components D1 pinned the old lead ("... before Tue 20:30 SAST."), the old Draft sentence and the Draft table key on the card. Redesigning the card failed three checks that were stating layout, not rules.
CAUGHT: 30 Nov 2026, by the same audit, before shipping.
RULE: the card's steps are numbered in the order they close, and each step's key names its game and its time. The lead names the Draft step first only when it closes first. The Draft step is verbs only, and its figures go to the Why reveal as a Draft sentence of their own. Sales and buys sit side by side, and a flagged sale says why it goes. Captain and vice sit in the Classic step. The plan's later chips have their own panel. The card stays under 100 words: 88 on the GW13 build. On the Chips tab the dated chip steps come first, and the quick model sits behind a labelled reveal. Per E-193, the D1 checks are restated as rules, never loosened. The lead must carry the Classic step and its date. The keys must open with a step number and a game, and run 1, 2, 3 in the order the steps close. The Draft step must name the sheet's first claim, and the Why reveal must carry its figures as a Draft sentence. Any table figure on the card must be the table's own.
TEST: components 377/377 on the 30 Nov morning block, with D1's three checks restated and the first-sight checks (E-213, E-214, December, season, chip steps, flagged sales), each with a mutation.

### E-216 · v110 · closed · the season view put the free hit inside the wildcard delta, and the month race held five rivals on reverted free-hit squads
CAUSE: the review of this round (two reviewers, two skeptics per finding, read-only) found five model defects in this morning's new pipeline before it shipped.
(1) season.py compared the plan of record with timing.now and timing.never. The plan has the free hit (GW15) and the other two paths do not, so "Wildcard 1 in GW19 instead of GW13: −3.3" was really the plan against the solver, free hit included. Like for like, it is −6.3.
(2) december.cjs held a rival on his last published fifteen. Five rivals had played the free hit in GW12 (one of them was the "to beat" team in Gentlemen's Sport Bar), and that fifteen reverts.
(3) A rival with one player the model does not carry was dropped from the race entirely. That overstates first place, and with no rival read every league would have said 100%.
(4) A rival's triple captain was dropped whenever his best bench-boost and armband weeks coincided (four rivals).
(5) The month table ignored points already banked when the plan starts mid-month. The committed 27 Nov block showed "November leagues, GW12" from zero.
There were three more defects. The season block folded on the data hash alone, so it would attach to another plan solved on the same data. A player sold and rebought in a later window kept his original selling price. Part M printed "level after GW19" whatever the numbers said.
CAUGHT: 30 Nov 2026, about 11:00Z, by the review workflow (wf_0f05aa45-687), before anything shipped.
RULE: the wildcard question is answered between paths that all hold the free hit: timing.latest (Wildcard 1 GW19), timing.now (the solver's week) and timing.never. The plan against latest is the free hit's own worth, said apart. season_ep.cjs writes a plan digest (planKey), and precompute folds the season only when the data hash and the digest both match. fetch_live.cjs fetches the previous week's picks for exactly the rivals who played the free hit. december.cjs holds them on those picks, or counts them unread, and never on the free-hit fifteen. Unknown players score nothing instead of removing the rival. The triple captain goes to the best week other than the bench boost's. Points banked earlier in the month are added to every side, and the race waits while such a week is in play. With no rival read, it refuses. Every "level after GW19" is read against each path's own proof (the sum over windows of gap × total).
TEST: components first-sight-season-rule now ties all four paths to the plan file's totals and checks the three like-for-like deltas. A new mutation puts the free-hit-inclusive delta in the like-for-like slot, and the rule must catch it. On the morning block, with the free-hit rivals' GW11 picks fetched: wildcard GW19 against GW13 −6.28 (−9.73 to GW19, +3.45 after, inside the proofs' 7.7); against none +1.01; the free hit +5.35; the plan against the solver −0.93. Components 379/379 and plan_legality 66/66 on the morning block; 374/374 and 62/62 on the committed one.

### E-217 · v110 · closed · the Draft tab had no "full assault": no fifteen to aim for, no week-by-week plan, no before-and-after head-to-heads
CAUSE: the manager asked (30 Nov 2026, about 11:00Z) for the "best possible draft squad for a full on assault to score the maximum points". The Draft tab answered in pieces: the claims sheet, the solved roster further down, and the month's head-to-heads on today's roster. Three things were missing:
(1) the whole fifteen to aim for, with each change marked as a claim or a signing;
(2) a week-by-week signing plan to the re-draft;
(3) the head-to-heads replayed on the improved roster.
The first panel was the claims sheet, so a first-time reader saw lodging mechanics before the goal.
CAUGHT: 30 Nov 2026, by the manager's ask. His scope (AskUserQuestion): free agents, plus trade asks listed apart.
RULE: pipeline/draft_assault.cjs writes PRE.draftAssault, tied to the data hash through precompute. It uses the engine's own functions only (mc_engine, mc_analysis); solve.classic() and solve.py are untouched.
- The best fifteen is the Draft solve's roster, PLAN.draft. Each change is labelled by how it is made (a claim before the waiver run, with its modelled chance of landing, or a signing after it).
- The weekly plan starts from that fifteen. Each week it signs the fit free agents that add most over the next L weeks, like for like. L is searched (1 to 6 weeks, or the whole span), and the L whose plan scores most to the re-draft is kept, so a later line can swap a signing out again. Each gain is printed with its window, e.g. "(+0.4 over GW13–15)". It never re-signs a dropped player and is never below the fifteen held.
- Trade asks are the top five by the manager's gain. They are marked "needs their yes" and never counted.
- The December head-to-heads and the league race are replayed for today's roster and the assault, on the same seeds.
- The values are Draft points only, never added to a Classic figure.
On the Draft tab, df-assault is the primary panel and opens with tonight's step: the claims sheet's own instruction and due time. Then come the fifteen, a values table (as is, the fifteen, weekly), and three reveals (week by week, the head-to-heads, the trade asks). df-claims follows straight after, closed. The panel hides when a match price is typed on the Odds tab, or when the build does not carry the assault; each case has its own note.
TEST: components D3 first paint is restated as a rule (E-193), not loosened. df-assault is primary and open; it names tonight's claim from draftClaimsView; df-claims comes straight after it, closed. The claims-sheet rules read the sheet opened, as before. New E-217 rules, each with a mutation:
- the fifteen is legal (2/5/5/3, every add from the free pool, every move like for like);
- it is the solved roster, worth PLAN.draft.value;
- every weekly line is a pool player for a same-position drop, never re-signed;
- the weekly total is at least the fifteen's, and at least every look-ahead tried;
- the expected wins equal the sum of the win chances;
- the tab draws the panel, and hides it under a typed price.
The mutations are an illegal fifteen, a rival-owned player, and a weekly line signing a dropped player back. MCP_NOASSAULT covers df-assault-none. Components passed 385/385 on the committed block. On the 30 Nov 11:05Z Draft block, every Draft rule passed; its Classic plan was not re-solved, so the Classic rules were not run there.
REVIEW (wf_5b12d08c-8af, two reviewers, two skeptics): seven findings, all fixed before the commit. After the run, the fifteen and the weekly plan count a locked player only from the next run (E-203's class). The weekly plan leaves out players the waiver model gives rivals tonight. A flagged add is held back. The head-to-heads are paired (one simulation, three sides). The place after the run is a range (E-205). The race is labelled "the fifteen held". No week left means ok:false. Components passed 393/393 with the new rules and their mutations.
SECOND REVIEW (the full review workflow's final verdicts, read 30 Nov about 12:15Z): four more findings survived, all fixed.
- The panel ignored the clock. It now steps aside with its own note (df-assault-stale): when it was built for another gameweek or another plan, when a pre-run assault's waiver time has passed, or when a settled one's deadline has passed.
- Each weekly gain was printed without its window, under a note that said "to the re-draft". The gains are measured over the kept look-ahead, which is now printed on every line.
- No rule read what the panel prints. New rules read the rendered df-assault:
  - every values cell in its column, every tag, every head-to-head line, the wins, and every weekly gain with its window;
  - after the run, the place range, the "sign now" lead and each tag;
  - a signing the next run swaps out is named "for this week only".
  Each rule is checked against a mutated block run through the same predicate.
- Two mutations could never fail (their guard was their own assertion). Both now mutate the block. Every E-217 rule has a real mutation.
Components passed 420/420 on the committed block and on the fresh 12:02Z block.

### E-218 · v110 · closed · the Draft app at first sight: a pre-run build read as pre-run after the run, injured trade targets led the asks, and the landing could lose the Draft step
CAUSE: the manager asked (30 Nov, about 12:00Z) to "complete everything in the app that relates to Draft and publish the app asap". An audit workflow (wf_476e58a2-506) ran four lenses, each finding checked by two skeptics: first sight, Draft outside its tab, the waiver phases, and live truth against the Draft API. Of 34 findings, 29 survived and 5 were refuted. The ones fixed:
- **After the run's time** (the window between tonight's 20:30 SAST run and the next rebuild), a pre-run build still read as pre-run. The claims title said "Claims to lodge", the phase paragraph said "Until then every move is a claim … You are 1st of 8", and the quick check said "Your claim order". The pool said "waiver claim", the checklist said "Once waivers settle", and the solved panel showed the claim unlabelled. Only df-claims hid itself.
- **Trade asks** led with E.Le Fée (knee, 25% to play), twice. Four of the five assault asks were flagged, and no flag was shown on either trade panel. The gains also counted GW13, whose trade time had already passed (Sun 29 Nov 20:30 SAST).
- **The weekly plan** gave a second answer for this week: "GW13 Ampadu for Janelt" sat beside a one-claim sheet. After the run it labelled lines "sign now" that the sheet rejects, and it could sign back the player dropped at the run.
- **The landing** dropped the Draft step whenever the Classic solved plan was set aside (a typed price, a flag, another hash).
- **The header** named only the Classic deadline, and its free transfers and bank had no game label.
- **The league route and Part M** asked for "about 10 wins" from 7 matches, and labelled the expected total at GW19 as points "from your 7 matches".
- **After the deadline**, with no claim waiting, the sheet said "out of date until the next rebuild", a rebuild that only comes after the next run.
- **Smaller items:**
  - the checklist said "Lodge the 1 Draft claims … first";
  - the solved panel after the run did not say the solve ignores the lock;
  - the "left out" note named rivals' fourth claims without saying so;
  - the step key had no SAST.
CAUGHT: 30 Nov 2026, about 12:05–12:40Z, by the audit workflow, before anything shipped.
RULE:
- **One predicate for "the run has happened":** waiversProcessed, or the clock past the run's time on a build made before it. Every Draft panel reads it: the assault, the claims title and phase paragraph, the solved panel (df-solved-before), the pool, the quick check (df-waivers-scope) and the checklist.
- **Flags before trades:** the assault's asks are fit players only, and the flagged ones are counted apart. df-trades names each flagged target with status and chance.
- **Trade timing:** findTrades measures gains from the week a trade agreed now first counts (the league's trade time, MC.asOf), and df-trades-when says so.
- **The weekly plan** starts the week after: this week belongs to the claims sheet. A player dropped this gameweek (MC.draft.tx) is never signed back.
- **The landing's fallback card** keeps the Draft step (ld-draft-app).
- **The header** shows "Draft claims Nh left" while the run is ahead, and labels the deadline Classic (status-draft).
- **A target beyond every remaining match** reads "out of reach", and the expected figure is the total at the stop.
TEST: components, with these rules and their mutations:
- E-217-audit: after the run's time; the landing keeps the Draft step; the header countdown;
- E-217: the sheet's own week; asks fit and timed; this week's drop never signed back;
- R-route: never more wins than matches.
Restated, not loosened (E-193): D3 trades (a flagged target carries its status), D1 cmd-next (one claim in the singular), and R-route (the expected total at the stop). Components passed 417/417 on the committed block and 432/432 on the fresh 12:02Z block.
LOW ITEMS, fixed the same afternoon:
- The assault names this week's eleven with the fifteen (df-assault-xi, in the week-by-week reveal; a rule checks eleven of the fifteen, a legal shape, and the engine's best, with a mutation).
- "Since the last build" counts price moves only for the Classic squad and plan, and labels each one "Classic price".
- The sheet head says a line's gain is the player against the drop, and the totals count the best eleven, so +9.2 and +9.1 can differ.
- The sign-now instruction carries the next run's claim with its time.
STILL OPEN: the live match-day card (simple mode, after the deadline) has no Draft line, so a next-run claim is only on the Draft tab and in the full-mode checklist until that run.
Three more clear once FPL marks GW12 finished (Classic events[12].finished was still false at 13:00Z):
- the Draft surfaces that still treat GW12 as unplayed;
- the GW12 head-to-head focus;
- Mbeumo's GW12 minutes.

### E-220 · v110 · closed · "Wildcard 1 now or before GW19" was not answered like for like: the now path held the free hit while the plan of record played it
CAUSE: the manager asked (30 Nov, about 13:40Z) to "maximise points scored by GW38" with "a clear comparison between taking the WC 1 now or before GW19 deadline". The plan of record plays the free hit and bench boost in their best December pair (GW15 and GW16, E-209 and E-211) and Wildcard 1 in GW19 (E-179). The solver's own path (Wildcard 1 in GW13) was only solved holding the free hit. So the season view's GW13-against-GW19 delta mixed a chip difference into the wildcard question.
CAUGHT: 30 Nov 2026, while planning the evening run (round 6), before anything shipped.
RULE:
- **The same pair search from the now path.** `FH_BASE=now python3 pipeline/free_hit.py` runs the free-hit and bench-boost pair search from timing.now.
  - It refuses unless the wildcard is in the first window week and every gap is under 0.01.
  - Once the prefix has played the wildcard, the suffix carries wildcard=False, and `solve_window(..., wc_spent=True)` skips latest_wildcard.
  - It writes timing.freehitNow and never timing.freehit; the default run stays byte-identical.
- **plan.cjs folds it as timing.nowFh,** checked against st.now: one wildcard, in the first week; the same prefix and base signature; the December month; and every gap under 0.01.
- **The season view gains a fifth path, nowfh** (season_ep.cjs, season.py, precompute.cjs), with two deltas: wc_timing_fh = plan − nowfh, and freehit_now = nowfh − solver.
- **The plan-wcnow panel** shows two columns, Wildcard 1 GW13 (now) and Wildcard 1 GW19 (your plan):
  - rows: each week, December, to GW19, GW20–38, and the season;
  - this week's action under each;
  - each week's eleven, captain, vice and bench in order;
  - one verdict.
  It reads "now" only when the wildcard week is the next deadline.
- **Result on the 12:02Z block:** WC GW13, FH GW15, BB GW16 gives 472.77 to GW19 (20 pairs, all Optimal). Season to GW38: 1715.61 against the plan's 1709.73, so GW19 is −5.88 on the season (−7.85 to GW19, +1.97 after). It is the manager's call (E-179).
TEST:
- plan_legality nowFhVerdict: the rule replay is legal; one wildcard, in GW13; the free hit and bench boost in December; the prefix is now's GW13 row; total = Σ epNet; the grid is complete; best = max. Each has a mutation.
- components:
  - the season rule over five paths (the deltas equal the path differences), with a mutation;
  - E-220: the panel's cells come from the plan file and the season block; swapped columns are caught; "now" shows only when it is next.
- Counts: components 422/422; plan_legality 76/76 on the fresh block.

### E-221 · v110 · closed · the best eleven and bench order were not shown for every gameweek, and the full season stood apart from the gameweek and month
CAUSE: the manager asked, twice on 30 Nov, to "hyperfocus" on "the best 11 and bench order for each discreet gameweek", "for both draft and classic". He then asked for "score the most out of all players in a particular GW, Month and the full season" and chose "Most points, any player" (not rank-seeking).
- **Classic week table (plan-week-table):** it showed moves, chip, captain and expected points only. Each week's eleven, bench and second keeper were in PLAN.plan.weeks and never shown.
- **Classic horizons table:** it stopped at the chip window (to GW19). The full season to GW38 lived only in the season view.
- **Draft:** it showed only GW13's eleven. Its part is in E-219.
- **What the new rule caught on the committed 27 Nov block:**
  - GW12 captain Gomez (3.96) against Calvert-Lewin (4.98) in the eleven. GW12 was plan.fixedWeek, the manager's own team under his rule of 5 Nov, not the solver's.
  - The GW16 Bench Boost eleven was 58.66 against a best legal 62.78. With the chip, all fifteen score, so the solver's split between eleven and bench is arbitrary. The points were unaffected, but the printed "eleven" would lose 4.1 if the chip were not played.
CAUGHT: 30 Nov 2026, about 13:55–14:20Z, by the new components rule on its first run, before anything shipped.
RULE:
- **Every planned Classic week prints its own eleven by line** (weekXiLine), each line sorted on that week's expected points (E.ep). It also prints the captain and vice ("Triple Captain" if played), and the bench in its stored order with the keeper last.
- **A fixed week** prints as the manager set it, marked "(your own team, fixed by your rule)", and is never re-judged.
- **The Bench Boost week** prints the best legal eleven of that fifteen (E.bestXI), with the bench in points order and the armband on the best. It says "this eleven is the one to set in case the chip is not played". solve.py classic() is untouched.
- **The horizons table carries four rows:** GW13, December, to GW19, and "Season, to GW38" (from the season block solved for this plan). Best is the highest season total of its paths; its cost is what that path gives up to GW19.
- **A lens line** names the best full-season path against the plan, inside or outside the solves' proofs.
- **plan.cjs keeps each horizon candidate's first-week eleven, bench and second keeper,** so every lens line prints the eleven it would field.
TEST: components:
- **The week rule:** each week's line names the eleven, the armband and the bench in order. A brute force over that week's fifteen finds no legal eleven above the printed one (0.01). The bench runs in points order, and the armband is on the best. Mutations: a swapped bench; a worse starter; a fixed week judged as the solver's.
- **The season row's cells.** Mutations: a stale row; another plan's season block shows no row.
- **Each lens names its first week's eleven.** Mutation: a lens read against another lens's eleven.
- **Counts:**
  - components 429/429 on the 27 Nov block;
  - components 445/445 and plan_legality 67/67 on the 30 Nov 12:02Z block (plan.cjs re-folded);
  - the 390px screenshots of the week table and the horizons were read by eye.

### E-222 · v110 · closed · a defender could wear the plan's armband, and the as-is eleven ranked on another model than the plan's
CAUSE: the read-only audit of 30 Nov 2026 (workflow wf_ecaaa400-0b9) recomputed every week's eleven, armband and bench order in both games. Four auditors produced seven findings, and each finding went to two skeptics. Two survived both skeptics:
- **The armband (CLS-NOW-2).** solve.classic sets the armband on the eleven's highest expected points in any position. In GW19 it named Gabriel, a defender (6.578), over Isak (6.562). C1 rule 2 is a hard gate (master prompt, rule 4): attackers only, never a flagged player. With the vice fallback counted, Isak is worth +0.32. The same armband stood in the plan of record, in timing.now and in the GW19 free-hit list.
- **The as-is eleven (CLS-NOW-1).** asIsClassic ranked the fifteen on engine.js xp1, while the plan ranks on the ported engine. So the Squad tab started Verbruggen and the Plan tab started Kinsky from the same two players, about 0.84 lost on the plan's points.
- **Refuted (under the 0.05 threshold, or cosmetic):**
  - the plan-wcnow strings put the keeper first (now last anyway, for consistency);
  - the as-is benches ran in position blocks (now in points order);
  - the 12:02Z block had no nowFh (a coverage note).
- **Confirmed as optimal:** every other eleven in both games. The audit also confirmed expected-points order as the bench rule. An exact auto-sub enumeration finds ordering by points-if-he-plays better by 0.001 and 0.004 in two Classic weeks, under the threshold.
CAUGHT: 30 Nov 2026, about 14:20–14:45Z, by the audit, before anything shipped.
RULE:
- **The armband gate.** `c1Arm` gives the armband to the eleven's best unflagged MID or FWD on that week's points, and the vice to the best other unflagged player. As the app makes `mc`, `c1PlanArmbands` puts every planned week of every path through it once: plan, noWildcard, undecayed, timing.*, the free-hit best, horizon candidates and the free-hit list.
  - Where the armband moves, the week keeps `c1 = {from, give}`, and its line says "The armband stays off X (house rule …), N less on paper".
  - The solver's figures stay as solved, and solve.classic is untouched. A fixed week is the manager's own.
- **One lineup builder.** `weekLineup` (the Bench Boost week's best eleven, plus the gate) is shared by the week lines, the week table's captain column and plan-wcnow, with the keeper last.
- **The as-is elevens** rank on the plan's engine (`asIsMc`), with engine.js as the fallback. CLAUDE.md N2b is restated to match.
- **The first-paint word gate.** With plan-wcnow leading, the held-free-hit season line (plan-season) moved behind the reveal `pl-season-held`, keeping the Plan tab's first paint under the 500-word gate: 530 words on the fresh block before the move.
TEST: components.
- **E-222 rules, each with its mutation:**
  - every planned week's armband is C1's, and a moved one keeps the solver's pick; mutation: a defender's armband in the raw plan is moved and noted;
  - the week line's armband and vice are C1's; mutation: a line putting the armband on the best defender;
  - the Classic as-is eleven is the best legal eleven on the plan's points, with the bench in order and C1's armband; mutations: the engine.js eleven, and a worse starter;
  - the Squad tab prints that eleven;
  - the Draft as-is eleven is the best on the plan's points, with the keeper last.
- **Restated (E-193):**
  - E-221's armband check (previously the eleven's top points, now C1's), with its fixed-week mutation judged against the real block;
  - first-sight-season (the line shows on first paint, or behind its reveal under plan-wcnow).
- **Counts:** components 462/462 and smoke 73/73 on the 27 Nov block. On the 30 Nov dry-run block (pre-waiver live data, the chain re-run with E-223): components 472/472, smoke 73/73, plan_legality 76/76.

### E-223 · v110 · closed · the Wildcard 1 now comparison would have dropped out of tonight's build on a 0.01 rounding difference
CAUSE: the dry run of pipeline/fullchain.sh (30 Nov, about 14:30Z, on live pre-waiver data) ended with every stage at exit 0. plan.cjs still left timing.nowFh out: "it was built on another timing.now than this file's".
- free_hit.py recorded the base total as the sum of the rounded weeks (468.32). solve.classic's own total rounds the unrounded sum (468.33). plan.cjs's fold check, within 0.005, refused on the 0.01.
- The default (latest) base passes, because latest_wildcard.py's total is that sum already.
- Without the dry run, v38 would have shipped without the Wildcard 1 now panel and without the fifth season path, and no suite would have gone red.
CAUGHT: 30 Nov 2026, about 14:40Z, by rehearsing tonight's chain.
RULE:
- free_hit.py records the base plan's own total (`LT["total"]`), falling back to the sum.
- Re-run on the dry-run copy, the fold reads "Wildcard 1 now with the free hit folded as timing.nowFh (WC GW13, FH GW14, BB GW16, 472.66)".
- season.py then solves five paths: nowfh 1719.37 to GW38 against the plan's 1711.21 on that pre-waiver data.
- The default base is unchanged. The other run-to-run differences are the re-solves landing elsewhere inside their proven gaps.
- **Rehearse the night's chain whenever the chain changes.** A stage that exits 0 can still leave a fold out; read plan.log's fold lines.
TEST: plan_legality nowFhVerdict passes 76/76 on the dry-run block with the fold present. The routine (retests/ROUTINE_30NOV_EVENING.md, step 3) checks that data/pre.json carries five season paths.

### E-219 · v110 · closed · after the run, the Draft sign-now part ranked free agents by points to the re-draft, not by this gameweek's points, and named no eleven, bench order or horizons
(Written after E-220 to E-223: the work ran in a worktree and merged at 764b412.)
CAUSE: the manager's rule of 30 Nov 2026 was to "check all the remaining free agents that can improve my team for primarily GW13 and secondarily to get as close to the top of my pool by GW20". His answer: "GW13 points above all". The sign-now part after the run (buildDraftSheet, E-203) fell short in three ways:
- **It ranked by points to the horizon.** It used greedySwaps, which takes the largest gain to the Draft horizon, so a signing that raised this gameweek but cost points to GW20 was never made.
- **It screened too few players.** It checked only the top 14 free agents a position (draftMoves perPos).
- **It never said how many it checked.**
He also asked to "hyperfocus on the best 11 and bench order" and for "most points from any player, in each gameweek, month and the full season". The Draft tab named neither the eleven nor the bench after the signings, and Classic's plan-horizons had no Draft twin.
CAUGHT: 30 Nov 2026, from the manager's asks, before the 20:30 SAST waiver run.
RULE:
- **weekFirstSwaps (src/mc_analysis.js) builds both parts of the sheet after the run.**
  - It checks every fit free agent against every same-position roster player, one line at a time.
  - It takes the swap that raises this gameweek's best eleven most, above 0.01. Swaps within 0.005 of that are tied, and the tie goes to the larger gain to the re-draft.
  - When nothing raises the week, it takes a swap that leaves the week level and gains at least MC_SIGN_MIN_GAIN.
  - It never takes a swap that lowers the week by more than 0.005.
  - The sheet carries rule "week-first", checked {agents, pairs}, nextChecked and weekOnly.
- **What each line shows.** Each line carries its GW figure and its To-GW20 figure; a line that loses points to GW20 is marked "costs later".
- **Step 1 of the assault** prints the gameweek with the signings, the as-is figure, and the win chance against the opponent (draft_assault.cjs weekNow).
- **Elevens and bench order.**
  - df-signnow-xi shows this gameweek's eleven and bench order after the signings.
  - df-assault-xiweeks shows one line a week to the re-draft, on that week's planned roster.
  - Both use M.bestXI: the outfield bench by points, then the keeper marked (GK).
- **df-horizons**, in a closed reveal: rows GW / month / re-draft; columns As is / Your plan / Best (windowBestSwaps, floored at the plan) / Its cost.
TEST:
- components: 18 E-219 checks, rules and mutations:
  - the first sign-now line is the best swap;
  - no line lowers the week;
  - the counts;
  - weekOnly;
  - the GW and To-GW figures and the "costs later" marks;
  - the elevens and bench orders on both panels;
  - the horizons' cells and columns.
- **Restated at the freeze (E-193):** two mc_optimisers checks still held the sheet to the old horizon rule and went red in run.sh. The Draft agent had not run that suite.
  - The replay now checks every line is the week-first swap left, and that none qualifies after the last. Mutations: the first line paired with another player; the first two lines in the horizon's order.
  - The exhaustive check is now on the gameweek: the signings' GW eleven comes within +0.25 of every like-for-like fifteen. Mutation: the first signing undone.
- **Counts:**
  - 27 Nov block: components 462/462, mc_optimisers 59/59, smoke 73/73, mc_full 346/346.
  - Dry-run block on live data: components 472/472, mc_optimisers 58/58, smoke 73/73, smoke_wk 40/40, mc_full 346/346.
- **Same commit, the mc_full fix:** the run.sh pass found c1Arm, c1PlanArmbands, weekLineup and asIsClassic (E-222) throwing or returning NaN on junk input. Each now guards its input.

### E-224 · v110 · closed · on an iPhone 17 in portrait the ⋯ menu opened over the header
CAUSE: the menu was a sibling of the header with a fixed `top:calc(70px + var(--sat))`. The header's height follows its status line, and on the 30 Nov 17:28 SAST block that line carried six items ("Draft claims 2h left" and the Classic deadline among them). It wrapped, so the header ended at 148px against the menu's 129px. CI's iOS suite caught it on f85f44c (IOS27-02), after v38 had been published.
RULE: the menu renders inside the header (`.hdr` is `position:relative`) at `top:calc(100% + 4px)`, so it always opens just below the header, whatever the status line holds.
TEST: checked in Chromium at four sizes with the long status line, menu top against header bottom: 402×874 (180 against 177), 390×844, 320×568, and 874×402 landscape. Also run: components 472/472, smoke 73/73, buttons 10/10, and browser.py's visual signatures. IOS27-02 runs on CI (WebKit).

### E-225 · v110 · closed · before the waiver run the Draft claims sheet still ranked by points to GW20, against the manager's rule "GW13 points above all"
CAUSE: E-219 (30 Nov 2026) put the sheet after the waiver run on the manager's rule (weekFirstSwaps). The sheet before the run (buildDraftSheet returned buildClaimSheet's B7 object) still ranked first choices by each player's gain to the Draft horizon, paired the solver's adds with the solver's drops, and kept the order the deterministic stress test valued most to GW20. On the 30 Nov 17:28 SAST block it opened with "Mbeumo for Cunha (+6.6 to GW20)". The week-first answer, worked out by hand that evening, was Mbeumo for Janelt, then Manzambi for Cunha and Branthwaite for Mukiele, plus two backups the rivals do not list (Pinnock for Mukiele, Tonali for Cunha): GW13 expected 44.81 against 44.40 for the first three alone and 43.33 for none. Over the rivals' modelled claims, claims 2 and 3 land only about 40% and 12% of the time.
CAUGHT: the manager's rule of 30 Nov 2026, checked by hand against tonight's block before the 20:30 SAST waiver run.
RULE:
- Before the run, buildDraftSheet returns buildClaimSheet(…, { weekFirst: true }), which is weekFirstClaims in src/mc_analysis.js.
- First choices: weekFirstSwaps over the fit waiver pool for the coming gameweek. Its best eleven comes first, the horizon only breaks ties within 0.005, and no line may lower the week.
- The list is then optimised on the expected next-gameweek best eleven over claimsMC's rival draws (activity-weighted rivals, lists ranked to the horizon). It uses 2000 runs at seed 909 with common random numbers, through claimsMC's new optional opt.value hook.
  - Backups are appended greedily while the mean rises by more than 0.005. A backup is a fit pool player off the roster, for a drop already on the list or any outfield roster player, that raises the week as a single swap on today's roster.
  - Then the best adjacent swap is taken if it rises by more than 0.005, and the search goes back to appending, until neither moves the mean.
- Each line carries kind (first, or backup with of = the first choice for the same drop, or null) and gainWeek: on the roster the earlier first choices leave, or on today's roster for a backup. It also carries gain (the same swap to the horizon), land and costsLater (gain < 0).
- The sheet carries rule "week-first", weekNow, weekIfAll, weekExpected (with weekP10/weekP90), weekStress, runs, seed, checked, candidates and tried. It keeps sheet, sim, landed, lost, valueNow, valueStress, valueAll/allFirst, altValue (the first choices alone under the stress test), held, rivals, land, meanValue/p10/p90 (the list's horizon value over the same runs) and orderings (the lodged list against the first choices alone, on GW points).
- buildClaimSheet without weekFirst stays the parity-proven B7 horizon sheet.
- weekly.cjs writes each line's GW and To-GW20 figures and "costs later". Before the run too, a line that raises the week by more than 0.01 is not a conflict. precompute must agree line for line.
- draft_assault's pre-run fifteen is the sheet's first choices.
- df-claims prints # / claim / GW13 / To GW20 / Lands, with "backup for X" and "costs later" marks, and opens with "GW<n> expected X with these claims (Y as is, Z if every first choice lands)". The strip carries the horizon figures. The landing's Draft step names the same sheet's first claim, and its line and Why carry the week line.
TEST:
- mc_optimisers, new E-225 rules, each with its mutation:
  - the first choices are weekFirstSwaps' lines (mutation: the first choice paired with another of my players);
  - no line lowers the week, and every GW figure is the swap's (mutation: a backup dropping my best outfield player for the pool's worst, -1.8);
  - runs are between 1500 and 4000 at MC_WEEK_SEED;
  - the expected GW13 mean, recomputed over draws rebuilt independently in the suite, equals weekExpected (44.801 against 44.801);
  - land odds match a recount (mutation: two lines' odds exchanged);
  - no single appended backup (23 candidates) or adjacent swap raises the mean by more than 0.005 (mutation: the list without its last backup);
  - weekNow and weekIfAll are the roster's, and weekExpected sits between them (mutation: a figure above every first choice landing).
- Restated, never loosened (E-193):
  - mc_optimisers:
    - "before the run buildDraftSheet is buildClaimSheet byte for byte" now means the week-first buildClaimSheet (mutation: the B7 horizon sheet is not it);
    - the E-126 gain check now measures the roster's swap (mutation: the player-for-player gain);
    - the backups rule now requires `of` to name the first choice for the same drop (mutation: of pointing at another first choice);
    - "the ordering kept" is now "the lodged list has the most expected GW points" (mutation: a reported list beating it).
  - components:
    - D3 sheet lines with GW/To-GW20/Lands, backup and costs-later marks and the week line (mutations: lines without their GW figures, another expected week; plus a count check of backup and costs-later marks);
    - D3 strip (mutation: another expected value);
    - D3 stress note (the list under the stress test against the first choices alone);
    - D3 orderings (the lodged list marked, the other not);
    - D1 landing Why (mutation: a Why off another expected week);
    - E-217 fifteen before the run is the first choices' roster at its value (mutation: the solver's fifteen in its place).
  - smoke_wk: draft-claims-are-valid-against-the-draft-api accepts a week-first line that raises GW13, measured independently with bestXI and squadValue (mutation: the last claim re-pointed at the worst fit pool player is caught).
- Counts, on both the committed block and the 30 Nov scratch copy (they are the same data): components 479/479, mc_optimisers 74/74, smoke 73/73, smoke_wk 42/42, mc_full 3000 346/346, plan_legality 76/76; also parity 51/51, mc_separation 45/45, mc_rules 46/46, mc_render 67/67.
OPEN (review, 30 Nov): components does not yet assert outright that the pre-run sheet is week-first (its checks branch on C.rule); the smoke_wk E-225 mutation is conditional; three low test-strength items. To close in the next round.

### E-227 · v110 · closed · the "Wildcard 1 now" free-hit and bench-boost grid was built on a weaker solve than the plan the app shows as "now"
CAUSE: The first-week-wildcard problem is solved more than once (the main plan in solver_out.json, the timing file's "now", sometimes the long solve). plan.cjs keeps the highest objective of them as timing.now. free_hit.py with FH_BASE=now built its grid on the timing file's own "now", and plan.cjs checked the fold against that same file, so the two agreed with each other and not with what was written. On 30 Nov 19:17Z the main plan reached 465.71 and the timing file's "now" 465.31, with four different players in the wildcard fifteen: timing.nowFh (468.77) sat on a fifteen the app never showed as "now".
CAUGHT: CI on 99fe731, qa/plan_legality.cjs E-220 (two checks red: the wildcard fifteen is not timing.now's; base 465.31 against now 465.71). The local chain did not run plan_legality, and the commit was pushed before the local gate had finished, so CI was the first gate to see it. Nothing was published on it. The figures quoted to the manager from that block (468.77; 64% to GW19) were corrected in the next reply.
RULE:
- free_hit.py (FH_BASE=now) builds on the kept plan, chosen exactly as plan.cjs chooses it: the main plan, replaced by the long solve and then by the timing file's "now" only on equal params and a strictly higher objective. It prints which one it used.
- plan.cjs checks the fold against the kept plan (the object it writes as timing.now), never against the timing file's own "now".
- pipeline/fullchain.sh runs qa/plan_legality.cjs straight after plan.cjs (stage LEGAL) and stops on a red line, so a block that breaks its own rules is never carried to season.py, weekly.cjs or the build.
- A refresh is committed only after the local gate has been read, or, when it is pushed first for CI, nothing from it is quoted as final until CI is green.
TEST: qa/plan_legality.cjs E-220 as it stood (the fifteen and the base total against timing.now, with its mutation "a wildcard fifteen that is not timing.now's goes red"); the chain's LEGAL stage on every run.

### E-228 · v110 · closed · the app printed its calls without saying how sure it was, and nothing showed how well its own figures were calibrated
CAUSE: every decision the app printed (Wildcard 1 now or in GW19, the week's moves, the armband, each Draft head-to-head and each claims-sheet line) was a point estimate, or at best a solver's proof tolerance used as if it were forecast error. The GW6–12 backtest showed the raw simulation is overconfident: one week ahead its 80% ranges held 76% of outcomes, three weeks ahead 68%, and its three-week chances scored worse than a coin flip on Brier. Nothing in the app said so, and no figure was scored against what happened.
CAUGHT: the manager's asks of 30 Nov 2026: "Attempt to incorporate an element of statistical certainty." "Where possible, include a statistically grounded measure of certainty and state the assumptions or limitations behind it." "Make sure everything is 100% appropriately calibrated using the most technological advanced techniques methods methodologies technologies and all the best available resources." House law A2.5 answers the last one: calibration is measured and shown with its error, never certified "100".
RULE:
- Three tracks built it against one contract.
  - The certainty track writes PRE.certainty (pipeline/certainty.cjs on src/mc_certainty.js, constants frozen with provenance in data/certainty_cal.json). For each decision it gives the chance that option a is the better choice, from common random numbers (one simulation per week, sides in canonical order) plus the model's own error added once and analytically (variance components and a mean shrink fitted on GW6–12). It carries the mean, p10/p50/p90, the split of the spread and the basis (weeks, seed, players that differ, approximations, limits).
  - The calibration track writes PRE.calibration (pipeline/calibration.cjs): a scorecard of every probability and range the app shows, raw and calibrated, each with a 90% interval from resampling whole weeks. Its forecast ledger (pipeline/score_ledger.cjs) scores every published forecast when it resolves.
  - The UI track (src/ui.jsx) reads them through certaintyEntry(mc, id), certaintyText(entry, scale) and calibrationView(mc), all total on junk. certaintyEntry answers only when PRE.certainty.hash is the plan's hash, and refuses an entry whose game is not its id's ("c-" Classic, "d-" Draft: N3), whose favours contradicts its p (p is the chance a is better, so the favoured side holds at least half), whose word is not one of the five, or whose p is outside 0..1. Absent, stale or malformed blocks draw nothing anywhere.
- CertaintyLine prints one line, "How sure: N% that the better call is X (word)." ("X comes out ahead" for a Draft head-to-head):
  - the chance of the favoured option, rounded down to a whole percent (as the pipeline's own formatter does, so it never overstates or crosses a word's threshold) and clamped to 1%..99%;
  - the word read off that chance with PRE.certainty.scale (under 60% "a coin flip", 60% "leaning", 75% "likely", 90% "very likely", 97% "near certain"), never the entry's own word against its chance;
  - the 80% range of that option's margin in whole points with signs;
  - "(part approximated)" when basis.approx is not empty, and "beyond what the record can test" when beyondRecord is true.
- Placements, each behind something closed at first paint, so no first paint grows (Review gains only its closed section's six-word title):
  - Plan, the plan-wcnow-weeks reveal: "c-wc-nowfh" (to the chip stop) and "c-wc-nowfh-season" (to GW38), each led by its horizon, then the closed pl-sure note for those two.
  - The landing's Why reveal: "c-moves-<gw>" and "c-armband-<gw>" of the first planned week, each led by the week, then the closed ld-sure note for those two.
  - Draft, the df-assault-h2h reveal: a sentence saying the match lines' win chances are the raw simulation and the line under each is the same match after calibration; one line per "d-h2h-<gw>" under its match, led "After calibration:"; then the closed df-sure note for exactly the matches drawn.
  - Draft, inside the closed df-claims section: each sign-now and next-run line's own "d-signnow-<add>-<drop>" or "d-claim-<add>-<drop>", then the closed df-claims-sure note for those lines. The pre-run claims sheet has no entries: the certainty pipeline writes them for the two-part sheet only.
  - Review: the closed rw-calib section holding CalibrationCard, drawn by CalibrationSection after TabReview (TabReview lives in src/mc_ui.jsx).
  - Entries with no line (c-wc-now, c-wc-latest, c-wc-never and their seasons, a head-to-head after the assault's last listed match) are not printed, and neither are their limits.
- CertaintyNote says the method in three plain sentences, the evidence from cert.cal (80% coverage before and after calibration at one and three weeks, player error against about the outside benchmark's figure, indicative only since its player pool is not known, deadlines and player-weeks, the error of a printed chance and the highest chance tested), and every limit of exactly the entries its panel prints (ids): a limit they share once under "Every call here", each entry's own under its label, no cap.
- CalibrationCard prints one row per measure: the raw value and its interval, the calibrated value and its interval or a dash, the weeks and observations, the verdict and the fix used (in plain words). A value that rounds to zero prints unsigned. Rows outside the agreed shape are left out and counted on the card ("N measures left out: not in the agreed shape."). The ledger prints counts: none resolved yet; under eight resolved "too few to say yet"; else the Brier score and how often the 80% ranges held, never "100%" (a range that always held says so in words) and never a perfect "0.000".
- The engine keeps using DATA.model.calib. Nothing calibrated feeds the solver except under Part J's promotion rule.
- Found at verification and fixed before integration (never twice): the note capped its limits at twelve and listed limits of calls no panel prints while dropping those of the calls it does; the head-to-head panel showed two win chances for one match with nothing saying which was which; an entry whose favours contradicted its p was drawn as "31% that X is the better call", and the suite pinned that as correct; the app rounded to the nearest percent while the pipeline rounds down, so "60% (a coin flip)" could print; a scorecard row with an unlisted method vanished silently; the card printed "−0.00", the ledger said the same thing twice and could print "100%"; "the plan's 5 moves is the better call". A fixture that marks every field must still obey the contract's own relations (favours against p, the word against the chance), or the suite certifies the defect.
TEST:
- qa/components.cjs builds CERT_FIX and CALIB_FIX from the contract with the plan's hash: a distinct marker in every label and number, the pipeline's own word for each chance, favours from p, seven limits of each entry's own plus one its game shares, and two entries no panel prints (c-wc-never-season, d-h2h-99). MCP_SIGN is a constructed sign-now line, so a sheet line's own entry is reached in a week that has none. FIX entries for CertaintyLine, CertaintyNote, CalibrationCard and CalibrationSection; TabPlan, TabDraft and GwActionCard variants carrying the fixtures.
- The rules, each with its mutation:
  - CE0 the fixtures build, MCP_SIGN and MCP_SETTLED_RICH included (a missing one is a FAIL, never a skipped placement);
  - CE1 every printed number is its entry's and the sentence names the better call (a moved p90 and the old "X is the better call" are caught);
  - CE2 a chance of 1, for either side, prints 99% (an unclamped 100% is caught);
  - CE3 the favoured option is the one named (a and b swapped is caught);
  - CE4 fourteen chances print their floor and word, the entry's own word never prints against its chance, the block's scale is read (a rounded print and an entry-word print are caught);
  - CE5 every placement reaches its testids (the three notes, the sentence and the sheet lines included), each line is its own entry's with its lead, the head-to-head lines lead "After calibration:" (a removed lead is caught), and eleven bad blocks (absent, another plan's hash, entries not an object, junk entries, ok false, out of range, p above 1 alone, p below 0 alone, favours against p, a word not one of the five, a string) draw nothing in any of the four placements;
  - CE6 N3 both ways, with entries that claim the other game refused (the entry check without its id would accept one);
  - CE7 first paint word for word the same with the fixtures on Plan, Draft, the landing card, Command, Rivals, Chips, Squad, Odds and Lab; Review is TabReview's own text plus exactly the closed title (a line on first paint is caught);
  - CE8 every figure of the note, and on each of the four placed notes every limit of each printed entry, once, and none of an unprinted entry (a cap of twelve is caught);
  - CE9 every scorecard row, tag and the ledger; two rows outside the shape left out and counted (the count unprinted is caught); the ledger at 0, 3 and 9 resolved, never "100%" or "0.000"; no "−0.00";
  - CE10 the views are total on junk, and a junk scale falls back to the design's.
- Mutation runs on the built file (each turns its rule red): rounding to the nearest (CE1, CE4, CE5), a capped list of limits (CE8), no favours guard (CE5), no p range guard (CE5), the head-to-head lead removed (CE5), "−0.00" (CE9), the entry's own word (CE4), the left-out count unprinted (CE9), "100%" from the ledger (CE9).
- Counts on the committed block are in the fixer's report: the five red components checks below are unchanged from a1c9545, every E-228 check green.
- Rendered at 390px, on the fixtures and on the two pipeline tracks' real output for the committed block: no horizontal scroll, no type under 11px.
INTEGRATED (30 Nov 2026, the three tracks merged on one branch):
- pipeline/precompute.cjs folds data/calibration.json (only on this plan's hash) and builds PRE.certainty in the same run, deterministically (a second run leaves data/pre.json byte for byte the same); pipeline/fullchain.sh gains PRECOMPUTE, LEDGER (score, then append) and SCORECARD before BUILD; qa/run.sh runs qa/certainty.cjs beside qa/calibration.cjs.
- The three open items closed. Read at 390px on the shipped block: both next-run claim lines draw their own "How sure" line (Cunha for Tonali, Mukiele for N.Williams); the scorecard draws every row with none left out; no first paint grew past its gate (Plan 481 words, Review 426, Draft 224, Rivals 212), no sideways scroll, no type under 11px.
- CE7 restated at integration (E-193): once the pipeline folds the real blocks, the shipped PRE carries certainty and calibration itself, so "without" is the block with both taken out, and the shipped block is held to the same first paint as the fixtures.
- The settled-block suite failures listed above are E-229's.

### E-229 · v110 · closed · the first block baked after a waiver run turned three suites red, and the calibration layer's own check found raw chances still printed as if they were calibrated
CAUSE: two things met on 30 Nov.
- (a) The block of 19:17Z was the first baked after a waiver run since E-219 and E-225, and its sign-now part was honestly empty (364 fit free agents, 1,637 swaps, none raises GW13). qa/components.cjs, qa/mc_separation.cjs and qa/mc_optimisers.cjs each built their "before the run" world by flipping one flag on the shipped block, so the pre-run rules read a settled sheet (a week-first rule on a horizon sheet, no GW figure on its lines), and every mutation that needs a signing had nothing to change. The empty-part sentence also still said "improves your roster to GW20", against the manager's GW13-first rule.
- (b) The conformance check of the calibration layer against its own plan found figures the layer did not reach: December's "first in the league" chances were printed as drawn (69, 73, 62, 48, 62 and 48% if rivals hold), though they assume the plan scores its full forecast and that every side's simulated spread is right, and on the record neither holds; the Draft month table and the head-to-head panel printed a drawn win chance with no word saying so; and the claims sheet printed the model's own land odds, which on the 16 lodged claims that were not certain by rule scored worse than a flat three in four (Brier 0.273 against 0.188, a coin 0.250; 12 of the 16 landed), while of the 10 claims the model itself put at 100% only 9 landed.
- (c) The first cut of the fix was itself wrong in three places, found by an independent read-only review before anything shipped: a drawn win chance ("win chance 87% → 87%") still stood unlabelled on the Draft first paint beside a calibrated one for the same match; the Lands column gave any line the model put at 100% the record "9/10", though the scorecard defines certain by rule as first in the order and first on the list, and those ten model certainties are not that class; and the Draft month table rounded the manager's chance up when the entry favoured the opponent (100 minus a floor) and compared a calibrated total (a tie as half) with a drawn one that counts a tie as nothing.
CAUGHT: (a) CI on a1c9545 (components 475/480, then mc_separation 44/45 and mc_optimisers 63/65 behind it); nothing was published on it. (b) the read-only conformance review of the merged tracks, before anything shipped; (c) a second read-only review of the fix itself, again before anything shipped. On the night itself the model gave Branthwaite a 12% chance and he landed, and gave Pinnock 88% and he did not.
RULE:
- A suite reads each Draft rule on its own kind of block. qa/lib_prerun.cjs (and the same rewind in qa/components.cjs) rebuilds the pre-run block by taking the run's processed claims back out of draft.tx, and builds a settled block that has sign-now lines whatever the week holds. Where a mutation needs a line the week does not give, the suite plants one in a copy and says so; it never skips. The shipped settled sheet keeps its own rules (the sign-now replay, valueAfter, the exhaustive bound on the week's eleven, the next run's place and time, both held-back rules), named "on the settled block as shipped".
- An empty part says the rule as it is: "no fit free agent raises GW<n>'s best eleven, or is worth a move by GW<h> at no cost to it", with the counts checked (a level swap is signed only from MC_SIGN_MIN_GAIN, so "adds Draft points" was stronger than the rule). The pre-run note and Part M (pipeline/partm.cjs) say the same.
- A chance the app prints is the calibrated one where the block carries it, and a drawn figure is named as drawn:
  - pipeline/december.cjs writes firstCal {p, lo, hi, n, per4, k, prior, note} beside every first-place chance (every side's spread widened by the measured factor, the plan's level averaged over a stated judgment, 0.93 give or take 0.07). decemberView prints firstCal in both columns, held to 1..99, only when every league carries a sound one (never a mixed table), and the lead says what was done ("mark your plan down for its record and widen every side's spread"), not that the figures are calibrated: the level is a judgment and nothing has been scored. The range, the drawn figure and the judgment, in the block's own numbers and with the rivals kept at full forecast said (not as a lean in his favour: a data-only reading of the level puts these chances lower still, about 17, 18, 14, 9, 13 and 9%), sit behind "How sure are these chances"; without it the drawn figures print under "as drawn, not calibrated: read them as optimistic". The plan's total is "if it scores its full forecast".
  - The Draft month table prints the manager's own chance from PRE.certainty ("d-h2h-<gw>": p is his chance, a tie as half), rounded down whichever side the entry favours, all or none, and its note gives both win totals on the same count (the drawn one is the entries' pRaw). The head-to-head panel labels its build-time figure "as drawn", gives the calibrated line under it and, where the entry carries an outside check of the same match (basis.alt), that figure with its interval beside it. The week line on the Draft first paint says "win chance as drawn" (the certainty layer adds no first-paint words, CE7); the assault's expected wins say "as drawn" and its league race "simulated and not calibrated".
  - landOddsView and landOddsText: where PRE.calibration.maps["land-odds"] is this plan's, a claim that is certain by rule (he picks first in the run and it is the first line on his list, the scorecard's own definition) says "by rule"; every other first choice prints the record's flat rate as the simplest fraction within two points (12 of 16 is 3/4), whatever the model's own odds say; a backup prints none; nothing prints 100%. Without the map the model's own figure prints, capped at 99%. The note, with the record's own counts, sits behind the orderings reveal and says the expected-week figures still weigh each claim by the model's odds; the landing says "certain by rule" or "lands about N times in M on the record of lodged claims".
  - Part M leads with the calibrated December chances and Draft match chances, the drawn ones in brackets.
- The edge shrink has two classes (data/certainty_cal.json): "searched" for a choice the optimiser picked from many (0.735), "given" for a match-up nobody chose (head-to-heads), fitted on the pool the sides come from (the top 14/44/44/22 by rating, 0.856, SE 0.248), with the other pools and an outside walk-forward's 0.89 (0.58 to 1.18) stored beside it; each head-to-head entry carries the chance under that outside figure as basis.alt.
- A drawn figure put beside a calibrated one is the same quantity on the same count, or the sentence says how they differ. A fixture that marks a class (certain by rule, a backup, the favoured side) is built from the definition, never from the model's output that happens to coincide with it today.
- The forecast ledger voids a claim not lodged as written (only while the block still holds the whole run; otherwise it waits, never voids), settles a land row as soon as its run has processed, scores one row per event in each series, and logs December's chances drawn and calibrated side by side, so the two can be told apart when the month's table closes.
- Closed on 1 Dec 2026, the verifier's five smaller findings and the literal:
  - The ledger scores one row per event, series (kind), horizon (resolveGw minus the gameweek the row was made for) and chance-or-range, the one with the latest time whatever input hash it was published under, and counts the rest as repeats, so a refresh under a new hash before a deadline never scores one match twice.
  - December's firstCal range is the chance at the judgment's own 10th and 90th percentiles of level (mean + sd × the normal's 10th and 90th percentile, each held to the judgment's bounds), not the 10.4th and 89.6th read off the grid, and p stays the grid average.
  - Each shrink class stores seLine, the jackknife SE of its fitted line at each horizon 0..maxH, and modelError, basis.shrink.se and the limit sentence all use seLine at min(h, maxH) (one week ahead 0.275 given and 0.240 searched, where the straight line gave 0.248 and 0.219); a seLine that is there but malformed refuses the class.
  - range-top's note says whether the plain ranges hold by its own interval and gives the centre with its interval over all the elevens (on target) and the ratio on the top-EP elevens alone with their count, "too few to say", stored as maps["range-top"].params.topEpLevel, while the limits keep the sentence about the plan's own sides.
  - The ledger's armband row is logged only when the entry's a names the plan week's captain and its b the vice, with the same "not logged" reason otherwise.
  - firstCal's note names the plan's record as below its forecast without a figure, since december.cjs reads no measurement of it.
- Found by the verifier of those fixes and closed the same morning (1 Dec): a ledger row published at or after the deadline of the gameweek it was made for is counted and never scored (`lateRow`), so the row kept really is the last before the lock; past the longest horizon measured the limit sentence says the standard error is held as well as the slope; the fit's own reliability check runs on the searched class with its jackknife line, the model the decisions use (one-week coverage 0.7867, the error of a printed chance 0.081); and a bundle is built in a tree with a real node_modules, because a worktree's symlink bakes other module paths into dist.
- Found by the independent check of that follow-up and closed before the 14:00Z freeze (1 Dec). Past the longest horizon measured the limit sentence printed the searched class's floor (0.289) for a head-to-head, which is the given class (0.3), two lines under a sentence that named the right figure; it now names the entry's own class (`horizonLimit`). qa/calibration.cjs part (j) took its rows' time from data/pre.json, so a pre.json rebuilt after the GW13 deadline on a block not pulled again would have turned it red on correct code (E-193's class: a check resting on the day's data); its appends now carry a time of their own, an hour before the deadline of the block's next gameweek. The mutation harness counted a mutant that never loaded (a file that was not there, a replacement that did not compile) as a bite. A row without a gameweek of its own was placed by ordering the deadline and its time as strings (`madeOf`), wrong inside the deadline's own second and for a time written with an offset. Rows published after the lock were counted under the repeats' label, and a series whose only settled rows were late said "nothing settled yet". That commit's message said "nothing else moved", which was too strong: the reliability and by-origin tables of the fit's own check moved with it (19 and 7 fields), as they should; no other constant, no entry's chance and no ledger key did.
- Found by the rehearsal refresh at 11:29Z (1 Dec), the first chain run on a ledger that already held a publish, and closed the same hour. qa/calibration.cjs part (j) held every ledger row to the day's input hash and to no outcome at all, so the second refresh before a deadline (116 rows under the night's hash, 75 under the day's) turned it red on correct code, and the first settled gameweek would have done the same on Friday. It also read every league row in the ledger against the day's block, and FPL had begun to recalculate three of the manager's mini-leagues after a new team joined one (place 0, every total 0, one more in its size), so the night's rows for two forecast leagues no longer matched the block. Both are E-193's class, a check resting on the day's data, and both are restated as rules: the ledger is append-only over publishes (every row this PRE writes is in it, each key once, every row a sound chance or range, nothing settled before its week, an outcome stamped with its time), and the league rows held are the ones this publish writes, none of them on a league the block carries with no place. The pipeline was right throughout: it logged no row for the two leagues and kept the night's rows.
- Two reviewers read f3e060d independently (tests, then code and words), both to ship, with eleven minor notes; the ones closed the same hour: the later of two rows is the later in time, not the greater string; a row that settles on a gameweek before the one it is logged for is late (a forecast made after its own week had locked was scored as on time when it carried no gameweek of its own); the summary's clause for late rows is shorter, since the app drops a note over 400 characters; the lock is held on a row made a week before it settles, `madeOf` at the deadline's own millisecond, the horizon sentence's gameweek on a far week, and a season entry on its simulated window rather than on carrying no sentence (that check would have gone red on correct code once a plan's window ran past the longest horizon measured).
TEST:
- qa/components.cjs: the E-219 and FIX-30NOV rules on a rebuilt pre-run block and a settled block with lines; the empty-part wording with its counts and both older wordings as mutations; the no-NaN scan over fourteen sheets, six of them empty with their counts missing, empty or junk; the empty week-first note on every block. E-229 rules, each with mutations or a fixture the first cut fails: the December table (the adjusted chance in both columns and the lead's words; no firstCal, and seven unsound firstCals, each give the whole drawn table, never mixed, never NaN; a chance of 1 prints 99% and of 0 prints 1%), the reveal's rows, the judgment in the block's own numbers and the 4% sentence in percentage points, the Draft month table (his chance rounded down; 0.4099 with the opponent favoured prints 40%; both totals on one count; no certainty block, and one match missing, each give the whole drawn column), the head-to-head label, calibrated line and outside check (six unsound checks print none), the week line and the assault's totals named as drawn, the Lands cells (D3 states the flat rate by reducing landed over lodged; "by rule" only when he picks first, shown by moving his place in the order while the model's 100% stays; no map, and six unsound maps, each give the capped model figure; one cell on eighteen literals), the note behind its reveal with the record's counts, the landing's sentence in both places in the order and with a rate that has no small fraction.
- qa/mc_separation.cjs and qa/mc_optimisers.cjs as restated, with the plants; qa/certainty.cjs properties 17 and 18 (the shrink classes, firstCal: no widening and level 1 gives the drawn chance, the factor and the level each move it); qa/calibration.cjs parts (j) and (k).
- Read at 390px on the shipped block: the December table 34/21, 35/12, 28/15, 19/8, 27/8, 19/8 (drawn 69/47, 73/27, 62/35, 48/18, 62/18, 48/19); the Draft month 78, 60, 53, 52, 51, 55 with 3.5 wins expected (3.9 drawn on the same count); GW13's outside check 79% (71 to 85).
- The six closed on 1 Dec 2026, each with a mutation that turns it red:
  - qa/calibration.cjs (k): one armband event under two hashes at two times scores once with the later row's outcome and counts the earlier as a repeat, a row made a week earlier scores apart; mutations put the hash back in the key and drop the horizon, and part (j)'s recount, which keyed on the hash, is restated on event, series and horizon (E-193).
  - qa/certainty.cjs 18: lo and hi equal the whole chance recomputed under a judgment fixed at its 10th and 90th percentile of level, in every league, held and with chips; the mutation reads them off the grid's mid-point quantiles again.
  - qa/certainty.cjs 17: at one week, two weeks and past maxH the two classes' model variances differ by exactly the seLine figures, seLine is the fit's own jackknife SEs, every entry's basis.shrink.se and limit sentence carry seLine at its horizon, and a short or non-numeric seLine is refused; mutations use the straight line, read past maxH, plant the straight line's values, print the straight line in the basis, and read a malformed seLine, and the old "differ by (seBeta0² − seBeta0²) × c²" check is restated on seLine (E-193).
  - qa/calibration.cjs (k): range-top's note says "hold" exactly when 80% is inside its interval, prints the centre's interval, says "on target" and names no open error when 1 is inside it, and carries the top-EP ratio recounted here with its count and "too few to say"; mutations restore the old sentence and take the ratio over every eleven.
  - qa/calibration.cjs (k): an entry whose vice is not the plan's, like one whose captain is not, logs no armband row and gives the reason; the mutation checks the captain only.
  - qa/certainty.cjs 18: firstCal's note says the record is below its forecast with no figure for it; the mutation puts "about 0.86" back.
- qa/certainty.cjs: a mutation whose anchor is not in the source reads as never applied, not as a bite (the harness is held to that by its own check; before, a moved anchor still printed PASS). qa/calibration.cjs (k): a row published half an hour after its gameweek's deadline is counted, the last row before the lock is scored, and a copy without the lock is caught.
- The second check's fixes (1 Dec), each with mutations. qa/certainty.cjs 17 holds the horizon sentence on constants built in the test, where the two classes' floors and last standard errors differ (mutations print the top-level floor, read the standard error at the first week, and fire at exactly maxH), and on the day's block for every entry (a season entry's later weeks are solved totals with a sentence of their own); the harness's own check now includes a file that is not there and a replacement that does not compile, both "never applied". qa/calibration.cjs (j) states the lock on its own fixture (the same rows stamped half an hour after the deadline settle and are never scored); (k) holds the lock and `madeOf` at the deadline to the millisecond and a millisecond before it written +02:00 (mutations order them as strings and let the exact deadline through), dates the latest-republish pair before the lock and scores it with the calendar, and holds the summary's late count and "none scored" (mutations count a late row as a repeat and say "nothing settled yet"). qa/verify.sh I14b: no module path in dist/index.html leaves the tree (852d550's worktree bundle carried 378 by this check's pattern).
- qa/calibration.cjs (j), restated after the rehearsal (1 Dec): the append-only rule with four mutations (one of the day's rows taken out, a row settled before its week, a key written twice, a chance above 1), green on a ledger under two input hashes; the league rows of this publish only, a league carried without a place never logged and never matched by its last place.
OPEN:
- The level judgment (0.93 give or take 0.07) is a judgment between the plan's record and 1, not a fit; the ledger scores these chances when December's table closes. Nothing above 75% has been tested yet.
- The land-odds record is 16 claims at six runs, replayed outside this script ("too few to say"); the chain does not rebuild it yet.
- No calibrated counterpart exists yet for the Draft league race, the rank forecast's own match chances (named as that forecast's own draws) or the simulated month total; each is named as a simulation where it prints.
- From the two reviews of f3e060d, not closed: the call site that passes an entry's own class to the horizon sentence is held only on the day's block (a second stage run on constants with a short horizon would hold it on any day); the ledger note is held under 400 characters only on small fixtures, not with every clause present at three-digit counts; build.cjs writes module paths relative to the directory it is run from, so qa/verify.sh I14b also fails a sound bundle built from outside fpl/ (its message now says so).
- The season entries' rest-of-season standard error (restSeBeta, 0.376) is still the straight line at the longest horizon, where the searched class's jackknife line gives 0.393; no figure for it is printed and its effect on a printed chance is small. To set at the next refit, with qa/certainty.cjs 17 restated for it.

### E-230 · v110 · open · the plan of record changed two of its five buys on inputs that had barely moved: its solves stop at a tolerance wider than the gap between the two plans
CAUSE: the plan of record (Wildcard 1 in GW19) is built on the "never" scenario, the plan with no wildcard before GW19, and then on free_hit.py's search over the free-hit and bench-boost weeks, which solves that programme again with the bench boost pinned to each week. The chain solved the scenario three times at tolerances of 0.4% to 0.5% and kept the best objective; the search's solves stop at about 0.2%. A 0.4% tolerance on a total near 450 lets the solver stop up to about two points short of the best plan, and 0.2% about one, and where it stops depends on its search path, not on the data. On 1 Dec the rehearsal refresh at 11:29Z gave 451.44 and 449.38 for the same programme on the same input, minutes apart; the night before, on expected points that differ by 0.02 a player, the best had been 452.62. The plan's buys moved from Gabriel and Barry to Konsa and Isak with no flag, no news and no change in any player's forecast behind it; the one real change was Tavernier's price (6.8 to 6.9), which left the night's plan 0.1 short at its GW19 wildcard.
CAUGHT: 1 Dec 2026, the rehearsal refresh before the 17:00 SAST sweep, by a plain diff of the old plan against the new and a re-score of both on the fresh block (the night's plan 461.13 with its GW19 wildcard 0.1 over budget, the fresh one 460.30). Nothing was published on the 11:29Z plan.
FIX (part): pipeline/fullchain.sh asks each of the three scenario solves for a 0.1% proof (it was 0.4%). solve_scenario.py keeps a result only when its objective is better, so the request cannot make the kept plan worse; a solve that does not close in its 900 seconds returns its best plan under the same rule. Measured on the 11:29Z input, in the chain: now 465.62 (objective 408.99 against the kept 408.08) in 101 seconds, later 462.32 (405.74 against 405.39) in 73, never 452.79 (394.85 against 394.38) in 38, the three side by side in 1.7 minutes, and the GW19-wildcard plan built on "never" 455.78 against 454.20. A side solve of "never" proved 452.79 to 0.006%, and it buys Konsa, Hill, Tavernier, Isak and Silva. So "Wildcard 1 now against GW19" now compares two plans proven to 0.1%. The plan of record itself did not move: after the free-hit and bench-boost search it is the same 460.32 with the same weeks, because that search's own solves decide its first week. The night's plan re-scored on the fresh block is 461.13 with its GW19 wildcard 0.1 over budget, so the two first weeks are level to within a point on every count made: the proven "never" plan favours Konsa and Isak by about 0.2, the searched plan favours Gabriel and Barry by about 0.5 to 0.8, GW13 alone favours Konsa and Isak by 0.46. The manager was told it is a tie, with these figures.
RULE:
- A change in the plan between two refreshes is reported with its cause: a flag, news, a price, a forecast, or the solver's own tolerance, and when it is the last the two plans are scored on the same block and the difference is given in points beside the plan's own range.
- A plan is compared with the one before it on the same block and the same prices, never total against total across two blocks.
- The proof a plan carries is part of what is reported: a kept scenario's gap is on the plan (plan.proof) and plan_legality holds it under 3%; the chain asks for 0.1%.
TEST:
- qa/verify.sh I14c: pipeline/fullchain.sh carries three scenario solves and each asks for --gap 0.001.
- Read on the day, not a gate: the three scenario logs' gaps and totals, and the old plan re-scored on the new block.
OPEN:
- free_hit.py's solves (the bench boost pinned to each week, and each re-solve after a free hit) still stop at about 0.2%, which is wider than the gap between the two first weeks of 1 Dec and between its own best chip weeks (free hit GW15 with the bench boost in GW17 460.32, in GW16 460.28). Until they are proven tighter, a first week or a chip week that changes between refreshes by less than a point is reported as level, not as a new call.
- The first solve of each run (solve.py at 0.5%, chip_timing at 0.4%) is unchanged, so a refresh costs the tighter solves' time on top (1.7 minutes on 1 Dec, up to 15 if a proof stalls). The plan the app shows carries no line yet that says how it differs from the last one published and why; today that is said in the reply.
- A plan published earlier is not offered to the solver as a starting point, so a refresh cannot yet say "the standing plan is still within a point of the best".

### E-231 · v110 · closed · the first refresh after a five-transfer week turned ten suites red: the game had added a phase that is not a month, and eight checks carried assumptions the season had outgrown
CAUSE: three things arrived together on Friday 4 Dec 2026.
- The game's own data changed shape. bootstrap-static gained a phase that is not a month: "Festive Fixtures", gameweeks 16 to 19, lying across December and January. pipeline/bake.js carried every phase but Overall into gw.phases as a month, so the months no longer tiled the season.
- The noon refresh ran before the game had marked GW13 finished (all ten fixtures were final). data/validate_live.cjs refuses that state by design, and pipeline/december.cjs refuses to build a month's table while one of its gameweeks is in play, which took the December panels, certainty 18 and two E-229 checks down with it. That is not a defect: a refresh taken in that window is not publishable, and it was not published.
- Eight checks held assumptions that were true every week until this one: (1) bake A6 summed a buyer's picks to the newest gameweek against his history to the last finished one, and counted his history after he had been sold; (2) unit_engine priced everyone from the GW1 fifteen at his season start, which is wrong for a player sold and bought back (Konsa, bought back in GW13 for 4.9); (3) unit_engine read a hold as the search losing value when the limit widened; (4) smoke_wk asked for moves on every week, where C2 step 4 holds on a margin under 0.8; (5) mc_optimisers asked a week-first claims list to raise the value to the horizon, which a "costs later" line does not; (6) components and smoke read a flagged captain's name in a step that sells him as the flag rule being broken; (7) three component fixtures leaned on the live data carrying a flagged player in the fifteen, a league table mid-recalculation and no survivor elimination yet; (8) calibration (j) asked every publish for a league row from data/forecast.json, a snapshot whose places stop matching the block the week after it is made.
- Two things in the app itself: the Plan tab's first paint reached 518 words (two notes both saying the plan leaves nothing in the bank), and since E-230's tighter proofs the choice panel printed the proof tolerance as "about 0" because it was rounded to a whole point.
CAUGHT: 4 Dec 2026 by the gate on the scheduled noon run (12 of 40 steps red, two of them the Safari suites this container cannot launch). Nothing was committed or published from it. Fixed the same afternoon on a pull at 14:53Z, after GW13 was marked finished. The restated checks and the app changes were then read by two independent reviewers (ship, with one mutation that could not fail on the rule it named and minor notes; all taken), and both GW14 teams were recomputed apart from the app.
FIX:
- pipeline/bake.js splitPhases: the months are the one chain of phases that tiles gameweek 1 to the last without gap or overlap (the shorter first where two could continue it, then the lower id; a dead end is given up); every other phase goes to gw.overlays. With no chain nothing is guessed: all come back as months and A9 refuses the block. Every reader of gw.phases still gets months and nothing else.
- src/ui.jsx: five sentences on the Plan tab's first paint say the same in fewer words (495); the proof tolerance is rounded up to a tenth of a point, in all three places it is printed; the finishing-forecast panel names every gameweek finished since its data ("GW13 has been played since, so the Now column and every forecast here are as they stood then").
- The eight checks are restated as rules, each with a mutation or a second direction (below). None was removed and none had a bound moved.
RULE:
- A phase the game publishes is a month only if it tiles the season with the others; anything else is an overlay and is carried apart, never dropped and never read as a month.
- A check that depends on what the live week happens to hold (a flagged player, a recalculating table, a transfer week, a hold, nobody yet eliminated) builds that world itself when the week does not supply it, and says in its detail which it used.
- A cross-check between two feeds runs both sides over the same gameweeks: the ones finished, and for a bought player the ones he was held.
- A flagged player may be named only where the card says he goes: in the convergence sentence or in a step that sells him. Never as the captain, the vice, a buy or a pick.
- A week-first list is ordered on the week it is chosen for; its values to the horizon are reported beside it in whichever order they fall.
- A snapshot shown beside live figures says how old it is in gameweeks, not only in hours.
- A refresh taken between a deadline and the game marking that gameweek finished is not published; the reply says so and gives its figures as provisional.
TEST:
- qa/bake.cjs A9: the months tile the season (unchanged); gw.overlays is carried, named, whole gameweeks, none of them a month; splitPhases on a small feed (an overlay across two months, a dead-end decoy, a phase listed first that spans two whole months, no chain); months and overlays are the feed's own and between them carry every phase but Overall; mutations leave the overlay among the months, drop a phase, and file a month under the overlays.
- qa/bake.cjs A6: the buyer's points while held agree with the published squads, a Free Hit gameweek left out of both sides (its picks are the one-week squad); mutations plant a point in his first week, read the block one gameweek earlier, hold a buyer since sold to the weeks he was held (the older comparison fails on him), and take a held buyer out of one week's picks with and without that week marked a Free Hit week.
- qa/unit_engine.cjs: purchase prices by the two rules, with a holder moved a tenth and a bought-back player priced at his season start each caught; plan growth on the best plan considered, with a best plan a point lower caught.
- qa/smoke_wk.cjs: the margin rule on a shipped week or a held one, and the hold path every week: when the week ships moves the protocol is asked again at each free-transfer count and the first hold found is tested. On a hold the same pair swapped as runner-up (with the margin such a runner-up would give, so only the genuinely-different clause can catch it), a margin half a point off and a hold that still reports the plan's value are each caught. The engine exports MARGIN_MED and MARGIN_HIGH and the suite reads them.
- qa/mc_optimisers.cjs: a week-first sheet is ordered on the coming gameweek (floor, stress test, expected, range, ceiling) and its horizon figures are the roster's own; mutations put the expected week above the ceiling, the stress test below today, and swap the two horizon values. Its expected value to the horizon is the lodged list's own, run again on the sheet's runs and seed, and a list one line short gives other figures. The horizon sheet keeps its ordering.
- qa/smoke.cjs and qa/components.cjs: the flag rule's own self-test (a sell step passes; a buy, the armband, the vice, a pick and a longer name that starts the same are caught); the chip-used world carries a flag in any week, with every flag lifted giving none; the Rivals fixtures hold a recalculating table; the survivor panel in two worlds that follow the elimination rule in any week, the first elimination week read from the rule as written (CLAUDE.md N1) and required to be the panel's own (the manager top: alive; the manager bottom: out once a week has counted); FC5, the forecast naming the gameweeks finished since its data, none when made on the block's own, and not counting a gameweek reopened.
- qa/calibration.cjs (j): a forecast re-pointed to the block's own tables logs every league the block carries with a place, and stops logging one whose place is moved by one; the shipped forecast logs exactly the leagues whose place and size are still the block's, by a hand-written twin of the matcher (the same slug, equal or a prefix, one hit) on the mini-league sections.
- qa/components.cjs D2-E181: the choice panel's tolerance is the proof gap in points rounded up to a tenth, never a positive gap printed as "about 0".
OPEN:
- data/forecast.json is still the 30 Nov snapshot (a multi-part model run outside the chain). The panel now says how many gameweeks old it is; rebuilding it inside the chain is not done.
- The Plan tab's first paint is 495 words of a 500 limit. The next week that adds a sentence will need a structural cut (the choice panel's reasoning behind a reveal), not another trim.
- The survivor panel replays to the gameweek in play, so during a live gameweek it would show a provisional elimination. No build is published in that window, but the panel does not say "provisional".
- free_hit.py's solves and the first solve of each run are still at the tolerances E-230 lists.
- The calibration card's notes run close to their 400-character limit: the longest on the afternoon block is 395 (p-big6), and on the noon block one was 416 (ep-level-gk), which was one of that run's red checks. It passed on the afternoon block without a change, so it will come back: the note builder needs a length guard of its own, held by the gate on a worst-case fixture.
- From the two reviews, not taken: splitPhases cannot tell a month from an overlay with exactly the same gameweeks (the lower id wins); the forecast panel stays silent when its own date cannot be read; the interface's "points since" still counts a buyer's points after he is sold (a display question for the manager). With more free transfers the protocol can hold where with fewer it ships (the larger plans cluster inside the 0.8 margin): C2 step 4 as written, named here because it may surprise.

### E-232 · v110 · closed · a reply read the Draft claims sheet's two gain columns the wrong way round and told the manager to lodge one claim of four
CAUSE: each sheet line carries `gain` (the swap's value to the Draft horizon, GW20) and `gainWeek` (its value in the coming gameweek). Reading data/pre.json by hand on 4 Dec, the two were taken as the reverse, so three lines that raised GW14 and cost points later were reported as lowering GW14, against the manager's own rule that the coming gameweek comes first. The app's own sheet was right throughout: it labels the columns "GW14" and "To GW20" and marks those lines "costs later".
CAUGHT: 4 Dec 2026, about forty minutes later and twenty-five minutes before the waiver deadline, when the manager's screenshots prompted a recompute from the engine. Corrected in the next reply, plainly, before any claim was due. All four first choices were then lodged and all four landed.
RULE:
- A figure quoted to the manager from the claims sheet is read off the sheet as the app prints it, with its column label, or recomputed from the engine; a raw field is never quoted from its name alone. `gain` is to the horizon; `gainWeek` is the coming gameweek.
- When a reading says the app's own first choices break the manager's rule, the reading is checked against the engine before the app is.
TEST: none can gate a reply. The check on the day is the recompute: every line's coming-gameweek and to-horizon figures rebuilt from E.ep on the roster, as qa/mc_optimisers.cjs does for the sheet (wfOff).

### E-233 · v110 · closed · the Plan tab's "best GW14" was not the best the engine could find, and five smaller debts from E-231 and E-232 were closed with it (version 44)
CAUSE: six separate things, found on 4 Dec 2026 by scoring Version 43 against Part I after the manager asked "Bench Boost: now or GW17?" and then to close the score.
1. **The best of the gameweek came from a lens, not from a search.** The horizons table's "Best" is the best of every plan solved on the input, and no candidate played the Bench Boost in the first week with the one free transfer: the gameweek lens did, but with two transfers and a hit (73.0). The pair search in free_hit.py had already solved exactly that plan (Bench Boost GW14, Free Hit GW15, Wildcard 1 GW19: 75.8 in GW14, 398.64 to GW19 against the plan's 399.50) and wrote only its total, so the app could neither show it nor say how sure it was. The reply had to work the answer out by hand.
2. **The Plan tab had five words of room.** At 495 of 500, the one sentence the fix adds took it to 521.
3. **A calibration note's length moved with the data** (E-231's open item): 395 characters on the afternoon block, 416 on the noon block, against a limit of 400 that only a test held.
4. **The export button did nothing inside the claude.ai viewer.** A framed page cannot start a download; the viewer offers its own way to save a file and the page did not use it.
5. **Nothing but care stood between a reply and the sheet's two gain columns** (E-232's own TEST line said so).
6. **The survivor panel would word a provisional elimination as settled** during a live gameweek (E-231's open item), and two table labels were cut off at 390px.
CAUGHT: 4 Dec 2026, by the manager's question and the rubric, not by a suite. Nothing wrong had been published: the table says "best found", and the reply of 18:35 SAST gave 75.8.
FIX:
- **Bench Boost now.** free_hit.py keeps the weeks of the best pair that plays the Bench Boost in the first planned week (`bbFirst`; nothing is solved again for it). plan.cjs folds it as `timing.bbNow` and as the horizons candidate "bbnow", beside the plan of record and never in its place: only when it is not the plan's own pair, plays each chip once in the right weeks, keeps the wildcard in the manager's week, is built on the pinned plan it names, is proven, and sums to its total; and it is dropped again if the plan of record turns out not to be the free-hit plan it was searched beside. certainty.cjs scores it against the plan of record to the chip stop (`c-bb-now`), drawn in a family of its own so no other entry's draws move. Its limits say what is not priced: that a bench held for a later week can lose a player before then (with today's flags on that bench named), and what each path hands into GW20. score_ledger.cjs logs it, so it is scored at GW19. The Plan tab's verdict names the chip, gives the gain, the cost and the tolerance, and says it is his call; the line and its note sit under the lens row and in the landing's Why.
- **The Plan tab** keeps the chip-rules head and verdict on first paint and puts the totals behind a reveal: 453 words. The horizons table's first column wraps; the Draft horizons table's columns were rebalanced.
- **The note guard.** calibration.cjs `fitNote` and `splitFit`: a note, the ledger note or a limit past 400 characters keeps the whole sentences that fit and says the rest is in the limits, where it is printed under the row's name. Nothing is dropped; a line inside the limit is untouched.
- **The export button** saves through the viewer where the viewer offers it, is not offered where it cannot work (one line points to Copy), and behaves as before everywhere else.
- **pipeline/sheet_text.cjs** prints the Draft sheet with every figure labelled by the gameweeks it covers, says on which roster each line is measured, and prints no chance of landing (N5: the model's odds are not the figure to quote). A sheet figure in a reply comes from it.
- **The survivor panel** counts eliminations only to the last finished gameweek and words the week in play as provisional; the forecast panel says when its own date cannot be read.
RULE:
- The best of a horizon is only as good as the candidates. A chip the manager holds, playable in the first week with the transfers he has, is a candidate there, with its moves and its certainty. A level alternative is named as level and as his call (E-230's rule), never as a new plan.
- An entry added to the certainty stage is drawn in its own family unless it is one of that family's paths: adding a decision must not move a figure already printed.
- A printed line with a length limit carries its own guard in the code that builds it, and the guard moves text, it does not drop it.
- A control that cannot work in a view is not offered there, and says what to use instead.
- A raw field is not quoted in a reply; the labelled sheet text is (this replaces E-232's "none can gate a reply"). A tool written for replies obeys the same rules as the screens: no model land odds, no 0% or 100%.
- A stage re-run on an unchanged input is compared with the published plan before anything else. On 4 Dec the Free Hit stage, re-run on the afternoon block, gave back the identical plan of record (weeks, total, every timing path), but one pinned base plan came back as another incumbent (392.39, then 392.22, both inside the 0.4% stop), which moved one alternative pair by 0.07 and the plan's widest proof from 0.25% to 0.27%. The solves are not repeatable to the last digit; E-230 stays open on that.
- A second opinion is asked for before a pipeline change ships. The independent review of this one found no blocker and nine things worth fixing, all taken: the sheet tool printed the model's land odds; its claims phase was mislabelled and untested (the phase E-232 happened in); the month figure carried no gameweeks; a certainty check rested on a fixed window that only held while the two plans were far apart; two limits were missing; the fold did not look at the plan of record's own first week; the restated rule 13 had no mutation of its own; a broken plan silenced the entry; a time printed in UTC.
TEST: qa/plan_legality.cjs E-233 (six rules, seven mutations). qa/certainty.cjs 19 (present exactly when the path is, every other entry identical with or without it, its expected gap the two plans' own, its direction read off the same path with the chip taken away, both limits; five mutations and a planted flag) and 13 restated per family. qa/calibration.cjs E-233 (lines inside the limit byte for byte; every note doubled and one unbroken sentence of 1,200 characters fit with no text lost; the real block at half the limit keeps every word; two mutations). qa/mc_optimisers.cjs E-233 (each labelled number against the engine in both phases; a second first choice measured on the wrong roster, the columns crossed, and a printed land figure are each caught). qa/components.cjs PL-CHOICE, BB1 to BB5, EX1 to EX4, SV1, SV2, FC6, each with mutations; qa/smoke.cjs the clipped-cell check at 390 and 360 with its self-test, and the export button against a stubbed viewer (saved, declined, refused, not offered, and no viewer at all).
OPEN:
- The export button's save path is tested against a stub of the viewer's documented contract. It has not been tapped inside the live viewer from this session.
- data/forecast.json is still the 30 Nov snapshot; the panel says how old it is. Rebuilding it inside the chain is not done.
- E-230: free_hit.py's solves and the first solve of each run stop at their old tolerances, and the solves are not repeatable to the last digit. The plan of record has now come back identical on three solves of 4 Dec (14:53Z, the 16:41Z stage re-run, and the 17:09Z full run on fresh data); "what changed since the last published plan, and why" is still written by hand in the reply, not by the app.
- The Plan tab's horizons table says "best found". With Bench Boost now it is the best of the chips and transfers in hand on the solved candidates; it is still not an exhaustive search of every two-transfer line with a hit under each chip.
- The gain the table and the landing print for Bench Boost now in its first week (13.4 on 4 Dec) is on the plan's own arithmetic, expected points without substitutions. With the game's substitutions counted the chip adds about 11.9 that week on the same engine (40,000 shared draws), because without the chip the bench still covers a starter who does not play. The certainty line counts substitutions; the table does not say that it does not. The same holds for every bench boost week the app prices.
- From the reviews, not taken: splitPhases cannot tell a month from an overlay with exactly the same gameweeks; the "points since" figure still counts a buyer's points after he is sold.

### E-234 · v110 · closed · the finishing forecast aged a week at a time outside the chain, the calibration record grew only when someone typed a commit, half the solves the plan rests on stopped at four to ten times its proof, and the table priced a bench boost without substitutions (version 45)
CAUSE: four separate debts, named as open under E-231 and E-233 and asked closed by the manager on 4 Dec 2026 ("Update finishing forecast to today. Use all deadlines for record. Close all other issues").
1. **The finishing forecast was a snapshot.** data/forecast.json was written by hand on 30 Nov from an analysis run outside the refresh chain. Every refresh folded it as it stood, so by 4 Dec it was a gameweek old (GW13 had finished since) and its "now" column no longer matched the tables the same build printed. The panel said how old it was (E-231); nothing rebuilt it.
2. **The calibration record grew by hand.** pipeline/certainty_cal.cjs fitted from a typed list of origin commits (GW6–13, three more rebuilt from the GW6 block). A finished deadline joined the record only when a session added its commit to the list, and the chain never refitted it.
3. **The proofs were uneven, and the rule meant to hold them could not see most of them.** The plan of record asked for 0.1% (E-230), but free_hit.py's pair solves asked for 0.4%, the horizon lenses and the chip-timing solves 0.5%, every one-week fifteen (the free-hit week, the GW19 wildcard fifteen, the held weeks) 0.2%, and the repair hints 0.4%. The Plan tab's tolerance line is the widest of these in points, so it read about 1.1 points while the plan itself was proven ten times tighter. Worse, plan.cjs's slim() dropped each solve's status, so the first version of the 0.1% rule read most records as "stopped on its clock" and held them only to 3% (found by the review below).
4. **The Bench Boost gain left out substitutions.** The horizons table and the landing printed Bench Boost now as the plan's own arithmetic (13.4 in GW14 on 4 Dec): expected points, bench counted in full. Without the chip the bench still covers a starter who does not play, so the chip's real gain is smaller. The certainty line counted it; the table did not say it did not (E-233's open item).
CAUGHT: 4 Dec 2026, by the manager's ask and the rubric (calibration 16/20, correctness 26/30 on version 44). Nothing wrong had been published: the panel said how old the forecast was and the table said "best found". The second half of item 3, and the defects listed under REVIEW, were caught by an independent review before anything shipped.
FIX:
- **pipeline/forecast.cjs (new), the chain's FORECAST stage** after WEEKLY and before PRECOMPUTE. It rebuilds data/forecast.json from the block on every refresh, in the schema the app already reads: six mini-leagues, overall rank, the two Classic head-to-head leagues (table, the top-eight knockout) and the cup line; the Draft league and what the re-draft is worth. The 30 Nov model is ported, not refitted by eye: the field at kappa × the engine's ownership-weighted expected points plus the chips still to come; rivals shrunk towards the field by their own weeks (one-way ANOVA), each chip still held played; the central case the plan of record scaled by what its elevens earned on the record; the floor his own record carried forward by the rivals' rule. Fixed seeds and the block's own time, so two runs give the same bytes (about 9 s). Every chance is printed "as drawn, not calibrated" and none as 0% or 100%. data/fetch_live.cjs fetches 23 optional requests more (the head-to-head tables and fixtures, 17 pages of the overall table, the game's chip counts); a failed one is named in the part it belongs to, and data/validate_live.cjs accepts the new keys. Without the game's chip counts the field's chips are estimated from the rivals' own (the active 60% of the field), never counted twice, and the notes say so.
- **pipeline/forecast_cal.cjs (new), the FORECAST_CAL stage,** writes data/forecast_cal.json from git: for every finished gameweek, the last commit of the engine block before its deadline whose next gameweek is that one, the engine as it stood, scored on what happened. GW6–13 today (8 deadlines); GW1–5 are listed as missing with the reason (no engine block was committed before them). The plan's factor (0.877) is the engine's level on the field's squads times the plan's own shortfall, shrunk towards none with a named prior.
- **pipeline/certainty_cal.cjs grows by itself** (`laterOrigins`): after the typed origins it reads git for every later finished deadline by the same rule, says on stderr why a deadline is not an origin, and on a clone without history takes the later origins back from the committed record. Its `asOf` is the date of the record's last deadline, and it writes only when the bytes change, so a refit with no new deadline is a true no-op. The CERTAINTY_CAL stage refits it on every refresh, and a failed refit stage prints its log's last lines. The certainty stage's first limit and the calibration card's note are written from the record ("Fitted on 11 deadlines … 3 of them rebuilt …"), not typed. CI now checks out the full history (gate.yml fetch-depth 0), so the record's git checks run there too.
- **One proof:** `solve.PROOF_GAP = 0.001`, passed at every call: chip_timing, later(), the plan and its no-wildcard twin, free_hit.py's pairs and re-solves, horizons.py's lenses, solve_scenario.py and solve_long.py by default, fixed_week.cjs, and the four one_week_best calls (the free-hit week, the GW19 wildcard fifteen, the held weeks, the free-hit lens). classic()'s and one_week_best()'s own defaults are left as they are: they are inside the byte-protected region. season.py's GW20–38 windows stay at 0.5%, printed with their proofs. A same-objective re-solve with a tighter proof now replaces the stored one (solve.replaces). plan.cjs keeps each solve's status beside its gap, and a record built from several solves is Optimal only when every part is. The Plan tab's tolerance went from about 1.1 points to about 0.4.
- **The Bench Boost gain with substitutions:** precompute.cjs `bbSubsBlock` draws each bench-boost week of the plan and of Bench Boost now with and without the chip on 20,000 shared draws (seed 20261201) and stores both gains (PRE.bbSubs). The table, the landing, the verdict and the week line print the substitution-counted gain first and the expected-points gain beside it ("adds about 11.8 in GW14 with substitutions counted, 13.4 on expected points"), only when PRE was computed for this plan (hash match); Part M says the same.
REVIEW: an independent review (three reviewers, each finding checked by a sceptic told to refute it) confirmed 18 findings: one blocker, nine should-fix, eight minor. All are taken except two named under OPEN. The blocker: the new proof mutation found nothing to bite on in the v109 reference plan (no free-hit grid) and the proof rule ignored --skip-gap on the 30-second smoke plan; the gate went red on the reference replay. The should-fixes: the forecast counted the field's chips twice when the game's chip counts were missing; its coverage rule could never go green again after one honestly missed deadline; its two-games check matched substrings (two teams are in both games); its failed-feed check could not fail; CI's shallow checkout skipped the record's git checks silently; its header claimed the ledger scores every chance; plan.cjs dropped statuses; the blended plan record took one part's status; and the certainty record would have disagreed with itself on CI the first time a deadline joined by rule.
RULE:
- A forecast the app prints is rebuilt in the chain from the same block as everything else, or it says it is a snapshot and how old. A model run outside the chain is a prototype, never the shipped figure.
- A calibration record grows from the repository's own history by a written rule, never from a list a session must remember to extend. A deadline that cannot meet the rule is listed as missing with its reason, and the record says why on every run.
- Every solve whose figure the app prints as part of the plan of record or beside it asks for the same proof, named once (solve.PROOF_GAP) and passed at the call; a protected default is never edited to get it.
- A rule that sorts records by a field first checks that the field is there, and names every record it could not judge. A mutation finds its target in every file the suite runs on, or plants one, and starts from a clean verdict.
- A chip's gain is printed as the game would score it (substitutions counted) where the engine can draw it, with the plain expected-points figure beside it and labelled.
TEST:
- qa/forecast.cjs (new, gate step 16 after certainty; run.sh and gate.yml match), 23 checks, each with mutations: the committed forecast is byte for byte the stage's build on the committed block, deterministic, on the block's own time; the schema the app reads and precompute's fold; every "now" place is the live table's; medians inside their ranges, places inside their leagues, no 0% or 100%, the floor never better than the central case when its level is lower; monotone in his level and in a rival's points; every rival holds exactly the chips his history has not spent; the two games kept apart structurally (N3); no personal-name key; each failed feed said in its own part; the chips-missing path corrected and said (9b); "as drawn, not calibrated" and the biggest unknown in numbers; every finished deadline an origin or missing with the record's own reason (11a); each origin re-read from git (11b, 11c; a named SKIP without history); the chain runs the stage once, in its place.
- qa/plan_legality.cjs: 14 call sites read from the source; every record with a gap walked (the plan and its parts, the timing cases, the no-wildcard plan, the lenses, Bench Boost now and Wildcard 1 now with their grids, each free-hit pair and its pinned base), Optimal ones held to 0.1% and clock-stopped ones to 3%; every record carries its status (named and not applied on the v109 reference replay, which predates statuses); seven mutations, each from a clean verdict and each required to name the record it touched (the plan, timing.never, timing.now, a pair, a pair's pinned base, a 4% clock stop, a dropped status), planting the record where the file has none; the verdict is skipped by name under --skip-gap.
- qa/certainty.cjs: the record-built limit and note; E-234 record: the reviewed typed list never shrinks below GW13 (mutation: the last typed origin dropped); the git rule reproduces all eight reviewed origins from the real history; on a repository built in the test with a decoy re-commit and a block committed after its deadline the rule keeps only the true origin (mutations: the gameweek guard removed, the filter widened, --before read as --after); on a shallow clone of it the later origins come back from the file (mutation: the fallback removed).
- qa/components.cjs BB1, BB4, BB6–BB8: the substitution figure printed only on a matching PRE, beside the table's own gain; PRE.bbSubs equal to a fresh recompute on the same seeds; mutations on a swapped pair, a planted split and a stale hash.
OPEN:
- The record is eight issued deadlines (GW6–13) for the forecast and eleven for the certainty lines. It grows by one each finished deadline and cannot be hurried; GW1–5 have no issued record and never will.
- The forecast's chances are as drawn, not calibrated. The ledger scores its ranges and the Draft top-3 and last chances as they resolve (GW19 is the first horizon); the Classic chances, the floor and scenario rows and the Classic head-to-head rows are not yet logged. Its biggest unknown is whether the plan's edge is real (about +6 a week over the field on the plan, about +1 on his record so far); at the engine's face value he would be the favourite in all six mini-leagues, and the forecast does not print that as the central case. The field is held at today's ownership while the plan keeps transferring, which tilts the central case his way; the forecast says so and prints a field-transfers scenario beside it.
- season.py's GW20–38 windows stay at 0.5% (about 8 points on a 1,600-point season). The season view says "level within the solves' proofs" where that is what it is.
- The certainty record's adoption rule compares beta0 alone, a weak test; the stored reason now says so. No hysteresis between refits.
- E-230 stays open: solves are not repeatable to the last digit, and "what changed since the last published plan, and why" is still written by hand in the reply.
- The export button's save path is tested against a stub of the viewer's contract, not tapped in the live viewer.
- From earlier reviews, not taken: splitPhases cannot tell a month from an overlay with exactly the same gameweeks; the "points since" figure still counts a buyer's points after he is sold.

### E-235 · v110 · closed · the manager asked for "4D visuals, graphics, look and feel, UI, UX": the app drew no picture of a team, a season or a certainty (version 46)
CAUSE: the app was text and tables. The eleven was a line of names, the plan's weeks a table, each "how sure" a sentence. Nothing drew the shape of the team on a pitch, the weeks of the season over time, or the spread of a call.
CAUGHT: 4 Dec 2026, the manager's ask ("Include 4D visuals graphics look and feel UI UX etc").
FIX: three drawn views, module-level components, each from the figures the app already prints (nothing recomputed):
- PitchView: `pitch-classic` (Squad, a closed section) and `pitch-draft` (Draft, inside df-asis). The gameweek's eleven by line on a pitch with a static 3D tilt (CSS perspective), C and V on the armband the app prints (weekLineup, the C1 gate), flags marked, the bench in the printed order with the keeper. Each row's tokens are as wide as that row's own spacing on the tilted pitch allows (container units, at most 88px), and a long single-word surname breaks at a syllable with a visible hyphen (pvBreak: Ver-bruggen, Muhare-mović, Branth-waite, Tiele-mans), so every name reads whole on at most two lines and no two players touch. Classic and Draft never on one pitch (N3).
- SeasonRunway: `plan-runway`, in the Plan tab's week reveal. Extruded bars per planned gameweek, height the week's printed xP, chip weeks coloured and labelled. Play steps a highlight through the weeks once (time as the fourth dimension), one timer at a time, cleared on pause, at the end and on unmount; under reduced motion the button is not drawn and every bar is static. Drawn only when its geometry is sound, so a bad list drops the runway, never the tab.
- SureBar: `sure-bar`, under each How-sure line. The printed 80% range of the margin (rounded as the line rounds it) on a stepped scale labelled −S, 0 and +S, green right of zero and pink left for a call, neutral with a band for a coin flip, the mean as a dot; nothing for an entry the line refuses.
- No card lift in the end: the builder's lifted card (a blurred shadow and a header gradient on every section) and my crisp replacement both broke the iPhone suite on CI (below), so sections keep version 45's styling.
REVIEW: two independent checkers (a correctness lens with mutations on a scratch copy; a visual lens with 390 and 360 screenshots in dark, reduced motion, increased contrast and forced colours) found no blocker, three should-fixes and five minors. The should-fixes, all taken: names cut off with an ellipsis (5 of 11 starters at 390); every certainty bar looking alike on its own autoscale, with no scale shown; dimmed labels at 2.6:1 while the runway played. The minors taken: the bar drawn from the unrounded range beside a rounded line; the plain bar at 2.96:1; the runway left-aligned; a malformed runway list able to blank the Plan tab. One is left open (below). A second pair of checkers re-checked the fixes before the ship and found my first fix for the names half done: two-line names lifted their shirts into the row above (2.5px), the five-across rows touched at 360, and names broke mid-word into orphans (Verbrugg/en). It also found five places a test could pass for the wrong reason (a clip self-test that only the ellipsis clause could see, a coin flip free to carry a coloured range, a text equivalent free to name another scale, no test for the runway's label dimming, none for the runway guard). All taken: 20px more pitch, a tighter token, row-tied widths, syllable breaks, and a test with a self-test or mutation for each. The fuzz suite then caught the two new helpers returning "[object Object]" and NaN on junk; both are total now (E-003's rule). CI then went red on qa/ios.cjs IOS27-01 alone: two renders that must be byte-identical (iPhone 17 against 17 Pro, light against dark on a dark-only app) differed in four of twenty pairs. The only new paint on the landing was the lifted card's 8px-blur shadow and its header gradient, which WebKit rasterises differently from one render to the next at 3x; both were replaced by a crisp highlight line. That cleared the byte-identity check but turned IOS27-12 red twice in a row (a re-run reproduced it): its style-sheet route no longer saw a pressed button scale to 0.97 in the control. The built page differed from the passing commit only in those two CSS lines, the mechanism inside WebKit was not found (no WebKit in this container), and the lift was dropped, so section styling is byte for byte version 45's, which passed every iPhone check. Nothing was published on a red commit (E-227).
RULE:
- A drawn figure is the printed figure: the same rounding, the same source, the same armband rule, so a picture never disagrees with the words beside it.
- A name on a drawing is read whole, wrapped and never cut off: a full name kept in a title is invisible on a phone.
- A chart that sits beside others says its scale. An autoscale that makes every bar look alike is decoration.
- Dimming a series dims its marks, never its labels.
- Decoration on shared elements (every section, every header) changes what every iPhone check photographs and measures. Add it only with the iPhone suite green on CI, and never blur or a gradient there: WebKit does not paint them the same way twice.
TEST: qa/components.cjs PV1–PV3, RW1–RW3 (RW3: a list the geometry refuses drops the runway and keeps the tab), SB1 (restated to the printed figures and the stepped scale; mutations: p10 and p90 swapped, favours inverted, the mean mirrored, forged scale labels, a text equivalent naming another scale, a coin flip given a green range part; a 0-to-0 range drawn 2px wide), the tilt and the gates; qa/smoke.cjs V4D (no horizontal scroll at 360, 390 and 430, the rendered type floor, Play 44×44 and its timers, labels at full strength while Play dims the bars with the old group dimming caught, reduced motion, contrast and forced colours, every pitch name whole on at most two lines with a forced text-overflow:clip caught, no two players' shirts or names touching with forced one-line names caught, the bar's three labels at 11px as rendered); qa/mc_full.cjs on the new helpers; qa/browser.py's baseline re-recorded for the deliberate change (every tab moves a little because the lifted card restyles every section), with invert and reflow still caught (149/185, 181/185).
OPEN:
- The Classic pitch's armband comes from weekLineup (the C1 gate), as does the week table's first row. The Plan tab's older eleven list still tags C and V from the stored solve, so in a week where the gate moves the armband those two lines differ (pre-existing; the pitch makes it visible). Today they agree (Haaland, Silva).
- The syllable break is a rule of thumb for surnames, not a dictionary: an unusual name can break at an odd place (always with a hyphen, never cut off).
- The runway draws the plan of record only; the alternative paths are not drawn on it.
- Why a crisp 1px section shadow stopped WebKit's style-sheet press measurement (IOS27-12) is not understood; it reproduced twice on CI and could not be run here.

### E-236 · v110 · open · the manager asked to bring Solio Analytics' plans in from GW15: the app had no second view and no rule for a level call (version 47)
WHAT: a second model's figures, one gameweek ahead, shown beside every call. Tie-breaks only between options level on ours; scored every week; Part J for any larger role.
WHY:
- The manager asked on 5 Dec 2026 ("Incorporate to improve starting with GW15") and chose "second view + tie-break" from the public feed only (no personal planner: it needs his sign-in, never attempted).
- Today a coin-flip call (GW14's vice: Silva 5.84 against Hill 5.81) is settled by the 0.03 our own model happens to give.
- Found while specifying: `weekly.cjs` and `partm.cjs` printed the solver's raw armband, not C1's (E-235 OPEN), and `december.cjs` simulated it too.
FIX:
- **The SOLIO stage** (`pipeline/solio.cjs`, after STATE): the feed read with a cache-busting query (the plain address served a three-hour-old generation on 5 Dec), parsed defensively, each listed player matched to an element id by exact name, club and position (an ambiguous or missing match counted and dropped, never guessed), written to `data/solio.json` and `data/solio_record.json` on change only, through a temporary file and a rename. A failed read keeps the last good copy, marks it stale with the reason and exits 0.
- **The record seeded with GW14**: the copy made at 10:57:15Z, three minutes before the deadline (60 of 60 matched, cutoff 4.36), and our figures from the 00:13Z block. Nothing was published for GW14; the second view starts with GW15.
- **One tie-break function** (`tieBreaks`, on a fresh engine), made identically by `weekly.cjs` and `precompute.cjs` and refused on disagreement (`weeklyAgrees`, exit 4: the claims-sheet pattern). `weekly.cjs` writes the printed armband (`captain`, `vice`) beside the solver's own (`plan_captain`, `plan_vice`) and a `second_view` block per game; `partm.cjs`, `december.cjs` (first week, A7), `precompute.cjs bbSubsBlock` and the certainty entries read the same result.
- **The app**: two closed sections ("Second view (Solio Analytics)", Plan and Draft), a line under the first week's eleven (`plan-week-tb`) and one in the landing's closed Why (`ld-why-solio`); `solioPlanArmbands` puts the plan's first week through the tie-break as the app loads, `weekLineup` prints it, and `asIsMc` and the Draft sign-now eleven print their own lineup's result.
- **Corrections taken from the hostile review** (all of A, B and C; D's notes): a first-gameweek guard (`FIRST_GW` 15, placed after the other-gameweek check so a copy for another gameweek is named as that); the place stake priced with the armband, the armband and vice never benched by a swap and read again after one, C1 rule 3 guarded; the key carries the source and the chip; Draft never borrows the Classic tolerance (its level is the 0.4 cap); per-game counts everywhere; smoke_wk's check 13 restated to the printed armband; fresh engines; the freeze on the block's clock; a week scored only once its points are baked; bench and vice outcomes scored only when they came into play; the verdict stricter than the tournament's on purpose; the selection-effect sentence rewritten (the test is harder on Solio than on ours); no address in any file the app reads.
RULE:
1. A second model decides only what our own model calls level: never wider than the solver's tolerance or 0.4 (Draft: 0.4, the manager's margin; Draft has no solver proof).
2. It decides only on figures it actually published, never on an invented one: a player outside its lists is known only to be below its 30th-best figure, and only an unlisted player no unmatched row could be is placed below it.
3. It drives nothing beyond tie-breaks until Part J's gate opens (three leads on rank correlation before a two-gameweek hold-out, counted stricter than the tournament's own use: the wins exclude the trailing two weeks), and then only with the manager's approval.
4. One function makes every decision, and every surface prints its result (the plan, the landing, weekly.js, Part M, certainty, the month's first week).
5. A failed optional feed is said and kept, never fatal.
6. smoke_wk's check 13 now reads the printed armband (WRITTEN.captain/vice held equal to printedArmband) and keeps named / in the printed eleven / in engine.js's eleven on that id, with a planted other captain caught: a restated comparison, not a loosening.
TEST: `qa/solio.cjs` SO1–SO22 (52 checks after the review, every rule with at least one mutation that bites); components SOL0–SOL12 (with mutations, SOL9–SOL12 on an evaluated copy of the app); smoke SOLIO-1 to SOLIO-3 (with a forced 9px self-check); smoke_wk check 13 restated; mc_full green on the new app functions; plan_legality untouched.
OPEN:
- The record starts at GW14 and grows one gameweek at a time; no backtest exists (archive.org holds one copy from May 2026).
- MIN_GAP 0.2 is a judgment until the stored jitter (every pre-deadline replacement's median move) can test it. A replacement is a change we read, not every refresh Solio makes.
- The month and season views simulate the armband before any tie-break beyond the first week.
- Whether topProjected is unfiltered is assumed and checked per copy (`boundOk`).
- The Draft assault's own elevens (xiNow, xiWeeks) are keyed on PLAN.draft's fifteen, which is in no lineup source, so they print as before; the certainty c-moves entry draws the held fifteen before any as-is tie-break and its limit says so when one is taken.
- The published log reads the data/pre.json in the tree; a commit whose gate was red was never published (E-227) and the record cannot tell.
- The planted tie-breaks in components SOL1–SOL12 and qa/solio.cjs SO21–SO22 are made by `decideLineup` directly (the committed block's GW14 is before the first gameweek, so the real fold refuses them); GW15's first real tie-breaks will be the first end-to-end ones.
REVIEW (two checkers on the built commit, 5 Dec; every finding taken but one minor accepted, below):
- The published log could freeze tie-breaks the final build never printed: only a usable build replaced it. Now the last build for the gameweek made before its deadline always replaces it (an unusable one empties it with its reason; a build in the tree with no second view empties it too). SO12, with the usable-only condition and the keep-the-old-log path as mutants.
- A post-deadline copy added one to `postDeadlineSkipped` on every run (two runs, two byte sets). Counted once per distinct copy now. SO9, mutant: the unconditional add.
- The cache-busted feed regenerates on every read with the same figures, so every run rewrote data/solio.json, the record, pre.json and the bundle. A copy is now the same copy when its content is (`sameCopy`), whatever its generation time; `confirmedAt` (that file alone, moved at most every 6 h) keeps the 12-hour stale test honest. Proven live in a scratch root: three reads 20 s apart wrote once. SO13b, SO13c, SO9, with sameness on generatedAt, everything-the-same and a confirmedAt ignored or moved on every read as mutants.
- An unreadable data/solio_record.json was replaced by an empty record (every logged week lost), and an unreadable data/solio.json by an ok:false stub. Both are kept byte for byte and said in the summary line. SO14b, with both fallbacks as mutants.
- A row the parser rejected was treated as unlisted, so the cutoff bound could place a listed player above it. Any rejection now breaks the bound. SO4b.
- The as-is elevens' tie-breaks were printed but never counted, logged or scored. `publishedOf` logs every printed lineup's decisions with their sources, one entry for a decision printed twice; `taken` counts them so; the Classic panel prints the as-is lines; the landing names them. SO22, components SOL2 restated.
- The verdict passed three scattered leads in a losing record (WLWLWLLLLLWW). Leads must now outnumber losses before the hold-out. SO11.
- jitter kept only the last pair; it keeps every replacement's median now (count, median, largest). SO9c.
- weekly.cjs passed nothing for a copy matched to other data (reason no-feed) where fold passed it (other-block). One helper (`solForTieBreaks`) now, and `weeklyAgrees` also compares each game's second-view reason. SO16b, SO16e.
- The Second view panel set Solio's GW15 figures beside our GW14 ones when its copy was for another gameweek: the table, captain line, differences and Draft free agents are now left out then. Components SOL9 (mutant: the gameweek guard removed, in an evaluated copy of the app).
- The Draft panel carried Classic limits (armband, month and season views, the solver's plan); each game has its own now (SOL10). The count said "none" in the build that took tie-breaks; this week's are said apart (SOL11). Plain durations ("about 3 minutes"), the not-level line names the other option, a flag is spelled out in one bracket ("doubtful, 75% to play"), "expected points" for "xP", and the landing line reads "Solio Analytics tie-breaks:" so it cannot be taken for the "Second opinion" reveal (SOL12).
- The committed bundle was built through a symlinked node_modules, so its module paths differed from a normal checkout's; rebuilt from a real install (paths back to node_modules/…).
- Accepted, not changed: Plan's first paint rose from 426 to 430 words (the closed section's header) and Draft's stays at 231 only because the reveal label "Each horizon alone: best and its cost" became "Each horizon alone". The table under it heads its columns "Best" and "Its cost", which carry the meaning; both tabs are under 500.

### E-237 · v110 · closed · the GW15 refresh stopped at the legality stage: two E-211 mutations had nothing to bite on once the Bench Boost was played (version 47)
WHAT: `qa/plan_legality.cjs` went red (81/83) on the first plan solved after the manager played the Bench Boost in GW14, so the chain exited at LEGAL with a sound plan in hand.
CAUSE:
- E-211's rule answered "not due here" whenever the Bench Boost was not in hand, yet its two mutations (a pair proven only to 5%; a pair better than the plan) still ran whenever the free-hit block carried rows. With the chip played the block still carries the free hit's own rows (one per open week, on the plan of record), so both mutations were asserted against a rule that could not fail: red for the wrong reason.
- The state had never been run: every plan since 30 Nov held the Bench Boost. The same class as E-234's reference-replay mutation with no target.
FIX:
- The rule is restated, not skipped. With the Bench Boost played and no week fixed, the free hit's own grid is the evidence: every open week has a row built on the plan of record, each row and its base proven under 1%, no row pins the Bench Boost to a week, and the plan of record's total is the best of them. The joint-search half (every pinned pair present) stays as it was while the chip is in hand.
- A mutation is asserted only where the rule applies; where it does not (a fixed week, the Triple Captain in hand) it is named as skipped, never printed red or green.
- Three new mutations for the new state: a grid missing one open week, a row pinning the Bench Boost after it is played, and no grid at all with a week open. The two older ones bite again.
- The chain was resumed from LEGAL with the same commands in the same order (nothing before it is touched by a test file), and ended CHAINDONE.
RULE: a rule that depends on a chip in hand is restated for the state after the chip is played, on the day the state can first occur, with mutations that bite there. A mutation is never asserted against a predicate that cannot fail.
TEST: plan_legality on this plan 86/86 (E-211 and its two mutations, three E-237 mutations); on the 5 Dec plan with the Bench Boost in hand 98/98, unchanged; on the reference replay 79/79 with one named skip.
OPEN: the state with a fixed week and the Bench Boost played is still "not due" (never yet solved, so its invariant is not known); the first such plan must restate it the same way.

### E-238 · v110 · closed · the Review tab's first paint went over its gate as the transfer ledger grew, and the week table and the season runway printed one figure two ways (11 Dec 2026, reviewed after the stopped fixer)
WHAT: two changes a fixer made on 11 Dec and left unreviewed when it was stopped (6c7b86d), with the restatements it made around them.
CAUSE:
- The Review ledger printed every Classic transfer of the season at first paint, and first paint grows by a row with each one: 509 visible words on the GW15 block, over the 500 gate.
- The runway drew each week's expected points as the rounded number ("62") while the week table printed the formatted text ("62.0"), so a whole-number week read two ways (RW1 red on GW18's figure).
- The GW15 block was the first in a state the suite had never met (a Free Hit first week, the Bench Boost played, the second view usable), and several checks went red on a correct app.
FIX:
- `MC_RW_LEDGER_FIRST = 5` (src/mc_ui.jsx): the latest five rows at first paint, the earlier ones behind one closed reveal (`rw-ledger-old`) that says how many it holds.
- `xpFig` (src/ui.jsx): one formatter for the week table, the runway's bars, its data-ep and its text equivalent.
- The landing says its Classic step once: in a whole-squad week the captain and vice sit in the fifteen's own panel and the separate "Classic, then" step is gone, so a Draft-first week stays under the card's word limit.
- Restated, not loosened, each with its other state planted: the state-gated testids (ld-moves, ld-why-bbnow, rev-pl-hz-sure, ch-timeline, rev-ch-quick, rev-rw-ledger-old), the Bench Boost now world built at module level, the moves fixture from a later transfer week, the Solio fixture's test level read off its own decisions, the premium-lock card rule, BB6 and BB7 for the state after the chip is played, the E-221 lens rows, the E-222 as-is rule with the tie-breaks taken, SOL13 end to end.
- From the review (11 Dec, this entry's author): the mc_render ledger mutation asserted the rule again when the ledger held five rows or fewer, a pass under a mutation's name; it is a named skip there now. The merged Classic step had no rule of its own; one is added.
RULE: a first paint that grows with the season keeps its newest rows and puts the rest behind one reveal that counts them; one figure is formatted by one function wherever it is printed; a mutation that cannot bite is a named skip with its reason, never a pass.
TEST:
- mc_render `review-first-paint-shows-the-latest-five-ledger-rows-and-one-closed-reveal-names-how-many-came-before` with its mutations (the whole ledger, the oldest five, a miscounted reveal), skipped by name when the ledger holds five or fewer.
- components `A-state-rev-rw-ledger-old-*` (both states and the cross-judged mutation), RW1's whole-number week planted at 62.04 with the raw number as the mutation.
- components `E-238-the-landing-says-its-Classic-step-once-with-one-captain-line` and `E-238-mutation-the-old-second-Classic-step-is-caught`.
- Review first paint 356 visible words (mc_render's counter), 390 in the browser (smoke).

### E-239 · v110 · closed · seven things the app printed wrong to the manager in GW15: the Draft as-is eleven, the Bench Boost still in the plan's copy, December's "best found", the Rivals lead, the Free Hit week's "no chip" section, Review's avoidable points and the Draft second view's heading (11 Dec 2026)
WHAT: the major findings of the morning's verification (retests/gw15_handover/verification_findings.json entries 0, 1, 10, 11, 20, 25 to 29, 31, 32), fixed in the app's sources and Part M's writer. data/plan.json and pipeline/plan.cjs are unchanged.
CAUSE and FIX, defect by defect:
- A, the Draft as-is eleven (entries 0, 20, 31). `asIsDraft` received player codes from the Draft tab (draftRoster(state, ctx).codes) and handed them to `asIsMc`, whose table is keyed by element id: the lookup missed, and engine.js drew 3-5-2 with Roefs and McBurnie, 0.98 below the plan engine's best, the keeper first on the bench. Present since E-222. The E-222 test passed element ids, a path the tab never takes. Fix: each code is mapped through `draftEl` first; engine.js stays the fallback, there too with the keeper last.
- B, the Bench Boost in the plan's copy (entries 10, 25). Five strings were fixed text written while the chip was in hand: the Wildcard-now verdict ("Both with the Free Hit and Bench Boost") and its reveal, the season row's label and lead, the Rivals lever line, and Part M ("adds the free hit and moves the bench boost"). Fix: each reads the chips its path plays from the path's own weeks (`pathChipsOf`, `planChipCopy` in src/ui.jsx; pipeline/chip_copy.cjs for Part M). With the Bench Boost in hand they read as before, word for word.
- C, December's "best found" (entries 11, 27, 28). The horizons candidates leave out Wildcard 1 now with the Free Hit (timing.nowFh), which the Wildcard-now table on the same tab prints 1.80 ahead for December (255.33 against 253.53, tolerance 0.32). Fix, wording only: where that path beats the plan on a horizon by more than PLAN.horizons.tol, the verdict and Part M say "the best found ... with Wildcard 1 in GW19 (your rule)" and by how much it is ahead; within the tolerance they say level (to GW19: +0.13). The Wildcard-now table's month row is labelled from the first week it sums ("December, GW15–18"), not the month's start.
- D, the Rivals lead (entry 29). It said GW13–14 were "not counted for anyone" while pipeline/december.cjs adds them to every side and the plan's 370 carries its 121. Fix: "December points, GW13–18: GW13–14 are banked for every side (yours 121), GW15–18 simulated"; the title spans GW13–18.
- E, the Free Hit week's "This week's transfers, no chip" (entry 26). The section keyed on "not a wildcard" and read hits, free transfers and bank from the chip week's ledger: two moves on one free transfer printed "Hits none", and the Free Hit's bank. Fix: `fbSectionView`: in a chip week the section is "Without the Free Hit", and its hits, free transfers and bank are its own moves' (N1's hit rule, the count after an ordinary week, the bank from the saved selling prices). A transfer week renders as before.
- F, Review's avoidable points (entry 32). In the Bench Boost week all fifteen score, yet the row counted the first eleven against the best eleven (GW14: 4, headline 27). The engine's row is held equal to the reference engine by qa/parity.cjs, so the tab reads it through `mcReviewBB`: 0 avoidable in a Bench Boost week, the row says all fifteen counted, the headline and the bench flag re-summed (23); the armband gap stays counted apart.
- G, the Draft second view's heading (entry 1). Before the waiver run the field lineup is the roster the claims would leave, yet the table was headed "your eleven and bench". Fix: a hypothetical lineup's heading says so.
RULE: a sentence about a path reads that path's own data (its chips, its weeks, its moves), never a fixed string written for the week it was made in; a figure compared on the same tab is compared in the sentence too; a check calls a function the way the app calls it.
TEST (components unless named; every rule with a planted other state and a mutation, and every rule red on the 6c7b86d sources: components 734/748, mc_render 70/72):
- A: `E-239-A-...-is-drawn-by-the-plan-engine-and-is-E.bestXI...` on draftRoster(baseState, CTX).codes; mutations the raw codes to asIsMc (the old path) and a keeper-first bench. The two E-222 Draft rules now pass codes, as the tab does.
- B: `E-239-B-no-path-copy-names-a-set-1-chip-history.chips-lists-as-used-(app-and-Part-M)`, `...-the-Plan-and-Rivals-tabs-print-that-copy`, the planted plan with the Bench Boost in hand reading as before, and each old fixed string as a mutation.
- C: D2's verdict rule restated with Wildcard 1 now's margin; `E-239-C-mutation-the-old-verdict-...`, the planted month behind and level, the month label and its mutation, Part M's line and its mutation. E-220's month row restated to the label from the first summed week.
- D: `E-239-D-...`, the old lead and title as mutation, a planted race with no banked week.
- E: `E-239-E-...` in all three states (the block's chip week, a planted transfer week, rendered), the old section as mutation.
- F (mc_render): `E-239-F-...` on the block and on a planted Bench Boost row, the raw rows as mutation; the table and summary rules restated to the tab's reading.
- G: `E-239-G-...` in both states, the old heading as mutation.
- Suites on this tree: components 750/750, mc_render 72/72, solio 72/72 (14 named skips), tdz CLEAN, smoke 95/98 (the three reds known before this work: C1-flagged-player-is-absent, locking-the-premiums (E-180), V4D-the-type-floor).
- First paint after the change (smoke's counter, in the browser): landing 96 words, Command 204, Plan 434, Squad 267, Rivals 238, Draft 189, Chips 132, Odds 270, Review 390, Lab 99.
OPEN:
- The horizons table's Best column is still the best of the candidates under his rule; only its verdict and Part M name Wildcard 1 now's lead. Adding nowFh as a candidate belongs to pipeline/plan.cjs.
- Closed the same day (A2): the Draft tab's "Draft XI" section (df-xi) printed engine.js's head-to-head eleven, about a point short of the plan engine's on this roster. `draftXiView` now gives the section the as-is eleven and its bench order wherever the plan engine drew it, with engine.js as the fallback only; components E-239-A2 holds it on the view and on the rendered tab, with the old section as the mutation (it bites: the two elevens differ on this block). The quick model's head-to-head tilt (C5) is no longer printed there while the plan engine is present; porting the tilt to the plan engine is open.
- qa/webkit.js and qa/ios.cjs (CI only) did not run on these changes; smoke_wk was not run.

### E-240 · v110 · closed · the Draft claims sheet left a better backup off the list: the builder only appended at the end and had no horizon tie-break between lists (version 47)
WHAT: on the 11 Dec pre-waiver block the sheet read Mukiele for Elvedi, Tonali for Tielemans, Ajayi for Elvedi. N.Williams for Elvedi, lodged directly behind Mukiele, makes the list level on GW15 (44.1767 against 44.1723 Draft expected points) and better to GW20 (269.507 against 268.925, over 2000 simulated waiver runs at seed 909). The verification's Draft lens found it and the session reproduced it with `E.claimsMC` before the manager lodged anything.
CAUSE:
- `weekFirstClaims` (src/mc_analysis.js, E-225) tried a backup only at the end of the list, and swapped adjacent lines only when the gameweek mean rose by more than the step (0.005). A backup that belongs directly behind its first choice, and helps the horizon without moving the gameweek, could never be placed.
- Between two lists level on the gameweek nothing chose: the first one built stayed.
- The reply tool printed a backup's negative horizon figure without the words "costs later", and the weekly block's "why" strings carried the model's own land odds, which E-233 keeps out of anything quoted.
FIX:
- Each pass now tries three moves from the list in hand: every unused backup at every place behind the first choice for its drop (the end included), every adjacent swap, and dropping one backup (never a first choice). The gameweek decides first: a list is taken when it raises the gameweek mean by more than 0.005. Among lists level on the gameweek the horizon breaks the tie, when it is more than `MC_LIST_HZ_STEP` (0.05) better. "Level" is guarded three ways: within 0.005 of the list in hand, never more than 0.005 under the best gameweek mean any list in hand has had, and never under the first choices alone.
- Work is bounded (`MC_LIST_PASSES` 40; a list seen before is not scored again) and deterministic (common random numbers; the end-first enumeration keeps the old result on exact ties). `buildClaimSheet` without `weekFirst`, the candidates, `fitOnly` and like-for-like are untouched.
- The sheet carries `triedHorizon` and `path` (each list taken, what decided it, its two means). `pipeline/sheet_text.cjs` prints "costs later" on a line whose horizon gain is negative; `pipeline/weekly.cjs` no longer writes the model's land odds into the claims' "why".
- The code and its tests are tagged FIX-11DEC, the name the builder used before this number existed.
RULE: a list builder that searches by local moves tries every place a line can legally stand, not only the end, and says what breaks a tie between lists level on its first measure. The gameweek still comes first (the manager's rule, E-219, E-225).
TEST: qa/mc_optimisers.cjs on a frozen GW15 fixture (qa/fixtures/draft/claims_gw15): the built list is Mukiele, N.Williams, Tonali, Ajayi; no list one move away is better by the rule; mutations (append-only, no tie-break, a tie-break that lowers the gameweek) are caught. qa/smoke_wk.cjs holds the sheet text.
OUTCOME: the league's transactions show the four claims lodged at 09:51Z on 11 Dec in the order Mukiele, N.Williams, Ajayi, Tonali (Ajayi ahead of Tonali, not the sheet's order; the two orders are level on GW15 within the step). Mukiele for Elvedi and Tonali for Tielemans landed; both backups failed "drop already gone", as backups do when their first choice lands.
OPEN: Part M's Draft line lists claims flat, without "backup" or "costs later".

### E-241 · v110 · closed · four browser-suite checks went red on GW15's state while the app was right: a namesake flagged in a player's place, a lock rule read from a label, a text count the runway outgrew, and a margin that assumed a second plan always exists
WHAT: at 08:43Z on 11 Dec the gate had smoke red on three checks and smoke_wk on one (smoke_wk's had been red before that day too). Reproduced on 6c7b86d: smoke 95/98, smoke_wk 44/45.
CAUSE:
- **smoke C1-flagged-player-is-absent-from-the-recommendation.** E-189's fallback chose "the card's own buy" by name. The app's own card was a hold card ("Captain Haaland, vice Gomez.") with no buy, so the search took the first unowned fit element whose name the card prints. That was a second Gomez (id 359, another club). It flagged him and found the owned Gomez (id 127, the vice) still on the card. This is E-012's class (a name standing in for an id) inside a test.
- **smoke locking-the-premiums (E-180).** (i) The vice was read with [^.]+, so "vice B.Fernandes." became "B". (ii) The branch keyed on WEEKLY.classic.plan !== "wildcard", and weekly.js labels a Free Hit week "transfers". The check expected the solved card to survive the lock, while the app (solvedPlanView), by its E-180 rule, sets aside any whole-squad first week: that fifteen was not solved on the lock.
- **smoke V4D type floor.** Nothing renders under 11px. The guard "at least 8 texts measured" was outgrown: the runway now draws five planned weeks (GW15–19) and two chip weeks, which is seven labels.
- **smoke_wk margin-against-a-genuinely-different-plan.** Exactly one plan passes every gate. Evanilson would be a fourth Bournemouth player unless Hill goes, and Hill to Gabriel needs Isak's money with £0.0m in the bank. The next genuinely different plan is therefore the hold (value 0), and the engine's margin = best.value is E-008's rule. The check demanded an alternatives row.
CAUGHT: the gate at 08:43Z (retests/gw15_handover/gate_failures_0843z.json); reproduced and diagnosed on 11 Dec, about 14:00Z.
FIX (qa/smoke.cjs, qa/smoke_wk.cjs only; no app change):
- **C1.** The subject is resolved to one element id. A buy counts only if its name belongs to one element alone, and flagged candidates sharing a name are passed over. A card with no buy runs the pair on its own vice, read up to the full stop that ends the line and resolved to the one owned element of that name. The vice is held to E-194/E-231: never captain, vice or a buy, named only as a sale.
- **Lock.** It branches on data/plan.json weeks[0].chip, the field the app reads, and holds both kinds of week:
  - a transfer week keeps the solved card and its armband;
  - a whole-squad week is set aside and says why;
  - the lock moves the app's own fifteen only where the card carries one; a hold or transfer card reads the same locked and unlocked;
  - every name read off a card must be an element's.
- **V4D.** The guard is now the count the data says each view draws: 15 pitch names, and runway bars, chip labels and GW labels from the plan and runwayGeom's own stride. The 11px floor is unchanged.
- **Margin.** One rule (marginShippedOk) for a shipped week:
  - with a runner-up, the margin is the plan less the first genuinely different one, above 0;
  - with none, the margin is the plan's own value, above 0 unless a forced sell carries it;
  - the confidence is the engine thresholds' word for that margin.
RULE: a check names its subject by id, never by a name another element can share. It reads the state from the field the app reads, never from a label written for people. Its vacuity guard is the count the data implies, never a number from the week it was written. "The next genuinely different plan" includes the hold.
TEST (each mutation asserted where its rule applies, otherwise a named SKIP):
- C1-E241-mutations, on planted inputs:
  - on a hold card naming an owned Gomez, the old name-only pick takes the namesake; the new pick returns none and the vice resolves to the owned id;
  - a flag the app ignores is caught for a buy and for a vice;
  - "vice B.Fernandes." is read whole;
  - a flagged vice that is sold passes; one still bought or captained is caught.
- locking-the-premiums-E241-mutations:
  - the transfer-week, free-hit-week and wildcard-week answers each pass;
  - caught: a transfer week set aside, a free-hit week left solved, a wildcard fifteen the lock did not move, a vice read as "B", a hold card the lock changed.
- V4D-E241-mutations, on the live plan view at 390: a 9px runway label and a removed chip label are each caught. The removal half is a SKIP when the plan has no chip week.
- smoke_wk 31b:
  - the live alone-plan passes; a margin of value+1, a margin of 0 against itself and the wrong confidence word are each caught;
  - the with-alternatives shape runs on a live plan when one exists, and otherwise is planted on the live plan (a runner-up 1.00 below); the same pair swapped and a margin off by 0.5 are each caught.
Results:
- smoke 101/101, smoke_wk 47/47, realistic 8/8, buttons 10/10 (305 · 0 · 0 · 0), browser.py 185/185 with its baseline unchanged, components 726/726 (run only).
- On the post-waiver block of 11 Dec 13:50Z, after the merge: smoke 101/101, smoke_wk 49/49.
- Landing: 96 words in smoke and browser.py, 98 in components' static render (gate under 110; components' own gate is under 100).
- Tabs, at most 421 words (Plan); Review 383.
OPEN: weekly.js still labels a Free Hit first week classic.plan "transfers". The app does not read that label for the lock, but any reader of weekly.js could be misled as this check was. An independent review of these four restatements was started the same afternoon; its findings, if any, are in the entry that follows this group.

### E-242 · v110 · closed · four checks went red on the post-waiver refresh because the Draft sheet was rightly empty: both first choices had landed and nothing was left to sign (version 47)
WHAT: after the GW15 waiver run (Mukiele for Elvedi and Tonali for Tielemans landed) the two-part sheet read "Sign now: none", with two claims for the next run. On that block qa/calibration.cjs (j) "a Draft claim row settles on the roster with the swap" and (k) "a land row carries the sheet's drop and line number" failed with "no sheet line"; qa/mc_rules.cjs's like-for-like mutation had no line to mutate; qa/mc_optimisers.cjs's "every claim on the sheet adds a claimable player" failed on "0 lines". The chain itself had ended CHAINDONE and the sheet was correct.
CAUSE:
- Each check took the block's first sheet line (or the sign-now part's) as its fixture, or demanded at least one line. Every refresh since the two-part sheet shipped (E-203) happened to leave something to sign, so the state "after the run, nothing to sign, the solve names no pair" had never been run.
- The same class as E-237 and E-234's reference mutation: a check about code whose example is supplied by the day's data.
FIX (restated, nothing loosened, E-193):
- qa/calibration.cjs: `claimLineOf` gives the line the two ledger checks stand on: the sheet's first where the block has one (as before), else the next run's first claim, else one planted from the block (a player no side owns for a rostered player in his position). Each check names the line it stood on. Two mutations added: a ledger copy that writes the land row without the sheet's drop and line number, and one that never makes the swap (both sides the roster as it is).
- qa/mc_rules.cjs: the like-for-like mutation takes the shipped sheet's first line where there is one, else the first line any of the ten sets carries, else one planted from the waiver pool.
- qa/mc_optimisers.cjs: the rule has two halves, one asserted in every state. A sheet with lines is like for like, claimable players for the manager's own. A sheet with none stands only after the run and only when every pair the Draft solve names is held back by name (none, when it names none). Two mutation checks show the line test and the empty-sheet test bite on planted cases whatever the sheet holds.
RULE: a check about code never depends on the day's block supplying its example: it takes the block's where there is one, plants one otherwise, and says which. A check that demands "at least one" must state when none is the right answer, and assert that instead.
TEST: calibration 120/120 (was 116/118 on this block), mc_rules 46/46, mc_optimisers 134/134. The helper was run in three states (a sheet line, the next run's claim, no claim at all): each gives a line the ledger settles as two sides.

### E-243 · v110 · closed (by E-244 for the shrink, b803852 for the alarm) · an independent review found two certainty checks weakened on 11 Dec rather than restated, over a real defect in the shrink; version 47 ships with both named, the fix follows
WHAT: the morning's restatement of qa/certainty.cjs (commit 026cb73, pushed unreviewed when the session was told to stop) was read by an independent reviewer in the afternoon. Three of its five groups are sound. Two are not:
- **Check 3 ("a better-rated team-mate in the same fixture is favoured").** On its fixture (B.Fernandes 6.08 against Ugarte 0.00, the bench in place) the calibrated chance came out at 0.499. The restatement kept a benchless version at full strength (3b) but lowered the bar on the original fixture to about 0.40 (3c) and counted the defect without asserting it. That is a loosened test (E-193).
- **The drift alarm ("every refit constant within 1.5 SE of the first fit").** It rang on PP (1.055 against 1.35, z −1.54 on the refit's own SE). The restatement replaced it with a pooled familywise bound (2.73) under which it no longer rings. The refit contains the first fit's weeks, so on the nested error the drift is about −3.4: the constant really moved and the alarm was right. An alarm was widened on the day it rang.
CAUSE (the defect under check 3): `modelError` in src/mc_certainty.js charges the calibration slope on the RATED gap of the differing players. Where one side starts a player rated as not playing and a bench stands behind him, the draws bring the substitute on, so the model's own forecast edge is far smaller than the rated gap and the shrink overshoots. Of 48 such pairs in the suite's census the calibrated call points to the worse-rated player on 37, one at 60% "leaning".
EXPOSURE in version 47: none of the printed entries seats a player rated 0.00. Three Draft head-to-head lines (GW17, GW18 and GW20, each behind a closed reveal) differ on an opposing starter rated 1.64 to 2.47, so their "after calibration" figures may sit lower than they should. By how much is not yet measured: the usual shrink and the longer horizon lower them too (GW18 prints 59% against 71% as drawn, GW20 57% against 72%; GW15, with no such starter, prints 61% against 68%), and the fix reports every printed figure before and after. No Classic call for GW15 is touched: the fifteen, the armband and the Free Hit week rest on expected points and the solver, not on these lines.
WHY SHIPPED OPEN: the manager asked for the page to be updated at once ("Update the app now", 13:49Z); the live page was a hand-published work-in-progress build with twelve wrong panels that this version corrects. Holding all of that for a change to statistical code would have kept the wrong panels up for another hour or more. The two weakened checks pass in this version's gate and that pass proves nothing: it is said here, in the reply and in the retest record.
FIX (being built, to ship as the next version the same evening): the slope is charged on the edge the model actually forecasts (the week's mean over the draws, less the fixture-count term), check 3 goes back to full strength on its original fixture and the census becomes assertions; the alarm's measure is restored as it was and the ring is answered by a dated decision (the refit accepted and the anchor moved, the old anchor kept on record).
RULE: a restated check is read by someone other than its author before the version that carries it is called clean. An alarm that rings is answered by a dated decision in this ledger, re-anchor or reject, never by widening it.
CLOSED (11 Dec, evening): the alarm half by commit b803852 (the 1.5 SE measure restored, answered by a dated anchor, 2026-12-11, on 12 deadlines, with the first fit kept on record). The shrink half by E-244, with a different design from the FIX paragraph above: charging the slope on the simulated mean was tested and rejected, because the draws and the rated gap differ by position even with no bench.

### E-244 · v110 · closed · the edge shrink was charged on a gap the model does not forecast: a substitute's points were in the draws and not in the rated edge (E-243's defect under check 3)
WHAT: on B.Fernandes 6.08 against Ugarte 0.00, the bench in place, the draws favoured Fernandes (raw 0.676, simulated mean +2.25), but the calibrated call was 0.499 (mean +0.49). In the census of 64 team-mate pairs (better man inside the pool, the other outside), the draws favour the better-rated man on 47, and on 36 of those the calibrated call pointed to the worse-rated one.
CAUSE: src/mc_certainty.js modelError charged the slope on c = sum of w (ep - mbar nf) over the differing players, the edge the record fitted on one-man sides with no bench. A starter rated as not playing scores 0 in c, but with a bench behind him the draws bring the substitute on, and the vice takes the armband if the captain does not play. So the shrink was charged on 6.08 points while the model forecasts 2.25.
FIX: the slope and its SE are charged on c + benchEffect. benchEffect is each week's mean difference with the bench in place less the difference with none, both scored in the same engine call: simFamily's bench0 appends a benchless copy of each side (no bench, no second keeper, no vice). The copies add no player, so the sides' own draws are unchanged byte for byte. Where nothing stands in, benchEffect is exactly 0 and the edge is the fit as made. A second simulate call on the same seed is NOT the same draws: the engine deals numbers to the players it is handed. Charging the slope on the simulated mean was rejected: even benchless, the draws and the rated gap differ by position (keepers 1.059, midfielders 0.962). pipeline/certainty.cjs computes benchEffect for every week it draws. An entry with a non-zero bench effect carries basis.benchEffect and a limit saying that this step is the model's own and untested on the record, which holds no benches. An entry with none is word for word what it was.
RULE: the edge a calibration is charged on must be the quantity the calibration was fitted on. Where the decision holds something the fit did not (here a bench), that part is measured as a difference on the same draws and is named in a printed limit as untested.
TEST: qa/certainty check 3 is back on its original fixture at its original strength (p 0.585, mean 1.46; the old code fails it at 0.499). 3c's loosened bar is removed. New rules: 3s (the benchless pass is the same draws), 3i (86 benchless census pairs: benchEffect exactly 0, byte for byte the rated fit), 3n (64 census pairs with the bench in place: the calibrated mean keeps the simulated sign, the shift is exactly (beta - 1) x edge, none beyond a coin flip for the worse-rated man; 0 now point to the worse-rated man) and 12b. Each has mutations: the old code; the benchless pass on another seed, in a second call or dealt first; the slope on the simulated mean. Suite results: 182/182 with data/pre.json rebuilt; 181/182 on the commit, the one FAIL being the fresh-build check until PRECOMPUTE runs. calibration 120/120, forecast 23/23. Printed effect: every one of the 18 entries moves (largest c-wc-never -0.015). d-h2h-18 goes from coin flip to leaning (59% to 60%), and two 50% calls change side.
OPEN: the bench's part is untested on the record. The record has no benches, so how far a substitute's points should be shrunk is the model's own assumption (shrunk like the rated edge). The "no further from zero" rule holds on 61 of 64 census pairs. It is asserted where the charged edge shares the simulated mean's sign. The 3 exceptions are Suzuki, O'Shea and A.Becker: there the simulated mean is near 0 (+0.007, -0.009, +0.186) and the rated edge has the other sign, so the mean moves away from zero by at most 0.045. On cecce58's block, check 3 cannot tell the old code apart (p 0.528), so there that mutation is a named skip and the census carries it. data/pre.json was rebuilt by the chain (PRECOMPUTE to BUILD) on the merged tree the same evening. The Monte Carlo error of the bench part is not in mcSe (the review measured it under 0.001 in p). Version 50 was published at the manager's "Publish now" (11 Dec, 20:04Z) before this fix landed; this fix ships in the next version.
REVIEW: an independent reviewer tried to break it (invariance forced at stage level: byte-identical output apart from the timestamp; each mutation re-applied) and said ship, with minors only.

### E-245 · v110 · closed · the week after the Free Hit, the pipeline and the app took the Free Hit fifteen as the squad he owns (16 Dec 2026, the first refresh for GW16)
WHAT: GW15 was his Free Hit, the first of the season. A Free Hit week's fifteen is for that week only: at the next deadline the squad and the bank are what they were at the deadline before it (here GW14's fifteen and £0.0m). The first refresh for GW16 read `picks[current_event]`, GW15's Free Hit fifteen, as the squad he owns. Seven places did it:
- `src/mc_engine.js` `classicSquad()`: the plan's starting squad, the wildcard block's sales and every Classic panel of the v111 interface.
- `pipeline/bake.js`: `classic.sell`, the selling prices, built for players he no longer holds, with what he "paid" taken from the Free Hit week's transfers.
- `pipeline/state.cjs`: it would have rewritten `state/kwezi.json` to the Free Hit fifteen and that week's bank, marked confirmed.
- `src/engine.js` `buildCtx` and `transferProtocol`: the D3 guard compared the saved fifteen with the Free Hit picks, and the bank and the value fell back to the Free Hit week's.
- `src/ui.jsx` `seedState` and `onConfirm`: a first open, or a press of Confirm, saved the Free Hit fifteen.
- `data/validate_live.cjs`: the churn count read the week after a Free Hit as a week of up to fifteen transfers.
- `retests/gw16_rehearsal/xcheck.cjs`: the cross-check against the raw feeds carried the same reading, so it agreed with the wrong build. With the source fixed it read 11 of 14 groups until it was restated.
The independent review of the fix found the same reading in five more: the confirmed override (`confirmed_gw >= current_event`) honoured a saved Free Hit fifteen, so a state saved during the Free Hit week kept it; a rival on a Free Hit was read forward from that week's picks (league ownership, captain share, `mcLeague`); `mcLeague`'s and `candidateSquads`' defaults started from `ctx.picks`; `onConfirm` kept the Free Hit week's bank and value beside the right fifteen; and the Review ledger scored a Free Hit week's transfers over the weeks after it, as if he still held the players.
CAUGHT: because the legality stage stopped the chain for another reason (E-247) and the stop was traced on live data instead of being patched at the line that printed it. No published version carries it: on 16 Dec the live page was still the build of 11 Dec (cache name fpl-mc-v110-f15664ffe625), made while GW15 was the next gameweek, and nothing was published between the two.
CAUSE:
- "The squad he owns" was never a function. Every reader took the latest published week's picks, which is the same thing in every week of a season except the one after a Free Hit, a state the project had not been in before (the class of E-237 and E-242: code whose example the season supplies).
- E-099 had written the rule down for the free-transfer count. Nothing carried it to the squad, the bank, the value or the purchase prices.
FIX (at the source, nothing loosened, E-193):
- `src/engine.js`: `ownedPicks(live, gw)` → `{ok, gw, from, picks, bank, value}` walks back from `gw` past every week whose picks carry `active_chip "freehit"` or that `history.chips` records as a Free Hit, takes the bank and the value from that week's history row, and fails closed (`ok:false`, `from:null`) when the week behind is missing or the Free Hit is the first week. `buildCtx` sets `ctx.ownPicks`, `ctx.revert` (`{from, to}` or null) and `ctx.savedIsFreeHit`. The D3 guard, `transferProtocol`, `mcLeague` and `candidateSquads` read `ctx.ownPicks`. The confirmed override is not honoured when the saved fifteen is exactly the Free Hit week's own. `rivalHeldPicks(r)` reads a rival on a Free Hit from the week before (`prevPicks`).
- `src/mc_engine.js`: `heldWeek()`, and `classicSquad()` returns the held week's fifteen, bank and value with `heldGw` and `revertedFrom`; null when there is no held week.
- `pipeline/bake.js`: `heldWeek(classicGws)` and `paidPrices(txLog, classicGws)`. A Free Hit week's transfers set no purchase price. The bake throws when the latest week is a Free Hit and the week before is missing.
- `pipeline/state.cjs`: the fifteen, the bank and the value are `ownedPicks`'; purchase prices ignore Free Hit-week transfers; the log says which week the fifteen is.
- `src/ui.jsx`, `src/mc_ui.jsx`: `seedState` and `onConfirm` save the owned fifteen with its bank and value. The Squad panel carries the line "After the GW15 Free Hit: back to the GW14 fifteen and its bank". A Free Hit week's moves are labelled "Free Hit swap, GW15 only" and scored in that week alone (ledger rows carry `fh: true`).
- `data/validate_live.cjs`: a week's transfers are counted from the fifteen held going into it.
RULE: which fifteen he owns for the next deadline is a rule with one home (`ownedPicks`; `heldWeek` in the two files that cannot load the engine, each tied to it by test). No reader takes "the latest picks" for "his squad". A chip that changes what a week's picks mean is a state every squad reader is tested in, planted where the season has not supplied it, and the walk fails closed when the week it needs is not there.
TEST: each rule is one function, run on the real code and on mutants compiled from it.
- qa/unit_engine.cjs: `ownedRule` and `guardRule`. Planted: a Free Hit, two in a row, the week after, a wildcard, a Bench Boost, no chip, a missing week. Mutants: the walk switched off; the override without `savedIsFreeHit`.
- qa/bake.cjs A5b (`heldRule`, `paidRule`), qa/mc_rules.cjs (`heldRule` on the engine and on a compiled mutant), qa/mc_render.cjs (an earlier transfer week read as a Free Hit and as an ordinary week: the two readings must differ), qa/mc_data.cjs (the week after a Free Hit reconciled against the week he went back to), qa/mc_separation.cjs, qa/mc_full.cjs (valid inputs for the two new functions).
- On the 16 Dec block: unit_engine 286/286, bake 58/58, mc_rules 48/48, validate_live 157/157. The cross-check against the raw game feeds, restated with its own independent walk, 14 of 14 groups.
OPEN:
- The fifteen, the bank and the one free transfer are the rule applied to the public feeds. The game's own screen is visible only when he is signed in and was not read.
- The purchase-price check needs at least one player held without a break. After the planned GW19 wildcard one such player remains.
- A Free Hit played in a week that is still the current, unfinished event cannot pass an older check that the current event is finished. That state is planted for `ownedPicks` and not for the chain as a whole.
- `paidPrices` does not see transfers made for the next deadline before the feed publishes them. A STATE failure is logged and does not stop the chain. data/validate_live.cjs still carries two hand-copied mutants beside its planted checks on the real writer.
REVIEW: an independent reviewer read the fix and every restated check (E-243's rule): no blocker, thirteen findings. Twelve are taken, here and in E-246, E-247 and E-248. What is left of the thirteenth is the OPEN list above.

### E-246 · v110 · closed · the snapshot counted two free transfers for GW16 where the rule gives one: the feed writer added a transfer in a chip week (16 Dec 2026)
WHAT: `data/fetch_live.cjs` `deriveFt` replays the season to write `ft_available`. In a wildcard or Free Hit week it still added the week's one, so after the GW15 Free Hit the snapshot said 2. The rule (E-099, Fantasy Football Scout, 20 Jul 2026) keeps the count exactly as it was through such a week: nothing spent, nothing added. `ftAvailable` in src/engine.js and `ftLedger` in pipeline/bake.js both gave 1. `pipeline/state.cjs` writes the snapshot's figure into the saved state, and the legacy engine's `ctx.ft` and `seedState` read it first, so the Squad tab would have offered a second free transfer he does not have.
CAUGHT: with E-245, on the first refresh after the Free Hit. Not published.
CAUSE: the rule lived in three places and nothing tied them. The fetcher's copy never met a wildcard or Free Hit week until GW15: the Triple Captain and the Bench Boost both add one as usual.
FIX: `deriveFt` leaves a wildcard or Free Hit week's count as it was, and is exported, with `main()` run only when the file is the entry point, so the validator runs the writer's own code.
RULE: one rule, however many copies: every copy is run on the same history by a check that fails when any two disagree, and the check runs the code that ships, never a transcription of it.
TEST: data/validate_live.cjs ties `ft_available` to the writer's own `deriveFt`, the engine's `ftAvailable` and the bake's `ftLedger` on the snapshot's history (events before the next one), and on planted histories: an ordinary week adds one; a Free Hit or wildcard week keeps the count; a Bench Boost week adds one; the week after a Free Hit; a week with a hit. The old rule, as a mutant, is caught. Red on the stale snapshot (2), green after the re-fetch (1): 157/157.
OPEN: the game's own count was not read (E-245 OPEN, first line).

### E-247 · v110 · closed · the legality stage stopped the chain again: an E-128 mutation was asserted on raw solves that had all been proven outright (16 Dec 2026; E-237's class)
WHAT: `qa/plan_legality.cjs` mutation 8b claims a gap of 0.00001 on the kept plan and expects the E-128 check to go red because no raw solve supports it. On the block built 16 Dec 17:46Z every raw solve of the plan's problem had been proven to a gap of 0, so the floor was 0.00000, the claim stood, and the mutation "failed": 65 of 66, chain exit 1, nothing built. The page had not been refreshed since 11 Dec. The hand-over names this stage as where the refreshes after GW15 stopped; those runs' logs were not re-read here.
CAUSE: the mutation's example came from the day's solves (E-237, E-242), and it restated the rule beside the check, so the two could drift. That block was also E-245's wrong-squad block, on which every solve happened to close. On the right squad the day's floor is 0.00073 and the old mutation passes, so its pass had been proving nothing about the states where it cannot bite.
FIX (restated, not loosened, E-193): `rawPeers(pf)`, `boundFloor(pf, peers)` and `gapSupported(pf, floor)` are the rule once, used by the check and by its mutations. Mutation 8b stands on the day's raw solves where their floor is above the 0.00001 claim, otherwise on one planted solve of the plan's own objective stopped 0.02 short of its bound, and says which. Beside the mutant, a plan claiming exactly the floor must pass. A second mutation claims a gap looser than the plan's own solve reached and must go red; where the true plan does not pass the check on the day, it is a named skip and never a second red.
RULE: E-242's, again: a check about code never depends on the day's block supplying its example. And a mutation calls the rule it tests. It does not carry a second copy of it.
TEST: run in both states. On the 16 Dec 18:10Z block (floor 0.00073, the mutation on the day's own solves) 67/67. On the same plan with every raw solve set to a gap of 0 (floor 0.00000, the mutation on the planted solve) 67/67. The v109 reference replay 80/80 with its one older, named skip (E-234).

### E-248 · v110 · closed · the Free Hit stage ended with exit 1 once the chip was played, so a correct refresh read as failed to anything that reads the stage codes (16 Dec 2026)
WHAT: with the Free Hit used, `pipeline/free_hit.py` left through `sys.exit(message)`, which is exit 1, in both of its runs (FREEHIT and FREEHIT_NOW). The chain carries on past these two stages, so it still ended CHAINDONE with exit 0. A runner that reads the stage codes, the Claude Duet refresh's verdict among them, called the refresh failed, and would have every week for the rest of the season.
CAUSE: "nothing to place" was written as an error path when the chip was still unplayed and the path had never run.
FIX: the stage prints "the free hit is already played; nothing to place" and exits 0. It writes nothing, and the timing file of the same run carries no "freehit" key, so nothing stale is read.
RULE: a stage's exit code says whether the stage did its job. A correct "nothing to do" is exit 0 with a line that says so.
TEST: both stages read 0 on the 16 Dec chain and the chain ends CHAINDONE. Found by the independent review of E-245 (finding 1).

### E-249 · v110 · closed · `solioPlanArmbands` handed a non-plan straight back, so a bare NaN came out as NaN (16 Dec 2026)
WHAT: `solioPlanArmbands(PLAN, PRE)` in src/ui.jsx opened with one guard for everything it could not work with and returned `PLAN` from it. Handed something that is not a plan at all (the fuzz suite hands it NaN), it returned that thing. Its one caller passes `c1PlanArmbands`' result, a plan or null, so no shipped screen showed it.
CAUGHT: by qa/mc_full.cjs P05 ("no NaN out") on the development run of 16 Dec, 405 of 406. Latent since E-236 (5 Dec). It surfaced because E-245 added two functions to the fuzzed set (`ownedPicks`, `rivalHeldPicks`), which re-dealt the seeded sequence, and this function drew the NaN it had never drawn.
CAUSE: one guard for two different cases: "this is not a plan" and "this plan has no usable second view". Only the second should hand the plan back unchanged.
FIX: the guard is split. Not an object: `return null`, as `c1PlanArmbands` answers. A plan with no usable second view: the plan, unchanged, as before.
RULE: a pass-through function says what it returns for input that is not its type, and that answer is its own (null), never the input. A seeded fuzz suite's pass is a statement about the sequence it drew: adding a function to the set is a reason to read the whole run again, not only the new rows.
TEST: qa/components.cjs SOL0b (a non-plan in, null out; a plan with no usable second view, the same plan out) with its mutation (the old single guard, which hands NaN back). qa/mc_full.cjs carries valid inputs for the two new functions. On the 16 Dec block: mc_full 407/407 at 3,000 iterations.
OPEN: none.

### E-250 · v110 · closed · eleven screen checks could pass only while the Free Hit and the Bench Boost were in hand, and a nine-claim sheet took the open Draft claims panel past its word gate (16 Dec 2026; E-237's class again)
WHAT: on the first block after the Free Hit the component suite read 749 of 759, and one more check went red on the next run. One was a real regression of the same day, one was a real screen fault, and the rest were checks whose example the season had always supplied:
- Real, mine: E-245's new label for a Free Hit week's moves read "Free Hit swap, GW15 only" and named no game (D1's rule that every stat row in the Command tab names Classic or Draft). It now reads "Classic Free Hit swap, GW15 only".
- Real, the screen: with nine claims on the sheet the opened Draft claims panel ran to 553 words against the 500-word gate (D3). The panel had grown by about 13 words a claim and nothing bounded it.
- D1 cmd-last: the check built its expected rows as ordinary transfers and had never met a Free Hit week.
- E-239-G: the check assumed the Draft second-view table is drawn whenever its heading is; with the Solio copy stale (GW15) the heading rule has to be read from the view.
- SOL11: assumed an empty tie-break record.
- SB1: the "p10 and p90 swapped" mutation was asserted on every certainty entry, and one entry had a zero-width range (the plan against itself, E-251), which no swap can change.
- E-239-B (three checks): assumed `timing.nowFh` exists, assumed exactly one used chip is named by each old string, and planted the Bench Boost into a plan that already carried the Free Hit.
- A-TabDraft: two testids (`df-assault-nosign`, `df-nextrun-collapsed`) are drawn only from a block built after a waiver run with nothing left to sign.
- First-sight season: required the words "both holding the Free Hit" on every block.
CAUGHT: by running the whole component suite on the live block before anything was published, twice (the second run found the last one after E-251's fix changed the season line).
CAUSE: E-237 and E-242, a third time: a check about code that takes its example from the day's block is a check about the day. The GW16 block is the first of the season with two chips gone and a week to go back to, so every such check met its missing state at once. The word gate failed for a different reason: the panel's prose was sized for a short sheet.
FIX (restated or planted, nothing loosened, E-193):
- src/ui.jsx: the label names its game. The claims panel keeps "Lodge them in exactly this order." above the table; how the list is built (`view.claims.why`) and the stress paragraph move behind one reveal, `df-how` ("How this list is built, and the stress test"), closed by default. Opened panel on the nine-claim block: 465 words closed, every sentence still printed when opened.
- qa/components.cjs: D1 words each row by its week's state and plants both states; E-239-G and SOL11 hold the rule for what the view and the record hold, with planted copies of the other state; SB1's swap is asserted on entries whose range is not zero, and needs at least nine; the E-239-B checks plant whatever the "both chips in hand" state lacks and accept one or more chips named; a planted fixture (`MCP_SETTLED_NOSIGN`) reaches the two Draft panels; the season check runs both Free Hit states, the one the block is not in on a planted copy; new E-250 rules hold the claims panel's split (instruction in view, reasoning and stress note behind the reveal) for both ranking rules, with three mutations.
RULE: a check names the state it needs and builds it when the block does not supply it; a check that can only pass in one state of the season is not finished. A panel whose length grows with the data is measured at the size the data can reach, or its fixed prose is behind a reveal.
TEST: qa/components.cjs 775/775 on the 16 Dec block (749/759 before the fixes). The E-250 rules pass on the day's week-first sheet and on a planted sheet under the other rule; each of the three mutations is caught. Named skips are unchanged in kind: each says which state it is waiting for.
OPEN:
- With the Free Hit played the plan file carries no `timing.nowFh`, so the Plan tab does not draw the like-for-like "Wildcard 1 now or in GW19" panel. The manager's-choice note and the season line carry the comparison. Building that panel for a chip-less state means restating about eighty checks and was not done on 16 Dec.
- The claims sheet has no cap on its length. At about 13 words a claim the closed panel has room for roughly three more claims before the gate.
- The seven browser suites cannot run in Claude Duet (browser downloads are switched off there). They are read from the GitHub check.

### E-251 · v110 · closed · with the Free Hit played, the season and wildcard-timing copy still said "Free Hit held", and the plan of record was solved twice and compared with itself (16 Dec 2026)
WHAT: three faults in one place, all from the state "Free Hit already played":
- Copy. The Plan tab's season line said "both holding the Free Hit", its rows were labelled "Free Hit held", Part M's season paragraph said "every path holding the free hit", pipeline/season_ep.cjs labelled the latest path "the free hit held", and the certainty entries were labelled "Wildcard 1 now, free hit held". The chip was played in GW15.
- The same plan twice. With no Free Hit to place, the "latest wildcard, Free Hit held" path is the plan of record week for week. The season stage solved the rest of the season from the same end squad twice, and the two solves landed 1.77 points apart (inside their own proof tolerance), so the app printed a difference between a plan and itself. The certainty stage carried an entry for that pair with a zero-width range.
- The Free Hit's "lead" in the season line (`fhLead`) was a comparison with nothing.
CAUGHT: while restating E-250's checks, by reading the season line the restated check was about to require.
CAUSE: the season block was built when both chips were in hand, and "held" was written into strings instead of being read from the chip record. Nothing asked whether two paths were the same plan before solving each.
FIX:
- pipeline/chip_copy.cjs: `chipInHand(DATA, cEnd, name)` reads `classic.chipsUsed`. season_ep.cjs and certainty.cjs label a path "free hit held" only when it is.
- pipeline/season.py: one solve per distinct end state (`state_key`: the fifteen, the bank, the free transfers, the never-sold set). A path that ends where another does takes that path's solve and is marked `sameAs`. The stage writes `fhHeld` and `same`.
- pipeline/precompute.cjs carries `sameAs`, `fhHeld` and `same` into `PRE.season`. pipeline/partm.cjs writes "Every path from the same squad, with no other first-set chip left" and "Your plan is Wildcard 1 in GW19" when the latest path is the plan.
- pipeline/certainty.cjs: a path identical to the plan of record is not drawn against it; its entry is failed with the reason "this path is the plan of record".
- src/ui.jsx `seasonView`: `fhHeld`, `planIsLatest` and one built `line`; the latest row is left out when it is the plan; labels say "Free Hit held" only when it is.
RULE: copy about a chip is built from the chip record, never typed. Before two paths are compared, the code asks whether they are the same path; a difference between a thing and itself is never printed.
TEST: qa/components.cjs: the season line in both Free Hit states (the block's own and a planted copy), each state's line read as the other caught as a mutation; the planted "played" state with the plan as the latest path; the old held wording and the plan set against itself each caught by the same rule. Part M's timing sentence is read for every used chip but the wildcard. On the 16 Dec block the chain ends CHAINDONE with every stage 0, the season stage prints "like for like (no other first-set chip left)", and the independent cross-check reads 14 of 14 groups, 14,098 comparisons.
OPEN: the season comparison prices Wildcard 1 in the solver's week and in GW19 only. GW17 and GW18 are solved to GW19 (GW18 by hand on 16 Dec, outside the chain) and are not carried to GW38.
REVIEW (E-249 to E-251): the first independent review of the day covered E-245 to E-248. A second, of these three entries, was running when they were committed; what it finds is recorded in the entry that follows, or in retests/RETEST_v110.md if it finds nothing.

### E-252 · v110 · closed · a weekly check that held only while GW19 was five or more weeks away, "the same plan" read from where two paths end and then from their lineups, and checks that could not fail or could not be built a week later (16 to 17 Dec 2026)
WHAT: the second independent review of the day (E-249 to E-251, commit f765242), read while GitHub ran the first push, and the third and fourth reviews' readings of the fixes to it. Nothing here was published.
- (blocker) qa/smoke_wk.cjs `timing-horizons-reconcile` took the three horizons in their listed order ("5 GWs", "to GW19", "to GW38") and required the weeks and the sums to rise down the list. From GW16 the GW19 window is four weeks, shorter than "5 GWs", so the check is red on every block from GW16 to the end of the season. It reads the engine, not the page. The local gate had listed it as a suspect line inside a browser suite and it was taken for a line that only lacked a browser.
- The season line and Part M took `PRE.season.same.latest === "plan"` to mean "the plan of record is the Wildcard 1 GW19 path". The season stage sets that field when two paths END on one squad, bank and free transfers. A plan that plays the Free Hit on the way ends there too and would have been printed as "Your plan is Wildcard 1 in GW19"; with the field absent a plan was set against itself.
- The first fix read the two paths week for week, lineups included. The app rewrites a week's eleven, bench and armbands in its own copy of the plan (a taken tie-break, the armband rule) and never in the timing paths, so on the day a tie-break is taken the page would have called one plan two ("Your plan: +0.0 more") while Part M, reading the file, said the opposite. Found by the third review on the suite's own second-view fixture; the day's block could not show it because its second view is stale.
- (blocker for the next block) The planted "both chips in hand" state (E-239-B, restated under E-250) still took its shape from the day: a Wildcard-now path only when the solver's own wildcard week was the next gameweek, and the two chip weeks from what was left of December, which on the GW16 block is exactly two and on the GW17 block is one. Its "can be built" line would have failed on the next block, and the planted season states of E-251 and E-252 stood inside its branch, so they would not have run. Found by the fourth review with the planted plan moved a week on.
- The first fix to that gave the state its own month and its own Wildcard-now path and kept the day's weeks. The state needs four weeks (the wildcard now in the first, the plan's own in a later one, two between them free in both columns); the GW16 plan has four and the GW17 plan three. The review's probe, repeated on the fix before the push, failed exactly as before: one free week for two chips.
- The planted season states put every difference between the two paths in the plan's first week. A reading of "one path" that took the first week only, or left out the last week, the gameweek or the number of weeks, passed the whole suite. The code was right; the checks could not have told.
- Typed chip copy left over from E-251: the season reveal's label said "Free Hit held in both" whatever the chip record said; Part M and the season stage's log said "no other first-set chip left" from the Free Hit alone.
- Checks that could not fail or did not bite: the E-239-G mutation appended a heading and then looked for it; SB1 logged its planted flat entry instead of asserting it, and then asserted it against the definition of "flat", with a word that is not one of the five stored; the Draft claims reveal was held to four anchor phrases, not to its words; E-239-G passed a heading printed twice; the timing rule passed a sum that was NaN, text or missing, and a label listed twice, and its "short past long" mutation was caught by the cap and not by the clause it was written for; the planted season states were seven of eight, skipped when the file carried no latest path, and compared the view with a copy of itself.
- Found by the suite's count, not by a red line. The game moved a price overnight, so the data was pulled and solved again before the push (17 Dec, 00:43Z), and on it the suite printed 794 lines where it had printed 795 on the 16 Dec data, with no red and no SKIP. E-221's stale-season-row mutation ran only where the best other path stood more than a point from the plan's over the season (2.13 on 16 Dec, 0.85 on 17 Dec) and printed nothing where it did not.
CAUGHT: by three independent reads of the code, two of which built probes and mutated copies of the tree; the short fix by its author repeating the fourth read's probe on it; the silent mutation by comparing the suite's count between two runs. None of it by a red line on the day's block.
CAUSE: E-237 and E-242 again in the first and fourth items: a rule about the calendar written as a rule about the list, and a planted state that still borrowed its weeks from the day. In the second and third: "the same plan" was read from a proxy each time (where the paths end; then every field of a week) instead of from what makes a wildcard plan the plan (which chips, in which weeks, on which fifteens). The third item was mine and was written without reading what the app does to its own copy of the plan before the view sees it. The fifth: the fix was written from the review's sentence ("its own weeks and month"), half of it, and called fixed before the state it failed in was run. The sixth: every planted difference was put where it was easiest to plant.
FIX (restated, nothing loosened, E-193):
- src/ui.jsx `seasonView` and pipeline/chip_copy.cjs `samePath(a, b)`: one path means the same gameweeks, the same chip in each and the same fifteen in each. Lineups and armbands are not read. pipeline/partm.cjs uses `samePath` on the plan file; it says "with no other first-set chip left" only when the chip record shows the Bench Boost and the Triple Captain both used. pipeline/season.py: the log line says the same. The season reveal's label is built from `fhHeld`.
- qa/smoke_wk.cjs: the timing rule is held by each row's own weeks (its label's count for the next gameweek, both ends counted); a longer horizon never sums to less than a shorter one; no row sums past its weeks at the weekly gap; the GW19 row is the break-even; every weeks and sum is a number; each label is listed once. Run on the block and with the next gameweek moved to each of GW1 to GW38. Seven mutations on a series built to be clean, each caught by its own clause; the old listed-order rule is shown true at GW12 and false at GW17.
- qa/components.cjs: 52 planted season states, standing by themselves (a plan and a season block are all they need). One path or two; two by a fifteen changed in the first week or the last, by a chip in the first week or a later one, by a plan a week short, or by its gameweeks; the Free Hit in hand or played; the season stage's merge either way; the app's first week rewritten or not. The view on the app's copy is held equal to `samePath` on the file in each, and again on the second-view fixture with its tie-breaks taken. The replaced rules are shown wrong on planted states (the merge in 26 of 52; the lineup rule in four), and so are four narrower readings of "one path" (the first week only; the last week left out; the gameweek not read; the number of weeks not read). The planted "both chips in hand" state brings its own month (named December), its own Wildcard-now path and, where the plan has fewer than four weeks, its own weeks: copies of the plan's first week, with no chip, in front of every path, and the next gameweek that goes with them. One function builds it. It is run on the day's plan and on that plan with each week before its wildcard week cut away, which on the GW16 block is three, two and one week: the shapes of the GW17, GW18 and GW19 blocks. Built from the day's weeks alone it cannot be built on any of the three, which is held as the mutation. E-221's stale-row mutation needs no gap (a plan total moved by seven changes the row whatever the best path is): it runs on the day's block and on one with the best other path planted ten points clear. The claims reveal is held to the view's reasoning and stress note word for word; the flat entry is drawn and its bar read; a drawn Draft heading is held to exactly once, with "printed twice" as a mutation.
RULE: a rule that names a property of the season (which window is shortest, which chip is in hand, which path is the plan) is restated from that property and run in the states the day does not supply. A planted state plants everything it needs; if it borrows a week from the day it is a check about the day. A difference is planted where the rule could be blind to it, not where it is easiest to write. Before a view compares two objects, read what the app did to each on the way there; the page and the pipeline are held to one answer on the same question, each on the object it actually reads. A suspect line in a suite that also needs a browser is read, not filed under "no browser". A fix to a check that fails in a state is run in that state before it is called fixed. A suite's count is read between runs: a line that stops printing with no red and no SKIP is a check that stopped running.
TEST: qa/components.cjs 795/795 on the 17 Dec block (pull 00:43Z); 775 at f765242. qa/smoke_wk.cjs: the three timing lines pass; its seven red lines in Claude Duet are five that could not start a browser and two that read an empty page (the captain's card, the waivers panel), to be read on GitHub. On the second-view fixture the first week's captain, vice, eleven and bench order differ from the file's and the page reads the plan of record as Part M does. The fourth review's probe on the first fix: "free December weeks in both columns 1 for 2 chips", 792 of 793. On the rebuilt state, printed from a scratch copy: from GW17 (three weeks) built with one week of its own, from GW18 with two, from GW19 with three, the copy reading as before in each; built from the day's weeks alone, one, none and no free week. On the 16 Dec data Part M's text was the same before and after the change.
OPEN:
- pipeline/certainty.cjs is a third reader of "is this path the plan of record", on a third rule: the same sides week for week, with the plan's first week taken after any tie-break. With a tie-break taken it writes `c-wc-latest` and `c-wc-latest-season` as live entries while the page says the plan is that path. No panel prints those two entries, so nothing on the page contradicts itself; the block carries the pair. Deciding the entry with `samePath` changes the certainty stage and was not done on 17 Dec.
- The timing rule is an envelope: a series with every sum at zero passes, a row's end gameweek is not held, and from GW35 the engine's "5 GWs" row runs past GW38 with five weeks. None of that is looser than the rule it replaced; none of it is held.
- The E-239-B copy checks hold wording about Wildcard 1 in GW19, and the planted state takes the plan's own wildcard week. On the first block after Wildcard 1 is played (the plan then carries no wildcard week and the planted lines fail), and once the first set expires, they and the Wildcard 1 season block must retire together. Nothing holds that yet, and it is work to do before that block is built, not on the day.
- E-251's OPEN stands: GW17 and GW18 are not carried to GW38.
REVIEW: the second review found items one, two, seven and part of eight; the third (of the fixes and of E-253) found the lineup fault and the rest of eight; the fourth (of the fixes to the third) found items four and six. Items five and nine are the author's own (a probe; the suite's count). For the fixes to the fourth review's findings see the REVIEW line of E-253.

### E-253 · v110 · closed · GitHub's first run on the GW16 block: a pitch self-test that depended on the day's surnames, and a Plan tab with no How-sure line once the Free Hit is played (16 to 17 Dec 2026)
WHAT: the GitHub check on f765242 stopped at its 41st step, `smoke`, at 99 of 101. Steps 1 to 40 were green. Nothing was published.
- `V4D-PV-no-two-players'-shirts-or-names-touch`: the self-test forces the names onto one line and expects a collision. It let the names' own length do the colliding, and GW16's 4-3-3 has two short surnames in its back four: no collision, so the self-test failed. The page was right.
- `V4D-SB1` (a certainty bar under each How-sure line): "0 bars for 0 lines on the Plan tab". The check required a line there whenever the block's certainty belongs to the plan. With the Free Hit played there is no Wildcard-now panel and no Bench Boost lens, so the tab printed none, although the block carries the live call: the solver's own wildcard week against the plan of record, to GW19 and to GW38. Here the page was short, not only the check.
- In the fix, as first written: the new block's heading and its note's labels were typed "Wildcard 1 now", although the pipeline names that option "Wildcard 1 now" only when the solver's wildcard week is the next gameweek (otherwise "Wildcard 1 GW18", or "no Wildcard 1 before GW20"); the season lead was a typed 38; the browser check read the Plan tab without waiting for it, passed when there was neither a line nor a place for one, and asked the Draft tab for one bar where three were due.
- In the fix to that: a season block whose last gameweek was not a whole number (37.5, −1) threw the Plan tab when the fold was opened, where the typed 38 could not; the window line's horizon was not planted away from GW19, so a typed 19 passed; the browser check still took part of what was due from the page (no runway, no head-to-heads reveal, any bar on the tab).
CAUGHT: the first two by the GitHub check, the only place the browser suites run. The third by the third independent review and the fourth by the fourth, each before its fix was pushed.
CAUSE: the self-test took its example from the day (E-237). The Plan tab's How-sure lines had always ridden on a panel that exists only while a chip is in hand, so the state "no first-set chip left but the wildcard" printed the call's figures and not how sure they are (E-250's OPEN, one step further). The typed heading: E-251's own rule ("copy about a chip is built from the record, never typed") broken the same night. The throw: a value read from the block was passed to a component that validates its text, without asking what the block may hold.
FIX:
- src/ui.jsx: where the Wildcard-now panel is not drawn, the opened `pl-horizons` fold prints the valid `c-wc-now` and `c-wc-now-season` lines under the lenses, each with its bar, headed by the entry's own two options, each led by its own horizon ("To GW" and the plan's last week; "To GW" and the season block's last gameweek); the `pl-hz-sure` note lists those entries' limits under the entries' own names. A horizon that is not a whole gameweek from 1 to 38 prints no line. Closed, nothing prints; first paint is word for word the same with and without the block. Where the panel is drawn it carries the call and the fold prints neither line.
- qa/smoke.cjs: the collision self-test forces every name box to 140px (every legal formation has a line of four or more, and a pitch at most 430px wide cannot hold four such boxes apart), so it never reads the names. V4D-SB1 reads each tab once its content is drawn, and a Plan tab whose runway never draws is red; the rule for a line is unchanged (its bar directly beneath, 100 to 160px wide, three labels at 11px or more); inside the fold the wildcard call's own lines are counted, one for each valid entry; a block with a valid wildcard call, the fold due and no fold drawn is red; on the Draft tab the lines inside the head-to-heads are counted against the rows the build's own data says are due one, wherever the assault section is drawn.
- qa/components.cjs: eleven E-253 lines, each state constructed (the plan file with and without `timing.nowFh`), the heading and labels held to planted option names that are not "Wildcard 1 now", the season lead planted at GW37 and the window lead on a plan a week short, a last gameweek of 37.5, −1, 1e21, 0 and 39 printing no season line and throwing nothing, a failed entry and another plan's block printing nothing, and a last line holding seven mutations.
RULE: a call the app prints a figure for has its How-sure line in every state that prints the figure; where the line lives is decided by the state, not by which panel happened to carry it first. A self-test of a detector builds its own collision. A value from the block that becomes text in a validating component is checked for the shape that component accepts first.
TEST: qa/components.cjs 795/795. On the 17 Dec block the opened Plan tab prints two lines and two bars inside the fold ("To GW19: How sure: 56% ..." and "To GW38: How sure: 51% ...") and the Draft tab three lines and three bars (rendered in Node; no browser in Claude Duet). First paint is held word for word the same with and without the block by the suite. The browser checks themselves run only on GitHub: their result on this commit is the GitHub check's, read after the push and before anything is published.
OPEN:
- A plan file with no `horizons` and no `timing.nowFh` gives the Plan tab no place for the wildcard call's lines. The chain writes `horizons` at every run; a block without it would print the call's figures in `plan-timing` with no How-sure line.
- After GW19, or once Wildcard 1 is played, the Wildcard 1 season block and these two entries must retire; nothing holds that yet.
- The like-for-like "Wildcard 1 now or in GW19" table is still not drawn once the Free Hit is played (E-250 OPEN).
- With a Free Hit in hand and no Wildcard-now panel the heading would read "Wildcard 1 now, free hit held against the plan of record:", which is clumsy and not wrong; the first set cannot reach that state again.
REVIEW: the third review read the first fix and found the typed heading, the typed 38 and the browser check's gaps; the fourth read the fix to those and found the throw, the window lead that was not planted and what the browser check still took from the page. The fixes to the fourth review's findings, here and in E-252, had been run and probed by their author alone when this entry was committed. An independent read of them runs while GitHub checks the commit, nothing is published before it reports, and its result is the next entry.

### E-254 · v110 · open · the fifth read, of the fixes to the fourth read's findings: no fault in the page as published, six notes on the checks, and one state with no place for a How-sure line (17 Dec 2026)
WHAT: the read promised in E-253's REVIEW line, done in a separate copy of the tree while GitHub checked 170b954. Its verdict was to ship, with notes. It ran the component suite three times in full, about 35 partial runs on mutated copies and three render probes. Nothing it could build misprints on the 17 Dec block. The page was published from 170b954 on that verdict, after GitHub's check on that commit was read green at all 50 steps (01:28Z).
What it found, none of it on today's run or on the GW17 block's shape:
- (A1, the page, minor, not reachable on this block) With the plan best on all three horizons, nothing to chase and no usable season block, the `pl-horizons` reveal is not drawn, so a valid wildcard call has no place for its How-sure lines although its figures print in `plan-choice`. That is E-253's own rule broken in that state. The browser check is red there, which is the right colour.
- (B1, major) The 52 planted season states still take their weeks from the day. On a plan of fewer than three weeks (the GW18 and GW19 blocks' shapes) seven lines stop, under one SKIP that names only E-251.
- (B2, major) Two wrong readings of "one path" pass the whole suite: the fifteen read in the first and last weeks only, and the chip not read in the last week. A fifteen is planted different only in the first week and the last; a chip only in the first week and a middle one.
- (B3, minor) The E-239-B mutation line added in 170b954 is red on a correct page where the plan's wildcard week is followed by exactly two chip-free weeks (on this block, only if the plan's wildcard week became GW17), and prints FAIL where it should print SKIP when no cut leaves fewer than four weeks.
- (B4, minor) With a chip in every middle week of the latest path the planted states throw before their assert, and the run ends with no SUITE line. Not reachable in the first chip set.
- (B5, minor, read and not run) qa/smoke.cjs V4D-SB1 passes its Draft half when the whole assault section is not drawn, and it counts a wildcard-call line for every valid entry where the page also needs a whole-gameweek horizon (a season block ending at 39 or 37.5: the page prints one line, the check wants two; not reachable from the chain).
- Wording. E-252's FIX says the 52 states need only a plan and a season block; they also need a plan of three or more weeks with a chip-free middle week on the latest path. CONTRACT §15 said the states plant differences "in the first week, a later week, the last week", which is true of where a difference sits and not of each kind of difference.
Confirmed by that read, each by a run: the planted "both chips in hand" state on the day's plan is as strict as the block it replaced, and its lines hold on the three cut shapes; all six mutations of `samePath` (first week only, gameweek, length, last week, chip, fifteen) are red in the page alone, the pipeline alone and both; the two new E-253 planted lines bite on a real rebuild (793 of 795); E-221 as restated is sound and never vacuous while the season view is usable; around `wcSureGw`, in 19 planted states, nothing throws, no heading prints without a line and every lead and its label carry one gameweek.
CAUGHT: by the fifth independent read. None of it by a run.
CAUSE: E-252's sixth item, one step on. The planted states were written to answer the review in front of them ("a later week", "the last week") and not from the list of ways the rule can be wrong: each thing a week carries, in each position. And B3's premise was taken from the one plan shape on the screen.
FIX: none in code in this entry. CONTRACT §15 now says what the suite holds and what it does not. The six notes are OPEN below, each with the smallest fix the read named.
RULE: a planted set is written from the rule's fields times its positions (each thing a week carries, in the first, a middle and the last week). A mutation's premise is run on more than one plan shape before its line is added.
TEST: as E-253: qa/components.cjs 795/795 on the 17 Dec block. GitHub's check on 170b954 green at all 50 steps, the first run of the suites after `smoke` on this block. The full local gate on that tree: 42 of 42 steps, 35 green, real red none, seven browser suites not runnable in Claude Duet.
OPEN (to be done together, with an independent read, before the GW18 block is built; none can turn a GW16 or GW17 run red unless the plan's wildcard week is moved to GW17 on the GW16 block):
- A1: add "a valid `c-wc-now` or `c-wc-now-season` entry and no Wildcard-now panel" to the `pl-horizons` reveal's condition, with its planted state.
- B1: pad the planted states' paths to three weeks with chip-free copies, as the "both chips in hand" state does, and name the E-252 lines in the SKIP.
- B2: two more kinds (a fifteen changed in a middle week; a chip in the last week) and the two matching narrow readings.
- B3: hold "cannot be built" only where the cut plan's wildcard is not its first week; SKIP with the reason when no shape is short.
- B4: where no middle week is chip-free, clear one on the planted path, or SKIP before the states are built.
- B5: require the Draft tab's assault section where rows are due; apply the 1 to 38 test to the season entry's count.
- The OPEN lists of E-252 and E-253 stand, the retirement of the Wildcard 1 season block and its checks first among them: that work and this list are one job.
REVIEW: this entry is the fifth read's result, set down by the author of the code it read, with its findings and severities as the reader gave them. It changes no code, so nothing in it waits on a further read.

### E-255 · v110 · closed · the first settled Draft sheet with one sign-now line that raises the week and costs later, and a next run with no claim: three checks red, one of them over a real gap in the reply tool (18 Dec 2026)
WHAT: the full local gate on the GW16 block pulled at 12:08Z on 18 Dec (after the waiver run and the manager's own free-agent signing) ended with one step red, qa/mc_optimisers.cjs at 132 of 134, and one real line in qa/smoke_wk.cjs among its browser lines. The sheet was right: sign now one line (Ayari for Garner, +0.09 in GW16, −0.71 to GW20, marked "costs later"), nothing to claim at the run of 25 Dec, an empty claims part. Nothing was pushed or published on it.
- qa/mc_optimisers.cjs "mutation: the same claims with two lines swapped are not the builder's": "no part with two lines". The mutation took its two lines from the day's sheet.
- qa/mc_optimisers.cjs "E-233 ... the next run's time is in South African time": pipeline/sheet_text.cjs printed "Claim at the next waiver run: none." and dropped the run's gameweek, time and place whenever that run held no claim. pipeline/partm.cjs and the app say the time in that state; the reply tool did not. A real gap in the tool, small, in a state it had never been run in.
- qa/smoke_wk.cjs check 28 "draft-claims-are-valid-against-the-draft-api": "Garner→Ayari is neither forced nor a gain to GW20 (-0.71)". After the run the check held a written line to the horizon alone, although the sign-now part has been week-first since E-219 (30 Nov). E-225 restated the check for the sheet before the run only.
CAUGHT: by the full local gate, before any push. The third would have gone red on GitHub, the only place smoke_wk runs whole.
CAUSE: the class of E-237 and E-242 a third time: a check whose example, or whose rule, was true of every block until this one. No refresh since the two-part sheet shipped had left exactly one sign-now line, a line kept on the week alone after the run, or a next run with a time and no claim.
FIX (restated, nothing loosened, E-193):
- pipeline/sheet_text.cjs: the next run's line carries its gameweek, its South African time and the place in it whether the run holds a claim or none. The place is a figure only once the block knows it ("place not yet known (of 8)" when placeKnown is false, as pipeline/weekly.cjs and the app say it, where the tool printed "1 to 8 of 8"), and an upper end the block lacks is not printed.
- qa/mc_optimisers.cjs: `swapProof` swaps the sheet's own two lines where a part has two and plants a second line otherwise, in the builder's answer and the sheet alike; the two must be equal with the plant in, the lines must differ, and only then is the sheet's copy swapped. The field-for-field check and the mutation now share one comparison (`sameJson`). Ten planted sheet shapes run the premise on every part, a comparison blind to line order is caught on each, and three sheets with no ground for a plant fail it. The next-run rule (`nxRule`) runs on nine planted sheets: a claim and none; no time; a place not yet known, with and without a claim; a place of one figure; no upper end; no place; no next run. Two real copies of the tool as it was (one that drops the run's details when there is no claim, one that prints an unknown place as a range) are each caught on exactly the sheets its fault touches.
- qa/smoke_wk.cjs: the per-line audit of the written list is one function (`audit28`). After the run a written line is valid when it is forced, a gain to the horizon, or, on a week-first sheet, a gain in the coming gameweek above 0.01 on the roster the lines above leave, measured with src/mc_engine.js bestXI and squadValue and not with the builder. On a week-first sheet, before the run or after it, a line's own words say "costs later" exactly when it loses points to the horizon. Four asserts, each through the audit itself on a line planted after the written ones with planted figures: the week-only line stands week-first and is caught when read by the horizon alone; a line that lowers both, and one at the 0.01 mark, are caught; a loss without the words and a gain with them are each named; and where the block has its own week-only line, that line is caught when read by the horizon and when its words are struck. The pre-run mutation that restated its own guard (the read's first finding) is gone.
RULE: a check's rule follows the rule of record in every phase the rule covers: when a builder's rule changes (E-219), every suite that audits its output is restated in the same change, for both phases, not only the one the day is in. A mutation passes through the lines that raise the fault it names; an assert on typed figures beside those lines proves the predicate and not the check. And E-242's rule again: the example is the day's where there is one, planted otherwise, and the check says which.
TEST: qa/mc_optimisers.cjs 140/140 on the 18 Dec block (was 132/134), 151/151 on the settled block of 11 Dec (sign-now none, two next claims) and 144/144 on the pre-run block of 17 Dec, each with today's suite and tool laid over that commit's tree. qa/smoke_wk.cjs in Claude Duet (no browser): check 28 names no line fault on today's block, on the 17 Dec pre-run block (nine written lines, backups and costs-later lines among them) or on the 11 Dec settled block; its only red on the first two is the shortfall note read from an empty page, and on the third it passes. The reply tool on today's block ends "Claim at the next waiver run (first counts in GW17; Fri 25 Dec 13:00 SAST; place 3 to 4 of 8): none."
OPEN:
- The tie band. weekFirstSwaps takes any swap within 0.005 of the best week gain once that best is above 0.01, by the larger horizon gain. pipeline/weekly.cjs (its conflict test) and smoke_wk's line rule both ask for a week gain above 0.01. A block whose tie-picked line gains between 0.005 and 0.01 in the week and loses to the horizon would stop the chain at the weekly stage on a correct sheet. Found by the independent read on a toy engine; not today's state; both tests must move together, with their own read.
- qa/smoke_wk.cjs check 3 reads "the panel says so" as the player's name followed within 80 characters by the status letter, which any letter d satisfies. The panel does print "Forced: Calvert-Lewin (status d (75%))" on this block (rendered in Node).
- The words rule reads the words and not the gameweek number inside them.
- Next-run claims are held by identity only in check 28 (unchanged); their figures are the optimisers suite's.
REVIEW: an independent read of the first version (a subagent given the diff, the before-files and the rules, not the author's conclusion) found no fault in the app, the data or the day's sheet, and three things in the change: the smoke_wk mutations did not pass through the loop that names a fault and two could not fail (must fix: rewritten as above); the swap mutation ran on another comparison than the check's (now one); the reply tool's new line inherited two unguarded place branches (fixed and planted). It also rendered the three smoke_wk lines that need a browser and found each satisfied on this block. The rewrite made after that read is read again before the app is published; that read's result is in retests/RETEST_v110.md under 18 Dec.

### E-256 · v110 · open · the second read, of E-255's rewrite: nothing that must be fixed, five notes on the checks and the reply tool, and two sentences of E-255 made exact (18 Dec 2026)
WHAT: a second independent read of commit 66203db (the rewrite made after E-255's first read), by a reader given the diff, the before-files, the logs and the rules. It ran twelve mutated copies of qa/smoke_wk.cjs on three data states, 180 combinations of the reply tool's place fields, eight further copies of the tool against the committed next-run rule, and ten adversarial sheets against the swap check. Its verdict: no fault on today's block or on either older shape, nothing that must be fixed before the page built from this commit is relied on, and the notes below. It confirmed that each of the four smoke_wk asserts goes red, in all three states, when the push that names a line fault is deleted, when the line rule ignores the sheet's rule, when the words push is deleted and when the words test always passes; and that the words written by pipeline/weekly.cjs and the gain measured in smoke_wk agree in sign on every written line it tried (ten lines, six of them backups).
- pipeline/sheet_text.cjs: the place is called unknown only when placeKnown is exactly false. pipeline/weekly.cjs, pipeline/partm.cjs and the app read anything but true as not known; with the flag absent and the builder's fallback figures the tool would still print "place 1 to 8 of 8". Not reachable from today's builder, which always writes a boolean. A place whose upper end is below its lower prints "3 to 2 of 8". No planted case has the flag missing with figures present.
- qa/smoke_wk.cjs check 28, the fourth assert: on a sheet that is not week-first with a written line it reads a figure from an empty list and the suite would stop with a TypeError. Not reachable today: buildDraftSheet is week-first in both phases.
- qa/smoke_wk.cjs check 28, the planted line: it needs one rostered outfield player who is not forced out. On a season's first block (no starts yet) or a roster flagged throughout, three asserts would go red on a correct sheet with "no rostered player and free agent could be planted". E-242's class. Planting `forced` beside the figures removes it.
- qa/smoke_wk.cjs check 28, the measurement: the planted figures bypass wfGains and the settled replay, so a wrong measurement is under no mutation; with a measurement that always returned a gain the three planted asserts pass in every state and the fourth is not run. Nothing is demanded less than before the change: the mutation it replaced could not fail either.
- qa/mc_optimisers.cjs: a copy of the reply tool without the guard on a missing league size is caught on none of the nine planted sheets; and the helper that makes a mutant copy leaves its temporary file behind when the copy fails to load.
CAUGHT: by the second read, after the push and before the page was published.
CAUSE: the rewrite closed the first read's findings and was not itself tried on the states it does not meet today.
FIX: none in this entry; it changes no code. E-255 made exact, where its words went further than the code: "Two real copies of the tool as it was" are one copy of the tool as it was (the next run named with no claim and none of its details) and one copy of today's tool with the unknown-place branch switched off; and "as pipeline/weekly.cjs and the app say it" holds when placeKnown is false, not when it is missing.
RULE: a rewrite made to answer a read is read again before it is relied on, and what that read finds is logged with its state, even where nothing must change.
TEST: none new. The reader's scripts and logs are in the session's scratch folder (review2), not in the repository.
OPEN (one job with E-254's list and E-255's tie band, before the GW18 block):
- sheet_text: read anything but placeKnown true as not known; plant the flag missing with figures present; refuse an upper end below the lower.
- smoke_wk check 28: guard the fourth assert on a sheet that is not week-first; plant `forced` with the figures so the planted line needs no unforced player; put the measurement under a mutation (a planted pair whose real figures are known, through wfGains and the settled replay).
- mc_optimisers: a planted sheet with a place and no league size held to an exact line, a mutant without that guard, and the temporary file removed when a copy fails to load.
REVIEW: this entry is the second read's result, set down by the author of the code it read, with its findings as the reader gave them. It changes no code, so nothing in it waits on a further read.

### E-257 · v110 · closed · a free-agent move made after the Draft waiver run stopped three gate suites before they read a rule: the rewind took the run's claims back from rosters that had moved on (19 Dec 2026)
WHAT: on a block baked after 19 Dec 2026 07:53Z (09:53 SAST), qa/mc_optimisers.cjs and qa/mc_separation.cjs stopped with "the run's claim 328 for 36 by Saka Potatoes is not on the settled rosters", and qa/components.cjs's pre-settle phase threw the same and failed 93 checks after it. At 07:53Z a rival signed a free agent (Matheus N.) for the defender they had won in GW16's waiver run (Struijk). rewindRun rebuilds the pre-run block by taking this gameweek's processed claims back out of the rosters as baked, and the claimed player was no longer on them. The chain ran to the end (26 stages: 24 exit 0, the two background stages done); the page's figures were not touched, only the checks' rebuilt pre-run block (rewindRun is used only under qa/). The block was a scratch refresh (08:13Z) in a copy of this tree; nothing was committed or published from it, and as of the fetch at 09:19Z no block baked after 07:53Z had reached GitHub.
- The same rewind was wrong without a sound on blocks it did not stop. On the committed block (18 Dec 12:08Z, 66203db) it kept the manager's own 12:02Z signing in the rebuilt pre-run block: Garner on his roster in place of Cunha, so Garner, the target of one of his own failed GW16 claims, was missing from the pre-run pool (463 free agents, not 464). E-255's TEST figures on that block were read on that rebuild. On the scratch block of 19 Dec 04:25Z it left Penderentials FC's roster wrong, six ownership marks wrong and three managers' free counts off.
- With the rewind fixed, the week-first mutation in qa/mc_optimisers.cjs ("the first line's gain as the player-for-player difference ... is caught") went red on the corrected pre-run block: that line's gain and the player-for-player difference were both 2.99, so the planted figure was the true one, though the next four lines' two measures differed.
CAUGHT: by this session's checks on the scratch refresh (mc_optimisers in the data suites, then mc_separation and components by hand), before any commit; the silent cases by the independent reads below.
CAUSE: the rewind took a settled block to be "the run, then nothing". Free agency opens once the run has passed, so every free-agent move since changes the rosters it starts from. Only a move that drops a player the run brought in made it throw; one that signed a player the run dropped would have left him on two rosters without a sound; a move that touched neither (four on 18 Dec, the first of them, at 12:02Z, in the block committed at 12:08Z) left the rebuilt block holding the player it signed. The two copies of the rewind (qa/lib_prerun.cjs, qa/components.cjs) were the same steps, so both broke, and only the first was under planted cases. The mutation planted its other measure on the first line alone and took the two measures to differ there (E-242's class).
FIX:
- qa/lib_prerun.cjs, rewindRun: this gameweek's accepted free-agent moves (kind "f", ok, gw = gw.next) are taken back first, newest first by time with the log's own order breaking a tie, then the run's claims as before. Each move must find the player it signed on the mover's roster and his, and the player it dropped owned by nobody, or the rewind refuses ("taken back out of order") rather than write an ownership the rosters contradict. Every free-agent row of the gameweek, failed ones too, leaves tx and activity's free count, as bake counts them and as the run's failed claims leave tx and the claims count. A player the block does not carry gets its own message. A log that fills bake's 40-row window with nothing older than the gameweek is refused: its earliest rows, the run's first claims among them, may have been cut (pipeline/score_ledger.cjs waits on the same window). preRun returns the free-agent count beside the claims count; freeMoves, takenText and TX_WINDOW are exported.
- qa/components.cjs uses lib_prerun's rewind: its own copy is gone, so the fix is made once. Its pre-settle note, qa/mc_separation.cjs's line and qa/mc_optimisers.cjs's pre-run line print the free-agent moves taken back beside the claims, and the last two also require none of the gameweek's free-agent moves to remain. The doc comments say so; the lib_prerun comment says "a rival".
- qa/mc_optimisers.cjs, the week-first mutation: the player-for-player measure is planted on the first line where the two measures differ, off by a point only when they agree on every line, and the line says which (round one put the first line off by a point whenever its own two agreed; the read below found that demanded less than the block supports). Its horizon-sheet twin says which it used.
- qa/mc_optimisers.cjs, sixteen E-257 lines, every state planted on a copy of the block from players it holds (a manager, one of their players and three free agents that no move of the gameweek touches, and a second manager's untouched player), each rewound and compared with the block's own rewind on the draft and players fields, field for field: a claim, then a free-agent move that drops the claimed player; a chain of two; a move that touches no player the run moved; a failed row; a player a claim dropped whom another manager signs (the game locks him until the next run today; planted so the rewind does not lean on the lock); two managers' moves over one player; two moves with one time. Beside them: the rewind without its free-agent step (the move's kind changed, as it was before E-257) throws the claim step's own message, the chain taken back oldest first throws the free-agent step's, the untouched move left in place is caught, the signing left in place puts the player on two rosters, the two managers' moves with their times swapped are refused, a move the rosters do not show is refused (the free-agent step's message), a cut window is refused; and ownership agrees with the rosters on the pre-run block, with a player moved and his owner unchanged caught.
RULE: a rewind takes back every later move in the log, not only the kind it is about, newest first, checks each step against the ownership it should leave, and refuses a log it cannot see whole. It is checked on a planted later move of every kind the log holds, those that would throw and those that would not, beside the mutation that is the rewind as it was. One rewind, imported, never a copy. A mutation that plants "the other measure" plants it where the block can tell the two apart and says when it cannot.
TEST: qa/mc_optimisers.cjs 156/156 on the committed block of 18 Dec 12:08Z (was 140/140; the sixteen E-257 lines are new) and 159/159 on the scratch block of 19 Dec 08:13Z (was stopped by the throw). qa/mc_separation.cjs 48/48 on the committed block and 48/48 on the 08:13Z block (was stopped by the throw). qa/components.cjs 795/795 on the committed block and 793/795 on the 08:13Z block (was 93 checks red after the pre-settle throw); the two reds on the 08:13Z block are D6 and E-221, OPEN above, and neither touches the rewind. Each suite ran with the final files over a worktree of 33d83d9; the 08:13Z block is the scratch refresh, never committed. The six mutants of the final rewind are in REVIEW. The full local gate, run on the committed block with the first version of these files (rounds two to four changed the rewind's handling of failed rows, ties and a cut window, its check of each step, components' copy, now imported, the planted lines and the week-first mutation; the three suites that use the rewind were re-run on both blocks with the final files, above): 38 of 42 steps green; red are verify.sh (the two live prices and Ødegaard's ownership in OPEN, and a dist-bundle line that reads the scratch worktree's symlinked node_modules, not this tree) and webkit.js, ios.cjs and browser.py, which cannot run in this container (no WebKit build, no Playwright for Python; E-170) and run on GitHub's runner. qa/privacy.cjs 25/25 (its by-value scan needs raw feeds, which this tree does not hold; the key scan ran) and qa/no_frozen.cjs 6/6 on the final tree with this entry.
OPEN:
- pipeline/bake.js keeps the league's last 40 transactions. A gameweek with 40 or more rows now stops the rewind with "may be cut" (planted above), which stops the three suites and the gate on that block: the cure is bake keeping every row of the gameweek in play beside the last 40, a data change for the next refresh, not made here. GW16 holds 25 of the 40 (10 claims won, 10 failed, 5 free-agent moves); the season's busiest gameweek held 35. The log holds waiver claims and free-agent moves only; the league allows trades (league.trades "y"), and a trade after the run would move rosters the rewind cannot take back.
- The planted lines compare the rewind of a planted block with the same rewind of this block, so a fault that hits the real and the planted moves alike shows only in the ownership line or a throw (the read's mutant that dropped the gameweek filter was caught only by the ownership line). A pre-run bake of the same gameweek, where one is at hand, is the absolute check; the reads compared three post-run blocks with 17 Dec 00:43Z's (170b954) and found them equal.
- The horizon-sheet twin of the week-first mutation still plants on the first line only; it now says when it falls back.
- The first plant marks the player the run dropped "a" where bake writes "l"; the rewind restores him to "o" either way.
- qa/run.sh's note that mc_optimisers is "37 checks, about 1.9 s" was stale before this change.
- The scratch block of 19 Dec 08:13Z left two lines red in qa/components.cjs, neither this change's. D6 read a UTC time on screen from the scratch's own desk source line ("19 Dec 2026 08:11Z": a year between date and time is not moved to SAST; the house form "19 Dec 08:11Z" is). E-221 read the GW16 eleven printed after the second view's tie-break 0.01 below the best legal eleven (Calvert-Lewin 4.16, Rogers 4.15, inside the tie band; the tie-break started Rogers). E-221 allows no legal eleven to beat the printed one; the tie-break may print one up to its band below. Which gives way is the manager's call; nothing is changed here.
- verify.sh's live checks are red on the committed block of 18 Dec 12:08Z against the live feed of 19 Dec 09:25Z: two prices moved (Evanilson 6.7 to 6.8, Vušković 5.5 to 5.6) and Ødegaard's ownership by 1.70 points against the 1.50 gate. The untouched base commit is red the same way; the next pull replaces the block. GitHub's check on this commit will show it.
REVIEW: two independent reads of the first version, each a reader and an adversarial verifier given the diff, the files before it, the blocks and the rules, not the author's conclusion. The correctness read rebuilt the 08:13Z pre-run state from the raw league log without lib_prerun and found it equal to the rewind (all eight rosters, the ownership of the 26 players the gameweek touched, activity); the three post-run blocks (19 Dec 08:13Z and 04:25Z, 18 Dec 12:08Z) each rewound to the real pre-run block of 17 Dec 00:43Z (170b954) exactly, where the old code threw on the first and was wrong without a sound on the second. It raised the 40-row window (should fix), failed free-agent rows left in tx and the free count, an undo order resting on time strings with no check per step, and a misleading message for a player the block does not carry; each is now handled and planted, the window by refusing rather than by a guess. The test-bite read ran seven mutants of the rewind on both blocks: six were caught, and the seventh, a free-agent step that skips a move it cannot find, survived every line, because the oldest-first line took the claim step's throw as its own; components.cjs's own copy had no planted case; and the week-first mutation's fallback asked less than the block supports. Each is now changed as FIX says. The house-rules read found no fault in the fix and checked the entry's facts against the data; it found the 18 Dec moves miscounted (corrected before its verifier read it), the throw's cause put too broadly, the committed block's silent rebuild unnamed, the chain's stages miscounted, printed lines still counting claims only, and the silent cases unplanted; each is done. Every finding was confirmed by its verifier, save the miscount (already corrected) and one note on a mixed scratch copy, left unclear. Six mutants of the final rewind, run by the author against qa/mc_optimisers.cjs on the committed block, the run cut once the E-257 lines had printed: all six caught: the free-agent step skipping a move it cannot find (two lines red, the first version's survivor), a tie taken back oldest first (one), a failed free-agent row left in tx and the free count (one), the check of each step's ownership removed (one), the window's refusal removed (one), and the rewind without its free-agent step, as it was before E-257 (nine). A third read, of this rewrite, with its own verifier, landed as the entry was written: no must-fix, and the rewind again equal to the real pre-run block on all three post-run blocks. Its should-fix (the mutation line for a move left in place holds on the leftover log row alone, not on the rosters its label names) and its notes (free-agent times ordered as text, so mixed precision within one second would misorder them; the gameweek compared two ways, so a text or missing gameweek passes; the window's remedy belongs in bake; components names the wrong cause when the rewind refuses; the plants are not trimmed to bake's window; the checks that nothing of the gameweek is left after the rewind hold by construction) were confirmed by its verifier and are recorded and acted on in an entry of their own.

### E-258 · v110 · closed · the third read of E-257's rewrite: a mutation line that held on a log row alone, two inputs the rewind would have misread without a sound, and three notes (19 Dec 2026)
WHAT: a third independent read of E-257's final rewind, a reader and an adversarial verifier given the diff, the files before it, the blocks and the rules, not the author's conclusion, found no must-fix: the rewind equalled the real pre-run block of 17 Dec 00:43Z (170b954) on all three post-run blocks, and no sequence planted the way bake writes it (a drop and re-sign, a player passed back and forth, a re-signing of a player the run dropped, equal times, failed rows) was refused. Its verifier confirmed all six of its findings and added two:
- (should-fix) qa/mc_optimisers.cjs's mutation line "the same move left in place ... the rewound block still holds it" held on the leftover row alone: a row of a kind the rewind does not know stays in tx whatever the rewind does to the rosters, so the line could fail only on a throw, and never read the rosters its label names.
- The free-agent moves were ordered by comparing their times as text: within one second "…:02Z" sorts after "…:02.500000Z", so a time written without a fraction and a dependent move later in the same second would be taken back in the wrong order and refused. All 287 rows of the league's feed carry six fractional digits, so it has not happened.
- The gameweek was compared two ways: the window guard read Number(t.gw), every other filter t.gw === g. A row whose gameweek was text was passed by every filter and the rewind took back nothing without a sound (the callers' "nothing left" tests then passed too); a null gameweek counted as older than the gameweek and turned the window's refusal off. bake writes the feed's numbers, so it has not happened.
- The window's cure belongs in bake (E-257 OPEN).
- components.cjs named the wrong cause when the rewind refused: "MCEngine.create(MC) could not run".
- The plants append to the block's 40 rows (41 to 43), their claim times fall after the block's own free-agent moves, and plant() marked the player the run dropped "a" where bake writes "l". None changes a verdict: the read's bake-faithful plants, trimmed to 40 rows with lodging-style times, gave the same results on both blocks.
- (verifier) The tests that nothing of the gameweek is left after the rewind (qa/mc_optimisers.cjs's pre-run line, qa/mc_separation.cjs's two-kinds line) hold by construction on a rebuilt block, which rewindRun clears: E-242's class, with no line beside them that could fail.
CAUGHT: by the third read, started before E-257's commit and landed as its entry was written (E-257 REVIEW).
CAUSE: E-257's planted lines were written to the rewind's own steps. One mutation line's label promised a state its predicate never read, the time order rested on the feed's uniform precision, and the gameweek's type was trusted at every filter without a check at the boundary.
FIX:
- qa/lib_prerun.cjs: free-agent moves are ordered by their times read as times (Date.parse, which keeps whole milliseconds; a time that does not read sorts oldest), the log's own order breaking a tie, as before. The log is read through one check, gwRows, shared by processedClaims, freeMoves and the rewind: a block with any row whose gameweek is not a whole number is refused by each with its own message, before the window guard, which now compares the number itself.
- qa/mc_optimisers.cjs: the move-left-in-place line now reads the rosters (the planted player still on the manager's roster, the player it dropped off it). Three lines are new: a chain of two free-agent moves in one second, the first time written without a fraction and the later with one, rewinds to this block's own rewind; a row whose gameweek is text, and one whose gameweek is null, are each refused with the new message, by the rewind and by both counts; and the pre-run line is paired with a line that plants one free-agent move, then one processed claim, into the pre-run block's log and requires the same test to refuse each. plant() marks the dropped player "l"; a planted move may carry its own time string.
- qa/mc_separation.cjs: its two-kinds line gets the same pairing.
- qa/components.cjs: the rewind's own throw is recorded on its own, and the scope line names the rewind only when the rewind threw ("the pre-settle rewind threw …"); any other throw in the same setup is named as the pre-settle build on a settled block, or as before on a pre-run one.
RULE: a mutation line asserts the very state its label names, never a by-product that holds whatever the code does. Times are compared as times. A field the code filters with === has its type checked once, at the boundary, and a block with the wrong type is refused, never passed by. A test that holds by construction stands beside the state it must refuse.
TEST: qa/mc_optimisers.cjs 159/159 on the committed block of 18 Dec 12:08Z (156 before; the three E-258 lines are new) and 162/162 on the scratch block of 19 Dec 08:13Z (159 before). qa/mc_separation.cjs 49/49 and 49/49 (48 before; the pairing line is new). qa/components.cjs 795/795 and 793/795 (counts unchanged; the 08:13Z block's two reds are E-257's OPEN). Each ran with the final files over the same worktrees of 33d83d9 as E-257's. Four broken versions of the new rewind, each run against qa/mc_optimisers.cjs on the committed block and cut once the E-257 and E-258 lines had printed: all four caught: the time order compared as text (the mixed-second line); the gameweek check removed (the text-or-null line); moves of an unknown kind undone on the rosters with their rows left in the log (three lines, the move-left-in-place line among them); and the claims count read past the check (the text-or-null line, once each count was held to its own refusal). qa/privacy.cjs 25/25 (its by-value scan needs raw feeds, which this tree does not hold; the key scan ran) and qa/no_frozen.cjs 6/6 on the final tree with this entry. The full gate was not re-run: E-257's local run (38 of 42 green; red only verify.sh's live drift and the three browser suites this container cannot run) stands for the steps this change does not touch.
OPEN:
- bake's 40-row window (E-257 OPEN) is still the cure for a gameweek of 40 or more rows: the app's sources (src/ui.jsx, src/mc_ui.jsx, src/mc_analysis.js, src/mc_engine.js), pipeline/draft_assault.cjs and pipeline/score_ledger.cjs all read the baked log, so the change needs a refresh, a build and the full gate. That is the publishing chat's run, and it was not started minutes before the GW16 deadline.
- The plants still append to the block's own rows with claim times after its free-agent moves (the read's trimmed plants gave the same verdicts).
- GitHub's run on 56e812d (E-257) stopped at verify.sh, red on the committed block's live drift against the feed of 10:05Z (Evanilson 6.7 to 6.8, Vušković 5.5 to 5.6, Ødegaard's ownership 1.90 points against the 1.50 gate), so the steps after it did not run there. Only a fresh block clears it, and the refresh is the publishing chat's.
REVIEW: the third read (its six findings and the verifier's two, above), then a fourth read of this fix, a reader and an adversarial verifier given the diff, the blocks and the rules. It found the new rewind JSON-identical to E-257's on both blocks, every E-257 line's verdict kept, each new line passing on both blocks and failing against E-257's lib or a simulated wrong rewind, and the gameweek check unable to fire on either block or on any of the feed's 288 rows. It raised one must-fix (the first components change credited every throw in the shared setup to the rewind, including the pre-run branch where none runs) and one should-fix (the gameweek check sat in the rewind alone, so the two counts still passed a text gameweek on a shipped pre-run block); its verifier confirmed both, and both were done before this commit, with the suites and the broken versions re-run. Its notes change no verdict: Date.parse keeps whole milliseconds, so moves inside one millisecond fall to the log's order (all 104 such pairs in the feed are batched claims, in feed order); an unparseable time now sorts oldest where as text it sorted newest; a time without a zone would read as local time; the move-left-in-place line's detail would be empty if only its first part failed, which the leftover row makes impossible. The reads' scripts are in the session's scratch folder (reread_final, e258read), not in the repository. The second batch of changes was not read again independently. One of the author's own broken versions, the claims count reading the log past the check, first survived: the line called both counts inside one try, so the free count's refusal covered the claims count's silence; each count is now held to its own refusal, and that broken version is caught.

### E-260 · v110 · closed · the first three-week block (GW17 to GW19, a plan that holds up to the wildcard week) turned two mutation lines of qa/plan_legality.cjs red on a legal plan, and the chain stopped at its legality stage (21 Dec 2026)
WHAT: a trial run of the chain on the live pull of 21 Dec 20:35Z (GW16 still in play; the block was never committed or published) built the plan of record for GW17 to GW19: no transfer in GW17 or GW18, Wildcard 1 in GW19. qa/plan_legality.cjs read 64 of 66 and the chain stopped at LEGAL, before the season, weekly and build stages. Every rule check on the plan itself was green. The two red lines were mutations that could not bite on this shape: "buying back a player sold inside the window goes red on 'no rebuy'" printed "could not build the mutation", and "an earlier 'latest' week that is no longer the never plan's goes red" printed "bank of week 3 moved by 0.3" and stayed green under its own mutation. (E-259 is the number the Claude Code session gave its unfinished matches feature, saved on claude/fpl-mission-control-master-aw29xl-wip-21dec; it is not in this branch.)
CAUGHT: by the chain's own LEGAL stage on the trial run, before any block was committed.
CAUSE: both lines assumed a shape every block before this one had. The rebuy mutation needed a week with a sale followed by a chip-free week (E-195 made it "the first selling week"); a plan that holds until a chip week has none, and the fallback index 0 gave a week with nothing sold. The 'latest' mutation edited week index 2 whatever the window: on four weeks or more that is an earlier week, on three it is the last week, which the rule does not hold to the never plan. E-242's class: a check that goes red, or cannot go red, because the block lacks the state it was written on.
FIX: qa/plan_legality.cjs only. (1) The rebuy mutation keeps its natural path where a sale is followed by a chip-free week. Where none is, the sale is planted and the label says so and names the players: in the first week that has a week after it, neither a free hit, a player held going into that week (the current fifteen, then each earlier week's squad as the replay carries it), kept by the week after and without the armband in either, is sold for a player of his position whom no week of the plan holds; the week after, which still holds him, lists him as bought back. The line asserts that the true plan passes 'no rebuy' in that week, that the planted plan goes red there, and that the red names the sold player. Where nothing can be planted it is a named skip. (2) The 'latest' mutation edits the last week before the wildcard week (index min(2, weeks − 2)), asserts first that the true plan passes the rule, names the week it edited, and is a named skip on a one-week window.
RULE: a mutation that needs a state takes it from the block where the block has it and plants it where it has not, says which in its label, and never reads a fixed week index without holding it against the window's length.
TEST: on the trial block 66/66 (was 64/66); on the committed block of 18 Dec 12:08Z, in a worktree of HEAD with the changed file, 67/67 with the natural rebuy path, as before. Two copies of the final file with the rule broken, each run on the trial block: 'no rebuy' always true, the planted line red (65/66); the bank comparison taken out of the never-plan rule, the 'latest' line red (65/66). Fourteen planted plan files from the independent read (two-week windows, a buy before the wildcard week, a free hit first and in the middle, a bench-boost week after a sale, armbands on the first candidates, the wildcard played now): the rebuy line passes planted on twelve, passes natural on one, and is a named skip on the one with a free hit in the middle week; the 'latest' line passes on every window of two weeks or more.
REVIEW: one independent read of the first version, by a reader given the diff, both blocks and the rules, not the author's conclusion: eighteen copies of the rule code broken in different ways on both blocks, sixteen planted plans. Verdict "fix first", one must-fix: the player chosen to be sold could be one the first of the two weeks itself buys, so taking him out was no sale and the line went red on a legal plan (shown on a planted two-week plan). Fixed twice over: the first fix (not in that week's list of buys) still failed on the reader's two-week copy of the committed block, where the buy is not listed in the plan's first week, so the sold player is now taken from the squad held going into the week. Its should-fix on the label ("sells nobody before a week that could buy him back" said more than the branch tests) is done: the label says no sale is followed by a chip-free week. Its other findings are OPEN below. The final version was re-run by the author on all of the reader's plans; it was not read again independently.
OPEN (before the GW19 block, with E-254's list, E-255's tie band and E-256's notes):
- a one-week window (the GW19 block): the mutation block reads the plan's second week at qa/plan_legality.cjs's hits mutation (weeks[1], w1) and throws before the suite line; the "moved to the first week" line cannot bite when the first week is the last; the second-wildcard line compares a copied week with the original and reports "could not build"; the golden branch reads weeks[1]. Each needs a guard or a plant.
- broken copies of the rule that both the natural and the planted rebuy line let through (pre-existing): only the first week's sales remembered; any chip week exempt; only the previous week's sales remembered; only the original fifteen's rebuys flagged. The line tries one adjacent pair of weeks.
- the never-plan rule is named "squad, chip, bank, points" and its mutation moves the bank alone: broken copies without the squad or the points comparison, or with the first week unheld, pass.
- a free hit in the middle week: the rebuy line skips, though a sale before the free hit bought back after it could be planted.
CORRECTION to E-260's TEST line (21 Dec 2026, the same evening; the ledger is append-only, so the line above stands as written): thirteen of the reader's planted plans were re-run on the final file, not fourteen. The rebuy line passes planted on eleven, passes on its natural path on one and is a named skip on one; the 'latest' line passes on all thirteen.

### E-261 · v110 · closed · a planned week could field an eleven a few hundredths of a point below the best its own fifteen could (22 Dec 2026)
WHAT: on a trial run of the chain on the live pull of 22 Dec (GW16 still open; the block was never committed), one planned week carried an eleven worth 53.71 where the best legal eleven of the same fifteen was 53.75, and qa/components.cjs's E-221 line went red.
CAUSE: the optimiser stops once the whole plan is proven within 0.1% (solve.PROOF_GAP). Inside that tolerance one week's eleven can be slightly short, although choosing eleven from fifteen is a small exact problem.
CAUGHT: by qa/components.cjs on the trial block, before any block was committed.
FIX: pipeline/polish.py, a new chain stage, solves each planned week's eleven and armband exactly, by formation, from the solve's own fifteen. Squads, transfers and chips are untouched. A week changes only when its points rise; the total and the objective move by exactly that much and the gap is restated against the same dual bound. It runs twice (POLISH_1 before the late wildcard, which is built on the never plan; POLISH after it), and pipeline/fixed_week.cjs runs it at the same two points on its own solve. solve.classic is not touched.
RULE: every planned week of the plan of record and the wildcard cases fields the best eleven its own fifteen can. A bench boost week scores all fifteen and a week the manager fixed is his; neither is changed.
TEST: qa/plan_legality.cjs, five E-261 lines, read by trying every formation on the engine's own points and never through the pipeline's code: 70/70 on a simulated closed-GW16 block, 71/71 on the committed block, 72/72 on the simulated block with GW17 fixed by hand. Twelve weeks spoiled on purpose were restored exactly (elevens, totals, objectives, gaps).
REVIEW: one independent read, given the code and not the author's conclusion. It damaged 1,200 plans; 4,666 weeks were repaired with no mismatch against its own recomputation. Must-fix, all done: the check's first version called an engine name that did not exist there and crashed the suite; the fixed-week route was not polished; a stitched plan's objective was discounted from the wrong week; the late wildcard was built on an unpolished never plan. Running the fixed-week route then showed that plan.cjs does not carry the fixed-week mark onto timing.never, and the check now reads it from the plan. The changes after the read were not read a second time.
OPEN: solver_out's free-hit gains, free_hit.py's own re-solves and a kept long solve are not polished. All are idle while the free hit is spent; they matter again with the second set of chips.

### E-262 · v110 · closed · a rehearsal of the closed-GW16 build turned gate suites red on a legal block: checks that assumed the day's state, and three faults in the code (22 Dec 2026)
WHAT: the chain and the gate suites were run on a copy in which the live feeds were edited to read GW16 as finished (never committed). Red: buttons 9/10, unit_engine 284/286, calibration 119/120, forecast 21/23, components 782/787, solver_smoke 6/7. One of forecast's two came from how the copy was made and went with a better one.
CAUSE, in the code:
- src/engine.js wcSolve: the greedy fill that seeds the wildcard search could stop below fifteen at any budget when the last places' only players came from clubs at the incoming cap. It failed on his squads of GW1 to GW4 and GW15 and named the budget as the reason.
- src/engine.js wildcardTiming: with no weekly deficit the note always said the two squads were the same fifteen, although they can differ. The app does not draw this note.
- pipeline/calibration.cjs isMonotone: two steps at one forecast, apart by 5e-16, read as a fall.
CAUSE, in the checks (E-237's class): the locked fifteen always dearer than the pure one; a deficit always present; the floor's level always below the central one; a transfer week somewhere in the plan; a Draft match left against a team expected to lead; a fallback with moves; the season table drawing a path it leaves out as a duplicate; and qa/solver_smoke.sh looking every half second at a solve that now ends sooner.
CAUGHT: by running the gate on a simulated closed gameweek before the real one closed.
FIX: wcSolve takes one pick back, each in turn, and keeps the best full fifteen; a fill that reaches fifteen by itself is unchanged. The note says which state it is in. isMonotone allows 1e-12 on the forecast, as it did on the outcome. Each check now works its state out from the data, holds the rule in both states, and plants the state where the block lacks it.
RULE: before a gameweek of a new shape, the gate is rehearsed on a simulated close. A check states the rule that holds in every week, not the figure that held on its first block.
TEST: on the simulated block buttons 10/10, unit_engine 286/286, calibration 121/121, forecast 23/23, components 797/797, solver_smoke 7/7. On the committed block components 798/798, unit_engine 286/286, calibration 121/121, forecast 23/23. Mutations kept or added: the cost gap with its sign turned, the wrong note, a step a hundredth back, the floor planted below the central level.
REVIEW: the same read. Against the old engine on 300 random cases: 156 answers identical, none different, 3 newly found and legal, 141 found by neither. Must-fix done: the locked against pure line went red when nobody is convergent. Notes done: the planted transfer covers a week that opens on a chip; the planted Draft match is checked to have reached the other state.
OPEN: wcSolve takes back one pick only, so a deeper dead end still fails, with its reason. On the simulated block the forecast's floor (1,221) stands above its central case (1,137): the word "floor" may mislead there.

### E-263 · v110 · closed · the page could not carry a Draft claims list decided by hand, and the start chances behind the builder's list weighed players on different footings (22 Dec 2026)
WHAT: on the first block of the closed GW16 the builder's claims list was not the one the evidence supported.
- Start chances: most players carried the engine's start rate, which is close to a flat season average and reads weeks lost to an injury or a ban as benchings (Hinshelwood 32%, though he had started three of the last four; Murillo 86% for one suspended match). A few carried a figure typed from the day's news. A typed player was therefore ranked against an untyped one on another footing. One typed figure was simply too high: Murillo at 93%, the author's own, where the two line-up pages say 50% and 86%.
- The list: with the chances read alike, the builder still drops Hinshelwood and Mbeumo. It expects 44.26 GW17 points from its list and 44.09 from the one the manager was given. It counts none of three things that decide this week: a doubt clears before Saturday's deadline, an automatic substitute covers a starter who does not play, and a free agent can be signed between Friday's run and the deadline.
- The manager's page would have printed the builder's list, not the one he was told to lodge.
CAUSE: pipeline/intel.js took start chances one player at a time, each from its own source. buildDraftSheet had one author, the builder, so a decision taken outside it could be told only in a message.
CAUGHT: by working each claim by hand before the list was sent, against two predicted line-up pages and this season's own results, then by an independent check of the decision (three readers, one of them given the figures and not the conclusion).
FIX:
- pipeline/intel.js `start`: one dated table (55 players, both pages' figures and the season rate beside each), one rule for every row. GW17 is the mean of the two pages; GW18 to GW20 sit halfway between that and the season rate. What this season's results could test is the same halfway with a recent-form rate in the pages' place; no past copy of the pages is on file. Two rows carry the player's own rate, without weeks the model reads as benchings: Murillo (97% without the match he was banned for) and Hinshelwood (44% without the five he was injured). Two players stand off the rule on their own dated news: Mbeumo (42% for GW17) and Madueke (80%, then 50%). Valdimarsson, who stands in for a banned keeper, is there for GW17 alone.
- pipeline/intel.js `claims[gameweek]` = {at, list, why}: a list decided by hand, in lodging order. `recordedClaims` (src/mc_analysis.js) refuses by name any line that could not be lodged, and a list with no date or reason. `buildDraftSheet` lodges it as written, values it exactly as it values its own (first choices, backups, land odds, stress test), and keeps its own list and figures in `record.own`. It is read only for the coming gameweek and only before that gameweek's run. A claimed player the feed flags after the list is written stops every rebuild by name, on purpose: the list is read again first. With no list on file the output is the old builder's, byte for byte.
- The Draft tab, Part M, data/weekly.js and pipeline/sheet_text.cjs each say that the list was decided by hand, when, and why; the Draft tab also gives what the app's own list expects, and says what the app does not count.
- Four checks met a state they had not seen (E-242's class), each restated without losing a rule. (1) qa/bake.cjs A6 read the GW15 Free Hit signings as still held once GW16, the first gameweek after the Free Hit, had finished: nine rows red on a correct log. A Free Hit signing is now compared on that week's one-week squad alone, a comparison nothing made before, and a player sold in a Free Hit week stays held past it. The page was right (E-245). (2) qa/mc_separation.cjs flags the sheet's first claim to prove the sheet moves; on a list decided by hand that is refused by name, and the suite crashed. It now flags the builder's own list, and holds the refusal in a line of its own. (3) The testid coverage in qa/components.cjs wanted a "costs later" mark, which no GW17 line earns; it is planted. (4) The Lab tab prints a source to 400 characters and one new source note was longer: it is split, and qa/bake.cjs now holds the length before the solve.
RULE: players weighed against each other have their start chances read from the same sources on the same day. The list the manager is told to lodge is the list the page prints: when it is not the builder's, it is recorded with its date and reason, valued like the builder's and shown beside it, never typed into the output. A rehearsal of a gameweek's close runs every suite the gate runs: E-262's had left qa/bake.cjs out on the simulated block, which is where (1) would have shown.
TEST: qa/mc_optimisers.cjs, on a list planted on the frozen block of 11 Dec: the sheet is that list, line for line, with every figure recomputed; the builder's own list and range are kept beside it; ten lists that cannot be lodged are each refused by name; another gameweek's list, or one read after the run, changes nothing; three broken builders are caught. A second planted list gives points up in the week and is put through every rule a shipped sheet is held to. On any claims sheet the expected week, its range, the stress test and the figures for the first choices alone are now worked out again in the check, not read off the sheet. qa/components.cjs: how the list was built, which lists are compared and what the Lab says chose it, on each kind of sheet, each read under the other's rule as its mutation; Part M says whose backup each claim is; a "costs later" line is planted. qa/bake.cjs: A6 above, with a planted Free Hit; A7 holds the list's date, reason and names, the length of a source, and the block to pipeline/intel.js as it stands. qa/mc_separation.cjs: the refusal of a flagged first claim. qa/smoke_wk.cjs: a planted line that lowers the week stands on a list decided by hand and is caught on the builder's own. Counts on the final block are in retests/RETEST_v110.md, 22 Dec.
REVIEW: two independent readers on 22 Dec, each given the change and not the author's view of it. The first read the data and the words: all 54 rows of the table against both pages, and every start chance from GW17 to GW20 worked out again. Its three must-fixes: under the lists compared the page said "The list lodged is the one with the most expected GW17 points", false for a list decided by hand (the app's own list now has a row beside it and the sentence says who decided); the first desk note said the pages set every start chance that differs by 12 points, true only of the players in the table; and the order asked of a claims list (E-231, and E-225's "the most expected points") would have gone red on a legal list that gives points up. Its other notes are done as well, among them "tonight" for a run three days away, "taken first" where a rival takes the player (the label now reads "worst case: goes to a rival"), Hinshelwood's season rate and a stand-in keeper carried past the ban he covers. The second read the code: Friday's block after the run, later gameweeks with GW17's list still on file, each refusal, and twelve deliberate breaks of the builder. It found that the weekly step and qa/smoke_wk.cjs would call a hand-decided line that costs points a conflict; that an edit to pipeline/intel.js after the bake stayed out of the page with every suite green; and that the stress test, the range and the first choices' own figures could be another list's unseen, on this week's sheet and on the planted one. All three are fixed. The author then broke the builder five ways on a private copy: the new checks caught three at once; two more took a stress test run again in the check and a planted list with a third line. Nothing in either read moved a claim, the captain, the eleven or the wildcard call.
OPEN (before the GW18 block, each with an independent read):
- the engine's start rate is close to a flat season average and reads weeks lost to an injury or a ban as benchings. On this season's results a rate that forgets quickly forecast the next gameweek better (log loss 0.4395 against 0.4694), and halfway between the two did better two to four weeks ahead. The dated table covers GW17 to GW20 only; the cure belongs in the engine, through Part J's gate.
- a hand-set start chance leaves the substitute minutes the engine gives a player who does not start, so "ruled out" cannot be written that way: a first scenario of the author's valued an absent Mbeumo at 1.34 points. A player who is out takes the feed's flag or a flag of his own.
- the builder still counts no doubt that clears before the deadline, no automatic substitution and no signing after the run. The list decided by hand works round it; the count belongs in weekFirstClaims.
- MC_LIST_STEP (0.005 points) is finer than the model can tell apart: lists a few hundredths of a point apart are level, and the order between them is not evidence.

### E-264 · v110 · closed · the checks around a list decided by hand knew this week's list only: a sound block or list could have gone red, one of them on Friday (22 Dec 2026)
WHAT: the independent reads of E-263 and a rehearsal of Friday's update ran the suites on states the block of 22 December is not in, but which a later one will be or may be. On sound data:
- (1) qa/components.cjs went red, 33 of 34, on the block as it will stand after the waiver run of 25 December with the list still on file. One section puts a settled block back to before its run by the flag alone; the players on the list have moved by then, and the builder refuses the list by name.
- (2) qa/mc_optimisers.cjs, on the builder's own list for GW17: the rule that orders a week-first list (E-231) calls "every first choice lands" the most the list can give, and the top of the simulated range was 44.4330 against 44.4293. A list lodged from the builder in a later week could have gone red a few hours before its claims closed.
- (3) A list of one line crashed that suite. A list equal to the builder's own turned it red, and so did one whose last line is cover from the bench.
- (4) data/weekly.js would have said "costs later: kept for GW17 points first" of a line that lowers GW17 as well.
- (5) No check held the line of the plain-text sheet that says who decided the list; a copy that said the app had chosen it passed.
- (6) qa/components.cjs took the words of any state for a second view that was only too old, so a page giving the wrong reason passed; and on a block baked without the second view's stage its own mutation could not bite.
- (7) qa/mc_optimisers.cjs valued "the first choices alone" in the order they stand on the sheet. The builder values them in the order it picks them, and its search may lodge two of them the other way round; the runs then land others. With a few figures moved and eight free players newly flagged, as a day's news does, a sound list went red in two tries of four. The rule is older than E-263; it was asked of the builder's own list on this week's block only by the pass added here, and of any list the builder decides before that.
Nothing published was wrong: this week's list, its page and its moves are in none of these states.
CAUSE: the checks of E-263 were written from the one list and the one block in front of the author. For (2), a backup was taken to stand in for a first choice, never beside one; that holds only while it drops a player a first choice drops. Mainoo for Mbeumo was a backup, neither first choice drops Mbeumo, and it can land as well as both.
CAUGHT: (1) to (5) by the first independent read, before Friday, on a settled block the reader rebuilt with qa/lib_prerun.cjs and on lists of other shapes; (6) by the rehearsal; (7) by the last independent read, on the block after small random changes.
FIX:
- qa/components.cjs `unrun`: a settled block put back to before its run leaves that gameweek's list behind, in both places that did it by the flag.
- qa/mc_optimisers.cjs works the week's ceiling out for itself: the best week over every roster the lines could leave, read in lodging order, each claimed player still there or gone to a rival. The expected week, the top of its range, the stress test and every first choice landing are each held under it. Today's eleven is still the floor. It works out the first choices too, from the rule of 30 November (E-219) and not with the builder's own function, and values them alone in the order that rule picks them.
- The two mutations that needed two lines, or a last line worth something, now take any list that can be lodged.
- pipeline/weekly.cjs: such a line reads "costs Draft points to GW20; decided by hand". This week's data/weekly.js is unchanged, byte for byte.
- qa/components.cjs asks each state of the second view for its own words, and plants a reason the block is not in. A view in use may print no reason for leaving it out.
RULE: a change to what a week's block may hold is run, before it is committed, on the next state of that block (here, after its waiver run) and on the plainest legal cases (one line; the list the app gives by itself). A bound that a check holds a figure to is worked out by the check, not read from the output it is checking. A check rewritten to let sound data through is put through every fault the old one caught, before the old one goes; and it is run on the block after a day's news (figures moved, players flagged), not only on the block as it stands.
TEST: qa/components.cjs plants a block whose run has landed the list. qa/mc_optimisers.cjs builds the builder's own list while another is lodged, holds it to every rule of a week-first sheet, and compares it line for line with what the sheet says of it; each limit has its mutation, a hundredth over; a wrong first choice and a simulation in which no claim lands are caught; the plain-text sheet may print its rows and its known lines and nothing else, on a planted date and reason. qa/smoke_wk.cjs asks for the new words on such a line and refuses them on any other. On this block: components 811/811, mc_optimisers 237/237, smoke_wk 52/52. The claims rules were also run on 28 copies of the block, each after a random day's news (figures moved by up to 10%, up to 20 free players and two of the squad's own flagged, some flags lifted), half with the list by hand and half without: none went red (two of them needed more than the three minutes the sweep allowed a step, and were run again with room: see the last but one point under OPEN).
REVIEW: two more independent readers took the change apart on private copies before it was committed, one its first version and one its finished version. Both said "fix first", and every point is closed here or under OPEN. **The first of them:** one must-fix, four should-fix, three notes. The planted case took its line from the builder's own list and went red when that list is empty, which is the state after the sheet's sign-now line has been carried out; it takes a pair from the block now. The ceiling worked out by the check no longer saw a builder that picks the wrong first choice; the first choices are worked out as well. One of the two mutations made to take any list had been loosened: an engine whose simulation ignores the list passed it. It falls back now only when no line is worth anything, and a simulation in which no claim lands has a mutation of its own. A list by hand of nineteen lines crashed the walk, and a builder's list of one line turned a mutation red. The notes were on words. After the fixes the reader's broken copies are caught (two builders that rank first choices wrongly, one engine that ignores the list) and the odd lists pass: one line, 19 and 30 lines, worthless lines, a goalkeeper, a line that lowers the week, a new drop. **The last:** (7) above, the one must-fix, with a fix already tried; two should-fix (a false sentence printed on every plain-text sheet passed unless it held a listed word; a second view in use could print a reason for leaving it out) and one wrong fault text. It found the recomputed first choices the same as the builder's on 3,929 blocks, line for line, and no wrong reason of the second view that passes, in 182 tries (the old check let 70 through).
OPEN (before the GW18 block, with the next build of the page):
- the Draft tab calls the value to GW20 with every first choice in "the ceiling". It is true of the GW17 list lodged (all 64 of its outcomes were worked out on 22 December) and not of every week-first list, which may give points up later.
- the builder's refusal of a listed player who has been flagged since says the list "cannot be lodged". The game would take the claim; it is the list that has to be read again. The refusal stays, the words change.
- a line decided by hand that drops a player no earlier line drops is a first choice; the builder may label the same line a backup of nobody, and measures it on another roster. The two labels are to be said in src/mc_analysis.js, or made one.
- a week with nobody worth claiming (an empty list before the run) turns four checks of qa/mc_optimisers.cjs red, by an older rule: an empty sheet stands only after the run. No such week has come. The rule is judged when one does, not before.
- two states met by reading only, in the old checks and the new: a first choice that lowers the week by up to 0.005, which the rule allows when nothing raises it, against the floor of E-231; and a list whose only useful line can never land, behind a worthless line for the same drop, against the "one line short" mutation.
- **the builder's search is slow when one of the squad's starters is flagged, and that comes before Friday.** On this machine: 23 seconds as the block stands and 28 with Mbeumo out, but 67 with N.Jackson out, 84 with Anderson, 132 with Mukiele, 138 with Silva, and about six minutes with two of them. The suites run it some fifteen times, and GitHub's check, 33 minutes now, is stopped at 45. The simulation it calls (src/mc_engine.js claimsMC) is to be made faster with the same figures to the last digit, proved against the present one.
- the "Where the season stands" card prints the entry's live overall rank (2,823,562); the GW16 row of the season's history has 2,823,561. One of the two is to be named or both read from one place.

### E-265 · v110 · closed · with one of the squad's starters flagged, a single claims search took minutes, and an update on Friday could have run past the limit of GitHub's check (22 Dec 2026)
WHAT: the claims builder scores each list it tries on 2,000 runs of the waiver claims. On this machine one search took 23 seconds on the block as it stands, 84 with Anderson ruled out, 132 with Mukiele and 377 with both. The suites run it some fifteen times, and GitHub's check, 24 to 33 minutes on a good day, is stopped at 45. An injury to a starter on 25 December could have kept the page from being published after the waiver run. No figure was wrong.
CAUSE: src/mc_engine.js `claimsMC` called `waiverSim` for every run of every list. `waiverSim` builds its sets anew and writes a log entry for every claim it looks at; all the search reads from it is which of its own lines landed.
CAUGHT: by the 28 random days of news of E-264. Two of them needed more than the three minutes the sweep allowed a step. This closes the last but one point under OPEN there.
FIX: `claimsMC` works out which of its lines land by itself, on tables of numbers, by `waiverSim`'s rules, and values each different outcome once. A list of more than 30 lines, or an id that is not a whole number below 65,536, still goes through `waiverSim`. One search on this machine now: about 4 seconds as the block stands, 9 with Anderson out, 14 with Mukiele and 44 with both. The page carries the same file, so its bytes change; nothing it shows does.
RULE: a faster way through a calculation is held to the slow one, to the last digit, by a check that keeps both alive; the slow way stays in the program as the measure of the fast one.
TEST: qa/mc_simulation.cjs asks each planted list twice, as it is and made up to 31 lines with its own first line, which changes nothing in a waiver run and sends it through `waiverSim`: 39 lists of one to thirty lines in each of four cases, on 300 runs; again on a single run, for a list in a call of its own, and at the size of the search's own calls (2,000 runs, more numbers than sixteen bits hold); with the engine's own value of a roster; and the mean and percentiles of sixty lists of one line are counted again from their two outcomes. The rivals' claims are this block's in one case and planted in the others, so that the waiver order, the rounds, a player going once and a team dropping a player once matter whatever the week. Nineteen engines with one rule or one table of the fast way broken each differ from `waiverSim`; an engine whose `waiverSim` is broken changes the long lists and none of the short ones. Outside the suite: the whole of what the builder returns is the same, character for character, on 16 states of this block (as it stands, one or two of the squad's starters out, and random days of news); data/pre.json comes out of the new engine byte for byte as published; and in the page the new text stands where the old one stood, with nothing else changed. With Anderson and Mukiele both out, the page suite (811/811) takes five minutes here and the optimisers suite eight; two of the latter's 238 lines are red in that trial, because only the claims part of the stored results was rebuilt for it.
REVIEW: two independent readers on private copies, one on the engine and one on the test, and a checker behind each. **The engine:** "ship". No input the program can give differs: 175,340 planted lists in 60,187 leagues, 1,819 changed blocks with the engine's own rivals, and ten more states through the real builder. Two inputs it cannot give did (a rival team named like a property every object has, a list with a hole in it); both are closed, and the reader's own programs were run again on the final engine: 51,066 fresh lists, none different. **The test:** "ship", with four things to put right, all done before this commit. It never made a call as large as the search's own, so a table too narrow for the search passed it; no two planted teams named the same drop, so one table of drops for the whole league passed; planted rivals never landed after the third round; and four sentences of its comments said more than it held. Of the reader's 62 faulty engines 55 go red now. Of the other seven, five change no figure whatever the input, and two drop a guard against numbers the game does not use. The section is green on 37 of 42 other blocks (other leagues, squads, places and horizons, nobody free, nobody lodging); the other five cannot be baked: a squad of twelve or of none, and player numbers above 65,000. qa/run.sh's notes on the size and time of two suites were out of date and are corrected.
OPEN:
- GitHub's check on 6f25d50 ran twice, as every push here does. The pull request's run passed every step in 24 minutes. The push's run was stopped at 45 minutes: its machine took 26 minutes to install the test browsers, which took 73 seconds on the other. Nothing in this repository causes that. On a day with a deadline, read the time of each step before looking for a fault, and have the stopped job run again.

### E-266 · v110 · closed · the Thursday check of the Draft claims did not run: every scheduled check on the account had been switched off, and the promise to the owner rested on one (24 Dec 2026)
WHAT: on 22 December the owner was told that the claims list would be checked again before Friday's waiver run, and section 9 of fpl/HANDOVER.md set six timed checks to do it. The first, Thursday 24 December 09:00 SAST, never fired. When the owner asked for a fresh pull that evening, every scheduled task on the account, these six among them, was found switched off between 11:06:44Z and 11:07:08Z on 23 December (13:06 SAST), with no reason recorded, which is how a pause by the account's owner reads. Nothing in this session did it. No move was missed: the check ran from 20:05 SAST on the 24th, 17 hours before the run, and it changed the list.
CAUSE: a promised check rested on a wake alone, and no run looked at whether the wakes were still on.
CAUGHT: by the owner's own request for a fresh pull on 24 December at about 20:05 SAST; by nothing here.
FIX: the check was done at once, and the owner was told in the same evening's report that the five remaining wakes are off and asked whether to switch them on again. They were not switched on without his answer: section 9 of the handover says he may switch them off. The message that carries a claims list now also carries what he needs after the run if nothing fires: the order in which to start his midfielders, whichever claims land.
RULE: a wake is a convenience, never the only carrier of a promise. Every run reads the state of its own timed checks and writes it into section 9 of the handover with the time it was read; every list sent to the owner stands on its own until the deadline it is for.
TEST: none in the repository can see the account's scheduled tasks. Section 9 of the handover carries their state as read on 24 December at 21:20 SAST: all five off.
REVIEW: none: no code changed.
OPEN:
- Whether the five remaining checks are switched on again is the owner's answer, asked on 24 December.

### E-267 · v110 · closed · the two players of a claim took their start chances from different sources, and a four-point move on one page nearly sent a claimed player to the model's figure (24 Dec 2026)
WHAT: the dated table of start chances lists a player only where the two line-up pages and the model differ by 0.12 or more; everyone else keeps the model's season rate. The list sent to the owner on 24 December at 20:50 SAST had Ahoka for Anderson, with Ahoka read from the pages (92%) and Anderson from the model (92%, where the pages say 88%), and Mainoo as the backup for Anthony on a gap of 0.14. LikelyXI's next copy, of 17:47Z, two hours after the one the table was built on, moved Mainoo from 81% to 77%. His gap fell to 0.115, and by the rule as written his figure would have gone from 76% to the model's 62% and his claim from +0.18 points to a loss, on a four-point move of one page. No claim changed: on the corrected table the list is the same seven lines, 44.49 Draft expected points in GW17 against 43.45 as the squad stands (44.57 against 43.57 on the first table).
CAUSE: the 0.12 line keeps the pages' coarse scale out of the table (their top figure for an outfield player is 90 to 93%), but it also decided, by a hair, which source a claimed player was read from. E-263's rule, players weighed against each other read from the same sources, was not applied to the two players of each claim. And the table was typed from a copy of the page without the copy's own time being set against the time of the read.
CAUGHT: by the second reader of the news, who named the 17:47Z copy, and by rebuilding the table on it before the page was published. The message to the owner had gone, with the same list.
FIX: pipeline/intel.js: the table is rebuilt on the 17:47Z copy (only Manchester United v Nottingham Forest moved; 61 rows from 57), and every player named in the claims list, in or out, is listed whatever the gap: Anderson, Janelt and Mainoo join Elvedi. The owner was given the corrected figures the same evening.
RULE: both players of a claim take their start chance from the same two pages on the same day, whatever the gap to the model. Before a table is typed the pages are read again, and each copy's own time is written down.
TEST: none automated yet; the rule is in the table's header and under "Start chances read alike" in fpl/CLAUDE.md.
REVIEW: the fifteen news items behind the hand figures were read a second time by two independent readers (nine and six items): fourteen confirmed and one in part (Konsa's place is close to an even call, and the penalty one outlet seemed to give to him was Gabriel's; the record never said otherwise). The table's rule and its rows were not read by a second reader.
OPEN:
- qa/bake.cjs A7: refuse a claims list of which a player, in or out and not flagged, has no typed start chance for that gameweek. Before the GW18 block, with an independent read.
- The 0.12 line still decides the source for every player outside a claim. A rule without a cliff, a weight that grows with the gap, cannot be tested: no past copy of the pages is on file. Before the GW18 block, decide it or say plainly that it stays.

### E-268 · v110 · closed · four details of the dated record were wrong or stronger than their source: a time the page could not convert, quotations filed under the wrong outlet, "Saka misses", and a figure only one reader saw (24 Dec 2026)
WHAT: in pipeline/intel.js as first written on 24 December. (1) The feeds' source line read "pulled 24 Dec from 18:08Z", a form the page's change of UTC times to SAST does not know, so the time would have stood on screen in UTC; it was also the first pull's time, not the block's. (2) Maresca's words on Haaland were filed under mancity.com and Arteta's "we're not going to rush him back" under arsenal.com; they were read on the Shields Gazette (24 Dec) and on BBC Sport (23 Dec), and the club pages carry other sentences of the same answers. A note gave Le Bris's words on Isidor to the Sunderland Echo (23 Dec); they were read in the Liverpool Echo (24 Dec). (3) The record and the message to the owner said "Saka misses Crystal Palace" on Arteta's word. Arteta said that Saka had not yet trained with the squad and would "play a part there" at the end of the week if all went to plan; the club's own report says the match "will likely come too soon", the Evening Standard that he "is not expected to start" even if he makes the squad, and Sports Mole lists him as out. (4) Mbeumo's 25% on Premier Injuries a day earlier was seen by one reader on a copy the second could not open, and the record gave it as plain fact. No start chance and no move rested on any of the four.
CAUSE: the record was typed from the readers' summaries, which name several outlets for each item, before each quotation had been matched to the page it was read on; the source line's time was typed in prose.
CAUGHT: (1) by qa/components.cjs D6 at step 24 of the full local gate, before any commit. (2), (3) and (4) by reading the readers' own items, the second readers' verdicts and the club's transcript again, before the page was published. The message of 20:50 SAST carried "Saka misses Crystal Palace (Arteta, 23 Dec)" and "up from 25%"; the owner was given both corrections in the same evening's report.
FIX: the source line carries the date only (the page prints the pull's time itself, from the block); each quotation is cited to the outlet it was read on; "Saka is not expected to start at Crystal Palace"; the 25% is given as what one of two readers saw. The block was solved again on the corrected record and the gate run from its first step.
RULE: a quotation is cited to the page the words were read on, never to the club's site by default. What a manager did not say is not put in his mouth, and "out" is written only where a named source says out. A time in a source line is written as "24 Dec 18:08Z", the one form the page converts, or left out.
TEST: qa/components.cjs D6 (a UTC time on screen among the sources fails) caught (1) and is unchanged. No test can read an outlet's page; the second reading is the control.
REVIEW: none: no code changed. The corrected lines were checked against the readers' items, the two second readers' verdicts and, for Arsenal, the club's transcript as opened on 24 December.
OPEN:
- qa/bake.cjs A7: refuse a source line that carries a UTC time in any form but the one the page converts, so that (1) fails in two seconds and not at step 24. Before the GW18 block, with an independent read.

### E-269 · v110 · closed · a message to the owner described a Draft bench with two midfielders; a roster holds five and four start (24 Dec 2026)
WHAT: the message of 24 December, 20:50 SAST, gave the Draft eleven for any outcome of the waiver run as a 5-4-1 with the four best of nine named midfielders, and then the bench as "the next midfielder in that order, then the one after, then Gonzalo". A roster holds five midfielders: four start, one is on the bench, and the other two outfield bench places are forwards. No eleven was wrong; the bench as written could not be set. The same message ranked Anderson ahead of Mainoo, who were level then and are 0.04 apart the other way on the final block; no eleven turns on it.
CAUSE: the bench was composed in prose from the order of all nine midfielders he might hold, not printed from the engine for each way the claims can land.
CAUGHT: by printing the engine's eleven and bench for the five outcomes while the handover was written, 35 minutes later. Corrected in the same evening's report: the fifth midfielder, then Gonzalo, then Isidor, with Roefs in goal.
FIX: the report and section 3 of the handover carry the bench the engine prints.
RULE: an eleven and a bench given to the owner are printed from `bestXI` on the roster each outcome leaves, and each line is counted against 2/5/5/3 before it is sent; never written from a ranking.
TEST: none: a message is not a file. E-232's rule for sheet figures (`pipeline/sheet_text.cjs`) has no twin for an eleven that depends on the run.
REVIEW: none: no code changed.
OPEN:
- `pipeline/sheet_text.cjs`: before the run, print the eleven and bench for each way the first choices can land, so that the message quotes a file. Before the GW18 block, with an independent read.

### E-270 · v110 · closed · a sentence about elevens in the handover was written from reasoning, twenty minutes after E-269's rule (24 Dec 2026)
WHAT: section 3 of the handover, committed in de32c77, said of two pairs of midfielders a few hundredths apart (Mainoo and Anderson, Janelt and Mbeumo) that "in no outcome do the two of a pair compete for one place", and that the eleven was the engine's "for each of the five ways" the claims can land. The seven claims can land in 54 combinations, of which 48 can occur from fourth place under the league's round rule. The sentence holds for the first pair and not for the second: when Madueke goes to a rival and Janelt lands, Janelt (3.39) and Mbeumo (3.38) meet for the fourth midfield place wherever Anthony or Mainoo has landed. The same paragraph said that a free midfielder "is signed for" Mbeumo if he is ruled out; on this block he starts in GW18, GW19 and GW20 of the plan, so dropping him was never the move.
CAUSE: the sentence was reasoned from which claims exclude each other and never printed. E-269's rule named a message and was not applied to the sentence beside the list it protected. The line on Mbeumo was carried over from 22 December, when the eleven was another one, without being weighed again on the new table.
CAUGHT: the same evening, while GitHub's check on de32c77 ran: the engine's eleven and bench were printed for all 54 combinations (a scratch tool, not in the repository) before the report to the owner was written. An independent reader then repeated the print with a tool of their own and counted the 48 that can occur. No message to the owner carried either sentence.
FIX: section 3 of the handover is rewritten from the printed outcomes. On expected points the eleven is a 5-4-1 in all 54, with the four midfielders he holds who come first in the order given. Mbeumo is not dropped this week; where Ampadu is still held after the run, a fit free midfielder goes in for Ampadu.
RULE: E-269's rule covers every sentence about an eleven, a bench or who competes with whom, in a message or in a record: it is printed from `bestXI` for every way the list can land, and the number of outcomes printed is written beside it. A contingency carried over from an earlier block is weighed again on the new one or left out.
TEST: none: no suite reads a sentence of the handover. E-269's OPEN item closes both.
REVIEW: an independent reader's own enumeration: 54 of 54 on the eleven and on the bench wording.
OPEN:
- With E-269: `pipeline/sheet_text.cjs` prints the eleven and bench for every way the list can land, and names the pairs within 0.05 that meet for one place. Before the GW18 block, with an independent read.

### E-271 · v110 · open · a typed start chance is read as rotation: the engine keeps the player's own rate of coming on, so a player who is an injury doubt is expected to play; and a test of the eleven was quoted for one outcome only (24 Dec 2026)
WHAT: for a player with a typed start chance the engine sets the chance of a substitute appearance to the rest of the probability times his own rate of coming on when he does not start (`parts()` in src/mc_engine.js). That is right for a player left out by selection. Mbeumo is a doubt on a late fitness test: 0.62 to start is typed, and the engine has him on the pitch in 94% of draws. His 3.38 expected GW17 points include the substitute appearances of a player who may not be in the squad. The draft of the report to the owner then said that he "stays first on the bench" on a test of the eleven with all four first choices landed; where Ahoka's claim fails and Anderson is the fourth midfielder, the same test says the opposite.
CAUSE: a typed entry is one number. It cannot say whether the rest of the probability is the bench or the treatment room. The draft quoted the first outcome of a table whose other columns were already printed.
CAUGHT: 24 December, checking the Draft eleven for the report in the engine's own simulation with the game's substitutions (`simulate`, shared scorelines, read-only on the committed block). The one-outcome sentence was caught by an independent reader of the draft, before it was sent.
FIX: none in code, and no claim changes: Mbeumo is neither claimed nor dropped. For this one call the order of midfielders sent to the owner is set by hand, as E-263 does for a claims list: Gomez, Anthony, Madueke, Ahoka, Mainoo, Mbeumo, Anderson, Janelt, Hinshelwood. Expected points alone put Anderson (3.395) and Janelt (3.391) ahead of Mbeumo (3.384). Points gained by starting Mbeumo with the named player first on the bench, at his chance of coming on when he does not start of 84% (the engine's), 50%, 25% and 0% (60,000 draws, about ±0.02). At a 62% start chance, the block's: against Ahoka −0.21, −0.03, +0.08, +0.22; against Mainoo −0.21, −0.04, +0.08, +0.20; against Janelt −0.05, +0.11, +0.23, +0.32; against Anderson +0.06, +0.21, +0.29, +0.40; against Hinshelwood −0.24, −0.07, +0.05, +0.16. At a 50% start chance: against Ahoka −0.41, −0.18, −0.02, +0.16; against Mainoo −0.38, −0.18, −0.02, +0.16; against Janelt −0.26, −0.05, +0.10, +0.24; against Anderson −0.17, +0.03, +0.18, +0.31; against Hinshelwood −0.39, −0.19, −0.02, +0.13. So ahead of Anderson he is level or better on every reading at the block's start chance, and behind only if he is nearer 50% to start and likelier to come on than to miss out; behind Ahoka or Mainoo he stays first on the bench. The second view lists him at 4.46 for the gameweek and does not list Anderson; the gap to its thirtieth figure (4.39) is under the 0.2 that N6 asks, so the app's own tie-break does not decide it. On the same test the forward claimed as cover, Gonzalo, is level with the best free forward (Ansah +0.002 ± 0.004) and Welbeck is 0.02 behind him.
RULE: a typed start chance for a player who is a doubt through injury or illness says so in its reason, and until the engine can take the chance that he plays at all, a figure of his that is quoted says what it assumes about a non-start. A test of an eleven is quoted for every player who can hold the place in question, never for the first outcome alone.
TEST: none yet.
REVIEW: the independent reader reproduced both ends for the eleven with all four landed (−0.21 and +0.21 to +0.22; 200,000 draws, three seeds) and against Anderson (+0.04 and +0.40). The grid by start chance is this session's and was not read a second time.
OPEN:
- A start entry in `pipeline/intel.js` takes an optional chance of playing at all; `parts()` uses it for the substitute appearance; qa/bake.cjs A7 holds it between the start chance and 1. With a unit test on the worked case above and an independent read. Before the GW18 block if a doubt through injury is on either fifteen then, otherwise before GW19.
- The eleven and the bench order are chosen on expected points, not on the simulation with substitutions (E-263 names it). Before it drives anything, measure on the finished gameweeks whether the simulated choice would have scored more (Part J).
- The hand order is for GW17 only: it is weighed again on the pull after the waiver run and on the news of Saturday 26 December.

### E-272 · v110 · closed · "every scheduled task on the account" was written from the first page of the list (24 Dec 2026)
WHAT: E-266, section 9 of the handover and the draft of the report to the owner said that every scheduled task on the account had been switched off on 23 December. The list comes a page at a time and only its first page had been read: 24 tasks, all off, 23 of them last changed between 11:06:44Z and 11:07:08Z that day. Read further on 24 December at 22:35 SAST (three pages, 40 tasks, more behind them): this session's Thursday check went off in the same half minute; the four Claude Duet checks named in section 9 were switched off on 22 December at 10:27 SAST; and at least two tasks that are not this project's are still on. So not every task on the account is off, and not every task that is off went off then. What stands: this session's six timed checks were switched off between 11:06:53Z and 11:07:08Z on 23 December (13:06 to 13:07 SAST), with no reason recorded, among at least 24 tasks changed in that half minute.
CAUSE: a statement about the whole of a list was written from one page of it; the tool's note that more entries existed was not followed.
CAUGHT: by two independent readers of the report's draft, before the report was sent; then read at the source.
FIX: the report says what was read. Section 9 of the handover is corrected. E-266 stays as written (the ledger is append-only); this entry corrects it.
RULE: a statement about every item of a list is written only once every page has been read; otherwise it gives the number read and says that more exist.
TEST: none: no suite can see the account's scheduled tasks.
REVIEW: the readers' finding, checked at the source by this session.
OPEN: none.

### E-273 · v110 · closed · the page's news note says the second readers confirmed all fifteen items; they confirmed fourteen and one in part (24 Dec 2026)
WHAT: the first note of `pipeline/intel.js`, printed on the page published on 24 December, says "fifteen news items were read a second time by two independent readers, who confirmed each". E-267's REVIEW and the retest record say fourteen confirmed and one in part: Konsa's place at Arsenal is close to an even call. The note also does not say that the item on Saka and Madueke, added on the 24th, was read by one reader only; it is well supported (the club's own report, five outlets, both line-up pages and the game's flag on Saka). No move turns on either: Konsa is the third substitute of the Classic fifteen, and Madueke's 90% is the two line-up pages' figure.
CAUSE: the note was written before the last second reading was in and was not read again against the readers' saved answers.
CAUGHT: by an independent reader of the report's draft, after the publish.
FIX: none tonight: the note is part of the block, and changing it is a new bake, gate and publish. It is corrected at the next build, due after the waiver run. The report to the owner says so.
RULE: a sentence on the page about what a review found is written from the review's saved answers, with their counts, after the last one is in.
TEST: none.
REVIEW: the reader's finding, checked against E-267's REVIEW line.
OPEN:
- At the next build the note reads "fourteen confirmed and one in part (Konsa)" and says that the Saka and Madueke item was read once.
CLOSED 25 Dec 2026: the block of that afternoon (pull 13:44Z) prints the note of 24 December with "who confirmed fourteen and one in part (Konsa); the item on Saka and Madueke had one reader." The first wording of the correction made that note 2,065 characters, over the 2,000 the Command tab prints (E-278); the shorter one keeps it at 1,988. The header's "open" is changed to "closed"; nothing else above is altered.

### E-274 · v110 · open · the midfield order sent to the owner by hand was wrong where Hinshelwood or Janelt is still held and contradicted its own "If Ahoka's claim fails" line; it went out before its independent read, and the first draft of its correction argued one reading of Mbeumo and instructed another (25 Dec 2026)
WHAT: the report of 24 December (headed 23:00 SAST) gave the Draft midfield after the waiver run as "the first four you hold in this order: Gomez, Anthony, Madueke, Ahoka, Mainoo, Mbeumo, Anderson, Janelt, Hinshelwood", a bench of "the midfielder left over, then whichever of Gonzalo and Welbeck you hold, then Isidor", and "If Ahoka's claim fails: start Mbeumo and put Anderson first on the bench". Six faults. (a) Hinshelwood last: he was ranked as the player two claims drop, not on what he scores. If both claims for his place fail he is the fourth midfielder on points for each match he plays (3.93 simulated; only Gomez, Anthony and Madueke have more), and the order benched him. (b) Anderson ahead of Janelt: where both are held the order starts Anderson and benches Janelt, and its own "If Ahoka's claim fails" line, three lines below, puts Anderson first on the bench; the first verifiers counted the two lines disagreeing in 15 of the 48 outcomes that can occur from fourth place. (c) Welbeck ahead of Isidor on the bench: Isidor first is 0.02 better on the block's figures. (d) Left out: that from the moment the run is processed any manager can sign a free agent at once, so a signing for Ampadu is made straight away; what to do with McBurnie if both forward claims fail; where a signed midfielder goes. (e) "+0.06 to +0.40" for starting Mbeumo ahead of Anderson came from E-271's grid (60,000 draws, two cached fields changed after they were built), with a reviewer's +0.04 already on record; through the engine's own rate at 400,000 paired draws it is +0.04 to +0.44. (f) The first draft of the correction, not sent: its rule put Mbeumo first on the bench behind Ahoka and Mainoo, which is right only while he is likely to come on when he does not start, and its text said that the reports read as in or out of the squad and that this was the reading on which starting him pays; its list of who is benched first (Schlager, Anderson, Janelt, Torp, Caicedo, Mbeumo) was the order for a chance of starting between 2.3 and 3.7 times his chance of coming on, a band that held neither reading the draft named; and it quoted "up to 0.38" from one seed of 100,000 draws where larger runs give 0.35. By count, the midfield the order gives differs from the final rule's in 21 of the 48 outcomes (seven of the eleven midfields with five fit midfielders: Hinshelwood kept, three; Janelt held, four), and the eleven or the bench in 30. The claims model's 2,000 runs put 0.95% on them, all in one result.
CAUSE: the order was typed from E-271's grid, which tested Mbeumo against one other midfielder at a time and never printed the best line-up of each holding. E-269's rule (an eleven is printed from the engine for every way the list can land) was applied to the engine's eleven and not to the hand order that replaced it. Hinshelwood's place came from his role in the claims, a different question. The hand order was added to the report after its independent review had finished (20:41Z; the report is stamped 20:49Z), so it was sent unread. For (f): the rule was fitted to the five readings then run, none of them written down as the one assumed, and the sentence on the reports was written from the news without being set against the rule.
CAUGHT: (a) to (e) by three independent verifiers started after the report was sent (the simulation with the game's substitutions for all 48 outcomes; the game's own rules text; the news since the pull), finished at 00:42 SAST on 25 December, each finding reproduced by this session. (f) by three more, who read the correction's draft and the drafted records before anything was sent or committed (01:09 to 02:30 SAST): of 34 statements they confirmed 25 and refuted 9 in whole or in part. A third round of three read the text then called final (02:55 to 03:20 SAST) and refuted 9 of 33 in whole or in part, none of them a claim or the team in the model's results; REVIEW lists them.
FIX: no code and no claim changes. The final rule is in the session's reply of 25 December, headed 04:01 SAST, which closes the turn this entry is committed in. Always start Tzolakis; Silva, Branthwaite, Hill, Mukiele, Elvedi; N.Jackson; and four midfielders. First on the bench: Schlager if he was signed for Ampadu, else Anderson if he is still held, else Mbeumo; every other fit midfielder starts. Then Gonzalo and Isidor; with Welbeck or Ansah as the new forward, Isidor and then him. A player who cannot play (Ampadu, McBurnie) sits at the end of the bench until a signing is made, and with Ampadu still held and nobody signed for him the four fit midfielders start and both forwards move up a place. Straight after the run: the first free of Mainoo, Torp, Caicedo and Schlager for Ampadu if he is still held; Ansah for McBurnie if he is still held, Marmoush if Ansah has gone. On Saturday: if the reports say Mbeumo is fit only for the bench and he is in the eleven, he changes places with the midfielder first on the bench (Anderson, or a signed Schlager; with Ampadu held and nobody signed the bench has no midfielder, that case was not simulated and nothing is changed in it); if they rule him out, nothing changes. In the claims model's runs this is one of two teams: Ahoka's claim fails (57.45%), midfield Gomez, Mbeumo, Madueke and Anthony or Mainoo, bench Anderson, Gonzalo, Isidor; Ahoka lands (42.55%), midfield Gomez, Ahoka, Madueke and Anthony, Mainoo or Hinshelwood, bench Mbeumo, Gonzalo, Isidor. In four of its five results (99.05% of 2,000 runs; the fifth is 19 runs) that is the team the order of the 24th gave. The two readings the rule is set on, and what it is worth on each (this session's final runs, read-only on 36c72fc: every midfield with five fit midfielders that the run or one signing can leave, 28, each midfielder first on the bench in turn, 400,000 paired draws; and a search of every legal eleven and every order of the three outfield substitutes for the model's five results, 300,000 draws). Reading A, the block's: 62% to start and the engine's rate of coming on, 83% of the matches he does not start (he came on in both such matches this season), so 32% to come on and 6% not to play; his chance of starting is 1.96 times his chance of coming on. Reading B, the second news verifier's own judgement of the news: 50% to start, 23% to come on, 27% not to play; 2.17 times. On A the rule's line-up is the best in all 28; on B it is the best or within 0.017 (the third round's own code, three seeds of up to 3,200,000 draws: the best in 28 of 28 on A; on B another choice scores more only where Caicedo was signed beside Ahoka, by 0.004 to 0.008). The search returned the rule's team as the best line-up in all five results on both readings, always a 5-4-1, with Gonzalo and Isidor level in either order (0.003 at most); the third round's search of all 3,300 legal line-ups found the same eleven with Isidor ahead of Gonzalo 0.001 to 0.003 better (0.005 to 0.008 with Ampadu held and nobody signed), which is inside the simulation's error, and the order sent on the 24th was left as it was. Where the two runs differ in the second decimal the larger is quoted. Mbeumo starting with Anderson first on the bench against the reverse: +0.04 on A (+0.036 to +0.041 over the third round's 6.0 million pooled draws; +0.03 to +0.05 across the ten midfields at 400,000), about +0.06 on B (+0.055 to +0.066). Mbeumo first on the bench and not Ahoka or Mainoo, in the three holdings the model's results reach: 0.19 to 0.21 on A, 0.12 to 0.14 on B (0.18 to 0.22 and 0.11 to 0.14 over all thirteen holdings with Ahoka). Hinshelwood starting where he is still held: 0.24 to 0.28 on A, 0.16 to 0.22 on B. Anderson and not Janelt on the bench where both are held: 0.07 to 0.08 on A, 0.06 to 0.07 on B (this session's 400,000-draw cells read 0.08 to 0.09 and 0.06). Isidor ahead of Welbeck on the bench: 0.02 to 0.03 on A, 0.03 to 0.04 on B. A signed Schlager first on the bench: 0.10 to 0.16 ahead of the next choice on A, 0.08 to 0.16 on B. On Saturday's instruction (the third round, 400,000 draws): with Mbeumo at 15% to start and coming on in 80% of the rest, he and the first substitute changing places is worth +0.66 to +0.76 with Anderson and +0.59 to +0.67 with a signed Schlager, and benching him first is then the best choice in all 28 midfields; with him certain to miss, the two arrangements score the same in every draw. Where the rule would be wrong (the same runs). At 2.4 times (55% to start, coming on in half of the matches he does not start), benching Janelt, Torp or Caicedo and not Mbeumo, where one of them is held without Anderson, is up to 0.04 better; at 3.5 times (62% and 46%) up to 0.15 better (0.16 in this session's 400,000 draws), and Mbeumo and Ahoka are then level. At 1.2 times (50% to start with the engine's rate) benching Mbeumo and starting Anderson is up to 0.17 better, and where Schlager was signed benching Mbeumo and starting Schlager 0.05 to 0.06 better. With Anthony, Ahoka and Madueke held, starting Mbeumo and benching Ahoka becomes the better line-up when he would come on in under about 46% of the matches he does not start at a 62% start chance, and under about 28% at 50% (the third round's grid, 800,000 to 2,000,000 draws). The nine midfields that hold Janelt, Torp or Caicedo with Ahoka need Madueke's claim to fail, which the claims model gave none of its 2,000 runs. The draft's list (Janelt, Torp and Caicedo benched before Mbeumo) is the better of the two from 2.4 times upward and the worse below 2.2; at 2.17 the two are within 0.02. Starting him ahead of another midfielder pays while his chance of starting is more than this many times his chance of coming on: Schlager 1.4, Anderson 1.8, Caicedo 2.2, Janelt 2.2, Torp 2.3, Ahoka 3.7, Mainoo 3.8, Hinshelwood 4.4, Madueke 4.6, Anthony 4.8 (this session's fit; the second verifier's own fit is 0.05 to 0.26 lower, in the same order). When his chances are read again only his own place moves, and this list says where. The retest record of 25 December has the table for the pair, the forwards on the bench and the signings for Ampadu.
RULE: a line-up or an order set by hand is printed, before it is sent, as the best line-up of every holding it covers, each player benched in turn on the simulation with substitutions, or as level with the best where the gap is inside the run's half-width, and said to be level; and it has its independent read before it goes to the owner, not after. An instruction with cases is applied to the letter to every outcome it covers before it is sent, and gives one team for each. A figure quoted to a hundredth comes from a run whose half-width is under 0.005 (about two million paired draws); a smaller run is quoted to a tenth or with its half-width. The reading of a doubtful player that a hand-set rule assumes (his chance of starting, of coming on and of not playing) is written beside the rule, and the text that argues for the rule is checked against that same reading. A bench is ordered on points for each match played, not on expected points: a substitute who does not play is passed over at no cost (C1 rule 4 says the same). A player's place in an eleven is never taken from his place in a claims list. A range is quoted from the largest run made.
TEST: none: a hand instruction in a message. The OPEN items carry what a suite can hold.
REVIEW: three rounds of independent readers; the retest record of 25 December lists what each found. Round one, after the report was sent, refuted three statements about the eleven. Round two read the correction's draft, this entry, the retest note and the handover batch before anything was sent or committed: 25 of 34 statements confirmed, 9 refuted in whole or in part (the argument against the rule; "up to 0.38" and "level or better on every reading"; Mainoo's range after GW17; "the next line"; whose count "15 of 48" was; Racing Post listed as after the pull; a quotation of the Northern Echo that was not exact; lines in the records written ahead of the event). Round three read the message then called final and these records: 24 of 33 statements confirmed, 9 refuted in whole or in part: the range for Anderson and Janelt a hundredth high (0.09 for 0.08); Isidor ahead of Gonzalo a shade better than the order the rule gives; when the message is applied to the letter, no single bench order where Ampadu is held and nobody is signed, two names for first on the bench where Schlager is signed, and no line for McBurnie before a signing or name after Ansah; "goes last" said of McBurnie in the records and not in the message; 3.6 times for 3.5 and a range without its scope in this entry; five sentences of the handover text that spoke of the message as sent; eight sentences of the message that could be read two ways, and about 220 words too many; a paragraph on what changed that left out the new instructions; and two reports published after the second round's sweep (Sports Mole's Hull and Liverpool line-ups, the second with Isak on the bench). A last narrow read of what was changed on round three, two readers, 16 statements: 6 confirmed, 9 refuted in part and 1 unproven, none of them a claim or a team in the model's results. Applied to the letter the message gave no single order for the two forwards where Ampadu is held and nobody is signed, and no place for Marmoush; its line on Mbeumo behind Ahoka read as a second answer beside two lines of the team; "those where Hinshelwood is kept or Janelt lands" is 24 outcomes, three too wide for the 21; Saturday's swap was unpriced where the first substitute is a forward; and in the records one count was attributed the wrong way round, one quotation was not exact, three sentences still spoke of the owner as told, and "two things to read" stood beside three. Each was put right in the readers' own wording, and those sentences were not read again. Not read a second time: this session's own fit of the break-even list, which the second verifier refitted from its own runs; and this session's runs on Isak, on Marmoush and on the Classic eleven.
OPEN:
- At the build after the waiver run the eleven and the bench for the roster the run leaves are printed from the simulation with each player benched in turn, with the reading of Mbeumo it assumes; the page's own eleven is on expected points and may show Anderson ahead of Mbeumo, and the reply says which stands.
- The app's sign-now line after the run is chosen on expected points (E-219). Before a signing is passed to the owner it is checked on the simulation with substitutions; on expected points alone a steadier starter can look better than a higher scorer who misses more matches and has a substitute behind him.
- The bench order on the page and in the as-is elevens is by expected points. Measure on the finished gameweeks whether the order by points for each match played would have scored more (Part J), with E-271's second item.
- The simulation's points for each match played differ from the engine's expected points by up to 0.12 a player (Gomez −0.115, Mbeumo −0.111, Hinshelwood +0.031; the second verifier, 3,200,000 draws). A call decided by under about 0.1 sits inside that gap until the simulation is scored against finished gameweeks.
- Isidor, Schlager, Tonali and Ndoye have no typed start chance while the players they are weighed against do (E-263's same-source rule): type them at the next pull.
- The Classic eleven on the page is chosen on expected points and counts no automatic substitution either. On the block of 24 December a search of every legal Classic eleven and bench order on the simulation (155 benches screened, the best sixteen in all six orders at 300,000 draws; this session's run only, read by no second reader) puts a 5-2-3 with Konsa starting and Gomez first on the bench 0.16 ahead of the page's eleven, and the page's eleven with a bench of Konsa, Tavernier, Janelt 0.05 ahead of its bench as sent (Tavernier, Janelt, Konsa). Both turn on Konsa's start chance (59%, the mean of two pages at 50% and 68%), so nothing was changed and the reply names it only as an open item for Saturday. Saturday's Classic check prints the Classic eleven and bench from the simulation on the day's start chances, has it read independently if it differs from the page's by more than the simulation's error, and the reply says which stands.
- E-271's grid method (changing the cached parts after they are built) is not used again: the rate of coming on is varied through the engine's own rate, with the cache cleared.
OPEN, done in part on 25 Dec 2026 (the ledger is append-only, so the list above stands as written; the figures are in the retest record of that afternoon): the first item (the eleven and the bench for the roster the run left, each player benched in turn on two million paired draws, with Mbeumo read at 62% to start and 94% to play and again at 50% and at 80% to start); the second (a signing was checked on the simulation before it was passed on, and E-276 records that its result, a gain inside the error, was then passed on as a move); the fifth (Isidor is typed by hand; Schlager, Tonali and Ndoye are rows of the dated table of 25 December); the sixth (the Classic eleven and bench were searched on the day's start chances, 1,650 line-ups with the finals on two million paired draws, and read by an independent reader on its own harness: the page's eleven is the best and its bench order is level with the best, 0.004 behind). Still open: the third and the fourth (the bench order by points for each match played, and the simulation itself, measured on finished gameweeks) and the seventh, which is a standing rule.
CORRECTED 25 Dec 2026, after an independent read of the line above: the two re-runs for Mbeumo at 50% and at 80% to start had their finals on 500,000 paired draws (40 and 42 line-ups), not on two million. Only the reading at 62% had its finals on two million (40 line-ups), after a screen of every legal ten of the thirteen outfield players in every bench order (1,650 line-ups) on 40,000.

### E-275 · v110 · closed · a brief to the news checkers gave the gameweek's match days from memory: one Sunday match where there are three (25 Dec 2026)
WHAT: the brief for the three news checkers before the waiver run of 25 December said that every GW17 match is on Saturday 26 December except Manchester United v Nottingham Forest. Three are on Sunday 27 December: Coventry v Chelsea (14:00Z), Manchester United v Nottingham Forest (16:30Z) and Crystal Palace v Arsenal (19:00Z). The handover named only the United match by its day. No claim and no line-up turned on it, and neither the report of 24 December nor the correction of 25 December names a match day (both were searched). A checker told that Arsenal and Chelsea play on the Saturday could have looked for their line-up news a day early.
CAUSE: the sentence was written from the one dated match in the handover and not read from the fixtures feed, which was one request away. The block's own fixtures were right.
CAUGHT: by the second news checker, from two Arsenal previews dated 25 December, before anything was sent; then read at the source (the game's GW17 fixtures feed and the block's fixtures agree).
FIX: the note of 25 December headed 12:46 SAST gives the three Sunday matches with their kick-off times and what follows from them: the line-ups of Madueke, Mbeumo, Mainoo and Welbeck are not known when the team is set. Section 3 of the handover lists them.
RULE: a match day or a kick-off time in a brief, a note or a record is printed from the fixtures feed or the block's fixtures, never from memory of another line.
TEST: none: no suite holds a brief.
REVIEW: the feeds reader of the note confirmed the three kick-off times from its own pull of the fixtures feed.
OPEN: none.

### E-276 · v110 · closed · a signing was dictated to the owner on a gain inside the simulation's error and on start rates that read an injury as benchings; it was withdrawn two hours later (25 Dec 2026)
WHAT: the note after the waiver run of 25 December (headed 13:48 SAST, sent again at 14:17) told the owner to sign Marmoush for Isidor, "Ansah if Marmoush has gone". Its own figures put the swap at +0.008 to +0.016 in GW17 on the simulation, inside the error the same note named, and the app's sheet said "Sign now: none". The case for the weeks after rested on the block's expected points for GW18 to GW20 (Marmoush 2.24, 2.13, 2.36; Isidor 2.07, 2.27, 1.95). Isidor's came from the engine's season start rate, 28%, which counts his weeks out injured and his weeks behind Brobbey as benchings, while Marmoush's came from the dated table of the two line-up pages. Read from their own news the same afternoon: Isidor started six of the eight matches Brobbey did not start, Brobbey has no return date, and Marmoush played 1, 10 and 19 minutes in Tottenham's last three. On the chances then typed the three weeks read Isidor 2.80, 2.81, 2.40 against Marmoush 2.18, 2.07, 2.29, and the swap is +0.0025 (half-width 0.0006) against the page's line-up on two million paired draws, behind the fifteen held in its best bench order (+0.0102). A drop would also have left Isidor on waivers until the run of 28 December while the sources had him returning. At the pulls of 13:08Z, 13:31Z and 13:44Z the owner had not made the signing.
CAUSE: E-274's open item was carried out (the signing was checked on the simulation) and its result, a gain inside the error, was passed on as a move because it cost nothing in GW17; what the drop gives up was not priced. The later-week case broke E-263's same-source rule: one player on a typed chance, the other on the season rate. The handover of the same hour listed both weaknesses under "Not proven" and the note had gone anyway, read by one reader on the simulation and by nobody on the start chances.
CAUGHT: by this session, on the full update the owner asked for at about 14:20 SAST: a researcher and a verifier on four forwards from their own news, the chances typed, and the signing checked again on the block of 13:08Z; then by an independent reader on its own harness (Marmoush for Isidor −0.0093, half-width 0.0025, against the fifteen held in its best order).
FIX: withdrawn in the first lines of the note headed 15:40 SAST: "Do not make that signing", and, if it has been made, to leave it and put Marmoush third on the bench. `pipeline/intel.js` types Isidor at 0.40 for GW17 (the mean of the two line-up pages) and 0.55 for GW18 to GW20, each with its reason. The sheet on the final block still says "Sign now: none".
RULE: after the waiver run a signing goes to the owner only when the app's sheet makes it, or when its gain for the gameweek on the simulation is outside the run's half-width and what the drop gives up to the re-draft is priced beside it; a gain inside the error is reported as level, with no move. Start chances used to argue a signing or a drop are read on the same day from the same sources for every player weighed (E-263), and a player with no typed chance is typed first.
TEST: none: a hand instruction in a message. The app's own sheet was right both times.
REVIEW: the Draft reader of the note of 15:40: 34 statements, 27 confirmed, 5 unproven, 2 corrected (the withdrawn swap's worth, "about a hundredth" for under a hundredth; Roefs in goal, 0.10 for 0.11).
OPEN: none. The roster is read at every pull; if the swap was made after 13:44Z, the run of 28 December weighs Isidor back.
CORRECTED 25 Dec 2026, after an independent read of this entry, each figure read again on the engine from the block of 24 December (de32c77): the later-week case did not set a typed chance against a season rate. For GW18 to GW20 neither player had a typed chance on that block. Isidor ran on the engine's own 34%, 38% and 38% (28% was his GW17 figure, the 38% under the game's 75% flag) and Marmoush on the engine's own 61%, not on the dated table. Both rates misread the player from his season: Isidor's counts his weeks injured and his weeks behind Brobbey as benchings, and Marmoush's does not see that he has lost his place (1, 10 and 19 minutes in his last three matches). Only for GW17 was one typed and the other not: Marmoush 45%, set by hand below the two pages' 60%, against Isidor's untyped 28%. CAUSE should therefore read: the later-week case set two untyped season rates side by side without reading either against the player's own news; E-263's same-source rule was broken for GW17. The RULE stands, and covers this: both players of a signing are typed from the same sources on the same day, also where neither was typed before.

### E-277 · v110 · closed · both news workflows handed each verifier its checker's answer cut at 14,000 or 15,000 characters of 19,000 to 55,000, so what lay past the cut was not read twice (25 Dec 2026)
WHAT: in the news sweep of the full update (four checkers, each with a verifier) and in the read of four forwards (one researcher, one verifier) the script gave each verifier the first 14,000 characters of the answer it was to verify, 15,000 in the forwards run. The answers were 19,031 characters (the Draft squad), 27,468 (Classic defence and midfield), 28,495 (Classic attack), 54,869 (press conferences and the sweep of the twenty clubs) and 32,948 (the forwards), so the verifiers saw 74%, 51%, 49%, 26% and 46% of them. Not received: the rows of Janelt, Kinsky, Mainoo and Rogers, part of Konsa's sources, Ødegaard's newest item, part of the entry on Gonzalo, all of Ansah's, and the closing lines of three checkers. Of the six start chances typed by hand for GW17, Konsa's alone has sources past a cut, and the three previews it quotes were opened by the verifier; every other row past a cut takes its figure from the two line-up pages by the table's rule.
CAUSE: `JSON.stringify(r).slice(0, 14000)` in the verifier's prompt, written to bound its size without measuring an answer; nothing logged the cut or what it dropped.
CAUGHT: by this session, from the verifiers' own answers, which named rows as not received, before the figures were typed; measured afterwards from the two workflow journals. The facts reader of the note then found the note's list of what lay past the cut four items short, and it was completed.
FIX: what lay past the cut counts as unproven, not confirmed, in the page's note and in the note to the owner, which names it. The three readers of the note were given file paths, not text.
RULE: a verifier receives the whole of what it verifies, by file path or in full. A workflow that bounds what an agent is given logs the bound and what it dropped, and the count verified is printed against the count sent.
TEST: none: no suite holds a workflow script.
REVIEW: the facts reader recounted the verdicts from both journals: 196 items over five verifiers, 143 confirmed, 40 unproven, 13 refuted.
OPEN: none.
CORRECTED 25 Dec 2026, after an independent read of this entry, measured from the two journals (each answer as compact JSON, the first character of each row against the cut): the list of what was not received was short and its largest part was missing. In the press-conference and sweep answer (54,869 characters, 36 rows) the cut at 14,000 fell inside the eighth row, Saliba's, and 28 rows lay wholly past it: Gonzalo, Ahoka, Saka, Isidor, J. Gomez, Palmer, Mainoo, De Cuyper, Verbruggen, D. Gomez, Ødegaard, Madueke, Kinsky, Roefs, Mukiele, Branthwaite, Rogers, Calvert-Lewin, Muharemović, Elvedi, N. Jackson, Hill, Silva, Tavernier, Janelt, Anthony, Tzolakis and Ansah; its verifier gave verdicts on eight players. In the three squad answers the rows of Mainoo (Draft squad), Janelt and Kinsky (Classic defence and midfield) and Rogers (Classic attack) lay wholly past the cut, with the rest of Konsa's sources, Ødegaard's newest item and sources and the rest of Ansah's sources. The closing sections (urgent, not opened, method) of all four checkers lay past the cut, not of three, and so did the researcher's method and caveats in the read of four forwards. Of the six start chances typed by hand for GW17, two have text past a cut, not one: Konsa's sources in the Classic defence answer (its three previews were opened by the verifier) and Isidor's whole row in the sweep answer (his two page figures also stand in the Draft squad answer and in the forwards answer, which their verifiers received). CAUGHT should read: the facts reader found the note's list four items short; three were added to the note to the owner and the fourth, the checkers' closing lines, to the page's note, and both lists still lacked the sweep's 28 rows. Those rows are of players the three squad checkers also had as rows, except Saka, Palmer and J. Gomez of Liverpool, so no start chance typed by hand rests on an unread sweep row alone; but an item that stood only in the sweep had no second reader, and the 196 items are a count of what the verifiers were given, not of everything the checkers wrote. RULE, added: what was lost to a cut is measured from the files, never listed from the verifiers' remarks.

### E-278 · v110 · open · the day's desk note and the corrected note of 24 December were longer than the Command tab prints, so two builds of the page dropped both without a word, and a source line was cut at 400 characters (25 Dec 2026)
WHAT: the first two builds of the full update (pulls of 13:08Z and 13:31Z) carried a desk note for 25 December of 2,497 and then 2,885 characters, the note of 24 December lengthened to 2,065 by E-273's correction, and a source line of 483. `commandView` in `src/ui.jsx` keeps a desk note only when it is under 2,000 characters, and the Lab prints the first 400 characters of a source line. Under "Desk research for GW17" the Command tab would have shown the note of 22 December alone, with neither the day's reading nor E-273's corrected sentence, and the Lab would have cut one source line part-way through. Neither build was committed or published.
CAUSE: the notes were written to carry the verifiers' counts and nine players in one paragraph. The limits live in the page's code and nowhere in `pipeline/intel.js`, the bake or the batch that writes the file, which refused only quotes and line breaks. The quick set was run after the line-up searches and the independent read, to leave them the machine, and not on the first build.
CAUGHT: by `qa/components.cjs` in the quick set at 13:40Z, 830 of 832 (`D1-cmd-notes-lists-the-build-notes-this-weeks-desk-research-and-the-re-draft-earlier-notes-counted` and `D6-lab-sources-lists-every-dated-source-and-the-solve's-own-timings-and-tolerances-in-SAST`), before the commit, the gate and the publish. The note to the owner had gone at 13:39Z; none of its figures comes from a desk note.
FIX: the day's note is now two (1,325 and 1,674 characters, each dated), the corrected sentence of the 24 December note is shorter (that note is 1,988), and the source line is two (262 and 219). A third chain run on the same inputs (pull 13:44Z) gave the same figure for every player and the same plan as the first. `retests/gw16_rehearsal/intel_limits.cjs` reads the three limits from `src/ui.jsx` (a note under 2,000 characters, a source line at most 400, at most 60 source lines) and measures `pipeline/intel.js` against them in under a second: exit 0 on the corrected file, 1 with the three texts named on the file that failed, 2 when a limit cannot be read from the page's code. Step 5 of "How a gameweek is solved" in the handover runs it before the chain.
RULE: a desk note and a source line are measured against the page's limits before the chain is run. The quick set runs on the first build of a block, before the searches that take an hour of the machine.
TEST: the two component checks above hold the page (832 of 832 on the final build). `intel_limits.cjs` is a helper outside the gate, tried on the three cases above.
REVIEW: none beyond the suite.
OPEN:
- The bake accepts a note the page cannot print. Add the limits to `qa/bake.cjs` beside A7 (a date on every note), read from the page's code as the helper reads them, with a mutation, so that the chain stops at BAKE.
- The Lab lists the first 60 source lines and `pipeline/intel.js` has 43; each gameweek adds four or five. Before the count reaches 60, older lines are retired or the limit is raised with its test.
CORRECTED 25 Dec 2026, after an independent read of this entry: the limits were not missing from the bake suite. `qa/bake.cjs` has refused a source line over 400 characters and a note of 2,000 or more, with a mutation, since 22 December (A7, written for E-263, commit 2368d2d). It runs in the full gate (step 12, half a second) and on GitHub, and neither in the chain nor in the quick set, so both builds reached `qa/components.cjs` (step 24 of the gate, first of the quick set) before any run of it; the full gate, which records a red step and runs on, would have shown it red twelve steps earlier. The check was written on 22 December, in E-263's commit, and was not run before the build. CAUSE should read: the limits live in the page's code and in `qa/bake.cjs` A7, a suite only the gate ran; nothing in `pipeline/intel.js`, the chain or the batch that writes the file measures them. RULE, strengthened: the quick set opens with `node qa/bake.cjs` (the handover's step 9, changed on 25 December), and `intel_limits.cjs` is for the moment before the chain, when the baked block is still the old one. The helper also flags a UTC time with no date before it. The first open item above is replaced by: run A7's limits inside the chain so that it stops at BAKE, have A7 read its two numbers from the page's code as the helper does, and add the count of 60 source lines. In the second open item, "each gameweek adds four or five" describes the last two updates only: 34 lines on 22 December, 38 on 24 December, 43 on 25 December, which leaves 17.

CLOSED 25 Dec 2026, evening: the chain's first stage is now LIMITS (`pipeline/intel_limits.cjs`, before the pull): 1 when a text is over a limit, 2 when a limit or the texts cannot be read, and either stops the chain. `qa/bake.cjs` A7 measures with the same two functions, reads the limits from the page's code instead of typing them, holds the count of source lines (60) and of desk notes (40, a fourth limit nobody had named), and runs the chain script on a copy to see it stop. Two independent reviewers of the first version found that an `intel.js` with no notes at all passed, and that a guard of the same shape in an earlier function could be taken for the page's own; both are fixed with a mutation each. Not measured: a note whose first date is before the last deadline is counted by the tab as an earlier note.

### E-279 · v110 · open · the records of the full update, and the note to the owner, gave the season figure of the afternoon's first run as the committed block's; the comparison that called the three runs equal did not read the season solve (25 Dec 2026)
WHAT: the note headed 15:40 SAST said "Over the whole season the model has gameweek 19 ahead of now by 0.42, which is level." That is the run of 13:08Z (GW19 1,434.57, GW17 1,434.15). The block committed in 051bbd6 and published is the run of 13:44Z, and its season solve reads GW19 1,434.38, GW17 1,436.06, never 1,428.83: playing the wildcard in GW17 is 1.68 ahead of GW19, not 0.42 behind. The retest record and the handover in 051bbd6 gave the first run's pair as the block's ("To GW38: GW19 1,434.6, GW17 1,434.2, never 1,428.9"; "0.4 behind to GW38") and said the three runs were "equal in every field". The call does not move and the page was never wrong: both figures sit inside the solves' tolerance (3.4 and 4.2 points on these two paths), the page prints the block's own figure with "level after GW19 within the solves' proofs", both of its certainty lines say a coin flip, and the wildcard week is the owner's rule (N1). What was wrong is a figure sent to the owner that the page then shows with the other sign, and two records that named it as the block's.
CAUSE: (1) the scratch script that compares two blocks reads `data/mc_data.json` and `data/plan.json`: the plan hash, each planned week, the totals to GW19, every player's expected points and start chances for GW17 to GW20, the Draft roster and the delta. `data/solver_season.json` is written by `pipeline/season.py`, whose GW20 to GW38 windows are solved to within 0.5% (E-234 keeps them there; no window reached its 600-second limit on this block), which leaves room for the paths to differ: between the runs of 13:08Z and 13:44Z the plan's path moved by 0.19 and the solver's own by 1.91, on inputs that were equal as far as they were compared, and why was not established; the comparison never opened that file, and "equal in every field" claimed more than was compared. (2) The records were drafted from the first run's figures and were not read against the committed files before the commit. (3) The independent read of the records was started at the push, so that GitHub's gate could run beside the local one, and its corrections arrived 14 to 21 minutes after the commit they belong in.
CAUGHT: by the independent read of the three records (three readers, one per file, given file paths and not excerpts; 148 statements: 113 confirmed, 20 refuted, 15 unproven), each refuted figure then read again at its source by this session, before the page was published.
FIX: the handover and the retest record carry the block's own season figures and say which run the note quoted; the owner was told at 16:40 SAST, in the first message after the publish. The readers' other corrections are dated lines under E-274, E-276, E-277 and E-278, and the lines of the handover that the update had left stale are put right (the next free number, the withdrawn signing, the correction of 04:01, the page said to be waiting for Saturday). The commit message of 051bbd6 says Isidor is "typed for the first time"; he was typed once before, for GW7 (25%, 16 October), and a pushed message is not rewritten.
RULE: a figure in a record of a block is read from that block's committed files when the record is written, never carried from an earlier run of the same day. "Equal" between two runs names what was compared; a solve to a tolerance is compared by its own file and quoted with that tolerance, and a figure inside it is given to the owner as level, without a sign. A record is read independently before the commit that carries it, as a note is before it is sent (E-274); where the commit cannot wait, the record says the read is still to come and the next record gives its result.
TEST: none: no suite holds a record.
REVIEW: the three readers of the records of 051bbd6, and two readers of this entry and of the record that carries it before their commit (116 statements: 90 confirmed, 16 refuted, 10 unproven, each put right first); the counts and each correction are in the retest record of 25 December, late afternoon.
OPEN:
- The comparison of two runs is a scratch script that reads two files. Before two runs of one block are compared again, a helper in `retests/gw16_rehearsal/` reads every file a block writes, `data/solver_season.json` and the certainty lines of `data/pre.json` among them, and prints what it did not compare.
CLOSED 25 Dec 2026, evening: `retests/gw16_rehearsal/block_compare.cjs <A> <B>` (each a revision, WORK or a copy of this folder) reads every file either side holds except packages, git's own files, the raw feeds and what git ignores, prints the season solve path by path, the certainty lines and the plan's weeks, and lists what it did not compare; `--selftest` is 18 of 18. Two independent reviewers found faults in the first version; the five that could give a wrong result were fixed before the commit: a certainty call whose two options had changed places read as the same call, "no figure differs" beside a rescheduled match or an added row, a tolerance verdict between two different inputs, two empty folders called equal, and the raw feeds skipped only at one depth. The cause left open here (why two runs on equal inputs moved the season's paths) is E-280.

### E-280 · v110 · closed · the same inputs gave a different season solve on every run, by more than the tolerance printed beside it, and turned which wildcard week was ahead (25 Dec 2026)
WHAT: `pipeline/season.py` run again on the committed inputs of 051bbd6 moved the solver's path from 1,436.06 to 1,430.96 (5.10 points, where the block prints a tolerance of 4.21), and the gap between Wildcard 1 in gameweek 19 and in gameweek 17 from 1.68 behind to 3.49 ahead. With the run of 13:08Z (0.42 ahead) that is three answers in one day to one question. The page's certainty line on the committed block calls it a coin flip (50%), and the plan did not move.
CAUSE: `solve.py` writes its club limits in the order Python gives a set of club codes. That order follows a hash seeded afresh in every process, so the solver met its rows in another order each time and stopped at another squad inside the same 0.5% proof. `season.py` solves gameweeks 20 to 27, 28 to 35 and 36 to 38 one after another, each from the squad the one before it kept, so the difference carries. The tolerance printed beside a path adds up the windows' proofs and is a guide, not a bound.
CAUGHT: by re-running the solve on a copy of the block after E-279 had said the cause was not established.
FIX: `pipeline/fullchain.sh` exports PYTHONHASHSEED=0 before any solve. Two runs with it on the same inputs were equal in every value but the seconds each window took.
RULE: a solve is run with its seed fixed, and by hand with PYTHONHASHSEED=0 in front of it. A difference between two paths of the season solve is given to the owner as level unless it is well past the printed tolerance.
TEST: `qa/verify.sh` I14d (`chain-fixes-the-python-hash-seed-before-any-solve`), with three mutations: the line gone, moved to the end, overridden later. It checks the script's text, not the running process.
REVIEW: two independent reviewers of the code. One added the limit, reasoned and not reproduced, that a solve stopped by its clock can still differ.

### E-281 · v110 · closed (one part open) · GitHub's gate went red on the evening block at qa/certainty 3n, which asked for the sign of a difference that 4,000 draws cannot tell from zero (25 Dec 2026)
WHAT: both gate runs on b1379a1 stopped at step 20: "Valdimarsson 3.04 against Kelleher 0.00: sign 0.024 against simulated -0.049". The local full gate, still running at the commit, met the same line. Nothing was published. No figure the page prints is involved: the pair exists only in the suite's census of team-mates.
CAUSE: 3n demanded that the calibrated mean keep the simulated mean's sign on every pair. Here the simulated mean is -0.049 with a standard error of 0.046. On the same block four other seeds of 4,000 draws give -0.079 to -0.145 and two of 40,000 give -0.101 and -0.110, and in all six the calibrated mean is below zero, as the rule asks. On the afternoon block all seven runs pass; on the evening one the suite's seed is the only one of seven that fails.
CAUGHT: GitHub's gate, and the local gate on the same tree.
FIX: the sign is demanded wherever the simulated mean is more than 3 of its own standard errors from 0 (60 of the 68 pairs tonight, and the check is red if it is half of them or fewer). On the others the call must be a coin flip in both directions, which was asked only for the worse-rated man before. The shift, the distance from zero and the two mutations are as they were.
RULE: a check on a simulated figure states the simulation's error, and never asks for a sign inside it. A commit that carries a new block waits for the local gate, or says plainly that it has not been through it.
TEST: qa/certainty 3n and a new check of the rule on made-up pairs; 181 of 181 (180 before). REVIEW: an independent reader found the change sound and one gap it opened: the census takes the bench's effect from the code under test, so an effect cut to whole points passed. A direct check on made-up scores and two mutations close it (184 of 184).
OPEN: on this pair the draws give about 0.29 points more than the edge charged (-0.10 and -0.11 against -0.39 and -0.40): the benchless draws score it above its rated gap, and the bench cancels out. So a true difference between 0 and about a fifth of the edge can still change sign under the shrink. It was a coin flip here; on a pair the draws can read, 3n goes red and needs a decision. Read it with E-244's open part before the GW18 block.

### E-282 · v110 · closed · a week fixed in GW18 stopped the chain: the never plan was left no week to plan before the GW19 wildcard (29 Dec 2026)
WHAT: `pipeline/fixed_week.cjs`, run with GW18 as the fixed week (Kinsky and Rogers out, Trafford and Gibbs-White in), exited 1 with `KeyError: (1, -1)` from `pipeline/solve.py`. The chain stopped at its FIXED_WEEK stage. No block was built from that run and nothing was published.
CAUSE: E-195 cuts the shifted solve's detailed window so that it ends before GW19, the week the late wildcard is built on: `min(8, W.index(solve.SET1_LAST))`. With GW18 fixed the shifted window starts at GW19 itself, the index is 0, and the solver was asked to plan no week in detail.
CAUGHT: by the stage's exit code, on the first run with a week fixed in GW18. Until then a week had been fixed only in GW8 and in GW10 to GW12.
FIX: the cut is at least one week (`max(1, ...)`). GW19 is then a solved week of the never plan, and `latest_wildcard.py` builds the wildcard from the squad the fixed week leaves, the case E-206 wrote for a GW19 inside the solved window.
RULE: a window cut by a subtraction is given a floor, and a script is run on the last week it can be given before it is relied on at a deadline.
TEST: `qa/plan_legality.cjs` E-282 reads the cut in the script's text, with one mutation (the floor taken out). It checks the text, not a run.

### E-283 · v110 · closed · a fixed week was the one printed week still picked by the first engine, and it benched both players bought for the week (29 Dec 2026)
WHAT: on the first clean run with GW18 fixed, the plan's GW18 started Verbruggen and Gomez and left Trafford and Gibbs-White, the two buys, on the bench: 54.41 expected points where the same fifteen fields 56.42, with Ødegaard as vice-captain where the house rule gives Tavernier. The eleven sent to the owner at 08:02 SAST came from the solver and was the right one; the page would have printed another. Not published.
CAUSE: `fixed_week.cjs` built the week in play with `src/engine.js` `bestXI` and `captainPick`, the app's first engine, which ranks on its own points figure and does not read the start chances typed in `pipeline/intel.js`. E-261 holds every other printed week to the best legal eleven of its fifteen on the plan's expected points and exempts a fixed week, which was read as the manager's own team.
CAUGHT: by reading the stage's one-line summary (54.41) against the eleven already sent (56.43 on the solver's figures).
FIX: the week in play is picked by `src/mc_engine.js` `bestXI` on the gameweek's expected points, the bench in its order, and the armband by `pipeline/certainty.cjs` `c1Arm`, as for every other week; the first engine is the fallback when the ported engine returns no eleven. The chain takes a fixed week from the environment (FIXED_IN, FIXED_OUT, FIXED_WHY, FIXED_WEEKS) after the second polish and before the free hit, and stops if the stage fails; with FIXED_WHY unset it runs as before.
RULE: a case exempted from a check is where the fault the check guards against can live, so the exempt case gets a check of its own. A figure the owner has been sent is compared with the page's before the page is published.
TEST: `qa/plan_legality.cjs` E-283: the script's text with two mutations (either call taken out), the place of the stage in the chain, the fixed week's eleven against the best eleven of its fifteen on the block, and one mutation of the block (a better player of the same position benched).

### E-284 · v110 · closed · the start-chance table put the two squads on the line-up pages' scale and left every player they could be sold for on the model's (29 Dec 2026)
WHAT: to 25 December the dated table in `pipeline/intel.js` listed the two squads, the plan's buys, the rival Draft rosters and the leading unowned players, wherever the two line-up pages and the model differed by 0.12 or more. The pages top out at 85% to 90% for an outfield player and the model at 98%, so a listed starter was marked down against an unlisted player of the same standing. A wildcard solve can buy anyone, and would have leaned away from the squad he holds for no reason in the news.
CAUSE: the table was built for weeks with no wildcard in play, where only his own players and a few targets were compared with one another.
CAUGHT: when the table was drawn up for the wildcard comparison of 29 December, before any figure went to the owner. Every figure sent that day was solved on the new table.
FIX: one rule for the whole pool: every player the game has not flagged is listed where the pages' mean is 0.05 or more from the model's rate (262 rows, generated by `retests/gw18_wildcard/xi_table.py`, not typed); GW18 is the pages' mean, GW19 and GW20 halfway to the model's rate; a flagged player keeps the game's figure; the players whose own dated news moves them off the rule are set by hand below the table, each with the direction and the report.
RULE: when the set of players a solve may choose from widens, every input typed for a part of the pool is typed for the whole of it or taken out.
TEST: none in the gate; the rule is in the comment above the table. OPEN: no past copy of the two pages is on file, so the rule itself has not been scored against results.

### E-285 · v110 · closed · the GW18 report gave what the two transfers gain and not what they use up (29 Dec 2026)
WHAT: the report sent to the owner at 08:02 SAST on 29 December said that Trafford and Gibbs-White for Kinsky and Rogers add 0.9 expected points in GW18 at no hit. It did not say that using both free transfers tonight leaves one saved transfer after Friday's wildcard where holding them leaves three.
CAUSE: the six-week totals had been compared before the report (366.05 with the two transfers, 365.94 without) and read as level, and only the gain was written down.
CAUGHT: on reading the report again against the solves after it had gone.
FIX: told to the owner in the next reply, about 08:22 SAST, with both six-week figures.
RULE: a move is sent with what it uses up (a free transfer, a chip, money in the bank), also where the model has the two sides level.
TEST: none; it is a rule for the report.

### E-286 · v110 · closed · the first plan of two weeks with a fixed first week: nine page checks red and one that stopped the suite, every one a fixture (29 Dec 2026)
WHAT: on the GW18 block (GW18 fixed with two transfers, then the wildcard in GW19) `qa/components.cjs` stopped at RW1 with a TypeError and, once past it, read 803 of 812: A-TabPlan (plan-price and plan-week-tb not rendered), BB5, three BB6 lines, BB7, SOL2, SOL3 and SOL11. The page was right in each case. Nothing was pushed or published on the red suite.
CAUSE: E-242's class, five fixtures that had not met this plan. (1) RW1's mutation swapped the first bar with the third and planted its whole number on the second week; a plan of two weeks has no third bar. (2) The moves world was built only when the plan opened without a transfer. This plan opens with two, neither buy under rise pressure, so the price watch had nothing to draw; and on the day's market no fit player under rise pressure costs as little as a bench player of his position. (3) The Bench Boost world planted its week on the last week after the first that is free of a chip, and there is none; it also kept the mark of the fixed week, under which the armband stays as written, so BB5's defender stayed captain. (4) BB6 read a week's line by its opening words, and a fixed week's line opens with its own. (5) The second-view world was built on the plan as shipped, and a fixed week is never tie-broken, so it took no tie-break.
CAUGHT: by the quick set on the first build of the block, before the gate (E-278's rule).
FIX: in the suite only. RW1 swaps the tallest and the shortest of the bars there are (one bar: its height halved) and plants its whole number on the second week, or the only one. The moves world is also built when the shipped first week draws no price watch, and its planted swap may sell an outfield starter who wears no armband. The Bench Boost world and the second-view world drop the mark of the fixed week, as the moves world always has, and the planted Bench Boost takes the last week in its chip's place where no later week is free. BB6 reads both forms of a week's line. What a fixed week does is asserted on the block itself (FX1, with its mutation): it keeps the eleven and the armband it was given through the armband rule and the second view.
RULE: a fixture that plants a state says what it does when the plan has two weeks, or one, and when its first week is fixed. A world built to show a panel is built whenever the shipped block does not show the panel, not only when the block has the shape the fixture first met.
TEST: `qa/components.cjs`, FX1 and its mutation. The restated checks keep the mutations they had, but for RW1, whose planted swap is a new one: the tallest and the shortest bar change places with their recorded heights, so only the proportion rule can catch it.
CLOSED FOR THE ONE-WEEK PLAN (30 Dec 2026): `plantBenchBoost` keeps a one-week GW19 wildcard and adds a constructed GW20 for the Bench Boost world. BB6-E286 cuts the shipped plan to that one week and holds the first week's fifteen. `qa/components.cjs` 855/855 on this branch. The GW19 block itself is still Thursday's.

### E-287 · v110 · open · the page says the FPL cup is not scheduled; it has started and he is out (29 Dec 2026)
WHAT: the Forecast tab's cup line reads "The FPL cup is not scheduled: FPL has published no start week, qualifying rule or draw". The game's entry feed read on 29 December lists one cup match for him: gameweek 17, the game's "Round of 4194304", lost 65 to 81 to entry 4246712. The cup is a knockout, so he is out. The owner was told in the report of 29 December; the page still prints the old line.
CAUSE: `data/fetch_live.cjs` reads the cup's schedule from the game's settings (`cup_start_event_id` and its three neighbours), which were still empty on 29 December, and the entry's `leagues.cup` status, also empty. The matches themselves are in `leagues.cup_matches`, which nothing reads.
CAUGHT: by reading the entry feed against the page while the GW18 moves were set.
FIX: none yet. `fetch_live.cjs` should carry the entry's cup matches (gameweek, both scores, the winner, the round's name; entry ids only), `validate_live.cjs` should know the field, and `pipeline/forecast.cjs` should say that the cup has started and where he stands, or that he is out, before it prices a round.
RULE: a sentence that says something has not happened is checked against every place the feed could show that it has.
TEST: none yet; the fix brings a check on a planted cup match and its mutation.

### E-288 · v110 · closed (one part open) · the ledger's settlement check met the last week of a month: December's first-place rows fell due and it read them as left unscored (29 Dec 2026)
WHAT: on the GW18 block `qa/calibration.cjs` read 116 of 121: the check that scoring a finished week settles every row due, its two planted states and two of its mutations. The fixture's finished week is the block's next gameweek; GW18 is the last week of December, so the 48 first-place rows of December (six leagues, rivals held and with chips, drawn and calibrated, under two hashes) fell due in it for the first time. Their settlement needs the league's month table, the fixture's block carries none, and `fill()` left them open, as `score_ledger.cjs` says it will. The check asked for an outcome or a void on every row due. Nothing was pushed on the red suite.
CAUSE: E-193's class, a rule written for the states the fixture had met. A row that waits on data the block does not carry was not one of them, though the summary already counts such rows ("past their week that the block cannot settle").
CAUGHT: by the full local gate on the GW18 block, at its ninth suite.
FIX: in the suite only. A month row that is due waits, with no outcome, no void and no stamp, while the block carries no table for exactly its month, and is in neither of the summary's counts; a waiting row that carries any of the three is a fault of its own ("waited"). Once the block carries the table the row settles like any other. The two planted waiver states carry a planted month table and ask that no row of that month waits where its league is on the block; a row of an earlier month, or of a league the block does not hold, may wait there (E-291). Both month states are planted in every run, the one without a table on a copy of the block with every month table taken off (a month row is planted when the day's ledger holds none due), with three mutations: a waiting row given an outcome, a row left open under its table, and a copy of the ledger that settles the month from the league's overall place.
RULE: a check that says every row due is settled names the rows that wait on data the block may not carry, and plants the block with and without it.
TEST: `qa/calibration.cjs` part (j), the two new lines and the restated three.
OPEN: no stage writes a league's month table (`classic.leagues[].month`). `data/fetch_live.cjs` does not read the game's month standings and `pipeline/bake.js` does not carry them, so December's rows in the committed ledger (420 of them, due at GW18) will wait for good and the scorecard will never show how the December chances did. To settle them the fetch must read each league's standings for the month once its last gameweek is finished (the game's league feed takes the month's phase number), for the leagues the month's forecast names, and write `{from, to, rank}`. Due with the GW19 block, the first after GW18 ends.

### E-289 · v110 · closed · four chain runs on a clone without git history: the calibration record could not take in GW17, and only the gate said so (29 Dec 2026)
WHAT: the Claude Duet task's clone of the repository was shallow. The chain's refit stage finds each newly finished deadline's block in git (E-234); with no history it takes the later origins from the committed record and says so in its own log, where nobody reads it. So every chain run of the morning of 29 December kept the record of GW3 to GW16, and the certainty figures on those blocks were calibrated without GW17. `qa/certainty.cjs` caught it at the full gate (record, shape and record, cover), an hour after the first run. Nothing was published; the moves sent to the owner at 08:02 and 08:22 SAST rest on expected points and the solver, not on those figures; the certainty figures in the report that follows the publish are the corrected run's.
CAUSE: the hand-over's steps say "a clone of this repository" and never that it must have its history; the stage's fallback is right for a checkout without history and silent in the chain's own output.
CAUGHT: by the full local gate, not by the chain and not by the quick set.
FIX: the clone was given its history (`git fetch --unshallow origin claude/project-thread-bu56wk`), the block was restored and the chain run again: the record now holds GW17 (its origin is b1379a1, the evening block of 25 December). `pipeline/fullchain.sh` prints the stage's own sentence as a warning under CERTAINTY_CAL when that stage ran without git history or left a finished gameweek out of the record (four sentences of `pipeline/certainty_cal.cjs`), and the hand-over's workspace step asks for `git rev-parse --is-shallow-repository` to print false before the chain. The warning does not stop the chain: the moves must not wait on the record.
RULE: a stage that falls back says so where the run is read, not only in its own log. A new machine's clone is checked for its history before the first chain run.
TEST: `qa/plan_legality.cjs`, the E-289 line: the warning sits under the stage, carries the stage's four sentences as they stand in its source, does not exit, and is missed when taken out.

### E-290 · v110 · closed · the return-date check asked the day's data for a week after a return; with one week left in the Classic window there is none (29 Dec 2026)
WHAT: the full local gate on the GW18 block ended with one real red, `qa/mc_projections.cjs` 14 of 15: "every flagged player with a return date after the GW18 deadline is out before it and back after it (22 players, 21 weeks out, 0 back)". No player's availability was wrong. Nothing was pushed on the red suite.
CAUSE: E-193's class. As proof that both branches had been walked the check asked for at least one week before a return and one after it, in the day's data. The walk ends with the Classic window (`CFG.classicEnd`, GW19 until the second set of chips opens). On the GW18 block one week of it is left, and no week of it can lie after a return that falls after the next deadline; on the GW19 block the walk would be empty.
CAUGHT: by the full local gate, at step 30 of 42. The suite is not in the quick set.
FIX: in the suite only. Every week the data does hold must be right, and the three states (out, the straddling week at 0.75, back in full) are planted in every run on a made-up player with no override, on the two gameweeks after the next one; the same four figures read against a rule with no straddling week must be caught.
RULE: a check proves its branches on planted cases, never on what the day's data happens to hold.
TEST: `qa/mc_projections.cjs`, the restated line (15 of 15).

### E-291 · v110 · closed (four parts open) · an independent read of the day's code and test changes: no blocker, twelve findings (29 Dec 2026)
WHAT: before the GW18 block was pushed, a reader with no part in the work went over the diff of `pipeline/fixed_week.cjs`, `pipeline/fullchain.sh`, `pipeline/plan.cjs` and the three test suites against E-282 to E-289. It ran no suite. It found no blocker, six points to fix and six minor ones.
TAKEN, each in the commit that carries this entry:
- The two planted waiver states of E-288 let any month row wait. They now refuse a waiting row of the planted month whose league is on the block.
- E-288 said both month states were planted; the one without a table was the block as it came, and would have gone red on the first block that carries a table. It is now a copy of the block with every month table taken off.
- E-283 held the fixed week's armband to the house rule by a text check only, and the app passes a fixed week through untouched. `qa/plan_legality.cjs` now reads every fixed week's captain and vice on the block against the house rule, with a mutation.
- RW1's planted fault for a plan of one bar moved the recorded height with the drawn one, so the rule had nothing to find: a false red waiting for the GW19 block. The recorded height is left as it was.
- `FIXED_IN` or `FIXED_OUT` given without `FIXED_WHY` fixed nothing, in silence. The chain now refuses it before anything is pulled (exit 2), tried for real.
- The chain's warning of E-289 covered two of the calibration stage's four sentences. It now prints whichever of the four the stage wrote, and the test ties them to the stage's source.
- E-286's line on mutations, corrected above.
OPEN:
- **The page still calls the GW19 wildcard his rule.** Taken 30 December: the Plan tab already said "selected plan" on this branch; `pipeline/partm.cjs` now says the same, and `qa/components.cjs` refuses "(your rule)" in Part M and in that source. Fixed-week lines and the 30 November free-hit line still say "your rule" because those are still his rules.
- A month row that is due waits without limit (E-288's open item): nothing in the gate goes red if the month table is never fetched. A bound belongs with that fetch.
- `pipeline/fixed_week.cjs` falls back to the first engine without a line in its output if the second engine throws. The new armband and eleven checks would catch a worse result at LEGAL.
- The fixed week's eleven is picked on unrounded points and checked on points rounded to three decimals; a near-tie could stop the chain at LEGAL on a correct eleven.
- The new chain checks of `qa/plan_legality.cjs` do not run under its reference options, and FX1's mutation proves the armband half of its claim only.
RULE: a day's test restatements are read by someone who did not write them before the block is pushed.
TEST: `qa/plan_legality.cjs` (the three E-291 lines), `qa/calibration.cjs` part (j), `qa/components.cjs` RW1.

### E-292 · v110 · closed · the page never carried the host's search description; every publish since the first went out without it (29 Dec 2026)
WHAT: the host's rules for a page ask for a plain description in a `claude:search` meta right after the title, and ask every edit of a page to add it where it is missing. The built page had none, on this build and on every one before it. Nothing on the page was wrong for it; the rule was not met.
CAUSE: the publish step in the hand-over lists what to send and what to read back, and never said to read the host's page rules again before a publish. They were read on 29 December because the publish came from a new session.
CAUGHT: at the publish step of the GW18 block, before anything was sent, by reading the host's guide and then the head of the built page.
FIX: `build.cjs` writes the description after the title: four sentences, 418 characters, on what the page is and how it looks, with no name, id or figure in it, because the page is public and every viewer can read it. The second full local gate, six minutes in, was stopped for the change and started again on the new build.
RULE: the host's page rules are read before every publish, and the head of the built page is read against them.
TEST: `qa/verify.sh` I18b (38 of 38): one description, after the title and inside the first 8 KB, two to four sentences, under 600 characters, no digit and none of the manager's own names; five planted faults (removed, doubled, a digit, one sentence, his team's name) each go red.

### E-293 · v110 · closed · GW17 opened the promotion gate for player xG; the panel's sentence and the browser check still said nothing had passed (29 Dec 2026)
WHAT: GitHub's gate on 35a487f went red on both runs at `qa/smoke.cjs`, 100 of 101: "F5-the-tournament-panel-carries-the-ninth-model-and-promotes-nothing". With GW17 closed the tournament has 16 transitions; player xG led 8 of them and the last two in a row, so it clears the shared gate (three scored, three led, the last two led in a row), the first model to do so. The panel's Promotable line followed the engine and said "yes". The sentence under the table still read "it promotes nothing: the shared gate wants 3 scored transitions, 3 of them won and a 2-gameweek hold-out, and there are 16", and the line below it "Eight models score the next gameweek ... Promotion needs three transitions ahead, so the leader here drives nothing yet": a count typed for the first weeks of the season, on a table of ten models. The check asked for "not yet" and for every model's gate to be shut.
CAUSE: E-084's class, twice. The page stated the gate's verdict for the one way it had ever gone; the check held the day's state as a fixed fact. Neither had been run on a state with a gate open, because the season had not produced one.
CAUGHT: by GitHub's gate, in the browser suite that cannot start in Claude Duet; the local gate could not have seen it. The six browser steps after it were skipped, so they were not read on that commit.
FIX: `src/ui.jsx`: `tourGateText(tour, leadRow)` writes the Promotable line, the sentence and the closing line from the engine's own gates. With no gate open: the leader, its count and the engine's own reason. With one open: each model that cleared it with its count, and that this promotes nothing, because no tournament model is wired to the plan and that switch has not been built or tested; and whether the same gate read on CRPS has been cleared. The count of models is the table's own. Nothing in the plan changes: the tournament's flag is read by the page and by one notes line in `pipeline/weekly.cjs`, and by nothing that solves. `qa/smoke.cjs` F5 follows the engine's verdict both ways.
RULE: a sentence about a gate is written from the gate, and is proved on a state with the gate open and on one with it shut before the season produces either.
TEST: `qa/components.cjs` TG0 to TG8 (825 of 825), with no browser: made-up gates with none, one and two open and with nothing scored; the rendered panel against the engine on the day's data (gate open) and on the same data cut back to three gameweeks (no gate can be open); four planted faults, among them each panel judged against the opposite verdict. `qa/smoke.cjs` F5 restated; it runs on GitHub only.

### E-294 · v110 · closed · the new gate-text function printed "undefined" on made-up input; the fuzz suite is not in the quick set (29 Dec 2026)
WHAT: the full local gate on f717ccd ended with one real red, `qa/mc_full.cjs` 407 of 408: "P07 no returned string ever contains undefined/NaN/[object Object]", 5 of 3,000 calls, all on `tourGateText` (E-293's function): given a leader with no name and no count it wrote "undefined leads the table and led undefined of the 0 transitions". The page never calls it that way; the suite calls every top-level function with junk, and the function was written for the engine's own shapes only. GitHub's two runs on f717ccd carry the same red at the same step; their browser suites before it were green.
CAUSE: a top-level function was added and proved on the quick set, which does not hold the fuzz suite. E-290's cause, a suite outside the quick set, met again on the same day.
CAUGHT: by the full local gate, at step 41 of 42, before anything was published.
FIX: `tourGateText` is total: a name that is not a non-empty string prints as "A model", a count that is not a finite number as 0, a reason that is not clean text is dropped, and anything that is not an object is read as nothing.
RULE: when a top-level function is added to `src/ui.jsx`, `MC_ITERS=3000 node qa/mc_full.cjs 3000` joins the quick set for that commit (about two minutes), and the function's own suite tries junk in every argument.
TEST: `qa/components.cjs` TG4b (826 of 826): thirteen kinds of junk in either argument, 169 pairs, none throws and none prints undefined, NaN or an object; `qa/mc_full.cjs` 408 of 408 on the rebuilt page.

### E-295 · v110 · closed · E-294's cause was written wrong: the hand-over's quick set does hold the fuzz suite, and a shorter set was run (29 Dec 2026)
WHAT: E-294 says the new function was "proved on the quick set, which does not hold the fuzz suite". The hand-over's step 9 has listed `node --stack-size=4000 qa/mc_full.cjs 3000` in the quick set since before that day. What was run before f717ccd was pushed was a shorter set (components, verify, privacy, no_frozen, visual, parity and two builds), chosen from memory of the page-reading suites, and the fuzz suite was not in it. E-294's rule and the sentence then added to step 9 repeated what the step already said.
CAUSE: the quick set was run from memory and not from the hand-over's list; the entry was then written without reading that list either.
CAUGHT: minutes after d6e5bea was pushed, when the hand-over's step 9 was opened to add E-294's rule and the suite was found in it.
FIX: records only. E-294 stands above as written, because this ledger is append-only; its cause is the one given here. The repeated sentence in step 9 is replaced by one that says to run every suite in the list before every push.
RULE: the quick set is run from the hand-over's list, read at the time, and an entry's cause is checked against the file it names before it is committed.
TEST: none in code; the hand-over's step 9.

### E-296 · v110 · closed · the GW18 pair was not priced again when the owner asked for five free transfers in February (29 Dec 2026)
WHAT: the two GW18 transfers (Trafford and Gibbs-White for Kinsky and Rogers) were chosen that morning on GW18 and GW19 points alone, which gives a kept transfer no value. At 13:54 SAST the owner added that the wildcard squad should still leave five free transfers for February. Under that aim a transfer not used before the wildcard carries through it (a wildcard week keeps the count) and is worth 0.87 expected points in January on the forecasts of the 07:10Z block (`handover/gw19-plan/wc19.py`, the fifteen locked, no decay, no friction, five held for GW24: 569.90, 570.77 and 571.38 over GW19 to GW27 for one, two and three free transfers at the GW19 deadline). The pair's moves gain 0.55 (the keeper) and 0.37 (Gibbs-White for Rogers) in GW18 on our figures; Solio Analytics' copy of 11:52Z has Rogers ahead of Gibbs-White by 0.71.
CAUSE: the afternoon's GW19 work took the morning's pair as fixed and did not price it against the new aim.
CAUGHT: by the owner at about 17:40 SAST: "Remember that we are using the WC before GW19 deadline so is it wise to use a FT on a goalkeeper? Does it maximise points for GW18".
FIX: every one-move and two-move change to his fifteen was scored for GW18 on the page's engine (90,524 pairs; the dictated pair 56.42, the best found 56.52, which sells a player the wildcard keeps), and the kept transfer was priced on the wildcard model. He was told before the lock: the keeper move stands, the Rogers move is the one to hold, and why. The page's card was left as it was: it belongs to the GW18 task, and no gate could finish before the lock.
RULE: when the owner adds an aim, every move already dictated is priced again against it before the next report, and a transfer spent before a wildcard is priced as a transfer, not as free.
TEST: none in code; the two commands are in this entry.

### E-297 · v110 · closed · a kept transfer was valued at the top of its range, and the Draft eleven was not given after the squad changed (29 Dec 2026)
WHAT: two faults in the reply of about 18:00 SAST on the GW18 transfers. (1) It said a transfer kept through the wildcard was worth about 0.9 points in January, and a second one about 0.6; E-296 above records 0.87 as its worth. That figure is one solve at one setting, and its whole gain is one move (N.Jackson for Isak in GW23, for one week). On the plan's own settings (decay 0.95, friction 0.6 a transfer) the same kept transfer is worth 0.22; with that one buy barred, 0.04; never used in January, nothing, because both paths reach GW24 on the cap of five. (2) It said the Draft side needed nothing done. His Draft squad had changed at 13:29Z (Mainoo and Murillo signed), the page's GW18 eleven is built on the 07:10Z squad, and no eleven had been worked out on the squad as it stood.
CAUSE: (1) the worth was reported from a single run, with no second setting and no run with the deciding move taken out. (2) the Draft line was written from the transaction feed alone.
CAUGHT: (1) by one of six independent readers set on the advice straight after it was sent (15:55 to 16:02 UTC), who ran the three solves again and added the other settings. (2) by reading the live Draft squad at 15:56 UTC while they ran.
FIX: he was told both at about 18:10 SAST, before the lock. The kept transfer was given as a range from nothing to 0.9; the advice stayed the keeper move alone, called close, with the page's two moves named as a fair choice. The eleven on the live squad was given (43.32 against 42.67 for the block's squad), with one optional signing priced for both weeks. E-296's figure is corrected here, the ledger being append-only.
RULE: a worth read from a solve is told with its range: the plan's own settings, and the solve with its deciding move barred. A game is said to need nothing only after its eleven has been worked out on the squad as it stands in the game.
TEST: none in code. The runs: `S_LOCK=<the fifteen> GAP=0.00001 TL=70 HOLD=1 FT19=1|2 python wc19.py` with `DECAY=1 TAU=0`, with the defaults, and with `S_BAN=166`; the eleven from the engine's `bestXI` on the league's element-status feed.

### E-298 · v110 · closed · a Draft squad was matched to the app's players by the raw element id, in a script and in a brief to three readers (29 Dec 2026)
WHAT: at 17:22 UTC, 38 minutes before the GW18 lock, the owner asked for both starting elevens and bench orders. The script that worked out the Draft eleven looked his fifteen up in the app's player list by the Draft feed's element ids. Four of the fifteen carry a different id in the Draft game (Tzolakis 571 against 572, Silva 555 against 566, Elvedi 599 against 598, Ahoka 614 against 613), so it read four other players and printed a 3-5-2 of 38.55 in place of the 5-4-1 of 43.32. The brief sent in the same minute to three independent readers stated that ids are the same in the two games.
CAUSE: the rule was assumed, not read. The app's player list carries the Draft id as `did` and the pipeline joins through it; the scratch script did not, and the brief repeated the assumption.
CAUGHT: by the script's own print of both feeds' names beside each id, before anything was sent: four pairs of names differed. The Draft reader caught it on his own, joined through `did` and the feeds' player code, and reported the brief's premise as wrong.
FIX: the eleven was worked out again through `did` (15 of 15 matching on name, club and position) and by a separate enumeration of every legal formation. It matched the eleven given at 16:09 UTC, and that is what he was sent at 17:27 UTC. The game's record after the lock shows he set it. The news reader's Draft flags were read against the Draft feed's own records.
RULE: a Draft squad is joined to the app's players through `did`, or by name and club, never by the raw element id, and any script that joins the two games prints both names for every player it joins.
TEST: none in code. The join in the session's scratch script prints `draft#id name -> MC#id name` for all fifteen.

### E-299 · v110 · open · the GW19 plan's second money fallback costs 1.7 points where a bench swap costs under 0.1 (29 Dec 2026)
WHAT: the GW19 plan published on 29 December says: "If prices leave you 0.1 short, take Woodman for Balcombe; if more, Elvedi for Van Hecke." Elvedi for Van Hecke frees 0.6 and costs 1.72 points over GW19 to GW23 on the engine, because Van Hecke starts in GW20, GW22 and GW23. A shortfall of 0.2 is met by a 3.8 keeper for Balcombe (Steele or Palmer) at 0.00 on the eleven and about 0.08 with bench cover counted; 0.3 to 0.5 by adding Hughes for Ahoka, about 0.16 more. The first real cost is at 0.6 short.
CAUSE: the two fallbacks were single swaps tried by hand when the fifteen was chosen. No search over the bench was run for each size of shortfall.
CAUGHT: by the budget reader and the challenger of the evening's workflow on 29 December (about 1,650 legal single swaps scored on the live feed), after the owner said "Start plan".
FIX: he was told the corrected order at about 21:25 SAST the same evening. The page's line stays as published until Thursday's refresh, when the fallbacks are solved again on the new squad; this entry closes then. On 30 December the search itself was encoded: `pipeline/money_fallback.cjs` reads the committed block and `data/next_plan.json`, prices owned players at their selling price and buys at the block's live price, and for each 0.1 of shortfall up to 0.6 keeps the cheapest legal single or pair in points. No price is typed in.
RULE: a money fallback is searched, not picked: for each 0.1 of shortfall up to 0.6 the cheapest legal fix in points is found by search and published with its cost.
TEST: `qa/money_fallback.cjs` 18/18. It recomputes the search, refuses a 0.2 fix that loses more than a cheaper one, and catches the published line that jumps from 0.1 to Elvedi for Van Hecke.

### E-300 · v110 · closed · the records gave the nightly price change as about 01:30 to 02:30 UTC; the game changes prices at 00:00 UTC (29 Dec 2026)
WHAT: `fpl/HANDOVER.md` said prices move about 01:30 to 02:30 UTC, and the brief to the price reader on 29 December repeated it. The game's feed lists its change points (`game_config.settings.price_change_deadlines`: 30 December, 31 December and 1 January at 00:00 UTC), its help text says midnight UK time, and its list of 765 changes since 8 October stamps each one seven to nine seconds after 00:00 UTC (after 23:00 UTC while summer time ran).
CAUSE: the earlier figure has no source in the records. It was not read from this season's feed.
CAUGHT: by the price reader at 19:00 UTC on 29 December, confirmed by a second read of the feed at 19:22 UTC and of the change list.
FIX: the line in `fpl/HANDOVER.md` is corrected. The owner was given the time as 02:00 SAST. No advice had rested on the wrong time; it would have put Thursday's last look at prices after the last change point instead of before it.
RULE: a time the game publishes (a deadline, a waiver run, a price change point) is read from the feed, not from habit.
TEST: none in code.

### E-301 · v110 · closed · after a deadline the live checks compared the snapshot to the following week's is_next (29 Dec 2026)
WHAT: GitHub's `gate` on `codex/fpl-browser-resilience` (pull request 29) and on `grokbot/fpl-release-blockers` at 9cc4714 went red at `qa/verify.sh`, 35 of 38: `live-deadline-equals-events-is-next` (app deadline 2026-12-29T18:00:00Z against live is_next 2027-01-01T18:30:00Z), `live-next-event-matches` (live is_next GW19, snapshot next_event 18, app GW18) and `live-entry-3546875-points-and-rank-present` (live 996 then 1006 points against snapshot 984). Run locally, `qa/smoke_wk.cjs` had the same deadline red. The snapshot of 07:10Z that morning is a pre-deadline pull: next_event 18, deadline 18:00Z. After the lock the game marks GW18 is_current, unfinished, and moves is_next to GW19. Overall points then rise as matches are scored. The page and the snapshot still describe the week the block was built for.
CAUSE: the three checks treated live `is_next` and an unchanged overall-points total as invariants of every hour. They hold from a pull until the next deadline, and they do not hold from that deadline until the next full pull, while the week is in play.
CAUGHT: by GitHub's gate on every push after the GW18 lock, at verify.sh; the later steps were skipped.
FIX: `qa/in_play.cjs` names the window from the live events: the snapshot's next_event is live is_current, unfinished, its deadline has passed, and live is_next is the week after. In that window `qa/verify.sh` holds the app deadline to the in-play week's own live deadline, holds snapshot next_event to live is_current, and holds entry points and rank present with overall points not below the snapshot. `qa/smoke_wk.cjs` uses the same deadline rule. Outside the window the old equalities stand. `qa/run.sh` now runs `cup_results`, `month_standings` and `rollover` in the same places as `.github/workflows/gate.yml`.
RULE: a live check that reads `is_next` also names the in-play window, and in that window it reconciles against the week being played rather than skipping.
TEST: `qa/verify.sh` 38/38 on the GW18 in-play feed of 29 December evening; `qa/in_play.cjs` reports in-play for that feed.

### E-302 · v110 · closed · overnight prices moved while GW18 was in play; the live price check still asked for the morning snapshot (30 Dec 2026)
WHAT: GitHub's `gate` on 6185e3d went red at `qa/verify.sh`, 37 of 38: `live-prices-exact-for-every-squad-and-plan-player`. Seven plan players had moved a tenth overnight (Ødegaard, Havertz, De Cuyper, Calvert-Lewin, B.Fernandes, Vuskovic up; Evanilson down). The in-play deadline, next-event and entry checks of E-301 passed. The snapshot is still the 07:10Z pull of 29 December.
CAUSE: FPL changes prices at 00:00 UTC. A pre-deadline snapshot cannot carry the next night's prices, and the exact-match check treated that as a fault in the block.
CAUGHT: by GitHub's gate on the first run after midnight UTC on 30 December.
FIX: in the in-play window named by `qa/in_play.cjs`, `qa/verify.sh` still requires every squad and plan player on both sides and a live price in tenths; a snapshot/live difference is accepted only when it equals the same player's `cost_change_start` move on the live feed. Outside that window the exact match stands. A drift the season-change field does not explain still goes red.
RULE: during the week in play, a live price check reconciles overnight moves against the feed's own season change, and still fails an unexplained drift.
TEST: `qa/verify.sh` on the 30 December feed after the overnight change.

### E-303 · v110 · closed · after pull request 32 was squash-merged, GitHub's gate on main went red in the certainty suite: the historical forecast records were read from git ancestry that the squash had dropped (30 Dec 2026)
WHAT: Pull request 32 was green, then squash-merged into `main` as 71234fa. The fpl-gate run on that commit (52688056124) failed `qa/certainty.cjs` 164 of 170. The six reds were the record rules that re-derive issued origins, coverage, the adopted fit, the drift-alarm anchors and the E-234 git rule. The log said GW14 to GW17 had no engine block committed before their deadlines, the typed origins GW6 to GW13 were not the last block before their deadlines, the first engine block on the branch was for GW18, and the first committed `data/certainty_cal.json` was the fifteen-origin file rather than the first fit's seven. `qa` (the fitness app) passed. Forecast was skipped because the gate stops at the first red suite.
CAUSE: the records were derived from `git log` of `data/mc_data.json` on HEAD. A squash merge writes one new commit on `main` and does not keep the FPL branch as ancestors. `git show` of the old origin commits still worked on this clone because other branches held the objects; `git log --before=<deadline>` from HEAD did not, because those commits are not ancestors of `main`. The clone was not shallow (`fetch-depth: 0`). The same squash would also have made `qa/forecast.cjs` 11b and 11c fail once certainty was green.
CAUGHT: by GitHub's gate on 71234fa, then reproduced locally on `main` at 164/170 with the same six lines.
FIX: the issued origin blocks, engines and plans are committed under `data/origins/`, with the historical `data/certainty_cal.json` versions the anchors are read from. `pipeline/origin_store.cjs` reads git when the origin commit is still an ancestor of HEAD, and otherwise the snapshot. `pipeline/certainty_cal.cjs` and `pipeline/forecast_cal.cjs` use that store; their `--write` path refreshes the snapshots so a later squash still has them. The certainty and forecast suites keep every check: they read the snapshots when ancestry is gone, and they do not skip.
RULE: a calibration record that names a historical commit also commits the bytes that commit held, so a squash merge cannot drop the record.
TEST: `qa/certainty.cjs` 170/170 and `qa/forecast.cjs` 23/23 on the squashed `main` history; `qa/privacy.cjs` 25/25 over the snapshots.

### E-304 · v110 · closed · solver_smoke went red on §7.2 when the later stages finished before the watcher parsed its first copy (30 Dec 2026)
WHAT: GitHub's `gate` on `dot/fpl-qa-join-20261230-205a8cc` (run 52686270598) passed `qa/verify.sh` 38/38, then failed `qa/solver_smoke.sh` 6/7: "the output appeared before the run ended carrying the plan stage and no done flag (§7.2) — first seen 0.1 s before the end with keys at,done,draft,draftIfTaken,freeHit,hash,noWildcard,plan done:true". The finished file was a legal solve (plan total 121.07). The same smoke passed 7/7 on five local runs of the GW18 block, where the plan stage took 3–4 s and the later stages 0.3 s.
CAUSE: `pipeline/solve.py` still writes after every stage, then sets `done: true`. On this two-week window the plan took 1.1 s on the runner and the remaining stages 0.1 s. The watcher copied the file, then started a Node parse; by the time that first parse finished, the later writes had landed, and the check judged only that first parsed copy. A first copy that already carried `done: true` was treated as proof that no intermediate write had happened.
CAUGHT: by GitHub's gate on that branch, then read against `pipeline/solve.py`'s stage writes and five local smokes that did catch `plan` with `done` absent.
FIX: the watcher keeps sampling while the process is alive and passes when any copy taken in that window holds the plan stage and no `done` flag. It still fails if the file appears only after the run ends, or if every in-run copy already carries `done`. The parse is Python, so a look is not held up by Node startup. The check is not skipped and the 45 s limit is unchanged.
RULE: §7.2 is proved by observing a partial write while the solve is still running, not by requiring that the first copy the watcher happened to parse is that partial write.
TEST: `bash qa/solver_smoke.sh` 7/7; a solve that writes only the finished file still fails the §7.2 line.

### E-305 · v110 · closed · ownership and flags drifted while GW18 was in play; a full refresh was not yet allowed (31 Dec 2026)
WHAT: GitHub's `gate` on pull request 30 at 59b1a2d went red at `qa/verify.sh`, 36 of 38: `live-ownership-drift-within-1.5pp` (Evanilson 1.60pp) and `live-plan-player-status-and-chance-match` (Hill status a → d, 75%). The snapshot is still the 29 December 07:10Z pull. By 31 December morning Tavernier's ownership had moved 3.20pp. The manager's rule is one full refresh per gameweek, inside 24 hours of the deadline, and only after Draft waivers. That window opens 31 December 20:30 SAST.
CAUSE: ownership, status, news and chance keep moving after the deadline. The live checks compare those fields to the saved snapshot. A full chain refresh would also move `next_event` to 19 while GW18 is unfinished.
FIX: `data/refresh_players.cjs` reads the public Classic bootstrap and updates only ownership, status, injury news and chance of playing. It records `players_checked_at` and leaves `fetched_at`, prices, entry, picks, plan and projections as they were. Four players the game added after the snapshot (ids 692–695) are appended from the same public Classic and Draft bootstraps, with their league ownership rows, so `qa/smoke_wk.cjs` can reconcile the draft-id shift. `qa/refresh_players.cjs` holds the guards. The 1.50pp ownership gate and the status/chance match are unchanged.
RULE: during the week in play, a live ownership or flag drift is closed by the limited player check, never by loosening the gate and never by a full refresh outside the manager's window.
TEST: `node qa/refresh_players.cjs`; `bash qa/verify.sh` after the player check.

### E-306 · v110 · closed · official GW18 score feeds disagreed by one point while the week was unfinished (31 Dec 2026)
WHAT: On 31 December the entry endpoint reported 1040 overall and 56 GW18 points, matching the sum of live player scores. History and picks reported 1041 overall and 57 GW18 points. All ten GW18 fixtures had started, none was finished, and every one was `finished_provisional`. Pull request 29's in-play entry check required entry event points to equal the history row, so `live-entry-3546875-points-and-rank-present` went red on run 52904890977 even though the two checks that had blocked pull request 30 passed.
CAUSE: the official feeds can lag one another by a point while bonus is provisional. A check that requires every reading to be equal treats that lag as a wrong snapshot. A check that only asks for overall points to be present misses a live total that matches neither official pair.
FIX: `qa/score_recon.cjs` reconstructs the live GW score from the locked multipliers and `event/{gw}/live/`. History and picks must agree with each other. The live reconstruction must equal the entry event score or the history/picks score. A one-point lag between those two official pairs is named and allowed. A live total that matches neither pair, a history/picks split, or overall points below the snapshot still fails. A full refresh would rewrite the snapshot from the same disagreeing feeds and would not make them equal.
RULE: while a gameweek is unfinished, official score feeds are reconciled in pairs; a lag between pairs is named, and a figure that stands with neither pair goes red.
TEST: `node qa/refresh_players.cjs` (agreeing feeds, both lag directions, live matching neither pair, history/picks split, overall below snapshot); `qa/verify.sh` `live-entry-3546875-points-and-rank-present` on the live GW18 feeds.

### E-307 · v110 · closed · the completion pass recorded the post-deadline gate on 9cc4714 as three expected live reds (30 Dec 2026)
WHAT: Before the review base moved, GitHub's `fpl-gate` on `9cc4714` (run 52613730674) and on `cursor/fpl-complete-c1ba` failed at `qa/verify.sh` 35/38 on the three live checks later named in E-301. The completion pass left those checks unchanged and did not invent a live snapshot. E-286's one-week fixtures, E-291's GW19 label, and E-299's search were finished on this branch. Nothing was published. This entry was written as E-305 on the completion branch; `main` had already used E-305 for the in-play player check, so the merge renumbered it.
CAUSE: the GW18 deadline had passed and the committed block was still the morning pull.
CAUGHT: by reading the failed run's log, then by running the same suites locally.
FIX: the later review-base commits E-301 and E-302 reconciled those live checks for the in-play window. This branch now carries that reconciliation. An unexplained drift still goes red.
RULE: after a deadline, a live check names the in-play window. A red anywhere else is a real red. Never loosen a check to make the gate green.
TEST: `qa/verify.sh` and `qa/smoke_wk.cjs` after this merge.

### E-308 · v110 · closed · the preview kept showing matches in play after losing connectivity (29 Dec 2026)
CAUSE: The fixture card listened for a connection returning but never handled a disconnect. A pending request could keep the old reading on screen and block the reconnect request. This entry was written as E-306 on the completion branch; `main` had already used E-306 for the official-score reconciliation, so the merge renumbered it.
CAUGHT: Chromium on the built page, with a stalled fixture response and a simulated loss of connectivity. The previous count stayed visible and the offline check timed out.
RULE: Clear the reading and abort the request on disconnect. Suspend polling until retry or reconnect. Only the current request may update the card. A hidden tab refreshes on return.
TEST: `qa/rollover.cjs` stalls a refresh, simulates disconnection and reconnection, and checks that one fresh response replaces the old match count while the plan stays locked.

### E-309 · v110 · closed · the first plan of one week stopped the chain at LEGAL: three mutations that needed a second week (31 Dec 2026)
WHAT: on 30 December at 14:43 UTC and again on 31 December at 06:49 UTC the chain ran LIMITS to PLAN clean on a fresh GW19 block and stopped at LEGAL: "FAIL mutation: a second wildcard goes red on 'each chip is used at most once' — could not build the mutation", then a TypeError at the hit-count mutation (`c.plan.weeks[1].hits`). Behind the crash a third line was red: "a 'latest' wildcard moved to the first week goes red". The plan itself was legal: GW19 alone, the wildcard week, nine moves. Nothing was pushed or published on the red stage, and the owner was told on 30 December that the page could not be updated yet.
CAUSE: E-242's class, the one E-286 left open for this week. The first set of chips stops at GW19 and GW19 is now the next deadline, so the plan has one week. (1) The second-wildcard mutation relabels the plan's first chip-free week and there is none. (2) The hit-count mutation moved the count on the plan's second week and there is none: a crash, not a red line. (3) Moving the 'latest' wildcard to the first week of a one-week window changes nothing, so the rule it tests could not refuse it.
CAUGHT: by the chain's own LEGAL stage, twice; the third line only once the crash in front of it was gone.
FIX: in `qa/plan_legality.cjs` only; no check is skipped or loosened. (1) Where the plan has no chip-free week beside a wildcard, the second wildcard is planted and the label says so: two chip-free weeks are each given one, or a copy of the last week is added one gameweek later and both carry one. Only 'each chip is used at most once' is read, the true plan must pass it, and the detail must name the wildcard. Where no later gameweek exists it is a named skip. (2) On a one-week plan the first week's hit count is moved, and the label says so. (3) On a one-week window the wildcard is taken out of the only week, which the same rule (exactly one wildcard, in the last week) must refuse, and the label says so.
RULE: E-286's, restated for the suite that guards the chain: a mutation says what it does when the plan has one week. A mutation that cannot be built is planted or is a named skip; it is never a red line on a correct plan and never a crash.
TEST: `node qa/plan_legality.cjs --plan=data/plan.json` on the one-week block of 31 December: 71 of 71, two named skips (the two the suite already had for a one-week window). On main's committed two-week block: 80 of 80 before and after, the two outputs identical byte for byte. Each of the three rules was then switched off in a copy of the suite (the chips-once rule always true; the hits rule always true; the one-wildcard-in-the-last-week condition removed): each time the suite went 70 of 71 and the one red line was that rule's mutation.

### E-310 · v110 · closed · a one-week plan that opens with the wildcard: five page checks and one certainty check red, and a timing line that offered a week that does not exist (31 Dec 2026)
WHAT: on the rehearsal GW19 block (one planned week, the wildcard week) `qa/components.cjs` had five red lines and `qa/certainty.cjs` one, besides the four that only wait for GW18 to finish. One was the page's own fault: the Plan tab printed "Play it later, best week a later week: 62" although GW19 is the last week the first wildcard can be played, and Part M would have said the same.
CAUSE: E-286's open part. (1) The "later" solve has no later week in GW19, so it is the plan that never plays the chip, printed under the wrong name. (2) The route check always wanted "gameweeks". (3) The drawn-views group asked for two planned weeks though it needs one, and returned before 60-odd checks. (4) `plan-fb-week` is drawn only in a transfer week, and no fixture planted one; for the same reason the chip-week checks of E-239 held neither transfer state on a wildcard day. (5) A planted December plan inherited the day's Wildcard in the race's chip list. (6) The certainty rule knew the Draft head-to-heads as given sides and not the Classic ones added with the weekly matches (E-259).
FIX: `src/ui.jsx` and `pipeline/partm.cjs`: in the last week the chip can be played the line says so and weighs playing it against losing it. `qa/components.cjs`: the word follows the count; the drawn views run from one week; a transfer week is planted in the app's own weekly block for one render; the planted plan brings its own chip list. `qa/certainty.cjs`: Classic head-to-heads are held to the given class.
RULE: a comparison is printed only where both sides exist. A page state the day's block does not have is planted, so each state is held on every block.
TEST: `qa/components.cjs` and `qa/certainty.cjs` on both blocks: the two-week block 868/868 and 170/170; the one-week block 849/853 and 174/174, the four red ones being the SURVIVOR pair and the E-229 pair, which read a gameweek still in play. New: `E-310-the-timing-line-offers-a-later-week-only-where-one-exists` with its mutation (the old sentence is refused), and `E-310-plan-fb-week-is-drawn-in-a-transfer-week`. The fixes were not read by a second reviewer.

### E-311 · v110 · closed · the first block made after GW18 closed: ten checks red on states their fixtures did not hold (31 Dec 2026)
WHAT: on the rehearsal block of 31 December, 13:31 UTC, `qa/calibration.cjs` read 114/123 and `qa/components.cjs` 855/857. Eight of the nine calibration lines and both component lines were fixtures; the ninth is E-312's.
CAUSE: E-193's class. (1) The ledger part finishes "the next gameweek" on a copy of the block, which holds no Classic row for a week still to come and passes no matchup feed, so the overall points, the overall rank and the first two Classic head-to-head rows stayed open. (2) The league-table check swaps the manager with the team in 3rd, and two teams level on 2nd leave no 3rd. (3) The backup mark on a claim line is drawn only where the list holds a backup; a list decided by hand may hold none.
CAUGHT: by a full rehearsal in a separate working copy, before the day's block was built.
FIX: `qa/calibration.cjs` plants the finished week's Classic row and a won match for every Classic match row due. `qa/components.cjs` swaps with the team just above where nobody holds 3rd, and plants a backup on the pre-run copy that already plants the "costs later" mark. No check is skipped or loosened.
RULE: E-193's: a fixture plants the state it asserts on. A refresh with a deadline behind it is rehearsed end to end first.
TEST: on the rehearsal block, calibration 123/123 and components 857/857.

### E-312 · v110 · closed · the forecast ledger would have carried the manager's name, and a wildcard was set against itself but for one bench player (31 Dec 2026)
WHAT: (1) the first Classic head-to-head rows named the two teams, and the manager's team name on the Classic game carries his own name; `data/forecast_ledger.json` is public. Never committed. (2) `c-wc-now` called the plan "likely" the better of two wildcards that field the same eleven, on a mean of 0.03 points, and moved with the seed by more than its own error.
CAUSE: (1) the row's target took the entry's label, where the Draft rows say his Draft team. (2) E-251 drops a path only when it is the plan to the last bench place.
CAUGHT: (1) calibration (f); (2) certainty 5. Both on the rehearsal block.
FIX: `pipeline/score_ledger.cjs` writes "your team". `pipeline/certainty.cjs` makes no entry for a path whose eleven, armbands and hits are the plan's in every week; a Bench Boost week carries its bench in the eleven, so it still tells sides apart.
RULE: a label from the game is not printed to a public file without asking whose name is in it. A call is made only where the two sides can score differently by choice.
TEST: calibration (f) and certainty 174/174 on the rehearsal block.

### E-313 · v110 · closed · the runway offered Play on a plan of one week, and a held fifteen was read against £100.0m (31 Dec 2026)
WHAT: on the rehearsal GW19 block `qa/smoke.cjs` read 95/101 and `qa/buttons.cjs` 9/10. The page's own fault: with one planned week the season runway drew a Play button with nothing to play through. The suite's: the squad check held the saved fifteen, bought in GW3, to £100.0m after price rises had taken it to £100.1m.
CAUSE: E-286's open part for the first; for the second, a budget rule for a new fifteen applied to one already held.
CAUGHT: by running the browser suites on the rehearsal block.
FIX: `src/ui.jsx` draws Play from two weeks up. `qa/smoke.cjs` plants a one-week and a longer plan, so both states are held on every block. `qa/buttons.cjs` holds the saved fifteen to what it costs today and any other to £100.0m, with shape and club limits as before.
RULE: a control is drawn only where it does something.
TEST: smoke and buttons on both blocks; new: `E-313-a-plan-of-one-week-draws-its-bar-and-no-Play`.

### E-314 · v110 · closed · a start chance read from the line-up pages outranked a flag the game had set since (31 Dec 2026)
WHAT: on the pull of 31 December, 18:49 UTC, the line-up table read on 28 and 29 December still gave eighteen flagged players the pages' chance to start in gameweek 19. Five of them were banned: Mings, Christie, Onyeka, Kamada and Andrey Santos stood at 23% to 92%. No such block was published: the table is read again with every block, and that habit was the only thing in the way.
CAUSE: a start chance on file is taken before the game's flag (`avail` in `src/mc_engine.js`), which is right for a chance set by hand on dated news. The table's own rule, "a flagged player keeps the game's figure", was applied when the table was made and never again.
CAUGHT: by reading the flags of the day's pull against the table on file, while the table was being replaced.
FIX: each table row carries `tab`, and the engine lets the game's flag stand over such a row. A chance set by hand has no `tab` and still outranks the flag. `qa/mc_projections.cjs` and one fixture in `qa/components.cjs` follow the same rule.
RULE: a rule that depends on the day's flags is applied where the flags are read, not where the list was typed.
TEST: `qa/bake.cjs` A7, on a copy of the block with the flag planted: the row stands for a player without a flag, gives way once he has one, and a chance set by hand stands either way; and every row from the pages for a gameweek still to come carries the mark.

### E-315 · v110 · closed · the page printed a one-week wildcard and a Draft signing that contradicted what the manager had been told (31 Dec 2026)
WHAT: on the first full GW19 block (18:49 UTC): (1) the front card and the Plan tab drew the solver's best fifteen for gameweek 19 alone, while the fifteen decided for the whole of January stood lower down with a note saying to follow that one instead. (2) The front card said "Sign Justin, drop Branthwaite", a quarter of a point in gameweek 19 that costs more than a point in gameweek 20, against the advice he had been sent. (3) After the waiver run the Draft plan still read as hypothetical, claims and all, on a block that held their results. (4) Once the January fifteen was the plan's own, the sentences written for two wildcard weeks were false of it: "Wildcard 1 in GW19 instead of GW19", "Waiting for GW19 costs about 2.2 points", "chasing January costs nothing, so it is a free choice". (5) On a fresh device the quick search started from the season's first prices, so it read a £98.8m squad as £97.5m and called a £99.2m fifteen "still affordable" against it.
CAUSE: (1) the solver's window ends at gameweek 19, where the first set of chips expires, so its wildcard is a squad for one week. (2) The rule of 30 November takes this gameweek's points first and counts no win chances. (3) E-308's part is written from the clock alone. (4) Those lines compare weeks, and here two fifteens share one. (5) `seedState` had no transfer record to read when it was written.
CAUGHT: by dumping every tab of the built page to text and reading it against the messages sent to him.
FIX: `data/next_plan.json` can say `"pin": true`: `pipeline/latest_wildcard.py` then makes that fifteen the wildcard's own, with its best eleven and armband, keeps the week's best beside it, and refuses by name a fifteen that is illegal, over the money or buys back somebody sold. `src/ui.jsx` (`pinnedFifteen`) says what it gives up this week and what both fifteens are worth over the weeks it was picked for. `pipeline/intel.js` can hold `signings` for a gameweek, decided by hand after the run; an empty list means sign nobody, and the Draft tab prints the date, the reason and the rule's own first pick (`recordedSignings` in `src/mc_analysis.js`). The Draft plan reports what landed when the block was pulled after the run. A fresh device takes the price he paid from the game's own transfer record.
RULE: the page gives one instruction for each game, and it is the one he was sent. Before a publish, every tab is read as text against the last message to him.
TEST: `qa/plan_legality.cjs`, `qa/bake.cjs` A7 and the `E-315-` checks of `qa/components.cjs`, each with its mutation; the pinned page is held under the 500-word gate.

### E-316 · v110 · closed · the three horizon solves wrote one file together and the plan stage refused it; a start override had no date; a hand-set signing lived in the built file only (31 Dec 2026)
WHAT: the chain's run at 20:10Z stopped at PLAN. `pipeline/plan.cjs` could not read `data/solver_horizons.json` ("Unexpected non-whitespace character after JSON at position 2191": two objects in one file), and `pipeline/logs/hz_gw.log` showed the gameweek solve failing on its rename of `solver_horizons.json.tmp`. The plan kept the hash of the earlier file, so LEGAL failed on "the plan carries the export hash". Nothing was published. The chain was run again from the same start and ended with EXIT 0 at 20:17Z.
CAUSE: `pipeline/fullchain.sh` ran `horizons.py season`, `month` and `gameweek` at the same time. Each reads `data/solver_horizons.json`, adds its own lens and writes the file back through one `.tmp` name, so one write could land inside another, and a lens could be lost when a later writer had read the file before the others wrote. The two earlier runs of the day did not clash, which is why a passing run did not show it.
FIX: `pipeline/fullchain.sh` runs the three horizon solves one after another, with a comment saying why. Also in this batch: Murillo's start override for GW19 (p 0.01, five yellow cards) carries its date in the reason, "(read 31 Dec 2026)", in `pipeline/intel.js` and `retests/gw19_refresh/readers_31dec.json` (A7 needs a dated reason). The Draft signing list is empty, nobody, in `retests/gw19_refresh/intel_31dec.py` and in `pipeline/intel.js` with the same reason. A signing of Justin for Murillo was set in the built file alone for a short while and reverted before the chain ran.
RULE: a file that several jobs read and rewrite runs one job after another. One passing chain run does not show that a shared write is safe. An edit to a generated intel block goes into its generator with the same text as the built file, so the next generation keeps it.
TEST: the full chain (EXIT 0 at 20:17Z); `qa/bake.cjs` 76/76 (A7, the dated reason); `qa/plan_legality.cjs` 73/73; `qa/components.cjs` 881/881 (E-217 with an empty signing list); `qa/smoke_wk.cjs` 55/55 (the Draft claims). The parallel write itself has no test: the sequential run is the fix.

### E-317 · v110 · closed · the solver's write check sampled a 0.1 s solve and failed on a file it had caught whole (31 Dec 2026)
WHAT: `qa/solver_smoke.sh` failed three runs out of three on the local full gate and on GitHub's gate on 09b5d04 (step 33, "the output appeared before the run ended carrying the plan stage and no done flag"). The solve took 0.1 s; the watcher looked at the output every 0.05 s, and its first look already held every stage.
CAUSE: the check assumed a look could catch the file between stages. The later stages now finish inside one look, so the first look held all of them. `pipeline/solve.py` does write after every stage, so the product was right; the observation was the fault. E-304 had already tried to fix it by looking for longer.
FIX: the solve runs unchanged through a small wrapper, written into the test's own temporary folder, which records each file solve.py moves onto the output path. The check counts those writes: at least two, the first holding the plan stage with no done flag, the last done.
RULE: when a process finishes faster than an observer samples it, count the process's own writes; do not sample them.
TEST: `qa/solver_smoke.sh` 7 of 7 after the fix, three repeats. A record set of one write, and a set whose first write is already done, both fail the new check.

### E-318 · v110 · closed · the gate's browser.py step found no Playwright for Python on two runs of one commit, after the install step had put it in (31 Dec 2026)
WHAT: on GitHub, the `browser.py (E5 phone render)` step failed on both gate runs of f865a7c with "Playwright for Python is not importable; the install step above did not take". On the older commit 09b5d04 one run had passed that step and the other had failed it. The install step had installed the same pin (1.63.0) a few minutes earlier in the same job. The cause was not found in the logs.
CAUSE: not established. The step imports with the same `python3` the install used; nothing in the gate uninstalls packages between the two. The failure is intermittent on identical commits, so it is the runner, not the branch's code.
FIX: `.github/workflows/gate.yml` prints the interpreter used by the step, and installs the same `package.json` pin once if the import fails there. If the import still fails, the step still fails by name. The browser suite itself is unchanged.
RULE: a check that depends on a package installed by an earlier step should install it itself, from the same pin, and say which interpreter it found.
TEST: the gate on the pushed commit; read the step's interpreter line in its log.

### E-319 · v110 · closed · the Command tab's full-page histogram moved past its tolerance after the GW19 plan (31 Dec 2026)
WHAT: `qa/browser.py` failed on the Command tab's full-page luminance histogram on the CI runner and locally (5.09 and 5.59 points against 4.5), dark and light. The screenshot read and looked right: the page is longer because it now shows the GW19 plan.
CAUSE: expected. qa/browser.py's own notes say that refreshed data and a deliberate change move the histogram and that `--write-baseline` re-records it.
FIX: `python3 qa/browser.py --write-baseline` on this container, then the suite again: 185 of 185. The new baseline is the only change in qa/browser.py.
RULE: a baseline is re-recorded only after the screenshot has been looked at and it reads right.
TEST: qa/browser.py 185/185.

### E-320 · v110 · the official entry and history can update at different times (31 Dec 2026)
CAUSE: During GW18 the entry score and total moved before the matching history and picks rows. A single snapshot could either report a false reconciliation failure or hide the newest score for hours.
RULE: Retry the pair once. Keep the release check closed on disagreement. Only show a separate provisional estimate when the player breakdown, locked XI, captain multipliers, deductions and prior total independently reproduce the newer figures. Expire it using the oldest mutable input, clear it on disconnect and never use it for plan or budget decisions.
TEST: `qa/in_play.test.cjs`, `preview/estimate.test.cjs`, `preview/private-check.test.cjs` and `qa/rollover.cjs`.

### E-321 · v110 · opponent checks could cross a refresh boundary (31 Dec 2026)
CAUSE: During development an old opponent request could populate a new board's cache or finish after its membership token expired. Paginated standings can also straddle updates.
RULE: Scope the cache to one board and recheck its validity on response. Validate membership and complete tables. A one-second publication difference requires independent identical repeat reads. Retire aged boards and withhold unavailable competitions.
TEST: `preview/opponents.test.cjs` checks rotation, expiry, incomplete pages and changed rows. `qa/rollover.cjs` exercises the private and offline planner on the built page.

### E-322 · v110 · the opponent planner bypassed the shared colour palette (31 Dec 2026)
CAUSE: Four inline colour values and a fluid font rule passed the browser layout checks but failed the visual audit.
RULE: Use the shared colour tokens and a verifiable type size. Run the visual audit alongside the phone layout checks.
TEST: `node qa/visual.cjs` covers all 57 visual checks. `qa/rollover.cjs` opens the planner at 320 pixels.

### E-323 · v110 · a fresh H2H table could arrive without its match schedule (31 Dec 2026)
CAUSE: The schedule response was over 20 minutes old while both tables were current. The browser correctly flagged missing schedules, but a check for the word “next” elsewhere in each report missed the missing opponent.
RULE: Revalidate a stale league page once in a shared five-minute window. Do not retry invalid headers or accept a stale replacement. Check the actual scheduled opponent in each competition.
TEST: `preview/cup-collect.test.cjs` covers a fresh replacement, two stale responses and an invalid age. A private live check recovered 73 fixtures including both GW19 matches.

### E-324 · v110 · weekly points and longer-term decisions can lead to different squads (31 Dec 2026)
CAUSE: A multiweek projection cannot identify the highest projected net score for an individual gameweek. A one-week Wildcard gain can reverse in the following fixtures.
RULE: Rank feasible strategies on weekly points after transfer costs. Show the chip expiry and a separate comparison over up to five weeks with the original cost counted once. Withhold transfer options when the squad or finances are unverified. Never treat a simulated percentile or a season high as an all-time record.
TEST: The weekly solver, plan, risk and preview tests cover legal lineups, deadlines, hits, conflicting chip windows, an outlook reversal, Draft isolation and independent evaluation draws. The rollover test changes the target and invalidates the fixture list in a phone viewport.

### E-325 · v110 · the offline benchmark shadowed a local binding (31 Dec 2026)
CAUSE: A history map shared a name with the later personal best variable. The static scope check flagged the ambiguous read.
RULE: Use distinct names for the lookup and the running best. Check the assembled copy as well as the sources.
TEST: The temporal dead zone check passes and the browser renders saved gameweek comparisons offline.


### E-326 · v110 · the independent audit missed forecasts on a pull request merge (31 Dec 2026)
CAUSE: Git simplified the path history on a merge whose first parent had the same tree. The independent audit lost the published GW6 to GW17 blocks while the calibration code found them.
RULE: Walk both parents with full history for each deadline query. Limit the search to commits reachable from HEAD and check the gameweek before using the result.
TEST: The merge fixture checks both sets of paths. Removing full history or widening the search to unrelated tips breaks the check. The proposed merge passed 178 of 178 certainty checks with the fix.

### E-327 · v110 · the January comparison depended on pre-deadline form (31 Dec 2026)
CAUSE: The saved season forecast ended at GW17. GW18 changed starts, flags and prices. The regular search also excluded popular players even for a points-only decision.
RULE: Reconcile the finished round against the private read model. Keep January free of hits, test opening-week and whole-month squads independently, and verify all fifteen again before presenting either choice.
TEST: All 2,980 refreshed player projections agreed with the isolated model. A conflicting form row, price change, unavailable player or locked sale cannot validate a saved option.

### E-328 · v110 · waiver targets and roster ownership need separate checks (31 Dec 2026)
CAUSE: The opponent planner needs all unowned players. A waiver also needs a fit eligible player in the correct market window. Reserving a fallback too early could displace a stronger first choice.
RULE: Keep ownership and eligibility separate. Refit the XI after each hypothetical signing, reserve all primary choices before alternatives and expire the queue at the waiver cutoff.
TEST: Collector, cutoff, processing, roster, backup uniqueness and conditional score tests pass.

### E-329 · v110 · January optimisation and the expiring Wildcard (31 Dec 2026)

The first-week comparison held the same squad for the whole month and could favour a different Wildcard. The owner wants the January total with only the expiring Wildcard used. The private preview now optimises five linked squads, spends Wildcard 1 in GW19, preserves free transfers on that deadline and rejects chips through the February phase. Browser replay verifies each squad, sale price, cash balance, transfer allowance, captain and total. A changed fixture, chip window or deadline invalidates the monthly comparison. The historical season record is unchanged.

Tests in preview/month-plan.test.cjs cover the exception, end of the lock, price discounts on repurchase, invalid squads, transfers, the calendar and solver bounds. Browser checks cover all three paths and five weeks, including the separate weekly view and Draft.

### E-330 · v110 · Draft responses could predate a new build (1 Jan 2027)

A cached response was less than ten minutes old but predated the saved roster. The reader rejected the whole Draft update. It now revalidates the affected feed once within the original timeout. It rejects a second stale response. A new snapshot inside the same five-minute window gets its own cache key. Tests in `qa/draft_opponents.test.cjs` cover both sides of the time boundary.
