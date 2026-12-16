#!/usr/bin/env node
/* qa/solio.cjs — the second view (pipeline/solio.cjs, E-236): Solio Analytics' public feed, its record and the tie-breaks.

   Each rule is stated as the rule it stands for (E-193), never as the day's reading, and each carries at least one mutation that
   goes red: a copy of pipeline/solio.cjs (or of the file the rule is about) with one anchor replaced, loaded beside the real one,
   fed to the same rule. No network: the committed GW14 fixture and an injected fetch. It writes only under a temporary root it
   creates and removes.

   TWO KINDS OF CHECK, AND WHICH DATA EACH READS (11 Dec 2026: the first Free Hit plan had no Konsa and no Rogers, so every rule
   case that named them on the live plan threw or stopped biting; E-064's class, a fixture taken from a live source).

   A. RULE CASES run on the FROZEN GW14 state, qa/fixtures/solio/gw14/ (the tree at cecce58: GW14 block, Bench Boost in hand, a
      copy that is not usable; MANIFEST.json gives each file's commit and sha1, SO0 holds them to it). MC, PLAN, STATE and PRE
      below are these files. A case may name a player or assume a lineup shape only here. Nothing reads git history.
        SO0 the fixture itself · SO1b · SO3a SO3b · SO4 SO4b · SO5 · SO6a–SO6i · SO7 · SO8 SO8b · SO9 SO9c · SO10 SO10b · SO11b ·
        SO12 · SO13 SO13b SO13c · SO14 SO14b · SO16c (frozen half) · SO17 (decisions) · SO21 · SO22 ·
        SO23f SO24f SO25f SO26f SO27f (the live-state rules below, held on the frozen state and on planted cases so that each
        mutation bites whatever this week's data are; SO28 holds that none was skipped on every view)
      On inputs built in the test, on the fixture snapshot gw14_snapshot.json, or on source text alone: SO1a SO1c · SO2 · SO11 ·
        SO15 · SO16a SO16d · SO20.

   B. LIVE AGREEMENT CHECKS run on the COMMITTED tree (data/, state/; the names start with L: LMC, LPLAN, LSTATE, LPRE). Their
      point is that today's committed files agree with one another, so each is stated as what must hold in every state, with the
      state named in its detail, and a mutation is asserted only where its rule applies (a named SKIP says why not).
        SO9b the record keeps its GW14 seed · SO16b data/weekly.js against PRE.solio · SO16c (live half) the app's lineup
        functions against the pipeline's on today's plan · SO16e, SO19 the copy against the block's hash (the fold guard) ·
        SO17 (the record's shape and PRE.solio's games) · SO18 copy safety ·
        SO23 PRE.solio's tie-breaks obey the rules, recomputed here from the block, the plan and the copy (usable: every decision
             against the level and the minimum gap, every final from its decisions; not usable: the reason, and nothing decided) ·
        SO24 the counts (takenBy, taken) match the lineups · SO25 every record week is scored exactly when its gameweek is finished
             and baked, and a scored week recomputes from its own rows (Spearman with average ranks, MAE, bias) · SO26 the record's
             entry for the copy's gameweek holds the copy in data/solio.json, and ours from the block · SO27 PRE.solio is fold() of
             the committed files.

     node qa/solio.cjs
     SHOW_RED=1 node qa/solio.cjs      also prints one "RED <check> · <mutation> — <what the rule gave>" line per mutation (never a line that starts with FAIL) */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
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
const SHOW_RED = process.env.SHOW_RED === "1";
const red = (name, label, gave, view) => { if (!SHOW_RED) return; const w = String(name).split(" "); console.log("RED " + w[0] + (w[1] === "[live]" ? " [live]" : "") + (view ? " (" + view + ")" : "") + " · " + label + " — " + gave); };
/* a rule passes on the real module and fails on every mutant */
function bites(name, rule, mutants, detail) {
  let real; try { real = rule(SOL); } catch (e) { real = "threw " + e.message; }
  const res = mutants.map(([label, mk]) => { let M, v; try { M = mk(); } catch (e) { return label + ": ANCHOR " + e.message; } try { v = rule(M); } catch (e) { v = "threw " + e.message; } if (v !== true) red(name, label, "the rule gave " + v); return v === true ? label + ": NOT CAUGHT" : null; }).filter(Boolean);
  ok(name, real === true && res.length === 0, (real === true ? "" : "real: " + real + " · ") + (res.length ? res.join(" · ") : mutants.length + " mutation(s) caught") + (detail ? " · " + detail : ""));
}

/* A. the frozen GW14 state (the rule cases). MC, PLAN, STATE and PRE are the fixture's, never the live tree's. */
const G14 = path.join(ROOT, "qa", "fixtures", "solio", "gw14");
const g14Text = (f) => fs.readFileSync(path.join(G14, f), "utf8"), g14 = (f) => JSON.parse(g14Text(f));
const MC = g14("mc_data.json"), PLAN = g14("plan.json"), STATE = g14("kwezi.json"), PRE = g14("pre.json");
const G14SOL = g14("solio.json"), G14REC = g14("solio_record.json"), G14CAL = g14("certainty_cal.json");
/* B. the committed tree (the live agreement checks) */
const LMC = rd("data/mc_data.json"), LPLAN = rd("data/plan.json"), LSTATE = rd("state/kwezi.json"), LPRE = rd("data/pre.json");
const FIXF = path.join(ROOT, "qa", "fixtures", "solio", "gw14_snapshot.json"), FIX = JSON.parse(fs.readFileSync(FIXF, "utf8"));
const hashOf = (mc, me) => require(path.join(ROOT, "pipeline", "export.js")).buildInput(mc, me).hash;
const ME = SOL.freshME(MC), P = ME.P, HASH = hashOf(MC, ME);
const LME = SOL.freshME(LMC), LHASH = hashOf(LMC, LME);
const nm = (id) => (P[id] ? P[id].n : "#" + id);
const LUS = SOL.lineupsToDecide(MC, PLAN, STATE, PRE.claims);
const LP = LUS.find((l) => l.game === "classic" && l.source === "plan"), LA = LUS.find((l) => l.game === "classic" && l.source === "asis"), LF = LUS.find((l) => l.game === "draft" && l.source === "field");
const ep = (id, g) => Number(ME.ep(P[id], g || MC.gw.next));
const view = (s, extra) => Object.assign({ s, cutoff: 4.358, boundOk: true, unknownKeys: [], P }, extra || {});
const idOf = (n, pool) => (pool || []).find((id) => P[id] && P[id].n === n);
const att = (L) => L.base.xi.filter((id) => P[id].st === "a" && (P[id].p === 3 || P[id].p === 4)).sort((a, b) => ep(b) - ep(a));
let REMATCH = null;   // the planted re-match run (made in the async part, read by SO26f)
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "solio-qa-"));
process.on("exit", () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* gone */ } });
function tmpRoot(name, files) {
  const r = path.join(TMP, name); fs.mkdirSync(path.join(r, "data"), { recursive: true });
  Object.keys(files).forEach((k) => fs.writeFileSync(path.join(r, k), typeof files[k] === "string" ? files[k] : JSON.stringify(files[k])));
  return r;
}
const MCTXT = g14Text("mc_data.json"), PRETXT = g14Text("pre.json");
const sha1 = (s) => require("crypto").createHash("sha1").update(s).digest("hex");
const stateOf = (mc, pre) => "GW" + (mc && mc.gw ? mc.gw.next : "?") + " block of " + String(mc && mc.asOf).slice(0, 16) + "Z, second view " +
  (pre && pre.solio && pre.solio.tieBreaks && pre.solio.tieBreaks.usable === true ? "usable" : "not usable (" + (pre && pre.solio && pre.solio.tieBreaks ? pre.solio.tieBreaks.why : "none") + ")");

/* ═════════ SO0 the frozen fixture is the manifest's, and holds what the rule cases name ═════════ */
{
  const MAN = g14("MANIFEST.json"), names = Object.keys(MAN.files).sort();
  const onDisk = fs.readdirSync(G14).filter((f) => f !== "MANIFEST.json").sort();
  const drift = (read) => names.filter((f) => { const t = read(f); return sha1(t) !== MAN.files[f].sha1 || Buffer.byteLength(t) !== MAN.files[f].bytes; });
  ok("SO0a every file of the frozen GW14 state is byte for byte the manifest's (sha1 and size, with the commit it came from), and the directory holds nothing else; mutation: one changed byte is caught",
    /^[0-9a-f]{40}$/.test(MAN.commit) && names.join() === onDisk.join() && drift(g14Text).length === 0 && drift((f) => (f === "plan.json" ? g14Text(f).replace("{", "{ ") : g14Text(f))).join() === "plan.json",
    names.length + " files of " + MAN.commit.slice(0, 7) + (drift(g14Text).length ? " · differs: " + drift(g14Text).join(", ") : ""));
  /* what the rule cases below take for granted, said once and checked, so a case never throws on a missing name (frozen-ok: facts of the fixture) */
  const w0 = PLAN.plan.weeks[0], has = (n, pool) => (pool || []).some((id) => P[id] && P[id].n === n);
  const facts = { "the block's next gameweek is 14": MC.gw.next === 14, "the plan is solved on the block": PLAN.hash === HASH && PRE.hash === HASH, "the plan's first week is GW14": w0.gw === 14,
    "the three lineups the cases use are built (the plan's, the as-is Classic, the Draft field)": !!(LP && LA && LF),
    "Konsa and Hill start in the plan's printed eleven": !!LP && has("Konsa", LP.base.xi) && has("Hill", LP.base.xi), "Rogers and Gomez are on its bench": !!LP && has("Rogers", LP.base.bench) && has("Gomez", LP.base.bench),
    "Haaland, Muharemović and B.Fernandes are in the block": ["Haaland", "Muharemović", "B.Fernandes"].every((n) => MC.players.some((p) => p.n === n)),
    "the committed second view is not usable": PRE.solio.tieBreaks.usable === false && PRE.solio.tieBreaks.why === "other-gw", "GW14 is not finished": MC.gw.events.find((e) => e.id === 14).fin !== true };
  const missing = Object.keys(facts).filter((k) => !facts[k]);
  ok("SO0b the frozen state holds what the rule cases name (GW14 next, the plan's first week with Konsa and Hill starting and Rogers and Gomez on the bench, a second view that is not usable, GW14 unfinished)", missing.length === 0, missing.join("; "));
}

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
  const sound = (S, mcx, rows) => { const m = S.mapRows(rows, mcx), byId = {}; mcx.players.forEach((p) => { byId[p.id] = p; });
    const ids = m.players.map((x) => x.id); const uniq = new Set(ids).size === ids.length;
    const same = m.players.every((x) => byId[x.id] && byId[x.id].n.normalize("NFC") === x.name.normalize("NFC") && byId[x.id].t === x.team && byId[x.id].p === SOL.POS[x.pos]);
    return { m, ok: uniq && same && m.counts.matched + m.counts.unmatched + m.counts.ambiguous === rows.length }; };
  /* the frozen block is byte-equal to the one at 5bf4419 this check used to read from history (a shallow clone skipped it) */
  { const r = sound(SOL, MC, q.rows); ok("SO3a on the frozen GW14 block every matched id has the same name, club and position, ids are unique and the counts add up (60 of 60)", r.ok && r.m.counts.matched === 60, JSON.stringify(r.m.counts)); }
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
  ok("SO9b [live] the committed record still holds its GW14 seed: the fixture's copy with our figures from the 00:13Z block before the deadline (weeks are never deleted or rewritten)",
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
  {
    /* for SO26f in rest(): the frozen tree's GW15 copy read again, same figures, on a block where one listed player has changed club */
    const r = tmpRoot("rematch", { "data/pre.json": PRETXT, "data/solio.json": g14Text("solio.json"), "data/solio_record.json": g14Text("solio_record.json") });
    const gone = G14SOL.players[0], MCm = clone(MC); MCm.players.find((p) => p.id === gone.id).t = MCm.players.find((p) => p.t !== gone.team).t;
    fs.writeFileSync(path.join(r, "data", "mc_data.json"), JSON.stringify(MCm));
    const feed = path.join(r, "feed.json"), Lk = Object.keys(SOL.LISTS), F = { generatedAt: "2026-12-05T12:30:00.000Z", gameweek: G14SOL.gameweek, deadlineIso: G14SOL.deadlineIso };
    Lk.forEach((L) => { F[L] = G14SOL.rows.filter((x) => x.lists.indexOf(SOL.LISTS[L]) >= 0).map((x) => ({ name: x.name, team: x.team, position: x.pos, price: x.price, prPoints: x.s })); });
    SOL.TEAM_LISTS.forEach((L) => { F[L] = []; });
    fs.writeFileSync(feed, JSON.stringify(F));
    const x = await SOL.run({ root: r, offline: feed, now: "2026-12-05T12:30:05Z", write: true });
    REMATCH = { root: r, MC: MCm, code: x.code, line: x.line };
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
  const TBr = LPRE.solio.tieBreaks;
  /* a reason that is not this build's, whatever this build's is (a planted "no-feed" would be the real one after a failed first read) */
  const otherWhy = TBr.why === "no-feed" ? "stale" : "no-feed";
  bites("SO16b [live] weeklyAgrees accepts the committed data/weekly.js against the committed PRE.solio and refuses a planted captain, vice, Draft eleven or second-view reason", (S) => {
    const okReal = W.hash !== LPLAN.hash || S.weeklyAgrees(W, TBr, LPLAN, LMC, codeOf).ok;
    const c1 = clone(W); c1.classic.captain = c1.classic.vice; const c2 = clone(W); c2.classic.vice = c2.classic.captain;
    const c3 = clone(W); c3.draft.xi.def = c3.draft.xi.def.slice(1).concat([12345]);
    const c4 = clone(W); c4.classic.second_view.why = otherWhy; const c5 = clone(W); c5.draft.second_view.why = otherWhy;
    return okReal && !S.weeklyAgrees(c1, TBr, LPLAN, LMC, codeOf).ok && !S.weeklyAgrees(c2, TBr, LPLAN, LMC, codeOf).ok && !S.weeklyAgrees(c3, TBr, LPLAN, LMC, codeOf).ok &&
      !S.weeklyAgrees(c4, TBr, LPLAN, LMC, codeOf).ok && !S.weeklyAgrees(c5, TBr, LPLAN, LMC, codeOf).ok; },
    [["the armband comparison removed", () => mutantSO("if (W.classic.captain !== A.cap || W.classic.vice !== A.vice) return", "if (false) return")],
     ["the reason comparison removed", () => mutantSO("if (!isO(sv) || sv.why !== tw || sv.usable !== (isO(TB) && TB.usable === true)) return", "if (false) return")]],
    stateOf(LMC, LPRE) + (W.hash === LPLAN.hash ? "" : " · data/weekly.js is on another hash, so only the planted cases ran"));
  {
    const sj = rd("data/solio.json"), snapO = { sol: Object.assign(clone(sj), { blockHash: "0000000000000000" }), why: "other-block" };
    bites("SO16e [live] weekly.cjs and fold give the tie-break call the copy through one helper, so a copy matched to other data reads other-block in data/weekly.js as in the app (never no-feed)", (S) => {
      const tb = S.tieBreaks(LMC, LPLAN, S.solForTieBreaks(snapO), []);
      return tb.why === "other-block" && /SOL\.tieBreaks\(MC, PLAN, SOL\.solForTieBreaks\(SNAP\)/.test(wk) && /tieBreaks\(MC, PLAN, solForTieBreaks\(snap\)/.test(fs.readFileSync(SOLF, "utf8")); },
      [["the helper passing nothing for a copy matched to other data (the old weekly.cjs)", () => mutantSO('return snap.why === "other-block" && isO(snap.sol) ? Object.assign({}, snap.sol, { blockHash: "other:" + snap.sol.blockHash }) : snap.sol;', 'return snap.why === "other-block" ? null : snap.sol;')]]);
  }
  // the app's own functions, extracted from src/ui.jsx as qa/certainty.cjs extracts c1Arm
  const UI = fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8");
  const fnSrc = (name) => { const i = UI.indexOf("\nfunction " + name + "("); if (i < 0) return null; const j = UI.indexOf("\n}\n", i); return UI.slice(i + 1, j + 2); };
  const keyLine = (src) => (src.split("\n").find((l) => l.indexOf("function solioKey(") === 0) || "");
  const uiKey = keyLine(UI), soKey = keyLine(fs.readFileSync(SOLF, "utf8"));
  const app = new Function(["c1Arm", "weekLineup", "asIsMc", "solioKey", "solioOk", "solioSamePerm", "solioFieldLine"].map(fnSrc).join("\n") + "\nreturn { weekLineup: weekLineup, asIsMc: asIsMc };")();
  /* One parity rule on two states. The planted Bench Boost week is week 0 with its eleven stored in another order than the engine's
     best eleven of the fifteen (rotated by one), so a copy that keeps the stored split is caught whatever the plan's own week 0 is. */
  const parity = (mcx, mex, planx, statex) => (S) => {
    const FX = planx.plan.fixedWeek || null;
    const eqW = (w, fx) => { const X = fx === undefined ? FX : fx, a = S.baseClassicWeek(w, mex, X), b = app.weekLineup(w, mex, X); return JSON.stringify([a.xi, a.bench, a.gk2, a.cap, a.vice, a.fixed]) === JSON.stringify([b.xi, b.bench, b.gk2, b.cap, b.vice, b.fixed]); };
    const w0 = planx.plan.weeks[0], bb = Object.assign(clone(w0), { chip: "bboost" });
    const best = mex.bestXI(SOL.fifteenOf(w0).map((id) => mex.P[id]), Number(w0.gw)).xi.map((p) => p.id);
    const bb2 = Object.assign(clone(bb), { xi: best.slice(1).concat([best[0]]), bench: SOL.fifteenOf(w0).filter((id) => best.indexOf(id) < 0 && mex.P[id].p !== 1), gk2: SOL.fifteenOf(w0).find((id) => best.indexOf(id) < 0 && mex.P[id].p === 1) });
    const mc = { MC: mcx, E: mex }, sq = SOL.lineupsToDecide(mcx, planx, statex, null).find((l) => l.game === "classic" && l.source === "asis").fifteen;
    const asC = app.asIsMc(sq.slice(), mc, true), bC = S.baseFromFifteen(sq, mex, mcx.gw.next, true);
    const dr = mex.draftRoster().map((p) => p.id), asD = app.asIsMc(dr, mc, false), bD = S.baseFromFifteen(dr, mex, mcx.gw.next, false);
    /* a planted week is not the manager's fixed week, so it is compared with no fixed week in force */
    return uiKey === soKey && uiKey.length > 40 && planx.plan.weeks.every((w) => eqW(w)) && eqW(bb, null) && eqW(bb2, null) && JSON.stringify([asC.xi, asC.bench, asC.gk2, asC.cap, asC.vice]) === JSON.stringify([bC.xi, bC.bench, bC.gk2, bC.cap, bC.vice]) &&
      JSON.stringify([asD.xi, asD.bench]) === JSON.stringify([bD.xi, bD.bench.concat(bD.gk2)]); };
  const noBest = [["baseClassicWeek without the Bench Boost bestXI", () => mutantSO('if (w.chip === "bboost") {\n      try {\n        const b = ME.bestXI', 'if (false) {\n      try {\n        const b = ME.bestXI')]];
  const chips = (planx) => planx.plan.weeks.map((w) => "GW" + w.gw + (w.chip ? " " + w.chip : "")).join(", ");
  bites("SO16c solioKey is byte-equal in src/ui.jsx; on the frozen GW14 plan baseClassicWeek equals the app's weekLineup on every planned week and on a planted Bench Boost week 0, and baseFromFifteen equals asIsMc on both as-is fifteens",
    parity(MC, ME, PLAN, STATE), noBest, chips(PLAN));
  bites("SO16c [live] the same parity on today's committed plan, every planned week (whatever chip each carries), a planted Bench Boost week 0 and both as-is fifteens",
    parity(LMC, LME, LPLAN, LSTATE), noBest, chips(LPLAN));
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
    bites("SO17 Classic and Draft decisions are kept apart: no Draft lineup carries an armband or vice decision (frozen state, every level), and in the frozen and the committed [live] files each game's lineups are its own and the record's tie-break totals are per game", (S) => {
      const r = LUS.filter((L) => L.game === "draft").map((L) => S.decideLineup(ME, v, L, 9));
      const R = rd("data/solio_record.json"), games = (pre) => pre.solio.tieBreaks.classic.lineups.every((L) => L.game === "classic") && pre.solio.tieBreaks.draft.lineups.every((L) => L.game === "draft");
      return r.length >= 1 && r.every((x) => !x.decisions.some((d) => d.kind === "armband" || d.kind === "vice")) && games(PRE) && games(LPRE) &&
        Object.keys(R.tbTotals).sort().join() === "classic,draft" && Object.keys(G14REC.tbTotals).sort().join() === "classic,draft"; },
      [["a Draft lineup given an armband step", () => mutantSO("    if (classic) {\n      /* 3. the armband", "    if (true) {\n      /* 3. the armband")]]);
  }

  /* ═════════ SO18 copy safety ═════════ */
  {
    const uiBlock = (() => { const a = UI.indexOf("/* E-236 (5 Dec 2026"), b = UI.indexOf("\n}\n", UI.indexOf("function SolioPanel(")); return UI.slice(a, b); })();
    const solTxt = fs.readFileSync(path.join(ROOT, "data", "solio.json"), "utf8"), recTxt = fs.readFileSync(path.join(ROOT, "data", "solio_record.json"), "utf8");
    const url = /https?:|www\.|\.com\b/i;
    const safe = (ui) => !url.test(JSON.stringify(LPRE.solio)) && !url.test(ui.replace(/\/\*[\s\S]*?\*\//g, "")) && !url.test(solTxt) && !url.test(recTxt) && /Source: Solio Analytics' free public feed/.test(ui) && /Solio Analytics' GW/.test(ui);
    ok("SO18 [live] no address in PRE.solio, the panel copy, data/solio.json or the record, and the source and snapshot lines name Solio Analytics; mutation: a planted address in a limit is caught",
      safe(uiBlock) && !safe(uiBlock.replace("Source: Solio Analytics' free public feed", "Source: Solio Analytics' free public feed at www.example.org")) && !("url" in JSON.parse(solTxt)));
  }

  /* ═════════ SO19 the committed copy is mapped on the committed block, or PRE says why ═════════ */
  {
    const sj = rd("data/solio.json");
    const other = tmpRoot("other", { "data/solio.json": Object.assign(clone(sj), { blockHash: "0000000000000000" }) });
    bites("SO19 [live] data/solio.json is mapped on the committed block's export hash, or the committed PRE.solio says it is not; a copy mapped on other data folds as ok false", (S) => {
      const f = S.fold({ MC: LMC, PLAN: LPLAN, STATE: LSTATE, sheet: LPRE.claims, root: other, hash: LHASH });
      return (sj.blockHash === LHASH || (LPRE.solio.ok === false && /mapped on other data/.test(LPRE.solio.why))) && f.ok === false && /^mapped on other data/.test(f.why); },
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
    const build = (C, pre) => C.build({ root: ROOT, now: () => 0, n: 300, inputs: { MC, PLAN, PRE: pre, STATE, CAL: G14CAL } }).entries;
    const ent = (C, pre) => JSON.stringify(build(C, pre));
    const g0 = PLAN.plan.weeks[0].gw, noSol = Object.assign(clone(PRE), { solio: undefined, certainty: null }), withNone = Object.assign(clone(PRE), { certainty: null });
    const rule = (C) => { const a = ent(C, noSol), b = ent(C, withNone), c = build(C, Object.assign(clone(PRE), { solio: planted, certainty: null }))["c-armband-" + g0];
      return a === b && !!c && c.ok && c.a === nm(a1) + " captain" && c.b === nm(a0) + " captain" && c.basis.limits.some((l) => /Solio Analytics tie-break/.test(l)); };
    const real = rule(CERT); let m;
    try { m = rule(loadMutant(CERTF, ["const TL = plan0 ? tbLine(w) : null;\n    if (TL &&", "const TL = null;\n    if (TL &&"])); } catch (e) { m = "threw " + e.message; }
    ok("SO21 with a planted armband tie-break c-armband names the tie-broken captain against ours with its limit; without PRE.solio and with a tie-break that took nothing every certainty entry is byte-identical; mutation: pathSide ignoring the tie-break is caught", real === true && m !== true, "mutant " + m);
  }

  /* ═════════ SO23–SO28 the committed second view agrees with the committed block, plan, copy and record (11 Dec 2026) ═════════
     GW15 is the first week with a usable copy and a scored week, so it is the first week the build's own tie-breaks and scores can be
     checked against the files they were made from. Every rule is recomputed HERE, from the block's engine, the plan's tolerance and the
     copy's figures, with N6's numbers written as the rule states them and never read from the module under test. Each rule is stated
     for both states (a usable copy and one that is not; a scored week and one that is not), is held on the committed tree [live], on
     the frozen GW14 tree and on a planted usable or scored case, and a mutation is asserted only where its rule applies. */
  /* frozen-ok: the rule's own numbers, not readings. CLAUDE.md N6: level at most 0.4, Solio Analytics' gap at least 0.2, from GW15, a copy read
     within 12 hours of our data; and the scoring floor of 15 listed players (pipeline/solio.cjs states it beside SCORE_MIN_N). Written here on
     purpose: a constant changed in the module turns these checks red until the rule is changed with it. */
  const N6 = { cap: 0.4, minGap: 0.2, firstGw: 15, staleH: 12, fewN: 15 };
  const R2 = (x) => Math.round(x * 100) / 100, R3 = (x) => Math.round(x * 1000) / 1000, R4 = (x) => Math.round(x * 10000) / 10000;
  const Tm = (s) => (typeof s === "string" ? Date.parse(s) : NaN), num = (v) => typeof v === "number" && isFinite(v);
  const C1 = require(path.join(ROOT, "pipeline", "certainty.cjs")).c1Arm;   // the house's C1 rule 2, not solio.cjs's own code
  const codesOf = (probs) => Array.from(new Set(probs.map((p) => p.split(":")[0])));
  /* is the copy usable for this build's coming gameweek, and if not, why (N6, first failure wins) */
  function whyOf(c) {
    const sol = c.sol, mc = c.MC;
    if (!sol || sol.ok === false) return "no-feed";
    if (sol.blockHash !== c.hash || c.PLAN.hash !== c.hash) return "other-block";
    const next = mc.gw.next, ev = mc.gw.events.find((e) => e.id === next), dl = ev ? ev.dl : null;
    if (sol.gameweek !== next) return "other-gw";
    if (!(next >= c.firstGw)) return "before-first";
    if (!dl || Tm(sol.deadlineIso) !== Tm(dl)) return "deadline-mismatch";
    if (!(Tm(sol.generatedAt) < Tm(dl))) return "after-deadline";
    const ref = num(Tm(sol.confirmedAt)) && Tm(sol.confirmedAt) >= Tm(sol.generatedAt) ? sol.confirmedAt : sol.generatedAt;
    if (!(R2((Tm(mc.asOf) - Tm(ref)) / 3.6e6) <= N6.staleH)) return "stale";
    return "";
  }
  /* Every problem is "code: what". c = { MC, ME (a fresh engine on MC), PLAN, sol (the copy), hash (the block's export hash), firstGw }. */
  function checkTB(TB, c) {
    const out = [], bad = (code, msg) => { out.push(code + ": " + msg); };
    const Pc = c.ME.P, nmc = (id) => (Pc[id] ? Pc[id].n : "#" + id);
    const tol = c.PLAN && c.PLAN.horizons ? c.PLAN.horizons.tol : null, lvC = num(tol) && tol >= 0 ? Math.min(N6.cap, tol) : null;
    const why = whyOf(c) || (lvC === null ? "no-level" : "");
    if (TB.gw !== c.MC.gw.next || TB.planHash !== c.PLAN.hash) bad("build", "the tie-breaks are for GW" + TB.gw + " on plan " + TB.planHash);
    if (TB.usable !== (why === "") || TB.why !== why) bad("usability", "the build says " + (TB.usable ? "usable" : JSON.stringify(TB.why)) + ", the files say " + (why === "" ? "usable" : JSON.stringify(why)));
    if (TB.level !== lvC || TB.levelDraft !== N6.cap || TB.minGap !== N6.minGap) bad("levels", "level " + TB.level + " (the plan's tolerance gives " + lvC + "), Draft " + TB.levelDraft + ", minimum gap " + TB.minGap);
    const s = {}; ((c.sol && c.sol.players) || []).forEach((p) => { if (num(p.id) && num(p.s)) s[p.id] = p.s; });
    const has = (id) => num(s[id]), fit = (id) => !!Pc[id] && Pc[id].st === "a";
    const unk = (c.sol && c.sol.unknownKeys) || [], cutoff = c.sol ? c.sol.cutoff : null, boundOk = !!c.sol && c.sol.boundOk === true;
    /* Solio Analytics decides only on figures it published, with its gap at least the minimum */
    const pick = (a, b) => {
      if (has(a) && has(b)) { const gap = Math.abs(s[a] - s[b]); return gap + 1e-9 >= N6.minGap ? { oc: s[b] > s[a] ? "taken" : "agrees", gap: R3(gap), bound: false } : { oc: "small-gap", gap: R3(gap), bound: false }; }
      if (has(a) || has(b)) { const x = has(a) ? a : b, y = has(a) ? b : a;
        if (!Pc[y] || unk.indexOf(Pc[y].t + "|" + Pc[y].p) >= 0 || !boundOk || !num(cutoff)) return { oc: "undecidable", gap: null, bound: false };
        const gap = s[x] - cutoff; return gap + 1e-9 >= N6.minGap ? { oc: x === b ? "taken" : "agrees", gap: R3(gap), bound: true } : { oc: "undecidable", gap: R3(gap), bound: false }; }
      return { oc: "undecidable", gap: null, bound: false };
    };
    const legal = (xi) => { const n = { 1: 0, 2: 0, 3: 0, 4: 0 }; xi.forEach((id) => { if (Pc[id]) n[Pc[id].p]++; }); return xi.length === 11 && xi.every((id) => Pc[id]) && n[1] === 1 && n[2] >= 3 && n[2] <= 5 && n[3] >= 2 && n[3] <= 5 && n[4] >= 1 && n[4] <= 3; };
    const all = []; ["classic", "draft"].forEach((g) => { ((TB[g] && TB[g].lineups) || []).forEach((L) => { all.push([g, L]); }); });
    const taken = (L) => L.decisions.filter((d) => d.outcome === "taken");
    all.forEach(([g, L]) => {
      const tag = g + "/" + L.source, classic = g === "classic";
      if (L.game !== g) bad("game", tag + " carries a lineup of the other game (N3)");
      if (!TB.usable) { if (JSON.stringify(L.final) !== JSON.stringify(L.base) || L.decisions.length) bad("unusable", tag + ": a build that is not usable decided something or moved a lineup off its base"); return; }
      const gw = L.gw, m = L.chip === "3xc" ? 2 : 1, lv = classic ? lvC : N6.cap;
      const ep = (id) => { const v = Number(c.ME.ep(Pc[id], gw)); return isFinite(v) ? v : 0; }, by = (x, y) => ep(y) - ep(x);
      const srt = (a) => a.slice().sort((x, y) => x - y).join(","), fif = (f) => srt([].concat(f.xi, f.bench, f.gk2));
      if (fif(L.base) !== srt(L.fifteen) || fif(L.final) !== srt(L.fifteen)) bad("fifteen", tag + ": the base or the final is not the lineup's own fifteen");
      if (!legal(L.final.xi) || L.final.gk2.some((id) => !Pc[id] || Pc[id].p !== 1) || L.final.bench.some((id) => !Pc[id] || Pc[id].p === 1)) bad("eleven", tag + ": the final eleven is not legal, or the keeper is not last on the bench");
      const D = L.decisions;
      if (L.fixed) { if (D.length !== 1 || D[0].outcome !== "fixed" || JSON.stringify(L.final) !== JSON.stringify(L.base)) bad("fixed", tag + ": a fixed week was touched"); return; }
      /* one decision of a pair: our figures, Solio's figures, the level and the gap, each recomputed */
      const pairOk = (d, a, b, stake, lvl, what, flagged) => {
        if (d.ours !== a || d.other !== b) { bad("pair", tag + " " + what + ": decided between " + nmc(d.ours) + " and " + nmc(d.other) + ", the rule's pair is " + nmc(a) + " and " + nmc(b)); return; }
        if (!d.oursEp || d.oursEp[0] !== R3(ep(a)) || d.oursEp[1] !== R3(ep(b)) || d.stake !== R3(stake)) bad("ours", tag + " " + what + ": our figures or the stake do not recompute from the block (" + JSON.stringify(d.oursEp) + ", stake " + d.stake + " against " + R3(stake) + ")");
        if (!d.solio || d.solio.a !== (has(a) ? s[a] : null) || d.solio.b !== (has(b) ? s[b] : null)) bad("copy", tag + " " + what + ": Solio Analytics' figures are not the copy's");
        const level = Math.abs(stake) <= lvl + 1e-9;
        if (level !== (d.outcome !== "not-level")) bad("level", tag + " " + what + " " + nmc(a) + " v " + nmc(b) + ": our stake " + R3(stake) + " against the level " + lvl + " says " + (level ? "level" : "not level") + ", the build says " + d.outcome);
        if (!level) { if (d.chosen !== a) bad("chosen", tag + " " + what + ": a call that is not level was moved"); return; }
        if (flagged) { if (d.outcome !== "flagged" || d.chosen !== a) bad("flag", tag + " " + what + ": " + nmc(b) + " is flagged (or C1 rule 3 holds) and the build says " + d.outcome); return; }
        const pk = pick(a, b);
        if (d.outcome !== pk.oc) { bad(d.outcome === "flagged" ? "flag" : "gap", tag + " " + what + " " + nmc(a) + " v " + nmc(b) + ": the copy's figures say " + pk.oc + (pk.gap !== null ? " (gap " + pk.gap + ")" : "") + ", the build says " + d.outcome); return; }
        if ((pk.oc === "taken" || pk.oc === "agrees") && (d.solio.gap !== pk.gap || d.solio.bound !== pk.bound)) bad("gap", tag + " " + what + ": the printed gap " + d.solio.gap + " is not the copy's " + pk.gap);
        if (d.chosen !== (pk.oc === "taken" ? b : a)) bad("chosen", tag + " " + what + ": chose " + nmc(d.chosen));
      };
      const cur = { xi: L.base.xi.slice(), bench: L.base.bench.slice(), gk2: L.base.gk2.slice(), cap: L.base.cap, vice: L.base.vice };
      const kinds = D.map((d) => d.kind).join(","), nb = L.chip === "bboost" ? 0 : Math.max(0, Math.min(2, cur.bench.length - 1));
      const wantKinds = ["place"].concat(Array(nb).fill("bench"), classic ? ["armband", "vice"] : []).join(",");
      if (kinds !== wantKinds) { bad("kinds", tag + ": decisions " + kinds + ", the rule makes " + wantKinds); return; }
      let k = 0; const d0 = D[k++];
      if (L.chip === "bboost") { if (d0.outcome !== "chip") bad("chip", tag + ": a starting place was judged in a Bench Boost week"); }
      else {
        /* 1. the starting place: every legal swap that keeps the armband on the pitch, priced with the armband; one at most */
        const value = (xi) => xi.reduce((t, id) => t + ep(id), 0) + (classic ? m * ep(C1(xi, gw, c.ME).cap) : 0);
        const v0 = value(cur.xi), cands = [];
        cur.xi.forEach((a, i) => { if (classic && (a === cur.cap || a === cur.vice)) return; cur.bench.concat(cur.gk2).forEach((b) => { const x2 = cur.xi.slice(); x2[i] = b; if (legal(x2)) cands.push({ a, b, i, stake: v0 - value(x2) }); }); });
        const rule3 = (q) => { const rb = c.ME.rateOf(Pc[q.b]), ra = c.ME.rateOf(Pc[q.a]); return !!rb && !!ra && rb.pStart < 0.5 && ra.pStart >= 0.75; };
        const lvd = cands.filter((q) => Math.abs(q.stake) <= lv + 1e-9).map((q) => Object.assign({ flagged: !fit(q.b) || rule3(q) }, q)).map((q) => Object.assign({ pk: q.flagged ? null : pick(q.a, q.b) }, q));
        const takes = lvd.filter((q) => q.pk && q.pk.oc === "taken").sort((x, y) => (y.pk.gap - x.pk.gap) || (Math.abs(x.stake) - Math.abs(y.stake)) || (x.b - y.b));
        const near = (arr) => arr.slice().sort((x, y) => Math.abs(x.stake) - Math.abs(y.stake) || x.b - y.b)[0];
        const want = takes.length ? takes[0] : lvd.length ? near(lvd) : cands.length ? near(cands) : null;
        if (!want) { if (d0.outcome !== "none") bad("place", tag + ": no legal swap exists and the build says " + d0.outcome); }
        else {
          /* the build's own swap is judged first (is it legal, level, decided on published figures, unflagged), then whether it is the one the rule picks */
          const own = cands.find((q) => q.a === d0.ours && q.b === d0.other);
          if (!own) bad("place", tag + ": " + nmc(d0.other) + " for " + nmc(d0.ours) + " is not a legal swap that keeps the captain and the vice on the pitch");
          else {
            pairOk(d0, own.a, own.b, own.stake, lv, "place", Math.abs(own.stake) <= lv + 1e-9 && (!fit(own.b) || rule3(own)));
            if (own.a !== want.a || own.b !== want.b) bad("place", tag + ": the build judged " + nmc(d0.other) + " for " + nmc(d0.ours) + ", the rule's swap is " + nmc(want.b) + " for " + nmc(want.a) + (takes.length ? " (the level swap Solio Analytics separates most)" : ""));
            if (d0.outcome === "taken") {
              cur.xi[own.i] = own.b;
              if (Pc[own.b].p === 1) cur.gk2 = [own.a]; else cur.bench = cur.bench.filter((x) => x !== own.b).concat([own.a]).sort(by);
              if (classic) { const a2 = C1(cur.xi, gw, c.ME); cur.cap = a2.cap; cur.vice = a2.vice; }
            }
          }
        }
        /* 2. the outfield bench, places (1,2) then (2,3), one pass */
        for (let i = 0; i < nb; i++) {
          const d = D[k++], a = cur.bench[i], b = cur.bench[i + 1];
          if (JSON.stringify(d.place) !== JSON.stringify([i + 1, i + 2])) bad("pair", tag + " bench: places " + JSON.stringify(d.place));
          pairOk(d, a, b, ep(a) - ep(b), lv, "bench", !fit(b) && fit(a));
          if (d.outcome === "taken" && d.ours === a && d.other === b) { cur.bench[i] = b; cur.bench[i + 1] = a; }
        }
      }
      if (classic) {
        /* 3. the armband, only between the eleven's two best unflagged attackers (C1 rule 2); 4. the vice, the best two unflagged others */
        const att = cur.xi.filter((id) => fit(id) && (Pc[id].p === 3 || Pc[id].p === 4)).sort(by), da = D[k++];
        if (att.length < 2) { if (da.outcome !== "none") bad("pair", tag + " armband: fewer than two unflagged attackers and the build says " + da.outcome); }
        else { pairOk(da, att[0], att[1], (ep(att[0]) - ep(att[1])) * m, lv, "armband", false); cur.cap = da.outcome === "taken" ? att[1] : att[0]; }
        const rest = cur.xi.filter((id) => id !== cur.cap && fit(id)).sort(by), dv = D[k++];
        if (rest.length < 2) { if (dv.outcome !== "none") bad("pair", tag + " vice: fewer than two unflagged others and the build says " + dv.outcome); if (rest.length) cur.vice = rest[0]; }
        else { pairOk(dv, rest[0], rest[1], (ep(rest[0]) - ep(rest[1])) * m, lv, "vice", false); cur.vice = dv.outcome === "taken" ? rest[1] : rest[0]; }
      }
      const fin = { xi: cur.xi, bench: cur.bench, gk2: cur.gk2, cap: classic ? cur.cap : null, vice: classic ? cur.vice : null };
      if (JSON.stringify(fin) !== JSON.stringify({ xi: L.final.xi, bench: L.final.bench, gk2: L.final.gk2, cap: L.final.cap, vice: L.final.vice })) bad("final", tag + ": the printed lineup is not its base with its own decisions applied (captain " + nmc(L.final.cap) + ", the decisions give " + nmc(fin.cap) + ")");
      if (classic && (fin.xi.indexOf(L.final.cap) < 0 || fin.xi.indexOf(L.final.vice) < 0 || L.final.cap === L.final.vice || !fit(L.final.cap))) bad("final", tag + ": the captain or the vice is off the pitch, the same player, or flagged");
      /* a flagged player is never promoted over a fit one (two flagged bench players changing places is left to pipeline/solio.cjs's own reading of N6) */
      taken(L).forEach((d) => { if (!fit(d.chosen) && (d.kind !== "bench" || fit(d.ours))) bad("flag", tag + " " + d.kind + ": a flagged player (" + nmc(d.chosen) + ") was promoted"); });
    });
    /* the counts: per lineup as printed, and per game with the same decision on two lineups counted once */
    ["classic", "draft"].forEach((g) => {
      const Ls = all.filter((x) => x[0] === g).map((x) => x[1]), by = (TB.takenBy && TB.takenBy[g]) || {};
      const want = {}; Ls.forEach((L) => { want[L.source] = taken(L).length; });
      if (JSON.stringify(Object.keys(by).sort().map((q) => [q, by[q]])) !== JSON.stringify(Object.keys(want).sort().map((q) => [q, want[q]]))) bad("takenBy", g + ": " + JSON.stringify(by) + ", the lineups carry " + JSON.stringify(want));
      const seen = new Set(); Ls.forEach((L) => taken(L).forEach((d) => seen.add(JSON.stringify([d.kind, d.ours, d.other, d.chosen, d.stake, d.place, L.final.cap, d.kind === "bench" ? L.final.xi : null]))));
      if (!TB.taken || TB.taken[g] !== seen.size) bad("taken", g + ": " + (TB.taken ? TB.taken[g] : "none") + " counted, " + seen.size + " distinct in the lineups");
    });
    return out;
  }
  const COUNT_CODES = ["takenBy", "taken"];
  const split = (probs) => ({ rules: probs.filter((p) => COUNT_CODES.indexOf(p.split(":")[0]) < 0), counts: probs.filter((p) => COUNT_CODES.indexOf(p.split(":")[0]) >= 0) });
  /* The mutations: each returns a tampered [TB, context] and the problem it must raise, or a string saying why it does not apply here.
     A tampered build stays self-consistent everywhere else, so the problem raised is the one the rule is about. */
  const lineupsOf = (TB) => [].concat(TB.classic.lineups.map((L) => ["classic", L]), TB.draft.lineups.map((L) => ["draft", L]));
  const TB_MUT = {
    "a call that is not level is decided (the level tightened to just under a decided stake)": (TB, c) => {
      if (!TB.usable) return "the build is not usable, so nothing was judged level";
      const hit = TB.classic.lineups.filter((L) => !L.fixed).map((L) => L.decisions.find((d) => num(d.stake) && Math.abs(d.stake) > 0.002 && ["taken", "agrees", "small-gap", "undecidable", "flagged"].indexOf(d.outcome) >= 0)).find(Boolean);
      if (!hit) return "no Classic call with a stake above zero was judged level this week";
      const t2 = clone(TB), c2 = Object.assign({}, c, { PLAN: clone(c.PLAN) }), tol = R3(Math.abs(hit.stake) - 0.001);
      c2.PLAN.horizons.tol = tol; t2.level = tol; t2.tol = tol; return [t2, c2, "level"]; },
    "a tie-break is taken on a gap under the minimum (the copy's figure for the preferred player lowered to 0.19 above the other, or the cutoff)": (TB, c) => {
      const hit = TB.usable ? lineupsOf(TB).map((x) => x[1].decisions.find((d) => d.outcome === "taken")).find(Boolean) : null;
      if (!hit) return "no tie-break was taken this week";
      const t2 = clone(TB), sol2 = clone(c.sol), base = hit.solio.bound ? sol2.cutoff : hit.solio.a, v = R3(base + 0.19);
      sol2.players.find((p) => p.id === hit.other).s = v;
      lineupsOf(t2).forEach((x) => x[1].decisions.forEach((d) => { if (!d.solio) return; if (d.ours === hit.other) d.solio.a = v; if (d.other === hit.other) d.solio.b = v; }));
      return [t2, Object.assign({}, c, { sol: sol2 }), "gap"]; },
    "a flagged player is promoted (the player a taken tie-break promoted is flagged on the block)": (TB, c) => {
      const hit = TB.usable ? lineupsOf(TB).map((x) => x[1].decisions.find((d) => d.outcome === "taken")).find(Boolean) : null;
      if (!hit) return "no tie-break was taken this week";
      const mc2 = clone(c.MC); mc2.players.find((p) => p.id === hit.chosen).st = "d";
      return [clone(TB), Object.assign({}, c, { MC: mc2, ME: SOL.freshME(mc2) }), "flag"]; },
    "the armband is moved off the decisions' result (captain and vice exchanged in the printed lineup)": (TB) => {
      const t2 = clone(TB), L = TB.usable ? t2.classic.lineups.find((x) => !x.fixed && num(x.final.cap) && num(x.final.vice)) : null;
      if (!L) return "no Classic lineup was decided this week";
      const cap = L.final.cap; L.final.cap = L.final.vice; L.final.vice = cap; return [t2, null, "final"]; },
    "a build that is not usable decides (a taken vice planted on its first lineup)": (TB) => {
      if (TB.usable) return "this build is usable";
      const t2 = clone(TB), L = t2.classic.lineups[0] || t2.draft.lineups[0]; if (!L) return "the build carries no lineup";
      L.decisions = [{ kind: "vice", outcome: "taken", ours: L.base.xi[0], other: L.base.xi[1], chosen: L.base.xi[1], stake: 0.1, place: null }]; return [t2, null, "unusable"]; },
    "the usable flag is forged": (TB) => { const t2 = clone(TB); t2.usable = !TB.usable; t2.why = t2.usable ? "" : "stale"; return [t2, null, "usability"]; }
  };
  const COUNT_MUT = {
    "a lineup's count is one too many": (TB) => { const t2 = clone(TB), g = t2.classic.lineups.length ? "classic" : "draft", src = Object.keys(t2.takenBy[g])[0]; if (src === undefined) return "the build carries no lineup"; t2.takenBy[g][src]++; return [t2, null, "takenBy"]; },
    "a game's total counts the same decision once per lineup, or one too many": (TB) => { const t2 = clone(TB); t2.taken.classic++; return [t2, null, "taken"]; },
    // any taken decision, of any kind (restated 11 Dec 2026: it was written for a vice alone, so the live build's taken
    // starting place went unasserted; the decision is marked as not taken while the lineup and its count stay as printed)
    "a taken tie-break is dropped from its lineup and still counted": (TB) => {
      const t2 = clone(TB), x = TB.usable ? lineupsOf(t2).find((y) => y[1].decisions.some((d) => d.outcome === "taken")) : null;
      if (!x) return "no tie-break was taken this week" + (TB.usable ? "" : " (the build is not usable)");
      const d = x[1].decisions.find((q) => q.outcome === "taken"); d.outcome = "agrees"; return [t2, null, "takenBy"]; }
  };
  /* one view of one state: the rule holds, and each mutation that applies raises its own problem */
  const BIT = {};   // every mutation that bit on at least one view of this run (SO28)
  const bit = (m) => { BIT[m] = (BIT[m] || 0) + 1; };
  function holds(name, TB, c, MUT, part, label) {
    const real = split(checkTB(TB, c))[part], caught = [], missed = [], na = [];
    Object.keys(MUT).forEach((m) => {
      let r; try { r = MUT[m](TB, c); } catch (e) { r = "threw " + e.message; }
      if (typeof r === "string") { na.push(m + " — " + r); return; }
      let codes; try { codes = codesOf(checkTB(r[0], r[1] || c)); } catch (e) { codes = ["threw " + e.message]; }
      if (codes.indexOf(r[2]) >= 0) { bit(m); red(name, m, "raised " + codes.join(",") + ": " + (checkTB(r[0], r[1] || c).find((p) => p.split(":")[0] === r[2]) || "").slice(0, 200), label.split(" · ")[0]); }
      (codes.indexOf(r[2]) >= 0 ? caught : missed).push(m + (codes.indexOf(r[2]) >= 0 ? "" : " (raised " + (codes.join(",") || "nothing") + ", wanted " + r[2] + ")"));
    });
    ok(name, real.length === 0 && missed.length === 0 && caught.length >= 1, label + (real.length ? " · " + real.slice(0, 3).join(" | ") : "") + (missed.length ? " · NOT CAUGHT: " + missed.join("; ") : " · " + caught.length + " mutation(s) caught"));
    na.forEach((x) => skip(name.split(" ")[0] + " mutation: " + x.split(" — ")[0], x.split(" — ").slice(1).join(" — ") + " · on this view (" + name.split(":")[0].slice(0, 110) + "); it is asserted on the views where its rule applies, and SO28 holds that each bites on one at least"));
  }
  /* the three views: the committed tree; the frozen GW14 tree as committed (not usable); the frozen tree with the GW14 snapshot as a
     usable copy (planted: made by tieBreaks with only the first-gameweek guard removed, so every other guard and rule is the real one) */
  const liveCtx = { MC: LMC, ME: LME, PLAN: LPLAN, sol: (() => { try { return rd("data/solio.json"); } catch (e) { return null; } })(), hash: LHASH, firstGw: N6.firstGw };
  const frozenCtx = { MC, ME, PLAN, sol: G14SOL, hash: HASH, firstGw: N6.firstGw };
  const S14p = SOL.parseFeed(FIX), m14p = SOL.mapRows(S14p.rows, MC);
  const sol14p = { ok: true, blockHash: HASH, gameweek: 14, deadlineIso: S14p.deadlineIso, generatedAt: S14p.generatedAt, players: m14p.players, cutoff: R3(S14p.cutoff), boundOk: true, unknownKeys: [] };
  /* the same copy with the plan's two best unflagged non-captains given figures `gap` apart, the lower-rated of ours ahead: 0.5 is a vice
     tie-break taken, 0.1 a gap too small to decide */
  function solVice(gap) { const top = LP.base.xi.filter((id) => id !== LP.base.cap && P[id].st === "a").sort((a, b) => ep(b) - ep(a)), v = clone(sol14p);
    v.players = v.players.filter((p) => p.id !== top[0] && p.id !== top[1]).concat([{ id: top[0], s: 5.0 }, { id: top[1], s: R3(5.0 + (gap === undefined ? 0.5 : gap)) }]); return v; }
  const TBplant = mutantSO('if (!(next >= FIRST_GW)) return out("before-first", ex);', "").tieBreaks(MC, PLAN, sol14p, LUS);
  const plantCtx = { MC, ME, PLAN, sol: sol14p, hash: HASH, firstGw: 14 };
  const LTB = LPRE.solio.tieBreaks, nTaken = (TB) => lineupsOf(TB).reduce((t, x) => t + x[1].decisions.filter((d) => d.outcome === "taken").length, 0);
  const said = (TB, c) => lineupsOf(TB).map((x) => x[1].decisions.filter((d) => d.outcome === "taken").map((d) => x[0] + "/" + x[1].source + " " + SOL.shortItem(d, (id) => (c.ME.P[id] ? c.ME.P[id].n : "#" + id)) + " (stake " + d.stake + ", gap " + d.solio.gap + ")")).reduce((a, b) => a.concat(b), []).join("; ") || "nothing taken";
  const r23 = holds("SO23 [live] the committed PRE.solio's tie-breaks obey N6, recomputed from the committed block, plan and copy: usable or not and why; when usable every decision is between the rule's own pair, level on our figures (Classic min(0.4, the plan's tolerance), Draft 0.4), decided only on figures the copy published with a gap of 0.2 or more, never promoting a flagged player, and every printed lineup is its base with its own decisions applied; when not usable nothing is decided",
    LTB, liveCtx, TB_MUT, "rules", stateOf(LMC, LPRE) + " · " + said(LTB, liveCtx));
  holds("SO23f the same rules on the frozen GW14 tree as committed: the copy is for another gameweek, so the build is not usable and decides nothing", PRE.solio.tieBreaks, frozenCtx, TB_MUT, "rules", stateOf(MC, PRE));
  holds("SO23f the same rules on the frozen tree with the GW14 snapshot planted as a usable copy: a taken tie-break exists, so the level, gap, flag and armband mutations bite whatever the live week holds", TBplant, plantCtx, TB_MUT, "rules", "planted · " + said(TBplant, plantCtx));
  {
    /* a build made by a pipeline that broke a rule: the same planted copy through tieBreaks with one rule changed (and the first-gameweek guard
       removed as above). The recomputation here names the broken rule without any help from the module that broke it. */
    const NOFIRST = ['if (!(next >= FIRST_GW)) return out("before-first", ex);', ""];
    const broke = [["the minimum gap set to 0 (a vice taken on figures 0.1 apart)", ["const MIN_GAP = 0.2;", "const MIN_GAP = 0;"], ["gap"], solVice(0.1)],
      ["every call treated as level", ["const lev = (stake) => Math.abs(stake) <= level + EPS;", "const lev = (stake) => true;"], ["level"]],
      ["the armband open to the whole eleven", ["const att = cur.xi.filter((id) => ok(id) && (P[id].p === 3 || P[id].p === 4)).sort(by);", "const att = cur.xi.filter((id) => ok(id)).sort(by);"], ["pair"]],
      /* on the copy planted to take a vice, which both Classic lineups print */
      ["a taken tie-break counted once per lineup in the game's total", ["if (seen.has(k)) {", "if (false) {"], ["taken"], solVice()]];
    const res = broke.map(([label, m, want, copy]) => { let codes; const sol = copy || sol14p;
      try { codes = codesOf(checkTB(mutantSO([NOFIRST, m]).tieBreaks(MC, PLAN, sol, LUS), Object.assign({}, plantCtx, { sol }))); } catch (e) { codes = ["threw " + e.message]; }
      if (want.some((w) => codes.indexOf(w) >= 0)) red("SO23f", label, "raised " + codes.join(","), "a build from a broken pipeline, planted");
      return want.some((w) => codes.indexOf(w) >= 0) ? null : label + ": NOT CAUGHT (raised " + (codes.join(",") || "nothing") + ", wanted " + want.join(" or ") + ")"; }).filter(Boolean);
    /* and the unbroken pipeline's build on each planted copy is clean, so each red above is the broken rule's */
    const clean = [sol14p, solVice(), solVice(0.1)].map((sol) => checkTB(mutantSO(NOFIRST).tieBreaks(MC, PLAN, sol, LUS), Object.assign({}, plantCtx, { sol }))).reduce((a, b) => a.concat(b), []);
    ok("SO23f a build from a pipeline with one rule broken (the minimum gap at 0, every call level, the armband open to the whole eleven, a tie-break on two lineups counted twice) is caught by the recomputation on the planted view, and the unbroken pipeline's build on each planted copy is clean",
      res.length === 0 && clean.length === 0, (res.concat(clean.slice(0, 2)).join(" · ")) || broke.length + " mutation(s) caught");
  }
  ok("SO23f the planted copy takes at least one tie-break and the frozen committed view none, so between them every SO23 mutation applies", nTaken(TBplant) >= 1 && TBplant.usable === true && PRE.solio.tieBreaks.usable === false, nTaken(TBplant) + " taken on the planted view");
  holds("SO24 [live] the committed PRE.solio's counts are its lineups': takenBy is each printed lineup's own taken tie-breaks and taken is each game's distinct ones (one printed on two lineups counts once), all zero when the build is not usable",
    LTB, liveCtx, COUNT_MUT, "counts", stateOf(LMC, LPRE) + " · takenBy " + JSON.stringify(LTB.takenBy) + ", taken " + JSON.stringify(LTB.taken));
  holds("SO24f the same counts on the frozen GW14 tree as committed (all zero)", PRE.solio.tieBreaks, frozenCtx, COUNT_MUT, "counts", "takenBy " + JSON.stringify(PRE.solio.tieBreaks.takenBy));
  {
    /* the planted view again with a vice tie-break on both Classic lineups' shared pair is not assumed: a vice taken is planted through the copy */
    const solV = solVice();
    const TBv = mutantSO('if (!(next >= FIRST_GW)) return out("before-first", ex);', "").tieBreaks(MC, PLAN, solV, LUS);
    holds("SO24f the same counts on the frozen tree with a usable copy planted to take a vice: a tie-break dropped from its lineup and still counted is caught", TBv, Object.assign({}, plantCtx, { sol: solV }), COUNT_MUT, "counts", "takenBy " + JSON.stringify(TBv.takenBy) + ", taken " + JSON.stringify(TBv.taken));
  }

  /* ── SO25 the record's scores ── */
  const rankAvg = (x) => { const idx = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), r = []; for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let q = i; q <= j; q++) r[idx[q][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  const rankOrd = (x) => { const idx = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), r = []; idx.forEach((q, i) => { r[q[1]] = i + 1; }); return r; };
  const pearson = (a, b) => { const n = a.length, ma = a.reduce((t, v) => t + v, 0) / n, mb = b.reduce((t, v) => t + v, 0) / n; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; } return aa === 0 || bb === 0 ? null : ab / Math.sqrt(aa * bb); };
  const statsOf = (proj, act, rank) => { const n = proj.length; if (!n) return { n: 0, rho: null, mae: null, bias: null }; const rho = n < 3 ? null : pearson(rank(proj), rank(act));
    return { n, rho: rho === null ? null : R4(rho), mae: R4(proj.reduce((t, p, i) => t + Math.abs(p - act[i]), 0) / n), bias: R4(proj.reduce((t, p, i) => t + (p - act[i]), 0) / n) }; };
  const close = (a, b) => (a === null || b === null ? a === b : Math.abs(a - b) <= 1e-4 + 1e-9);   // one unit of the printed fourth decimal
  const finishedBaked = (mc, gw) => { const ev = mc.gw.events.find((e) => e.id === gw); return !!ev && ev.fin === true && mc.players.some((p) => p.h && Array.isArray(p.h[gw])); };
  function checkScores(R, mc) {
    const out = [], bad = (code, msg) => { out.push(code + ": " + msg); };
    R.weeks.forEach((w) => {
      const done = finishedBaked(mc, w.gw), tag = "GW" + w.gw;
      if (!done) { if (w.result !== null && w.result !== undefined) bad("unscored", tag + " is not finished and baked on the block, and the record scores it"); return; }
      if (!w.solio) return;
      if (!w.result) { bad("scored", tag + " is finished and baked on the block, and the record does not score it"); return; }
      const res = w.result, S = w.solio.s, O = w.ours ? w.ours.ep : null, ids = Object.keys(S).map(Number).sort((a, b) => a - b), act = {}, sp = [], op = [], ap = []; let missing = 0;
      ids.forEach((id) => { const p = mc.players.find((x) => x.id === id); if (!p) { missing++; return; } const h = p.h ? p.h[w.gw] : null; act[id] = Array.isArray(h) && num(h[1]) ? h[1] : 0;
        if (O && num(O[id]) && num(S[id])) { sp.push(S[id]); op.push(O[id]); ap.push(act[id]); } });
      if (JSON.stringify(res.actual) !== JSON.stringify(act) || res.missing !== missing) bad("actual", tag + ": the points in the record are not the block's for the listed players");
      const so = statsOf(sp, ap, rankAvg), ou = statsOf(op, ap, rankAvg);
      [["Solio Analytics'", res.solio, so], ["our", res.ours, ou]].forEach(([who, got, want]) => {
        if (!got || got.n !== want.n) { bad("n", tag + ": " + who + " count " + (got ? got.n : "none") + ", the rows give " + want.n); return; }
        if (!close(got.rho, want.rho)) bad("rho", tag + ": " + who + " rank correlation " + got.rho + ", the rows give " + want.rho + " (Spearman, tied values on their average rank)");
        if (!close(got.mae, want.mae)) bad("mae", tag + ": " + who + " average miss " + got.mae + ", the rows give " + want.mae);
        if (!close(got.bias, want.bias)) bad("bias", tag + ": " + who + " bias " + got.bias + ", the rows give " + want.bias + " (projected minus scored)");
      });
      const lead = !O ? "no-ours" : so.n < N6.fewN ? "few" : num(res.solio && res.solio.rho) && num(res.ours && res.ours.rho) && res.solio.rho !== res.ours.rho ? (res.solio.rho > res.ours.rho ? "solio" : "ours") : "level";
      if (res.lead !== lead) bad("lead", tag + ": the lead is " + res.lead + ", the scores say " + lead);
      ["classic", "draft"].forEach((g) => { const t = res.tb && res.tb[g], pub = w.published && w.published.frozen === true && Array.isArray(w.published[g]) ? w.published[g].filter((d) => d.outcome === "taken").length : 0;
        if (!t || t.taken !== pub || t.solio + t.ours + t.level + t.open + t.moot !== t.taken) bad("tb", tag + " " + g + ": the tie-break tally is not the frozen published log's"); });
    });
    const scored = R.weeks.filter((w) => w.result), cnt = scored.filter((w) => ["solio", "ours", "level"].indexOf(w.result.lead) >= 0);
    if (!R.verdict || R.verdict.scored !== scored.length || R.verdict.countable !== cnt.length || R.verdict.leads !== cnt.filter((w) => w.result.lead === "solio").length || R.verdict.promotable !== false && cnt.length < 5) bad("verdict", "the verdict's counts are not the weeks' (" + JSON.stringify(R.verdict && [R.verdict.scored, R.verdict.countable, R.verdict.leads, R.verdict.promotable]) + ")");
    ["classic", "draft"].forEach((g) => ["taken", "solio", "ours", "level", "open", "moot"].forEach((q) => { if (!R.tbTotals || !R.tbTotals[g] || R.tbTotals[g][q] !== scored.reduce((t, w) => t + ((w.result.tb && w.result.tb[g] && w.result.tb[g][q]) || 0), 0)) bad("totals", g + " " + q + " is not the sum over the scored weeks"); }));
    return out;
  }
  const rowsOf = (w, mc) => { const S = w.solio.s, O = w.ours.ep, sp = [], op = [], ap = []; Object.keys(S).map(Number).sort((a, b) => a - b).forEach((id) => { if (num(w.result.actual[id]) && num(O[id])) { sp.push(S[id]); op.push(O[id]); ap.push(w.result.actual[id]); } }); return { sp, op, ap }; };
  const SCORE_MUT = {
    "the rank correlation without tie averaging (tied values ranked in order)": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result && x.ours); if (!w) return "no week is scored yet";
      const q = rowsOf(w), v = statsOf(q.sp, q.ap, rankOrd).rho; if (close(v, w.result.solio.rho)) return "no tie moves Solio Analytics' rank correlation this week"; w.result.solio.rho = v; return [r2, "rho"]; },
    "the bias with its sign flipped (scored minus projected)": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result && x.ours && Math.abs(x.result.solio.bias) > 1e-4); if (!w) return "no scored week has a bias away from zero"; w.result.solio.bias = -w.result.solio.bias; return [r2, "bias"]; },
    "the average miss taken as the size of the bias (signed errors averaged)": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result && x.ours && !close(Math.abs(x.result.ours.bias), x.result.ours.mae)); if (!w) return "no scored week separates the two"; w.result.ours.mae = Math.abs(w.result.ours.bias); return [r2, "mae"]; },
    "one listed player's points moved by one": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result && Object.keys(x.result.actual).length); if (!w) return "no week is scored yet"; w.result.actual[Object.keys(w.result.actual)[0]] += 1; return [r2, "actual"]; },
    "the lead given to the model with the lower rank correlation": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result && ["solio", "ours"].indexOf(x.result.lead) >= 0); if (!w) return "no scored week has a lead"; w.result.lead = w.result.lead === "solio" ? "ours" : "solio"; return [r2, "lead"]; },
    "a gameweek that is not finished is scored": (R, mc) => { const r2 = clone(R), w = r2.weeks.find((x) => !finishedBaked(mc, x.gw)); if (!w) return "every week in the record is finished"; w.result = { actual: {}, missing: 0, solio: { n: 0, rho: null, mae: null, bias: null }, ours: { n: 0, rho: null, mae: null, bias: null }, lead: "few", tb: {} }; return [r2, "unscored"]; },
    "a finished, baked gameweek is left unscored": (R) => { const r2 = clone(R), w = r2.weeks.find((x) => x.result); if (!w) return "no week is scored yet"; w.result = null; return [r2, "scored"]; }
  };
  function holdsOn(name, check, MUT, label) {
    const real = check(null), caught = [], missed = [], na = [];
    Object.keys(MUT).forEach((m) => {
      let r; try { r = MUT[m](); } catch (e) { r = "threw " + e.message; }
      if (typeof r === "string") { na.push(m + " — " + r); return; }
      let codes; try { codes = codesOf(check(r[0])); } catch (e) { codes = ["threw " + e.message]; }
      if (codes.indexOf(r[1]) >= 0) { bit(m); red(name, m, "raised " + codes.join(",") + ": " + (check(r[0]).find((p) => p.split(":")[0] === r[1]) || "").slice(0, 200), label.split(/;| · /)[0].slice(0, 70)); }
      (codes.indexOf(r[1]) >= 0 ? caught : missed).push(m + (codes.indexOf(r[1]) >= 0 ? "" : " (raised " + (codes.join(",") || "nothing") + ", wanted " + r[1] + ")"));
    });
    ok(name, real.length === 0 && missed.length === 0 && caught.length >= 1, label + (real.length ? " · " + real.slice(0, 3).join(" | ") : "") + (missed.length ? " · NOT CAUGHT: " + missed.join("; ") : " · " + caught.length + " mutation(s) caught"));
    na.forEach((x) => skip(name.split(" ")[0] + " mutation: " + x.split(" — ")[0], x.split(" — ").slice(1).join(" — ") + " · on this view (" + name.split(":")[0].slice(0, 110) + "); it is asserted on the views where its rule applies, and SO28 holds that each bites on one at least"));
  }
  const bind = (MUT, R, mc) => { const o = {}; Object.keys(MUT).forEach((m) => { o[m] = () => MUT[m](R, mc); }); return o; };
  const LREC = rd("data/solio_record.json");
  const scoredSay = (R) => R.weeks.map((w) => "GW" + w.gw + (w.result ? " scored (n " + w.result.solio.n + ", Solio Analytics " + w.result.solio.rho + ", ours " + w.result.ours.rho + ", lead " + w.result.lead + ")" : " not scored")).join("; ");
  holdsOn("SO25 [live] every week of the committed record is scored exactly when its gameweek is finished and baked on the committed block, and a scored week recomputes from its own rows: the listed players' points are the block's, the count, Spearman's rank correlation (tied values on their average rank), the average miss and the bias (projected minus scored) for both models, the lead, the tally and the totals",
    (R) => checkScores(R || LREC, LMC), bind(SCORE_MUT, LREC, LMC), scoredSay(LREC));
  holdsOn("SO25f the same on the frozen GW14 tree as committed: GW14 and GW15 are not finished there, so neither is scored", (R) => checkScores(R || G14REC, MC), bind(SCORE_MUT, G14REC, MC), scoredSay(G14REC));
  {
    /* planted: the frozen record's GW14 week (60 real rows of both models) on the frozen block with GW14 finished and points planted with ties, a blank and a player gone */
    const MCs = clone(MC), R = clone(G14REC), w = R.weeks.find((x) => x.gw === 14), ids = Object.keys(w.solio.s).map(Number).sort((a, b) => a - b);
    MCs.gw.events.find((e) => e.id === 14).fin = true;
    ids.forEach((id, i) => { const p = MCs.players.find((x) => x.id === id); p.h = Object.assign({}, p.h); if (i % 9 === 4) delete p.h[14]; else p.h[14] = [90, (i * 7) % 11, 0, 0, 0, 1]; });
    MCs.players = MCs.players.filter((p) => p.id !== ids[7]);
    const Rs = SOL.updateRecord(R, null, MCs, null, { hash: HASH }).record;
    holdsOn("SO25f the same on the frozen record with GW14 planted as finished (points with ties, a blank and a player gone from the block): the week is scored by updateRecord and every figure recomputes", (X) => checkScores(X || Rs, MCs), bind(SCORE_MUT, Rs, MCs), scoredSay(Rs));
  }

  /* ── SO26 the record holds the copy ── */
  function checkCopy(R, c) {
    const out = [], bad = (code, msg) => { out.push(code + ": " + msg); }, sol = c.sol, mc = c.MC;
    R.weeks.forEach((w) => { if (w.ours && !(Tm(w.ours.asOf) < Tm(w.deadline))) bad("ours-late", "GW" + w.gw + ": our figures are dated at or after its deadline"); if (w.solio && !(Tm(w.solio.generatedAt) < Tm(w.deadline))) bad("copy-late", "GW" + w.gw + ": the copy is dated at or after its deadline"); });
    R.weeks.forEach((w) => {
      /* ours: from the block, when the block is the data before this week's deadline */
      if (!w.solio || !(mc.gw.next === w.gw && Tm(mc.asOf) < Tm(w.deadline))) return;
      if (!w.ours || w.ours.asOf !== mc.asOf || w.ours.hash !== c.hash) { bad("ours", "GW" + w.gw + ": our figures are not from the committed block (" + (w.ours ? w.ours.asOf + ", " + w.ours.hash : "none") + ")"); return; }
      const ids = Object.keys(w.solio.s).map(Number), want = {}; let part = 0;
      ids.sort((a, b) => a - b).forEach((id) => { if (c.ME.P[id]) want[id] = R3(Number(c.ME.ep(c.ME.P[id], w.gw))); else part++; });
      if (JSON.stringify(w.ours.ep) !== JSON.stringify(want) || (w.ours.oursPartial || 0) !== part) bad("ours-ep", "GW" + w.gw + ": our figures for the listed players do not recompute from the block");
    });
    if (!sol || sol.ok === false) return out;
    const ev = mc.gw.events.find((e) => e.id === sol.gameweek), dl = ev && typeof ev.dl === "string" ? ev.dl : sol.deadlineIso, w = R.weeks.find((x) => x.gw === sol.gameweek);
    if (!(Tm(sol.generatedAt) < Tm(dl))) { if (w && w.solio && w.solio.generatedAt === sol.generatedAt) bad("copy-late", "GW" + sol.gameweek + ": a copy made after the deadline is in the record"); return out; }
    if (!w || !w.solio) { bad("held", "the record has no GW" + sol.gameweek + " entry for the copy in data/solio.json"); return out; }
    if (w.solio.generatedAt !== sol.generatedAt || w.solio.fetchedAt !== sol.fetchedAt) bad("generatedAt", "GW" + sol.gameweek + ": the record's copy is dated " + w.solio.generatedAt + ", data/solio.json " + sol.generatedAt);
    const s = {}, lists = {}; sol.players.slice().sort((a, b) => a.id - b.id).forEach((p) => { s[p.id] = p.s; lists[p.id] = p.lists; });
    const rk = Object.keys(w.solio.s), both = rk.filter((q) => q in s), wc = w.solio.counts, sameMatch = ["matched", "unmatched", "ambiguous"].every((q) => wc[q] === sol.counts[q]);
    /* The entry's own count is its own list, and Solio Analytics' distinct rows are the copy's: true whatever block either was matched on.
       The same players are listed when both were matched alike. A copy whose figures have not changed is matched again on each newer
       block (and so is one kept through a failed read) while the entry keeps the players it was first matched to, so the lists may
       then differ (the counts say so); every player in both still carries the copy's figure and lists (SO26f plants that state). */
    if (rk.length !== wc.matched || Object.keys(w.solio.lists).join() !== rk.join() || wc.distinct !== sol.counts.distinct || wc.matched + wc.unmatched + wc.ambiguous !== wc.distinct) bad("ids", "GW" + sol.gameweek + ": the record lists " + rk.length + " players and counts " + wc.matched + " matched of " + wc.distinct + " (the copy has " + sol.counts.distinct + " distinct rows)");
    else if (sameMatch && rk.join() !== Object.keys(s).join()) bad("ids", "GW" + sol.gameweek + ": matched alike, yet the record and the copy do not list the same players");
    if (both.some((q) => w.solio.s[q] !== s[q] || w.solio.lists[q] !== lists[q])) bad("figure", "GW" + sol.gameweek + ": a figure or a list in the record is not the copy's");
    if (!both.length) bad("figure", "GW" + sol.gameweek + ": the record and the copy have no player in common");
    if (w.solio.cutoff !== sol.cutoff || w.solio.topN !== sol.topN || w.solio.boundOk !== sol.boundOk) bad("bound", "GW" + sol.gameweek + ": the cutoff, the list length or the bound is not the copy's");
    if (Tm(w.deadline) !== Tm(dl) || w.solio.hoursBefore !== R2((Tm(dl) - Tm(sol.generatedAt)) / 3.6e6)) bad("deadline", "GW" + sol.gameweek + ": the deadline or the hours before it are not the block's");
    return out;
  }
  const COPY_MUT = {
    "one figure in the record moved by 0.05": (R, c) => { const w = c.sol && c.sol.ok !== false ? R.weeks.find((x) => x.gw === c.sol.gameweek && x.solio) : null; if (!w || !(Tm(c.sol.generatedAt) < Tm(w.deadline))) return "no copy from before its deadline is in hand";
      const r2 = clone(R), k = Object.keys(w.solio.s).find((q) => c.sol.players.some((p) => String(p.id) === q)); if (k === undefined) return "the record and the copy have no player in common";
      r2.weeks.find((x) => x.gw === w.gw).solio.s[k] = R3(w.solio.s[k] + 0.05); return [r2, "figure"]; },
    "one listed player dropped from the record": (R, c) => { const w = c.sol && c.sol.ok !== false ? R.weeks.find((x) => x.gw === c.sol.gameweek && x.solio) : null; if (!w || !(Tm(c.sol.generatedAt) < Tm(w.deadline))) return "no copy from before its deadline is in hand";
      const r2 = clone(R), w2 = r2.weeks.find((x) => x.gw === w.gw), k = Object.keys(w.solio.s)[0]; delete w2.solio.s[k]; delete w2.solio.lists[k]; return [r2, "ids"]; },
    "the record keeps an older copy (its generation time a minute earlier)": (R, c) => { const w = c.sol && c.sol.ok !== false ? R.weeks.find((x) => x.gw === c.sol.gameweek && x.solio) : null; if (!w || !(Tm(c.sol.generatedAt) < Tm(w.deadline))) return "no copy from before its deadline is in hand";
      const r2 = clone(R); r2.weeks.find((x) => x.gw === w.gw).solio.generatedAt = new Date(Tm(w.solio.generatedAt) - 60000).toISOString(); return [r2, "generatedAt"]; },
    "one of our figures moved by 0.05": (R, c) => { const w = R.weeks.find((x) => x.solio && x.ours && c.MC.gw.next === x.gw && Tm(c.MC.asOf) < Tm(x.deadline)); if (!w) return "the block is not the data before any recorded week's deadline";
      const r2 = clone(R), k = Object.keys(w.ours.ep)[0]; r2.weeks.find((x) => x.gw === w.gw).ours.ep[k] = R3(w.ours.ep[k] + 0.05); return [r2, "ours-ep"]; },
    "our figures taken from data after the deadline": (R) => { const w = R.weeks.find((x) => x.ours); if (!w) return "no week carries our figures"; const r2 = clone(R); r2.weeks.find((x) => x.gw === w.gw).ours.asOf = new Date(Tm(w.deadline) + 3600000).toISOString(); return [r2, "ours-late"]; }
  };
  const bindC = (R, c) => { const o = {}; Object.keys(COPY_MUT).forEach((m) => { o[m] = () => COPY_MUT[m](R, c); }); return o; };
  const matchSay = (R, c) => { const w = R.weeks.find((x) => x.gw === c.sol.gameweek && x.solio); return !w ? "" : ["matched", "unmatched", "ambiguous"].every((q) => w.solio.counts[q] === c.sol.counts[q]) ? " (matched alike: the same players)" : " (the entry was matched on other data: " + w.solio.counts.matched + " players against the copy's " + c.sol.counts.matched + ", those in both compared)"; };
  const copySay = (R, c) => (c.sol && c.sol.ok !== false ? "GW" + c.sol.gameweek + " copy of " + String(c.sol.generatedAt).slice(0, 16) + "Z, " + c.sol.players.length + " players" + matchSay(R, c) : "no copy") + " · ours from this block for " + (R.weeks.filter((w) => w.ours && w.ours.hash === c.hash).map((w) => "GW" + w.gw).join(", ") || "no week");
  holdsOn("SO26 [live] the committed record's entry for the copy's gameweek holds the copy in data/solio.json when the copy was made before that deadline and never when after: its times, the hours before the deadline, the cutoff, the bound, as many players as it counts, the same players when both were matched alike, and the copy's figure and lists for every player in both; our figures for the coming gameweek are the committed block's, recomputed, and no week's figures are dated at or after its deadline",
    (R) => checkCopy(R || LREC, liveCtx), bindC(LREC, liveCtx), copySay(LREC, liveCtx));
  holdsOn("SO26f the same on the frozen GW14 tree as committed: the record's GW15 entry holds the GW15 copy read on 5 Dec, and its GW14 entry carries our figures from the GW14 block", (R) => checkCopy(R || G14REC, frozenCtx), bindC(G14REC, frozenCtx), copySay(G14REC, frozenCtx));

  {
    /* planted: the state the "matched alike" clause leaves out. The frozen tree's GW15 copy is read again with the same figures on a block
       where one listed player has changed club, so data/solio.json is matched again (one player fewer) and the record's entry is not. */
    if (!REMATCH || REMATCH.code !== 0) ok("SO26f the cut-out state, planted", false, "the planted run did not complete: " + (REMATCH ? REMATCH.line : "not run"));
    else {
      const r = REMATCH.root, MCm = REMATCH.MC, MEm = SOL.freshME(MCm);
      const sol2 = JSON.parse(fs.readFileSync(path.join(r, "data", "solio.json"), "utf8")), R2x = JSON.parse(fs.readFileSync(path.join(r, "data", "solio_record.json"), "utf8"));
      const c2 = { MC: MCm, ME: MEm, PLAN, sol: sol2, hash: hashOf(MCm, MEm), firstGw: N6.firstGw }, w = R2x.weeks.find((x) => x.gw === sol2.gameweek);
      const differ = !!w && Object.keys(w.solio.s).length === sol2.players.length + 1 && sol2.generatedAt === G14SOL.generatedAt;
      holdsOn("SO26f the cut-out state, planted (the copy matched again on a block where a listed player changed club, the record's entry as first matched): the lists differ and the counts say so, the entry still counts its own players, and every player in both carries the copy's figure",
        (X) => (differ ? [] : ["planted: the copy was not matched again one player short of the entry, so this is not the state"]).concat(checkCopy(X || R2x, c2)), bindC(R2x, c2), copySay(R2x, c2));
    }
  }

  /* ── SO27 PRE.solio is fold() of the committed files ── */
  {
    const foldOf = (S, root, mc, plan, state, pre, hash) => JSON.stringify(S.fold({ MC: mc, PLAN: plan, STATE: state, sheet: pre.claims, root, hash }));
    const g14root = tmpRoot("g14fold", { "data/solio.json": g14Text("solio.json"), "data/solio_record.json": g14Text("solio_record.json") });
    const muts = [["the minimum gap printed as another number", () => mutantSO("const MIN_GAP = 0.2;", "const MIN_GAP = 0.3;")], ["the level cap printed as another number", () => mutantSO("const LEVEL_CAP = 0.4;", "const LEVEL_CAP = 0.5;")],
      ["the record's verdict left out of the fold", () => mutantSO("lead: isO(w.result) ? w.result.lead : null, scored: isO(w.result), oursWhy: w.oursWhy || \"\" })), verdict: R.verdict, tbTotals: R.tbTotals };", "lead: isO(w.result) ? w.result.lead : null, scored: isO(w.result), oursWhy: w.oursWhy || \"\" })), verdict: null, tbTotals: R.tbTotals };")]];
    bites("SO27 [live] the committed PRE.solio is byte for byte what fold() gives on the committed block, plan, state, claims sheet, copy and record (a build that printed one second view and committed another is caught)",
      (S) => foldOf(S, ROOT, LMC, LPLAN, LSTATE, LPRE, LHASH) === JSON.stringify(LPRE.solio), muts, stateOf(LMC, LPRE));
    bites("SO27f the same on the frozen GW14 tree", (S) => foldOf(S, g14root, MC, PLAN, STATE, PRE, HASH) === JSON.stringify(PRE.solio), muts, stateOf(MC, PRE));
  }

  /* ═════════ SO28 no SO23–SO26 mutation was skipped on every view ═════════ */
  {
    const fams = { SO23: TB_MUT, SO24: COUNT_MUT, SO25: SCORE_MUT, SO26: COPY_MUT }, never = [];
    Object.keys(fams).forEach((k) => Object.keys(fams[k]).forEach((m) => { if (!BIT[m]) never.push(k + " " + m); }));
    ok("SO28 every SO23–SO26 mutation bit on at least one view in this run (the committed tree, the frozen tree or a planted case), so a mutation skipped where its rule does not apply is never skipped everywhere",
      never.length === 0, never.join("; ") || Object.keys(BIT).length + " mutations, each caught on 1 to " + Math.max.apply(null, Object.keys(BIT).map((m) => BIT[m])) + " views");
  }

  console.log("SUITE solio " + pass + "/" + (pass + fail) + (skipped ? " · " + skipped + " skipped" : "") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + " s");
  process.exit(fail ? 1 : 0);
}
