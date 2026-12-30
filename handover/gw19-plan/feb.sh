#!/bin/bash
# February value (GW24-27, 5 free transfers, no January transfer) of each fifteen in the two searches, by the exact solver
export OMP_NUM_THREADS=1 TONIGHT=1 FT19=1 HOLD=1 NOXJAN=1 TL=60 GAP=0.0005 DECAY=1
python3 - <<'P' > /tmp/feb.lst
import json
for h in('h1','h0'):
    for n,r in enumerate(json.load(open(f'out/search_{h}.json'))): print(f'{h}_{n:02d}',','.join(map(str,r['ids'])))
P
mkdir -p out/feb
xargs -P4 -L1 sh -c 'S_LOCK=$1 OUT=out/feb/$0.json python3 wc19.py > out/feb/$0.log 2>&1' < /tmp/feb.lst
