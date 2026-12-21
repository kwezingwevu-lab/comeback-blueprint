#!/bin/bash
S="${SCRATCH:?set SCRATCH to a working folder}"; cd /home/user/comeback-blueprint/fpl
job() { local suite=$1 g=$2 rd=$3; local tag="${suite}_g${g}${rd:+_rd}"; if [ "$g" = "0" ]; then env ${rd:+RD_NULL=1} timeout 1800 node $S/sweep_cs/${suite}_x.cjs > $S/sweep_cs/runs/$tag.log 2>&1; else env SHIFT_G=$g ${rd:+RD_NULL=1} timeout 1800 node $S/sweep_cs/${suite}_x.cjs > $S/sweep_cs/runs/$tag.log 2>&1; fi; echo "EXIT $?" >> $S/sweep_cs/runs/$tag.log; echo "$tag $(grep -E '^SUITE' $S/sweep_cs/runs/$tag.log) $(tail -n1 $S/sweep_cs/runs/$tag.log) reds=$(grep -c '^FAIL' $S/sweep_cs/runs/$tag.log)"; }
export -f job; export S
printf '%s\n' "sep 0" "sep 17" "sep 20" "sep 21" "sep 38" "sep 22 rd" "sep 38 rd" "cert 0" "cert 20" "cert 21" "cert 38" "cert 22 rd" | xargs -P 2 -L 1 bash -c 'job $0 $1 $2'
