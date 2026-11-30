"""free_hit.py — the free hit played in its best week of the current FPL month, around the plan of record.

  python3 pipeline/free_hit.py [--in data/solver_in.json] [--timing data/solver_timing.json] [--data data/mc_data.json] [TL]

The manager's rule (30 Nov 2026, ERRORS.md E-209): "Wildcard needs to be take for gw19 in order to prime the squad for
maximising points scored. The other chips should be taken in December but in the gw that maximises points scored." The
optimiser cannot place a free hit (solve.classic models the wildcard, the bench boost and the triple captain, and its
reference region is byte-checked, so it is not touched), and set one of the chips expires at the GW19 deadline, so a free
hit the plan only "holds" is simply lost. This script builds, for every week of the month that holds the first planned
week, the plan that plays the free hit there, and writes them all to the timing file under the key "freehit".

How one week t is built.
  1. The plan of record before t is kept unchanged: timing.latest (pipeline/latest_wildcard.py: the proven never plan
     with the wildcard in GW19, the manager's choice, E-179).
  2. Week t is the free hit: the best fifteen for that week alone (solve.one_week_best, the routine that already prices
     the free hit as a lens) under the budget the held squad really has, its selling values plus the bank.
  3. The squad and the bank go back to what they were before t (that is the free hit), the free-transfer count is kept,
     nothing spent and nothing added (Part N1), and every week after t is solved again from there: a shifted input that
     starts at t+1 (the bench boost only if it is not yet played, the free hit gone, anybody sold before t priced out, the
     model's own no-rebuy rule), solved as the "never" case by pipeline/solve_scenario.py (900 s, gap 0.004, GW19 kept
     free) and given its GW19 wildcard by pipeline/latest_wildcard.py: the same two programs, unchanged, on other files.
  4. The weeks are joined (before t, the free hit, after t) and scored on the unscaled expected points.
The week chosen is the one whose plan scores most to the end of the window (GW19); the month's own points are reported
beside it, and a month-best week that differs is named. The free hit is always played: holding it is worth nothing.

What it is and is not. Each plan is a plan you could actually play, replayed against the rules by qa/plan_legality.cjs,
and its points are exact. It is built, not solved jointly: planning the weeks before t around the free hit might add a
little, so each total is a floor, the same caveat latest_wildcard.py states for the late wildcard.

It refuses, naming why, when the timing file was solved on other data, has no "latest" plan, the month has no week in
which the free hit may be played, or a re-solve after the free hit does not come back proven within the gap."""
import json, os, subprocess, sys, tempfile, hashlib
import solve

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
data_path = sys.argv[sys.argv.index("--data") + 1] if "--data" in sys.argv else os.path.join(REPO, "data", "mc_data.json")
TL = solve.ARGS.tl or 900
GAP = 0.004
GAP_MAX = 0.01            # the proof qa/plan_legality.cjs asks of every timing scenario (GAP_MAX there)

path = solve.ARGS.timing
if not os.path.exists(path):
    sys.exit("no timing file at %s — run chip_timing first" % path)
T = json.load(open(path))
if T.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file at %s was solved on other data (hash %s vs %s)" % (path, T.get("hash"), solve.IN.get("hash")))
LT = T.get("latest")
if not (LT and LT.get("ok") and LT.get("weeks")):
    sys.exit("the timing file has no 'latest' plan (the GW19 wildcard plan) to build on — run latest_wildcard.py first")
C = solve.IN["classic"]; P = solve.P; GWS = solve.GWS
if not C["chips"].get("freehit"):
    sys.exit("the free hit is already played; nothing to place")
W = [g for g in GWS if g <= solve.IN["cEnd"]]
weeks = [dict(w) for w in LT["weeks"]]
if [w["gw"] for w in weeks] != W:
    sys.exit("the latest plan covers %s and the window is %s" % ([w["gw"] for w in weeks], W))

# the month: the FPL month (gw.phases in the bake) that holds the first planned week, as plan.cjs step 4c finds it
phases = [x for x in (json.load(open(data_path)).get("gw") or {}).get("phases") or [] if isinstance(x, dict) and isinstance(x.get("start"), int) and isinstance(x.get("stop"), int)]
month = next((x for x in phases if x["start"] <= W[0] <= x["stop"]), None)
if not month:
    sys.exit("the data carries no FPL month for GW%d (gw.phases)" % W[0])
wc_gw = LT.get("wcGw")
# the manager's own weeks (pipeline/fixed_week.cjs, E-186, E-195) are his: a free hit is never built on one (the 30 Nov review)
fx = LT.get("fixedWeek") or T.get("fixedWeek") or None
fixed = set(range(fx["gw"], (fx.get("lastGw") or fx["gw"]) + 1)) if isinstance(fx, dict) and isinstance(fx.get("gw"), int) else set()
cands_gw = [g for g in W if month["start"] <= g <= month["stop"] and solve.SET1_FROM <= g < solve.SET1_LAST and g != wc_gw and g not in fixed]
if not cands_gw:
    sys.exit("no week of %s (GW%d-%d) in which the free hit may be played (GW%d to GW%d, the wildcard week and the manager's own weeks %s excluded)" % (month["name"], month["start"], month["stop"], solve.SET1_FROM, solve.SET1_LAST - 1, sorted(fixed) or "none"))

own0 = set(C["squad"])
sellv = lambda i: C["sell"].get(str(i), P[i]["pr"]) if i in own0 else P[i]["pr"]   # selling value for the input fifteen, purchase price otherwise

def row(t, sq, xi, cap, ep, chip, ins, outs, ft, bank):
    bench = sorted([i for i in sq if i not in xi and P[i]["p"] != 1], key=lambda i: -P[i]["ep"][t])
    gk2 = [i for i in sq if i not in xi and P[i]["p"] == 1]
    vice = sorted([i for i in xi if i != cap], key=lambda i: -P[i]["ep"][t])[0]
    return {"gw": GWS[t], "chip": chip, "xi": list(xi), "bench": bench, "gk2": gk2[0] if gk2 else None, "cap": cap, "vice": vice, "in": ins, "out": outs,
            "ftBefore": ft, "used": 0, "hits": 0, "bank": bank, "ep": round(ep, 2), "epNet": round(ep, 2), "squad": list(sq), "held": False}

def run(args, env):
    return subprocess.run(["python3"] + args, cwd=HERE, env=env, capture_output=True, text=True)

def build(g, tmp):
    ti = GWS.index(g); k = ti + 1; pi = W.index(g)
    prefix = weeks[:pi]
    sq0 = list(prefix[-1]["squad"]) if prefix else list(C["squad"]); bank0 = prefix[-1]["bank"] if prefix else C["bank"]
    ft = weeks[pi]["ftBefore"]
    budget = round(sum(sellv(i) for i in sq0) + bank0, 1)
    best = solve.one_week_best(ti, budget)
    if best is None:
        return {"gw": g, "ok": False, "why": "no feasible fifteen under a budget of %.1f" % budget}
    ins = [i for i in best["squad"] if i not in sq0]; outs = [i for i in sq0 if i not in best["squad"]]
    fh_bank = round(bank0 + sum(sellv(i) for i in outs) - sum(P[i]["pr"] for i in ins), 1)
    if fh_bank < -1e-9:
        return {"gw": g, "ok": False, "why": "the free-hit fifteen overspends (bank %.1f)" % fh_bank}
    fh_row = row(ti, best["squad"], best["xi"], best["cap"], best["ep"], "freehit", ins, outs, ft, fh_bank)
    sold = set()
    for w in prefix: sold.update(w["out"])
    played = set(w.get("chip") for w in prefix if w.get("chip"))   # every set-1 chip the weeks before t already play (the 30 Nov review: the triple captain too)
    if k < len(GWS) and GWS[k] <= solve.IN["cEnd"]:
        SH = json.loads(json.dumps(solve.IN))
        SH["next"] = GWS[k]; SH["gws"] = GWS[k:]
        for p in SH["players"]:
            p["ep"] = [-99.0] * len(p["ep"][k:]) if p["id"] in sold else p["ep"][k:]
        SH["classic"]["squad"] = sq0; SH["classic"]["sell"] = {str(i): sellv(i) for i in sq0}; SH["classic"]["bank"] = bank0; SH["classic"]["ft"] = ft
        SH["classic"]["chips"] = dict(C["chips"], bboost=bool(C["chips"]["bboost"]) and "bboost" not in played, **{"3xc": bool(C["chips"]["3xc"]) and "3xc" not in played}, freehit=False)
        SH["hash"] = "freehit-" + hashlib.sha1((solve.IN["hash"] + ":" + str(g)).encode()).hexdigest()[:12]
        fin, ftim = os.path.join(tmp, "in_%d.json" % g), os.path.join(tmp, "timing_%d.json" % g)
        json.dump(SH, open(fin, "w")); json.dump({"hash": SH["hash"]}, open(ftim, "w"))
        env = dict(os.environ, SOLVER_IN=fin, SOLVER_TIMING=ftim)
        o1 = run(["solve_scenario.py", "never", str(TL), "--gap", str(GAP)], env)
        o2 = run(["latest_wildcard.py"], env)
        ST = json.load(open(ftim)); nv = ST.get("never") or {}; lt = ST.get("latest") or {}
        if not (nv.get("ok") and lt.get("weeks")):
            return {"gw": g, "ok": False, "why": "the re-solve after the free hit failed: " + (o1.stdout + o1.stderr + o2.stdout + o2.stderr).strip()[-400:]}
        if not (isinstance(nv.get("gap"), (int, float)) and nv["gap"] < GAP_MAX):
            return {"gw": g, "ok": False, "why": "the re-solve after the free hit is not proven (gap %s, %s)" % (nv.get("gap"), nv.get("status"))}
        suffix = lt["weeks"]; proof = {"status": nv.get("status"), "gap": nv.get("gap"), "secs": nv.get("secs"), "obj": nv.get("obj"), "params": nv.get("params")}
    else:
        suffix = []; proof = {"status": "no week after the free hit", "gap": 0.0, "secs": 0.0, "obj": 0.0, "params": None}
    plan_weeks = [dict(w) for w in prefix] + [fh_row] + [dict(w) for w in suffix]
    if [w["gw"] for w in plan_weeks] != W:
        return {"gw": g, "ok": False, "why": "the joined plan covers %s, not %s" % ([w["gw"] for w in plan_weeks], W)}
    total = round(sum(w["epNet"] for w in plan_weeks), 2)
    mon = round(sum(w["epNet"] for w in plan_weeks if month["start"] <= w["gw"] <= month["stop"]), 2)
    bb = next((w["gw"] for w in plan_weeks if w.get("chip") == "bboost"), None)
    return {"gw": g, "ok": True, "total": total, "month": mon, "bbGw": bb, "fhEp": round(best["ep"], 2), "heldEp": weeks[pi]["epNet"], "budget": budget,
            "changes": len(ins), "proof": proof, "weeks": plan_weeks}

res = []
with tempfile.TemporaryDirectory(prefix="freehit-") as tmp:
    for g in cands_gw:
        r = build(g, tmp); res.append(r)
        print("free hit GW%d:" % g, ("total %.2f · %s %.2f · bench boost GW%s · re-solve %s gap %s" % (r["total"], month["name"], r["month"], r["bbGw"], r["proof"]["status"], r["proof"]["gap"])) if r["ok"] else "refused: " + r["why"], flush=True)
bad = [r for r in res if not r["ok"]]
if bad:
    sys.exit("free hit: %d week(s) could not be built, so the choice would not be proven over the whole month: %s" % (len(bad), "; ".join("GW%d %s" % (r["gw"], r["why"]) for r in bad)))
best = max(res, key=lambda r: (r["total"], r["month"], -r["gw"]))
mbest = max(res, key=lambda r: (r["month"], r["total"], -r["gw"]))
base_total = round(sum(w["epNet"] for w in weeks), 2); base_month = round(sum(w["epNet"] for w in weeks if month["start"] <= w["gw"] <= month["stop"]), 2)
bb_gw = best["bbGw"]; bb_in_month = bb_gw is None or (month["start"] <= bb_gw <= month["stop"])
note = ("free hit GW%d (the best week of %s: %.2f to GW%d, %+.2f on holding it, which is worth nothing once set one ends at GW%d)" %
        (best["gw"], month["name"], best["total"], W[-1], best["total"] - base_total, solve.SET1_LAST))
if mbest["gw"] != best["gw"]:
    note += "; %s alone scores most with the free hit in GW%d (%.2f against %.2f)" % (month["name"], mbest["gw"], mbest["month"], best["month"])
if bb_gw is not None:
    note += "; bench boost GW%d%s" % (bb_gw, "" if bb_in_month else " (outside %s: the re-solve found no better %s week)" % (month["name"], month["name"]))
out = {"ok": True, "constructed": True, "month": {"id": month["id"], "name": month["name"], "start": month["start"], "stop": month["stop"]},
       "base": {"total": base_total, "month": base_month, "weeks": [[w["gw"], w.get("chip"), list(w["squad"])] for w in weeks]},   # the GW19 wildcard plan it was built on, for plan.cjs's fold check
       "fixed": sorted(fixed),
       "best": {"ok": True, "constructed": True, "from": "latest", "fhGw": best["gw"], "wcGw": wc_gw, "total": best["total"], "month": best["month"],
                "bbGw": bb_gw, "proof": best["proof"], "weeks": best["weeks"]},
       "cands": [{k: r[k] for k in ("gw", "total", "month", "bbGw", "fhEp", "heldEp", "budget", "changes")} | {"status": r["proof"]["status"], "gap": r["proof"]["gap"], "secs": r["proof"]["secs"]} for r in res],
       "monthBest": mbest["gw"], "bbInMonth": bb_in_month, "note": note}
# read-modify-write, hash-checked again just before writing (another solve may have written the file in the meantime)
T = json.load(open(path))
if T.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file changed to other data while this ran")
T["freehit"] = out
solve.dump(T, path)
print("free hit: " + note + " · written to " + path, flush=True)
