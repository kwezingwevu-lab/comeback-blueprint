"""polish.py - every planned week fields the best eleven of its own fifteen, exactly (E-261, 22 Dec 2026).

  python3 pipeline/polish.py [--in data/solver_in.json] [--out data/solver_out.json] [--timing data/solver_timing.json]

The optimiser stops once its plan is proven within 0.1% of the best possible (solve.PROOF_GAP). Inside that tolerance a week can
carry an eleven a few hundredths of a point below the best one its own fifteen could field. The squad, the transfers and the
chips are the solve's; choosing eleven from fifteen is a small exact problem, so it is solved here exactly, by formation. A week
is changed only when its points rise by more than 1e-6. The week's points, the plan's total and its objective move by exactly
that much, and the proof is restated against the same dual bound (objective x (1 + gap)), so a gap is never claimed tighter than
the solve proved. solve.classic is the reference's, byte for byte, and is not touched. A bench boost week scores all fifteen and
a week the manager fixed is his: neither is changed. Run after the scenarios, before the late
wildcard (which is built on the never plan), and again after it, before the free hit."""
import json, os, sys, solve

P = solve.P
SHAPES = [(d, m, f) for d in range(3, 6) for m in range(2, 6) for f in range(1, 4) if d + m + f == 10]

def best_eleven(sq, t):
    e = lambda i: P[i]["ep"][t]
    by = {k: sorted([i for i in sq if P[i]["p"] == k], key=lambda i: (-e(i), i)) for k in (1, 2, 3, 4)}
    top = None
    for d, m, f in SHAPES:
        if not by[1] or len(by[2]) < d or len(by[3]) < m or len(by[4]) < f: continue
        xi = by[1][:1] + by[2][:d] + by[3][:m] + by[4][:f]; v = sum(e(i) for i in xi)
        if top is None or v > top[0] + 1e-12: top = (v, xi)
    return top[1] if top else None

def polish(pl, prm=None):
    """Returns the number of weeks changed; pl is changed in place."""
    if not (pl and pl.get("ok") and pl.get("weeks")): return 0
    prm = pl.get("params") or prm or {}; decay = prm.get("decay"); bw = prm.get("benchW"); fx = pl.get("fixedWeek") or None
    # a stitched plan's objective is the later solve's, whose own first week is the first one after the fixed weeks
    k0 = ((fx.get("lastGw") or fx["gw"]) - pl["weeks"][0]["gw"] + 1) if fx else 0
    n = 0; dtot = 0.0; dobj = 0.0
    for w in pl["weeks"]:
        if w["gw"] not in solve.GWS or w.get("chip") == "bboost": continue
        if fx and fx["gw"] <= w["gw"] <= (fx.get("lastGw") or fx["gw"]): continue
        t = solve.GWS.index(w["gw"]); e = lambda i: P[i]["ep"][t]; mul = 2 if w.get("chip") == "3xc" else 1
        val = lambda xi, cap: sum(e(i) for i in xi) + e(cap) * mul
        xi = best_eleven(w["squad"], t)
        if xi is None: continue
        rank = sorted(xi, key=lambda i: (-e(i), i)); gain = val(xi, rank[0]) - val(w["xi"], w["cap"])
        if gain <= 1e-6: continue
        if isinstance(decay, (int, float)) and isinstance(bw, (int, float)):
            wt = lambda i: 0.03 if P[i]["p"] == 1 else bw   # classic()'s bench weights
            ob = lambda x, c: sum(e(i) * (1 - wt(i)) for i in x) + e(c) * mul
            dobj += decay ** (t - k0) * (ob(xi, rank[0]) - ob(w["xi"], w["cap"]))
        old = w["epNet"]; pts = val(xi, rank[0]); s = set(xi)
        w["xi"] = [i for i in w["squad"] if i in s]; w["cap"] = rank[0]; w["vice"] = rank[1]
        w["bench"] = sorted([i for i in w["squad"] if i not in s and P[i]["p"] != 1], key=lambda i: -e(i))
        gk = [i for i in w["squad"] if i not in s and P[i]["p"] == 1]; w["gk2"] = gk[0] if gk else None
        w["ep"] = round(pts, 2); w["epNet"] = round(pts - 4 * w["hits"], 2); dtot += w["epNet"] - old; n += 1
    if n:
        pl["total"] = round(pl["total"] + dtot, 2)
        if isinstance(pl.get("obj"), (int, float)) and isinstance(pl.get("gap"), (int, float)) and pl["obj"] > 0:
            bound = pl["obj"] * (1 + pl["gap"]); pl["obj"] = round(pl["obj"] + dobj, 2); pl["gap"] = max(0.0, bound / pl["obj"] - 1)
        r = pl.get("reshuffle")
        if r:
            wk = [w for w in pl["weeks"] if w["gw"] == r["gw"]]
            if wk:
                was = "%+.2f points that week" % r["gain"]; r["newEp"] = wk[0]["ep"]; r["gain"] = round(wk[0]["ep"] - r["heldEp"], 2)
                if isinstance(pl.get("note"), str): pl["note"] = pl["note"].replace(was, "%+.2f points that week" % r["gain"])
    return n

def main():
    said = []
    for path, keys in ((solve.ARGS.out, ("plan", "noWildcard")), (solve.ARGS.timing, ("now", "later", "never", "latest"))):
        if not os.path.exists(path): said.append(os.path.basename(path) + " absent"); continue
        o = json.load(open(path))
        if o.get("hash") != solve.IN.get("hash"): sys.exit("%s was solved on other data (hash %s vs %s)" % (path, o.get("hash"), solve.IN.get("hash")))
        c = {k: polish(o.get(k)) for k in keys if isinstance(o.get(k), dict)}
        if any(c.values()): solve.dump(o, path)
        said.append(os.path.basename(path) + " " + ", ".join("%s %d" % kv for kv in c.items()))
    print("polish: weeks given a better eleven of their own fifteen: " + " · ".join(said), flush=True)

if __name__ == "__main__": main()
