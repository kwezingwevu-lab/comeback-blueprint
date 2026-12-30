# FPL MISSION CONTROL — MASTER PROMPT FOR CLAUDE CODE
### The single document that rebuilds, runs, tests and evolves the app. Supersedes the rebuild and iteration prompts; both are folded in and deepened. Version 1.0 · written 10 Sep 2026 after 86 shipped versions.

> **Repo addendum (added 11 Sep 2026 with the v87 in-repo rebuild; everything below this box is the manager's master prompt, verbatim).**
> - This project lives in `fpl/` inside the `comeback-blueprint` repository (the only repository connected to Claude Code on the web). The root `CLAUDE.md`, `LEDGER.md`, `CHANGELOG.md` and `LEARNINGS.md` belong to the fitness app and are not this project's memory; this file, `ERRORS.md` and `retests/` are. Run every command below from `fpl/`. Tags are `fpl-vNN` (the repository is shared).
> - Layout additions on top of Part K1: `src/engine.js` (pure functions, no React) and `src/ui.jsx` (components) are the authored sources; `build.cjs` assembles them with the two bracketed data blocks into the single file `app/FPL_Mission_Control.jsx` (committed, artifact-ready) and `dist/index.html` (standalone, runnable in any browser; `window.storage` falls back to `localStorage`). `data/fetch_live.cjs` pulls the public API into `data/live.json`; `data/weekly.js` is the WEEKLY STRATEGY ENGINE block. `CONTRACT.md` fixes the data shapes and markers. Commands: `npm install` · `npm run fetch` · `npm run build` · `npm run qa` (tdz → esbuild → verify → smoke → smoke_wk → realistic → buttons → mc_full 3000 → mc_all).
> - Verified against the sources on 11 Sep 2026 (each of these corrects or narrows a line in the prompt below): (1) Draft scoring is not identical to classic — the draft API `settings.scoring` gives a goalkeeper goal 10 (classic 6) and applies bonus; everything else matches B1. (2) Draft waivers process 24 h before the classic deadline (`events[].waivers_time`): GW4 waivers Fri 11 Sep 12:30 UTC / 14:30 SAST. (3) Draft element ids differ from classic ids for 59 of 655 players — key across the two systems by `code`, never by id or name. (4) Free transfers bank to 5 (`max_extra_free_transfers` 4); GW4 available = 3 (none used GW2–GW3). (5) The refresh path's `claude-sonnet-4-6` + `web_search_20250305` pairing is still served; the current-generation pairing is `claude-sonnet-5`/`claude-opus-5` + `web_search_20260209`. The model and tool type are a single paired setting in the app. (6) `entry/{id}/` `summary_overall_rank` and `history.current[].overall_rank` differ by a few hundred places at the same moment; RETEST files quote the history value and say so.
> - **Draft league endpoints, verified 11–12 Sep 2026 (v88).** These are PUBLIC and need no login, so the draft half no longer runs blind: `league/{id}/details` (league, `league_entries`, `matches`, `standings`), `league/{id}/element-status` (ownership), `entry/{entryId}/public` (resolves a league from an entry through `league_set`), `entry/{entryId}/event/{gw}` (picks), `game`, `bootstrap-static`. `watchlist/{id}` and `draft/entry/{id}/transactions` are 403 without a session and are never called. Two id spaces run through these: `league_entries[].id` is the **league-entry** id that `standings` and `matches` speak, `league_entries[].entry_id` is the **entry** id that `entry/…` speaks — and `element_status[].owner` is the **entry** id, not the league-entry id (ERRORS.md E-063; in one recorded league seven of nine owners are values that appear nowhere in `league_entries[].id`). `data/draft_league.cjs` translates it once at the boundary. Kwezi's own draft league id is still unknown and is never invented: `state/kwezi.json` `draft.league_id` stays null and the app says the pool is unknown until he supplies it.
> - Item (3) above is dated, not fixed: the game added a player on the evening of 11 Sep 2026 and the two tables became 656 long. The shift was 59 of 655 when it was written and 59 of 656 the next morning. Counts taken from a live source are reconciled against that source, never frozen into a test (E-064).
> - Sandbox facts: `fantasy.premierleague.com` and `draft.premierleague.com` are reachable through the session proxy; Playwright's Chromium is preinstalled under `/opt/pw-browsers` (never run `playwright install`). **WebKit correction (11 Sep 2026, v88):** the earlier line here said WebKit is not installed. That is wrong and was corrected the day it was found. `npx playwright install-deps webkit` has been run and `require("playwright").webkit.launch()` returns **26.6**, so the Safari engine is available and `qa/webkit.js` is a gate step. Do **not** run `npx playwright install webkit` — its download validation fails here; launch `playwright.webkit` directly. **16 Oct 2026 (ERRORS.md E-170):** a later container holds only Chromium 1194 under `/opt/pw-browsers` and has no Python Playwright, so `qa/webkit.js`, `qa/ios.cjs` and `qa/browser.py` cannot run in it; they run on the CI runner, which installs both, and a session says so rather than reporting them. **20 Nov 2026 (ERRORS.md E-201):** `qa/browser.py` runs here again: `python3 -m pip install playwright==<the Node playwright package's version>` drives the preinstalled Chromium with `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`. `qa/webkit.js` and `qa/ios.cjs` still need the CI runner.

---

# PART A — READ-FIRST

## A1. Who, what, why
| | |
|---|---|
| Manager | **Kwezi Ngwevu**, Noordhang, Randburg, South Africa · SAST = UTC+2 |
| Classic | entry **3546875**, "Kwezi's Team" · ~10.66m managers |
| Draft | "**Yoh-Nited**", Champions League Draft Pool B · 7 teams · H2H · no captain · admin: the league's own admin entry (no name, §1.5) |
| Objective | **Win the overall competition, every mini-league, and the draft pool.** Not top 10k. First. |
| Winnable leagues (≤40) | Forecast to Glory 7 (rank 5) · Nineteen45 11 (4) · Marvelous Matchups 17 (15) · Champions League Mini 23 (22) · Gentlemen's Sport Bar 24 (20) · Champions League!! 2026/27 28 (25) |
| Record to v86 | GW1 58 (field 50) · GW2 70 (81, captain error −8) · GW3 50 (51, transfers not made) · 21 bench points wasted · rank 5,081,397 · −4 vs field cumulative |
| Working style | SA English · direct answer first · no AI disclaimers · no hyperlinks in deliverables · probabilistic, never certain · everything QA'd before shown · harsh self-score /100 with limitations stated |

The manager finds it hard to know what to do each week. **The first screen tells him, in under 100 words, sourced.** Everything else serves that screen.

> **19 Dec 2026 (ERRORS.md E-259), the manager's asks.** "Make sure that winning every weekly fpl cup and H2H game as well to maximise
> points scoring", then "Include this as a permanent part of the app and GW by GW objectives". Every cup and head-to-head match in both
> games is an objective of its week, beside the objective above; the objective line above is the manager's text and stays as written.
> How the app holds it is N7.

## A2. The five laws (violating any one is a ledger entry)
1. **Never hallucinate.** Every number carries a tier: T0 official FPL/PL/club · T1 Opta · T2 FFScout / FFHub / LiveFPL · T3 Understat / FBref · T4 named expert · T5 community. Unsourced → shown as "unverified" or not shown.
2. **Never the same error twice.** `ERRORS.md` is read at session start and appended at every fix (Part H).
3. **Never ship on a red suite; never loosen a test to pass.** Fix the app or prove the test wrong against the source.
4. **Never recommend what the rules forbid.** The six rules (C1) and the constraints (B3) are hard gates in code, not advice.
5. **Never claim 100.** Score harshly, list what would reach 100, do it, re-score, state what remains.

## A3. Session opener (paste as the first message, every session)
> Read `CLAUDE.md`, `ERRORS.md` and the latest `retests/RETEST_v*.md`. Then run the live check (Part D2) and report: hours to deadline, flags on both fifteens, price moves on owned players, any rival-league rank change. Only then ask what I want to change. Score every deliverable /100 by the rubric in Part I before you show it.

---

# PART B — THE GAME, EXACTLY

## B1. Scoring (verify against the official rules page at each season start; these are the 2025/26+ rules the models are built on)
| Event | GKP | DEF | MID | FWD |
|---|---|---|---|---|
| Played 1–59 min / 60+ | 1 / 2 | 1 / 2 | 1 / 2 | 1 / 2 |
| Goal | 6 | 6 | 5 | 4 |
| Assist | 3 | 3 | 3 | 3 |
| Clean sheet (60+ min) | 4 | 4 | 1 | 0 |
| Goals conceded, per 2 | −1 | −1 | 0 | 0 |
| Saves, per 3 | 1 | — | — | — |
| Penalty save / miss | 5 / −2 | −2 | −2 | −2 |
| Yellow / red / own goal | −1 / −3 / −2 | same | same | same |
| Bonus (BPS top 3) | 3 / 2 / 1 | | | |
| **Defensive contribution** | — | 10 CBIT → 2 | 12 CBIRT → 2 | 12 CBIRT → 2 |

Consequences the models must respect: FWD never earns a clean sheet; GKP never earns DefCon; DEF value is CS + DefCon + BPS, so a DEF's fixture matters more than a MID's; captain doubles everything including negatives.

## B2. Calendar & mechanics
- Deadline = 90 min before the first kick-off. Read `events[].deadline_time` every session; never hard-code — and do not write the current one here either. A gameweek number in this file is stale within the week, and a stale master prompt misleads the next session more than no number would (E-084).
- Free transfers: 1 per GW, bank to 5. Hit = −4 per extra. FT count comes from `entry/{id}/` and `entry/{id}/history/`.
- Chips: Wildcard, Free Hit, Bench Boost, Triple Captain — **two sets**; set 1 can be used up to the GW19 deadline. Which chips are still in hand comes from `history.chips`, never from this file: the v87/v88 plan of record recommended Wildcard 1 in GW4 and it was **not played**, so a sentence here saying it was in play would have been wrong for two gameweeks.
- Price changes overnight (~01:30–02:30 UTC) from net transfers; sell price = purchase + half the rise, rounded down.
- Squad: 15 = 2 GKP / 5 DEF / 5 MID / 3 FWD · ≤£100.0m · ≤3 per club · XI formations 3-4-3 … 5-4-1 with 1 GKP, ≥3 DEF, ≥2 MID, ≥1 FWD.
- Autosubs: bench order matters; a benched player replaces a 0-minute starter if the formation stays legal.
- Draft: same 15-shape and formations, no budget, no chips; waivers are claimed in priority order and process before the deadline (confirm the league's waiver time in the draft app); unclaimed players are free agents afterwards; H2H points = classic scoring, win/draw/loss table.
- Blanks/doubles: FA Cup rounds and rescheduling, mainly Feb–Apr 2027. Read from `fixtures/?event=N` (count fixtures per team per event). Never assume a DGW.

## B3. Hard constraints (encoded, tested by mc_all)
`legal15(squad)` = 2/5/5/3 ∧ cost ≤ 1000 (tenths) ∧ ≤3/club. `legalXI` = 11 ∧ 1 GKP ∧ ≥3 DEF ∧ ≥2 MID ∧ ≥1 FWD. Captain ∈ XI. Vice ∈ XI, ≠ captain. Transfers ≤ FT + hits; bank ≥ 0 from **raw** prices (never display-rounded). Wildcard picks: ≥3 starts of last 3 and P(start) ≥ 0.75 and status "a".

---

# PART C — DECISION PROTOCOLS (algorithms, not advice)

## C1. The six rules, as code paths
1. **Sell** only if `starts_last3 == 0` OR the buy's `xp5 − sell.xp5 > 4` (a hit pays only when the five-week gain clears the −4 with margin). Never sell a player who started his club's last match after a spell out (Konsa rule).
2. **Captain** = argmax over XI attackers of `EV_cap = 2 × xp1 × P(start)` under the xG strength model; tie → higher season pts/start; **flagged (any %) → excluded**; report rival captaincy share alongside.
3. **XI** = `bestXI()`: maximise Σ xp1 × P(start) over legal formations; a player with `P(start) < 0.5` never starts ahead of one ≥ 0.75 regardless of xp.
4. **Bench order** = descending `P(starter_i fails) × E[sub points | plays]`, GKP last of the outfield subs is irrelevant (GKP sub is separate).
5. **Chips**: BB in the largest confirmed DGW; TC on the highest-EV double; FH on the deepest blank; WC when `Σ over 5 GWs of (best15 − current15) ≥ 20` and no bigger window inside the chip's expiry. Never on a single-GW impulse.
6. **Mini-leagues**: for each buy candidate compute `rivalOwn(league)`; if ≥ 0.60 flag CONVERGENCE; the wildcard solver excludes ≥0.60 unless locked. Differential = `< 0.25 rival-owned ∧ starts`.

## C2. Weekly transfer protocol (Fri, after Thu pressers)
```
inputs: squad, FT, bank, flags, xp5 table, rivalOwn, club counts
1. sells := players with starts_last3==0 or status!='a'          (forced)
2. for k in 1..min(FT+1, 3): enumerate k-swaps from pool where legal15 holds,
   value = Σ(xp5_in − xp5_out) − 4·max(0, k−FT); reject if any in ≥0.60 rivalOwn
   or ≥2 incoming from one club or bank<0 on raw prices
3. rank by value; margin := best − best_genuinely_different (not the same pair swapped)
4. confidence := HIGH if margin ≥ 2.0, MED if ≥ 0.8, else LOW → "hold"
5. output moves in execution order (sells first), captain & vice last
```

## C3. Wildcard solver
Greedy seed by `xp5/price` per position → local search (1-swap, 2-swap) maximising Σ xp5 of best XI + 0.15 × bench xp5, under B3 + locks + rival exclusion + correlation (≤2 per club incoming). **Run under both fixture models (xG and goals).** Ship the minimal change that is equal-or-better under both; report the disagreement as noise (v74 lesson: 11/15 swapped on a model change, +13.6 on one, −3.0 on the other).

## C4. Wildcard timing (now vs later)
`deficit_t` = weekly xp gap of current squad vs best15 (declines as you fix with FTs at 1/week). `NowAdvantage(T) = Σ_{t≤T} deficit_t − LaterValue(T)`. Ship the sensitivity grid (deficit × later-window value). Current result: +21 by GW19, +45 by GW38; GW17 needs a ~45-pt double to break even; none scheduled.

## C5. Draft protocol
- **Watchlist rule:** on the list only if started the last three. Audit every week; the manager's 44-name list had 12 starters.
- **Waivers:** rank claims by `EV_in − EV_out` where EV = xp5 × P(start), forced replacements first (unavailable players), then largest gains; submit all in order.
- **H2H XI:** same bestXI; if the opponent's projected total is known, prefer variance-up picks when trailing (higher ceiling), variance-down when leading.
- **Forward scarcity:** no free-agent forward has three starts; Isidor SUN (13 pts) is the best available; Thomas-Asante COV is the backup.

## C6. Weekly rhythm (SAST)
| Day | Do | Don't |
|---|---|---|
| Sun/Mon | log GW points, bench waste, rank; walk-forward score; decision ledger outcomes | transfers |
| Tue/Wed | price-watch; draft waivers submitted; provisional plan | commit captain |
| **Thu** | **press conferences → flag check on both fifteens** (caught Gakpo 75% before a wildcard) | — |
| Fri | execute transfers in order; captain & vice last; final flag check | new ideas |
| Sat/Sun | watch; transfer panels hidden in LIVE | panic moves |

---

# PART D — DATA & API (field-level)

## D1. Endpoints and the fields used
```
bootstrap-static/         events[id,name,deadline_time,is_current,is_next,finished,average_entry_score]
                          teams[id,short_name,name]  total_players
                          elements[id,web_name,team,element_type(1..4),now_cost,cost_change_event,
                            selected_by_percent,status('a','d','i','s','u','n'),news,
                            chance_of_playing_next_round(null|0..100),total_points,minutes,starts,
                            expected_goals,expected_assists,expected_goals_conceded,
                            defensive_contribution,bps,ict_index,form,ep_this(BANNED),ep_next(BANNED)]
fixtures/?event=N         id,event,team_h,team_a,team_h_difficulty,team_a_difficulty,finished,started,
                          kickoff_time,stats[]   (no team xG — sum player xG from element-summary)
element-summary/{id}/     history[round,minutes,starts,total_points,expected_goals,expected_assists,
                          expected_goals_conceded,defensive_contribution,bps,ict_index,was_home,opponent_team]
event/{gw}/live/          elements[id,stats{...}]  (bootstrap caches; use this for live points)
entry/{id}/               summary_overall_rank, summary_overall_points, last_deadline_bank,
                          last_deadline_value, last_deadline_total_transfers, leagues{classic[]}
entry/{id}/history/       current[event,points,rank,bank,value,event_transfers,event_transfers_cost,points_on_bench]
                          chips[name,event]
entry/{id}/event/{gw}/picks/   picks[element,position,multiplier,is_captain,is_vice_captain],
                          entry_history{...}, active_chip
leagues-classic/{id}/standings/   standings.results[entry,player_name,entry_name,total,rank]
```
`ep_this`/`ep_next` are banned as inputs (opaque, not reproducible). `team_h_difficulty` is FDR — kept for the goals-vs-FDR comparison panel only.

## D2. Live check (every session, before code)
```bash
curl -s https://fantasy.premierleague.com/api/bootstrap-static/ -o B.json
# hours to deadline from events[is_next].deadline_time
# flags: status!='a' or chance_of_playing_next_round<100 on: wildcard15, draft15
# price moves: cost_change_event on owned players
# rank: entry/3546875/ summary_overall_rank vs last RETEST
```
Any flag → the recommendation touching that player is re-evaluated before anything else.

## D3. Squad-change detection (top open defect)
Key on **element id**, never name/club. Name matching missed Konsa (AVL→ARS) and N.Jackson (CHE→AVL) — two misses in three gameweeks. On mismatch between `D.squad[].id` and `picks[].element`: BLOCK every recommendation until the user confirms the imported squad.

## D4. Runtime refresh path (the only network the app does)
1. Direct `fetch` of bootstrap (CORS-blocked in the browser; always falls through).
2. `POST https://api.anthropic.com/v1/messages`, model `claude-sonnet-4-6`, `tools:[{type:"web_search_20250305",name:"web_search"}]`, **`max_tokens: 4000`** (1000 truncated every reply for weeks: the search results consume the budget before the answer).
3. Detect `stop_reason==="max_tokens"` and say so. Read only `content[].type==="text"`. Never assume block order (`server_tool_use` and `web_search_tool_result` come first).
4. `parseJson`: strip fences → outermost `{…}` → try closing a cut-off array → throw with the real message.
5. UI shows the real error (first 140 chars). Retry with backoff on 429/5xx/timeout/network only. On failure state is unchanged and says so.
Invariant: **no account-touching calls** (`/my-team/`, `/transfers/`, login).

> **16 Oct 2026 (ERRORS.md E-171).** In the claude.ai viewer the refresh no longer runs steps 1–5: the page reaches the refresh routine through the viewer's own **Claude Code Remote** connector (artifact `mcp` capability; tools `get_trigger` and `fire_trigger`, trigger named in `REFRESH_ROUTINE` in `src/ui.jsx`). The routine fires into the Claude Code session that holds the repository, which pulls the feeds, re-solves when the input hash moves and republishes the page. Opening the app starts one when the data is over two hours old and nothing started in the last hour; ↻ starts one at any time. Steps 1–5 remain only where the viewer offers no connector. The invariant above still holds: the page calls nothing on the FPL account.
>
> **20 Oct 2026 (ERRORS.md E-178), the manager's standing rule.** Refresh or update only 48 hours before each gameweek deadline. The routine is a one-shot at deadline − 48 h that re-arms itself for the next gameweek; opening the app starts nothing (`autoOnOpen` false); ↻ is a manual override only. This supersedes the two-hour schedule and the open-time start above.
>
> **22 Oct 2026 (ERRORS.md E-182).** Every refresh runs `node pipeline/state.cjs` after the bake: it writes `state/kwezi.json` from the entry's own picks for the gameweek in play (ids, purchase prices from the transfers feed, bank, free transfers, `confirmed_gw`) and prints the players in and out, which the reply lists for the manager. The D3 guard then blocks only a squad the feed has not seen.
>
> **23 Oct 2026 (ERRORS.md E-184).** A new flag on a player the plan recommends (a buy, the captain or the vice) found at the live check sends the plan back for one fresh pull and re-solve before the deadline: the one exception to the 48-hour rule, named in the reply.
>
> **20 Oct 2026 (ERRORS.md E-176).** The routine only works while its session is free to act. A bound session never ends a turn with notifications queued, never parks in plan mode, and collapses a backlog of firings into one refresh. A refresh lands whole (bake, solve, plan, build, commit) or the tree goes back to HEAD.
>
> **20 Nov 2026 (ERRORS.md E-188, E-198, E-199).** The manager's rule since 31 Oct 2026 is one fresh run per gameweek, 24 hours or less before the deadline; it replaces the 48 hours above. In this league the Draft waiver run starts at that same 24-hour mark, so the routine is armed an hour after it, and a refresh proceeds only once `/api/game` says `waivers_processed` true: `pipeline/pull.sh` exits 4 on a snapshot taken mid-run, the session bakes nothing, leaves the tree at HEAD and re-arms a one-shot rather than waiting in the session. The page is republished only after the CI run on the pushed commit has been read green.

---

# PART E — MODELS (formulas, worked numbers, verdicts)

## E1. Production xP (drives every recommendation)
```
pps_shrunk  = w·(pts/starts) + (1−w)·prior_pos,   w = starts/(starts+4)          K=4
prior_pos   = GKP 3.2 · DEF 3.4 · MID 3.9 · FWD 3.8
P(start)    = (starts+0.5)/(n+1) × (everBenched ? 0.85 : 1) × (chance/100 if flagged)
decay       = [1.00, 0.82, 0.68, 0.56, 0.46] for GW+0..+4
xp1         = pps_shrunk × tsMult(team, opp, home) × P(start)
xp5         = pps_shrunk × P(start) × Σ_k decay_k × tsMult_k
```
Worked: a MID with 21 pts from 3 starts → w=0.4286, pps=7.0 → shrunk = 0.4286·7.0 + 0.5714·3.9 = **5.23**. P(start)=(3.5/4)=0.875. With fixture mults [1.10,0.95,1.05,0.90,1.00]: Σ decay×mult = 1.10+0.779+0.714+0.504+0.46 = 3.557 → **xp5 = 5.23×0.875×3.557 = 16.3**. Unit-test against this.

## E2. Team strength — Dixon-Coles-lite on xG (replaces FDR)
```
xGF_t, xGA_t  = Σ player xG for/against by match from element-summary (NOT goals)
att_t = w·(xGF_t/g ÷ L̄) + (1−w)·1,   def_t = w·(xGA_t/g ÷ L̄) + (1−w)·1,   w = g/(g+6)   K=6
tsXg(t,o,home) = L̄ · att_t · def_o · (home ? 1.10 : 0.90)
tsMult = tsXg / L̄ ;  tsPcs(t,o,home) = exp(−tsXg(o,t,!home))
```
Keep `TS_GOALS` beside `TS` for the OVER/UNDER tags (|GF−xGF| ≥ 0.5). Verdict from v74: **Hull conceded 0 goals from 1.68 xGA/game** — the goals model rated them best defence; xG rated them average; the goals model inverted a captaincy call on luck. Arsenal best DEF on xG (0.73). **xG drives; goals explain.**

## E3. Rival-aware engine
```
for league in winnable: rivals := standings.results.map(entry)
for rival: picks_gw := entry/{rival}/event/{gw}/picks/
rivalOwn[league][element] = |{rivals owning}| / |rivals|
capShare[league][element] = |{rivals captaining}| / |rivals|
class(player) = EDGE if rivalOwn<0.25 ∧ starts ; SHARED if ≥0.70 ; DEAD if starts_last3==0
convergenceRisk(buy) = max over leagues rivalOwn ≥ 0.60
```
The result that reversed my own advice: B.Fernandes 65% rival-owned / 42% captained; Monte Carlo (20k) against the actual rival squads showed buying him **lowered** P(win) in every league (14.2% → 2.7% in the 7-team league). João Pedro is 89–92% rival-owned: not a differential despite 2% field captaincy. Gakpo was captained by 1 of 80 rivals — highest EV *and* the captaincy differential.

## E4. Monte Carlo (mc engine)
Per player per GW: minutes ~ Bernoulli(P(start)) × (60 w.p. 0.85, else U(1,59)); goals ~ Poisson(λ = player xG90 × mins/90 × tsMult); assists ~ Poisson(xA90·…); CS ~ Bernoulli(tsPcs) for DEF/GKP if mins ≥ 60; DefCon ~ Bernoulli(dc rate); cards/OG at league base rates; bonus by BPS rank within the fixture. Squad score = XI + captain double + autosubs. **Correlation:** same-club and same-fixture players share the goals draw (portfolio constraint, spec F7). **Reporting rule:** P(win) over ≥5 GWs compounds a 3-GW edge into false certainty (the "99% to win" result) — report **direction and rank-band** until ≥8 GWs of data; never the raw probability.

## E5. Champion/challenger tournament (walk-forward)
Eight models score GW k+1 from data ≤ k: season-mean · last-GW · per-90 · shrunk-per-90 · ICT-rate · BPS-rate · blend · component-xP. Metrics: Spearman ρ on pts, MAE. After two transitions: **BPS-rate +0.148 (leads)** · season-mean +0.141 · ICT +0.135 · … · component-xP +0.032 (last, third time). **Promotion gate ≥3 transitions** (GW5 earliest; re-evaluate GW8 with ≥6). The GW1 leader (ICT) was third by GW3 — one transition has no power.

## E6. Failed — do not resurrect without new walk-forward evidence
- Component-xP as a driver (three consecutive last places).
- Captaincy by FDR (GW2, −8).
- 5-GW P(win) as a headline number.
- Team strength on goals.
- Name-keyed squad matching.

## E7. Evidence-ranked edge (PLOS ONE 2021, 901,912 managers; app's own for the last two)
Transfers **+76** · Captaincy **+51** · Chip timing **+30** · Team value by GW19 **+22** · XI/bench/autosubs +21 · Template/EO +20. Effort follows this order. Chips were once ranked first on assertion; the correction is permanent.

> **Source check, 15 Oct 2026 (the paper read, not recalled; ERRORS.md E-159).** The paper is O'Brien, Gleeson and O'Sullivan, "Identification of skill in an online game: The case of Fantasy Premier League", *PLoS ONE* 16(3): e0246698, 3 March 2021 (DOI 10.1371/journal.pone.0246698), and 901,912 managers (the 2018/19 top million) is its own figure. **It ranks no sources of edge.** Transfers +76 and captaincy +51 are not printed in it: they are rebuilt from its Figure 3 as the gap between the season means of the top-1k and the 100k–1M tiers (transfers 215.1 against 138.8, captaincy 296.7 against 246.0), descriptive gaps between tiers that the same points define, not causal effects, and not to be added together. Team value +22 is its regression slope, 21.8 points per £1m of team value at the halfway point (R² about 0.17), a different unit from the rest. Chip timing +30, XI/bench/autosubs +21 and template/EO +20 are not in the paper: its only chip gap is the bench boost (23.2 points for the top 10k against 13.8 for the top million), and bench order, autosubs and effective ownership are never measured. Read the order above as: transfers and captaincy are the paper's two largest measured tier gaps; the other four are the app's own estimates, T5 until measured. The line above is the manager's text and stays as written.

---

# PART F — ROADMAP SPECS (each ships only with walk-forward score + MC invariant + smoke assertion + UI caveat)
1. **Element-id squad detection** with a hard BLOCK (D3). Highest value: two misses in three GWs.
2. **Draft API** (`draft.premierleague.com/api/…`): roster, free agents, waiver order, H2H fixtures; replaces screenshot ingestion.
3. **Bench-order optimiser**: `P(starter_i fails) = 1 − P(start_i)`; order subs by `P(fail among starters they'd replace) × E[pts | plays]`; 21 bench points wasted to date.
4. **Minutes model** — *built v88, as a challenger only.* `minutesModel(el, ctx)` is a ridge IRLS logistic on {starts in the last three, minutes trend over the last three, minutes rate, days since the last start}, walk-forward scored against the Laplace rate on Brier. Two of the five slots the spec names are declared and **not fitted**, each with its reason: the snapshot carries one `status`/`chance` per player rather than one per gameweek, so the flag is applied as the E1 availability factor instead of fitted (E-069), and the fixture list this app pulls carries no midweek European load at all. On the 11 Sep snapshot: base rate 0.335, GW2→GW3 Laplace Brier **0.0819** against the logistic's **0.0751**; one transition can be fitted (a fit needs a gameweek of history before the gameweek it is fitted on), so the gate answers no. `pStart` still drives everything.
5. **Player-level xG model** — *built v88, as the ninth tournament challenger `player_xg`.* `playerXg(el, ctx)` = xG90 × att(team) × def(opponent) folded into the E1 shape; inside the walk-forward it is rebuilt from accumulators and from team strength recomputed on the gameweeks ≤ k only, so it cannot read the gameweek it predicts. On the 11 Sep snapshot it leads on both metrics — ρ **0.292** and calibrated MAE **2.17 pts** against component-xP's 0.239 / 2.43 — and led both transitions. **It drives nothing:** two transitions is not three, and E6's bar on component models applies to it too.
6. **Decision ledger with regret**: every recommendation logged {gw, type, pick, alt, xp_pick, xp_alt} → outcome → regret; captaincy already tracked; extend to transfers, XI, chips, draft.
7. **Correlation-aware MC**: shared goals draws per fixture; portfolio variance shown; the ≤2-per-club guard becomes a covariance constraint.
8. **Chip solver on the real calendar** — *built v88.* `chipSolver(ctx)` counts fixtures per club per event out of `live.fixtures`, prices each chip in each window it could be played in, and solves the two sets jointly — one use per chip per set, inside that set's expiry (set 1 to the GW19 deadline, set 2 GW20–38), never two chips in one gameweek. On the shipped fixture list **every club has exactly one fixture in every remaining gameweek**, so there is no double and no blank, the panel says “no window is confirmed yet”, and only the Wildcard is assigned. The Free Hit figure applies neither the budget nor the three-per-club cap and is labelled an upper bound wherever it appears (E-068).
9. **Price-change model**: rise/fall probability from net transfers and ownership; value edge (+22) realised by moving the day before a rise.
10. **Tournament promotion** at ≥3 transitions with a 2-week hold-out.

---

# PART G — UX STANDARD (every row is a test gate)
| Property | Gate | Was |
|---|---|---|
| Landing card, first paint | **<110 words**, ≤4 panels; decision only, reasoning behind `▸` reveals | 441 words |
| Every tab, first paint | **<500 words**, ≥1 `Section`, one primary panel open | Plan 1,760 |
| Type floor | 11px | 151 elements at 9px |
| Form controls (28 Sep 2026) | every visible input, select and textarea computes to **≥16px**, so WebKit does not zoom the page on focus (its own rule scales the page by 16 ÷ the control's font size); the viewport meta never carries maximum-scale or user-scalable. Held by smoke `E023-form-controls-are-16px-or-larger-so-focus-does-not-zoom`, its webkit twin, visual `form controls (.inp) are 16px` and ios IOS27-03 | 13px on every control |
| Touch floors | `.btn` 44 · `.btn-sm` 32 · `.btn-ic` 44 · `.tabi` 52 · `.sec-h` 48 · `.menu-i` 44 · `.inp` 44 · `.row` 38 · `.reveal` 44. **28 Sep 2026, raised to Apple's number:** `.btn` 38→44, `.inp` 40→44, the header ↻ and ⋯ (`.btn-ic`, 38×38) to 44×44 and `.reveal` (32) to 44, both now gated. Source: Apple Human Interface Guidelines, Buttons and Accessibility (a hit region of at least 44×44 pt by default, 28×28 pt minimum). Unchanged on purpose: `.btn-sm` stays 32 (a dense in-row secondary control, above Apple's 28×28) and `.row` stays 38 (no row carries a handler). The three copies of the table (smoke, webkit, visual) are held equal by visual | 21px buttons; until 28 Sep `.btn` 38 · `.inp` 40 |
| Space between controls (28 Sep 2026) | bordered controls in one row sit **12px** apart (`.hdr-r`, `.chips-r`), Apple's "about 12 points of padding around elements that include a bezel"; the tab strip's gap is inside the tab exception below (2px until 16 Oct 2026, then 1px: in Inter, the app's own face, "Review" measures 37.19px and the 2px gap left it 36.89px at 390, ERRORS.md E-168). Held by smoke `E024-header-refresh-and-menu-are-44x44-with-12px-between`, its webkit twin and ios IOS27-09 | 6px |
| Colour | 21 tokens on `.mc-root`; **0 hex literals in markup**; grn=do · pnk=out/alarm · dim=secondary · amb/cyn never on the landing | 86 distinct colours |
| Contrast (28 Sep 2026) | every text token is **≥4.5:1** on every background token it is painted on (visual `audit_contrast`, ios IOS27-13 on the rendered page: 2264 texts, minimum 5.11). `--dim` is **≥7:1** on `--bg`, `--bg2` and `--bg3` (Apple, Dark Mode: "strive for a contrast ratio of 7:1, especially in small text"): `--dim` #97a3b6→#a2adbe and `--mute` #7c899f→#8692a6, lightened together so the step between them is unchanged (1.39 on `--bg3`, held at ≥1.2). `--mute` stays under 7:1 (5.11 to 6.14): reaching it would flatten it into `--dim`, and that choice, or dropping `--mute` from 11–12px text on `--bg2` and `--bg3`, is the manager's to make after seeing before and after screenshots. Under `prefers-contrast: more` one `.mc-root` block redefines `--dim`, `--mute` and `--line` only (names from the 21, hex allowed there and in the base block and nowhere else): `--dim` ≥7:1 and `--mute` ≥7:1 on all three neutral surfaces, `--line` ≥3:1 on `--bg2` and `--bg3`, order `--text` > `--dim` > `--mute` kept. Under forced colours every control keeps a border or an outline. Held by visual (six Increase Contrast and two `--dim` lines) and ios IOS27-13 | no contrast gate on the rendered page; tightest pair 4.54 |
| Tabs | 7 equal-width icon tabs, no horizontal scroll | text tabs |
| Tabs, v110 (27 Sep 2026, supersedes the row above) | one equal cell per `TABS` entry (nine: odds and review before lab) in one row, `flex:1 1 0`; above 380px every label shows at 11px, uncut; at 380px and below the cells are icon-only with the name in `aria-label`; every cell ≥28×28 (Apple's minimum, raised on 28 Sep 2026 from WCAG 2.5.8's 24; Apple's 44 is the named exception, because nine equal cells are 42 wide at 402 and 40.7 at 390 and would need at least 396px of cells at 44 each) and ≥52 high; no horizontal scroll by document width or by an element walk of `.tabs` children at 360, 390 and 430, in Chromium and WebKit. Chosen by measurement: at 360 the widest label ("Review", 36.08px in the sandbox's Liberation Sans) does not fit the 35.33px a cell leaves, at 390 it fits with 2.59px spare. Held by smoke `tab-strip-fits-with-labels-above-380px-and-icon-only-at-360`, its webkit twin and visual audit_layout | 7 tabs, 44px floor (9 would need 444px) |
| Header | title · status line · ↻ · ⋯ menu (simple/full, guide, glossary) | 4 buttons in a row |
| Feedback | `:active` scale(.97) on every interactive element **except under `prefers-reduced-motion`** (Apple lists scaling among the motion to reduce): there the press shows as a `--line` background (a `--wht` border on the green button) and every scale rule has a `transform:none` twin of equal or higher specificity, because `.btn:active` alone loses to `.mc-root button:active` (E-132) · `.refbar` while refreshing · `.gwbar` cycle progress · `prefers-reduced-motion` · no grey tap flash (`-webkit-tap-highlight-color:transparent` on `.mc-root`) and no callout or text selection on the controls (`-webkit-touch-callout`, `-webkit-user-select`, `user-select` on `.tabi .btn .btn-sm .btn-ic .sec-h .menu-i .reveal`; panel text stays selectable). Held by ios IOS27-12 and visual `Reduce Motion` and `tap flash` | none |
| Safe area (28 Sep 2026) | `:root` holds `--sat --sar --sab --sal` from `env(safe-area-inset-*, 0px)`, never on `.mc-root` (smoke E025 counts that rule's custom properties: 21). `.hdr` (top and sides), `.tabs` (`top:var(--sat)`, side padding), `.wrap` (sides), `.menu` (top and right) and `.mc-root` (bottom) consume them, so the header, the pinned strip and the menu clear the status bar, the Dynamic Island and the landscape sensor housing; `.mc-root::before` paints the status-bar band `--bg2`, the token the header and the strip use. `viewport-fit=cover` and `black-translucent` stay. Height is `min-height:100vh;min-height:100svh` on the root and the shell's `#root`. Where env() is 0 (older Safari, desktop, every engine the suites run) the layout is the pre-change one. **The suites cannot prove real insets:** ios IOS27-02 overrides the variables with placeholder values (top 59px and bottom 34px in portrait, 59px each side in landscape, not Apple figures) and says so; the numbers that count come from the device | header under the status bar in the Home Screen app |
| Persistence | tab, sections, reveals, pool state survive reload | reopened on Command |
| Dead taps | 0 (pool collapses when squad is full) | 51 |
| Components | `Section`, `Reveal`, `GwActionCard` at module level with props | inside App → remount on every state change |
| Copy | no pre-season language after GW1; labels read `WEEK.gw`; `.note` style, no monospace mea-culpa blocks | orange blocks re-read every load |

---

# PART H — QA · QC · VAC (what must pass, and the test-writing rules)

## H1. The suites (all live in `qa/` and in the outputs folder; a workspace reset once wiped them)
| Suite | Proves | Bar |
|---|---|---|
| `verify.sh` | esbuild syntax · `tdz_check` · 11 live reconciliations (prices exact; ownership ≤1.5pp drift; freshness; deadline = `is_next`) · 9 invariants (banned fields absent; no account calls; START/END markers; version bumped; suites present) | 23/23 |
| `tdz_check.cjs` | comment/string-aware static scan + dynamic `new Function` with const semantics (esbuild CJS rewrites const→var and hides TDZ) | CLEAN |
| `smoke.cjs` | renders both modes · landing first & short · flagged player absent, never captain · every tab under gates · tokens/no hex · touch floors · **reboot from saved state reopens on the saved tab** · pool collapse · press states · reduced motion · playbook · header menu 2+4 · gwbar 0–100 · refbar appears/clears · no error boundary on any tab | 29/29 |
| `smoke_wk.cjs` | every recommendation vs live API: deadline · sells 0-start or genuine upgrade · buys available with starts · captain in XI on both paths · legal15 · budget raw · club cap · P(start) · flags · timing series reconciles · TS sane · draft claims valid & ordered · watchlist KEEP=3 starts, DROP=0 | 32/32 |
| `realistic.cjs` | real API shapes: tool blocks first · ≥4000 tokens with tool · truncation named · fenced JSON · cut-off JSON salvaged · empty reply names block types · error object surfaces message · 4xx = rejected, state untouched | 8/8 |
| `buttons.cjs` | both modes × 7 tabs × every section opened × every enabled button → no throw, no boundary, `legal15` still holds | 370 · 0 · 0 · 0 |
| `mc_full.cjs` | transpile (`--jsx=transform`), stub React/recharts/lucide, extract **every** top-level function, fuzz with 20 junk kinds; 35 property groups (probabilities ∈[0,1]; integers; ordered quantiles; legal shapes; never throws) | 25k iters · 875k assertions · 79/81 · 0 |
| `mc_all.cjs` | engine invariants (70+): 15/2-5-5-3/≤£100m/≤3-club · captain MID/FWD · variance cap · ep_this banned · zero-start → SELL · FT budget · FWD never CS · GKP never DefCon · rival classes valid | 1M iters · 0 |

## H2. Test-writing rules (each one cost a session)
- Read the real signature before asserting (`fxMult` takes a fixture object; `bestXI` returns `ids`/`capId`; `runAvg` returns FDR 1–5; `chipRegret` returns `regretUse`).
- Measure **visible content**, never `textContent` (it includes the `<style>` block).
- Open sections before asserting on their contents; run remount tests **last**; a loop that can throw must `finally` navigate back to Command.
- A 500 is retried — mock a **400** to test "clears".
- `sed s/v84/v85/` does not match `'84'`; grep the literal.
- Negative `simPlayer` is correct (cards, own goals).
- After every string replacement assert `count == 1` and read the diff — a replacement swallowed a closing tag and half a sentence (v86); a regex end-anchor deleted `PLAYBOOK` (v65).

## H3. Delivery ritual
bump → tdz → esbuild → verify → smoke → smoke_wk → realistic → buttons → mc_full (3k dev / 25k release) → copy app **and suites** to outputs → `RETEST_vNN.md` → commit → tag.

---

# PART I — THE 100/100 RUBRIC (score before every delivery; write the deductions down)
| Dimension | Weight | 100 means | Typical deduction |
|---|---|---|---|
| Correctness & sourcing | 30 | every number reconciles to T0/T1 within tolerance; no unverified figure shown | −5 per unsourced number; −15 if a flag is missed |
| Model calibration | 20 | driver model leads the walk-forward; caveats state what would change the call | −10 if a failed model drives anything |
| Decision quality | 15 | six rules honoured; evidence order followed; hits justified by margin | −5 per rule breach |
| Sleekness | 15 | all Part G gates green | −3 per gate |
| Test coverage | 15 | all seven suites green; new behaviour has a new assertion | −5 per red suite; −3 per untested change |
| Honesty | 5 | limitations stated; no "100" claimed; ledger updated | −5 if any error recurs |
Report as: score · deductions · what would reach 100 · what was done about it · what remains. **The score is never 100.**

---

# PART J — CONTINUOUS EVOLUTION (how the app learns)
- **Every finished GW**: re-score all eight models; update the tournament panel; log outcomes into the decision ledger; compute regret for captaincy and transfers; refresh rival squads; update the six-league table; recompute team strength.
- **Every session**: live check → measure → one change → suites → prove → ledger → deliver.
- **Promotion**: a challenger drives production only after ≥3 transitions ahead on Spearman and a 2-week hold-out; demotion is symmetric.
- **Growth**: a roadmap item (Part F) enters the app only with its four artefacts (walk-forward score, MC invariant, smoke assertion, UI caveat).
- **Pruning**: any panel not read in four weeks (tracked by section-open events) collapses by default; any model behind for six transitions is retired to explanatory.

---

# PART K — GITHUB, iPHONE, STORAGE

## K1. Repository
```
CLAUDE.md                    this file (Claude Code reads it at session start)
ERRORS.md                    append-only ledger (Part L)
app/FPL_Mission_Control.jsx  single file; git holds the versions
data/weekly.js               WEEKLY STRATEGY ENGINE block, START/END bracketed
state/kwezi.json             exported app state, committed every delivery
qa/                          verify.sh tdz_check.cjs harness.cjs smoke.cjs smoke_wk.cjs realistic.cjs buttons.cjs mc_full.cjs mc_all.cjs
retests/RETEST_vNN.md        one per shipped version
.github/workflows/gate.yml   runs qa/ on every push; red blocks merge
```
Branches `gwNN/<topic>`; `main` = last green. Commit message = `vNN: <change> — <proving number>`. Tag `vNN`. Never commit keys or rival personal data beyond entry IDs and picks.

`gate.yml` (essentials): `actions/checkout` → `actions/setup-node@v4` (node 22) → `npm ci` → `node qa/tdz_check.cjs app/FPL_Mission_Control.jsx` → `npx esbuild … --loader:.jsx=jsx` → `bash qa/verify.sh` → `node qa/smoke.cjs && node qa/smoke_wk.cjs && node qa/realistic.cjs && node qa/buttons.cjs && node --stack-size=4000 qa/mc_full.cjs 3000` → fail on any `FAIL`.

## K2. iPhone (verified against Anthropic's docs, Sep 2026)
- **Claude Code on the web** — runs on Anthropic's cloud from a GitHub repo; reached from the Claude app or a browser; no laptop. Phone-first path. Confirm repo connection on the docs page before a deadline.
- **Remote Control** — `claude --remote-control` (or `claude remote-control` for server mode) on a laptop; Claude app → **Code** → session (computer icon, green dot) or scan the terminal QR (spacebar toggles). Files and execution stay on the laptop; the phone sends prompts, approves permissions, gets push notifications (`/config`). `/mobile` shows the app download QR. Terminal-only commands (`/plugin`, `/resume`) don't work from the phone. All plans.

## K3. Storage (the honest answer)
`window.storage` in the artifact is Anthropic-hosted, per-user, persistent, **not linkable** to Drive or iCloud. **The repository is the permanent, versioned store**: commit the app's JSON export as `state/kwezi.json` every delivery; restore by importing. Drive/iCloud may hold a backup copy; nothing in the runtime writes to them.

---

# PART L — ERROR LEDGER (seed; append-only)
Format: `### E-NNN · vNN · symptom` / `CAUSE` / `CAUGHT` / `RULE` / `TEST`.

- **E-001 · v63** · refresh "unexpected error" on first click · `max_tokens:1000` with web search; response truncated before the JSON · caught by realistic.cjs after weeks of misdiagnosis · RULE 4000 tokens with tools; name `max_tokens` stops · TEST realistic #2.
- **E-002 · v82** · sections flicker/reset on every state change · components defined inside `App` · caught by a failing edge-panel test · RULE module-level components, props not closures · TEST smoke "sections open, close, persist".
- **E-003 · v76** · 40 players rendered from a corrupt store · `sanitiseState` never capped/deduped · caught by mc_full fuzz · RULE cap 15, dedupe on id · TEST mc_full sanitise group.
- **E-004 · v58** · transfers recommended at FT=0 · optimiser ignored FT budget · caught by mc_all · RULE FT gate · TEST mc_all #12.
- **E-005 · v58** · illegal 4th player from one club · paired path skipped club cap · mc_all · RULE legal15 on every candidate · TEST mc_all #3.
- **E-006 · v58** · zero-minute player over a fit one · tie on zero score · mc_all · RULE starts tiebreak · TEST mc_all #19.
- **E-007 · v65** · third buy 5p over budget · bank from display-rounded `bankAfter` · mc_all · RULE raw prices only · TEST mc_all #22.
- **E-008 · v65** · "margin 0.00 LOW" from the same pair swapped · degenerate tie · mc_all · RULE margin vs genuinely different · TEST mc_all #24.
- **E-009 · v67** · three Hull defenders proposed · no correlation guard · review · RULE ≤2 incoming per club · TEST mc_all #27.
- **E-010 · v66** · Konsa sold the week he started · raw gain overrode the rule · review · RULE never sell a returning starter · TEST smoke_wk sells.
- **E-011 · v74** · Hull rated best defence · strength on goals not xG · captaincy inverted · RULE xG drives, goals explain · TEST smoke_wk TS sane.
- **E-012 · open** · Konsa/N.Jackson moves missed · name-keyed matching · GW review · RULE key on element id; BLOCK on mismatch · TEST pending (F1).
- **E-013 · v78** · TDZ checker false positives · comment-blind scan · RULE comment/string-aware · TEST tdz self-check.
- **E-014 · v77** · false failures for a session · stale suites after workspace reset · RULE suites live in outputs and repo · TEST verify invariant 9.
- **E-015 · v65** · `PLAYBOOK` deleted · regex end-anchor was the next `const` · RULE START/END markers · TEST verify invariant.
- **E-016 · v86** · closing tag and sentence swallowed · replacement spanned a block · esbuild + div-depth trace · RULE count==1 and diff review · TEST esbuild gate.
- **E-017 · v83** · smoke cascade · loop threw without navigating back · RULE `finally` to Command · TEST smoke structure.
- **E-018 · v84** · "refresh bar did not clear" · mocked a 500 (retried) · RULE mock 400 for clears · TEST realistic #8.
- **E-019 · v73** · captaincy on FDR (GW2 −8) · fixture over quality · RULE xG EV captaincy · TEST smoke_wk captain.
- **E-020 · v70** · "99% to win" · 5-GW compounding · RULE direction only <8 GWs · TEST mc_all variance cap.
- **E-021 · v68** · Bruno recommended · convergence ignored · MC against rivals · RULE ≥60% excluded · TEST smoke_wk convergence.
- **E-022 · v64** · simple mode opened on a pre-season checklist · wrong card · RULE both modes share `GwActionCard` · TEST smoke #1.
- **E-023 · v75** · 151 elements at 9px · no type floor · RULE 11px floor · TEST smoke type floor.
- **E-024 · v85** · 21px buttons · no touch floor · RULE floors per class · TEST smoke touch.
- **E-025 · v84** · 86 colour literals · no tokens · RULE 21 tokens, 0 hex · TEST smoke tokens.

A recurrence is a new entry referencing the old one, and the RULE is strengthened until it cannot recur.

---

# PART M — CURRENT PLAN (v110 · 2026-12-29 · verify before trusting)

> The plan of record is `data/plan.json` (the optimiser's, replayed from the rules) and `data/weekly.js`, which
> `pipeline/weekly.cjs` writes from it. Nothing here is an input: this block is the human-readable copy, written
> by `pipeline/partm.cjs` from those files at the moment of writing, dated, and it carries the record of the plan it replaced.

**What happened to the plans before this one.** The v89 plan (Wildcard 1 in GW6 with a heuristic fifteen, captain Groß) was
superseded on 27 Sep by the solved plan, never played; held unchanged to GW19 its fifteen is worth 805.4 against the solved fifteen's 856.1
(27 Sep's block). The 28 Sep solved plan (903.39; Wildcard GW6, Bench Boost GW7, Triple Captain GW8, captain Saka; buys included Trafford
and Mykolenko, £0.6m in the bank) was superseded on 1 Oct, before the deadline, when prices and flags moved the export hash; never played.
The 1 Oct plan (904.07; Wildcard GW6, Triple Captain GW7, Bench Boost GW9, captain Saka; buys included Benitez, under the
three-starts floor, and Branthwaite) was superseded on 2 Oct, before the deadline, when the desk research was re-read (odds, and
injury overrides for João Pedro, Semenyo, Brobbey, van Ewijk, Dunk, Havertz and the newly flagged Mykolenko); never played. The
2 Oct plan (903.41) and the 9 Oct morning plan (901.39; Raya and Leno in goal, Diop kept, Tavernier; Bench Boost GW7, Triple
Captain GW8) were superseded on 9 Oct at 16:20Z, before the deadline, when Friday's pressers and the feed cleared João Pedro and
Palmer and moved 35 flags; never played. The two 9 Oct plans are level within the proof's tolerance (901.42 against 901.39): the
optimiser's pick between near-equal fifteens moved, not the case for the wildcard or the captain. The 9 Oct 16:20Z plan (Wildcard GW6, captain Saka) was not played: the fifteen was kept with Saka captain and scored 50 against the average 58; the planned fifteen would have scored 44. The scheduled refresh's plan of 15 Oct 16:11Z (data 17:17Z, input hash 73be7fe77ae3eb39, published to the app at 17:58Z) and this session's 18:58Z re-solve (820.67, hash 914ead6bb97a6e74, never published) were superseded at 23:05Z, before the deadline, when a late flag (Chilwell, Palace) moved the input to hash 2fa283ff9b2ad779; the 18:58Z and 23:05Z fifteens differ by four buys and are level within the proof's tolerance (820.67 against 819.89), so the case for the wildcard, the captain and the chip weeks did not move. The 23:05Z plan (819.89, hash 2fa283ff9b2ad779) was superseded on 16 Oct at 10:45Z, before the deadline, when Friday's feeds (three price drops; Szoboszlai down to 25%) and the morning's news (Isidor a major doubt, Meunier out, Mateta unlikely, Kesler-Hayden back) moved the input to hash aee46c31067e0766; a 09:58Z re-solve on the 09:17Z feeds (819.36, hash c737d1548a3f7e47) was overtaken by the Szoboszlai flag and never published. The wildcard, the captain and the chip weeks held; Calafiori, Gomez, Thomas-Asante and Guéhi gave way to De Cuyper, Barry, Mbeumo and Silva, level within the proof's tolerance (820.14 against 819.89). The 16 Oct 10:45Z plan (Wildcard GW7, captain Haaland) was not played: the manager made five GW7 transfers of his own and played the Triple Captain. The 21 Oct refresh's plan (wildcard GW19 by the manager's choice, data hash 4b44830282387203) and the 22 Oct re-solve under his new rule (no chip before GW13, E-181) were never published: the app could not yet show a plan opening with a transfer week (E-180), and on 23 Oct the feed flagged Saka d 50% after both were solved (E-184), so the plan was re-solved once on the 23 Oct 05:38Z feeds (hash cd96607c93c3239e). The 06:20Z plan (three transfers, −8, 727.14) was replaced at 09:30Z before the deadline by the manager's one-free-transfer GW8 (E-186): Semenyo to Mbeumo, no hit, chosen on points (the survivor league only eliminates from GW13); the plan from GW9 re-solved from the squad it leaves. The 23 Oct plan's one-free-transfer GW8 was played as planned (Semenyo to Mbeumo, read from the GW8 picks); its 15:42Z re-solve on the late flags never shipped before the deadline (E-188). The 31 Oct 09:15Z GW9 plan (4 transfers, −12, 682.28) was replaced at 10:20Z on the same input hash by a re-solve that found 3 transfers for −8 (685.03), keeping Guéhi; the manager's 'complete a full version' was the second run inside the 24-hour window. The 31 Oct GW9 plan (3 transfers, −8, 685.03) was not played: the fifteen was kept unchanged through GW9. On 5 Nov the manager asked for one free transfer in GW10, as aggressively as possible; pipeline/fixed_week.cjs pinned Guéhi out, Gabriel in (no hit, the second free transfer rolls), and the plan from GW11 was re-solved from that squad: 622.02 to GW19 against 626.18 for the solver's own no-wildcard plan, so the choice costs about 4.2 points on the model. The 5 Nov 19:36Z one-transfer GW10 plan (Guéhi out, Gabriel in, 622.02) was replaced at about 20:30Z, before the deadline and unplayed, by the manager's rule that no free transfer is used until after GW12 (E-195): GW10–12 are held and the plan is solved from GW13 with five free transfers, 607.37 to GW19. The 20 Nov 11:05Z GW11 plan (hash 2f20653cc20d2d10, 562.01) was replaced at 17:39Z, before the deadline and at the manager's request: its pull was taken while the Draft waiver run was still in progress, so its Draft sheet told him to claim players after claims had closed (E-198). The Classic plan kept its shape (no transfer in GW11 or GW12, captain Haaland); it is worth 560.91 because the desk research lowered Guéhi's start chance to 0.35. The 20 Nov 17:39Z GW11 plan (hash b3ce126c40e2caa9, 560.91) was replaced on 21 Nov at 06:42Z, before the deadline and at the manager's request: three prices moved overnight (Guéhi, Mbeumo, Wirtz), so the live price check failed and the Draft sheet fix (E-203) could not ship on the old prices. No flag moved; the Classic GW11 hold and captain are unchanged, and the Bench Boost moves from GW14 to GW16. The 21 Nov 06:42Z GW11 plan (hash 64cda385a664778d, 560.14) was played as planned: no transfer, Haaland captain, Gomez vice, 34 points against the game's 35; in Draft the four signings were made and the three next-run claims were not lodged (the one claim lodged, Arrizabalaga for Sels, landed). The 26 Nov 19:28Z GW12 run (hash 8c00d89b3c15f1dd, 508.47) never shipped: a container restart stopped its gate overnight, and by morning ten prices had moved, so its live price check could not pass; the manager chose a second pull at 07:14Z on 27 Nov. No flag moved on either fifteen, and the GW12 hold, the captain and the three Draft signings are unchanged.

**Classic GW18: make 2 transfers** (deadline Tue 29 Dec 20:00 SAST). Sell Kinsky, Rogers; buy Trafford, Gibbs-White. Captain **Haaland**, vice **Tavernier**. £0.1m in the bank, 1 free transfer into GW19. Then **Wildcard 1 GW19**. The plan is worth 122.24 Classic expected points to GW19, the proven no-wildcard plan (within 0.00% of the best plan without a wildcard) to GW18 with the fifteen rebuilt in GW19, a plan built from a proof, not itself a solve. GW18 is the manager's own week (the six-week plan of 29 December: both free transfers for gameweek 18 points, Wildcard 1 on Friday before gameweek 19); GW19 onward is solved from the squad it leaves. The solver's own best under the GW13 rule plays the wildcard in GW18: 121.07 (-1.17 against your GW19 choice). Never: 120.01 (-2.23). The proof's tolerance is about 0.0 points. Verbruggen, De Cuyper and Haaland are the declared locks (at or over the C1.6 rival-ownership gate, kept on purpose). Second view (Solio Analytics): not used for GW18 (its copy is for another gameweek).

**Gameweek, month and season** (the manager's ask of 15 Oct 2026; Classic expected points, hits off). GW18 56.4 (best found 57.3 with “December first”, costing 1.7 to GW19, but it plays the wildcard in GW18, against your GW19 choice) · December (GW13–18, 357 banked) 413.4 (best found 414.3 with “December first”, costing 1.7 to GW19, but it plays the wildcard in GW18, against your GW19 choice) · to GW19 (+984 banked) 122.2 (the best found). The plan of record is never replaced by a lens or a timing case; the Plan tab shows what each would change.

**Full season, the first wildcard** (a model to GW38; GW20–38 solved in windows from where each path leaves the squad after GW19). Every path from the same squad, with no other first-set chip left: Wildcard 1 in GW19 scores 1364.6; in GW18, as the solver would, 1365.2 (-0.59 for GW19: +1.17 to GW19, level after GW19 within the solves' proofs (-1.76)); never, 1364.6 (-0.02 for GW19). Your plan is Wildcard 1 in GW19: 1364.6 (-0.59 on the solver's best).

**Draft GW18: 3 moves** (waivers settled Mon 28 Dec 20:00 SAST; trades close Sun 27 Dec 20:00 SAST). Sign now, as free agents, in this order: Mainoo for Madueke (MID); Anderson for Gomez (MID); Murillo for Mukiele (DEF). Roster 127.6 today, 129.6 after the signings (Draft expected points to GW20). Cannot be signed this week, so claim at the next waiver run (Thu 31 Dec 20:30 SAST, you claim 3rd to 5th of 8, set by the table after GW18; each drop assumes the signings above): Justin for Branthwaite (DEF).  Second view (Solio Analytics): not used for GW18 (its copy is for another gameweek).

**Leagues to GW19** (the manager's ask of 15 Oct 2026; Classic and Draft never added together; points, wins and places, no chance of winning, E4). Classic, 2 gameweeks: Forecast to Glory League −92 (46.0 a week; the leader averaging 62.5, chips left none); Nineteen45 League −69 (34.5 a week; the leader averaging 61.9, chips left none); Champions League Mini League −3 (1.5 a week; the leader averaging 63.9, chips left none); Gentlemen's Sport Bar −90 (45.0 a week; the leader averaging 63.2, chips left FH); Champions League!! 2026/27 −132 (66.0 a week; the leader averaging 65.6, chips left none). The plan expects 61.1 a week; you have averaged 57.9, the game 54.0, the leaders 61.9 to 65.6 (chips spent included). At the leaders' pace no league closes on expected points alone. If they fall back to the game's average it takes Champions League Mini League by GW18. The leaders of Forecast to Glory League (4 spent), Nineteen45 League (4 spent), Champions League Mini League (4 spent), Gentlemen's Sport Bar (3 spent) and Champions League!! 2026/27 (4 spent) have already played at least two set-1 chips, so their pace so far has had help you still hold. Forecast to Glory League, Nineteen45 League, Gentlemen's Sport Bar and Champions League!! 2026/27 need more than expected points: a choice level on expected points goes to the player and captain fewer of that league own, and the chips are the swing (you hold 1 of 4; the leaders 1 of 20). Draft, 2 matches to GW19: rank 4 of 8 on 25 league points. The engine's race (2000 draws, today's rosters) expects 28.2 against 39.9 for Muggles & Wizards: first takes about 40, out of reach by GW19 (2 wins from 2 would reach 31). Your eleven is expected to score 43.8 a week, the most in the league: the deficit is the table, not the team.

**December leagues** (GW18–18, with GW13–17 banked; Classic only; a model, 3000 draws on shared scorelines; rival picks as of 2026-12-29T07:10:01Z). The plan scores 414.8 in the simulation. Forecast to Glory League: first in about 99% after adjustment (range 99 to 99%; 100% of draws as drawn) if the rivals hold their teams, in about 99% after adjustment (range 97 to 99%; 100% of draws as drawn) once their chips and transfers are counted (to beat: Mo Salah Chai, 369.0); captain Haaland shared by 8 of 9; Nineteen45 League: first in about 81% after adjustment (range 69 to 91%; 94% of draws as drawn) if the rivals hold their teams, in about 54% after adjustment (range 39 to 67%; 68% of draws as drawn) once their chips and transfers are counted (to beat: The Cityzens, 407.7); captain Haaland shared by 5 of 10; Marvelous Matchups: first in about 62% after adjustment (range 46 to 76%; 80% of draws as drawn) if the rivals hold their teams, in about 51% after adjustment (range 36 to 68%; 72% of draws as drawn) once their chips and transfers are counted (to beat: Basics FC, 401.9); captain Haaland shared by 7 of 13; Champions League Mini League: first in about 35% after adjustment (range 21 to 53%; 48% of draws as drawn) if the rivals hold their teams, in about 30% after adjustment (range 15 to 47%; 42% of draws as drawn) once their chips and transfers are counted (to beat: Rizz James, 416.3); captain Haaland shared by 10 of 22; Gentlemen's Sport Bar: first in about 93% after adjustment (range 88 to 97%; 99% of draws as drawn) if the rivals hold their teams, in about 75% after adjustment (range 64 to 85%; 89% of draws as drawn) once their chips and transfers are counted (to beat: JP's Team, 395.5); captain Haaland shared by 14 of 24; Champions League!! 2026/27: first in about 31% after adjustment (range 17 to 49%; 45% of draws as drawn) if the rivals hold their teams, in about 26% after adjustment (range 12 to 42%; 39% of draws as drawn) once their chips and transfers are counted (to beat: Rizz James, 416.3); captain Haaland shared by 15 of 27. Draft, apart (the chance of coming out ahead after calibration, a tie as half, rounded down; the drawn figure on the same count in brackets): GW18 v Unique Stars 60% (64%), about 0.6 wins expected (0.6 as drawn).

**Flags on both fifteens (2026-12-29):** Classic — none. Draft — none. The plan's GW18 fifteen carries no flagged player.

**Chips:** used 3xc GW7, bboost GW14, freehit GW15. Set 1 expires at the GW19 deadline. **Tournament:** `player_xg` leads and drives nothing until its hold-out reaches two gameweeks. **F4:** the minutes logistic clears the shared gate on Brier but fails the tail condition once its thin rows are scored for the real next gameweek (Fatawu 0.627 against a 0.50 limit), so it is not eligible and P(start) stays the Laplace rate (ERRORS.md E-143, which corrects E-087).

---

*Best in class here has meant one thing: nothing shown to the manager that has not been checked against the source and against the model's own record. Keep it that way.*

---

# PART N — THE RULES THE CODE MUST ENCODE (v110 §4, each verified)

Added in v110. Every rule here is cited in the code that implements it, and the citation is the
point: a rule in a prompt that no function names is a rule nobody applies.

## N1. Classic

- **Free transfers.** One more after each deadline, capped at five. A wildcard or free-hit week keeps
  the count exactly as it was: nothing spent, nothing added (Fantasy Football Scout, 20 Jul 2026).
  The cap is `1 + game_settings.max_extra_free_transfers`, read from bootstrap, not typed.
- **Hits.** −4 per transfer beyond the free ones, and only once every free transfer is used.
  The week's limit is therefore FT + 1 with one hit, capped at five — which is why the transfer
  search is exhaustive to three swaps and greedy above it (E-090). A search limit is never allowed
  to masquerade as a rule of the game.
- **Chips.** Two of each. The first set can be used up to the GW19 deadline: wildcard and free hit
  from GW2, bench boost and triple captain from GW1. One chip per gameweek.
  **The manager's rule (20 Oct 2026, E-177 corrected by E-179):** set-1 chips are played before GW20, so GW19 at the
  latest (`solve.SET1_LAST`), and he chooses to play **Wildcard 1 in GW19** (`plan.cjs` WC1_GW): the GW19 wildcard plan is
  the plan of record, the solver's own plan is shown beside it with what the choice costs.
  **The manager's rule (22 Oct 2026, E-181):** "Only use all remaining chips from gw 13 onwards as they'll be required as I am
  also in a last man standing / survivor league as well." No chip of any kind before GW13 (`solve.SET1_FROM`, a model
  constraint: classic()'s `chip_from`, the one declared change to the reference region, which plan_legality applies before
  its byte-identity check); the free hit is priced only in GW13–19; the "never" case keeps GW19 free for the wildcard
  (`no_chip`). In the app, `MANAGER_CHIPS` (src/engine.js) holds the same two numbers apart from the game's `CHIP_SETS`.
  **The survivor league (23 Oct 2026, E-186):** Champions League Survivor (id 817455). From GW13 the lowest gameweek score after hits
  among those still in goes out each week. Ties are assumed to put every manager on that score out. `data/fetch_live.cjs` carries it as `live.survivor`
  (entry ids and scores only, kept out of `LEAGUE_IDS`). `survivorReplay`/`survivorView` in src/engine.js replay it and band the week's
  risk, and the Rivals tab's `rv-survivor` panel shows it with a walk-forward Brier check. It drives nothing until enough weeks are scored.
- **The manager's rule (5 Nov 2026, E-195):** "No free transfers will be used until after GW12." No transfer of any kind in
  GW10, GW11 or GW12; the free transfers bank 2 → 3 → 4 and reach the cap of 5 for GW13, the week his chips and the survivor
  eliminations start. `pipeline/fixed_week.cjs --in "" --out "" --weeks 3` pins the three holds and the plan is solved from
  GW13; the app and qa/plan_legality hold every fixed week after the first to no transfer. Re-pin it after every pull until
  GW12's deadline has passed, and never offer a GW11 or GW12 transfer as the plan (a lens may still price one, labelled).
- **The manager's rule (30 Nov 2026, E-209):** "Wildcard needs to be take for gw19 in order to prime the squad for maximising
  points scored. The other chips should be taken in December but in the gw that maximises points scored." Wildcard 1 stays in
  GW19. `pipeline/free_hit.py` (run after `latest_wildcard.py`, before the horizons and `plan.cjs`) builds the GW19 wildcard plan
  with the free hit in each week of the month and keeps the best to GW19; `plan.cjs` step 4b3 folds it (`chipChoice`,
  `freeHitGw`). Since E-211 the two chips are searched as a pair: the bench boost is pinned to each open week of the month in
  turn (classic's own `allow`/`no_chip`), the free hit tried in every other week, and the best pair kept. A free-hit week keeps the count, and the next week starts from
  the squad and the bank as they were before it (both replays). Never ship a plan that still holds the free hit while the
  month has a week for it; plan_legality's E-209 check goes red.
- **The manager's words of 29 Dec 2026 (GW18; they replace the GW19-only rule of 30 Nov):** "Most points across the next 6 GWs. We
  need to win every league every pool every cup every gameweek every H2H"; "Be as aggressive as possible"; "Ignore my overarching
  requirement that the wildcard can only be played in GW19"; and, after the first report, "Without hits I also need to score the
  maximum points for GW18 and 19". So from GW18: the wildcard week is chosen on points (`plan.cjs` WC1_GW is still 19 because that
  day's comparison kept GW19, not because of the rule; E-209's free-hit code is untouched, the chip being spent); a decision is
  weighed over the next six gameweeks, with GW18 and GW19 each the most that no hit allows; no plan sent to him takes a hit
  until he says otherwise. The week decided for him is pinned for the page through the chain's fixed week (`FIXED_IN`,
  `FIXED_OUT`, `FIXED_WHY`; `pipeline/fixed_week.cjs`, E-282 and E-283), and the six-week comparison is run with the scripts in
  `retests/gw18_wildcard/`. Wildcard 1 lapses at the GW19 deadline (Fri 1 Jan 2027, 20:30 SAST): it is solved again that day over
  six weeks, with a bench that plays.
- **The manager's asks (30 Nov 2026, E-213/E-214):** "a view on the points delta for the full season if I take the first
  wildcard after GW18 but before the GW19 deadline", and "make sure I win all my mini leagues for the month of December".
  After `plan.cjs`: `node pipeline/season_ep.cjs` (the engine's GW20-38 expected points and the GW19 end state of four paths:
  the plan, `timing.latest` (Wildcard 1 GW19, free hit held), the solver's own best `timing.now`, and `timing.never`), then
  `python3 pipeline/season.py 600` (solve.classic, untouched, chained over GW20-27, GW28-35 and GW36-38 from each end state
  with set two of the chips; about 3 min). The wildcard question is answered like for like, between the three paths that all
  hold the free hit; the plan against latest is the free hit's worth (E-216). It writes `data/solver_season.json`, which
  `precompute.cjs` folds into PRE only when the data hash and the plan digest (planKey) both match. `precompute.cjs` also runs
  `pipeline/december.cjs` (the month's points simulated on shared draws against every rival in the six Classic leagues,
  held and with their chips counted, plus the six Draft head-to-heads). The app shows them on Plan (`plan-season`), Rivals
  (`rv-december`, the tab's primary panel) and Draft (`df-december`), and Part M says both. A rival back from a free hit is
  held on the week before's picks (fetch_live.cjs fetches them), never the free-hit fifteen (E-216). Nobody can promise first place:
  the reply gives the chips-counted figure as the honest one. Classic and Draft figures are never added together.
- **The manager's rules of 30 Nov 2026 (E-220, E-221):** "hyperfocus on the best 11 and bench order for each discreet
  gameweek" in both games, and "score the most ... in a particular GW, Month and the full season" (his answer: "Most points,
  any player"; expected points, never rank-seeking). Every planned week prints its eleven by line, the armband and the
  bench in order (plan-week-xi); the Bench Boost week prints the best legal eleven of its fifteen (E.bestXI), the one to set
  if the chip is not played; a fixed week is his and is never re-judged. The horizons table runs GW, month, to the chip stop
  and the season to GW38 side by side, each with its best and the cost of chasing it. Wildcard 1 now is compared like for
  like: `FH_BASE=now python3 pipeline/free_hit.py` after `free_hit.py`, folded as timing.nowFh and the season path nowfh
  (plan-wcnow). The whole refresh chain is `bash pipeline/fullchain.sh <fpl dir> <prev mc_data.json>`.
- **Bench Boost now (4 Dec 2026, E-233).** While the Bench Boost is in hand and the plan of record plays it in a later
  week, `free_hit.py` keeps the weeks of the best pair that plays it in the first planned week (`bbFirst`), `plan.cjs` folds
  it as `timing.bbNow` and as the horizons candidate "bbnow", and `certainty.cjs` scores it against the plan of record to the
  chip stop (`c-bb-now`, drawn in a family of its own). It sits beside the plan of record and never replaces it. The Plan
  tab's best of the gameweek is then the best the engine found with the chips and transfers he has, and where it is level
  within the proof's tolerance the app says so and that it is his call (E-230's rule). qa/plan_legality.cjs replays it.
- **Selling price.** The price paid plus half of any rise, rounded down to £0.1m; a fall is taken in
  full. Price paid is `now_cost − cost_change_start` for the original fifteen and `element_in_cost`
  from `/api/entry/{id}/transfers/` for anyone bought since. A screenshot is not a source: prices
  taken off the Transfers page went stale within days (E-088's class, and §7.13).
- **Defensive contribution.** 10 CBIT actions for defenders, 12 for midfielders and forwards, scores
  2 points, once per match. Goalkeepers never score it. `defensive_contribution` in the live data is
  a **count**, not a points total.
- **Squad.** 2/5/5/3, at most 3 per club. The eleven has 1 GK, 3–5 DEF, 2–5 MID and 1–3 FWD.
- **Picks timing.** Classic picks for the gameweek in play publish only after the deadline is
  processed — the endpoint answers 404 "Not found" until then. Plan from the last published squad,
  and never treat the current gameweek's picks as known.
- **Team strength.** The FPL `strength_*` team fields are all zero this season. Never use them.

## N2. Draft

- **Squad.** 2/5/5/3 with **no club limit**. Bench slot 12 is locked to a goalkeeper, there are no
  captains, and scoring is the same as Classic.
- **Like for like.** Every waiver claim and every trade swaps a player for one in the same position.
  A cross-position proposal is a defect, not a suggestion (§7.3).
- **Ownership status.** `o` owned, `a` available, `l` dropped since the last waiver run and locked
  until the next one. Before waivers settle (`/api/game` → `waivers_processed == false`) every
  unowned player is a **claim**; afterwards `a` players can be signed instantly until the deadline.
  The label the app shows is phase-aware, because "sign now" for a player who can only be claimed is
  advice that cannot be followed (§7.4).
- **Waiver processing in this league**, reproduced 74/74 against its own log, GW2–5 (E-089):
  - the order is reverse league standings, read from `waiver_pick` and never re-derived from the
    table — the picks are set at the last run and the table moves;
  - claims settle in **rounds**; each round visits managers in that order and each manager's claims
    are tried in the order lodged until one **lands**;
  - a claim fails "already claimed" if its target has gone — **checked first** — or "drop already
    gone" if its drop has left the roster;
  - **nobody moves to the bottom** after a success;
  - a failed claim is consumed and not retried.
- **Lodging order (restated 30 Nov 2026, E-225: "GW13 points above all" before the run too).** The claims sheet the app
  writes before the run is `weekFirstClaims` (src/mc_analysis.js, through `buildDraftSheet`): the first choices are
  `weekFirstSwaps` over the fit waiver pool for the coming gameweek (its best eleven first, the horizon only breaking ties,
  never a line that lowers the week); backups (fit pool players for a drop on the list or any outfield player, each raising
  the week as one swap) are then placed by search. Since 11 Dec 2026 (E-240) each pass tries every unused backup at every
  place behind the first choice for its drop, every adjacent swap, and dropping one backup (never a first choice), all
  scored over `claimsMC`'s rival draws (2000 runs, seed 909, common random numbers): a list is taken when the expected
  next-gameweek points rise by more than 0.005, and between lists level on the gameweek the points to the re-draft break
  the tie when they are more than 0.05 better; never a list that lowers the gameweek. Each line shows its GW and To-GW20
  figures, its land odds, and "backup" / "costs later"; the sheet says "GW<n> expected X with these claims (Y as is, Z if
  every first choice lands)". The stress test and the horizon figures are reported beside it. `buildClaimSheet` without
  `weekFirst` stays the parity-proven horizon sheet (B7). Lodge exactly the written order.
- **A list decided by hand (22 Dec 2026, ERRORS.md E-263).** The builder ranks on expected points and counts none of three things: a
  doubt that clears before the deadline, an automatic substitution, and a free agent signed between the run and the deadline. Where
  one of them decides the list, it is set in `pipeline/intel.js` `claims[gameweek]` as `{at, list, why}`, each line [in, out] by name
  and club, in lodging order. `buildDraftSheet` lodges it as written, values it exactly as it values its own, and keeps the builder's
  list and figures in `record.own`; the page, Part M, `data/weekly.js` and `pipeline/sheet_text.cjs` say that it was decided by hand,
  when and why. A line that could not be lodged (a flagged or owned player in, a player out who is not on the roster, another position,
  one player asked for twice), or a list with no date or reason, stops the build by name. That includes a claimed player the feed flags
  after the list was written: read the list again, edit it, then rebuild. It is read only before that gameweek's run. Such a list may
  give points up, so nothing on the page calls it the one with the most expected points, and the suites hold each of its figures to
  its source without asking the builder's order of it.
  A list given to the manager in a message is recorded here before the page is built, so the page and the message never differ.
- **Start chances read alike (E-263).** Players weighed against each other take their start chances from the same sources on the same
  day: one table, one rule for every row (`XI_25DEC` in `pipeline/intel.js` is the form; it was `XI_24DEC` on 24 Dec), and an exception only on a player's own
  dated news. The engine's season rate reads weeks lost to an injury or a ban as benchings; never set it against a typed figure.
- **A sheet figure in a reply (4 Dec 2026, E-232, E-233).** `gain` is to the re-draft and `gainWeek` is the gameweek the line
  first counts in; a reply once read them the other way round. Any Draft sheet figure quoted to the manager comes from
  `node pipeline/sheet_text.cjs`, which prints each number with the gameweeks it covers, or from the app's own sheet; a raw
  field is never quoted from its name.
- **Flags before claims.** No flagged player is lodged, as a first choice or a backup: the sheet is built with
  `fitOnly`, the held-back pair is named with its status, and it is re-checked after the Thursday pressers (D2).
  The gain that justifies a claim is measured to the Draft horizon, never over five gameweeks (E-126).
- **After the waiver run (21 Nov 2026, ERRORS.md E-203, E-200).** Once `waivers_processed` is true the sheet is
  not a claims sheet. `buildDraftSheet` (src/mc_analysis.js) writes two parts: **sign now**, fit free agents chosen
  one at a time as the largest like-for-like gain to the Draft horizon on the roster the lines above leave (so
  each drop is the one that costs least), and **cannot be signed this week**, the fit locked players worth a
  claim at the next waiver run, with its time and the manager's place, each drop taken from the roster the
  signings leave. No line after the run is called a first choice or a backup, and a locked player appears only
  in the second part. Before the run the sheet is the claims sheet above, unchanged.
- **This gameweek first (the manager's rule of 30 Nov 2026, ERRORS.md E-219).** "GW13 points above all": since E-219 both parts
  after the run come from `weekFirstSwaps`, not the horizon-first choice above. It checks every fit free agent against every
  same-position player and ranks by this gameweek's best eleven first. Ties within 0.005 are broken by the points to the
  re-draft, and it never signs a line that lowers this gameweek. A line that loses points to the re-draft is marked "costs
  later". The sheet carries the counts it checked. The Draft tab names each week's best eleven and bench order to the
  re-draft (outfield bench by expected points, then the keeper), and `df-horizons` shows each horizon alone (gameweek, month,
  re-draft) as a lens. The action rule stays this gameweek first.
- **The place at the next run is a range until the gameweek before it is played (21 Nov 2026, ERRORS.md E-205).**
  This league orders each waiver run by the table after the previous gameweek, bottom first; today's
  `waiver_pick` is the order of the run just gone. Say "1st or 2nd of 8, set by the table after GW11", never a
  single place, while that gameweek is unplayed. After this gameweek's deadline the sign-now part closes but the
  next run's claims stay on the Draft tab and in the checklist until that run.
- **The full assault (30 Nov 2026, ERRORS.md E-217).** The Draft tab opens on `df-assault`. It shows:
  - tonight's step (the claims sheet's own first instruction);
  - the fifteen to field (`PLAN.draft`, each change marked claim or sign);
  - a values table: as is, the fifteen, and the weekly plan, for the month and to the re-draft;
  - three reveals: the week-by-week signings, the head-to-heads before and after, and the trade asks (never counted).

  `pipeline/draft_assault.cjs` writes it through precompute. A weekly line is never below the fifteen held, and a
  dropped player is never signed back. The weekly gain on top of the fifteen is small: +1.1 to GW20 on 30 Nov, within
  the model's error. The claim is the lever, so say that.
- **After the run's time (30 Nov 2026, ERRORS.md E-218).** One predicate on every Draft panel: the run has happened when
  waivers are processed or the clock is past the run's time. A build made before the run says so, and never says
  "claims to lodge" again.
- **The weekly plan starts the week after.** This week belongs to the claims sheet. Trade asks are fit players only,
  measured from the week a trade agreed now first counts (the league's trade time).
- **Re-draft.** Read `league.drafts` from `/api/league/{id}/details`. The unfinished draft's `event`
  is the first gameweek of the new rosters, so the Draft horizon is that gameweek minus one. On this
  league it is event 21, so the horizon is GW20 — read, not assumed (§7.12).
- **Rivals' elevens** publish at the deadline.

## N2c. The drawn views (4 Dec 2026, E-235)

The pitch (`pitch-classic`, `pitch-draft`), the season runway (`plan-runway`) and the certainty bars (`sure-bar`) draw only what
the app already prints, with the same rounding and the same armband rule, so a picture never disagrees with the words beside it.
Names are read whole (wrapped, never cut off), a bar beside others says its scale, dimming dims marks and never labels, motion is
optional and absent under reduced motion, Classic and Draft are never drawn on one picture (N3), and decoration on shared
elements (every section or header) ships only with the iPhone suite green on CI, never as blur or a gradient. A new drawn view follows the
same rules and carries a components rule and a smoke check, each with a mutation.

## N2b. The as-is eleven, every week (the manager's standing rule of 31 Oct 2026)

Every gameweek reply, and the app, carry an **as-is, no-transfer** starting eleven and bench for **both** games, beside the
plan's own:
- **Classic.** The saved fifteen as it stands (state/kwezi.json), with no transfers. Since 30 Nov 2026 (E-222) the eleven
  ranks on the plan's own expected points (mc_engine `bestXI` for the next gameweek, `asIsMc`), so the Squad and Plan tabs
  never start different players from the same fifteen; the armband passes C1 rule 2 (`c1Arm`: the eleven's best unflagged
  attacker), the bench is in expected-points order and the second goalkeeper is named. engine.js `bestXI`/`captainPick`
  is only the fallback when the block carries no ported engine.
- **Draft.** The live roster with no signings. The best legal eleven on the gameweek's expected points (the same engine,
  one keeper, at least 3 DEF, 2 MID and 1 FWD), the bench by expected points with the keeper last.
- **The armband everywhere (E-222).** Every planned week of every path passes C1 rule 2 once as the app loads
  (`c1PlanArmbands`); where the solver's armband (the eleven's highest expected points, any position) moves, the week line
  says so with the points it gives up on paper. The solver's figures stay as solved; a fixed week is the manager's own.
  **Since 5 Dec 2026 (E-236, N6)** the as-is elevens and the plan's first week are C1 rule 2 and then any Solio Analytics
  tie-break (`solioPlanArmbands`, `solioFieldLine`), looked up by `solioKey`; every other week and path is C1 alone.

Each is labelled with its game and never summed across games (N3). In the app: the Squad tab's `sq-asis` and the Draft tab's
`df-asis` panels (src/ui.jsx `asIsClassic` / `asIsDraft`, built 31 Oct 2026), held by components `N2b-as-is-elevens-and-benches-show-in-both-games`.

## N3. Two games, two currencies

Classic and Draft are separate games. Never add, average, net or compare a Classic figure with a
Draft figure, and label every number the app shows with its game. The final message to the manager
never shows the two as a sum.

## N4. What this file may not contain

No figure that the engine can compute. A gameweek number, a deadline, a free-transfer count, a
league position or a price in this file is stale within the week and will be quoted by a future
session as if it were true. Part M is the one exception, and it carries its own timestamp and the
words "verify before trusting" for that reason.

## N6. A second view (5 Dec 2026, the manager's ask, E-236)

- **The feed.** Solio Analytics' public feed, read by `pipeline/solio.cjs` (stage SOLIO, after STATE) with a cache-busting query.
  Players are matched to element ids by exact name, club and position; an ambiguous or missing match is counted and dropped,
  never guessed. A failed read keeps the last good copy, says why, and exits 0. Never the personal planner (it needs the
  manager's sign-in).
- **The record.** `data/solio_record.json` holds one entry per gameweek: the last copy made before its deadline, our figures from
  our last data before that deadline, the points once finished (and baked), and the tie-breaks the app actually published,
  logged and frozen when the block passes the deadline. A later pull never overwrites a deadline's copy. It started with GW14.
- **The scoring and the gate.** Each finished gameweek gives rank correlation, average miss and bias for both models on Solio's
  listed players, with the count. The selection effect is said: on its own top lists its figures run high and its rank
  correlation is cut down more than ours, so the test is harder on it. Part J's gate goes through `promotionGate`: three leads,
  then a two-gameweek hold-out, the wins counted before the hold-out (stricter than the tournament's use, on purpose), and its
  leads must outnumber its losses before the hold-out (three scattered leads in a losing record never clear it). Until
  then Solio "drives nothing beyond tie-breaks", and after it nothing changes without the manager's approval.
- **Write on change.** A later read with Solio's same figures is the same copy: nothing is rewritten (only `confirmedAt` in
  `data/solio.json`, at most every 6 hours, so the 12-hour stale test still sees a fresh read). An unreadable copy or record is
  kept byte for byte, never replaced by "none". The published log is what the last build before the deadline printed, on every
  eleven it printed (the as-is ones too); an unusable last build empties it.
- **Tie-breaks (coming gameweek only, from GW15, each game on its own).**
  - "Level" means our stake ≤ `min(0.4, PLAN.horizons.tol)` in Classic and ≤ 0.4 in Draft. Solio decides only on figures it
    published (both listed, or one listed at least 0.2 above its 30th-best figure against an unlisted player no unmatched row
    could be), with its gap ≥ 0.2.
  - Classic decides the starting place (priced with the armband; the captain and vice are never benched; C1 rule 3 holds), the
    bench order, the armband (C1 rule 2 is never overridden: only between the eleven's two best unflagged attackers) and the
    vice. Draft decides the starting place and the bench order. A flagged player is never promoted.
  - A fixed week is never touched, and `plan.json` is never edited.
  - One function (`tieBreaks`). `weekly.cjs` and `precompute.cjs` make the identical call, and precompute refuses a
    disagreement. The app, the landing, `weekly.js`, `partm.cjs`, the month's first week and the certainty lines print its result.
- **Copy.** Every printed figure says it is Solio Analytics', with its time, its limits, and no hyperlink.

## N5. Certainty and calibration (the manager's asks of 30 Nov 2026, E-228, E-229)

- **These calls carry how sure they are, behind a closed reveal next to the call:** Wildcard 1 now against the plan of record,
  to the chip stop and to GW38 (Plan); Bench Boost now against the plan of record, to the chip stop, when the plan carries that
  path (Plan and the landing's Why, E-233); the first planned week's moves and armband (the landing's Why); each Draft head-to-head
  to the re-draft, under its match and led "After calibration:" beneath a sentence saying the match line's win chance is the raw
  simulation (Draft); each two-part sheet line, sign-now and next-run (Draft claims). Any new printed decision gets an entry and
  a line. Each line gives the chance that the named option is the better call, rounded down to a whole percent and never below
  1% or above 99%, the word off that chance (under 60% "a coin flip", the pipeline's word, and always at 55% or under), and an
  80% range of its margin in points. Its note, one closed reveal per panel, gives the method, the evidence, and every limit of
  exactly the calls that panel prints. A chance above the highest the record has tested says so. Each entry belongs to one game
  and is never combined with the other game's (N3). An entry whose favours contradicts its p, or whose word is not one of the
  five, is malformed and draws nothing. Review's first paint gains only the closed section's six-word title.
- **The calibration scorecard shows its error.** Each measure is printed raw and calibrated, each with a 90% interval from
  resampling whole weeks, with the weeks and observations behind it and a verdict; a measure outside the agreed shape is left
  out and counted on the card. How each map is fitted is the block's own limits to state, not the card's.
- **A printed chance is the calibrated one where the block carries it; a drawn figure is named as drawn (E-229).** December's
  first-place chances print firstCal with their range and the judgment behind them one tap away, and the lead says what was done
  to them, not that they are calibrated; the Draft month table and the head-to-head panel print the manager's own chance,
  rounded down, or say "as drawn"; the claims sheet's Lands column is the record of lodged claims ("by rule" only when he picks
  first and the line is first on his list, the flat rate as a small fraction for every other first choice, a backup none), not
  the model's own odds. All or none per table: one column never mixes drawn and calibrated figures. A drawn figure beside a
  calibrated one is the same quantity on the same count. No chance prints 0% or 100%.
- **Nothing is certified 100** (A2.5). Calibrated means measured, with its error shown, not perfect.
- **Calibrated inputs drive the solver only under Part J's promotion rule.** Until a correction earns promotion it is reported
  beside the figures, never applied to the solver's inputs, and never applied twice.
- **The forecast ledger scores the published forecasts it can match when they resolve** (pipeline/forecast.cjs's header lists
  which: the place and points ranges and the Draft top-3 and last chances; the Classic chances, the floor and scenario rows and
  the Classic head-to-head rows are not yet scored, E-234). The scorecard prints counts: none resolved, or too few to say
  under eight, then the Brier score and how often the 80% ranges held, never as 100%.
- **The records grow by themselves; the finishing forecast is rebuilt every refresh (4 Dec 2026, E-234).** The chain refits
  both calibration records from git on every run (CERTAINTY_CAL, FORECAST_CAL): a finished deadline joins by rule, as the last
  commit of the engine block before it whose next gameweek is that one, and a deadline without one is listed as missing with
  its reason (GW1–5). It then rebuilds data/forecast.json from the block (FORECAST, pipeline/forecast.cjs). The forecast's
  chances print as drawn, not calibrated, until the ledger has scored them. A forecast made outside the chain is a prototype.
- **One proof (E-234).** Every solve the plan of record and its shown alternatives rest on asks for `solve.PROOF_GAP` (0.1%),
  passed at the call; classic()'s protected default is never edited for it. A chip's gain is printed with the game's
  substitutions counted where the engine can draw it (PRE.bbSubs), the expected-points gain beside it and labelled.

## N7. Every match, every week (19 Dec 2026, the manager's asks, E-259)

- **What the app shows.** Each coming gameweek's cup and head-to-head matches, in both games: the Command tab's first section (this
  gameweek, each game under its own label), the Plan tab (Classic, week by week to the chip stop, as far as the opponents' fifteens were
  read) and the Draft tab (Draft, week by week to the re-draft). Each match: the opponent, both sides' expected points and the chance of
  coming out ahead. The Command tab states the week's objective for each game (win every one), the Plan and Draft tables are the matches
  to win week by week, and below them come the fixtures after (opponents only) and each league's table and last results.
  `pipeline/matchups.cjs` builds it (PRE.matchups), `pipeline/certainty.cjs` draws the chances, `pipeline/score_ledger.cjs` settles them.
- **Whose side.** His is the plan's own eleven and armband for that week, hits taken off (Classic), or his roster's best eleven (Draft).
  An opponent is held on the fifteen they last published (the week before, after a free hit) with no chip; the chips they still hold in
  that week's set are named, because one lifts them. A rival's personal name is never read or kept: team names and entry ids only.
- **The chances.** One certainty entry per match (`c-h2h-<league>-<gw>`, `c-cup-<league>-<gw>`, Draft `d-h2h-<gw>`), class "given" (the
  opponent is given, not chosen). Each match prints its own calibrated chance; a match whose chance is missing or failed prints none and
  says why in plain words (a dash in the Plan and Draft tables), and a drawn figure never stands in for a calibrated one (restated 19 Dec
  2026, E-259: the first rule, all calibrated or all drawn, swapped a whole column to drawn figures when one match lacked an entry; the
  drawn figure comes from the same entry, so it fills no gap). This is how N5's all-or-none reads for the matches: a dash is not a figure,
  so the column never mixes drawn and calibrated figures. How sure sits behind a closed reveal: a line for each match the tab prints a
  chance for, then the note of each game that has a line. A chance is never 0% or 100%. A cup tie or a knockout round has no draw: its level
  score goes to the tie-break, and its limit and its ledger row say so.
- **The plan's objective does not change.** It stays expected points (E-220, E-221): a match chance is shown, never a reason to re-solve
  the plan. A choice that would raise a match chance at a cost in expected points (an armband or a bench order for one match) is not
  offered yet; when it is, it is priced against the plan of record in points and in the match chance, and the plan is never replaced by it.
- **Two games (N3).** Classic and Draft matches are never added, averaged, counted together or compared; each half says its game.
- **When it cannot draw.** A build whose live data has no cup and head-to-head feed (any refresh before E-259), a feed that failed, or live
  data for another gameweek than the plan says so in plain words and draws no chance; each half is worked out on its own, so one that fails
  leaves the other standing, and the Draft half needs only the engine block. A league whose fixtures were not read whole is named with its
  why, and none of its matches is listed or counted; a league table read in part, or not read, never gives the league's size. From the week
  after the chip stop (GW20 while the chip stop is GW19) no Classic match is chanced: every one is listed under the fixtures after,
  opponents only, and the Now and Plan tabs say no chance is drawn after the chip stop, where the plan stops (an open limit: the Classic
  chances stop where the plan stops). The Draft half is the same past its horizon: from the last deadline before the re-draft until a
  refresh after it, the next gameweek's match is named from the fixtures after with no chance, because the re-draft sets new rosters; once
  no re-draft is left the horizon is GW38 and the page never says "before the re-draft". The Now tab shows the next gameweek and no other.

