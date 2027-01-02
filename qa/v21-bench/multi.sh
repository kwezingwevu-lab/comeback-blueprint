#!/usr/bin/env bash
# multi.sh <worktree> <log> SEC1 SEC2 ... : run sections one after another on the worktree's dist, RESULT lines to the log
W=$1; L=$2; shift 2; : > $L
for s in "$@"; do echo "== $s $(date -u +%H:%M:%S)" >> $L; TMO=${TMO:-1500} /home/user/work/w29/tools/sec.sh $W $s >> $L 2>&1; done; echo "== END $(date -u +%H:%M:%S)" >> $L
