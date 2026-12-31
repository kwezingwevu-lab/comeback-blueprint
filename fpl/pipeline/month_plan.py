"""Maximise January points using only the expiring Wildcard, then free transfers."""
import json
import sys
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_matrix


def solve(data, reserve=1, keep=(), limit=80):
    """reserve is the minimum free-transfer balance at the next month's first lock."""
    rows = data["rows"]
    n, duration = len(rows), len(data["weeks"])
    price = np.array([p["cost"] for p in rows])
    discount = np.array([p["discount"] for p in rows])
    ep = np.array([p["ep"] for p in rows]).T
    start = np.array([p["start"] for p in rows]).T
    recent = np.array([p["recent"] for p in rows])
    pos = np.array([p["p"] for p in rows])
    clubs = np.array([p["t"] for p in rows])
    ids = np.array([p["id"] for p in rows])
    assert np.isfinite(ep).all() and 1 <= reserve <= 5
    obj, integer, ub = [], [], []
    left, right, rr, cc, vv = [], [], [], [], []

    def variables(value, whole=False, bound=None):
        begin = len(obj)
        obj.extend(-value)
        integer.extend([int(whole)]*n)
        ub.extend(np.ones(n) if bound is None else bound)
        return begin + np.arange(n)

    def add(cols, coefs, lo=-np.inf, hi=np.inf):
        rr.extend([len(left)]*len(cols))
        cc.extend(cols)
        vv.extend(coefs)
        left.append(lo)
        right.append(hi)

    def count(cols, lo, hi):
        add(cols, [1]*len(cols), lo, hi)

    blank = np.zeros(n)
    squads, moves = [], []
    prior_discount = None
    for t in range(duration):
        squad = variables(blank, True, bound=(start[t] >= .5) & (recent >= 1))
        if keep:
            count(squad[np.isin(ids, keep)], len(keep), len(keep))
        for role, quota in enumerate([2, 5, 5, 3], 1):
            count(squad[pos == role], quota, quota)
        for club in np.unique(clubs):
            count(squad[clubs == club], 0, 3)
        # An original price discount survives only while never sold.
        discounts = variables(blank, bound=discount > 0)
        for i in np.flatnonzero(discount):
            add([discounts[i], squad[i]], [1, -1], hi=0)
            if t:
                add([discounts[i], prior_discount[i]], [1, -1], hi=0)
        prior_discount = discounts
        add(np.r_[squad, discounts], np.r_[price, -discount], hi=data["budget"])
        # Integral squads imply integral optimal lineups via the role quotas
        # and captain flow. All fifteen must pass the start filter.
        xi = variables(ep[t], bound=start[t] >= .5)
        captain = variables(ep[t])
        count(captain, 1, 1)
        count(xi, 11, 11)
        for role, minimum in enumerate([1, 3, 2, 1], 1):
            count(xi[pos == role], minimum, [0, 1, 5, 5, 3][role])
        incoming = variables(blank) if t else None
        for i in range(n):
            add([xi[i], squad[i]], [1, -1], hi=0)
            add([captain[i], xi[i]], [1, -1], hi=0)
            if t:
                add([squad[i], squads[-1][i], incoming[i]], [1, -1, -1], hi=0)
        squads.append(squad)
        if not t:
            # GW19 uses the expiring Wildcard. Unlimited changes leave
            # the same number of available free transfers in GW20.
            continue
        moves.append(incoming)
        # For each interval, at most the entering bank and one further
        # free move per subsequent week. Enforce the five-transfer cap.
        for j in range(len(moves)):
            initial = data["free"] if j == 0 else 5
            carry = reserve-1 if t == duration-1 else 0
            count(np.concatenate(moves[j:]), 0, initial+len(moves)-1-j-carry)

    a = coo_matrix((vv, (rr, cc)), shape=(len(left), len(obj))).tocsc()
    result = milp(obj, integrality=integer, bounds=Bounds(0, ub),
                  constraints=LinearConstraint(a, left, right),
                  options={"time_limit": limit, "mip_rel_gap": 1e-7})
    if result.x is None:
        raise RuntimeError(result.message)
    return dict(score=-result.fun, bound=-result.mip_dual_bound, reserve=reserve,
                weeks=[dict(chip="none" if i else "wildcard", ids=ids[result.x[x] > .5].tolist()) for i,x in enumerate(squads)])


if __name__ == "__main__":
    data = json.load(sys.stdin)
    plans = {}
    for key, minimum in [("attack", 1), ("bank", 5), ("retain", 1)]:
        if key == "retain" and not data.get("keep"):
            continue
        plans[key] = solve(data, minimum, data["keep"] if key == "retain" else ())
        print(key, plans[key]["score"], plans[key]["bound"], file=sys.stderr, flush=True)
    print(json.dumps({"asOf": data["asOf"], "deadline": data["deadline"], "plans": plans}))
