# RETEST_v110 — merging the points-maximising build

Session opened 26 September 2026. Governing spec: `reference/v110/UPDATE_PROMPT.md`.
This file is written as the session runs, so the baseline below is what was measured **before**
any v110 change, and it is recorded whether it flatters the repo or not.

---

## 1. Preflight (§2) — every check, with what it printed

| Check | Result |
|---|---|
| `reference/v109/{live,app,README.txt}` present | Yes. 78 files, 8,999,606 bytes unpacked from the update bundle into `fpl/reference/`. |
| `cd reference/v109/app && node qa.js fpl-mission-control-v109.html` | **189 / 189, 3,920 property cases.** Sixteen suites: data 19, maths 12, proj 13, rules 38, separate 3, property 1, sim 10, opt 15, recon 5, prices 5, market 5, waivers 12, plan 11, render 26, act 9, page 5. The reference works in this environment. |
| Node 20+ | Node **v22.22.2**. |
| `scipy>=1.11` with `scipy.optimize.milp`, and `numpy` | Were absent. Installed: **scipy 1.17.1, numpy 2.4.6**. Pinned in `pipeline/requirements.txt`. |
| `https://fantasy.premierleague.com/api/bootstrap-static/` | **200** |
| `https://draft.premierleague.com/api/game` | **200** — `{current_event: 5, current_event_finished: true, next_event: 6, processing_status: "n", trades_time_for_approval: true, waivers_processed: false}` |
| `https://draft.premierleague.com/api/league/46148/details` | **200** |
| `https://draft.premierleague.com/api/entry/279275/public` | **200** |
| Playwright with Chromium | Present at `/opt/pw-browsers/chromium`. WebKit also launches here (`playwright install-deps webkit`, then `playwright.webkit.launch()` — never `playwright install webkit`), and `qa/webkit.js` ran. |

The network is open, so the session is not restricted to the frozen snapshot.

### §3 ground truth, checked against the live API rather than taken on trust

Every Draft figure in §3 verifies. Pulled today from `league/46148/details`, `entry/279275/public`
and `/game`:

- Entry **279275** "Yoh-Nited", league-entry id 281896, in league **46148** "Champions League
  Draft Pool B", 8 teams, `trades: "y"`, `transaction_mode: "waivers"`.
- **1 won, 1 drawn, 3 lost, 4 points, 7th of 8, 198 scored, 191 against.**
- **`waiver_pick` 2** — and the field is reverse standings, as §4 says: pick 1 belongs to the
  team lying 8th, pick 2 to Kwezi in 7th. The code reads `waiver_pick`; it never re-derives the
  order from the table.
- GW6 at home to "Isak at this game", GW7 at home to "Muggles & Wizards", GW8 away to
  "Thabz Appeal". 20 of 152 league matches are finished.
- `league.drafts` holds two: the completed one at `event` 1, and an unstarted one at
  **`event` 21**, `draft_dt` 2027-01-05T20:00:00Z (SAST 22:00). So the Draft horizon is
  **GW20** — read from the API, never assumed (§7.12).
- `waivers_processed` is **false**, so every unowned player is currently a claim, not a signing.

This matters because the repo did not have it: `state/kwezi.json` carries
`draft.league_id: null`, `draft.entry_id: null` and a roster reconstructed from twelve guessed
player codes, with a note asking for the league URL. §3 supplied the two ids and the API answers.

---

## 2. Baseline (§8.1) — the existing gate before any v110 change

`bash qa/run.sh` in dev mode (mc_full at 3,000 iterations), on commit `cd5bdb1`.

**Result: RED — 5 of 15 steps failed.**

| Step | Suite | Result |
|---|---|---|
| 1 | tdz_check (self-test + sources) | pass |
| 2 | esbuild syntax gate (real bundle) | pass |
| 3 | build (build.cjs → app/ + dist/) | pass, 6/6 markers |
| 4 | tdz_check (freshly built app) | pass |
| 5 | verify.sh | **31 / 31** |
| 6 | data/validate_live.cjs | **76 / 87 — RED** |
| 7 | unit_engine.cjs | **246 / 255 — RED** |
| 8 | smoke.cjs | **51 / 60 — RED** |
| 9 | smoke_wk.cjs | **26 / 36 — RED** |
| 10 | realistic.cjs | 8 / 8 |
| 11 | components.cjs | **128 / 133 — RED** |
| 12 | buttons.cjs | 10 / 10 |
| 13 | webkit.js | 34 / 34 |
| 14 | mc_full.cjs 3000 | 209 / 209 · **114,012 assertions** |
| 15 | mc_all.cjs | **135 invariants · 1,000,000 iterations · 0 failed · 372.7 s** |

Forty-four assertions failed across five suites. None is a v110 defect. They divide into two
causes, both created by refreshing the snapshot from GW4 to GW5 earlier on 26 September:

- **Expectations frozen to a past gameweek — `E-064` again.** `validate_live.cjs` asserts three
  finished gameweeks, 79 rivals, `ft_available === 3`, `next_event 4`, `current_event 3` and the
  literal deadline `2026-09-12T12:30:00Z`. The snapshot now holds five finished gameweeks, 83
  rivals, four free transfers and a GW6 deadline of `2026-10-10T10:00:00Z`. The smoke suites mock
  a clock of 12 or 15 September to land inside a gameweek-in-play window that no longer exists.
  The football moved and the assertions did not. They are fixed by deriving the instant and the
  expected values from the snapshot's own deadlines — never by relaxing what is asserted.
- **Fitted numbers that moved with the data.** The lab panel's unfitted-terms line and the
  tournament panel's `promotable` verdict: `player_xg` now leads 3 of 4 transitions at ρ 0.3054.

Timing, for comparison against the post-merge gate: the full dev run took about 11 minutes
wall-clock, of which `mc_all` was 372.7 s and `mc_full` at 3,000 iterations about 40 s.

**Measurement caveat, stated because it affects the numbers above.** Two subagents from the
superseded v89 wave were still executing during this run and were editing `data/weekly.js`,
`state/kwezi.json`, `ERRORS.md`, `qa/smoke.cjs`, `qa/unit_engine.cjs`, `qa/verify.sh` and
`package.json` in the same window. By the time the baseline run finished, `validate_live` read
86/86 and `unit_engine` 256/256 on the tree as it then stood — repaired by their concurrent
work, not by mine. The table above is the state at the start of the run, which is what a baseline
is for; where a later section credits a repair, it says whose it was.

---

## 3. Changes, in order, each with its proving number

### P0 · Rival managers' personal names were being committed — closed

The defect, measured before the fix: `data/live.json` carried **115 `player_name` fields holding
84 distinct real people's names**, inside `leagues[].standings`. They had propagated into
`app/FPL_Mission_Control.jsx` (115) and `dist/index.html` (115) — 345 occurrences in the shipped
tree. The recorded Draft fixtures under `qa/fixtures/draft/` held **50 more**, captured verbatim
from two strangers' public leagues, plus **24 league-entry `short_name` values**, which are
managers' initials and named in the rule. The interface rendered none of them, which is why it
went unseen: the rule is about committing, not about rendering.

Worse, `data/validate_live.cjs` **asserted that `player_name` was present**. The suite was
holding the violation in place and reporting green.

Written first, as the failing test: `qa/privacy.cjs`.

- It scans committed data, built artefacts and fixtures — not source prose, which has to name the
  keys in order to delete them.
- It matches the key in **quoted, single-quoted and bare** positions. This was not academic: the
  first version insisted on double quotes and read `dist/index.html` as clean while that file
  carried 115 names, because the build inlines its data block as a JavaScript object literal.
- Initials cannot be grepped, because a Classic team's `short_name` is a club ("ARS") and a Draft
  league entry's is a person ("KN"). So it walks the parsed JSON and flags `short_name` only on
  objects that identify a league entry.
- It **plants violations and proves it finds them** — one per encoding, plus a league-entry
  `short_name` — and proves it does not fire on the key name used in prose. A check that cannot
  fail reads as proof while proving nothing; this project has already shipped one such check
  (E-070), and that is not repeated here.

Then the fix:

- `data/scrub.cjs` — `scrubNames()`, pure, recursive. Drops the three name keys everywhere and
  `short_name` only from an object carrying `entry_id`, `entry_name` or `waiver_pick`. The
  reference bundle bakes its league entries as `{lid, eid, name, waiver}`, which is the same
  decision arrived at independently.
- `data/fetch_live.cjs` — the Classic standings row no longer maps `player_name`, and the entire
  payload goes through the scrubber at the write, so a field added to a feed tomorrow cannot leak
  a name in because nobody thought to strip it. The hard-coded `MANAGER_NAME` constant is gone
  with the name-matching fallback it fed.
- `data/draft_league.cjs` — a league entry no longer carries `manager` or `shortName`, and the
  "resolve which team is mine by the manager's name" fallback is deleted. The entry id is exact
  and is now known.
- `src/engine.js` — `manager` and `shortName` removed from the entry row and from its three
  consumers (`draftRivalRosters`, `waiverOrder`, `h2hOpponent`).
- `data/validate_live.cjs` — the inverted assertion: the standings row's keys are now required to
  be exactly `{entry, entry_name, total, rank}` and nothing more.
- `qa/fixtures/draft/*.json` scrubbed, with the provenance note in `MANIFEST.json` and
  `draft_fixture.cjs` corrected: they are no longer "verbatim", and saying so matters.
- `qa/privacy.cjs` runs first among the suites in both `qa/run.sh` and `.github/workflows/gate.yml`.

**Proving numbers: privacy 22/22 · 92 files · 12,650,291 bytes scanned · 0 name keys and 0
league-entry initials left in the tree, down from 345 and 24. validate_live 86/86 and
unit_engine 256/256 with the fields removed.**

Not closed by this change, and the manager's call rather than mine: the names are still in this
branch's **earlier commits**. The scrub stops them being shipped from here; removing them from
history means rewriting the branch, which is a decision to take deliberately.

### A1 · the pull, with a guard that has to be able to fail

`pipeline/pull.sh` fetches every public Classic and Draft feed. Three things the reference
`pull.sh` does not do, each because the reference's way is silently wrong rather than loudly wrong:

- **The gameweek in play is detected**, not passed as an argument defaulting to 5. A pull that
  fetches the wrong gameweek's picks is worse than one that fails, because it succeeds. Detection
  is `events[].is_current`, then the highest finished event, then `is_next` minus one; an explicit
  argument still wins for replaying a past week; with no bootstrap and no argument it refuses and
  writes nothing.
- **A feed that does not answer with parseable JSON leaves the previous file alone.** The FPL API
  serves an HTML "the game is being updated" page with a 200 during deadline processing. Writing
  that over a good snapshot turns a stale file into a broken one, and the bake then dies on a parse
  error instead of on a missing feed — which points the reader at the wrong thing entirely.
- **It exits non-zero and names what is missing** when a feed the bake cannot do without is absent.

`qa/pull_guard.cjs` **22/22**. The spec's test is "two runs on a blocked network leave the previous
files intact", and a guard that never writes would pass that too, so the suite proves both sides:
blocked, a 200 with an HTML body, and a 200 that does not parse all leave every file byte-identical
and exit non-zero; a feed that answers properly **does** overwrite. The stand-in API runs in its own
process, because the suite drives `pull.sh` with `execFileSync` and a server listening in this
process would accept the connection and never answer it — every case would have passed for the
wrong reason.

Proven live as well as against a stand-in: **53 feeds from the real endpoints, gameweek 5 detected,
exit 0.**

### B6 and E4 · the waiver model reproduces this league's own log

**74 of 74 claims across four gameweeks**, on the committed snapshot and on the log pulled today
(they agree: 116 transactions, 74 of kind `w`, 39 accepted, 31 "already claimed", 4 "drop already
gone" — the GW6 window has not run yet, so the log has not moved).

`waiverSim` is pure and context-free, so a suite can drive it straight off a recorded log and a
claims sheet can be simulated under several orderings without a context at all. Every rule in it is
one the log forced, and each week's processing order is read off the log's own `index` rather than
from today's `waiver_pick` — the picks move as the table moves, and these are past weeks.

Four mutations prove the fit is the rules and not luck:

| rule broken | score |
|---|---|
| none — the model as it stands | **74 / 74** |
| "drop already gone" checked before "already claimed" | 72 / 74 |
| a manager rotates to the bottom after a success | 73 / 74 |
| one attempt per manager per round, win or lose | 62 / 69 |
| the processing order reversed | 52 / 74 |

The 72/74 is §7.8's own number, reproduced independently rather than quoted. ERRORS.md E-089.

### E-084's rule made machine-checkable

`qa/no_frozen.cjs` **6/6 over 17 files, 0 offenders, 5 exemptions**. No check in `qa/` or `data/`
compares a live-sourced field, or the length of a live-sourced collection, to a literal number or a
literal ISO instant. `frozen-ok: <reason>` exempts the competition's shape (twenty clubs, 380
fixtures) or a synthetic fixture's own input; the reason is required and every exemption prints on
every run, so they stay visible instead of accumulating unread.

Mutation-proven on 16 cases — and the first version **failed** that proof, flagging ten legitimate
lines for every real one, so the field must sit immediately left of the operator and the literal
immediately right. It also caught a defect while it was being written: lifting the league-count
check above its `WANT_IDS` declaration put the constant in its own temporal dead zone, which
`node --check` cannot see.

### Three ledger entries closed, and one reopened as a bigger fix than it looked

**E-087 — the minutes gate opened and nothing noticed.** `driving` was a literal `false`, written
when the gate was shut. The decision turned out to be three questions, not one: `eligible` (the
gate AND a tail condition), `routed` (whether production actually asks the model) and `driving` (the
conjunction). Reporting `driving` for a model nothing calls would be E-087 inverted.

On the entry's own objection that Part J speaks of Spearman: Spearman is for a model that RANKS
players by points. A minutes model predicts a binary event, for which Brier is the right score and
Spearman is not defined — so the gate is appropriate and the objection does not hold. What the gate
cannot see is a tail: it is a mean over every scored row, and a handful of low-evidence rows is
exactly what moves a transfer recommendation. Promotion now also requires that, for every player at
the incumbent's floor, the challenger stays below an even chance.

Measured like for like, which is the correction that mattered: comparing the model's raw `pModel`
against the flag-adjusted incumbent invents disagreements out of nothing, and the first pass claimed
a 0.000 → 0.627 jump for Fatawu that was **entirely the flag factor**. Corrected, over 421 players
the two disagree by a mean of **0.104**, median 0.035, p90 0.304, max 0.598. Of **138** players at
the incumbent floor the challenger's highest raw figure is **0.497** against the 0.50 limit — it
holds by 0.003, which is close, and the engine says so rather than rounding it away.

So the challenger is **eligible** and is **not routed**: v110 §5 B3 replaces this minutes model
outright, and routing production through a model about to be replaced would spend a round's
before-and-after twice. `MINUTES_PRODUCTION_ROUTED` is a named constant beside the reason.

**E-088 — a price typed into shipped markup.** `src/ui.jsx` quoted `money(978)` for the written
fifteen's cost: a September fact describing a fifteen that has since been replaced, so the panel
invited the manager to read a £1.0m price move that never happened. It reads
`WEEKLY.classic.wildcard15_cost_written` now.

**E-090 — "at most 3 transfers this week" printed beside "FT 4".** The entry proposed rewording the
message. That would have made a true sentence out of a real limitation: with four free transfers in
hand the engine was **structurally unable to use the fourth**. C2's three-swap ceiling was written
when free transfers could not exceed three; they bank to five. The week's limit is now FT + 1 with
one hit, capped at five, and the search reaches it — exhaustive to three, then greedy, which is what
§5 B4 asks for, and only while a further swap pays.

Measured on the 26 September snapshot: **3 swaps worth 37.54 at LOW confidence → 5 swaps worth
54.01 at HIGH**, with one hit, in 46 ms. Hughes→Gomez, van Ewijk→Bogle, Brobbey→Emersonn,
Konsa→De Cuyper, Szoboszlai→Schade. A second rule fell out of it: the five-swap plan **declines**
the fourth forced sell (Semenyo, status d, 75%) because two unforced upgrades pay more, and nothing
said so. E-082's rule cuts both ways, so `keptForced` now names every forced sell the plan does not
make, with its reason.

### E-091 · the privacy fix's own next commit committed 489 personal names

Recorded here because it is the worst thing that happened in this session and it happened one commit
after E-085 was closed.

`pipeline/pull.sh` writes raw API feeds, which carry the name fields exactly as the endpoints return
them. The ignore rule was written as `pipeline/feeds/` **inside** `pipeline/.gitignore` — where
patterns are relative to that file's own directory, so it meant `pipeline/pipeline/feeds/` and
matched nothing. `git add -A` tracked 53 feeds carrying **489 personal-name fields** across thirteen
mini-league tables, the Draft league details and two entry feeds.

Two failures, and the second is the one that matters: `qa/privacy.cjs` walked the **working tree**,
where a tracked file and untracked scratch look identical. A suite that cannot tell tracked from
untracked cannot check a rule about committing.

Caught by `qa/pull_guard.cjs`'s own last assertion — `git ls-files pipeline/feeds` — inside the
full gate run, minutes after the commit. Not by review, and not by the suite whose whole subject
this is.

Both fixed. The privacy scope is now `git ls-files` plus anything in scope on disk that is not yet
tracked, so a file is checked before it is committed and a tracked file is checked whether or not it
is still on disk; and the ignore rule is proved with `git check-ignore --no-index` rather than read,
because a pattern that looks right and matches nothing is the whole defect. `qa/privacy.cjs` is
**25/25**. The commit that introduced the leak was **rewritten and force-pushed**, because a name
that has been pushed is not un-shipped by a later deletion. Honest limit, measured on 1 Oct 2026 rather than
supposed: the pre-rewrite commit `9261b148` is still publicly fetchable by its SHA (the GitHub API
answers 200), the repository is public with Pages on, and rival names remain in earlier pushed
commits in five file families (`data/live.json`, `dist/index.html`, `app/FPL_Mission_Control.jsx`,
the Draft fixtures and some qa files, commits `2f419d5`..`cd5bdb1`), in PR #2's head ref, and on
`main` (the v87 page Pages serves). A later deletion does not remove any of that. The routes are a
GitHub support purge request, a history rewrite of `main` plus the pull refs, or making the repo
private (which takes the Pages app offline on a free plan). Each is the manager's call; none is
taken here. Recheck: `curl -s -o /dev/null -w '%{http_code}' https://api.github.com/repos/kwezingwevu-lab/comeback-blueprint/commits/9261b148d74889bc95864638f8363f9140890130`
must print 404 before E-091 counts as closed.

### A3 · selling prices, against the reference's own recorded numbers

`purchasePrices` and `sellPrices` are pure and array-shaped, so a suite drives them straight off the
recorded feeds. `qa/prices.cjs` **12/12**:

- **15 of 15 match `golden.classic.sell`** — 14 priced from the start price
  (`now_cost − cost_change_start`), 1 from the transfer log (`element_in_cost`).
- The source is **named per player**, not inferred. On this snapshot the one player bought since
  gameweek 1 — Calvert-Lewin, in for João Pedro in GW5 — was bought at his start price, so the log
  and the derivation give the same 60. That is luck, not equivalence, so the suite also builds a
  synthetic buy-after-a-rise (paid 78 against a start price of 75) and asserts the log wins, and a
  buy-sell-rebuy and asserts the **last** purchase counts.
- Four mutations each break the fifteen: the full rise instead of half (3 of 15 wrong), rounding the
  half-rise up (2), a fall taken as half (4), the price paid ignored (3). A parity test that would
  pass with the rounding reversed is not testing the rounding.
- Seven boundary cases pin the arithmetic exactly, including that a one-tenth rise is not yet worth
  a tenth.

`state/kwezi.json` had Calvert-Lewin at 60 marked "estimated", inferred from the bank delta. The log
says 60. The estimate was right, and that is not the point: an estimate that happens to be right is
still an estimate, and §7.13 records a screenshot going stale within days.

### A note on scope, and on two gate runs spent finding out

A concurrent wave of subagents was editing `src/engine.js`, `qa/` and `data/` for part of this
session. About 1,400 lines of theirs arrived in the working tree: autosub resolution, a bench
planner, a leak backtest, a win-probability objective, hierarchical pooling, Dixon-Coles tau and rho,
and a **tenth** tournament model.

That cost two gate runs. The fourth run was green at 19 of 19; the fifth went red on four checks that
had pinned "nine models" — and the engine had changed between the two runs, so nothing I did caused
it. It is E-084's class applied to a registry instead of to a date, and the fix is the same: the
checks read `E.TOURNAMENT_MODELS` now, so adding an eleventh challenger is one line in the engine and
no churn in the suites. The fifth run also caught a regression of my own: `verify.sh` forbids an
account-touching URL anywhere in `src/`, and my new comment quoted the transfers endpoint's path.
The rule is right; the comment changed.

The inherited work is committed, because discarding it would destroy real work and the suites cover
it — mc_all's 135 property invariants over a million iterations, and unit_engine at 266. It has
**not** had a line-by-line review from me. That review is the first item after this, and saying so
is more useful than implying it was reviewed.


### B1–B5, B7–B9 and E2 · the v111 engine as a Node module, with parity proved

`src/mc_engine.js` is the kit's engine byte for byte below a 32-line header (`tail -n +33` is `cmp`-equal to
`reference/v111/app/engine.js`). Two loop-variable renames were made at first to quiet `qa/tdz_check.cjs`; E-109
showed the checker, not the code, was wrong, and once the checker was fixed the renames were reverted (bd927a7). `src/mc_analysis.js` carries the pure logic
the kit kept inside its interface: the claims sheet, trades, the two reviews, the gameweek simulation, the
head-to-head, the greedy transfers and the claimability labels, each a function of (engine, data, options)
returning plain objects labelled with their game.

`qa/parity.cjs` **51/51** in 3.6 s on `reference/v109/app/data.json`: calibration ka 1.5 / kd 2 / 42 anchors /
weeks 5–7 exact and rmse within 9.1e-6; forty ratings within 4.8e-5; thirteen priced fixtures within 8.9e-16 on
goals and 0.121 percentage points on the round trip; **8,430 expected-points assertions** (562 players ×
gameweeks 6–20) with a maximum error of 5.0e-4 against `solver_in.json`; the four greedy transfers move for
move; the claims sheet line for line against the reference interface required in-process (13 lines, strategy
firsts, 577.6 / 619.8 / 616.8 / 645.8 within 0.034); the head-to-head 0.5188 / 0.0309 against 0.519 / 0.031; the
Classic simulation 37 / 52 / 71 exactly; both reviews JSON-equal to the reference engine's. Seven in-suite
mutations and three file-level ones (a home advantage of 1.10 → rmse and 1,057 ep cells red; the backup floor
at 30 → 8 lines against 13; the position check removed → 53 cross-position trades) each go red.

### A2, A4–A7 · the bake, and the Draft ground truth

`pipeline/bake.js` is the kit's bake with arguments; the INTEL research moved to `pipeline/intel.js`, where eight
undated entries received the date their own sources carry. `qa/bake.cjs` **42/42**: baking the reference feeds
with the reference INTEL and its clock reproduces `reference/v109/app/data.json` **path for path with zero
excluded paths**; reconciliation 5 of 5 on both the reference and the 26 September bake, with a feed-level
mutation (the official total moved by one) proving the block reports a mismatch rather than copying the
reported figure; four free transfers into gameweek 6 against `golden.classic.ftNext`, and the ledger rule on
synthetic weeks — a wildcard week keeps the count; the transfer log equal to the reference's; the Draft
horizon read from `league.drafts` (event 21 → gameweek 20), proved by a feed with the draft moved to 22.
`state/kwezi.json` now names league 46148 and entry 279275 and carries the real fifteen by Opta code: of the
twelve codes guessed in v89 only four were on the roster.

### A8 · the solver input with a content hash

`pipeline/export.js` reproduces `reference/v109/app/solver_in.json` at **dde282bdf39bd757**, path for path apart
from the two clock fields. `qa/export_hash.cjs` **36/36**: the hash is stable under a re-bake that changes
asOf, delta, intel notes and 1,156 ownership and transfer-pressure fields, and moves under a price, a flag, a
start override or a fixture's home side. The repo's own export first hashed to f80b43568c47e325 against the
kit's d812652812be50a7 with 7,271 differing expected-points cells — every one of them the kit's calibration
factors, which the repo did not carry. Porting `pipeline/backtest.js` and `pipeline/calibrate.js` closed it: the
factors are identical (1.117 / 1.076 / 1.048 / 1.000) and the hash is **d812652812be50a7**, so the plan solved
and proved on 26 September is a solution of exactly this input.

### qa/visual.cjs · the missing gate step

Step 7 of the gate ran a suite that did not exist. It exists now: `audit_contrast` reads the 21 tokens from
`src/ui.jsx` through the same reader `build.cjs` uses and measures every foreground on every surface the markup
puts it on (the --mute fix reproduces as 5.4636 / 5.0243 / 4.5422; the old value as 4.1538 / 3.8198 / 3.4533);
`audit_layout` holds the Part G floors, the 11 px type floor across every rule and media query, the tab rule,
and zero hex literals in markup. It found one real defect on the current source — `.tabi` at 10 px under
380 px (E-100) — which is fixed; **42/42**, and three mutations go red.

### E-099 · the engine added a free transfer on a wildcard week

`ftAvailable()` in `src/engine.js` added one free transfer on a chip week; the rule (Part N1) is that the count
is kept. Invisible on this season's data because no chip has been played; the bake's ledger disagreed on
synthetic weeks and the unit test that pinned the old behaviour (E-045's "so 3") encoded the wrong rule. Both
corrected; `qa/unit_engine.cjs` 266/266.

### C1–C6 and E3 · the optimiser, the ledger replay and the plan legality suite

`pipeline/solve.py`, `solve_long.py` and `solve_later.py` are the reference's programmes byte for byte in their
model regions, with arguments for paths. `pipeline/plan.cjs` keeps the best of identical solves under the
content-hash guard (E-101: a plan solved on other data exits 3 with nothing written), folds the timing file
with "now" := the kept plan, re-prices the free-hit weeks against the kept plan, and REPLAYS the ledger from
the rules of the game — free transfers, hits and bank week by week, a wildcard week keeping the count — so
the interface never reads the solver's own free-transfer variables (§6; E-102). `qa/plan_legality.cjs`
**49/49** on the reference plan as first recorded (the recorded solver output run through `plan.cjs`): fourteen
rules on each of fourteen weeks, plus the C acceptance read from golden — total **878.28 = golden to the cent**, gap 0.012967 equal, wildcard GW6 with Saka, Triple Captain
GW7 on Haaland, Bench Boost GW10, no hits; the GW6 fifteen name for name; the timing 878.28 / 876.8 (GW10) /
869.4 exact; the Draft roster 645.77 from 577.57 with the eight golden pairs. The replay agrees with the
solver's fields on all fourteen weeks and the reference ledger confirms the rule in data (GW6 wildcard keeps
4; GW7 uses 2 → 3; then 4; then the cap). Five mutations go red at the named week (a rebuy 39/49; the replay
disagreeing exits 2 naming GW7/8/9). `qa/solver_smoke.sh` **7/7** in 55 s: a 30-second solve returns a legal
plan — measured, not chosen: HiGHS finds its first incumbent on this model (8,091 variables, 883 integer,
11,787 rows) at 21.5 s on this machine, so the spec's 20 s returns no plan at all and the header says so.

### Calibration proved, and the checker that had forced two renames

`qa/calibration.cjs` **24/24**: the ported stage reproduces the kit's model block — four factors exactly and
89 backtest leaves with zero paths over 1e-9 — on a copy of the committed block, and the committed block's
own model equals the fixture; the corrections never feed their own evidence (calibrating twice equals once,
and the mutant with both defences removed differs); two on-disk mutations of the backtest (the shrink at
full ratio, the last week dropped) go red naming the moved factors. The export hash of the committed block
is **d812652812be50a7**, the artifact's. E-109: `qa/tdz_check.cjs` attributed a `for (let x …)` header to the
enclosing block, so a loop variable reused across two loops read as a same-scope TDZ — four findings on the
untouched kit engine; the checker now scopes a for-header declaration to its loop, its self-test is 10/10
with the new case, the unrenamed kit reads CLEAN and a genuine TDZ still fails. E-108 records the Draft
horizon rule (§7.12) with its three checks.

### The solve stage · data/plan.json and the reference acceptance

On 26 September the export of the calibrated block hashed to **d812652812be50a7**, the artifact's own, so the kit's three
solver files were copied byte for byte (cmp equal; 19,732 / 15,693 / 5,430 bytes; instants 26 Sep 17:26,
17:35 and 17:51 UTC) rather than re-solved: a plan proved on identical input is a plan for this input, which
is what the content hash exists to say. `pipeline/plan.cjs` kept the long solve (objective 677.51, gap
0.00996), folded the timing file with now := the kept plan, and replayed the ledger: **data/plan.json** —
903.96 expected points to gameweek 19, wildcard GW6 (Saka, vice Gabriel), bench boost GW7 and triple captain
GW8 on Haaland, no hits, the replay agreeing with the solver's fields on all fourteen weeks, legality
**39/39**; timing 903.96 / 897.47 (GW7) / 892.26, every case proved by the kit; Draft 667.23 from 596.17.

The reference acceptance was run for real, twice, each solve detached on an idle core and waited on by pid:
240 s reached 874.35 at a 1.65% gap; 480 s **proved optimal within 0.5% at 265.5 s** — 882.72, objective
661.74, wildcard GW6 with Saka, triple captain GW7 on Haaland, no hits, the Draft roster 645.77 from 577.57
with the eight golden pairs. That is inside the spec's 2% of golden's 878.28 — and it is a **better plan
than golden's**: golden records a 240 s incumbent (objective 658.74, gap 1.3%) whose bench boost sits in
GW10; the proven optimum puts it in GW9. `qa/plan_legality.cjs`'s acceptance had compared a re-solve to that
incumbent exactly (chip weeks, first fifteen, total to 0.05, gap to 1e-6, timing now to 0.05), so the better
proven solve failed five checks (44/49). That is E-084's class in an acceptance test — a time-limited
incumbent photographed as truth — logged as **E-106** and corrected to what the spec actually asks (f9d73c1): total within 2%, wildcard GW6,
triple captain GW7 with Haaland, one bench boost, no hits, gap under 3%, timing within 2%, the Draft pairs, and
an objective at least the recorded incumbent's — **55/55**, with six new mutations (the triple captain moved, a
second bench boost, an objective a point under the incumbent's, a hit, a gap over 0.03, a later total 3% off),
each red on its named check. Exact reproduction of golden stays available where it belongs: the recorded
solver output run through plan.cjs, which proves the fold and the replay rather than the solver's clock.

### What the first full gate run found, and the two commits it asked for (E-107)

The adversarial review ran the gate once on the port wave: 26 of 29 steps green, the three reds explained (E-106,
and Isak's new flag twice). It also found that commits for E-099 (`ftAvailable` on a wildcard week) and E-100 (the
10 px tab label) had changed the sources but not the shipped page: `app/FPL_Mission_Control.jsx` had last been
written on 26 September, so the page still carried both defects, and nothing could see it because the gate
rebuilds at step 3 and the source-equality check reads the rebuild. The page was rebuilt and committed (b4674d7;
`node build.cjs` reproduces the tree byte for byte, unit_engine 266/266, visual 42/42), and E-107 records the rule:
a commit that changes a source carries its rebuilt `app/` and `dist/`, until a pre-build comparison exists.

### E-106 closed, and a count typed into a test (E-110)

`qa/smoke_wk.cjs` pinned the Draft claims at six, the length of the v89 block, in two checks and one detail line.
The v110 sheet lodges twelve or thirteen, so the first honest refresh would have gone red for giving better advice.
Both checks now read the block's own length and the detail derives its code count (f9d73c1). E-111 records spec
§7.13, the stale screenshot selling prices, held by `qa/prices.cjs` 12/12 (a835c6e).

### The refresh on 27 September, and the weekly block written from the plan (905ab36)

**Feeds.** `pipeline/pull.sh` fetched 53 feeds at 16:18 UTC; the bake, the calibration (factors unchanged at
1.117 / 1.076 / 1.048 / 1) and the export moved the hash from d812652812be50a7 to **cef80183f9a5a2ae**. Two players
changed since the 26 September bake: Isak flagged d, 75%, foot injury; Zepa down £0.1m. `pipeline/intel.js` was
left as it stood: the one new fact is the official flag itself, and there was no dated report to set against it.

**Solve**, detached on an idle machine, the main chain and the long solve on separate cores:

| Stage | Result |
|---|---|
| Main plan (240 s limit) | optimal within 0.49% at 237.1 s · **902.96** Classic expected points to GW19 · objective 677.14 |
| No wildcard (168 s) | 890.66 at a 6.8% gap on the clock |
| Long solve (600 s limit) | optimal within 1% at 156.1 s · 897.08 · objective 672.09, so not kept |
| Timing: later | wildcard in GW7, optimal within 1% at 240.1 s · **897.74** |
| Timing: never | 891.42 at a 1.9% gap on the clock |
| Draft roster | 667.23 from 596.17; with the manager ahead taking his modelled picks, 650.98 |

`pipeline/plan.cjs` kept the main plan and replayed the ledger (agrees on all 14 weeks): **wildcard GW6, captain
Saka, vice Gabriel; bench boost GW7 and triple captain GW8, both on Haaland; no hits**; twelve changes on the
wildcard. `qa/plan_legality.cjs --plan=data/plan.json` **39/39**. Playing the wildcard now beats holding it to
GW7 by 5.22 and never playing it by 11.54 (the better of the two no-wildcard bounds is quoted).

**The Draft league reaches the snapshot (E-125).** `state/kwezi.json` had carried league 46148 since the morning,
but `data/live.json` had not been re-fetched, and five checks asserted that the shipped snapshot had no league —
a photograph of the day the id was unknown: `data/validate_live.cjs`, `qa/verify.sh` I15, the unit suite's
no-league context, smoke_wk check 36 and the components suite's no-league render. Each now reads the league from
the state and builds the no-league case explicitly; the 26 September snapshot goes red on the new validator checks
(85/87), and the fixed suites read 88/88, 33/33, 266/266, 37/37 and 135/135.

**`pipeline/weekly.cjs` (stage 7).** The weekly block is no longer typed. It is written from the plan: the fifteen,
the armband, the chips, the timing lines, the fallback and the Draft claims sheet, with the plan's hash, and the
v89 plan kept as `superseded` (its fifteen held to GW19 is worth 805.4 Classic expected points by the ported engine,
v110's 856.1). Three rule conflicts surfaced on the first dry run and each is resolved in the open (E-126):

- The optimiser's no-wildcard week sells Shaw, whom the Konsa rule protects, so the written fallback is the app's
  own C2 protocol and the block says why.
- Mainoo is flagged (d, 75%) in both games' feeds, and the Draft solve paired him with Janelt; `buildClaimSheet`
  gained an opt-in `fitOnly` (default path unchanged, parity 51/51), so he is held back as a first choice and as a
  backup and named with his status.
- smoke_wk check 28 judged claims over five gameweeks, where law §1.2 plans the Draft game to GW20; it now measures
  to the horizon, prints the five-week engine's disagreement (six of twelve today), and gains two guards —
  the written claims equal the sheet line for line, and the block, the plan and the data share one hash — both
  mutation-proved (a swap and a foreign hash each give 36/37).

The sheet lodges **twelve claims, every first choice and then the backups**: Silva for Dunk, Evanilson for Isidor,
Mukiele for Davis, Le Fée for Belloumi, Hill for Bogle, McBurnie for Igor Jesus, Cunha for King; then Schuster,
Fernandez-Pardo, Justin, Buendía and Thomas. Under the league's own processing it is worth 637.7 in the stress test
and a mean of 640.6 (p10 626.5, p90 652.9) over 1,500 simulated runs, against 596.2 today. The four orderings
differ by at most 7.7 and the two best by 0.6, inside the simulation's noise, so the deterministic stress test
decides, as the port does.

The suites on the final data: tdz clean, privacy 25/25, no_frozen 6/6, validate_live 88/88, parity 51/51, bake
42/42, export_hash 36/36, calibration 24/24, waiver_log 13/13 (74/74 claims), prices 12/12, pull_guard 22/22,
plan_legality 39/39 and 55/55, verify 33/33, unit_engine 266/266, smoke 60/60, smoke_wk 37/37, components 135/135,
realistic 8/8, buttons 10/10, webkit 34/34.

---

### The refresh on 1 October, the audit's fixes, and the iOS 27 work (v110 ship)

**Feeds and solve.** `pipeline/pull.sh` fetched 53 feeds at 18:19 UTC; the export hash moved from 681ecb778aa48846 to
**1c1af4c2c40b1b26** (prices and flags), so the plan was re-solved on an idle machine. Main plan (240 s): optimal within
0.50% at 232.4 s, **904.07**. The three timing scenarios ran side by side with `solve_scenario.py … 900 --gap 0.004`:
now 904.00 (gap 0.38%, 311 s), later 899.87 (wildcard GW7, 0.40%, 394 s), never 889.86 (0.40%, 622 s). `plan.cjs` kept the
main plan and certified its gap at **0.38%** from the "now" bound (E-128). **Wildcard GW6, captain Saka, vice Gabriel;
Triple Captain GW7 and Bench Boost GW9 on Haaland; no hits; £0.1m in the bank.** Holding the wildcard to GW7 costs 4.20,
more than the proof's 3.6-point tolerance, so playing it now is proved better, though only just. `data/live.json` was
re-fetched too (18:40 UTC), which the 28 Sep refresh had done and this one nearly missed: the price check reads it.
The Draft sheet is unchanged in order (twelve claims, Mainoo held back as flagged); stress 637.7, mean 640.6 against 596.2.

**The audit (28 Sep, 105 findings, 79 confirmed by a sceptic).** Fixed here, each with a ledger entry and a check that
can fail: the CI sweep that could never pass (E-141, `qa/fail_scan.sh`, both workflows); a rival's name in CLAUDE.md
and a privacy suite that could not see prose (E-142, by-value scan from the raw feeds); the minutes tail condition
scored against gameweek zero, which had reported the logistic eligible (E-143, independent oracle, mutation-proved);
the Chips, Rivals and older Plan panels speaking for the app's own fifteen while the landing spoke for the solved plan,
the Draft head-to-head showing the phone's 400 draws instead of the baked 30,000, and three tabs naming no game
(E-144); the refresh moving the official deadline and any price (E-145); every screen saying v89 and a version check
that could not disagree (E-146); a league with no scores shown as rank 0 in green; "Worst case" on a stress scenario;
"+69.9 if all land" where all twelve cannot land; "valid" beside a negative five-week gain; the "Best XI" caption
naming a fifteen it did not show; solver dependencies unpinned. Recorded, not fixed, and the manager's call: the
repository is public, Pages serves `main` (the v87 page with rival names), and earlier commits remain fetchable by SHA
(measured above under E-091); merging this branch would replace the served copy, and purging history needs a GitHub
request or a rewrite of `main`.

**iOS 27.** Stages one to four landed (safe areas, 44 pt floors, 16 px controls, contrast, Reduce Motion; text-only
storage with a visible not-saving notice; update on resume and a 3 s race to the cached shell; the tab jump, one
status region, share and import, the Lab device readout). `qa/ios.cjs` is wired into `qa/run.sh` and `gate.yml`
(G-03) and reads **78/78** on iPhone 17, 17 Pro and 17 Pro Max profiles in WebKit. Not proved here: real safe-area
insets, focus zoom and the Home Screen app on a real iPhone (the WebKit build is Playwright's on Linux).

**The gate.** First full run on this tree: 35 of 39 steps green; the four reds (no_frozen on two literals in the new
refresh test, components on the new note's missing fixture and a source scan the new attribute order broke,
smoke_wk on the head-to-head check that still expected the phone's margin, mc_full P07, E-147) were fixed and each
re-run green: no_frozen 6/6, components 292/292, smoke_wk 37/37, mc_full 302/302. The first release-count run
(`qa/run.sh --release`) found two more: mc_full P05 at 25,000 iterations (truncateElements handed junk input back) and
IOS27-17's mount bound, 0.21 s over a fixed slack under load (E-148). Both fixed in a7b915b.

**The release gate on a7b915b: ALL PASS, 39 of 39 steps, 1,275 s.** privacy 27/27, no_frozen 6/6, visual 56/56,
validate_live 88/88, waiver_log 13/13 (74/74 claims), prices 12/12, parity 51/51, bake 42/42, export_hash 36/36,
calibration 25/25, plan_legality 43/43 and 59/59, verify 34/34, pull_guard 22/22, solver_smoke 7/7, unit_engine 273/273,
components 292/292, mc_render 65/65, the eight mc suites 27, 19, 15, 42, 43, 12, 15 and 37 of the same, smoke 69/69,
smoke_wk 37/37, realistic 8/8, buttons 10/10, webkit 58/58, ios 78/78, browser 185/185, mc_full 302/302 at 25,000
iterations (950,013 assertions), mc_all 136 invariants over 1,000,000 iterations, 0 failures. `qa/fail_scan.sh` on that
log: no line starts with FAIL. On GitHub, fpl-gate run #36 (4286e46) is the first green CI run of this branch.

---

### The wildcard as late as possible (2 Oct 2026)

Asked for after the release gate: a scenario where the first wildcard is played as late as the rules allow, the last week before set
one expires (GW19). The optimiser cannot place a wildcard there, because it holds the squad after the first eight weeks and a chip
cannot be played in a held week. The first attempt widened `solve.classic` to all fourteen weeks and edited the reference's own
function, which the legality suite forbids; the wide solve and its base then ran 1800 s each and stopped at 3.1% and 4.9% gaps with
incumbents below plans already in hand (E-149). Neither the edit nor the result is kept.

What shipped instead is `pipeline/latest_wildcard.py`: the proven `never` plan unchanged to GW18, then the wildcard in GW19 with the
fifteen rebuilt for that week by `solve.one_week_best` under the held squad's budget, nobody re-bought. On 1 Oct's data it is worth
**894.63**: **4.77 above never playing the wildcard (889.86) and 9.44 below playing it now (904.07)**; nine changes in the last week,
+4.75 points that week. It is built, not solved, so it is flagged constructed and carries no gap, and it is a floor, not a proved
best. The Plan tab says so in one sentence of the timing note: waiting to the end costs at most the plan above minus this plan plus
the proof tolerance (9.4 + 3.6, so at most about 13 points), and points are counted only to GW19, so a wildcard played then is credited
with one week of its new squad and none of the weeks after it. That caveat is the real limit of the scenario: it measures what waiting
gives up inside the window, not what a late wildcard would earn afterwards.

Proof: `qa/plan_legality.cjs` 51/51 on `data/plan.json` (four checks on `latest`: one wildcard in GW19, no gap of its own; every earlier week
is the never plan's own; all fourteen weeks legal under the full rule replay; the total is the sum of its weeks and not below never; and
four mutations, each red), components 295/295 (the sentence with its figures, absent without a `latest`, and two moved-number
mutations), smoke 69/69 with the Plan tab inside its word gate, smoke_wk 37/37, verify 34/34, ios 78/78, mc_separation 43/43,
privacy 27/27, visual 56/56.

**The release gate with the scenario in: ALL PASS, 39 of 39 steps, 1,148 s**, `qa/run.sh --release` on the committed tree: plan_legality 51/51
and 59/59, components 295/295, mc_full 302/302 at 25,000 iterations (950,013 assertions), mc_all 136 invariants over 1,000,000
iterations, ios 78/78, 0 failures.

---

### The refresh on 2 October, and "current at all times" (2 Oct 2026)

Asked for: the data, statistics, analysis, pundits' opinions, press conferences and forecasts current at all times.

**What was refreshed, as at 07:25–07:52Z on 2 Oct.** The official Classic and Draft feeds (53 pulled, `data/live.json`
re-fetched); since 1 Oct the only change was Mykolenko flagged 75% (leg). The desk research in `pipeline/intel.js` was
re-read in full by three research agents, each told to return only what a page it opened said, with the page's own date:
bookmaker prices for all twenty gameweek 6 and 7 fixtures (OddsPortal, live scrape; gameweek 6 read twice and matched;
Chelsea v Bournemouth moved most), start-probability overrides for seven players where dated reporting now differs from the
official flag (João Pedro 0.40, Semenyo 0.45, Brobbey 0.25, van Ewijk 0.50, Dunk 0.70, Havertz 0.20, Mykolenko 0.50, each
with its sources), and nine dated notes: international matches still to come on 3–6 Oct, no gameweek 6 press-conference
schedule published yet (Coventry and Newcastle play on Monday and may not speak before the deadline), prices not paused for the
break, international minutes for the plan's players, and pundit opinion on the captaincy (The Scout, OneFPL and Fantasy
Football Scout back Saka; RotoWire projects Bruno and Palmer higher), on the plan's picks (no published draft runs three
Everton players; Gabriel called pricy) and on the chips (Manchester City host PSG on 14 Oct, three days before the Triple
Captain week).

**The plan, re-solved on that input (hash e24645609f1ec9db).** 903.41, proved within 0.39%: Wildcard GW6, captain Saka, vice
Gabriel; Triple Captain GW7 and Bench Boost GW8 on Haaland; no hits; £0.0m in the bank. Against 1 Oct it buys Raya where it
bought Benitez (who sat under the three-starts floor), keeps Diop where it bought Branthwaite, and moves the Bench Boost from GW9
to GW8. Wildcard in GW7: 900.54, 2.87 behind, inside the 3.6-point tolerance, so the two weeks are level on expected points and
the tie-breakers decide. Never: 892.59. As late as the rules allow (GW19, built): 896.84. Draft: twelve claims in the same order,
Mainoo held back; stress 637.5, mean 640.4, against 595.4 today. Raya and Haaland are the declared locks over the rival-ownership
gate.

**What "at all times" can and cannot mean here.** Nothing in the app is live: it carries a snapshot. Since this change the header
says how old the snapshot is on every screen ("5h old"; amber past a day, pink past three) and the landing card says to check
for new data once it is a day old (components, smoke 69/69, webkit 58/58, ios 78/78). The scheduled refresh (`refresh.yml`) still
runs only daily inside international breaks and only from the default branch, where it is not yet merged; running it every three
hours in every week was proposed and declined by the session's permission check, so it is the manager's to approve. Press
conferences for gameweek 6 have not happened (expected 8–9 Oct); the next refresh worth doing is after them, and again after the
overnight price change before the deadline.

**The gate.** The release run on the refreshed tree found three real defects, each fixed and logged: the app's own budget check
charged a kept player today's price and called the legal £0.0m-bank wildcard £0.1m over (E-150; the optimiser and the rule replay
were right); the second bake of the morning compared itself with the first and lost the "since the last build" changes (E-151);
and the 30-second solver smoke had stopped being a margin on this input (E-152, now 45 s). The Plan tab went to 524 words with
today's longer timing wording, so the late-wildcard reasoning moved behind a reveal. Final release run on a4ab3af: 38 of 39 steps
green, the one red the solver smoke at its old 30 s limit; after E-152, solver_smoke 7/7 twice alone. Suites on that run:
unit_engine 274/274, components 300/300, smoke 69/69, smoke_wk 37/37, webkit 58/58, ios 78/78, verify 34/34, plan_legality 51/51
and 59/59, mc_full 308/308 at 25,000 iterations (after the costedSquad guard), mc_all 136 invariants over 1,000,000.


**Afternoon, 2 Oct (13:26–14:10Z).** The feeds were pulled again: nothing a decision rests on moved (export hash unchanged), so the plan
stands and was not re-solved. A two-agent sweep for news since 07:45Z found no availability change on any listed player (Ukraine's
coach confirmed Mykolenko out of their match; Sunderland still awaiting news on Brobbey; Hall in contention for England; Groß and Raya
won September's monthly awards) and three gameweek 6 fixtures moved by 0.05 or more on a leg at OddsPortal, all within half a point of
implied probability; both are recorded in the desk research with their times, and the odds table keeps the 07:25Z read. The release gate
ran beside that sweep and tripped two wall-clock bounds (E-153): webkit IOS27-04 now waits on the store's state rather than 800 ms, and
the fuzzer's hang watchdog allows a whole-App render five seconds (every other call keeps two). The Command tab says "no price or flag
has changed" when the delta is empty, and every time in the desk research carries its date so the Lab shows it in SAST. On the rebuilt
tree, alone: bake 42/42, privacy 27/27, components 300/300, smoke 69/69, verify 34/34, mc_full 308/308 at 25,000, webkit 58/58, ios 78/78.
---

## 4. What has not been done yet

- The merge to `main` and the protection of `main` (audit F02, SEC-05): both are the manager's to do or approve. The tag
  `fpl-v110` marks the shipped commit on this branch.
- History purge of rival names (P-01 to P-03): the manager's decision; the routes are listed under E-091.
- Audit findings left open, each a refinement rather than a wrong number on screen: trades and claims computed
  independently (F-15), hard-coded figures in copy (F-16), the waiver log's live leg skipped silently on CI (F08),
  the A7 date predicate (F10), sellPrices wired on the bake side only (F11), four cannot-fail checks (G-04 to G-06,
  G-08, G-09), the live price check making a pushed gate perishable (F14), refresh.yml's write token on disk (SEC-04's
  second half).
- Device-only checks: safe-area insets, focus zoom, Increase Contrast and the Home Screen app on a real iPhone 17.

## 9 Oct 2026 refresh (feed 10:32Z, desk research 11:00Z)
- Delta since 2 Oct: 26 prices, 22 flags. Pressers read: Thu 8 Oct (BOU, COV, LEE, SUN, NEW), Fri 9 Oct morning (MCI, BHA, FUL). Arsenal, Chelsea, Everton, Man Utd and the rest spoke after this read.
- Re-solved on hash a6429f41a6d1f19e: now 901.39 (gap 0.40%), later 899.80, never 890.97, latest (GW19) 894.64. GW6 against GW7 is inside the proof's tolerance; tie-breakers (news before the deadline, free transfers kept) favour GW6.
- Plan: WC GW6, captain Saka, vice Gabriel; BB GW7, TC GW8 on Haaland; £1.1m in the bank. Fifteen: Raya, Leno · Gabriel, Tarkowski, Diop, Hall, Affengruber · Saka, Tavernier, Janelt, Groß, Stach · Barry, Haaland, Gonzalo. Bench: Stach, Janelt, Tavernier. Affengruber starts while under the B3 three-starts floor (2/3, P(start) 0.35), named by weekly.cjs.
- Draft waivers settled 9 Oct 12:00 SAST before this refresh; the app now shows the settled phase (sign free agents now) and the sheet is for the record.
- E-154 (weekly.cjs budget at selling prices), E-155 (bake refuses an unreadable --prev), E-156 (components renders the pre-settle phase from a settled build), E-157 (browser age check accepts "fresh" when the feed is ahead of its pinned clock) fixed. Suites: components 300/300, smoke 69/69, smoke_wk 37/37, webkit 58/58, browser 185/185, verify 34/34, plan_legality 51/51 and 59/59, unit_engine 274/274, mc_full 308/308 at 3,000, mc_all 0 violations in 1M.

## 9 Oct 2026, Friday afternoon (feeds 16:18Z, pressers read 16:20Z)
- 35 flag changes after Friday's pressers; none on the plan's fifteen. João Pedro and Palmer cleared; Tzolis out to 24 Oct; Havertz and Konsa late fitness tests.
- Re-solved on hash 59e05c41615ded6f: now 901.42 (gap 0.38%), later 897.84, never 890.77, latest (GW19) 893.80.
- Plan: WC GW6, captain Saka, vice Gabriel; TC GW7, BB GW9. Fifteen: Trafford, Tzolakis · Gabriel, Thomas, Tarkowski, Hall, Affengruber · Saka, Janelt, Groß, Stach, Mbeumo · Barry, Haaland, Gonzalo; bench Gonzalo, Stach, Janelt; £0.2m bank. Level with the morning plan (901.39) inside the tolerance.
- E-158 fixed. Suites: components 300/300, smoke 69/69, smoke_wk 37/37, plan_legality 51/51, webkit 58/58, browser 185/185.

## 15–16 Oct 2026, gameweek 7 (feeds 22:48Z, desk research 18:50Z, live snapshot 22:54Z)
- GW6: 50 against the game's 58 (overall rank 4,300,447). The 9 Oct plan (Wildcard GW6, captain Saka) was not played; its fifteen would have scored 44 on the same week.
- Delta since 9 Oct 16:18Z: 67 prices, 60 flags. Desk research re-read at 18:50Z: GW7 and GW8 match prices are Betexplorer averages (17 and 12 bookmakers) read through the Nimble connector; overrides for Shaw, Mainoo, Szoboszlai, Mykolenko, Brobbey and Mendy (Hull). The scheduled refresh's own 16:15Z read (published to the app at 17:58Z from a session without the repository) was compared item by item: its four extra GW7 items (Isak, Gakpo, Mateta injured; Gravenberch suspended) are already in the official feed, and on Szoboszlai and Brobbey the 18:50Z read carries the later quotes.
- A re-bake to carry two source-time fixes stamped the 18:41Z feeds as 22:47Z (E-163). The pull that corrected it found Chilwell (CRY) flagged injured since 18:41Z, which moved the input hash 914ead6bb97a6e74 → 2fa283ff9b2ad779 and forced the re-solve.
- Re-solved: plan 819.89 (kept from the main solve, certified within 0.20% by the wildcard-now bound), now 817.58 (0.40%), later 814.61 (0.40%), never 808.94 (0.15%), latest (GW19, constructed) 812.84. Lenses: season 817.23, October-first 815.12 (October 204.06), GW7-first 813.23 (GW7 71.66).
- Plan: Wildcard GW7, captain Haaland, vice Saka; Bench Boost GW8, Triple Captain GW11; £2.4m in the bank, five free transfers kept. Buys: Calafiori, Janelt, Van Hecke, Groß, Gomez, Thomas-Asante, Leno, Stach, Trafford, Guéhi, Gonzalo, Affengruber. The 18:58Z solve (820.67, never published) differed by four buys and is level within the proof's 1.7-point tolerance.
- Horizons on the Plan tab: GW7 64.3 (best 72.0, wildcard held, costing 5.3 to GW19), October 244.8 with 50 banked (best 254.1, October-first, costing 4.8), to GW19 819.9 (the best found). No chase is inside the tolerance, so the plan keeps the balance; the costly chases now sit behind the reveal (word gate).
- New: the route to first by GW19. Rivals tab rv-route (`leagueRoute` in src/engine.js; each rival's season and chips now fetched from entry/{id}/history/, 82 of 82): gaps 25 to 83, needs 1.9 to 6.4 a week, leaders' pace 66.3 to 74.0 against the plan's 63.1 and the game's 59.5; at the game's pace the plan takes Marvelous Matchups (GW14) and Champions League Mini (GW15); the leaders hold 16 of their 24 set-1 chips, you hold all four. Draft tab df-route (the engine's `titleRace`, 2,000 draws, seed 19): 26.3 expected league points against 35.8 for the leader, about 11 wins of 13 needed against 7.4 expected, four six-point weeks (GW7, GW9, GW14, GW16), and the strongest eleven in the league (44.3 a week). No chance of winning is shown anywhere (E4).
- Part M is generated by pipeline/partm.cjs and now carries "Leagues to GW19".
- Ledger: E-163 to E-170. The local replay of every gate step ran before the push (E-164); state/kwezi.json advanced to GW6 (squad identical to the GW6 picks, five free transfers).
- Searched for FPL work outside this session: other Claude Code sessions (two are fitness-app only; the scheduled routine's runs), the three FPL artifacts (this one current; Fb6W2e8chHUi7Jgdz9LgTj and C2ZnL61YmzNc4xA9njj7aj stale copies), Google Drive (one unrelated 2024 notebook), Notion (none), Gmail (newsletters, and the four red gate runs behind E-164). Nothing outside the repository carried a figure this build lacks.
- Gate, replayed locally in .github/workflows/gate.yml's order on the shipped build: 34 of 37 steps green — tdz 10/10, esbuild, privacy 27/27, no_frozen 6/6, visual 56/56, validate_live 93/93, waiver_log 13/13, prices 12/12, parity 51/51, bake 44/44, export_hash 36/36, calibration 25/25, plan_legality 50/50 and 59/59 (reference), verify 34/34, pull_guard 22/22, solver_smoke 7/7, unit_engine 274/274, components 320/320, mc_render 65/65, mc_data 27/27, mc_maths 19/19, mc_projections 15/15, mc_rules 42/42, mc_separation 43/43, mc_property 12/12, mc_simulation 15/15, mc_optimisers 37/37, smoke 69/69, smoke_wk 37/37, realistic 8/8, buttons 10/10, mc_full 3000 (319/319, 0 failures). NOT run locally: webkit, ios and browser.py — this container has no WebKit build and no Python Playwright (E-170); they run on the CI runner for this push.
- CI run 49 on e3fca83 (fpl-gate, 15 Oct 23:29–23:49Z): all 47 steps green, including the three this container cannot run (webkit, ios, browser.py), mc_full 3000 and mc_all (1,000,000 iterations, 136 invariants, 0 failures; also run locally, same result); the combined log carries no line starting FAIL. Local plus CI, nothing in the gate went unrun.

## 16 Oct 2026, Friday, gameweek 7 (feeds 10:11Z, desk research 07:50Z)
- Trigger: the manager's screenshot "Data is 8 hours stale" and "Update and refresh all data" (07:21 SAST). Cause and fix: E-171 (the routine's fresh sessions had no repository; it now fires into this session every two hours, and the app's ↻ and an open on data over two hours old fire it through the viewer's Claude Code Remote connector).
- Desk research 07:50Z: Isidor (SUN) 25%, a major doubt (Sunderland Echo, 05:00Z); Meunier (SUN) out; Brobbey kept at 45% ("training with the squad now"); Mateta (CRY) 15% (cpfc.co.uk, 15 Oct 19:39Z); Kesler-Hayden (COV) 60%, available (Coventry Live, 04:00Z). Liverpool and Chelsea doubts left to the feed's flags.
- Three pulls on Friday: 07:24Z (three price drops: Tzolis, Šeško, Igor Jesus), 09:17Z (hash c737d1548a3f7e47, fully solved and built, 819.36), and 10:11Z, after verify caught Szoboszlai's flag moving 75% → 25% (hash aee46c31067e0766). verify did its job: the 09:17Z build was never shipped.
- Re-solved on aee46c31067e0766: now 820.14 (0.39%), later 817.15, never 810.32, latest (GW19, built) 814.20. Lenses: season 819.85, October-first 813.79 (October 205.18), GW7-first 813.62 (GW7 74.27; time limit, gap 0.62%).
- Plan: Wildcard GW7, captain Haaland, vice Saka, Bench Boost GW8, Triple Captain GW11, £0.6m in the bank. Buys: Janelt, Van Hecke, De Cuyper, Groß, Barry, Leno, Stach, Trafford, Mbeumo, Silva, Gonzalo, Affengruber; Gabriel, Saka and Haaland stay.
- Draft: waivers settled at 10:00Z. Neither claim landed (Verbruggen went to a rival; Tielemans is unowned, so the Buendía claim was evidently not lodged or did not process). After waivers: Tielemans for Buendía can be signed instantly (+2.3 to GW20); Murillo for Affengruber (+10.5) is locked until the GW8 waivers; Mainoo is held back as flagged. Isidor is on the manager's own roster (E-173 corrects this session's chat message saying otherwise).
- Gate, replayed locally in gate.yml's order: 34 of 37 steps green (components 329/329, smoke 73/73, smoke_wk 37/37, verify 34/34, unit_engine 274/274, plan_legality 50/50 and 59/59, buttons 10/10, mc_full 3000 at 323/323, mc_all 1,000,000 iterations, 136 invariants, 0 failures); webkit, ios and browser.py cannot run in this container (E-170) and go to CI.

## 23 Oct 2026, gameweek 8 (feeds 05:38Z, desk research 05:40Z, re-solved 05:51Z; built on the manager's rules of 20 and 22 Oct)

- **Rules applied.** No chip before GW13 (E-181), Wildcard 1 in GW19 (E-179). The one 48-hour exception is used for the Saka flag (E-184).
- **Data.** Input hash cd96607c93c3239e. `state/kwezi.json` advanced to the GW7 picks (E-182): five GW7 transfers, bank £2.3m, 1 free transfer.
- **Plan of record.** Classic GW8: sell Brobbey, Verbruggen and Semenyo; buy Raya, Barry and Mbeumo (2 hits, −8). Captain Haaland, vice Mbeumo. Bench Boost GW13, Wildcard GW19, free hit held (best GW15). Worth 727.14 to GW19.
- **Beside it.**
  - The solver's own best under the GW13 rule: 728.59, wildcard GW13. That is +1.45, inside the 2.5-point tolerance.
  - Never: 723.76.
  - The "Every week equal" lens: 49.0 in GW8 with one free transfer (Semenyo to Mbeumo). It plays the wildcard in GW13, so it is against the manager's choice, and the app and Part M now say so instead of calling it free.
- **Gate, local.**

  | Suite | Result |
  |---|---|
  | tdz | clean |
  | plan_legality (shipped) | 61/61 |
  | plan_legality (reference) | 67/67 |
  | unit_engine | 275/275 |
  | components | 329/329 |
  | smoke | 73/73 |
  | smoke_wk | 38/38 |
  | mc_rules | 42/42 |
  | bake | 46/46 |
  | export_hash | 36/36 |
  | verify | 34/34 |
  | realistic | 8/8 |
  | buttons | 10/10 (170 · 0 · 0 · 0) |
  | mc_full | 3000 iterations, 325/325 |
  | mc_all | 1M iterations, 136 invariants, 0 failures |

  WebKit, iOS and browser.py run on CI only (E-170).
- **Mutations proved red.**
  - an undeclared one-byte edit in classic();
  - the E-181 gate removed;
  - a bogus delta pair;
  - a Bench Boost in GW8;
  - a chip in GW20 (E-183);
  - a free hit in GW8;
  - a chip in GW8 on timing.never.
- **Open.** E-185: the solved eleven starts Saka (d 50%) over Barry, against C1 rule 3. The reply names the rule-3 eleven.

## 23 Oct 2026, 09:30Z: GW8, one free transfer on points (E-186)

- **The manager's choice.** One free transfer for GW8. His last-man-standing league eliminates from GW13, so no survival argument applies this week; the move is the best single free transfer on points.
- **GW8.** Semenyo out, Mbeumo in, 1 free transfer, no hit. Captain Haaland, vice Mbeumo. Bank £2.7m.
- **The plan from GW9.** Re-solved from that squad. Bench Boost GW16, Wildcard GW19. 729.58 to GW19, against the −8 plan's 727.14.
- **Gate, local.**

  | Suite | Result |
  |---|---|
  | plan_legality (shipped) | 63/63 |
  | plan_legality (reference) | 67/67 |
  | unit_engine | 275/275 |
  | components | 329/329 |
  | smoke | 73/73 |
  | smoke_wk | 38/38 |
  | mc_rules | 42/42 |
  | export_hash | 36/36 |
  | verify | 34/34 |
  | buttons | 10/10 |
  | mc_full | 325/325 |
  | privacy | 27/27 |
  | tdz | clean |

  WebKit, iOS and browser.py run on CI.

## 23 Oct 2026, 15:05Z: a new flag after the snapshot; the app not republished (E-187)

- **What the live check found.** The plan's feeds are from 05:38Z. Since then the official feed has changed 24 flags. Two are on the GW8 fifteen:
  - Saka d 50% → i 0% ("Thigh injury – Unknown return date");
  - Calvert-Lewin a → d 50% ("Foot injury", added 13:00Z).
  - Janelt (s, until 31 Oct) and Brobbey (d 75%) are unchanged.
- **The move, re-checked on those flags.** Every legal single transfer was ranked on the GW8–19 expected-points sum, with Saka's GW8 at 0 and Calvert-Lewin's halved.
  - Semenyo to Mbeumo leads with +42.8. The next is van Ewijk to Calafiori, +30.5.
  - No Saka sale makes the top six.
  - The move stands.
- **The eleven, re-picked** by engine.js bestXI and captainPick on a context patched with the live flags.
  - Starting eleven, 4-3-3:
    - GK: Verbruggen
    - DEF: De Cuyper, Guéhi, Tarkowski, Diop
    - MID: Mbeumo, Rogers, Gomez
    - FWD: Haaland, Calvert-Lewin, Brobbey
  - Bench: Kinsky; van Ewijk, Janelt, Saka.
  - Captain Haaland, vice Mbeumo.
  - C1 rule 3 holds, because the bench has no forward at P(start) 0.75 or more.
  - The published app still starts Saka. The reply carries this eleven.
- **Draft, from the Draft API at 15:05Z.** Murillo and Tielemans are status a, unowned, and waivers have been processed. Affengruber and King are still on the roster. Draft flags: Janelt s, Isidor d 50%. Separately, `state/kwezi.json` draft.roster dates from 26 Sep and differs from the live roster. That is a follow-up.
- **Why the app was not republished.** smoke_wk check 18 is red on the Calvert-Lewin flag, correctly. Turning it green needs a fresh pull, and a fresh pull forces the full re-solve chain, which runs past the 16:45Z hard stop. The one D2 exception (E-184) was already used today. CI runs the same live check, so the commit is held locally and goes out with the 29 Oct refresh.

## 31 Oct 2026, GW9 (feeds about 08:55Z; one fresh run inside 24 hours of the deadline, the manager's rule)

- **GW8 as played.** Semenyo out, Mbeumo in (state.cjs, GW8 picks). Bank £2.7m, 1 free transfer.
- **The plan.** Wildcard GW19, Bench Boost GW13. 682.28 to GW19, against the solver's 684.62. GW9 is 4 transfers for −12, captain Haaland, vice Gabriel.
- **Gate, local.** plan_legality 60/60 and reference 67/67, unit_engine 275/275, components 329/329 (after E-189), smoke 73/73, smoke_wk 39/39, mc_full 325/325, verify 34/34, privacy 27/27. WebKit, iOS and browser.py run on CI only.

## 31 Oct 2026, 09:50Z: the survivor league built (E-186), smoke C1 confirmed, two totality fixes

- **Survivor league.**
  - Data: the `fetch_live` survivor block (league 817455, entry ids and scores only).
  - Engine: replay from GW13, with ties assumed all out.
  - Risk: a normal-model risk band, with a walk-forward Brier check against a flat guess.
  - App: the Rivals tab's `rv-survivor` panel. Its data arrives with the next 24-hour refresh, so the panel says so until then.
- **Fixes.** `survivorPhi` and the existing `routeOvertake` returned NaN on junk input (mc_full P05). Both are now total.
- **GW9 check, official feed, 09:21Z.** No flag on the planned fifteen or on the Draft targets. The search index carried no news from this week.
- **Gate, local.**

  | Suite | Result |
  |---|---|
  | unit_engine | 277/277 |
  | components | 330/330 |
  | mc_full | 333/333 |
  | smoke | 73/73 |
  | smoke_wk | 39/39 |

  All 34 suites pass, except WebKit, iOS and browser.py, which run on CI only.

## 31 Oct 2026, 10:30Z: the full version (second run inside the 24-hour window, at the manager's request)

- **Survivor data is live.** 26 members, all scored, ids and scores only (validate_live 104/104).
  - All 26 are still in, since nothing is eliminated before GW13.
  - Your GW9 risk band: medium (8.6%).
  - Walk-forward check over 6 weeks: Brier 0.0430 against 0.0429 for a flat guess. It shows no skill yet and drives nothing.
- **The solver input is unchanged** (hash af6802de1c04c7e3), but the re-solve found a better GW9.
  - Old plan: 4 transfers for −12, 682.28 to GW19.
  - New plan: 3 transfers for −8, 685.03 to GW19. Diop, Saka and van Ewijk out; Gabriel, Tavernier and Silva in; Guéhi kept.
  - Captain Haaland and vice Gabriel are unchanged, as are the bench and the chip weeks (Bench Boost GW13, Wildcard GW19).
- **Gate, local.** All 34 suites green, except WebKit, iOS and browser.py, which run on CI only.
- **Not done.** No GW9 bookmaker odds. There was no time to verify them before the deadline.

## 31 Oct 2026, 10:45Z: as-is panels (N2b), both games

- **The new panels.**
  - Squad tab `sq-asis`: the eleven, captain and bench from the fifteen owned today, with no transfer.
  - Draft tab `df-asis`: the eleven and bench from the roster owned today, with no signing.
  - Both are held by the components check `N2b-as-is-elevens-and-benches-show-in-both-games`.
- **Totality fixes (E-190).** survivorReplay, survivorBacktest, routeOvertake and routeWord.
- **Gate, local.** These suites ran in parallel to meet the manager's 15-minute window; the full `run.sh` runs on CI for this push.

  | Suite | Result |
  |---|---|
  | components | 331/331 |
  | mc_full | 335/335 |
  | smoke | 73/73 |
  | smoke_wk | 39/39 |
  | unit_engine | 277/277 |
  | visual | 56/56 |
  | privacy | 27/27 |
  | buttons | 10/10 |
  | tdz | clean |


## 5 Nov 2026, about 19:55Z: GW10, Draft first, then Classic (the 24-hour window; deadline Fri 6 Nov 18:30Z)

- **Draft (league 46148).**
  - Waivers, pick 1. All three claims landed: King for Tielemans, Bassey for Mukiele, Bobb for McAtee.
  - **The reply's error (E-192).** At 18:41Z the reply said to sign Mbeumo instantly. He was status `l`, locked until the next run.
  - **GW10 XI, chosen for GW10 points only (the manager's ask), 4-5-1:**
    - Sels; Silva, Hill, Bassey, Murillo; Gomez, King, Bobb, Cunha, Xhaka; N.Jackson.
    - Bench: Tzolakis; Guéhi, McBurnie, Isidor.
  - **Auto-sub check.** A simulation of the auto-subs found no signable free agent worth more than 0.2 xP this week.
- **Classic (3546875).**
  - Squad unchanged since GW9: 2 free transfers, £2.7m in the bank.
  - **The manager's ask:** one free transfer, as aggressively as possible.
  - **The move:** Guéhi out, Gabriel in, pinned with `fixed_week.cjs`; no hit, £0.7m left, 2 free transfers into GW11.
  - **XI, 3-4-3:** Verbruggen; De Cuyper, Gabriel, Tarkowski; Mbeumo, Gomez, Rogers, Janelt; Haaland, Brobbey, Calvert-Lewin.
  - **Bench:** Kinsky; Diop, van Ewijk, Saka. Captain Haaland, vice Mbeumo.
  - **Plan:** 622.02 to GW19, against 626.18 for the solver's no-wildcard plan.
- **Team news.** Workflows wf_78fbb6f6-603 and wf_12a39202-c2c researched it and checked each finding independently.
  - Saka is out 6–8 weeks.
  - Calvert-Lewin is a doubt (a foot setback; Farke is hopeful he trains Friday).
  - Guéhi and Hill are rotation risks.
  - Everyone else in either XI is fit.
- **Fixes.**
  - E-191: the XI picker now holds back only P(start) < 0.5.
  - Draft eleven (weekly.cjs): after waivers it uses only signable players; smoke_wk check `draft-eleven-holds-only-owned-or-signable-players-after-waivers`.
  - E-193: two live checks re-stated as rules.
  - E-194: three gate checks re-stated as rules.
- **Gate, local.** The first run was RED 6 of 39. After the fixes:

  | Suite | Result |
  |---|---|
  | smoke | 73/73 |
  | plan_legality | 61/61 |
  | mc_separation | 43/43 |
  | unit_engine | 278/278 |
  | components | 331/331 |
  | smoke_wk | 40/40 |

  The other 30 steps passed in the first run. WebKit, iOS and browser.py cannot run in this container (E-170); they run on CI.

## 6 Nov 2026, about 09:10Z: GW10 under the manager's hold (no transfer until after GW12, E-195)

- **Fresh pull.** 08:43Z, hash 6729c1ba70f88588, then the full solve chain.
- **Holds re-pinned.** `fixed_week.cjs --weeks 3` sets GW10–GW12 to no transfers, so free transfers go 2 → 3 → 4, then 5 into GW13.
- **Plan of record.** 606.56 to GW19, against 630.34 for the solver's own plan.
  - GW13 uses all five free transfers: Gabriel, Konsa, Tavernier, Barry and Silva in.
  - Bench Boost in GW16, Wildcard 1 in GW19.
- **Classic GW10 eleven, no transfer.** The engine's 3-4-3, which simulation also ranks best on the season model: mean 51.3, 90th percentile 68.
  - XI: Verbruggen; De Cuyper, Tarkowski, Guéhi; Mbeumo, Gomez, Rogers, Janelt; Haaland, Brobbey, Calvert-Lewin.
  - Bench: Kinsky; Diop, van Ewijk, Saka.
  - Armband: the rule's captain is Haaland, vice Mbeumo. Mbeumo captain is the differential (0% of rivals against 63–100% for Haaland) for about 0.3 xP.
- **Draft.**
  - The manager signed Affengruber for Bassey and Richards for Guéhi at 20:34Z on 5 Nov. Bassey and Guéhi are now locked until the next waiver run.
  - **Eleven, 4-5-1:** Sels; Silva, Hill, Murillo, Affengruber; Gomez, King, Bobb, Cunha, Xhaka; N.Jackson.
  - **Bench:** Tzolakis; Richards, McBurnie, Isidor.
  - **The only signable move both models favour:** Robinson (FUL) for Richards (+0.49 engine, +0.14 model). Antonee Robinson is predicted to start.
- **News.** Workflow wf_2fb74210-792 read the Friday-morning press conferences and checked each finding independently.
  - Doubts: Calvert-Lewin (foot; did not train Thursday), Guéhi and Boscagli (rotation).
  - Out: Saka.
  - Everyone else in either eleven is fit.
- **Gate, local.** 36 of 39 steps green; WebKit, iOS and browser.py run on CI only. Notable suites:

  | Suite | Result |
  |---|---|
  | components | 331/331 |
  | smoke | 73/73 |
  | smoke_wk | 40/40 |
  | plan_legality | 62/62 |
  | reference | 67/67 |
  | unit_engine | 278/278 |
  | mc_separation | 43/43 |

## 6 Nov 2026, about 15:45Z: the manager's 4-hour refresh (the last full refresh was at 08:43Z)

- **The manager's own call.** "If the app hasn't completely refreshed in the last 4 hours then update and refresh now." The last pull was 6 h 19 min earlier, so a refresh was due.
- **Pull.** 15:02:43Z, then the full solve chain (finished 15:13Z). state.cjs: squad unchanged, 2 free transfers.
- **Hold re-pinned (E-195).** GW10–GW12 are no-transfer weeks; 5 free transfers into GW13.
- **Plan.** Hash 8c02411311c006fa, 607.42 to GW19 (solver's own plan 630.04). The GW13 moves and chip weeks are as in the morning run.
- **No live input moved for either eleven since 08:43Z.**
  - FPL flags unchanged: Calvert-Lewin d 75%, Saka i 0%.
  - Draft roster unchanged. Engine and season-model values identical.
  - The Classic simulation again puts 3-4-3 first: mean 51.34, 90th percentile 68.
- **News.**
  - The afternoon workflow (wf_e716e53c-580) stalled: both researchers waited over 10 minutes on web tools when the connectors dropped. The release did not wait for it.
  - A direct check found nothing new. Maresca's press conference gave no team news on Guéhi or Dias. Calvert-Lewin's Friday training is still unconfirmed; Leeds play Saturday at 12:30.
- **Gate, local.** 36 of 39 steps green; WebKit, iOS and browser.py run on CI only. Notable suites:

  | Suite | Result |
  |---|---|
  | components | 331/331 |
  | smoke | 73/73 |
  | smoke_wk | 40/40 |
  | plan_legality | 62/62 |
  | reference | 67/67 |
  | unit_engine | 278/278 |
  | mc_separation | 43/43 |
  | mc_all | 0 failures |

## 20 Nov 2026, about 11:05Z: GW11, the routine's 24-hour refresh (deadline Sat 21 Nov 11:00Z)

- **Pull.** 11:05:03Z, then the full chain to 11:11:51Z. state.cjs: squad unchanged, bank 2.7, **3 free transfers** into GW11, confirmed through GW10.
- **Hold re-pinned (E-195).** `fixed_week.cjs --weeks 2`: GW11 and GW12 no transfer; 5 free transfers into GW13.
- **Plan.** Hash 2f20653cc20d2d10, 562.01 to GW19 (wildcard GW19, the manager's choice); the solver's own plan plays the wildcard in GW13 for 582.35. Bench Boost GW14.
- **Classic GW11.** 4-4-2, captain Haaland, vice Gomez. Flags: Guéhi d 75%, Brobbey i, Saka i ("expected back 20 Dec" in the FPL feed).
- **Draft.** waivers_processed false at the pull (GW11 waivers 11:00Z); the sheet is claims. Xhaka i on the roster.
- **E-196.** smoke_wk went red on the Konsa rule (the C2 protocol sold Guéhi on a doubt); fixed in sellCandidates, no test loosened.

## 20 Nov 2026, about 17:40Z: GW11, the day's second run, at the manager's request (deadline Sat 21 Nov 11:00Z)

- **Why a second run.** The rule is one run per gameweek. At 16:35Z the manager sent fresh screenshots of both teams. The morning run's Draft half was wrong: its pull at 11:05Z was taken five minutes into the waiver run (waivers_processed false, processing_status "w"), so version 32 told him to claim eight players after claims had closed (E-198). CI was red on the morning commit (E-197), and the page had been republished before CI was read (E-199). It is not an E-184 case: no flag moved on the captain or the vice. He approved the second run before it started.
- **Decision first (E-188).** The reply went out before any app work, from the season model on feeds read in memory between 16:41Z and 17:10Z, and five independent read-only checks re-derived it (live signability, a search to beat the Draft signings, the Classic eleven, the CI failure, the refresh plan).
- **Pulls.** 17:20:01Z, then 17:39:12Z. The second was mine to cause: one desk-research source line was written with a time range the Lab cannot turn into SAST, components D6 went red on it, and a bake never runs without a pull (E-163). Between the two pulls one flag moved (Heaven, MUN, a to d; in neither squad), so the input hash moved from 338fb4390cf9047d to b3ce126c40e2caa9 and the plan was solved again. Stage times from the logs: pull 17:39Z, solve chain 17:39:30Z to 17:44:50Z, holds re-pinned, plan, weekly block and build by 17:45:16Z.
- **state.cjs.** GW10 picks, the fifteen unchanged, bank 2.7, 3 free transfers, confirmed through GW10.
- **Hold re-pinned (E-195).** GW11 and GW12 no transfer; 5 free transfers into GW13.
- **Plan.** Hash b3ce126c40e2caa9, 560.91 to GW19 (562.01 at 11:05Z; the difference is Guéhi's lower start chance). The solver's own plan plays the wildcard in GW13 for 583.36. Bench Boost GW14, Wildcard 1 GW19.
- **Desk research (pipeline/intel.js, the GW11 block).** One override: Guéhi 0.35 against the feed's 75% (Sports Mole, 18 Nov: "major doubt", hip, chances "understood to be slim"). Le Bris confirmed Xhaka and Brobbey miss Aston Villa (Premier League News Now, 20 Nov); the feed already has both out. Two pages were opened and dated; every other search result was older than 16 Nov or undated and was discarded.
- **Classic GW11, no transfer.** 4-4-2: Verbruggen; De Cuyper, Tarkowski, Guéhi, van Ewijk; Gomez, Rogers, Mbeumo, Janelt; Haaland (captain), Calvert-Lewin. Bench: Kinsky; Diop, Saka, Brobbey. Simulation at the feed's 75%, 90,000 draws: 52.5; the line-up saved on the site (Brobbey starting) 52.4; Rogers as captain 49.8. With Guéhi at 0.25, starting him or Diop is level (51.56 against 51.54), so he starts and Diop is first substitute. Flags: Guéhi d 75%, Brobbey i, Saka i (the feed says back 20 Dec).
- **Draft GW11.** waivers_processed true; the manager lodged no claim. As-is best eleven 39.30 (4-4-2). Best fifteen to GW20 found on the season model, and not beaten by an independent search: Tonali, Janelt and McAtee for Xhaka, Bobb and King, and Mukiele for Robinson: 42.55 this week, +19.4 to GW20. The exact best for GW11 alone is 43.62 (Tonali, Anderson, Janelt, Richards and Pinnock for Xhaka, King, Bobb, Robinson and Affengruber), 7.5 worse to GW20. The two engines disagree on McAtee and on the order of the three defenders; both rate Tonali the best add. The app's sheet names the same four signings but pairs Mukiele with Affengruber and counts a backup as a signing (E-200, open); it also lists Gibbs-White and Schade, locked until the next waiver run.
- **Fixes.**
  - E-197: qa/ios.cjs waits for `data-store` to leave "pending" before it reads the first-launch note. The assertion is unchanged, and the detail names failing contexts first.
  - E-198: pipeline/pull.sh exits 4 on a pull taken in the middle of the waiver run. qa/pull_guard.cjs 29/29, with the mutation.
  - E-199: the republish waits for the CI run on the pushed commit.
- **Gate, local.** 36 of 39 steps green. webkit, ios and browser.py cannot run in this container (E-170); the iPhone fix is CI's to prove. Notable suites:

  | Suite | Result |
  |---|---|
  | components | 331/331 |
  | smoke | 73/73 |
  | smoke_wk | 40/40 |
  | plan_legality | 61/61 |
  | reference | 67/67 |
  | unit_engine | 278/278 |
  | verify | 34/34 |
  | pull_guard | 29/29 |
  | mc_separation | 43/43 |
- **CI run 71 (commit 3d2bf8d), read before any republish.** The iPhone suite passed with the E-197 wait (the check that was 11/12 in the morning is green). The run was red on a different suite, browser.py: the Review tab's full-page histogram 4.60 points from its baseline against a 4.5 tolerance, both colour schemes (E-201). The morning's run had stopped before browser.py, so this was its first run on GW10's data.
- **E-201.** browser.py now runs in this container (Python Playwright installed against the preinstalled Chromium) and reproduced it at 4.66. A section probe named the growth: Review's two sections carry a row per played gameweek. The baseline, recorded on 9 Oct with five gameweeks played, was re-recorded with `--write-baseline`; the suite is 185/185; `--mutate invert` fires all 36 picture checks and `--mutate reflow` none. The tolerance is unchanged. The page is republished only after the CI run on the commit that carries this line is read green.

## 20 Nov 2026, about 18:50Z: the manager's form lists, checked against the Draft advice (no pull, no solve)

The manager sent four more screenshots (taken at about 16:46Z, read at about 18:38Z): the Draft site's available players sorted by form, ten a position. Nothing was pulled, baked or solved; every figure is from the committed 17:39Z block (hash b3ce126c40e2caa9). Draft expected points throughout; no Classic figure appears in this section.

- **The lists reconcile with the feed.** All 40 names are in the block's free-agent pool. A read of the official Draft feed at 18:44Z matched the block on status, owner, flag and chance for all 573 players; none of the suggested signings had been taken.
- **Season model, exhaustive search (an independent script, the whole fit pool of 361).** The best fifteen to GW20 is still Tonali, Janelt and McAtee for Xhaka, King and Bobb, and Mukiele for Robinson: 42.55 in GW11, 438.42 to GW20 (as-is 39.30 and 419.01); the runner-up is 0.56 behind. The best set of four for GW11 alone is 43.45 (Richards, Pinnock, Tonali, Anderson); the five-signing 43.62 recorded above still stands.
- **Best of the 40, single swaps (GW11 / to GW20).** Van den Berg for Robinson +1.15 / +4.25; Smith (BOU) for Robinson +0.67 / +2.84; Mac Allister for Xhaka +0.85 / +1.16; Jair Cunha for Robinson +0.04 / +1.99. Roefs for Sels 0.00 / -0.40. No free-agent forward moves the squad's value (0.00 across all 27). None of the 40 is in either best set.
- **Madueke (E-202).** Start rate 0.48 on the model, 90 minutes in each of GW8 to GW10 with Saka out (feed: back 20 Dec). At the measured 0.70 for GW11 to GW16 and the plain rate after: for King +0.40 / -0.11, for Xhaka +0.80 / +0.22; the best set of four including him 41.83 / 436.44, which is 1.98 below the advice to GW20.
- **The second engine (src/engine.js, next gameweek / five weeks).** As-is 37.59 / 138.38. Tonali for Xhaka 39.56 / 141.61, the one swap both engines back outright. Mukiele for Robinson adds nothing there (he does not make its eleven at a 0.66 start rate) and +0.79 / +7.07 on the season model. The four together score 39.44 / 139.53 on it, below Tonali alone: it rates King and Bobb above Janelt and McAtee. Kamara (AVL) for Bobb on top of the first two is positive on both: +0.46 / +1.49 to GW20 on the season model, +0.99 / +2.37 on the second engine.
- **Team news, dated 18 to 20 Nov, predictions only.** Tonali, Mukiele and Janelt are in every predicted eleven found. McAtee is the least certain of the four: one outlet has him at 60%, in a deeper role only while a team-mate is doubtful. O'Nien, top of the defenders' form list, is predicted to lose his place. Saka's injury was reported on 20 Nov as about eight weeks, with a return no earlier than 20 Dec.
- **What the reply said.** The four signings stand, ranked by confidence: Tonali for Xhaka, then Mukiele for Robinson, then Janelt for King and McAtee for Bobb as optional (the engines split), with Kamara for Bobb named as the third signing both engines back.
- **CI.** Run 72 on dcc057c stalled on the runner's browser download (in progress from 18:29:53Z; the step took 51 seconds on run 71). No check had failed, and the page was not republished on it (E-199). This commit's own run is the one read before the republish.

## 20 Nov 2026, about 19:40Z: the manager reports three sheet names cannot be signed (E-203; no pull, no solve)

- **The report.** N.Williams, Gibbs-White and Schade are unavailable on the Draft site. The live feed at 19:38Z agrees: all three at status l (dropped since this week's waiver run, unowned), and the six locked players are the same six as in the 17:39Z block. His roster in the feed was unchanged, and Tonali, Mukiele, Janelt, McAtee and Kamara were still at status a.
- **What the sheet said.** It opened with Gibbs-White and Schade as first choices, each marked locked until the next waiver run, and listed the signable players as their backups (E-203). Version 33 of the page still carries that sheet; nothing was rebuilt tonight.
- **What the reply said.** This week: Tonali for Xhaka, Mukiele for Robinson, then the optional pair. Next run (Thu 26 Nov 18:30Z, first pick): Gibbs-White for King +14.0, N.Williams for Affengruber +4.4 if his flag has cleared, Schade for Bobb about +3, all Draft expected points for GW12 to GW20 on the 17:39Z block with the first two signings made.

## 21 Nov 2026, from about 06:40Z: GW11, a third run at the manager's request, and the two-part Draft sheet (E-203, E-200)

- **Why a third run.** The manager asked for the two-part Draft sheet to be live before the 11:00Z deadline ("Complete"). The first gate on the 17:39Z block went red on verify.sh: overnight price moves meant the committed block no longer matched the live feed. Offered a fresh pull or no pull, he chose the fresh pull, which overrides the one-run rule for this gameweek. It is not an E-184 case: no flag moved on the captain or the vice.
- **Pull 06:41:54Z** (74 feeds). Changes since 17:39Z: 11 prices, no flags. Raya 6.2 to 6.3, Wirtz 7.2 to 7.3; Dowman, Barkley, Simms, King, Hjertø-Dahl, Guéhi (6.0 to 5.9), Mbeumo (7.9 to 7.8), Fletcher and Dubravka each down 0.1. Draft: waivers still processed. One rival signed Alysson and Guéhi and dropped Branthwaite and Belloumi, who are locked until the next run. The manager's roster is unchanged, and all four sign-now players were still at status a.
- **Plan.** Hash 64cda385a664778d, 560.14 to GW19 (560.91 at 17:39Z). Bench Boost moves from GW14 to GW16; Wildcard 1 stays in GW19. The hold (E-195) was re-pinned. Part M was regenerated with `--replaced`, because the plan hash moved.
- **Classic GW11: no transfer.** Unchanged from 17:39Z. 4-4-2: Verbruggen; De Cuyper, Tarkowski, Guéhi, van Ewijk; Gomez, Rogers, Mbeumo, Janelt; Haaland (captain), Calvert-Lewin. Bench: Kinsky; Diop, Saka, Brobbey. Vice-captain Gomez.
- **Draft GW11: the sheet now has two parts.** The builder is `buildDraftSheet` in src/mc_analysis.js. weekly.cjs and precompute.cjs both call it, and precompute refuses on any difference.
  - **Sign now, as free agents:**
    1. Mukiele for Robinson +7.9
    2. McAtee for King +6.1
    3. Janelt for Xhaka +3.1
    4. Tonali for Bobb +2.4

    Gains are Draft expected points to GW20 on the roster. The roster goes from 418.9 to 438.4, and this week's best eleven from 39.29 (4-4-2) to 42.55 (4-5-1).
  - **Locked until the next waiver run** (Thu 26 Nov 18:30Z; he claims 1st of 8). Each claim assumes the signings above are done:
    - Gibbs-White for Tonali +11.4
    - Branthwaite for Affengruber +2.2
    - Schade for Janelt +0.6

    Branthwaite joined the list this morning, when he was dropped.
  - **Held back because flagged:** N.Williams (d 75%).
  - **What the old sheet got wrong.** No line says "first choice" or "backup" (E-203). Mukiele is now paired with Robinson, the worst drop in his position, where the old sheet paired him with Affengruber (E-200, closed for this phase).
  - **The second engine disagrees on two lines.** src/engine.js draftEV, over five gameweeks, scores Mukiele for Robinson at -0.48 and McAtee for King at -1.43. The weekly block prints both figures.
- **Word counts at 390 px, first paint.** Draft tab 334 words (gate 500). Landing 71 (gate 110).
- **Default state.** The seeded Draft roster is now the four sign-now drops plus the seven starters the signings leave: 11 of the 15. Sels, McBurnie, Isidor and Affengruber are not seeded, as before, because the block names only the claims and the eleven.
- **E-204.** After the pull, unit_engine's LIVE-the-transfer-plan-reaches-the-week's-limit-not-the-search's went red. It required four or more swaps at FT4 on the live data. With Wirtz up 0.1 the bank after three swaps is £0.6m, and no fourth swap is affordable. With £10m more in the bank, the same search makes five swaps. The check was re-stated as its rule: past three swaps at FT4, or past three with the budget lifted. A new mutation, a copy of the engine with the E-090 cap put back, must turn it red, and does. unit_engine 279/279.
- **Gate, local.** webkit and ios are CI-only here (E-170).

| Suite | Result |
  |---|---|
  | components | 337/337 |
  | smoke | 73/73 |
  | smoke_wk | 47/47 |
  | unit_engine | 279/279 |
  | mc_optimisers | 51/51 |
  | mc_rules | 46/46 |
  | mc_separation | 45/45 |
  | plan_legality | 61/61 and 67/67 (reference) |
  | verify | 34/34 |
  | waiver_log | 13/13 |
  | parity | 51/51 |
  | privacy | 27/27 |
  | browser | 185/185 on the old baseline, before the re-record |

  37 of 39 steps green. The two red steps are webkit and ios: WebKit is not installed in this container, and CI runs both.

- **browser.py (E-201).** A section probe compared the committed page with the new one, all sections open at 390 px:
  - Draft grew from 6118 to 6634 px. df-claims went from 357 to 949, now that it holds both parts; df-solved from 430 to 479; df-waivers fell from 920 to 794.
  - Now went from 4489 to 4621 and Squad from 2253 to 2379 (the landing's Draft line and today's data). Plan went from 6722 to 6648.
  - Rivals, Chips, Odds, Review and Lab were unchanged.

  The baseline was re-recorded with `--write-baseline`, and the tolerance is unchanged. Results on the new baseline:
  - plain run: 185/185;
  - `--mutate invert`: all 36 picture checks fire (Draft dark: signature mean 208.31 against a tolerance of 40, histogram 85.41 pp against 4.5);
  - `--mutate reflow`: no picture check fires, while the overflow walk fires four times on the Squad tab, as designed.

  A 390×844 screenshot of the Draft tab shows the order Sign now, Cannot be signed this week, then the held-back note.

- **Still open.**
  - weekly.js and Part M say "until the GW11 deadline" but are not marked stale once it passes; the app's tab is.
  - Part two has no rival model: with pick 1 the first claim is safe, and lower places are not modelled.
  - E-200 stays open for the sheet before a waiver run.
  - E-202 (start rates for new starters) is open.

## 21 Nov 2026, from about 07:30Z: the pre-ship review of the two-part sheet, version 34 live, then E-205 (version 35)

- **Version 34.** CI run 75 on 20351fc was green at 07:43Z. A read-only workflow checked the build before it went live:
  - Live Draft at 07:32Z: all four sign-now players at status a and unowned; all four drops on the roster; Gibbs-White, Branthwaite and Schade at status l; the roster identical to the block; no ownership change since 06:41Z.
  - Live Classic at 07:34Z: no status, chance, news or price changed across all 672 players; no GW11 transfer made; bank £2.7m.
  - Render: the page's lines match data/weekly.js line for line, with no "first choice" or "backup". Draft first paint 334 words, landing 95.

  Version 34 was republished at 07:46Z and read back: the published page holds the local build, df-signnow, the 06:41:54Z data and plan 64cda385a664778d.
- **The review.** 11 findings, each sent to two skeptics told to refute it; 9 survived (E-205). The two that matter for the manager:
  - The place at Thursday's run is 1st or 2nd of 8, not 1st. It is 2nd if he beats Unique Stars in GW11; the app's head-to-head gives that 48.4%.
  - The next-run claims disappeared at the GW11 deadline.
- **The fix, built in a scratch worktree** while the skeptics read the committed tree, then applied:
  - src/mc_analysis.js: waiverPlaceRange, the held-back rule, and an `until` marker on a signing the next run swaps out.
  - pipeline/weekly.cjs and pipeline/partm.cjs: the place range and "lodge it as a claim before then".
  - src/ui.jsx: the nextonly state, stricter line checks, the title worked out while the section is closed, the landing total said to be a total, held-back players in the flag watch, empty-case headings, the held-back note out of the next-run panel, the next run's checklist item, and the phase paragraph saying how the next order is set.

  The outputs rebuilt in the main checkout match the worktree's byte for byte, except dist/index.html, where the worktree's build carried the symlinked node_modules path in esbuild's comments. The main checkout's build is the one shipped. Plan, weekly and export hashes are unchanged; no pull, bake or solve.
- **What the Draft tab says now.**
  - Sign now: Mukiele for Robinson +7.9; McAtee for King +6.1; Janelt for Xhaka +3.1, to GW11; Tonali for Bobb +2.4, to GW11.
  - Locked until Thu 26 Nov 20:30 SAST, where he claims 1st or 2nd of 8: Gibbs-White for Tonali +11.4; Branthwaite for Affengruber +2.2; Schade for Janelt +0.6.
  - Held back: N.Williams, now priced for Mukiele at +3.6 from GW12 on the roster both parts leave. It was previously priced for Affengruber at +4.5, but Affengruber is the drop for the Branthwaite claim.
- **Gate, local.**

| Suite | Result |
  |---|---|
  | components | 348/348 |
  | smoke_wk | 49/49 |
  | mc_optimisers | 59/59 |
  | unit_engine | 279/279 |
  | mc_rules | 46/46 |
  | mc_separation | 45/45 |
  | smoke | 73/73 |
  | verify | 34/34 |
  | plan_legality | 61/61 and 67/67 (reference) |
  | privacy | 27/27 |
  | browser | 185/185 |

  37 of 39 steps green. The two red steps are webkit and ios: WebKit is not installed in this container, and CI runs both.

- **browser.py (E-201).** A section probe compared version 34 with the fix, all sections open at 390 px:
  - Draft grew from 6634 to 6724 px; df-claims went from 949 to 1040, 274 to 336 words.
  - Now grew from 4621 to 4817 (the next-run checklist item and the longer landing line).
  - Squad and Plan were unchanged.

  The baseline was re-recorded with `--write-baseline`, and the tolerance is unchanged. Results:
  - plain run: 185/185;
  - `--mutate invert`: all 36 picture checks fire (Draft dark signature 208.20 against 40);
  - `--mutate reflow`: no picture check fires.
- **Word counts on first paint, 390×844.**

  | | Landing (gate 110) | Draft tab (gate 500) |
  |---|---|---|
  | Now | 97 | 396 |
  | At 14:00Z, after the deadline (page clock set) | 41 | 344 |

  Screenshots before and after the deadline show, after it, the closed sign-now note, the three claims under "Claims for the next waiver run", and the place as 1st or 2nd of 8.

- **Still open.**
  - After the deadline the landing shows the match-day card, not the Draft line; the claims are on the Draft tab and in the checklist.
  - The routine still runs after the Thursday waiver run (E-198), so the claims are not refreshed before it. The manager re-checks flags before lodging.
  - E-200 stays open for the sheet before a waiver run; E-202 is open.

## 26–27 Nov 2026: GW12, a run that never shipped, a second pull at 07:14Z, E-206 and E-207 (version 36)

- **The Thursday waiver run (26 Nov 18:30Z), against E-205.**
  - The manager beat Unique Stars 73–34 in GW11, finished the gameweek 7th on 10 points and picked **2nd**. That is inside the range the app had said, "1st or 2nd of 8".
  - His one lodged claim, Arrizabalaga for Sels, landed. Gibbs-White, Branthwaite and Schade were not lodged.
  - Gibbs-White went to Saka Potatoes, who picked 6th. Unique Stars, at 1st, did not claim him, so a claim from 2nd would have landed.
  - Branthwaite and Schade became plain free agents.
- **GW11 Classic** was played as planned: no transfer, Haaland captain, 34 points against the game's 35, 7 on the bench.
- **The first run, 26 Nov.**
  - Pulled at 19:28:21Z, an hour after the waiver run, with `waivers_processed` true. Plan 8c00d89b3c15f1dd, 508.47 to GW19.
  - The chain stopped at latest_wildcard.py: GW19 is now inside the solved window, so the manager's GW19 wildcard plan would have been dropped silently. This is E-206, fixed in the script, with a plan_legality check and its mutation.
  - The first full gate went red on three checks that rested on the day's data, one of them a false rule about avoidable points. This is E-207: each check was re-stated as its rule, with a mutation where it had none, and the Review copy was corrected.
- **Overnight.** A container restart stopped the second gate and the pre-ship workflow before anything was committed. The working tree and the scratchpad survived.
- **27 Nov, 07:05Z, read-only live check.**
  - Classic:
    - ten prices moved, four of them in the squad (De Cuyper 5.5 to 5.6, Haaland 15.8 to 15.7, Kinsky 4.4 to 4.5, Brobbey 5.7 to 5.6);
    - no status changed on any of the fifteen;
    - the feed filled `chance_of_playing_next_round` (null to 0 or 100) for about 390 players without changing their status;
    - two new d flags (Kroupi.Jr, Methalie), neither owned.
  - Draft: the three sign-now targets were still unowned at status a, and the three drops were on the roster. Another team signed Okafor overnight; he is not on the sheet.
  - verify.sh's `live-prices-exact-for-every-squad-and-plan-player` could not pass on the 19:28Z block, in the gate or in CI, and E-199 forbids republishing before CI is green.
  - The manager was offered a fresh pull or no pull, and chose the fresh pull. It overrides the one-run rule for this gameweek, as on 21 Nov. It is not an E-184 case: no flag moved on the captain or the vice.
- **Pull at 07:14:57Z** (78 feeds), after today's price change; the next one falls after the deadline.
  - Plan **d124125fa8a15576**, 509.32 Classic expected points to GW19 with the manager's GW19 wildcard.
  - The solver's own plan plays the wildcard in GW13 for 527.87. Never: 507.17. Best free-hit week GW15, +5.37.
  - The hold (E-195) was re-pinned for its last week: 4 free transfers into GW12, 5 into GW13.
  - Part M was rewritten with `--replaced` from HEAD. The unshipped 19:28Z plan is recorded there as never shipped.
- **Classic GW12: no transfer.**
  - 4-4-2: Verbruggen; De Cuyper, Diop, Guéhi, van Ewijk; Gomez, Mbeumo, Janelt, Rogers; Calvert-Lewin, Haaland.
  - Bench: Kinsky; Tarkowski (s, until 13 Dec), Saka (i, back 20 Dec), Brobbey (i). None of the three outfield subs can come on.
  - Captain Gomez, vice Mbeumo, by src/engine.js `captainPick` (Gomez xp1 6.41, EV 12.28; Mbeumo 8.68; Calvert-Lewin 8.57; Haaland 8.42).
  - The season model (src/mc_engine.js `ep`, GW12) ranks Calvert-Lewin 4.98, Haaland 4.61, Mbeumo 4.50 and Gomez 3.96. The reply states both, and the plan of record follows C1 rule 2.
  - The hold's cost on the model: the best plan without a wildcard is 516.77 against never's 507.17, about 9.6 points to GW19. It is a lens, not advice: the manager's rule stands.
- **Draft GW12: unchanged from the 19:28Z run, line for line.**
  - Sign now: N.Williams for Affengruber +2.5; Anderson for Tonali +1.9; Roefs for Arrizabalaga +1.7. Gains are Draft expected points to GW20; the roster goes from 403.1 to 409.1.
  - Next run: Mon 30 Nov 18:30Z (20:30 SAST), place 1st to 3rd of 8, set by the table after GW12. No claims.
  - As is, with no signings (the app's df-asis: the engine's best legal eleven on GW12 expected points): 4-4-2, Tzolakis; Hill, Silva, Murillo, Mukiele; Gomez, Janelt, McAtee, Cunha; McBurnie, N.Jackson. Bench: Arrizabalaga, Affengruber, Tonali, Isidor. Against the manager's saved 4-5-1, that means McBurnie in for Tonali.
  - Correction: this morning's reply said to start Affengruber and McBurnie for Tonali and Janelt. That came from a figure worked by hand on 26 Nov (5-3-2, 46.40 against 45.31) that the app does not reproduce. The reply corrects it to the app's eleven.
- **Gate, local.**

| Suite | Result |
  |---|---|
  | components | 350/350 |
  | mc_render | 67/67 |
  | mc_rules | 46/46 |
  | plan_legality | 61/61 on data/plan.json and 68/68 (reference) |
  | smoke | 73/73 |
  | smoke_wk | 48/48 |
  | unit_engine | 279/279 |
  | mc_optimisers | 57/57 |
  | verify | 34/34 |
  | waiver_log | 13/13 · 127/127 claims across 11 gameweeks |
  | privacy | 27/27 · 173 files · 24484240 bytes |
  | visual | 56/56 |
  | browser | 185/185 (in the gate, on the baseline re-recorded at 07:45Z) |
  | mc_full / mc_all | 3000 iterations / 1,000,000 iterations, green |

  Gate 13 (08:27Z to 08:43Z): 37 of 39 steps green. The two red steps are webkit and ios: WebKit is not installed in this container, and CI runs both (E-170). Gates 11 (07:27Z) and 12 (08:04Z) ran on the two earlier states of the tree, also 37 of 39.

- **browser.py (E-201).** The section probe compared the committed page (21 Nov data) with the new one, all sections open, at 390 px, clock 27 Nov:
  - Plan grew from 4473 to 6807 px, because the committed page, read on 27 Nov, shows only a short stale note where the new one draws the GW12–19 plan.
  - Review gained the GW11 rows (2595 to 2707 px).
  - Draft changed with the sheet (df-claims 374 to 675 px).
  - Command, Squad, Rivals, Chips and Lab moved with the day's data. Odds was unchanged.

  The baseline was re-recorded with `--write-baseline` at 07:45Z, and again at 08:45Z on the final paint, after the two fix rounds changed Review and Draft copy. The tolerance is unchanged. On the final baseline:
  - plain run: 185/185;
  - `--mutate invert`: all 36 picture checks fire (Draft dark: signature mean 208.12 against a tolerance of 40, histogram 85.98 pp against 4.5);
  - `--mutate reflow`: no picture check fires, while the overflow walk fires four times on the Squad tab, as designed.

  A 390×844 screenshot of the Draft tab shows the phase paragraph naming the run just gone, the three sign-now lines, and the empty next-run panel with "1st to 3rd of 8".

- **The pre-ship review** (a read-only workflow, 07:28Z to 07:49Z, 8 agents):
  - **Live Draft at 07:28Z.**
    - The three targets are at status a and unowned. The 15-man roster is identical to the block.
    - No ownership or status changed anywhere in the league since 07:14:57Z. Gibbs-White is owned by Saka Potatoes.
    - The GW13 waiver run is Mon 30 Nov 18:30Z. All 81 GW12 results were enumerated: the manager's place at that run can be 1st, 2nd or 3rd and nothing else. The GW12 opponent is Saka Potatoes.
  - **Live Classic at 07:28Z.**
    - Nothing changed on any of the fifteen since the block. No GW12 transfer was made, the bank is £2.7m, and the GW13 deadline is 2026-12-01T18:30Z.
    - The eleven is forced: there are ten fit outfielders.
    - Watch item: Mbeumo, the vice, started GW11 but played 21 minutes. He carried no flag at 07:28Z; re-check him after Manchester United's press conference.
  - **Render.**
    - The page carries hash d124125fa8a15576 and data time 07:14:57Z.
    - The Classic eleven and armband, and the df-signnow lines and gains, match data/weekly.js.
    - The Review tab has its GW11 rows.
    - First paint: landing 85 words, Draft 265.
  - **Found:**
    - E-208: the phase paragraph gave a single place for the next run, and the empty next-run panel gave no range.
    - The code review returned five findings. Two were verified by two skeptics each: the GW19 run in E-206, and the "avoidable bench points" notes. Three were judged inline: the net-bench bound, the skipped GW20 fixture and the pluralisation. All are fixed.
- **The fix-round review** (08:05Z to 08:16Z, 10 agents):
  - Verified by two skeptics each:
    - the Review tab's Draft footer;
    - the E-208 check resting on the day's sheet, a finding both reviewers raised;
    - the E-205 mutation, which could never fail.
  - Judged inline:
    - the phase paragraph when the place is exact or there is no next run;
    - the unknown-place wording;
    - the grammar of the stop notes;
    - the GW19-run wildcard wording on the Plan tab and in the weekly block.
  - All are fixed, with checks on constructed copies and mutations that run the same predicates (E-207, E-208 addenda).

- **Lesson.** A run started at the deadline minus 23 hours must be committed and green before the overnight price change (about 01:30Z), or it needs a second pull. The routine stays at the deadline minus 23 hours, because it lands an hour after the Draft waiver run and the free agents go to whoever signs first.
- **Still open.**
  - E-200 stays open for the sheet before a waiver run.
  - E-202, start rates for new starters, is open.
  - The landing after a deadline still shows the match-day card rather than the Draft line.

## 30 Nov 2026: GW13, the December assault: the free hit placed by the manager's rule (E-209), a run before the waivers and one after (version 37)

- **The ask (30 Nov).** "Update and hyper-focus on a full-on assault on the December month to maximise points." The manager chose two runs: one now, before the Monday Draft waiver run (18:30Z), for the claim and the December plan, and the scheduled one tonight (19:30Z) for the final moves.
- **His chip rule, 30 Nov:** "Wildcard needs to be take for gw19 in order to prime the squad for maximising points scored. The other chips should be taken in December but in the gw that maximises points scored." The triple captain is spent; the wildcard, bench boost and free hit are left.
- **Pre-waiver pull at 07:12:24Z** (GW12 bonus still pending). Plan 2997bc7c9c608df7. FT 5, bank £2.7m, confirmed through GW12.
  - The plan of record held the free hit, priced only as a lens: the optimiser cannot place one. Set one ends at GW19, so a held free hit is lost.
  - A scratch scan (each December week for the free hit, the weeks after it solved again) found every week better than holding it. GW15 was the best: 464.98 to GW19 against 461.05.
  - The wildcard in GW13 instead would give 470.78, but the manager keeps it in GW19.
- **E-209, built and tested before anything shipped.**
  - `pipeline/free_hit.py` builds the scan as a pipeline step.
  - `plan.cjs` 4b3 folds the best week over the GW19 wildcard plan.
  - Both rule replays now put the squad and the bank back after a free-hit week. Before this, the first legality run over the free-hit plan showed GW16 as "10 moves, 9 hits" and the bank at −0.4 for GW17 to GW19.
  - The step reproduced the scan exactly, with every re-solve HiGHS Optimal:

    | Free hit in | Total to GW19 |
    |---|---|
    | GW13 | 462.62 |
    | GW14 | 462.75 |
    | **GW15** | **464.98** |
    | GW16 | 461.47 |
    | GW17 | 463.20 |
    | GW18 | 462.55 |

  - The bench boost stays in GW16.
  - plan_legality 59/59, with E-209 and its two mutations.
- **Classic GW13, morning plan:**
  - 5 transfers, no hit: Gabriel, Konsa, Hill, Tavernier and Evanilson in for Guéhi, Tarkowski, Brobbey, Saka and van Ewijk.
  - Captain Haaland, vice Rogers. £1.4m in the bank, 1 free transfer into GW14.
  - Then free hit GW15, bench boost GW16, Wildcard 1 GW19.
- **Draft, pre-waiver:**
  - One claim, Mbeumo in for Anderson (MID), worth +8.9 to GW20 and landing in 84% of runs. Under the stress test he is taken first.
  - No backup cleared the fit-only filter. The manager was told before 20:30 SAST.
- **Why the morning build did not ship.**
  - GW12 was still in play: every match had kicked off, but `finished` was false at 07:12Z and still false at 07:45Z.
  - Four suites are written for a finished week and went red on that data:
    - validate_live ("current_event … is finished");
    - bake A4 and A6 (GW12 reported 10 against 29 rebuilt);
    - mc_data's season total (603 against 622).
  - CI would fail the same way, and E-199 forbids republishing before CI is green.
  - The code was proven on the morning's data (everything else green except webkit and ios, which are CI-only). It ships with tonight's post-waiver run. That run's prompt now waits for `finished` before pulling.
- **E-210:** two first-paint checks rested on the day's data:
  - A-TabDraft, through the head-to-head while a gameweek is in play;
  - D1's word count, which counted nine middots in the first five-transfer week (104 words).
  
  A constructed variant and a comma join fixed them; components 352/352.
- **Pre-ship code review (30 Nov, about 08:00–08:30Z).**
  - Ten agents: two reviewers, two skeptics on each of the top four findings, and none was refuted.
  - Seven minor defects, none reachable on today's plan. All are fixed and listed in the E-209 addendum:
    - the manager's fixed weeks;
    - where the free-hit plan came from;
    - the triple-captain flag in the re-solve;
    - two legality mutations;
    - the wildcard's like-for-like cost on the Plan tab (9.7, both plans holding the free hit, not 5.8);
    - copy for a plan that opens with the free hit.
  - plan_legality is now 61/61 with the provenance check and its mutation.
- **Second gate on the morning data.** Everything green except:
  - the four suites written for a finished week (validate_live, bake A4/A6, mc_data);
  - webkit and ios, which run in CI only.
  
  Counts: components 352/352; plan_legality 61/61 and 69/69 on the reference plan; browser.py 185/185.
- **Round 2, the manager's ask re-sent with ultracode on (about 08:50–10:00Z).**
  - CI on 9b9dd0d failed only on the stale 27 Nov block's live checks: prices, ownership, deadline, rank and flags. Two of them were new flags: Vuskovic d 75, who is in the GW15 free-hit fifteen, and Bogle s.
  - **E-211, the free hit and the bench boost searched together.** The bench boost is pinned to each December week in turn (classic's own allow/no_chip) and the free hit is tried in every other week. That is 30 pairs of weeks over 36 plans, about 47 s, three solves at a time.
  - On the morning block, the best is **free hit GW15 with bench boost GW18: 465.83**. It beats free hit GW15 with bench boost GW16 (464.98) and GW17 (464.98). That margin (0.85) is inside the proofs' tolerance (about 1.5), and December alone agrees (396.61).
  - The GW13 moves change with it: Gabriel, Hill, Tavernier, Barry and Silva in for the same five out, and £2.2m in the bank.
  - The review fixed ten findings (the E-211 addendum), including E-212: Part M printed "GW15NaN0.33%)", from a stray unary plus in the morning's E-209 fix.
  - Counts on the morning block: plan_legality 66/66, components 354/354, browser.py 185/185.
- **Round 3, the manager's third ask (about 09:15–10:30Z): the full-season delta, the December leagues, and the app at first sight.**
  - **The full season, the first wildcard.** `season_ep.cjs`, then `season.py`, solve GW20–38 from where each path leaves the squad after GW19. They use solve.classic unchanged, in three windows, with set two of the chips. On the morning block:
    - your plan (FH GW15, BB GW18, WC1 GW19): 465.83 to GW19, 1708.02 for the season;
    - the solver's own best (WC1 GW13, holding the free hit): 470.78, 1711.35;
    - no first wildcard: 458.15, 1701.79.
    - So GW19 instead of GW13 is −3.33 over the season (−4.95 to GW19, +1.62 after); against no first wildcard it is +6.23. Every window was proven under 0.005, and the run took 1 min 45 s. After GW19 the three paths are level within the model's error.
  - **December, six Classic leagues and the Draft.** `december.cjs` simulates GW13–18 on shared draws: 3 000 Decembers against every rival. The plan's simulated December is 386, against 397 by the solver's expected points. The simulation runs lower, and the race scores both sides with it alike.
    - Chance of first if the rivals hold their teams, then with their chips counted: Forecast to Glory 69/49, Nineteen45 73/28, Marvelous Matchups 60/35, CL Mini 52/21, Gentlemen's 62/19, CL!! 54/22.
    - Draft head-to-heads: GW13 82%, GW14 60%, GW15 56%, GW16 57%, GW17 52%, GW18 67%; about 3.7 wins from 6.
    - Nobody can promise first in all six. The chips-counted column is the honest one.
  - **First-sight audit workflow.** Four personas at 390 px (cold reader, manager on his phone, FPL expert, designer), a synthesis and two critics; 7 agents. Built from its ranked list:
    - the landing in the order the steps close (Draft claim 20:30 tonight, then the five transfers by Tue 20:30), Out/In side by side with the flagged sales marked, captain and vice in the Classic step, the plan's chips in a panel, and the Draft figures moved to the Why reveal (88 words);
    - plain header words ("5 free transfers", "£2.7m in the bank", "data 2h old"), and reveal labels "Why this plan", "Bank and free transfers", "Second opinion: the quick search", "Flagged players";
    - the standing line and the Now tab saying "so far, not final" while GW12 is in play (E-213);
    - Rivals opening on the December race (`rv-december`, now primary);
    - the Plan tab's full-season line with a window-by-window reveal;
    - the Chips tab's dated chip steps first, with the quick model behind a reveal;
    - the Draft tab's December head-to-heads;
    - the Squad tab's selling prices from FPL's own transfer record (E-214: De Cuyper showed £5.0m, FPL £5.3m).
  - Left as is: the Odds tab still opens on the week in play. That is its documented design (the live week, then the next).
  - Tests: D1's three landing checks are restated as rules, not loosened (E-215). New first-sight checks, each with a mutation: components 377/377 on the morning block.
  - **The round's review (wf_0f05aa45-687, two reviewers, two skeptics per finding).** 23 findings, all fixed before the commit; E-216 has the model ones.
    - **The season view, like for like, with every path holding the free hit:**
      - Wildcard 1 in GW19 instead of GW13 is −6.28 over the season: −9.73 to GW19, then +3.45 after, which is inside the proofs.
      - Against no first wildcard it is +1.01. Wildcard 2 opens in GW20, so a GW19 Wildcard 1 buys little after it.
      - The free hit is worth +5.35.
      - The plan of record against the solver's best is −0.93.
      - These replace the first figures above (−3.33 and +6.23), which put the free hit inside the wildcard delta.
    - **The month race.** The five rivals who played the free hit in GW12 are now held on their GW11 picks, fetched for this check. Players the model does not carry score nothing, so nobody is dropped.
      - With chips counted: Forecast to Glory 47%, Nineteen45 27%, Marvelous Matchups 35%, CL Mini 21%, Gentlemen's 18%, CL!! 21%.
      - If rivals hold: 68%, 71%, 63%, 50%, 63% and 50%.
    - **App and tests:**
      - Each Draft step names its own time, and in the sign-now phase too its figures sit in the Why reveal.
      - The Chips tab's dated steps show only while the solved plan stands.
      - smoke_wk's deadline check is restated for the dated form.
      - Five tautological or weak checks are now rules with mutations.
- **Round 4, the manager's fourth ask (from about 11:00Z): the Draft full assault first; Classic only after 21:00 SAST.**

  His asks were:
  - "Best possible draft squad for a full on assault to score the maximum points";
  - "Juxtapose taking wildcard 1 now vs before gw19 deadline … full season points impact";
  - "Provide estimated remaining time".

  His instruction on the plan was "Prioritise draft. Only refresh and update classic after 9pm SAST". His answers:
  - Wildcard: show both, he decides. The plan of record stays GW19.
  - Draft: free agents, plus trade asks listed apart.

  - **Draft, built and shipped in the afternoon (E-217).** pipeline/draft_assault.cjs writes PRE.draftAssault. df-assault is now the Draft tab's primary panel, and df-claims comes second, one tap away.
  - **On the 11:05Z Draft block (scratch, not committed):**
    - Tonight: claim Mbeumo, drop Anderson. Yoh-Nited is 1st of 8 in the waiver order, so the claim lands in the model (land 100%).
    - The fifteen: Roefs, Tzolakis; Hill, N.Williams, Murillo, Mukiele, Silva; Janelt, Gomez, Mbeumo, Cunha, McAtee; N.Jackson, McBurnie, Isidor.

    | Draft points | As is | The fifteen | With the weekly plan |
    |---|---|---|---|
    | GW13–18 | 268.9 | 275.7 | 277.9 |
    | To GW20 | 360.4 | 369.5 | 371.3 |

    The best look-ahead was 4 weeks. The weekly plan:
    - GW13 (after tonight's waivers): Manzambi for Janelt;
    - GW14: Branthwaite for N.Williams;
    - GW16: Schade for Manzambi, and Elvedi for Branthwaite;
    - GW19: Affengruber for Elvedi, and Sels for Tzolakis;
    - GW20: O'Shea for Mukiele.
    The weekly gain on top of the fifteen is +1.8 to GW20, within the model's error; the claim is the lever.

    December head-to-heads, today's roster against the assault:

    | Week | Opponent | Win now | Win with the assault |
    |---|---|---|---|
    | GW13 | Isak at this game | 81% | 82% |
    | GW14 | Muggles & Wizards | 60% | 70% |
    | GW15 | Thabz Appeal | 57% | 60% |
    | GW16 | Penderentials FC | 55% | 54% |
    | GW17 | Sizobona Phambili FC | 49% | 53% |
    | GW18 | Unique Stars | 68% | 73% |

    Expected wins go from 3.7 to 3.9. League to GW20: first 0% before and after; top three 3% to 4%.

    Trade asks (never counted):
    - E.Le Fée from Isak at this game, for Gomez or McAtee;
    - Vuskovic from Penderentials FC, for N.Williams;
    - Rice from Thabz Appeal, for McAtee;
    - Calafiori from Muggles & Wizards, for Mukiele.
  - **Tests.** Components passed 385/385 on the committed block, with the D3 first paint restated and 11 E-217 rules with three mutations. On the 11:05Z block every Draft rule passed; its Classic plan was not re-solved, so the Classic rules were not run there. A 390px Draft screenshot was read by eye: 124 words on first paint, no overflow, no page errors. One copy fix came from it. The weekly lines said "claim" for every week; GW13's line is now "after tonight's waivers, sign", and the note says later weeks go in as a claim or a signing.
- **Round 4, continued: the review's fixes (about 11:30–12:30Z).** Seven findings first, then four more, all fixed (ERRORS.md E-217, review and second review). The 11:05Z figures above are superseded:
  - The weekly plan now leaves out the five players the waiver model gives rivals tonight (Branthwaite, Affengruber, Elvedi, Gonzalo, Manzambi). It also starts the week after this one.
  - On the 12:02Z block: GW13–18 is 268.9 as is, 275.7 with the fifteen, 276.0 weekly. To GW20 it is 360.4, 369.5 and 370.6. The weekly plan adds +1.1 to GW20, so the claim is the lever.
  - Head-to-heads are now paired (one simulation, three sides): 3.7 to 3.9 expected wins. GW16 falls from 56% to 53% because Mbeumo's GW16 fixture is his weakest (3.2 expected against Anderson's 3.8).
- **Round 5, the manager's fifth ask (about 11:55Z): "Complete everything in the app that relates to Draft and publish the app asap."** He chose "Refresh all now" over "Classic only after 9pm SAST": a fresh pull and the full re-solve now, green CI, then publish. The plan of record is unchanged (Wildcard 1 GW19).
  - **Dry run** (12:02Z, scratch copy). Pull, bake and the full chain ran in 12 minutes, every solve HiGHS Optimal. The data hash, 4a600cc28eea607a, is the same as at 11:05Z.
    - Classic: free hit GW15, bench boost GW16, Wildcard 1 GW19, 464.92 to GW19.
    - Season, like for like with the free hit held: GW19 against the solver's GW13 is −8.92; against none it is +3.68; the free hit is worth +3.66.
  - **Gate on the dry run.** Only two data checks fail, validate_live's "current_event is finished" and bake A6. Both come from FPL not yet marking GW12 finished (all ten matches done; events[12].finished false at 12:00Z and still at 13:00Z). A6 counts GW12's picks while the last finished week is still GW11. The browser suite's Chips histogram drifted 4.72pp on the new data; the baseline is re-recorded with the real run.
  - **The Draft audit** (wf_476e58a2-506, four lenses, two skeptics per finding): 29 findings survived, 5 were refuted. Fixed in E-218; four low ones are named there as not fixed.
  - **Publishing waits for FPL to mark GW12 finished.** A watcher polls the feed every 2 minutes; the real run starts when the flag flips.
- **Round 6, the manager's asks of the afternoon (about 13:40–16:40 SAST).**
  - **The asks:**
    - "The two still to do items should both be pushed at 21:45" (later moved, see below).
    - Draft: GW13 first ("GW13 points above all").
    - Classic: Wildcard 1 now or before the GW19 deadline, to GW38.
    - Twice: "hyperfocus on the best 11 and bench order for each discreet gameweek", "for both draft and classic".
    - "Score the most out of all players in a particular GW, Month and the full season". His answer: "Most points, any player".
    - "Rather leave the scheduled refresh to a full hour after the deadline has closed". The trigger moved from 18:35Z to 19:30Z (21:30 SAST), and v38 publishes once gated.
  - **What was built:**
    - E-220 (b10277c, c0c50d9): Wildcard 1 now against GW19 like for like.
    - E-221 (b785bcf, 618d752): every Classic week's eleven, armband and bench order; the Bench Boost week's best eleven; the horizons table to GW38; each lens's eleven.
    - E-219 (5f09e6a, 600c42e, merged 764b412): Draft GW13-first over every fit free agent, each week's eleven and bench to GW20, and df-horizons.
    - E-222 (21a20fe): C1 rule 2's armband gate on every planned week; the as-is elevens on the plan's engine.
    - E-223 (0e2cf96): the Wildcard-1-now base total.
    - pipeline/fullchain.sh is committed.
  - **The audit** (wf_ecaaa400-0b9: four auditors, two skeptics per finding, read-only on the 12:02Z block).
    - Seven findings; two confirmed (E-222) and five refuted:
      - the Bench Boost eleven: zero points with the chip, and fixed anyway in E-221;
      - the keeper first in the plan-wcnow strings: cosmetic, fixed anyway;
      - no nowFh in that block: a coverage note;
      - the Classic as-is bench in position blocks: 0.00 this week, fixed anyway;
      - the Draft as-is bench (Mukiele ahead of Janelt): 0.009, fixed anyway.
    - Every other eleven in both games is the unique best legal eleven.
    - Bench order by expected points was tested against an exact auto-sub enumeration with each player's chance of playing. It is the best order in 13 of 15 weeks. Ordering by points-if-he-plays (expected points over the chance of playing) is better by 0.001 (Classic GW14) and 0.004 (GW17). Both are under the 0.05 threshold, so they were not acted on and are recorded here.
  - **The dry run of tonight's chain** (r6/dry, live pre-waiver data, 14:29–14:41Z) ended with every stage at exit 0, CHAINDONE. It found E-223. Re-run with the fix:
    - nowFh folded: WC GW13, FH GW14, BB GW16, 472.66 to GW19.
    - Season to GW38, five paths:

      | Path | Season | To GW19 | GW20–38 |
      |---|---|---|---|
      | nowfh | 1719.37 | 472.66 | 1246.71 |
      | plan | 1711.21 | 465.07 | 1246.14 |
      | solver | 1714.64 | — | — |
      | latest | 1707.52 | — | — |
      | never | 1704.38 | — | — |

    - On that pre-waiver data, Wildcard 1 in GW19 is −8.2 on the season against Wildcard 1 now, like for like.
    - The re-solves move between runs inside their proven gaps (the best free-hit pair was 466.19 on one run and 465.07 on the next; a GW20–38 window can move by about 2.6 points). Tonight's figures will differ, and the verdict reads them against the proofs' tolerance.
  - **Counts at the freeze:**
    - committed 27 Nov block: components 462/462, smoke 73/73;
    - dry-run block: components 472/472, smoke 73/73, plan_legality 76/76.
    - The Plan tab's first paint on the dry-run block was 530 words with plan-wcnow leading, so the held-free-hit line moved behind its reveal (E-222).
  - **CI on the round's pushes** fails only in `verify`, on the committed 27 Nov block's live checks: GW12 as next, price and ownership drift. Tonight's pull replaces that block.


## 4 Dec 2026: GW14, the Friday run red on the game's new phase and eight outgrown checks (E-231), fixed and re-run the same afternoon (version 43)

- **The asks (4 Dec).** At 15:10 SAST: "Update draft by 15:50 SAST at the latest. Classic will only be updated tomorrow", then "Make sure the focus is to score the maximum possible points in GW14". At about 16:45 SAST: "Update both draft and classic. Do full sweep and update and run version 43", on data live as at that moment.
- **The noon run (12:01Z) was not published.** The game had not marked GW13 finished; 12 of 40 gate steps were red. Nothing was committed from it and the tree went back to the last published state before the afternoon run.
- **Draft, before the 16:00 SAST waiver run.** A first reply read the sheet's two gain columns the wrong way round (E-232) and was corrected twenty-five minutes before the run. Advice as corrected: decline the trade offered by Penderentials FC (Groß and Gyökeres for Mbeumo and N.Jackson: 46.6 to 42.4 expected in GW14), and lodge Elvedi for N.Williams, Ampadu for Anderson, Cunha for Tonali and Tielemans for McAtee, with Affengruber and Thiaw as backups. All four first choices landed; both backups lapsed on a drop already gone, as the league's rule says.
- **The afternoon run.** Pull at 14:53:15Z after GW13 was marked finished; chain exit 0 at 15:01:10Z; plan 3df165855424d44d.
  - Classic GW14: Diop out, Muharemović in, no hit, £0.0m left; captain Haaland; Free Hit GW15, Bench Boost GW17, Wildcard 1 GW19; 399.50 to GW19. Every affordable single transfer and the best pairs with a hit were searched apart from the solver: nothing scores more in GW14 without a chip. The bench boost in GW14 with the free hit in GW15 is 398.64, inside the proof tolerance of the plan.
  - Draft GW14: no move; 362 fit free agents and 1,623 swaps checked; the eleven Roefs; Silva, Hill, Branthwaite, Elvedi, Murillo; Mbeumo, Ampadu, Cunha, Tielemans; N.Jackson.
- **What was red and why** is E-231: the game's "Festive Fixtures" phase read as a month, and eight checks that assumed a flagged player in the fifteen, no bought player later sold or bought back, a transfer every week, a list that never costs points later, a table mid-recalculation, nobody yet eliminated, and a forecast as fresh as the block.
- **Verification.** Team news for both fifteens by six sourced checks (Friday press conferences where published). Two independent reviewers on the changes (ship; their notes taken). Both GW14 teams, the single-transfer search and the Draft head-to-head recomputed apart from the app: no mismatch beyond the sampling error of the app's 2,000 draws.
- **Counts on the afternoon block, each suite on its own before the gate:** bake 52/52, unit_engine 279/279, mc_optimisers 108/108, smoke_wk 48/48, calibration 110/110, certainty 98/98, components 576/576, smoke 74/74, validate_live 129/129. The first full gate was green on 38 of 40 steps (the two Safari suites cannot launch in this container and run on CI).

## 4 Dec 2026, evening: GW14, "Close score to 100/100", then a second full sweep on live data (E-233, version 44)

- **The asks (4 Dec).** About 18:25 SAST: "Bench Boost: now or GW17?", then "Close score to 100/100". About 19:10 SAST: "Update both draft and classic. Do full sweep and update and run version 44 … Use live realtime up to date as at right now data … Make sure the focus is to score the maximum possible points in GW14".
- **The score before.** Version 43 was scored 83 of 100 against Part I, with named deductions: the Plan tab's "best GW14" (73.0 where 75.8 could be found), the 30 Nov forecast snapshot, the export button dead in the viewer, eight deadlines of calibration record, E-230 open, E-232, the Plan tab at 495 of 500 words, two labels cut off at 390px, and a calibration note five characters under its limit.
- **What was built** is E-233: Bench Boost now as a named alternative with its certainty line; the Plan tab's structural cut (453 words) and the wrapped labels; the note guard; the export button through the viewer; the labelled Draft sheet text for replies; the survivor panel's provisional wording; the forecast panel's undated line. The interface work was done by one agent, the pipeline work reviewed by a second (no blocker; nine fixes taken).
- **The live sweep.** Pull at 17:09:36Z (19:09 SAST), full chain exit 0 at 17:19:15Z in a scratch copy while the interface edits finished, then landed whole and the plan stage re-run in the repository on the final code: plan.json byte for byte the chain's. Input hash 92468fb1a2fc8f41.
  - **Against the afternoon block (14:53Z):** four flags moved, none on either fifteen (Mazraoui to 75%, Fernandez-Pardo back to 75%, Milenković cleared, McAtee out); no price moved; the Classic fifteen, bank (1.5), free transfer (1) and the Draft roster are unchanged; no transfer made yet.
  - **Classic GW14:** the same plan on a third solve of the day. Diop out, Muharemović in, no hit, £0.0m left; captain Haaland, vice Silva; Free Hit GW15, Bench Boost GW17, Wildcard 1 GW19; 399.50 to GW19. The solver's eleven now starts De Cuyper and benches Rogers first where the afternoon's started Rogers: the two carry the same expected points (3.82 each), so this is level, not a new call.
  - **Bench Boost now:** 75.8 in GW14 on expected points against 62.5; 398.64 to GW19 against 399.50, inside the tolerance of about 1.1. How sure: the plan of record is the better call to GW19 in 52% of cases, a coin flip (mean −1.0 points for Bench Boost now, 80% range −18.9 to +16.7). Not priced: a bench held to GW17 can lose a player first.
  - **Draft GW14:** no move (363 fit free agents, 1,628 swaps checked). Roefs; Silva, Hill, Branthwaite, Elvedi, Murillo; Mbeumo, Ampadu, Cunha, Tielemans; N.Jackson. Bench Gomez, Isidor, McBurnie (suspended); reserve keeper Tzolakis. Against Muggles & Wizards: ahead in 64% after calibration (68% as drawn), mean margin +5.7, 80% range −14.7 to +26.2.
- **Team news** (nine agents: four club clusters, a sceptic on each seeking a second outlet, and a gaps pass; Friday press conferences and predicted line-ups to about 17:15Z). No new injury on either fifteen. Fit but with an open start: Cunha (benched twice; no assurance from his manager; a minor back problem reported by one outlet; about 50 to 60%), Mbeumo (benched twice, on at half-time both times; likely), Isak (his manager would not commit after a 63-hour turnaround; every Friday prediction starts him), Konsa (rested on Wednesday for Saliba's first start; predictions split; a little better than even). Haaland fit, full squad, predicted to start by every outlet read; one report floats a rest "soon". Tavernier back from illness and predicted to start. Kinsky, Roefs, Verbruggen, Muharemović, Calvert-Lewin, Silva, Hill, Murillo, Branthwaite, N.Jackson, Janelt, Gomez and De Cuyper expected to start. On four yellow cards, so a booking costs GW15, not GW14: Silva, Tavernier, De Cuyper, Janelt, Murillo, Ampadu. McBurnie suspended. A fan site's claim that Tielemans is banned was traced to a European ban that does not apply to the league.
- **Line-ups checked with the game's substitutions** (40,000 shared draws, each as modelled and again with start chances set to the news: Konsa 0.60, Isak 0.82, Cunha 0.55). Classic without the chip: starting Konsa and benching De Cuyper or Rogers first beats benching Konsa by 0.5 points as modelled and 0.2 with the news, because the first reserve comes on if he does not play; De Cuyper in the eleven with Rogers first reserve is 0.1 ahead of the reverse; Mbeumo starts (0.5 better than benching him); Haaland over Calvert-Lewin for the armband by 0.7. The Bench Boost adds 11.9 points in GW14 with substitutions counted (11.3 with the news), less than the 13.4 the bench's expected points sum to, because without the chip the bench still covers absentees. Draft: Cunha in the eleven with Gomez first reserve is level with the reverse (0.16 better as modelled, 0.04 with the news).
- **Searched apart from the solver, on the live block:** 448 affordable single transfers and the best pairs with a hit, scored as the best eleven and as all fifteen. Diop to Muharemović is the best single either way (62.46 without the chip, level with De Cuyper to Muharemović, which leaves £1.5m unspent; 75.83 with the Bench Boost, 0.5 ahead of the next); every pair with a hit is 2.81 worse than the best single.
- **Solves of 4 Dec:** the plan of record came back with the same moves, chips, captain and total on the 14:53Z run, the 16:41Z re-run of the Free Hit stage on that block, and the 17:09Z run on fresh data. What moved between them: one pinned base plan's incumbent (392.39, 392.22), the widest proof (0.25% to 0.27%), which of two equal players starts, and the season view's far windows by a few points inside their proofs.

## 4 Dec 2026, late evening: GW14, the forecast rebuilt in the chain, the records growing by rule, one 0.1% proof, the Bench Boost gain with substitutions (E-234, version 45)

- **The asks (4 Dec).** "Update finishing forecast to today. Use all deadlines for record. Close all other issues to get to 100/100", with five items: rebuild the forecast inside the refresh chain, tighter solver proofs, the substitution-adjusted Bench Boost gain in the table, and the note that the calibration record only grows with each deadline. Then "Push as fast as possible to complete" and "Complete".
- **The score before.** Version 44 was scored 89 of 100 (correctness 26/30, calibration 16/20, decision 14/15, sleekness 15/15, tests 14/15, honesty 4/5). The named gaps: the 30 Nov forecast snapshot, a typed calibration record, proofs at 0.4–0.5% beside a 0.1% plan, the table's bench-boost gain without substitutions, E-230.
- **What was built** is E-234: the FORECAST, FORECAST_CAL and CERTAINTY_CAL stages; the record growing from git by rule; solve.PROOF_GAP at every plan-path call; plan.cjs keeping statuses; PRE.bbSubs printed beside the table's gain. The forecast port and its suite were built by one agent; the review fixes to the forecast stage by a second; the proof rule and the record by me.
- **The independent review** (three reviewers, each finding put to a sceptic told to refute it, 21 agents) confirmed 18 findings: one blocker (the new proof mutation had nothing to bite on in the v109 reference plan, and the proof rule ignored --skip-gap; the earlier gate run went red on the reference replay for exactly this), nine should-fix, eight minor. All taken except two, named open in E-234 (season.py's windows at 0.5%; no hysteresis on the record's adoption rule).
- **The live run.** Pull at 19:47:25Z, full chain exit 0 at 19:56:59Z on the final code, Part M rewritten. Input hash c8074137f12532be, the same as the 19:21Z run's: against version 44's block (17:09Z) three flags moved (Crooks to 75%, Mendy to 75%, Joelinton from out to 50%), none on either fifteen, and no price moved.
  - **Classic GW14:** the same plan on a fourth solve of the day, now proven to 0.10%. Diop out, Muharemović in, no hit, £0.0m left; captain Haaland, vice Silva; Free Hit GW15, Bench Boost GW17, Wildcard 1 GW19; 399.50 to GW19. The solver's tolerance is now about 0.4 points (it read about 1.1). All 109 solve records in the plan file carry a status and are proven within 0.1%.
  - **How sure:** the move over holding, leaning (62%, mean +1.4, 80% range −4.5 to +7.4); Haaland over Silva for the armband, a coin flip on the model (mean 0.0, range −7.1 to +7.4), and the house rule keeps the armband on an attacker; the plan of record over Bench Boost now to GW19, a coin flip (52%, mean +1.0 for the plan, range −16.1 to +18.3 its way); Wildcard 1 now over the plan of record to GW19, a coin flip (54%, mean +3.2, range −36.8 to +43.3), the manager's GW19 choice standing.
  - **Bench Boost now with substitutions:** adds about 11.8 in GW14 (13.4 on expected points; 20,000 shared draws, standard error 0.03); the plan's GW17 bench boost adds about 13.7 (15.2 on expected points).
  - **Draft GW14:** no move (361 fit free agents, 1,618 swaps checked). Next waiver run Fri 11 Dec 15:30 SAST, place 1 to 4 of 8: N.Williams for Elvedi, Anderson for Tielemans, Tonali for Cunha. Against Muggles & Wizards: ahead in 62% after calibration (68% as drawn, both rounded down), mean margin +5.2, 80% range −15.2 to +25.6.
  - **The finishing forecast, rebuilt on this block** (central case on the plan scaled to 0.877 of its expected points, floor on his own record; as drawn, not calibrated): Draft 7th of 8 now, 6th at GW19 (4th–7th), 5th at GW38 (3rd–8th), top 3 17% at GW38. Classic overall 5.17m now, 3.54m at GW19 (1.99m–5.29m), 1.69m at GW38 (255k–4.54m); on his record 4.60m and 4.41m. Mini-leagues at GW38: Nineteen45 League 3rd (first 28%, the likeliest winner), Marvelous Matchups 3rd (first 32%, the likeliest winner), Forecast to Glory League 4th, Gentlemen's Sport Bar 5th, Champions League Mini League 6th, Champions League!! 2026/27 15th. Head-to-head: Champions League H2H 11th, knockout reached 40%; FPL South Africa 46th.
  - **The records:** certainty 11 deadlines (8 issued, GW6–13, and 3 rebuilt), its git rule reproducing all eight reviewed origins; forecast 8 deadlines (GW6–13), GW1–5 named as missing.

## 4 Dec 2026, night: the drawn views, a pitch, a season runway and certainty bars (E-235, version 46)

- **The ask (4 Dec, about 22:25 SAST).** "Include 4D visuals graphics look and feel UI UX etc", with the standing asks to plan on the stronger model and build on a cheaper one without losing quality, and to complete fast.
- **What was built** is E-235: a tilted pitch for each game's GW14 eleven and bench (Squad and Draft tabs), a season runway of GW14–19 with depth and a Play that steps through the weeks (Plan tab, week reveal), and a range bar under every How-sure line. A lifted card on every section was built and then dropped: it broke the iPhone suite on CI (E-235). Data and the plan are Version 45's (19:47Z, hash c8074137f12532be): nothing in the pipeline or the solver changed, so no advice changed.
- **How it was built.** One builder in its own worktree (cheaper model, high effort) wrote the three views with their component rules and browser checks (components 660, smoke 92). Two checkers (correctness with mutations on a scratch copy; visual with screenshots at 390 and 360 in dark, reduced motion, increased contrast and forced colours) found no blocker, three should-fixes and five minors. My first fix round was re-checked by a second pair, who found it half done on the names and five weak tests; the second round closed them, and the fuzz suite caught two helpers that were not total on junk.
- **What the views show today.** Classic pitch: Verbruggen; Silva, Hill, Muharemović, Konsa, De Cuyper; Tavernier, Mbeumo; Haaland (C), Calvert-Lewin, Isak; Silva (V); bench Rogers, Gomez, Janelt, Kinsky. Draft pitch: Roefs; Hill, Silva, Murillo, Elvedi; Ampadu, Gomez, Mbeumo, Cunha, Tielemans; N.Jackson; bench Tzolakis, Branthwaite, Isidor, McBurnie (suspended, marked). Runway: 62.5, 64.2 (Free Hit), 68.1, 75.2 (Bench Boost), 60.8, 68.7 (Wildcard). Every How-sure call on the Plan tab today is a coin flip, so its bars are drawn neutral; a call with a side draws green and pink.
- **Checked by eye** at 360 and 390 after the last round: every name whole, the long ones broken at a syllable with a hyphen, no two players touching, the runway's labels full strength while it plays, the bars labelled with their scale.
- **The overnight prices (Sat 5 Dec, about 00:10Z).** The live price check went red after FPL's nightly update: 8 rises and 18 falls since 19:47Z, no flag moved. On the fifteen, Tavernier and Calvert-Lewin rose £0.1m (selling price unchanged); in the plan's later weeks Gabriel, Trafford and Barnes rose and Kusi-Asare and Dubravka fell; Muharemović did not move. A fresh pull at 00:13Z and the full chain (every stage 0, input hash 74400ffa6672125b) re-solved the plan on the new prices: GW14 the same move (Diop out, Muharemović in, captain Haaland, vice Silva), the same chip weeks (Free Hit GW15, Bench Boost GW17, Wildcard 1 GW19), 399.81 to GW19, proven to 0.098%, tolerance about 0.4. Bench Boost now 397.27 (2.5 behind, beyond the tolerance; the plan of record the better call in 55%, a coin flip on the draws); with substitutions it adds about 11.8 in GW14 (13.4 on expected points). Wildcard 1 now 406.49 (54%, a coin flip; his GW19 choice stands). Draft: no move (360 fit free agents, 1,613 swaps); ahead of Muggles & Wizards in 62% after calibration. Forecast: overall 5.17m now, 3.54m at GW19, 1.71m at GW38; Draft 7th now, 6th at GW19, 5th at GW38.

## 5 Dec 2026: the second view from Solio Analytics, tie-breaks from GW15 (E-236, version 47)

- **The ask**, in his words: "https://fpl.solioanalytics.com/?tab=plans&nav=detail — Incorporate to improve starting with GW15". His two choices: Solio's role is a second view beside every call and a tie-break between options our model rates level (it enters the solver only after Part J's gate), and the source is the free public feed only.
- **What was built** is E-236: the SOLIO stage and its two files, one tie-break function made identically by weekly.cjs and precompute.cjs (refused on disagreement), every surface printing its result, and two closed sections ("Second view (Solio Analytics)", Plan and Draft) with a line under the first week's eleven and one in the landing's Why.
- **The seed:** the GW14 copy made 10:57:15Z (three minutes before the deadline), 60 of 60 matched, cutoff 4.36, our figures from the 00:13Z block. Nothing was published for GW14.
- **What the rule would have said for GW14** (the tie-break run on the committed block with the first-gameweek guard lifted, in qa/solio.cjs SO8b's mutant): Rogers starts for Konsa (Solio 4.22 against 3.54, 0.68 apart; 0.33 on ours); the vice stays Silva (level on ours, 5.84 against 5.81, and Solio agrees, 5.47 against 5.25); bench places 2 and 3 (Gomez, Janelt) undecidable (neither listed); the armband not level (Haaland 6.41 against Calvert-Lewin 5.46).
- **The live GW15 run (5 Dec, about 11:40Z):** the copy was made 11:39:50Z for GW15, 62 matched, 0 not found, 0 ambiguous, cutoff 4.21. The block's next gameweek is GW14, so it is not usable ("its copy is for another gameweek"): no tie-break was taken, and it is kept for the record (GW15 logged; our GW15 figures come with the first block whose next gameweek is GW15). GW15 is the plan's Free Hit week, so the first real tie-breaks will act on the Free Hit fifteen, and weekly's must-be-fit list is the whole fifteen there.
- **First-paint words:** each section adds only its closed header (four title words and the game tag). The Draft tab's "Each horizon alone" reveal label was shortened from seven words to three to keep the Draft first paint under 500 on the components fixture.
- **What remains open:** see E-236 OPEN.

## 16 Dec 2026: GW16, the first refresh after the Free Hit, run from Claude Duet (E-245 to E-251)

- **The asks (16 Dec, from 19:34 SAST), in his words:** "Move FPL Mission Control to Claude Duet and continue running", "Update everything relating to FPL as at right now", "Do a complete exhaustive detailed granular refresh", "Also run a fresh assessment on the best time to play the first wildcard", and at 22:47 "From here on in until the end of the season you will dictate every micro small to the largest moves tactics strategies etc to maximise points scoring".
- **Where it stood.** The live page was the build of 11 Dec (cache name fpl-mc-v110-f15664ffe625). The refreshes of 12 Dec had stopped at the legality stage. GW15 was his Free Hit.
- **What was found and fixed** is E-245 to E-251: the Free Hit fifteen read as the squad he owns (twelve places), two free transfers counted where the rule gives one, the legality mutation that had nothing to bite on, the Free Hit stage's exit code, a NaN handed back by a pass-through, eleven screen checks that needed chips in hand, the Draft claims panel past its word gate, and season copy that still said "Free Hit held" while comparing the plan with itself. None of it was ever published.
- **The live run (final).** Pull 19:54Z, chain exit 0 at 20:01:50Z with every stage 0, Part M rewritten, plan hash 1710504aa0df2e37. The Solio feed could not be read from Claude Duet (the host is refused there), so the second view is the GW15 copy of 11 Dec, marked stale, and no tie-break was taken. The independent cross-check against the raw game feeds: 14 of 14 groups, 14,098 comparisons.
  - **Classic GW16:** Mbeumo out, Ødegaard in, one free transfer, no hit, £1.0m left; captain Haaland, vice Tavernier. Verbruggen; De Cuyper, Muharemović, Hill, Silva; Ødegaard, Rogers, Tavernier; Calvert-Lewin, Isak, Haaland. Bench Gomez, Konsa, Janelt; reserve keeper Kinsky. 258.90 to GW19 with Wildcard 1 in GW19 (69.30, 59.95, 60.51, 69.14).
  - **How sure:** Haaland over Tavernier for the armband 55% (mean +0.9, 80% range −7.4 to +9.3); the move over holding 53% (mean +0.6, −6.0 to +7.4).
  - **Wildcard 1, week by week, to GW19 on the same input:** GW16 263.66 (proven, seven new players); GW17 260.40 (nine new); GW18 257.10 (solved by hand with the wildcard pinned, gap 0.09%, nine new; outside the chain); GW19 258.90 as the plan of record builds it (the no-wildcard plan to GW18, then the fifteen rebuilt), 256.30 as the solver plans it with a transfer banked; never 253.62. To GW38 on the season model: GW16 1,494.2 against GW19 1,492.1, level inside the solves' proofs (about 4 points each); never 1,488.1. How sure that Wildcard 1 now beats the plan of record: 56% to GW19 (mean +3.9, 80% range −27 to +35) and 52% to GW38 (mean +2.8, −72 to +78). The call given: hold it this week.
  - **Draft GW16** (Draft expected points, never added to Classic): nine claims in lodging order, Elvedi for Murillo, Anderson for Tonali, Konsa for Murillo, Garner for Tonali, Van den Berg for Murillo, Janelt for Tonali, Ayari for Cunha, Rúben for Murillo, Enzo for Tonali. First choices add 2.00, 1.41 and 0.35 in GW16. Waiver run Fri 18 Dec 13:00 SAST, place 4 of 8.
- **Team news** (independent media, two passes: about 18:20Z and 21:57Z after the evening's cup ties). Isak an unused substitute; Tavernier off at half-time with no reason reported; António Silva on at half-time; Hill 90 minutes twice in four days; Mukiele 90. Murillo suspended for GW16. McBurnie (quad) and Isidor (hamstring) doubtful; Cunha and Tonali minor. Ayari did not start on 13 Dec and most previews start him in Athens on Thu 17 Dec, so his Sunday start is in doubt. All ten GW16 kick-off times confirmed. Friday's press conferences were still to come.
- **Checks on the final tree, in Claude Duet:** the gate ran 42 of 42 steps, 35 green, real red none; the seven browser suites cannot run there and are read from the GitHub check. Components 775/775, mc_full 407/407 at 3,000 iterations, plan_legality 67/67 in both states.
- **Not proven:** the game's own squad and free-transfer screen (signed in) was not read; the second view is stale; the browser, WebKit and iPhone suites on this tree until GitHub reports; the like-for-like "Wildcard 1 now" panel is not drawn once the Free Hit is played (E-250 OPEN); GW17 and GW18 are not carried to GW38.

## 17 Dec 2026: the GW16 block after GitHub's first run, on a fresh pull (E-252, E-253)

- **GitHub's check on f765242** (22:05Z to 22:21Z on 16 Dec) stopped red at its 41st step, `smoke`, at 99 of 101: the pitch self-test, whose example was the day's surnames, and a Plan tab with no How-sure line once the Free Hit is played. Steps 1 to 40 were green; the suites after `smoke` did not run. Nothing was published.
- **Read four times before the second push**, each read of the fixes before it. The second found the weekly timing check red from GW16 on and "the same plan" read from where two paths end. The third found that the first fix called one plan two when a tie-break rewrites the first week, and a typed heading. The fourth found the app right in every state it could build, and planted checks that could not be built a week later or planted every difference in the first week. Its probe, repeated on the fix, showed that fix still short; the state now brings its own weeks.
- **What changed in the app:** the season line and table take "the plan is Wildcard 1 in GW19" from the two paths' own chips and fifteens, and Part M reads the same rule; with no Wildcard-now panel the opened horizons fold prints the wildcard call's two How-sure lines, headed by the entry's own two options. First paint is unchanged.
- **The live run (final).** The game moved Ødegaard to £6.7m overnight, the price check went red on the 19:54Z data, and the block was pulled and solved again: pull 00:43:08Z on 17 Dec, chain exit 0 at 00:48:59Z with every stage 0, Part M and the claims sheet rewritten, plan hash 4cd8100e52beee57. The second view is still the GW15 copy of 11 Dec, marked stale (the host is refused from Claude Duet). Cross-check against the raw game feeds: 14 of 14 groups, 14,098 comparisons.
  - **Classic GW16, unchanged:** Mbeumo out, Ødegaard in, one free transfer, no hit, now £0.9m left; captain Haaland, vice Tavernier; the same eleven and bench. 259.05 to GW19 with Wildcard 1 in GW19 (69.35, 59.98, 60.53, 69.19).
  - **How sure:** Haaland over Tavernier 55% (mean +0.9, 80% range −7.4 to +9.3); the move over holding 53% (mean +0.6, −5.9 to +7.5).
  - **Wildcard 1 on this input:** GW16 263.82 (+4.77 to GW19); never 253.77. To GW38: GW16 1,494.7 against GW19 1,493.9, level inside the solves' proofs; never 1,488.8. How sure that Wildcard 1 now beats the plan of record: 56% to GW19 (mean +4.0, 80% range −27 to +35) and 51% to GW38 (mean +2.4, −72 to +77). GW17 (260.40) and GW18 (257.10) are the figures of the 19:54Z input and were not solved again.
  - **Draft GW16, unchanged:** the same nine claims in the same order. First choices add 2.00, 1.41 and 0.35 in GW16.
- **Checks on the final tree, in Claude Duet:** the build reproduces byte for byte (cache name fpl-mc-v110-a0854f77b3bd); components 795/795; mc_full 407/407 at 3,000 iterations; verify 36/36 with every price exact; no_frozen 6/6; the chain's legality stage 0; smoke_wk 42/49, its three timing lines green and its seven reds five that cannot start a browser and two that read an empty page. The full local gate last ran on the tree before the final test rewrites and this pull (42 of 42 steps, 35 green, real red none); on this tree the gate is GitHub's.
- **Not proven:** the browser, WebKit and iPhone suites, which run only on GitHub, and the suites after `smoke` have never run on this block; the fixes to the fourth read's findings were read by their author alone at this commit (E-253 REVIEW); the game's own squad and free-transfer screen was not read; the second view is stale; Thursday's and Friday's press conferences are still to come; GW17 and GW18 are not carried to GW38; once Wildcard 1 is played, or after GW19, the Wildcard 1 season block, its two certainty entries and the E-239-B planted checks must retire, and nothing holds that yet (E-252 OPEN).
- **GitHub's check on 170b954** (00:59Z to 01:28Z on 17 Dec): green at all 50 steps, the browser, WebKit and iPhone suites and the suites after `smoke` among them. The full local gate on that tree: 42 of 42 steps, 35 green, real red none.
- **The fifth read** (E-254) found no fault in the page on this block and said ship, with six notes on the checks and one unreachable state; they are E-254's OPEN list.
- **Published** from 170b954 at 01:28:29Z (03:28 SAST): the page and sw.js; the other thirteen files were already the same bytes. Read back: the live page carries the built page byte for byte inside the host's base-style wrapper, sw.js is identical, cache name fpl-mc-v110-a0854f77b3bd, plan hash 4cd8100e52beee57, data time 2026-12-17T00:43:12Z. The build of 11 Dec (fpl-mc-v110-f15664ffe625) is replaced.

## 18 Dec 2026: Friday's run after the GW16 waivers, on the live pull of 12:08Z (E-255)

- **The waiver run** was processed at 10:45:42Z. Two of the eight claims lodged landed, the first two on the list: Elvedi for Murillo and Anderson for Tonali; the other six were denied, their drop already used or their player gone. A first run on the pull of 11:46Z (plan 447bdd957f57bcdd) gave the moves and was not pushed. At 12:05Z the manager asked for every feed live as at then.
- **The live run (final).** Pull 12:08:02Z, chain exit 0 at 12:13:22Z with every stage 0, Part M and the Draft sheet rewritten, plan hash b9023159931a492a. The manager's own signing, Garner for Cunha at 12:02:02Z, is in the feed. The second view is still the GW15 copy of 11 Dec, marked stale (the host is refused from Claude Duet). Cross-check against the live feeds: 14 of 14 groups, 14,034 comparisons.
  - **Classic GW16:** Mbeumo out, Ødegaard in, one free transfer, no hit, £0.9m left; captain Haaland, vice Tavernier. One change to the eleven since 17 Dec: Gomez starts and Calvert-Lewin (flagged 75% since 17 Dec 15:30Z) goes to the bench. 258.45 to GW19 with Wildcard 1 in GW19 (69.11, 59.59, 60.55, 69.20).
  - **How sure:** Haaland over Tavernier 54% (mean +0.8, 80% range −7.6 to +9.3); the move over holding 52% (mean +0.6, −5.8 to +7.3); the Draft match in GW16 54%.
  - **Wildcard 1 on this input:** now 263.86 (+5.41 to GW19); never 253.15. To GW38: now 1,493.75 against GW19 1,490.76, inside the solves' proofs. How sure that Wildcard 1 now beats the plan of record: 56% to GW19 (mean +4.0, 80% range −27 to +35) and 52% to GW38 (mean +3.0, −71 to +77). The plan of record stays Wildcard 1 in GW19 (the manager's rule of 30 Nov).
  - **Draft GW16:** on his fifteen as it stands the eleven is Roefs; Hill, Silva, Mukiele, Elvedi, Branthwaite; Gomez, Anderson, Ampadu, Garner; N.Jackson (48.40). The sheet's one sign-now line is Ayari for Garner, +0.09 in GW16 and −0.71 to GW20, marked costs later; the block's own How-sure line over GW16 to GW20 favours the roster as it is (48% for the signing). Nothing is worth a claim at the run of 25 Dec 11:00Z, where he picks third or fourth of eight.
- **Calls made on team news, outside the model:** Garner and not Ayari for Cunha at 11:57Z, and no further Draft move on the 12:08Z sheet: three predicted Brighton elevens read on 18 Dec have Hinshelwood in his place on Sunday and a fourth calls Ayari a rotation risk, which the model cannot see, and the line costs later. The app prints the sheet's line and the eleven after it; the manager was told to go by the message.
- **The first full local gate on this block** (12:14Z to 12:38Z): 42 of 42 steps ran, 34 green, the 7 browser suites cannot start a browser here, and one step red: qa/mc_optimisers.cjs at 132 of 134, with one real line in qa/smoke_wk.cjs. All three reds are E-255: checks, and one line of the reply tool, that had never met this sheet. Nothing was pushed.
- **After the restatement:** mc_optimisers 140/140 on this block, 151/151 on the 11 Dec settled block and 144/144 on the 17 Dec pre-run block; smoke_wk check 28 names no line fault on any of the three. The build is the build of 12:14Z, byte for byte (cache name fpl-mc-v110-463bbe496c22): the change touches two suites and the reply tool, none of which the page is built from.
- **Not proven at this commit:** the browser, WebKit and iPhone suites on this block, which run only on GitHub; the rewrite made after the independent read, until it is read again; the game's own squad and free-transfer screen was not read; the second view is stale; Saturday's team news is still to come; GW17 and GW18 wildcard figures are not carried to GW38.
- **The full local gate on 66203db** (13:17Z to 13:39Z): 42 of 42 steps ran, 35 green, the 7 browser suites cannot start a browser here, real red none; mc_optimisers 140/140, components 795/795, verify 36/36 with every price exact, privacy 27/27.
- **GitHub's check on 66203db** (13:17:47Z to 13:47:35Z): green at all 50 steps, smoke_wk, the browser, WebKit and iPhone suites among them. The three smoke_wk lines that read the page (the forced sell named on screen, the captain on the transfer path, the starts shortfall beside the written Draft line) pass there.
- **The second read** (E-256), of the rewrite: nothing that must be fixed; five notes on the checks and the reply tool, and two sentences of E-255 made exact. They are E-256's OPEN list.
- **One flag moved after the pull:** at 13:18Z the live feed differed from the block in one player, Kovačić (75% to out), who is in neither of the manager's squads; no price moved.
- **Published** from 66203db at 13:48:37Z (15:48 SAST): the page and sw.js; the other thirteen files were already the same bytes. Read back: the live page carries the built page byte for byte inside the host's base-style wrapper, sw.js is identical, cache name fpl-mc-v110-463bbe496c22, plan hash b9023159931a492a, data time 2026-12-18T12:08Z. The build of 17 Dec (fpl-mc-v110-a0854f77b3bd) is replaced.

## 22 Dec 2026: the GW17 block on a closed GW16, solved by the Claude Code session (E-261 to E-264)

- **Where it stood.** The work moved from the Claude Duet task at 10:25 SAST. The live page was the GW16 build of 18 Dec (cache name fpl-mc-v110-463bbe496c22). Both games had GW16 finished when read at 14:11 SAST. Final: Classic 103 against an average of 68, overall rank 2,823,561 from 3,902,037; Draft won 58 to 43, fifth of eight on 22 points.
- **Four runs of the chain on the closed gameweek.** Run 1 was pulled before the game had marked GW16's data checked, and one of the cross-check's 14 groups did not agree; run 2 did. Run 3 carried the dated start chances and the claims list decided by hand (E-263), and was read by two independent readers. Run 4, on their corrections, is the block committed here: pulled at 14:30Z, the same plan and the same moves.
- **What was found and fixed** is E-261 and E-262 (committed at 26b4b55, before the solve) and E-263: the page could not carry a claims list decided by hand; start chances were weighed on different footings; and checks met states they had not seen, among them the transfer ledger's, which read the GW15 Free Hit signings as still held once GW16 had finished. None of it moved a move given to the manager.
- **The live run (final).** Pull 22 December 14:30Z, chain exit 0 with every stage 0, plan hash 58999d92a197f5d0. The second view answers from this machine and is fresh (Solio Analytics' GW17 copy), marked beside our own figures; no tie-break was taken. The independent cross-check against the raw game feeds: 14 of 14 groups, 14,307 field comparisons.
  - **Classic GW17:** no transfer, one free transfer rolled, £0.9m left; captain Haaland, vice Ødegaard. Verbruggen; Hill, Silva, De Cuyper, Muharemović; Ødegaard, Rogers, Gomez; Haaland, Isak, Calvert-Lewin. Bench Tavernier, Janelt, Konsa; reserve keeper Kinsky. 191.36 to GW19 with Wildcard 1 in GW19 (60.68, 61.55, 69.13).
  - **Wildcard 1 on this input:** now 192.56, GW18 191.53, GW19 191.36, never 186.64. To GW38 on the season model: now 1,439.2, GW19 1,438.4, never 1,427.6; the first two are level inside the solves' proofs. How sure that Wildcard 1 now beats the plan of record: 52% to GW19 and 50% to GW38. The call given to the manager on 22 Dec: hold to GW19, his own rule.
  - **Draft GW17** (Draft expected points, never added to Classic): six claims in lodging order, decided by hand: Anthony, Ahoka, Mainoo and Janelt for Ampadu; Gonzalo and Welbeck for McBurnie. GW17 44.09 expected with them against 43.02 as is; the builder's own list expects 44.26. Waiver run Fri 25 Dec 13:00 SAST, place 4 of 8.
- **Team news** (independent media, 20 to 22 Dec, each item timed in pipeline/intel.js): Mbeumo seen limping on 20 Dec, no word from the club; McBurnie out; Isidor close; Murillo back from a ban; Hinshelwood three starts in four. No Boxing Day press conference had been held.
- **Checks on the final tree, on this machine:** before this commit, on this block: the page suite 807/807, bake 65/65, Classic and Draft separation 50/50, certainty 181/181, calibration 121/121, verify 36/36, privacy 27/27, no frozen figure 6/6; the cross-check against the raw feeds 14 of 14 (14,307 comparisons); two builds byte for byte the same. The full local gate (42 steps) and GitHub's check (50 steps) run on this commit; both results are added with the publish.
- **Not proven:** whether Mbeumo plays; the game's own squad and free-transfer screen (signed in) was not read; the WebKit and iPhone suites until GitHub reports; the sign of the season comparison; the order of claims that sit a few hundredths of a point apart.
- **The full local gate on 2368d2d**, 15:03 to 15:55Z: 42 of 42 steps ran, 39 green, no real red. The three that cannot start on this machine are the browser suites that need WebKit or a server (webkit.js, ios.cjs, browser.py). Among the green: components 807/807, mc_optimisers 201/201, certainty 181/181, unit_engine 286/286, mc_full 407/407, mc_all 136 invariants over 1,000,000 iterations with none broken.
- **GitHub's check on 2368d2d**: green on both runs, all 50 steps, finished at 15:37 and 15:40Z, the WebKit, iPhone and browser suites among them. A check of another app in this repository, named qa, failed on the pull request's merge with main; that app's own run on main was green at 13:43Z, nothing it reads was changed here, and it was not touched.
- **Two more independent reads (E-264)** of the test changes that follow 2368d2d, on private copies: both "fix first", twelve points in all, closed before the commit or listed under OPEN. The last one found that a sound claims list could go red once a day's news had moved the flags; the claims rules have since been run on 28 random days of news, and none went red. On this block after them: components 811/811, mc_optimisers 237/237, smoke_wk 52/52; data/weekly.js comes out the same, byte for byte, so the page did not have to be built or published again.
- **Friday rehearsed.** A simulated waiver run (Anthony and Gonzalo land), the clock set to 25 December: every stage of the chain ended at 0 and the Classic plan is unchanged (191.36, Haaland, hold to GW19). On that block: components 808/808, mc_optimisers 205/205, certainty 177/177, calibration 121/121, smoke_wk 58/58, bake 65/65, separation 49/49, export_hash 36/36, waiver_log 13/13, plan_legality 70/70, mc_data 27/27, mc_render 73/73, validate_live 162/162, forecast 23/23, solio 72/72. The first pass left out the second view's stage and two suites said so (one check each); with the stage run on a feed that cannot be read, both pass.
- **The faster claims search (E-265)**, the same evening. The whole of what the claims builder returns is the same, character for character, with the old engine and the new on 16 states of this block, in 118 seconds against 701 in all; data/pre.json comes out byte for byte as published. Two independent readers and a checker behind each: both "ship", their points closed. The full local gate on the final tree, 19:31 to 20:06Z: 42 of 42 steps ran, 39 green, no real red; the three that cannot start on this machine are the same three (webkit.js, ios.cjs, browser.py). Among the green: mc_simulation 22/22, mc_optimisers 237/237, components 811/811, certainty 181/181, mc_full 407/407. Two builds byte for byte the same: cache name fpl-mc-v110-a67b96979f7f. The page is not published for this: nothing it shows changes.
- **Published** from 2368d2d at 15:56:49Z (17:56 SAST): the page and sw.js; the other thirteen files were already the same bytes. Read back: the live page carries the built page byte for byte inside the host's base-style wrapper, sw.js is identical, cache name fpl-mc-v110-412e77ac4a46, plan hash 58999d92a197f5d0, data time 2026-12-22T14:30:25Z. The live files opened at phone size with no page error. The build of 18 Dec (fpl-mc-v110-463bbe496c22) is replaced.

## 24 Dec 2026: the GW17 block again on a fresh pull, two days before the deadline (E-266 to E-269)

- **Where it stood.** The owner asked for a fresh pull on 24 December at about 20:05 SAST. The live page was the GW17 build of 22 December (cache name fpl-mc-v110-412e77ac4a46). The check set for that morning had not run: every scheduled check on the account had been switched off on the 23rd (E-266). Both games read at 20:07 SAST: GW16 finished and checked, GW17 next, the Draft waivers on Friday 25 December at 11:00Z and the deadline on Saturday 26 December at 11:00Z. Against the block of 22 December: 26 flags had moved, none on either fifteen; no player had changed hands in the Draft league; 20 prices had moved, none in the Classic squad.
- **Three runs of the chain, every stage at 0 in each.** Run 1 (pull 18:08Z) on the start chances of 22 December gave the moves of the 22nd again. Run 2 (pull 18:42Z) carried the start chances read that evening and the news of seven readers, and its Draft list was sent to the owner at 20:50 SAST. Run 3 (pull 19:11Z) is the block committed here, on the corrected record (E-267, E-268): the same seven claims and the same Classic moves as run 2.
- **Team news** (independent media, 22 to 24 December, each item timed in pipeline/intel.js). Seven readers by fixture and one on the nine players the Draft claims turn on; then two independent readers on fifteen items: fourteen confirmed, one in part. Every club had held its Boxing Day press conference but Manchester United, whose manager speaks after the deadline. Mbeumo: a doubt, 50% and a late fitness test on Premier Injuries (24 Dec 10:57Z), 62% in the block. Saka had not trained with the squad on the 23rd and is not expected to start at Crystal Palace, so Madueke should. Haaland: his manager wants to rest him "at which moment" he does not know; 88% in the block. João Pedro is back and may start ahead of Welbeck. Ampadu is banned for this match alone; McBurnie is out for at least three weeks more; Isidor is back in training; Stach is very doubtful.
- **The live run (final).** Pull 24 December 19:11Z, chain exit 0, plan hash e129af850bf8b44e. The second view answers from this machine and is fresh (Solio Analytics' GW17 copy of 19:11Z); no tie-break was taken. The independent cross-check against the raw game feeds: 14 of 14 groups, 14,315 field comparisons.
  - **Classic GW17:** as on the 22nd. No transfer, one free transfer rolled, £0.9m left; captain Haaland, vice Ødegaard. Verbruggen; Hill, Silva, De Cuyper, Muharemović; Ødegaard, Rogers, Gomez; Haaland, Isak, Calvert-Lewin. Bench Tavernier, Janelt, Konsa; reserve keeper Kinsky. 189.05 to GW19 with Wildcard 1 in GW19 (59.49, 60.98, 68.58); it was 191.36 on the 22nd, and most of the fall is Haaland's start chance, 88% for GW17 and 93% after, which the armband counts twice.
  - **Wildcard 1 on this input:** now 190.24, GW18 189.23, GW19 189.05, never 184.35. To GW38 on the season model: GW19 1,434.6, now 1,433.0, never 1,429.8; the first two are level inside the solves' proofs. How sure that Wildcard 1 now beats the plan of record: 52% to GW19 and 50% to GW38. The call stands: hold to GW19, his own rule.
  - **Draft GW17** (Draft expected points, never added to Classic): seven claims in lodging order, decided by hand: Anthony for Hinshelwood; Ahoka for Anderson; Mainoo for Hinshelwood, the backup for Anthony; Madueke for Ampadu; Janelt for Ampadu, the backup for Madueke; Gonzalo for McBurnie; Welbeck for McBurnie, the backup for Gonzalo. GW17 44.49 expected with them (44.39 to 44.81 over 2,000 simulated waiver runs) against 43.45 as is; the six claims of 22 December would give 43.95 on this table; the builder's own list expects 44.51 and drops Mbeumo for Mainoo, which this list does not do. To GW20: 175.5 against 174.3. Waiver run Fri 25 Dec 13:00 SAST, place 4 of 8. Whichever claims land the eleven is a 5-4-1: Tzolakis; Silva, Branthwaite, Hill, Mukiele, Elvedi; the four best of the midfielders held; N.Jackson.
- **What was found and fixed** is E-266 (the missed check), E-267 (the two players of a claim read from different sources; the table rebuilt on the page's later copy, 61 rows from 57) and E-268 (a source line's time the page could not convert, quotations filed under the wrong outlet, "Saka misses", a figure only one reader saw) and E-269 (the same message described a bench with two midfielders). None of it moved a move. The message of 20:50 SAST gave the same list with the figures of run 2 (44.57 against 43.57) and said "Saka misses Crystal Palace"; the owner was given the corrected figures and wording the same evening.
- **The first full local gate, on run 2, was stopped by hand at step 33 of 42**, after qa/components.cjs went red at step 24 on the source line of E-268; every other step to that point was green. Its result counts for nothing.
- **Checks on the final tree, on this machine, before this commit:** the page suite 811/811, bake 65/65, smoke_wk 53/53, no frozen figure 6/6, privacy 27/27, Classic and Draft separation 50/50, verify 36/36; the cross-check against the raw feeds 14 of 14 (14,315 comparisons); two builds byte for byte the same (cache name fpl-mc-v110-a581f122d8d5). The full local gate (42 steps) and GitHub's check run on this commit; both results are added with the publish.
- **Not proven:** whether Mbeumo plays (no word from his manager before the deadline); whether Saka makes the bench at Crystal Palace; when Haaland is rested; the 25% that one reader saw for Mbeumo on 23 December; the model's own land odds, which have shown no skill; the game's own squad and free-transfer screen (signed in) was not read; the WebKit and iPhone suites until GitHub reports; the sign of the season comparison; the order of claims and of midfielders that sit a few hundredths of a point apart (Mainoo and Anderson, Janelt and Mbeumo); the table's rule and rows, which no second reader checked.

## 24 Dec 2026, later: the gates on de32c77, the publish, three independent readers on the report, and the Draft eleven tested with substitutions (E-270 to E-273)

- **The full local gate on the committed tree** (19:24Z to 19:45Z): 42 of 42 steps ran, 39 green. webkit.js, ios.cjs and browser.py cannot start on this machine (no WebKit build, no Playwright for Python), so the gate's own last line is red on those three; no assertion failed anywhere. qa/components.cjs, red at step 24 of the first gate, passed.
- **GitHub's FPL gate on de32c77**: green on both runs, all 54 steps of each (the gate's 50 and the runner's own four), finished at 20:12:01Z and 20:21:04Z; steps 45, 46 and 47 are the WebKit, iPhone and browser suites. The other app's check in this repository, named qa, failed at its own WebKit step at 20:37Z, as it did on 22 December; it reads nothing under fpl/ and was left alone.
- **Published** on 24 December at 20:21 UTC (22:21 SAST) from de32c77, 22 seconds after the second run finished: index.html and sw.js replaced, the thirteen other files unchanged by their hashes. Read back: the whole 4,285,923-byte build sits inside the live page behind the host's 546-byte wrapper, the service worker is the same bytes, cache name fpl-mc-v110-a581f122d8d5. Opened at 390 by 844 from the copy read back: no page error, no sideways scroll, and the landing reads "7 Draft claims by Fri 25 Dec 13:00, then roll the free transfer by Sat 26 Dec 13:00 SAST."
- **Both games' feeds read again at 19:48Z** (21:48 SAST), 37 minutes after the block's pull: no flag changed and no price moved among the 686 players, no player changed hands in the Draft league (compared in one id space, E-063), the waiver order is the block's (4th of 8), and none of the seven players claimed carries a flag or has an owner.
- **The eleven for every way the claims can land**, printed from the engine (54 combinations, of which 48 can occur from fourth place; a scratch tool): on expected points always a 5-4-1 of Tzolakis; Silva, Branthwaite, Hill, Mukiele, Elvedi; N.Jackson; and the four midfielders held who come first in the order Gomez, Anthony, Madueke, Ahoka, Mainoo, Anderson, Janelt, Mbeumo, Hinshelwood. Totals from 43.45 (nothing lands) to 44.81 (all four first choices).
- **The eleven tested in the engine's own simulation with the game's substitutions** (`simulate`, shared scorelines, read-only on the committed block; scratch tools). Anderson (3.395), Janelt (3.391) and Mbeumo (3.384) are within 0.011 expected points, and the engine has Mbeumo, a doubt on a late fitness test, on the pitch in 94% of draws (E-271). Starting him with the other player first on the bench is worth, at his 62% start chance and from the engine's reading to one in which a non-start is an absence: +0.06 to +0.40 against Anderson, −0.05 to +0.32 against Janelt, −0.21 to +0.22 against Ahoka and −0.21 to +0.20 against Mainoo (60,000 draws, about ±0.02; E-271 has the grid, at a 50% start chance too). The order sent to the owner therefore puts Mbeumo ahead of Anderson and Janelt by hand and behind Ahoka and Mainoo. Forwards: with each free forward in McBurnie's place over 200,000 draws, Ansah is +0.002 ± 0.004 against Gonzalo, Marmoush and Flemming −0.013, Welbeck −0.021, Nmecha −0.034. The two forward claims stand.
- **Three independent readers tried to refute the report's draft before it was sent** (31 statements, each read at its source; read-only, the tree clean after each). Confirmed, 23: the seven claims in order on the record, the sheet and the built page; the waiver place; 44.49, 43.45, 44.81 and 43.95, rebuilt with the project's own call; the eleven and bench in all 54 combinations; the feeds; the Classic plan, eleven, armband and Wildcard figures; every date and time; the gate log, the cross-check (14 of 14 groups, 14,315 comparisons) and the two builds. Refuted, 8, each corrected before sending: the bench test quoted for one outcome (E-271); "every scheduled task" (E-272); "gates green" for a local gate of 39 of 42; Arteta "said only" (he said more, and the sources that expect Saka to miss the match are named); the cause given for 44.57 becoming 44.49 (Anderson had been read from the model while Ahoka was read from the pages, and a newer copy of one page moved Mainoo); three Draft figures printed without their game; three items of section 4 missing from "Not proven"; and the handover's lines on Mbeumo, the bench and the publish rule, which the batch of this commit puts right.
- **What was found** is E-270 (a sentence of the handover on which midfielders meet for a place, and a line on signing for Mbeumo carried over from the 22nd), E-271 (a typed start chance is read as rotation, and a test quoted for one outcome), E-272 (a statement about every scheduled task, written from one page of the list) and E-273 (the page's news note says fifteen items were confirmed; fourteen were, and one in part). No claim and no Classic move changed.
- **Not proven, added:** the chance that Mbeumo plays at all, on which the Anderson or Mbeumo call turns. The Classic section rests on a pull 39.8 hours before the deadline; the owner's rule is one fresh run within 24 hours of it, so the captain and the eleven are confirmed on the pull after the waiver run or on Saturday morning.

## 25 Dec 2026, early: the Draft team instruction of 24 December corrected, on three rounds of independent readers and a last narrow read (E-274)

- **What was tested.** The eleven and bench instruction in the report of 24 December, and then the correction of it before it was sent. Nothing in the page, the pipeline or the engine changed, and no claim or Classic move changed.
- **Round one (after the report was sent; finished 00:42 SAST).** Three independent verifiers: the engine's simulation with the game's substitutions for all 48 outcomes that can occur from fourth place (200,000 draws, two seeds); the game's own Draft rules text; the news since the pull of 19:11Z. Rules: seven statements, all confirmed (a starter who does not play is replaced at the end of the gameweek by the first substitute in order who played and keeps the formation legal; one who plays any minutes is not; the three outfield substitutes are ordered by the manager and the keeper's place is his own; a free agent can be signed at once from the moment the run is processed until the deadline; a released player is locked until the next run). News: eight statements, all confirmed; nothing ruled a claimed or starting player in or out. The eleven: three statements refuted (Hinshelwood's place; the order against its own "If Ahoka's claim fails" line in 15 of 48 outcomes; Welbeck ahead of Isidor), one figure tightened (+0.06 to +0.40 is +0.04 to +0.44), one omission (no line for McBurnie if both forward claims fail), and one confirmed on the block's reading with a caveat that the first draft of the correction did not pass on: started ahead of Ahoka, Mbeumo is −0.21 to +0.26 across the readings.
- **Round two (the correction's draft and the drafted records, before anything was sent or committed; 01:09 to 02:30 SAST).** Three more verifiers, 34 statements: 25 confirmed, 9 refuted in whole or in part. Simulation, 12 statements, 10 confirmed and 2 refuted, from its own code at 400,000 to 3,200,000 paired draws: the draft's rule was not the best line-up on the block's own reading in nine of the 28 midfields (benching Mbeumo and not Janelt, Torp or Caicedo was 0.03 to 0.06 better); "level or better on every reading, by up to 0.38" for Hinshelwood was 0.35 at most, with one cell 0.02 the other way; Mainoo's range over GW18 to GW20 is −0.15 to −0.12, not −0.15 to +0.47 (he can only be free where Anthony landed). Wording and records, 14 statements, 7 confirmed and 7 refuted in whole or in part: the draft argued that a non-start means he is out of the squad while its rule benched him behind Ahoka and Mainoo, which needs him to come on; "its own next line" is three lines below; the "15 of 48" in the draft's score was this session's count and not the first verifiers'; Racing Post (15:53 UK time) was listed as after the pull and is before it; a quotation of the Northern Echo was not exact; the rule had no line for Ampadu still held with nobody signed; and four sentences of the records were written ahead of the event. News, 8 statements, all confirmed live, with these limits: Sports Mole's "Major doubt" is its stock label and relays the footage of 20 December; The 4th Official's side was published at 21:15Z but written at about 16:21Z, before the pull, and names four substitutes only; Premier Injuries' 50% is a chance of being available; Fantasy Football Pundit's 70% dates from 22 December. No club or local report confirms an injury, and the game had not flagged him at 23:39Z. Both matches he did not start this season (GW12, GW13) he came on in. The news verifier's own reading, a judgement: about 50% to start, 23% to come on, 27% not to play. Also from the official feed and the league's own list: Janelt, Silva (Bournemouth) and De Cuyper are each on four bookings, one from a one-match ban in GW18.
- **This session's final runs, read-only on the committed block (36c72fc).** (1) The final rule (first on the bench: a signed Schlager, else Anderson, else Mbeumo) against every other midfielder benched, in all 28 midfields with five fit midfielders that the run or one signing can leave, 400,000 paired draws, five readings by his chance of starting and the share of his non-starts in which he comes on: 62% and 83% (the block), the best line-up in all 28; 50% and 46% (the news verifier's judgement), the best or within 0.017; 55% and 50%, within 0.044; 62% and 46%, within 0.158 (benching Janelt and not Mbeumo); 50% and 83%, within 0.169 (benching Mbeumo and not Anderson). The draft's rule on the same five: within 0.061, 0.019, 0.000, 0.005 and 0.265. (2) A search over every legal eleven and every order of the three outfield substitutes (275 benches of three screened at 30,000 draws, the best sixteen in all six orders at 300,000) for the claims model's five results on the first two readings: the final rule's team is the best line-up in all ten, always a 5-4-1; the runner-up is the same eleven with Gonzalo and Isidor the other way round (0.003 at most), and the next is 0.03 to 0.21 behind. (3) Mbeumo starting with Anderson first on the bench against the reverse, by his chance of starting and the share of his non-starts in which he comes on (83%, two in three, half, a quarter, none): at 62%, +0.04, +0.12, +0.20, +0.33, +0.44; at 58%, −0.03, +0.06, +0.15, +0.28, +0.41; at 55%, −0.08, +0.01, +0.11, +0.25, +0.39; at 50%, −0.17, −0.07, +0.04, +0.20, +0.36; at 45%, −0.26, −0.14, −0.03, +0.15, +0.33; at 40%, −0.35, −0.23, −0.10, +0.10, +0.28 (400,000 paired draws a cell, ±0.01; the second verifier's own cells agree within 0.012, and where it ran 2,000,000 draws its figure is the one printed). The gain is 0.68 times his chance of starting less 1.21 times his chance of coming on, to within 0.03. (4) The 48 outcomes counted against the order of the 24th: the midfield differs from the final rule's in 21 (the seven holdings where Hinshelwood is kept or Janelt lands, each with three forwards), the eleven or the bench in 30 (the other nine are Welbeck ahead of Isidor). (5) The claims model's shares of each result, 2,000 runs, seed 909: 53.60%, 23.85%, 17.75%, 3.85%, 0.95%; Ahoka lands in 42.55%.
- **The second verifier's runs that the message rests on.** Forwards, 400,000 paired draws over all 28 midfields: Isidor ahead of Welbeck 0.017 to 0.027 on the block's figures; Gonzalo and Isidor level within 0.005; Isidor ahead of Ansah 0.001 to 0.005; Ansah for McBurnie +0.06 to +0.11, the best of the eleven free fit forwards. With Isidor's start chance typed lower than the block's 28%, he and Welbeck are level at 20% and Welbeck first is 0.016 better at 6%. Signings for Ampadu: +0.36 to +0.96 for GW17 on the block's figures, each of Mainoo, Torp, Caicedo and Schlager ahead of the next; over GW18 to GW20 on expected points against keeping Ampadu, Mainoo −0.15 to −0.12, Torp −0.66 to −0.44, Caicedo −0.66 to −0.06, Schlager +0.11 to +0.65. Points for each match played, 3,200,000 draws: Gomez 4.09, Anthony 3.96, Madueke 3.94, Hinshelwood 3.93, Mainoo 3.86, Ahoka 3.84, Torp 3.60, Janelt 3.57, Caicedo 3.55, Mbeumo 3.50, Anderson 3.44, Schlager 3.26; these differ from the engine's expected points for each match by up to 0.12 a player.
- **Round three (the message then called final and these records, before anything was sent or committed; 02:55 to 03:20 SAST).** Three more verifiers, 33 statements: 24 confirmed, 9 refuted in whole or in part, none unproven. Simulation, 12 statements, 10 confirmed and 2 refuted in part, from its own evaluator (the engine's draws and substitutions typed again and proved against the engine's own simulation on 20,000 draws with no differing draw), 400,000 to 3,200,000 paired draws on three seeds and a search of all 3,300 legal line-ups for each of the five results. Confirmed: the rule's midfielder first on the bench is the best of the five in 28 of 28 midfields on the block's reading and the best or within 0.02 on the news verifier's (another choice scores more only where Caicedo was signed beside Ahoka, by 0.004 to 0.008); the rule's team is the best of all legal line-ups in all ten searches but for its own eleven with Isidor ahead of Gonzalo (0.001 to 0.003); Mbeumo ahead of Anderson +0.036 to +0.041 on the block's reading over 6.0 million pooled draws and +0.055 to +0.066 on the other; Mbeumo first on the bench and not Ahoka or Mainoo 0.19 to 0.21 and 0.12 to 0.14; Hinshelwood starting 0.24 to 0.28 and 0.16 to 0.22; the counts of 21 and 30 of 48 and the shares 57.45%, 42.55% and 99.05%; where the rule would be wrong (0.04 at 55% and a half, 0.15 at 62% and 46% with Mbeumo and Ahoka level, 0.17 at 50% and the engine's rate); the thresholds at which Mbeumo should start ahead of Ahoka (coming on in under about 46% of his non-starts at a 62% start chance, about 28% at 50%); and Saturday's instruction (fit only for the bench, +0.66 to +0.76 for Anderson and Mbeumo changing places; ruled out, no difference in any draw). Refuted in part: Anderson and not Janelt on the bench is 0.07 to 0.08 and 0.06 to 0.07, not 0.08 to 0.09 and 0.06 (this session's 400,000-draw cell was a hundredth high); and with Ampadu held and nobody signed a bench of Isidor, Gonzalo, Ampadu scores 0.005 to 0.008 more than Gonzalo, Isidor, Ampadu. Its other findings: where Schlager was signed, Saturday's instruction must name him as well as Anderson (+0.59 to +0.67); 0.95% is 19 runs of 2,000 (the fifth result), so 99.05% reads more exactly than it is; several of this session's 400,000-draw cells sit about a hundredth above a larger run. Wording and records, 12 statements, 6 confirmed and 6 refuted in whole or in part. Confirmed: every figure in the message reconciled to a saved output; no hyperlink, American spelling, personal name of a rival, address or model name; the two scores' arithmetic and form; the handover batch applies fourteen times and leaves none of eight stale phrases; every news sentence is supported (Ansah's by the feed copy, not the notes); the form of the ledger entry. Refuted: applied to the letter, the message gave the eleven for all 115 cases it tested (the 48 outcomes and 67 signings) but no single bench order where Ampadu is held unsigned, two names for first on the bench where Schlager was signed, and no bench line for McBurnie before a signing or name if Ansah has gone; "A player who cannot play goes last" was in the records for Ampadu and McBurnie and in the message for Ampadu only; the ledger had 3.6 times for 3.5 and one range without its scope; five sentences of the handover text said "was told" and "was sent" of a message not yet sent; eight sentences of the message could be read two ways and it was about 220 words too long; and the paragraph on what changed left out the new instructions. News, 9 statements, 8 confirmed live between 00:55 and 01:10Z and 1 refuted in part. Confirmed: nothing new on Mbeumo (newest item about him Sports Mole's list of 20:11Z, updated 20:14Z); that list word for word, with De Ligt and Martinez under the same label; LikelyXI doubtful (fitness doubt) at 65% (page updated 17:47Z), Premier Injuries 50% with a late fitness test (10:57 UK time), Racing Post "should be fit enough to start" (15:53 UK time), Fantasy Football Scout's eleven of 23 December, The 4th Official's side without him (21:15Z), with Fantasy Football Pundit (70%) and Squadmind also starting him; no club, local or national report of an injury and no flag in either feed; 14 starts and 2 substitute appearances in 16 matches, both non-starts (GW12, GW13) 45 minutes off the bench; the press conference at 14:00 GMT on Boxing Day; both feeds pulled at 00:55Z and 01:03Z with no difference from the block for any of 686 players in either game and the run not processed; Isidor at 0% (Squadmind, "listed out with no return date"), 6% (LikelyXI), 50% (Fantasy Football Pundit) and 75% (Fantasy Football Scout and Premier Injuries); Ansah no league start in four substitute appearances (6, 19, 34 and 45 minutes); Janelt, Silva and De Cuyper on four bookings. Refuted in part: two Sports Mole pieces published after 23:40Z touch the owner's players. Its Hull v Liverpool preview (23:44Z) has McBurnie out until mid-January (no change) and Tzolakis and Ansah in its Hull eleven; its Liverpool predicted line-up (23:57Z) has Gakpo up front with Isak "an option to come off the bench", against Fantasy Football Scout's eleven (23 December) and Fantasy Football Pundit's 90%. Also found: Tavernier, the first Classic substitute, is on four bookings as well.
- **What was changed on round three.** The message: the paragraph on what changed folded into the opening, so the ranges for Anderson and Janelt, for Hinshelwood and for Isidor ahead of Welbeck went out with it and only "up to 0.28" stays (the corrected ranges are in E-274); its length left at about 1,030 words, because every part is an instruction, a limit or the score; no fifth midfielder named after Schlager, the closing line asks for a word in any case not covered; one line for every case where a claim the model expects to land fails, with Marmoush after Ansah, a signed Schlager in place of Anderson or Mbeumo, and the bench before a signing; Saturday's instruction as a swap with the first substitute; each news item with its own time and Premier Injuries' figure as a chance of being available; a paragraph on Isak for Classic; the sentence on when the call behind Ahoka flips taken out of the message and kept in E-274 with its thresholds; the bookings line taken out (it is in the handover, with Tavernier). The order of Gonzalo and Isidor was left as sent on the 24th: Isidor first is 0.001 to 0.008 better, inside the simulation's error. The records: the same figures, 3.5 times, the scope of the Ahoka range, and the handover text speaking of what the correction says, not of what the owner was told.
- **This session's runs after round three (read-only on 36c72fc; read by no second reader).** (1) Isak, for Classic: the eleven as sent against Tavernier starting with Isak first on the bench, 400,000 paired draws, by Isak's chance of starting and the share of his non-starts in which he comes on. At the engine's own figures (94% and a quarter) +0.70 for Isak; at 70% and three quarters +0.16; at 60% and three quarters −0.05; at 50% and a half −0.04; at 40% and a quarter +0.05; at 15% and 80%, a player on the bench, −1.07. He stays in the eleven while he is more than about 60% to start if he would come on in three quarters of the matches he does not start (about 50% at a half, under 40% at a quarter). (2) Every legal Classic eleven from the saved fifteen with Verbruggen in goal and Haaland and Ødegaard starting, 155 benches of three screened at 30,000 draws and the best sixteen in all six orders at 300,000. On the block's figures the best is a 5-2-3 with Konsa starting and a bench of Gomez, Tavernier, Janelt; the eleven and bench as sent are 0.16 behind it (±0.013), and the eleven as sent with a bench of Konsa, Tavernier, Janelt is 0.05 better than with its bench as sent (Tavernier, Janelt, Konsa). With Isak at 15% and 80% the best is Konsa starting in a 5-3-2 with a bench of Tavernier, Janelt, Isak. Both rest on Konsa's typed 59% (two pages at 50% and 68%): nothing was changed, the reply names Konsa only as an open item for Saturday's Classic look, and E-274's OPEN list carries it. (3) Marmoush as the forward signed for McBurnie, in the model's first two results, 400,000 paired draws: Isidor ahead of him on the bench +0.009 to +0.013, and Marmoush against McBurnie in the third place +0.065 to +0.067 (Ansah +0.067 to +0.070).
- **Round four.** The sentences changed on round three, before anything was sent or committed; 03:43 to 03:54 SAST. Two readers, 16 statements: 6 confirmed, 9 refuted in part, 1 unproven. The message, 8 statements. Confirmed: its two teams and their shares, and every figure, time and count. Refuted in part: applied to the letter to 165 states (the 48 outcomes and 117 signing cases) it gives the rule's eleven in every one, and the rule's bench on the plain reading, but to the letter the two forwards had no single order in 10 outcomes with Ampadu held and nobody signed, and Marmoush no place in 33 cases; "If Ahoka lands, Mbeumo is first on the bench" read as a second answer where Ampadu is still held or Schlager is signed; "those where Hinshelwood is kept or Janelt lands" describes 24 outcomes, and in three of them the order of the 24th and the rule agree; the note on what was changed claimed three ranges the message no longer carries. Unproven: Saturday's swap where Ampadu is held unsigned and the first substitute is a forward. The records, 8 statements. Confirmed: every changed figure in the ledger entry against its source; this session's Isak and Classic runs as quoted; the form of both texts; the handover batch's fourteen replacements. Refuted in part: "99.05% is 19 runs" for 0.95%, a quotation of LikelyXI that was not exact, and Ansah's sentence credited to the notes; the handover's first team with Hinshelwood where the model has Anthony or Mainoo, and Isak's 60% without its condition; three sentences that spoke of the owner as told, and "closed" for a reply still to come; "two things to read" left beside three open items. What was changed on it, in the readers' own wording and not read again: "both forwards move up a place"; "Another forward in Gonzalo's place"; "If Ahoka and Madueke both land, Mbeumo is benched first"; "all with Hinshelwood kept or Janelt landing"; Saturday's swap named as the midfielder first on the bench, so that the unpriced case is left alone; and each of the record sentences above.
- **Feeds.** Both games read again at 01:57Z on 25 December (03:57 SAST): no difference from the block in status, chance or news for any of the 686 players in either game; the waiver run not yet processed. Three prices had moved since the block (Konsa 4.6 to 4.5, Dowell 4.3 to 4.2, Tonali 5.2 to 5.1, between 23:40Z and 00:35Z). The five timed checks of the handover's section 9 were read at 02:48 SAST and again at 03:58 SAST: all still switched off.
- **Not run.** No suite: no file of the page, the pipeline or the engine changed. The quick checks on the records are below.
- **The reply.** The final rule is in the session's reply of 25 December, headed 04:01 SAST, which closes the turn this note is committed in: what the Mbeumo call is worth on the two readings, the news, the Isak report, what is not proven and two scores (the report of the 24th 68, down from 78; the correction 78). It asks again whether the five timed checks are switched back on.
- **Quick checks on this commit's records.** On the tree with these records applied, before the commit: node qa/privacy.cjs 27 of 27; node qa/no_frozen.cjs 6 of 6; bash qa/verify.sh 35 of 36, red at live-prices-exact-for-every-squad-and-plan-player alone (Konsa 4.6 in the block, 4.5 live since the overnight change), the same as on the untouched tree at 02:56 SAST. It clears at the next pull.
- **Not proven, added:** Mbeumo's chances of starting and of coming on; which claims land; the simulation, not yet scored on finished gameweeks, so a gap under about 0.1 sits inside its error; Isidor's start chance (0% to 75% in the sources, 28% in the block, untyped) and Ansah's (no league start, typed 59% from two pages); this session's runs on Isak and on the Classic eleven, which no second reader has checked.

## 25 Dec 2026, midday: the Draft-only update at the owner's request: the check before the run, the run's result and the eleven of record (E-275)

- **What was asked.** The owner, about 12:30 SAST: "Run a fresh live as at right now pull but only on the draft. We will update classic tomorrow"; then "Make sure the output has a 100/100 score" (declined in one line each time: 100 is never certified) and "Make sure it's completed by 12:55" (the note before the run is headed 12:46 SAST). Classic was not pulled, solved or changed. No file of the page changed and nothing was republished: a Draft-only pull leaves the Classic prices of 24 December in the block, so the gate stays red at the live price step (Konsa 4.6 in the block, 4.5 live) and the page waits for Saturday's full pull.
- **Before the run, read-only.** The Draft game's feeds (game, bootstrap-static, the league's element-status, details and transactions) read at 10:32, 10:41 and 10:44Z and compared with the block of 24 December: 686 of 686 players, no flag changed (status, chance, news); no owner changed (120 owned, 566 free; the block's league-entry ids mapped to entry ids through the league details); the seven targets and Torp, Caicedo, Schlager, Ansah and Marmoush free; the fifteen as in the block; waiver place 4 of 8; `waivers_processed` false; no GW17 row in the transactions feed. GW17 fixtures from the game's feed: seven matches on Saturday 26 December, three on Sunday 27 December (E-275).
- **News sweep, 10:34 to 10:37Z** (a workflow of three checkers by club group, 61 tool uses, pages saved in the session's scratch): no press report rules out or newly doubts a target. Saka not expected at Crystal Palace (Arsenal Station 07:30Z, Arsenal Fever 02:34Z, LikelyXI; Dave.Sport 08:08Z read by this session: "still expected to sit out"). Mbeumo: no update, ESPN (08:30Z) lists him a doubt and leaves him out of its eleven, LikelyXI 65%. Mainoo: in ESPN's eleven; undated fan-page posts, not opened, call him a doubt after illness. Anthony, Janelt, Hinshelwood and Gomez in SportsGambler's elevens. Gonzalo 42% (LikelyXI) and 50% (Fantasy Football Pundit); Welbeck 82% and 40%; Ansah 77% and 40%; Isidor 6% on LikelyXI, 75% on Premier Injuries' late test. Not opened: the Sunderland Echo's piece of 06:09Z, a FootballFanCast piece naming Ahoka, Fantasy Football Scout, the Leeds feed; Premier Injuries last updated 24 December.
- **Two readers on the note before the run, 10:40 to 10:42Z** (a workflow of two: one with its own pull of the feeds, one against the checkers' saved results): 28 statements, 22 confirmed, 2 refuted, 4 unproven. Confirmed: every feed figure, the seven claims against `pipeline/intel.js`, each claim a like-for-like swap of an owned player for a free one, both teams legal and word for word those of the correction of 04:01, the three Sunday kick-offs. Refuted, both for saying less than the checkers found: the Mainoo line ("has been ill" for "a doubt for Sunday while recovering from illness", posts not opened) and the list of pages not read. Unproven: this session's own 12:32 time stamp; "no report" written as an absolute; "no club news will reach you before the deadline" (supported for Manchester United only; rewritten as the fact that four of the players play on Sunday); "nothing sent depended on the fixture-day slip" (then searched: neither earlier note names a match day). Each was put right in the readers' wording; those sentences were not read again. The claims stood: nothing was changed.
- **The run.** A watch of the game's feed every 20 seconds, inside the session and not a scheduled task, saw `waivers_processed` true at 11:08:40Z (13:08 SAST); the feeds were read again at 11:09:19Z. The owner had saved his seven claims at 10:53:12Z. All four first choices landed (Anthony for Hinshelwood, Ahoka for Anderson, Madueke for Ampadu, Gonzalo for McBurnie); the three backups have the result `do`. Squad after the run: Roefs, Tzolakis; Branthwaite, Elvedi, Hill, Mukiele, Silva; Ahoka, Anthony, Gomez, Madueke, Mbeumo; Gonzalo, Isidor, N.Jackson. No flag changed. Sixteen changes of ownership in all: his eight, and by team name Saka Potatoes (Martinez for Henderson) and Penderentials FC (Cunha for Doku, Acheampong for N.Williams, Strand Larsen for Wissa); his GW17 opponent, Sizobona Phambili FC, made none. The eight players dropped have status `l` until the run of 28 December, 18:00Z.
- **The eleven, searched (this session's runs, read-only on a164088, ownership replaced in memory from the feed of 11:09Z; scripts and outputs in the session's scratch).** Every legal eleven and every order of the three outfield substitutes: 275 legal benches screened at 30,000 draws, the best 16 in all six orders at 400,000 paired draws, on reading A (the block: Mbeumo 62% to start, 94% to play) and reading B (50% to start, 73% to play). Best on both: Tzolakis; Silva, Branthwaite, Hill, Mukiele, Elvedi; Gomez, Ahoka, Madueke, Anthony; N.Jackson; bench Mbeumo, then Gonzalo and Isidor in either order; Roefs. It is the engine's own eleven on expected points too (5-4-1, 44.81) and the "Ahoka lands" team of the rule of 25 December. On 2,000,000 paired draws against that team (A, B): Isidor second and Gonzalo third +0.002, +0.002; Isidor first −0.17, −0.14; Gonzalo first −0.24, −0.20; Mbeumo starting with Ahoka first on the bench −0.21, −0.14 (Madueke −0.28, −0.19; Anthony −0.29, −0.20; Gomez −0.38, −0.26); a 4-5-1 with Elvedi first on the bench −0.28, −0.19; Roefs in goal −0.12, −0.11.
- **Signings on the simulation, 2,000,000 paired draws against the same team (A, B).** For Isidor, third on the bench: Ansah +0.010, +0.019; Marmoush +0.008, +0.016; Flemming +0.008, +0.015; Welbeck +0.005, +0.011; each is worse second on the bench than third, and none helps in Gonzalo's place (Ansah +0.004, +0.006 at best). For Mbeumo, first on the bench: Mainoo +0.07, +0.14; Janelt +0.02, +0.10; Torp +0.02, +0.10; Caicedo +0.01, +0.08; Schlager −0.05, +0.02; against −2.12, −2.18, −3.23, −2.65 and −1.64 in the sum of the best elevens of GW18 to GW20 on the block's expected points, so Mbeumo is kept (E-270). Expected points for GW18, GW19 and GW20: Marmoush 2.24, 2.13, 2.36; Isidor 2.07, 2.27, 1.95; Ansah 1.54, 1.63, 1.56. The league drafts again for GW21, so nothing counts beyond GW20.
- **The app's own sign-now rule** (`weekFirstSwaps` of `src/mc_analysis.js`, on the same replaced ownership): no line. It judges the best eleven on expected points and gives the bench no value, which is why the third-forward swap does not appear in it.
- **Independent read of the note after the run before it went (E-274's rule): four readers, 11:20 to 11:29Z.** (1) A simulation reader on its own harness and its own pull of the feed at 11:20:36Z: all 3,300 teams of the fifteen (275 benches, six orders, two keepers) screened on 40,000 paired draws and the best 40 run on 1,000,000, on both readings, then 71 teams on a second seed. Ten statements: nine confirmed, one refuted in part. The draft said the nearest other team was 0.14 behind; the same ten with Roefs in goal is 0.11 behind on both readings, and Mbeumo starting for Ahoka 0.13 on reading B. Its figures (A, B): Mbeumo for Ahoka −0.213, −0.135; Roefs in goal −0.110 to −0.116; Isidor first on the bench −0.175, −0.143; Isidor second +0.001 to +0.002, +0.002 to +0.003; Marmoush for Isidor +0.0083, +0.0146; Ansah for Isidor +0.0096, +0.0179; Mainoo for Mbeumo +0.068, +0.143 against −2.12, −1.70 over GW18 to GW20; the app's rule, no line on either reading; 14 free forwards, 8 free midfielders and 3 free defenders tried: for Isidor none beats Ansah and Marmoush, for Mbeumo Mainoo is the largest, and no free defender beats Elvedi (Van den Berg −0.138, −0.129; O'Nien −0.087, −0.091). (2) A reader of the note: 27 statements, 16 confirmed, 7 refuted, 4 unproven, none changing the team or the signing. Applied: the reason for the signing reworded (Isidor's place is the only one where a free agent gains this week without a cost later); the reversal of the order given at 04:01 (Ansah first) said outright; 0.22 corrected to 0.21 on two million draws; "each free forward" corrected to the forwards and midfielders actually tried; the app's rule said to return no line because it does not value the bench; the keeper said to be tested, and the nearest rival named as Roefs in goal at 0.11; the size of the signing set against the 0.1 the simulation can be trusted to; a line added that Gonzalo, not Mbeumo, comes on for N.Jackson. (3) A news checker on the eleven, 11:20 to 11:23Z: nothing that changes the eleven, the bench order or the reserve keeper, and no suspension; LikelyXI (updated 10:45Z on 25 December) and Fantasy Football Pundit have every starter at 80% or more; Mbeumo 65% and 70% with a doubt tag, Premier Injuries 50%, nothing new. Not opened: club feeds for Hull, Bournemouth and Brighton; the Fantasy Football Pundit and Premier Injuries pages were a day old. (4) A news checker on the forwards, 11:20 to 11:23Z: Isidor, the Sunderland Echo of 06:00Z on 25 December has Sunderland "hopeful" that he "might be able to return to the squad" at Everton, LikelyXI 30% to start (6% a day earlier), Fantasy Football Pundit 50% with a doubt tag, Premier Injuries 75% with a late fitness test; Marmoush fit, LikelyXI 57%, Fantasy Football Pundit 50%, Sports Mole starts him and To the Lane and Back (07:00Z) starts Solanke, and no source says whether he comes on; Ansah about even, Sports Mole and LikelyXI (77%) start him, Racing Post and Fantasy Football Pundit (40%) do not; Gonzalo 40% and 50%, no fitness report. Nothing reverses the signing. The corrections were applied in the readers' wording. After the record was committed as 1a38ae3, a last pull of the Draft feeds at 11:37:00Z found the same fifteen, no flag changed, and Marmoush and Ansah both still free; and one fresh reader checked the corrected note against the saved outputs before it went (11:38:58 to 11:41:54Z, files only): 42 statements, 38 confirmed, 2 refuted in part, 2 unproven, none changing the team or the signing. Refuted in part: "the only place where a free agent gains this week without a cost later" (Ansah for Gonzalo, placed third, is +0.004, +0.006 with the best elevens of GW18 to GW20 unchanged; the note now says that Isidor's place is where a free forward gains most and that, of the four who gain most, Marmoush alone projects more than Isidor over GW18 to GW20, 6.73 against 6.29, with Ansah at 4.73, Flemming 5.27 and Welbeck 5.83); and "the same team as mine" (the independent search, and this session's own search on reading B, put Isidor second on the bench, 0.002 ahead of Gonzalo second and inside the 0.005 tie line; the note now says so, and that Gonzalo stays second because that order is the right one once Marmoush is signed: Marmoush second is 0.014, 0.023 worse than third). Unproven: the deduction for the unscored simulation was 6 where the two earlier notes of the day took 8 (restored to 8); and "read live" where two of the forwards checker's pages came from cache (now said). These four corrections were applied and not read again. The note went headed 13:48 SAST and carries 79, not 100. At 14:09 SAST the owner wrote "Update". A pull of the Draft feeds at 12:11:15Z found the same fifteen, no flag changed on any of the 686 players, Marmoush and Ansah both still free and no new transaction row; the note was sent again at 14:17 SAST with that line and with the gate's result: all four FPL gate runs on 1a38ae3 and ae9014a were red at the live price step alone (verify 35 of 36, Konsa 46 in the block against 45 live), as expected.
- **Not run:** the chain, the build, the full gate and the publish (Draft only, by the owner's word). The timed checks: read at 13:22 SAST on 25 December, all five still switched off; the two of that day are past.
- **Quick checks on the tree with these records:** `node qa/privacy.cjs` 27 of 27 (195 files); `node qa/no_frozen.cjs` 6 of 6; `bash qa/verify.sh` 35 of 36, red at the live price step alone (Konsa 4.6 in the block, 4.5 live), as it was on a164088. The full gate was not run: no file of the page, the pipeline or the engine changed.
- **Not proven, added:** the simulation is not scored on finished gameweeks, so the signing (+0.008 to +0.019) sits inside its error and the eleven of record only just outside it (Roefs in goal is 0.11 behind); the start chances of the bench forwards (Isidor 28% in the block, untyped, against 30% and 50% on the two line-up pages at 11:21Z; Marmoush typed 45% against 57% and 50% at 11:21Z, and 95% to play is at the generous end; Ansah typed 59% from 40% and 77%); this session's signing runs were read by one independent reader with its own harness and by no other.

## 25 Dec 2026, afternoon: the full update of both games at the owner's request: three pulls, the news read by five verifiers, both teams searched on the simulation, the signing of 13:48 withdrawn (E-276 to E-278)

- **What was asked.** The owner, about 14:20 SAST: "full update of both games now". It replaces "We will update classic tomorrow": one full pull of both games and the whole of "How a gameweek is solved".
- **The pulls.** Three complete chain runs on the same inputs, each from the data of 9b36cf7 with the forecast ledger equal to de32c77's, `--prev` the block of de32c77 (the last published build, so the page's changes-since line reads from the published page), every stage 0 and CHAINDONE: 13:08:16Z (the figures in the note were read from this one), 13:31:28Z (the news texts corrected as the readers of the note found) and 13:44:33Z (the notes split to the page's limits, E-278; this is the block committed). Before them: one complete first pass and two runs this session stopped, the data restored each time, to type Isidor's GW17 chance and then to correct his text against the game's own minutes. The three blocks were compared field by field (the 587 players' expected points, start chance and play chance for GW17 to GW20, price, status and Draft ownership; the plan's weeks, totals and timing cases; the Draft roster; the changes since the last build; the sheet text): equal in every field. Plan hash c7cddd7363b79500. Since the build of 24 December 19:11Z: no flag changed; three prices fell (Konsa 4.6 to 4.5, Dowell 4.3 to 4.2, Tonali 5.2 to 5.1).
- **News, 12:26 to 13:03Z** (two workflows; the pages opened are in the session's scratch). Four checkers (Classic defence and midfield; Classic attack; the Draft squad; press conferences and a sweep of the twenty clubs), each read again by a verifier, and one researcher on four forwards (Isidor, Marmoush, Gonzalo, Ansah) with a verifier. The verifiers' counts, confirmed, unproven, refuted: 28, 7, 5; 19, 9, 0; 31, 10, 1; 28, 6, 2; the forwards 37, 8, 5. In all 196 items: 143 confirmed, 40 unproven, 13 refuted, the thirteen being times and details that change no player's status; the four on the squads added 39 items the checkers had not given. Each verifier was handed a cut answer (E-277). What was read: Haaland "is expected to lead the line" (SI.com, 25 Dec 11:00Z; Evening Standard, 24 Dec 17:30Z). Isak starts in SI.com (25 Dec 11:00Z), The False 9 (25 Dec 05:43Z), Rousing The Kop (25 Dec), ESPN (24 Dec 14:10Z) and This Is Anfield (24 Dec 16:00Z); only Sports Mole (24 Dec 23:57Z) has Gakpo up front; no manager quote was found. Konsa or Saliba: Sports Mole (25 Dec 12:20Z), Racing Post (24 Dec 15:59Z) and ArsenalNews.co.uk (24 Dec 21:10Z) start Saliba and one undated preview keeps Konsa; LikelyXI moved Konsa from 68% to 82% at 06:50Z in a model update with no report; Beat FPL has him at 27% (05:33Z) and Implied Fantasy at 64% (12:16Z). Mbeumo: "There has been no update regarding Mbeumo" (ESPN, 25 Dec 08:30Z); a major doubt on Sports Mole (24 Dec 20:11Z) and Football Whispers (25 Dec 11:16Z); fit enough to start on Racing Post (24 Dec 15:53Z), with no source named. Isidor: "hopeful that Dan Ballard and Wilson Isidor might be able to return to the squad at Everton" (Sunderland Echo, 25 Dec 06:00Z); Brobbey has "a significant injury" and no return date (Le Bris, BBC Sport, 23 Dec 15:53Z). Solanke started Tottenham's last three (Marmoush 1, 10 and 19 minutes). Saka is not expected at Crystal Palace (Arsenal Fever, 25 Dec 02:34Z); the game has him injured, expected back 30 December. João Pedro: a decision on Boxing Day (dave.sport, 25 Dec 11:05Z). A social-media post that Branthwaite is in concussion protocol fits nothing else read (90 minutes in each of GW11 to GW16, no flag). The game's own minutes, read by this session: Brobbey started GW1 to GW5 and GW8 to GW10 and came on for 45 minutes in GW15; Isidor started GW6 and GW11 to GW15, six of the eight matches Brobbey did not start, and did not play in GW7 or GW16.
- **Typed in `pipeline/intel.js`.** `XI_25DEC`, the dated table: 68 rows (59 by the rule of 22 December at a gap of 0.12 or more, nine at a smaller gap), from Fantasy Football Pundit (club stamps 22 to 24 December) and LikelyXI (25 Dec 10:45Z). GW17, 71 entries; by hand: Mbeumo 0.62 (the same three figures as on the 24th), Haaland 0.88, Konsa 0.45 (from 0.59), Isidor 0.40 (the mean of the pages' 50% and 30%; he had no entry), Welbeck 0.40 and João Pedro 0.60. GW18 to GW20, 69 entries each: Isidor 0.55 (the researcher and the verifier put it at 57% and 58%); Madueke 0.50 and Haaland 0.93 kept. Two notes for the day, and the note of the 24th corrected (E-273). 43 source lines.
- **Classic, the plan** (`data/plan.json`): GW17 no transfer and no chip, the free transfer rolled (two for GW18), £0.9m in the bank, 59.49 expected points: Verbruggen; Hill, De Cuyper, Muharemović, Silva; Ødegaard, Rogers, Gomez; Calvert-Lewin, Isak, Haaland; bench Tavernier, Janelt, Konsa; Kinsky; captain Haaland, vice Ødegaard. GW18 roll, 60.98. GW19 Wildcard 1, 68.58. To GW19: 189.05; the wildcard in GW17 190.24, in GW18 189.23, never 184.35. To GW38: GW19 1,434.6, GW17 1,434.2, never 1,428.9. [These are the run of 13:08Z, not the committed block: corrected in the next section, E-279.] The page's own certainty lines for the wildcard now against the plan: 52% to GW19 and 50% to GW38, a coin flip each.
- **The transfer not made** (this session: every affordable single swap, 1,765, on expected points over GW17 and GW18; as is 59.49 and 60.98): Trafford for Kinsky +0.68, all of it in GW18; Trafford for Verbruggen +0.59; Jacquet for Konsa +0.58, all of it in GW17; Gibbs-White for Rogers +0.20; Hall for Konsa +0.14. The Classic reader's own search (2,224 swaps, its own best eleven) gives +0.677 and +0.584, and on the simulation +0.74 in GW18 (half-width 0.015) and +0.75 in GW17 (0.011), where the bench improves too. The bank funds one of the two, not both. The roll rests on C1 rule 1 (Konsa started Arsenal's last match) and on the solver's price of a transfer: 0.6 for one made and 1.5 × 0.95² = 1.35 for one in hand at the end of the window. That is a parameter, not a proof, and the plan of record is the no-wildcard solve with the wildcard week added, so the roll and the GW19 wildcard were not solved together. It was said to the owner as a judgement, with the figures given up.
- **The Classic team on the simulation** (this session: every legal ten of the thirteen outfield players and every bench order, 1,650 line-ups screened on 40,000 paired draws, 54 in the finals on 2,000,000; the page's line-up simulates 59.295). Against the page's line-up, 95% half-width in brackets: the same eleven with bench Tavernier, Konsa, Janelt +0.0039 (0.0007); vice Isak −0.008; Konsa first on the bench −0.019; Tavernier for Gomez −0.068 (0.005); Konsa starting for Gomez in a 5-2-3 −0.150 (0.005); Kinsky in goal −0.87; captain Ødegaard −1.24, Calvert-Lewin −1.41 (Isak −1.18 on the reader's run). On 500,000 draws with one start chance changed: Konsa 35%, the page's line-up is the best; Konsa 59%, starting him for Gomez +0.154 (0.010), level at about 52%; Haaland 75%, still the armband (Ødegaard −0.90); Isak 60%, he still starts (benching him −0.28). The page's bench order was sent and said to be level with the best.
- **Draft** (`node pipeline/sheet_text.cjs`): "After the waiver run. Checked 360 fit free agents, 1615 swaps. Sign now: none." For the run of Mon 28 Dec 20:00 SAST, place 3 to 5 of 8: Anderson for Madueke, +0.16 in GW18 and +1.05 over GW18 to GW20. The engine's eleven, 5-4-1, 44.74: Tzolakis; Silva, Branthwaite, Hill, Mukiele, Elvedi; Gomez, Anthony, Madueke, Ahoka; N.Jackson; bench Mbeumo, Gonzalo, Isidor; Roefs. Against Sizobona Phambili FC 56% after calibration, 58% as drawn.
- **The Draft team on the simulation** (2,000,000 paired draws; the page's line-up simulates 45.86). Against it: the same eleven with bench Mbeumo, Isidor, Gonzalo +0.0100 (0.0010); Roefs in goal −0.11; Isidor first on the bench −0.19; Gonzalo first −0.25; Mbeumo starting for Ahoka −0.203 (0.004), for Madueke −0.25, for Anthony −0.28, for Gomez −0.36; a 4-5-1 with Mbeumo for Elvedi −0.27. With Mbeumo at 50% to start the page's eleven is the best (Mbeumo for Ahoka −0.40); at 80% he starts for Ahoka; level at about 74% on the Draft reader's runs. The page's bench order was sent and said to be level.
- **The signing, checked again and withdrawn (E-276)** (2,000,000 paired draws against the page's line-up; the fifteen held in its best bench order is +0.0102): Marmoush for Isidor +0.0025 (0.0006); Ansah for Isidor +0.0013; Welbeck for Isidor −0.0039; Marmoush for Gonzalo +0.0142; Ansah for Gonzalo +0.0121; none changes the sum of the best elevens of GW18 to GW20. Expected points for GW17, GW18, GW19 and GW20: Isidor 2.06, 2.80, 2.81, 2.40; Marmoush 2.19, 2.18, 2.07, 2.29; Gonzalo 2.06, 2.04, 2.19, 2.27; Ansah 2.11, 1.54, 1.63, 1.56; Mbeumo 3.38, 4.25, 3.29, 4.23.
- **Independent read of the note before it went (E-274's rule), 13:19 to 13:25Z**: three readers, each given the files and not this session's reasoning. Classic, on its own harness (500,000 paired draws, 30 alternatives, its own transfer search): 33 statements, 29 confirmed, 4 unproven (news pages it was not to open; "all season" said of the solver's parameter, which was taken out). Draft, on its own harness (420,000 paired draws, 48 line-ups, three seeds on Mbeumo): 34 statements, 27 confirmed, 5 unproven, 2 refuted (the withdrawn swap's worth, "about a hundredth" for under a hundredth; Roefs in goal, 0.10 for 0.11). Facts, against the journals, the feeds and the block: 43 statements, 33 confirmed, 4 unproven, 6 refuted (Konsa, "every written preview" for most; Mbeumo, "a doubt in every preview" with Racing Post's line of the 24th left out; the list of what lay past the cut, four items short; Marmoush's loan called unproven when it is confirmed and only his eligibility is not; a placeholder left in the draft; a source written as a web address). In all 110: 89 confirmed, 13 unproven, 8 refuted, each put right in the note and, where the page prints it, in `pipeline/intel.js`. No move changed.
- **The note** went at 13:39:52Z, headed 15:40 SAST: the correction first, then each game's moves apart, what was read, what was proved and what was not, 80 out of 100 with its deductions (the signing sent and withdrawn, 5; the same kind of error as E-274, a call sent before its independent read, 5; 40 of 196 news items unproven, 4; Konsa's place and the unscored simulation, 3; the gates not yet run on the block, 3), 100 declined in one line, and the question on the three timed checks, unanswered since 24 December.
- **Found by the quick set after the note went (E-278).** `qa/components.cjs` on the block of 13:31Z: 830 of 832. The day's note and the corrected note of the 24th were over the 2,000 characters the Command tab prints and were dropped; one source line was over the Lab's 400. Split and shortened, the chain run again (13:44Z), and a helper added that measures the texts before the chain.
- **Checks on the block of 13:44Z.** `node retests/gw16_rehearsal/intel_limits.cjs`: every text fits (22 notes, the longest 1,988; 43 source lines, the longest 391). The cross-check against the raw feeds: 14 of 14 groups, 14,259 comparisons. Two builds, the same bytes; the first sixteen characters of each sha256: `dist/index.html` d822e0a8c5020fdf, `dist/sw.js` cdc5750eac572f2c, `app/FPL_Mission_Control.jsx` 70995389975a7e36. The quick set, every exit code 0: components 832 of 832; smoke_wk 55 of 55; verify 36 of 36; no frozen figure 6 of 6; mc_full 3000 iterations, 114,013 assertions, 407 of 407 functions; privacy 27 of 27.
- **The order of the last steps, said plainly.** The block, this record and the three ledger entries are committed and pushed once the quick set is clean and the records have passed the privacy and frozen-figure checks, while the full local gate (started 13:52Z, about fifty minutes) is still running, so that GitHub's gate runs beside it and not after it. The page is published only when both are green. The record that follows this one gives both results, the commit and the publish.
- **Not run locally:** `qa/webkit.js`, `qa/ios.cjs` and `qa/browser.py` (no test browser on this machine); they are read from GitHub's run.
- **Not proven:** whether Konsa, Mbeumo or Isidor starts; whether Haaland's rest comes at Newcastle; whether Marmoush may face Manchester City on 3 January (his loan from them is confirmed, RotoWire, 23 Dec 19:12Z; the rule was not read); what lay past the cut handed to each news verifier (E-277); the simulation is not scored on finished gameweeks, so the two bench orders (0.004 and 0.010) and any gap under about 0.1 are level; the solver's price of a transfer is a parameter; whether the owner made the withdrawn signing before the correction reached him (the pulls to 13:44Z show Isidor held).

## 25 Dec 2026, late afternoon: the block of 13:44Z through both gates and published at 16:33 SAST; two independent reads of the records and what they corrected (E-279)

- **The full local gate on the tree of 051bbd6:** started 13:51:53Z, seven minutes before the commit, ended 14:10:35Z; 42 of 42 steps ran, 39 green, no assertion failed, 1,121,569 ms in all (18.7 minutes, with only the records, their commit and three readers beside it; 51 minutes on 22 December). The three that are not green are `qa/webkit.js`, `qa/ios.cjs` and `qa/browser.py`, which cannot start here (no WebKit build, no Playwright for Python), so the gate's own last line is NOT ALL PASS on those three alone. Its first twenty steps, privacy and no_frozen among them, ran before the commit's three record files were written; those two were run again on the records before the commit (6 of 6 at 13:57:38Z, 27 of 27 at 13:58:22Z). The gate left the tree unchanged. `bash qa/verify.sh` again on the committed tree after the gate: 36 of 36.
- **GitHub's gate on 051bbd6:** the push run (54 steps) green at 14:20:58Z after 22 minutes, the three browser suites among its steps; the pull-request run (54 steps) green at 14:31:47Z. The pull request's third check, `qa`, tests the repository's other app and is not the gate: it was still running when the page was published and ended red at 14:48:54Z at its WebKit acceptance step, 105 of 106 (the one is a timing check on an animation), its two later steps skipped. No file outside `fpl/` changed between 9b36cf7, where the same check was green at 13:09Z, and 051bbd6. It was neither changed nor re-run from this session; the owner was told at about 16:50 SAST.
- **Published** on 25 December at 14:33 UTC (16:33 SAST) from 051bbd6: index.html and sw.js replaced, the thirteen other files unchanged by their hashes; the title and the public sharing kept (the publish call's own answer). Read back: the whole 4,295,062-byte build sits inside the live page behind the host's 546-byte wrapper (531 bytes before it, 15 after), the service worker is the same bytes by its sha256, cache name fpl-mc-v110-0da3acbc9925, plan hash c7cddd7363b79500, data time 2026-12-25T13:44:33Z. The copy read back opened at 390 by 844 with no page error and no sideways scroll (the read-back script counted 0 page errors and a document width of 390): "Roll the free transfer by Sat 26 Dec 13:00 SAST", captain Haaland, vice Ødegaard, "Set the Draft eleven; nothing to sign. Then claim Anderson for Madueke before the Mon 28 Dec 20:00 run", Wildcard GW19. `bash qa/verify.sh` 36 of 36 at 14:33Z, seconds before the publish, so no price had moved since the pull.
- **The independent read of the records** (three readers, one per file, started at the push; each given the paths of the files and the saved outputs, not excerpts and not this session's reasoning; no simulation, no suite, no web request). The error ledger: 53 statements, 39 confirmed, 10 refuted, 4 unproven. The afternoon section of this record: 56 statements, 49 confirmed, 2 refuted, 5 unproven. The handover: 39 statements, 25 confirmed, 8 refuted, 6 unproven. In all 148: 113 confirmed, 20 refuted, 15 unproven. Each refuted figure was read again at its source by this session before it was corrected. None of them touches a move in either game.
- **Corrections to the afternoon section** (it stands as committed, with a pointer where the season line is):
  - The season line. "To GW38: GW19 1,434.6, GW17 1,434.2, never 1,428.9" is the run of 13:08Z (plan 1,434.57 with a tolerance of 3.35, the solver's own best 1,434.15 with 3.83). The committed block reads GW19 1,434.38, GW17 1,436.06, never 1,428.83 (`data/solver_season.json`, `pipeline/logs/season.log`, Part M): GW17 is 1.68 ahead of GW19, made of 1.19 to GW19 and 0.49 after it, inside the solves' tolerance (3.4 and 4.21). The note of 15:40 quoted the first run ("gameweek 19 ahead of now by 0.42, which is level"). "Level" holds on both runs; the sign does not. Both certainty lines on the page say a coin flip (52% to GW19, 50% to GW38). The season solve's windows are solved to within 0.5% (no window reached its 600-second limit on this block); between the runs of 13:08Z and 13:44Z the plan's path moved by 0.19 and the solver's own by 1.91, on inputs that were equal as far as they were compared. Why they moved was not established. "Equal in every field" was true of what was compared (the plan hash, each planned week, the totals to GW19, each player's expected points and start chances for GW17 to GW20, the Draft roster, the delta, the sheet's text); the season solve was not among it (E-279).
  - "Every stage 0": 26 stages print the code 0, SCENARIOS and HORIZONS print "done", and each log prints CHAINDONE once after its last stage.
  - "News, 12:26 to 13:03Z": the journal of the forwards run was last written at 13:04:10Z.
  - Haaland: "is expected to lead the line" are the Evening Standard's words (24 Dec 17:30Z); Sports Illustrated's predicted line-ups have "the line led by the unstoppable Erling Haaland" (25 Dec 11:00Z).
  - Mbeumo "fit enough to start" (Racing Post, 24 Dec 15:53Z) was read on 24 December and is not among the answers saved on the 25th.
  - "830 of 832 on the block of 13:31Z": that run's output is in the session's transcript; its log file was overwritten by the run of 13:51Z.
  - The note "went at 13:39:52Z": about; the time was noted by hand.
  - The verifiers' cut was wider than the list given: 28 of the 36 rows of the press-conference and sweep answer had no second reader, and the closing sections of all four checkers lay past it (E-277's correction).
  - The start rates behind the withdrawn signing: for GW18 to GW20 both players were on the engine's own rates on the block of 24 December, Isidor 34% to 38% and Marmoush 61%; only for GW17 was one typed and the other not (E-276's correction).
  - The page's text limits were already held by `qa/bake.cjs` A7, which only the gate ran; the quick set now opens with it (E-278's correction).
  - The two re-runs of the Draft team for Mbeumo at 50% and 80% had their finals on 500,000 paired draws; the afternoon section gives them under its "2,000,000 paired draws" with no count of their own, and the ledger line under E-274 said two million and is corrected there.
- **The commit message of 051bbd6** says Isidor is "typed for the first time"; he was typed once before, for GW7 (25%, 16 October). A pushed message is not rewritten.
- **Lines of the handover put right** (stale after the update, found by its reader): the next free ledger number; the signing of 13:48, still written as a move to make; the correction of 04:01, still written as possibly unsent; the page, still written as waiting for Saturday's pull in two places; the time of writing in the in-flight line.
- **These records were read before their commit (E-279's rule):** two readers, given the patch and the paths of the sources, nothing cut. The ledger lines and this section: 74 statements, 60 confirmed, 6 refuted, 8 unproven. The handover: 42 statements, 30 confirmed, 10 refuted, 2 unproven. In all 116: 90 confirmed, 16 refuted, 10 unproven. Every figure held. The sixteen were wording (which row held the cut, a gate that reports a red step and runs on, "evening" for 16:33, a cause given to a time limit no window reached) and lines of the handover the first pass had left stale (the previous block's size and hash in step 4, the state of the timed checks, the list of open entries, a sentence in the future tense about a run that has passed). Each is put right here. The read took 24 minutes against the 7 asked.
- **Quick checks on the tree with these records:** `node qa/privacy.cjs` 27 of 27, `node qa/no_frozen.cjs` 6 of 6 (38 files, no offender) and `bash qa/verify.sh` 36 of 36 at 15:05Z, after the corrections of the second read were applied; privacy and no_frozen were run once more after this line was written, with the same result. This session's own scan of the added lines for the page's address, its version ids, the owner's email, a model name or a web address: none. The ledger change adds 15 lines and removes none. No file of the page, the pipeline or the engine changes in this commit.
- **Not run locally:** `qa/webkit.js`, `qa/ios.cjs` and `qa/browser.py`; read from GitHub's run, green there.
- **Not proven, added:** the sign of the season difference between Wildcard 1 in GW17 and in GW19, and why the season solve's figures moved between two runs; whether the red `qa` check on the other app is a timing failure, as it reads; the hour of Manchester United's press conference on Boxing Day (14:00 GMT), read on 24 December on a copy of the club's notice and not on the club's own page; what stood only in the 28 unread rows of the sweep; the handover's count of rivals who captained Haaland in GW16 (62 of 81), not read again today.

## 25 Dec 2026, evening: the news read again in full, the season solve made repeatable, and a last block before the deadline (E-280)

- **Why:** the owner asked at about 17:12 SAST to get as close to 100 as possible. The afternoon's named gaps were the news rows that had one reader, the page's text limits outside the chain, and no comparison between runs.
- **Live check, 15:14:38Z:** no flag and no price had moved since the pull of 13:44Z on any of 587 players. Fantasy Football Pundit's page was byte for byte the afternoon's; LikelyXI's carried a new stamp (25 Dec 12:44Z) and the same figures.
- **News, 15:20Z to 16:20Z:** three checkers (Classic 70 items, Draft 91, the managers of fifteen clubs 39), each read again whole by a verifier that opened the pages: 198 of 200 confirmed; the two others are searches that found nothing (Isidor, Mbeumo), which no page can prove. The afternoon's 38 rows without a second reader: 33 confirmed, 5 partly. A last reader looked for what was missing and named no change of decision. A usage limit stopped part of this read and the first code review; both were run again to the end.
- **Start chances, by a rule written at 15:39:12Z before any estimate was read** (a figure typed by hand is replaced by the middle of the independent readers' estimates, or the mean of two): Haaland 87% (84, 87, 92; was 88), Konsa 40% (38, 40, 43; was 45), Mbeumo 48% (48, 48; was 62), Isidor 28% (22, 33; was 40). The mean for Isidor is 27.5. Mbeumo and Isidor had two readers, because the Draft checker gave no estimate. Isak came closest of the rest (readers' middle 78% against the model's 94%); the model's figure stands because the only item newer than the table has him starting.
- **The chain, 16:22Z to 16:27Z:** every stage 0. Classic GW17: no transfer, Haaland captain, Ødegaard vice, 59.36 expected; Wildcard 1 in GW19, 188.92 to GW19 (GW17 190.02, never 184.22). To GW38: GW19 1,436.17, GW17 1,435.56, never 1,430.67. Draft: no move, the same eleven, 44.74 expected; Anderson for Madueke is the line for Monday's run (+0.16 in GW18, +1.05 to GW20).
- **Against 051bbd6, file by file:** GW17 to GW19 the same but for GW17's expected points; every certainty line the same call and the same word.
- **The season solve (E-280):** run again on 051bbd6's inputs without a fixed seed, the solver's path fell 5.10 points (1,436.06 to 1,430.96); with PYTHONHASHSEED=0, two runs were equal in every value but the seconds taken (plan 1,436.30, solver 1,438.01, never 1,430.80).
- **The eleven against real results, outside the gate:** for GW6 to GW16, from the block and engine committed before each deadline, the engine's best eleven against each legal one-player swap, 2,966 pairs from 99 fifteens, a tie as half. Share in which the engine's choice really scored more: 44% where its edge was under 0.1 (39 pairs), 52% from 0.1 to 0.3 (121), 58% to 1 (533), 65% to 2 (829), 82% over 2 (1,444; 70% where both men played). A second reader rebuilt it and got the same table. Eleven gameweeks is few; captaincy, substitutions and transfers are not in it. Its scripts were scratch work and are not in the repository.
- **Code (d25e917):** three reviewers, before and after which bake went from 65 to 72 checks (71 on a clean copy: one needs the raw feeds), verify from 36 to 37, and block_compare's own test from 13 to 18. The commit's message says 72 of 72; the run on a clean copy of it gave 71 of 71.
- **Quick set on the block:** bake 72/72, components 832/832, smoke_wk 55/55, no_frozen 6/6, privacy 27/27, verify 37/37; the cross-check 14 of 14 groups, 14,259 comparisons; two builds the same bytes.
- The full local gate started at 16:30:58Z on this tree and was still running at the commit; its result is in the next record.
- **GitHub's gate on b1379a1: red on both runs** (16:40:48Z and 16:40:51Z) at certainty 3n, and the local gate met the same line. The check asked for a sign inside the simulation's own error; it was corrected, not the page (E-281): 181 of 181 with both mutations biting; an independent reader then found one gap in the new check, closed with a direct check and two mutations (184 of 184). The page was not published from b1379a1. No data, page or plan file changed between b1379a1 and the commit that carries this line.
- **GitHub on ec10b7b:** both gate runs green, and `qa`, the other app's check, green at 15:58:10Z with nothing of that app changed since it was red on 051bbd6.
- **Not run locally:** `qa/webkit.js`, `qa/ios.cjs` and `qa/browser.py`; GitHub's gate runs them.
- **Not proven:** Mbeumo's fitness (his manager speaks at 14:00Z on 26 December, after the deadline), which match Haaland will be rested for, every line-up, and any flag or price that moves overnight.
- **Second full local gate, on the tree of c27279c:** 16:50:14Z to 17:09:10Z, 42 of 42 steps ran, 39 green, no assertion failed; the three browser suites cannot start here. **GitHub's gate on a136657:** green on both runs (17:19:28Z and 17:20:08Z), the three browser suites among its steps. c27279c changes the certainty suite and two records alone.
- **Live check, 17:09:26Z:** no flag and no price moved since the block; Isidor's 75% is the only flag on the two fifteens.
- **Published** on 25 December at 17:20 UTC (19:20 SAST) from a136657: index.html and sw.js replaced, the thirteen other files kept; title and sharing kept. Read back: the 4,295,695-byte build whole inside the live page behind the 546-byte wrapper, sw.js equal by hash, opened at 390 by 844 with no page error and no sideways scroll.
- These last lines were checked by their writer against the outputs they quote, not by an independent reader.

## 29 Dec 2026, morning: the GW18 block from the Claude Duet task: the wildcard week chosen on points, GW18 pinned as sent, two faults in the fixed week, a clone without its history, seven fixtures restated and an independent read (E-282 to E-291)

- **Why:** on 29 December at 06:40 SAST the owner moved FPL back to Claude Duet: "do a fresh live as of right now update for GW18", "Explore using the wildcard before GW18 or before GW19. Do an in-depth analysis". In the task's thread he then set the aim ("Most points across the next 6 GWs. We need to win every league every pool every cup every gameweek every H2H", "Be as aggressive as possible"), lifted his GW19-only wildcard rule ("Ignore my overarching requirement that the wildcard can only be played in GW19") and, after the first report, added "Without hits I also need to score the maximum points for GW18 and 19". The Claude Code session that owned the work to 25 December was left stopped and was not messaged; by the Claude Duet main channel's record its last two turns, on 28 December, failed on the weekly usage limit, so no GW18 waiver claims were lodged from it.
- **GW17 is closed** in the game's feed (finished, data checked; the game's average 60, his 65). His cup match of GW17 was lost 65 to 81, which the page does not know (E-287, open).
- **Feeds:** read at 04:47Z, 05:53Z and 05:59Z: no flag, status, news line or price changed on any player between the first read and the last. The block's pull is 07:10:00Z; a run on the pull of 06:24Z gave the same plan.
- **Start chances (`pipeline/intel.js`):** the table of 25 December is replaced by one read from the same two predicted line-up pages (Fantasy Football Pundit, stamped 28 December; LikelyXI, 28 December 17:47Z), under one rule for the whole pool, because a wildcard can buy anyone (E-284): 262 rows, generated by `retests/gw18_wildcard/xi_table.py`, not typed. Eleven players are set by hand off the rule, each with its direction and its dated report in the file. One reader: the rows, the hand-set figures and the press behind them were not gone over by an independent verifier before the block was built.
- **The wildcard week over six gameweeks (GW18 to GW23)**, on `pipeline/solve.py` unchanged, pure points (no discount on later weeks, no transfer penalty, no value on a kept transfer), Haaland kept, each solve to a gap of 0.001: Wildcard 1 in GW18 366.95, in GW19 366.14, never 364.14 (with Haaland free to be sold: 368.31, 367.68 and 364.28). On the GW19 path with GW18 forced: Trafford and Gibbs-White for Kinsky and Rogers 366.05 (GW18 56.43); Bogle and Gibbs-White for De Cuyper and Ødegaard 365.95; Trafford for Kinsky alone 365.98; Gibbs-White for Rogers alone 365.79; no transfer 365.94 (GW18 55.50). Every one of these but "never" is within about 0.4 of the others, which is inside what the solves can tell apart.
- **GW18 and GW19 alone with no hit allowed in any week** (his words of 08:16 SAST), gap 0.0002: the two transfers and the wildcard in GW19 121.48 (56.43 and 65.05); the wildcard in GW18 121.60 with Haaland kept (56.81 and 64.79) and 121.54 with him free; no wildcard 120.60. The best a wildcard can field in GW18 alone is 57.79. On the block itself, where the GW19 wildcard is built for GW19 alone, the plan is 122.24 (56.42 and 65.82) against 121.07 for the solver's own wildcard in GW18. The page's certainty line between the two is a coin flip: 52% to the wildcard now over GW18 and GW19, 51% to GW38.
- **Sent to the owner at 08:02 SAST and confirmed at about 08:22 on the no-hit check:** Wildcard 1 on Friday before GW19, not tonight. Tonight: Trafford (£5.2m) and Gibbs-White (£7.9m) for Kinsky and Rogers, no hit, £0.1m left. Captain Haaland, vice Tavernier. Trafford; Hill, Silva, Muharemović, De Cuyper; Tavernier, Gibbs-White, Ødegaard; Haaland, Isak, Calvert-Lewin. Bench Janelt, Gomez, Konsa; Verbruggen. With the two paths level on points, the reason for Friday is the three days of line-ups, knocks and bookings the fifteen can then be built on: a judgement, not a measured figure. The first report left out that the two transfers leave one saved transfer after the wildcard where holding them leaves three (E-285); the second said so. The transfers are to be confirmed at a check at 18:15 SAST, before the deadline of 20:00.
- **Draft, sent in the same report:** sign Mainoo for Madueke and Murillo for Mukiele. Tzolakis; Silva, Hill, Elvedi, Branthwaite, Murillo; Mbeumo, Mainoo, Anthony, Ahoka; N.Jackson. Bench Isidor, Gomez, Gonzalo; Roefs. 43.32 expected points against 42.67 on the roster as it stood. The page's sheet lists a third signing, Anderson for Gomez: on top of the other two it is +0.15 in GW18 (43.47, a 4-5-1), −0.54 in GW19 and −0.33 in GW20 unless Gomez is won back at Thursday's waiver run, and the page's own line over GW18 to GW20 is a coin flip against it (48%). It was not sent as a move. The signings were chosen on expected points; the simulation with substitutions was not run on them (E-274's open item).
- **Code:** the chain can pin the week decided for him (`FIXED_IN`, `FIXED_OUT`, `FIXED_WHY`, after the second polish, before the free hit). The first run with GW18 pinned stopped the chain (E-282); the second printed an eleven that benched both buys (E-283); both are fixed in `pipeline/fixed_week.cjs` with checks in `qa/plan_legality.cjs`. `pipeline/plan.cjs` carries a comment only: Wildcard 1 in GW19 is the decision of the day, no longer his rule.
- **The chain, 07:09:44Z to 07:15:53Z, on the clone with its full history (E-289):** every stage 0, LIMITS first, FIXED_WEEK after POLISH, the log ends CHAINDONE. The calibration record took in GW17 (15 deadlines, GW3 to GW17, 12 issued and 3 rebuilt; GW17's origin is b1379a1) and every refit constant stayed inside 1.5 of its own standard errors of the anchor of 11 December. Plan hash 24e00f1caa587297. Classic GW18 as sent, 56.42 expected; Wildcard 1 in GW19, 122.24 to GW19 (the solver's own wildcard in GW18 121.07, never 120.01). To GW38: GW19 1,364.6, GW18 1,365.2, never 1,364.6: level. Draft: the three sheet lines above; GW18 against Unique Stars 60%. The second view was not read (its host is refused from Claude Duet); the page keeps the GW17 copy, marked stale. Five earlier runs that morning are not the block: 05:21Z (before the wildcard comparison), one stopped at FIXED_WEEK (E-282), one clean with the wrong eleven (E-283), one stopped by hand after a minute to correct a time in the note, and one clean from 06:23:59Z to 06:32:07Z on the clone without its history, whose calibration record stopped at GW16 (E-289). That last run and the block differ in the certainty figures by under a point each and in nothing the owner was sent.
- **Against a136657, file by file (`block_compare.cjs`):** GW17 gone; GW18 and GW19 differ in their moves, elevens and points, as a new gameweek's block must; thirteen certainty lines are new or changed.
- **Quick set on the block:** bake 72 of 72; plan_legality 80 of 80 on the plan and 80 of 80 on the reference; components 816 of 816 after E-286 (803 of 812 and one stop before it); calibration 123 of 123 after E-288 (116 of 121 before it); certainty 170 of 170 once the record held GW17; the cross-check 14 of 14 groups, 14,534 comparisons; two builds the same bytes (cache name fpl-mc-v110-cd7436201ece). On the run of 06:24Z: verify 37 of 37; no_frozen 6 of 6; privacy 27 of 27; mc_full 407 of 407 at 3,000 iterations. smoke_wk 54 of 61: all seven red lines need the test browser, which cannot be installed in Claude Duet (five could not start it; the two others, the captain on the transfer path and the Draft claims on screen, read the page's text and had none).
- **Not done:** the OPEN lists of E-254, E-255, E-256, E-260 to E-274 and E-281, which the hand-over of 25 December asked to be read before the GW18 block; GW16's and GW17's post-mortems as documents (the lessons of GW1 to GW17 were taken from a report kept in the project's shared folder, not in this repository); the cup line (E-287); the month table that December's ledger rows wait on (E-288); the simulation with substitutions for the Draft signings and for the bench orders; a hand-set Draft signing list, so the page's sheet still lists Anderson for Gomez, which the owner was told not to make.
- **Not proven:** any line-up. Fourteen clubs' managers speak after this block; Haaland's start is typed 85% (City played on Saturday and play again tonight). The page calls GW18 "your own team, fixed by your rule": it is the team decided for him that morning under his standing instruction, and the line beside it says so.
- **The full local gate on the block, 07:22Z to 07:50Z (28 minutes):** 42 of 42 steps ran; 34 green; the seven browser suites could not start (no test browser in Claude Duet); one real red, `qa/mc_projections.cjs` 14 of 15, a liveness rule that the short Classic window cannot meet (E-290), restated and run again at 15 of 15. Two lines of `smoke_wk` that read the rendered page (the captain on the transfer path, the Draft shortfalls on screen) are for GitHub's check to confirm. mc_all: 1,000,000 iterations, 136 invariants, none failed. The gate of 07:02Z on the run of 06:24Z had stopped at calibration (E-288) and the calibration record (E-289) and was ended by hand.
- **An independent read of the code and test changes** (one reader, no suite run): no blocker; seven of its twelve points taken before the push, five recorded as open (E-291). The suites the edits touched were run again on the block: plan_legality 80 of 80, components 816 of 816, calibration 123 of 123, mc_projections 15 of 15. The whole gate was started again on the committed tree beside GitHub's.
- **The page head (E-292), 07:57Z to 08:01Z:** read against the host's page rules before the publish, the built page had no search description. `build.cjs` now writes one after the title (418 characters, no name, id or figure). Two builds the same bytes (index.html 4,465,276 bytes, cache name fpl-mc-v110-a934bc9f72d1); `app/` unchanged; verify 38 of 38 with the new I18b and its five planted faults, privacy 27 of 27, no_frozen 6 of 6, bake 72 of 72. The second full local gate, started on 35a487f's tree, was stopped after about six minutes for this change and is run again on the new build; GitHub's gate on 35a487f was still running at this commit and nothing has been published from it.
- **GitHub's gate on 35a487f: red on both runs** (the first read at 08:04Z) at `qa/smoke.cjs`, 100 of 101, the tournament panel (E-293): GW17 opened the promotion gate for player xG (8 of 16 transitions led, the last two in a row) and the panel's sentence and the check still said nothing had passed. The six browser steps after smoke, `mc_full` and `mc_all` were skipped on that commit. The runs on cf338a1 carry the same fault. Fixed in `src/ui.jsx` (`tourGateText`) and `qa/smoke.cjs`, and proved without a browser in `qa/components.cjs` TG0 to TG8: components 825 of 825, verify 38 of 38, privacy 27 of 27, no_frozen 6 of 6, visual 57 of 57, parity 51 of 51; two builds the same bytes (index.html 4,466,764 bytes, cache name fpl-mc-v110-4a1616cd7cd1). No plan figure moves: the tournament's flag is read by the page and one notes line only. The local gate started on cf338a1 at 08:01Z was stopped at about 08:12Z for this change.
- **Live read, 08:02Z to 08:04Z:** of 691 players one news line changed since the 07:10Z pull (a goalkeeper in neither squad); no flag and no price moved on either fifteen or on the two buys. In the Draft game Mainoo and Murillo were still free agents and Madueke and Mukiele still his.
- **f717ccd (E-293's fix), 08:22Z to 08:39Z:** GitHub's gate reached the browser suites: smoke, smoke_wk, realistic and buttons green, so the two smoke_wk lines the morning's local gate could not read (the captain on the transfer path, the Draft claims against the Draft game) hold on a rendered page. The full local gate on the same tree ran 41 of its 42 steps before it was stopped: one real red, `qa/mc_full.cjs` 407 of 408, the new function printing "undefined" on made-up input (E-294). Fixed and proved: components 826 of 826 with TG4b, mc_full 408 of 408, two builds the same bytes.
- **Full local gate on d6e5bea, 08:44:52Z to 09:06:14Z:** 42 of 42 steps ran, 35 green, no real red; the seven browser suites cannot start in Claude Duet (two smoke_wk lines read the rendered page and are held by GitHub's run). mc_full 408 of 408 over 3,000 iterations and 114,013 assertions; mc_all 1,000,000 iterations, 136 invariants, none failed.
- **GitHub's gate on d6e5bea: green on both runs** (09:21:34Z and 09:22:22Z): smoke, smoke_wk, realistic, buttons, webkit, ios and browser.py, then mc_full and mc_all. On f717ccd the same seven browser suites were green and the only red was E-294's. The `qa` check on the repository's other app was still running at this record.
- **Live read, 09:21Z:** as at 08:02Z, one news line changed on 691 players (a goalkeeper in neither squad); no flag and no price moved on either fifteen or the two buys; Mainoo and Murillo still free agents in the Draft game, Madueke and Mukiele still his.
- **The live page before the publish** was read whole and compared: b1379a1's build of 25 December, byte for byte, inside the host's wrapper (531 bytes before it, 15 after), and nothing else.
- **Published** on 29 December at 09:23:02 UTC (11:23 SAST) from d6e5bea: index.html and sw.js replaced, the thirteen other files kept by their hashes; title and public sharing kept (the publish call's own answer). Read back: the 4,467,165-byte build whole inside the live page behind the 546-byte wrapper, sw.js equal by hash, plan hash 24e00f1caa587297, the data stamp 2026-12-29T07:10:04Z, one search description in the head, the tournament panel's new Promotable line present. Not opened in a browser from here; GitHub's suites rendered the same build.
- **The owner was told** at 11:16 SAST (about 15 minutes left, on his asking) and at 11:24 SAST (the page, the unchanged moves, the Anderson for Gomez line and why it is not dictated, the wording still open). The estimate given that morning for the page was 10:30 SAST; it went up 53 minutes later, on E-292 to E-294.
- **A correction (E-295):** E-294's cause line is wrong as written; the hand-over's quick set held the fuzz suite and a shorter set was run before f717ccd.
- **Kept outside the repository for the evening check**, in the task's project folder: the solver's Python environment, the app's node_modules, the six-week solve work folder and the 07:10Z pull, in case the cloud computer is rebuilt before 18:15 SAST.
- **Not done, unchanged from the morning:** the OPEN lists of E-254, E-255, E-256, E-260 to E-274 and E-281; the GW16 and GW17 post-mortems as documents; the Draft signings on the simulation with substitutions; an independent read of the start-chance table; the second view (refused from Claude Duet, so the page carries last week's). Open on the page: "your rule" beside tonight's team and the GW19 wildcard (E-291), the cup sentence (E-287), the month table (E-288).
- These last lines were checked by their writer against the outputs they quote, not by an independent reader.
- **30 December 2026, E-303.** Pull request 32 was squash-merged into `main` as 71234fa. GitHub fpl-gate run 52688056124 then failed `qa/certainty.cjs` 164/170: the six record checks that re-read historical origins from git ancestry. Locally on that `main` the same 164/170. The origin commits still exist on other branches, so `git show` worked; `git log --before=<deadline>` from HEAD did not, because those commits are not ancestors of the squash. The clone was not shallow. Fix: committed snapshots in `data/origins/` and `pipeline/origin_store.cjs`. After the fix, locally: certainty 170/170, forecast 23/23, privacy 25/25. The page was not republished. Thursday's GW19 refresh was not done.
- **30 December 2026, live snapshot and E-304.** The committed snapshot is the 29 December 07:10Z pull, 1.01 days old at 07:28Z. Live checks on that feed: verify 38/38, in-play GW18, live is_next GW19, ownership drift 1.40pp (gate 1.50). A full chain refresh now would set `next_event` to 19 while GW18 is unfinished, and `pipeline/forecast.cjs` refuses a block whose last finished gameweek is not the one before next. The GW19 refresh stays Thursday, after GW18 finishes. Separately, `qa/solver_smoke.sh` on run 52686270598 failed §7.2 because the watcher judged only its first parsed copy; the watcher now keeps sampling, and a solve that writes only the finished file still goes red 6/7.
- **31 December 2026, E-305 and E-306.** The 29 December snapshot had drifted: ownership 3.20pp (Tavernier) and Hill `d` 75%. `node data/refresh_players.cjs` updated ownership, status, news and chance only; `fetched_at` stayed 2026-12-29T07:10:01Z; prices, entry and the plan were unchanged. After the rebuild, `qa/verify.sh` 38/38. Official GW18 scores: entry and live reconstruction 56, history and picks 57, all ten fixtures started and none finished. The entry check now reconciles those pairs and names the one-point lag. A full refresh was not run.
- **31 December 2026, E-309 and E-310.** Code only, ahead of the GW19 block: `qa/plan_legality.cjs`, `qa/components.cjs` and `qa/certainty.cjs` now read a one-week plan, and the wildcard-timing line no longer offers a later week in the last one. The data and the plan are still those of 29 December. Figures are in the two ledger entries.

## 31 Dec 2026, evening: the GW19 block solved again on the evening team news, the Draft's sign-now decided (nobody), and a parallel write fixed (E-316)

- **Why:** the owner asked for the GW19 data to be read in the evening and the checks run, with the page updated after the merge of pull request 48. The Classic wildcard is played between 14:00 and 20:30 SAST on Friday 1 January; the GW19 deadline is 18:30Z (20:30 SAST).
- **Team news:** 169 chances set by hand from two independent readers, each row checked by a second reader (the checkers' figures are in `retests/gw19_refresh/`). Murillo is set at 1% for GW19 on five yellow cards (a one-match ban is expected; the feed does not show it yet) and stays at 90% for GW20. Start chances for the coming gameweek are the mean of the two predicted line-up pages, with the rule for later weeks (E-314).
- **Classic, wildcard 1, GW19 to GW23, pinned (`classic.pin`):** the fifteen without Haaland, Haaland sold for January and bought back in GW24. Cost 98.7, bank 0.1. The GW19 eleven expects 64.69 points, January 299.51 on the app's own count. The solver with Murillo out: 560.88 over GW19 to GW27 without Haaland, 556.11 with him kept. Over 12,000 draws against 81 rivals, the fifteen without Haaland scores 306.1 in January on average against 300.2 with him, and wins the month in the six leagues on average 39.7% of the time against 30.2%.
- **Draft, GW19:** the four claims sent at 10:21 SAST landed in the run of Thu 31 Dec at 20:30 SAST. Nobody is signed. Justin for Murillo adds 1.06 expected points in GW19 and costs 1.67 in GW20 (40,000 draws on the final table); over the two gameweeks that is about 0.6 lost, and Murillo is back at 90% for GW20. Read again on Fri 1 Jan at 14:00 SAST. The GW19 eleven, 4-5-1 with Murillo out: Roefs; Silva, Mukiele, Elvedi, Branthwaite; Mac Allister, Hinshelwood, Gomez, Mainoo, Mbeumo; N.Jackson. Bench Isidor, Igor Jesus, Murillo; Tzolakis in goal.
- **The chain:** the first run of the evening (20:10Z) stopped at PLAN on a parallel write to the horizon file; the cause and fix are E-316. The run from the same start after the fix ended with EXIT 0 at 20:17Z, every stage 0. The plan's hash is afa4be03a5ec7d73, the same as the export hash of the data. Two builds gave the same bytes.
- **Quick set (`fix` harness, 13 suites), on the final tree:** no_frozen 6/6, refresh_players 12/12, plan_legality 73/73, mc_full 424/424 (3,000 iterations, 114,013 assertions), bake 76/76, verify 38/38, privacy 27/27, unit_engine 286/286, smoke_wk 55/55 (the Draft claims among them), money_fallback 18/18, calibration 123/123, certainty 176/176, components 881/881 (E-217 included).
- **Rest set, same tree:** export_hash 36/36, pull_guard 29/29, forecast 23/23, matchups 57/57, solio 72/72 (17 skipped by the suite), visual 57/57, waiver_log 13/13 (210 claims over 18 gameweeks), smoke 102/102, realistic 8/8, buttons 10/10, parity 51/51, prices 12/12, mc_all 1,000,000 iterations and 136 invariants with none failed. `ios` 0/1: its WebKit browser is not installed in this container, so the WebKit suite did not run here. It is not counted as passed.
- **Not done here:** the WebKit suite (above); GitHub's gate on the pushed commit, which is read after the push; the live page, which is published only after that gate is green and read back against the built page; the merge, which the owner asked for. Open: `classic.mgr` in `data/mc_data.json` holds a name that the owner may want removed from the public repository (not changed here).

- **31 December 2026, evening, continued.** The GitHub gate on 09b5d04 failed at `qa/solver_smoke.sh` (E-317). The local full gate ran 48 steps: 44 green, `solver_smoke.sh` red (the same check), and three browser suites that cannot run in this container: `webkit.js`, `ios.cjs` (WebKit is not installed here; the browser is preinstalled only where the gate runs) and `browser.py` (Playwright for Python is not importable here). Those three are named as not run locally. The `solver_smoke.sh` fix is 7 of 7 on three repeats. The commit that carries it starts the gate again.

- **31 December 2026, evening, gate.** f865a7c's gate failed at `browser.py` on both runs (E-318); 09b5d04 had one run pass and one fail there. `.github/workflows/gate.yml` now lets that step install the same Playwright pin once if its interpreter cannot import it (E-318). The gate on the commit that carries it is what is read for the merge.
