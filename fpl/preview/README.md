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
