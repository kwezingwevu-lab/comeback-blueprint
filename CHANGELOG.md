# CHANGELOG.md — what has shipped (newest first)

## 2026-12-21
- Completed the six remaining app upgrades: Track e1RM charts include Lift-session logs; Weekly Review names e1RM PRs; RPE-10 rep-ceiling load suggestions require an explicit accept; DEXA imports take precedence without rewriting profile body fat; calendar refresh creates a review-only JSON report; Home offers a copyable milestone Shortcut recipe; Weekly Review offers a data-only coach export.
- Added four deterministic calendar-helper tests and real-UI checks for the new app features. Chromium acceptance: 172/172; Safari/WebKit acceptance: 19/19, including 390×844 screenshots.

## 2026-12-11
- 2026-12-11: Retired run-era copy from the Lift and macro views. Added rendered-UI copy checks; pure-muscle copy now names six lifting days and no race or running deadline in the footer. Baseline and final QA remain at 159/159.

## 2026-09-11 (pre-Day-1)
- 2026-09-11: Added sibling project fpl/ (FPL Mission Control v87); fitness app unchanged.
- Bundle unpacked to the repository root (first cloud session from the phone route); zip removed. `dist/` rebuilt and confirmed byte-identical to the shipped file. Chromium suite 157/157. New `qa/webkit.js` Safari-engine acceptance (15/15: boot, eight views, storage mirrors, restore across reload) with 390×844 screenshots; both harnesses made offline-deterministic (fonts answered locally, reload awaited). App unchanged.
- IPHONE.md v2: phone-first numbered steps (GitHub app creates the repo; Safari uploads the zip; Claude Code unpacks; GitHub Pages runs it, public-vs-Pro stated). Earlier: verified cloud-session route from the Claude iOS app (Code tab → New Session → GitHub repo); .gitignore; CLAUDE.md §2b. App unchanged (157/157).
- Minimal rest days: Friday = active recovery by default (CTA, Today card, template, Extras header); deload-week Friday = full rest; sleep rule reclaims Friday; rest doctrine in the Guide. Suite: 157/157.
- Repo bundle + CLAUDE.md operating prompt; build verified byte-identical to the shipped app.
- Legs-first week; pre-start brief updated; Save-backup-to-iCloud/Drive via Web Share; honest Drive/iCloud answer.
- Distances computed from home (HOME_LL); radius selector 15/30/45/60; weekly club block with distances.
- IndexedDB vault mirror + navigator.storage.persist(); storage status + backup-age indicator.
- Fuel effectiveness audit: collagen + vitamin C replaces sodium bicarbonate; "what NOT to buy" note.
- Legs & Back focus (toggle, +1/−1 set redistribution, calves 4×/week incl. tibialis, region map card).
- 30 km / 45 km calendar digs: Deadly Dozen Johannesburg (20 Sep, UJ Westdene), After Dark, Warrior #3, TinMan #4/#5, Blair Atholl MTB, Joburg Ultra Tri, Johnson Crane (28 Feb 2027), Wally Hayward (1 May 2027), Pirates Homerun + club time trials.
- Tape body-fat estimator (US Navy; neck field; one-tap apply).
- Highest-dose blocks on all 12 Fuel items; watch-data importer (Shortcut text / Garmin CSV / JSON); sleep, RHR, steps; sleep rule in the Weekly Review; Guide recipe.
- Quick Log (weight/waist) on Home; Fill-from-last-time on exercise cards.
- Fast-track lean plot; Cut mode; cut trigger; creatine loading in Fuel and the Brief.
- March route selector (band/edge/110) with cost table; roadmap per route; brake per route.
- Peak-week protocol (auto-surfaces D-7..D-0); baseline tapes status; hero interim objective.
- Soft milestone 5–7 Mar 2027 on Home, Roadmap and ETA; aggressive window to the milestone; coherent engine recalibration (aggr 0.48%/wk, max 0.35, balanced 0.25, lean 0.15).
- Dynamic FFMI-25 ETA on the Roadmap (mode-aware, logged-rate override, waypoints).
- Aggressive mode (RIR 0 last set, +1 compound set, waist brake), premium Fuel picks with verified Dis-Chem prices, intuitive home mode (home-first cards, guided flow, rules accordion), sleek pass (nav fit, header, Today-first, CTA), Quick Log, and the 8-tab pure-muscle app underneath.

## Earlier (June–August 2026)
- Original 8-tab app, storage tiers, 12-month calendar, Fable Method skill pack, run-plan era (retired).
