#!/usr/bin/env python3
"""wc19.py - Classic Wildcard 1 squad for GW19, held or traded through January, with February transfers.

Inputs (read only): eng/solver_in.json (the app's EP for GW18-20, pulled 07:10Z 29 Dec), eng/season_in.json (the app's EP
for GW20-38), raw/bootstrap.json (live prices and flags). Conventions follow the app's pipeline/solve.py: only squad
membership is integer; bench weight 0.10 (keeper 0.03); decay 0.95 a week; 0.6 points of friction per transfer; no hits.

Environment: TONIGHT=1 (the two GW18 transfers are made: Kinsky, Rogers out; Trafford, Gibbs-White in) | FT19 (free
transfers held at the GW19 deadline; a wildcard week keeps the count) | HOLD=1 (arrive at GW24 with 5 free transfers) |
END (last gameweek) | S_LOCK, S_BAN (ids) | OUT (json path) | TL, GAP, DECAY, TAU.
"""
import json, os, sys, time
import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds
from scipy.sparse import coo_matrix

ROOT = os.environ.get('ROOT', os.path.dirname(os.path.abspath(__file__)))
si = json.load(open(ROOT + '/eng/solver_in.json')); se = json.load(open(ROOT + '/eng/season_in.json'))
B = json.load(open(ROOT + '/raw/bootstrap.json'))
el = {e['id']: e for e in B['elements']}
FT19 = int(os.environ.get('FT19', '1')); HOLD = int(os.environ.get('HOLD', '1')); TONIGHT = int(os.environ.get('TONIGHT', '1'))
END = int(os.environ.get('END', '27')); DECAY = float(os.environ.get('DECAY', '0.95')); TL = int(os.environ.get('TL', '240'))
GAP = float(os.environ.get('GAP', '0.002')); TAU = float(os.environ.get('TAU', '0.6')); BW = float(os.environ.get('BW', '0.10')); GBW = 0.03
MINST = float(os.environ.get('MINST', '0'))  # every outfield player must start at least this often
NOXJAN = int(os.environ.get('NOXJAN', '0'))
LOCK = [int(x) for x in os.environ.get('S_LOCK', '').split(',') if x]; BAN = [int(x) for x in os.environ.get('S_BAN', '').split(',') if x]
OUT = os.environ.get('OUT', '')
START = int(os.environ.get('START', '19')); W = list(range(START, END + 1)); T = len(W)
P = {p['id']: p for p in si['players'] if p['id'] in el}
assert se['gws'][0] == 20 and si['gws'] == [18, 19, 20]

def epv(i):
    p = P[i]; s = se['ep'].get(str(i)); v = []
    for g in W:
        if g == 18: v.append(p['ep'][0])
        elif g == 19: v.append(p['ep'][1])
        elif g == 20: v.append(p['ep'][2])
        else: v.append(s[g - 20] if s else p['ep'][2])
    return v
EP = {i: epv(i) for i in P}
price = {i: el[i]['now_cost'] / 10 for i in P}
C = si['classic']; own = list(C['squad']); sell = {int(k): v for k, v in C['sell'].items()}; bank = C['bank']
if TONIGHT:
    for o in (496, 40): bank += sell.pop(o); own.remove(o)
    for b in (385, 480): bank -= price[b]; own.append(b); sell[b] = price[b]
bank = round(bank, 1); budget = round(bank + sum(sell[i] for i in own), 1)
cost = {i: (sell[i] if i in own else price[i]) for i in price}

hor = lambda i: sum(EP[i]); jan = lambda i: sum(v for g, v in zip(W, EP[i]) if g <= 23)
cand = set(own)
for pos, k in {1: 14, 2: 45, 3: 50, 4: 25}.items():
    ps = sorted([i for i in P if P[i]['p'] == pos], key=lambda i: -hor(i)); cand.update(ps[:k])
    cand.update(sorted(ps, key=lambda i: -jan(i))[:k])
    cheap = [i for i in ps if price[i] <= {1: 4.5, 2: 4.5, 3: 5.0, 4: 5.5}[pos] and P[i]['start'] > 0.5]; cand.update(cheap[:6])
if MINST: cand = {i for i in cand if P[i]['p'] == 1 or P[i]['start'] >= MINST or W[0] > 27}
cand -= set(BAN); cand |= set(LOCK); ids = sorted(cand)

class Model:
    def __init__(self):
        self.lb, self.ub, self.intg, self.obj = [], [], [], []
        self.r, self.c, self.v, self.lo, self.hi = [], [], [], [], []
        self.nrow = 0
    def var(self, lb=0.0, ub=1.0, integer=True, cost=0.0):
        self.lb.append(lb); self.ub.append(ub); self.intg.append(1 if integer else 0); self.obj.append(cost)
        return len(self.lb) - 1
    def add(self, terms, lo=-np.inf, hi=np.inf):
        for j, a in terms:
            if a != 0: self.r.append(self.nrow); self.c.append(j); self.v.append(a)
        self.lo.append(lo); self.hi.append(hi); self.nrow += 1
    def solve(self, time_limit=240, gap=0.004):
        A = coo_matrix((self.v, (self.r, self.c)), shape=(self.nrow, len(self.lb))).tocsr()
        t0 = time.time()
        res = milp(c=-np.array(self.obj), constraints=LinearConstraint(A, np.array(self.lo), np.array(self.hi)),
                   integrality=np.array(self.intg), bounds=Bounds(np.array(self.lb), np.array(self.ub)),
                   options={"time_limit": time_limit, "mip_rel_gap": gap, "disp": False})
        return res, time.time() - t0

POSN = {1: 2, 2: 5, 3: 5, 4: 3}; PLAY = {1: (1, 1), 2: (3, 5), 3: (2, 5), 4: (1, 3)}
m = Model(); X, L, CP, BI, SO, ft, used, bk = {}, {}, {}, {}, {}, {}, {}, {}
for t in range(T):
    d = DECAY ** t
    for i in ids:
        e = EP[i][t]; bw = GBW if P[i]['p'] == 1 else BW
        X[i, t] = m.var(cost=d * e * bw); L[i, t] = m.var(integer=False, cost=d * e * (1 - bw)); CP[i, t] = m.var(integer=False, cost=d * e)
        if t > 0: BI[i, t] = m.var(integer=False); SO[i, t] = m.var(integer=False)
    bk[t] = m.var(0, 200, integer=False)
    if t > 0: ft[t] = m.var(0, 5, integer=False); used[t] = m.var(0, 5, integer=False, cost=-d * TAU)
clubs = sorted(set(P[i]['t'] for i in ids))
for t in range(T):
    m.add([(X[i, t], 1) for i in ids], 15, 15)
    for pos, n in POSN.items(): m.add([(X[i, t], 1) for i in ids if P[i]['p'] == pos], n, n)
    for cl in clubs: m.add([(X[i, t], 1) for i in ids if P[i]['t'] == cl], -np.inf, 3)
    m.add([(L[i, t], 1) for i in ids], 11, 11)
    for pos, (lo, hi) in PLAY.items(): m.add([(L[i, t], 1) for i in ids if P[i]['p'] == pos], lo, hi)
    m.add([(CP[i, t], 1) for i in ids], 1, 1)
    for i in ids:
        m.add([(L[i, t], 1), (X[i, t], -1)], -np.inf, 0); m.add([(CP[i, t], 1), (L[i, t], -1)], -np.inf, 0)
m.add([(X[i, 0], cost[i]) for i in ids] + [(bk[0], 1)], budget, budget)
for t in range(1, T):
    for i in ids: m.add([(X[i, t], 1), (X[i, t - 1], -1), (BI[i, t], -1), (SO[i, t], 1)], 0, 0)
    m.add([(BI[i, t], 1) for i in ids] + [(used[t], -1)], 0, 0)
    m.add([(bk[t], 1), (bk[t - 1], -1)] + [(SO[i, t], -cost[i]) for i in ids] + [(BI[i, t], price[i]) for i in ids], 0, 0)
    m.add([(used[t], 1), (ft[t], -1)], -np.inf, 0)
    if t == 1: m.add([(ft[1], 1)], FT19, FT19)
    else: m.add([(ft[t], 1), (ft[t - 1], -1), (used[t - 1], 1)], -np.inf, 1)
    if NOXJAN and W[t] <= 23: m.add([(used[t], 1)], 0, 0)
if HOLD and 24 in W and W.index(24) > 0: m.add([(ft[W.index(24)], 1)], 5, 5)
for i in LOCK: m.add([(X[i, 0], 1)], 1, 1)

res, secs = m.solve(TL, GAP)
if res.x is None: sys.exit('no solution: %s' % res.message)
x = res.x; nm = lambda i: P[i]['n']
out = {'params': dict(FT19=FT19, HOLD=HOLD, TONIGHT=TONIGHT, END=END, DECAY=DECAY, TAU=TAU, LOCK=LOCK, BAN=BAN, NOXJAN=NOXJAN, BW=BW, MINST=MINST),
       'budget': budget, 'obj': round(-res.fun, 3), 'gap': getattr(res, 'mip_gap', None), 'secs': round(secs, 1), 'status': res.message, 'weeks': []}
print('scenario', out['params']); print('budget %.1f  objective %.2f  gap %s  %.0fs  candidates %d' % (budget, -res.fun, out['gap'], secs, len(ids)))
prev = None; tot = 0
for t in range(T):
    sq = [i for i in ids if x[X[i, t]] > 0.5]; xi = [i for i in sq if x[L[i, t]] > 0.5]; cap = max(xi, key=lambda i: x[CP[i, t]])
    pts = sum(EP[i][t] for i in xi) + EP[cap][t]; tot += pts
    ins = [i for i in sq if prev is not None and i not in prev]; outs = [i for i in (prev or []) if i not in sq]
    bench = sorted([i for i in sq if i not in xi and P[i]['p'] != 1], key=lambda i: -EP[i][t]) + [i for i in sq if i not in xi and P[i]['p'] == 1]
    out['weeks'].append({'gw': W[t], 'squad': sq, 'xi': xi, 'cap': cap, 'bench': bench, 'ep': round(pts, 2), 'in': ins, 'out': outs,
                         'bank': round(float(x[bk[t]]), 1), 'ft': (round(float(x[ft[t]]), 0) if t > 0 else FT19)})
    form = '-'.join(str(sum(1 for i in xi if P[i]['p'] == p)) for p in (2, 3, 4))
    print('GW%d EP %.2f %s C %s | bank %.1f ft %s | in %s out %s' % (W[t], pts, form, nm(cap), x[bk[t]], out['weeks'][-1]['ft'], [nm(i) for i in ins], [nm(i) for i in outs]))
    print('   XI:', ', '.join('%s %.1f' % (nm(i), EP[i][t]) for i in sorted(xi, key=lambda i: (P[i]['p'], -EP[i][t]))), '| bench:', ', '.join('%s %.1f' % (nm(i), EP[i][t]) for i in bench))
    prev = sq
out['total'] = round(tot, 2); out['jan'] = round(sum(w['ep'] for w in out['weeks'] if w['gw'] <= 23), 2); out['feb'] = round(sum(w['ep'] for w in out['weeks'] if w['gw'] >= 24), 2)
print('TOTAL %.2f  January GW19-23 %.2f  February GW24-%d %.2f' % (tot, out['jan'], END, out['feb']))
sq0 = out['weeks'][0]['squad']
print('WILDCARD FIFTEEN (cost = what it takes from the %.1f budget; kept players at their selling price):' % budget)
for i in sorted(sq0, key=lambda i: (P[i]['p'], -hor(i))):
    e = el[i]
    print('  %s %-16s %s cost %.1f now %.1f %s own%% %s yc %s st %s cop %s | %s | Jan %.1f Feb %.1f' % ('GDMF'[P[i]['p'] - 1], nm(i), P[i]['t'], cost[i], price[i], 'KEEP' if i in own else 'BUY ', e['selected_by_percent'], e['yellow_cards'], e['status'], e['chance_of_playing_next_round'], ' '.join('%.1f' % v for v in EP[i]), jan(i), hor(i) - jan(i)))
print('spent %.1f, left in the bank %.1f' % (sum(cost[i] for i in sq0), out['weeks'][0]['bank']))
out['squad0'] = [{'id': i, 'n': nm(i), 't': P[i]['t'], 'p': P[i]['p'], 'cost': cost[i], 'now': price[i], 'keep': i in own, 'ep': EP[i]} for i in sq0]
if OUT: json.dump(out, open(OUT, 'w'))
