"""Prioritise each deadline in order using only the expiring Wildcard, then free transfers."""
import json
import sys
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_matrix


def solve(data, keep=(), limit=100, hold=False, floors=(), focus=None):
    """All January routes must carry the full five transfers into February."""
    reserve = 5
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
    if not (np.isfinite(ep).all() and 1 <= data["free"] <= 5 and duration == 5):
        raise ValueError("Expected five rounds with a verified free transfer balance")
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
    # The Wildcard preserves the entry balance. Each of the four
    # subsequent deadlines earns one transfer, capped at five.
    if data["free"] + duration - 1 < reserve:
        raise ValueError("Five free transfers cannot be reached by February")
    previous = data["previous"]
    held = np.array([row["held"] for row in rows])
    if sorted(p["p"] for p in previous) != [1]*2+[2]*5+[3]*5+[4]*3:
        raise ValueError("The starting squad is required for the five-point limit")
    prior_discount = None
    for t in range(duration):
        squad = variables(blank, True, bound=(start[t] >= .5) & (recent >= 1))
        if keep:
            count(squad[np.isin(ids, keep)], len(keep), len(keep))
        for role, quota in enumerate([2, 5, 5, 3], 1):
            count(squad[pos == role], quota, quota)
        for club in np.unique(clubs):
            count(squad[clubs == club], 0, 3)
        incoming = variables(blank) if t else None
        # Match sales and purchases in descending points order within role.
        # For every possible sale threshold, enough incoming players must
        # reach that threshold minus five. Unchanged players cancel out.
        tail = ep[t:].sum(axis=0)
        for role in range(1, 5):
            same = pos == role
            if t == 0:
                old = [sum(p["ep"]) for p in previous if p["p"] == role]
                for z in set(old):
                    valid = same & (tail + np.where(held, 0., 5.) >= z-1e-8)
                    count(squad[valid], sum(v >= z-1e-8 for v in old), len(old))
            elif data["free"] > 2:
                # Multiple simultaneous sales are possible at a larger bank.
                for z in np.unique(tail[same]):
                    upper = same & (tail >= z)
                    mid = same & (tail < z) & (tail >= z-5.-1e-8)
                    add(np.r_[squad[upper], incoming[mid], squads[-1][upper]],
                        np.r_[np.ones(sum(upper)+sum(mid)), -np.ones(sum(upper))], lo=0)
        if t and data["free"] <= 2:
            # At most one post-Wildcard swap across the four deadlines.
            add(np.r_[squad, squads[-1]], np.r_[tail, -tail], lo=-5.)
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
        objective = ep[t] if focus is None or t == focus else blank
        xi = variables(objective, bound=start[t] >= .5)
        captain = variables(objective)
        if t < len(floors):
            add(np.r_[xi, captain], np.r_[ep[t], ep[t]], lo=floors[t]-1e-6)
        count(captain, 1, 1)
        count(xi, 11, 11)
        for role, minimum in enumerate([1, 3, 2, 1], 1):
            count(xi[pos == role], minimum, [0, 1, 5, 5, 3][role])
        for i in range(n):
            add([xi[i], squad[i]], [1, -1], hi=0)
            add([captain[i], xi[i]], [1, -1], hi=0)
            if t:
                if data["free"] > 2:
                    add([incoming[i], squad[i]], [1, -1], hi=0)
                    add([incoming[i], squads[-1][i]], [1, 1], hi=1)
                add([squad[i], squads[-1][i], incoming[i]], [1, -1, -1], hi=0)
        squads.append(squad)
        if not t:
            # GW19 uses the expiring Wildcard. Unlimited changes leave
            # the same number of available free transfers in GW20.
            continue
        if hold:
            count(incoming, 0, 0)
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
    if not result.success or result.x is None or abs(result.fun-result.mip_dual_bound) > .001:
        raise RuntimeError(result.message)
    return dict(score=-result.fun, bound=-result.mip_dual_bound, reserve=reserve,
                weeks=[dict(chip="none" if i else "wildcard", ids=ids[result.x[x] > .5].tolist()) for i,x in enumerate(squads)])


if __name__ == "__main__":
    data = json.load(sys.stdin)
    # Lock the earliest attainable projection before solving the next
    # deadline. The last pass maximises the sum subject to all four locks.
    # This leaves future ties open without letting later weeks buy a loss.
    plans, floors = {}, []
    for t in range(len(data["weeks"])-1):
        step = solve(data, focus=t, floors=floors)
        floors.append(step["score"])
        print("GW", data["weeks"][t], step["score"], file=sys.stderr, flush=True)
    plans["priority"] = solve(data, floors=floors)
    plans["priority"]["floors"] = floors
    plans["opening"] = solve(data, floors=floors[:1])
    plans["attack"] = solve(data)
    plans["bank"] = solve(data, hold=True)
    if data.get("keep"):
        plans["retain"] = solve(data, keep=data["keep"])
        # One result for identical squads. A solver may return a different
        # floating point tail for the same optimum under a redundant constraint.
        if plans["retain"]["weeks"] == plans["attack"]["weeks"]:
            if abs(plans["attack"]["score"] - plans["retain"]["score"]) > 1e-7:
                raise RuntimeError("identical monthly squads disagree")
            plans["retain"]["score"] = plans["attack"]["score"]
    for key, plan in plans.items():
        print(key, plan["score"], plan["bound"], file=sys.stderr, flush=True)
    print(json.dumps({"asOf": data["asOf"], "deadline": data["deadline"], "plans": plans}, indent=1))
