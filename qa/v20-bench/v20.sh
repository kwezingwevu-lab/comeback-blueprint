# v20.sh <part> : one part of section V20 (or V19 with SEC=V19)
R=/home/user/comeback-blueprint; D=$R/qa; N=${SEC:-V20}
{ sed -n 1,11p $D/qa_full.js; awk '/^const SEED=/||/^const ctxPage=/||/^const done=/' $D/qa_full.js; awk -v s="^// ===== $N[. ]" '$0~s{f=1;print;next} /^\/\/ ===== /{f=0} /^await b.close\(\);/{f=0} f' $D/qa_full.js; echo 'await b.close();R.filter(x=>!x.ok).forEach(x=>console.log("FAIL "+x.name.slice(0,120)+"\n   -> "+String(x.detail).slice(0,1300)));console.log("RESULT",R.filter(x=>x.ok).length+"/"+R.length);})().catch(e=>{console.log("CRASH",e.stack);process.exit(2);});'; } > $D/_part_$N$1.js
cd $D; TZ=Africa/Johannesburg V20_ONLY=$1 V19_ONLY=$1 timeout 170 node _part_$N$1.js; rm -f _part_$N$1.js
