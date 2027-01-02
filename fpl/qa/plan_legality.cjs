#!/usr/bin/env node
/*
 * qa/plan_legality.cjs — every week of a solved Classic plan obeys the rules of the game
 * (v110 §5 E3 and C3, closing §7.1, §7.9 and §7.10).
 *
 *   node qa/plan_legality.cjs --plan=<plan.json> [--data=<block.json>] [--skip-gap] [--golden=<golden.json> | --no-golden]
 *
 *   --plan      the plan file pipeline/plan.cjs wrote. Required. A missing plan is a hole, not a skip:
 *               the suite prints a FAIL and exits 1, because a gate that runs without a plan proves nothing.
 *   --data      the baked block the plan was solved on. Defaults to plan.source.data, which plan.cjs records.
 *   --skip-gap  leave out the two checks that speak to solve QUALITY rather than legality (the proven gap
 *               under 3% and "at least as good as keeping the wildcard"). qa/solver_smoke.sh passes it,
 *               because a short, time-limited solve is asked to be legal, not to prove its gap. The suite says so.
 *   --golden    run the C acceptance against this golden file. Without it the acceptance runs only when the
 *               plan was built from reference/v109/app/solver_out.json, which is the data the golden numbers
 *               were recorded on; --no-golden switches it off.
 *               THE ACCEPTANCE IS THE SPEC'S, WITH ITS TOLERANCE (E-106): total within 2% of golden's, the
 *               wildcard in GW6 with Saka and the triple captain in GW7 on Haaland, one bench boost, no hits,
 *               the gap under 3%, the timing scenarios within 2%, the Draft roster's pairs exactly (that
 *               programme solves to optimality in under a second), and an objective at least the recorded
 *               incumbent's. golden's bench-boost week, first fifteen, exact gap and exact totals are a 240 s
 *               incumbent's photograph; a proven re-solve of the same input beats it (882.72 against 878.28,
 *               objective 661.74 against 658.74, bench boost GW9), and a check that fails a better proven
 *               plan is measuring the clock, not the rules.
 *
 * WHAT IT PROVES
 *   For EVERY week of the plan, from the rules in CLAUDE.md Part N1 and v110 §4, re-derived here from the
 *   data and never read off the solver's own bookkeeping (§6: the solver's free-transfer variables are upper
 *   bounds, §7.1):
 *     · fifteen players in a 2/5/5/3 shape, at most clubLimit per club
 *     · a legal eleven — 1 GK, 3–5 DEF, 2–5 MID, 1–3 FWD — drawn from the squad, captain and vice both in
 *       it and distinct; the bench is the rest, outfield only, with the reserve goalkeeper named
 *     · in and out lists equal to the squad difference from the previous week; a held week makes no moves
 *     · no player sold and bought back inside the window (§7.10)
 *     · the bank replayed from selling prices for the original fifteen and purchase prices for anyone bought
 *       inside the window, never below zero, and equal to the solver's figure
 *     · free transfers replayed from the rules — one added per ordinary week, none added and none spent in a
 *       wildcard or free-hit week, cap 1 + max_extra_free_transfers as the block carries it, floor 1 — and
 *       hits equal to the replayed number: a hit only once every free transfer is used, none on a chip week
 *     · one chip a week at most, each chip at most once in the plan, free-hit weeks carrying no other chip
 *     · expected points re-derived by src/mc_engine.js within 0.05 of the plan's figure
 *   Then for the plan as a whole: the weeks run from the next deadline to the chip stop, the total is the sum
 *   of the weeks less the hits, the replay block plan.cjs wrote agrees with this suite's independent replay,
 *   the free-hit prices are affordable and re-derived, the Draft roster is fifteen in shape with every add
 *   claimable and every drop mine, position for position, and the proven gap is under 3% (§7.9).
 *   And the plan carries the content hash of the data it was solved on (§7.7) — a plan solved on other data
 *   is not a plan for this one.
 *
 * THE OPTIMISER IS THE EXECUTABLE SPEC
 *   The suite also proves that the model functions in pipeline/solve.py — class Model, classic(),
 *   one_week_best() and draft() — are byte for byte the reference's (reference/v109/app/solve.py). The port
 *   changed the paths and the entry points, and nothing else (v110 §1.4).
 *
 * WHERE THE EXPECTED NUMBERS COME FROM
 *   The rules are the game's, so the shape constants here are rules and not observations (frozen-ok below).
 *   Every acceptance number — the plan total, the chip weeks, the first squad, the timing call and the Draft
 *   roster — is read from reference/v109/app/golden.json. Nothing is typed.
 *
 * MUTATIONS
 *   A legality check that cannot go red is not a check. Nine breaks are applied to copies of the plan and the
 *   suite asserts the named rule reports each one: a fourth player from one club, a captain off the pitch, a
 *   player bought back after being sold, an overspent bank, a second wildcard, expected points moved, the
 *   solver's hit count wrong, a foreign hash, and the acceptance total and chip weeks moved.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const REF_APP = path.join(ROOT, "reference", "v109", "app");
/* E-181 (22 Oct 2026): the one declared change to the reference's model region, the GW13 chip gate in classic(). Each old
   text must occur exactly once in the reference region; the region with every pair applied must appear verbatim in
   pipeline/solve.py. Any other edit inside the region stays red. */
const E181_DELTA = [
  ["time_limit=240, gap=0.005):\n", "time_limit=240, gap=0.005, chip_from=None, no_chip=()):\n"],
  ["\"3xc\": C[\"chips\"][\"3xc\"]}\n    own = set(C[\"squad\"])", "\"3xc\": C[\"chips\"][\"3xc\"]}; cf = SET1_FROM if chip_from is None else chip_from\n    own = set(C[\"squad\"])"],
  ["        d = decay ** t; det = t < TD\n        wc[t] = m.var(0, 1 if (allow.get(\"wildcard\") and det and t >= wc_from) else 0); bb[t] = m.var(0, 1 if allow.get(\"bboost\") else 0); tc[t] = m.var(0, 1 if allow.get(\"3xc\") else 0)",
   "        d = decay ** t; det = t < TD\n        open_t = W[t] >= cf and W[t] not in no_chip\n        wc[t] = m.var(0, 1 if (allow.get(\"wildcard\") and det and t >= wc_from and open_t) else 0); bb[t] = m.var(0, 1 if (allow.get(\"bboost\") and open_t) else 0); tc[t] = m.var(0, 1 if (allow.get(\"3xc\") and open_t) else 0)"],
  ["\"wcFrom\": wc_from}}", "\"wcFrom\": wc_from, \"chipFrom\": cf, \"noChip\": sorted(no_chip)}}"],
];
function modelRegionVerdict(mine, refRegion, delta) {
  if (!mine || !refRegion || refRegion.length < 1000) return { ok: false, detail: "no region to compare" };
  if (mine.split("def classic(").length !== 2) return { ok: false, detail: "def classic( must occur exactly once in solve.py" };
  let want = refRegion;
  for (const [a, b] of delta) {
    const n = want.split(a).length - 1;
    if (n !== 1) return { ok: false, detail: "a declared delta's old text occurs " + n + " times in the reference region (needs exactly 1): " + a.slice(0, 50) };
    want = want.replace(a, () => b);
  }
  return mine.indexOf(want) >= 0 ? { ok: true, detail: "" } : { ok: false, detail: "the reference's " + refRegion.length + "-byte model region with the " + delta.length + " declared E-181 changes does not appear verbatim in pipeline/solve.py" };
}

/* ---------------------------------------------------------------- arguments */
function parseArgs(argv) {
  const o = { plan: null, data: null, golden: null, skipGap: false, noGolden: false };
  for (let i = 0; i < argv.length; i++) {
    let a = argv[i], v = null;
    const eq = a.indexOf("=");
    if (eq > 0) { v = a.slice(eq + 1); a = a.slice(0, eq); }
    const take = () => { if (v == null) { v = argv[++i]; } return v; };
    if (a === "--plan") o.plan = take();
    else if (a === "--data") o.data = take();
    else if (a === "--golden") o.golden = take();
    else if (a === "--skip-gap") o.skipGap = true;
    else if (a === "--no-golden") o.noGolden = true;
    else { console.log("FAIL arguments — unknown argument " + a + " (expected --plan=<file> [--data=<file>] [--skip-gap] [--golden=<file>|--no-golden])"); process.exit(1); }
  }
  return o;
}
const OPT = parseArgs(process.argv.slice(2));
const here = (p) => (p ? path.resolve(ROOT, p) : p);
const rel = (p) => { const r = path.relative(ROOT, p); return r && !r.startsWith("..") ? r : p; };

let pass = 0, fail = 0, skipped = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log("PASS " + name); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : ""));
  return false;
};
const skip = (name, why) => { skipped++; console.log("SKIP " + name + " — " + why); };
const finish = () => {
  console.log("SUITE plan_legality " + pass + "/" + (pass + fail) + (skipped ? " · " + skipped + " skipped, each named above" : ""));
  process.exit(fail ? 1 : 0);
};
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return null; } };
const clone = (o) => JSON.parse(JSON.stringify(o));
const r1 = (x) => Math.round(x * 10) / 10;
const near = (a, b, tol) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= tol;
const sameSet = (a, b) => a.length === b.length && a.slice().sort((x, y) => x - y).join(",") === b.slice().sort((x, y) => x - y).join(",");
const sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);

/* ---------------------------------------------------------------- rules of the game
   These are rules, not observations, so a literal is the right thing (frozen-ok: v110 §4 Classic squad and
   eleven, a hit is four points, one decay-free tolerance for re-derived points). */
const SQUAD_SHAPE = { 1: 2, 2: 5, 3: 5, 4: 3 };                     // frozen-ok: the squad is 2/5/5/3 by rule
const XI_RANGE = { 1: [1, 1], 2: [3, 5], 3: [2, 5], 4: [1, 3] };     // frozen-ok: the eleven is 1 GK, 3–5 DEF, 2–5 MID, 1–3 FWD by rule
const XI_SIZE = 11, SQUAD_SIZE = 15, HIT_POINTS = 4;                 // frozen-ok: rules of the game
const CHIP_NAMES = ["wildcard", "bboost", "3xc", "freehit"];
const EP_TOL = 0.05, BANK_TOL = 0.051, GAP_MAX = 0.03, TOTAL_TOL = 0.02, VALUE_TOL = 0.05, WC_MARGIN = 1.5;
const POS_NAME = { 1: "GK", 2: "DEF", 3: "MID", 4: "FWD" };

/* ---------------------------------------------------------------- the plan file */
if (!OPT.plan) { ok("a plan file was named (--plan=<file>)", false, "no --plan argument"); finish(); }
const PLAN_PATH = here(OPT.plan);
if (!fs.existsSync(PLAN_PATH)) {
  ok("the plan file exists", false, rel(PLAN_PATH) + " is missing — a missing plan is a hole. The solve stage writes data/plan.json with pipeline/plan.cjs; until it lands, data/plan_reference.json (built from reference/v109) stands in.");
  finish();
}
const PF = readJson(PLAN_PATH);
ok("the plan file parses as JSON and carries a solved Classic plan with weeks",
  !!PF && !!PF.plan && PF.plan.ok === true && Array.isArray(PF.plan.weeks) && PF.plan.weeks.length > 0 && typeof PF.hash === "string",
  PF ? "plan " + JSON.stringify(PF.plan ? { ok: PF.plan.ok, weeks: Array.isArray(PF.plan.weeks) ? PF.plan.weeks.length : null } : null) + " hash " + PF.hash : rel(PLAN_PATH) + " is not JSON");
if (!PF || !PF.plan || !Array.isArray(PF.plan.weeks)) finish();

/* ---------------------------------------------------------------- the data and the engine */
const DATA_PATH = here(OPT.data || (PF.source && PF.source.data));
const DATA = DATA_PATH ? readJson(DATA_PATH) : null;
ok("the data block the plan was solved on is readable (" + (DATA_PATH ? rel(DATA_PATH) : "no --data and no plan.source.data") + ")",
  !!DATA && !!DATA.rules && !!DATA.gw && Array.isArray(DATA.players) && !!DATA.classic,
  DATA ? "keys " + Object.keys(DATA).join(",") : "unreadable");
if (!DATA) finish();

let ENG = null, EXPORT = null, loadErr = [];
try { ENG = require(path.join(ROOT, "src", "mc_engine.js")); } catch (e) { loadErr.push("src/mc_engine.js: " + e.message); }
try { EXPORT = require(path.join(ROOT, "pipeline", "export.js")); } catch (e) { loadErr.push("pipeline/export.js: " + e.message); }
ok("src/mc_engine.js and pipeline/export.js load under Node", !!ENG && !!EXPORT && typeof ENG.create === "function" && typeof EXPORT.buildInput === "function", loadErr.join(" · "));
if (!ENG || !EXPORT) finish();
const M = ENG.create(DATA), P = M.P;
const nameOf = (id) => (P[id] ? P[id].n : "#" + id);

/* ---------------------------------------------------------------- the content hash (§7.7) */
const NOW_HASH = EXPORT.buildInput(DATA, M).hash;
/* E-128's rule as one function, so the check and its mutation run the same code (E-247, 16 Dec 2026).
   rawPeers(pf): the raw solves the plan names that are of the SAME problem (same hash, same recorded parameters).
   boundFloor(pf, peers): the tightest gap those solves prove for the plan's objective, or null when none proves a bound.
   gapSupported(pf, floor): the plan's gap is no tighter than that floor allows and no looser than its own solve's. */
const rawPeers = (pf) => {
  const src = pf.source || {}, raws = [];
  const grab = (rel, pick) => { const f = rel ? readJson(here(rel)) : null; if (f && f.hash === pf.hash) pick(f); return !!f; };
  const readable = [
    grab(src.out, (f) => f.plan && raws.push({ label: "main plan", p: f.plan })),
    src.long ? grab(src.long, (f) => f.plan && raws.push({ label: "long solve", p: f.plan })) : true,
    src.timing ? grab(src.timing, (f) => f.now && raws.push({ label: "wildcard now", p: f.now })) : true,
    // E-179: the manager's GW19 wildcard plan is the never plan to GW18, so it carries the never solve's proof
    pf.plan && pf.plan.managerChoice && src.timing ? grab(src.timing, (f) => f.never && raws.push({ label: "wildcard never (the manager's choice)", p: f.never })) : true,
  ];
  const key = JSON.stringify((pf.plan || {}).params || null);
  return { readable: readable.every(Boolean), peers: raws.filter((x) => x.p && x.p.ok && typeof x.p.obj === "number" && typeof x.p.gap === "number" && JSON.stringify(x.p.params || null) === key) };
};
const boundFloor = (pf, peers) => { const bestB = peers.reduce((a, x) => Math.min(a, x.p.obj * (1 + x.p.gap)), Infinity); return isFinite(bestB) && pf.plan.obj > 0 ? bestB / pf.plan.obj - 1 : null; };
const gapSupported = (pf, floor) => floor !== null && pf.plan.gap >= floor - 1e-6 && pf.plan.gap <= (typeof pf.plan.gapOwn === "number" ? pf.plan.gapOwn : pf.plan.gap) + 1e-9;
const hashCheck = (pf) => ({ name: "the plan carries the export hash of this data (§7.7: the guard is content, not a clock)", ok: pf.hash === NOW_HASH, detail: "plan " + pf.hash + " · data " + NOW_HASH });
{ const h = hashCheck(PF); ok(h.name, h.ok, h.detail); }

/* ---------------------------------------------------------------- the optimiser is the executable spec (§1.4) */
{
  /* the reference's model region — class Model through the end of draft() — must appear verbatim in the port */
  const region = (text) => { if (!text) return null; const a = text.indexOf("class Model:"), b = text.indexOf("\nif __name__ == \"__main__\":"); return a < 0 || b < 0 || b < a ? null : text.slice(a, b); };
  const mine = (() => { try { return fs.readFileSync(path.join(ROOT, "pipeline", "solve.py"), "utf8"); } catch (e) { return null; } })();
  const ref = (() => { try { return fs.readFileSync(path.join(REF_APP, "solve.py"), "utf8"); } catch (e) { return null; } })();
  const rr = region(ref);
  const v = modelRegionVerdict(mine, rr, E181_DELTA);
  ok("pipeline/solve.py's model functions (class Model, classic, one_week_best, draft) are reference/v109/app/solve.py's byte for byte, with only the declared E-181 change (no chip before GW13)",
    v.ok, !mine ? "pipeline/solve.py is missing" : !ref ? "the reference solve.py is missing" : v.detail);
  /* E-181 mutations: the region check must go red on an undeclared edit, on the delta missing, and on a delta the reference does not contain */
  if (v.ok) {
    const at = mine.indexOf("def classic("), one = mine.slice(0, at + 20) + "#" + mine.slice(at + 20);
    ok("mutation: a one-byte edit inside classic() outside the declared delta goes red on the region check", !modelRegionVerdict(one, rr, E181_DELTA).ok, modelRegionVerdict(one, rr, E181_DELTA).detail);
    const undone = E181_DELTA.reduce((t, [a, b]) => t.replace(b, () => a), mine);
    ok("mutation: solve.py with the reference region restored (the E-181 gate missing) goes red", !modelRegionVerdict(undone, rr, E181_DELTA).ok, modelRegionVerdict(undone, rr, E181_DELTA).detail);
    ok("mutation: a declared delta whose old text is not in the reference goes red", !modelRegionVerdict(mine, rr, E181_DELTA.concat([["no such text in the reference", "x"]])).ok, "extra pair refused");
  }
}

/* ---------------------------------------------------------------- the manager's chip rules (E-179, E-181) */
/* Read from pipeline/solve.py, never typed here: SET1_FROM (no chip before it, 22 Oct 2026) and SET1_LAST (19). They bind
   plans solved on the season's own data; the reference kit's data (reference/v109) predates them and is exempt, and the
   run says so. A missing declaration is a failure, not a default. */
const SOLVE_TEXT = (() => { try { return fs.readFileSync(path.join(ROOT, "pipeline", "solve.py"), "utf8"); } catch (e) { return ""; } })();
const SET1_FROM = (SOLVE_TEXT.match(/^SET1_FROM = (\d+)/m) || [])[1] | 0, SET1_LAST = (SOLVE_TEXT.match(/^SET1_LAST = (\d+)/m) || [])[1] | 0;
ok("pipeline/solve.py declares the manager's chip window (SET1_FROM " + SET1_FROM + ", SET1_LAST " + SET1_LAST + ")", SET1_FROM > 1 && SET1_LAST >= SET1_FROM, "read by regex from solve.py");
const MANAGER_RULES = !/reference[\\/]v109[\\/]/.test(rel(DATA_PATH || ""));
if (!MANAGER_RULES) console.log("     the manager's chip window is not applied: this plan was solved on the reference kit's data (" + rel(DATA_PATH || "") + ")");
const RULES = { from: MANAGER_RULES ? SET1_FROM : 0, last: SET1_LAST || 19 };
/* every chip a plan file names, wherever it names it: the plan, the timing cases and the horizon lenses and candidates */
function chipsAnywhere(pf) {
  const out = [], add = (where, weeks) => (Array.isArray(weeks) ? weeks : []).forEach((w) => w && w.chip && out.push({ where, gw: w.gw, chip: w.chip }));
  add("plan", pf.plan && pf.plan.weeks);
  Object.keys(pf.timing || {}).forEach((k) => pf.timing[k] && add("timing." + k, pf.timing[k].weeks));
  const H = pf.horizons || {};
  Object.keys(H.lenses || {}).forEach((k) => H.lenses[k] && add("lens " + k, H.lenses[k].chips));
  (H.candidates || []).forEach((c) => add("candidate " + c.key, c.chips));
  return out;
}

/* ---------------------------------------------------------------- the rules, as one function over a plan file */
function checkPlan(pf, data, eng) {
  const P = eng.P, pl = pf.plan, cs = eng.classicSquad();
  const maxFt = data.rules.maxFt, clubLimit = data.rules.clubLimit;
  const sellMap = new Map(cs.squad.map((p) => [p.id, p.sell]));
  const sellOf = (i) => (sellMap.has(i) ? sellMap.get(i) : P[i] ? P[i].pr : 0);   // selling price for the original fifteen, purchase price for anyone bought inside the window
  const buyOf = (i) => (P[i] ? P[i].pr : 0);
  const weeks = [], planChecks = [], replay = [];
  let prev = new Set(cs.squad.map((p) => p.id)), ft = cs.ft, bank = cs.bank;
  const sold = new Set(), chipsSeen = {};
  const nm = (id) => (P[id] ? P[id].n : "#" + id);

  pl.weeks.forEach((w) => {
    const C = []; const chk = (name, cond, detail) => C.push({ name, ok: !!cond, detail: detail || "" });
    const ids = Array.isArray(w.squad) ? w.squad : [], xiIds = Array.isArray(w.xi) ? w.xi : [], bench = Array.isArray(w.bench) ? w.bench : [], gk2 = w.gk2;
    const unknown = ids.concat(xiIds, bench).filter((i) => !P[i]);
    chk("known players", unknown.length === 0, "ids not in the data: " + unknown.join(","));
    const sq = ids.map((i) => P[i]).filter(Boolean);
    const cnt = { 1: 0, 2: 0, 3: 0, 4: 0 }, club = {}; sq.forEach((p) => { cnt[p.p]++; club[p.t] = (club[p.t] || 0) + 1; });
    chk("squad shape", sq.length === SQUAD_SIZE && [1, 2, 3, 4].every((k) => cnt[k] === SQUAD_SHAPE[k]) && new Set(ids).size === ids.length,
      sq.length + " players " + [1, 2, 3, 4].map((k) => cnt[k]).join("/"));
    const over = Object.keys(club).filter((t) => club[t] > clubLimit);
    chk("club cap", over.length === 0, over.map((t) => t + " x" + club[t]).join(", ") + " over the limit of " + clubLimit);
    const xi = xiIds.map((i) => P[i]).filter(Boolean), xc = { 1: 0, 2: 0, 3: 0, 4: 0 }; xi.forEach((p) => xc[p.p]++);
    chk("eleven", xi.length === XI_SIZE && [1, 2, 3, 4].every((k) => xc[k] >= XI_RANGE[k][0] && xc[k] <= XI_RANGE[k][1]) && xiIds.every((i) => ids.includes(i)) && new Set(xiIds).size === xiIds.length,
      xi.length + " on the pitch " + [1, 2, 3, 4].map((k) => POS_NAME[k] + " " + xc[k]).join(", ") + (xiIds.every((i) => ids.includes(i)) ? "" : " · not all from the squad"));
    chk("armband", xiIds.includes(w.cap) && xiIds.includes(w.vice) && w.cap !== w.vice,
      "captain " + nm(w.cap) + (xiIds.includes(w.cap) ? "" : " is not on the pitch") + " · vice " + nm(w.vice) + (xiIds.includes(w.vice) ? "" : " is not on the pitch") + (w.cap === w.vice ? " · captain and vice are the same player" : ""));
    const rest = ids.filter((i) => !xiIds.includes(i));
    chk("bench", bench.every((i) => rest.includes(i) && P[i] && P[i].p !== 1) && new Set(bench).size === bench.length &&
      (gk2 == null ? rest.every((i) => !P[i] || P[i].p !== 1) : rest.includes(gk2) && P[gk2] && P[gk2].p === 1) && bench.length + (gk2 != null ? 1 : 0) === rest.length,
      "bench " + bench.map(nm).join(",") + " · reserve GK " + (gk2 != null ? nm(gk2) : "none") + " · off the pitch " + rest.map(nm).join(","));
    const ins = ids.filter((i) => !prev.has(i)), outs = [...prev].filter((i) => !ids.includes(i));
    chk("transfer lists", sameSet(ins, Array.isArray(w.in) ? w.in : []) && sameSet(outs, Array.isArray(w.out) ? w.out : []),
      "squad difference in " + ins.map(nm).join(",") + " out " + outs.map(nm).join(",") + " · listed in " + (w.in || []).map(nm).join(",") + " out " + (w.out || []).map(nm).join(","));
    chk("held week", !w.held || ins.length === 0, "a held week with " + ins.length + " move(s)");
    const isFh = w.chip === "freehit";
    /* E-209: a free hit is a one-week loan, so its fifteen is not a purchase in the model's no-rebuy sense, and the players
       it leaves out come back the week after: neither side counts toward 'sold' */
    const rebought = isFh ? [] : ins.filter((i) => sold.has(i));
    chk("no rebuy", rebought.length === 0, "bought back after being sold inside the window: " + rebought.map(nm).join(","));
    if (!isFh) outs.forEach((i) => sold.add(i));
    const bankBefore = bank;
    /* the ledger, from the rules (Part N1): a wildcard or free-hit week spends nothing and adds nothing */
    const chipWeek = w.chip === "wildcard" || w.chip === "freehit";
    const moves = ins.length, used = chipWeek ? 0 : Math.min(ft, moves), hitCount = chipWeek ? 0 : Math.max(0, moves - ft);
    bank = r1(bank + sum(outs, sellOf) - sum(ins, buyOf));
    chk("bank", bank >= -1e-9 && near(bank, w.bank, BANK_TOL), "replayed " + bank.toFixed(1) + " vs the solver's " + w.bank + (bank < -1e-9 ? " · overspent" : ""));
    chk("free transfers", ft === w.ftBefore && used === w.used, "replayed before " + ft + " used " + used + " vs the solver's before " + w.ftBefore + " used " + w.used);
    chk("hits", hitCount === w.hits, "replayed " + hitCount + " hit(s) vs the solver's " + w.hits + " (moves " + moves + ", free " + ft + (chipWeek ? ", " + w.chip + " week" : "") + ")");
    chk("chip", w.chip == null || CHIP_NAMES.includes(w.chip), "unknown chip " + w.chip);
    if (w.chip) chipsSeen[w.chip] = (chipsSeen[w.chip] || 0) + 1;
    const capMul = w.chip === "3xc" ? 2 : 1;
    const epX = sum(xi, (p) => eng.ep(p, w.gw)) + (P[w.cap] ? eng.ep(P[w.cap], w.gw) * capMul : 0) +
      (w.chip === "bboost" ? sum(bench.concat(gk2 != null ? [gk2] : []).filter((i) => P[i]), (i) => eng.ep(P[i], w.gw)) : 0);
    chk("expected points", near(epX, w.ep, EP_TOL) && near(w.ep - HIT_POINTS * w.hits, w.epNet, EP_TOL),
      "re-derived " + epX.toFixed(2) + " vs the plan's " + w.ep + " · net " + w.epNet + " vs " + (w.ep - HIT_POINTS * w.hits).toFixed(2));
    const ftAfter = chipWeek ? ft : Math.max(1, Math.min(maxFt, ft - used + 1));
    replay.push({ gw: w.gw, chip: w.chip || null, ftBefore: ft, moves, used, hitCount, hits: HIT_POINTS * hitCount, bank, ftAfter });
    ft = ftAfter;
    /* E-209: the week after a free hit starts from the squad and the bank as they were before it */
    if (isFh) bank = bankBefore; else prev = new Set(ids);
    weeks.push({ gw: w.gw, checks: C });
  });

  /* the plan as a whole */
  const twice = Object.keys(chipsSeen).filter((c) => chipsSeen[c] > 1);
  planChecks.push({ name: "each chip is used at most once", ok: twice.length === 0, detail: twice.map((c) => c + " x" + chipsSeen[c]).join(", ") });
  // the manager's rules: set-1 chips are played before GW20, so none after GW19 (20 Oct 2026, E-179), and none before
  // GW13 (22 Oct 2026, E-181). Read from the plan's own weeks: the 20 Oct check read the replay rows, which carry no chip (E-183).
  const chipList = pl.weeks.filter((w) => w.chip).map((w) => w.chip + " GW" + w.gw).join(", ") || "no week";
  const lateChips = pl.weeks.filter((w) => w.chip && w.gw > RULES.last).map((w) => w.chip + " GW" + w.gw);
  planChecks.push({ name: "no set-1 chip is played after GW" + RULES.last + " (the manager's limit, E-179)", ok: lateChips.length === 0, detail: lateChips.join(", ") || "chips in " + chipList });
  const earlyChips = pl.weeks.filter((w) => w.chip && w.gw < RULES.from).map((w) => w.chip + " GW" + w.gw);
  planChecks.push({ name: "no chip is played before GW" + RULES.from + " (the manager's rule, E-181)", ok: earlyChips.length === 0, detail: earlyChips.join(", ") || "chips in " + chipList });
  { const fhOut = (Array.isArray(pf.freeHit) ? pf.freeHit : []).filter((f) => f.gw < RULES.from || f.gw > RULES.last).map((f) => "GW" + f.gw);
    planChecks.push({ name: "free-hit window: every priced free-hit week lies in GW" + RULES.from + "–" + RULES.last + " (E-181)", ok: fhOut.length === 0, detail: fhOut.join(", ") || (pf.freeHit || []).map((f) => f.gw).join(",") }); }
  const gws = pl.weeks.map((w) => w.gw), first = data.gw.next, last = eng.CFG.classicEnd;
  planChecks.push({ name: "the weeks run from the next deadline to the chip stop without a gap", ok: gws.length === last - first + 1 && gws.every((g, i) => g === first + i), detail: "weeks " + gws.join(",") + " · expected " + first + "–" + last });
  const tot = sum(pl.weeks, (w) => w.ep) - HIT_POINTS * sum(pl.weeks, (w) => w.hits);
  planChecks.push({ name: "the plan's total is the sum of its weeks' points less four per hit", ok: near(tot, pl.total, EP_TOL), detail: tot.toFixed(2) + " vs " + pl.total });
  /* free hit: priced against the kept plan, a week is free only if the plan plays no chip in it and does not play the
     free hit in any week (E-209) */
  {
    const fh = Array.isArray(pf.freeHit) ? pf.freeHit : [], bad = [], fhPlayed = pl.weeks.some((x) => x.chip === "freehit");
    fh.forEach((f) => {
      const w = pl.weeks.find((x) => x.gw === f.gw); if (!w) { bad.push("GW" + f.gw + ": no such week"); return; }
      if (f.free !== (!w.chip && !fhPlayed)) bad.push("GW" + f.gw + ": free " + f.free + " but the plan plays " + (w.chip || "no chip") + " there" + (fhPlayed ? " and the free hit elsewhere" : ""));
      const sq = (f.squad || []).map((i) => P[i]).filter(Boolean), cnt = { 1: 0, 2: 0, 3: 0, 4: 0 }, club = {}; sq.forEach((p) => { cnt[p.p]++; club[p.t] = (club[p.t] || 0) + 1; });
      if (sq.length !== SQUAD_SIZE || [1, 2, 3, 4].some((k) => cnt[k] !== SQUAD_SHAPE[k]) || Object.keys(club).some((t) => club[t] > clubLimit)) bad.push("GW" + f.gw + ": the free-hit squad is not a legal fifteen");
      const xi = (f.xi || []).map((i) => P[i]).filter(Boolean), xc = { 1: 0, 2: 0, 3: 0, 4: 0 }; xi.forEach((p) => xc[p.p]++);
      if (xi.length !== XI_SIZE || [1, 2, 3, 4].some((k) => xc[k] < XI_RANGE[k][0] || xc[k] > XI_RANGE[k][1]) || !(f.xi || []).every((i) => (f.squad || []).includes(i)) || !(f.xi || []).includes(f.cap)) bad.push("GW" + f.gw + ": the free-hit eleven is not legal");
      const budget = r1(sum(w.squad, sellOf) + w.bank), cost = r1(sum(f.squad || [], buyOf));
      if (!near(budget, f.budget, BANK_TOL) || !near(cost, f.cost, BANK_TOL) || cost > budget + 1e-9) bad.push("GW" + f.gw + ": budget " + budget + "/" + f.budget + " cost " + cost + "/" + f.cost);
      const fhEp = sum(xi, (p) => eng.ep(p, f.gw)) + (P[f.cap] ? eng.ep(P[f.cap], f.gw) : 0), base = sum(w.xi.map((i) => P[i]).filter(Boolean), (p) => eng.ep(p, f.gw)) + (P[w.cap] ? eng.ep(P[w.cap], f.gw) : 0);
      if (!near(fhEp - base, f.gain, EP_TOL)) bad.push("GW" + f.gw + ": gain " + (fhEp - base).toFixed(2) + " vs " + f.gain);
    });
    planChecks.push({ name: "free-hit weeks carry no other chip, and each priced free-hit squad is legal, affordable and re-derived (" + fh.length + " weeks)", ok: bad.length === 0, detail: bad.join(" · ") });
  }
  /* the replay block the interface reads must be what the rules give */
  {
    const rb = pf.replay, diffs = [];
    if (!rb || !Array.isArray(rb.weeks)) diffs.push("no replay block");
    else {
      if (rb.agrees !== true) diffs.push("agrees is " + rb.agrees);
      if (!Array.isArray(rb.differences) || rb.differences.length) diffs.push("differences " + JSON.stringify(rb.differences));
      if (rb.weeks.length !== replay.length) diffs.push("weeks " + rb.weeks.length + " vs " + replay.length);
      replay.forEach((r, i) => { const o = rb.weeks[i] || {}; ["gw", "ftBefore", "used", "hits", "moves", "hitCount", "ftAfter"].forEach((k) => { if (o[k] !== r[k]) diffs.push("GW" + r.gw + " " + k + " " + o[k] + " vs " + r[k]); }); if (!near(o.bank, r.bank, 1e-6)) diffs.push("GW" + r.gw + " bank " + o.bank + " vs " + r.bank); });
    }
    planChecks.push({ name: "the plan's replay block agrees with this suite's own replay of the rules, week for week", ok: diffs.length === 0, detail: diffs.slice(0, 6).join(" · ") });
  }
  return { weeks, plan: planChecks, replay };
}

/* ---------------------------------------------------------------- run it on the plan under test */
const RES = checkPlan(PF, DATA, M);
RES.weeks.forEach((wk) => {
  const bad = wk.checks.filter((c) => !c.ok), n = wk.checks.length;
  ok("GW" + wk.gw + " legal (" + (n - bad.length) + "/" + n + " rules)", bad.length === 0, bad.map((c) => c.name + ": " + c.detail).join("; "));
});
RES.plan.forEach((c) => ok(c.name, c.ok, c.detail));

/* solve quality — legality does not depend on these, and a short, time-limited smoke is not asked for them */
if (OPT.skipGap) {
  skip("the plan is proven close to the best possible (gap under " + GAP_MAX + ", §7.9)", "--skip-gap: a short, time-limited solve is asked to be legal, not to prove its gap (gap " + PF.plan.gap + ")");
  skip("the plan is at least as good as keeping the wildcard", "--skip-gap: two time-limited solves of different lengths are not comparable");
} else {
  ok("the plan is proven close to the best possible (gap under " + GAP_MAX + ", §7.9)", typeof PF.plan.gap === "number" && PF.plan.gap < GAP_MAX, "gap " + PF.plan.gap + (PF.plan.gapFrom ? " (certified by the " + PF.plan.gapFrom + ", the kept solve's own gap " + PF.plan.gapOwn + ")" : ""));
  /* E-128. The plan may claim a tighter proof than its own solve reached only if a solve of the SAME problem (same
     hash, same recorded parameters) proved a bound that supports it. So recompute the tightest bound from the raw solver
     files the plan names, and refuse a gap tighter than that bound allows, or a bound the raw files do not contain. */
  {
    const R = rawPeers(PF), peers = R.peers, floorGap = boundFloor(PF, peers);
    ok("the plan's gap is no tighter than the tightest bound the raw solves prove (E-128): " + (floorGap === null ? "no bound" : "floor " + floorGap.toFixed(5)),
      R.readable && gapSupported(PF, floorGap),
      "plan gap " + PF.plan.gap + " · floor from " + peers.map((x) => x.label).join(", ") + " " + (floorGap === null ? "none" : floorGap.toFixed(5)) + (R.readable ? "" : " · a raw solver file named by the plan is missing or was solved on other data"));
  }
  /* E-194: when the manager fixes the first week himself (pipeline/fixed_week.cjs, E-186), the like-for-like "keeping the
     wildcard" plan is the one solved from that same week (timing.never, stitched behind it). The unconstrained no-wildcard
     plan is still printed, so the price of his choice is shown, never hidden. */
  const FW = PF.plan.fixedWeek && PF.timing && PF.timing.never && typeof PF.timing.never.total === "number" ? PF.timing.never : null;
  const NW = FW || PF.noWildcard;
  ok("the plan is at least as good as keeping the wildcard", !NW || (!FW && !NW.ok) || PF.plan.total >= NW.total - WC_MARGIN,
    PF.plan.total + " vs " + (NW || {}).total + (FW ? " (the no-wildcard plan from the manager's fixed GW" + PF.plan.fixedWeek.gw + "; unconstrained " + (PF.noWildcard || {}).total + ", so his choice costs " + Math.round(100 * ((PF.noWildcard || {}).total - PF.plan.total)) / 100 + " to GW19 on the model)" : ""));
}

/* the timing scenarios, when the plan carries them. One function decides whether they are proven, so the check and its
   mutation run the same code (E-129). */
const timingProved = (T) => !!T && !!T.later && !!T.never && typeof T.later.gap === "number" && T.later.gap < GAP_MAX && typeof T.never.gap === "number" && T.never.gap < GAP_MAX;
if (PF.timing && PF.timing.now && PF.timing.later && PF.timing.never) {
  const T = PF.timing, wcOf = (r) => (r.weeks || []).filter((w) => w.chip === "wildcard").map((w) => w.gw);
  // E-179: under the manager's choice the kept plan is the GW19 wildcard plan (timing.latest), and 'now' is the solver's own
  const keptIsNow = PF.plan.managerChoice ? (!!T.latest && (T.freehit && T.freehit.best ? T.freehit.best.total : T.latest.total) === PF.plan.total && wcOf(PF.plan).join() === "19") : (T.now.total === PF.plan.total && T.now.obj === PF.plan.obj);
  ok("timing: 'now' is the kept plan (or, by the manager's choice, the GW19 wildcard plan is), 'later' plays the wildcard after the first week, 'never' plays none",
    keptIsNow && wcOf(T.later).every((g) => g > PF.plan.weeks[0].gw) && wcOf(T.never).length === 0,
    "now " + T.now.total + "/" + PF.plan.total + " · later wildcard " + wcOf(T.later).join(",") + " · never wildcard " + wcOf(T.never).join(","));
  /* E-206 (26 Nov 2026). Under the manager's rules (the never case keeps GW19 free of any chip, E-181) the plan of record
     must be his GW19 wildcard plan (E-179). On 26 Nov latest_wildcard.py refused once GW19 entered the solved window, and
     plan.cjs then kept the solver's GW13 wildcard plan with every check above still green. One function, so the check and
     its mutation run the same code. */
  const rulesOn = (TT) => !!TT && !!TT.never && !!TT.never.params && Array.isArray(TT.never.params.noChip) && TT.never.params.noChip.indexOf(19) >= 0;
  const choiceKept = (pf) => !rulesOn(pf.timing) || (pf.plan.managerChoice === "wildcard GW19" && wcOf(pf.plan).join() === "19");
  ok("E-206: under the manager's rules the plan of record is his GW19 wildcard plan, never the solver's own pick (E-179)",
    choiceKept(PF), "rules " + rulesOn(T) + " · choice " + PF.plan.managerChoice + " · plan wildcard " + wcOf(PF.plan).join(","));
  if (rulesOn(T)) {
    const mut = Object.assign({}, PF, { plan: Object.assign({}, T.now, { managerChoice: undefined }) });
    ok("E-206 mutation: the solver's own plan (wildcard GW" + wcOf(T.now).join(",") + ") kept as the plan of record goes red", !choiceKept(mut), "");
  }
  /* E-315 (31 Dec 2026). The window of the GW19 run is GW19 alone, so the solver's wildcard is the best fifteen for one match. When data/next_plan.json
     holds the fifteen decided for that gameweek and the weeks after it and says "pin", it is the plan of record's wildcard, and the week's own best
     stays on the file beside it, so the page prints one wildcard and says what the longer view gives up. One function for the check and its mutations. */
  const NPF = path.join(ROOT, "data", "next_plan.json"), NPJ = fs.existsSync(NPF) ? JSON.parse(fs.readFileSync(NPF, "utf8")) : null, idsOf = (a) => a.slice().sort((x, y) => x - y).join();
  const pinOf = (np, pf) => { const c = np && np.classic, w = (pf.plan.weeks || []).find((x) => x.chip === "wildcard"); return c && c.pin === true && w && w.gw === np.gw ? { fifteen: c.fifteen, week: w } : null; };
  const pinKept = (np, pf) => { const q = pinOf(np, pf), r = pf.timing && pf.timing.latest && pf.timing.latest.reshuffle; return !q || (idsOf(q.fifteen) === idsOf(q.week.squad) && !!r && !!r.pinned && typeof r.weekBest === "number" && r.weekBest >= q.week.ep - 0.005); };
  const pin0 = pinOf(NPJ, PF);
  ok("E-315: a wildcard fifteen decided for longer than its week is the plan of record's, with the week's own best kept beside it", pinKept(NPJ, PF),
    pin0 ? "GW" + NPJ.gw + " to GW" + NPJ.classic.to + " · " + PF.plan.total + " this week against " + ((PF.timing.latest.reshuffle || {}).weekBest) + " for the week's own best" : "nothing pinned for this plan's wildcard week");
  { const wc = (PF.plan.weeks || []).find((x) => x.chip === "wildcard"), np = wc ? { gw: wc.gw, classic: { pin: true, to: wc.gw, fifteen: wc.squad.slice(1).concat([-1]) } } : null;
    if (np) ok("E-315 mutation: a pinned fifteen the plan of record does not play goes red", !pinKept(np, PF), ""); }
  /* E-209 (30 Nov 2026). The manager's rule: "Wildcard needs to be take for gw19 ... The other chips should be taken in
     December but in the gw that maximises points scored." Under his rules, while the free hit is in hand and the month
     holding the first planned week has a week for it, the plan of record plays the free hit and any bench boost inside
     that month (no later than GW18, before the wildcard week) and the wildcard in GW19, and the free-hit week is the best
     of the weeks free_hit.py built (its total is the top candidate's). One function, so the check and its mutations run
     the same code; a second mutation feeds the replay a week after the free hit that keeps the free-hit fifteen. */
  const fhInHand = !(DATA.classic.chipsUsed || []).some((c) => c && c.name === "freehit" && c.gw <= M.CFG.classicEnd);
  const monthOf = (g) => ((DATA.gw && DATA.gw.phases) || []).find((x) => x && Number.isInteger(x.start) && Number.isInteger(x.stop) && x.start <= g && g <= x.stop) || null;
  const chipsKept = (pf) => {
    if (!rulesOn(pf.timing) || !fhInHand) return { ok: true, applies: false, why: "not applicable (rules " + rulesOn(pf.timing) + ", free hit in hand " + fhInHand + ")" };
    const ws = pf.plan.weeks, mo = monthOf(ws[0].gw);
    const open = mo ? ws.filter((w) => w.gw >= mo.start && w.gw <= mo.stop && w.gw >= RULES.from && w.gw < RULES.last).map((w) => w.gw) : [];
    if (!open.length) return { ok: true, applies: false, why: "no week of the month open to the free hit" };
    const fh = ws.filter((w) => w.chip === "freehit").map((w) => w.gw), bb = ws.filter((w) => w.chip === "bboost").map((w) => w.gw);
    const cands = pf.timing && pf.timing.freehit && Array.isArray(pf.timing.freehit.cands) ? pf.timing.freehit.cands : [];
    const top = cands.reduce((a, c) => (c && typeof c.total === "number" && c.total > a ? c.total : a), -Infinity);
    const why = fh.length !== 1 ? "the free hit is played " + fh.length + " times (" + fh.join(",") + ")"
      : open.indexOf(fh[0]) < 0 ? "free hit GW" + fh[0] + " is outside " + mo.name + " (open GW" + open.join(",") + ")"
      : bb.some((g) => open.indexOf(g) < 0) ? "bench boost GW" + bb.join(",") + " is outside " + mo.name
      : wcOf(pf.plan).join() !== "19" ? "the wildcard is in GW" + wcOf(pf.plan).join(",")
      : !(cands.length === open.length && near(pf.plan.total, top, 1e-6)) ? "the plan's " + pf.plan.total + " is not the best built week's " + top + " (" + cands.length + " of " + open.length + " weeks built)"
      : null;
    return { ok: !why, applies: true, why: why || "free hit GW" + fh[0] + ", bench boost GW" + (bb.join(",") || "none") + ", wildcard GW19 · best of " + cands.length + " built weeks" };
  };
  const ck = chipsKept(PF);
  ok("E-209: under the manager's rules the free hit and bench boost are played in their best " + ((monthOf(PF.plan.weeks[0].gw) || {}).name || "month") + " weeks and the wildcard in GW19", ck.ok, ck.why);
  /* the 30 Nov review: the free-hit block must have been built on this file's GW19 wildcard plan, or its "holding it" figure
     and its best week belong to another plan. One predicate, the check and its mutation. */
  const builtOn = (TT) => !TT.freehit || (!!TT.latest && !!TT.freehit.base && Math.abs(TT.freehit.base.total - TT.latest.total) < 0.005 &&
    JSON.stringify(TT.freehit.base.weeks) === JSON.stringify(TT.latest.weeks.map((w) => [w.gw, w.chip || null, w.squad])));
  if (T.freehit) {
    ok("E-209: the free-hit block was built on this file's GW19 wildcard plan (total and weeks)", builtOn(T), "base " + (T.freehit.base || {}).total + " · latest " + (T.latest || {}).total);
    const mb = JSON.parse(JSON.stringify(T)); mb.freehit.base.weeks[0][2] = mb.freehit.base.weeks[0][2].slice(1).concat([-1]);
    ok("E-209 mutation: a free-hit block built on another GW19 wildcard plan goes red", !builtOn(mb), "");
  }
  /* E-211 (30 Nov 2026): the free hit and the bench boost searched together. Every pair in the grid is built and proven
     (its re-solve and the plan it was built on under 0.01), and the plan of record's total is the grid's best. One predicate,
     run by the check and by its two mutations. */
  // the 30 Nov review: the grid must exist and be complete wherever the joint search applies (bench boost in hand, triple
  // captain spent, no fixed week, two or more open weeks); elsewhere the block must say why it was not run
  const usedSet1 = (DATA.classic.chipsUsed || []).filter((c) => c && c.gw <= M.CFG.classicEnd).map((c) => c.name);
  const pairsOk = (pf) => {
    const F = pf.timing && pf.timing.freehit;
    if (!F) return { ok: true, why: "no free-hit block in the file" };
    const open = Array.isArray(F.cands) ? F.cands.map((c) => c.gw) : [];
    const noFixed = !(Array.isArray(F.fixed) && F.fixed.length), bbUsed = usedSet1.indexOf("bboost") >= 0;
    const due = !bbUsed && usedSet1.indexOf("3xc") >= 0 && noFixed && open.length >= 2;
    /* E-237 (11 Dec 2026): with the bench boost played there is nothing to pair, but the free hit's own grid is still the plan's
       evidence. Every open week is built on the plan of record and proven, no row is pinned to a chip that is gone, and the
       plan is the best of them. Until then this state answered "not due" and the mutations below had nothing to bite on. */
    const fhOnly = !due && bbUsed && noFixed && open.length >= 1;
    if (!due && !fhOnly) return { ok: true, applies: false, why: "not due here" + (F.pinSkip ? " (" + F.pinSkip + ")" : "") };
    if (!Array.isArray(F.pairs) || !F.pairs.length || (due && F.pinned !== true)) return { ok: false, applies: true, why: due ? "the joint search was due (bench boost in hand, " + open.length + " open weeks) but the block carries no pair grid" : "the bench boost is played and " + open.length + " week(s) are open for the free hit, but the block carries no free-hit grid" };
    if (fhOnly && (F.pinned === true || F.pairs.some((x) => x.pin != null))) return { ok: false, applies: true, why: "the bench boost is already played, but the grid pins it to a week (" + F.pairs.filter((x) => x.pin != null).slice(0, 3).map((x) => "GW" + x.pin).join(", ") + ")" };
    const missing = [];
    if (due) open.forEach((b) => open.forEach((t) => { if (t !== b && !F.pairs.some((x) => x.ok && x.pin === b && x.gw === t)) missing.push("free hit GW" + t + " with the bench boost pinned to GW" + b); }));
    open.forEach((t) => { if (!F.pairs.some((x) => x.ok && x.base === "latest" && x.gw === t)) missing.push("free hit GW" + t + " on the plan of record"); });
    if (missing.length) return { ok: false, applies: true, why: missing.length + " pair(s) missing: " + missing.slice(0, 3).join("; ") };
    const bad = F.pairs.filter((x) => !x.ok || !(typeof x.gap === "number" && x.gap < 0.01) || (x.baseGap != null && !(x.baseGap < 0.01)));
    const top = F.pairs.filter((x) => x.ok).reduce((a, x) => (x.total > a ? x.total : a), -Infinity);
    const why = F.pairsComplete === false || bad.length ? bad.length + " pair(s) not built or not proven: " + bad.slice(0, 3).map((x) => "free hit GW" + x.gw + " on " + x.base + (x.why ? " (" + String(x.why).slice(0, 80) + ")" : " gap " + x.gap + "/" + x.baseGap)).join("; ")
      : !near(pf.plan.total, top, 1e-6) ? "the plan's " + pf.plan.total + " is not the best pair's " + top : null;
    return { ok: !why, applies: true, why: why || F.pairs.length + (due ? " pairs" : " free-hit weeks (the bench boost is played)") + " built and proven, best " + top };
  };
  if (T.freehit) {
    const pk = pairsOk(PF);
    ok("E-211: the free hit and bench boost weeks were searched together, every pair built and proven, and the plan is the best pair", pk.ok, pk.why);
    // E-237: a mutation is asserted where the rule applies (the joint search, or the free hit's own grid once the bench boost
    // is played); where it does not (a fixed week, the triple captain in hand) it is named as skipped, never reported red or green
    if (Array.isArray(T.freehit.pairs) && T.freehit.pairs.length && !pk.applies) skip("E-211 mutations (a pair proven only to 5%; a pair better than the plan)", "the rule does not apply to this file: " + pk.why);
    if (Array.isArray(T.freehit.pairs) && T.freehit.pairs.length && pk.applies) {
      const m1 = JSON.parse(JSON.stringify(PF)); m1.timing.freehit.pairs[0].gap = 0.05;
      ok("E-211 mutation: a pair proven only to 5% goes red", !pairsOk(m1).ok, pairsOk(m1).why);
      const m2 = JSON.parse(JSON.stringify(PF)); m2.timing.freehit.pairs.push(Object.assign({}, m2.timing.freehit.pairs[0], { total: PF.plan.total + 1 }));
      ok("E-211 mutation: a pair better than the plan of record goes red", !pairsOk(m2).ok, pairsOk(m2).why);
      if (T.freehit.pinned === true) {
        const m3 = JSON.parse(JSON.stringify(PF)); const i3 = m3.timing.freehit.pairs.findIndex((x) => x.pin != null); m3.timing.freehit.pairs.splice(i3, 1);
        ok("E-211 mutation: a grid missing one pinned pair goes red", !pairsOk(m3).ok, pairsOk(m3).why);
        const m4 = JSON.parse(JSON.stringify(PF)); m4.timing.freehit.pairs = []; m4.timing.freehit.pinned = false; m4.timing.freehit.pinSkip = null;
        ok("E-211 mutation: no pair grid where the joint search was due goes red", !pairsOk(m4).ok, pairsOk(m4).why);
      } else if (usedSet1.indexOf("bboost") >= 0) {   // E-237: the free hit's own grid, the bench boost gone
        const m5 = JSON.parse(JSON.stringify(PF)); const i5 = m5.timing.freehit.pairs.findIndex((x) => x.ok && x.base === "latest"); m5.timing.freehit.pairs.splice(i5, 1);
        ok("E-237 mutation: a free-hit grid missing one open week goes red", !pairsOk(m5).ok, pairsOk(m5).why);
        const m6 = JSON.parse(JSON.stringify(PF)); m6.timing.freehit.pairs[0].pin = m6.timing.freehit.pairs[0].gw + 1;
        ok("E-237 mutation: a row pinning the bench boost after it is played goes red", !pairsOk(m6).ok, pairsOk(m6).why);
        const m7 = JSON.parse(JSON.stringify(PF)); m7.timing.freehit.pairs = [];
        ok("E-237 mutation: no free-hit grid with the bench boost played and a week open goes red", !pairsOk(m7).ok, pairsOk(m7).why);
      }
    }
  }
  if (ck.applies && T.latest) {   // the 30 Nov review: never asserted where the check does not apply (the GW19 run)
    const held = chipsKept(Object.assign({}, PF, { plan: Object.assign({}, T.latest, { total: T.latest.total }) }));
    ok("E-209 mutation: the GW19 wildcard plan still holding the free hit, kept as the plan of record, goes red", !held.ok, held.why);
    const k = PF.plan.weeks.findIndex((w) => w.chip === "freehit");
    if (k >= 0 && k + 1 < PF.plan.weeks.length) {
      const mk = JSON.parse(JSON.stringify(PF)), nx = mk.plan.weeks[k + 1];
      nx.squad = mk.plan.weeks[k].squad.slice(); nx.in = []; nx.out = []; nx.xi = mk.plan.weeks[k].xi.slice(); nx.bench = mk.plan.weeks[k].bench.slice(); nx.gk2 = mk.plan.weeks[k].gk2; nx.cap = mk.plan.weeks[k].cap; nx.vice = mk.plan.weeks[k].vice;
      const wk = checkPlan(mk, DATA, M).weeks.find((x) => x.gw === nx.gw), lists = wk && wk.checks.find((c) => c.name === "transfer lists");
      ok("E-209 mutation: GW" + nx.gw + " keeping the free-hit fifteen (no revert) goes red on 'transfer lists'", !!lists && !lists.ok, lists ? lists.detail.slice(0, 160) : "no check");
    }
  }
  /* E-129. The timing verdict compares three solves, so each must carry its own proof: a scenario stopped by the
     240 s clock at 6% or 11% (the 28 Sep refresh: 5.8% and 11.3%, on problems that prove to 0.4% in 250 to 430 s) makes
     the verdict a comparison of noise. The kept plan ('now') is held by the certified-gap check above; 'later' and 'never'
     are held here to the same ceiling. */
  if (!OPT.skipGap) {
    ok("timing: 'later' and 'never' are each proven within the " + GAP_MAX + " ceiling (E-129) — later " + T.later.gap + ", never " + T.never.gap,
      timingProved(T), "later " + T.later.gap + " · never " + T.never.gap + " — re-solve the loose one: python3 pipeline/solve_scenario.py <later|never> 900 --gap 0.001");
  }
}

/* The wildcard as late as the rules allow (pipeline/latest_wildcard.py). Present only when the build made it. It is the proven
   "never" plan to the week before the last with the wildcard played in the last week, so it is held to what that means:
   one wildcard, in the last week before set one expires; every earlier week exactly the never plan's; every week legal
   under the full rule replay (chips once, bank, free transfers, hits, points re-derived from the engine); and nobody
   bought back who was sold earlier in the window. It carries no gap: it is built, not solved, and says so. One function,
   so the checks and their mutations run the same code. */
function latestVerdict(pf, data, eng) {
  const T = pf.timing, L = T && T.latest, N = T && T.never;
  if (!L) return null;
  const out = [], last = eng.CFG.classicEnd, wcOf = (r) => (r && r.weeks ? r.weeks : []).filter((w) => w.chip === "wildcard").map((w) => w.gw);
  out.push({ name: "timing: 'latest' is marked constructed, plays exactly one wildcard, in GW" + last + " (the last deadline before set one expires), and carries no gap of its own",
    ok: !!L.ok && L.constructed === true && wcOf(L).length === 1 && wcOf(L)[0] === last && L.gap === undefined, detail: "constructed " + L.constructed + " · wildcard weeks " + wcOf(L).join(",") + " · gap " + L.gap });
  const same = !!N && Array.isArray(N.weeks) && Array.isArray(L.weeks) && L.weeks.length === N.weeks.length &&
    L.weeks.slice(0, -1).every((w, i) => JSON.stringify(w.squad) === JSON.stringify(N.weeks[i].squad) && w.chip === N.weeks[i].chip && w.bank === N.weeks[i].bank && w.epNet === N.weeks[i].epNet);
  out.push({ name: "timing: every week of 'latest' before the last is the proven 'never' plan's own (squad, chip, bank, points)", ok: same, detail: same ? "" : "a week differs from the never plan, or the never plan is missing" });
  if (Array.isArray(L.weeks) && L.weeks.length) {
    const R = checkPlan({ plan: L, freeHit: [], replay: null }, data, eng), bad = [];
    R.weeks.forEach((w) => w.checks.filter((c) => !c.ok).forEach((c) => bad.push("GW" + w.gw + " " + c.name + ": " + c.detail)));
    R.plan.filter((c) => !c.ok && !/^free-hit weeks|replay block/.test(c.name)).forEach((c) => bad.push(c.name + ": " + c.detail));
    out.push({ name: "timing: every week of 'latest' is legal under the full rule replay (" + L.weeks.length + " weeks: chips once, bank, free transfers, hits, points re-derived, no rebuy)", ok: bad.length === 0, detail: bad.slice(0, 3).join(" | ") });
    const tot = Math.round(L.weeks.reduce((a, w) => a + (w.epNet || 0), 0) * 100) / 100;
    out.push({ name: "timing: the total of 'latest' is the sum of its weeks, and it is not below the 'never' plan it was built from", ok: Math.abs(tot - L.total) < 0.011 && !!N && L.total >= N.total - 1e-9, detail: "weeks sum " + tot + " · total " + L.total + " · never " + (N && N.total) });
  } else out.push({ name: "timing: 'latest' has weeks to replay", ok: false, detail: "none" });
  return out;
}
{
  const lv = latestVerdict(PF, DATA, M);
  if (lv) lv.forEach((c) => ok(c.name, c.ok, c.detail));
}

/* E-220 (30 Nov 2026): Wildcard 1 now with the free hit and bench boost in their best December pair (timing.nowFh, folded by
   plan.cjs from free_hit.py's FH_BASE=now search), the juxtaposition beside the plan of record. Its rules: it replays legal
   under the full rule replay; it plays one wildcard, in the first planned week, on timing.now's own wildcard fifteen; the
   free hit and the bench boost fall in the month it was built for; its total is the sum of its weeks; the pair grid is built
   on timing.now (base "now"), complete over every open week, every pair proven, and its total is the best pair's. One
   function, so the checks and their mutations run the same code. */
function nowFhVerdict(pf, data, eng) {
  const T = pf.timing, F = T && T.nowFh, N = T && T.now;
  if (!F) return null;
  const out = [], first = Array.isArray(F.weeks) && F.weeks.length ? F.weeks[0].gw : null;
  const wcs = (F.weeks || []).filter((w) => w.chip === "wildcard").map((w) => w.gw), fh = (F.weeks || []).filter((w) => w.chip === "freehit").map((w) => w.gw), bb = (F.weeks || []).filter((w) => w.chip === "bboost").map((w) => w.gw);
  out.push({ name: "E-220: 'nowFh' plays exactly one wildcard, in the first planned week (GW" + first + "), on timing.now's own wildcard fifteen",
    ok: wcs.length === 1 && wcs[0] === first && F.wcGw === first && !!N && Array.isArray(N.weeks) && N.weeks[0] && N.weeks[0].chip === "wildcard" && JSON.stringify(N.weeks[0].squad) === JSON.stringify(F.weeks[0].squad),
    detail: "wildcard weeks " + wcs.join(",") + " · timing.now week 1 " + (N && N.weeks && N.weeks[0] ? N.weeks[0].chip : "none") });
  const mo = F.month || {};
  out.push({ name: "E-220: 'nowFh' plays the free hit and the bench boost once each, inside " + (mo.name || "the month") + " (GW" + mo.start + "–" + mo.stop + ")",
    ok: fh.length === 1 && fh[0] >= mo.start && fh[0] <= mo.stop && fh[0] === F.fhGw && bb.length <= 1 && (bb.length === 0 || (bb[0] >= mo.start && bb[0] <= mo.stop)),
    detail: "free hit " + fh.join(",") + " · bench boost " + bb.join(",") });
  if (Array.isArray(F.weeks) && F.weeks.length) {
    const R = checkPlan({ plan: F, freeHit: [], replay: null }, data, eng), bad = [];
    R.weeks.forEach((w) => w.checks.filter((c) => !c.ok).forEach((c) => bad.push("GW" + w.gw + " " + c.name + ": " + c.detail)));
    R.plan.filter((c) => !c.ok && !/^free-hit weeks|replay block/.test(c.name)).forEach((c) => bad.push(c.name + ": " + c.detail));
    out.push({ name: "E-220: every week of 'nowFh' is legal under the full rule replay (" + F.weeks.length + " weeks: chips once, bank, free transfers, hits, the free-hit revert, points re-derived, no rebuy)", ok: bad.length === 0, detail: bad.slice(0, 3).join(" | ") });
    const tot = Math.round(F.weeks.reduce((a, w) => a + (w.epNet || 0), 0) * 100) / 100;
    out.push({ name: "E-220: the total of 'nowFh' is the sum of its weeks", ok: Math.abs(tot - F.total) < 0.011, detail: "weeks sum " + tot + " · total " + F.total });
  } else out.push({ name: "E-220: 'nowFh' has weeks to replay", ok: false, detail: "none" });
  const pairs = Array.isArray(F.pairs) ? F.pairs : [], open = Array.isArray(F.cands) ? F.cands.map((c) => c.gw) : [];
  const missing = [];
  open.forEach((t) => { if (!pairs.some((x) => x.ok && x.base === "now" && x.gw === t)) missing.push("free hit GW" + t + " on Wildcard 1 now"); });
  if (F.pinned === true) open.forEach((b) => open.forEach((t) => { if (t !== b && !pairs.some((x) => x.ok && x.pin === b && x.gw === t)) missing.push("free hit GW" + t + " with the bench boost pinned to GW" + b); }));
  const badP = pairs.filter((x) => !x.ok || !(typeof x.gap === "number" && x.gap < 0.01) || (x.baseGap != null && !(x.baseGap < 0.01)));
  const top = pairs.filter((x) => x.ok).reduce((a, x) => (x.total > a ? x.total : a), -Infinity);
  out.push({ name: "E-220: the Wildcard 1 now grid is built on timing.now, complete over every open week of the month, every pair proven, and 'nowFh' is the best pair",
    ok: open.length > 0 && !missing.length && !badP.length && F.pairsComplete !== false && Math.abs(F.total - top) < 1e-6 && !!F.base && !!N && Math.abs(F.base.total - N.total) < 0.005,
    detail: missing.length ? missing.length + " missing: " + missing.slice(0, 2).join("; ") : badP.length ? badP.length + " not proven" : "best " + top + " · nowFh " + F.total + " · base " + (F.base && F.base.total) + " vs now " + (N && N.total) });
  return out;
}
{
  const nv = nowFhVerdict(PF, DATA, M);
  if (nv) {
    nv.forEach((c) => ok(c.name, c.ok, c.detail));
    const red = (pf) => nowFhVerdict(pf, DATA, M).filter((c) => !c.ok).map((c) => c.name.slice(0, 60));
    const m1 = JSON.parse(JSON.stringify(PF)); const w19 = m1.timing.nowFh.weeks[m1.timing.nowFh.weeks.length - 1]; w19.chip = "wildcard";
    ok("E-220 mutation: a second wildcard in 'nowFh' goes red", red(m1).length > 0, red(m1).join("; "));
    const m2 = JSON.parse(JSON.stringify(PF)); m2.timing.nowFh.pairs.push(Object.assign({}, m2.timing.nowFh.pairs.find((x) => x.ok), { total: PF.timing.nowFh.total + 1 }));
    ok("E-220 mutation: a pair better than 'nowFh' goes red", red(m2).length > 0, red(m2).join("; "));
    const m3 = JSON.parse(JSON.stringify(PF)); m3.timing.nowFh.weeks[0].squad = m3.timing.nowFh.weeks[0].squad.slice().reverse().slice(1).concat([m3.timing.nowFh.weeks[0].squad[0]]);
    m3.timing.nowFh.weeks[0].squad[0] = (PF.timing.nowFh.weeks[1].out || [])[0] || m3.timing.nowFh.weeks[0].squad[0] + 100000;
    ok("E-220 mutation: a wildcard fifteen that is not timing.now's goes red", red(m3).length > 0, red(m3).join("; "));
    const m4 = JSON.parse(JSON.stringify(PF)); m4.timing.nowFh.total += 2;
    ok("E-220 mutation: a total that is not the sum of its weeks goes red", red(m4).length > 0, red(m4).join("; "));
    const m5 = JSON.parse(JSON.stringify(PF)); const i5 = m5.timing.nowFh.pairs.findIndex((x) => x.base === "now"); if (i5 >= 0) m5.timing.nowFh.pairs.splice(i5, 1);
    ok("E-220 mutation: a grid missing a free-hit week on Wildcard 1 now goes red", i5 >= 0 && red(m5).length > 0, red(m5).join("; "));
  } else ok("E-220: the plan file carries no 'nowFh' (Wildcard 1 now was not built for this data); nothing to check", true, "absent");
}

/* E-233 (4 Dec 2026): Bench Boost now (timing.bbNow, folded by plan.cjs from free_hit.py's bbFirst), shown beside the plan of
   record as the best of the gameweek. Its rules: it is absent when the plan of record already plays the bench boost in its
   first week; it plays the bench boost once, in the first planned week, the free hit once inside the month and the wildcard
   once in the plan of record's wildcard week; it replays legal under the full rule replay; its total is the sum of its weeks
   and is the best proven pair of the grid that plays the bench boost in that week; and the horizons table carries it as the
   candidate "bbnow" with its own first week and totals. One function, so the checks and their mutations run the same code. */
function bbNowVerdict(pf) {
  const T = pf.timing, F = T && T.bbNow, PL = pf.plan, H = pf.horizons;
  if (!F) return null;
  const out = [], ws = Array.isArray(F.weeks) ? F.weeks : [], first = ws.length ? ws[0].gw : null;
  const gwOf = (chip, list) => list.filter((w) => w.chip === chip).map((w) => w.gw);
  const bb = gwOf("bboost", ws), fh = gwOf("freehit", ws), wc = gwOf("wildcard", ws), planWc = gwOf("wildcard", PL.weeks || []), planBb = gwOf("bboost", PL.weeks || []);
  const mo = (T.freehit && T.freehit.month) || {};
  out.push({ name: "E-233: 'bbNow' plays the bench boost once, in the first planned week (GW" + first + "), and the plan of record does not",
    ok: bb.length === 1 && bb[0] === first && F.bbGw === first && planBb.indexOf(first) < 0 && ws.length === (PL.weeks || []).length && ws.every((w, i) => w.gw === PL.weeks[i].gw),
    detail: "bench boost " + bb.join(",") + " · the plan's " + planBb.join(",") });
  out.push({ name: "E-233: 'bbNow' plays the free hit once inside " + (mo.name || "the month") + " and the wildcard once, in the plan of record's week",
    ok: fh.length === 1 && fh[0] === F.fhGw && fh[0] >= mo.start && fh[0] <= mo.stop && wc.length === 1 && planWc.length === 1 && wc[0] === planWc[0] && F.wcGw === wc[0],
    detail: "free hit " + fh.join(",") + " · wildcard " + wc.join(",") + " against the plan's " + planWc.join(",") });
  if (ws.length) {
    const R = checkPlan({ plan: F, freeHit: [], replay: null }, DATA, M), bad = [];
    R.weeks.forEach((w) => w.checks.filter((c) => !c.ok).forEach((c) => bad.push("GW" + w.gw + " " + c.name + ": " + c.detail)));
    R.plan.filter((c) => !c.ok && !/^free-hit weeks|replay block/.test(c.name)).forEach((c) => bad.push(c.name + ": " + c.detail));
    out.push({ name: "E-233: every week of 'bbNow' is legal under the full rule replay (" + ws.length + " weeks)", ok: bad.length === 0, detail: bad.slice(0, 3).join(" | ") });
    const tot = Math.round(ws.reduce((a, w) => a + (w.epNet || 0), 0) * 100) / 100;
    out.push({ name: "E-233: the total of 'bbNow' is the sum of its weeks", ok: Math.abs(tot - F.total) < 0.011, detail: "weeks sum " + tot + " · total " + F.total });
  } else out.push({ name: "E-233: 'bbNow' has weeks to replay", ok: false, detail: "none" });
  const proven = (x) => typeof x.gap === "number" && x.gap < 0.01 && (x.baseGap == null || (typeof x.baseGap === "number" && x.baseGap < 0.01));
  const pairs = T.freehit && Array.isArray(T.freehit.pairs) ? T.freehit.pairs.filter((x) => x.ok && x.bbGw === first && proven(x)) : [];
  const top = pairs.reduce((a, x) => (x.total > a ? x.total : a), -Infinity);
  out.push({ name: "E-233: 'bbNow' is the best proven pair of the grid with the bench boost in GW" + first + " (" + pairs.length + " such pairs), and its own two proofs are under 1%",
    ok: pairs.length > 0 && Math.abs(F.total - top) < 1e-6 && typeof F.gap === "number" && F.gap < 0.01 && !!F.proof && F.proof.gap < 0.01 && (!F.baseProof || F.baseProof.gap < 0.01),
    detail: "best " + top + " · bbNow " + F.total + " · gap " + F.gap });
  const c = H && Array.isArray(H.candidates) ? H.candidates.find((x) => x.key === "bbnow") : null;
  const topGw = H && Array.isArray(H.candidates) ? H.candidates.reduce((a, x) => (x.score && x.score.gameweek > a ? x.score.gameweek : a), -Infinity) : null;
  const bestGw = H && H.best && Array.isArray(H.candidates) ? H.candidates.find((x) => x.key === H.best.gameweek) : null;
  out.push({ name: "E-233: the horizons table carries it as the candidate 'bbnow' (its own first week and totals), and the best of the gameweek is the highest gameweek score of any candidate",
    ok: !H || (!!c && c.first && c.first.chip === "bboost" && c.first.gw === first && Math.abs(c.score.season - F.total) < 0.011 && Math.abs(c.score.gameweek - ws[0].epNet) < 0.011 &&
      JSON.stringify(c.first.in) === JSON.stringify(ws[0].in) && JSON.stringify(c.first.out) === JSON.stringify(ws[0].out) && !!bestGw && Math.abs(bestGw.score.gameweek - topGw) < 1e-6),
    detail: c ? "candidate " + c.score.gameweek + " / " + c.score.season + " · best of the gameweek " + (bestGw ? bestGw.key + " " + bestGw.score.gameweek : "none") + " · highest " + topGw : "no such candidate" });
  return out;
}
{
  const bv = bbNowVerdict(PF);
  if (bv) {
    bv.forEach((c) => ok(c.name, c.ok, c.detail));
    const red = (pf) => (bbNowVerdict(pf) || [{ ok: false, name: "absent" }]).filter((c) => !c.ok).map((c) => c.name.slice(0, 60));
    const m1 = JSON.parse(JSON.stringify(PF)); m1.timing.bbNow.weeks[0].chip = null; const k1 = m1.timing.bbNow.weeks.findIndex((w) => !w.chip && w.gw !== m1.timing.bbNow.weeks[0].gw); m1.timing.bbNow.weeks[k1].chip = "bboost";
    ok("E-233 mutation: the bench boost moved out of the first week goes red", k1 > 0 && red(m1).length > 0, red(m1).join("; "));
    const m2 = JSON.parse(JSON.stringify(PF)); m2.timing.bbNow.total += 2;
    ok("E-233 mutation: a total that is not the sum of the weeks goes red", red(m2).length > 0, red(m2).join("; "));
    const m3 = JSON.parse(JSON.stringify(PF)); m3.timing.freehit.pairs.push(Object.assign({}, m3.timing.freehit.pairs.find((x) => x.ok && x.bbGw === PF.timing.bbNow.bbGw), { total: PF.timing.bbNow.total + 1 }));
    ok("E-233 mutation: a better pair with the bench boost in that week goes red", red(m3).length > 0, red(m3).join("; "));
    const m4 = JSON.parse(JSON.stringify(PF)); m4.timing.bbNow.weeks[0].squad[0] = (PF.timing.bbNow.weeks[0].out || [])[0] || m4.timing.bbNow.weeks[0].squad[0] + 100000;
    ok("E-233 mutation: a first week that fields the player it sold goes red", red(m4).length > 0, red(m4).join("; "));
    const m5 = JSON.parse(JSON.stringify(PF)); if (m5.horizons) { const c5 = m5.horizons.candidates.find((x) => x.key === "bbnow"); if (c5) c5.score.gameweek -= 5; }
    ok("E-233 mutation: a 'bbnow' candidate scored off its own first week goes red", !PF.horizons || red(m5).length > 0, red(m5).join("; "));
    const m6 = JSON.parse(JSON.stringify(PF)); m6.plan.weeks[0].chip = "bboost";
    ok("E-233 mutation: 'bbNow' kept beside a plan that already plays the bench boost that week goes red", red(m6).length > 0, red(m6).join("; "));
    const m7 = JSON.parse(JSON.stringify(PF)); m7.timing.bbNow.proof.gap = 0.02; m7.timing.bbNow.gap = 0.02;
    ok("E-233 mutation: a 'bbNow' whose own re-solve is not proven goes red", red(m7).length > 0, red(m7).join("; "));
  } else {
    const first = PF.plan.weeks[0], bbFirstPairs = PF.timing && PF.timing.freehit && Array.isArray(PF.timing.freehit.pairs) ? PF.timing.freehit.pairs.filter((x) => x.ok && x.bbGw === first.gw) : [];
    ok("E-233: the plan file carries no 'bbNow' (the plan plays the bench boost in its first week, or no pair with it there was built); nothing to check", true, first.chip === "bboost" ? "the plan's own" : bbFirstPairs.length + " such pairs in the grid");
  }
}

/* E-230 / E-233 / E-234 (4 Dec 2026): every solve the plan of record and its shown alternatives rest on asks for a 0.1% proof
   (pipeline/solve.py PROOF_GAP, passed at each call: classic() and one_week_best() are the reference region checked above,
   their own defaults untouched), and a solve that reports Optimal has met it. One that stopped on its clock is held only to
   GAP_MAX, as before, and is named. E-234: plan.cjs keeps each solve's status beside its gap (it used to drop it, so most
   records read as "stopped on time" and were held only to 3%), a record built from several solves is Optimal only when
   every part is, and every record that carries a gap is walked: the plan and its parts, the timing cases, the no-wildcard
   plan, the horizon lenses, Bench Boost now and Wildcard 1 now with their parts and grids, and the free-hit grid with each
   pair's pinned base. A record with a gap and no status is named as unchecked; on a plan the current chain wrote that is
   itself a failure. The source check reads the call sites, so a tolerance put back is caught on a block solved before. */
function proofVerdict(pf) {
  const T = pf.timing || {}, recs = [];
  const add = (name, o, gapKey, statusKey) => {
    const g = o && typeof o === "object" ? o[gapKey || "gap"] : undefined, st = o && typeof o === "object" ? o[statusKey || "status"] : undefined;
    if (typeof g !== "number") return;
    const cls = st === undefined || st === null ? "unchecked" : (/Optimal/.test(String(st)) || g === 0 ? "optimal" : "timed");
    recs.push({ name, gap: g, cls });
  };
  const grid = (label, G) => {
    if (!G || typeof G !== "object") return;
    (G.cands || []).forEach((x) => add(label + " candidate FH GW" + x.gw + " / " + x.base, x));
    (G.pairs || []).filter((x) => x && x.ok).forEach((x) => { add(label + " pair FH GW" + x.gw + " / " + x.base, x); if (typeof x.baseGap === "number") add(label + " pair FH GW" + x.gw + " / " + x.base + ", its pinned base", x, "baseGap", "baseStatus"); });
  };
  add("the plan of record", pf.plan); add("the plan of record's re-solve", pf.plan && pf.plan.proof); add("the pinned plan it was built on", pf.plan && pf.plan.baseProof);
  add("the no-wildcard plan", pf.noWildcard);
  ["now", "later", "never"].forEach((k) => add("timing." + k, T[k]));
  ["bbNow", "nowFh"].forEach((k) => { if (T[k]) { add("timing." + k, T[k]); add("timing." + k + " re-solve", T[k].proof); add("timing." + k + " base", T[k].baseProof); if (k === "nowFh") grid("timing.nowFh", T[k]); } });
  if (T.freehit) { add("the free-hit grid's best", T.freehit.best && T.freehit.best.proof); add("the free-hit grid's best, its pinned base", T.freehit.best && T.freehit.best.baseProof); grid("the free-hit grid", T.freehit); }
  const L = pf.horizons && pf.horizons.lenses ? pf.horizons.lenses : {};
  Object.keys(L).forEach((k) => add("the " + k + " lens", L[k]));
  const loose = recs.filter((r) => r.cls === "optimal" && r.gap > 0.001 + 1e-9), timed = recs.filter((r) => r.cls === "timed"), tooLoose = timed.filter((r) => !(r.gap < GAP_MAX));
  const unchecked = recs.filter((r) => r.cls === "unchecked"), bad = loose.concat(tooLoose);
  const verdict = { name: "E-233/E-234: every solve that reports Optimal is proven within 0.1% (" + recs.length + " records; " + timed.length + " stopped on their clock, held to " + GAP_MAX + "; " + unchecked.length + " with no status)",
    ok: recs.length > 0 && bad.length === 0, bad: bad.map((r) => r.name),
    detail: bad.slice(0, 4).map((r) => r.name + " " + r.gap).join("; ") || ((timed.length ? "on their clock: " + timed.map((r) => r.name).join(", ") + ". " : "") + "all within 0.1%") };
  const status = { name: "E-234: every solve record the chain writes carries its status beside its gap (" + recs.length + " records)", ok: recs.length > 0 && unchecked.length === 0,
    bad: unchecked.map((r) => r.name), detail: unchecked.slice(0, 4).map((r) => r.name).join("; ") + (unchecked.length > 4 ? " and " + (unchecked.length - 4) + " more" : "") };
  return { verdict, status, recs };
}
{
  const fs_ = require("fs"), path_ = require("path"), PIPE = path_.join(__dirname, "..", "pipeline");
  const src = (f) => { try { return fs_.readFileSync(path_.join(PIPE, f), "utf8"); } catch (e) { return ""; } };
  const sp = src("solve.py"), fh = src("free_hit.py"), hz = src("horizons.py"), fc = src("fullchain.sh"), lw = src("latest_wildcard.py"), ss = src("solve_scenario.py");
  const calls = [["solve.py PROOF_GAP is 0.001", /^PROOF_GAP = 0\.001\s*$/m.test(sp)],
    ["the plan of record's solve passes it", /plan = classic\(time_limit=TL, gap=PROOF_GAP\)/.test(sp)], ["the no-wildcard solve passes it", /nowc = classic\(time_limit=int\(TL \* 0\.7\), gap=PROOF_GAP,/.test(sp)],
    ["chip_timing defaults to it", /def chip_timing\(TL=\d+, gap=PROOF_GAP/.test(sp)], ["later() defaults to it", /def later\(TL=\d+, gap=PROOF_GAP/.test(sp)],
    ["solve.py's free-hit lens passes it to one_week_best", /one_week_best\(t, round\(sell_value, 1\), gap=PROOF_GAP\)/.test(sp)],
    ["free_hit.py takes it", /^GAP = solve\.PROOF_GAP/m.test(fh)], ["free_hit.py's free-hit week passes it to one_week_best", /one_week_best\(ti, budget, gap=solve\.PROOF_GAP\)/.test(fh)],
    ["free_hit.py's pinned and re-solve calls carry its GAP", /% \(TL, GAP\)/.test(fh) && /"--gap", str\(GAP\)/.test(fh)],
    ["latest_wildcard.py's GW19 fifteen passes it", /one_week_best\(tl, budget, gap=solve\.PROOF_GAP\)/.test(lw)], ["latest_wildcard.py's held weeks pass it", /one_week_best\(t2, 1000\.0, gap=solve\.PROOF_GAP\)/.test(lw)],
    ["solve_scenario.py defaults to it", /else solve\.PROOF_GAP/.test(ss)],
    ["horizons.py defaults to it", /arg\("--gap", str\(solve\.PROOF_GAP\)\)/.test(hz)], ["the chain's three scenario solves ask exactly 0.001", (fc.match(/solve_scenario\.py (now|later|never) \d+ --gap 0\.001(?=\s|$)/gm) || []).length === 3]];
  /* E-261 (22 Dec 2026): every planned week fields the best legal eleven of its own fifteen (pipeline/polish.py). Read here by
     trying every formation on the engine's own points, never through the pipeline's code. A bench boost week scores all fifteen
     and a week he fixed is his own. */
  {
    const name = "E-261: every planned week of the plan of record and the wildcard cases fields the best eleven its own fifteen can";
    if (OPT.skipGap || OPT.golden) skip(name, OPT.golden ? "the v109 reference plan was solved before the step existed" : "--skip-gap: a short solve is asked to be legal, and the step is the chain's");
    else {
      const e3 = (p, g) => Math.round(M.ep(p, g) * 1000) / 1000;   // the solver's own input: points to three decimals (pipeline/export.js)
      const exempt = (w, fx) => w.chip === "bboost" || !!(fx && w.gw >= fx.gw && w.gw <= (fx.lastGw || fx.gw));
      const best = (sq, g, mul) => { const by = [1, 2, 3, 4].map((k) => sq.map((i) => P[i]).filter((p) => p && p.p === k).map((p) => e3(p, g)).sort((a, b) => b - a)); let top = -Infinity;
        for (let d = XI_RANGE[2][0]; d <= XI_RANGE[2][1]; d++) for (let m = XI_RANGE[3][0]; m <= XI_RANGE[3][1]; m++) { const f = XI_SIZE - 1 - d - m; if (f < XI_RANGE[4][0] || f > XI_RANGE[4][1] || by[1].length < d || by[2].length < m || by[3].length < f) continue;
          const xs = [by[0][0]].concat(by[1].slice(0, d), by[2].slice(0, m), by[3].slice(0, f)); top = Math.max(top, sum(xs, (x) => x) + Math.max(...xs) * mul); } return top; };
      const elevens = (pf) => { const bad = []; let n = 0; const T = pf.timing || {};
        [["plan", pf.plan], ["now", T.now], ["later", T.later], ["never", T.never], ["latest", T.latest]].forEach(([k, pl]) => { if (!pl || !Array.isArray(pl.weeks)) return; const fx = pl.fixedWeek || (k === "never" && pf.plan.fixedWeek) || null;   // plan.cjs keeps the mark on the plan and 'latest'; the never plan is stitched to the same fixed weeks
          pl.weeks.forEach((w) => { if (exempt(w, fx)) return; n++; const mul = w.chip === "3xc" ? 2 : 1;
            const mine = sum(w.xi, (i) => e3(P[i], w.gw)) + e3(P[w.cap], w.gw) * mul, top = best(w.squad, w.gw, mul); if (mine < top - 1e-6) bad.push(k + " GW" + w.gw + " " + mine.toFixed(3) + " below " + top.toFixed(3)); }); });
        return { n, bad }; };
      const r0 = elevens(PF); ok(name + " (" + r0.n + " weeks)", r0.n > 0 && r0.bad.length === 0, r0.bad.slice(0, 5).join(" · "));
      // mutation: the first week whose best bench outfielder can replace a same-position starter for fewer points is given that eleven
      const m = JSON.parse(JSON.stringify(PF)), w = m.plan.weeks.find((x) => !exempt(x, m.plan.fixedWeek) && x.bench.some((b) => x.xi.some((i) => i !== x.cap && P[i].p === P[b].p && M.ep(P[i], x.gw) > M.ep(P[b], x.gw) + 0.01)));
      if (w) { const b = w.bench.find((q) => w.xi.some((i) => i !== w.cap && P[i].p === P[q].p && M.ep(P[i], w.gw) > M.ep(P[q], w.gw) + 0.01)), i = w.xi.find((x) => x !== w.cap && P[x].p === P[b].p && M.ep(P[x], w.gw) > M.ep(P[b], w.gw) + 0.01);
        w.xi = w.xi.map((x) => (x === i ? b : x)); w.bench = w.bench.map((x) => (x === b ? i : x)); }
      ok("E-261 mutation: a bench player started over a better one of his position is caught, naming the week", !!w && elevens(m).bad.some((x) => x.indexOf("plan GW" + w.gw) === 0), w ? "" : "could not build");
      const at = (t) => fc.split("\n").findIndex((l) => l.startsWith(t)), pol = fc.split("\n").map((l, i) => (l.startsWith("python3 pipeline/polish.py") ? i : -1)).filter((i) => i >= 0), lwAt = at("python3 pipeline/latest_wildcard.py");
      ok("E-261: the chain polishes twice, the never plan before the late wildcard is built on it and every plan after it, both before the free hit", pol.length === 2 && pol[0] < lwAt && lwAt < pol[1] && pol[1] < at("python3 pipeline/free_hit.py") && pol[0] > at("wait; st SCENARIOS"), "lines " + pol.join(",") + " · late wildcard " + lwAt);
      ok("E-261: a week he fixes himself is stitched to plans polished the same way (pipeline/fixed_week.cjs, before and after the late wildcard)", (src("fixed_week.cjs").match(/^polish\(\);/gm) || []).length === 2, "");
      /* E-282 and E-283 (29 Dec 2026): the week fixed for the plan when it is the week before the late wildcard, and its own eleven.
         A fixed week was exempt from the E-261 check above and was the one printed week still picked by the first engine. */
      { const fw = src("fixed_week.cjs");
        const td = (t) => t.indexOf("TD = max(1, min(8, W.index(solve.SET1_LAST))) if solve.SET1_LAST in W else 8") >= 0;
        ok("E-282: a fixed week that ends just before the late wildcard still leaves the never plan one detailed week (pipeline/fixed_week.cjs), and the old cut is caught", td(fw) && !td(fw.split("max(1, min(8, W.index(solve.SET1_LAST)))").join("min(8, W.index(solve.SET1_LAST))")), "");
        const pick = (t) => t.indexOf("M.bestXI(squad.map((i) => M.P[i]), g)") >= 0 && t.indexOf("c1Arm(xi, g, M)") >= 0 && t.indexOf("M.bestXI(squad.map") < t.indexOf("E.bestXI(squad, CTX)");
        ok("E-283: the week in play of a fixed plan is picked on the plan's own expected points and armed by the house rule (pipeline/fixed_week.cjs), the first engine only as the fallback; either call taken out is caught",
          pick(fw) && !pick(fw.split("M.bestXI(squad.map((i) => M.P[i]), g)").join("null")) && !pick(fw.split("c1Arm(xi, g, M)").join("E.captainPick(xi, CTX)")), "");
        const hookAt = fc.split("\n").findIndex((l) => l.startsWith('if [ -n "$FIXED_WHY" ]; then node pipeline/fixed_week.cjs '));
        ok("E-283: the chain runs a fixed week only when one is asked for, after the second polish and before the free hit, and stops on its failure",
          hookAt > pol[1] && hookAt < at("python3 pipeline/free_hit.py") && /st FIXED_WEEK \$rc pipeline\/logs\/fixed_week\.log; \[ \$rc -ne 0 \] && exit \$rc;/.test(fc.split("\n")[hookAt] || ""), "line " + hookAt);
        { const CALSAYS = ["a shallow clone", "no git history", "is not an origin", "could not be read"], calSrc = (() => { try { return fs.readFileSync(path.join(ROOT, "pipeline", "certainty_cal.cjs"), "utf8"); } catch (e) { return ""; } })();
          const fl = fc.split("\n"), calAt = fl.findIndex((l) => l.startsWith("node pipeline/certainty_cal.cjs --write ")), warn = (lines) => { const i = lines.findIndex((l) => l.startsWith("node pipeline/certainty_cal.cjs --write "));
            const w = lines.slice(i + 1, i + 5).find((l) => l.startsWith("grep -q ")) || ""; return CALSAYS.every((ph) => w.indexOf(ph) >= 0) && /pipeline\/logs\/certainty_cal\.log && \{ grep /.test(w) && /git fetch --unshallow/.test(w) && !/exit/.test(w); };
          ok("E-289: the chain says so when its calibration stage ran without git history or left a finished gameweek out, in the stage's own four sentences, on the line the run is read from, and does not stop for it; the warning taken out is caught",
            calAt > 0 && warn(fl) && !warn(fl.filter((l) => !l.startsWith("grep -q "))) && CALSAYS.every((ph) => calSrc.indexOf(ph) >= 0), "line " + calAt);
          const gAt = fl.findIndex((l) => l.startsWith('[ -z "$FIXED_WHY" ] && [ -n "$FIXED_IN$FIXED_OUT" ] && {')), limAt = fl.findIndex((l) => l.startsWith("node pipeline/intel_limits.cjs "));
          ok("E-291: the chain refuses the buys or sales of a fixed week given without its reason, before anything is pulled", gAt > 0 && limAt > gAt && /exit 2; \}$/.test(fl[gAt]), "line " + gAt); }
        const fxw = PF.plan.fixedWeek && isFinite(PF.plan.fixedWeek.gw) ? PF.plan.fixedWeek : null;
        if (fxw) { const fine = (pf) => { const w = pf.plan.weeks.find((x) => x.gw === fxw.gw); if (!w) return "no week " + fxw.gw;
            const mine = sum(w.xi, (i) => e3(P[i], w.gw)), top = best(w.squad, w.gw, 0); return mine < top - 1e-6 ? "GW" + w.gw + " fields " + mine.toFixed(3) + " where its fifteen can field " + top.toFixed(3) : ""; };
          const r1 = fine(PF); ok("E-283: the fixed week GW" + fxw.gw + " fields the best legal eleven of its fifteen on the plan's expected points", r1 === "", r1);
          /* E-291 (29 Dec 2026): the armband of a fixed week reaches the page as fixed_week.cjs wrote it (the app passes a fixed week through), and
             only a text check held it to the house rule. Read on the block: every fixed week's captain and vice are the house rule's on its eleven. */
          let c1A = null; try { c1A = require(path.join(ROOT, "pipeline", "certainty.cjs")).c1Arm; } catch (e) { c1A = null; }
          const fxLast = isFinite(fxw.lastGw) ? fxw.lastGw : fxw.gw, armBad = (pf) => pf.plan.weeks.filter((w) => w.gw >= fxw.gw && w.gw <= fxLast).map((w) => { const a = c1A(w.xi, w.gw, M);
            return w.cap === a.cap && w.vice === a.vice ? "" : "GW" + w.gw + " wears " + (P[w.cap] ? P[w.cap].n : w.cap) + " and " + (P[w.vice] ? P[w.vice].n : w.vice) + " where the house rule gives " + (P[a.cap] ? P[a.cap].n : a.cap) + " and " + (P[a.vice] ? P[a.vice].n : a.vice); }).filter(Boolean);
          if (typeof c1A === "function") { const ab = armBad(PF); ok("E-291: every fixed week's captain and vice are the house armband rule's on its eleven (GW" + fxw.gw + (fxLast > fxw.gw ? " to GW" + fxLast : "") + ")", ab.length === 0, ab.join("; "));
            const m4 = JSON.parse(JSON.stringify(PF)), w4 = m4.plan.weeks.find((x) => x.gw === fxw.gw), other = w4.xi.find((i) => i !== w4.cap && i !== w4.vice && P[i] && P[i].p !== 1); w4.vice = other;
            ok("E-291 mutation: a fixed week whose vice-captain is another starter is caught", armBad(m4).length > 0, ""); }
          else ok("E-291: the house armband rule loads for the fixed week's check", false, "pipeline/certainty.cjs c1Arm not loaded");
          const m3 = JSON.parse(JSON.stringify(PF)), w3 = m3.plan.weeks.find((x) => x.gw === fxw.gw);
          const b3 = w3 && w3.bench.find((q) => w3.xi.some((i) => P[i].p === P[q].p && M.ep(P[i], w3.gw) > M.ep(P[q], w3.gw) + 0.01)), i3 = b3 != null ? w3.xi.find((x) => P[x].p === P[b3].p && M.ep(P[x], w3.gw) > M.ep(P[b3], w3.gw) + 0.01) : null;
          if (i3 != null) { w3.xi = w3.xi.map((x) => (x === i3 ? b3 : x)); w3.bench = w3.bench.map((x) => (x === b3 ? i3 : x)); }
          ok("E-283 mutation: a fixed week that benches a better player of the same position is caught", i3 != null && fine(m3) !== "", i3 != null ? "" : "could not build"); }
      }
    }
  }
  ok("E-233/E-234: every plan-of-record solve asks for a 0.1% proof at its call (" + calls.length + " call sites; season.py's GW20–38 windows stay at their own 0.5%, printed with their proofs)", calls.every((c) => c[1]), calls.filter((c) => !c[1]).map((c) => c[0]).join("; "));
  if (OPT.skipGap) {
    skip("E-233/E-234: every solve that reports Optimal is proven within 0.1%", "--skip-gap: a short, time-limited solve is asked to be legal, not to prove its gap (plan gap " + PF.plan.gap + ")");
  } else {
    const V0 = proofVerdict(PF);
    ok(V0.verdict.name, V0.verdict.ok, V0.verdict.detail);
    /* The v109 reference replay predates statuses in the plan file: there the status rule is named and not applied. */
    if (OPT.golden) skip(V0.status.name, "the v109 reference plan was written before plan.cjs kept statuses (" + V0.status.bad.length + " records with none); each is held by the 3% checks above");
    else ok(V0.status.name, V0.status.ok, V0.status.detail);
    /* Mutations (E-193): each starts from a clean verdict on this file and must turn it red naming the record it touched. */
    const clone = () => JSON.parse(JSON.stringify(PF)), OPTM = "Optimization terminated successfully. (HiGHS Status 7: Optimal)";
    const bites = (label, mutate, needle, which) => {
      const m = clone(); m.timing = m.timing || {}; const note = mutate(m);
      if (note === null) { skip("E-234 mutation: " + label, "this plan file has no such record"); return; }
      const V = proofVerdict(m)[which || "verdict"];
      ok("E-234 mutation: " + label + " goes red, naming it" + (note ? " (" + note + ")" : ""), V0[which || "verdict"].ok && !V.ok && V.bad.some((n) => n.indexOf(needle) >= 0), V.bad.slice(0, 3).join("; "));
    };
    bites("an Optimal plan of record proven only to 0.4%", (m) => { m.plan.gap = 0.004; m.plan.status = OPTM; return ""; }, "the plan of record");
    bites("timing.never Optimal at 0.45%", (m) => { if (!m.timing.never) return null; m.timing.never.gap = 0.0045; m.timing.never.status = OPTM; return ""; }, "timing.never");
    bites("timing.now Optimal at 0.9%", (m) => { if (!m.timing.now) return null; m.timing.now.gap = 0.009; m.timing.now.status = OPTM; return ""; }, "timing.now");
    bites("one Optimal pair of the free-hit grid at 0.25%", (m) => {
      const G = m.timing.freehit || (m.timing.freehit = {}); G.pairs = G.pairs || []; let pr = G.pairs.find((x) => x.ok), planted = "";
      if (!pr) { pr = { ok: true, gw: PF.plan.weeks[0].gw, base: "latest", gap: 0.0005, status: OPTM }; G.pairs.push(pr); planted = "no grid in this file: one planted"; }
      pr.gap = 0.0025; pr.status = OPTM; return planted; }, "pair FH GW");
    bites("one pair's pinned base Optimal at 0.4%", (m) => {
      const G = m.timing.freehit || (m.timing.freehit = {}); G.pairs = G.pairs || []; let pr = G.pairs.find((x) => x.ok && typeof x.baseGap === "number"), planted = "";
      if (!pr) { pr = { ok: true, gw: PF.plan.weeks[0].gw, base: "bb GW" + PF.plan.weeks[0].gw, gap: 0.0005, status: OPTM }; G.pairs.push(pr); planted = "no pinned pair in this file: one planted"; }
      pr.baseGap = 0.004; pr.baseStatus = OPTM; return planted; }, "its pinned base");
    bites("a solve stopped on its clock at 4%", (m) => { if (!m.timing.later) return null; m.timing.later.gap = 0.04; m.timing.later.status = "Time limit reached"; return ""; }, "timing.later");
    if (!OPT.golden) bites("timing.later with its status dropped", (m) => { if (!m.timing.later) return null; delete m.timing.later.status; return ""; }, "timing.later", "status");
  }
}

/* the Draft roster (C5), a separate game: nothing here touches a Classic number */
if (PF.draft && PF.draft.ok) {
  const dr = PF.draft, r0 = new Set(M.draftRoster().map((p) => p.id)), pool = new Set(M.waiverPool().map((p) => p.id)), c = { 1: 0, 2: 0, 3: 0, 4: 0 };
  (dr.roster || []).forEach((i) => { if (P[i]) c[P[i].p]++; });
  ok("Draft: the solved roster is fifteen, 2/5/5/3", (dr.roster || []).length === SQUAD_SIZE && [1, 2, 3, 4].every((k) => c[k] === SQUAD_SHAPE[k]), (dr.roster || []).length + " players " + [1, 2, 3, 4].map((k) => c[k]).join("/"));
  const badPairs = (dr.pairs || []).filter((q) => !(pool.has(q.add) && r0.has(q.drop) && P[q.add] && P[q.drop] && P[q.add].p === P[q.drop].p));
  ok("Draft: every add is claimable, every drop is mine, position for position (" + (dr.pairs || []).length + " pairs)", badPairs.length === 0, badPairs.map((q) => nameOf(q.add) + " for " + nameOf(q.drop)).join(", "));
  ok("Draft: the solved roster is worth at least the current one", dr.value >= dr.base - 1e-6, dr.value + " vs " + dr.base);
  ok("Draft: the contested version never adds a player the manager ahead is modelled to take",
    !PF.draftIfTaken || !PF.draftIfTaken.ok || (PF.draftIfTaken.pairs || []).every((q) => !(PF.draftIfTaken.excluded || []).includes(q.add)),
    PF.draftIfTaken ? "excluded " + (PF.draftIfTaken.excluded || []).map(nameOf).join(",") : "no contested solve");
} else ok("Draft: the plan carries a solved Draft roster", false, "draft " + JSON.stringify(PF.draft && { ok: PF.draft.ok, status: PF.draft.status }));

/* ---------------------------------------------------------------- the C acceptance against golden.json */
function acceptance(pf, golden, eng) {
  const P = eng.P, g = golden.classic.plan, pl = pf.plan, out = [];
  const nm = (id) => (P[id] ? P[id].n : "#" + id);
  out.push({ name: "C1 the plan total is within 2% of golden.classic.plan.total", ok: near(pl.total, g.total, TOTAL_TOL * g.total), detail: pl.total + " vs " + g.total + " (" + (100 * Math.abs(pl.total - g.total) / g.total).toFixed(2) + "%)" });
  const chips = pl.weeks.filter((w) => w.chip).map((w) => ({ gw: w.gw, chip: w.chip, captain: nm(w.cap) }));
  const want = (g.chips || []).map((c) => ({ gw: c.gw, chip: c.chip, captain: c.captain }));
  /* E-106. golden's chip weeks are a 240 s incumbent's (gap 1.3%); a proven re-solve of the same input keeps the
     wildcard in GW6 with Saka and the triple captain in GW7 on Haaland — the two the spec's acceptance names —
     and moves the bench boost to GW9 with a higher objective. So the wildcard and triple-captain rows must equal
     golden's, the bench boost must appear exactly once, and its week is printed rather than pinned. */
  const pinned = ["wildcard", "3xc"], same = (k) => JSON.stringify(chips.filter((c) => c.chip === k)) === JSON.stringify(want.filter((c) => c.chip === k));
  const bbWeeks = chips.filter((c) => c.chip === "bboost").map((c) => c.gw);
  out.push({ name: "C1 the chip weeks golden fixes — wildcard GW" + ((want.find((c) => c.chip === "wildcard") || {}).gw) + " and triple captain GW" + ((want.find((c) => c.chip === "3xc") || {}).gw) + " with their captains — and one bench boost (E-106: its week is the solver's)",
    ok: pinned.every(same) && bbWeeks.length === 1, detail: JSON.stringify(chips) + " vs golden " + JSON.stringify(want) + " · bench boost in GW" + bbWeeks.join(",") });
  const sq0 = pl.weeks[0] ? pl.weeks[0].squad.map(nm).sort() : [], want0 = (g.gw6squad || []).slice().sort();
  const shared = sq0.filter((x) => want0.includes(x)).length;
  /* E-106. The fifteen golden records is the incumbent's; the proven re-solve shares thirteen of them and swaps
     two for a higher objective. The check that cannot be gamed is the objective: a plan measured against a
     recorded incumbent must reach at least that incumbent's objective (read from the reference solver output,
     never typed). The overlap is printed for the reader. */
  const refOut = readJson(path.join(REF_APP, "solver_out.json")), refObj = refOut && refOut.plan ? refOut.plan.obj : null;
  out.push({ name: "C1 the plan's objective is at least the recorded incumbent's (reference solver_out.json) — a re-solve may not be worse than the photograph (E-106)",
    ok: typeof pl.obj === "number" && typeof refObj === "number" && pl.obj + 1e-6 >= refObj,
    detail: "objective " + pl.obj + " vs recorded " + refObj + " · first fifteen shares " + shared + " of " + want0.length + " with golden's (" + sq0.filter((x) => !want0.includes(x)).join(",") + " for " + want0.filter((x) => !sq0.includes(x)).join(",") + ")" });
  const hits = sum(pl.weeks, (w) => w.hits), tot = sum(pl.weeks, (w) => w.ep) - HIT_POINTS * hits;
  out.push({ name: "C1 no hits, and the weeks' points less four per replayed hit reproduce the plan's own total (" + hits + " hit" + (hits === 1 ? "" : "s") + ")", ok: hits === 0 && near(tot, pl.total, EP_TOL), detail: tot.toFixed(2) + " vs the plan's " + pl.total + " (golden's total " + g.total + " is held to 2% by the first check)" });
  out.push({ name: "C2 the proven gap is under " + GAP_MAX + " (§7.9; golden's own gap is printed, not pinned — E-106)", ok: typeof pl.gap === "number" && pl.gap < GAP_MAX, detail: pl.gap + " (golden recorded " + g.gap + ")" });
  if (g.timing && pf.timing && pf.timing.later && pf.timing.never) {
    const T = pf.timing, laterWc = (T.later.weeks || []).find((w) => w.chip === "wildcard");
    out.push({ name: "C4 wildcard timing now/later/never each within 2% of golden's (E-106: the later week is the solver's, printed)", ok: near(T.now.total, g.timing.now, TOTAL_TOL * g.timing.now) && near(T.later.total, g.timing.later, TOTAL_TOL * g.timing.later) && near(T.never.total, g.timing.never, TOTAL_TOL * g.timing.never) && !!laterWc,
      detail: "now " + T.now.total + "/" + g.timing.now + " · later " + T.later.total + "/" + g.timing.later + " in GW" + (laterWc ? laterWc.gw : "none") + "/" + g.timing.laterWildcardGw + " · never " + T.never.total + "/" + g.timing.never });
  } else out.push({ name: "C4 the plan carries the wildcard timing scenarios", ok: false, detail: "timing " + JSON.stringify(pf.timing && Object.keys(pf.timing)) });
  const gd = golden.draft && golden.draft.solvedRoster, dr = pf.draft;
  if (gd && dr && dr.ok) {
    const pairs = (dr.pairs || []).map((q) => nm(q.add) + " for " + nm(q.drop)).sort(), wantP = (gd.pairs || []).slice().sort();
    out.push({ name: "C5 the Draft roster's value, base and pairs are the ones golden.draft.solvedRoster records", ok: near(dr.value, gd.value, VALUE_TOL) && near(dr.base, gd.base, VALUE_TOL) && JSON.stringify(pairs) === JSON.stringify(wantP),
      detail: "value " + dr.value + "/" + gd.value + " · base " + dr.base + "/" + gd.base + " · gain " + (dr.value - dr.base).toFixed(2) + " · pairs " + pairs.join("; ") });
  } else out.push({ name: "C5 the plan carries a solved Draft roster to compare with golden", ok: false, detail: "draft " + JSON.stringify(dr && dr.ok) });
  return out;
}
const isReferencePlan = !!(PF.source && /reference[\\/]v109[\\/]app[\\/]solver_out\.json$/.test(String(PF.source.out || "")));
let GOLDEN = null;
if (!OPT.noGolden && (OPT.golden || isReferencePlan)) {
  GOLDEN = readJson(here(OPT.golden || path.join(REF_APP, "golden.json")));
  ok("golden.json is readable for the acceptance", !!GOLDEN && !!GOLDEN.classic && !!GOLDEN.classic.plan, OPT.golden || "reference/v109/app/golden.json");
  if (GOLDEN) acceptance(PF, GOLDEN, M).forEach((c) => ok(c.name, c.ok, c.detail));
} else console.log("     acceptance against golden.json not run: " + (OPT.noGolden ? "--no-golden" : "this plan was not built from reference/v109/app/solver_out.json (source.out " + (PF.source && PF.source.out) + "); the golden numbers were recorded on the reference data"));

/* ---------------------------------------------------------------- E-186: a week the manager fixed himself */
const fixedVerdict = (pf) => { const f = pf.plan && pf.plan.fixedWeek, w = pf.plan && pf.plan.weeks[0]; if (!f) return null;
  const same = (a, b) => JSON.stringify((a || []).slice().sort()) === JSON.stringify((b || []).slice().sort());
  // E-195: a fixed span of K weeks; the first carries the manager's moves, every later one is a hold with no transfer
  const K = Number.isInteger(f.weeks) && f.weeks > 1 ? f.weeks : 1, ws = (pf.plan.weeks || []).slice(0, K);
  const holds = ws.slice(1).every((x, j) => x.gw === f.gw + j + 1 && !(x.in || []).length && !(x.out || []).length && !x.hits && !x.used && !x.chip);
  return { ok: !!w && w.gw === f.gw && same(w.in, f.in) && same(w.out, f.out) && w.hits === f.hits && ws.length === K && holds && (K === 1 || f.lastGw === f.gw + K - 1),
    detail: "fixed GW" + f.gw + (K > 1 ? "–GW" + f.lastGw + " (" + K + " weeks)" : "") + " in " + f.in + " out " + f.out + " · plan's first week in " + (w && w.in) + " out " + (w && w.out) + " hits " + (w && w.hits) +
      (K > 1 ? " · later weeks " + ws.slice(1).map((x) => "GW" + x.gw + " in " + (x.in || []).length + " out " + (x.out || []).length + " used " + x.used).join(", ") : "") }; };
{ const v = fixedVerdict(PF); if (v) { ok("the plan's first week is the week the manager fixed (E-186)" + (PF.plan.fixedWeek.weeks > 1 ? ", and each later fixed week is a hold (E-195)" : ""), v.ok, v.detail);
    const m = JSON.parse(JSON.stringify(PF)); m.plan.weeks[0].in = [999999]; ok("mutation: a first week other than the fixed one goes red (E-186)", !fixedVerdict(m).ok, fixedVerdict(m).detail);
    if (PF.plan.fixedWeek.weeks > 1) { const m2 = JSON.parse(JSON.stringify(PF)); m2.plan.weeks[1].in = [999999]; m2.plan.weeks[1].out = [m2.plan.weeks[1].squad[0]]; m2.plan.weeks[1].used = 1;
      ok("mutation: a transfer in a held week goes red (E-195)", !fixedVerdict(m2).ok, fixedVerdict(m2).detail); } } }

/* ---------------------------------------------------------------- E-181 across the whole file */
const earlyAnywhere = (pf) => chipsAnywhere(pf).filter((c) => c.gw < RULES.from || c.gw > RULES.last);
{
  const bad = earlyAnywhere(PF);
  ok("no chip before GW" + RULES.from + " or after GW" + RULES.last + " anywhere in the file: plan, timing cases, horizon lenses and candidates (E-181)", bad.length === 0,
    bad.map((c) => c.where + " " + c.chip + " GW" + c.gw).join(", ") || chipsAnywhere(PF).length + " chip entries checked");
  if (MANAGER_RULES) {
    const early = PF.plan.weeks.find((w) => !w.chip && w.gw < RULES.from);
    if (early) {
      const m1 = JSON.parse(JSON.stringify(PF)); m1.plan.weeks.find((w) => w.gw === early.gw).chip = "bboost";
      const c1 = checkPlan(m1, DATA, M).plan.find((c) => c.name.indexOf("no chip is played before") === 0);
      ok("mutation: a bench boost in GW" + early.gw + " goes red on 'no chip before GW" + RULES.from + "'", !!c1 && !c1.ok, c1 ? c1.detail : "no check");
    }
    const m2 = JSON.parse(JSON.stringify(PF)); m2.plan.weeks[m2.plan.weeks.length - 1] = Object.assign({}, m2.plan.weeks[m2.plan.weeks.length - 1], { gw: RULES.last + 1, chip: "freehit" });
    const c2 = checkPlan(m2, DATA, M).plan.find((c) => c.name.indexOf("no set-1 chip is played after") === 0);
    ok("mutation: the last week relabelled GW" + (RULES.last + 1) + " with a chip goes red on 'no set-1 chip after GW" + RULES.last + "' (E-183: the check is live)", !!c2 && !c2.ok, c2 ? c2.detail : "no check");
    // 30 Nov 2026: this case used the plan's first week, which was outside the window only while the data started before
    // GW13; from GW13 it was inside and the mutation could not fire. It now takes the week before the window opens.
    const m3 = JSON.parse(JSON.stringify(PF)); m3.freeHit = (m3.freeHit || []).concat([{ gw: RULES.from - 1, gain: 1, free: true }]);
    const c3 = checkPlan(m3, DATA, M).plan.find((c) => c.name.indexOf("free-hit window") === 0);
    ok("mutation: a free-hit entry in GW" + (RULES.from - 1) + " goes red on the free-hit window", !!c3 && !c3.ok, c3 ? c3.detail : "no check");
    if (PF.timing && PF.timing.never && early) {
      const m4 = JSON.parse(JSON.stringify(PF)); const w4 = m4.timing.never.weeks.find((w) => w.gw === early.gw); if (w4) w4.chip = "bboost";
      ok("mutation: a chip in GW" + early.gw + " on timing.never goes red on the whole-file check", earlyAnywhere(m4).length > 0, earlyAnywhere(m4).map((c) => c.where + " GW" + c.gw).join(","));
    }
  }
}

/* ---------------------------------------------------------------- mutations: every rule must be able to go red */
{
  const findWeekCheck = (res, gw, name) => { const wk = res.weeks.find((w) => w.gw === gw); return wk ? wk.checks.find((c) => c.name === name) : null; };
  const findPlanCheck = (res, prefix) => res.plan.find((c) => c.name.indexOf(prefix) === 0);
  const w0 = PF.plan.weeks[0], w1 = PF.plan.weeks[1];
  const benchOf = (w) => (w.bench || []).filter((i) => i !== w.cap && i !== w.vice);
  const posOf = (i) => (P[i] ? P[i].p : 0);
  const swapIn = (w, from, to) => { ["squad", "xi", "bench", "in"].forEach((k) => { if (Array.isArray(w[k])) w[k] = w[k].map((i) => (i === from ? to : i)); }); };

  /* 1. one club over the cap: the best-represented club in the first squad is filled to clubLimit + 1 with
        same-position players of that club, taking bench players first and never the armband */
  {
    const c = clone(PF), w = c.plan.weeks[0], club = {}; w.squad.forEach((i) => { club[P[i].t] = (club[P[i].t] || 0) + 1; });
    const full = Object.keys(club).sort((x, y) => club[y] - club[x])[0];
    let need = DATA.rules.clubLimit + 1 - club[full], swapped = 0;
    const victims = benchOf(w).concat(w.squad.filter((i) => !(w.bench || []).includes(i) && i !== w.cap && i !== w.vice)).filter((i) => P[i].t !== full);
    for (const victim of victims) {
      if (need <= 0) break;
      const sub = DATA.players.find((p) => p.t === full && p.p === posOf(victim) && !w.squad.includes(p.id));
      if (sub) { swapIn(w, victim, sub.id); need--; swapped++; }
    }
    const r = need <= 0 ? findWeekCheck(checkPlan(c, DATA, M), w.gw, "club cap") : null;
    ok("mutation: a " + (DATA.rules.clubLimit + 1) + "th player from one club goes red on 'club cap'", !!r && !r.ok, r ? r.detail : "could not build the mutation (club " + full + " had " + club[full] + ", " + swapped + " swapped)");
  }
  /* 2. the captain off the pitch */
  {
    const c = clone(PF), w = c.plan.weeks[0]; w.cap = (w.bench || [])[0];
    const r = findWeekCheck(checkPlan(c, DATA, M), w.gw, "armband");
    ok("mutation: a captain on the bench goes red on 'armband'", !!r && !r.ok, r ? r.detail : "no check");
  }
  /* 3. a player sold in a week and bought back in the next (§7.10). E-195: the first selling week, which is no longer
     always the first week now that the manager can hold for several weeks. */
  {
    const c = clone(PF), nat = c.plan.weeks.findIndex((w, i) => (w.out || []).length > 0 && w.chip !== "freehit" && !!c.plan.weeks[i + 1] && !c.plan.weeks[i + 1].chip);   // E-209: a free hit's outs come back, so they are not sales
    if (nat >= 0) {
      const a = c.plan.weeks[nat], b = c.plan.weeks[nat + 1];
      const back = (a.out || [])[0], victim = back != null && b ? b.squad.find((i) => posOf(i) === posOf(back) && i !== b.cap && i !== b.vice) : null;
      if (victim != null) { swapIn(b, victim, back); if (!b.in.includes(back)) b.in.push(back); b.out = (b.out || []).concat([victim]); }
      const r = victim != null ? findWeekCheck(checkPlan(c, DATA, M), b.gw, "no rebuy") : null;
      ok("mutation: buying back a player sold inside the window goes red on 'no rebuy'", !!r && !r.ok, r ? r.detail : "could not build the mutation");
    } else {
      /* E-260: a plan in which no sale is followed by a chip-free week (it holds up to the wildcard week, as the GW17 block of
         21 Dec 2026 does) gives the mutation no sale to buy back, and the line read "could not build the mutation". The
         sale is planted, and the label says so (E-242's rule): in the first week that has a week after it and is not a free
         hit (nor is the week after), a player held before that week and kept by the next, on whom the armband does not sit, is sold for a player of his position whom no
         week of the plan holds; the week after still holds the sold player, so its squad buys him back. Both squads stay
         fifteen; only the rule under test is read. */
      const nm = (id) => (P[id] ? P[id].n : "#" + id);
      const k = c.plan.weeks.findIndex((w, i) => w.chip !== "freehit" && !!c.plan.weeks[i + 1] && c.plan.weeks[i + 1].chip !== "freehit");
      const a = k >= 0 ? c.plan.weeks[k] : null, b = k >= 0 ? c.plan.weeks[k + 1] : null;
      /* the squad held going into week a, as checkPlan's replay carries it: the current fifteen, then each earlier week's squad, a free hit's left out.
         The player sold must come from it: one whom week a itself buys would not be sold by leaving a's squad, and the week after would buy him for
         the first time (the independent read's must-fix; a list of week a's buys is not enough where the plan's first week is not the block's) */
      const held = new Set(M.classicSquad().squad.map((p) => p.id)); if (k > 0) c.plan.weeks.slice(0, k).forEach((w) => { if (w.chip !== "freehit") { held.clear(); w.squad.forEach((i) => held.add(i)); } });
      const kept = a ? a.squad.find((i) => held.has(i) && b.squad.includes(i) && i !== a.cap && i !== a.vice && i !== b.cap && i !== b.vice) : null;
      const stranger = kept != null ? Object.keys(P).map(Number).find((i) => posOf(i) === posOf(kept) && c.plan.weeks.every((w) => !w.squad.includes(i))) : null;
      if (a && kept != null && stranger != null) {
        const sane = findWeekCheck(checkPlan(clone(PF), DATA, M), b.gw, "no rebuy");
        swapIn(a, kept, stranger); a.in = (a.in || []).concat([stranger]); a.out = (a.out || []).concat([kept]);
        b.in = (b.in || []).concat([kept]); b.out = (b.out || []).concat([stranger]);
        const r = findWeekCheck(checkPlan(c, DATA, M), b.gw, "no rebuy");
        ok("mutation: buying back a player sold inside the window goes red on 'no rebuy' (planted: no sale in the plan is followed by a chip-free week, so GW" + a.gw + " sells " + nm(kept) + " for " + nm(stranger) + " and GW" + b.gw + " buys him back)",
          !!sane && sane.ok && !!r && !r.ok && r.detail.indexOf(nm(kept)) >= 0, "the true plan's GW" + b.gw + " passes " + (sane ? sane.ok : "no check") + " · planted: " + (r ? r.detail : "no check"));
      } else skip("mutation: buying back a player sold inside the window goes red on 'no rebuy'", "the plan has no two weeks in a row outside a free hit, or no kept player and stranger to plant with (weeks " + c.plan.weeks.length + ")");
    }
  }
  /* 4. an overspent bank */
  {
    const c = clone(PF), w = c.plan.weeks[0], victim = benchOf(w)[0];
    const dear = victim != null ? DATA.players.filter((p) => p.p === posOf(victim) && !w.squad.includes(p.id)).sort((x, y) => y.pr - x.pr)[0] : null;
    if (dear) swapIn(w, victim, dear.id);
    const r = dear ? findWeekCheck(checkPlan(c, DATA, M), w.gw, "bank") : null;
    ok("mutation: buying the dearest player in a position goes red on 'bank'", !!r && !r.ok, r ? r.detail : "could not build the mutation");
  }
  /* 5. a second wildcard */
  {
    const RULE = "each chip is used at most once", NAME = "mutation: a second wildcard goes red on '" + RULE + "'";
    const c = clone(PF), target = c.plan.weeks.find((w) => !w.chip && w !== w0);
    if (target && c.plan.weeks.some((w) => w.chip === "wildcard")) {
      target.chip = "wildcard";
      const r = findPlanCheck(checkPlan(c, DATA, M), RULE);
      ok(NAME, !!r && !r.ok, r ? r.detail : "no check");
    } else {
      /* E-309 (31 Dec 2026). The mutation relabelled the plan's first chip-free week, so it needed a plan that plays a
         wildcard AND has a week without a chip. The GW19 plan of 31 Dec 2026 is the wildcard week alone (the chips stop at
         GW19 and GW19 is the next deadline), the line read "could not build the mutation", and the chain stopped at LEGAL
         on a correct plan. E-242's rule: take the day's example where there is one, plant one otherwise, and say which.
         Planted here, and the label says so: where the plan has two chip-free weeks, each is given a wildcard; otherwise
         a copy of the plan's last week is added one gameweek later, and both it and the week it copies carry a wildcard.
         Only the rule under test is read, the true plan must pass it, and the detail must name the wildcard. */
      const sane = findPlanCheck(checkPlan(clone(PF), DATA, M), RULE), free = c.plan.weeks.filter((w) => !w.chip);
      const last = c.plan.weeks[c.plan.weeks.length - 1], hasNext = !!last && DATA.gw.events.some((e) => e.id === last.gw + 1);
      let how = null;
      if (free.length >= 2) { free[0].chip = "wildcard"; free[1].chip = "wildcard"; how = "GW" + free[0].gw + " and GW" + free[1].gw + ", both chip-free in the plan, are each given a wildcard"; }
      else if (hasNext) {
        const extra = clone(last); extra.gw = last.gw + 1; extra.chip = "wildcard"; extra.in = []; extra.out = []; extra.used = 0; extra.hits = 0;
        last.chip = "wildcard"; c.plan.weeks.push(extra);
        how = "the plan has " + (c.plan.weeks.length - 1) + " week" + (c.plan.weeks.length - 1 === 1 ? "" : "s") + " and no two chip-free ones, so a copy of GW" + last.gw + " is added as GW" + extra.gw + " and both carry a wildcard";
      }
      if (how) {
        const r = findPlanCheck(checkPlan(c, DATA, M), RULE);
        ok(NAME + " (planted: " + how + ")", !!sane && sane.ok && !!r && !r.ok && r.detail.indexOf("wildcard") >= 0, "the true plan passes " + (sane ? sane.ok : "no check") + " · planted: " + (r ? r.detail : "no check"));
      } else skip(NAME, "the plan has no two chip-free weeks and no gameweek after GW" + (last ? last.gw : "?") + " to plant a second wildcard in");
    }
  }
  /* 6. expected points moved */
  {
    const c = clone(PF); c.plan.weeks[0].ep = r1(c.plan.weeks[0].ep + 1);
    const r = findWeekCheck(checkPlan(c, DATA, M), w0.gw, "expected points");
    ok("mutation: a week's expected points moved by a point goes red on 'expected points'", !!r && !r.ok, r ? r.detail : "no check");
  }
  /* 7. the solver's own hit count wrong (§7.1: the replay decides, not the solver's field) */
  {
    /* E-309: the count was moved on the plan's second week, and a one-week plan has none (a TypeError, not a red line).
       On a one-week plan the first week's count is moved, and the label says so. */
    const c = clone(PF), i = c.plan.weeks.length > 1 ? 1 : 0, wk = c.plan.weeks[i]; wk.hits = (wk.hits || 0) + 1;
    const r = findWeekCheck(checkPlan(c, DATA, M), wk.gw, "hits");
    ok("mutation: a solver hit count that the replay does not reproduce goes red on 'hits'" + (i === 1 ? "" : " (the plan is one week long, so GW" + wk.gw + "'s own count is moved)"), !!r && !r.ok, r ? r.detail : "no check");
  }
  /* 8. a plan solved on other data */
  {
    const c = clone(PF); c.hash = "0000000000000000"; const h = hashCheck(c);
    ok("mutation: a foreign hash goes red on the content-hash check", !h.ok, h.detail);
  }
  /* 8b. E-128: a gap tighter than any raw bound proves */
  /* E-247 (16 Dec 2026), restated. The mutant claims a gap of 0.00001 and must go red wherever no raw solve supports that
     claim. It was asserted on the day's own raw solves outright, which holds only while one of them stopped short of its
     optimum. On a block the solver proves outright (the four-week GW16–GW19 block of 16 Dec: every raw solve at gap 0.0,
     floor 0.00000) a claim of 0.00001 IS supported, the mutant cannot bite, and the assertion failed on a correct plan and
     stopped every refresh at this stage. E-237's rule: a mutation is never asserted against a predicate that cannot fail;
     E-242's: a check about code takes the day's example where there is one, plants one otherwise, and says which. So:
     the day's raw solves where their floor is above the claim; otherwise the same solves with their proof loosened to
     PLANT_GAP, the bound a solve stopped on its clock leaves. Either way the mutant and the true plan go through
     gapSupported, the function the E-128 check itself runs, and both arms of it are held: too tight and too loose. */
  if (!OPT.skipGap) {
    const CLAIM = 0.00001, PLANT_GAP = 0.02;
    const R = rawPeers(PF), dayFloor = boundFloor(PF, R.peers);
    const tooTight = clone(PF); tooTight.plan.gap = CLAIM; tooTight.plan.gapOwn = tooTight.plan.gapOwn || 0.05;
    const bites = dayFloor !== null && CLAIM < dayFloor - 1e-6;
    // the planted peer does not lean on the day's solves at all: one raw solve of the plan's own objective, stopped PLANT_GAP short of its bound
    const planted = [{ label: "planted solve", p: { ok: true, obj: PF.plan.obj, gap: PLANT_GAP, params: (PF.plan || {}).params || null } }];
    const floor = bites ? dayFloor : boundFloor(PF, planted);
    const honest = clone(PF); honest.plan.gap = floor; honest.plan.gapOwn = Math.max(floor === null ? 0 : floor, typeof PF.plan.gapOwn === "number" ? PF.plan.gapOwn : 0);   // a plan claiming exactly what that floor proves
    ok("mutation: a gap of 0.00001 no raw solve supports goes red on the E-128 check (" + (bites ? "on the day's own raw solves" : "planted: the day's raw solves prove a floor of " + (dayFloor === null ? "none" : dayFloor.toFixed(5)) + ", which supports that claim, so one solve stopped " + PLANT_GAP + " short of its bound is planted for this check") + ")",
      floor !== null && CLAIM < floor - 1e-6 && gapSupported(tooTight, floor) === false && gapSupported(honest, floor) === true,
      "floor " + (floor === null ? "none" : floor.toFixed(5)) + " vs claimed " + CLAIM + " · the mutant passes " + gapSupported(tooTight, floor) + " · a plan claiming the floor itself passes " + gapSupported(honest, floor));
    /* the other arm: a gap looser than the plan's own solve reached. It is asserted against the true plan's own pass, so where
       the true plan does not pass the E-128 check today (already red above) it is a named skip, never a second red (E-237). */
    const tooLoose = clone(PF); tooLoose.plan.gapOwn = typeof PF.plan.gapOwn === "number" ? PF.plan.gapOwn : PF.plan.gap; tooLoose.plan.gap = tooLoose.plan.gapOwn + 0.001;
    if (dayFloor !== null && gapSupported(PF, dayFloor) === true)
      ok("mutation: a gap looser than the plan's own solve reached goes red on the E-128 check (the day's own raw solves)",
        gapSupported(tooLoose, dayFloor) === false, "own gap " + tooLoose.plan.gapOwn + " vs claimed " + tooLoose.plan.gap + " · the true plan passes true");
    else skip("mutation: a gap looser than the plan's own solve reached goes red on the E-128 check", "the true plan does not pass the E-128 check on the day's raw solves (red above), so there is no passing plan to loosen");
  }
  /* 8c. E-129: a timing scenario stopped on its clock */
  if (!OPT.skipGap && PF.timing && PF.timing.never) {
    const c = clone(PF); c.timing.never.gap = 0.113;
    ok("mutation: a 'never' scenario left at an 11% gap goes red on the E-129 timing check", timingProved(PF.timing) && !timingProved(c.timing), "real " + timingProved(PF.timing) + " · with never at " + c.timing.never.gap + ": " + timingProved(c.timing));
  }
  /* 8d. the latest wildcard: moved to an earlier week, an earlier week changed, a week the rules do not give, a total that does not add up */
  if (PF.timing && PF.timing.latest && PF.timing.never) {
    const real = latestVerdict(PF, DATA, M), allOk = (v) => !!v && v.every((c) => c.ok);
    /* E-309: on a one-week window the first week IS the last, so moving the wildcard there changed nothing and the line went
       red on a sound block (GW19 alone, 31 Dec 2026). There the wildcard is taken out of the only week instead, which the
       same rule (exactly one wildcard, in the last week) must refuse, and the label says so. */
    const oneWeek = PF.timing.latest.weeks.length === 1;
    const moved = clone(PF); { const wk = moved.timing.latest.weeks; wk[wk.length - 1].chip = null; if (!oneWeek) wk[0].chip = "wildcard"; }
    ok("mutation: a 'latest' wildcard moved to the first week goes red" + (oneWeek ? " (planted: the window is one week, GW" + PF.timing.latest.weeks[0].gw + ", so there is no earlier week to move it to; the wildcard is taken out of that week instead)" : ""),
      allOk(real) && !latestVerdict(moved, DATA, M)[0].ok, "real " + allOk(real) + " · moved: " + latestVerdict(moved, DATA, M)[0].detail);
    /* E-260: the edited week was index 2 whatever the window, and on a three-week window (GW17 to GW19) index 2 is the last
       week, which the rule does not hold to the never plan: the mutation could not bite and the line went red on a sound block.
       The week edited is now the last week BEFORE the wildcard week (the third where the window has four or more), and a
       window of one week, which has no earlier week, is a named skip. */
    const ei = Math.min(2, PF.timing.latest.weeks.length - 2);
    if (ei >= 0) {
      const edited = clone(PF); edited.timing.latest.weeks[ei].bank = Math.round((edited.timing.latest.weeks[ei].bank + 0.3) * 10) / 10;
      ok("mutation: an earlier 'latest' week that is no longer the never plan's goes red", real[1].ok && !latestVerdict(edited, DATA, M)[1].ok, "real " + real[1].ok + " · bank of week " + (ei + 1) + " of " + PF.timing.latest.weeks.length + " (GW" + PF.timing.latest.weeks[ei].gw + ") moved by 0.3");
    } else skip("mutation: an earlier 'latest' week that is no longer the never plan's goes red", "the window has one week, so 'latest' has no week before its wildcard week");
    const broken = clone(PF); { const wk = broken.timing.latest.weeks, w = wk[wk.length - 1]; w.bank = Math.round((w.bank + 3) * 10) / 10; }
    ok("mutation: a last week whose bank the rules do not give goes red", !latestVerdict(broken, DATA, M)[2].ok, "last week's bank moved by 3");
    const lied = clone(PF); lied.timing.latest.total = lied.timing.latest.total + 5;
    ok("mutation: a 'latest' total that is not the sum of its weeks goes red", !latestVerdict(lied, DATA, M)[3].ok, "total raised by 5");
  }
  /* 9. the acceptance: total and chip weeks moved */
  if (GOLDEN) {
    const c = clone(PF); c.plan.total = r1(c.plan.total * (1 + TOTAL_TOL + 0.01));
    const t = acceptance(c, GOLDEN, M).find((x) => x.name.indexOf("C1 the plan total") === 0);
    ok("mutation: a total 3% off goes red on the C1 total acceptance", !!t && !t.ok, t ? t.detail : "no check");
    const d = clone(PF), wcWeek = d.plan.weeks.find((w) => w.chip === "wildcard"), other = d.plan.weeks.find((w) => !w.chip);
    if (wcWeek && other) { other.chip = "wildcard"; wcWeek.chip = null; }
    const k = acceptance(d, GOLDEN, M).find((x) => x.name.indexOf("C1 the chip weeks") === 0);
    ok("mutation: the wildcard moved to another week goes red on the C1 chip-weeks acceptance", !!k && !k.ok, k ? k.detail : "no check");
    /* E-106: the checks that replaced the photographs must each be able to go red. */
    const acc = (x, prefix) => acceptance(x, GOLDEN, M).find((y) => y.name.indexOf(prefix) === 0);
    const e = clone(PF), tcWeek = e.plan.weeks.find((w) => w.chip === "3xc"), notCap = tcWeek ? tcWeek.xi.find((i) => i !== tcWeek.cap) : null;
    if (tcWeek && notCap != null) tcWeek.cap = notCap;
    const kc = tcWeek ? acc(e, "C1 the chip weeks") : null;
    ok("mutation: the triple captain handed to another player goes red on the C1 chip-weeks acceptance", !!kc && !kc.ok, kc ? kc.detail : "no triple-captain week");
    const f = clone(PF), free = f.plan.weeks.find((w) => !w.chip);
    if (free) free.chip = "bboost";
    const kb = free ? acc(f, "C1 the chip weeks") : null;
    ok("mutation: a second bench boost goes red on the C1 chip-weeks acceptance", !!kb && !kb.ok, kb ? kb.detail : "no chip-free week");
    const refOut = readJson(path.join(REF_APP, "solver_out.json")), refObj = refOut && refOut.plan ? refOut.plan.obj : null;
    const o = clone(PF); o.plan.obj = typeof refObj === "number" ? r1(refObj - 1) : o.plan.obj;
    const ko = acc(o, "C1 the plan's objective");
    ok("mutation: an objective a point under the recorded incumbent's goes red (E-106)", typeof refObj === "number" && !!ko && !ko.ok, ko ? ko.detail : "no check");
    const h = clone(PF); h.plan.weeks[1].hits = (h.plan.weeks[1].hits || 0) + 1;
    const kh = acc(h, "C1 no hits");
    ok("mutation: a hit in the plan goes red on the C1 no-hits acceptance", !!kh && !kh.ok, kh ? kh.detail : "no check");
    const q = clone(PF); q.plan.gap = GAP_MAX + 0.001;
    const kq = acc(q, "C2 the proven gap");
    ok("mutation: a gap over " + GAP_MAX + " goes red on the C2 acceptance", !!kq && !kq.ok, kq ? kq.detail : "no check");
    if (PF.timing && PF.timing.later) {
      const t2 = clone(PF); t2.timing.later.total = r1(t2.timing.later.total * (1 + TOTAL_TOL + 0.01));
      const kt = acc(t2, "C4 wildcard timing");
      ok("mutation: a later-wildcard total 3% off goes red on the C4 acceptance", !!kt && !kt.ok, kt ? kt.detail : "no check");
    }
  }
}

finish();
