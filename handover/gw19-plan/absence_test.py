#!/usr/bin/env python3
"""absence_test.py - what each candidate fifteen is worth over GW19-23 with no transfer, once players go missing.
Same random draws for every fifteen. Two kinds of absence:
  long  - each week a fit player drops out with chance HAZ, for a mean of 3 weeks, known before the deadline;
  late  - named in the eleven but does not play (1 - his start rate, less cameos), covered by the vice and the bench order.
Then a stress table: exactly k random absentees every week. Forecasts are the app's; expected points, not promises."""
import json, sys, os, itertools
import numpy as np
R = os.path.dirname(os.path.abspath(__file__)); W = [19, 20, 21, 22, 23]
P = {p['id']: p for p in json.load(open(R + '/eng/solver_in.json'))['players']}
S = json.load(open(R + '/eng/season_in.json'))['ep']; ids = sorted(P); ix = {i: n for n, i in enumerate(ids)}
EP = np.array([[P[i]['ep'][1], P[i]['ep'][2]] + (S[str(i)][1:4] if str(i) in S else [P[i]['ep'][2]] * 3) for i in ids])
PLAY = np.array([min(.985, P[i]['start'] + .5 * (1 - P[i]['start'])) for i in ids])   # any minutes
def xi(sq, w, out):
    av = [i for i in sq if i not in out]; k = lambda i: -EP[ix[i], w]
    f = {p: sorted([i for i in av if P[i]['p'] == p], key=k) for p in (1, 2, 3, 4)}; b = (-1, [])
    for d in (3, 4, 5):
        for m in (2, 3, 4, 5):
            a = 10 - d - m
            if 1 <= a <= 3 and len(f[2]) >= d and len(f[3]) >= m and len(f[4]) >= a:
                x = f[2][:d] + f[3][:m] + f[4][:a]; v = sum(EP[ix[i], w] for i in x)
                if v > b[0]: b = (v, x)
    x = b[1]
    if not x:   # too few fit players for a legal eleven: field the best available
        x = sorted(f[2] + f[3] + f[4], key=k)[:10]
    return f[1], x, sorted([i for i in f[2] + f[3] + f[4] if i not in x], key=k)
def score(sq, w, out, plays):
    g, x, bench = xi(sq, w, out); c = lambda i: EP[ix[i], w] / PLAY[ix[i]]; pts = 0
    for i in g:
        if plays[ix[i]]: pts += c(i); break
    order = sorted(x, key=lambda i: -EP[ix[i], w]); on = [i for i in x if plays[ix[i]]]
    for i in order[:2]:
        if plays[ix[i]]: pts += c(i); break
    cnt = lambda p: sum(1 for i in on if P[i]['p'] == p); miss = [i for i in x if not plays[ix[i]]]
    for b in bench:
        if len(on) >= 10: break
        if not plays[ix[b]]: continue
        need = [(3 - cnt(2), 2), (2 - cnt(3), 3), (1 - cnt(4), 4)]; left = 10 - len(on) - 1
        if sum(max(0, n - (P[b]['p'] == p)) for n, p in need) <= left: on.append(b)
    return pts + sum(c(i) for i in on)
if __name__ == '__main__':
    files = sys.argv[1:]; sq = {f: [p['id'] for p in json.load(open(f))['squad0']] for f in files}
    haz = float(os.environ.get('HAZ', '.05')); N = int(os.environ.get('N', '3000')); rng = np.random.default_rng(19)
    tot = {f: np.zeros((N, 5)) for f in files}
    for n in range(N):
        left = np.zeros(len(ids), int)
        for w in range(5):
            left = np.maximum(left - 1, 0); new = (left == 0) & (rng.random(len(ids)) < (haz if w else haz / 2))
            left[new] = rng.geometric(1 / 3, new.sum()); o = {ids[j] for j in np.flatnonzero(left > 0)}
            pl = rng.random(len(ids)) < PLAY
            for f in files: tot[f][n, w] = score(sq[f], w, o, pl)
    st = {f: [] for f in files}
    for k in (0, 1, 2, 3):
        for f in files:
            r = np.random.default_rng(7); v = []
            for n in range(400 if k else 1):
                for w in range(5):
                    o = set(r.choice(sq[f], k, replace=False).tolist()) if k else set(); g, x, _ = xi(sq[f], w, o)
                    e = [EP[ix[i], w] for i in g[:1] + x]; v.append(sum(e) + max(e))
            st[f].append(np.mean(v) * 5)
    base = tot[files[0]].sum(1)
    print('%-34s %7s %6s | %s | 0 out %s 1 out, 2 out, 3 out a week' % ('fifteen', 'Jan sim', 'vs 1st', '  '.join('GW%d ' % w for w in W), ''))
    for f in sorted(files, key=lambda f: -tot[f].mean(0).sum()):
        t = tot[f]; d = t.sum(1) - base
        print('%-34s %7.1f %+6.1f | %s | %s' % (os.path.basename(f)[:-5], t.sum(1).mean(), d.mean(), ' '.join('%5.1f' % x for x in t.mean(0)), ' '.join('%6.1f' % x for x in st[f])))
