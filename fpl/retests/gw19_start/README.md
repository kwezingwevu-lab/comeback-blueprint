# The start on GW19: the evening of 29 December 2026

The working files of the Claude Code session that runs the GW19 plan, moved here that evening on the owner's words "Move to github". They are not part of the chain or of the gate, and the page reads none of them. The plan is in `data/next_plan.json` and, with its reasons, in `handover/gw19-plan/` on `main`. What is left to do, and when, is in section 7 of `fpl/HANDOVER.md`.

## The scripts

| File | What it does |
|---|---|
| `pull.sh` | The public feeds the others read, into `$GW_WORK`. No sign-in. |
| `money.cjs` | What he paid, what each player sells for and what the wildcard can spend, replayed from the game's record of his transfers. It stops if the replay does not end on his real squad. Run it before the next four. |
| `january.cjs` | The plan week by week, every legal single swap for spare money, and the best single swap for each 0.1 of shortfall up to 0.7. |
| `two_swaps.cjs` | The same with up to 1.0 to spare, and pairs of swaps on a pruned pool. |
| `bench_aware.cjs` | The challenger's version: an allowance for bench cover, the cheaper fallbacks on both measures, and rough odds of ending short. |
| `prices.cjs` | The game's own price gauge for the kept, the buys, the leavers and the fallbacks. |
| `lineups.cjs` | Both games' best eleven and bench order for a gameweek, each checked by a second count. |
| `ceiling/` | GW18's question, Rogers or Gibbs-White for a big score: `one_player.cjs`, `scenarios.cjs`, `team.cjs` and `scan.cjs` on the engine, `second_model.py` (needs numpy) and `record.py` on the official feed alone, `december.cjs` for the December leagues. |
| `paths.cjs` | Shared by the rest: folders, the engine, and the plan's fifteen read from `data/next_plan.json`. |

## Running them

From `fpl/`:

```
export GW_WORK=/tmp/gw19_start            # outside the repository; the scripts refuse a folder inside it
GW=18 bash retests/gw19_start/pull.sh     # GW is the last gameweek whose deadline has passed
node retests/gw19_start/money.cjs
node retests/gw19_start/january.cjs       # then two_swaps, bench_aware, prices, in any order
GW=19 node retests/gw19_start/lineups.cjs
```

Each takes seconds; `december.cjs` takes about a quarter of a minute at the `DRAWS=40000` that was used. The kept, bought and sold players follow `data/next_plan.json`. Two things are typed by hand and belong to that evening: the names of the cheaper fallbacks, and the odds at the end of `bench_aware.cjs`.

The ceiling scripts belong to GW18's block. After the next refresh, give them the old one:

```
git show d9fcd52:fpl/data/mc_data.json > $GW_WORK/mc_29dec.json
MC_DATA=$GW_WORK/mc_29dec.json node retests/gw19_start/ceiling/one_player.cjs
```

`december.cjs` also reads `data/plan.json` and `data/live.json`, so for that one check out d9fcd52. The two Python files read today's feed, which now holds GW18 itself, so their figures move a little from the ones quoted.

## What they gave

On the forecasts of 29 December, 07:10 UTC, before GW18, and a pull of 20:21 UTC. Prices are in millions; points are expected points.

- The wildcard has 98.6 and the plan costs 98.6. It is worth 307.79 over GW19 to GW23, 64.56 of it in GW19 (his squad as it stands: 62.10).
- What being short would cost over those five weeks, first on the best eleven alone and then with the allowance for bench cover:

| Short by | The cheapest fix | Eleven | With bench |
|---|---|---|---|
| 0.1 | Woodman for Balcombe | 0.00 | -0.08 |
| 0.2 | Steele or Palmer (3.8) for Balcombe | 0.00 | -0.08 |
| 0.3 to 0.5 | the same, and Hughes for Ahoka | 0.00 | about -0.24 |
| 0.6 | a starter has to go: Elvedi for Van Hecke frees it alone (Bogle for Jacquet frees 0.4: -1.57, -1.28) | -1.72 | -1.82 |

- Spare money buys nothing up to 0.4. At 0.5, Kinsky for Balcombe adds 0.20.
- GW18, both squads as locked: Classic 50.02 (56.05 with the armband), Draft 43.32. Draft GW19 on the squad he holds: 44.84.

`out/` keeps what `money.cjs`, `january.cjs` and `prices.cjs` printed at 20:21 UTC. Prices change at 00:00 UTC, so those three cannot be made again.

## The independent readers

| File | Question | Answer |
|---|---|---|
| `findings/gw18_advice.md` | Is the keeper transfer alone right for GW18, with the second one kept? | It stood |
| `findings/gw18_ceiling.md` | Who has the higher ceiling in GW18, Rogers or Gibbs-White? | Level |
| `findings/gw18_lineups.md` | Are both elevens and bench orders right? | Yes, with three steps to make by hand |
| `findings/gw19_start.md` | Does the GW19 plan need anything before Thursday? | No |

They are kept as returned, so a later fact can overtake them; each file opens with what did.

## What is not here

- The raw feeds. The league files carry other managers' names (`qa/privacy.cjs`), and `pull.sh` fetches them again.
- The solvers of the plan. They are in `handover/gw19-plan/` on `main`.
- Anything that moves a player. He makes every move in the game himself.
