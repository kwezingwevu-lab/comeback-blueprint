# pipeline/ — from the public feeds to the page

The pipeline turns the public Classic and Draft feeds into the one data block Mission Control ships,
and the solved plan beside it. Every stage is a file in this folder, runs from `fpl/`, writes one named
output and nothing else, and is proved by a suite in `qa/`. Run the stages in this order. The app runs
none of them: the page reads committed files, and the gate (`bash qa/run.sh`) refuses a tree whose
committed outputs are not the outputs of its committed inputs.

Three rules run through every stage. Content, never clocks: a stage decides whether its input changed by
hashing what the input says, not by comparing timestamps (ERRORS.md E-093, E-101). Privacy: the raw feeds
carry rival managers' personal names and are never committed; only entry ids, team names and picks leave
the bake (E-085, E-091). Read, never typed: every figure the game publishes — the gameweek in play, the
transfer cap, the chip stop, the Draft horizon — is read from a feed and reconciled, never written into a
file by hand (E-084, E-108).

## 1. Pull — `bash pipeline/pull.sh [gw]`

Fetches every public feed the bake reads into `pipeline/feeds/`, which git ignores. The gameweek in play
is detected from bootstrap (`is_current`, then the highest finished event, then `is_next` minus one), or
given as an argument to replay a past week. A feed that answers with something other than JSON — the API
serves an HTML "being updated" page with a 200 during deadline processing — leaves the previous file
alone, and the script exits non-zero naming any feed the bake cannot do without. It exits 4 when the next
gameweek's Draft waivers are due and the game still says they are not processed (ERRORS.md E-198): a snapshot
taken in the middle of the waiver run is never baked, and a game feed kept from an earlier pull is refused the
same way. Pull again once `waivers_processed` is true. Writes: the feed files only. Proved by `qa/pull_guard.cjs`.

## 2. Bake — `node pipeline/bake.js` (`npm run bake`)

> **Pull first, every time (ERRORS.md E-163).** The bake stamps `asOf` with its own clock, and the app reads `asOf` as the
> time the feeds were pulled. A bake run on its own, hours after `pull.sh`, makes old feeds read as fresh. Run pull, fetch,
> bake, calibrate and export together, even when the only change is a line in `pipeline/intel.js`.

Reads the feeds and writes the block, `data/mc_data.json`: the players joined across the two id spaces by
`code`, selling prices from the rule of the game, the points reconciliation against the official totals,
the free-transfer ledger replayed from the published weeks, the transfer log, team season xG logs, the
Draft block with waiver runs and activity, the league tables, the rules read from the game (the chip stop,
the transfer cap, the Draft horizon from `league.drafts`) and the dated desk research in
`pipeline/intel.js`. The previous block supplies the "since last build" delta. Rival managers' personal
names never reach the output. Writes: `data/mc_data.json` only. Proved by `qa/bake.cjs`.

## 2b. State — `node pipeline/state.cjs` (ERRORS.md E-182)

Writes `state/kwezi.json` from `data/live.json` and `pipeline/feeds/transfers.json`: the entry's own picks for the gameweek
in play keyed by element id, each with its purchase price (`element_in_cost` of the latest transfer that brought the player
in, else `now_cost − cost_change_start`), the bank, the free transfers and `confirmed_gw`. Everything else in the file is
kept. It prints the players in and out against the saved fifteen, and the refresh reply lists them; `--check` writes
nothing and exits 1 when the file is behind the feed. Run it after the bake on every refresh. Proved by `qa/unit_engine.cjs`
LIVE-STATE.

## 3. Calibrate — `node pipeline/calibrate.js [data/mc_data.json]` (`npm run calibrate`)

Runs the walk-forward backtest in `pipeline/backtest.js` on the block and writes `model = { calib,
backtest, at }` into it. For each finished gameweek from the third, the data is cut back to what was known
before that deadline — no later matches, no injury flags, no prices that did not yet exist — the engine is
rebuilt on it uncalibrated, and its forecasts are scored against what happened on three separate
questions, so a weakness can be traced: points given a start (Spearman rank correlation and MAE against a
naive points-per-start), who starts (Brier against "started last week"), and team goals (Poisson
log-likelihood against a flat rate). Where a position's evidence is clear — the bootstrap band of
actual-over-predicted excludes 1 — the correction is applied halfway and clamped to [0.85, 1.15];
otherwise the factor is 1. The engine (`src/mc_engine.js`) reads `model.calib` through its `CAL` hook and
scales every points component by the position's factor. The backtest itself never sees the corrections:
every cut-back copy has the model removed and every engine it builds is created with `noCalib`, so
calibrating twice equals calibrating once. Writes: the `model` key of the block, nothing else in it.
Proved by `qa/calibration.cjs` against `qa/fixtures/v111_model.json`, the v111 kit's own model block on the
same feeds.

## 4b. Second view — `node pipeline/solio.cjs --write` (stage SOLIO, after STATE; E-236)

Reads Solio Analytics' free public feed (cache-busted), matches its listed players to element ids by exact name, club and
position, and writes `data/solio.json` (the latest copy) and `data/solio_record.json` (one entry per gameweek) on change only: a
later read with the same figures is the same copy, whatever its generation time (only `confirmedAt` moves, at most every 6 hours). A
failed read keeps the last good copy, marks it stale and exits 0; a copy or record that exists but cannot be read is kept as it is. The tie-breaks themselves are made by `tieBreaks` inside
weekly.cjs and precompute.cjs (the same call), never here. `--offline <file>` and `--now <iso>` for tests; `--seed <file> --block
<mc_data.json> --fetched-at <iso>` seeded the GW14 entry from `qa/fixtures/solio/gw14_snapshot.json`.

## 4. Export — `node pipeline/export.js` (`npm run export`)

Writes the solver input, `data/solver_in.json`: every player's expected points per gameweek from the
engine the app uses, from the next gameweek to the later of the Classic chip stop and the Draft horizon,
with the Classic state (squad, selling prices, bank, free transfers, chips in hand, rules) and the Draft
state (roster, the claimable pool, who claims ahead and what they are modelled to take). Its `hash` is the
first 16 hex characters of the sha1 of the payload; the two clock fields `at` and `dataAsOf` sit outside
it, so a re-bake that changes no input keeps the hash, and a changed price, flag, projection, calibration
block or squad drops it. Writes: `data/solver_in.json` only. Proved by `qa/export_hash.cjs`.

## 5. Solve — `python3 pipeline/solve.py [TL]`, detached

Maximises expected points as two separate programmes on the exported input, and never adds a Classic
number to a Draft number. Classic: one integer programme from the next deadline to the chip stop over the
squad, the eleven, the captain, every transfer, the free transfers banked and the weeks for the wildcard,
bench boost and triple captain, with the free hit priced week by week. Draft: the best fifteen from the
roster plus the claimable pool to the re-draft, solved twice — as the market stands, and with the manager
who claims first taking what the model expects. Only squad membership is integer; the rest is totally
unimodular and comes out whole on its own, which is what closes the proof (§7.9). Writes:
`data/solver_out.json`; `solve_long.py` writes `data/solver_long.json`, and `solve.py --later` or
`solve_later.py` write `data/solver_timing.json` (wildcard now, later, never). Every stage writes its
output as soon as it finishes, so a partial run is still usable. Start a full run detached — `setsid nohup
python3 pipeline/solve.py > solve.log 2>&1 &` — because a background job dies with the shell call that
started it (§7.2).
The 240 s limits are the kit's and they are short: on the 28 Sep input three stages stopped on the clock at 4% to 11%
gaps, where the same problems prove within 0.4% in 250 to 470 s (E-129). So after the chain, look at the gap of
every scenario; any above 1% is re-solved with `python3 pipeline/solve_scenario.py <now|later|never> 900 --gap 0.001` (the plan's proof, solve.PROOF_GAP, E-234)
(one per core, nothing else running), and the full problem can be tightened with `python3 pipeline/solve_long.py 1500
--gap 0.001`. The wildcard as late as the rules allow is not a solve: `python3 pipeline/latest_wildcard.py` builds it from the timing file's proven `never` plan, playing the wildcard in the last week (GW19, the chip stop) with the fifteen rebuilt for that week by `solve.one_week_best`, and writes it as the key `latest` (flagged constructed, no gap). The optimiser cannot place a wildcard there (it holds the squad after eight weeks and a chip cannot be played in a held week), and opening every week to it did not converge (E-149). Run it after the timing scenarios are proved; `plan.cjs` folds it as `timing.latest`. `solve_scenario.py` folds its result into the timing file only when the objective is higher and the input
hash matches. `plan.cjs` then certifies the kept plan's gap from the tightest bound any solve of the same problem
proved (E-128), and `qa/plan_legality.cjs` holds the kept plan, "later" and "never" to the 3% ceiling. Needs `pipeline/requirements.txt`. Proved by `qa/plan_legality.cjs` on what it produced.

## 6. Plan — `node pipeline/plan.cjs`

Keeps the best of the solves and refuses one whose hash is not the export hash of the block being shipped
(exit 3, nothing written). Slims each solve to what the interface needs, lets the long solve replace the
plan when it proved a better objective on the same problem, folds the timing file in, re-labels and
re-prices the free-hit weeks against the kept plan, and then replays the free-transfer ledger, the hits
and the bank week by week from the rules of the game — the solver's own free-transfer variables are upper
bounds and never reach the interface (§7.1). Writes: `data/plan.json`, with no clock in it; exit 2 when
the replay disagrees with the solver's figures, with every disagreeing week printed. Proved by
`qa/plan_legality.cjs`.

## 7. Weekly block — `node pipeline/weekly.cjs --version N` (`npm run weekly -- --version N`)

Writes `data/weekly.js`, the decisions block the app reads (CONTRACT §4), from the plan instead of by hand:
the first planned week's fifteen, captain, vice and chip; the chip weeks of the whole plan; the timing
scenarios; the fallback without the chip; and the Draft claims sheet in lodging order. The fallback is the
optimiser's no-wildcard week when it passes every hard rule the app enforces on a written fallback (the
Konsa rule, two incoming per club, fit and starting buys, captain and vice in the app's eleven, a bank that
is not negative), and the app's own C2 protocol otherwise, with the reason written beside it. The claims
sheet is built with `fitOnly`, so no flagged player is lodged, and the held-back pair is named. Refuses
(exit 3) when the plan's hash is not the export hash of the block, records that hash in the output, and
keeps the replaced plan as `superseded`. Exits 4, having written the file, when any decision breaks one of
the app's rules, printing each one by name. Proved by `qa/smoke_wk.cjs` (check 28 compares the written
claims with the sheet line for line and requires one content hash across the block, the plan and the data),
`qa/unit_engine.cjs` and `qa/verify.sh`.

After the week's Draft waiver run (21 Nov 2026, ERRORS.md E-203) the same call, `buildDraftSheet`, returns two
parts: `claims` is written with only the free agents to sign before the deadline, each with the drop that costs
least on the roster, and `next_run` with the locked players worth a claim at the next waiver run (its time, the
manager's place as a range, each drop taken from the roster the signings leave). The place is `waiverPlaceRange`
(src/mc_analysis.js): this league orders each run by the table after the previous gameweek, bottom first, so while
that gameweek is unplayed every result is tried and the place can be a range (ERRORS.md E-205). `pipeline/precompute.cjs` refuses to write
`data/pre.json` when either part differs from `data/weekly.js` on the same hash.

## 8. Build — `node build.cjs` (`npm run build`)

Assembles `src/engine.js` and `src/ui.jsx` with the bracketed data blocks into the single file
`app/FPL_Mission_Control.jsx` and the standalone `dist/index.html`. As this file is written the assembler
reads `data/weekly.js` and `data/live.json`; wiring the baked block and the plan into the page is the
interface work in `docs/GAP_v110.md` section D, and the rule it must keep is E-101's: a solved plan ships
only when its hash equals the export hash of the block being shipped, which `pipeline/plan.cjs` enforces
before anything is written. Then `bash qa/run.sh` is the gate, and nothing ships red.

## 9. Refresh — `.github/workflows/refresh.yml` with `node pipeline/refresh_note.cjs`

Runs stages 1–8 on a GitHub runner and proposes the result as a pull request on `refresh/<yyyy-mm-dd>`; it never
commits to the branch it runs on. It proceeds daily at 06:17 UTC only inside an international break (the next deadline
at most 21 days away and at least 12 days after the last one, read from bootstrap), or when started by hand. The raw
feeds go to the runner's temp folder, outside the checkout. `refresh_note.cjs --check`, after the export, compares
the pull with the committed snapshot on content with the clocks set aside: when nothing a decision rests on moved it
exits the job green with the reason, and when the export hash has not moved the committed plan is kept rather than
re-solved. The solve is `python3 pipeline/solve.py 240`; the chip-timing and long solves are skipped there, and
`plan.json`'s source says so. After stage 8 the fast gate (`qa/run.sh` steps 1–4 and groups A–C, read from its
`--dry-run`) must be green before anything is pushed. `refresh_note.cjs` then writes the one-paragraph note, which
covers the gameweek, the deadlines, price moves and flags on the manager's players, and the plan's change in each
game. It refuses (exit 3) a pull that is behind the committed snapshot, or any file not written by the run.
Dry-run it on the tree with `node pipeline/refresh_note.cjs --before data --after data`, which says nothing changed.


### How current the data is (2 Oct 2026)

The manager asked for the data to be current at all times. What the app can and cannot do about that, as it stands:

- Nothing in the app is live. The feeds, the odds, the injury overrides, the pundit notes and the plan are a snapshot taken
  when a session (or `refresh.yml`) runs stages 1–8. The header now says how old that snapshot is on every screen ("5h old",
  amber past a day, pink past three), and the landing card adds one line once it is a day old.
- Prices change overnight, and flags and news change whenever a club or the FPL team publishes them; the press conferences
  that settle availability come on the Thursday and Friday before a Saturday deadline. A refresh is worth most straight
  after those, and right after the overnight price change.
- `refresh.yml` runs daily at 06:17 UTC and proceeds only inside an international break, and only from the default branch,
  which does not carry it yet. Running it every three hours in every week was proposed on 2 Oct 2026 and NOT made: changing
  the schedule needs the manager's approval. Until then a session refreshes by hand: `bash pipeline/pull.sh`, the bake,
  calibrate and export, the desk research in `pipeline/intel.js` re-read with dated sources, then the solve if the export hash
  moved.
- The desk research (odds, injuries, press conferences, pundits) is read by a person or an agent from dated web sources and
  written into `pipeline/intel.js` with its date and source; it is never fetched by the app.