# CONTRACT.md — build conventions for FPL Mission Control (v89)

Every agent building a part of this app reads `CLAUDE.md` (the master prompt) first, then this file. The master prompt says *what*; this file fixes the *names, shapes and markers* so parts written in parallel fit together. Change this file only with a note in `ERRORS.md` if the change was forced by a defect.

## 1. Layout and ownership
```
fpl/
  CLAUDE.md                master prompt + repo addendum (read first)
  CONTRACT.md              this file
  ERRORS.md                append-only ledger, Part L shape
  package.json             esbuild 0.27.4 · react/react-dom 19.2.4 · recharts 3.10.1 · lucide-react 1.44.0 · playwright 1.63.0 (installed)
  build.cjs                assembles app/FPL_Mission_Control.jsx and dist/index.html (see §2)
  src/engine.js            pure functions, no React, no imports; CommonJS export guard at the end (see §5)
  src/ui.jsx               React components; starts with the three imports (react, recharts, lucide-react)
  data/fetch_live.cjs      Node 22, global fetch, no deps → data/live.json (see §3)
  data/draft_league.cjs    pure shaping of the four draft-league endpoints into the §3 block;
                           required by fetch_live.cjs AND by the suites, so a test can never
                           pass against a copy of the shaping the fetcher does not run
  data/live.json           committed snapshot of the public API (shape §3)
  data/weekly.js           WEEKLY STRATEGY ENGINE block (shape §4)
  state/kwezi.json         exported app state (shape §6), committed every delivery
  app/FPL_Mission_Control.jsx   assembled single file (committed; artifact-ready: ES module, default export App)
  dist/index.html          assembled standalone page (committed; opens from a phone with no server)
  qa/                      run.sh harness.cjs verify.sh tdz_check.cjs unit_engine.cjs smoke.cjs smoke_wk.cjs realistic.cjs
                           components.cjs buttons.cjs webkit.js mc_full.cjs mc_all.cjs
  qa/fixtures/draft/       verbatim public draft-league responses + MANIFEST.json (url, capture time)
  qa/fixtures/draft_fixture.cjs   replays them through data/draft_league.cjs; no suite calls the network
  pipeline/matchups.cjs    PRE.matchups: every cup and head-to-head match, week by week, in both games (E-259, §16)
  qa/matchups.cjs          its suite: the feed builder, the snapshot check, the matches, their chances, the ledger
  qa/lib_matchups.cjs      plants a matchup feed for qa/matchups.cjs, components, certainty, mc_separation and smoke
  qa/shots/                390x844 screenshots; `webkit-<tab>.png` from qa/webkit.js, `full-<tab>.png` from the Chromium runs
  retests/RETEST_v87.md
```
Node scripts are CommonJS (`.cjs`). No TypeScript. No dependencies beyond package.json. Node 22.

## 2. The assembled single file (build.cjs)
`app/FPL_Mission_Control.jsx` = in this order (v110 D0, 27 Sep 2026: eight blocks, sixteen markers):
1. the import lines from the top of `src/ui.jsx` (`react`, `recharts`, `lucide-react`) — imports must stay first in an ES module;
2. `// ENGINE — START` … contents of `src/engine.js` … `// ENGINE — END`;
3. `// MC ENGINE — START` … `src/mc_engine.js` verbatim inside a two-line wrapper — `const MCEngine = (function () { const module = { exports: {} }; const exports = module.exports;` above it and `return module.exports; })();` below it — … `// MC ENGINE — END`. The module is UMD and the assembled file is an ES module that `qa/components.cjs` and `qa/mc_full.cjs` evaluate under Node with a `module` of their own in scope, so a bare `module.exports = factory()` would be assigned over the harness's object; inside the wrapper it lands on the wrapper's own `module` and becomes the one binding the app reads, `MCEngine`;
4. `// WEEKLY STRATEGY ENGINE — START` … contents of `data/weekly.js` … `// WEEKLY STRATEGY ENGINE — END`;
5. `// LIVE DATA — START` … `const LIVE = <data/live.json as a JS literal>;` … `// LIVE DATA — END`;
6. `// MC DATA — START` … `const MC = <data/mc_data.json as a JS literal>;` … `// MC DATA — END`;
7. `// PLAN — START` … `const PLAN = <data/plan.json as a JS literal>;` … `// PLAN — END`;
8. `// PRECOMPUTED — START` … `const PRE = <data/pre.json as a JS literal>;` … `// PRECOMPUTED — END` — `data/pre.json` is written by `pipeline/precompute.cjs`, which `build.cjs` runs first and which refuses (exit 3) when `data/plan.json` was solved on data other than `data/mc_data.json`;
9. the rest of `src/ui.jsx` (everything after its import lines), which ends with `export default function App(){…}` (or `export default App`);
10. `// MC UI — START` … `src/mc_ui.jsx` verbatim … `// MC UI — END` — module-level components (`TabOdds`, `TabReview` and the Build phase's) in the same module scope as the ui body, with no import or export of their own; function declarations are hoisted, so App renders them although they follow it.
Also stamps `const APP_VERSION = "v87";` (from package.json `version` major) right after the imports. Marker text is exact (em dash, one space each side), and no source may contain a marker's text. `verify.sh` I5 reads the marker list from this section — every backticked START and END marker above, in the order written — and asserts each appears exactly once in that order; I8 compares every block with its source (the wrapper's two lines exactly, the data blocks as parsed JSON, `at` in `data/pre.json` excepted as a clock); I23 holds `data/pre.json`, `data/plan.json`, the WEEKLY block and the export hash of `data/mc_data.json` to one content hash.

`dist/index.html`: esbuild bundle of the assembled JSX (`--bundle --format=iife --jsx=automatic --loader:.jsx=jsx --minify-syntax`) inlined in one HTML file with a tiny `window.storage` shim over `localStorage` (only if `window.storage` is absent) and `<div id="root">`. Mobile viewport meta. No external requests except the D4 refresh path.

The shim keeps the artifact's contract, which Anthropic documents as **text only** (28 Sep 2026, IOS27-04 and IOS27-05): `get(k)` resolves `{ key, value: <the stored text> }` or `null`; `set(k, v)` stores a string as it is and anything else as its JSON text, so the bytes in `localStorage` are the same whichever path wrote them. A write that throws (QuotaExceededError in a full store or in private browsing, SecurityError in a sandboxed frame) resolves **`false`** and leaves `{ name, message }` on `window.storage.__error`; a good write resolves `true` and clears it. `window.storage.__shim === "localStorage"` is the marker that says the page is the dist build: **the artifact never has it**, and it is the only thing the app reads to tell the two hosts apart (never the user agent).

`dist/sw.js` (IOS27-07, IOS27-17): a navigation is fetched with `new Request(url, { cache: "no-cache", redirect: "manual" })`, so it is revalidated on every open whatever `max-age` the host sends, and it races a timer, `var RACE_MS = 3000`: when the network has not answered in that time the cached `./index.html` answers, and the fetch is left to finish under `e.waitUntil` so the cache holds the new copy for the next open; with no cached shell the worker waits for the network, and offline it answers from the cache as before. The worker still calls `skipWaiting()` after its precache and also takes over on a `{ type: "SKIP_WAITING" }` message. The registration block in the page (bracketed by `/* PWA — START */` and `/* PWA — END */`, executed by verify.sh I19) registers `sw.js` with scope `./`, and after a registration keeps `reg`: on `visibilitychange` to visible it calls `reg.update()` at most once in 30 minutes, the throttle starting unarmed so the first return checks; on a `controllerchange` over an existing controller (or a worker left waiting) it sets `window.__PWA__.updated = true` and dispatches `mc-sw-updated`. The first worker claiming an uncontrolled page is not an update.

## 3. data/live.json (fetch_live.cjs output)
All numeric strings from the API are converted to numbers. Prices stay in tenths (integers). Ids are FPL element ids. No `ep_this`/`ep_next` anywhere in the file (the banned-field invariant greps for them).
```
{
  "fetched_at": "2026-09-11T06:02:00Z",          // ISO, UTC
  "players_checked_at": "2026-09-12T06:02:00Z",  // optional; in-play ownership/status check, never replaces fetched_at
  "source": "fantasy.premierleague.com/api + draft.premierleague.com/api",
  "next_event": 4, "current_event": 3, "total_players": 10663216,
  "events": [{ "id","name","deadline_time","is_current","is_next","finished","average_entry_score" }],
  "teams":  [{ "id","short_name","name" }],
  "elements": [{ "id","code","web_name","team","element_type","now_cost","cost_change_event","cost_change_start",
                 "selected_by_percent" (number),"status","news","chance" (null|0..100 = chance_of_playing_next_round),
                 "total_points","minutes","starts","xg","xa","xgc","dc","bps","ict","form","goals","assists","cs","gc",
                 "bonus","yc","rc","og","pen_miss","pen_save","saves","transfers_in_event","transfers_out_event" }],
  "fixtures": [{ "id","event","team_h","team_a","team_h_difficulty","team_a_difficulty","finished","started",
                 "kickoff_time","team_h_score","team_a_score" }],           // all events, from fixtures/ (no ?event)
  "gw": { "1": { "elements": { "<id>": [min,starts,pts,xg,xa,xgc,dc,bps,ict,goals,assists,cs,gc,bonus,yc,rc,og,pen_miss,pen_save,saves] },
                 "fixture_xg": { "<fixtureId>": { "h": xG_home_players_sum, "a": xG_away_players_sum } } },
          "2": …, "3": … },                                                   // finished events only; elements with 0 minutes omitted
  "entry": { "id","name","summary_overall_points","summary_overall_rank","summary_event_points","current_event",
             "last_deadline_bank","last_deadline_value","last_deadline_total_transfers" },
  "history": { "current": [ {event,points,total_points,rank,overall_rank,bank,value,event_transfers,event_transfers_cost,points_on_bench} ],
               "chips": [ {name,event} ] },
  "picks": { "<gw>": { "active_chip", "picks": [ {element,position,multiplier,is_captain,is_vice_captain} ] } },   // GW1..current
  "ft_available": 3,                                   // derived: 1 + banked unused (cap 5); GW1 excluded; hits subtract
  "leagues": [ { "id","name","size","rank","last_rank",
                 "standings": [ {entry,entry_name,total,rank} ] } ],        // the six winnable leagues, ids in §4; no manager's name (data/scrub.cjs)
  "survivor": { "id": 817455, "members": [ { "entry": 123, "gws": [[event, points, hitCost], ...] } ] },   // E-186, ids and scores only; absent until a refresh writes it
  "matchupFeed": { "at", "event", "me": {entry, team}, "window": {from, to}, "requests", "warnings": [],   // E-259 (§16); absent before the
                   "h2h":  [ {id, name, rows: [Row]} | {id, name, rows: [], why} ],                     // first refresh that reads it,
                   "cups": [ {league, classic, name, rows: [Row]} ],                                    // { "at", "why" } when it failed
                   "cupStatus": {start, stop, qualifying, type, qualification_event, qualification_state, qualification_rank, qualification_numbers},
                   "opponents": { "<entryId>": {event, active_chip, picks, prevEvent?, prevPicks?, gws?, chips?} } },   // rivals' record shape,
                   // only for opponents from next_event to three weeks on that "rivals" does not already carry. An h2h league whose
                   // fixture pages were not read whole carries no rows and a non-empty why (§16), never part of its rows.
                   // Row (head-to-head): {event, opp, team, bye, ko, koName, done, mine, theirs, result}; (cup): round in place of ko and koName.
                   // opp is an entry id, or null for the league's average; result "W" | "D" | "L" | null, never "D" in a cup;
                   // mine and theirs only when done. Team names kept whole to 80 characters, without U+FFFD; never a manager's name.
  "rivals": { "<entryId>": { "event": 3, "active_chip": null, "picks": [ {element,is_captain,multiplier,position} ],
                             "gws": [ [event, points, event_transfers_cost] ], "chips": [ {name, event} ] } },   // every rival in those leagues;
                             // gws and chips (15 Oct 2026) come from entry/{id}/history/ and are absent when that call failed
  "draft": { "game": { current_event, next_event, waivers_processed }, 
             "events": [ {id,deadline_time,waivers_time,trades_time} ],
             "scoring": { …settings.scoring verbatim… }, "squad": { …settings.squad verbatim… },
             "elements": [ {id, code, web_name, team, element_type, status, chance, news, starts, minutes, total_points} ],   // draft ids differ from classic ids: join on code
             "league_id": null,                         // unknown until the manager supplies it

             // The league half. Every field below is ALWAYS present; all of them are empty
             // while league_id is null, so the app takes one code path either way.
             "league":   { id, name, scoring, size, draft_status, trades, transaction_mode } | null,
             "entries":  [ {leagueEntryId, entryId, name, waiverPick} ],   // no manager's name or initials (data/draft_league.cjs)
             "ownership":[ {code, owner, status, owned} ],        // KEYED BY CODE; owner is a
                                                                  // leagueEntryId or null; status
                                                                  // is the league element-status
                                                                  // ("a" claimable), NOT fitness
             "rosters":  { "<leagueEntryId>": [codes…] },         // fifteen codes per team
             "freeAgents": [ codes… ],                            // owner null AND status "a"
             "matches":  [ {event, finished, started, entry1, points1, entry2, points2, winner} ],
             "standings":[ {leagueEntry, rank, lastRank, played, won, drawn, lost,
                            pointsFor, pointsAgainst, total} ],
             "picks":    { "<leagueEntryId>": {event, codes[], xi[], bench[]} },   // one event
             "me":       { leagueEntryId, entryId, via } | null,  // via: "entry id", the only match made (no name is stored)
             "unjoined": 0,          // element-status rows whose draft element id is not in the
                                     // draft bootstrap (the game can add a player between pulls)
             "unmappedOwners": 0,    // owners the league does not list
             "counts":   { entries, owned, unowned, freeAgents, unjoined, unmappedOwners } }
}
```
**`element_status[].owner` is an ENTRY id, not a league-entry id** (ERRORS.md E-063, checked
against two public leagues). `data/draft_league.cjs` translates it once, so every id in the
block above is a league-entry id and nothing downstream has to know.

`fetch_live.cjs` takes the league from `--draft-league <id|url|entry id>` or from
`state/kwezi.json` `draft.league_id` / `draft.entry_id` / `draft.league_input`. A bare number
is tried as a league first and then as an entry (`entry/{id}/public` → `league_set`). With no
league id the fetcher writes the block above with every league field empty.
Winnable league ids (T0, entry/3546875 on 11 Sep 2026): 1314671 Forecast to Glory (8) · 1683215 Nineteen45 (11) · 26474 Marvelous Matchups (17) · 512557 Champions League Mini (23) · 989793 Gentlemen's Sport Bar (24) · 512550 Champions League!! 2026/27 (28).

## 4. data/weekly.js (the WEEKLY STRATEGY ENGINE block)
One statement: `const WEEKLY = {…};` — decisions only, never model outputs (the engine recomputes numbers live). Element ids for classic, `code`s for draft.
```
const WEEKLY = {
  version: 89, gw: 6, written: "2026-09-26", source: "src/engine.js on data/live.json fetched <ISO>",
  // v89: a plan that is replaced records what it replaced. `superseded` carries the previous
  // version, gameweek, plan and what actually happened, so an unplayed recommendation is not
  // quietly deleted from the record.
  superseded: { version, gw, plan, what, outcome, measured, evidence },
  classic: {
    plan: "wildcard",                                   // "wildcard" | "transfers" | "hold"
    wildcard15: [411,124,115,330,391,388,94,98,229,572,428,68,350,316,379],
    locks: [411],                                       // v89: the convergent players (rivalOwn ≥ 0.60)
                                                        // the written fifteen keeps on purpose. The ONLY
                                                        // exemption rule C1.6 takes; smoke_wk reads it.
    captain: 124, vice: 94,                             // the armband the app prints (C1 rule 2, then any Solio Analytics tie-break, E-236)
    plan_captain: 124, plan_vice: 94,                   // the solver's own, for the record
    second_view: { gw, usable, why, taken: [{ kind, chosen, instead }] },   // E-236; ids here, player codes in draft
    fallback: { moves: [{out:175,in:115},{out:212,in:127},{out:552,in:316}], captain: 411, vice: 12 },
                                                        // fallback.captain is the captain of the FALLBACK
                                                        // eleven and may differ from classic.captain (E-083)
    chip: "wildcard", notes: [...],
    // E-180 (22 Oct 2026): the first week may be a transfer week (plan "transfers"). `wildcard15` is then the fifteen
    // AFTER the week's transfers (the name is kept for the readers); the wildcard rules (every one of the fifteen fit,
    // B3) bind only plan "wildcard"; in a transfer week only the buys, captain and vice must be fit, and `fallback` is
    // the plan's own week. The week's ledger, replayed from the rules (plan.json replay), never the solver's fields:
    transfers: [{out, in}], hits: <count>, ft_before: <n>, ft_after: <n>, bank_after: <tenths>,
    manager_choice: "wildcard GW19" | null,           // plan.json plan.managerChoice (E-179)
    why: [...]                                          // v89: one line per number that drives the plan,
                                                        // each reproducible from a named engine function
  },
  draft: {
    pool: "assumed" | "api",                            // v89: where the `in` side came from. With no
    pool_note: "…",                                     // league id the pool cannot be seen, so the ins
                                                        // are the engine's best replacements over the
                                                        // whole list and say so in both fields.
    claims: [ {out:<code>, in:<code>, why:"…"}, … in claim order … ],
                                                        // 21 Nov 2026 (E-203): after the week's waiver run
                                                        // claims holds only the free agents to sign now, in
                                                        // order, each why saying "sign now", and the block adds
    next_run: { gw, waivers: "<ISO>", place_min, place_max,// the next waiver run (null after the re-draft): its
      order_after, place_known, of,                     // time, the manager's place as the range the table after
      claims: [ {out:<code>, in:<code>, why:"…"}, … ] },// GW order_after allows (E-205: this league orders each
                                                        // run by that table, bottom first, so today's waiver_pick
                                                        // is last run's order; exact once that gameweek is played)
                                                        // and the locked players worth a claim. Absent before the run.
    xi: { formation: "3-5-2", gk: <code>, def: [...], mid: [...], fwd: [...] },   // the field roster's eleven after any tie-break (E-236)
    second_view: { gw, usable, why, taken: [{ kind, chosen, instead }] },
    watchlist: [ …codes with three starts… ]
  },
  chips: { set1_expires_gw: 19, planned: [{set,chip,gw}], rule: "…", chips_from_gw: 13, wc1_gw: 19, note: "…" },
                                                        // E-181: the manager's own window (no chip before GW13,
                                                        // Wildcard 1 GW19), kept apart from the game's set windows
  tournament: { leader: "player_xg", transitions: 4, promote_at_gw: 6 },
  timing: { now_vs_later: { by_gw19, by_gw38, breakeven_double_gw17, breakeven_later_value } }
  // timing is a note recomputed by the engine every render. `breakeven_double_gw17` is null when
  // the fixture list carries no double gameweek to price; `breakeven_later_value` (v89) is what a
  // later window would have to be worth for waiting to break even.
};
```
Nothing in this block is asserted as an invariant by a suite: the numbers in the comments are dated
observations and the suites recompute them (E-084). What IS asserted: every id resolves, the written
fifteen is `legal15` inside the selling value and carries no flagged player, every buy is unflagged
and under the convergence gate unless it is in `locks`, and each path's own captain and vice are in
that path's eleven.

## 5. Engine API (src/engine.js) — required names
Top-level `function` declarations only (mc_full extracts every top-level function). No React, no DOM, no `Date.now()` inside pure functions (pass `now` in). Deterministic RNG for Monte Carlo (`mulberry32(seed)`). Last lines:
```
if (typeof module !== "undefined" && module.exports) { module.exports = { legal15, legalXI, … every function … }; }
```
Required functions (signatures in the file header comment; these names are asserted by the suites):
- Constraints: `legal15(ids, els)` → `{ok, reasons[]}`; `legalXI(ids, els)` → `{ok, reasons[]}`; `formationOf(ids, els)`; `clubCounts(ids, els)`.
- xP (E1): `shrunkPps(el)`, `pStart(el, gwStats)`, `fxMult(fixture, teamId, TS)` (takes a fixture object), `xp1(el, ctx)`, `xp5(el, ctx)` — worked example must give 5.23 / 0.875 / 16.3 (±0.05).
- Strength (E2): `teamStrength(live)` → `{TS: {teamId:{att,def,g,xgf,xga}}, TS_GOALS: {...}, Lbar}`; `tsXg(t,o,home,TS)`, `tsMult(t,o,home,TS)`, `tsPcs(t,o,home,TS)`; `overUnderTags(live)`; `runAvg(teamId, fixtures, n)` → FDR 1–5 (comparison panel only).
- Rivals (E3): `rivalOwn(live)` → `{leagueId:{elementId:share}}`; `capShare(live)`; `classify(el, ctx)` → "EDGE"|"SHARED"|"DEAD"|"NEUTRAL"; `convergenceRisk(elementId, ctx)` → `{risk:boolean, max:number, league}`.
- Decisions (C1–C5): `captainPick(xiIds, ctx)` → `{capId, viceId, table[]}` (flagged excluded); `bestXI(ids, ctx)` → `{ids, capId, viceId, formation, score}`; `benchOrder(squadIds, xiIds, ctx)` → ordered bench ids (GKP separate); `sellCandidates(squad, ctx)`; `transferProtocol(state, ctx)` → `{moves[], captain, vice, value, margin, confidence:"HIGH"|"MED"|"LOW"|"hold", hits}`; `wildcardSolver(ctx, opts)` → `{ids, xi, cost, bank, score, model, steps, spend}`; `wildcardOptions(ctx, opts)` → `{pure, locked, written, locks, deltas, budget, note}` (the three priced answers to the C1.6 conflict: the rule-pure solve, the same solve with the written fifteen's convergent players locked in, and the written fifteen itself — all scored under one objective; it changes neither the solver default nor rule C1.6); `wildcardTiming(ctx)` → grid; `chipWindows(live)` → `{doubles[], blanks[], recommendation}`; `draftWaivers(state, ctx)` → ordered claims, each carrying `pool:"api"|"assumed"` and `roster:"api"|"saved"|"none"`; `watchlistAudit(codes, ctx)` → `{keep[], drop[]}`; `draftXI(codes, ctx, opts?)` → the C5 head-to-head eleven (`lean`, `tilted`, `h2h`, `note`).
- Draft league (C5 · F2): `draftLeagueInput(text)` → `{ok, kind:"league"|"entry"|"unknown", id, note}`; `draftOwnership(ctx)`; `draftPool(ctx, opts?)` (free agents only, ranked by EV, `eligible` = the three-start rule); `draftRosterOf(leagueEntryId, ctx)`; `draftRivalRosters(ctx)`; `waiverOrder(ctx)`; `h2hOpponent(ctx, gw)`; `draftRoster(state, ctx)`; `draftXIBase(codes, ctx, valueOf?)`; `playerSpread(el, ctx, iters, seed)`; `distStats(list)`; `mcDraftXI(ids, bench, ctx, iters, seed)` (no captain, draft scoring); `mcH2H(myIds, myBench, oppIds, oppBench, ctx, iters, seed)` (both elevens over shared fixture draws); `h2hProjection(ctx, opts?)`.
- Squad/state: `sanitiseState(raw)` (cap 15, dedupe on id, never throws); `detectSquadChange(stateSquadIds, picks)` → `{changed:boolean, added[], removed[], block:boolean}`; `ftAvailable(history, currentEvent)`; `sellPrice(now, purchase)`; `bankAfter(state, moves, els)` (tenths, raw).
- The fifteen he owns (E-245): `ownedPicks(live, gw)` → `{ok:boolean, gw, from, picks[], bank, value}`. `gw` is the week whose fifteen he holds for the next deadline: `picks[gw]`'s own in every week except the one after a Free Hit, where the walk goes back past every week whose picks carry `active_chip "freehit"` or that `history.chips` records as a Free Hit. `from` is the Free Hit week it walked back from (null when it did not walk). `bank` and `value` are that week's history row's. It fails closed: `ok:false` with `picks: []` when the week behind a Free Hit is missing, or the Free Hit is the season's first week. `rivalHeldPicks(r)` → a rival's `prevPicks` when his `active_chip` is `"freehit"` and it holds at least eleven, else his `picks`. `buildCtx` sets `ctx.ownPicks` (the owned fifteen's picks), `ctx.revert` (`{from, to}` the week after a Free Hit, else `null`) and `ctx.savedIsFreeHit` (the saved fifteen is exactly the Free Hit week's own); `ctx.picks` stays the published week's fifteen, which the reviews of that week read. The free-transfer count has three homes that must agree on any history (E-246): `ftAvailable` here, `ftLedger` in `pipeline/bake.js` and `deriveFt` in `data/fetch_live.cjs`; a wildcard or Free Hit week keeps the count exactly as it was (E-099).
- MC (E4): `simPlayer(el, ctx, rng)` (may be negative); `mcSquad(ids, capId, ctx, iters, seed)` → `{mean, sd, q10, q50, q90}`; `mcLeague(…)` → direction + rank band, never a raw P(win) when data < 8 GWs; `chipRegret(…)` → `{regretUse, …}`.
- Tournament (E5): `tournament(live)` → `{models:[{key,name,spearman,mae,maeRaw,perTransition[],transitions,wins,holdout,gate,promotable}], leader, decidable:boolean, promotable:boolean, transitions, transitionWinners[], note}` with the **nine** named models — the eight of E5 plus `player_xg` (F5, added v88). **`decidable`** is the transition-count half of the gate: enough transitions exist for the gate to be DECIDED (`transitions >= TOURNAMENT_PROMOTE_AT`). It says nothing about any model passing. **`promotable`** means what the word reads as: at least one model's own gate is open (`models.some(m => m.promotable)`). Until v88 the second name carried the first meaning and the Lab panel printed "Promotable: yes" over a table in which nothing was promotable (E-086). Each model's own `gate` is `promotionGate(…)` and its `promotable` is that gate's verdict.
- Promotion gate (CLAUDE.md J): `promotionGate({transitions, wins, holdout, challenger, incumbent})` → `{promotable, transitions, wins, holdout, need, needHoldout, transitionsOk, winsOk, holdoutOk, reasons[], note}`. `TOURNAMENT_PROMOTE_AT` is 3 and `PROMOTION_HOLDOUT_WEEKS` is 2. **One function, used by the model tournament and by the minutes walk-forward** — a challenger may never be promoted through a second door.
- Calibration (F4): `logistic(z)` → [0,1] (NaN answers 0.5); `solveLinear(A,b)` → vector or null; `fitLogistic(X, y, opts?)` → `{ok, beta[], n, k, iters, converged, ridge, logLik, baseRate, note}` (ridge IRLS, the design matrix carries its own intercept); `brier(pred, out)` → `{brier, n, baseRate, baseBrier, skill, ok}`; `reliability(pred, out, bins?)` → `{bins:[{lo,hi,n,meanPred,meanOutcome,gap}], n, baseRate, maxGap, ok}`.
- Minutes model (F4, a challenger — it drives nothing): `minutesPanel(live)`; `minutesFeatureVector(hist, gw, deadlines)` → the `MINUTES_FEATURES` vector `[1, starts_last3, minutes_trend3, minutes_rate, days_since_last_start]`, every term bounded; `minutesRowsFor(live, gw, panel?)` → `{X, y, ids, seenFlag, n, seen, baseRate, note}` built from gameweeks **strictly before** `gw`; `minutesFit(live, uptoGw, opts?)` → `{ok, beta[], rows, gws[], terms[], …}`; `ctxMinutesFit(ctx, opts?)`; `minutesModel(el, ctx, opts?)` → `{p, pModel, pIncumbent, flagFactor, fitted, driving:false, driver:"pStart", features, terms[], fit, note}`; `truncateLive(live, uptoGw)`; `minutesWalkForward(live, opts?)` → `{folds[], comparable, wins, holdout, incumbent, challengerScore, gate, note}`. `terms` always declares `flag` (applied, not fitted — the snapshot has one status per player, not one per gameweek) and `european_load` (`available:false` — the fixture list is the Premier League list).
- Player xG (F5, the ninth challenger; E6 bars it from driving): `playerXg(el, ctx, opts?)` → `{xp, xpPerFixture, p, lambda, lambdaAssist, mult, att, def, xg90, xa90, fixtures, components, opponents[], note}`; `playerXgPredict(acc, prior, type, scoringRow, fixtures, TSprev)` (the same shape inside the walk-forward, from accumulators only); `strengthFromCounts(counts)` → `{TS, Lbar}`.
- Chips on the real calendar (F8): `eventMult(teamId, ctx, event)`; `xpEvent(el, ctx, event)`; `bestElevenForEvent(ctx, event, ids?)` → `{ids, score, formation, ok, pool, note}` (**no budget and no club cap — an upper bound, and it says so**); `chipValue(chip, event, ctx, opts?)` → `{chip, event, value, basis, detail, ok}`; `chipSolver(ctx, opts?)` → `{ok, doubles[], blanks[], confirmed, used[], candidates[], plan[], total, sets[], considered, windowNote, note, reasons[]}`. `CHIP_SETS` is `[{set:1,from:1,to:19},{set:2,from:20,to:38}]`; the two sets are solved **jointly**: one use per chip per set, inside that set's expiry, never two chips in one gameweek, and an explicit “no window is confirmed yet” when the fixture list carries no double and no blank.
- Refresh (D4): `parseJson(text)`; `pickText(contentBlocks)`; `refreshRequest(cfg)` builds the request body (model+tool pairing from `REFRESH_PAIRS`); `applyRefresh(state, parsed)` returns a new state or throws (never mutates on failure).
- Scoring (B1): `SCORING` table by position; `pointsFor(statsRow, elementType)` (FWD never CS; GKP never DefCon).

## 6. state/kwezi.json (exported app state; `sanitiseState` accepts exactly this)
```
{ "version": 89, "exported_at": ISO, "entry": 3546875,
  "squad": [ {"id": 496, "purchase": 45} … 15 ], "bank": 16, "ft": 4, "value": 999,
  "confirmed_gw": 5,                                     // last GW whose picks the manager confirmed (D3 block clears when equal to live)
  "leagues": [1314671,1683215,26474,512557,989793,512550],
  "draft": { "league_id": null, "entry_id": null, "league_input": "…"?, "roster": [codes…], "watchlist": [codes…] },
  "ui": { "mode": "simple", "tab": "command", "open": {}, "reveals": {} },
  "ledger": [ {gw, type, pick, alt, xp_pick, xp_alt, outcome, regret} ],
  "refresh": { "pair": "sonnet46", "last": null },
  "market": { "6": { "ARS": { "xg": 1.85 } } },          // v110 D0: the Odds tab's overrides — gameweek 1–38 → team short name (the engine's teamNames, passed as sanitiseState(raw, { teams }); without it a three-letter capital name) → finite xg 0.2–5; anything else dropped, capped at 200; applied by App through MCEngine setMarket
  "done": { "6:claims": true },                           // v110 D1: the Command tab's checklist ticks — "<gameweek 1–38>:<item, 2–12 lower-case letters>" → true only (an untick deletes the key); anything else dropped, capped at 100; written by App's on.done(key)
  "notes": { … }                                         // v89, NOT imported: see below
}
```
`sanitiseState` keeps exactly the fields above and drops everything else, so a field this file
carries and that list does not never reaches the app.

**`squad[].purchase`** is the price paid, in tenths. For a player held since GW1 it is
`now_cost − cost_change_start`, which is exact. For one bought later the public API will not
itemise the price without a login, so it is derived from the constraint the history does give:
with one transfer and no hit, `bank_after − bank_before === sell(out) − buy(in)` exactly. A derived
price is stated as derived, with its working, and is never presented as read.

**`notes`** (v89) is a record carried by the file and **not imported**: the derivation of every
number above, written so a human can check it against the snapshot. It exists because the state
file is the state of record in git and a number without its working is not checkable. Nothing reads
it at runtime, and `notes.read_by_the_app` is `false` to say so in the file itself.

**`ledger`** (roadmap F6) is the decision ledger, eight fields fixed by `sanitiseState`:
- `gw` — the gameweek the decision was made for; it must be a gameweek `history.current` has played.
- `type` — `"chip" | "transfer" | "captain" | "xi"`.
- `pick` — what the app recommended (an element id, or a label of up to 40 characters).
- `alt` — what the manager actually did.
- `xp_pick` / `xp_alt` — the **ex-ante** expectation, and only where one was recorded at the time.
  `0` means "no ex-ante figure was recorded", not "an expectation of zero". They are never
  rebuilt from a later snapshot: one price, one status and one cumulative stat line per player
  means any such rebuild reads the gameweek it is predicting (E-069).
- `outcome` — the realised squad points of that gameweek as played (T0, `history.current[].points`).
- `regret` — the **marginal** squad points the recommendation would have ADDED. Positive means
  ignoring the app cost that many points; negative means the manager's own call was better; `null`
  means the app had no recommendation of record. Counterfactual squads were never played and so
  have no played eleven: they are scored on the hindsight-optimal legal eleven with the recommended
  captain doubled, which makes a squad-level `regret` an **upper bound**, and the `xi` row for the
  same gameweek isolates the eleven-and-bench part on the same basis so the two net.
Every `regret` is recomputed from the snapshot's own `gw[<n>]` rows by
`qa/unit_engine.cjs` "LIVE-LEDGER-the-captain-and-xi-regrets-recompute-from-the-event-live-rows",
so a typed number cannot survive in this file.

## 7. UI contract (src/ui.jsx)
- Root `<div className="mc-root">` carries exactly 21 colour tokens as CSS custom properties: `--bg --bg2 --bg3 --line --text --dim --mute --grn --grn2 --pnk --pnk2 --amb --cyn --blu --pur --wht --shadow --focus --ok --warn --err`. Markup uses `var(--…)` only; **0 hex literals** in any `style`/`className` markup (hex may appear only inside the token definitions in the one `<style>` block).
- Class names the gates measure: `.btn` (≥44px tall) `.btn-sm` (≥32) `.btn-ic` (≥44×44, the header ↻ and ⋯) `.tabi` (≥52 tall, ≥28 wide) `.sec-h` (≥48) `.menu-i` (≥44) `.inp` (≥44 tall, text ≥16px) `.row` (≥38) `.reveal` (≥44) `.refbar` `.gwbar` `.note` `.landing` `.reveal` `.section` `.boundary`.
- Seven equal-width icon tabs in this order, with `data-tab` values: `command · plan · squad · rivals · draft · chips · lab`.
- v110 D0 (27 Sep 2026) supersedes the line above: **nine** equal-width tabs, `command · plan · squad · rivals · draft · chips · odds · review · lab` (`odds` → `TabOdds`, primary `od-next`; `review` → `TabReview`, primary `rw-classic`; both in `src/mc_ui.jsx`), labels at 11px above 380px and icon-only at 380px and below with the name in `aria-label` (CLAUDE.md Part G); every tab and the landing card receive `mc = { MC, PLAN, PRE, E }`, `E = MCEngine.create(MC)` made once in App.
- Lab tab sections: `lab-data` (primary, open) · `lab-refresh` · `lab-tour` · **`lab-minutes`** · `lab-ts` · `lab-ledger` · `lab-export` · `lab-import` · **`lab-device`** · `lab-guide` · `lab-gloss`. `lab-device` ("This device", closed on first paint, so it adds two words to Lab's first paint and nothing more) is the on-device readout of IOS27-15: `DeviceReadout`, read when the section opens and again on a resize or turn, never typed (see "Device readout" below). `lab-minutes` is the F4 caveat panel: it names the model that is driving P(start) today, prints both Brier scores per walk-forward transition against the engine's own figures, carries the reliability curve behind `lab-min-rel` and the fitted and unfitted terms behind `lab-min-terms`, and states the gate and what would open it. Reveals: `lab-tour-chart`, `lab-min-rel`, `lab-min-terms`.
- Chips tab sections: `ch-now` (primary, open) · **`ch-solver`** · `ch-regret`. `ch-solver` is the F8 panel: both set expiries, the confirmed windows, the joint plan with each assignment's value, and an explicit “no window is confirmed yet” when there is none — which is the truth on the shipped snapshot. Reveal: `ch-solver-how`.
- Draft tab sections: `df-waivers` (primary, open) · `df-pool` · `df-h2h` · `df-xi` · `df-watch` · `df-league`. With a league id `df-waivers` leads with claims from the real pool and puts the written ones behind the `df-written` reveal; without one it keeps the written claims, the honest "free agents cannot be listed without the draft league id" notice and the `df-eng` reveal. The league control accepts an address, a league id or an entry id and shows what it read. Each tab button has `data-testid="tab-<name>"` and an `aria-label`.
- Header: `<h1 data-testid="title">`, `.status` line (GW, deadline, FT, bank, version; while a refresh or a check is in flight the bank and the version give way to **"Refreshing…"**, so progress is never carried by the `.refbar` animation alone, which stops under Reduce Motion, and the line stays on one row at 390), `button[data-testid="refresh"]` (↻, `aria-label` "Refresh player data" in the artifact and "Check for new data" in the dist build), `button[data-testid="menu"]` (⋯) opening `.menu` with 2 mode items (`.menu-i[data-mode="simple"|"full"]`) + 4 more (`guide`, `glossary`, `export`, `import`).
- Module-level components with props: `Section({id,title,open,onToggle,children})` (header `.sec-h`, body hidden unless open), `Reveal({id,label,open,onToggle,children})` (`▸` label), `GwActionCard({plan, ctx, mode})` — the landing card, shared by both modes, `<110` visible words, ≤4 panels, decision only; `Boundary` (error boundary rendering `.boundary`), `StoreNotes`, `Announcer({text})` (the one `role="status"` region) and `DeviceReadout({mode, onCopy})`. No components defined inside `App`.
- Persistence: `ui` (mode, tab, open sections, reveals) and `state` (§6) saved through `store` = `{get(key), set(key, value)}` async over `window.storage` (artifact: `await window.storage.get(key)` → `{value}`|null; `set(key, text)`), falling back to `localStorage`. Keys: `mc_state`, `mc_ui`. Reload reopens the saved tab.
  **Text only (IOS27-04).** `set` writes `JSON.stringify(value)`; `get` parses a string `value` with a guard (an unreadable value, or one that is not an object, reads as `null`, so the app reseeds instead of crashing) and still accepts an object, so anything an older build saved keeps loading. Writes are queued, so results arrive in the order the writes were made. `store.set` resolves `{ ok, reason, mode }` and never rejects. **The first save of `mc_ui` is read back and compared** (no new storage key): `mode` becomes `"artifact"` (the host's own `window.storage`), `"local"` (`localStorage`, directly or through the dist shim) or `"none"` (the copy did not come back, or the first write failed); while it is `"none"` each later save is read back again, so a store that recovers is noticed. `data-store` on `.mc-root` carries it (`pending` until the first save is read back).
  **Notes (`StoreNotes`, module level, above every view inside `.wrap`).** Mode `"none"`: `.note-w` **"This copy is not saving on this device. Export before you close it."** A failed write in any other mode: `.note-w` **"Last change not saved (<reason>). Export now."**, the reason short and in words (`storage is full`, `storage is blocked here`, else the error's own message, 60 characters at most), cleared by the next good write of that key; the two never show together. A newer build waiting: a `.btn.upd` button **"New build ready. Tap to reload."**, which posts `SKIP_WAITING` to a waiting worker and reloads on its `controllerchange` (or after two seconds), or reloads at once with none waiting; the state is saved on every change, so the reload loses nothing. First launch as an installed app with nothing saved in the dist build (`runsAsApp()` and `store.get(mc_state)` empty and the state not yet imported): a `.btn.upd` button **"New here? Import the export from Safari."** on the landing, which opens Lab, Import. The notes count toward the landing's 110 words while they show.
  **`navigator.storage.persist()`** is called once, after the first save that was read back in mode `"local"`, where it exists; nothing else calls it.
  **Host and mode without the user agent (IOS27-10).** `hostIsDist()` = `window.storage.__shim` is set; `runsAsApp()` = `matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches` or `navigator.standalone === true` (iOS reports fullscreen where a manifest says standalone, WebKit bug 264218, and `toolbar.visible` now returns a static value, so neither the bare standalone query nor `toolbar.visible` is used). `navigator.userAgent` is never read (a static gate in qa/ios.cjs).
- Modes: `simple` = landing card + status only; `full` = tabs. Both render `GwActionCard` first.
- LIVE: when `now` is between the current deadline and the last fixture finishing, transfer panels are hidden and the landing shows live points.
- D3 block: when `detectSquadChange` says `block`, every recommendation panel shows the `.block` notice with the added/removed players and a confirm button; nothing else is recommended.
  The guard compares the saved fifteen with `ctx.ownPicks`, never with a Free Hit week's picks (E-245). The confirmed override (`state.confirmed_gw >= current_event`) is not honoured when `ctx.savedIsFreeHit`: there the block stands and Confirm saves the owned fifteen with the bank and value of the week he went back to. The Squad panel carries one line the week after a Free Hit: "After the GW<from> Free Hit: back to the GW<to> fifteen and its bank".
- Refresh: `button[data-testid="refresh"]` → `.refbar` visible while pending; success replaces `LIVE`-derived state; failure shows `.err` with the first 140 chars of the real message and leaves state unchanged. Retry with backoff only on 429/5xx/timeout/network. **In the artifact only.** The D4 request needs the artifact's keyless proxy, so **in the dist build (`window.storage.__shim` set) ↻ and Lab's refresh button send no request to api.anthropic.com**: they ask the server for a newer build (`registration.update()`, which requests `sw.js`) and, with no worker to ask (file://, an engine without service workers), reload the page. A newer build found: the "New build ready" note. Nothing newer: a `.note` "Nothing newer: this is the latest build, with the snapshot taken <day hh:mm> SAST." for eight seconds (Lab shows it in its own section). A server that does not answer in 15 seconds, or an update that fails: `.err` "Could not check for a newer build: <reason>". Lab's refresh section in the dist build drops the model select.
  **Outcomes are spoken (IOS27-11).** One `Announcer` (`div.vh[role="status"][data-testid="announce"]`) is mounted for good as the first child of `.mc-root` after the style block, never keyed, and only its text changes. When a refresh settles, in the effect that runs after `.refbar` has left the DOM, `refreshMessage(err, dist, okMsg, gw)` builds the sentence from the game week the app is on: **"Refreshed, GW<next_event> data"** (artifact success), **"Refresh failed: <first 60 characters of the reason>"** (either build), and in the dist build **"Nothing newer. GW<next_event> data is the latest."** or **"A newer build was found."**; 80 characters at most. Where `document.body.ariaNotify` is a function (Safari 27) it is called once and the region stays empty; otherwise the region carries the text. Exactly one path speaks. The region is cleared when the next refresh starts, so an outcome that repeats is still a change. `.vh` is the class that keeps a node in the accessibility tree and off the screen (`clip`, 1px, no colour). No other element in the app has a live role.
  **Where a jump lands (IOS27-08).** `goTab` and `jump` bump one `nav` counter in the same batch as the tab change, and one layout effect (after the new view has drawn, before it paints) calls `landOn(id)`: no id (a tab switch, including a tap on the tab already open) is `window.scrollTo(0, 0)`, so the first section sits just under the tab strip; an id (menu → Guide, Glossary, Export, Import) is `scrollIntoView({block: "start"})` on `[data-section=id]` and then `.sec-h.focus({preventScroll: true})`. `.section{scroll-margin-top:calc(73px + var(--sat))}` (the strip is 65px: 6 + 52 + 6 + its 1px edge; 8px to spare) keeps the section clear of the pinned strip and of the status-bar inset. Window scrolling only, nothing scrolls on the first render, so a reload keeps the position the browser restored. Where `scroll-margin` is ignored the section lands under the strip by at most its height; where `preventScroll` is ignored the header is already in view.
- Copy: SA English, no hyperlinks, no "pre-season" language, labels read `GW4` from `LIVE.next_event`, never hard-coded.
- `prefers-reduced-motion` disables transitions and animations and the press scale: every interactive element has `:active{transform:scale(.97)}`, and inside the media query each of those selectors has a `transform:none` twin of equal or higher specificity (`.mc-root button:active` is matched by `.mc-root button:active`, the classes by `.mc-root .btn:active` and its siblings; the shorter `.btn:active` loses) with the press shown as a `--line` background instead.
- Type floor 11px everywhere (measured on every visible element); form controls (`input`, `select`, `textarea`, all `.inp`) 16px or more, and the viewport meta carries no maximum-scale or user-scalable.
- Safe area: four custom properties on `:root` (never on `.mc-root`): `--sat --sar --sab --sal` = `env(safe-area-inset-top|right|bottom|left, 0px)`. `.hdr`, `.tabs`, `.wrap`, `.menu` and `.mc-root` consume them (`.tabs{top:var(--sat)}`, `.menu{top:calc(70px + var(--sat));right:max(10px,var(--sar))}`, `.mc-root{padding-bottom:calc(44px + var(--sab))}`), `.mc-root::before` is the fixed status-bar band painted `var(--bg2)`, and the root's height is `min-height:100vh;min-height:100svh` (the same pair on the shell's `#root`).
- Increase Contrast: one `@media (prefers-contrast: more){.mc-root{…}}` block in the same `<style>` redefines `--dim`, `--mute` and `--line` (names from the 21 only; hex allowed there, as in the base token block, and nowhere else). Under forced colours `.reveal`, `.sec-h` and `.menu-i` draw a 1px inside outline so every control keeps an edge.
- Tap feedback: `.mc-root{-webkit-tap-highlight-color:transparent}`; `.tabi .btn .btn-sm .btn-ic .sec-h .menu-i .reveal` carry `-webkit-user-select:none;user-select:none;-webkit-touch-callout:none`.
- Export and import (IOS27-14). **Export** (`export-download`) hands the share sheet one file, `new File([json], "mc_state_gw<next_event>.json", {type: "application/json"})`, `navigator.share({files: [f], title: "FPL MC state"})`, when `navigator.share` and `navigator.canShare` exist and `canShare({files: [f]})` is true; the button then reads "Share or save" ("Download" otherwise). `share()` is called in the tap's own tick, because it needs the tap's transient activation. Closing the sheet (`AbortError`) is an answer; any other refusal, and every browser without a sheet for files, falls back to the blob download of the same name (in the tap's own tick when there is no sheet to open). **Import** keeps the paste box and adds `<label class="btn filebtn">Import from a file<input type="file" accept="application/json,.json" data-testid="import-file"></label>`: the label is the 44px control and the real input is laid over it at full size with `opacity:0` (so the tap lands on the input, a screen reader gets a full-size frame, and the label's border is the edge people see; its focus ring is `.filebtn:focus-within`), the file is read with `file.text()` (a `FileReader` before Safari 14) and passed to the same `onImport(text)` the paste box calls, so the same parse, `sanitiseState` and "no squad in that file" error apply; a file over 5 MB or one that cannot be read shows `.err` (`import-file-err`). This is the carry path between a Safari tab and the Home Screen app, which share no storage.
- Keyboard hints (IOS27-19). The draft-league field (`draft-league`) carries `autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"` and no `inputmode` (it takes addresses and numeric ids); Enter does what Save does (nothing when the text is unchanged) and then dismisses the keyboard. The import box (`import-text`) carries `autocapitalize="none" autocorrect="off" spellcheck="false"`; Enter there is a newline.
- Device readout (IOS27-15). `DeviceReadout` prints, as `.kv` rows that can be selected, and copies them as text with `device-copy`: window `innerWidth×innerHeight`, screen, pixel ratio, the four safe-area insets (read from a probe element's padding through `--sat --sar --sab --sal`, so the readout shows what the layout got), which display modes match (`standalone`, `fullscreen`, `browser`, one query each: a diagnostic that decides nothing, unlike `runsAsApp()`), `navigator.standalone`, the storage mode App holds (`artifact`, `local`, `none`, `pending`; anything else reads n/a), `navigator.storage.persisted()` and `estimate()` (asked once), `__PWA__.sw`, whether `ariaNotify`, a share sheet for files and `storage.persist()` exist, and `prefers-contrast`, `prefers-reduced-motion` and `prefers-color-scheme`. Every field is a feature read that answers `n/a` where its API is missing; `navigator.userAgent` is never read. The numbers it prints from a phone replace the placeholder insets in qa/ios.cjs and say which Playwright profile to use.

## 8. QA harness (qa/harness.cjs) and suite output
- `harness.cjs` exports `buildPage({inlineData})` → HTML string (esbuild bundle of the assembled JSX with React from node_modules); `launch()` → Playwright Chromium with `executablePath: "/opt/pw-browsers/chromium"` (the installed browser build is 1194; Playwright 1.63 would otherwise look for 1243 — never run `playwright install`); `open(page, {mode, state, ui, now, mocks})` sets storage before load; `visibleText(page)` (the text a person can see under `.mc-root`, from a walk over its text nodes that skips `<style>`, `<script>`, `[hidden]`, `aria-hidden` subtrees, nodes with no client rects and every unselected `<option>`, IOS27-16: not `innerText`, which Safari 27 changed to keep the text of every option of a select, and not a bare `textContent`) and `visibleWords(page)` (its word count, the number the Part G gates use); `assert(name, cond, detail)` printing `PASS name` / `FAIL name — detail`; `done(suite)` printing `SUITE <name> <pass>/<total>` and exiting 1 on any FAIL. When `/opt/pw-browsers/chromium` does not exist (the CI runner), `launch()` must fall back to Playwright's default Chromium, which `gate.yml` installs with `npx playwright install --with-deps chromium` before the browser suites (ERRORS.md E-027 note).
- `qa/run.sh`: `node --check`-equivalent via esbuild → tdz → build → tdz (built) → verify → validate_live → unit_engine → smoke → smoke_wk → realistic → **components** → buttons → **webkit** → mc_full → mc_all; prints `ALL PASS` only if every suite passed. It takes exactly one optional argument: **`--release`**, which runs `mc_full` at 25000 instead of 3000. **A tag is cut only after a `--release` run** (CLAUDE.md H3): the release count is what found E-035 and E-036, and neither showed at 3000. The last line before the verdict says which mode ran. Any other argument exits 2.
- `qa/components.cjs`: the component OUTPUT suite. Every capitalised top-level function is rendered on its own through `react-dom/server` against the REAL react/recharts/lucide-react, from the shipped snapshot, from four degraded-but-legal contexts, and with the 20 junk kinds in one prop slot at a time. Its ownership map (which component must render which `data-testid`) is scanned out of `app/FPL_Mission_Control.jsx` rather than typed, so a testid added to the app cannot drift away from the suite; the four testids that only a user event can produce are named in `SSR_UNREACHABLE` with the browser suite that clicks each one. Bar: `SUITE components 132/132`.
- `qa/mc_full.cjs`: runs its fuzz loop in a worker thread. The parent watches a SharedArrayBuffer heartbeat and turns a call that does not return inside `MC_WATCHDOG_MS` (10000) into `FAIL mc_full-watchdog — «<function> [<kinds>]»`, with a self-test on a deliberately unbounded worker proving the watchdog fires.
- `qa/mc_all.cjs`: prints the number of distinct universes each invariant ran against and fails below the floor (25 for the expensive invariants, 5 for the rest). Expensive invariants draw from a deep bank refreshed every 24 draws; `MC_DEEP_W=0` restores the pre-v88 behaviour. `verify.sh` needs network (live reconciliation); if the API is unreachable it prints `SKIP live (offline)` for those checks and fails only the invariants.
- Mocking the Anthropic API in tests: `page.route("https://api.anthropic.com/**", …)`. Mock a **400** to test "clears" (500 is retried).
- Mocked time: pass `now` (ISO) and the page sets `window.__NOW__`; the app reads `nowISO()` which prefers `window.__NOW__`.

- `qa/webkit.js` — **Safari-engine acceptance** (the one suite that is not Chromium). Named `.js` rather than `.cjs` because the package has no `"type": "module"`, so `.js` is already CommonJS here, and the sibling fitness project uses the same `qa/webkit.js` name for the same job. It reuses `harness.cjs` for `bundleApp()`, `assert`, `done` and `PAGE_URL`, and carries its own launcher (`playwright.webkit`, no `executablePath`) and its own page shell, because `harness.launch()` is pinned to Chromium and `harness.open()` installs an **in-memory** `window.storage` that `localStorage.clear()` cannot wipe — this suite has to be able to wipe storage for real. Two shells over one bundle: with the `window.storage` shim (the artifact path) and without it (the `localStorage` fallback). Never run `npx playwright install webkit` in the sandbox; the browser is present and its download validation fails.
  **Bar: `SUITE webkit 30/30`, exit 1 on any FAIL.** It covers: boot of `dist/index.html` from a `file://` URL and of the harness page with zero page errors; the seven tabs in full mode and the landing in simple mode with no `.boundary`; the engine-dependent Part G gates re-measured under WebKit (landing < 110 visible words, every tab < 500, the 11px type floor, the nine touch floors (the raised 44s included), form controls at 16px, the header buttons at 44×44 with 12px between them, nine equal-width tabs, no horizontal scroll at 360px and 390px) with every number printed; both storage paths persisting mode, tab and open sections across a reload; export → wipe → import restoring the squad; the refresh error path on a mocked 400 clearing `.refbar` and leaving the state unchanged; the D3 block rendering and clearing on confirm; and 390×844 screenshots of all seven tabs written to `qa/shots/webkit-<tab>.png`.

## 9. Sandbox facts (11 Sep 2026)
Chromium is preinstalled at `/opt/pw-browsers/chromium`; **WebKit 26.6 launches too** (`install-deps webkit` has been run; `npx playwright install webkit` fails its download validation and must not be run). Both FPL APIs reachable through the proxy. GW4 deadline 2026-09-12T12:30:00Z; draft GW4 waivers 2026-09-11T12:30:00Z. Kwezi's GW1–GW3 picks are identical (ids 4,12,31,40,109,165,175,212,259,368,397,411,423,496,552); bank 0; value 1000; no chips used; FT for GW4 = 3. Overall rank 5,081,388 (`entry` summary) / 5,081,590 (`history` GW3). Draft league id unknown.

## 10. The v111 engine module and its analysis layer (added 27 Sep 2026, v110 §5 B)
- `src/mc_engine.js` is the v111 engine as a UMD module: `module.exports = { create, FORMATIONS }` under Node, `window.MCEngine` in a browser. `create(DATA, opts)` returns the engine instance `M` whose names the suites assert: `CFG`, `P`, `RAT`, `calib` (`{ka, kd, rmse, n, weeks}`), `ODDS`, `devig`, `fitRates`, `matchOdds`, `lambdas`, `rateOf`, `avail`, `parts`, `ep`, `epRange`, `bestXI`, `squadValue`, `classicSquad`, `classicTransfers`, `wildcard`, `draftRoster`, `waiverPool`, `howToGet`, `waiverOrder`, `waiverSim`, `rivalClaimLists`, `claimsMC`, `contested`, `draftMoves`, `bestDistinctMoves`, `simulate`, `summarise`, `h2h`, `sideFromRoster`, `titleRace`, `classicReview`, `draftReview`, `priceRisk`, `priceStress`, `CAL`. `opts.fixedK = {ka, kd}` pins the price exponents; `CAL` is empty when `DATA` has no `model` block. `classicSquad()` is the fifteen he owns for the next deadline (E-245): the held week's picks, bank and value, with `heldGw` and `revertedFrom` (the Free Hit week, or null); `heldWeek()` returns that week's row, and both return null when the week behind a Free Hit is missing. `pipeline/bake.js` exports the same walk as `heldWeek(classicGws)` beside `paidPrices(txLog, classicGws)`, in which a Free Hit week's transfers set no purchase price. A Review ledger row for a Free Hit week's move carries `fh: true` and is scored in that week alone. It does not replace `src/engine.js`: both ship, and the interface decides per panel.
- `src/mc_analysis.js` holds the pure logic the v111 interface computed, every function `(M, DATA, …)` returning a plain object carrying its `game`: `buildClaimSheet(M, DATA, pairs, opts)` → `{sheet[{kind, add, drop, gain, of?}], strategy:"firsts"|"paired", altValue, sim, landed, lost, valueNow, valueStress, valueAll, allFirst, rivals}` plus `orderings`, `land`, `meanValue`, `p10`, `p90`, `runs` when `opts.mc` is set; it throws on a pair that is not position for position. `findTrades(M, DATA, opts)` → `[{rival, get, give, mine, theirs, both}]` sorted both-gain first; `tradeGroups(trades)` → `{both, ask}`. `classicReviewSummary` → `{rows, benchScored, avoidable, captainGap, captainBest, vsAverage, noTransfers, flags}`; `draftReviewSummary` → `{rows, perWeek, benchScored, avoidable, flipped, wins, draws, losses, flags}`; `reviewSummary` → `{classic, draft}` and never a sum. `classicGameweekSim` → `{gw, saved, draws, seed}` plus `summarise`'s fields; `headToHead` → `{gw, opp, mySaved, theirSaved, draws, seed, win, draw, lose, me, them, n}` or null; `greedyTransfers` → `{gw, horizonEnd, maxMoves, moves[{out, inn, label, gain, gainNext, bankAfter}], value, baseValue, bank}`; `claimability` → `{phase:"claims"|"free", waiversProcessed, pool[{id, ds, how}], locked}`. The kit's constants (`MC_SIM_DRAWS` 20000, `MC_SIM_SEED` 11, `MC_H2H_DRAWS` 30000, `MC_H2H_SEED` 5, `MC_CLAIM_RUNS` 1500, `MC_CLAIM_SEED` 909, `MC_RIVAL_TOP` 4, `MC_BACKUP_MIN_GAIN` 3, `MC_TRADE`, `MC_REVIEW_WEEKS` 5, `MC_REVIEW_FLAGS`) are exported so a suite reads them rather than retyping them.
- `qa/parity.cjs` proves both on `reference/v109/app/data.json` against `golden.json`, `solver_in.json` and the reference implementation required in-process; it is the only place the reference tree is imported.

## 11. The solver input and its content hash (added 27 Sep 2026, v110 §5 A8)
- `pipeline/export.js` exports `buildInput(DATA, M)` → `{next, gws, cEnd, dEnd, classic:{squad, sell, bank, ft, maxFt, clubLimit, chips:{wildcard, bboost, "3xc", freehit}}, draft:{me, roster, pool, ahead, aheadTakes}, players:[{id, n, t, p, pr, st, did, do, ep, start}], hash}`. `hash` is the first 16 hex characters of the sha1 of `JSON.stringify` of the object without `hash`, keys in that order, exactly as the v111 kit computes it. `cEnd` is `M.CFG.classicEnd` (rules.chipStop), `dEnd` is `M.CFG.draftEnd` (redraft.fromGw − 1), `gws` runs from `gw.next` to the later of the two, `ep` has one entry per gameweek in `gws`, players marked `u` are left out, and `ep` and `start` are rounded to three decimals.
- `node pipeline/export.js [--data <file>] [--out <file>]` (`npm run export`) writes `{at, dataAsOf, …buildInput()}` to `data/solver_in.json`. `at` and `dataAsOf` are the only fields outside the hash; they say when, never what. A solved plan (`solver_out.json`, `solver_long.json`, `solver_timing.json`) ships only when its `hash` equals `buildInput` on the block being shipped; no stage compares clocks (ERRORS.md E-101).
- `qa/export_hash.cjs` proves the export against `reference/v109/app/solver_in.json` (same hash, path-equal apart from the clock fields), its stability under a harmless re-bake and its sensitivity to a changed input, and requires the committed `data/solver_in.json` to be the export of the committed `data/mc_data.json`.

## 12. The calibration stage (added 27 Sep 2026, v110 §1.4; GAP_v110 A9)
- `node pipeline/calibrate.js [data/mc_data.json]` (`npm run calibrate`) runs `pipeline/backtest.js`'s `run(DATA, E, ks)` on the block and writes `DATA.model = { calib: {pos: factor}, backtest: {weeks, points:{byPos, all}, minutes, goals, calib, fixedK}, at }` into it, `at` an ISO instant. It runs after the bake and before the export; the engine's `CAL` reads `model.calib`, and is `{}` under `opts.noCalib` or when the block has no `model`. The backtest itself is uncalibrated — `truncate()` removes the model from every cut-back copy and every engine it builds is created with `noCalib` — so calibrating twice equals once. `qa/calibration.cjs` proves the stage against `qa/fixtures/v111_model.json` (the kit's own model block on the same feeds): factors exactly, metrics within 1e-9.

## 13. The plan the app reads (added 27 Sep 2026, v110 §5 C3, C6; §6)

`data/plan.json` is written only by `node pipeline/plan.cjs` (defaults `--data data/mc_data.json --solver-out data/solver_out.json --timing data/solver_timing.json --long data/solver_long.json --out data/plan.json`), never by the app and never by a smoke test; until the solve stage lands it, `data/plan_reference.json` (the reference solve through the same script) stands in for the gate. Shape: `{hash, at, source: {data, out, timing, long, horizons, solvedBy, longSolve, timingFold, horizonsFold}, plan, noWildcard, undecayed, freeHit, timing, horizons, draft, draftIfTaken, draftAhead, replay}`. `horizons` (added 15 Oct 2026; null when `data/solver_horizons.json` is absent or was solved on other data) is `{month: {id, name, start, stop, banked, bankedWeeks}, seasonBanked, tol, plan: score, lenses: {season, month, gameweek}}` where `score = {gameweek, month, season, byPhase: [{id, name, start, stop, ep, weeks}]}` in Classic expected points less hits, `month` is the FPL month (`gw.phases`) that holds the plan's first gameweek with the points already banked in it (points less hits, from `classic.gws`), `tol` is the kept plan's proof tolerance in points (gap × total), and each lens (pipeline/horizons.py: classic() with one horizon weighted ×4, or no discount for the season) is `{gap, secs, params, score, first: {gw, chip, cap, vice, in, out, hits}, chips: [{gw, chip}]}` or null; `candidates` scores every plan solved on this input (`plan`, the timing cases `later` and `never`, and each solved lens as `lens:season|month|gameweek`) as `{key, label, score, first, chips}`, and `best = {gameweek, month, season}` names the candidate with the highest score on each horizon (the plan of record on a tie). The plan of record is never replaced by a lens or a candidate. `hash` is the export hash of the data the plan was solved on (§11) and must equal `buildInput(DATA, M).hash` of the block being shipped; `plan.cjs` refuses otherwise (exit 3), as it refuses a file without `done: true` or without an `ok` plan. `plan` is the best of the identical solves by objective (the main plan, the long solve, the timing file's "now") slimmed to `{ok, total, obj, secs, gap, detail, params, weeks[]}` with each week `{gw, chip, xi, bench, gk2, cap, vice, in, out, ftBefore, used, hits, bank, ep, epNet, held, squad}`; `timing` is `{now, later, never, latest, at}` with `now` the kept plan, or, under the manager's choice (`plan.managerChoice`, E-179), the solver's own plan while `plan` is `timing.latest` (the never plan with the wildcard in GW19); every solve's `params` carries `chipFrom` (13: no chip before GW13, E-181) and `noChip` (never: [19], the manager's wildcard week kept free); a long solve or a "now" whose params differ from the main plan's is never folded; under the choice `horizons.candidates` also carries `now` ("the solver's wildcard week") and is scored after the choice is applied; `freeHit[]` (GW13–GW19 only, E-181) is re-labelled (`free` only where the kept plan plays no chip) and re-priced against the kept plan, affordable weeks only. **The interface reads `replay`, never the solver's `ftBefore`, `used`, `hits` or `bank`** (§6, E-102): `replay = {weeks: [{gw, chip, ftBefore, moves, used, hitCount, hits, bank, ftAfter}], agrees, differences}` replayed from Part N1 — `hits` is points (four per hit) and `hitCount` the number; `agrees` is false and the exit code 2 when the replay differs from the solver's fields anywhere. Classic and Draft never meet in this file: `draft` and `draftIfTaken` are the Draft game's own objects. `qa/plan_legality.cjs --plan=<file>` checks every week against the rules and `qa/solver_smoke.sh` runs the chain on a 30-second solve.


`timing` holds `{now, later, never, at}` and, when the build made it (2 Oct 2026), `latest`: the first wildcard played as late as the rules allow, the last week before set one expires (the chip stop, GW19). `latest` is **constructed, not solved**: `pipeline/latest_wildcard.py` takes the proven `never` plan unchanged to the week before the last and in the last week plays the wildcard, rebuilding that week's fifteen with `solve.one_week_best` (the free-hit routine) under the budget the held squad has, never re-buying anybody sold earlier in the window. It is flagged `constructed: true`, names its source (`from: "never"`), carries `reshuffle` (budget, points before and after, number of changes) and **no `gap`, `obj` or `secs`**, because nothing was optimised. Its points are exact and it is a plan one could play, so it is a floor for the case and not a proved best. Why not a solve: the optimiser holds the squad after the first eight weeks and a chip cannot be played in a held week, so `solve.classic`, which is the reference's byte for byte, cannot place a wildcard in the last week; opening every week to it was tried on 2 Oct 2026 and stopped at gaps of 3.1% and 4.9% after 1800 s each (ERRORS.md E-149). `plan.cjs` folds it only when its weeks up to the last are the never plan's own; `qa/plan_legality.cjs` replays every week against the rules and mutation-proves four ways of breaking it; the Plan tab states the most waiting can cost as the plan above minus this plan plus the proof tolerance, with the horizon caveat (points count only to GW19).

The solve stage (27 Sep 2026) fixes two more facts of this file. First, `data/solver_out.json`, `data/solver_timing.json` and `data/solver_long.json` are the solve stage's inputs to `plan.cjs` and carry the export hash they were solved on; when that hash equals the kit's, the kit's files are copied byte for byte and its stage logs sit in `pipeline/logs/`, otherwise the detached chain (`solve.py`, `chip_timing`, `solve_long.py`, `solve_later.py`) writes them and its logs. Second, the golden acceptance (`--golden=reference/v109/app/golden.json`) runs on `data/plan_reference.json` — the reference input re-solved by `pipeline/solve.py` through `plan.cjs`, with the reference's own timing file folded by hash — and never on `data/plan.json`, because golden's numbers were recorded on the reference data; the gate carries both invocations. The acceptance is the spec's, with its tolerance (E-106): total within 2% of golden's, the wildcard and triple-captain weeks and captains, one bench boost, no hits, the gap under 3%, the timing scenarios within 2%, the Draft pairs exactly, and an objective at least the recorded incumbent's (`reference/v109/app/solver_out.json`). The raw output behind `data/plan_reference.json` is committed as `data/solver_out_reference.json`, so its `source` names repository paths only.

## 14. The second view (Solio Analytics), added 5 Dec 2026, E-236

- **Stage.** `pipeline/solio.cjs` (chain stage SOLIO, after STATE; `--write`, `--offline <file>`, `--now <iso>`, `--root <dir>`, `--block <file>`,
  `--seed <file> --fetched-at <iso>`, `--print`). Exit 0 on success and on a failed or invalid feed (the last good copy kept and marked stale),
  1 on an internal error, 2 on an unknown argument. Its last line is always one summary line.
- **Constants.** `FIRST_GW 15`, `LEVEL_CAP 0.4`, `MIN_GAP 0.2`, `DISAGREE 1.0`, `STALE_H 12`, `CONFIRM_STEP_H 6`, `SCORE_MIN_N 15`, `TB_FEW 8`, `TIMEOUT_MS 20000`, `RETRIES 2`,
  the nine player lists `LISTS` (P C D G A B K I O) and the two team lists (shape-checked, unused).
- **Exported names.** `feedUrl fetchFeed parseFeed mapRows usability levelFor fifteenOf baseClassicWeek baseFromFifteen draftFieldRoster lineupsToDecide
  solioKey solioPick legalXi decideLineup tieBreaks findLineup lineupFor printedArmband weeklyAgrees shortItem spearman pointStats actualPoints scoreWeek
  verdict logPublished updateRecord loadSnapshot loadRecord emptyRecord fold run parseArgs freshME deadlineOf publishedOf solForTieBreaks copySig sameCopy confirmedOf`.
  Every one is total (qa/solio.cjs SO1).
- **`solioKey(game, src, gw, chip, ids)`** = `game:src:gw:chip:sorted ids` (src `plan|asis|field`, chip or `-`); src/ui.jsx carries a byte-equal copy.
- **`data/solio.json`** `{schema 1, source "Solio Analytics", ok, fetchedAt, generatedAt, confirmedAt null|iso, gameweek, deadlineIso, blockHash, blockAsOf, counts{rows, distinct,
  rejected, conflicts, missingLists, matched, unmatched, ambiguous}, cutoff, topN, boundOk, rows[{name, team, pos, s, price, lists}], players[{id, name, team,
  pos, s, lists, price, priceDiffers}], unmatched[{name, team, pos, why, candidates}], unknownKeys["TEAM|p"], stale null|{why, at}}`. No address field.
  Figures at 3 dp; rows by s descending then name, players by id. A failed read without an earlier copy writes `{schema, source, ok: false, stale}`.
  A later read with the same content (`sameCopy`: the gameweek, deadline, every row, cutoff, bound and parse counts, never the generation time) keeps
  `generatedAt` and `fetchedAt`; only `confirmedAt` moves, and only once it is `CONFIRM_STEP_H` old; the stale test reads `confirmedAt` when set. `confirmedAt`
  is in this file alone (not PRE, not the record). Any rejected row sets `boundOk` false. A file that exists but cannot be read is never overwritten by a
  failed read, and an unreadable record is never written (the summary line says so; exit 0).
- **`data/solio_record.json`** `{schema 1, source, rule, weeks[{gw, deadline, solio{generatedAt, fetchedAt, hoursBefore, cutoff, topN, boundOk, counts, s{id},
  lists{id}, replaced, jitter null|{replacements, medians[], median, max, lastN}, postDeadlineSkipped, lastSkippedSig?}, ours null|{asOf, hash, ep{id},
  oursPartial}, oursWhy, published{classic[{sources[], kind, outcome, ours, other, chosen, stake, place, cap, xi?}], draft[…], at, frozen, note}, result null|{actual{id}, missing, solio{n, rho, mae, bias}, ours{…}, lead, tb{classic{taken, solio, ours, level, open, moot}, draft{…}}}}],
  verdict{scored, countable, leads, winsBeforeHoldout, lossesBeforeHoldout, holdout, promotable, reasons}, tbTotals{classic, draft}}`. Weeks are never
  deleted; a copy made at or after a deadline never overwrites that week and is counted once per distinct copy; a later copy with the same figures never
  replaces. `replaced` counts later pre-deadline copies whose figures changed as we read them. `published` is what the last build before the deadline
  printed on every lineup (`publishedOf`: the plan and as-is elevens in Classic, the as-is and field elevens in Draft; one decision printed on two lineups is
  one entry with both sources): an unusable last build, or one with no second view, empties it with a note.
- **`PRE.nextPlan`** (`data/next_plan.json`, folded by precompute.cjs as it stands; null when absent, unreadable or not schema 2) `{schema 2, made, gw, hash, classic{until, title, status, to, fifteen[id],
  lines[]}, draft{until, title, status, first[{in, out}], claims[{in, out, note}]}, redraft{until, title, status, from, to, size, floors[4], hold{id: points}, rule, rounds[], limits[]}, solved{…}}`: the
  decisions only, for the gameweek after the solved one, written by hand from `handover/gw19-plan`. Classic ids, no rival's name. `nextPlanView(mc, part, now)` works out every figure, eleven, armband,
  bench, warning, claim state and rank with the ported engine on the page's own block; `ok:false` from `until` on, for an id the block lacks and for junk. `NextPlanPanel` draws `plan-next` (Plan),
  `df-next` and `df-redraft` (Draft); `nextPlanMenu(mc, now)` gives the menu's way in from either mode. It never touches the solved plan, the landing card or the claims sheet (components NP6).
- **`PRE.solio`** (`fold`, folded by precompute.cjs before the certainty build) `{ok, why, source, buildAsOf, gw, generatedAt, fetchedAt, deadlineIso, blockAsOf, stale,
  usable, unusable, ageH, staleH (stale only, else null), counts, cutoff, topN, boundOk, unknownKeys, players{id: {s, lists}}, level, tol, levelFrom, levelDraft, minGap, disagree, firstGw,
  tbFew, tieBreaks, record{weeks[{gw, generatedAt, hoursBefore, n, solio, ours, lead, scored, oursWhy}], verdict, tbTotals}}`.
- **`tieBreaks`** `{gw, planHash, usable, why, level, tol, levelFrom, levelDraft, minGap, classic{lineups[]}, draft{lineups[]}, taken{classic, draft}, takenBy{game: {source: n}}}`;
  `taken` counts every printed lineup's taken decisions, an identical decision on two lineups once (`publishedOf`).
  Lineup `{key, game, source, gw, fifteen, fixed, chip, hypothetical, base{xi, bench, gk2[], cap, vice}, final{…}, decisions[]}`; Decision `{kind
  place|bench|armband|vice, outcome taken|agrees|small-gap|undecidable|not-level|flagged|none|chip|fixed, ours, other, chosen, oursEp[a, b], stake,
  solio{a, b, gap, bound}, why, place [i, i+1]|null}`. Usability codes, first failure wins: no-feed, other-block, other-gw, before-first, deadline-mismatch,
  after-deadline, stale; no-level when the Classic tolerance cannot be read.
- **The rule.** Every printed coming-gameweek eleven or armband goes through `lineupFor` (pipeline) or `solioFieldLine` (app) by `solioKey`, and prints the
  tie-broken final only when it is the same fifteen. `data/plan.json` is never edited; the plan's own figures stay as solved.
- **§2:** no new markers (PRE carries everything).

## 15. The season block and the claims panel once first-set chips are played (added 16 Dec 2026, E-250, E-251)

- `pipeline/chip_copy.cjs` exports `chipInHand(DATA, cEnd, name)` → boolean: false when `DATA.classic.chipsUsed` lists `name` in a gameweek up to `cEnd`. Every string that says a chip is "held" is built from it; none is typed.
- `data/season.json` and `PRE.season` carry `fhHeld: boolean` (the Free Hit is still in hand in the first set) and `same: { <path>: <path> }` (a path whose end state another path shares; today `{ latest: "plan" }`). A path listed in `same` carries the other path's solve and `sameAs: "<path>"`. `pipeline/season.py` solves once per distinct end state: `state_key` is the sorted fifteen, the bank, the free transfers and the never-sold set.
- `seasonView(mc)` returns, beside its rows, `fhHeld`, `planIsLatest` and `line`, the one sentence the Plan tab prints. `planIsLatest` is true when `PLAN.plan.weeks` and `PLAN.timing.latest.weeks` are one path: the same gameweeks, the same chip in each and the same fifteen in each, in either Free Hit state and whatever `same` says (E-252). A week's eleven, bench and armbands are not read: the app rewrites them in its own copy of the plan (`solioPlanArmbands` on a taken tie-break, `c1PlanArmbands`) and never in `timing`, so the page's copy and the plan file must give one answer. `pipeline/chip_copy.cjs` exports the same reading as `samePath(a, b)`; `pipeline/partm.cjs` uses it on the plan file, and `qa/components.cjs` holds the view on the app's rewritten copy equal to it in 52 planted states (a fifteen changed in the first week or the last, a chip in the first week or a middle one, a plan a week short, the gameweeks moved) and on the second-view fixture. Not planted yet: a fifteen changed in a middle week and a chip in the last week; and the states need a plan of three or more weeks with a chip-free middle week (E-254 OPEN). `same` records only that two paths end on one squad, bank and free transfers; no copy is built from it. With `planIsLatest` the view has three rows (plan, solver, never) and `ok` needs three; otherwise four. A row label says "Free Hit held" only when `fhHeld`.
- `pipeline/certainty.cjs` fails an entry whose path is week for week the plan of record, for `<id>` and `<id>-season`, with `why: "this path is the plan of record"`. Readers treat it as any other failed entry: no range is drawn.
- The Draft claims view carries `claims.head` (the instruction, always "Lodge them in exactly this order.") and `claims.why` (how the list is built). The claims panel draws `df-claims-week`, the head, `df-sheet`, `df-strip`, then three reveals closed by default: `rev-df-how` (body `df-how-body`, holding `df-claims-why` and `df-stress`), `rev-df-orderings`, `rev-df-rivals`.
- With no `timing.nowFh` in the plan file (the Free Hit is played) the Plan tab draws none of `plan-wcnow`, `plan-wcnow-table`, `plan-wcnow-pair`; the wildcard comparison is `plan-choice` under the manager's choice, `plan-timing` otherwise.
- In that state the wildcard call's How-sure lines print inside the `pl-horizons` reveal (E-253): a block `plan-wc-sure` whose heading `plan-wc-sure-head` is the first printed entry's own two options, "<a> against <b>:" with `a` capitalised (the pipeline names `a` "Wildcard 1 now" only when the solver's wildcard week is the next gameweek; otherwise "Wildcard 1 GW<n>" or "no Wildcard 1 before GW<n>"), with `plan-wc-sure-window` (entry `c-wc-now`, lead "To GW<the plan's last week>:") and `plan-wc-sure-season` (entry `c-wc-now-season`, lead "To GW<seasonView.to>:"), each only when its entry is valid for this plan and its horizon is a whole gameweek from 1 to 38. No wildcard week is typed in the app. The `pl-hz-sure` note beneath lists the limits of whichever of `c-bb-now`, `c-wc-now`, `c-wc-now-season` are printed, the wildcard entries each under "<a>, to GW<its last week>"; its reveal is labelled "How sure is this call?" for one and "How sure are these calls?" for more. Where `plan-wcnow` is drawn it carries the call (`c-wc-nowfh`) and `plan-wc-sure` is not drawn. First paint is the same with and without the certainty block.
- `qa/smoke_wk.cjs` holds `E.wildcardTiming(ctx).horizons` by each row's own weeks (its label's count for `ctx.nextEvent`), never by the order the rows are listed in (E-252): from GW16 the GW19 window is the shortest of the three. Each of the three labels is listed once, every `weeks` is a whole number and every `sumDeficit` a finite number, and the rule is run with the next gameweek moved to each of GW1 to GW38.
- A plan file with no `horizons` (or one the page cannot score by gameweek, month and season) draws no `pl-horizons` fold, and with no `timing.nowFh` either the Plan tab then has no place for the wildcard call's How-sure lines. `qa/smoke.cjs` is red where the Plan tab's runway is not drawn, or the fold is due, the block carries a valid `c-wc-now` entry and the fold is not drawn; inside the fold it counts one line for each valid entry (it does not apply the whole-gameweek test the page applies, and its Draft half does not require the assault section: E-254 OPEN). The fold is also not drawn where the plan is the best found on all three horizons with nothing to chase and no usable season block; a valid wildcard call then has no place for its lines (E-254 OPEN).

## 16. The cup and head-to-head matches (added 19 Dec 2026, E-259)

- **Feed.** `data/fetch_live.cjs` `buildMatchupFeed(X)` (exported; pure apart from `X.get`) writes `LIVE.matchupFeed` (§3) from requests
  the forecast feed already makes plus, for each opponent in the window that `LIVE.rivals` lacks, their picks for the current gameweek (and the
  gameweek before, after a free hit) and their history. Never fatal: a failure writes `{at, why}`. `data/validate_live.cjs` checks the shape
  and that no row carries a manager's name; `data/scrub.cjs` drops `player_name`, `player_first_name` and `player_last_name`, and every key
  that ends in one of them after a character other than a letter or a digit (an underscore, as in a fixture row's `entry_1_player_name`, a
  hyphen or a dot).
  Each head-to-head league's fixture pages are read by `readFixturePages(getPage, maxPages, onPage) -> {rows, whole}` (exported): `whole` is
  false when a page still says there is a next one after `maxPages`. A league not read whole is kept as `{id, name, rows: [], why}` with the
  warning `head-to-head league <id>: its fixtures were not read whole`: named, never dropped, and never counted from part of its rows.
  The forecast feed's head-to-head entries (`LIVE.forecastFeed.h2h[]`, each league's table, at most ten pages of it, and his own fixtures, at most
  three pages) are read one league per call by `readH2hLeague(lg, getF, entry, base) -> {out, raw, warning}` (exported; the refresh calls it for
  each league through its pool, up to six at once; `raw` is the league's fixture rows for the matchup feed when every fixture page was read,
  otherwise null). Each carries `table`, how much of the table was read: `"whole"` when it was read to its last page (a table with no row
  included), `"part"` when rows were read and the reading then stopped (at ten pages, or at a later page that failed; the entry's `why` says
  which), and `"none"` when it stopped before any row was read (a page failed before any held a row, or ten pages held none). It is set when the
  table's own reading ends, so a fixture page that fails afterwards leaves it, and that page's error is added to the table's own why (after a
  semicolon), never put in its place. Each row keeps the nine fields the validator lists, `entry` null for the league average's row; each of his
  fixtures keeps `{event, opp, bye, ko}`, `opp` null against the league average or for a bye. `data/validate_live.cjs` holds the tag to those
  three values, with no rows under `"none"`, and rows and a why under `"part"`; it holds every `entry` and `opp` to a positive id or null and
  never his own entry as his opponent, every `event` to GW1 to GW38, and `bye` and `ko` to true or false. A feed written before the tag carries
  none.
- **Block.** `pipeline/matchups.cjs` exports `matchups(M, MC, LIVE, log?) -> {classic, draft}`, `chipsLeft(R, g, upTo)`, `RECENT` (5) and `CHIPS`.
  Pure: no draws, no clock, no file read. Each half is worked out on its own: a half that throws is folded `ok` false with a plain why ("the
  cup and head-to-head matches could not be worked out in this build", or "the head-to-head matches ..." for Draft) and the other half
  stands; the message goes to `log` when one is passed, never to the block. `pipeline/precompute.cjs` folds it as `PRE.matchups` before the
  certainty stage, passing its own log; a failure of the stage itself folds both halves with a plain why.
  - `classic`: `{game: "classic", ok, why, next, horizon, liveAt, picksEvent, team, window: {from, to}, record: [Rec], weeks: [{gw, matches:
    [Match]}], later: [{gw, matches: [{kind, league, opp}]}], unread: [{kind, league, why}]}`. Weeks run from `next` to `min(horizon, window.to)`;
    later weeks carry opponents only; `unread` names each league whose fixtures were not read whole, with the feed's why, and none of that
    league's rows is used even where a feed carried some. `horizon` is the chip stop (`E.CFG.classicEnd`), so from the week after it no Classic
    match is chanced and every match is a later one (an open limit, E-259). `Match` = `{kind "h2h"|"cup", league: {id, name, classic?}, opp:
    {entry, team} | {bye: true} | {average: true}, round?, entry, held, chipsLeft, why}`, `held` = `{event, reverted, fifteen: [15 ids], unknown}`
    (the last published fifteen, or the week before after a free hit), `chipsLeft` the chips still held in that week's set, and `entry` the
    certainty id `c-h2h-<league>-<gw>` or `c-cup-<league>-<gw>`, or null with a `why`. `Rec` = `{kind: "h2h", league, rank, of, table, pts, w, d,
    l, pf, fromTable, unread, results}` or `{kind: "cup", league, status "in"|"through"|"won"|"out"|null, results}`, `results` the last `RECENT`
    finished `{gw, opp, mine, theirs, result}`. `table` is the forecast feed's own tag (the Feed above): `"whole"`, `"part"` or `"none"`; a feed
    written before the tag reads `"none"` from no rows, `"part"` from rows with any why (there a fixture page's error could stand in for the
    table's own, so a table read whole whose fixtures then failed reads `"part"` and only loses its size) and `"whole"` otherwise, and a league
    the forecast feed lacks reads `"none"`. No row of a table that reads `"none"` is used. `of`, the league's size, is counted only from a table
    read whole, and `rank` only from his own row. W-D-L come from the table's own row; without one they are counted from the fixtures only when
    the league was read whole, and are null when it was not (`unread` true). A cup's last tie won is `won` when it was the final (the round the
    feed names "Final", or the FPL Cup's own last week, `cupStatus.stop`), `through` otherwise.
  - `draft`: `{game: "draft", ok, why, next, horizon, redraft, team, record: {rank, of, table, pts, w, d, l, pf, results}, weeks: [{gw, opp, entry: "d-h2h-<gw>"}],
    later: [{gw, opp}]}`, from `MC.draft`; weeks to the re-draft (`horizon`). `redraft` is the re-draft's first gameweek
    (`MC.draft.league.redraft.fromGw`), or null once none is left (the bake writes `league.redraft` null after the last draft, and `horizon` is
    then GW38): the page says "before the re-draft" only while it is a number.
  - `ok` false carries `why`, printed as "Not drawn in this build: <why>." and never a file name: no live data, no feed, a feed that failed, no
    next gameweek in the live data, live data for another gameweek than the block, a feed in the wrong shape; for Draft, no Draft league;
    either half, a half that could not be worked out.
- **Chances.** `pipeline/certainty.cjs` draws one entry per Classic match with `entry` set (`game: "classic"`, kind `h2h` or `cup`, `a` the
  manager's team, `b` the opponent's, `shrink: "given"` (an opponent is given, not searched), `basis: {match, sides, swing, draws}`, and `basis.alt`,
  the chance on the outside slope for whole elevens, as the Draft head-to-head carries it; its limit prints that chance and its range rounded and
  held to 1..99, never 0% or 100%) beside the Draft `d-h2h-<gw>` entries, which gain
  `basis.sides` and `basis.swing` (`matchBasis`: each side's expected points as fielded, and up to five players the margin turns on most, by
  their weight in one side's total less the other's times their expected points). A swing item is `{id, w, a, b, ep}`: `a` and `b` each side's
  own weight (0 out of the eleven, 1 in it, 2 captain, 3 triple captain) and `w = a − b`, so a player both sides field is named as both.
  `basis.match` = `{league, opp, held, reverted, knockout}`: `knockout` is true for a cup tie and for a knockout round of a head-to-head league
  (a level score goes to the league's tie-break: the limit says so; a league match says a draw counts half). Every `p` is unchanged by this.
  Every match entry drawn, Classic and Draft, also carries `basis.draws`: the share of its draws that ended level, to six decimals, which its
  limit prints through `shareOf` ("fewer than 0.1% of" and "more than 99.9% of" at the ends), so the share a limit prints is the entry's own; a
  failed entry carries none.
  With no Draft head-to-head left, `d-h2h-<next>` fails with the why "no head-to-head left before the re-draft (GW<horizon>)" while one is to come
  and "no head-to-head left this season" once none is; that entry has no match beside it, so it draws nothing on the page.
  Each match prints its own entry's calibrated chance; a match whose entry is missing or failed prints none and says why in plain words (on the
  Now tab in the chance's place, in the Plan and Draft tables as a dash with the why beneath the table), and a drawn figure is never printed in
  place of a calibrated one (N5 and E-229 as restated on 19 Dec 2026): the column is calibrated chances and dashes, whatever one match lacks. The
  note's wins expected sum only the matches printed with a chance. Each tab's How-sure reveal prints a line only for a match it prints a chance
  for (a match whose entry is missing or failed has its why, and no line), a game's head and note only when that game has a line, and no reveal at
  all when the tab has no line: the Now tab's, one line per such match of the week, then each game's head and note; the Plan tab's, one line per
  such Classic match in the table's order, then the Classic note; the Draft tab's, one line per such Draft head-to-head in the table's order, then
  the Draft note (N5).
- **Ledger.** `pipeline/score_ledger.cjs` logs one row per match entry: Classic `{type: "classic-match", kind, league, gw, opp, ties}` with
  `ties` null for a cup or knockout round ("after hits; a level score goes to the tie-break, never a draw") and `"half"` for a league match
  ("after hits; a level score counts half"); Draft `{type: "h2h", ..., ties: "half"}`. A "D" settles 0.5 only where `ties` is `"half"`. Series
  are keyed on the game first (N3): Classic and Draft rows of one kind are never pooled.
- **App.** `matchupsView(mc)` (src/ui.jsx) returns `{classic, draft}` with each half's rows or its `why`, its `next` and `horizon`, and `unread`,
  one line per league not read whole ("<league>: <why>."), printed after "Not read in this build: " in `plan-matches-unread` and
  `cmd-matches-classic-unread`. A block without `PRE.matchups`, or whose `PRE.hash` is not `PLAN.hash`, draws no chance and says why. Each match
  carries `want`, the entry id it needs; one without a chance gets its reason: "no chance was drawn for this plan in this build" (no certainty
  block for this plan), "its chance could not be drawn: <the entry's own why>", or "its chance could not be drawn in this build" when that why
  names a file or a path. A half's why, and an unread league's, is printed without any bracketed part that names a file, a path or an address, and
  gives way to the plain default ("no Classic matches were worked out for it", "no Draft matches were worked out for it", "its fixtures could not
  be read") when it still names one. The legend says the opponent's side is the fifteen they last published (the one before it, after a free hit).
  A swing player reads "yours" or "theirs" with the armband, or "your captain, in their eleven too", "their captain, in your eleven too", "your
  triple captain, their captain" and so on when both field him; without `a` and `b`, "counts for you" or "counts for them". A place reads "<n>th
  of <size>" from a table read whole, "<n>th" from his row in a table read in part, and otherwise "not in the table read", "not in the part of its
  table read" or "its table was not read". The Now tab's block is each half's `next` gameweek and no other; past the chip stop its Classic heading
  names that gameweek's matches and says "No chance is drawn after the chip stop (GW<stop>), where the plan stops", and the Plan tab says the
  same; past the Draft horizon its Draft line names the next gameweek's match from the fixtures after (`lateD`) and says "No chance is drawn until
  the re-draft sets the new rosters" while a re-draft is to come (`redraft` a number), or, with no re-draft to come, "No chance is drawn past the
  Draft horizon (GW<horizon>)" (a state the engine does not write today: with no re-draft to come the horizon is GW38, so no match lies past it;
  MU-C15 renders it all the same); with no Draft match in the next gameweek it reads "No Draft match in the next gameweek before the re-draft."
  or, with no re-draft to come, "No Draft match in the next gameweek.". The Draft tab's lede adds ", the last before the re-draft" only when its
  last week is the gameweek before `redraft`, and with no week left the tab reads "No head-to-head left before the re-draft." or "No head-to-head
  left this season."; every printed chance, and the outside-slope figures in a limit, is held to 1..99, and a limit's share of level scores reads
  "fewer than 0.1%" or "more than 99.9%" at the ends, never 0% or 100%. The swing reveal reads "What each match turns on" when a match has a
  player line and "How each opponent is held" when none does. A cup record reads "won the cup", "through ...; the next round is not drawn yet.",
  "out ..." or "in, with a tie to play.". Sections: `cmd-matches` (Command, first, closed), `plan-matches` (Classic only, Plan), `df-matches`
  (Draft only, Draft). Each half is drawn on its own tab or under its own game label; Classic and Draft are never added, averaged or compared
  (N3). Held by qa/matchups.cjs (MU1 to MU5, on a feed planted at the snapshot's own next gameweek by qa/lib_matchups.cjs, with `expected()`
  giving the entries it implies, and `readH2hLeague` run on stubbed pages, in the API's own shapes, in twelve states), qa/components.cjs (MU-C0 to
  MU-C17; MU-C15 lays out the Draft half before, at and past its horizon and after the last re-draft, MU-C16 the Draft tab's How-sure lines in the
  table's order before its note, MU-C17 a failed match on each tab (its why, a dash in the Plan and Draft tables, no line), a game with no
  line in the week with no head or note on the Now tab, and a tab with no line with no reveal, in three states that hold in any week),
  qa/certainty.cjs, qa/mc_separation.cjs and qa/smoke.cjs (MATCH-1 to MATCH-4; MATCH-4 lays out the page past the chip stop in any week).
