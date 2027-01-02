"""latest_wildcard.py — the first wildcard played as late as the rules allow, built from the proven "never" plan.

  python3 pipeline/latest_wildcard.py [--in data/solver_in.json] [--timing data/solver_timing.json]

What "as late as possible" is. Set one of the chips expires at the chip stop (GW19), so the latest week the first
wildcard can be played is the last week of the planning window. This script builds that plan and writes it to the timing
file as the key "latest". It takes the "never" plan (the best plan that plays no wildcard, proved to the same tolerance as
the other cases) unchanged up to the week before the last, and in the last week plays the wildcard: the fifteen is rebuilt
for that week alone with solve.one_week_best, the routine that prices a free hit, under the budget the held squad really
has (its selling values plus the bank), never re-buying anybody sold earlier in the window (the model's own no-rebuy rule).

Why it is built and not solved. The optimiser plans transfers week by week for the first eight weeks and holds the squad
after that, and a chip cannot be played in a held week, so solve.classic cannot place a wildcard in the last week at all.
Opening every week to it (detail = all fourteen) was tried on 2 Oct 2026: the full problem and its wildcard-free base each
ran 1800 s on an idle machine and stopped at 3.1% and 4.9% gaps with incumbents (888.2 and 904.0) below plans that were
already in hand, so it proves nothing. solve.classic is also the reference's, byte for byte, and is not touched. A plan
built from the proven "never" plan is a plan you could actually play, replayed against the rules by qa/plan_legality.cjs,
and its points are exact; it is a floor for the late-wildcard case, not a proved optimum, because planning the earlier
transfers around the final reshuffle might add a little. The comparison the app draws takes that into account: waiting
costs AT MOST the plan above minus this plan, plus the proof tolerance.

The wildcard week keeps the free-transfer count, spends nothing and adds nothing (Part N1). If the best fifteen for the
week is no better than the held one, the wildcard is played with the same fifteen: legal, and it says so.

It refuses, naming why, when the timing file was solved on other data, has no "never" plan, or the never plan already
plays a chip in the last week.

GW19 inside the solved window (26 Nov 2026, ERRORS.md E-206). From GW12 the window (GW12-GW19) is no longer than the
optimiser's eight detailed weeks, so GW19 is a solved week of the never plan, not a held one, and the never plan may
make transfers in it. The wildcard week is then built the same way from the squad as it stands after GW18 (its selling
values plus GW18's bank): the never plan's own GW19 moves are replaced by the wildcard, which can reach any fifteen they
could. The weeks before GW19 stay the never plan's own, so plan.cjs still folds the result. Before this the script
refused ("not a held week") and plan.cjs kept the solver's GW13 wildcard plan, against the manager's choice.

A fifteen chosen for longer than the week (31 Dec 2026, ERRORS.md E-315). The window of the GW19 run is GW19 alone, so the
fifteen rebuilt here is the best for one match and is held by nobody the week after. When data/next_plan.json holds the
wildcard fifteen decided for this gameweek and the weeks after it, and says "pin": true, that fifteen is the wildcard's
here, with its own best eleven and armband, and the week's best fifteen is kept beside it as reshuffle.weekBest, so that
the page prints one wildcard and says what the longer view gives up this week. A pinned fifteen that is not legal, costs
more than the squad is worth or re-buys somebody sold stops the script by name; it is never replaced in silence."""
import json, sys, os, solve

path = solve.ARGS.timing
if not os.path.exists(path):
    sys.exit("no timing file at %s — run chip_timing first" % path)
t = json.load(open(path))
if t.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file at %s was solved on other data (hash %s vs %s)" % (path, t.get("hash"), solve.IN.get("hash")))
nv = t.get("never")
if not (nv and nv.get("ok") and nv.get("weeks")):
    sys.exit("the timing file has no feasible 'never' plan to build from")

C = solve.IN["classic"]; P = solve.P
W = [g for g in solve.GWS if g <= solve.IN["cEnd"]]; T = len(W)
weeks = [dict(w) for w in nv["weeks"]]
prm = nv.get("params") or {}
if prm.get("chipFrom") != solve.SET1_FROM or solve.SET1_LAST not in (prm.get("noChip") or []):
    sys.exit("the never plan was not solved under the manager's rules (chip_from %s, GW%d kept free); re-run chip_timing (E-181)" % (prm.get("chipFrom"), solve.SET1_LAST))
if len(weeks) != T:
    sys.exit("the never plan has %d weeks and the window has %d" % (len(weeks), T))
# The latest week the first wildcard may be played is the manager's set-1 limit and chosen week (solve.SET1_LAST, GW19; E-179), not the
# last week of the window: the wildcard goes in that week and the rebuilt fifteen is held for the weeks after it.
if solve.SET1_LAST not in W:
    sys.exit("GW%d (the set-1 limit) is not in the planning window %s" % (solve.SET1_LAST, W))
tl = W.index(solve.SET1_LAST)
last = weeks[tl]
if last.get("chip"):
    sys.exit("the never plan already plays %s in GW%d, so a wildcard cannot share the week" % (last["chip"], last["gw"]))
# E-206: a held GW19 starts from its own (held) squad; a solved GW19 starts from the squad GW18 leaves, before any GW19 move.
# When GW19 is the first week of the window (the GW19 run itself), the squad it starts from is the input squad, at its selling
# values, with the input bank (27 Nov 2026, the pre-ship review of E-206).
if last.get("held"):
    base_row = last
elif tl >= 1:
    base_row = weeks[tl - 1]
else:
    base_row = {"squad": list(C["squad"]), "bank": C["bank"]}

own = set(C["squad"])
sellv = lambda i: C["sell"].get(str(i), P[i]["pr"]) if i in own else P[i]["pr"]
held_sq = list(base_row["squad"]); prev_sq = set(held_sq)
budget = round(sum(sellv(i) for i in held_sq) + base_row["bank"], 1)
sold = set()
for w in weeks[:tl]:
    sold.update(w["out"])
# nobody sold earlier in the window may be bought again: take them out of the one-week search by giving them a prohibitive
# expected score for this week only, and restore it after (the shared data is not changed on disk).
saved = {i: P[i]["ep"][tl] for i in sold if i in P}
for i in saved: P[i]["ep"][tl] = -99.0
try:
    best = solve.one_week_best(tl, budget, gap=solve.PROOF_GAP)   # E-234: the plan's proof (the protected default is 0.002)
finally:
    for i, v in saved.items(): P[i]["ep"][tl] = v
if best is None:
    sys.exit("no feasible fifteen for GW%d under a budget of %.1f" % (last["gw"], budget))

held_ep = last["ep"]
if best["ep"] <= held_ep + 1e-9:          # no better than the never plan's own GW19: play the wildcard with that fifteen
    sq = list(last["squad"]); xi = list(last["xi"]); cap = last["cap"]; ep = held_ep; same = True
else:
    sq = best["squad"]; xi = best["xi"]; cap = best["cap"]; ep = best["ep"]; same = False
def field(t2, fifteen, what):
    """The best eleven and armband of one given fifteen in week t2: the one-week search with everyone outside it priced out."""
    out2 = {i: P[i]["ep"][t2] for i in P if i not in fifteen}
    for i in out2: P[i]["ep"][t2] = -99.0
    try:
        h = solve.one_week_best(t2, 1000.0, gap=solve.PROOF_GAP)   # E-234
    finally:
        for i, v in out2.items(): P[i]["ep"][t2] = v
    if h is None or set(h["squad"]) != set(fifteen):
        sys.exit("could not %s in GW%d" % (what, W[t2]))
    return h
# E-315: the fifteen decided for this gameweek and the weeks after it (data/next_plan.json, "pin": true) is the wildcard's
week_best, pinned = round(ep, 2), None
NEXT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "next_plan.json")
NP = json.load(open(NEXT)) if os.path.exists(NEXT) else {}
NC = NP.get("classic") if isinstance(NP.get("classic"), dict) else {}
if NP.get("gw") == last["gw"] and NC.get("pin") is True:
    pin = [int(i) for i in NC["fifteen"]]
    no = lambda why: sys.exit("the fifteen decided in data/next_plan.json cannot be the GW%d wildcard: %s" % (last["gw"], why))
    miss = [i for i in pin if i not in P]
    if miss: no("ids %s are not in the solver input" % miss)
    if len(set(pin)) != 15 or any(sum(1 for i in pin if P[i]["p"] == q) != n for q, n in solve.POSN.items()): no("it is not two keepers, five defenders, five midfielders and three forwards")
    if max(sum(1 for i in pin if P[i]["t"] == P[j]["t"]) for j in pin) > C["clubLimit"]: no("more than %d from one club" % C["clubLimit"])
    if [i for i in pin if i in sold]: no("it buys back somebody sold earlier in the window")
    cost = round(sum(sellv(i) for i in pin), 1)
    if cost > budget + 1e-9: no("it costs %.1f and the squad is worth %.1f" % (cost, budget))
    h = field(tl, pin, "field the decided fifteen")
    sq, xi, cap, ep, same = list(h["squad"]), h["xi"], h["cap"], h["ep"], set(pin) == prev_sq
    pinned = {"from": last["gw"], "to": NC.get("to"), "cost": cost}
def week_row(t, sq, xi, cap, ep, chip, ins, outs, base):
    bench = sorted([i for i in sq if i not in xi and P[i]["p"] != 1], key=lambda i: -P[i]["ep"][t])
    gk2 = [i for i in sq if i not in xi and P[i]["p"] == 1]
    vice = sorted([i for i in xi if i != cap], key=lambda i: -P[i]["ep"][t])[0]
    return {"gw": W[t], "chip": chip, "xi": xi, "bench": bench, "gk2": gk2[0] if gk2 else None, "cap": cap, "vice": vice, "in": ins, "out": outs,
            "ftBefore": base["ftBefore"], "used": 0, "hits": 0, "bank": base["bank"], "ep": round(ep, 2), "epNet": round(ep, 2), "squad": list(sq), "held": chip is None}
ins = [i for i in sq if i not in prev_sq]; outs = [i for i in prev_sq if i not in sq]
bank = round(base_row["bank"] + sum(sellv(i) for i in outs) - sum(P[i]["pr"] for i in ins), 1)
if bank < -1e-9:
    sys.exit("internal error: the rebuilt fifteen overspends (bank %.1f)" % bank)
weeks[tl] = week_row(tl, sq, xi, cap, ep, "wildcard", ins, outs, dict(last, bank=bank))
# the weeks after the wildcard hold the rebuilt fifteen: the best eleven and armband of that fifteen, found by the same
# one-week search with everyone outside it priced out for that week only.
for t2 in range(tl + 1, T):
    hold = field(t2, sq, "hold the rebuilt fifteen")
    weeks[t2] = week_row(t2, sq, hold["xi"], hold["cap"], hold["ep"], weeks[t2].get("chip"), [], [], dict(weeks[t2], bank=bank))
total = round(sum(w["epNet"] for w in weeks), 2)
res = {"ok": True, "constructed": True, "from": "never", "total": total, "weeks": weeks, "wcGw": last["gw"],
       "reshuffle": {"gw": last["gw"], "budget": budget, "heldEp": round(held_ep, 2), "newEp": round(ep, 2), "gain": round(ep - held_ep, 2),
                     "changes": len(ins), "sameFifteen": same, "excludedRebuys": len(saved), "weekBest": week_best, "pinned": pinned},
       "note": ("the never plan to GW%d, then the wildcard in GW%d (the set-1 limit)" % (W[tl - 1], last["gw"]) if tl >= 1 else
                "the wildcard in GW%d (the set-1 limit) from the squad as it stands" % last["gw"]) +
               (", the fifteen chosen for GW%d to GW%d (data/next_plan.json), %.2f points under the week's own best" % (pinned["from"], pinned["to"], week_best - ep) if pinned else "") +
               ", the new fifteen held after: %s" % ("the same fifteen (nothing better under the budget)" if same else "%d changes for %+.2f points that week" % (len(ins), ep - held_ep))}
# read-modify-write, hash-checked again just before writing (another solve may have written the file in the meantime)
t = json.load(open(path))
if t.get("hash") != solve.IN.get("hash"):
    sys.exit("the timing file changed to other data while this ran")
t["latest"] = res
solve.dump(t, path)
print("latest wildcard GW%d: total %.2f (never %.2f, %+.2f) · %s · written to %s" % (last["gw"], total, nv["total"], total - nv["total"], res["note"], path), flush=True)
