# Review: the thickness focus (THK_ADD), 29 Dec 2026

The set engine is sound. The P1s are Guide text he will read from Sat 2 Jan. Figures were read from `dist/` in Chromium on mocked dates.

## P1
1. **No off switch.** `regionCardHTML()`: "sleep and the Weekly Review decide whether they stay", then "Switch the focus off… (Even split) if the Weekly Review flags stalls or sleep". Even split keeps all six added sets (shrug 5, the others 4). No `weeklyReview0()` verdict removes them; its stall verdict says "add 2–3 sets". Fix: say they stay until he asks, and Even split does not remove them.
2. **Session Length card argues against it:** "don't stretch sessions past ~75-80 min… add a set… on its other weekly session". Legs A is 107, Pull A 102, Legs B 109. Already untrue at 99. Fix: name the long days as his choice.
3. **Adjacent Guide bullets clash.** "legs, calves and back stay inside their ranges" against `#thkGuide`: quads and calves "already above the 20… ceiling". Fix: drop the first clause.
4. **Posterior Chain card is frozen.** `posteriorStats()` sums library `e.sets`: "52 hard sets", Pull A 19. Planned doses are 76 and 29 (70 and 27 before). Older, widened. Fix: `fxSets(e)` in both sums.

## P2
5. **Home, specialisation blocks (from 27 Mar).** `_ps` in `renderLiftDay()` skips `blockDose`. On 10 Apr Pull A says "24 hard sets" above 35 rows; Legs B 15 above 21. Older; THK repeats it. Fix: `exSets(e,hs?homeRx(e,hs):null)`.
6. **Fallback week on leave (2–11 Jan).** `thkDay()` reads the hybrid day. With Push A next on 2 Jan, the Brief says "its extra thickness sets included"; Push A has none. K53 shares this. Fix: `liftKeyToday()` for today in Fallback.
7. **Lift notes:** "past ~10 hard sets per muscle in one session, extra sets add little". Pull A now has 12 upper-back sets (fly 6, shrug 6). Fix: acknowledge it.

## P3
8. On Fri 1 Jan, Legs A previews 4 sets and 99 min; `get_day_plan` says 5 for Saturday.
9. `#thkGuide` "the week holds… 15" is wrong for race and Fallback weeks (no Legs B). Say "a full week".
10. Home minutes, missing from the table: Legs A 107 to 115, Pull A 95 to 100, Legs B 106 to 108.
11. Neither `coachText()` nor the AI context I read names the focus, so Claude may question it.

## Holes in section THK (by reading; no faults planted)
- THK-4b requires that sentence, locking in finding 1.
- No THK check on `posteriorStats()`, or on the note against rows at home in a block.
- No Fallback Brief check.
- Deload minutes (102/97/104) and the week after the race are unasserted.

## Programme sense (his call)
Heavy shrugs before deadlift day tax grip and traps; most added work lands the day before the long run. I would offer easing the extras in weeks 9–10. Leaving quads and calves is defensible, and the Guide says why.

## Sound
- The 1 to 2 Jan switch; chips, rows and minutes agree at the gym on 2 Jan and 13 Feb.
- Dated region counts in weeks 5, 6, 9, 10 and 11; race week has no hip thrust.
- All five home substitutes, correctly named, take the sets.
- Matching is by id, so Extras' shared names cannot trigger it; no path adds it twice.
- By reading, emptying `THK_ADD` switches it off everywhere, `get_day_plan` doses included.
- By reading, midnight into 2 Jan is safe: Friday's Upper B holds none of the five.

## Not checked
Suite, Safari, screenshots, live midnight logging, Rewards text.
