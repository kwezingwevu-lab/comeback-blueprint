#!/usr/bin/env node
/*
 * qa/mc_simulation.cjs — the Monte Carlo behaves (v110 §5 B8, E1 "simulation"; the kit's qa.js group 7, lines
 * 109–127, and its claims-run line 249–250).
 *
 *   node qa/mc_simulation.cjs
 *
 * WHAT IT PROVES, on data/mc_data.json through src/mc_engine.js and src/mc_analysis.js
 *   Classic gameweek (the best eleven from the last published fifteen, the gameweek in focus):
 *     · the same seed gives the same distribution to the last digit, and another seed a different one
 *     · the percentiles are ordered, min ≤ p10 ≤ p25 ≤ p50 ≤ p75 ≤ p90 ≤ max
 *     · the simulated mean sits within the kit's 8 points of the projection (the eleven's expected points plus the
 *       captain's again)
 *     · scores are never below the kit's floor of −5 in practice
 *     · a triple captain scores more than a double
 *   Draft head-to-head (the gameweek in focus, against the opponent the fixture list names):
 *     · win, draw and lose sum to one, and the result is not a landslide either way (the kit's 5%–95%)
 *     · a saved eleven is used once published: every side built from a manager's published picks is marked saved,
 *       and a side built with none is the best eleven, not saved
 *   Title race (every remaining Draft match to the Draft horizon): each manager's chance of finishing first sums
 *     to one across the league, the top-three chances sum to three, and every average finish is inside the table
 *   Claims run: the probabilistic waiver run repeats for a seed, and an empty claims list is worth exactly the
 *     roster as it stands
 *     · E-265: the fast way claimsMC works out which of my lines land gives waiverSim's own figures, to the last
 *       digit, on planted lists against this block's rivals and against planted ones, with me first, in the middle
 *       and last in the waiver order; no run lets more than twelve lines land; the mean and the percentiles of a list
 *       of one line are counted again from its two outcomes
 *   The shipped numbers are the engine's: data/pre.json's Classic simulation and head-to-head equal
 *     classicGameweekSim and headToHead run here on the same draws and seed, field for field.
 *
 * ALREADY PROVED ELSEWHERE, CITED AND NOT PORTED TWICE
 *   B8 against golden (GW6 win 51.9% ± 2 pp, p10/p50/p90 37/52/71 ± 2) on the reference data .. qa/parity.cjs B8
 *
 * NO FROZEN LIVE VALUES (E-084, E-094)
 *   The draws, seeds and bands are the kit's (qa.js 111–126) and the shipped precompute's own (read from pre.json);
 *   no score, percentile or probability is typed as an expectation.
 *   The runs, seeds, numbers and league of E-265's section are planted in it. That the first twelve of fifteen lines
 *   always land there, and the last three never, is the rule of the run and no live figure.
 *
 * MUTATION
 *   The comparator that holds pre.json to the engine is re-run against a simulation on another seed and must go
 *   red; its red line is quoted (E-070).
 *   E-265: engines with one rule or one table of the fast claims run broken, one at a time, must each differ from
 *   waiverSim on a planted list; an engine whose waiverSim is broken must change the lists made up to 31 lines and
 *   none of the lists the fast way takes.
 *
 * PRIVACY
 *   Draft opponents appear as team names only.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const Module = require("module");
const ROOT = path.resolve(__dirname, "..");
const ENG = require(path.join(ROOT, "src", "mc_engine.js"));
const AN = require(path.join(ROOT, "src", "mc_analysis.js"));

let pass = 0, fail = 0;
const ok = (name, cond, detail, show) => {
  if (cond) { pass++; console.log("PASS " + name + (show && detail ? " — " + detail : "")); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : ""));
  return false;
};
const redLine = (name, cond, detail) => (cond ? null : "RED " + name + (detail ? " — " + detail : ""));
const finish = () => { console.log("SUITE mc_simulation " + pass + "/" + (pass + fail)); process.exit(fail ? 1 : 0); };
const readJson = (rel) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8")); } catch (e) { return null; } };
const near = (a, b, e) => Math.abs(a - b) <= e;
const pct = (x) => (100 * x).toFixed(1) + "%";

const SIM_N = 3000, TC_N = 2000, SIM_SEED = 7;       // frozen-ok: the kit's draws and seed, qa.js lines 111 and 116
const H2H_N = 4000, H2H_SEED = 5;                    // frozen-ok: kit qa.js line 120
const RACE_N = 1500, RACE_SEED = 3;                  // frozen-ok: kit qa.js line 124
const MC_RUNS = 200, MC_SEED = 5;                    // frozen-ok: kit qa.js line 249
const FAST_LINES = 30, FAST_ID = 65536, ROUNDS = 12; // frozen-ok: the two limits claimsMC states for its fast way, and waiverSim's rounds (E-265)
const NEAR_PROJ = 8, FLOOR = -5;                     // frozen-ok: kit qa.js lines 114 and 115
const LANDSLIDE = [0.05, 0.95];                      // frozen-ok: kit qa.js line 123
const TOP = 3;                                       // frozen-ok: a top three is three places

const MC = readJson("data/mc_data.json"), PRE = readJson("data/pre.json");
ok("the baked block and the precomputed results are readable", !!MC && !!PRE && !!PRE.classicSim && !!PRE.h2h, [!!MC, !!PRE].join(","));
if (!MC || !PRE) finish();
const M = ENG.create(MC), H = AN.mcHorizon(M, MC), focus = H.focus, me = MC.draft.me;

/* ---------------------------------------------------------------- Classic gameweek */
const cs = M.classicSquad();
if (cs) {
  const b = M.bestXI(cs.squad, focus), side = { xi: b.xi, bench: b.bench, benchGk: b.benchGk, captain: b.cap, vice: b.vice };
  const s1 = M.summarise(M.simulate(focus, [side], SIM_N, SIM_SEED)[0]), s2 = M.summarise(M.simulate(focus, [side], SIM_N, SIM_SEED)[0]), s3 = M.summarise(M.simulate(focus, [side], SIM_N, SIM_SEED + 1)[0]);
  ok("Classic GW" + focus + ": the same seed gives the same distribution to the last digit, and another seed a different one (mean " + s1.mean.toFixed(2) + ")",
    JSON.stringify(s1) === JSON.stringify(s2) && JSON.stringify(s1) !== JSON.stringify(s3), "");
  ok("Classic GW" + focus + ": the percentiles are ordered (" + [s1.min, s1.p10, s1.p25, s1.p50, s1.p75, s1.p90, s1.max].join(" ≤ ") + ")",
    s1.min <= s1.p10 && s1.p10 <= s1.p25 && s1.p25 <= s1.p50 && s1.p50 <= s1.p75 && s1.p75 <= s1.p90 && s1.p90 <= s1.max, "");
  const proj = b.tot + b.capV;
  ok("Classic GW" + focus + ": the simulated mean " + s1.mean.toFixed(1) + " sits within " + NEAR_PROJ + " of the projection " + proj.toFixed(1), Math.abs(s1.mean - proj) < NEAR_PROJ, "");
  ok("Classic GW" + focus + ": no simulated score falls below " + FLOOR + " (lowest " + s1.min + ")", s1.min > FLOOR, "");
  const tc = M.summarise(M.simulate(focus, [Object.assign({}, side, { tc: true })], TC_N, SIM_SEED)[0]), dc = M.summarise(M.simulate(focus, [side], TC_N, SIM_SEED)[0]);
  ok("Classic GW" + focus + ": a triple captain scores more than a double (" + tc.mean.toFixed(2) + " against " + dc.mean.toFixed(2) + ")", tc.mean > dc.mean, "");
} else ok("the Classic squad is in the block", false, "classicSquad() returned nothing");

/* ---------------------------------------------------------------- Draft head-to-head */
{
  const m = MC.draft.matches.find((x) => x.gw === focus && (x.a === me || x.b === me));
  ok("the Draft fixture list names my opponent in GW" + focus + (m ? " (" + (m.a === me ? m.b : m.a) + ")" : ""), !!m, "");
  if (m) {
    const on = m.a === me ? m.b : m.a, inPlay = focus === H.inPlay, now = MC.draft.rivalsNow || {};
    const mine = M.sideFromRoster(M.draftRoster(), focus, inPlay ? now[me] : null), theirs = M.sideFromRoster(M.draftRoster(on), focus, inPlay ? now[on] : null);
    const r = M.h2h(focus, mine, theirs, H2H_N, H2H_SEED);
    ok("GW" + focus + " head-to-head: win, draw and lose sum to one (" + pct(r.win) + " / " + pct(r.draw) + " / " + pct(r.lose) + ")", near(r.win + r.draw + r.lose, 1, 1e-9), "");
    ok("GW" + focus + " head-to-head is not a landslide either way (win " + pct(r.win) + ", inside " + LANDSLIDE.map(pct).join("–") + ")", r.win > LANDSLIDE[0] && r.win < LANDSLIDE[1], "");
  }
  /* a saved eleven once published: every manager whose picks the block carries */
  const pub = Object.keys(MC.draft.rivalsNow || {}), bad = [];
  pub.forEach((nm) => {
    const withPicks = M.sideFromRoster(M.draftRoster(nm), MC.gw.live, MC.draft.rivalsNow[nm]), without = M.sideFromRoster(M.draftRoster(nm), MC.gw.live, null);
    const pk = MC.draft.rivalsNow[nm].filter((k) => k.pos <= 11).map((k) => k.id).sort().join(",");
    if (!withPicks || !withPicks.saved || withPicks.xi.map((p) => p.id).sort().join(",") !== pk || !without || without.saved) bad.push(nm);
  });
  ok("a saved eleven is used once published: " + pub.length + " managers' published picks give saved sides with exactly those elevens, and no picks gives the best eleven",
    pub.length > 0 && bad.length === 0, bad.join(", "));
}

/* ---------------------------------------------------------------- title race */
{
  const race = M.titleRace(H.next, H.dEnd, RACE_N, RACE_SEED), n = MC.draft.entries.length;
  const first = race.reduce((s, r) => s + r.first, 0), top = race.reduce((s, r) => s + r.top3, 0);
  ok("title race to GW" + H.dEnd + ": finishing-first chances sum to one, top-three chances to three, every average finish inside 1–" + n + " (leader " + race[0].name + " " + pct(race[0].first) + ")",
    race.length === n && near(first, 1, 1e-6) && near(top, Math.min(TOP, n), 1e-6) && race.every((r) => r.pos >= 1 && r.pos <= n && r.first >= 0 && r.first <= 1), "first " + first + " top " + top);
}

/* ---------------------------------------------------------------- claims run */
{
  const r1 = M.claimsMC([{ name: "none", list: [] }], { runs: MC_RUNS, seed: MC_SEED }), r2 = M.claimsMC([{ name: "none", list: [] }], { runs: MC_RUNS, seed: MC_SEED });
  ok("the probabilistic waiver run repeats for a seed, and an empty list is worth exactly the roster as it stands (" + r1.base.toFixed(2) + ")",
    near(r1.res[0].mean, r2.res[0].mean, 1e-9) && near(r1.base, r1.res[0].mean, 1e-9) && JSON.stringify(r1.res[0]) === JSON.stringify(r2.res[0]), (r1.res[0].mean - r1.base).toExponential(2));
}

/* ---------------------------------------------------------------- claims run: the fast way gives waiverSim's figures (E-265)
   claimsMC works out which of my lines land by itself for a list of up to 30 lines, and through waiverSim for a longer one.
   A line that stands in a list already changes nothing when it is repeated at the end: by then its player has gone, or its
   drop has. So a list made up to 31 lines with its own first line is the same question, put to waiverSim. The lists share
   players and drops, repeat lines and name drops I do not hold. They are run against this block's own rivals, and in a
   planted league of eight whose teams want the same players as I do and as each other, name one drop for several claims,
   and name each other's drops: so the waiver order, the rounds, a player going once and a team dropping a player once all
   matter, whatever the week. A fifteen is worth a planted number, so two different fifteens do not look alike; a line that
   lands on a drop I do not hold leaves the fifteen as it is, and shows in how often each player lands. */
{
  const me = MC.draft.me, RUNS = 300, FULL = 2000, G = { g0: H.next, g1: H.dEnd };             // frozen-ok: how many runs this section makes; 2,000 is the claims search's own number
  const dice = (seed) => { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };   // frozen-ok: a common generator's constants
  const from = (rnd, L) => L[Math.floor(rnd() * L.length)], span = (a, n) => Array.from({ length: n }, (_, i) => a + i);
  const worth = (ids) => ids.reduce((t, id, i) => t + ((id * 7919 + i * 104729) % 1000003) / 1000003, 0);   // frozen-ok: primes; a planted value, no figure of the block
  const FILE = path.join(ROOT, "src", "mc_engine.js"), TEXT = fs.readFileSync(FILE, "utf8");
  const engine = (edits) => { let text = TEXT; for (const [a, b] of edits) { if (text.split(a).length !== 2) return { why: "not in src/mc_engine.js exactly once: " + a.slice(0, 70) }; text = text.replace(a, () => b); }
    try { const m = new Module(FILE + ".claims", null); m.filename = FILE + ".claims"; m.paths = module.paths; m._compile(text, m.filename); return { create: m.exports.create }; } catch (e) { return { why: "it did not load: " + e.message }; } };
  /* the planted rivals: an engine that reads their claims from the block where the block carries them */
  const PLANT = ["function rivalClaimLists(g0, g1, n) { const out = {};", "function rivalClaimLists(g0, g1, n) { if (DATA.draft.planted) return DATA.draft.planted; const out = {};"];
  const real = ENG.create(MC), roster = real.draftRoster().map((p) => p.id), TOP = Math.max(60000, ...roster), WANTED = span(TOP + 1, 60), DROPS = TOP + 201, OTHERS = span(TOP + 101, 20).concat(span(DROPS, 5));   // frozen-ok: planted numbers, above every player I hold
  const SEATS = 8, block = (place, busy, twins) => { const X = JSON.parse(JSON.stringify(MC)), d = X.draft, rnd = dice(17), rest = span(1, SEATS - 1).map((i) => ({ name: "planted team " + i }));   // frozen-ok: a planted league, so the size of the real one does not matter
    if (twins) rest[rest.length - 1].name = rest[0].name;                                       // two teams of one name share a list and a place in it, as waiverSim has it
    rest.splice(place, 0, d.entries.find((e) => e.name === me)); d.entries = rest; d.planted = {}; d.activity = {};
    rest.forEach((e, t) => { e.waiver = t + 1; if (e.name === me) return; d.activity[e.name] = { runs: 1e9, active: busy ? 1e9 : 0, claims: busy ? 8e9 : 0 };
      d.planted[e.name] = span(0, 8).map((i) => ({ add: from(rnd, WANTED), drop: DROPS + (t % 2 ? i : Math.floor(rnd() * 3)), gain: 8 - i })); }); return X; };   // frozen-ok: eight planted claims a team, on eight drops or on three
  const sound = engine([PLANT]), far = FAST_ID - 1;
  const lists = (seed, wanted, others) => { const rnd = dice(seed), out = [[{ add: wanted[0], drop: roster[0] }, { add: wanted[wanted.length > 1 ? 1 : 0], drop: roster[1] }]];   // the two lowest numbers the planted rivals want, so that most of theirs are above any of mine
    for (let i = 1; i < 36; i++) { const n = 1 + Math.floor(rnd() * (i % 3 ? 9 : FAST_LINES)), L = []; while (L.length < n) L.push(L.length && rnd() < 0.1 ? from(rnd, L) : { add: from(rnd, rnd() < 0.7 ? wanted : others), drop: rnd() < 0.9 ? from(rnd, roster) : from(rnd, others) }); out.push(L); }
    out.push(span(0, FAST_LINES).map((i) => (i < FAST_LINES - 2 ? { add: wanted[0], drop: roster[0] } : { add: others[i % 2], drop: roster[1 + i % 2] })));   // thirty lines, the last two of which land
    out.push([{ add: far, drop: roster[0] }, { add: far, drop: roster[1] }, { add: others[0], drop: far }, { add: others[1], drop: far }]);                    // the largest number the fast way takes
    out.push([{ add: FAST_ID, drop: roster[0] }, { add: FAST_ID, drop: roster[1] }, { add: others[0], drop: FAST_ID }]); return out; };                          // and the first it does not
  const long = (L) => L.concat(Array(FAST_LINES + 1 - L.length).fill(L[0]));
  const run = (E, Ls, value, runs) => E.claimsMC(Ls.map((L, i) => ({ name: String(i), list: L })), Object.assign({ runs: runs || RUNS, seed: MC_SEED, value }, G)).res;
  const unlike = (A, B) => A.map((a, i) => i).filter((i) => ["mean", "p10", "p90", "land"].some((k) => JSON.stringify(A[i][k]) !== JSON.stringify(B[i][k])));
  /* the other ways a list can be asked: on one run, in a call of its own, and among as many lists and runs as fill more than sixteen bits */
  const once = (E, c) => unlike(run(E, c.Ls, worth, 1), c.slow1).length, single = (E, c) => c.few.filter((L, i) => unlike(run(E, [L], worth), [c.slow[i]]).length).length, full = (E, c) => unlike(run(E, c.Ls.slice(0, 35).concat(c.few), worth, FULL).slice(-c.few.length), c.slowFull).length;
  const favourites = [].concat.apply([], Object.values(real.rivalClaimLists(G.g0, G.g1, 8)).map((L) => L.map((c) => c.add))), pool = real.waiverPool().filter((p) => p.st === "a").map((p) => p.id);
  const CASES = [{ name: "this block's own rivals", E: real, Ls: lists(11, favourites.length ? favourites : pool, pool) }].concat([["I choose first", 0], ["I choose in the middle, two rivals of one name", SEATS / 2, true], ["I choose last", SEATS - 1]].map(([name, place, twins], k) => { const X = block(place, true, twins); return { name: "planted rivals, " + name, X, E: sound.create ? sound.create(X) : null, Ls: lists(12 + k, WANTED, OTHERS) }; })).filter((c) => c.E);
  CASES.forEach((c) => { c.few = c.Ls.slice(0, 5); c.fast = run(c.E, c.Ls, worth); c.slow = run(c.E, c.Ls.map(long), worth); c.slow1 = run(c.E, c.Ls.map(long), worth, 1); c.slowFull = run(c.E, c.few.map(long), worth, FULL); c.bad = unlike(c.fast, c.slow); });
  ok("E-265 the fast way through a claims run gives waiverSim's figures to the last digit (mean, p10, p90, how often each player lands): " + CASES.map((c) => c.Ls.length + " lists against " + c.name).join("; ") + "; " + RUNS + " runs each",
    CASES.length === 4 && CASES.every((c) => c.bad.length === 0), sound.why || CASES.filter((c) => c.bad.length).map((c) => c.name + ": list " + c.bad[0] + " " + JSON.stringify(c.fast[c.bad[0]]).slice(0, 160) + " against " + JSON.stringify(c.slow[c.bad[0]]).slice(0, 160)).join("; "));
  const ways = CASES.map((c) => [once(c.E, c), single(c.E, c), full(c.E, c)]);
  ok("E-265 the same on a single run, for a list in a call of its own, and for five lists at the end of a call of forty on " + FULL + " runs", ways.length === 4 && ways.every((w) => w.every((n) => n === 0)), JSON.stringify(ways));
  /* the engine's own value of a roster, on lists that keep its shape */
  const free = (id) => real.waiverPool().filter((p) => p.p === real.P[id].p && p.st === "a"), can = roster.filter((id) => free(id).length > 0);
  const shape = can.length ? span(0, 8).map((k) => { const rnd = dice(101 + k), L = []; while (L.length < 2 + k) { const d = from(rnd, can); L.push({ add: from(rnd, free(d)).id, drop: d }); } return L; }) : [];   // frozen-ok: eight planted lists of two to nine lines
  const own = unlike(run(real, shape), run(real, shape.map(long)));
  ok("E-265 the same with the engine's own value of a roster to GW" + H.dEnd + ", on " + shape.length + " lists that keep its shape" + (can.length ? "" : " (no fit player is free in any position I hold)"), own.length === 0, "list " + own[0]);
  /* the figures of a list of one line, counted again: it lands in so many runs, and is worth one planted number when it does and another when it does not */
  const LAST = CASES[CASES.length - 1], FIRST = CASES[1], line = WANTED.map((add) => [{ add, drop: roster[0] }]), told = run(LAST.E, line, worth), base = worth(roster);
  const again = told.map((r, i) => { const k = Math.round(r.land[WANTED[i]] * RUNS), v = Array(RUNS - k).fill(base).concat(Array(k).fill(worth([WANTED[i]].concat(roster.slice(1))))).sort((a, b) => a - b); return { k, same: r.mean === v.reduce((t, x) => t + x, 0) / RUNS && r.p10 === v[Math.floor(0.1 * RUNS)] && r.p90 === v[Math.floor(0.9 * RUNS) - 1] }; });   // frozen-ok: the tenth and ninetieth percentiles are what the figures are
  ok("E-265 the mean, p10 and p90 of a list of one line are its two outcomes, counted again by how often it lands (" + again.filter((x) => x.k > 0 && x.k < RUNS).length + " of " + again.length + " lines land in some runs only)", again.every((x) => x.same) && again.some((x) => x.k > 0 && x.k < RUNS), "line " + again.findIndex((x) => !x.same));
  /* the cap: with nobody else lodging, a list of fifteen that could all go through lands its first twelve and no more */
  const ALONE = block(SEATS - 1, false), fifteen = roster.map((d, i) => ({ add: OTHERS[i], drop: d })), cap = sound.create ? run(sound.create(ALONE), [fifteen, long(fifteen)], worth) : [], share = (r) => fifteen.map((c) => r.land[c.add]);
  ok("E-265 no run lets more than twelve lines land: with nobody else lodging, of " + fifteen.length + " lines that could all go through the first twelve always land and the others never, either way",
    cap.length === 2 && fifteen.length > ROUNDS && cap.every((r) => share(r).every((v, i) => v === (i < ROUNDS ? 1 : 0))) && unlike([cap[0]], [cap[1]]).length === 0, cap.map((r) => share(r).join(" ")).join(" | "));
  /* mutations: one rule or one table of the fast way broken at a time, each asked where it matters */
  const on = (c) => (m) => unlike(run(m.create(c.X), c.Ls, worth), c.slow).length, at = (how, c) => (m) => how(m.create(c.X), c), alone = (m) => unlike(run(m.create(ALONE), [fifteen], worth), [cap[1]]).length;
  const THEIRS = "if (taken[x] === stamp || gone[y] === stamp) continue;", MINE = "if (taken[a[i]] === stamp || gone[d[i]] === stamp) continue;", CAP = (n) => "round <= " + n + "; round++) { let any = false;\n        for (let q";
  const MUT = [["a rival takes a player who has gone", on(LAST), [THEIRS, "if (gone[y] === stamp) continue;"]], ["a rival drops one player twice", on(LAST), [THEIRS, "if (taken[x] === stamp) continue;"]],
    ["my line takes a player who has gone", on(LAST), [MINE, "if (gone[d[i]] === stamp) continue;"]], ["my line drops one player twice", on(LAST), [MINE, "if (taken[a[i]] === stamp) continue;"]],
    ["one table of drops for the whole league", on(LAST), ["out.push((i % T) * ID + c.drop);", "out.push(c.drop);"], ["(c) => meAt * ID + c.drop)", "(c) => c.drop)"]],
    ["a player I have landed is still free for the others", on(FIRST), ["taken[a[i]] = stamp; gone[d[i]] = stamp; mask |= 1 << i;", "gone[d[i]] = stamp; mask |= 1 << i;"]],
    ["eleven rounds", alone, [CAP(12), CAP(11)]], ["thirteen rounds", alone, [CAP(12), CAP(13)]], ["the rivals stop after five rounds", on(LAST), ["let i = at[t]; while (i < end) {", "let i = at[t]; while (i < end && round <= 5) {"]],
    ["the waiver order turned round", on(FIRST), ["const t = turn[q];", "const t = turn[turn.length - 1 - q];"]], ["my last line never looked at", on(LAST), ["if (my >= n) return mask; }", "if (my >= n - 1) return mask; }"]],
    ["what one run took is taken in the next", on(LAST), ["{ stamp++; for (let t = 0;", "{ if (!stamp) stamp++; for (let t = 0;"]], ["what one list took is taken for the next list", at(once, LAST), ["const vals = [], land = {};", "stamp = 0; const vals = [], land = {};"]],
    ["the runs counted in sixteen bits", at(full, LAST), ["taken = new Int32Array(ID)", "taken = new Uint16Array(ID)"]], ["the rivals' claims counted in sixteen bits", at(full, LAST), ["FROM = Int32Array.from(from)", "FROM = Uint16Array.from(from)"]],
    ["an outcome counted once however often it comes", on(LAST), ["land[c.add] += x.n;", "land[c.add]++;"]], ["every outcome worth the roster as it stands", on(LAST), ["x = { v: value(after), n: 0 };", "x = { v: value(roster), n: 0 };"]],
    ["the largest number has no cell of its own", on(LAST), ["ID = Math.max(ID, c.add + 1, c.drop + 1);", "ID = Math.max(ID, c.add, c.drop);"]], ["a number only a rival names has no cell", at(single, LAST), ["if (quick) [theirs, orderings", "if (quick) [orderings"]]];   // frozen-ok: the rounds are the rule under test
  const got = MUT.map(([name, ask, ...edits]) => { const m = engine([PLANT].concat(edits)); return m.create ? { name, n: ask(m) } : { name, n: 0, why: m.why }; });
  ok("mutation: each of " + MUT.length + " engines with one rule or table of the fast way broken differs from waiverSim on a planted list (" + got.map((x) => x.name + ": " + x.n).join(", ") + ")", got.every((x) => x.n > 0), got.filter((x) => !x.n).map((x) => x.name + (x.why ? ": " + x.why : ": no list differs")).join("; "));
  const deaf = engine([PLANT, ["return { log, mine: log.filter((x) => x.who === DATA.draft.me), taken };", "return { log, mine: [], taken };"]]), Ed = deaf.create ? deaf.create(LAST.X) : null, under = LAST.Ls.slice(0, -1), n1 = Ed ? unlike(run(Ed, under, worth), LAST.fast).length : -1, n2 = Ed ? unlike(run(Ed, under.map(long), worth), LAST.slow).length : -1;
  ok("mutation: an engine whose waiverSim lands nothing of mine changes " + n2 + " of the " + under.length + " lists made up to " + (FAST_LINES + 1) + " lines and none of the same lists as they are, so the two ways compared here are two", n1 === 0 && n2 > 0, deaf.why || "short " + n1 + ", long " + n2);
}

/* ---------------------------------------------------------------- the shipped numbers are the engine's */
const FIELDS = ["gw", "draws", "seed", "mean", "sd", "p10", "p25", "p50", "p75", "p90", "min", "max"];
function diff(a, b, keys) { return keys.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => k + " " + JSON.stringify(a[k]) + " vs " + JSON.stringify(b[k])); }
const N_PRE = "data/pre.json's Classic simulation is classicGameweekSim run here on its draws and seed, field for field";
{
  const S = AN.classicGameweekSim(M, MC, { draws: PRE.classicSim.draws, seed: PRE.classicSim.seed });
  const d = S ? diff(PRE.classicSim, S, FIELDS.concat(["game", "saved"])) : ["not computed"];
  ok(N_PRE + " (GW" + PRE.classicSim.gw + ", " + PRE.classicSim.draws + " draws, p50 " + PRE.classicSim.p50 + ")", d.length === 0, d.join("; "));
  const Hh = AN.headToHead(M, MC, { draws: PRE.h2h.draws, seed: PRE.h2h.seed });
  const dh = Hh ? diff(PRE.h2h, Hh, ["game", "gw", "opp", "mySaved", "theirSaved", "draws", "seed", "win", "draw", "lose"]).concat(diff(PRE.h2h.me, Hh.me, FIELDS.slice(3)), diff(PRE.h2h.them, Hh.them, FIELDS.slice(3))) : ["not computed"];
  ok("data/pre.json's head-to-head is headToHead run here on its draws and seed, field for field (GW" + PRE.h2h.gw + " v " + PRE.h2h.opp + ", win " + pct(PRE.h2h.win) + ")", dh.length === 0, dh.join("; "));
  /* mutation: the same comparator against the simulation on the next seed */
  const S2 = AN.classicGameweekSim(M, MC, { draws: PRE.classicSim.draws, seed: PRE.classicSim.seed + 1 }), d2 = diff(PRE.classicSim, S2, FIELDS);
  const line = redLine(N_PRE, d2.length === 0, d2.slice(0, 3).join("; "));
  ok("mutation: a simulation on another seed turns the pre.json comparator red", line !== null, line ? "red: " + line : "the comparator stayed green", true);
}

finish();
