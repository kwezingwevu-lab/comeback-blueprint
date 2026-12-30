#!/usr/bin/env python3
"""search15.py - local search on the absence-tested January score (GW19-23, no transfer): one and two swaps from given fifteens.
Score = 0.35 x nobody out + 0.40 x mean over every single absentee + 0.25 x mean over every pair, captain doubled, bench counted
only when it comes in. Env: KEEP / BAN / ZERO (ids), BUDGET, OUT."""
import json, sys, os, itertools
import multiprocessing as mp
import numpy as np
import absence_test as A
P, EP, ix = A.P, A.EP, A.ix; R = A.R
for _z in os.environ.get('ZERO', '').split(','):   # ZERO=<id>: he misses GW19 (a fifth booking in GW18)
    if _z: EP[ix[int(_z)], 0] = 0
B = {e['id']: e for e in json.load(open(R + '/raw/bootstrap.json'))['elements']}
si = json.load(open(R + '/eng/solver_in.json')); C = si['classic']; sell = {int(k): v for k, v in C['sell'].items()}
cost = {i: B[i]['now_cost'] / 10 for i in P if i in B}
for i, v in sell.items():
    if i not in (496, 40): cost[i] = v
KEEP = {int(x) for x in os.environ.get('KEEP', '').split(',') if x}; BAN = {int(x) for x in os.environ.get('BAN', '').split(',') if x}
BUD = float(os.environ.get('BUDGET', '98.6'))
FORM = [(d, m, 10 - d - m) for d in (3, 4, 5) for m in (2, 3, 4, 5) if 1 <= 10 - d - m <= 3]
def wk(sq, w, out=()):
    f = {1: [], 2: [], 3: [], 4: []}
    for i in sq:
        if i not in out: f[P[i]['p']].append(EP[ix[i], w])
    for p in f: f[p].sort(reverse=True)
    c = {p: [0] + list(itertools.accumulate(f[p])) for p in f}; b = 0
    for d, m, a in FORM:
        if len(f[2]) >= d and len(f[3]) >= m and len(f[4]) >= a:
            v = c[2][d] + c[3][m] + c[4][a]
            if v > b: b = v
    return b + (f[1][0] if f[1] else 0) + max(max(f[p] or [0]) for p in (2, 3, 4))
def quick(sq):
    s = 0
    for w in range(5):
        z = wk(sq, w); s += z + .18 * (sum(EP[ix[i], w] for i in sq if P[i]['p'] > 1) + max(EP[ix[i], w] for i in sq) + max(EP[ix[i], w] for i in sq if P[i]['p'] == 1) - z)
    return s
def full(sq):
    s = 0; pr = list(itertools.combinations(sq, 2))
    for w in range(5):
        s += .35 * wk(sq, w) + .40 * np.mean([wk(sq, w, (i,)) for i in sq]) + .25 * np.mean([wk(sq, w, p) for p in pr])
    return s
def ok(sq):
    if len(set(sq)) < 15 or sum(cost[i] for i in sq) > BUD + 1e-6: return False
    t = [P[i]['t'] for i in sq]; return max(t.count(x) for x in set(t)) <= 3
if __name__ == '__main__':
    J = {i: EP[ix[i]].sum() for i in P if i in cost and i not in BAN}; cand = {}
    for p, k in {1: 6, 2: 26, 3: 26, 4: 12}.items():
        L = sorted([i for i in J if P[i]['p'] == p and (p == 1 or P[i]['start'] >= .6)], key=lambda i: -J[i])
        cand[p] = set(L[:k]) | set(sorted([i for i in L if cost[i] <= {1: 4.0, 2: 4.5, 3: 5.0, 4: 5.8}[p]], key=lambda i: -J[i])[:6]) if p > 1 else set(L[:k]) | set(sorted([i for i in J if P[i]['p'] == 1 and cost[i] <= 4.0], key=lambda i: -J[i])[:2])
    best = {}; pool = mp.Pool(4)
    for f in sys.argv[1:]:
        cur = sorted(p['id'] for p in json.load(open(f))['squad0'])
        if not KEEP <= set(cur) or BAN & set(cur): continue
        v = full(cur)
        while True:
            N = set()
            for o in cur:
                if o in KEEP: continue
                for n in cand[P[o]['p']]:
                    s = [x for x in cur if x != o] + [n]
                    if n not in cur: N.add(tuple(sorted(s)))
            two = set()
            for a, b in itertools.combinations([x for x in cur if x not in KEEP], 2):
                r = [x for x in cur if x not in (a, b)]; m = BUD - sum(cost[x] for x in r)
                for n1 in cand[P[a]['p']]:
                    if n1 in cur: continue
                    for n2 in cand[P[b]['p']]:
                        if n2 in cur or n2 == n1 or cost[n1] + cost[n2] > m + 1e-6: continue
                        two.add(tuple(sorted(r + [n1, n2])))
            L = [s for s in N | two if ok(s)]; q = pool.map(quick, L, chunksize=500)
            top = [L[i] for i in np.argsort(q)[::-1][:240]]; fv = pool.map(full, top, chunksize=8)
            for s, x in zip(top, fv): best[s] = x
            k = int(np.argmax(fv))
            if fv[k] <= v + 1e-6: break
            cur, v = list(top[k]), fv[k]
        best[tuple(sorted(cur))] = v; print(f, round(v, 2), flush=True)
    r = sorted(best.items(), key=lambda x: -x[1])[:int(os.environ.get('TOP', '12'))]
    json.dump([{'ids': list(s), 'score': x} for s, x in r], open(os.environ['OUT'], 'w'))
    for s, x in r: print(round(x, 2), round(BUD - sum(cost[i] for i in s), 1), ', '.join(P[i]['n'] for i in sorted(s, key=lambda i: (P[i]['p'], -J.get(i, 0)))))
