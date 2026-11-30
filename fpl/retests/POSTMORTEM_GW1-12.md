# Post-mortem: why the strategy missed its projections, GW1–12 (2026/27)

Teams: **Kwezi's Team** (Classic entry 3546875) and **Yoh-Nited** (Draft league 46148, head-to-head).
Classic and Draft are separate games. Their figures are never added together or compared in this report.

Every number below comes from the evidence files built this run, or from the skeptic re-checks of them: the committed builds read with `git show`, and the FPL Classic and Draft APIs pulled on 30 Nov 2026. Where two re-checks disagreed, I give a range. "Hindsight" marks a figure nobody could have known before the deadline.

---

## 0. How to read this (added after the report's own review)

The report was checked by a critic before filing. Its sampled figures match the evidence (the weekly scores and 627 total, 316 for GW6–12, the ranks, the Draft totals). Four cautions follow from that review and apply throughout:

- **Hindsight is not decision cost.** "Not following the 9 Oct plan, +86" and the GW7 transfers' "−39 to −47" are realised, after-the-fact figures. The fair measure of a decision is what the app rated it before the deadline (+40 and +14.4). Read section 4b with that in mind.
- **Luck and over-rating cannot be separated in seven weeks.** Where the report says player misses were "variance", read "variance or over-rating of those players": the evidence cannot tell them apart yet.
- **The three baselines are never added together:** the engine's forecast, the app's advice, and the field.
- **Not covered:** the GW7 Triple Captain is not priced against its alternatives; the absence of any Draft trade is not analysed; the attribution codes (FA-, C-, D-, X-) refer to the working files of the analysis, which are not in the repository; the model-fix lessons (1 to 3) are not shown to have changed any GW1–12 decision.


## 1. Headline

1. **What was projected.** From GW6 to GW12 the engine's own pre-deadline simulation forecast **363** Classic points for the elevens he actually fielded. Over that stretch the implied season total to GW19 fell at every deadline, from 1,212 to 1,102. In Draft the app expected **3.6 head-to-head wins** in GW6–12.
2. **What happened.** He scored **316** (−47, z −1.30, about a 1-in-10 outcome under the engine's own spread). Over GW1–12 he finished **17 points below the field average** (z −0.45, a rank right at the median). In Draft he won **2** of 7 and sits 8th, even though his points for are joint 4th.
3. **The main reasons, with points.**
   - **Bad luck in finishing and in individual players:** about −35 to −44 of the Classic −47. Four players (Mbeumo, Tarkowski, Guéhi, Saka) were 57.5 below forecast. Measured against the field, finishing and keeping luck was about −16 over GW4–12.
   - **Small, real model biases:** about −3 to −11, mostly bonus over-forecast and one stale GW8 input.
   - **Decisions:** not following the app's GW6 path was worth about 86 points to GW12 in hindsight, but most of that is the GW7 transfers, which the app's own model had rated positive and which then lost to variance.
   - **The manager's own hold rule:** priced by the app at about 19 points before the deadline.
   - **Draft:** fixture-draw luck cost about **7.4 H2H points**, the worst in the league. His own GW4 free-agent batch cost one match.

None of this proves the forecasting failed. Most of the gap is what the engine's own spread allows, made worse by a handful of decisions, some of them his and some the app's, each in single digits to the low tens of points.

---

## 2. Projected against actual, week by week

### 2a. Classic (Kwezi's Team)

"Plan xP" is the written plan's one-week expected points at the build of record. "As-is xP" is the same build's figure for his squad with no transfers. "Sim z" is where his fielded eleven landed in that build's own simulation (re-run at seed 777, 40,000 draws). The field is the API's `average_entry_score`.

| GW | Build of record (hours before deadline) | Plan xP | As-is xP | He scored | Field | Gap to field | Sim z | What he did against the advice |
|---|---|---|---|---|---|---|---|---|
| 1 | none in repo | – | – | 58 | 50 | +8 | – | no record |
| 2 | none in repo | – | – | 70 | 81 | −11 | – | João Pedro armband (−4 against Haaland, hindsight) |
| 3 | none in repo | – | – | 50 | 51 | −1 | – | no record |
| 4 | 289e266 (10.5 h) | 52.85* | – | 71 | 69 | +2 | – | declined the wildcard, captained Haaland over João Pedro |
| 5 | none (last commit 6 d 15.5 h old) | – | – | 62 | 48 | +14 | – | his own move, João Pedro to Calvert-Lewin; Brobbey's 17 off the bench |
| 6 | 61bc0fd (17.4 h) | 60.11 | 50.27 | 50 | 58 | −8 | −0.02 | declined the wildcard; Saka armband (the app's model call) |
| 7 | aa7be27 (23.0 h) | 64.57 | 53.84 | 74 | 59 | +15 | +0.43 | declined the wildcard; five transfers matching the superseded e3fca83 fallback; Triple Captain |
| 8 | 1f558ef (4.5 h) | 48.97 | – | 31 | 45 | −14 | −1.47 | followed (Semenyo to Mbeumo); named Saka at i 0% |
| 9 | 4cef5b7 (0.5 h) | 48.38 net (−8) | 50.92 | 54 | 47 | +7 | +0.38 | declined the −8 plan |
| 10 | 0cf58b5 (2.8 h) | 50.14 | 51.13 | 39 | 55 | −16 | −0.93 | hold under his 5 Nov rule; Mbeumo armband (the app's named differential) |
| 11 | a4c8382 (2.5 h) | 51.27 | 51.82 | 34 | 35 | −1 | −1.33 | followed exactly |
| 12 | 5a9ea6c (9.6 h) | 45.44 | 45.58 | 34 | 46 | −12 | −0.92 | followed, but named three 0% players (auto-subs made it the plan's eleven) |

\*The GW4 52.85 is a five-week weekly average for the wildcard fifteen without a captain, not a one-week forecast. Re-priced on the v88 engine, his named GW4 eleven comes to 45.73 against 71 scored.

**Totals:**
- GW1–12: 627 against a field of 644 (−17). No hits taken.
- GW6–12, fielded elevens: 316 scored against a simulated 363 (−47.2, sd 36.1, z −1.30, one-sided p about 0.094). The like-for-like analytic ratio is **0.870** (305/350.1). The 0.903 in the starting evidence compares a forecast without auto-subs with an actual that includes them.
- The implied total to GW19 (plan plus points banked) went 1,212.42 → 1,181.14 → 1,164.58 → 1,151.03 → 1,127.42 → 1,119.14 → 1,102.32 across GW6–12.

### 2b. Draft (Yoh-Nited)

The app's head-to-head forecasts exist only from GW6 onwards. The per-week means below are given only where an analysis reported them. The totals for GW6–12 are: him 300.3 forecast against 315 scored; opponents 293.2 forecast against 335 scored.

| GW | His score | Opp. | Result | App p(win) | His score against forecast | Notes |
|---|---|---|---|---|---|---|
| 1 | 32 | 39 | L | – | – | no app record; Hughes named, played 0 minutes |
| 2 | 42 | 43 | L | – | – | Senesi and Richarlison named, played 0 minutes |
| 3 | 42 | 42 | D | – | – | same; a keeper swap would have won (hindsight) |
| 4 | 47 | 49 | L | – | – | his own 12 Sep free-agent batch; the app's written 3-5-2 scores 57 |
| 5 | 35 | 18 | W | – | – | no app build at all |
| 6 | 43 | 50 | L | – | – | 3rd-best score of the week, beaten by the 2nd best |
| 7 | 30 | 46 | L | – | −15.4 | the app's eleven 34 |
| 8 | 41 | 52 | L | 0.35 | – | the app's eleven 46 |
| 9 | 52 | 43 | W | – | – | McBurnie (an app signing) helped |
| 10 | 41 | 53 | L | 0.40 | – | his own claims a minute before the run; the reply's eleven 47 |
| 11 | 73 | 34 | W | 0.48 | +33.4 | 13 points from the McBurnie auto-sub |
| 12 | 35 | 57 | L | 0.63 | −12.0 | the app's Gibbs-White claim not lodged; Gibbs-White scored 13 for the opponent |

**Totals:** 3W 1D 8L, 10 H2H points, 513 points for (joint 4th), 526 against (528.3 expected). All-play record 40-2-42, worth 17.4 H2H points. GW6–12: 2 wins against 3.61 forecast.

---

## 3. Where and when it diverged

**Classic**
- **GW1–5:** level with or ahead of the field (+8, −11, −1, +2, +14). The +14 in GW5 is almost all Brobbey's 17-point auto-sub. Without it GW5 would be about −1.5.
- **GW6–7:** +7 against the field across the two weeks. GW7's +15 came from the Triple Captain.
- **GW8–12: −36 against the field, and the overall rank fell from 3,448,512 to 5,677,632.** This is the stretch that needs explaining.
  - GW8 (−14, z −1.47): Saka was out, Mbeumo was new, and low-scoring weeks hit his attackers' clubs (4 goals against 11.3 expected, slot-weighted).
  - GW10 (−16): the hold; Guéhi and Saka absent.
  - GW12 (−12): the Gomez armband, and three 0% starters covered by auto-subs.
  - GW11 (−1) was a bad week for everyone (field 35). It sits low against forecast, not against the field.
- In outline: in GW4–7 the gap between plan and result came mostly from not following the plan. In GW8–12 he mostly followed it, and the plans themselves fell short (GW8 build: 277.6 forecast against 211 for the plan as written; GW10 build: 152.1 against 106).

**Draft**
- **GW1–5:** no app record exists. He made no moves in GW1–3 while every rival made 1 to 11. His own GW4 batch lost a match he would otherwise have won.
- **GW6–12:** his own scoring met forecast in total (because of GW11 alone). His opponents beat theirs by 42. Results went to the bad side of the draw: GW6 and GW12 in particular.

---

## 4. Attribution

The baselines differ, so **the rows below must not be added together**. Each one says which baseline it uses and which other rows it overlaps.

### 4a. Classic, against the engine's forecast for what he fielded (GW6–12, −47 envelope)

| Cause | Points (range) | Category | Notes |
|---|---|---|---|
| Player-level misses and luck (Mbeumo −17, Tarkowski −16, Guéhi −14, Saka −10.5; offsets +36) | about −35 to −44 | mostly variance / external | Seven weeks cannot separate luck from player-specific over-rating. The engine's per-player spread is 1.3–1.5× too narrow, so the true z is nearer −1.15. |
| Bonus over-forecast (pool 518 against 446 paid) | −1 to −5 on his eleven | forecasting | Systematic: too high every week, defenders 0.53–0.60 of forecast, forwards 1.42–1.52. |
| Stale GW8 input (Saka still d 50% after going i 0%) | −1.6 to −2.8 | input / app defect | E-184, E-187. |
| Auto-sub value below forecast (+11 against +22) | about −11, part of the above | per-appearance shortfall | Not an availability error; must not be added again. |
| League-wide scoring conditions | about −1 | external | 195 goals against 195.5 forecast; 38 clean sheets against 37.2. |
| His attackers' clubs scoring below their lambdas | about −14 | external (about 1.2 sd) | Overlaps the player misses. |
| Availability / minutes | +3 to +5 (in his favour) | — | 70 of 77 played against 68.5 forecast. |

**Plain variance: roughly 75–100% of the −47.** No systematic engine bias against teams like his could be found. On comparable players, and on 174 rival team-weeks, the engine ran if anything *low*.

### 4b. Classic, against the app's advice (realised points, GW6–12; hindsight)

| Cause | Points (range) | Category | Ex-ante view |
|---|---|---|---|
| Not following the 9 Oct plan at all (402 as written, chips made equal, against his 316) | +86 to the plan (SE about 44, t about 1.95) | execution / mixed | The model's own ex-ante edge was +40 |
| — of which the wildcard itself | +6 to +21 (within noise) | execution | Ex ante +8.7 |
| — of which the optimiser path against simply holding | +21 (within noise) | execution | Ex ante +42 |
| — of which his five GW7 transfers against holding | −39 to −47 (armband-neutral −39) | mostly variance; about −15 to −21 execution | Both builds rated them **+14.4** over holding before the deadline. They copied the e3fca83 fallback, made 6.5 h after aa7be27 had replaced it. |
| Hold rule R14 (GW10–12) | ex ante about 19 (to GW12: 14.2–19.6); realised +8 to +39 depending on the alternative | the manager's rule, priced beforehand | Within three-week noise (sd about 19–23) |
| Chip rules R08/R09 (wildcard GW19, no chip before GW13) | about 0 realised; Bench Boost deferred, not lost | the manager's rule | Ex ante 15.69 to GW19 (mostly GW13–19) |
| Declining the GW9 −8 plan | +9 that week; −12 to −44 by GW12 | execution | The app's own week-one numbers favoured holding |
| Captaincy against always Haaland | −15 hindsight (GW2 −4, GW6 −4, GW12 −7) | mostly variance | Expected cost about 1 point (GW12, quick model against season model, E-222) |
| Bench order (GW4 6, GW7 4, GW9 2) and keeper choice (GW5 −4) | −12 to −16 | execution | — |
| Flagged starters named (GW8 Saka, GW12 ×3) | 0 realised | execution (GW8 partly the app's) | A process risk only |
| GW5 auto-sub (Brobbey 17 for van Ewijk) | +15 | external, in his favour | — |
| Long absences carried through the freeze (GW9–12) | up to −13 expected (upper bound) | external events plus his rules | Already inside the hold price; do not add |

### 4c. Classic, against the field (GW1–12: −17)

- Finishing and keeping luck against the field, GW4–12: **−16** (method range −15 to −22, z about −0.8). About 6 of it is armband luck and overlaps the captaincy row.
- The GW5 auto-sub windfall (+15) offsets almost all of that. Net external luck over GW4–12 is about −1.
- What remains is a modest gap in underlying quality: about −12 to −21 over the other weeks, which is decisions (captaincy, the GW7 sales, selection) plus noise.
- The season gap of −17 is z −0.45. **The season result is ordinary.**

### 4d. Draft

| Cause | Effect | Category |
|---|---|---|
| Fixture-draw luck (all-play 17.4 against 10 taken) | −7.4 H2H points (about the 6th percentile; P(≤10) 4.4–6.5%) | external |
| Finishing and keeping luck against other teams | about −37 points for (z about −1.2) | external; do not add to the above |
| His GW4 free-agent batch | −3 H2H (the GW4 loss), −10 points for in GW4, about −26 in place over GW4–12 | execution, plus an app gap (no league id, so no free-agent view) |
| GW12 app claim not lodged (Gibbs-White) | plausibly −3 H2H (47-45 instead of 35-57); ex ante only about 1.3 a week | execution plus timing (claims advice 5 days old) |
| GW6 waiver pick used on Cunha | +11 to +38 points for forgone, 0 H2H | execution (only Evanilson at first pick would have landed him) |
| Moves by source | app-advised +95 in place (+75 certainly the app's), his own −37 | execution |
| Lineup choices | −2 against a simple form rule; −4 to −15 against the app's elevens; 0 H2H | execution |
| Claims timing (7–8 of 9 runs had no fresh pre-run advice) | small, hindsight | process; R11 drove GW10–12 |
| Head-to-head forecast error | none: Brier 0.247 (0.25 is a coin); engine ran *low* for every team | forecasting not the cause |

---

## 5. Assumptions and inputs that were wrong, and why

1. **Bonus was modelled player by player with no cap per match.** The engine forecast about 74 bonus points a week against about 64 paid, was over in all seven weeks, gave defenders too much and forwards too little. Thirty per cent of the excess comes from the calibration multipliers also being applied to bonus.
2. **Future availability was assumed constant.** `avail()` gives a=1 to any status-'a' player in every future week. Play rates actually fell from 0.96 (next week) to about 0.87 (four to six weeks out). This inflated every displayed to-GW19 total and plan comparison. The optimiser's 0.95-a-week decay already outweighed it, so the *choices* were barely affected. The GW12 plan's 463.9 for GW13–19 is probably overstated by about 15–45 (upper bound about 28–56).
3. **Attacking returns were under-forecast league-wide.** Assists came in at 1.43× forecast (systematic) and goals at 1.18× (partly variance), so mid-priced midfielders and forwards were under-rated. Players rated 3 or more, where elevens are picked, were calibrated (0.997). This may have tilted selection towards defenders; that is unmeasured.
4. **The engine's per-player spread is too narrow** (1.3–1.5×), so stated ranges understate how wide outcomes can go.
5. **Stale inputs at decision time.** GW5 had no build for 6½ days and the page still said "Wildcard 1 in GW4". GW7 data was 23 h 49 m old at the deadline (E-176), with news filed under the wrong week (E-174). GW8 missed the Saka flag (E-184/E-187). The GW9 plan arrived 31 minutes before the deadline.
6. **Several answers from one build.** e3fca83 carried four different no-wildcard answers: the weekly.js C2 heuristic, plan.json noWildcard, timing.never, and pre.json. He took the heuristic's transfers and the optimiser's Triple Captain.
7. **Two models for one decision.** In the hold weeks the armband and eleven came from the quick model while the plan came from the season model (E-222).
8. **Draft was timed to the Classic deadline, not the waiver run,** which is 24 hours earlier.
9. **The model's Draft rival-claim simulation was wrong in GW6.** It said Silva, Hill and Mukiele would go first; none were claimed. It gave Evanilson an 86% chance; he was lost.
10. **The rules the manager set** (hold until after GW12 on 5 Nov; Wildcard 1 in GW19 on 20 Oct; no chip before GW13 on 22 Oct; one refresh within 24 h on 31 Oct; 48-h refresh on 20 Oct). They were priced before the deadline and executed correctly. Their purpose (5 free transfers for GW13, chips held for GW13–19) lies outside the window and is not yet judged.

---

## 6. Actionable lessons

Each lesson names the finding it rests on, what to change, and how to tell whether the change worked.

1. **Cap bonus at the match pool.** *(FA-03, X9)*
   - **Model:** share out 3-2-1 (plus ties) within each fixture by expected BPS; drop the calibration multiplier from the bonus term.
   - **Measure:** the forecast bonus pool lands within ±5% of the paid pool each week; the defender and forward ratios move to within 0.85–1.15.
2. **Discount availability by horizon.** *(FA-05)*
   - **Model:** multiply future-week play probability by this season's refitted rates (about ×0.96 at 1 week, ×0.93 at 2–3, ×0.90 at 4–6). Show to-GW19 totals as a range.
   - **Measure:** actual/forecast at h1–h6 stays flat within ±5%; the implied season total stops drifting one way.
3. **Show every forecast as a band and widen the band honestly.** *(FA-01, X10)*
   - **Model:** inflate the per-player variance by about 1.3–1.5 until calibrated.
   - **Process:** never call a week a failure unless it falls outside the 80% band.
   - **Measure:** team PIT averages about 0.5; about 20% of weeks fall outside the 80% band.
4. **One build, one no-chip answer; void superseded advice.** *(C1, C2, C8)*
   - **App:** delete the C2 heuristic fallback where the optimiser has a plan; stamp every move with the build hash and time; warn if the page is older than the latest build.
   - **Measure:** zero moves made from a superseded build; zero builds publishing more than one no-wildcard path.
5. **Before he confirms, price his intended moves.** *(C1, C7)*
   - **Process:** run the as-is panel on his proposed transfers against holding and against the plan, in points, with the noise shown.
   - **Measure:** each own move is logged with its ex-ante figure; review after six weeks.
6. **One model per decision.** *(C5, E-222)*
   - **App:** the armband is the top eligible player under the same model that picked the eleven.
   - **Measure:** quick model and season model never disagree in a published plan.
7. **A lineup gate before every deadline.** *(X6, C6 refuted but process risk confirmed)*
   - **Process:** copy the plan's eleven and bench order exactly; never start i, s or 0%; read the saved picks back.
   - **Measure:** zero 0%-flagged starters named; bench-order losses tracked weekly.
8. **Fresh data near the deadline.** *(C8, X7)*
   - **Process:** one flag-only check within 2 hours of every deadline, even under the 24-h rule; never leave a gameweek without a build (GW5).
   - **Measure:** the age of the data at each deadline is logged; target under 3 hours.
9. **Price every standing rule weekly, and give the hold rule an exit.** *(C3, X4)*
   - **Process:** keep showing the hold cost, realised and ex ante. Write the exception: a player at 0% with a return two or more gameweeks away is replaced, or the cost is shown.
   - **Measure:** realised against ex-ante rule cost, reviewed at GW13 and GW19.
10. **Draft: build before the waiver run.** *(D8, D3, D5)*
    - **Process:** schedule one build within about 24 h of `waivers_time` (not the Classic deadline), with the claim order; never let first pick go idle; order claims by what is lost if not claimed first.
    - **Measure:** every waiver run has a committed claims build from before the run; the first pick is used every week while bottom.
11. **Draft drop gate.** *(D3 GW4 batch, D2)*
    - **Process:** never drop a written starter, or a player who started the last three, without an engine gain figure.
    - **Measure:** own moves' in-place value moves to zero or positive.
12. **Judge Draft by points for and all-play.** *(D1, D5)*
    - **App:** show the weekly all-play count and the luck figure beside the table; treat H2H odds near 50% as coin tosses.
    - **Measure:** decisions reviewed on all-play, not the W/L record.
13. **Keep the decision ledger running.** *(all)*
    - **Process:** commit every forecast of record before each deadline and score it after the week, by scoring item and by position (RETEST_v89 §4 stopped after GW5).
    - **Measure:** no gameweek without a scored ledger row; this post-mortem should not need to rebuild it from git.

---

## 7. What this analysis cannot know

- **GW1–3 and GW5:** no app record exists. Versions up to v86 ran outside the repo, and nothing was committed between 12 and 26 Sep. What was advised, and the flags at those deadlines, cannot be recovered. GW1–3 luck against the field (−21.9) is indicative only, because the ownership used was taken after GW3.
- **What he actually saw.** Publish times are logged for only two versions. The 10–15 Oct scheduled publishes (E-160) and the 21–22 Oct plans (E-180) are not in git. Whether he read e3fca83 or aa7be27 before his GW7 transfers is unknown. Chat advice appears only where RETEST quotes it.
- **The source of some Draft moves.** The GW4 claims predate the repo; the GW7 and GW10 claims match no committed build.
- **Luck against model error.** Seven weeks per player cannot separate bad luck from the engine over-rating Mbeumo, Tarkowski or Guéhi.
- **The value of his rules.** The hold banks five free transfers for GW13, and the chips are still in hand. Their payoff falls after GW12.
- **The starting evidence** (552.8 priced against 499 for GW3–12; ratios 0.928 and 0.793) could not be rebuilt in full, because GW3 and GW5 have no forecast. The GW6–12 like-for-like figure is 0.870.
- **Data limits.** The rank differs between endpoints (5,677,632 history; 5,677,554 summary; 5,677,559 in the brief). Historical flags and prices are not public. The Draft trades endpoint named in the brief returned 404; the alternative showed no trades.
- **The counterfactuals** (plan paths, best elevens, Gibbs-White in GW12) are hindsight. Opponents' and his own later moves might have differed.

---

## Appendix: findings checked and rejected

- **FA-02** — "The plan's elevens over-promised more than his choices (311 against 376.9), mainly in defenders." The arithmetic holds; the causal reading does not.
- **FA-04** — "The calibration multipliers made accuracy worse every week and pushed goalkeepers the wrong way." It reproduces, but the mechanism and the harm were not supported.
- **FA-06** — "Most of the 110-point fall in the implied GW19 total was changes of path, not forecast error." Rejected: the 'path' share also contains later builds re-pricing the same players lower.
- **FA-08** — "Armband shortfall explained by Haaland's three 2-point weeks while the field also captained him." The totals are right; the explanation is wrong.
- **C6** — "Bench order and starting non-players lost points; GW8 and GW12 were saved only by luck." The arithmetic holds, but the framing was not supported. The useful parts survive in X6 and in lesson 7.
- **D1 (decisions)** — "The GW4 free-agent batch was an execution error that cost the match." The facts hold, but calling it the cause rests on hindsight; it is kept, re-framed, as Draft D3.
- **D4 (decisions)** — "His Draft elevens differed from the app's and scored less; he benched N.Jackson three times in GW1–3." Partly holds; superseded by Draft D9 and D4.
- **Also corrected along the way:** E-019's GW2 "−8" is really −4. The defects file's "Saka benched in GW8" is wrong: he was named and auto-subbed. The GW10 unconstrained plan carried two hits, not one.
