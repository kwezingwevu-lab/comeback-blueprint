# Thickness focus: the exact changes from Sat 2 Jan 2027

## (a) Weekly hard sets per muscle group (each exercise counted once, under its main muscle)

| Muscle group | Without | With | Change |
|---|---|---|---|
| chest | 15 | 15 | none |
| delts | 14 | 14 | none |
| arms | 10 | 10 | none |
| quads | 24 | 24 | none |
| hamstrings | 17 | 19 | +2 |
| glutes & lower back | 13 | 15 | +2 |
| calves | 22 | 22 | none |
| back width | 13 | 13 | none |
| mid back | 13 | 13 | none |
| upper back | 14 | 16 | +2 |

The Heavy Shrug counts under upper back; the 45° Back Extension and the Hip Thrust count under glutes & lower back.

## (b) Weekly hard sets per region (a compound counts in every region it trains, so these overlap)

| Region | Without | With | Change |
|---|---|---|---|
| quads | 24 | 24 | none |
| hamstrings | 26 | 29 | +3 |
| glutes | 33 | 36 | +3 |
| calves | 22 | 22 | none |
| lower back | 13 | 15 | +2 |
| mid back | 26 | 26 | none |
| upper back | 18 | 20 | +2 |

## (c) Per lift day, at the gym

| Day | Exercise | Sets before | Sets after | Session before | Session after |
|---|---|---|---|---|---|
| Legs A | Romanian Deadlift | 4 | 5 | about 99 min | about 107 min |
|  | Seated Leg Curl | 4 | 5 |  |  |
|  | 45° Back Extension (Weighted) | 4 | 5 |  |  |
| Push A | no change | | | about 75 min | about 75 min |
| Pull A | Heavy Shrug | 4 | 6 | about 98 min | about 102 min |
| Legs B | Hip Thrust | 4 | 5 | about 107 min | about 109 min |
| Upper B | no change | | | about 96 min | about 96 min |

## (d) The special weeks

- **Deload (week 6, from Sat 9 Jan 2027):** the added sets stay in the planned count (hamstrings 19, glutes & lower back 15, upper back 16) and the Lift tab asks for lighter loads, as it does for every other set; sessions run about 102, 97 and 104 minutes for Legs A, Pull A and Legs B, against 94, 93 and 102 without the addition.
- **Taper (week 9, from Sat 30 Jan 2027):** the lifting week is the full week, added sets included (Legs A about 107 min against 99); the plan tapers the running only.
- **Race week (week 10, from Sat 6 Feb 2027):** Legs A (Sat) and Pull A (Wed) carry their added sets and there is no Legs B, so no hip thrust; by region hamstrings 15 instead of 12, glutes 22 instead of 20, lower back 10 instead of 8, upper back 20 instead of 18.
- **Fallback week:** Legs A and Pull A carry their added sets; it has no Legs B, so no hip thrust.
- **Specialisation blocks (week 17 on):** no block's 20-set ceiling is reached, so every block takes the addition whole. Posterior chain (read on Sat 10 Apr 2027): hamstrings 17 to 19, glutes & lower back 16 to 18, upper back 17 to 19. Legs: 17 to 19, 16 to 18, 14 to 16. Delts & arms and Chest & back width: 17 to 19, 13 to 15, 14 to 16.

## How these numbers were made

The built app (`dist/ComebackBlueprint.html`, branch `duet-hyper`) was opened in headless Chromium on a mocked date, and its own functions were read twice on the same page: once as shipped and once with `THK_ADD` emptied. Tables (a) to (c) are Sat 2 Jan 2027, Legs & Back focus on, gym: `muscleSets()`, `regionSets()`, `fxSets()` and `sessionTimeEstimate().full`. The lines in (d) are the same functions on Sat 9 Jan, 30 Jan, 6 Feb, 10 Apr, 22 May, 3 Jul and 14 Aug 2027, with `regionSets(week start)` for the dated weeks. The Fallback line is `gmLiftDays(week start, true)`. The minutes are the app's estimate, not a stopwatch. Script: `/home/user/work/w29/hyper_out/table.js`.
