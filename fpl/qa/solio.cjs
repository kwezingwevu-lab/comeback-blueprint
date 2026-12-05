#!/usr/bin/env node
/* qa/solio.cjs — the second view (pipeline/solio.cjs, E-236): Solio Analytics' public feed, its record and the tie-breaks.

   Each rule is stated as the rule it stands for (E-193), never as the day's reading, and each carries at least one mutation that
   goes red: a copy of pipeline/solio.cjs (or of the file the rule is about) with one anchor replaced, loaded beside the real one,
   fed to the same rule. No network: the committed GW14 fixture and an injected fetch. It writes only under a temporary root it
   creates and removes.

     node qa/solio.cjs */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const Module = require("module");
const ROOT = path.join(__dirname, "..");
const SOL = require(path.join(ROOT, "pipeline", "solio.cjs"));
const rd = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));
let pass = 0, fail = 0, skipped = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log("PASS " + name + (detail ? " — " + detail : "")); } else { fail++; console.log("FAIL " + name + (detail ? " — " + detail : "")); } };
const skip = (name, why) => { skipped++; console.log("SKIP " + name + " — " + why); };
const t0 = Date.now();
function loadMutant(file, pairs) {
  let src = fs.readFileSync(file, "utf8");
  (Array.isArray(pairs[0]) ? pairs : [pairs]).forEach(([a, r]) => {
    if (src.split(a).length !== 2) throw new Error("mutation anchor not found exactly once in " + path.basename(file) + ": " + a.slice(0, 70));
    src = src.replace(a, () => r);
  });
  const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src, file); return m.exports;
}
const SOLF = path.join(ROOT, "pipeline", "solio.cjs");
const mutantSO = (a, r) => loadMutant(SOLF, r === undefined ? a : [a, r]);
/* a rule passes on the real module and fails on every mutant */
function bites(name, rule, mutants, detail) {
  let real; try { real = rule(SOL); } catch (e) { real = "threw " + e.message; }
  const res = mutants.map(([label, mk]) => { let M, v; try { M = mk(); } catch (e) { return label + ": ANCHOR " + e.message; } try { v = rule(M); } catch (e) { v = "threw " + e.message; } return v === true ? label + ": NOT CAUGHT" : null; }).filter(Boolean);
  ok(name, real === true && res.length === 0, (real === true ? "" : "real: " + real + " · ") + (res.length ? res.join(" · ") : mutants.length + " mutation(s) caught") + (detail ? " · " + detail : ""));
}

const MC = rd("data/mc_data.json"), PLAN = rd("data/plan.json"), STATE = rd("state/kwezi.json"), PRE = rd("data/pre.json");
const FIXF = path.join(ROOT, "qa", "fixtures", "solio", "gw14_snapshot.json"), FIX = JSON.parse(fs.readFileSync(FIXF, "utf8"));
const ME = SOL.freshME(MC), P = ME.P, HASH = require(path.join(ROOT, "pipeline", "export.js")).buildInput(MC, ME).hash;
const nm = (id) => (P[id] ? P[id].n : "#" + id);
const LUS = SOL.lineupsToDecide(MC, PLAN, STATE, PRE.claims);
const LP = LUS.find((l) => l.game === "classic" && l.source === "plan"), LA = LUS.find((l) => l.game === "classic" && l.source === "asis"), LF = LUS.find((l) => l.game === "draft" && l.source === "field");
const ep = (id, g) => Number(ME.ep(P[id], g || MC.gw.next));
const view = (s, extra) => Object.assign({ s, cutoff: 4.358, boundOk: true, unknownKeys: [], P }, extra || {});
const idOf = (n, pool) => (pool || []).find((id) => P[id] && P[id].n === n);
const att = (L) => L.base.xi.filter((id) => P[id].st === "a" && (P[id].p === 3 || P[id].p === 4)).sort((a, b) => ep(b) - ep(a));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "solio-qa-"));
process.on("exit", () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* gone */ } });
function tmpRoot(name, files) {
  const r = path.join(TMP, name); fs.mkdirSync(path.join(r, "data"), { recursive: true });
  Object.keys(files).forEach((k) => fs.writeFileSync(path.join(r, k), typeof files[k] === "string" ? files[k] : JSON.stringify(files[k])));
  return r;
}
const MCTXT = fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8"), PRETXT = fs.readFileSync(path.join(ROOT, "data", "pre.json"), "utf8");

/* ═════════ SO1 the parser is total on junk; every exported function is total ═════════ */
{
  const row = (o) => Object.assign({ name: "Haaland", team: "MCI", position: "FWD", price: 150, prPoints: 6.1 }, o);
  const top = (rows) => ({ generatedAt: "2026-12-05T10:00:00Z", gameweek: 14, deadlineIso: "2026-12-05T11:00:00Z", topProjected: rows });
  const deep = {}; let d = deep; for (let i = 0; i < 2000; i++) { d.x = {}; d = d.x; }
  const proto = JSON.parse('{"__proto__": {"topProjected": [1]}, "generatedAt": "2026-12-05T10:00:00Z", "gameweek": 14, "deadlineIso": "2026-12-05T11:00:00Z"}');
  const JUNK = [null, undefined, NaN, 0, "", "{", [], {}, deep, top(Array.from({ length: 100000 }, (_, i) => row({ name: "P" + i, prPoints: 5 }))),
    top([row({ name: 7 }), row({ team: 3 })]), top([row({ prPoints: NaN })]), top([row({ name: "Good" }), row({ prPoints: Infinity }), row({ prPoints: "6.1" }), row({ prPoints: 99 })]),
    Object.assign(top([row({})]), { gameweek: 0 }), Object.assign(top([row({})]), { gameweek: 39 }), Object.assign(top([row({})]), { gameweek: "14" }),
    Object.assign(top([row({})]), { generatedAt: "x" }), top([row({ position: "GK" })]), top([row({ team: "Man Utd" })]), top([row({ name: "" }), row({ name: "x".repeat(500) })]), proto];
  const outs = JUNK.map((j) => { try { return SOL.parseFeed(j); } catch (e) { return { threw: e.message }; } });
  const bad = outs.map((o, i) => (o.threw ? i + " threw" : (o.ok === false && typeof o.why === "string" && o.why) || (o.ok === true && o.counts.rejected >= 0) ? null : i + " neither")).filter(Boolean);
  const rejCount = (o) => (o.ok ? o.counts.rejected : -1);
  ok("SO1a parseFeed is total on 21 junk kinds: never throws; ok false with a why, or bad rows rejected and counted", bad.length === 0 && outs[11].ok === false && rejCount(outs[12]) === 3 && outs[20].ok === false, bad.join(", "));
  // every exported function, fed junk (and src/engine.js where an engine belongs, E-236 A9), returns without throwing
  const EJ = require(path.join(ROOT, "src", "engine.js"));
  const fns = Object.keys(SOL).filter((k) => typeof SOL[k] === "function" && ["run", "fetchFeed"].indexOf(k) < 0);
  const thrown = [];
  fns.forEach((k) => [[], [null, null, null, null, null, null], [EJ, EJ, EJ, EJ, EJ], [1, "x", NaN, [], {}, true]].forEach((args) => { try { SOL[k].apply(null, args); } catch (e) { thrown.push(k + "(" + args.length + "): " + e.message); } }));
  const ej = SOL.baseFromFifteen(LA.fifteen, EJ, 14, true) === null && SOL.decideLineup(EJ, view({}), LP, 1).decisions.length === 0 && SOL.baseClassicWeek(PLAN.plan.weeks[0], EJ, null).cap === PLAN.plan.weeks[0].cap;
  ok("SO1b every exported function is total on junk, and src/engine.js passed as the engine gives the neutral value (A9)", thrown.length === 0 && ej, thrown.slice(0, 3).join(" | ") + " · " + fns.length + " functions");
  bites("SO1c the guards bite: a NaN figure is rejected, and unparseable text is named 'not JSON'", (S) => S.parseFeed(top([row({ prPoints: NaN })])).ok === false && S.parseFeed("{").why === "not JSON", [
    ["finiteness guard removed", () => mutantSO("fin(r.prPoints) && r.prPoints >= -5 && r.prPoints <= 30", "r.prPoints !== undefined")],
    ["try/catch around JSON.parse removed", () => mutantSO('try { F = JSON.parse(raw); } catch (e) { return bad("not JSON"); }', "F = JSON.parse(raw);")]]);
}

/* ═════════ SO2 the committed fixture parses ═════════ */
{
  const tpMin = Math.min.apply(null, FIX.topProjected.map((r) => r.prPoints));
  bites("SO2 the GW14 fixture: GW14, 135 rows, 60 distinct, the cutoff is topProjected's smallest figure, the bound holds", (S) => { const q = S.parseFeed(FIX);
    return q.ok && q.gameweek === 14 && q.counts.rows === 135 && q.counts.distinct === 60 && Math.abs(q.cutoff - tpMin) < 1e-12 && q.boundOk === true && q.topN === 30; },
    [["cutoff from topProjected[0]", () => mutantSO("const cutoff = Math.min.apply(null, tp)", "const cutoff = tp[0]")]], "cutoff " + tpMin.toFixed(4));
}

/* ═════════ SO3 matching by exact name, club and position, never guessed ═════════ */
{
  const q = SOL.parseFeed(FIX);
  let blk = null; try { blk = JSON.parse(cp.execSync("git show 5bf4419:fpl/data/mc_data.json", { cwd: ROOT, maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).toString()); } catch (e) { blk = null; }
  const sound = (S, mcx, rows) => { const m = S.mapRows(rows, mcx), byId = {}; mcx.players.forEach((p) => { byId[p.id] = p; });
    const ids = m.players.map((x) => x.id); const uniq = new Set(ids).size === ids.length;
    const same = m.players.every((x) => byId[x.id] && byId[x.id].n.normalize("NFC") === x.name.normalize("NFC") && byId[x.id].t === x.team && byId[x.id].p === SOL.POS[x.pos]);
    return { m, ok: uniq && same && m.counts.matched + m.counts.unmatched + m.counts.ambiguous === rows.length }; };
  if (blk) { const r = sound(SOL, blk, q.rows); ok("SO3a on the block at 5bf4419 every matched id has the same name, club and position, ids are unique and the counts add up", r.ok && r.m.counts.matched === 60, JSON.stringify(r.m.counts)); }
  else skip("SO3a (the block at 5bf4419)", "NOT RUN: this checkout has no history holding 5bf4419");
  const hal = MC.players.find((p) => p.n === "Haaland"), mu = MC.players.find((p) => p.n === "Muharemović");
  const planted = clone(MC); planted.players.push(Object.assign(clone(hal), { id: 99991 }));
  const rows = [{ name: "Haaland", team: "MCI", pos: "FWD", s: 6, lists: "P", price: 150 }, { name: "Nobody", team: "MCI", pos: "FWD", s: 5, lists: "P", price: 50 },
    { name: mu.n, team: "ARS", pos: "DEF", s: 4, lists: "P", price: 50 }, { name: mu.n.normalize("NFD"), team: mu.t, pos: "DEF", s: 4.5, lists: "P", price: 50 }];
  bites("SO3b a duplicated player is ambiguous and dropped, an unknown name and a right name on the wrong club are not found, a decomposed name still matches", (S) => {
    const m = S.mapRows(rows, planted), r = sound(S, planted, rows);
    return r.ok && m.counts.ambiguous === 1 && m.counts.unmatched === 2 && m.players.length === 1 && m.players[0].id === mu.id && m.unknownKeys.indexOf("MCI|4") >= 0 && !m.players.some((x) => x.id === 99991 || x.id === hal.id); }, [
    ["name-only matching", () => mutantSO([['const k = p.n.normalize("NFC") + "|" + p.t + "|" + p.p;', 'const k = p.n.normalize("NFC");'], ['idx.get(r.name.normalize("NFC") + "|" + r.team + "|" + POS[r.pos])', 'idx.get(r.name.normalize("NFC"))']])],
    ["the ambiguous case takes the first candidate", () => mutantSO("if (c.length === 1) {", "if (c.length >= 1) {")],
    ["normalize dropped", () => mutantSO('idx.get(r.name.normalize("NFC") + "|"', 'idx.get(r.name + "|"')]]);
}

/* ═════════ SO4 the cutoff rule: no number is ever invented for an unlisted player ═════════ */
{
  const [a0, a1] = att(LP), konsa = idOf("Konsa", LP.base.xi), rog = idOf("Rogers", LP.base.bench);
  bites("SO4 both listed; listed 0.2 above the cutoff against unlisted (an at-least gap); near the cutoff; neither listed; an unreadable club and position; a broken bound", (S) => {
    const v = view({ [a0]: 6.0, [a1]: 5.0, [rog]: 4.4 });
    const both = S.solioPick(v, a0, a1), far = S.solioPick(v, a0, konsa), near = S.solioPick(v, rog, konsa), none = S.solioPick(v, konsa, idOf("Hill", LP.base.xi));
    const unk = S.solioPick(view({ [a0]: 6.0 }, { unknownKeys: [P[konsa].t + "|" + P[konsa].p] }), a0, konsa), nb = S.solioPick(view({ [a0]: 6.0 }, { boundOk: false }), a0, konsa);
    return both.decidable && both.winner === a0 && Math.abs(both.gap - 1) < 1e-9 && !both.bound && far.decidable && far.winner === a0 && far.bound === true && Math.abs(far.gap - (6 - 4.358)) < 1e-6 &&
      !near.decidable && near.why === "near-cutoff" && !none.decidable && none.why === "neither-listed" && none.gap === null && !unk.decidable && unk.why === "unknown-row" && !nb.decidable && nb.why === "no-bound"; }, [
    ["the unknownKeys guard removed", () => mutantSO("(Array.isArray(view.unknownKeys) && view.unknownKeys.indexOf(key) >= 0)", "false")],
    ["boundOk ignored", () => mutantSO('if (view.boundOk !== true || !fin(view.cutoff)) return no("no-bound");', "")],
    ["an invented figure (the cutoff) for an unlisted player", () => mutantSO("const ha = has(a), hb = has(b);", "if (!has(a)) view.s[a] = view.cutoff; if (!has(b)) view.s[b] = view.cutoff; const ha = true, hb = true;")]]);
}

{
  // review, 5 Dec: a row the parser rejects may sit above the cutoff, so the bound is not trusted while any row is rejected
  const bad = clone(FIX); const k = bad.topProjected.findIndex((r) => r.name === "De Cuyper"); bad.topProjected[k].price = 999;
  const [a0] = att(LP), konsa = idOf("Konsa", LP.base.xi);
  bites("SO4b a copy with a rejected row has no bound, so a listed player is never placed above an unlisted one on it; a clean copy keeps its bound", (S) => {
    const q = S.parseFeed(bad), c = S.parseFeed(FIX);
    return q.ok && q.counts.rejected === 1 && q.boundOk === false && c.boundOk === true && S.solioPick(view({ [a0]: 6.0 }, { boundOk: q.boundOk }), a0, konsa).why === "no-bound"; },
    [["the rejected-row guard removed", () => mutantSO("const boundOk = counts.rejected === 0 && sorted &&", "const boundOk = sorted &&")]]);
}

/* ═════════ SO5 the level ═════════ */
{
  const vi = (L, level, S) => S.decideLineup(ME, view({}), L, level).decisions.find((d) => d.kind === "vice");
  const rest = LP.base.xi.filter((id) => id !== LP.base.cap && P[id].st === "a").sort((a, b) => ep(b) - ep(a)), stake = ep(rest[0]) - ep(rest[1]);
  bites("SO5 levelFor: tol 0.39 gives 0.39, 1.1 gives the 0.4 cap, none gives no-level, Draft the cap (N3); a stake equal to the level is level, 0.001 over is not", (S) => {
    const L1 = S.levelFor({ horizons: { tol: 0.39 } }, "classic"), L2 = S.levelFor({ horizons: { tol: 1.1 } }, "classic"), L3 = S.levelFor({}, "classic"), L4 = S.levelFor(PLAN, "draft");
    return L1.level === 0.39 && L1.from === "tol" && L2.level === 0.4 && L2.from === "cap" && L3.level === null && L3.why === "no-level" && L4.level === 0.4 && L4.from === "cap" &&
      vi(LP, stake, S).outcome !== "not-level" && vi(LP, stake - 0.001, S).outcome === "not-level"; }, [
    ["< for <=", () => mutantSO("Math.abs(stake) <= level + EPS", "Math.abs(stake) < level - EPS")],
    ["the cap removed", () => mutantSO("Math.min(LEVEL_CAP, tol)", "tol")]], "vice stake " + stake.toFixed(4));
}

/* ═════════ SO6 every decision kind, on the committed plan's first week with planted figures ═════════ */
{
  const [a0, a1] = att(LP), konsa = idOf("Konsa", LP.base.xi), rog = idOf("Rogers", LP.base.bench), defs = LP.base.xi.filter((id) => P[id].p === 2);
  const final = (r) => r.final, take = (r, k) => r.decisions.filter((d) => d.kind === k && d.outcome === "taken");
  // armband to the second attacker; never to a defender however Solio prefers him
  const sDef = { [a1]: 9, [a0]: 2 }; defs.forEach((id) => { sDef[id] = 20; });
  bites("SO6a the armband moves between the eleven's two best unflagged attackers only (C1 rule 2), never to a defender", (S) => {
    const r = S.decideLineup(ME, view(sDef), LP, 3.0); return take(r, "armband").length === 1 && final(r).cap === a1 && defs.indexOf(final(r).cap) < 0; },
    [["candidates widened to the whole eleven", () => mutantSO("const att = cur.xi.filter((id) => ok(id) && (P[id].p === 3 || P[id].p === 4)).sort(by);", "const att = cur.xi.filter((id) => ok(id)).sort(by);")]]);
  // a flagged attacker never takes the armband
  const MCf = clone(MC); MCf.players.find((p) => p.id === a1).st = "d"; const MEf = SOL.freshME(MCf);
  const rf = SOL.decideLineup(MEf, Object.assign(view({ [a1]: 20, [a0]: 1 }), { P: MEf.P }), LP, 3.0);
  ok("SO6b a flagged attacker never gets the armband or the vice, however strongly Solio Analytics prefers him", rf.final.cap !== a1 && rf.final.vice !== a1, "cap " + nm(rf.final.cap) + ", vice " + nm(rf.final.vice));
  // place: legal swaps only, at most one, never the captain or vice benched, C1 rule 3, the armband read again after a swap
  const gk2 = LP.base.gk2[0];
  bites("SO6c a starting place moves only through a legal swap (one keeper, the formation bounds, a keeper only for the keeper), at most once", (S) => {
    const r = S.decideLineup(ME, view({ [gk2]: 20, [LP.base.xi.find((id) => P[id].p === 1)]: 19.95 }), LP, 9.0), r2 = S.decideLineup(ME, view({ [rog]: 9, [idOf("Gomez", LP.base.bench)]: 9 }), LP, 9.0);
    return S.legalXi(final(r).xi, P) && S.legalXi(final(r2).xi, P) && take(r2, "place").length <= 1 && r2.decisions.filter((d) => d.kind === "place").length === 1; },
    [["the legality check removed", () => mutantSO("if (!legalXi(xi2, P)) return;", "")]]);
  const sH = {}; LP.base.xi.forEach((id) => { sH[id] = 19.9; }); sH[LP.base.cap] = 0.1; sH[rog] = 20;
  bites("SO6d a place swap never benches the captain or the vice (A2)", (S) => { const r = S.decideLineup(ME, view(sH), LP, 9.0); return final(r).xi.indexOf(LP.base.cap) >= 0 && final(r).xi.indexOf(LP.base.vice) >= 0; },
    [["the captain benched by a swap", () => mutantSO("if (classic && (s === cur.cap || s === cur.vice)) return;", "")]]);
  const eze = MC.players.find((p) => p.p === 3 && p.st === "a" && ME.rateOf(p).pStart < 0.5 && LP.fifteen.indexOf(p.id) < 0);
  const L3 = clone(LP); L3.base.bench[0] = eze.id;
  bites("SO6e C1 rule 3: a player under 0.5 to start is never promoted over one at 0.75 or more", (S) => { const r = S.decideLineup(ME, view({ [eze.id]: 20 }), L3, 9.0); return final(r).xi.indexOf(eze.id) < 0; },
    [["rule 3 removed", () => mutantSO('if (rs && rt && rs.pStart < 0.5 && rt.pStart >= 0.75) return { outcome: "flagged", why: "C1 rule 3", pk: null };', "")]], nm(eze.id) + " planted on the bench");
  const bf = MC.players.find((p) => p.n === "B.Fernandes"), L4 = clone(LP); L4.base.bench[0] = bf.id;
  bites("SO6f after a place swap the armband and vice are read again from the new eleven (A2)", (S) => {
    const r = S.decideLineup(ME, view({ [bf.id]: 20 }), L4, 2.0), v = r.decisions.find((d) => d.kind === "armband");
    return final(r).xi.indexOf(bf.id) >= 0 && v && v.other === bf.id; },
    [["the armband read from the eleven before the swap", () => mutantSO("const att = cur.xi.filter((id) => ok(id) && (P[id].p === 3 || P[id].p === 4)).sort(by);", "const att = base.xi.filter((id) => ok(id) && (P[id].p === 3 || P[id].p === 4)).sort(by);")]]);
  // the flag rule on the bench: a flagged bench player is never promoted
  const MCb = clone(MC); MCb.players.find((p) => p.id === rog).st = "d"; const MEb = SOL.freshME(MCb);
  bites("SO6g the flag rule: a flagged bench player is never put into the eleven", (S) => { const r = S.decideLineup(MEb, Object.assign(view({ [rog]: 20, [konsa]: 1 }), { P: MEb.P }), LP, 2.0); return final(r).xi.indexOf(rog) < 0; },
    [["the flag rule removed", () => mutantSO('if (!ok(c.b)) return { outcome: "flagged", why: "flagged", pk: null };', "")]]);
  // Triple Captain doubles the armband stake; Bench Boost skips place and bench; a fixed week makes none; Draft has no armband or vice
  const LT = clone(LP); LT.chip = "3xc"; const LB = clone(LP); LB.chip = "bboost"; const LX = clone(LP); LX.fixed = true;
  bites("SO6h Triple Captain doubles the armband and vice stakes; Bench Boost skips place and bench; a fixed week makes one decision and changes nothing; Draft has no armband or vice", (S) => {
    const d = S.decideLineup(ME, view({}), LT, 0.4).decisions.find((x) => x.kind === "armband"), b = S.decideLineup(ME, view({ [rog]: 20 }), LB, 9), x = S.decideLineup(ME, view({ [rog]: 20 }), LX, 9), f = S.decideLineup(ME, view({}), LF, 9);
    return d && Math.abs(d.stake - Math.round((ep(a0) - ep(a1)) * 2 * 1000) / 1000) < 1e-9 && !b.decisions.some((y) => (y.kind === "place" || y.kind === "bench") && y.outcome === "taken") && b.decisions.some((y) => y.outcome === "chip") &&
      x.decisions.length === 1 && x.decisions[0].outcome === "fixed" && JSON.stringify(x.final) === JSON.stringify(LX.base) && !f.decisions.some((y) => y.kind === "armband" || y.kind === "vice") && f.final.cap === null; },
    [["no doubling in a Triple Captain week", () => mutantSO('const m = lu.chip === "3xc" ? 2 : 1;', "const m = 1;")]]);
  // bench: the adjacent pass, keeper last
  const b0 = LP.base.bench[0], b1 = LP.base.bench[1], rb = SOL.decideLineup(ME, view({ [b1]: 9, [b0]: 2 }), Object.assign(clone(LP), { chip: "-" }), 9);
  ok("SO6i the bench pass swaps an adjacent level pair Solio Analytics separates, and the keeper stays last", rb.final.gk2.length === 1 && P[rb.final.gk2[0]].p === 1 && rb.final.bench.every((id) => P[id].p !== 1) && rb.decisions.filter((d) => d.kind === "bench").length >= 1,
    rb.decisions.filter((d) => d.kind === "bench").map((d) => d.outcome).join(","));
}

/* ═════════ SO7 the minimum gap ═════════ */
{
  const rest = LP.base.xi.filter((id) => id !== LP.base.cap && P[id].st === "a").sort((a, b) => ep(b) - ep(a));
  bites("SO7 Solio Analytics' gap: 0.19 is small-gap, 0.20 is taken", (S) => {
    const v19 = S.decideLineup(ME, view({ [rest[0]]: 5.0, [rest[1]]: 5.19 }), LP, 1).decisions.find((d) => d.kind === "vice"), v20 = S.decideLineup(ME, view({ [rest[0]]: 5.0, [rest[1]]: 5.2 }), LP, 1).decisions.find((d) => d.kind === "vice");
    return v19.outcome === "small-gap" && v20.outcome === "taken"; }, [["MIN_GAP set to 0", () => mutantSO("const MIN_GAP = 0.2;", "const MIN_GAP = 0;")]]);
}

/* ═════════ SO8 the usability guards ═════════ */
{
  const g15 = MC.gw.events.find((e) => e.id === 15);
  const MC15 = Object.assign(clone(MC), { asOf: "2026-12-11T12:00:00.000Z" }); MC15.gw = Object.assign({}, MC.gw, { next: 15 });
  const sol = { ok: true, blockHash: "H", gameweek: 15, deadlineIso: g15.dl, generatedAt: "2026-12-11T10:00:00.000Z", players: [] };
  const at = (o, m) => Object.assign({}, sol, o);
  const age = (h) => new Date(Date.parse(MC15.asOf) - h * 3.6e6).toISOString();
  const cases = { "no-feed": [at({ ok: false }), MC15], "other-block": [at({ blockHash: "X" }), MC15], "other-gw": [at({ gameweek: 16 }), MC15], "before-first": [at({ gameweek: 14 }), Object.assign(clone(MC), {})],
    "deadline-mismatch": [at({ deadlineIso: "2026-12-12T14:30:00Z" }), MC15], "after-deadline": [at({ generatedAt: g15.dl }), Object.assign(clone(MC15), { asOf: "2026-12-12T14:00:00Z" })], stale: [at({ generatedAt: age(12.01) }), MC15] };
  cases["before-first"][1].gw = Object.assign({}, MC.gw); cases["before-first"][0] = at({ gameweek: 14, deadlineIso: MC.gw.events.find((e) => e.id === 14).dl, generatedAt: "2026-12-05T10:00:00Z" });
  const rule = (code) => (S) => { const [s, m] = cases[code]; const u = S.usability(s, m, "H"), fresh = S.usability(at({ generatedAt: age(11.99) }), MC15, "H"); return u.usable === false && u.why === code && fresh.usable === true; };
  const guards = { "no-feed": 'if (!isO(sol) || sol.ok === false) return out("no-feed");', "other-block": 'if (sol.blockHash !== hash) return out("other-block");', "other-gw": 'if (sol.gameweek !== next) return out("other-gw", ex);',
    "before-first": 'if (!(next >= FIRST_GW)) return out("before-first", ex);', "deadline-mismatch": 'if (!dl || tparse(sol.deadlineIso) !== tparse(dl)) return out("deadline-mismatch", ex);',
    "after-deadline": 'if (!(tparse(sol.generatedAt) < tparse(dl))) return out("after-deadline", ex);', stale: 'if (!(staleH !== null && staleH <= STALE_H)) return out("stale", Object.assign({}, ex, { staleH }));' };
  Object.keys(cases).forEach((code) => bites("SO8 usability names " + code + " (stale at 12.01 h, usable at 11.99 h)", rule(code), [[code + " guard removed", () => mutantSO(guards[code], "")]]));
  // not usable: every final is its base; the before-first mutant on the committed block (GW14) takes the decision the GW14 copy would have made
  const S14 = SOL.parseFeed(FIX), m14 = SOL.mapRows(S14.rows, MC), sol14 = { ok: true, blockHash: HASH, gameweek: 14, deadlineIso: S14.deadlineIso, generatedAt: S14.generatedAt, players: m14.players, cutoff: Math.round(S14.cutoff * 1000) / 1000, boundOk: true, unknownKeys: [] };
  bites("SO8b not usable means every printed lineup is its base; the GW14 copy on the committed GW14 block takes nothing (A1: tie-breaks start with GW15)", (S) => {
    const TB = S.tieBreaks(MC, PLAN, sol14, LUS); return TB.usable === false && TB.why === "before-first" && ["classic", "draft"].every((g) => TB[g].lineups.every((L) => JSON.stringify(L.final) === JSON.stringify(L.base) && L.decisions.length === 0)); },
    [["the before-first guard removed (the HEAD block then takes 'Rogers starts for Konsa')", () => mutantSO(guards["before-first"], "")]]);
}

/* ═════════ SO9 the record ═════════ */
{
  const S14 = SOL.parseFeed(FIX), m14 = SOL.mapRows(S14.rows, MC);
  const mk = (gen, extra) => Object.assign({ ok: true, fetchedAt: gen.slice(0, 19) + "Z", generatedAt: gen, gameweek: 14, deadlineIso: S14.deadlineIso, cutoff: 4.358, topN: 30, boundOk: true,
    counts: { distinct: 60, matched: 60, unmatched: 0, ambiguous: 0 }, players: m14.players }, extra || {});
  const later = mk("2026-12-05T10:58:00.000Z", { players: m14.players.map((p) => Object.assign({}, p, { s: Math.round((p.s + 0.05) * 1000) / 1000 })) });
  bites("SO9 the record: twice gives the same bytes; a later pre-deadline copy with new figures replaces (counted, every replacement's jitter kept) and one with the same figures does not; a post-deadline copy never overwrites and is counted once per copy, not per run; ours only from the last block before the deadline; weeks are never deleted", (S) => {
    const R0 = { schema: 1, weeks: [{ gw: 3, deadline: "2026-08-30T10:00:00Z", solio: { generatedAt: "2026-08-30T09:00:00Z", s: {} }, ours: null, published: null, result: null }] };
    const a = S.updateRecord(R0, mk(S14.generatedAt), MC, null, { hash: HASH }), b = S.updateRecord(a.record, mk(S14.generatedAt), MC, null, { hash: HASH });
    const c = S.updateRecord(a.record, later, MC, null, { hash: HASH }), w = c.record.weeks.find((x) => x.gw === 14);
    const MCpost = Object.assign(clone(MC), { asOf: "2026-12-05T12:00:00.000Z" });
    const d = S.updateRecord(c.record, mk("2026-12-05T11:30:00.000Z"), MCpost, null, { hash: HASH }), wd = d.record.weeks.find((x) => x.gw === 14);
    const e = S.updateRecord({ weeks: [] }, mk(S14.generatedAt), MCpost, null, {}), we = e.record.weeks.find((x) => x.gw === 14);
    // the same post-deadline copy again: nothing changes (counted once per copy, never once per run); another post-deadline copy counts once more
    const d2 = S.updateRecord(d.record, mk("2026-12-05T11:30:00.000Z"), MCpost, null, { hash: HASH }), d3 = S.updateRecord(d2.record, mk("2026-12-05T11:45:00.000Z"), MCpost, null, { hash: HASH });
    const same = S.updateRecord(c.record, mk("2026-12-05T10:59:00.000Z", { players: later.players }), MC, null, { hash: HASH });
    return JSON.stringify(a.record) === JSON.stringify(b.record) && !b.changed && w.solio.replaced === 1 && w.solio.jitter && w.solio.jitter.median === 0.05 && w.solio.jitter.max === 0.05 && w.solio.jitter.replacements === 1 &&
      JSON.stringify(w.solio.jitter.medians) === "[0.05]" && w.solio.generatedAt === later.generatedAt &&
      wd.solio.generatedAt === later.generatedAt && wd.solio.postDeadlineSkipped === 1 && !d2.changed && JSON.stringify(d2.record) === JSON.stringify(d.record) && d3.record.weeks.find((x) => x.gw === 14).solio.postDeadlineSkipped === 2 &&
      !same.changed && we.ours === null && a.record.weeks.some((x) => x.gw === 3) && d.record.weeks.some((x) => x.gw === 3) && a.record.weeks.find((x) => x.gw === 14).ours.hash === HASH; }, [
    ["the post-deadline count added on every run", () => mutantSO("if (w.solio.lastSkippedSig !== k) {", "if (true) {")],
    ["a later copy with the same figures replaces", () => mutantSO("(gen > tparse(w.solio.generatedAt) && !same)", "(gen > tparse(w.solio.generatedAt))")],
    ["overwrite after the deadline", () => mutantSO("if (!(gen < dlMs)) {", "if (false) {")],
    ["ours from a post-deadline block", () => mutantSO("MC.gw.next === w.gw && tparse(MC.asOf) < tparse(w.deadline);", "MC.gw.next === w.gw;")],
    ["a week dropped", () => mutantSO("R.weeks.forEach((w) => { logPublished(w, PRE, MC); });", "R.weeks = R.weeks.filter((w) => !sol || w.gw === sol.gameweek); R.weeks.forEach((w) => { logPublished(w, PRE, MC); });")]]);
  {
    const third = mk("2026-12-05T10:59:00.000Z", { players: m14.players.map((p) => Object.assign({}, p, { s: Math.round((p.s + 0.25) * 1000) / 1000 })) });
    bites("SO9c jitter is kept over every replacement (count, all medians, their median and the largest), not only the last pair", (S) => {
      const a = S.updateRecord({ weeks: [] }, mk(S14.generatedAt), MC, null, { hash: HASH }), b = S.updateRecord(a.record, later, MC, null, { hash: HASH }), c = S.updateRecord(b.record, third, MC, null, { hash: HASH });
      const J = c.record.weeks.find((x) => x.gw === 14).solio.jitter;
      return J.replacements === 2 && JSON.stringify(J.medians) === "[0.05,0.2]" && J.max === 0.2 && J.median === 0.125; },
      [["jitter keeps only the last pair", () => mutantSO("const meds = d.length ? J0.concat([r3(med(d))])", "const meds = d.length ? [r3(med(d))]")]]);
  }
  const R = rd("data/solio_record.json"), w14 = R.weeks.find((x) => x.gw === 14);
  ok("SO9b the committed record's GW14 entry is the fixture's copy with our figures from the 00:13Z block before the deadline (the seed, not a live reading)",
    !!w14 && w14.solio.generatedAt === "2026-12-05T10:57:15.494Z" && w14.ours && w14.ours.hash === "74400ffa6672125b" && w14.ours.asOf === "2026-12-05T00:13:16.528Z" && w14.published.frozen === true,
    w14 ? w14.solio.generatedAt + " · ours " + (w14.ours && w14.ours.hash) : "no GW14 entry");
}

/* ═════════ SO10 the scoring maths, on hand numbers ═════════ */
{
  const act = [6, 2, 0, 1, 9], sol = [5, 4, 3, 2, 6], our = [4, 4, 2, 3, 5];
  const MCs = clone(MC); MCs.gw.events.find((e) => e.id === 14).fin = true;
  const ids = MCs.players.slice(0, 20).map((p) => p.id);
  ids.forEach((id, i) => { const p = MCs.players.find((x) => x.id === id); p.h = Object.assign({}, p.h); if (i % 4 === 0) delete p.h[14]; else p.h[14] = [90, i % 7, 0, 0, 0, 1]; });
  const week = { gw: 14, solio: { s: {} }, ours: { ep: {} }, published: null };
  ids.forEach((id, i) => { week.solio.s[id] = 3 + (i % 5); week.ours.ep[id] = 2 + (i % 3); }); week.solio.s[999999] = 4; week.ours.ep[999999] = 4;
  bites("SO10 Spearman with average ranks, MAE and bias on hand numbers; a finished week reads h[gw][1], a missing h[gw] is 0, a player missing from the block is left out and counted", (S) => {
    const a = S.pointStats(sol, act), b = S.pointStats(our, act), w = S.scoreWeek(week, MCs);
    return a.rho === 0.9 && a.mae === 2 && a.bias === 0.4 && b.rho === 0.9747 && b.mae === 2.4 && b.bias === 0 && S.spearman([1, 2], [1, 2]) === null &&
      w && w.missing === 1 && w.actual[ids[0]] === 0 && w.actual[ids[1]] === 1 && w.solio.n === 20; }, [
    ["ranks without tie averaging", () => mutantSO("const avg = (i + j) / 2 + 1;", "const avg = i + 1;")],
    ["the bias sign flipped", () => mutantSO("bias: r4(pp.reduce((s, p, i) => s + (p - aa[i]), 0) / n)", "bias: r4(pp.reduce((s, p, i) => s + (aa[i] - p), 0) / n)")],
    ["no h[gw] read as missing", () => mutantSO("return Array.isArray(h) && fin(h[1]) ? h[1] : 0;", "return Array.isArray(h) && fin(h[1]) ? h[1] : null;")]]);
  const MCu = clone(MC); MCu.gw.events.find((e) => e.id === 14).fin = true; MCu.players.forEach((p) => { if (p.h) delete p.h[14]; });
  ok("SO10b a finished gameweek whose points are not baked yet is not scored (A11)", SOL.scoreWeek(week, MCu) === null && SOL.actualPoints(MCu, ids[1], 14) === null);
}

/* ═════════ SO11 the verdict, through promotionGate ═════════ */
{
  const PG = require(path.join(ROOT, "src", "engine.js")).promotionGate;
  const W = (s) => s.split("").map((c, i) => ({ gw: 14 + i, result: { lead: c === "W" ? "solio" : c === "L" ? "ours" : c === "F" ? "few" : "level" } }));
  const src = fs.readFileSync(SOLF, "utf8");
  bites("SO11 the verdict: none, WWW, WWWWL are not promotable; WWWWW and WWWLWW are; 'few' weeks are not counted; three scattered leads in a losing record (WLWLWLLLLLWW, ten losses then WLWLWWW, WWWLLLWW) are not promotable, WWWLLWW is; the house tournament's convention passes WWW and ours does not (A13)", (S) => {
    const v = (s) => S.verdict(W(s), PG).promotable;
    return !v("") && !v("WWW") && v("WWWWW") && v("WWWLWW") && !v("WWWWL") && !v("WWWFF") && S.verdict(W("WWFWW"), PG).countable === 4 && !v("WWWEE") &&
      !v("WLWLWLLLLLWW") && !v("LLLLLLLLLLWLWLWWW") && !v("WWWLLLWW") && v("WWWLLWW") && S.verdict(W("WLWLWLLLLLWW"), PG).reasons.some((r) => /outnumber/.test(r)) &&
      PG({ transitions: 3, wins: 3, holdout: 3 }).promotable === true && /promotionGate\(\{ transitions: C\.length/.test(src); },
    [["the hold-out counted inside the wins", () => mutantSO("out.winsBeforeHoldout = C.slice(0, Math.max(0, C.length - 2))", "out.winsBeforeHoldout = C.slice(0)")],
     ["the leads-outnumber-losses rule removed", () => mutantSO("const majority = out.winsBeforeHoldout > out.lossesBeforeHoldout;", "const majority = true;")]]);
  const eq = { gw: 14, solio: { s: { 1: 3, 2: 4, 3: 5 } }, ours: { ep: { 1: 3, 2: 4, 3: 5 } } };
  const MCs = clone(MC); MCs.gw.events.find((e) => e.id === 14).fin = true; [1, 2, 3].forEach((id, i) => { const p = MCs.players.find((x) => x.id === id); p.h = Object.assign({}, p.h, { 14: [90, i, 0, 0, 0, 1] }); });
  ok("SO11b an equal rank correlation is not a lead", ["few", "level"].indexOf(SOL.scoreWeek(eq, MCs).lead) >= 0 && SOL.scoreWeek(eq, MCs).lead !== "solio");
}

/* ═════════ SO12 published logging and its freeze ═════════ */
{
  const dl = MC.gw.events.find((e) => e.id === 15).dl;
  const TBp = clone(PRE.solio.tieBreaks); TBp.usable = true; TBp.gw = 15;
  TBp.classic.lineups.forEach((L) => { L.decisions = [{ kind: "vice", outcome: "taken", ours: L.base.vice, other: L.base.xi[0], chosen: L.base.xi[0], stake: 0.1, place: null }]; });
  const PREp = (asOf) => ({ solio: { gw: 15, blockAsOf: asOf, tieBreaks: TBp } });
  const MCb = Object.assign(clone(MC), { asOf: "2026-12-11T12:00:00Z" }); MCb.gw = Object.assign({}, MC.gw, { next: 15 });
  const MCa = Object.assign(clone(MC), { asOf: "2026-12-13T12:00:00Z" }); MCa.gw = Object.assign({}, MC.gw, { next: 16 });
  bites("SO12 published tie-breaks are logged only from a build made before the deadline for that gameweek, the last such build always replaces the log (an unusable one empties it, with its reason; one with no second view too), and the log is frozen once the block passes the deadline", (S) => {
    const w1 = { gw: 15, deadline: dl, published: null }; S.logPublished(w1, PREp("2026-12-11T11:00:00Z"), MCb);
    const w2 = { gw: 15, deadline: dl, published: null }; S.logPublished(w2, PREp("2026-12-12T14:00:00Z"), MCb);
    const w3 = clone(w1); S.logPublished(w3, PREp("2026-12-11T11:00:00Z"), MCa); const frozen = JSON.stringify(w3.published);
    const TBq = clone(TBp); TBq.classic.lineups.forEach((L) => { L.decisions = []; }); S.logPublished(w3, { solio: { gw: 15, blockAsOf: "2026-12-11T11:00:00Z", tieBreaks: TBq } }, MCb);
    // review, 5 Dec: a usable build on 10 Dec, then an unusable one (stale) on 11 Dec 14:00Z, still before the 12 Dec deadline, then the freeze
    const TBu = clone(TBp); TBu.usable = false; TBu.why = "stale";
    const w4 = { gw: 15, deadline: dl, published: null }; S.logPublished(w4, PREp("2026-12-10T10:00:00Z"), MCb); const had = w4.published.classic.length;
    S.logPublished(w4, { solio: { gw: 15, buildAsOf: "2026-12-11T14:00:00Z", blockAsOf: "2026-12-11T14:00:00Z", tieBreaks: TBu } }, MCb);
    S.logPublished(w4, { solio: { gw: 15, buildAsOf: "2026-12-11T14:00:00Z", blockAsOf: "2026-12-11T14:00:00Z", tieBreaks: TBu } }, MCa);
    // an older build never replaces a newer log, and a build in the tree with no second view empties it
    const w5 = clone(w1); S.logPublished(w5, PREp("2026-12-10T09:00:00Z"), MCb); const older = w5.published.at === w1.published.at;
    const w6 = clone(w1); S.logPublished(w6, { hash: "x" }, MCb);
    const nPub = S.publishedOf(TBp, "classic").length;   // the plan and the as-is lineups are both logged (SO22)
    return nPub >= 1 && w1.published.classic.length === nPub && w1.published.frozen === false && w2.published.classic.length === 0 && w3.published.frozen === true && JSON.stringify(w3.published) === frozen &&
      had === nPub && w4.published.frozen === true && w4.published.classic.length === 0 && /\(stale\)/.test(w4.published.note) && older && w6.published.classic.length === 0 && /no second view/.test(w6.published.note); }, [
    ["logging from a post-deadline pre.json", () => mutantSO("bAt < dl && !(fin(tparse(pub.at))", "true && !(fin(tparse(pub.at))")],
    ["the freeze removed", () => mutantSO("if (isO(week.published) && week.published.frozen === true) return false;", "")],
    ["only a usable build replaces the log", () => mutantSO("else if (TB.gw === week.gw && fin(bAt)", "else if (TB.usable === true && TB.gw === week.gw && fin(bAt)")],
    ["a build in the tree without a second view keeps the old log", () => mutantSO('if (!TB) pub = { classic: [], draft: [], at: null, frozen: false, note: "The build in the repository carried no second view, so it printed no tie-break." };', "if (!TB) {}")]]);
}

/* ═════════ SO13 determinism and write-on-change; SO14 the stale path; SO15 the cache-bust ═════════ */
(async function () {
  {
    const r = tmpRoot("det", { "data/mc_data.json": MCTXT, "data/pre.json": PRETXT });
    const go = async (S, now) => { const x = await S.run({ root: r, offline: FIXF, now, write: true }); return { x, a: fs.readFileSync(path.join(r, "data", "solio.json"), "utf8"), b: fs.readFileSync(path.join(r, "data", "solio_record.json"), "utf8") }; };
    const rule = async (S) => { fs.rmSync(path.join(r, "data", "solio.json"), { force: true }); fs.rmSync(path.join(r, "data", "solio_record.json"), { force: true });
      const one = await go(S, "2026-12-05T10:58:00Z"), two = await go(S, "2026-12-05T10:59:30Z"), three = await go(S, "2026-12-05T10:59:40Z");
      return one.a === two.a && one.b === two.b && /data\/solio\.json unchanged, data\/solio_record\.json unchanged/.test(three.x.line) && three.x.code === 0; };
    const real = await rule(SOL); let mres;
    try { mres = await rule(mutantSO("same ? prev.fetchedAt : isoZ(nowMs)", "false ? prev.fetchedAt : isoZ(nowMs)")); } catch (e) { mres = "threw"; }
    ok("SO13 two offline runs on the same generation give the same bytes for both files, and a third writes nothing; mutation: fetchedAt set to now on every run is caught", real === true && mres !== true, "mutant " + mres);
  }
  {
    // review, 5 Dec: the cache-busted address regenerates on every read with the same figures
    const r = tmpRoot("regen", { "data/mc_data.json": MCTXT, "data/pre.json": PRETXT });
    const gen = (iso, bump) => { const x = clone(FIX); x.generatedAt = iso; if (bump) x.topProjected[0].prPoints += 0.5; const f = path.join(r, "feed-" + iso.replace(/\W/g, "") + (bump ? "b" : "") + ".json"); fs.writeFileSync(f, JSON.stringify(x)); return f; };
    const files = () => [fs.readFileSync(path.join(r, "data", "solio.json"), "utf8"), fs.readFileSync(path.join(r, "data", "solio_record.json"), "utf8")];
    const rule = async (S) => {
      ["solio.json", "solio_record.json"].forEach((f) => fs.rmSync(path.join(r, "data", f), { force: true }));
      await S.run({ root: r, offline: gen("2026-12-05T10:50:00.000Z"), now: "2026-12-05T10:50:05Z", write: true }); const one = files();
      const x2 = await S.run({ root: r, offline: gen("2026-12-05T10:55:00.000Z"), now: "2026-12-05T10:55:05Z", write: true }); const two = files();
      const x3 = await S.run({ root: r, offline: gen("2026-12-05T10:58:00.000Z", true), now: "2026-12-05T10:58:05Z", write: true }); const three = files(), sj = JSON.parse(three[0]);
      return one[0] === two[0] && one[1] === two[1] && /data\/solio\.json unchanged, data\/solio_record\.json unchanged/.test(x2.line) &&
        three[0] !== two[0] && sj.generatedAt === "2026-12-05T10:58:00.000Z" && /data\/solio\.json written/.test(x3.line) && !("confirmedAt" in (JSON.parse(PRETXT).solio || {})); };
    const real = await rule(SOL); const mres = [];
    for (const [label, m] of [["the copy compared on generatedAt", ["function sameCopy(a, b) { const x = copySig(a); return x !== null && x === copySig(b); }", "function sameCopy(a, b) { return isO(a) && isO(b) && a.generatedAt === b.generatedAt; }"]],
      ["every copy taken for the same", ["function sameCopy(a, b) { const x = copySig(a); return x !== null && x === copySig(b); }", "function sameCopy(a, b) { return true; }"]]]) {
      let v; try { v = await rule(mutantSO(m[0], m[1])); } catch (e) { v = "threw " + e.message; } if (v === true) mres.push(label + ": NOT CAUGHT");
    }
    ok("SO13b a new generation with the same figures writes nothing (same generatedAt and fetchedAt kept); one with a changed figure is written; mutations: sameness on generatedAt, everything the same", real === true && !mres.length, mres.join(" · ") || "2 mutations caught");
    // confirmedAt: an unchanged copy read again 7 h later is fresh for the stale test, and moves only every 6 h
    const prev = { ok: true, generatedAt: "2026-12-11T02:00:00.000Z", confirmedAt: null };
    const MCst = Object.assign(clone(MC), { asOf: "2026-12-11T15:00:00.000Z" }); MCst.gw = Object.assign({}, MC.gw, { next: 15 });
    const sol = (conf) => ({ ok: true, blockHash: "h", gameweek: 15, deadlineIso: MC.gw.events.find((e) => e.id === 15).dl, generatedAt: prev.generatedAt, confirmedAt: conf });
    const st = (S, conf) => { const MCx = clone(MCst); return S.usability(sol(conf), MCx, "h"); };
    bites("SO13c confirmedAt: moved to a re-read only 6 h or more after the last, and the stale test reads it (an unchanged copy confirmed 6 h before our data is not stale; unconfirmed, 13 h old, it is)", (S) => {
      const c1 = S.confirmedOf(prev, { generatedAt: "2026-12-11T07:00:00.000Z" }), c2 = S.confirmedOf(prev, { generatedAt: "2026-12-11T09:00:00.000Z" }), c3 = S.confirmedOf({ generatedAt: prev.generatedAt, confirmedAt: c2 }, { generatedAt: "2026-12-11T12:00:00.000Z" });
      const a = st(S, "2026-12-11T09:00:00.000Z"), b = st(S, null);
      return c1 === null && c2 === "2026-12-11T09:00:00.000Z" && c3 === c2 && a.usable === true && b.why === "stale" && b.staleH === 13; },
      [["the stale test ignoring confirmedAt", () => mutantSO("const ref = fin(tparse(sol.confirmedAt)) && tparse(sol.confirmedAt) >= tparse(sol.generatedAt) ? sol.confirmedAt : sol.generatedAt;", "const ref = sol.generatedAt;")],
       ["confirmedAt moved on every read", () => mutantSO(">= CONFIRM_STEP_H * 3.6e6 ? parsed.generatedAt : had", ">= 0 ? parsed.generatedAt : had")]]);
  }
  {
    const good = tmpRoot("stale", { "data/mc_data.json": MCTXT, "data/pre.json": PRETXT });
    await SOL.run({ root: good, offline: FIXF, now: "2026-12-05T10:58:00Z", write: true });
    const goodSol = fs.readFileSync(path.join(good, "data", "solio.json"), "utf8");
    const fetches = { throws: async () => { throw new Error("boom"); }, "503": async () => ({ status: 503, text: async () => "" }), "not JSON": async () => ({ status: 200, text: async () => "<html>" }) };
    const sleep = async () => {};
    const rule = async (S) => {
      const out = [];
      for (const k of Object.keys(fetches)) {
        fs.writeFileSync(path.join(good, "data", "solio.json"), goodSol);
        const x = await S.run({ root: good, fetch: fetches[k], sleep, now: "2026-12-05T11:30:00Z", write: true }), sj = JSON.parse(fs.readFileSync(path.join(good, "data", "solio.json"), "utf8"));
        out.push(x.code === 0 && sj.ok === true && sj.gameweek === 14 && sj.players.length === 60 && sj.stale && typeof sj.stale.why === "string" && x.line.indexOf(sj.stale.why) >= 0 && /kept the last good copy/.test(x.line));
      }
      const empty = tmpRoot("empty" + Math.random().toString(36).slice(2), { "data/mc_data.json": MCTXT });
      const y = await S.run({ root: empty, fetch: fetches["503"], sleep, now: "2026-12-05T11:30:00Z", write: true }), ej = JSON.parse(fs.readFileSync(path.join(empty, "data", "solio.json"), "utf8"));
      const f = S.fold({ MC, PLAN, STATE, sheet: PRE.claims, root: empty, hash: HASH });
      return out.every(Boolean) && y.code === 0 && ej.ok === false && ej.stale.why === "HTTP 503" && f.ok === false && /no copy/.test(f.why);
    };
    const real = await rule(SOL); const mres = [];
    for (const [label, m] of [["exit 1 on a failed read", ["return { code: 0, line, sol,", "return { code: parsed.ok ? 0 : 1, line, sol,"]], ["the good file overwritten with an empty one", ["} else if (isO(prev) && prev.ok !== false && Array.isArray(prev.rows)) {", "} else if (false) {"]]]) {
      let v; try { v = await rule(mutantSO(m[0], m[1])); } catch (e) { v = "threw"; } if (v === true) mres.push(label + ": NOT CAUGHT");
    }
    ok("SO14 a fetch that throws, answers 503 or answers non-JSON keeps the last good copy, marks it stale with the reason, exits 0 and says why; with no earlier copy the file and PRE.solio say ok false", real === true && !mres.length, mres.join(" · ") || "2 mutations caught");
  }
  {
    // review, 5 Dec: a record or copy that exists but cannot be read (a merge marker) is kept byte for byte, and the stage still exits 0
    const r = tmpRoot("corrupt", { "data/mc_data.json": MCTXT, "data/pre.json": PRETXT });
    await SOL.run({ root: r, offline: FIXF, now: "2026-12-05T10:58:00Z", write: true });
    const junk = "<<<<<<< HEAD\n{\n";
    const rule = async (S) => {
      fs.writeFileSync(path.join(r, "data", "solio_record.json"), junk);
      const x = await S.run({ root: r, fetch: async () => { throw new Error("boom"); }, sleep: async () => {}, now: "2026-12-05T11:30:00Z", write: true });
      const recKept = fs.readFileSync(path.join(r, "data", "solio_record.json"), "utf8") === junk && x.code === 0 && /solio_record\.json unreadable, kept as is, not written/.test(x.line);
      const y = await S.run({ root: r, offline: FIXF, now: "2026-12-05T10:58:30Z", write: true });
      const recKept2 = fs.readFileSync(path.join(r, "data", "solio_record.json"), "utf8") === junk && y.code === 0;
      fs.writeFileSync(path.join(r, "data", "solio.json"), "garbage");
      const z = await S.run({ root: r, fetch: async () => { throw new Error("boom"); }, sleep: async () => {}, now: "2026-12-05T11:31:00Z", write: true });
      const solKept = fs.readFileSync(path.join(r, "data", "solio.json"), "utf8") === "garbage" && z.code === 0 && /data\/solio\.json unreadable, kept as is, not written/.test(z.line);
      const v = await S.run({ root: r, offline: FIXF, now: "2026-12-05T10:58:40Z", write: true }), fresh = JSON.parse(fs.readFileSync(path.join(r, "data", "solio.json"), "utf8"));
      return recKept && recKept2 && solKept && v.code === 0 && fresh.ok === true && fresh.gameweek === 14; };
    const real = await rule(SOL); const mres = [];
    for (const [label, m] of [["an unreadable record replaced by an empty one", ["recUnreadable = prevRecText !== null && !(isO(prevRec) && Array.isArray(prevRec.weeks));", "recUnreadable = false;"]],
      ["an unreadable copy overwritten on a failed read", ["const keepSol = !parsed.ok && solUnreadable;", "const keepSol = false;"]]]) {
      let v; try { v = await rule(mutantSO(m[0], m[1])); } catch (e) { v = "threw " + e.message; } if (v === true) mres.push(label + ": NOT CAUGHT");
    }
    ok("SO14b an unreadable data/solio_record.json or data/solio.json is kept byte for byte, said in the summary line, exit 0; a fresh parsed copy still replaces an unreadable copy; mutations: the empty-record fallback, the unreadable copy overwritten", real === true && !mres.length, mres.join(" · ") || "2 mutations caught");
  }
  {
    let seen = null; const f = async (u) => { seen = u; return { status: 200, text: async () => JSON.stringify(FIX) }; };
    const now = Date.parse("2026-12-05T10:57:15Z");
    const rule = async (S) => { seen = null; const x = await S.fetchFeed(now, { fetch: f }); return x.ok && typeof seen === "string" && seen.endsWith("?t=" + Math.floor(now / 1000)) && seen.indexOf(S.FEED_URL) === 0; };
    const real = await rule(SOL); let m; try { m = await rule(mutantSO('return FEED_URL + "?t=" + ', 'return FEED_URL + "" + 0 * ')); } catch (e) { m = "threw"; }
    ok("SO15 the request carries the cache-busting query ?t=<floor(now/1000)>; mutation: the plain address is caught", real === true && m !== true);
  }
  rest();
})().catch((e) => { fail++; console.log("FAIL async part threw: " + (e && e.stack || e)); rest(); });

function rest() {
  /* ═════════ SO16 one function, every consumer ═════════ */
  const wk = fs.readFileSync(path.join(ROOT, "pipeline", "weekly.cjs"), "utf8"), pc = fs.readFileSync(path.join(ROOT, "pipeline", "precompute.cjs"), "utf8"), pm = fs.readFileSync(path.join(ROOT, "pipeline", "partm.cjs"), "utf8");
  const scanW = (w, p) => /SOL\.tieBreaks\(/.test(w) && /SOL\.lineupsToDecide\(/.test(w) && /SOL\.fold\(/.test(p) && /solio\.cjs/.test(p) && !/const rosterNow = M\.draftRoster\(\)/.test(w) && !/L\("    captain: " \+ w0\.cap/.test(w) && /L\("    captain: " \+ ARM\.cap/.test(w);
  ok("SO16a weekly.cjs and precompute.cjs make the one call (lineupsToDecide, then tieBreaks; precompute through fold); weekly carries no inline field roster and its captain line prints the tie-break armband; mutation: a copy printing w0.cap is caught",
    scanW(wk, pc) && !scanW(wk.replace('L("    captain: " + ARM.cap', 'L("    captain: " + w0.cap'), pc));
  const W = (new Function(fs.readFileSync(path.join(ROOT, "data", "weekly.js"), "utf8") + "\n;return WEEKLY;"))();
  const LIVE = rd("data/live.json"), codeOf = {}; (LIVE.elements || []).forEach((e) => { codeOf[e.id] = Number(e.code); });
  const TBr = PRE.solio.tieBreaks;
  bites("SO16b weeklyAgrees accepts the committed data/weekly.js and refuses a planted captain, vice or Draft eleven", (S) => {
    const okReal = W.hash !== PLAN.hash || S.weeklyAgrees(W, TBr, PLAN, MC, codeOf).ok;
    const c1 = clone(W); c1.classic.captain = c1.classic.vice; const c2 = clone(W); c2.classic.vice = c2.classic.captain;
    const c3 = clone(W); c3.draft.xi.def = c3.draft.xi.def.slice(1).concat([12345]);
    const c4 = clone(W); c4.classic.second_view.why = "no-feed"; const c5 = clone(W); c5.draft.second_view.why = "no-feed";
    return okReal && !S.weeklyAgrees(c1, TBr, PLAN, MC, codeOf).ok && !S.weeklyAgrees(c2, TBr, PLAN, MC, codeOf).ok && !S.weeklyAgrees(c3, TBr, PLAN, MC, codeOf).ok &&
      !S.weeklyAgrees(c4, TBr, PLAN, MC, codeOf).ok && !S.weeklyAgrees(c5, TBr, PLAN, MC, codeOf).ok; },
    [["the armband comparison removed", () => mutantSO("if (W.classic.captain !== A.cap || W.classic.vice !== A.vice) return", "if (false) return")],
     ["the reason comparison removed", () => mutantSO("if (!isO(sv) || sv.why !== tw || sv.usable !== (isO(TB) && TB.usable === true)) return", "if (false) return")]]);
  {
    const sj = rd("data/solio.json"), snapO = { sol: Object.assign(clone(sj), { blockHash: "0000000000000000" }), why: "other-block" };
    bites("SO16e weekly.cjs and fold give the tie-break call the copy through one helper, so a copy matched to other data reads other-block in data/weekly.js as in the app (never no-feed)", (S) => {
      const tb = S.tieBreaks(MC, PLAN, S.solForTieBreaks(snapO), []);
      return tb.why === "other-block" && /SOL\.tieBreaks\(MC, PLAN, SOL\.solForTieBreaks\(SNAP\)/.test(wk) && /tieBreaks\(MC, PLAN, solForTieBreaks\(snap\)/.test(fs.readFileSync(SOLF, "utf8")); },
      [["the helper passing nothing for a copy matched to other data (the old weekly.cjs)", () => mutantSO('return snap.why === "other-block" && isO(snap.sol) ? Object.assign({}, snap.sol, { blockHash: "other:" + snap.sol.blockHash }) : snap.sol;', 'return snap.why === "other-block" ? null : snap.sol;')]]);
  }
  // the app's own functions, extracted from src/ui.jsx as qa/certainty.cjs extracts c1Arm
  const UI = fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8");
  const fnSrc = (name) => { const i = UI.indexOf("\nfunction " + name + "("); if (i < 0) return null; const j = UI.indexOf("\n}\n", i); return UI.slice(i + 1, j + 2); };
  const keyLine = (src) => (src.split("\n").find((l) => l.indexOf("function solioKey(") === 0) || "");
  const uiKey = keyLine(UI), soKey = keyLine(fs.readFileSync(SOLF, "utf8"));
  const app = new Function(["c1Arm", "weekLineup", "asIsMc", "solioKey", "solioOk", "solioSamePerm", "solioFieldLine"].map(fnSrc).join("\n") + "\nreturn { weekLineup: weekLineup, asIsMc: asIsMc };")();
  const FX = PLAN.plan.fixedWeek || null;
  bites("SO16c solioKey is byte-equal in src/ui.jsx; baseClassicWeek equals the app's weekLineup on every planned week and a planted Bench Boost week 0, and baseFromFifteen equals asIsMc on both as-is fifteens", (S) => {
    const eqW = (w) => { const a = S.baseClassicWeek(w, ME, FX), b = app.weekLineup(w, ME, FX); return JSON.stringify([a.xi, a.bench, a.gk2, a.cap, a.vice, a.fixed]) === JSON.stringify([b.xi, b.bench, b.gk2, b.cap, b.vice, b.fixed]); };
    const bb = Object.assign(clone(PLAN.plan.weeks[0]), { chip: "bboost" });
    const mc = { MC: MC, E: ME };
    const asC = app.asIsMc(LA.fifteen.slice(), mc, true), bC = S.baseFromFifteen(LA.fifteen, ME, MC.gw.next, true);
    const dr = ME.draftRoster().map((p) => p.id), asD = app.asIsMc(dr, mc, false), bD = S.baseFromFifteen(dr, ME, MC.gw.next, false);
    return uiKey === soKey && uiKey.length > 40 && PLAN.plan.weeks.every(eqW) && eqW(bb) && JSON.stringify([asC.xi, asC.bench, asC.gk2, asC.cap, asC.vice]) === JSON.stringify([bC.xi, bC.bench, bC.gk2, bC.cap, bC.vice]) &&
      JSON.stringify([asD.xi, asD.bench]) === JSON.stringify([bD.xi, bD.bench.concat(bD.gk2)]); },
    [["baseClassicWeek without the Bench Boost bestXI", () => mutantSO('if (w.chip === "bboost") {\n      try {\n        const b = ME.bestXI', 'if (false) {\n      try {\n        const b = ME.bestXI')]]);
  const pmOk = (s) => /"Captain \*\*" \+ nm\(ARM\.cap\) \+ "\*\*, vice \*\*" \+ nm\(ARM\.vice\)/.test(s) && /SOL\.printedArmband\(/.test(s) && !/"Captain \*\*" \+ nm\(w\.cap\)/.test(s);
  ok("SO16d partm.cjs prints printedArmband's captain and vice; mutation: a copy with nm(w.cap) is caught", pmOk(pm) && !pmOk(pm.replace('"Captain **" + nm(ARM.cap) + "**, vice **" + nm(ARM.vice)', '"Captain **" + nm(w.cap) + "**, vice **" + nm(w.vice)')));

  /* ═════════ SO22 every printed lineup is logged and counted (review, 5 Dec: the as-is tie-breaks were printed, never counted) ═════════ */
  {
    const S14 = SOL.parseFeed(FIX), m14 = SOL.mapRows(S14.rows, MC);
    const TB = SOL.tieBreaks(MC, PLAN, null, LUS);
    const plant = (g, src, ds) => { const L = TB[g].lineups.find((x) => x.source === src); if (L) L.decisions = ds; return L; };
    const vd = (L, x) => ({ kind: "vice", outcome: "taken", ours: L.base.vice, other: x, chosen: x, stake: 0.1, place: null });
    const LPt = TB.classic.lineups.find((x) => x.source === "plan"), LAt = TB.classic.lineups.find((x) => x.source === "asis");
    const x1 = LPt.base.xi.find((id) => id !== LPt.base.cap && id !== LPt.base.vice);
    LPt.final = Object.assign({}, LPt.final, { cap: 1 }); LAt.final = Object.assign({}, LAt.final, { cap: 1 });
    plant("classic", "plan", [vd(LPt, x1)]); plant("classic", "asis", [vd(LPt, x1), Object.assign(vd(LPt, x1), { kind: "armband", ours: 5, other: 6, chosen: 6 })]);
    TB.usable = true;
    bites("SO22 publishedOf logs every printed lineup's decisions labelled with their sources (the as-is eleven too), the same decision on two lineups once; tieBreaks counts them so", (S) => {
      const pub = S.publishedOf(TB, "classic"), v = pub.find((d) => d.kind === "vice"), a = pub.find((d) => d.kind === "armband");
      const live = S.tieBreaks(MC, PLAN, null, LUS);
      return pub.length === 2 && v && v.sources.join() === "plan,asis" && a && a.sources.join() === "asis" && S.publishedOf(TB, "draft").length === 0 &&
        typeof live.takenBy === "object" && live.taken.classic === S.publishedOf(live, "classic").filter((d) => d.outcome === "taken").length; },
      [["only the plan and field lineups logged", () => mutantSO("    Ls.forEach((L) => {\n      if (!isO(L) || !Array.isArray(L.decisions) || !isO(L.final)) return;", "    Ls.filter((L) => L.source === \"plan\" || L.source === \"field\").forEach((L) => {\n      if (!isO(L) || !Array.isArray(L.decisions) || !isO(L.final)) return;")],
       ["the same decision listed once per lineup", () => mutantSO("if (seen.has(k)) {", "if (false) {")]]);
  }

  /* ═════════ SO17 N3 ═════════ */
  {
    const S14 = SOL.parseFeed(FIX), m14 = SOL.mapRows(S14.rows, MC), v = view(Object.fromEntries(m14.players.map((p) => [p.id, p.s])));
    bites("SO17 Classic and Draft decisions are kept apart: no Draft lineup carries an armband or vice decision, and the record's tie-break totals are per game", (S) => {
      const r = LUS.filter((L) => L.game === "draft").map((L) => S.decideLineup(ME, v, L, 9));
      const R = rd("data/solio_record.json");
      return r.length >= 1 && r.every((x) => !x.decisions.some((d) => d.kind === "armband" || d.kind === "vice")) && PRE.solio.tieBreaks.classic.lineups.every((L) => L.game === "classic") && PRE.solio.tieBreaks.draft.lineups.every((L) => L.game === "draft") &&
        Object.keys(R.tbTotals).sort().join() === "classic,draft"; },
      [["a Draft lineup given an armband step", () => mutantSO("    if (classic) {\n      /* 3. the armband", "    if (true) {\n      /* 3. the armband")]]);
  }

  /* ═════════ SO18 copy safety ═════════ */
  {
    const uiBlock = (() => { const a = UI.indexOf("/* E-236 (5 Dec 2026"), b = UI.indexOf("\n}\n", UI.indexOf("function SolioPanel(")); return UI.slice(a, b); })();
    const solTxt = fs.readFileSync(path.join(ROOT, "data", "solio.json"), "utf8"), recTxt = fs.readFileSync(path.join(ROOT, "data", "solio_record.json"), "utf8");
    const url = /https?:|www\.|\.com\b/i;
    const safe = (ui) => !url.test(JSON.stringify(PRE.solio)) && !url.test(ui.replace(/\/\*[\s\S]*?\*\//g, "")) && !url.test(solTxt) && !url.test(recTxt) && /Source: Solio Analytics' free public feed/.test(ui) && /Solio Analytics' GW/.test(ui);
    ok("SO18 no address in PRE.solio, the panel copy, data/solio.json or the record, and the source and snapshot lines name Solio Analytics; mutation: a planted address in a limit is caught",
      safe(uiBlock) && !safe(uiBlock.replace("Source: Solio Analytics' free public feed", "Source: Solio Analytics' free public feed at www.example.org")) && !("url" in JSON.parse(solTxt)));
  }

  /* ═════════ SO19 the committed copy is mapped on the committed block, or PRE says why ═════════ */
  {
    const sj = rd("data/solio.json");
    const other = tmpRoot("other", { "data/solio.json": Object.assign(clone(sj), { blockHash: "0000000000000000" }) });
    bites("SO19 data/solio.json is mapped on the committed block's export hash, or the committed PRE.solio says it is not; a copy mapped on other data folds as ok false", (S) => {
      const f = S.fold({ MC, PLAN, STATE, sheet: PRE.claims, root: other, hash: HASH });
      return (sj.blockHash === HASH || (PRE.solio.ok === false && /mapped on other data/.test(PRE.solio.why))) && f.ok === false && /^mapped on other data/.test(f.why); },
      [["the guard in fold removed", () => mutantSO('if (snap.why === "other-block") return Object.assign(out, { ok: false, why: "mapped on other data ("', 'if (false) return Object.assign(out, { ok: false, why: "mapped on other data ("')]]);
  }

  /* ═════════ SO20 no production caller passes levelForTest ═════════ */
  {
    const files = ["pipeline/precompute.cjs", "pipeline/weekly.cjs", "pipeline/partm.cjs", "pipeline/certainty.cjs"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"));
    const so = fs.readFileSync(SOLF, "utf8"), runBody = so.slice(so.indexOf("async function run("), so.indexOf("module.exports"));
    const clean = (arr) => arr.every((s) => s.indexOf("levelForTest") < 0);
    ok("SO20 no production caller passes levelForTest (precompute, weekly, partm, certainty and solio's own run); mutation: a planted levelForTest in a copy is caught", clean(files.concat([runBody])) && !clean([files[0].replace("SOL.fold({ MC, PLAN, STATE, sheet: claims, root: ROOT, hash })", "SOL.fold({ MC, PLAN, STATE, sheet: claims, root: ROOT, hash, opts: { levelForTest: 1 } })")]));
  }

  /* ═════════ SO21 certainty reads the tie-broken armband, and is untouched without one ═════════ */
  {
    const CERTF = path.join(ROOT, "pipeline", "certainty.cjs"), CERT = require(CERTF);
    const S14 = SOL.parseFeed(FIX), [a0, a1] = att(LP);
    const planted = clone(PRE.solio); planted.ok = true; const TB = planted.tieBreaks; TB.usable = true; TB.why = "";
    TB.classic.lineups.forEach((L) => { const r = SOL.decideLineup(ME, view({ [a1]: 9, [a0]: 2 }), L, 1.0); L.final = r.final; L.decisions = r.decisions; });
    const build = (C, pre) => C.build({ root: ROOT, now: () => 0, n: 300, inputs: { MC, PLAN, PRE: pre } }).entries;
    const ent = (C, pre) => JSON.stringify(build(C, pre));
    const g0 = PLAN.plan.weeks[0].gw, noSol = Object.assign(clone(PRE), { solio: undefined, certainty: null }), withNone = Object.assign(clone(PRE), { certainty: null });
    const rule = (C) => { const a = ent(C, noSol), b = ent(C, withNone), c = build(C, Object.assign(clone(PRE), { solio: planted, certainty: null }))["c-armband-" + g0];
      return a === b && !!c && c.ok && c.a === nm(a1) + " captain" && c.b === nm(a0) + " captain" && c.basis.limits.some((l) => /Solio Analytics tie-break/.test(l)); };
    const real = rule(CERT); let m;
    try { m = rule(loadMutant(CERTF, ["const TL = plan0 ? tbLine(w) : null;\n    if (TL &&", "const TL = null;\n    if (TL &&"])); } catch (e) { m = "threw " + e.message; }
    ok("SO21 with a planted armband tie-break c-armband names the tie-broken captain against ours with its limit; without PRE.solio and with a tie-break that took nothing every certainty entry is byte-identical; mutation: pathSide ignoring the tie-break is caught", real === true && m !== true, "mutant " + m);
  }

  console.log("SUITE solio " + pass + "/" + (pass + fail) + (skipped ? " · " + skipped + " skipped" : "") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + " s");
  process.exit(fail ? 1 : 0);
}
