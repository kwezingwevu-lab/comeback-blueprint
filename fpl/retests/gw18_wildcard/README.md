# The wildcard-week comparison of 29 December 2026 (GW18 or GW19)

Scratch scripts of the Claude Duet task that set the GW18 moves, kept so that the comparison can be run again
before the GW19 deadline (Friday 1 January 2027, 18:30 UTC). They are not part of the chain or of the gate, and
nothing here is read by the page. The results they gave are in `retests/RETEST_v110.md` (29 December 2026).

They solve on the plan's own model: `pipeline/solve.py` `classic()`, unchanged, with four switches added by a
patch. Nothing in `pipeline/` is edited.

## Files

| File | What it does |
|---|---|
| `solve_lock.patch` | `pipeline/solve.py` plus four environment switches: `S_LOCK` (ids held in every detailed week), `S_BAN` (ids never held), `S_LOCKW` (`id:t`, held in week index `t`), `S_NOHIT=1` (no points hit in any week). |
| `build_in6.py` | A six-gameweek solver input (GW18 to GW23) from the chain's own `data/solver_in.json` (GW18 to GW20) and `data/season_in.json` (GW20 on). It stops if the two files disagree on which weeks they hold. |
| `wildcard_solve.py` | One scenario: `NAME WC(18\|19\|none) DECAY TAU FTV TIME [IN]`. Writes `$GW_WORK/solve/NAME.json` with every week's moves, eleven, armband and expected points, names beside the ids. |
| `xi_build.py` | One row a player from the two predicted line-up pages, beside the model's season start rate. |
| `xi_table.py` | The batch that wrote the `XI_28DEC` table and the hand-set start chances into `pipeline/intel.js` on 29 December. Kept as the record of the rule; its anchors are gone, so it stops at its first check if run again. |

## Running it again

From `fpl/`, after a chain run (so that `data/solver_in.json` and `data/season_in.json` are the day's):

```
export GW_WORK=/tmp/gw_wildcard PYTHONHASHSEED=0
mkdir -p $GW_WORK/solve
patch -s -o $GW_WORK/solve_lock.py pipeline/solve.py retests/gw18_wildcard/solve_lock.patch
python retests/gw18_wildcard/build_in6.py
# the squad as it stands, wildcard in GW19, pure points, Haaland (411) kept, no hit, six weeks:
S_LOCK=411 S_NOHIT=1 S_GAP=0.001 python retests/gw18_wildcard/wildcard_solve.py wc19 19 1.0 0 0 400
# the two weeks alone (the chain's own input holds GW18 to GW20 and counts to GW19):
S_NOHIT=1 S_GAP=0.0002 python retests/gw18_wildcard/wildcard_solve.py two_wc19 19 1.0 0 0 300 data/solver_in.json
```

`python` is the virtual environment of `HANDOVER.md` section 8 (scipy and numpy). `DECAY 1.0`, `TAU 0` and
`FTV 0` are pure points: no discount on later weeks, no penalty for a transfer, no value put on a transfer kept.
The chain's own plan uses the solver's defaults, so its totals are not these totals.

## What the scripts do not do

- They do not simulate substitutions: every figure is expected points for the eleven named, as the solver counts them.
- A difference under about half a point between two paths is level: each solve stops inside its own proof gap,
  and the start chances behind it are estimates.
- After the patch is applied to a later `pipeline/solve.py`, check that it applied cleanly; it was cut against
  the file as it stood at commit a136657.
