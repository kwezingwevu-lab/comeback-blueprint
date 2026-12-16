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
     model's own no-rebuy rule), solved as the "never" case by pipeline/solve_scenario.py (900 s, the plan's proof solve.PROOF_GAP, GW19 kept
     free) and given its GW19 wildcard by pipeline/latest_wildcard.py: the same two programs, unchanged, on other files.
  4. The weeks are joined (before t, the free hit, after t) and scored on the unscaled expected points.
The week chosen is the one whose plan scores most to the end of the window (GW19); the month's own points are reported
beside it, and a month-best week that differs is named. The free hit is always played: holding it is worth nothing.

What it is and is not. Each plan is a plan you could actually play, replayed against the rules by qa/plan_legality.cjs,
and its points are exact. It is built, not solved jointly: planning the weeks before t around the free hit might add a
little, so each total is a floor, the same caveat latest_wildcard.py states for the late wildcard.

The two chips searched together (E-211, 30 Nov 2026). Built as above, the bench boost lands where the re-solve after
the free hit puts it, and a bench boost before the free-hit week is frozen where the GW19 wildcard plan had it, so the pair
was never searched as a pair. So the bench boost is also pinned, in turn, to each open week of the month: the GW19 wildcard
plan is solved again with the bench boost allowed only in week b (solve.classic's own allow and no_chip arguments; classic()
is untouched), and the free hit is placed in every other week on that plan, with the bench boost pinned to b again in the
re-solve when b comes after it. Every pair is reported (pairs), the best per free-hit week (cands) and the best of all (best,
with the plan it was built on). Three solves run at a time. A pinned pair that cannot be built is named and the grid marked
incomplete; qa/plan_legality.cjs then goes red.

It refuses, naming why, when the timing file was solved on other data, has no "latest" plan, the month has no week in
which the free hit may be played, or a re-solve after the free hit does not come back proven within the gap.

Wildcard 1 now (FH_BASE=now; the manager's ask of 30 Nov 2026: "a clear comparison between taking the WC 1 now or before
GW19 deadline", ERRORS.md E-220). The same search built on timing.now, the solver's own best with Wildcard 1 in the first
week of the window, instead of timing.latest: the GW13 wildcard week is the kept prefix, every re-solve after it has the
wildcard spent (so latest_wildcard.py is not run), and the pinned bench-boost bases are the weeks after the wildcard solved
again from the squad it builds. It writes timing.freehitNow and never touches timing.freehit, so the plan of record's
search is unchanged. It refuses when timing.now plays its wildcard anywhere but the first week (that would not be "now").
The base comes in through the environment, because solve.ARGS reads a leading number on the command line as its time limit."""
import json, os, subprocess, sys, tempfile, hashlib
import concurrent.futures as cf
import solve

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
data_path = sys.argv[sys.argv.index("--data") + 1] if "--data" in sys.argv else os.path.join(REPO, "data", "mc_data.json")
TL = solve.ARGS.tl or 900
GAP = solve.PROOF_GAP   # E-230 / E-233: 0.1%, the proof every plan-of-record solve asks for (was 0.004)
GAP_MAX = 0.01            # the proof qa/plan_legality.cjs asks of every timing scenario (GAP_MAX there)
WORKERS = max(1, min(3, (os.cpu_count() or 2) - 1))   # one solve per core, one core left for the rest (E-129)

path = solve.ARGS.timing
if not os.path.exists(path):
    sys.exit("no timing file at %s — run chip_timing first" % path)
T = json.load(open(path))
if T.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file at %s was solved on other data (hash %s vs %s)" % (path, T.get("hash"), solve.IN.get("hash")))
BASE = os.environ.get("FH_BASE", "latest")
if BASE not in ("latest", "now"):
    sys.exit("FH_BASE must be 'latest' (the plan of record, Wildcard 1 GW19) or 'now' (Wildcard 1 in the first week), not %r" % BASE)
OUT_KEY = "freehit" if BASE == "latest" else "freehitNow"
LT = T.get(BASE)
if not (LT and LT.get("ok") and LT.get("weeks")):
    sys.exit("the timing file has no '%s' plan to build on — run %s first" % (BASE, "latest_wildcard.py" if BASE == "latest" else "chip_timing and solve_scenario.py now"))
if BASE == "now":
    # E-227 (30 Nov 2026): pipeline/plan.cjs writes, as timing.now, the best of the solves of this one problem (the main plan in
    # solver_out.json, the long solve, this file's "now": same params, highest objective). The grid is built on that kept plan,
    # chosen the same way and in the same order, or it is built on a plan the app never shows (CI on 99fe731: plan_legality
    # E-220, base 465.31 against timing.now 465.71).
    def _same_problem(p, need_done):
        try:
            d = json.load(open(p))
        except Exception:
            return None
        q = d.get("plan")
        ok = d.get("hash") == solve.IN.get("hash") and q and q.get("ok") and q.get("weeks") and (d.get("done") is True or not need_done)
        return q if ok else None
    _main = _same_problem(solve.ARGS.out, True)
    if _main:
        _kept, _from = _main, "the main plan (solver_out)"
        _long = _same_problem(solve.ARGS.long, False) if os.path.exists(solve.ARGS.long) else None
        if _long and json.dumps(_long.get("params")) == json.dumps(_main.get("params")) and (_long.get("obj") or 0) > (_kept.get("obj") or 0):
            _kept, _from = _long, "the long solve"
        if json.dumps(LT.get("params")) == json.dumps(_main.get("params")) and (LT.get("obj") or 0) > (_kept.get("obj") or 0):
            _kept, _from = LT, "this file's now"
        if _kept is not LT:
            print("FH_BASE=now: built on the kept plan, %s (total %s, objective %s), not this file's now (total %s, objective %s)" % (_from, _kept.get("total"), _kept.get("obj"), LT.get("total"), LT.get("obj")))
        LT = _kept
C = solve.IN["classic"]; P = solve.P; GWS = solve.GWS
if not C["chips"].get("freehit"):
    # E-248 (16 Dec 2026): once the chip is played there is nothing to place, and that is this stage's correct end, not a
    # failure. It used to leave through sys.exit(message), which is exit 1: the chain carried on, but every runner that
    # reads the stage codes (the Claude Duet refresh among them) called a correct refresh failed from the first week after
    # the GW15 Free Hit. It writes nothing; the timing file of this run carries no "freehit" key, so nothing stale is read.
    print("the free hit is already played; nothing to place")
    sys.exit(0)
W = [g for g in GWS if g <= solve.IN["cEnd"]]
weeks = [dict(w) for w in LT["weeks"]]
if [w["gw"] for w in weeks] != W:
    sys.exit("the latest plan covers %s and the window is %s" % ([w["gw"] for w in weeks], W))

# the month: the FPL month (gw.phases in the bake) that holds the first planned week, as plan.cjs step 4c finds it
phases = [x for x in (json.load(open(data_path)).get("gw") or {}).get("phases") or [] if isinstance(x, dict) and isinstance(x.get("start"), int) and isinstance(x.get("stop"), int)]
month = next((x for x in phases if x["start"] <= W[0] <= x["stop"]), None)
if not month:
    sys.exit("the data carries no FPL month for GW%d (gw.phases)" % W[0])
wc_gw = LT.get("wcGw") if BASE == "latest" else next((w["gw"] for w in weeks if w.get("chip") == "wildcard"), None)
if BASE == "now":
    if wc_gw != W[0]:
        sys.exit("FH_BASE=now: the solver's own best plays Wildcard 1 in GW%s, not in GW%d, so it is not 'now'" % (wc_gw, W[0]))
    if not (isinstance(LT.get("gap"), (int, float)) and LT["gap"] < GAP_MAX):
        sys.exit("FH_BASE=now: timing.now is not proven (gap %s)" % LT.get("gap"))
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

# E-211 (30 Nov 2026): the bench boost pinned to one week with solve.classic's own arguments (allow, no_chip), so classic()
# itself is untouched: every week of the window but `b` is closed to chips, the wildcard is off, GW19 stays closed. The
# solver then plays the bench boost in week b or not at all. The week comes in through the environment, not argv, because
# solve.ARGS reads a leading number on the command line as its time limit.
PIN_PY = ("import json, os, solve\n"
          "b = int(os.environ['FH_PIN_BB']); W = [g for g in solve.GWS if g <= solve.IN['cEnd']]\n"
          "r = solve.classic(time_limit=%d, gap=%r, allow=solve.no_wildcard_allow(), no_chip=tuple(g for g in W if g != b))\n"
          "t = json.load(open(solve.ARGS.timing)); t['never'] = {k: r[k] for k in solve.TIMING_KEYS if k in r}; solve.dump(t, solve.ARGS.timing)\n"
          "print('bench boost pinned to GW%%d:' %% b, r.get('status'), r.get('secs'), r.get('gap'), r.get('total'), flush=True)\n") % (TL, GAP)

def solve_window(fin, ftim, pin, wc_spent=False):
    """The 'never' case on the input at `fin` (the bench boost free, or pinned to week `pin`), then its GW19 wildcard.
    With the wildcard already spent (FH_BASE=now) the never plan is the plan: latest_wildcard.py is not run.
    Returns (never, latest, log) from the timing file at `ftim`."""
    env = dict(os.environ, SOLVER_IN=fin, SOLVER_TIMING=ftim)
    env.pop("FH_BASE", None)
    if pin is None:
        o1 = run(["solve_scenario.py", "never", str(TL), "--gap", str(GAP)], env)
    else:
        o1 = run(["-c", PIN_PY], dict(env, FH_PIN_BB=str(pin)))
    if wc_spent:
        ST = json.load(open(ftim))
        nv = ST.get("never") or {}
        return nv, nv, (o1.stdout + o1.stderr).strip()[-400:]
    o2 = run(["latest_wildcard.py"], env)
    ST = json.load(open(ftim))
    return ST.get("never") or {}, ST.get("latest") or {}, (o1.stdout + o1.stderr + o2.stdout + o2.stderr).strip()[-400:]

def proven(nv):
    return bool(nv.get("ok")) and isinstance(nv.get("gap"), (int, float)) and nv["gap"] < GAP_MAX

def fh_week(g, basew):
    """The free-hit week built on the base plan `basew` (weeks): the prefix kept, the best fifteen for week g alone."""
    ti = GWS.index(g); pi = W.index(g)
    prefix = basew[:pi]
    sq0 = list(prefix[-1]["squad"]) if prefix else list(C["squad"]); bank0 = prefix[-1]["bank"] if prefix else C["bank"]
    ft = basew[pi]["ftBefore"]
    budget = round(sum(sellv(i) for i in sq0) + bank0, 1)
    best = solve.one_week_best(ti, budget, gap=solve.PROOF_GAP)   # E-234: the free-hit week to the plan's proof (the protected default is 0.002)
    if best is None:
        return {"ok": False, "why": "no feasible fifteen under a budget of %.1f" % budget}
    ins = [i for i in best["squad"] if i not in sq0]; outs = [i for i in sq0 if i not in best["squad"]]
    fh_bank = round(bank0 + sum(sellv(i) for i in outs) - sum(P[i]["pr"] for i in ins), 1)
    if fh_bank < -1e-9:
        return {"ok": False, "why": "the free-hit fifteen overspends (bank %.1f)" % fh_bank}
    return {"ok": True, "ti": ti, "pi": pi, "prefix": prefix, "sq0": sq0, "bank0": bank0, "ft": ft, "budget": budget, "best": best,
            "changes": len(ins), "heldEp": basew[pi]["epNet"], "row": row(ti, best["squad"], best["xi"], best["cap"], best["ep"], "freehit", ins, outs, ft, fh_bank)}

def suffix(g, fw, pin, tmp, tag):
    """Every week after the free hit solved again from the squad and bank it hands back (the count kept), the bench boost
    free, pinned to `pin` (a later week), or already spent before g; then the GW19 wildcard. Joined and scored."""
    k = fw["ti"] + 1; prefix = fw["prefix"]
    sold = set()
    for w in prefix: sold.update(w["out"])
    played = set(w.get("chip") for w in prefix if w.get("chip"))   # every set-1 chip the weeks before g already play (the 30 Nov review)
    if k < len(GWS) and GWS[k] <= solve.IN["cEnd"]:
        SH = json.loads(json.dumps(solve.IN))
        SH["next"] = GWS[k]; SH["gws"] = GWS[k:]
        for p in SH["players"]:
            p["ep"] = [-99.0] * len(p["ep"][k:]) if p["id"] in sold else p["ep"][k:]
        SH["classic"]["squad"] = fw["sq0"]; SH["classic"]["sell"] = {str(i): sellv(i) for i in fw["sq0"]}; SH["classic"]["bank"] = fw["bank0"]; SH["classic"]["ft"] = fw["ft"]
        SH["classic"]["chips"] = dict(C["chips"], bboost=bool(C["chips"]["bboost"]) and "bboost" not in played, **{"3xc": bool(C["chips"]["3xc"]) and "3xc" not in played}, freehit=False,
                                      wildcard=bool(C["chips"].get("wildcard")) and "wildcard" not in played)
        SH["hash"] = "freehit-" + hashlib.sha1((solve.IN["hash"] + ":" + tag).encode()).hexdigest()[:12]
        fin, ftim = os.path.join(tmp, "in_%s.json" % tag), os.path.join(tmp, "timing_%s.json" % tag)
        json.dump(SH, open(fin, "w")); json.dump({"hash": SH["hash"]}, open(ftim, "w"))
        use_pin = pin if (pin is not None and pin > g and SH["classic"]["chips"]["bboost"]) else None
        nv, lt, log = solve_window(fin, ftim, use_pin, wc_spent="wildcard" in played)
        if not (nv.get("ok") and lt.get("weeks")):
            return {"ok": False, "why": "the re-solve after the free hit failed: " + log}
        if not proven(nv):
            return {"ok": False, "why": "the re-solve after the free hit is not proven (gap %s, %s)" % (nv.get("gap"), nv.get("status"))}
        weeks_after = lt["weeks"]; proof = {"status": nv.get("status"), "gap": nv.get("gap"), "secs": nv.get("secs"), "obj": nv.get("obj"), "params": nv.get("params")}
    else:
        weeks_after = []; proof = {"status": "no week after the free hit", "gap": 0.0, "secs": 0.0, "obj": 0.0, "params": None}
    plan_weeks = [dict(w) for w in prefix] + [fw["row"]] + [dict(w) for w in weeks_after]
    if [w["gw"] for w in plan_weeks] != W:
        return {"ok": False, "why": "the joined plan covers %s, not %s" % ([w["gw"] for w in plan_weeks], W)}
    total = round(sum(w["epNet"] for w in plan_weeks), 2)
    mon = round(sum(w["epNet"] for w in plan_weeks if month["start"] <= w["gw"] <= month["stop"]), 2)
    bb = next((w["gw"] for w in plan_weeks if w.get("chip") == "bboost"), None)
    return {"ok": True, "total": total, "month": mon, "bbGw": bb, "proof": proof, "weeks": plan_weeks}

sig = lambda ws: [[w["gw"], w.get("chip"), list(w["squad"])] for w in ws]

# The bases: the GW19 wildcard plan of record (the bench boost where the solver put it), and, with the bench boost in hand,
# the same plan with the bench boost pinned to each open week of the month (E-211, the manager's rule: both chips in the
# week that maximises points, searched together, not one after the other).
_bp = (T.get("never") or {}) if BASE == "latest" else LT
bases = [{"key": BASE, "pin": None, "weeks": weeks, "proof": {"status": _bp.get("status"), "gap": _bp.get("gap")}}]
# The joint search runs only where pinning means what it says (the 30 Nov review of E-211): with the bench boost in hand; with no
# week fixed by the manager (the pinned plans are solved on the unshifted input and cannot hold his own weeks); with the triple
# captain spent (no_chip closes every chip outside b, so an unspent triple captain would be confined to b too); and with at
# least two open weeks to pair. Otherwise the reason is written down and only the plan of record's own pairs are built.
pin_skip = ("the bench boost is already played" if not C["chips"].get("bboost") else
            "the manager's own weeks GW%s are fixed" % ",".join(str(g) for g in sorted(fixed)) if fixed else
            "the triple captain is still in hand" if C["chips"].get("3xc") else
            "only one week of the month is open" if len(cands_gw) < 2 else None)
pins = [] if pin_skip else list(cands_gw)
results = []
with tempfile.TemporaryDirectory(prefix="freehit-") as tmp:
    def shifted_after_wc(tag):
        """FH_BASE=now: the input shifted to the week after the wildcard week, from the fifteen, bank and free transfers that
        week leaves, the wildcard and the free hit spent or held out, anyone sold in it priced out (the model's no-rebuy rule)."""
        w0, w1 = weeks[0], weeks[1]
        SH = json.loads(json.dumps(solve.IN)); k = 1
        SH["next"] = GWS[k]; SH["gws"] = GWS[k:]
        sold = set(w0["out"])
        for p in SH["players"]:
            p["ep"] = [-99.0] * len(p["ep"][k:]) if p["id"] in sold else p["ep"][k:]
        sq0 = list(w0["squad"])
        SH["classic"]["squad"] = sq0; SH["classic"]["sell"] = {str(i): sellv(i) for i in sq0}; SH["classic"]["bank"] = w0["bank"]; SH["classic"]["ft"] = w1["ftBefore"]
        SH["classic"]["chips"] = dict(C["chips"], wildcard=False, freehit=False)
        SH["hash"] = "wcnow-" + hashlib.sha1((solve.IN["hash"] + ":" + tag).encode()).hexdigest()[:12]
        fin = os.path.join(tmp, "in_%s.json" % tag)
        json.dump(SH, open(fin, "w"))
        return fin, SH["hash"]
    def base_job(b):
        ftim = os.path.join(tmp, "timing_base_%d.json" % b)
        if BASE == "now":
            fin, h = shifted_after_wc("base_%d" % b)
            json.dump({"hash": h}, open(ftim, "w"))
            nv, lt, log = solve_window(fin, ftim, b, wc_spent=True)
            if nv.get("ok") and nv.get("weeks"):
                lt = dict(nv, weeks=[dict(weeks[0])] + [dict(w) for w in nv["weeks"]], total=round(weeks[0]["epNet"] + sum(w["epNet"] for w in nv["weeks"]), 2))
        else:
            json.dump({"hash": solve.IN["hash"]}, open(ftim, "w"))
            nv, lt, log = solve_window(os.path.abspath(solve.ARGS.inp), ftim, b)   # absolute: the child runs in pipeline/
        if not (nv.get("ok") and lt.get("weeks") and proven(nv)):
            return {"key": "bb GW%d" % b, "pin": b, "ok": False, "why": "the plan with the bench boost pinned to GW%d is not proven: %s" % (b, log)}
        if [w["gw"] for w in lt["weeks"]] != W:
            return {"key": "bb GW%d" % b, "pin": b, "ok": False, "why": "the pinned plan covers other weeks"}
        bb_at = next((w["gw"] for w in lt["weeks"] if w.get("chip") == "bboost"), None)   # the solver may decline the bench boost in b
        return {"key": "bb GW%d" % b, "pin": b, "ok": True, "weeks": lt["weeks"], "bbAt": bb_at, "proof": {"status": nv.get("status"), "gap": nv.get("gap"), "secs": nv.get("secs"), "total": lt.get("total")}}
    with cf.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        pinned = list(ex.map(base_job, pins))
    for b in pinned:
        print(("base: bench boost pinned to GW%d, %s" % (b["pin"], "total %.2f, gap %s%s" % (b["proof"]["total"], b["proof"]["gap"], "" if b["bbAt"] == b["pin"] else ", bench boost not played there"))) if b["ok"] else "base refused: " + b["why"], flush=True)
    bad_bases = [b for b in pinned if not b["ok"]]
    bases += [b for b in pinned if b["ok"]]
    # the free-hit week on every base (one solve each, in this process), then every re-solve after it (three at a time)
    jobs = []
    for b in bases:
        for g in cands_gw:
            if b["pin"] is not None and b["pin"] == g:
                continue   # one chip per gameweek
            fw = fh_week(g, b["weeks"])
            jobs.append((g, b, fw))
    def pair_job(j):
        g, b, fw = j
        head = {"gw": g, "base": b["key"], "pin": b["pin"]}
        if not fw["ok"]:
            return dict(head, ok=False, why=fw["why"])
        r = suffix(g, fw, b["pin"], tmp, "%s_%d" % (b["key"].replace(" ", ""), g))
        if not r["ok"]:
            return dict(head, ok=False, why=r["why"])
        return dict(head, ok=True, total=r["total"], month=r["month"], bbGw=r["bbGw"], fhEp=round(fw["best"]["ep"], 2), heldEp=fw["heldEp"], budget=fw["budget"],
                    changes=fw["changes"], proof=r["proof"], baseProof=b["proof"], weeks=r["weeks"], baseWeeks=sig(b["weeks"]))
    with cf.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        results = list(ex.map(pair_job, jobs))
for r in results:
    print("free hit GW%d on %s:" % (r["gw"], r["base"]), ("total %.2f · %s %.2f · bench boost GW%s · re-solve %s gap %s" % (r["total"], month["name"], r["month"], r["bbGw"], r["proof"]["status"], r["proof"]["gap"])) if r["ok"] else "refused: " + r["why"], flush=True)
free = [r for r in results if r["base"] == BASE]
bad = [r for r in free if not r["ok"]]
if bad:
    sys.exit("free hit: %d week(s) could not be built on the %s plan, so the choice would not be proven over the whole month: %s" % (len(bad), "GW19 wildcard" if BASE == "latest" else "Wildcard 1 now", "; ".join("GW%d %s" % (r["gw"], r["why"]) for r in bad)))
ok = [r for r in results if r["ok"]]
rank = lambda r: (r["total"], r["month"], -r["gw"], r["base"] == BASE)   # ties: the earlier free-hit week, then the unpinned plan
best = max(ok, key=rank)
mbest = max(ok, key=lambda r: (r["month"], r["total"], -r["gw"], r["base"] == BASE))
per_week = [max([r for r in ok if r["gw"] == g], key=rank) for g in cands_gw]
# E-233 (4 Dec 2026): the best pair that plays the bench boost in the plan's first week keeps its weeks. The grid already
# solves it; only its total was written, so the app could price "Bench Boost now" but not show its moves, its week-by-week
# elevens or how sure it is against the plan of record. Nothing is solved again for it and the choice above is untouched.
_bf = [r for r in ok if r["bbGw"] == W[0]]
bb_first = max(_bf, key=rank) if _bf else None
# E-223 (30 Nov 2026, found by the dry run): the base total is the base plan's own total, which plan.cjs checks it
# against within 0.005. A solve.classic total rounds the unrounded sum; the sum of the rounded weeks can differ by 0.01
# (468.32 against 468.33), and the Wildcard-1-now fold was then left out. latest_wildcard.py's total is that sum already.
base_total = LT["total"] if isinstance(LT.get("total"), (int, float)) else round(sum(w["epNet"] for w in weeks), 2); base_month = round(sum(w["epNet"] for w in weeks if month["start"] <= w["gw"] <= month["stop"]), 2)
bb_gw = best["bbGw"]; bb_in_month = bb_gw is None or (month["start"] <= bb_gw <= month["stop"])
failed = [r for r in results if not r["ok"]] + [{"gw": None, "base": b["key"], "why": b["why"]} for b in bad_bases]
distinct = len({(r["gw"], r["bbGw"]) for r in ok})   # pairs of weeks: a plan-of-record row repeats a pinned one
note = (("" if BASE == "latest" else "Wildcard 1 GW%d (now), then " % wc_gw) + "free hit GW%d (the best week of %s: %.2f to GW%d, %+.2f on holding it, which is worth nothing once set one ends at GW%d)" %
        (best["gw"], month["name"], best["total"], W[-1], best["total"] - base_total, solve.SET1_LAST))
if bb_gw is not None:
    note += "; bench boost GW%d%s" % (bb_gw, "" if bb_in_month else " (outside %s: no %s week was better)" % (month["name"], month["name"]))
note += ("; the two weeks searched together over %d pairs of weeks (%d plans built%s)" % (distinct, len(ok), "" if not failed else ", %d not built" % len(failed))) if pins else "; the bench boost was not searched with it: %s" % pin_skip
if (mbest["gw"], mbest["bbGw"]) != (best["gw"], best["bbGw"]):
    note += "; %s alone scores most with the free hit in GW%d and the bench boost in GW%s (%.2f against %.2f)" % (month["name"], mbest["gw"], mbest["bbGw"], mbest["month"], best["month"])
out = {"ok": True, "constructed": True, "baseKey": BASE, "wcGw": wc_gw, "month": {"id": month["id"], "name": month["name"], "start": month["start"], "stop": month["stop"]},
       "base": {"total": base_total, "month": base_month, "weeks": sig(weeks)},   # the GW19 wildcard plan it was built on, for plan.cjs's fold check
       "fixed": sorted(fixed),
       "best": {"ok": True, "constructed": True, "from": best["base"], "fhGw": best["gw"], "wcGw": wc_gw, "total": best["total"], "month": best["month"],
                "bbGw": bb_gw, "pin": best["pin"], "proof": best["proof"], "baseProof": best["baseProof"], "baseWeeks": best["baseWeeks"], "weeks": best["weeks"]},
       "cands": [{k: r[k] for k in ("gw", "total", "month", "bbGw", "fhEp", "heldEp", "budget", "changes", "base")} | {"status": r["proof"]["status"], "gap": r["proof"]["gap"], "secs": r["proof"]["secs"]} for r in per_week],
       "pairs": [({k: r[k] for k in ("gw", "base", "pin", "total", "month", "bbGw")} | {"ok": True, "gap": r["proof"]["gap"], "status": r["proof"]["status"], "baseGap": (r["baseProof"] or {}).get("gap"), "baseStatus": (r["baseProof"] or {}).get("status")}) if r["ok"]
                 else {"gw": r["gw"], "base": r["base"], "pin": r.get("pin"), "ok": False, "why": r["why"][:300]} for r in results]
                + [{"gw": None, "base": b["key"], "pin": b["pin"], "ok": False, "why": b["why"][:300]} for b in bad_bases],
       "pairsComplete": not failed, "pinned": bool(pins), "pinSkip": pin_skip, "pairsDistinct": distinct,
       "monthBest": mbest["gw"], "monthBestBb": mbest["bbGw"], "bbInMonth": bb_in_month, "note": note,
       "bbFirst": None if bb_first is None else {"ok": True, "constructed": True, "from": bb_first["base"], "fhGw": bb_first["gw"], "wcGw": wc_gw, "total": bb_first["total"],
                   "month": bb_first["month"], "bbGw": bb_first["bbGw"], "pin": bb_first["pin"], "proof": bb_first["proof"], "baseProof": bb_first["baseProof"],
                   "baseWeeks": bb_first["baseWeeks"], "weeks": bb_first["weeks"]}}
# read-modify-write, hash-checked again just before writing (another solve may have written the file in the meantime)
T = json.load(open(path))
if T.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file changed to other data while this ran")
T[OUT_KEY] = out
solve.dump(T, path)
print(("free hit: " if BASE == "latest" else "free hit on Wildcard 1 now: ") + note + " · written to " + path + " (" + OUT_KEY + ")", flush=True)
