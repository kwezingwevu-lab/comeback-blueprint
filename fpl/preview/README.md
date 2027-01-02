# Private gameweek checks

The saved app and the weekly solver keep their original inputs. The private preview adds a separate read of public FPL data. It never signs into an account, submits a transfer, changes a chip, or stores a new squad.

## Run a check

From the fpl directory with Node 22.21 or a later Node 22 release, run the following commands.

```sh
node --test preview/*.test.cjs
node preview/locked-check.cjs
node preview/locked-check.cjs --with-worksheet
```

The first CLI output contains only the two scores, squad differences, bank, transfer counts, wildcard totals, player references, dates and related validation fields. The worksheet option adds each proposed sale and purchase price. Keep both outputs private. All amounts use tenths of a million pounds. The generator reads the existing local inputs and public Premier League endpoints. It exits unsuccessfully if the lock, picks, ownership, totals or price basis cannot be checked. The next weekly update must refresh the underlying plan before this can start a new gameweek.

## Private host

An access-controlled server can construct one instance per process with `require("./preview/private-check.cjs").forSavedPlan()`. This assumes the saved gameweek has a following event. Only enable it in the owner's private environment. The custom request header and browser origin checks are additional protections and do not authenticate users.

- Add the meta tags `fpl-match-status`, `fpl-squad-updates` and `fpl-budget-worksheet` with content `enabled` to the private preview document. Enable `fpl-forward-comparison` alongside the worksheet only when the host provides a comparison at `/fpl/brief/#forwards`. Leave these tags out of the standalone page. A base64-encoded JSON note from the first CLI can be included in `fpl-locked-check` for a dated fallback.
- For an owner-only static host, include the dated `fpl-locked-check` note and enable `fpl-budget-worksheet`. Supply the private budget page. Omit `fpl-match-status` and `fpl-squad-updates`. The app displays validated saved results and labels them as saved. It makes no match or squad requests. Never embed these notes on a public host.
- Serve `/fpl/status.json` with the separate fpl-status.cjs handler. It returns fixtures and deadlines only.
- Route `/fpl/current.json` to `current(req, res)`. An app GET with `X-FPL-Preview: squads` requests the checked note. A 204 result means there is no verified fresh read. Never cache this endpoint in a service worker or CDN.
- If Draft results expire or the service goes offline, the private feed sends an explicit `"draft": null` with independently verified Classic points and prices. The UI removes the earlier Draft score until a fresh check succeeds. Missing fields and malformed records fail validation.
- Route GET and HEAD on `/fpl/budget/` to `worksheet(req, res, fallback)`. The fallback must serve a dated worksheet or a clear unavailable response. Return links expect `/fpl/` on the web and a sibling FPL-Mission-Control.html in an offline folder.
- For an offline file, pass the complete second CLI object, mc_data.json and next_plan.json to `renderWorksheet` in worksheet.cjs. The HTML has no external dependencies. Edits disappear on reload.

The app checks while visible. Requests share an in-memory result for up to five minutes. Failure backs off for one minute. Classic, Draft and price timestamps can differ because the public services cache them independently. A dated score expires after twelve hours, and the in-app price estimate expires after twenty-four hours. The next deadline retires the note. Team changes made privately after lock remain unknown. Check actual selling prices in FPL before acting.

## Opponent planner

Open **Menu → Opponent planner**, or use Rivals and Draft in Full mode. Choose Classic, Draft, H2H, Pools or Cups. The team selector searches one competition at a time. Search by a partial team name or an exact rank such as `#3`. Points gaps come from the selected table. Projections use the dated model and player flags. The last published squad can change before the next deadline.

On the same private host, create one handler with `require("./preview/opponents.cjs").createOpponents(require("./data/live.json"))` from the app directory. Route both `/fpl/opponents.json` and `/fpl/scout.json` to this instance and enable `fpl-opponents` alongside `fpl-match-status`. The first route uses the saved owner's official mini-league memberships, fixtures and Draft league. The second accepts a temporary server-issued token for a published rival. Both require `X-FPL-Preview: opponents`. The second also requires `X-FPL-Rival`. Neither route accepts a URL, query string or user-supplied entry number. Exclude both routes from caches, telemetry and request logging. Keep the host access-controlled. The private response includes team names, entry identifiers and competition information.

- Opening the planner checks the tables. While visible, it refreshes at expiry and checks again on reconnect. The server shares a board for up to 15 minutes, shortened to five minutes with Draft and bounded by the oldest Draft response and the next deadline. Refresh within that window can reuse the same verified board. A missing or inconsistent page withholds the affected league. Pages stamped a second apart need two complete reads with identical rows.
- Published squads and history load on selection. The app keeps these reports in memory. It never requests future picks. A Free Hit squad is temporary. Scores deduct transfer costs once. H2H averages, cup byes, missing draws and unconfirmed results stay separate from human opponents and settled matches.
- Draft estimates use the model's single-week Classic points for the corresponding players, without captain multipliers. Claims require a complete ownership check, an open window and data under ten minutes old. Survivor results use completed weeks from the saved pool, with an explicit assumption about tied low scores.
- The standalone copy has saved Classic, Draft and Survivor data. It has no live lookup routes. Once the next deadline passes, a fresh weekly model is required before the live planner resumes.

## Provisional points

On the private host only, enable `fpl-points-estimate` and route `/fpl/estimate.json` to the same instance's `estimate(req, res)`. After a 204 from the official score check, the client may request the estimate using `X-FPL-Preview: estimate`. It is available only when the official history and locked picks disagree with the newer entry score in the specific way covered by the estimator, and the independently reconstructed squad score and cumulative points both match that entry. It expires within five minutes of the oldest mutable input. Never use this reading for verified history, prices, an official result or the weekly plan.

## Maximise each gameweek

On the owner-only Cloud preview, choose **Classic → January by GW**. **Each GW** maximises GW19 first. It preserves that score while maximising GW20, then repeats through GW23. **Opening XI** maximises GW19, then breaks ties using the January total. **January** maximises the sum of GW19–23. **Keep Haaland** requires him throughout the month. **Roll all** holds the Wildcard squad through GW23. Each view is a complete path from the Wildcard, so compare plans before making transfers. A later weekly peak from a different squad may be out of reach. Forecasts assume flat prices and normal double captain points. Recalculate from the actual team each deadline.

The five-point limit compares each outgoing player and incoming player over the remaining January fixtures before captaincy, including bench weeks. Within each position, match projected totals from highest to lowest. Retained players do not count as changes. The solver uses the entire previous squad, including players who are no longer eligible to buy. The browser independently checks each pair and every budget, chip, start estimate and transfer balance. Each plan must carry five free transfers into GW24.

Use **Wildcard 1** before the GW19 deadline on 1 January 2027 at 20:30 SAST. It preserves the current free-transfer balance. With two entering GW20, the four renewals after GW20–23 allow exactly one move at most to enter February with five. An injury replacement uses that same allowance. From GW20 through GW27 use free transfers only, with no chips or hits. Hold the second chip set until the official fixtures confirm a Double or Blank Gameweek phase after February. There is no automatic March release. Consider Wildcard 2 for setup, Free Hit for a blank, and Bench Boost and Triple Captain for separate doubles. The general weekly solver cannot spend those chips. The preview cannot activate a chip or confirm a move.

The monthly comparison requires verified Classic inputs, all five official fixture lists and deadlines, a matching chip window and a fresh model. It checks the budget at each step, retains a discount only until the first sale, enforces club and position limits and caps free transfers at five. Each of the fifteen needs at least one start in the last three rounds, a current available status and at least 50% projected start probability for that week. Each captain can come from any starting position. The score is recomputed in the browser before a route appears.

### Single-week comparison

The **GW19 only** comparison is a separate diagnostic. Draft has its own league, waiver checks and XI. The following rules apply to the single-week view.

- The opening-week comparison includes holding, regular free moves and two Wildcard alternatives. Both Wildcards keep the designated forward and hold the same squad for five weeks, with a fresh XI each week. One maximises the first week and the other the sum with a fixed squad. The gameweek planner above allows later transfers and enforces the five-point player limit.
- A Wildcard requires an unused chip in a matching window. Every solved squad is rechecked against current flags, prices, the selling budget, protected players, formation and club limits. All fifteen require at least a 50% start projection. Buys need three consecutive starts and a start projection of at least 75%. The browser also checks alternatives with a bounded local search. Changes to prices or availability can invalidate the earlier optimum. The captain table uses 16,384 single-player draws before doubling. Solio Analytics supplies an independent comparison for matched players only.
- Outside the January update the existing regular search retains its season safeguards and charges four points per transfer beyond the verified allowance. Without a checked roster the saved lineup is illustrative only.
- Draft shows the confirmed XI separately from conditional signings. Each step chooses the largest remaining improvement to a legal starting XI. The next step assumes that move landed. Up to three distinct claims receive distinct alternatives after first choices are reserved. The waiver queue expires at the official cutoff. Free agents require a fresh reading after processing. No captain bonus, transfers or automatic claims are applied to the confirmed score.
- The target defaults to one above the highest checked score from completed gameweeks this season. Draft uses saved league results. This does not establish a historical world record. Change the target to count outcomes at or above it. A higher-upside option appears only when a separate simulation confirms a better upper tail. The shortlist uses 1,024 shared simulations followed by 4,096 independent evaluation draws. Zero hits in a finite sample do not imply impossibility.

On the owner-only preview host, enable the `fpl-match-status` and `fpl-weekly` meta flags. In the app directory, create a single handler using the following expression.

```js
require("./preview/weekly.cjs").createWeekly(require("./data/live.json"), require("./state/kwezi.json"))
```

Route only `GET /fpl/weekly.json` to that handler. The client sends `X-FPL-Preview: weekly` on same-origin requests. Keep the host private. The header is a request check and does not authenticate a user. Never serve the input files or persist responses. The handler reads official public data and has no account actions.

Visible panels recheck at expiry or on reconnect. Reuse ends at the earliest of five minutes from the oldest Classic input, ten minutes from Draft retrieval and the gameweek deadline. A changed fixture list stops the comparison. Offline or failed reads restrict the planner to a dated squad with no new transfers. Private changes after the public lock cannot be seen. Refresh the saved forecast and state after the supported deadline window. The date of the model and times of official checks are displayed separately.

### Reproducing the January review

Keep the issued model and season ledger intact. Use a clean scratch checkout to run the normal public pull, validation, state, bake, calibration, export and optional Solio stages after the last round is final. Pass its data folder and a fresh, private weekly response to the generator. Keep that response ephemeral and outside Git. The solver uses the existing Python pipeline dependencies.

```sh
node pipeline/attack_pool.cjs "$FRESH_DATA" "$PRIVATE_PACKET" Haaland > "$TMPDIR/weekly-form.json"
# With the updated weekly form installed, obtain a fresh private response.
node pipeline/month_plan.cjs < "$PRIVATE_PACKET" | python3 pipeline/month_plan.py > "$TMPDIR/month-plan.json"
node --test preview/*.test.cjs qa/*.test.cjs
```

Compare every player's weekly points to the scratch model before replacing `preview/weekly-form.json`. This file carries public form changes, team statistics, a dated second opinion and two proposed squads. It contains no private response, roster ledger or account details. Ship it alongside the private weekly handler. The browser applies the update to a separate engine only when the saved model version, event, deadline, fixtures and settled minutes agree. Rebuild the underlying season plan before the next rollover.


Ship the reviewed month-plan.json and month-calendar.cjs beside weekly.cjs. The monthly file contains proposed player IDs, chip labels, objectives, solver bounds and the earlier weekly scores protected by the final solve. Check that every score matches the solver bound within 0.001 and replay all routes with the current packet before updating the preview. Run the tests again after replacing the proposals. Never store the response or solver input in the repository. The full monthly forecast expires at the first lock. Rerun the season pipeline before using later weeks as live advice.

### Owner-reported Wildcard

The fixed owner-only host can supply an optional `fpl-reported-wildcard` meta tag alongside `fpl-weekly`. Its content is a base64-encoded JSON object with `chip` equal to `wildcard`, numeric `gw`, the exact `deadline`, a `checked` UTC timestamp and a nonnegative integer `moves` count reported by the owner. Keep the report outside Git. Never emit it to other users.

The report is valid only between the previous lock and the matching Wildcard 1 deadline. It changes the visible Classic options and instructions. It cannot modify the locked squad, prices, budget or history. A reported move count cannot identify transfers. All proposed changes remain relative to the last public lock. Confirm prices and the transfer cost in the official game.
