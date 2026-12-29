# IMPROVEMENTS.md — the improvement register

Every session adds to this list, builds everything on it that can be verified, and says plainly why the rest waits. "Shipped" means a named check in the QA suites proves it; nothing is marked shipped on the strength of reading the code.

Status on 26 Sep 2026 (plan week 3): 55 items shipped across two sessions, then a 64-finding adversarial review round fixed and proven (section R), then a visual round (section V, 14 items) and on 27 Sep the chart readout and progress photos (V15, V16, formerly K13 and K4), then a visual audit (section U, 87 confirmed findings, all fixed), then a second audit of the states the first never opened (section W, 91 confirmed, all addressed); 16 queued with the reason; 6 not possible from a web app, with the honest alternative.

## A. Correctness and coherence (every tab tells the same story)

| # | Item | Status |
|---|---|---|
| A1 | Coach's Brief read the retired run plan: "Long Run" on Sundays, "Easy Run" on Tuesdays | Shipped 26 Sep · X1 |
| A2 | Home Today card showed "RACE DAY — Absa" every Thursday from week 9 | Shipped 26 Sep · X1 |
| A3 | Peak week: Legs B on D-3 contradicted the peak card; D-1 is now a 30-minute upper pump (card, Brief, button, Jump In agree) | Shipped · X2 |
| A4 | March route rate exploded near the check (+6.9 kg/week, 7,590 kcal); every route now stops at 1% of bodyweight a week and prices the gap | Shipped · X5 |
| A5 | Milestone card printed a rate the engine was not using; it now prints the engine's rate and the route's need | Shipped · X5 |
| A6 | March targets shrank week by week with no data; they are now anchored to the Day-1 weigh-in | Shipped · X5 |
| A7 | Deload Friday: Brief said "pump" while the card said "full rest"; pump buttons hidden on the one rest day | Shipped · X3 |
| A8 | Week strip called every Friday "Rest"; it is "Pump" except in deload weeks | Shipped · X3/X4 |
| A9 | Roadmap: "Week 9 — first bulk block banked", "concurrent", "Running drops away", "second race" | Shipped · X6 |
| A10 | "1 weeks away" → counts days under two weeks | Shipped · X5 |
| A11 | Strength pillar "natural peak ~95 kg" unlabelled next to "102 kg @ 24%" | Shipped · X4 |
| A12 | Run-era copy on Lift, Numbers, Guide, Fuel, Track, footer, disclaimer, page description | Shipped 11 + 26 Sep · W, X16 |
| A13 | Dates were a day early in Johannesburg before 02:00 and in every date sum (UTC slicing) | Shipped 11 Sep · W |
| A14 | Session-time estimate ignored the Legs & Back focus and the aggressive extra set | Shipped 11 Sep · W |
| A15 | PR toast crashed on Extras and Upper exercises (missing from the exercise map) | Shipped · X15 |
| A16 | A second tape entry on the same day wiped the first (waist lost when arm was logged) | Shipped · X14 |
| A17 | Restoring a backup without lifts could crash the Track tab (wrong empty type) | Shipped · X14 |
| A18 | Fast-track card said "crosses week 8" meaning eight weeks from today | Shipped |

## B. Training intelligence

| # | Item | Status |
|---|---|---|
| B1 | Auto-progression on every exercise card: double progression from your last session at the same location; top sets recognised; deload weeks drop to ~65%; home kit progresses by tempo, not load | Shipped · X8 |
| B2 | Region tracker: hard sets logged per region this week vs the plan, with last week beside it (calves, hamstrings, glutes, quads, lower, mid and upper back) | Shipped · X9 |
| B3 | Strength curves: estimated 1RM per exercise straight from the Lift log, table of bests, change since first session, PB flags | Shipped · X9 |
| B4 | Sessions record home or gym, so curves and targets never mix 15 kg bells with a barbell | Shipped · X8 |
| B5 | Readiness: a logged night under 6 h turns the first compound into RIR 2 and drops the aggressive extra set (Brief and Lift) | Shipped · X7, Y |
| B6 | Legs & Back focus, calves four days a week incl. tibialis, region map (earlier sessions) | Shipped |

## C. Body composition and fuel

| # | Item | Status |
|---|---|---|
| C1 | Scan body fat (DEXA, InBody, Bod Pod) sets the profile and outranks an older tape estimate | Shipped · X13 |
| C2 | Tape estimator (US Navy), one-tap apply (earlier) | Shipped |
| C3 | Maintenance-week macros replace "Race Week"; beta-alanine reason is lifting-only | Shipped · W |

## D. Device and platform technology

| # | Item | Status |
|---|---|---|
| D1 | Installable offline app: web manifest, service worker (network-first page, versioned cache stamped by the build), PNG icons incl. 180 px Home Screen icon, only active when served over https | Shipped · PWA 8/8 |
| D2 | Screen stays awake while Lift is open (Screen Wake Lock, toggle, feature-detected) | Shipped · X10 |
| D3 | Rest timer runs on the wall clock, so a locked phone no longer freezes it; audio cue at zero; +15 s restarts a finished timer | Shipped · X11, WebKit |
| D4 | Google Fonts no longer block the first paint (the app opens instantly on bad gym signal) | Shipped · X16 |
| D5 | One-tap "Publish app" workflow for GitHub Pages | Shipped (needs Pages switched on once) |

## E. AI

| # | Item | Status |
|---|---|---|
| E1 | "Copy this week for Claude": a plain-text check-in with weigh-ins, tapes, sleep, every set, sets per region, four questions and a no-guessing instruction; clipboard, share sheet or a selectable box | Shipped · X12, WebKit |
| E2 | Ask the coach inside the artifact: a sheet with streamed answers, Stop, eight turns of follow-up, grounded on a JSON of his own numbers, read-only tools where the viewer allows them (LEDGER 36) | Shipped 12 Nov 2026 · qa/ai.js core A1-A14, D1-D3 |
| E3 | The Weekly Review explained in three parts; a second tap makes no call | Shipped 12 Nov 2026 · qa/ai.js core B1-B5 |
| E4 | Session debrief with the engine's own next targets printed under Claude's points | Shipped 12 Nov 2026 · qa/ai.js core C1-C4 |
| E5 | Log by a typed or dictated sentence, or from a Garmin/Strava/Health screenshot: preview, confirm, the app's own ranges, Undo | Shipped 13 Nov 2026 · qa/ai_log.js L1-L8, S1-S5 |
| E6 | Meal estimate from words or a photo; nutrition labels read as printed; a daily protein tally (`cb2_meals`) | Shipped 13 Nov 2026 · qa/ai_log.js M1-M7, N1 |
| E7 | "Which races fit my 10K build?" picks rendered from the app's own rows; "How was my last run?" | Shipped 13 Nov 2026 · qa/ai_log.js F1-F2 |

## F. Data safety

| # | Item | Status |
|---|---|---|
| F1 | Track's Export writes the full backup (it used to skip sleep, resting HR, steps and settings) | Shipped · X14 |
| F2 | Restore accepts the older export format and refuses keys that are not the app's own | Shipped · X14 |
| F3 | Location, fuel tier and wake-lock settings travel with the backup | Shipped · X14 |
| F4 | Four copies (device, IndexedDB vault, Claude account mirror, backup file) and the backup-age clock (earlier) | Shipped |

## G. Events calendar

| # | Item | Status |
|---|---|---|
| G1 | Past events drop off, countdowns ("in 8 days"), radius-true empty text, anchors box computed from data | Shipped 11 Sep · W |
| G2 | Every hand-typed "~N km" removed; all distances computed from home; 22 venues re-located on OpenStreetMap | Shipped · X16 |
| G3 | Verified corrections: Deadly Dozen two days (19–20 Sep), Hollywoodbets moved to Nasrec and sold out, Versus sold out, Warrior #3 at Syringa Park, NPC show at Silverstar Casino, Hope In Motion 18 Oct (was 6 Sep) | Shipped |
| G4 | Unverified Deadly Dozen Pretoria date removed | Shipped · X16 |
| G5 | 11 verified additions (Fat Cats 10K, Sandton Half, Cotlands, Chillie Runners, Stronger Fun Run, Rosebank Pink Run, Thembisa, Tommy Malone, Cuba Solidarity Walk, Ryobi trail run, SA Day 8 km) | Shipped · X16 |
| G6 | Calendar refresh helper: reads Peak Timing and 12 months of RaceSpace, reports new events and moved dates for approval, never edits the app | Shipped · self-test in QA |
| G7 | 32 parkruns inside 30 km from parkrun's own list; nearest is Golden Harvest, ~3 km | Shipped 11 Sep |

## H. Engineering and quality

| # | Item | Status |
|---|---|---|
| H1 | GitHub Actions CI on every push: Chromium suite, offline acceptance, WebKit acceptance, and a check that dist/ equals a fresh build of src/ | Shipped (first run on push) |
| H2 | qa/run.sh used to pass even when checks failed (piped through tail); now fails on any failure | Shipped |
| H3 | Every new test group runs in its own browser context, so seeded data cannot leak between tests | Shipped |
| H4 | QA runs in Africa/Johannesburg time; WebKit context too | Shipped |
| H5 | Screenshot helpers: qa/shot.js (whole view), qa/clip.js (region), qa/elshot.js (one element) | Shipped |
| H6 | Build is deterministic and stamps the offline cache with a content hash | Shipped |

## I. Accessibility and polish

| # | Item | Status |
|---|---|---|
| I1 | Reduced-motion users get no animations | Shipped |
| I2 | Labels for the rest-timer buttons and new inputs | Shipped |
| I3 | Track tabs fit at 390 px (Weight, Lifts, Regions, Tests, Tapes); five-button engine row wraps | Shipped · X9 |
| I4 | "Fill" button no longer stretches across the Last-time box | Shipped |
| I5 | Header subtitle truncates cleanly instead of sliding under the chips | Shipped |

## R. Review round (26 Sep): 64 verified findings, all fixed

| Area | Findings | Proof |
|---|---|---|
| Progression and history (home ranges, deload anchor, aggressive rule, location, bodyweight sets, labels, steps) | 13 | Section Y |
| March engine (Day-1 anchor, pricing from Day 1, band slowdown, after-milestone, Cut wording, waist rule, roadmap start) | 12 | Section Y |
| Offline app (errors and stalls fall back, cache bypass, full-asset stamp, update on resume, status-bar safe area) | 5 | PWA 10/10 |
| Data safety (vault restore, false toast, settings reload, scans, imports, export contents) | 9 | Section Y |
| Calendar data and helper | 13 | Section Y, helper self-test 9/9 |
| Tests and docs honesty (mutant-proof checks, disclosures, gotchas) | 12 | Section Y, docs |

## V. Visual round (26 Sep): measured at 390 px, fixed, proven

| # | Item | Status |
|---|---|---|
| V1 | Roadmap chart and FFMI gauge drawn at 680 units, labels 4–6 px on the phone | Shipped · Z1, Z2, WebKit visual |
| V2 | ETA and fast-track labels under 10 px | Shipped · Z1 |
| V3 | Chart engine: true scale (320), 11 px labels, monotone curves, round ticks, latest-value pill, halos, screen-reader labels | Shipped · Z1, Z2 |
| V4 | Roadmap: round ticks, month-and-year dates, legend (ceiling label sat under the data) | Shipped · Z5 |
| V5 | ETA legend; milestone value no longer breaks mid-phrase | Shipped · screenshot |
| V6 | Fast-track header doubled dash | Shipped · Z6 |
| V7 | Text floor: micro-labels 10–10.5 px, tab labels 10 px, units 11 px | Shipped · Z3 |
| V8 | Tap targets: segments, tabs, buttons ≥ 40 px, set buttons 38, Fill 36, tick hit area 42, delete 35×38 | Shipped · Z4 |
| V9 | Undo after deleting a weigh-in, tape entry or lift | Shipped · Z7, WebKit storage path 3 |
| V10 | "Strength" pillar showed bodyweight, now "Mass"; ring label fits the ring | Shipped · screenshot |
| V11 | Weight target band, Lifts chart in kg, Tapes chart as change since the first tape | Shipped · screenshot, section X |
| V12 | Fonts cached by the installed app for offline use; clean failure with no copy | Shipped · PWA no-network path only (sandbox cannot reach Google Fonts) |
| V13 | Screenshot helpers render with the real typefaces (qa/fonts, qa/fontroute.js) | Shipped · probe reports Manrope and IBM Plex Mono loaded |
| V15 | Touch a chart to read any point (weight, lifts, tapes, roadmap, ETA, fast track); arrow keys; no cut-off readings | Shipped 27 Sep · Z readout ×3, WebKit readout |
| V16 | Progress photos on the phone: front/side/back, first-vs-latest compare, Undo, space used, save to Files or iCloud | Shipped 27 Sep · Z photos ×2, WebKit photos |
| V14 | Harness: one-line FAILs, null-safe UI steps, 390 px probe, WebKit shot helper | Shipped · mutation run 255/261 with 6 named FAILs |

## U. Visual audit (27 Sep): 94 reported, 87 reproduced by a second agent, all fixed

| # | Area | Findings | Status |
|---|---|---|---|
| U1 | Tokens, header, toast over the rest timer, timer controls | 4 | Shipped · AA tokens, AA header, screenshot |
| U2 | Home: backup warning colour, Brief nudges, milestone weekend, strip, Jump In, placeholders | 20 | Shipped · AA home, AA milestone weekend |
| U3 | Lift: opens on today, home chips vs rows, Add/Remove with Undo, Extras RIR, deload top set, copy | 19 | Shipped · AA lift ×2, AA lift home |
| U4 | Roadmap, ETA, Numbers, Guide, engine: FFMI 25 band, tags, signed numbers, Mini-Cut I after the check | 21 | Shipped · AA cut mode, AA engine, AA roadmap and Guide |
| U5 | Fuel: plan numbers from the plan, live mode name, sized advice, one protein figure, one beta-alanine and citrulline protocol, lifter copy, tiles, divider | 13 | Shipped · AB fuel, AB fuel cut, dose check, AB events live (divider) |
| U6 | Events: name line, date order, past-month copy, "just outside", placement rule, keep your place (and live chips, which the verifier called cosmetic; done anyway) | 4 | Shipped · AB events, AB events live, AB fuel/events |
| U7 | Track: region bars that never filled below 60% (--bad), selects, date width, neck note, Tests title, backup buttons, band label | 6 | Shipped · AB track, screenshot |
| U8 | iPhone-only: fields under 16 px (focus zoom), sticky hover, desktop spinners; SA spelling | critic | Shipped · AB iPhone, WebKit iPhone, AB copy |

## W. Audit round 2 (28 Sep): 99 reported, 91 confirmed, all addressed

| # | Area | Findings | Status |
|---|---|---|---|
| W1 | Engine: body fat out of date (banner + one tap, header and ring only when lean mass exceeds the ceiling), ETA at or over the ceiling, engine follows the roadmap after the check, week counting past 104, ETA logged-rate cap, DEXA in the Day-1 week, route step and cut lengths, weight band during the cut | 12 | Shipped · AC-engine ×11, webkit engine |
| W2 | Plan copy: March card after the weekend, route-aware Roadmap and Aggressive copy, cut copy in Fuel/Numbers, next milestone, fast track anchored to Day 1, Reality check threshold, trend copy in a cut, compact peak card | 13 | Shipped · AC-plan ×14 |
| W3 | Coaching: attendance, stall in a deload, waist brake in a cut, first-week rate and creatine water, short-night rules, Extras pump, Volume-day titles, today's session done/half done | 17 | Shipped · AC coach ×23, webkit home |
| W4 | Lift: same-location Last time, deload Fill, guided Next, home PR names, bodyweight and 0 kg bar, deload plotting, peak-week Lift and Fuel, midnight rollover, +1 set only while Aggressive is live, block emphasis never trimmed | 15 | Shipped · AC lift, midnight, cal and charts-07 ×21, webkit lift · block volume cut withheld (K17) |
| W5 | Data safety: range checks, decimal comma, import dates/values/skips, storage-blocked honesty, Restore confirmation, Copy honesty, calendar-day backup age, error toasts | 15 | Shipped · AC data ×10, webkit data · 9 breakages gave 9 named failures |
| W6 | Layout: toast width, macro tiles, delete buttons, landscape, long chart axes and readout names, list paging, landscape photos, year on long histories, gauge labels, lean tiers | 21 | Shipped · AC-ui ×11, webkit layout |

Also shipped with round 2: a 624-render sweep (dates × seeds × modes × routes, 390 and 375 px) run by hand; it is not part of run.sh yet.

## R3. Round-3 polish (29 Oct 2026): shipped, each proven by a section R3 check that fails under a mutation
| # | Item | Status |
|---|---|---|
| sw-01 | Page fetch waits at most 3.5 s, then serves the cached app | Already in sw.js before this round; PWA suite covers it |
| sw-02 | `#updBar` "New version ready · tap to reload" (`updBarShow()`, wired in `pwaBoot` to a waiting/installed worker or a controller change) | Shipped · R3 sw-02 |
| perf-01/10 | `_tips` capped at 60 (`TIPS_MAX`, `tipCap()`), oldest dropped, the chart just drawn kept | Shipped · R3 perf-01 |
| perf-02 | `isDeloadWeek()` cached per date and mode | Shipped · R3 perf-02 |
| wake-01 | A wake-lock release that arrives while the request is pending is honoured (`_wlPending`, `wakeWant()`) | Shipped · R3 wake-01 |
| visual-04 | Boot placeholder in every view section of the shell | Shipped · R3 visual-04 |
| dead-code-11 | Four locals with no other reference (ffmiOf, xs, _nxD, d0) removed | Shipped (esprima scan + grep) |
| sci-08 | Baseline note: every monthly tape compares like with like | Shipped · R3 sci-08 |
| sci-10/11 | Muscle-memory card stated as a model, not a promise | Shipped · R3 sci-10/11 |
| new | Neck in the baseline tapes row (5 tapes) with a placement note | Shipped · R3 neck |
| new | Brief: D3 only if a blood test shows low | Shipped · R3 Brief |
| new | Quick log Sleep row into `cb2_sleep` (no new key) | Shipped · R3 Quick log |
| new | Data card "This copy" line (`thisCopyHTML()`) | Shipped · R3 Data card |
| vis3-04, vis3-06, vis3-07 | Not built: no defect could be located from the brief (vis3-07: the 12-month list never contains a past month) | Open, needs a screenshot or anchor |

## AU. Audit fixes (12 Nov 2026): 29 verified findings, 22 unique: 18 fixed, 3 already closed by the 14 Nov build, 1 queued (K22)
Each is pinned by a section AU check that fails under its own mutation.
- Brief reads `dayPlan()` (AU1-3). Visible run log on Lift and the Runs tab on Track (AU4-11). Stale copy, numbers from the engine (AU12-19, AU34). Creatine nudge length (AU20). Check-in carries the runs (AU21). Legacy restore keeps what the file lacks; the backup clock moves on his answer (AU22-23). Goal race gone after race day (AU24). Strava held runs merge when the account read settles; honest failed-read line (AU25-26). Race line repaint and saved-list date (AU27-28). Organiser dates beat the aggregator, with a conflict line (AU29-31). Busy saves say wait; photos retry once (AU32-33).

## K. Queued (not built yet) — what each needs

| # | Item | Why it waits |
|---|---|---|
| K1 | Plate-accurate targets (round to the plates you own) | Needs your plate inventory once; 2.5 kg steps assume a full commercial rack |
| K2 | Per-exercise stall detector with a named fix (swap, reset 10%, rep-range change) | Needs 3+ weeks of your logs to tune without false alarms |
| K3 | Weekly volume auto-tuning per region (add a set where recovery allows) | Same: needs logged soreness or performance trend, not guesses |
| K5 | Calendar helper: more sources (Webtickets, Howler, EntryNinja) | Those pages render with scripts; needs a browser-driven scraper and a test fixture for each |
| K6 | Auto-add to the app from the helper's report | Deliberately not done: a human approves every event (standing rule) |
| K7 | Moot since 24 Oct 2026: the soft milestone, routes and peak week were removed (LEDGER 8-9). | Closed. |
| K8 | Protein-per-meal tracker | Only worth it if you will log meals; say the word |
| K9 | Heart-rate-variability readiness | Needs HRV in the Shortcut export (Garmin writes it to Apple Health on some models) |
| K10 | Dark/light theme switch | App is dark-only by design; low value for the effort |
| K11 | Home Screen reminders at 04:30 and 20:00 | Web push on iPhone needs a push server; the Shortcuts app can do it today (see IPHONE.md) |
| K12 | Split the 380 KB single file into modules | Only if the file becomes hard to edit; single-file is a feature for the phone |
| K15 | Moot since 24 Oct 2026: the soft milestone, routes and peak week were removed (LEDGER 8-9). | Closed. |
| K16 | A third look at what the two audits still did not open | Still unexamined (from the critics): the iPhone keyboard covering the set grid while you log; the Events tab once the calendar snapshot goes stale (late 2027); corrupt, legacy or hand-edited backups; the share-sheet and download fallbacks; switching Gym and Home in the middle of a session; catching up a missed day; the Claude-account mirror states; VoiceOver (the set-done ticks and delete icons have no text label); a cold launch offline; a year of watch history imported in one paste; the installed Home Screen app opening with the data still in Safari. Worth one more round once there is real data |
| K17 | Specialisation blocks: take the other muscles to maintenance? | Yours to decide. The Guide says the block's muscle takes 16-20 hard sets and everything else 6-8; built literally, weekly hard sets fall from about 177 to 101-121 and a Push B becomes seven single sets, which also contradicts the Guide's "total weekly work stays about the same". Shipped: the block's muscle takes the Guide's dose and is never trimmed; the rest keeps its base dose. If you want the literal version it is one edit (the batch is kept), and the Guide sentence would say so |
| K18 | Moot since 24 Oct 2026: the soft milestone, routes and peak week were removed (LEDGER 8-9). | Closed. |
| K33 | Moot since 17 Nov 2026: nothing on the Fuel list is imported (LEDGER 24-25), so there is no landed cost to find. | Closed. |
| K34 | Re-check the Fuel prices the 17 Nov live drift run could not read | `node tools/price-refresh.js` on 17 Nov 2026 met bot checks at Wellness Warehouse, Dis-Chem and Faithful to Nature, so those lines were "check by hand"; it also reported Lucky Star pilchards at R21.99 against the R19.99 of 15 Nov (kept, by the 17 Nov instruction that unchanged Woolworths lines keep their 15 Nov prices). The next session with a browser-grade fetch reads them and writes a new dated evidence file. |
| K35 | Casein certification for the South African tub | Informed Choice lists the UK-made Gold Standard 100% Casein, and the Dis-Chem tub carries the UK barcode, but the database entry for Africa could not be read on 17 Nov 2026; the app says "no certification verified for this tub" until it can. |
| K36 | Magnesium at 350 mg | The Metagenics label directs 100-300 mg a day, so the card costs three tablets (300 mg), below the 350 mg line in its highest dose. Whether to keep the 350 mg line or follow the label is a programme call for Kwezi. |
| K14 | Check the visual round on your iPhone | The sandbox WebKit is Playwright’s build, not iOS Safari; open the published app on the phone and report anything that looks off |

- **K19 Second heavy exposure for bench and squat.** Both are heavy once a week (Push A, Legs A). A second top-set day adds exercises and volume, so it is Kwezi's call. Queued 29 Oct 2026.
- **K20 Strength decisions to confirm (29 Oct 2026).** (1) A missing RPE holds the top-set load. (2) The test gate: fewer than 4 lift days the week before, sleep under 7 h, or a review flag. (3) Tests only in weeks 12/24/36/48. (4) Roadmap re-test tags moved to those weeks. (5) Home mode still shows RIR 0. (6) The two whey picks are costed on different bases (per shake versus per gram of protein); cosmetic.
- **K21 Three calls made on 12 Nov 2026 when Day 1 moved to Sat 14 Nov and the race stayed on Fri 12 Feb 2027; each is yours to reverse.** (1) The Base week that went is the old week 5 (8 x 400 m at 5 km pace); the alternative was to drop a Threshold week. (2) 5 km trials on weeks 4, 8 and 11 (Tue 8 Dec, 5 Jan, 26 Jan), by swapping the Tuesday sessions of weeks 7/8 and 10/11; the last trial is 17 days before the race. (3) Week 12 is both the taper and a lifting deload: the taper's runs go as written (not halved), the lifts deload, and the week-12 strength test (from Sat 30 Jan) now sits 13 days before the race. Say so if you would rather skip that test or move it.
- **K22 Creatine loading against the two-window rule (12 Nov 2026 audit).** The loading copy says "20 g today split across four meals"; your supplement rule is two windows only, 04:30 and 20:00. Options: (1) 10 g + 10 g inside the two windows for the loading week, or (2) keep four doses with meals as a stated loading-week exception. Nothing was changed; the nudge now shows for 7 days and counts them.
- **K23 The pre-start "Focus" tile.** On the day before Day 1 it reads "Week 0 · Base block" while the Legs & back block starts the next morning. Cosmetic, one day a cycle; queued, not built.
- **K24 Reading blood-test results with Claude.** Medical data and a medical reading. Not built; needs your yes and a decision on wording ("see your doctor" stays the answer for anything out of range).
- **K25 In-app evidence check against PubMed.** A real connector call was read on 12 Nov 2026. Its terms need a link beside every article shown; the app's rule is no links in copy. Options: allow DOI links in evidence answers only, or leave it out.
- **K26 Spoken input and read-aloud inside the page.** The viewer has both, but neither is offered in the iPhone app or Safari today, so on your phone they would be invisible. The keyboard's own dictation already works in every text box.
- **K27 Not built on purpose.** Judging physique or lifting form from photos (unreliable, and progress photos stay on the device); Claude writing sets, phases or doses (programme changes are yours); Claude pricing a grocery list (prices are verified at the shop, LEDGER 3, 24, 25).
- **K28 Independent review of the AI layer. Done 13 Nov 2026 for part 2 and the shared call site.** Three lenses (runtime contract, data safety, iPhone use) and an audit of the fixes: 35 findings over two rounds and two more in the fixes themselves, all fixed, each with a check (qa/ai_log.js blocks V, V2, X, Y, Z). The first round's verifier agents were lost to a usage limit; I checked those findings against the code; the second round's audit found nine closed and sent four back, which were fixed again. Part 1's own surfaces (the coach sheet, the explain and debrief boxes) were read as far as part 2 touches them; a full pass on them alone is still worth doing.
- **K29 Back-dated sets from a note or a notebook photo.** Sets now save under today only, because no screen can edit or delete a past session's sets and a misread would feed the next target. Bringing back-dating back needs a way to open a past session on Track (Lifts) and change or remove its sets, with Undo. No programme change; say the word and I build it.
- **K30 Two devices, one account copy.** The account copy is whole-state, newest wins. If a device's restore fails and you then log on it, its next successful open can write its short log over the fuller copy (this predates the AI layer and applies to a typed weigh-in as much as anything). The fix is a per-row merge on restore; it changes the storage design, so it is queued for its own round with its own review. Until then: if the Data card ever says the account copy could not be reached, do not log on that device; reopen first. **Designed and challenged on 14 Nov 2026, not built.** A designer traced seven ways a copy can be overwritten from the code (four can lose data today: a failed account read followed by logging, a read that lands after the first write on a fresh phone, two devices alternating, and offline logging on both) and proposed a 28-line guard: a device-local marker `cb2_acctseen` (the account copy this device last matched, outside `BACKUP_KEYS`), a hold when both sides moved since then, the Data card asking "Use account copy" or "Keep this device's", and an in-session generation check in `acctStore`. An independent skeptic said queue it, for six reasons that are the work list for the build: it changes a restore decision (a device that moved is held where it used to take a newer copy); a vault restore after cleared site data gives a false hold; a hold shows only on the Data card, not on Today or the storage banner; "Use account copy" skips the meal carry-over; the marker is written only after the network write, so a close during the flush can cause a false hold; and nothing was run in a browser. With one phone and an empty account copy, none of the four paths is open on Day 1.
- **K32 One storage check is intermittent (found 14 Nov 2026). Shipped 22 Dec 2026 (test only)** GitHub failed on it again (job 157516181369, a records-only commit). The second tab now checks for the first one's weigh-ins at document start, before any app code; an empty store marks the run blind, and it is run again on that word alone. Under four busy loops the old check failed 3 of 24 runs with the detail GitHub printed, the new one passed 24 of 24 (7 blind runs thrown away), and with the app's two-tab handler disabled it failed 8 of 8. As first recorded: "AD-S1 two copies" (a second open tab picks up the first one's save) failed once in twelve isolated runs on the build that shipped on 13 Nov and passed twelve of twelve on tonight's build: a pre-existing timing fault in the test, not in the app as far as the evidence goes. It then failed in four of five full local runs tonight, and a trace taken from page load (every storage write and event in both tabs, without changing the check's timing) showed why: in the failing run the second tab booted with an empty local store (it wrote a fresh default profile and held only its own weigh-in) and the first tab received no storage event in 12 seconds, so the two test tabs never shared storage and the app's two-tab handler had nothing to react to. In a passing run the event arrives within about 270 ms and the app reloads as designed. CI run 28 (GitHub's runner) passed the whole chain on this build. The fix is in the test's setup, not the app: before the second tab saves, wait until it can read the first tab's two weigh-ins (reload it once if not), and say so in the check's detail when the browser does not share storage. Queued so it is fixed on purpose and proved with repeated runs, not waved through.
- **K31 Week 1 of the late start (14 Nov 2026): one call made, yours to reverse.** Day 1 moved to Sun 15 Nov and the Saturday-start week stayed, so the dates of every later week, deload, test, trial and the race are unchanged. The cost: week 1 has four lifts, not five, because Legs A on Sat 14 Nov is not made up, and the legs get one heavy day that week (Legs B, Thu 19 Nov) instead of two. Options if you want it back: (a) add Legs A to Wed 18 Nov beside Pull A this one week (the app's own estimates in the block: Pull A about 105 min and Legs A about 99 min at the gym, so well over three hours; splitting it morning and evening is the only sane way), or (b) move the whole plan to a Sunday-start week (every week, deload, test and trial date in the app, the calendar and the run plan shifts by one day, while the race stays on Fri 12 Feb, so race week would need re-planning). Neither is built; the app counts week 1 as four lifts and never calls the Saturday missed.

- **K37 Restore reload can lose the restore (pre-existing, found 17 Nov 2026, confirmed 21 Nov on two builds).** In headless Chromium on file://, Restore writes localStorage and reloads 600 ms later; in some runs the new page reads storage from before the restore, and with the IndexedDB vault hidden the restore is lost (3 of 16 runs). Over http it never happened (0 of 16). The vault normally repairs it. Fix to build: read back what Restore wrote and only reload once it reads true; check it on the iPhone file and in the artifact viewer.
- **K38 One Rewards check crashes instead of failing (RW19).** With the card hook removed it throws reading `.vit.goal` instead of printing a FAIL line; make the step null-safe.
- **K39 content-visibility (SPD-6) not shipped.** It moved Lift scroll targets and Fuel/Guide shots. It needs a measured fixed size per block, or render-once-then-enable, plus shot and scroll-target checks.
- **K40 Vault and the abrupt close (Polish B trade-off).** In Safari's engine an abrupt close can lose the last 0.5 s of typing from the vault (local storage keeps it). Check on a real iPhone, together with the 46 px header under the 47 px top inset and the tab bar over the home indicator.
- **K41 A carried row with only an RPE typed.** `{rpe}` stays in entries; after a reload the row shows only that RPE and not the carried reps and kg. Decide whether a reload should keep the suggestion.
- **K42 Taper, lifting deload and the test week (queued 30 Nov 2026; mostly overtaken on 4 Dec 2026).** With the race in plan week 10 (Day 1 = Sat 5 Dec), the taper is week 9 and is not a lifting deload, week 11 is an ordinary five-lift week and week 12 (deload + strength test, Sat 20 Feb) follows it, so the test gate's 4-lift floor no longer meets a race week. Still his to decide: whether the week after the race (week 11) should be an easy lifting week.

- **K43 Threshold count: the plan has one threshold session (week 5, Tue 5 Jan 2027, since 4 Dec 2026; week 7 before that) because week 6 is the deload that follows. Approved 30 Nov 2026 (option 2).**
- **K44 Training-tips image (1 Dec 2026, Kwezi: "only incorporate what makes sense").** Kept out of the programme until he approves each set or exercise change. Sensible and worth a look: (a) more medial and rear delt volume (lateral raises, rear-delt fly, face pulls) within the existing shoulder band; (b) a lagging-muscle add-on on leg day (e.g. calves or biceps) only if the weekly set limits allow; (c) pinwheel curls as the brachialis exercise. Not adopted: the "growth hormone and testosterone on leg day" claim (short post-workout spikes do not drive growth), a PR every session (too much fatigue after a layoff), and dropping the push-pull-legs split (the week is built around it). Needs his yes before any change.
- **K45 Leave, 11 Dec 2026 - 11 Jan 2027 (Kwezi, 4 Dec 2026: "more time to eat exercise and rest"; queued, not built, standing rule 46).** Recorded as a fact in LEDGER 40; no programme change. Options for him to approve: (a) a fourth meal on leave days to reach the 3,150 kcal target more easily (the meal plan is unchanged); (b) an optional extra pump session on the leave Fridays beyond Upper B; (c) a longer sleep target (9 h) in the Weekly Review for the leave weeks; (d) nothing, because week 6 (Sat 9 Jan) is the deload and the plan already has five lifts and three runs. The healthy-gain pace is capped by the band and the waist brake, not by time, so more training hours alone do not raise it.

- **K46 (4 Dec 2026)** Teach tools/price-refresh.js to read Shopify compare_at_price as the shelf price and variants[0].price as the special (Wellness Warehouse, NPL), so a sale is reported as a special and not CHANGED.
- **K47 (4 Dec 2026)** Hand check before the next session keeps it: Wellness Warehouse Charava Magnesium Glycinate 60s (404 on 4 Dec); the Electrolytes "also" line stays as dated 17 Nov until then, and is removed if the product is delisted.
- **K48 (4 Dec 2026)** Hand check: USN BlueLab 100% Whey, Unflavoured 908 g (product handle returned nothing; the store list shows plato-bluelab-100-whey 704 g and 15-sachet variants at R699.95 and R689.95). Re-add a USN "also" price only when a product page confirms the variant.
- **K49 (4 Dec 2026)** Edenvale coordinates: the OSM school point may not be the page's corner address gate; check on a map before travelling.
- **K50 (5 Dec 2026, Kwezi's decision, RESEARCH_LEAVE Task C1)** A third food or supplement window at midday while at home. Small upside (3,150 kcal easier to eat); breaks the two-window rule (LEDGER 6). **Shipped in v18.5 (11 Dec 2026)** as he chose it (K72): leave days only, lunch at about 12:30, the meal plan's own lunch and no extra food, half the beta-alanine there on a leave run day; off leave the two windows stand. V185-4a to V185-4e.
- **K51 (Task C2)** Split Legs A, Pull A, Legs B and Upper B into Part 1 and Part 2 on leave days. Upside is set quality late in 99-109 min sessions; cost is two warm-ups and logging that reads one session per day key.
- **K52 (Task C3)** Turn the optional Wednesday run into a walk during the bulk (weeks 1-9 `t:"opt"` to `t:"walk"`). Less interference and fresher legs for Legs B, but 4-5 km a week less running toward the 10 km. He can already choose this today without code. **Shipped in v18.5 (11 Dec 2026)** as he chose it (K73): "Easy walk — 30-45 min" on Wednesday for plan weeks 1 to 27 (to Wed 9 Jun 2027), the optional run back from week 28; race week keeps its own Wednesday. V185-1a to V185-1e.
- **K53 (Task C4, see K44)** More medial and rear delt volume after Sat 26 Dec (about +2 sets lateral raise on Push A, +2 rear-delt fly or face pulls on Pull A; delts 12 to about 16). Upper B is already about 105 min in the block. **Shipped in v18.5 (11 Dec 2026)**: +2 Dumbbell Lateral Raise sets on Push A from Mon 28 Dec and +2 Rear-Delt Fly sets on Pull A from Wed 30 Dec; measured in the app's own groups that is delts 12 to 14 and upper back 12 to 14 (the rear-delt fly sits under "upper back", so "about 16" was the two counted together). K76 sets the ceiling inside a specialisation block. V185-3a to V185-3e.
- **K54 (Task C5)** Move the deload and strength test so the last leave weekend stays full. Shifts the run deload and the week-12 test (Sat 20 Feb, K42); little muscle upside.
- **K55 (Task C6)** A faster or slower gain rate, or a tighter trim trigger (1.6 x to about 1.25 x). Faster adds scale weight, not muscle; slower leaves less fat to cut later.
- **K56 (Task C7, extends K45)** Leave extras: a fourth meal, a Friday pump session after Sat 26 Dec, a 9 h sleep target (needs the fourth meal because of the 20:00 and 04:30 windows).
- **K57 (5 Dec 2026, first-sight build, built only in minimal form). Partly shipped in v19.3 (22 Dec 2026)** Done in v19.3: both terms placed, the Roadmap "How the arc works" link, the Events jump bar (V193-4). Left, on purpose: #runFuel and #p22Score are not folded (the scoreboard is in use until the 22-day block ends on 26 Dec), and the #d1Lift note, the Numbers gain-card title and the GUIDE2 fixture are not built. As first recorded: `drugfree` and `e1rm` terms defined but not placed; no #d1Lift note; #runFuel and #p22Score not folded; Numbers keeps the old gain-card title; Roadmap #rmNow has no "How" link; Events has no jump bar; the GUIDE2 byte-equal fixture was not built; no WebKit-only first-sight checks.
- **K58 (5 Dec 2026, 4D build, parked with reasons in SPEC_4D.md section 8)** One live WebGL context (module v1.3), the two-ring 10K and block progress, lens default "First 13 weeks" while `planWeek()<=13`, `numU()` units treatment, emoji to line icons, settling digits, staggered entrance, View Transitions. Rejected outright: a future body, physique morph, count-up tickers, gyro parallax, haptics, a second WebGL scene. The Track figure sits below the first screen (y about 737).
- **K59 (5 Dec 2026, review round, not changed here)** `runForDate0`'s sleep/stress branch rewrites the next run to t easy ("Easy run or a walk") and so drops the plan's optional mark; callers that need the plan type (`weekCounts()`) read `runWeek()` instead. A later round could carry the original type through (for example `o.was`) so no caller has to re-derive it.
- **K60 (5 Dec 2026, v18.2)** `tools/calendar-refresh.js` compares dates only, not venues: it missed the Joburg North City Marathon venue move (Marks Park to Cresta Shopping Centre), which was found by reading the Peak Timing entry page by hand. Needs a venue comparison against the entry page text, reported as "moved" next to the date diff.
- **K61 (5 Dec 2026, v18.2)** RaceSpace answered HTTP 403 for every month on 5 Dec 2026, so the calendar tool's RaceSpace coverage was missing that day (Peak Timing alone was read). The report should say plainly when a source returned an error for every request, instead of listing no new events from it.
- **K62 (5 Dec 2026, v18.2 review)** The rename to "Trojan Om Die Dam" means `rcSame()` no longer matches a live "Om Die Dam Ultra" row (3 of 4 tokens, under the 0.8 rule), so a live source that lists it under the old name would add a duplicate. Low risk: the live layer reads RunningCalendar Johannesburg, which did not list it on 12 Nov 2026. Fix with an alias or a token rule, and a fixture in the AJ section.
- **K63 (5 Dec 2026, v18.2 review, for Kwezi's decision, not a fix)** On run days the Coach's Brief lists only the 20:00 half of the beta-alanine, while Fuel says only the daily total matters, so a run day gets half the daily dose. The supplement schedule was left as it is; say if you want the other half moved to 20:00 on run days or the Fuel wording changed. Extended 5 Dec 2026 (v18.3): on run days and race day the Brief lists only the 20:00 half of the beta-alanine, so in weeks 1-4 those days get 3.2 g, not 6.4 g. Five Fuel places say only the daily total matters: the Beta-Alanine 'How To Take It' and highest-dose lines, the Daily Timing 04:30 and 20:00 rows, and the dose tile '6.4 g /day × 4 wk'. Kwezi's call: move the run-day half to 20:00 (a schedule change), or word Fuel for the half dose on run and race days. v18.3 removed only the '4 × 1.6 g' option, which two windows cannot hold. **Shipped in v18.4 (11 Dec 2026)** on his "Yes to all recommendations" (LEDGER 42): the whole daily amount goes in at 20:00 on a run day and race day; lift days keep the split. Checks V184-1a, V184-1c, V184-3a, V184-3b, V184-4a.
- **K64 (5 Dec 2026, v18.2 review)** Dead Brief code: "Rest day — skip 04:30 entirely" and "Full rest — deload week" can no longer be reached, because every day has a lift or a run. (11 Dec 2026, v18.4: the Brief's line now comes from `suppDayTxt()`; its last branch, "No lift today — no 04:30 stack", is the same unreachable fallback and was kept as one.)
- **K65 (5 Dec 2026, v18.3 sweep, for Kwezi's decision)** Collagen + vitamin C is costed at R155 a month for 15 g before each of 13 heavy sessions, and its card says 45–60 min before Legs A, Legs B and Pull A. No schedule carries it: the Coach's Brief lift-day 04:30 line is caffeine + ½ beta-alanine (+ citrulline), and the Daily Timing 04:30 block leaves it out (e.g. Sat 5 Dec Legs A, Wed 9 Dec Pull A, Thu 10 Dec Legs B). The choice: add it to the 04:30 stack on Legs A, Legs B and Pull A days (a schedule change), or take it off the stack (the price guide and #stackTotal then drop R155). Nothing was changed. **Shipped in v18.4 (11 Dec 2026)** on his "Yes to all recommendations" (LEDGER 42): collagen with vitamin C is in the 04:30 stack on Legs A, Legs B and Pull A days (`collagenDay()`, read from `liftKeyFor()`), with "only if you lift today" on race-week Wednesday. Checks V184-1b, V184-2, V184-3a, V184-4b.
- **K66 (5 Dec 2026, v18.3 sweep, for Kwezi's decision)** Magnesium glycinate is costed as a nightly item: the Electrolytes pick, three 100 mg tablets 'before bed', R555 a month. Neither the Brief's 20:00 list (creatine, ½ beta-alanine, omega-3, D3, ashwagandha) nor the Daily Timing 20:00 block ('All five together with dinner') includes it, and the Occasion row 'Carbs / Electrolytes' calls electrolytes 'not a daily supplement'. The choice: add magnesium to the 20:00 window (a schedule change), or drop it from the stack and the monthly total. Nothing was changed. **Shipped in v18.4 (11 Dec 2026)** on his "Yes to all recommendations" (LEDGER 42): magnesium is in the 20:00 list on every day type and has its own Daily Timing row; the note counts `EVE_STACK`. Checks V184-1d, V184-3b, V184-3c, V184-4c.
- **K67 (5 Dec 2026, v18.3 sweep, price arithmetic, not copy)** The monthly costs of caffeine ('two capsules on each of 26 training days') and citrulline ('8 g on each of 26 training days') count 26 days. That matches neither the lift days (five a week, about 22 a month; the 04:30 stack is lift days only) nor every day (30). Changing it moves the cost basis in tools/prices/<date>.json, the app's price strings and #stackTotal together (gotcha 59), and the AG check (qa:1783) pins '26 training days'. The copy round left it as it is. **Shipped in v18.4 (11 Dec 2026)** on his "Yes to all recommendations" (LEDGER 42): both are costed on 22 lift days: R136 and R253 a month, stack total R3,034, with the evidence file changed in the same step. Checks V184-5a, V184-5b and the AG dose line.
- **K68 (5 Dec 2026, v18.3 sweep, for Kwezi's decision)** In the deload weeks after the race (week 12 = Sat 20 - Fri 26 Feb 2027, also the strength-test week, then 18, 24 …), runWeek() halves only runs with a km figure. The post-race runs are time-based (km 0), so 'Easy run — 30-40 min' stays whole while the run card says 'Deload week: half the running, no quality session.' (probed: runWeek(12) has deload:true and unchanged runs). The choice: halve them (for example 15-20 min), or say the halving applies inside the 10-week build only. Either changes what he runs or what the doctrine says (gotcha 46). Nothing was changed. **Shipped in v18.4 (11 Dec 2026)** on his "Yes to all recommendations" (LEDGER 42): `halfMinRun()` halves a run written in minutes in the deload weeks after the race; week 6 is unchanged. Checks V184-6a to V184-6c.

- **K69 (11 Dec 2026, v18.4, for Kwezi's decision)** Race-week Wednesday (10 Feb 2027): the plan makes Pull A optional ("Pull A as usual if you feel good"), yet the Brief prints the whole lift-day 04:30 stack; only the collagen carries "(only if you lift today)". If he skips the lift, the 04:30 caffeine has no purpose and the 04:30 half of the beta-alanine is missed. Options: mark the whole 04:30 line "only if you lift today" and send the full beta-alanine to 20:00 otherwise, or leave it. Not changed: the earlier session queued it the same way.
- **K70 (11 Dec 2026, v18.4 sweep)** The Electrolytes card sits in "Tier 3 — Hot-session fuel" while its pick is now a nightly item (magnesium at 20:00). Moving it to Tier 2 would reorder the stack, the price guide and the money card. Not changed: a layout choice, his to make.
- **K71 (5 Dec 2026, recovered on 11 Dec from that session's scratch file)** The race-week Wednesday question: on Wed 10 Feb 2027 the plan makes Pull A optional, but the Coach's Brief gives the lift-day 04:30 stack. It is the same decision as K69 above, which was written on 11 Dec without sight of this text. One decision, not two.
- **K72 (5 Dec 2026, Kwezi's choice, the recommended option)** K50's detail: on a leave run day the beta-alanine is split, half with lunch at 12:30 and half at 20:00 (a run day has no 04:30 stack). **Shipped in v18.5 (11 Dec 2026)**. V185-4a, V185-4b, V185-4e.
- **K73 (5 Dec 2026, Kwezi's choice, the recommended option)** K52's span: the walk runs to plan week 27, the end of the Aggressive pace (`aggrEndISO()`), not only weeks 1 to 9; the optional easy run or walk returns from week 28. **Shipped in v18.5 (11 Dec 2026)**. V185-1a, V185-1e.
- **K74 (5 Dec 2026, Kwezi's choice, the recommended option)** A logged walk stays out of the running charts and counts (week's runs, weekly volume, longest run, latest-run pace) and still counts for steps and Vitality. **Shipped in v18.5 (11 Dec 2026)**. V185-2a, V185-2b.
- **K75 (5 Dec 2026, recovered on 11 Dec from that session's scratch file)** "Pull A is about 98 min at the gym after the block and about 113 min in the Posterior chain block (from Sat 27 Mar 2027); blockLongDays() names long days only inside the 22-day block. Name long days all year (copy), or let something give?" The same decision as K78 below, which has the 98 minutes; the 113-minute figure is the 5 Dec session's own measurement and was not measured again on 11 Dec.
- **K76 (5 Dec 2026, Kwezi's choice, the recommended option)** K53 inside a specialisation block: the block's 20-set ceiling stays, so in Delts & arms (from Sat 19 Jun 2027) the lateral raise takes one more set, not two (delts 19 to 20). **Shipped in v18.5 (11 Dec 2026)**. V185-3b.
- **K77 (11 Dec 2026, v18.5 sweep)** K74 named four readers of the run log. Three others still treated a logged walk as any other row: the "last runs" Claude is given for a running question (`aiCtxLastRuns()`, `aiHasRuns()`), the week's logged rows in the AI review context, and the week strip's done tick on a run day (a walk logged on a Sunday ticked it). **Shipped in v19.1 (21 Dec 2026)** on his "Continue improvements and enhancements": a walk no longer ticks a run or race tile and is listed apart from the runs in everything Claude is given; a lift tile now follows the week's log the way the counter does; the Fallback week keeps a by-date tick. K77-1 to K77-9, AI checks D4, D5, S4b and F2. No set, rep, rest, pace, macro or date changed.
- **K78 (11 Dec 2026, v18.5 sweep, for Kwezi's decision)** Pull A is now about 98 minutes at the gym and Push A about 75. The 22-day block's long-day note (over 95 minutes) does not cover a day after the block; if 98 minutes is too long on a work morning from 12 Jan 2027, the two rear-delt sets could move to Upper B. Not changed: he approved them on Pull A.
- **K79 (11 Dec 2026, for Kwezi's decision)** Real video demonstrations instead of the animated figure (LEDGER 44). Filmed clips or generated video for about 119 movements would spend credits, would need hosting or a very large file (the app is one offline file) and generated form cannot be trusted without review. The animated figure ships now; say if you want filmed or generated clips for the main lifts only.
- **K80 (11 Dec 2026, v19, known limits of the animated figure)** The hands do not turn, so a grip (palms up, down or facing) is told by the name, the note and the cue, not shown. Machines, pads and benches are schematic; the preacher pad is faint against the dark background. One side is shown for single-arm and single-leg work, with a note. A superset shows its first movement, with a note. A walking lunge is shown in place. The pull-up is shown without its added load. The floor incline curl cannot show a full hang: on the floor the dumbbells meet the mat first, as they would for him.
- **K81 (5 Dec 2026, recovered on 11 Dec; for Kwezi's decision, a food amount)** The 20:00 slow-protein row (Fuel > Daily Timing) offers "30-40 g casein · or 250-300 g cottage cheese · or 500 ml milk" as equals. At the usual 3.2-3.4 g protein per 100 ml, 500 ml of milk gives about 16-17 g, about half; the Woolworths milk label was not read. Choose: raise the milk amount (for example 1 litre, or milk plus a scoop of casein), or call milk the smaller option. Nothing was changed (gotcha 46). The lost session numbered this K69.
- **K82 (5 Dec 2026, recovered on 11 Dec; for Kwezi's decision, a caffeine rule)** The Caffeine card says the run days are the days off it, and the pick says to take the two capsules with the morning coffee. Nothing says whether the morning coffee also stops on run days (Sun, Tue) and on race day, where the Brief gives no 04:30 stack. Either coffee counts and stops on run days, or "days off" means the capsules only. Nothing was changed. The lost session numbered this K70.
- **K83 (21 Dec 2026, from the K77 review). Shipped in v19.2 (22 Dec 2026)** A run done on another day covers a run day of the same plan week that has passed without its own run, the earliest first (`weekRunDone`); days are counted as the "Runs" count counts them, and a spare never ticks today's tile or a later one, or the race. Recorded on 21 Dec as his to decide; built on 22 Dec because the second review showed the strip and the "Runs" count contradicting each other (2 of 2 under two unticked run tiles) and v19 had ticked such a run's own day. One function to take out if he wants the tile tied to its date. Checks K77-10a to K77-10j and STRIP2. What the rule leaves open is K89.
- **K84 (21 Dec 2026, from the K77 reviews, test depth). WebKit part closed in v19.3 (22 Dec 2026)** `qa/webkit.js` reads the strip's ticks and race week's count ("webkit v19.3"). As first recorded: the tick rule is proven in Chromium only: no WebKit check reads the strip's ticks. The K77 checks wait a fixed 150 to 250 ms after a save that is synchronous. K77-7 reaches its branch (a day with nothing planned) only by stubbing the plan: no day in plan weeks 1 to 120 is other than a lift, run or race day, so the branch is unreachable in production today. Closed in v19.2: STRIP2 reads the strip's separately written rule on a week where a spare run decides a tile (STRIP alone could not fail on K83: its demo week holds no run), and D6 makes the run-history answer shrink (D5 never did).
- **K85 (21 Dec 2026, test harness, open)** The cause of "Promise was collected" is not found. Two GitHub runs on 11 Dec 2026 (jobs 150003942996 and 150019589213, the v18.5 suite of 1,058 checks) ended 2,021 and 2,092 seconds into the Chromium suite. The error came through the suite's own catch, so an awaited page evaluation lost its promise to the browser's garbage collector. A complete run of that suite on GitHub took 2,266 seconds, which puts both at 89 to 92% of the run; on this sandbox's timeline that is the 4D and V181 sections, but the two machines pace differently, so that is a lead and not a finding. Read without a result: every in-page wait in sections LV to V185 is a timer, and the 4D helper `fxq` catches a thrown evaluation. Not reproduced: four complete runs of the v19 suite here beside other suites on 21 Dec, and the full runs of this build. Since v19 a crash prints how many checks had run, the last three and a 60-frame stack, so the next one names its check. Nothing else to do until then.
- **K86 (22 Dec 2026, hardening). Closed in v19.3 (22 Dec 2026)** Tool inputs are copied to plain data (V193-3). The empty stored row needed no fix: `load()` drops it before any reader sees it, on v19.2 too (V193-3a), so the first sentence below was wrong. A row dated after today is still left as it is. As first recorded: A stored list that holds an empty row (a hand-edited backup with `null` inside `cb2_runs` or `cb2_sessions`) throws in `sessionsThisWeek()` and in other readers that take a field of every row; `weekRunDone`, `weekLiftDone` and `dayDone` guard their rows. The clean fix is one filter where the lists are read (`reloadDB()`, the restore, the import), with a check for each list. Not built: no path in the app writes such a row, and it needs its own checks. The same filter is the place for a row dated after today: every form refuses a future date (`dateBad`), so only a restore or a changed clock makes one; it counts in the week's "Runs" count and ticks like any other row, so tile and count agree and it is left. Also for this item: a tool's input (the `aiTools()` handlers) is read without the plain-data copy. A value there that cannot be turned into text makes the handler throw; the test mock hands that back to the model like the handler's own errors ("unknown exercise"), and the live viewer's handling of it was not seen.
- **K87 (22 Dec 2026, from the review of v19.2, a fault). Shipped in v19.3 (22 Dec 2026)** `gmRaceISO`, `gmRunCount`; checks V193-1. As first recorded: In race week the "Runs" count can be full before the race is run. `gmBuild()` counts days with a run against `gmRunPlan(10)`, which is 4 (long, quality, easy, race), and never asks that one of them is the race: runs on Sun 7, Tue 9, Wed 10 and Thu 11 Feb 2027 read "4/4", and with four lifts the week reads complete over an open Race tile. The fix: the race counts only as a run logged on race day, and the other days count to one less than planned. It was there before v19.2; it changes what the game layer calls a complete week, so it gets its own checks and its own review.
- **K88 (22 Dec 2026, from the review of v19.2, his to decide)** A walk on a run day that the weekly review has reworded as "Easy run or a walk" (sleep under 7 hours, or a heavy week outside the gym) ticks nothing and counts nothing. v19 ticked that day; v19.1 stopped, because a walk is a walk everywhere (K77). The plan's own words offer the walk. To leave it, or to tick that one day for a walk while the "Runs" count stays as it is (tile and count would then differ on that day by design)?
- **K89 (22 Dec 2026, from the review of v19.2, his to decide)** Two things the K83 rule does as built. A spare run covers the earliest run day missed whatever its type: a quality run on a Wednesday covers Sunday's long-run tile and leaves Tuesday's open. And a spare never ticks today's tile, so with runs on Saturday and Monday the count reads 2 of 2 on Tuesday over an open Tuesday tile, which ticks on Wednesday with nothing new logged. To leave both, to match a spare to a missed day by type, or to tick today's tile once the week's count is full?
- **K90 (22 Dec 2026, from the review of v19.2, hardening). Shipped in v19.3 (22 Dec 2026)** One press deletes one row, and Undo keeps rows added since; checks V193-2. The walk whose screenshot shows an elapsed time more than a tenth longer than Strava's is still saved as its own row. As first recorded: The run list's delete removes every row with the same date, distance and time (`data-delr`), so two identical rows go with one press, and Undo brings both back. The clean fix deletes the one row pressed. Not built: since v19.2 the log leaves out a walk that copies a Strava run, so only logging the same run twice by hand makes such a pair, and the fix needs its own check. Also seen in the second review: the duplicate rule compares a walk's time with Strava's moving time, so a walk read from a screenshot that shows an elapsed time more than a tenth longer is saved as its own walk row beside the Strava run.
- **K91 (22 Dec 2026, from the reviews of v19.2). Shipped in v19.3 (22 Dec 2026)** The picker is on the run row of the preview; checks K1 to K5. As first recorded: The log reads a run's type from the words the model returns, and words can mislead: any whole word for a run wins, so "Post-run walk" is read as an easy run, and a run described with a walk word and no run word ("Easy (walk breaks)") is read as a walk. The preview shows the type but does not let him change it. The fix that ends the guessing is a small type picker on the run row of the preview (the five types, the read one selected), saved with the row. Not built: it is a new control in the log, which needs its own checks and its own review; until then the model is told the five types and that a walk or a hike is type Walk.
- **K92 (22 Dec 2026, from the review of v19.3). Shipped in v19.4 (22 Dec 2026)** `trackRefresh()`, checks V194-1a to 2d, "webkit K92" and K3b. It also lost a half-typed number, which the note below did not say. Left as it is, rare and gone at the next tap on the tab: when data arrives while he is in a field of the Rewards card, the "last week" words over the figure and the end of the replay slider are not updated, so at the first set of a week, or at the turn of a week, they differ from the bars. Left as it is, unproven on a real iPhone: a native picker that is open at the moment data arrives is rebuilt under him, as before; a photo's Delete button loses the keyboard focus. As first recorded: A Strava sync that lands while he is on Track > Runs closes that pane (the list goes from its rows to hidden), on v19.2 as well. No data is lost and Undo still works. The fix is for the redraw of Track to keep the open pane; it touches every Track pane, so it gets its own checks. Also seen: when calling a left-out run a walk clears its hold, the picker goes and the focus moves to the card, not to "Put back" (keyboard and VoiceOver only).
- **K93 (22 Dec 2026, from pull request 9, GitHub's check time). Built 22 Dec 2026 on his yes (LEDGER 51)** One run per update and a replaced run is cancelled. Not built, because he was not asked: skipping changes that touch `fpl/` alone. As first recorded: Every push to a branch with an open pull request runs the `QA` workflow twice (once for the push, once for the pull request), about 50 minutes each, and an older run goes on after a newer push has replaced it. Once the repository is private that time counts against a monthly limit. The fix is in `.github/workflows/qa.yml`: run on pushes to `main` only plus pull requests, cancel a run that a newer push has replaced, and skip changes that touch `fpl/` alone. Not built: it changes when the checks run, so it is asked for first.
- **K94 (29 Dec 2026, from the review of v21).** Touch targets under 44 px, all older than v21: Fill 36, the roadmap switch 36, segments, Track tabs and row delete 40, rest-timer buttons 40, Undo 36, three selects 42, header boxes 34. Needs the rest pill, the toast and the Guide's height budget re-measured after each, so it was left out of v21.
- **K95 (29 Dec 2026, from the review of v21).** The demo card: Pause and Slow directly under the slider (markup order, not CSS order), "Hold" where the cue is exactly "Pause", Slow told apart from Play when on, the slider's spoken value (`aria-valuetext`) as the cue, a way out of a zoomed view that is on the screen.
- **K96 (29 Dec 2026, from the review of v21).** Small ones: the Track log row's three heights; two equal cyan buttons on Lift's run card; the goal race in the danger colour on Roadmap's next-milestone note; emoji beside line icons.
- **K97 (29 Dec 2026, the thickness focus, his to decide).** Six shrug sets on Wednesday sit the day before Thursday's deadlift (straps, or five sets, would spare the grip); race week keeps the additions on Legs A and Pull A; starting after the deload (Sat 16 Jan) would be gentler than Sat 2 Jan; Legs A and Legs B now run about 107 and 109 minutes.
- **K98 (29 Dec 2026).** Independent reviews still owed on today's work: the studio picture on a real phone and by a second pair of eyes, the 53 new events spot-checked at their sources, the thickness logic and copy, the V20h checks.
- **K99 (29 Dec 2026, LEDGER 62: six projects, "Incorporate").** Read at their sources on 29 Dec. (1) Z-Anatomy models: CC BY-SA 4.0 (with BodyParts3D CC BY-SA 2.1 Japan), cloned and opened with Blender here (7,184 objects, 894 in "Muscular system"); the plan is real muscle shapes for the body map first, then for the 3D figure; nothing built yet. (2) Blender: runs here without a screen (`bpy` 5.0.1); `mcp-for-blender` itself (GPL-3.0 from 2.4.0) drives a Blender that is open on a computer he connects, which this task cannot attach. (3) The 3D page's own source (MIT) is cloned too, so `node tools/demo3d-pack.js <folder>` can now add clips. (4) SAM 3D Body: weights are gated on Hugging Face under the SAM License and want a graphics card; needs his access request, cannot run in the app. (5) Kimodo: about 17 GB of graphics memory (under 3 GB with the text model on the processor), model licences per model; no graphics card here. (6) OpenSim: Apache-2.0, processor only; clips to joint angles to muscle activations is a build of days. (7) claude-code: its review plug-ins are the helpers this work already uses.
- **K98, update of 29 Dec 2026, 13:00.** Done: the 3D renderer read by an independent reviewer (`qa/v21-bench/review_ex3d.md`); its three faults and the third-finger case are fixed (V20R6, V20h6). Still owed: the studio picture on a real phone, the 53 new events spot-checked at their sources, the thickness logic and copy, the V20h checks.
- **K99, update of 29 Dec 2026, 13:00.** Stage 1 is built: `tools/anatomy/extract.py` takes 60 muscle bodies a side from the atlas through Blender (`bpy` 5.0.1) into one compact pack, the same bytes on every run; `groups.json` maps each muscle to the app's groups and regions; `render.py` draws proof pictures. At 40,000 triangles the pack is 367 KB (260 KB gzipped), and the left half alone, which is what the body map needs because it mirrors, is 184 KB against today's 525 KB `mm_data.js`. The pictures read as an anatomy plate: traps, glutes, hamstrings, calves and quads clear at every size; the lower back shows as the lumbar sheet of the lats; no head, hands or feet yet. Pack and pictures are kept in the project's shared folder (`anatomy/`), not in this repository. **Nothing is in the app. His decision first:** the atlas's licence document, read through a reader that condenses text, says that an app which includes part of the model must share its own code on the same terms, and that the terms turn non-commercial from 2027 (this copy: 29 Dec 2026, commit `eac6a02`); `tools/anatomy/LICENCE-NOTICE.md` has the detail. Stage 2, on his yes: head, hands, feet and bones from the same atlas, normals and group ids, then the body map's data swapped with no change to `musclemap.js` (GMB8's credit text changes; GMR2, GMR3, GMB4 and the WebKit taps are rerun). For the exercise figure the helper's verdict is that muscle relief baked into its picture is the cheaper gain; these meshes on its skeleton would need fitting and joint weights for four rigs. `Z-Biomechanics.7z` holds a skeleton and 22 everyday actions, no muscle bodies and no gym lifts. `mcp-for-blender` was not used: the script drives Blender directly.
- **K100 (29 Dec 2026, from the review of the 3D renderer).** Left for a later round: `uniform highp sampler2D dep` (a driver that reads the shadow depth at half precision could be out by about 2 mm; the bias should hide it); `quit()` freeing its targets and programs at once instead of at `destroy()` (about 3 MB waits); a vertical two-finger pinch read as a page scroll under `touch-action:pan-y` (it cleans up, and the double tap still zooms). Since the governor fix the finer grid (three pixels to a point) is really taken on a phone that keeps its beat: watch the first minutes on his iPhone.

## L. Not possible from a web app (and the honest alternative)

- Direct Garmin or Apple Health sync: no web access to either. Route stays Garmin → Apple Health → Shortcut → paste.
- Live iCloud Drive or Google Drive sync: no web API for either from a page. Route stays the weekly backup file via the share sheet.
- Background notifications without a server: see K11.
- Vibration on iPhone: Safari has no vibration API; the rest timer beeps instead.
- Calling Claude from inside the app: a single-file app would have to carry an API key, which is unsafe. The check-in text is the safe bridge.
- Certifying a score of 100 or more: the score is 96/100 and only your logged data can close the remaining gaps.


## X. Open decisions after the 24 Oct re-anchor
- Closed 15 Nov 2026: LEDGER 24-25 now read "the best pick for every item regardless of price, sourced anywhere", and that is built. Question (1) below is moot (every pick says whether its mark was found on the certifier's database); question (2) still stands: each monthly cost is at the "how" dose on its card. Was: Takealot-only supplements and Woolworths-only food are approved but not built (LEDGER 24-25). Needs two answers from Kwezi: (1) premium picks where no certified product exists (say so, or buy marketplace-claimed ones); (2) cost omega-3 and D3 at the app's "highest dose" (3 g, 4,000 IU) or its "how" dose (1-2 g, 1,000-2,000 IU) - the two lines in the app disagree.
- sci-07 magnesium ceiling (350-400 mg vs the 350 mg upper level it quotes) and a possible collagen dose of 30 g are dose changes, Kwezi's call.
- Round-3 stages 4-6 not yet rebuilt after the container reset: update bar, wake-lock race, chart-registry cap, wording items sci-01/02/05/06/10/11/15, and the four small additions (neck in the baseline, Brief D3 caveat, sleep in Quick log, which-copy line).

## v18.1 review fixes (5 Dec 2026) - Shipped, each with its check
- Week fold summary "5 lifts · 2 runs + 1 optional" (also deload week 6 and race week 10) · V181-1
- One per-meal protein framing on the leave card and Fuel · V181-2
- Leave wording fits the plan (no rest day, no training nights) · V181-3
- Leave card fold (open day 1, closed from day 2, memory only) and the baseline card above it · V181-4a, V181-4b, V181-4c, WebKit "leave fold"
- Roadmap lens "First 13 weeks" · V181-5 and 4D3
- Leave week = 4+ leave days · V181-6, 4D5, 4D-SEL
- Resize redraw after the frame · V181-7
- fadeUp fill "backwards", getAnimations() empty · 4D-BAT (Chromium and WebKit)
- Test premise comments (items 9-13) · no new check; dated comments in qa_full.js and webkit.js
- Review round: drink line follows the evidence (V181-3), race-week fold and walk (V181-1), optional read from the plan type (V181-1, sleep case), protein copy (V181-2, LV4), silent-brakes and how-week wording (D1D7), leave weeks drawn like any other (4D-LV, V181-6), V181-4c and GMM7 made able to fail

## v18.3 sweep (5 Dec 2026) - Shipped, each with its check
- Supplement and day-type copy matches the engine's per-day branch: #runFuel, caffeine, citrulline, What to Mix, creatine and the load week, D3, carbohydrate, beta-alanine doses · V183-1 to V183-8, HY16, V182-6, V182-6b, B9
- One carbohydrate line for Home and Fuel from the day's kind (runCarbTxt) · V183-9
- Tuesday is not always a quality run (Thursday line, strip label, Guide, Events, Words, coach text, AI context, day-plan tool, Varsity week) · V183-10 to V183-14, HX
- Race time from one source (raceWhenTxt) · V183-15

## v18.4 (11 Dec 2026) - Shipped, each with its check
- K63 beta-alanine whole at 20:00 on run days and race day · V184-1a, V184-1c, V184-3a, V184-3b, V184-4a
- K65 collagen with vitamin C at 04:30 on Legs A, Legs B and Pull A days · V184-1b, V184-2, V184-3a, V184-4b
- K66 magnesium nightly at 20:00, the 20:00 count computed · V184-1d, V184-3b, V184-3c, V184-4c
- K67 caffeine and citrulline on 22 lift days, the evidence file in the same step · V184-5a, V184-5b, AG dose line
- K68 deload weeks after the race halve a run written in minutes; week 6 unchanged · V184-6a to V184-6c
- One source for the day's supplement line (`suppDayTxt()`), Brief and Fuel · V184-1a
- Review-round copy (creatine load tile and note, creatine card, caffeine and citrulline picks, Guide line, tier label, race-week Run days card, race-week Wednesday Today card, carbohydrate pick) · V184-2, V184-7a to V184-7d
- Project memory · V184-8

## v19 (11 Dec 2026) - Shipped, each with its check
- Animated 3D movement demonstration on every exercise card, gym and home, one "Watch the movement" control per card (K-free: Kwezi's request, LEDGER 44) · V19a, V19a2, V19b to V19b4, V19d, V19d2
- One demo at a time, closing leaves nothing, leaving Lift or re-rendering destroys it, a hidden or scrolled-away page pauses it · V19c, V19f1 to V19f5
- Reduced motion mounts paused with a Step button · V19e, V19e2, V19e3
- Nothing stored, BACKUP_KEYS unchanged · V19g, V19g2
- Controls: Pause/Play (the label names the action on offer), Slow, 44 px buttons, aria-expanded and aria-controls, nothing wider than the card at 390 and 375 px · V19h to V19h5
- Build with and without src/demo, one engine in the file, service-worker stamp follows the content · V19i1 to V19i3; WebKit: "webkit v19"

## v18.5 (11 Dec 2026) - Shipped, each with its check
- K52/K73 Wednesday is an easy walk for plan weeks 1 to 27; the optional run returns in week 28; race week and the deload weeks read as designed · V185-1a
- The week's words from the plan's own Wednesday row (`wedRow()`, `howWeekStdTxt()`, `runsAWeekTxt()`): Home fold, Today card, all eight views and the Claude check-in, each side of the week-27 boundary · V185-1b to V185-1e
- K74 a logged walk is out of the week's runs, the weekly volume, the longest run and the latest-run pace; still listed · V185-2a, V185-2b
- K53 two more lateral-raise and rear-delt fly sets from the day after the 22-day block; only those two exercises change · V185-3a, V185-3c
- K76 the 20-set ceiling inside a specialisation block · V185-3b
- The Guide note, the home gym and the leave copy that says leave adds no sets · V185-3d, V185-3e
- K50/K72 the 12:30 midday window on leave days, half the beta-alanine there on a leave run day; nothing shows off leave; the lunch figure computed from the plan · V185-4a to V185-4e
- Project memory and the shipped file · V185-5

## v19.1 (21 Dec 2026) - Shipped, each with its check
- K77 a walk logged on a run day or on race day does not tick its tile; a run does · K77-1, K77-4
- A lift tile follows the week's log (a moved session ticks its own tile; Extras ticks none; a session logged twice ticks one), in step with the "Lifts n/5" counter · K77-2, K77-3, STRIP
- The Fallback week ticks a tile by a lift or a run on its date, never a walk alone; a day with nothing planned is ticked by anything logged · K77-6, K77-7
- Claude's lists: runs and walks apart in the week's context, the review input, the run-history tool (walks first to go, five at most) and the "last runs" · K77-5a, K77-5b, AI D4, D5, F2
- Track › Runs: hand-logged runs and walks counted apart; "Delete walk" on a walk row · K77-8
- The screenshot and note log reads a run type whatever its case · AI S4b
- Test harness: the game's tap checks aim again after a miss (`gmTap`, `gmTapW`); `qa/run.sh` prints NOTE lines · GMR2, the WebKit game checks
- Project memory and the shipped file · K77-9

## v19.2 (22 Dec 2026) - Shipped, each with its check

- K83 a run done on another day covers a run day that has passed, never today's tile, a later one or the race; two runs on one spare day are one; the spare is read from the plan's own row (K77-10a to K77-10j, STRIP2).
- The Fallback week: Extras alone ticks no day and a lift on race day does not tick the Race tile (K77-11a, K77-11b).
- The log: the words of a run type decide (a whole word for a run or a jog: an easy run; with none, a word for a walk, a hike, a trek, a ruck or a stroll anywhere in the name, a word ending in a walk form, or a walk word at a capital in a joined name: a walk; no other case), so every walk title in the plan is a walk and no run title is; the model is told that a walk or a hike is type Walk; a run type that is not text is an easy run with no error (S4b, S4c, S4d, S4g); a reply whose values cannot be turned into text is refused item by item with no error, through the json verb and the text verb, and a number that is not finite is listed as not saved (S4e, S4h, U1b, `aiSafe`); a walk is left out as a Strava duplicate only when distance and time both match, and saves beside the Strava run otherwise (S4c, S4f).
- The run-history answer over its limit loses walks first and keeps every run (D6).
- The hand-over file in the adopted nine-heading format, and no unfilled token in any record (K77-12).

## v21 (29 Dec 2026) - Built, each with its check; not on the page yet
- The look: section V21 (ten checks) and the review's fixes; AB 8 of 8.
- 3D slider, zoom, height hold, reduced motion mid-play, a kept mistake: V20h1 to V20h5; V20c2 now waits for eight pictures instead of counting a fixed window; "webkit v20 slider and zoom" written, never run on WebKit.
- Studio picture: section V20R (five checks, nine planted faults caught).
- Events 29 Dec: EV29 checks in section EV (21 of 21).
- Thickness focus: section THK (17 checks, 22 planted faults caught); V185-3b, V185-3e and the GM16 pins moved with it.
- Fuel folds and Track fixes: K57, V194-3a to 5, HZ3, HY16, AU16, V183-12c.

