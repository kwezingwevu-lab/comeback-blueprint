#!/usr/bin/env bash
# sec.sh <worktree> <SECTION> [part] : run one section of qa_full.js on the worktree's current dist (copied to qa/ first). TMO=seconds (default 400)
W=$1; N=$2; P=$3; D=$W/qa
cp $W/dist/ComebackBlueprint.html $D/ComebackBlueprint.html
{ sed -n 1,11p $D/qa_full.js; awk '/^const SEED=/||/^const ctxPage=/||/^const done=/' $D/qa_full.js; awk -v s="^// ===== $N[. ]" '$0~s{f=1;print;next} /^\/\/ ===== /{f=0} /^await b.close\(\);/{f=0} f' $D/qa_full.js; echo 'await b.close();R.filter(x=>!x.ok).forEach(x=>console.log("FAIL "+x.name.slice(0,140)+"\n   -> "+String(x.detail).slice(0,1500)));console.log("RESULT",R.filter(x=>x.ok).length+"/"+R.length);})().catch(e=>{console.log("CRASH",e.stack);process.exit(2);});'; } > $D/_part_$N$P.js
cd $D; TZ=Africa/Johannesburg V20_ONLY=$P V19_ONLY=$P timeout ${TMO:-400} node _part_$N$P.js; rm -f _part_$N$P.js
