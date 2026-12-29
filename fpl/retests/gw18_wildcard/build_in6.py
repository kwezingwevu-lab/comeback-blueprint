# Build a six-gameweek solver input (GW18-23) from the chain's own files: solver_in.json (GW18-20) and season_in.json (GW20-38).
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FPL = os.environ.get('FPL_DIR') or os.path.abspath(os.path.join(HERE, '..', '..'))        # the fpl/ folder of the repository
WORK = os.environ.get('GW_WORK') or '/tmp/gw_wildcard'                                    # scratch folder: inputs, results, the patched solver
os.makedirs(os.path.join(WORK, 'solve'), exist_ok=True)
import json
si=json.load(open(FPL+'/data/solver_in.json')); se=json.load(open(FPL+'/data/season_in.json'))
assert si['gws']==[18,19,20] and se['from']==20, (si['gws'], se['from'])
out=json.loads(json.dumps(si)); out['gws']=[18,19,20,21,22,23]; out['cEnd']=23
bad=0; miss=0
for p in out['players']:
    e=se['ep'].get(str(p['id']))
    if e is None: miss+=1; p['ep']=p['ep'][:3]+[p['ep'][2]]*3; continue
    if abs(e[0]-p['ep'][2])>0.011: bad+=1
    p['ep']=p['ep'][:2]+[round(x,3) for x in e[:4]]
json.dump(out,open(os.path.join(WORK,'solve','in6.json'),'w'))
print('in6 written: players',len(out['players']),'GW20 mismatches',bad,'missing season ep',miss,'solver_in at',si.get('at'),'season_in at',se.get('at'))
