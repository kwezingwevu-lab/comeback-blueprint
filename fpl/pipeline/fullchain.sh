#!/bin/bash
# Full refresh chain (the routine's steps 2-3): bash pipeline/fullchain.sh <fpl dir> <prev mc_data.json>.
# Logs to <dir>/pipeline/logs; prints one line per stage with its exit code and UTC time; ends CHAINDONE.
# Since 30 Nov (E-220) it also runs FH_BASE=now free_hit.py so plan.cjs can fold timing.nowFh (Wildcard 1 now, like for like).
# Since 5 Dec (E-236) it reads Solio Analytics' feed after STATE (SOLIO): the second view and its tie-breaks.
# Since 25 Dec (E-278) its first stage, LIMITS, measures the desk notes and source lines of pipeline/intel.js against the limits
# of the page that prints them, before anything is pulled or solved; a text the page would drop or cut stops the chain there.
# About 12 minutes plus 3.5 for season.py with five paths, on 4 cores.
D="$1"; PREV="$2"; set -o pipefail
cd "$D" || exit 9
mkdir -p pipeline/logs
# E-280: Python orders a set of club codes by a hash that changes from one run to the next, the solver writes its club limits in that
# order, and two runs on the same inputs kept different plans inside the same proof. With the seed fixed the same inputs give the same solves,
# as long as no solve stops at its time limit. A stage run by hand needs PYTHONHASHSEED=0 in front of it.
export PYTHONHASHSEED=0
# E-291 (29 Dec 2026): the buys or the sales of a fixed week given without its reason would fix nothing, in silence, and the chain would build the
# solver's own first week. Refused here, before anything is pulled.
[ -z "$FIXED_WHY" ] && [ -n "$FIXED_IN$FIXED_OUT" ] && { echo "FIXED_WEEK 2 $(date -u +%T)"; echo "  FIXED_WEEK: FIXED_IN or FIXED_OUT is set without FIXED_WHY, so no week would be fixed: set FIXED_WHY, or unset both (E-291)"; exit 2; }
st() { echo "$1 $2 $(date -u +%T)"; [ -n "$3" ] && [ "$2" != "0" ] && tail -2 "$3" | sed "s/^/  $1: /"; return 0; }   # E-234: a stage given its log says why it failed
node pipeline/intel_limits.cjs . > pipeline/logs/limits.log 2>&1; rc=$?; st LIMITS $rc; [ $rc -ne 0 ] && { cat pipeline/logs/limits.log; exit $rc; }
bash pipeline/pull.sh > pipeline/logs/pull.log 2>&1; rc=$?; st PULL $rc; [ $rc -ne 0 ] && { tail -3 pipeline/logs/pull.log; exit $rc; }
node data/fetch_live.cjs --draft-league 46148 > pipeline/logs/fetch.log 2>&1; rc=$?; st FETCH $rc; [ $rc -ne 0 ] && { tail -3 pipeline/logs/fetch.log; exit $rc; }
node pipeline/bake.js --prev "$PREV" > pipeline/logs/bake.log 2>&1; rc=$?; st BAKE $rc; [ $rc -ne 0 ] && { tail -5 pipeline/logs/bake.log; exit $rc; }
node pipeline/calibrate.js > pipeline/logs/calibrate.log 2>&1; st CALIBRATE $?
node pipeline/export.js > pipeline/logs/export.log 2>&1; st EXPORT $?
node pipeline/state.cjs > pipeline/logs/state.log 2>&1; st STATE $?
# E-236: the second view (Solio Analytics' public feed). Optional: a failed read keeps the last good copy, marks it stale and exits 0;
# the stage always prints its one summary line so the reason is said even on exit 0.
node pipeline/solio.cjs --write > pipeline/logs/solio.log 2>&1; st SOLIO $? pipeline/logs/solio.log; tail -1 pipeline/logs/solio.log | sed "s/^/  SOLIO: /"
rm -f data/solver_timing.json data/solver_horizons.json
# E-230: each chip scenario is solved again to a 0.1% proof and kept only when its objective is better (solve_scenario.py),
# so the plan of record is built on the best plan found, not on whichever one a 0.4% tolerance stopped at first.
python3 pipeline/solve.py 240 > pipeline/logs/solve.log 2>&1; st SOLVE $?
(cd pipeline && python3 -c "import solve; solve.chip_timing(TL=240)") > pipeline/logs/timing.log 2>&1; st TIMING $?
python3 pipeline/solve_scenario.py now 900 --gap 0.001 > pipeline/logs/sc_now.log 2>&1 &
python3 pipeline/solve_scenario.py later 900 --gap 0.001 > pipeline/logs/sc_later.log 2>&1 &
python3 pipeline/solve_scenario.py never 900 --gap 0.001 > pipeline/logs/sc_never.log 2>&1 &
wait; st SCENARIOS done
# E-261: every planned week fields the best eleven of its own fifteen, exactly; run before the late wildcard, which is built on the never plan, and after it.
python3 pipeline/polish.py > pipeline/logs/polish_1.log 2>&1; st POLISH_1 $? pipeline/logs/polish_1.log
python3 pipeline/latest_wildcard.py > pipeline/logs/latest.log 2>&1; st LATEST $?
python3 pipeline/polish.py > pipeline/logs/polish.log 2>&1; st POLISH $? pipeline/logs/polish.log
# 29 Dec 2026: a first week that the manager fixes, or that the session dictates to him under his rule of 16 Dec, is pinned here with
# pipeline/fixed_week.cjs (E-186): after the late wildcard and its polish, before the free hit. It runs only when FIXED_WHY is set;
# FIXED_IN and FIXED_OUT are comma lists of element ids of equal length (both empty is a hold) and FIXED_WEEKS the number of weeks (default 1).
if [ -n "$FIXED_WHY" ]; then node pipeline/fixed_week.cjs --in "$FIXED_IN" --out "$FIXED_OUT" --why "$FIXED_WHY" --weeks "${FIXED_WEEKS:-1}" > pipeline/logs/fixed_week.log 2>&1; rc=$?; st FIXED_WEEK $rc pipeline/logs/fixed_week.log; [ $rc -ne 0 ] && exit $rc; tail -1 pipeline/logs/fixed_week.log | sed "s/^/  FIXED_WEEK: /"; fi
python3 pipeline/free_hit.py > pipeline/logs/free_hit.log 2>&1; st FREEHIT $?
FH_BASE=now python3 pipeline/free_hit.py > pipeline/logs/free_hit_now.log 2>&1; st FREEHIT_NOW $?
# one after another: the three runs read and rewrite data/solver_horizons.json, so run in parallel they lose or corrupt each other's lens (E-316)
python3 pipeline/horizons.py season > pipeline/logs/hz_season.log 2>&1
python3 pipeline/horizons.py month > pipeline/logs/hz_month.log 2>&1
python3 pipeline/horizons.py gameweek > pipeline/logs/hz_gw.log 2>&1
wait; st HORIZONS done
node pipeline/plan.cjs > pipeline/logs/plan.log 2>&1; st PLAN $?
node qa/plan_legality.cjs --plan=data/plan.json > pipeline/logs/legal.log 2>&1; rc=$?; st LEGAL $rc; [ $rc -ne 0 ] && { grep -n "^FAIL" pipeline/logs/legal.log | head -5; exit $rc; }
node pipeline/season_ep.cjs > pipeline/logs/season_ep.log 2>&1; st SEASON_EP $?
python3 pipeline/season.py 600 > pipeline/logs/season.log 2>&1; st SEASON $?
node pipeline/weekly.cjs --version 110 > pipeline/logs/weekly.log 2>&1; st WEEKLY $?
# E-234: both records refit from every finished deadline in git. Each writes only when its record changes; a refit that fails keeps the
# last record, and its stage line says why (the reply repeats it). On a shallow clone the later origins come back from the file.
node pipeline/certainty_cal.cjs --write > pipeline/logs/certainty_cal.log 2>&1; st CERTAINTY_CAL $? pipeline/logs/certainty_cal.log
# E-289 (29 Dec 2026): on a clone without git history that stage cannot take in a newly finished gameweek, and it said so only in
# its own log; the gate then went red an hour later. The warning is printed here, where the run is read; it does not stop the chain.
grep -q "a shallow clone\|no git history\|is not an origin\|could not be read" pipeline/logs/certainty_cal.log && { grep "a shallow clone\|no git history\|is not an origin\|could not be read" pipeline/logs/certainty_cal.log | sed "s/^/  CERTAINTY_CAL: WARNING /"; echo "  CERTAINTY_CAL: WARNING the calibration record may be missing a finished gameweek; on a clone without git history run git fetch --unshallow and run the chain again (E-289)"; }
node pipeline/forecast_cal.cjs --write > pipeline/logs/forecast_cal.log 2>&1; st FORECAST_CAL $? pipeline/logs/forecast_cal.log
node pipeline/forecast.cjs > pipeline/logs/forecast.log 2>&1; st FORECAST $? pipeline/logs/forecast.log
# E-228: the block's forecasts are logged and scored, the calibration scorecard is measured on this block, then the build folds both
node pipeline/precompute.cjs > pipeline/logs/precompute.log 2>&1; st PRECOMPUTE $?
(node pipeline/score_ledger.cjs --score --write && node pipeline/score_ledger.cjs --append --write) > pipeline/logs/ledger.log 2>&1; st LEDGER $?
node pipeline/calibration.cjs --write > pipeline/logs/scorecard.log 2>&1; st SCORECARD $?
node build.cjs > pipeline/logs/build.log 2>&1; st BUILD $?
echo CHAINDONE
