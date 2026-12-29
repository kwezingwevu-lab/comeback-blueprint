#!/usr/bin/env python3
"""redraft.py - board and pick rule for the 8-team snake re-draft (squads play GW21 to GW38, no captain).
Value = the app's forecast GW21-38, with a returning player's start rate raised to START (dated news, see REDRAFT.md).
The pick rule is value minus a floor for the position; the floors are searched by simulating whole drafts against seven rivals who
mix the season's points with the forecast, and scoring each finished squad by its best eleven every week with about 1 in 10 absent.
Args: raw folder. Env: SLOT, N, OUT."""
import json, os, sys, itertools
import numpy as np
import multiprocessing as mp
R = os.path.dirname(os.path.abspath(__file__)); RAW = sys.argv[1] if len(sys.argv) > 1 else R + '/raw'
P = {p['id']: p for p in json.load(open(R + '/eng/solver_in.json'))['players']}; S = json.load(open(R + '/eng/season_in.json'))['ep']
B = json.load(open(RAW + '/bootstrap.json')); EL = {e['id']: e for e in B['elements']}
START = {('Saka', 'ARS'): .85, ('João Pedro', 'CHE'): .85, ('Saliba', 'ARS'): .85, ('Virgil', 'LIV'): .85}
ids = [i for i in P if str(i) in S and i in EL]; W = 18
V = []
for i in ids:
    v = np.array(S[str(i)][1:1 + W], float); k = START.get((P[i]['n'], P[i]['t']))
    if k:
        v = v * k / P[i]['start']
        if P[i]['n'] in ('Saka', 'Virgil'): v[0] *= .6
    V.append(v)
V = np.array(V); TOT = V.sum(1); POS = np.array([P[i]['p'] for i in ids]); PTS = np.array([EL[i]['total_points'] for i in ids], float)
PPG = np.array([float(EL[i]['points_per_game']) for i in ids]); K = np.argsort(-TOT)
keep = np.concatenate([np.array([j for j in K if POS[j] == p][:n]) for p, n in {1: 24, 2: 70, 3: 75, 4: 38}.items()])
V, TOT, POS, PTS, PPG = V[keep], TOT[keep], POS[keep], PTS[keep], PPG[keep]; ID = [ids[j] for j in keep]; NP = len(ID)
NEED = {1: 2, 2: 5, 3: 5, 4: 3}; FORM = [(d, m, 10 - d - m) for d in (3, 4, 5) for m in (2, 3, 4, 5) if 1 <= 10 - d - m <= 3]
MIX = .5 * TOT + .5 * (.5 * PTS / 17 * 18 + .5 * PPG * 15)
# ASSUMED, not read: how early rivals take each position (the league's August picks are no longer published). STYLE tests other habits.
STY = os.environ.get('STYLE', 'usual')
BIAS = {'usual': {1: -32., 2: -10., 3: 0., 4: 8.}, 'attack': {1: -40., 2: -25., 3: 4., 4: 18.}, 'level': {1: -20., 2: 0., 3: 0., 4: 0.}, 'sharp': {1: -58., 2: -55., 3: -56., 4: -36.}}[STY]
if STY == 'sharp': MIX = TOT.copy()   # rivals who hold this very forecast
def score(sq, rng):
    out = 0
    for w in range(W):
        a = rng.random(15) > .10; f = {p: sorted([V[j, w] for j, ok in zip(sq, a) if ok and POS[j] == p], reverse=True) for p in (1, 2, 3, 4)}
        # a hole is filled from the free-agent pool at the level of the best undrafted
        f = {p: f[p] + [FA[p]] * 2 for p in f}; b = 0
        for d, m, x in FORM: b = max(b, sum(f[2][:d]) + sum(f[3][:m]) + sum(f[4][:x]))
        out += b + f[1][0]
    return out / W
FA = {p: float(np.sort(TOT[POS == p])[::-1][{1: 17, 2: 44, 3: 44, 4: 26}[p]] / W) * .9 for p in (1, 2, 3, 4)}
def draft(slot, fl, seed):
    rng = np.random.default_rng(seed); taken = np.zeros(NP, bool); T = [[] for _ in range(8)]
    val = [MIX + np.array([BIAS[p] for p in POS]) + rng.normal(0, 9, NP) for _ in range(8)]; mine = TOT - np.array([fl[p - 1] for p in POS])
    for r in range(15):
        for t in (range(8) if r % 2 == 0 else range(7, -1, -1)):
            c = {p: sum(POS[j] == p for j in T[t]) for p in NEED}; ok = ~taken & np.array([c[p] < NEED[p] for p in POS])
            if t == slot: s = mine.copy(); s[POS == 1] -= 40 * c[1]
            else: s = val[t].copy(); s[POS == 1] -= 25 * c[1]
            s[~ok] = -1e9; j = int(np.argmax(s)); taken[j] = True; T[t].append(j)
    r2 = np.random.default_rng(seed + 10 ** 6); sc = [score(T[t], r2) for t in range(8)]
    return sc[slot], np.mean([x > sc[slot] for n, x in enumerate(sc) if n != slot]), T[slot], np.mean([x for n, x in enumerate(sc) if n != slot])
def ev(a):
    slot, fl, N = a; r = [draft(slot, fl, s) for s in range(N)]; return np.mean([x[0] for x in r]), np.mean([x[1] == 0 for x in r])
if __name__ == '__main__':
    N = int(os.environ.get('N', '40')); SL = int(os.environ.get('SLOT', '5')) - 1; pool = mp.Pool(4)
    base = [float(np.sort(TOT[POS == p])[::-1][n]) for p, n in ((1, 8), (2, 32), (3, 32), (4, 18))]
    if os.environ.get('FL'):
        fl = tuple(float(x) for x in os.environ['FL'].split(',')); G = [fl]
    else: G = [tuple(np.array(base) + (g, d, 0, f)) for g in (0, 8, 16) for d in (-12, -6, 0, 6, 12) for f in (-18, -10, 0, 8)]
    r = pool.map(ev, [(SL, g, N) for g in G], chunksize=1); o = sorted(zip(r, G), key=lambda x: -x[0][0])
    top = [g for _, g in o[:6]]; r2 = pool.map(ev, [(SL, g, 6 * N) for g in top]); k = max(range(len(top)), key=lambda n: r2[n][0]); fl = top[k]
    print('slot', SL + 1, 'floors GK/DEF/MID/FWD', [round(x) for x in fl], 'vs plain', [round(x) for x in base], 'own best-eleven a week %.1f, strongest squad in %.0f%%' % (r2[k][0], 100 * r2[k][1]), 'worst grid %.1f' % o[-1][0][0])
    D = [draft(SL, fl, 900 + s) for s in range(150)]; print('rivals average %.1f' % np.mean([d[3] for d in D]))
    from collections import Counter
    for n in range(15):
        c = Counter(POS[d[2][n]] for d in D); w = Counter(d[2][n] for d in D).most_common(5)
        print('  round %d: %s | %s' % (n + 1, ' '.join('%s %.0f%%' % ('GDMF'[p - 1], v / 1.5) for p, v in c.most_common()), ', '.join('%s %.0f%%' % (P[ID[j]]['n'], v / 1.5) for j, v in w)))
    if os.environ.get('OUT'):
        m = TOT - np.array([fl[p - 1] for p in POS]); L = np.argsort(-m)[:140]
        json.dump({'slot': SL + 1, 'floors': fl, 'board': [{'rank': n + 1, 'id': ID[j], 'did': P[ID[j]].get('did'), 'n': P[ID[j]]['n'], 't': P[ID[j]]['t'], 'p': 'GDMF'[POS[j] - 1], 'ep': round(float(TOT[j]), 1), 'edge': round(float(m[j]), 1)} for n, j in enumerate(L)]}, open(os.environ['OUT'], 'w'))
