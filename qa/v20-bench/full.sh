# the steps of qa/run.sh, the independent ones side by side
set -o pipefail; export TZ=Africa/Johannesburg; cd $S/fin
node --check src/app_full.js && python3 build.py && cp dist/ComebackBlueprint.html qa/ || exit 9
cd qa
(node ai.js > $S/r_ai.txt 2>&1; echo "exit $?" >> $S/r_ai.txt)&
(node pwa.js > $S/r_pwa.txt 2>&1; echo "exit $?" >> $S/r_pwa.txt; for t in calendar price; do node ../tools/$t-refresh.js --selftest | tail -1; done > $S/r_self.txt 2>&1; node sweep.js ComebackBlueprint.html 390 > $S/r_sw390.txt 2>&1; node sweep.js ComebackBlueprint.html 375 > $S/r_sw375.txt 2>&1)&
node qa_full.js > $S/r_full.txt 2>&1; echo "exit $?" >> $S/r_full.txt; wait
grep -hE '^(FAIL|ALL PASS|RESULT|NOTE|AI ALL PASS|AI RESULT|exit|CRASH)' $S/r_full.txt $S/r_ai.txt; tail -3 $S/r_pwa.txt; cat $S/r_self.txt; tail -1 $S/r_sw390.txt; tail -1 $S/r_sw375.txt; git -C .. status --short
