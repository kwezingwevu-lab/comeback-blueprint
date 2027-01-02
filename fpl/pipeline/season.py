"""season.py — the rest of the season solved from where each first-wildcard path leaves the squad (30 Nov 2026).

  python3 pipeline/season.py [--season-in data/season_in.json] [--out data/solver_season.json] [--in data/solver_in.json] [TL]

The manager asked for "a view on the points delta for the full season if I take the first wildcard after GW18 but before the
GW19 deadline". The plan of record covers only the window the solver plans (to the GW19 deadline, where set one of the chips
expires), so the season view continues it. pipeline/season_ep.cjs writes the engine's expected points for every player from
GW20 to GW38 and the state four paths leave after GW19:
  plan    your plan (free hit and bench boost in their best December weeks, Wildcard 1 in GW19),
  latest  Wildcard 1 in GW19 with the free hit held (lost at GW19),
  solver  the solver's own best for the window (the first wildcard where it wants it; the free hit held and lost),
  never   no first wildcard at all before GW20 (the wildcard and the free hit lost).
latest, solver and never hold the free hit alike, so the wildcard's timing is compared like for like among them
(wc_timing: latest against solver; wc_vs_none: latest against never); plan against latest is the free hit's own worth
(the review of 30 Nov 2026: the first version compared the plan, free hit included, with paths that hold it).
From each state the rest of the season is solved by solve.classic itself, unchanged, in windows of at most eight weeks
(GW20-27, GW28-35, GW36-38), each starting from the squad, bank and free transfers the one before it leaves, with the
second set of chips (wildcard, bench boost, triple captain) available from GW20 and each used at most once across the
windows. The free hit is not in the solver's model, so the second free hit is left out of every path alike. Prices are held
at today's. The answer is a model: expected points from the engine's fixture-and-form model, which knows nothing of
injuries, form swings or price moves months ahead, so the far windows carry little weight and the delta that matters is
the one the first windows show. It is written with every window's own proof (status and gap)."""
import json, os, sys, subprocess, tempfile, hashlib
import concurrent.futures as cf

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
arg = lambda k, d: os.path.abspath(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else os.path.join(REPO, d)
SIN, OUT, BASE = arg("--season-in", "data/season_in.json"), arg("--out", "data/solver_season.json"), arg("--in", "data/solver_in.json")
TL = next((int(a) for a in sys.argv[1:] if a.isdigit()), 600)
GAP = 0.005
GAP_MAX = 0.01
S = json.load(open(SIN)); B = json.load(open(BASE))
if S.get("hash") != B.get("hash"):
    sys.exit("season.py refused: the season input (%s) and the solver input (%s) were made on other data" % (S.get("hash"), B.get("hash")))
GWS = S["gws"]; WINDOWS = [GWS[i:i + 8] for i in range(0, len(GWS), 8)]
P = {p["id"]: p for p in B["players"]}
own0 = set(B["classic"]["squad"])
PATHS = [k for k in ("plan", "latest", "solver", "never", "nowfh") if k in S["paths"]]   # nowfh: Wildcard 1 now with the free hit (E-220), when the plan file carries it

SOLVE_PY = ("import json, os, solve\n"
            "a = json.load(open(os.environ['SEASON_ARGS']))\n"
            "r = solve.classic(time_limit=a['tl'], gap=a['gap'], allow=a['allow'], chip_from=a['from'], detail=a['detail'])\n"
            "json.dump(r, open(os.environ['SEASON_OUT'], 'w'))\n")

def window_input(state, win, chips, orig):
    k0 = GWS.index(win[0]); k1 = k0 + len(win)
    I = json.loads(json.dumps(B))
    I["next"] = win[0]; I["gws"] = list(win); I["cEnd"] = win[-1]; I["dEnd"] = win[-1]
    for p in I["players"]:
        e = S["ep"].get(str(p["id"])) or [0.0] * len(GWS)
        p["ep"] = e[k0:k1]
    # a player of the input fifteen never sold keeps his selling price; anyone bought since (or sold and bought back) was
    # bought at today's price, which is held, so he sells at it (the review of 30 Nov 2026)
    sellv = lambda i: B["classic"]["sell"].get(str(i), P[i]["pr"]) if i in orig else P[i]["pr"]
    I["classic"]["squad"] = list(state["squad"]); I["classic"]["sell"] = {str(i): sellv(i) for i in state["squad"]}
    I["classic"]["bank"] = state["bank"]; I["classic"]["ft"] = state["ft"]
    I["classic"]["chips"] = {"wildcard": chips["wildcard"], "bboost": chips["bboost"], "3xc": chips["3xc"], "freehit": False}
    I["hash"] = "season-" + hashlib.sha1((S["hash"] + json.dumps(state["squad"]) + str(win[0]) + json.dumps(chips, sort_keys=True)).encode()).hexdigest()[:12]
    return I

def run_path(key, tmp):
    st = S["paths"][key]
    state = {"squad": st["squad"], "bank": st["bank"], "ft": st["ft"]}
    orig = set(st.get("orig", [])) & set(st["squad"]) & own0
    chips = {"wildcard": True, "bboost": True, "3xc": True}   # set two, from GW20
    wins = []
    for win in WINDOWS:
        I = window_input(state, win, chips, orig)
        fin, fargs, fout = [os.path.join(tmp, "%s_%d_%s.json" % (key, win[0], x)) for x in ("in", "args", "out")]
        json.dump(I, open(fin, "w"))
        json.dump({"tl": TL, "gap": GAP, "allow": dict(chips), "from": win[0], "detail": len(win)}, open(fargs, "w"))
        env = dict(os.environ, SOLVER_IN=fin, SOLVER_TIMING=os.path.join(tmp, "unused_timing.json"), SEASON_ARGS=fargs, SEASON_OUT=fout)
        o = subprocess.run(["python3", "-c", SOLVE_PY], cwd=HERE, env=env, capture_output=True, text=True)
        if not os.path.exists(fout):
            return {"ok": False, "why": "GW%d-%d did not solve: %s" % (win[0], win[-1], (o.stdout + o.stderr)[-300:])}
        r = json.load(open(fout))
        if not r.get("ok"):
            return {"ok": False, "why": "GW%d-%d infeasible: %s" % (win[0], win[-1], r.get("status"))}
        ws = r["weeks"]; w = ws[-1]
        for x in ws:
            if x.get("chip") != "freehit": orig &= set(x["squad"])
        played = [x["chip"] for x in ws if x.get("chip")]
        for c in played:
            if c in chips: chips[c] = False
        chip_week = w.get("chip") in ("wildcard", "freehit")
        state = {"squad": w["squad"], "bank": w["bank"], "ft": w["ftBefore"] if chip_week else max(1, min(S["maxFt"], w["ftBefore"] - w["used"] + 1))}
        wins.append({"from": win[0], "to": win[-1], "total": r["total"], "status": r.get("status"), "gap": r.get("gap"), "secs": r.get("secs"),
                     "hits": sum(x["hits"] for x in ws), "chips": [{"gw": x["gw"], "chip": x["chip"]} for x in ws if x.get("chip")],
                     "first": {"gw": ws[0]["gw"], "in": ws[0]["in"], "out": ws[0]["out"], "chip": ws[0].get("chip")}})
    bad = [x for x in wins if not (isinstance(x["gap"], (int, float)) and x["gap"] < GAP_MAX)]
    rest = round(sum(x["total"] for x in wins), 2)
    tol = round(sum((x["gap"] or 0) * x["total"] for x in wins), 2)   # each window's proof: its total is within gap of the best
    return {"ok": True, "label": st["label"], "window": round(st["total"], 2), "rest": rest, "season": round(st["total"] + rest, 2), "tol": tol,
            "proven": not bad, "windows": wins, "chipsPlayed": st["chipsPlayed"], "gw19": {"bank": st["bank"], "ft": st["ft"]}}

def state_key(key):
    """What the rest of the season is solved from: the squad, the bank, the free transfers and the never-sold players a path
    leaves after the window. The second set of chips is the same for every path, so two paths with one key are ONE problem."""
    st = S["paths"][key]
    orig = sorted(set(st.get("orig", [])) & set(st["squad"]) & own0)
    return json.dumps([sorted(st["squad"]), st["bank"], st["ft"], orig])

# E-251 (16 Dec 2026): one problem, one solve. Once the free hit is played the plan of record and "latest" are the same
# plan; solved twice, each within its own tolerance, they came back 1.77 apart, and the app printed that as what the plan
# adds "on Wildcard 1 GW19 alone". A path that leaves the same state as an earlier one takes that path's solve, with its own
# label and window, and says so (sameAs).
REP = {}
for k in PATHS:
    REP.setdefault(state_key(k), k)
SOLVED = [k for k in PATHS if REP[state_key(k)] == k]
with tempfile.TemporaryDirectory(prefix="season-") as tmp:
    with cf.ThreadPoolExecutor(max_workers=min(len(SOLVED), max(1, (os.cpu_count() or 2)))) as ex:
        futs = {k: ex.submit(run_path, k, tmp) for k in SOLVED}
        solved = {k: f.result() for k, f in futs.items()}
res = {}
for k in PATHS:
    rep_k = REP[state_key(k)]; r = solved[rep_k]
    if rep_k == k or not r.get("ok"):
        res[k] = r
    else:
        st = S["paths"][k]
        res[k] = dict(r, label=st["label"], window=round(st["total"], 2), season=round(st["total"] + r["rest"], 2),
                      chipsPlayed=st["chipsPlayed"], gw19={"bank": st["bank"], "ft": st["ft"]}, sameAs=rep_k)
for k, r in res.items():
    print(k, ("window %.2f + rest %.2f = season %.2f (%s)" % (r["window"], r["rest"], r["season"], ", ".join("GW%d-%d %.2f gap %.4f" % (w["from"], w["to"], w["total"], w["gap"] or 0) for w in r["windows"]))) if r["ok"] else "refused: " + r["why"], flush=True)
if not all(r["ok"] for r in res.values()):
    sys.exit("season.py: a path could not be solved to the end of the season")
d = lambda a, b: {"window": round(res[a]["window"] - res[b]["window"], 2), "rest": round(res[a]["rest"] - res[b]["rest"], 2), "season": round(res[a]["season"] - res[b]["season"], 2)}
delta = {"plan_vs_solver": d("plan", "solver"), "plan_vs_never": d("plan", "never")}
if "latest" in res:
    delta.update({"wc_timing": d("latest", "solver"), "wc_vs_none": d("latest", "never"), "freehit": d("plan", "latest")})
# E-220: the manager's juxtaposition, like for like with the free hit and bench boost in their best December pair in both:
# the plan of record (Wildcard 1 GW19) against Wildcard 1 now; and the free hit's worth on the Wildcard 1 now plan
if "nowfh" in res:
    delta.update({"wc_timing_fh": d("plan", "nowfh"), "freehit_now": d("nowfh", "solver")})
FH_HELD = S.get("fhHeld", True) is not False   # an older season input says nothing and reads as before
out = {"hash": S["hash"], "planKey": S.get("planKey"), "from": S["from"], "to": S["to"], "windows": [[w[0], w[-1]] for w in WINDOWS], "paths": res,
       "delta": delta, "fhHeld": FH_HELD, "same": {k: r["sameAs"] for k, r in res.items() if r.get("sameAs")},
       "proven": all(r["proven"] for r in res.values()), "tl": TL, "gap": GAP}
json.dump(out, open(OUT, "w"))
print("season to GW%d: plan %+.2f against the solver's own best, %+.2f against no first wildcard" % (S["to"], delta["plan_vs_solver"]["season"], delta["plan_vs_never"]["season"]) +
      ((" · like for like (" + ("free hit held" if FH_HELD else ("no other first-set chip left" if {"bboost", "3xc"} <= set(S.get("usedBefore") or []) else "the free hit played")) + "): Wildcard 1 GW19 %+.2f against the solver's, %+.2f against none; the free hit %+.2f" % (delta["wc_timing"]["season"], delta["wc_vs_none"]["season"], delta["freehit"]["season"])) if "wc_timing" in delta else "") +
      ((" · like for like (the free hit and bench boost in both): Wildcard 1 GW19 %+.2f against Wildcard 1 now (%+.2f to GW%d, %+.2f after); the free hit on the now plan %+.2f" % (delta["wc_timing_fh"]["season"], delta["wc_timing_fh"]["window"], S["from"] - 1, delta["wc_timing_fh"]["rest"], delta["freehit_now"]["season"])) if "wc_timing_fh" in delta else "") +
      " · written to %s" % OUT, flush=True)
