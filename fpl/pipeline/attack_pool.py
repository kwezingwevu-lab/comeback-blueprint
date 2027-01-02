"""Generate single-week and month-long Wildcard options. No API or disk access."""
import json
import sys
import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import coo_matrix


def solve(data):
    rows = data["rows"]
    n, weeks = len(rows), len(data["weeks"])
    # Squad variables are binary. Each weekly XI and armband is a separate
    # set of binary variables linked to the same squad across the month.
    size = n * (1 + 2 * weeks)
    coeff, row, col, lower, upper = [], [], [], [], []

    def rule(pairs, lo, hi):
        for i, value in pairs:
            row.append(len(lower))
            col.append(i)
            coeff.append(value)
        lower.append(lo)
        upper.append(hi)

    def group(offset, match):
        return [(offset+i, 1) for i, p in enumerate(rows) if match(p)]

    rule([(i, p["cost"]) for i, p in enumerate(rows)], 0, data["budget"])
    rule(group(0, lambda p: p["id"] in data["keep"]), len(data["keep"]), len(data["keep"]))
    for role, count in enumerate([2, 5, 5, 3], 1):
        rule(group(0, lambda p: p["p"] == role), count, count)
    for club in sorted({p["t"] for p in rows}):
        rule(group(0, lambda p: p["t"] == club), 0, 3)
    points = np.zeros((weeks, size))
    for week in range(weeks):
        xi = (2*week+1)*n
        cap = xi+n
        rule(group(xi, lambda p: True), 11, 11)
        rule(group(cap, lambda p: True), 1, 1)
        rule(group(cap, lambda p: p["p"] < 3), 0, 0)
        for role, minimum in enumerate([1, 3, 2, 1], 1):
            rule(group(xi, lambda p: p["p"] == role), minimum, [0, 1, 5, 5, 3][role])
        for i, player in enumerate(rows):
            rule([(i, 1), (xi+i, -1)], 0, 1)
            rule([(xi+i, 1), (cap+i, -1)], 0, 1)
            points[week, xi+i] = points[week, cap+i] = player["ep"][week]

    def best(weights, floor=None):
        a = coo_matrix((coeff, (row, col)), shape=(len(lower), size)).tocsc()
        rules = [LinearConstraint(a, lower, upper)]
        if floor is not None:
            rules.append(LinearConstraint(points[0], floor, np.inf))
        sol = milp(-weights, integrality=1, bounds=Bounds(0, 1), constraints=rules,
                   options={"time_limit": 30, "mip_rel_gap": 0})
        if not sol.success or sol.mip_gap > 1e-6:
            raise ValueError(sol.message)
        return [p["id"] for i, p in enumerate(rows) if sol.x[i] > .5], -sol.fun

    # Lexicographic objective. Break effectively tied weekly peaks by
    # January points, without sacrificing even a hundredth of a point now.
    _, peak = best(points[0])
    full = points.sum(axis=0)
    return {"peak": best(full, peak-1e-5)[0], "month": best(full)[0]}


if __name__ == "__main__":
    print(json.dumps(solve(json.load(sys.stdin))))
