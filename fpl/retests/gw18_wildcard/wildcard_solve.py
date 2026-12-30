# One scenario of a wildcard-week comparison on the plan's own solver (pipeline/solve.py with solve_lock.patch applied, see README.md).
# Usage: wildcard_solve.py NAME WC(18|19|none) DECAY TAU FTV TIME [IN]
#   env S_LOCK="id,id" (held every week)  S_BAN="id,id"  S_LOCKW="id:t,id:t" (held in week index t)  S_NOHIT=1 (no points hit)  S_GAP=0.001
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
FPL = os.environ.get('FPL_DIR') or os.path.abspath(os.path.join(HERE, '..', '..'))        # the fpl/ folder of the repository
WORK = os.environ.get('GW_WORK') or '/tmp/gw_wildcard'                                    # scratch folder: inputs, results, the patched solver
os.makedirs(os.path.join(WORK, 'solve'), exist_ok=True)
import json
name, wcw, decay, tau, ftv, tl = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), int(sys.argv[6])
inp = sys.argv[7] if len(sys.argv) > 7 else os.path.join(WORK, 'solve', 'in6.json')
os.environ['SOLVER_IN'] = inp
sys.argv = ['solve.py']
sys.path.insert(0, WORK)
import solve_lock as solve
P = solve.P; W = solve.GWS
kw = dict(decay=decay, tau=tau, ft_value=ftv, time_limit=tl, gap=float(os.environ.get('S_GAP','0.001')), chip_from=13)
if wcw == '18': kw.update(no_chip=tuple(g for g in W if g != 18))
elif wcw == '19': kw.update(wc_from=1, no_chip=tuple(g for g in W if g != 19))
else: kw.update(allow={"wildcard": False, "bboost": False, "3xc": False})
r = solve.classic(**kw)
nm = lambda i: "%s (%s %s £%.1f)" % (P[i]['n'], P[i]['t'], 'GDMF'[P[i]['p']-1], P[i]['pr'])
if r.get('ok'):
    for w in r['weeks']:
        w['names'] = {'xi': [nm(i) for i in sorted(w['xi'], key=lambda i:(P[i]['p'], -P[i]['ep'][W.index(w['gw'])]))], 'bench': [nm(i) for i in w['bench']], 'gk2': nm(w['gk2']) if w['gk2'] else None,
                      'cap': nm(w['cap']), 'vice': nm(w['vice']), 'in': [nm(i) for i in w['in']], 'out': [nm(i) for i in w['out']]}
        w['xiEp'] = {P[i]['n']: P[i]['ep'][W.index(w['gw'])] for i in w['xi']}
    wcs = [w['gw'] for w in r['weeks'] if w['chip'] == 'wildcard']
    if wcw in ('18', '19'): assert wcs in ([int(wcw)], []), wcs
r['name'] = name; r['args'] = sys.argv; r['kw'] = {k: (list(v) if isinstance(v, tuple) else v) for k, v in kw.items()}
json.dump(r, open(os.path.join(WORK, 'solve', '%s.json' % name), 'w'))
print(name, r.get('ok'), r.get('total'), r.get('obj'), r.get('gap'), r.get('secs'), [ (w['gw'], w['chip'], w['epNet'], len(w['in']), w['hits']) for w in r.get('weeks', [])])
