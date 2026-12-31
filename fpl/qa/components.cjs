/*
 * qa/components.cjs — component OUTPUT suite (Part I "test coverage").
 *
 * Why it exists
 *   qa/mc_full.cjs fuzzes the 21 React components under a props CONTRACT only (group P03:
 *   junk props must be rejected with a TypeError, no hang, no global leak). Nothing asserted
 *   what any of them RENDER. smoke.cjs, buttons.cjs and webkit.js drive the whole app in a
 *   browser, so a component that draws nothing inside an open section stays invisible to them
 *   as long as the page still paints. This suite renders each component on its own, from the
 *   real snapshot, through react-dom/server, and asserts on the markup.
 *
 * How it runs
 *   The assembled app (app/FPL_Mission_Control.jsx) is transpiled with esbuild
 *   (--jsx=transform, format cjs) and evaluated against the REAL react, recharts and
 *   lucide-react from node_modules — not the descriptor stubs mc_full uses — so
 *   renderToStaticMarkup produces the HTML the browser paints on first render. Effects do not
 *   run under renderToStaticMarkup, which is exactly what is wanted: first paint from props.
 *
 * Four passes
 *   A · valid props from the shipped snapshot (data/live.json + state/kwezi.json + buildCtx):
 *       a non-empty string, no `undefined` / `NaN` / `[object Object]` in the markup, no hex
 *       colour literal outside the one <style> block (CONTRACT §7), no empty class attribute,
 *       and every data-testid the component OWNS present in the union of its variants.
 *   B · degraded but legal ctx — no fixtures, no rivals, an empty squad, a blocked D3 state:
 *       still renders, and says something honest rather than going blank.
 *   C · junk props, the same 20 kinds mc_full uses, one prop slot at a time and then the whole
 *       props object: the render either returns markup or throws, and never leaks the junk.
 *   D · the ownership scan is proven non-vacuous: every literal data-testid in the shipped file
 *       is claimed by exactly one component and nothing is left unclaimed.
 *
 * Two definitions, written down so neither can be read as loose
 *
 *   1. "never leaks the junk". A component has two kinds of prop. A TEXT slot (`title`,
 *      `label`, `k`, `v`, `children`, `cols`, `tone`, `where`, `id`, `importErr`) exists to be
 *      printed; demanding that its value not appear in the markup would assert the opposite of
 *      its contract, so the leak rule does not apply to the slot it was placed in — and the
 *      TEXT list is declared per component below, in the open. Every other slot is a DATA slot:
 *      it is read, never printed, and the residues that prove it reached the screen are
 *      `undefined`, `NaN`, `[object Object]`, `Infinity`, a function source, and an echo of the
 *      100k-character string. Those fail, in any slot including a TEXT one when the junk went
 *      somewhere else.
 *
 *   2. "or throws". React itself refuses an object or a function where a child belongs, and it
 *      throws a plain Error for it, not a TypeError. That is React's guard, not the app's, so
 *      the assertion is: every throw is a TypeError, OR its message is React's own child/element
 *      type guard, quoted below. Any other error class or message still fails, and the counts of
 *      each are printed.
 *
 * Known open defect carried here, not hidden: MoveList renders `<span class="">` for the
 * captain and vice rows (`tone` is "" for those two actions). See ERRORS.md E-070. src/ui.jsx
 * is owned by another agent, so this suite pins the defect to exactly those two spans: any
 * other empty class attribute, anywhere, is a FAIL.
 *
 * Run: node qa/components.cjs [--verbose]
 */

"use strict";

const fs = require("fs");
const path = require("path");
const Module = require("module");

const ROOT = path.resolve(__dirname, "..");
const APP = path.join(ROOT, "app", "FPL_Mission_Control.jsx");
const VERBOSE = process.argv.indexOf("--verbose") >= 0;
const NOW = "2026-09-12T06:00:00Z";

let pass = 0, total = 0;
const fails = [];
function assert(name, cond, detail) {
  total++;
  if (cond) { pass++; console.log("PASS " + name); return true; }
  fails.push(name + " — " + String(detail === undefined ? "" : detail).slice(0, 240));
  console.log("FAIL " + name + " — " + String(detail === undefined ? "" : detail).slice(0, 240));
  return false;
}
function bail(msg) {
  console.log("FAIL components — " + msg);
  console.log("SUITE components 0/1");
  process.exit(1);
}
function done() {
  console.log("");
  if (fails.length) { console.log("--- failures ---"); fails.forEach(function (f) { console.log("  " + f); }); }
  console.log("SUITE components " + pass + "/" + total);
  process.exit(fails.length ? 1 : 0);
}

// ---------------------------------------------------------------- 1. transpile + evaluate

if (!fs.existsSync(APP)) bail("app/FPL_Mission_Control.jsx does not exist (run `node build.cjs`)");

let esbuild;
try { esbuild = require(path.join(ROOT, "node_modules", "esbuild")); }
catch (e) { bail("esbuild is not installed in fpl/node_modules"); }

const SRC = fs.readFileSync(APP, "utf8");
const FN_NAMES = [];
const DECL = /^(?:export\s+default\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm;
// E-123: the MC ENGINE block's column-0 functions live inside the UMD wrapper, not at module scope; not scanned.
const SCAN_SRC = SRC.replace(/\/\/ MC ENGINE — START[\s\S]*?\/\/ MC ENGINE — END/, "");
let mm;
while ((mm = DECL.exec(SCAN_SRC))) FN_NAMES.push(mm[1]);

const EPILOGUE = "\nmodule.exports.__FNS__ = {" +
  FN_NAMES.map(function (n) { return JSON.stringify(n) + ": (typeof " + n + " === \"function\" ? " + n + " : null)"; }).join(",") +
  "};\nmodule.exports.__LIVE__ = (typeof LIVE !== \"undefined\" ? LIVE : null);\n" +
  /* v110 D0: the four blocks the ported engine reads (CONTRACT §2) and the app's own tab table, taken out of
     the assembled file rather than retyped here, so a tab or a block added to the app is seen by this suite. */
  "module.exports.__MC__ = { MC: (typeof MC !== \"undefined\" ? MC : null), PLAN: (typeof PLAN !== \"undefined\" ? PLAN : null)," +
  " PRE: (typeof PRE !== \"undefined\" ? PRE : null), MCEngine: (typeof MCEngine !== \"undefined\" ? MCEngine : null) };\n" +
  "module.exports.__TABS__ = (typeof TABS !== \"undefined\" ? TABS : null);\n" +
  "module.exports.__PRIMARY__ = (typeof PRIMARY !== \"undefined\" ? PRIMARY : null);\n";

/* The browser globals the components legitimately read at render time: a mocked clock (the
   browser suites set window.__NOW__ the same way) and a clipboard, without which the Export
   panel's Copy button is correctly not drawn. Nothing else is provided — a component that
   needs more than this on first paint would fail here, which is the point. */
global.window = global.window || { __NOW__: NOW };
// node 22 exposes `navigator` as a getter-only global, so the clipboard is defined over it.
try {
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { writeText: function () { return Promise.resolve(); } } },
    configurable: true, writable: true, enumerable: true
  });
} catch (e) { /* Copy simply will not be drawn, and the testid check will say so */ }

let CODE;
try {
  CODE = esbuild.transformSync(SRC + EPILOGUE, { loader: "jsx", jsx: "transform", format: "cjs", target: "node22" }).code;
} catch (e) { bail("esbuild could not transpile the app: " + (e && e.message ? String(e.message).split("\n")[0] : String(e))); }

const appRequire = Module.createRequire(path.join(ROOT, "package.json"));
const MODULE = { exports: {} };
let FNS = null;
try {
  new Function("require", "module", "exports", CODE)(appRequire, MODULE, MODULE.exports);
  FNS = MODULE.exports.__FNS__;
} catch (e) { bail("evaluating the transpiled app under the real React threw: " + (e && e.message ? e.message : String(e))); }

const React = appRequire("react");
const RDS = appRequire("react-dom/server");
const LIVE = MODULE.exports.__LIVE__;
const F = function (n) { return FNS[n]; };
const COMPONENTS = FN_NAMES.filter(function (n) { return /^[A-Z]/.test(n); });

assert("components-the-assembled-app-evaluates-under-the-real-react",
  !!FNS && !!(React && React.version) && typeof RDS.renderToStaticMarkup === "function",
  "react " + (React && React.version));
assert("components-every-capitalised-top-level-function-is-in-scope",
  COMPONENTS.length >= 21 && COMPONENTS.every(function (n) { return typeof FNS[n] === "function"; }),
  COMPONENTS.length + " components: " + COMPONENTS.join(","));
assert("components-the-live-block-is-in-scope",
  !!(LIVE && Array.isArray(LIVE.elements) && LIVE.elements.length > 100),
  LIVE ? LIVE.elements.length + " elements" : "no LIVE block");

/* v110 D0 · the integration. App builds the ported engine once, MCEngine.create(MC), and hands every tab and the
   landing card props.mc = { MC, PLAN, PRE, E }. The suite builds the same object from the same blocks. */
const MCB = MODULE.exports.__MC__ || {};
const APP_TABS = Array.isArray(MODULE.exports.__TABS__) ? MODULE.exports.__TABS__ : [];
const APP_PRIMARY = MODULE.exports.__PRIMARY__ || {};
let MCP = null;
/* The pre-settle Draft panels (the claims sheet, its strip and stress note, the landing's settle time, the checklist's
   claims step) are the ones most of this suite photographs. A build baked after the week's waivers have run (9 Oct 2026,
   E-156) would leave them unreached, so the suite renders the pre-settle phase from the same block, and the settled phase
   is reached by moving the data (D3-moved-once-waivers-settle-…), whichever phase the shipped build is in. */
let BUILT_SETTLED = false;
try { if (MCB.MC && MCB.MC.draft && MCB.MC.draft.waiversProcessed) { BUILT_SETTLED = true; MCB.MC.draft.waiversProcessed = false; } } catch (e) { /* the block check below reports it */ }
if (BUILT_SETTLED) console.log("# the shipped block is baked after this week's waivers; rendering the pre-settle phase from it, the settled phase by moving the data");
/* The fix of 30 Nov 2026 (CI red on a1c9545, the first settled block since E-219 and E-225): flipping the flag alone left the
   pre-settle panels reading the settled two-part sheet (no weekNow, no GW figure on a line), so they printed honest dashes and the
   rules computed NaN. And the flipped copy is not a pre-run block: its rosters already hold the run's claims, so the week-first
   builder finds nothing to claim on it (364 fit agents, every swap checked, none raises the week). The pre-settle phase is now the
   block as it stood before the run: this gameweek's processed waiver claims are taken back out of the league's own log
   (MC.draft.tx), with the run's activity, the run in waiverRuns and the league's mode, and every Draft block the pipeline derives
   from the rosters is rebuilt on it by the pipeline's own calls (precompute.cjs: buildDraftSheet with { mc, fitOnly }, tradeGroups
   of findTrades, headToHead, draftAssault). On the 30 Nov 19:17Z block this gives back the 17:28 SAST pre-run block's rosters and
   ownership exactly. A block with no processed claim and no free-agent move of the gameweek in its log is the flipped copy
   itself. E-257 (19 Dec 2026): this gameweek's accepted free-agent moves come after the run and are taken back out first,
   newest first (qa/lib_prerun.cjs). */
/* E-257, the read of the fix: one rewind, qa/lib_prerun.cjs's. This file kept its own copy of the same steps until then, and
   both broke together on 19 Dec; a fix to the rewind is now made once. */
const LPC = require(path.join(__dirname, "lib_prerun.cjs"));
const rewindRun = LPC.rewindRun;
const draftBlocks = function (MCr, PRE0, PLAN0) {
  const ANr = require(path.join(ROOT, "src", "mc_analysis.js")), Er = MCB.MCEngine.create(MCr);
  const claims = ANr.buildDraftSheet(Er, MCr, PLAN0.draft.pairs, { mc: true, fitOnly: true }), trades = ANr.tradeGroups(ANr.findTrades(Er, MCr));
  let draftAssault = null;
  try { draftAssault = require(path.join(ROOT, "pipeline", "draft_assault.cjs")).draftAssault(Er, MCr, PLAN0, { claims: claims, trades: trades }, ANr); }
  catch (e) { draftAssault = { ok: false, why: String(e && e.message || e) }; }
  return { E: Er, PRE: Object.assign({}, PRE0, { claims: claims, trades: trades, h2h: ANr.headToHead(Er, MCr), draftAssault: draftAssault }) };
};
let MC_PRERUN_NOTE = "", MC_REWIND_THREW = "";
/* E-222: the app's plan passes C1 rule 2's armband gate once as it loads (c1PlanArmbands); the suite reads the same plan. */
try {
  if (BUILT_SETTLED) {
    let MCr;
    try { MCr = rewindRun(MCB.MC); } catch (e) { MC_REWIND_THREW = String((e && e.message) || e); throw e; }
    const B = draftBlocks(MCr, MCB.PRE, MCB.PLAN);
    MC_PRERUN_NOTE = LPC.takenText({ taken: LPC.processedClaims(MCB.MC).length, free: LPC.freeMoves(MCB.MC).length }) + "; pre-run sheet " + B.PRE.claims.sheet.length + " lines";
    MCP = { MC: MCr, PLAN: F("solioPlanArmbands")(F("c1PlanArmbands")(MCB.PLAN, B.E), B.PRE), PRE: B.PRE, E: B.E };
  } else { const E0 = MCB.MCEngine.create(MCB.MC); MCP = { MC: MCB.MC, PLAN: F("solioPlanArmbands")(F("c1PlanArmbands")(MCB.PLAN, E0), MCB.PRE), PRE: MCB.PRE, E: E0 }; }
} catch (e) { MCP = null; MC_PRERUN_NOTE = "threw " + (e && e.message); }
if (BUILT_SETTLED) console.log("# pre-settle phase: " + MC_PRERUN_NOTE);
/* E-203 (21 Nov 2026): after the week's waiver run the build writes a two-part Draft sheet (PRE.claims.phase "free": now
   and next). MCP_SETTLED is the same block with waivers processed and that sheet: the shipped PRE when it is already
   two-part, else one built here with the same builder on the flipped copy, so the settled panels are reached whichever
   phase the shipped build is in. */
let MCP_SETTLED = null;
try {
  const MCs = JSON.parse(JSON.stringify(MCB.MC)); MCs.draft.waiversProcessed = true;
  // E-219: always rebuilt here with this code's buildDraftSheet (the week-first sheet), never the shipped PRE's, so a block baked
  // by an older builder cannot stand in for the rule under test
  const ANs = require(path.join(ROOT, "src", "mc_analysis.js")), Ms = MCB.MCEngine.create(MCs);
  const PREs = Object.assign({}, MCB.PRE, { claims: ANs.buildDraftSheet(Ms, MCs, MCB.PLAN.draft.pairs, { fitOnly: true }) });
  // and the assault rebuilt on the same settled copy and sheet, so a pre-run build still reaches the settled assault panels
  // (step 1's GW line, df-assault-week; the 30 Nov pre-run block left it unrendered)
  try { PREs.draftAssault = require(path.join(ROOT, "pipeline", "draft_assault.cjs")).draftAssault(Ms, MCs, MCB.PLAN, { claims: PREs.claims, trades: MCB.PRE.trades }, ANs); } catch (e) { /* the E-219 rules report a missing assault */ }
  MCP_SETTLED = { MC: MCs, PLAN: MCB.PLAN, PRE: PREs, E: MCB.MCEngine.create(MCs) };
} catch (e) { MCP_SETTLED = null; }
/* E-207 (26 Nov 2026): the settled panels that only some weeks reach (a held-back player, df-held; a next-run claim, and so
   the after-deadline state with df-signnow-closed) are reached every week through a constructed copy: one fit free agent the
   signings do not take is turned locked and claimed for a roster player of his position the signings leave, and one flagged
   unowned player is held back against another. Built from the block, nothing typed; the real-data variants stay as they are.
   On 26 Nov the week had neither, and the testid coverage check went red on data, not on the app. */
/* 27 Nov 2026 (the pre-ship review): a week whose next waiver run falls after the re-draft has no claims.next at all (the GW20
   build), and the copy was then skipped. It now stands in a next run three days after the deadline with an empty claim list,
   and a second copy built from a sheet with next set to null proves the stand-in renders. */
const richFrom = function (claimsIn) {
  try {
    if (!(MCP_SETTLED && claimsIn)) return null;
    const MCr = JSON.parse(JSON.stringify(MCP_SETTLED.MC)), Er0 = MCB.MCEngine.create(MCr), C0 = JSON.parse(JSON.stringify(claimsIn));
    if (!C0.next) {
      // the stand-in must pass the view's own checks: its waiver time is the league's for that gameweek (written into the
      // copy's events when the block has none), and "of" is the length of the waiver order
      const evs = (MCr.draft.events = MCr.draft.events || {}), nx = Number(MCr.gw.next), ev = evs[String(nx)] || {}, dlMs = Date.parse(ev.dl);
      if (!isFinite(dlMs)) return null;
      const ev2 = evs[String(nx + 1)] || {}, wv = typeof ev2.wv === "string" ? ev2.wv : new Date(dlMs + 3 * 864e5).toISOString();
      evs[String(nx + 1)] = Object.assign({}, ev2, { wv: wv });
      const ord = typeof Er0.waiverOrder === "function" ? Er0.waiverOrder() : [];
      C0.next = { gw: nx + 1, wv: wv, placeMin: 1, placeMax: 2, orderAfter: nx, of: ord.length || (MCr.draft.entries || []).length, placeKnown: true, claims: [] };
    }
    const nowAdds = C0.now.map(function (q) { return q.add; }), nowDrops = C0.now.map(function (q) { return q.drop; });
    const after = Er0.draftRoster().map(function (p) { return p.id; }).filter(function (id) { return nowDrops.indexOf(id) < 0; }).concat(nowAdds);
    const usedDrops = C0.next.claims.map(function (q) { return q.drop; });
    const posOf = function (id) { const q = MCr.players.filter(function (x) { return x.id === id; })[0]; return q ? q.p : null; };
    const dropFor = function (pos, not) { return after.filter(function (id) { return posOf(id) === pos && not.indexOf(id) < 0; })[0]; };
    const fa = MCr.players.filter(function (x) { return x.ds === "a" && x.st === "a" && x.did && !x.do && nowAdds.indexOf(x.id) < 0 && dropFor(x.p, usedDrops) !== undefined; })[0];
    const fl = MCr.players.filter(function (x) { return x.st !== "a" && x.did && !x.do && x.ds !== "o" && (!fa || x.id !== fa.id); })[0];
    if (fa && fl) {
      fa.ds = "l";
      const d1 = dropFor(fa.p, usedDrops), d2 = dropFor(fl.p, usedDrops.concat([d1]));
      C0.next.claims = C0.next.claims.concat([{ add: fa.id, drop: d1, gain: 1 }]);
      C0.heldBack = [{ add: fl.id, drop: d2 === undefined ? d1 : d2, status: fl.st, chance: fl.cop, gain: 1, from: C0.next.gw, how: fl.ds === "l" ? "waiver" : "free" }];
      return { MC: MCr, PLAN: MCP_SETTLED.PLAN, PRE: Object.assign({}, MCP_SETTLED.PRE, { claims: C0 }), E: MCB.MCEngine.create(MCr) };
    }
    return null;
  } catch (e) { return null; }
};
const MCP_SETTLED_RICH = MCP_SETTLED ? richFrom(MCP_SETTLED.PRE.claims) : null;
const MCP_SETTLED_RICH_NONEXT = MCP_SETTLED ? richFrom(Object.assign({}, MCP_SETTLED.PRE.claims || {}, { next: null })) : null;
/* 16 Dec 2026 (E-250, E-242's rule): two settled panels were reached only when the day's assault happened to carry them: the
   "Nothing to sign for GW…" line (df-assault-nosign: after the run, with no signing left) and a next-run claim the weekly plan
   drops on arrival (df-nextrun-collapsed). Before a waiver run the block has neither, and the testid coverage check went red on
   the 16 Dec block on data, not on the app. MCP_SETTLED_NOSIGN is the constructed settled copy with nothing to sign now, the
   assault marked as run, and its last next-run claim collapsed for another fit free agent of the same position. Built from
   the block, nothing typed. */
const MCP_SETTLED_NOSIGN = (function () {
  try {
    if (!MCP_SETTLED_RICH) return null;
    const PRE = JSON.parse(JSON.stringify(MCP_SETTLED_RICH.PRE)), C = PRE.claims, MCr = MCP_SETTLED_RICH.MC, A = PRE.draftAssault;
    if (!C || !C.next || !Array.isArray(C.next.claims) || !C.next.claims.length || !A || A.ok !== true || !A.best) return null;
    const q = C.next.claims[C.next.claims.length - 1], posOf = function (id) { const x = MCr.players.filter(function (y) { return y.id === id; })[0]; return x ? x.p : null; };
    const by = MCr.players.filter(function (x) { return x.ds === "a" && x.st === "a" && x.did && !x.do && x.id !== q.add && x.p === posOf(q.add); })[0];
    if (!by) return null;
    C.now = [];
    A.waiversProcessed = true; A.gw = Number(MCr.gw.next);
    A.best.collapsed = [{ add: q.add, drop: q.drop, gw: C.next.gw, by: by.id, byHow: "free", instead: null }];
    return { MC: MCr, PLAN: MCP_SETTLED_RICH.PLAN, PRE: PRE, E: MCP_SETTLED_RICH.E, planted: { add: q.add, drop: q.drop, by: by.id, gw: C.next.gw } };
  } catch (e) { return null; }
})();
/* The fix of 30 Nov 2026: the sign-now rules (E-219) need a settled sheet with lines, and the 30 Nov 19:17Z week has none (364 fit
   free agents, every like-for-like swap checked, none raises GW13). MCP_SETTLED_LINES is the shipped settled block when its sheet
   has lines; otherwise the pre-run block above (the run taken back out of the league's log) marked processed, as if the run had
   passed with no claim landing, so the players the run took are free agents, and its two-part sheet and the blocks built on it come
   from the pipeline's own calls. Built from the block, nothing typed. Null (and a red rule below) when even that has no line. */
const MCP_SETTLED_LINES = (function () {
  try {
    if (MCP_SETTLED && MCP_SETTLED.PRE && MCP_SETTLED.PRE.claims && Array.isArray(MCP_SETTLED.PRE.claims.now) && MCP_SETTLED.PRE.claims.now.length) return MCP_SETTLED;
    if (!(MCP && MCP.MC.draft.waiversProcessed !== true)) return null;
    const MCl = JSON.parse(JSON.stringify(MCP.MC)); MCl.draft.waiversProcessed = true;
    if (MCl.draft.league && MCl.draft.league.mode === "waivers") MCl.draft.league.mode = "free-agency";
    const B = draftBlocks(MCl, MCB.PRE, MCB.PLAN);
    return B.PRE.claims && B.PRE.claims.phase === "free" && B.PRE.claims.now.length ? { MC: MCl, PLAN: MCB.PLAN, PRE: B.PRE, E: B.E } : null;
  } catch (e) { return null; }
})();
/* E-219 (30 Nov 2026): the "costs later" mark (df-costs-later) shows only in a week whose sign-now part has a line that raises
   this gameweek but loses points to the re-draft. A week without one (the 30 Nov 17:28 SAST block) is reached through a copy
   of the settled sheet whose first line is moved to such a line, so the testid coverage check reads the app, not the week. */
const MCP_SETTLED_COSTS = (function () {
  try {
    const C = MCP_SETTLED_LINES && MCP_SETTLED_LINES.PRE && MCP_SETTLED_LINES.PRE.claims;
    if (!C || !Array.isArray(C.now) || !C.now.length || C.now.some(function (l) { return l.gain < 0; })) return null;
    const C2 = JSON.parse(JSON.stringify(C)); C2.now[0].gain = -Math.abs(C2.now[0].gain) - 1; C2.weekOnly = [C2.now[0]];
    return Object.assign({}, MCP_SETTLED_LINES, { PRE: Object.assign({}, MCP_SETTLED_LINES.PRE, { claims: C2 }) });
  } catch (e) { return null; }
})();
assert("components-the-mc-engine-data-plan-and-precomputed-blocks-are-in-scope",
  !!(MCP && MCP.MC && Array.isArray(MCP.MC.players) && MCP.PLAN && MCP.PRE && MCP.E && typeof MCP.E.ep === "function" &&
    typeof MCP.PLAN.hash === "string" && MCP.PLAN.hash === MCP.PRE.hash),
  MCP ? "MC " + (MCP.MC && MCP.MC.players ? MCP.MC.players.length + " players" : "missing") + ", PLAN " + (MCP.PLAN && MCP.PLAN.hash) +
    ", PRE " + (MCP.PRE && MCP.PRE.hash) + ", E.ep " + typeof (MCP.E && MCP.E.ep) : (MC_REWIND_THREW ? "the pre-settle rewind threw " + MC_REWIND_THREW + " (E-258)" : BUILT_SETTLED ? "the pre-settle build " + MC_PRERUN_NOTE : "MCEngine.create(MC) could not run" + (MC_PRERUN_NOTE ? ": " + MC_PRERUN_NOTE : "")));
assert("components-the-app-tab-table-and-its-primary-sections-are-in-scope",
  APP_TABS.length > 0 && APP_TABS.every(function (t) { return t && typeof t.id === "string" && typeof APP_PRIMARY[t.id] === "string"; }),
  APP_TABS.map(function (t) { return (t && t.id) + "→" + (t && APP_PRIMARY[t.id]); }).join(", ") || "no TABS in the assembled file");

// ---------------------------------------------------------------- 2. pass D — the ownership scan

/* Which component owns which data-testid, read out of the shipped file rather than typed here,
   so a testid added to the app cannot drift away from this suite. A component's boundary is a
   top-level function declaration; <Section id="x"> renders data-testid="sec-x" and
   <Reveal id="x"> renders "rev-x" (Section and Reveal own the prefix itself). */
function scanOwnership(src) {
  const lines = src.split("\n");
  const owned = {}, claim = {};
  let cur = null;
  const decl = /^(?:export\s+default\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/;
  for (let i = 0; i < lines.length; i++) {
    const d = decl.exec(lines[i]);
    if (d) cur = d[1];
    if (!cur || !/^[A-Z]/.test(cur)) continue;
    const L = lines[i];
    const push = function (id) {
      (owned[cur] || (owned[cur] = [])).push(id);
      (claim[id] || (claim[id] = [])).push(cur);
    };
    let m2;
    const TID = /data-testid="([^"]+)"/g; while ((m2 = TID.exec(L))) push(m2[1]);
    const SEC = /<Section\s+id="([^"]+)"/g; while ((m2 = SEC.exec(L))) push("sec-" + m2[1]);
    const REV = /<Reveal\s+id="([^"]+)"/g; while ((m2 = REV.exec(L))) push("rev-" + m2[1]);
  }
  Object.keys(owned).forEach(function (k) { owned[k] = owned[k].filter(function (v, i) { return owned[k].indexOf(v) === i; }); });
  return { owned: owned, claim: claim };
}
const OWN = scanOwnership(SRC);
const OWNED = OWN.owned;
const multi = Object.keys(OWN.claim).filter(function (id) {
  const c = OWN.claim[id].filter(function (v, i) { return OWN.claim[id].indexOf(v) === i; });
  return c.length > 1;
});
assert("D-every-testid-in-the-shipped-file-is-owned-by-exactly-one-component",
  multi.length === 0, multi.map(function (id) { return id + " → " + OWN.claim[id].join("/"); }).join("; "));

const literalIds = (function () {
  const out = []; let m3; const RE = /data-testid="([^"]+)"/g;
  while ((m3 = RE.exec(SRC))) if (out.indexOf(m3[1]) < 0) out.push(m3[1]);
  return out.sort();
})();
const ownedUnion = (function () {
  const out = [];
  Object.keys(OWNED).forEach(function (k) { OWNED[k].forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); }); });
  return out;
})();
assert("D-the-ownership-map-covers-every-literal-testid-in-the-source",
  literalIds.every(function (id) { return ownedUnion.indexOf(id) >= 0; }),
  literalIds.filter(function (id) { return ownedUnion.indexOf(id) < 0; }).join(","));

/* Four testids cannot exist in a static first render: each is gated by a component's OWN
   useState, which only a user event sets. They are not skipped — each one is asserted to be
   exercised by a browser suite that clicks it, so nothing falls between the two. */
const SSR_UNREACHABLE = {
  "check-differences": "GwActionCard requires browser-only checked picks metadata. The private preview in rollover.cjs checks the rendered differences and rejects stale and invalid notes.",
  "routine-note": "App's routine note renders only after its own effect has reached the viewer's connector and started a refresh (E-171)",
  "draft-league-save": "TabDraft's Save button appears only once the league input differs from the saved value (local useState `txt`)",
  "import-apply": "TabLab's Apply button appears only once the paste box holds text (local useState `imp`)",
  "refbar": "App's refresh bar renders only while its own `busy` state is true",
  "err": "App's error line renders only once its own `refErr` state is set",
  "cup-result": "GwActionCard's Overall Cup note renders only in the private preview (matchPreview() requires browser window.location.protocol and <meta name=\"fpl-match-status\"> + <meta name=\"fpl-cup-result\">)"
};
const BROWSER_SUITES = ["smoke.cjs", "buttons.cjs", "webkit.js", "rollover.cjs"].map(function (f) {
  try { return fs.readFileSync(path.join(ROOT, "qa", f), "utf8"); } catch (e) { return ""; }
}).join("\n");
Object.keys(SSR_UNREACHABLE).forEach(function (id) {
  const seen = BROWSER_SUITES.indexOf('data-testid="' + id + '"') >= 0 || BROWSER_SUITES.indexOf("." + id) >= 0;
  assert("D-" + id + "-is-unreachable-in-a-static-render-and-is-covered-by-a-browser-suite", seen,
    "no browser suite mentions it — " + SSR_UNREACHABLE[id]);
});
console.log("       " + Object.keys(OWNED).length + " components own " + ownedUnion.length + " testids (" +
  literalIds.length + " literal, the rest from Section/Reveal ids); " + Object.keys(SSR_UNREACHABLE).length + " are state-gated");

// ---------------------------------------------------------------- 3. contexts from the real snapshot

const KWEZI = JSON.parse(fs.readFileSync(path.join(ROOT, "state", "kwezi.json"), "utf8"));
const baseState = F("sanitiseState")(JSON.parse(JSON.stringify(KWEZI)));
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function ctxOf(live, state) { return F("buildCtx")(live, state, NOW); }

const CTX = ctxOf(LIVE, baseState);
// E-210 (30 Nov 2026): df-h2h-pre draws only when the build's head-to-head is for the app's next deadline. While a gameweek is
// still in play (all its matches kicked off, FPL not yet marking it finished) the build's focus is that week and the panel
// rightly stays away, so the ownership check failed on the day's data. This copy states the rule instead: the same block
// with its head-to-head moved to the next deadline, so df-h2h-pre renders whatever day the suite runs.
const MCP_H2H_NEXT = MCP && MCP.PRE && MCP.PRE.h2h && CTX ? Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { h2h: Object.assign({}, MCP.PRE.h2h, { gw: CTX.nextEvent }) }) }) : null;
assert("components-the-shipped-snapshot-builds-a-usable-context",
  !!(CTX && CTX.ok === true && CTX.squadIds.length === 15), CTX ? String(CTX.error) : "no ctx");

// A league-loaded snapshot from the recorded public responses, so the draft paths that exist
// only with a real free-agent pool are rendered too (the same shaping the fetcher runs).
let CTX_LEAGUE = null, STATE_LEAGUE = null;
try {
  const DF = require(path.join(ROOT, "qa", "fixtures", "draft_fixture.cjs"));
  const block = DF.leagueBlock(LIVE, 1, {});
  const liveL = DF.asTeam(LIVE, 1, block.entries[0].leagueEntryId);
  STATE_LEAGUE = clone(baseState);
  STATE_LEAGUE.draft.league_id = 1;
  STATE_LEAGUE.draft.league_input = "1";
  CTX_LEAGUE = ctxOf(liveL, STATE_LEAGUE);
} catch (e) { CTX_LEAGUE = null; }
// E-125: the shipped snapshot carries the manager's own league once he supplies it in state/kwezi.json, so the
// no-league Draft path is built explicitly — the fetcher's own emptyDraftLeague() shape, the state's league and entry
// ids cleared — and rendered as a TabDraft variant, instead of being assumed of the snapshot.
let CTX_NO_LEAGUE = null, STATE_NO_LEAGUE = null;
try {
  const liveN = clone(LIVE);
  liveN.draft = Object.assign({}, liveN.draft, require(path.join(ROOT, "data", "draft_league.cjs")).emptyDraftLeague(), { league_id: null });
  STATE_NO_LEAGUE = clone(baseState);
  STATE_NO_LEAGUE.draft.league_id = null; STATE_NO_LEAGUE.draft.entry_id = null; STATE_NO_LEAGUE.draft.league_input = null;
  CTX_NO_LEAGUE = ctxOf(liveN, STATE_NO_LEAGUE);
} catch (e) { CTX_NO_LEAGUE = null; }
assert("components-a-no-league-context-builds-from-the-shipped-snapshot",
  !!(CTX_NO_LEAGUE && CTX_NO_LEAGUE.ok && CTX_NO_LEAGUE.draft && !CTX_NO_LEAGUE.draft.hasPool),
  CTX_NO_LEAGUE ? "hasPool " + (CTX_NO_LEAGUE.draft && CTX_NO_LEAGUE.draft.hasPool) : "could not build");
assert("components-a-league-loaded-context-builds-from-the-recorded-fixtures",
  !!(CTX_LEAGUE && CTX_LEAGUE.ok && CTX_LEAGUE.draft && CTX_LEAGUE.draft.hasPool),
  CTX_LEAGUE ? "hasPool " + (CTX_LEAGUE.draft && CTX_LEAGUE.draft.hasPool) : "fixtures unavailable");

// The wildcard already played: the landing drops to the transfer plan and the saved fifteen's
// own flags (Shaw, status d) become the thing the manager has to be told about.
/* (4 Dec 2026, ERRORS.md E-231) The flag this world needs was the saved fifteen's own, so the fixture, and every check
   built on it, went red the first week the fifteen was fully fit (GW14, after five transfers took the three flagged
   players out). A fit fifteen is not a defect. Where the snapshot's fifteen carries no flag, one is planted the way the
   smoke suite plants its own (status d, 75%, on the cheapest of the fifteen), and the check below says which it used. */
let CHIPUSED_FLAG = "";
const chipUsedLive = (function () {
  const l = clone(LIVE); l.history.chips = [{ name: "wildcard", event: 3 }];
  const own = {}; ((baseState && baseState.squad) || []).forEach(function (q) { own[Number(q.id)] = true; });
  const mine = l.elements.filter(function (e) { return own[Number(e.id)]; });
  const flagged = mine.filter(function (e) { return e.status !== "a" || (e.chance !== null && e.chance !== undefined && Number(e.chance) < 100); });
  if (flagged.length) CHIPUSED_FLAG = "the snapshot's own (" + flagged.map(function (e) { return e.web_name; }).join(", ") + ")";
  else if (mine.length) {
    const el = mine.slice().sort(function (a, b) { return Number(a.now_cost) - Number(b.now_cost) || Number(a.id) - Number(b.id); })[0];
    el.status = "d"; el.chance = 75; el.news = "Knock - 75% chance of playing";
    CHIPUSED_FLAG = "planted on " + el.web_name + " (the fifteen is fully fit in this snapshot)";
  }
  return l;
})();
const CTX_CHIPUSED = ctxOf(chipUsedLive, baseState);
/* (4 Dec 2026, E-231) A league table FPL is recalculating (place 0, every total 0, a place the gameweek before). On 1 Dec three
   of the block's own leagues were in that state and the Rivals tab's note for it (rv-table-recalc) was drawn from the shipped
   data; three days later none was, and the check that every test id the tab owns is rendered went red. The world is built
   here, as the RV-table check builds its own, so the note is rendered whatever the week holds. */
const recalcLive = (function () {
  const l = clone(LIVE), lg = (l.leagues || []).filter(function (x) { return Array.isArray(x.standings) && x.standings.length > 1; })[0];
  if (!lg) return null;
  lg.last_rank = Number(lg.last_rank) > 0 ? lg.last_rank : (Number(lg.rank) > 0 ? lg.rank : 5); lg.rank = 0; lg.standings.forEach(function (r) { r.total = 0; r.rank = 0; });
  return l;
})();
const CTX_RECALC = recalcLive ? ctxOf(recalcLive, baseState) : null;
/* 4 Dec 2026: the survivor league while a gameweek is still being played, so rv-survivor-provisional renders on any day: the
   snapshot moved into the week after its current one (at least GW14, the second elimination week), that week unfinished,
   every member scored in it so far. A render fixture, not a data claim. */
const CTX_SV_LIVE = (function () {
  try {
    if (!LIVE.survivor || !Array.isArray(LIVE.survivor.members) || !LIVE.survivor.members.length) return null;
    const L = clone(LIVE), cur = Math.max(Number(LIVE.current_event) + 1, 14);
    L.current_event = cur; L.next_event = cur + 1;
    L.events.forEach(function (e) { e.finished = e.id < cur; e.is_current = e.id === cur; });
    L.survivor.members.forEach(function (m, i) { const have = {}; m.gws.forEach(function (g) { have[g[0]] = true; }); for (let g = 1; g <= cur; g++) if (!have[g]) m.gws.push([g, 40 + (i * 7) % 31, 0]); });
    return ctxOf(L, baseState);
  } catch (e) { return null; }
})();

/* The four degraded-but-legal worlds: a snapshot pulled before the fixture list published, a
   manager in no mini-league, a fresh install with nothing saved, and the D3 block. */
const noFixLive = (function () { const l = clone(LIVE); l.fixtures = []; return l; })();
const noRivLive = (function () { const l = clone(LIVE); l.rivals = {}; l.leagues = []; return l; })();
const emptyState = (function () { const s = clone(baseState); s.squad = []; return s; })();
const blockState = (function () {
  const s = clone(baseState);
  const owned = s.squad.map(function (q) { return q.id; });
  const alt = LIVE.elements.filter(function (e) { return owned.indexOf(e.id) < 0; })[0];
  s.squad[0] = { id: alt.id, purchase: alt.now_cost };
  s.confirmed_gw = 0;
  return s;
})();

const DEGRADED = [
  { key: "no-fixtures", ctx: ctxOf(noFixLive, baseState), state: baseState },
  { key: "no-rivals", ctx: ctxOf(noRivLive, baseState), state: baseState },
  { key: "empty-squad", ctx: ctxOf(LIVE, emptyState), state: emptyState },
  { key: "blocked-D3", ctx: ctxOf(LIVE, blockState), state: blockState }
];
DEGRADED.forEach(function (d) {
  assert("components-degraded-context-builds-" + d.key, !!(d.ctx && typeof d.ctx === "object"), "buildCtx returned nothing");
});
assert("components-the-blocked-world-really-blocks",
  !!(DEGRADED[3].ctx && DEGRADED[3].ctx.block && DEGRADED[3].ctx.block.block === true),
  "block " + JSON.stringify(DEGRADED[3].ctx && DEGRADED[3].ctx.block));
assert("components-the-no-fixtures-world-really-has-no-fixtures",
  Array.isArray(noFixLive.fixtures) && noFixLive.fixtures.length === 0, "fixtures still present");

// ---------------------------------------------------------------- 4. props fixtures

const noop = function () {};
const ON = { sec: noop, rev: noop };
function allOpen() {
  // openOf reads ui.open[id]; a Proxy answering true opens every Section and Reveal, so a
  // component's whole body is measured rather than only its primary panel.
  return new Proxy({}, { get: function (t, k) { return k === "toJSON" ? undefined : true; }, has: function () { return true; }, ownKeys: function () { return []; } });
}
function uiFor(tab, open) { return { mode: "full", tab: tab, open: open ? allOpen() : {}, reveals: open ? allOpen() : {} }; }

const PLAN = F("buildPlan")(CTX, false);
const PLAN_LOCKED = F("buildPlan")(CTX, true);
const PLAN_CHIPUSED = F("buildPlan")(CTX_CHIPUSED, false);
const PLAN_BLOCKED = F("buildPlan")(DEGRADED[3].ctx, false);
const TP = F("transferProtocol")(null, CTX);
const KID = React.createElement("div", { className: "dim" }, "child content");

assert("components-the-chip-used-world-reaches-the-transfer-landing-with-a-real-flag",
  PLAN_CHIPUSED.kind !== "wildcard" && PLAN_CHIPUSED.flags.length > 0 && CHIPUSED_FLAG !== "",
  "kind " + PLAN_CHIPUSED.kind + ", " + PLAN_CHIPUSED.flags.length + " flags, " + (CHIPUSED_FLAG || "no flag could be found or planted"));
// mutation: the same world with every flag on the fifteen lifted carries none, so the count above is the flag's and not the fixture's
{ const l0 = clone(chipUsedLive), own0 = {}; ((baseState && baseState.squad) || []).forEach(function (q) { own0[Number(q.id)] = true; });
  l0.elements.forEach(function (e) { if (own0[Number(e.id)]) { e.status = "a"; e.chance = null; e.news = ""; } });
  const p0 = F("buildPlan")(ctxOf(l0, baseState), false);
  assert("components-mutation-the-chip-used-world-with-every-flag-on-the-fifteen-lifted-carries-no-flag", Array.isArray(p0.flags) && p0.flags.length === 0, p0.flags ? p0.flags.length + " flags" : "no flags array"); }

/* v110 §5 D2 · the fixtures the Classic plan panel (TabPlan, section plan-solved) is rendered from. allOpen() answers
   true for every reveal, and one of them is "wc-lock" — the planning setting that HIDES the solved plan — so the
   variant that has to show every part of the panel opens every section and every reveal except that one. The two
   other worlds are the ones the panel must refuse to show a plan in: a PLAN block with no solved plan in it, and a
   manager's own match price on the Odds tab (state.market), which the plan was not solved on. The override is a
   synthetic input on a team read from the engine's own list, never a typed team. */
function allOpenExcept(skip) {
  return new Proxy({}, { get: function (t, k) { return k === "toJSON" ? undefined : skip.indexOf(k) < 0; }, has: function () { return true; }, ownKeys: function () { return []; } });
}
const MCP_NOPLAN = MCP ? { MC: MCP.MC, PLAN: { hash: MCP.PLAN.hash }, PRE: MCP.PRE, E: MCP.E } : null;
/* First sight (30 Nov 2026): render fixtures for the panels that exist only when a build carries them. MCP_SEASON gives
   PRE a full-season block built from the plan file's own totals (a render fixture, not a data claim: the rule check below
   tests the real block when one is committed); MCP_NODEC takes the December race away. */
const MCP_SEASON = MCP && MCP.PLAN && MCP.PLAN.plan && MCP.PLAN.timing && MCP.PLAN.timing.now && MCP.PLAN.timing.never ? (function () {
  const T = MCP.PLAN.timing, mk = function (label, w) { return { label: label, window: w, rest: 1000, season: w + 1000, proven: true, chipsPlayed: [], windows: [{ from: 20, to: 27, total: 400, chips: [{ gw: 20, chip: "wildcard" }] }, { from: 28, to: 35, total: 400, chips: [] }, { from: 36, to: 38, total: 200, chips: [] }] }; };
  const sw = ((T.now.weeks || []).filter(function (x) { return x && x.chip === "wildcard"; })[0] || {}).gw || 13;
  const P = { plan: mk("your plan", MCP.PLAN.plan.total), latest: mk("Wildcard 1 GW19, the free hit held", (T.latest && T.latest.total) || MCP.PLAN.plan.total),
    solver: mk("the solver's own best (Wildcard 1 GW" + sw + ")", T.now.total), never: mk("no first wildcard before GW20", T.never.total) };
  // E-220: Wildcard 1 now beside the plan (the plan file's own timing.nowFh when it carries one; else, as a render fixture, the
  // plan's own weeks with the wildcard moved to the first week, so the comparison's testids are reached on any block)
  const PLANx = JSON.parse(JSON.stringify(MCP.PLAN));
  if (!PLANx.timing.nowFh) {
    const ws = PLANx.plan.weeks.map(function (w, i) { return Object.assign({}, w, { chip: i === 0 ? "wildcard" : (w.chip === "wildcard" ? null : w.chip), epNet: w.epNet + (i === 0 ? 3 : 0) }); });
    PLANx.timing.nowFh = { ok: true, constructed: true, weeks: ws, total: Math.round(ws.reduce(function (a, w) { return a + w.epNet; }, 0) * 100) / 100, wcGw: ws[0].gw, fhGw: null, bbGw: null,
      month: { name: "December", start: ws[0].gw, stop: Math.min(ws[0].gw + 5, ws[ws.length - 1].gw) } };
  }
  P.nowfh = mk("Wildcard 1 GW" + PLANx.timing.nowFh.wcGw + " (now)", PLANx.timing.nowFh.total);
  const d = function (a, b) { return { window: P[a].window - P[b].window, rest: P[a].rest - P[b].rest, season: P[a].season - P[b].season }; };
  return Object.assign({}, MCP, { PLAN: PLANx, PRE: Object.assign({}, MCP.PRE, { season: { hash: MCP.PLAN.hash, from: 20, to: 38, proven: true, paths: P,
    delta: { plan_vs_solver: d("plan", "solver"), plan_vs_never: d("plan", "never"), wc_timing: d("latest", "solver"), wc_vs_none: d("latest", "never"), freehit: d("plan", "latest"),
      wc_timing_fh: d("plan", "nowfh"), freehit_now: d("nowfh", "solver") } } }) });
})() : null;
const MCP_NODEC = MCP ? Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE || {}, { december: null }) }) : null;
const MCP_NOASSAULT = MCP ? Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE || {}, { draftAssault: null }) }) : null;
/* The finishing forecast (30 Nov 2026, "Predict the rank in mini leagues and overall … at the end of gw19 and at the end of
   gw38 … Also predict H2H and Cup"): PRE.forecast is a dated, checked snapshot (data/forecast.json). FORECAST_FIX is one built
   here with a marker in every cell, so rv-forecast and df-forecast render whatever the shipped block holds; each game's
   markers are its own (CLX / DRX), so a panel that drew the other game's rows is caught (N3). */
const FORECAST_FIX = { at: "2026-11-30T17:30:00Z", dataAt: "2026-11-30T15:28:00Z", basis: "Basis-ALL.",
  classic: { basis: "Basis-CLX.", cup: "Cup-CLX: not drawn yet.", sections: [
    { title: "Title-CLX-1", cols: ["Col-CLX-a", "Col-CLX-b", "Col-CLX-c"], rows: [{ k: "Key-CLX-1", cells: ["v-CLX-11", "v-CLX-12", "v-CLX-13"], note: "Note-CLX-1" },
      { k: "Key-CLX-2", cells: ["v-CLX-21", "v-CLX-22", "v-CLX-23"] }], notes: ["Foot-CLX-1"] },
    { title: "Title-CLX-2", cols: ["Col-CLX-d", "Col-CLX-e"], rows: [{ k: "Key-CLX-3", cells: ["v-CLX-31", "v-CLX-32"] }] }] },
  draft: { basis: "Basis-DRX.", cup: "Cup-DRX: no cup in this league.", sections: [
    { title: "Title-DRX-1", cols: ["Col-DRX-a", "Col-DRX-b"], rows: [{ k: "Key-DRX-1", cells: ["v-DRX-11", "v-DRX-12"], note: "Note-DRX-1" }], notes: ["Foot-DRX-1"] }] } };
const withForecast = function (f) { return MCP ? Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE || {}, { forecast: f }) }) : null; };
const MCP_FORECAST = withForecast(FORECAST_FIX);
const NEXT_T = MCP.PRE.nextPlan ? Date.parse(MCP.PRE.nextPlan.made) - 3600000 : 0;
const MCP_NOFORECAST = withForecast(null);
/* E-228 (30 Nov 2026, the manager's asks: "include a statistically grounded measure of certainty and state the assumptions or
   limitations behind it", "make sure everything is appropriately calibrated"). The committed block carries no PRE.certainty and
   no PRE.calibration yet, so both are built here from the shared contract (the certainty design's section 8 and the scorecard
   shape) with a distinct marker in every field: each entry's labels and limits carry its own (CWN, CWS, CMV, CAR, DH<gw>, DS<n>,
   DC<n>), and every number is a value no other field holds, so a panel that prints the wrong field, or the other game's entry
   (N3), is caught. The hash is the plan's, as the pipeline writes it. Render fixtures, not data claims. */
/* A settled sheet with a sign-now line, so each sheet line's own entry (df-sign-sure) is reached in a week whose sheet has none
   (the 30 Nov post-run block): one fit free agent nobody owns, signed for a roster player of his position that the next-run
   claims leave alone, built from the block through the engine's own howToGet, nothing typed. */
const MCP_SIGN = (function () {
  try {
    const base = MCP_SETTLED_RICH || MCP_SETTLED;
    if (!base || !base.PRE || !base.PRE.claims || !Array.isArray(base.PRE.claims.now)) return null;
    if (base.PRE.claims.now.length) return base;
    const C = JSON.parse(JSON.stringify(base.PRE.claims)), E2 = base.E, Ps = base.MC.players;
    const owned = E2.draftRoster().map(function (p) { return p.id; });
    const nxt = (C.next && Array.isArray(C.next.claims) ? C.next.claims : []), nDrops = nxt.map(function (q) { return q.drop; }), nAdds = nxt.map(function (q) { return q.add; });
    const posOf = function (id) { const q = Ps.filter(function (x) { return x.id === id; })[0]; return q ? q.p : null; };
    const fa = Ps.filter(function (x) { return x.ds === "a" && x.st === "a" && x.did && !x.do && owned.indexOf(x.id) < 0 && nAdds.indexOf(x.id) < 0 && E2.howToGet(x) === "free" &&
      owned.some(function (o) { return posOf(o) === x.p && nDrops.indexOf(o) < 0; }); })[0];
    if (!fa) return null;
    const drop = owned.filter(function (o) { return posOf(o) === fa.p && nDrops.indexOf(o) < 0; })[0];
    C.now = [{ add: fa.id, drop: drop, gain: 0.8, gainWeek: 0.4 }];
    return Object.assign({}, base, { PRE: Object.assign({}, base.PRE, { claims: C }) });
  } catch (e) { return null; }
})();
/* E-259 (19 Dec 2026) · the cup and head-to-head matches. The Classic half of PRE.matchups is drawn only from a feed a refresh
   reads (LIVE.matchupFeed), so the suite plants one on the committed snapshot (qa/lib_matchups.cjs) and builds the matches by
   the pipeline's own call (pipeline/matchups.cjs), whichever snapshot is committed. MU_IDS lists the chanced matches' entry
   ids, each game apart. CERT_FIX below gains one entry per Classic match, with both sides' expected points (basis.sides) and
   the players the margin turns on (basis.swing, each side's own weight beside the net), and every Draft head-to-head entry
   gains the same two fields.
   The page is held on matches whatever the calendar (19 Dec 2026's review: the planted cases fell past the chip stop one
   refresh on, and the counts here were literals): the engine view the fixture is built with chances every week of the feed's
   window (the chip stop raised to the window's end when it is earlier) and every Draft head-to-head to at least two weeks past
   the next (the re-draft raised likewise). On the committed block (GW16 next, chip stop GW19, re-draft GW20) both are the
   engine's own; the pipeline's own horizons are held by qa/matchups.cjs. Every count below is the one the planted feed implies
   (qa/lib_matchups.cjs expected()), never a literal. */
const MU_PIPE = require(path.join(ROOT, "pipeline", "matchups.cjs"));
const MU_LIB = require(path.join(__dirname, "lib_matchups.cjs"));
let MU_THREW = "", MU_FEED = null, MU_HZ = null, MU_LIVE = null;
const MU_PLANTED = (function () {
  try {
    if (!MCP || !MCP.E || !MCP.E.CFG || !MCP.MC || !MCP.MC.gw) return null;
    const live = MU_LIB.plantLive(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8")));
    MU_FEED = live.matchupFeed; MU_LIVE = live;
    MU_HZ = { classic: Math.max(MCP.E.CFG.classicEnd, MU_FEED.window.to), draft: Math.max(MCP.E.CFG.draftEnd, Math.min(38, MCP.MC.gw.next + 2)) };
    const EV = { CFG: Object.assign({}, MCP.E.CFG, { classicEnd: MU_HZ.classic, draftEnd: MU_HZ.draft }), P: MCP.E.P };
    const M = MU_PIPE.matchups(EV, MCP.MC, live);
    return M && M.classic && M.classic.ok === true && M.draft && M.draft.ok === true ? M : null;
  } catch (e) { MU_THREW = String((e && e.message) || e); return null; }
})();
const MU_IDS = { classic: [], draft: [] };
if (MU_PLANTED) {
  MU_PLANTED.classic.weeks.forEach(function (w) { w.matches.forEach(function (m) { if (typeof m.entry === "string") MU_IDS.classic.push({ id: m.entry, gw: w.gw, kind: m.kind }); }); });
  MU_PLANTED.draft.weeks.forEach(function (w) { if (typeof w.entry === "string") MU_IDS.draft.push({ id: w.entry, gw: w.gw }); });
}
// real players the engine names, for the swing lists (the view prints a swing player only when the engine knows his name)
const MU_SWING_IDS = (function () {
  try { return Object.keys(MCP.E.P).map(Number).filter(function (id) { const p = MCP.E.P[id]; return !!p && typeof p.n === "string" && p.n.trim().length > 0 && p.n.length <= 40; }).slice(0, 12); }
  catch (e) { return []; }
})();
/* What the page must print for each swing player of the fixture below, in order: the labels are read off this list, never off
   the page's own rule (19 Dec 2026's review: a vice-captain of his that the opponent captained was printed as "theirs"). */
const MU_SWING_LABELS = { classic: ["yours, captain", "theirs", "your captain, in their eleven too", "theirs, triple captain", "their captain, in your eleven too"],
  draft: ["yours", "theirs", "yours", "theirs"] };
const CERT_GW = (function () { try { const w = MCP.PLAN.plan.weeks[0]; return typeof w.gw === "number" ? w.gw : null; } catch (e) { return null; } })();
/* The pipeline's word for a chance (src/mc_certainty.js verbal: read on the favoured side, scale 0.60/0.75/0.90/0.97). */
const CERT_VERBAL = function (p) { const q = Math.max(p, 1 - p), S = [0.60, 0.75, 0.90, 0.97]; let i = 0; while (i < S.length && q >= S[i]) i++; return ["coin flip", "leaning", "likely", "very likely", "near certain"][i]; };
/* Seven limits of its own per entry and one its game shares, so a note that drops any (a cap of twelve) or lists another
   entry's is caught. */
const certLims = function (game, mk) { const out = []; for (let i = 1; i <= 7; i++) out.push("Limit-" + mk + "-" + i + ": its own assumption number " + i + "."); out.push("Limit-SH-" + game + ": an assumption every " + game + " call here shares."); return out; };
const certE = function (game, kind, mk, p, favours, p10, p90, extra) {
  return Object.assign({ ok: true, game: game, kind: kind, a: "A-" + mk + " option", b: "B-" + mk + " option", favours: favours, p: p, pRaw: p - 0.0123,
    word: CERT_VERBAL(p), beyondRecord: false, mean: (p10 + p90) / 2 + 0.11, meanSim: (p10 + p90) / 2 + 0.22, meanEp: (p10 + p90) / 2 + 0.33,
    p10: p10, p50: (p10 + p90) / 2, p90: p90, sd: 21.7, sdSim: 19.3, sdModel: 9.1, mcSe: 0.0042,
    basis: { n: 10000, weeks: [13, 14, 15, 16, 17, 18, 19], seed: 20261201, differing: 7, approx: [], limits: certLims(game, mk) } }, extra || {});
};
const CERT_DRAFT_IDS = { h2h: [], sign: [], claim: [], collapsed: [] };
const CERT_FIX = (function () {
  if (!MCP || !MCP.PLAN || typeof MCP.PLAN.hash !== "string" || CERT_GW === null) return null;
  const en = {};
  en["c-wc-nowfh"] = certE("classic", "wc-timing", "CWN", 0.634, "a", -23.4, 40.2);
  en["c-wc-nowfh-season"] = certE("classic", "wc-timing-season", "CWS", 0.212, "b", -61.3, 12.6, { beyondRecord: true,
    basis: { n: 10000, weeks: [13, 14, 15, 16, 17, 18, 19], seed: 20261201, differing: 9, approx: ["normal-rest"], limits: certLims("classic", "CWS") } });
  en["c-moves-" + CERT_GW] = certE("classic", "moves", "CMV", 0.5, "a", -7.6, 8.4);
  en["c-armband-" + CERT_GW] = certE("classic", "armband", "CAR", 0.999, "a", 3.7, 18.2);
  // entries no panel prints (the pipeline writes them; the app has no line for them): their limits must never reach a note
  en["c-wc-never-season"] = certE("classic", "wc-timing-season", "CNV", 0.482, "b", -40.2, 30.1);
  // E-253: the wildcard call once the Free Hit is played. Printed inside pl-horizons where the plan file carries no timing.nowFh
  // (no Wildcard-now panel), and by no panel where it does: there their limits must never reach a note
  en["c-wc-now"] = certE("classic", "wc-timing", "CWP", 0.561, "a", -27.1, 34.9);
  en["c-wc-now-season"] = certE("classic", "wc-timing-season", "CWQ", 0.52, "a", -71.9, 77.5);
  en["d-h2h-99"] = certE("draft", "h2h", "DNP", 0.523, "a", -20.4, 22.9);
  // the Draft entries: one per head-to-head the assault lists, one per sign-now line and one per next-run claim of the settled sheets
  const seen = {};
  [MCP, MCP_SETTLED, MCP_SETTLED_RICH, MCP_SIGN].forEach(function (m) {
    try { (m.PRE.draftAssault.h2h || []).forEach(function (h) { if (h && h.ok && !seen["h" + h.gw]) { seen["h" + h.gw] = 1; CERT_DRAFT_IDS.h2h.push("d-h2h-" + h.gw); } }); } catch (e) { /* none */ }
    try { (m.PRE.claims.now || []).forEach(function (q) { const id = "d-signnow-" + q.add + "-" + q.drop; if (!seen[id]) { seen[id] = 1; CERT_DRAFT_IDS.sign.push(id); } }); } catch (e) { /* none */ }
    // restated 11 Dec 2026 (PRV1): a next-run claim the assault collapsed is not a sheet line, so it has no placement; its entry is
    // kept as one no panel prints (its limits must never reach a note)
    try { const col = m.PRE.draftAssault && m.PRE.draftAssault.best && Array.isArray(m.PRE.draftAssault.best.collapsed) && Number(m.PRE.draftAssault.gw) === Number(m.MC.gw.next) ? m.PRE.draftAssault.best.collapsed : [];
      ((m.PRE.claims.next || {}).claims || []).forEach(function (q) { const id = "d-claim-" + q.add + "-" + q.drop, gone = col.some(function (c) { return c.add === q.add && c.drop === q.drop; });
        if (!seen[id]) { seen[id] = 1; (gone ? CERT_DRAFT_IDS.collapsed : CERT_DRAFT_IDS.claim).push(id); } }); } catch (e) { /* none */ }
  });
  CERT_DRAFT_IDS.collapsed.forEach(function (id, i) { en[id] = certE("draft", "claim", "DX" + i, 0.705, "a", 0.4, 9.9); });
  CERT_DRAFT_IDS.h2h.forEach(function (id, i) { en[id] = certE("draft", "h2h", "DH" + i, 0.712 - 0.01 * i, "a", -9.2 - i, 21.8 + i); });
  CERT_DRAFT_IDS.sign.forEach(function (id, i) { en[id] = certE("draft", "signnow", "DS" + i, 0.381 - 0.01 * i, "b", -14.6 - i, 5.3 + i); });
  CERT_DRAFT_IDS.claim.forEach(function (id, i) { en[id] = certE("draft", "claim", "DC" + i, 0.827 + 0.01 * i, "a", 1.9 + i, 16.4 + i); });
  // E-259: one entry per chanced Classic match of the planted feed (a head-to-head or the cup), of the given class, with both
  // sides' expected points and the players the margin turns on; every Draft head-to-head entry gains the same two fields
  const MU_P = [0.734, 0.521, 0.287, 0.655, 0.412, 0.913, 0.333, 0.566, 0.478, 0.702, 0.391, 0.611];
  const sidesOf = function (p, i) { const a = 52.3 + i * 1.37, d = (p - 0.5) * 18.4; return { a: { ep: Math.round((a + d / 2) * 100) / 100 }, b: { ep: Math.round((a - d / 2) * 100) / 100 } }; };
  /* Each side's own weight (a, b: 0 out of the eleven, 1 in it, 2 captain, 3 triple captain; w = a − b). Classic: his captain, one
     of theirs, a player both field (his captain, in their eleven too), their triple captain, and one both field the other way
     (their captain, in his eleven too). Draft, where a player is on one roster only: one of each side, twice. */
  const swingOf = function (i, draft) { const S = MU_SWING_IDS; if (S.length < 5) return []; const at = function (k) { return S[(i + k) % S.length]; };
    return draft ? [{ id: at(0), w: 1, a: 1, b: 0, ep: 6.41 }, { id: at(1), w: -1, a: 0, b: 1, ep: 5.12 }, { id: at(2), w: 1, a: 1, b: 0, ep: 4.33 }, { id: at(3), w: -1, a: 0, b: 1, ep: 7.04 }]
      : [{ id: at(0), w: 2, a: 2, b: 0, ep: 6.41 }, { id: at(1), w: -1, a: 0, b: 1, ep: 5.12 }, { id: at(2), w: 1, a: 2, b: 1, ep: 6.83 }, { id: at(3), w: -3, a: 0, b: 3, ep: 7.04 }, { id: at(4), w: -1, a: 1, b: 2, ep: 5.77 }]; };
  MU_IDS.classic.forEach(function (x, i) {
    const p = MU_P[i % MU_P.length], e = certE("classic", x.kind, "CM" + i, p, p >= 0.5 ? "a" : "b", Math.round((-30 + p * 40) * 10) / 10, Math.round((-10 + p * 60) * 10) / 10);
    e.basis.shrink = { class: "given" }; e.basis.match = { league: Number(x.id.split("-")[2]), opp: 1000 + i, held: 15, reverted: false };
    e.basis.sides = sidesOf(p, i); e.basis.swing = swingOf(i, false);
    en[x.id] = e;
  });
  MU_IDS.draft.forEach(function (x, i) {
    if (!en[x.id]) en[x.id] = certE("draft", "h2h", "DM" + i, 0.546 + 0.01 * i, "a", -12.1 - i, 19.8 + i);
    en[x.id].basis.sides = sidesOf(en[x.id].p, i + 20); en[x.id].basis.swing = swingOf(i + 5, true);
  });
  return { at: "2026-11-30T19:40:00Z", hash: MCP.PLAN.hash, n: 10000, seed: 20261201, ms: 4321,
    cal: { window: "GW6–12", origins: 7, playerWeeks: 4149, beta0: 0.767, betaSlope: -0.073, betaFloor: 0.33, seBeta0: 0.26, seBetaSlope: 0.022,
      TP: 0.36, TW: 0.53, PP: 1.35, W0: 0.49, W1: 0.76, poolMin: 2.5, k: 1.174, kSe: 0.026, rmse: 3.21, benchRmse: 3.05, calSd: 0.09, maxTested: 0.77,
      reliability: [{ lo: 0.6, hi: 0.65, n: 412, predicted: 0.62, observed: 0.61, horizon: 1 }],
      coverage80: { w1: 0.79, w3: 0.82, raw1: 0.76, raw3: 0.68 }, commits: ["61bc0fd"] },
    scale: [0.60, 0.75, 0.90, 0.97], entries: en };
})();
const CALIB_FIX = MCP && MCP.PLAN ? { at: "2026-11-30T19:45:00Z", hash: MCP.PLAN.hash, window: { from: 6, to: 12, weeks: 7 }, seed: 777, ms: 2345,
  rows: [
    { id: "ep-level", game: "both", what: "What-BTH expected points: level", metric: "Metric-BTH actual / expected", target: 1, raw: { v: 1.094, lo: 1.071, hi: 1.12 },
      cal: { v: 1.013, lo: 0.982, hi: 1.046 }, n: { weeks: 7, obs: 4149 }, method: "linear", verdict: "corrected", note: "Note-BTH: refitted each week." },
    { id: "c-plan-total", game: "classic", what: "What-CLA plan total", metric: "Metric-CLA actual / expected", target: null, raw: { v: 0.873, lo: 0.761, hi: 0.986 },
      cal: null, n: { weeks: 6, obs: 66 }, method: "none", verdict: "off", note: "Note-CLA: the plan total runs high." },
    { id: "d-win", game: "draft", what: "What-DRA win chances", metric: "Metric-DRA Brier score", target: 0.25, raw: { v: 0.247, lo: 0.168, hi: 0.326 },
      cal: { v: 0.239, lo: 0.171, hi: 0.312 }, n: { weeks: 5, obs: 35 }, method: "beta", verdict: "within error", note: "" },
    { id: "d-spread", game: "draft", what: "What-DRS team spread", metric: "Metric-DRS SD of z-scores", target: 1, raw: { v: 14.3, lo: 11.6, hi: 17.2 },
      cal: { v: 12.4, lo: 10.1, hi: 15.8 }, n: { weeks: 4, obs: 96 }, method: "spread", verdict: "cannot be scored yet", note: "Note-DRS: too few weeks." }],
  maps: { "ep-level": { method: "linear", params: { a: 0.1, b: 0.9 }, fittedOn: { weeks: 7, obs: 4149 } } },
  ledger: { rows: 58, resolved: 41, brier: 0.233, coverage80: 0.83, note: "Note-LED: scored as each forecast resolves." },
  limits: ["Limit-CAL-1: one season, seven deadlines.", "Limit-CAL-2: the same players recur across weeks."] } : null;
const withCert = function (base, cert, calib) {
  return base ? Object.assign({}, base, { PRE: Object.assign({}, base.PRE || {}, { certainty: cert, calibration: calib }) }) : null;
};
const MCP_CERT = withCert(MCP_SEASON || MCP, CERT_FIX, CALIB_FIX);
const MCP_CERT_DRAFT = withCert(MCP_SIGN || MCP_SETTLED_RICH || MCP_SETTLED || MCP, CERT_FIX, CALIB_FIX);
const MCP_CERT_LAND = withCert(MCP, CERT_FIX, CALIB_FIX);
/* E-259: the planted matches on the shipped block with the certainty fixtures; both games not drawn (each with a planted reason);
   both drawn with no match; and the views every match panel is drawn from. */
const muWith = function (base, M) { return base ? Object.assign({}, base, { PRE: Object.assign({}, base.PRE || {}, { matchups: M }) }) : null; };
const MCP_MU = MU_PLANTED ? withCert(muWith(MCP, MU_PLANTED), CERT_FIX, CALIB_FIX) : null;
const MU_NOT_OK = { classic: { game: "classic", ok: false, why: "the planted reason, Classic", team: "Planted Classic team" }, draft: { game: "draft", ok: false, why: "the planted reason, Draft", team: "Planted Draft team" } };
const MU_EMPTY = { classic: { game: "classic", ok: true, why: null, team: "Planted Classic team", horizon: 19, weeks: [], later: [], record: [] },
  draft: { game: "draft", ok: true, why: null, team: "Planted Draft team", horizon: 20, weeks: [], later: [], record: [] } };
const MU_VIEW = MCP_MU ? F("matchupsView")(MCP_MU) : null;
const MU_VIEW_NOT = F("matchupsView")(withCert(muWith(MCP, MU_NOT_OK), CERT_FIX, CALIB_FIX));
const MU_VIEW_EMPTY = F("matchupsView")(withCert(muWith(MCP, MU_EMPTY), CERT_FIX, CALIB_FIX));
// and drawn with another plan's certainty block: every match prints its reason (and a dash in the Plan and Draft tables), the only state a Draft head-to-head has one in
const MU_VIEW_STALE = MU_PLANTED && CERT_FIX ? F("matchupsView")(withCert(muWith(MCP, MU_PLANTED), Object.assign({}, CERT_FIX, { hash: "another-plan" }), CALIB_FIX)) : null;
/* and past both horizons, worked out by the pipeline's own call with each game's horizon one week before the next: every planted
   match sits in the fixtures after, as from the week after the chip stop (Classic) and from the last deadline before the re-draft
   until a refresh after it (Draft). The match panels' every-part checks need it whatever the calendar (19 Dec 2026, the sweep after
   the sixth read: from GW35 the planted window reaches GW38 and nothing is after it, and once the 5 Jan re-draft is done the Draft
   horizon is GW38, so only the live feed, or nothing, drew the Plan and Draft tables' fixtures after). */
const MU_PAST = (function () {
  try {
    if (!MU_PLANTED || !MU_LIVE) return null;
    const nx = MCP.MC.gw.next, EV = { CFG: Object.assign({}, MCP.E.CFG, { classicEnd: nx - 1, draftEnd: nx - 1 }), P: MCP.E.P };
    const M = MU_PIPE.matchups(EV, MCP.MC, MU_LIVE);
    return M && M.classic && M.classic.ok === true && M.classic.later.length > 0 && M.draft && M.draft.ok === true && M.draft.later.length > 0 ? M : null;
  } catch (e) { return null; }
})();
const MU_VIEW_PAST = MU_PAST && CERT_FIX ? F("matchupsView")(withCert(muWith(MCP, MU_PAST), CERT_FIX, CALIB_FIX)) : null;
/* E-236 (5 Dec 2026): a block carrying a usable PRE.solio with planted Solio Analytics figures, so every tie-break kind renders whatever
   the day's copy holds. The committed block's next gameweek is before GW15, where the real fold refuses tie-breaks (before-first),
   so the planted tie-breaks are made by the pipeline's own decideLineup on the pipeline's own lineups (pipeline/solio.cjs), with a
   test level (since 11 Dec 2026 read off the lineups' own gaps, see below): the armband (the second attacker over the first), the vice, a starting place and a bench pair
   are taken; the Draft field lineup takes a place and a bench pair. PLAN goes through solioPlanArmbands as App does. */
let MCP_SOLIO = null, SOLIO_FIX = null;
try {
  const SOLm = require(path.join(ROOT, "pipeline", "solio.cjs"));
  /* 29 Dec 2026 (E-286): a week the manager fixed is never tie-broken, so on a block whose first week is fixed (GW18) the fold had no
     lineup to decide and SOL2, SOL3 and SOL11 nothing to read. The world is the same plan without the mark, as MCP_MOVES has always
     been: a render fixture. What a fixed week does is asserted on the block itself, below (FX1). */
  const MCs = MCP.MC, PLr = (function () { const c = JSON.parse(JSON.stringify(MCB.PLAN)); if (c && c.plan) { delete c.plan.fixedWeek; delete c.plan.managerChoice; } return c; })(), STr = JSON.parse(fs.readFileSync(path.join(ROOT, "state", "kwezi.json"), "utf8"));
  const ME = SOLm.freshME(MCs), g = MCs.gw.next, lus = SOLm.lineupsToDecide(MCs, PLr, STr, MCP.PRE.claims);
  const LPx = lus.filter(function (l) { return l.game === "classic" && l.source === "plan"; })[0], LFx = lus.filter(function (l) { return l.game === "draft" && l.source === "field"; })[0];
  const epx = function (id) { return Number(ME.ep(ME.P[id], g)) || 0; }, okx = function (id) { return ME.P[id] && ME.P[id].st === "a"; };
  /* 11 Dec 2026 (E-238): the planted figures and the test level no longer assume the week. They were aimed at the pairs the GW14
     lineup happened to offer and at gaps under 1.0 (Classic) and 1.5 (Draft). The GW15 plan opens with a Free Hit whose eleven
     is 2.34 clear of its bench and whose armband is 1.52 clear, so nothing was level at 1.0, no tie-break was taken on the
     plan's lineup, and SOL2, SOL3 and SOL11 had nothing to read. Now Solio's planted order is the exact reverse of ours on
     every player of the two lineups (half a point apart, all listed), so it disagrees on whichever pairs the pipeline's own
     decideLineup compares, and each game's test level is read off those decisions: the largest stake plus a margin, never
     under the old 1.0 and 1.5. The level is printed by the panel, so the checks read it from the fixture. */
  const s = {};
  const reverse = function (ids) { ids.slice().sort(function (a, b) { return epx(a) - epx(b); }).forEach(function (id, i) { if (s[id] === undefined) s[id] = Math.round((12 - i * 0.5) * 100) / 100; }); };
  reverse(LPx.base.xi.concat(LPx.base.bench, LPx.base.gk2).filter(okx));
  const fb = LFx ? LFx.base : null;
  if (fb) reverse(fb.xi.concat(fb.bench, fb.gk2).filter(function (id) { return okx(id) && s[id] === undefined; }));
  const fa = MCs.players.filter(function (p) { return (p.ds === "a" || p.ds === "l") && p.p !== 1 && s[p.id] === undefined; }).sort(function (a, b) { return epx(b.id) - epx(a.id); }).slice(0, 3);
  fa.forEach(function (p, i) { s[p.id] = 5 - i * 0.3; });
  const view = { s: s, cutoff: 4.358, boundOk: true, unknownKeys: [], P: ME.P };
  const levelFor = function (lu, floor) { if (!lu) return floor; const r = SOLm.decideLineup(ME, view, lu, 1e6), m = Math.max.apply(null, [0].concat(r.decisions.map(function (d) { return isFinite(d.stake) ? Math.abs(d.stake) : 0; })));
    return Math.max(floor, Math.ceil((m + 0.25) * 10) / 10); };
  const LVC = levelFor(LPx, 1.0), LVD = levelFor(LFx, 1.5);
  const TB = SOLm.tieBreaks(MCs, PLr, null, lus); TB.usable = true; TB.why = ""; TB.level = LVC; TB.levelDraft = LVD; TB.levelFrom = "test";
  ["classic", "draft"].forEach(function (gm) { TB[gm].lineups.forEach(function (L) { const lu = lus.filter(function (x) { return x.key === L.key; })[0]; const r = SOLm.decideLineup(ME, view, lu, gm === "classic" ? LVC : LVD); L.final = r.final; L.decisions = r.decisions; }); });
  const cnt = function (gm, src) { const L = TB[gm].lineups.filter(function (x) { return x.source === src; })[0]; return L ? L.decisions.filter(function (d) { return d.outcome === "taken"; }).length : 0; };
  TB.taken = { classic: cnt("classic", "plan"), draft: cnt("draft", "field") };
  const players = {}; Object.keys(s).forEach(function (k) { players[k] = { s: s[k], lists: "P" }; });
  const real = MCP.PRE.solio || {};
  const S = { ok: true, why: "", source: "Solio Analytics", gw: g, generatedAt: MCs.asOf, fetchedAt: MCs.asOf, deadlineIso: (MCs.gw.events.filter(function (e) { return e.id === g; })[0] || {}).dl, blockAsOf: MCs.asOf, stale: null,
    usable: true, unusable: "", ageH: 0, counts: { rows: 30, distinct: Object.keys(s).length, rejected: 0, conflicts: 0, missingLists: [], matched: Object.keys(s).length, unmatched: 0, ambiguous: 0 },
    cutoff: 4.358, topN: 30, boundOk: true, unknownKeys: [], players: players, level: LVC, tol: 0.39, levelFrom: "test", levelDraft: LVD, minGap: 0.2, disagree: 1, firstGw: 15, tbFew: 8,
    tieBreaks: TB, record: real.record || { weeks: [], verdict: { scored: 0, countable: 0, leads: 0, winsBeforeHoldout: 0, holdout: 0, promotable: false, reasons: [] }, tbTotals: {} } };
  const PREs = Object.assign({}, MCP.PRE, { solio: S });
  MCP_SOLIO = { MC: MCs, PLAN: F("solioPlanArmbands")(F("c1PlanArmbands")(PLr, MCP.E), PREs), PRE: PREs, E: MCP.E };
  // a decision that is not level, for the copy check: the plan's lineup decided at a level of nothing
  const nlD = SOLm.decideLineup(ME, view, LPx, 0).decisions.filter(function (d) { return d.outcome === "not-level"; })[0] || null;
  SOLIO_FIX = { LVC: LVC, LVD: LVD, notLevel: nlD, TB: TB, S: S, LP: TB.classic.lineups.filter(function (x) { return x.source === "plan"; })[0], LF: TB.draft.lineups.filter(function (x) { return x.source === "field"; })[0], nm: function (id) { return ME.P[id] ? ME.P[id].n : "#" + id; } };
} catch (e) { MCP_SOLIO = null; SOLIO_FIX = { err: String(e && e.stack || e) }; }
/* 29 Dec 2026 (E-286): what a fixed week does, asserted on the block itself now that the worlds built for the second view, the Bench
   Boost and the moves all drop its mark. A week the manager fixed keeps the eleven and the armband it was given: the house armband
   rule and the second view's tie-breaks both pass it through, here with the armband put on a defender to give them something to
   move. The mutation is the same plan without the mark, where the armband must leave the defender. */
(function () {
  const FXb = MCB.PLAN && MCB.PLAN.plan && MCB.PLAN.plan.fixedWeek;
  if (!FXb || !isFinite(FXb.gw) || !MCP || !MCP_SOLIO) { console.log("SKIP FX1-a-fixed-week-keeps-the-eleven-and-armband-it-was-given — " + (!FXb || !isFinite(FXb.gw) ? "this block's plan has no fixed week" : "the worlds it needs were not built")); return; }
  const Pm = JSON.parse(JSON.stringify(MCB.PLAN)), w = Pm.plan.weeks[0], def = (w.xi || []).filter(function (id) { return MCP.E.P[id] && MCP.E.P[id].p === 2; })[0];
  if (def !== undefined) w.cap = def;
  const o1 = F("c1PlanArmbands")(Pm, MCP.E), o2 = F("solioPlanArmbands")(o1, MCP_SOLIO.PRE), wf = o2 && o2.plan ? o2.plan.weeks[0] : null;
  const kept = !!wf && wf.cap === w.cap && !wf.tb && !wf.c1 && JSON.stringify(wf.xi) === JSON.stringify(w.xi) && JSON.stringify(wf.bench) === JSON.stringify(w.bench);
  const Pn = JSON.parse(JSON.stringify(Pm)); delete Pn.plan.fixedWeek; const o3 = F("c1PlanArmbands")(Pn, MCP.E), wn = o3 && o3.plan ? o3.plan.weeks[0] : null;
  assert("FX1-a-fixed-week-keeps-the-eleven-and-armband-it-was-given-through-the-armband-rule-and-the-second-view-and-without-its-mark-the-armband-leaves-a-defender",
    def !== undefined && kept && !!wn && wn.cap !== def && MCP.E.P[wn.cap] && MCP.E.P[wn.cap].p >= 3, "fixed GW" + FXb.gw + " · kept as written " + kept + " · without the mark the armband goes to " + (wn && MCP.E.P[wn.cap] ? MCP.E.P[wn.cap].n : "?"));
})();
/* The audit of 30 Nov: between the run's time and the next rebuild the build in the manager's hands is a pre-run one. MCP_PRERUN
   is that block (the shipped one when it is pre-run, else a flipped copy carrying the pre-run sheet); WV_PASSED is a minute after
   its run. */
/* E-264 (22 Dec 2026): a settled block put back to before its run by the flag alone still carries the claims list decided by hand,
   whose players the run has moved: the builder refuses it by name, and the section that draws every sheet went red on a sound block (Friday's, the
   list still on file). The copy is for the builder's own sheet, so that gameweek's list is taken off it. */
const unrun = function (MC0) { const X = JSON.parse(JSON.stringify(MC0)); X.draft.waiversProcessed = false; if (X.intel && X.intel.claims) delete X.intel.claims[String(X.gw.next)]; return X; };
let MCP_PRERUN = null, WV_PASSED = null, WV_BEFORE = null;
try {
  if (MCP && MCP.MC.draft.waiversProcessed !== true) MCP_PRERUN = MCP;
  else if (MCP) {
    const MCr = unrun(MCB.MC);
    const Er = MCB.MCEngine.create(MCr), ANr = require(path.join(ROOT, "src", "mc_analysis.js"));
    MCP_PRERUN = { MC: MCr, PLAN: MCB.PLAN, PRE: Object.assign({}, MCB.PRE, { claims: ANr.buildDraftSheet(Er, MCr, MCB.PLAN.draft.pairs, { fitOnly: true }), draftAssault: null }), E: Er };
  }
  const evr = MCP_PRERUN ? (MCP_PRERUN.MC.draft.events || {})[String(MCP_PRERUN.MC.gw.next)] : null;
  if (evr && typeof evr.wv === "string") { WV_PASSED = new Date(Date.parse(evr.wv) + 60000).toISOString(); WV_BEFORE = new Date(Date.parse(evr.wv) - 3600000).toISOString(); }
} catch (e) { MCP_PRERUN = null; }
/* 22 Dec 2026 (E-263, E-242's rule): the "costs later" mark on a claim line (df-claim-later) is drawn only for a line that loses Draft points to the
   re-draft. The GW17 list has none, and the testid coverage check went red on data, not on the app. MCP_PRERUN_LATER is the pre-run block with its
   last line's horizon figure turned to a loss, drawn an hour before the run. */
let MCP_PRERUN_LATER = null;
try {
  if (MCP_PRERUN && WV_BEFORE && MCP_PRERUN.PRE.claims && Array.isArray(MCP_PRERUN.PRE.claims.sheet) && MCP_PRERUN.PRE.claims.sheet.length) {
    const PRl = JSON.parse(JSON.stringify(MCP_PRERUN.PRE)), q = PRl.claims.sheet[PRl.claims.sheet.length - 1];
    q.gain = -1; q.costsLater = true;
    MCP_PRERUN_LATER = Object.assign({}, MCP_PRERUN, { PRE: PRl });
  }
} catch (e) { MCP_PRERUN_LATER = null; }
const STATE_MKT = (function () {
  const s = clone(baseState);
  const team = MCP && MCP.E && Array.isArray(MCP.E.teamNames) ? MCP.E.teamNames[0] : null;
  const gw = MCP && MCP.MC && MCP.MC.gw ? String(MCP.MC.gw.next) : "";
  s.market = {};
  if (team && gw) { s.market[gw] = {}; s.market[gw][team] = { xg: 1.9 }; }
  return s;
})();
const CTX_MKT = ctxOf(LIVE, STATE_MKT);
const UI_PLAN_SOLVED = { mode: "full", tab: "plan", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) };
/* v110 D2 (15 Oct 2026, E-162): the wildcard-timing note and the latest-wildcard reveal render only when the plan's first week
   plays the wildcard. A build whose plan plays it later, or not at all, reaches them by moving the data, as E-156 does for
   the waiver phase: the same PLAN with its first week marked a wildcard week and timing.now set to it. Absent when the
   shipped plan already plays the wildcard first (nothing to move) or carries no timing block. */
const MCP_WC = (function () {
  if (!MCP || !MCP.PLAN || !MCP.PLAN.plan || !Array.isArray(MCP.PLAN.plan.weeks) || !MCP.PLAN.plan.weeks.length || !MCP.PLAN.timing) return null;
  if (MCP.PLAN.plan.weeks[0].chip === "wildcard") return null;
  const P2 = JSON.parse(JSON.stringify(MCP.PLAN));
  P2.plan.weeks[0].chip = "wildcard"; P2.timing.now = P2.plan;
  return { MC: MCP.MC, PLAN: P2, PRE: MCP.PRE, E: MCP.E };
})();

/* E-195 (5 Nov 2026): a world whose first week makes transfers. When the manager holds (no transfer in GW10–GW12) the
   shipped plan opens on a week with none, so the transfer and price-watch panels (plan-changes, pl-changes, plan-price)
   are rendered from the solver's own plan instead (timing.now, solved on the same data and hash). Absent when the shipped
   plan already opens with moves, or carries no solved timing.now. */
/* 11 Dec 2026 (E-238) restated: "opens with moves" is a transfer week, not any week with players coming in. The GW15 plan
   opens with a Free Hit (thirteen in), which draws the fifteen and no Out/In grid, and the solver's own plan opens with the
   wildcard, so the fixture was absent and ld-moves went unrendered. A whole-squad chip week (wildcard, free hit) is no
   longer counted as moves, and when neither plan opens with a transfer week the world is built from the plan's own first
   later transfer week, moved up to the first week (the weeks after it follow, each a gameweek earlier): the plan as it
   would open with that week's transfers. A render fixture, nothing typed. */
const movesWeek = function (w) { return !!w && w.chip !== "wildcard" && w.chip !== "freehit" && Array.isArray(w.in) && w.in.length > 0; };
const MCP_MOVES = (function () {
  if (!MCP || !MCP.PLAN || !MCP.PLAN.plan || !Array.isArray(MCP.PLAN.plan.weeks) || !MCP.PLAN.plan.weeks.length) return null;
  /* 29 Dec 2026 (E-286) restated: "already opens with moves" was enough while a moves week always drew the price watch. The GW18 plan
     opens with two transfers and neither buy is under pressure to rise, so plan-price went unrendered. The shipped plan stands in
     for this world only when its own first week draws the watch (the engine's own priceStress on its buys); otherwise the world
     is constructed as below. */
  const watchOn = (function () { try { const w0 = MCP.PLAN.plan.weeks[0], cl = MCP.MC.classic || {}; const st = MCP.E.priceStress(w0.squad, w0.in, w0.out, 0, Number(MCP.MC.gw.next), w0.gw, cl.sell || null); return !!st && st.risers.length > 0; } catch (e) { return false; } })();
  if (movesWeek(MCP.PLAN.plan.weeks[0]) && watchOn) return null;
  const T = MCP.PLAN.timing && MCP.PLAN.timing.now;
  const P2 = JSON.parse(JSON.stringify(MCP.PLAN));
  if (T && T.ok && Array.isArray(T.weeks) && T.weeks.length && movesWeek(T.weeks[0])) { P2.plan = JSON.parse(JSON.stringify(T)); }
  else {
    const ws = P2.plan.weeks, k = ws.findIndex(function (w, i) { return i > 0 && movesWeek(w) && Array.isArray(w.squad) && w.squad.length === 15; });
    /* 22 Dec 2026 (E-262): no week of either plan makes a transfer (GW17: two weeks held, then the wildcard). One like-for-like move
       is planted in the first week: one outfield bench player out, a fit player of his position in, no dearer and inside the
       three-per-club rule, points left as they are. A render fixture, named as constructed. */
    if (k < 0) {
      const w0 = ws[0], E0 = MCP.E, sq = w0.squad || [], club = {}; sq.forEach(function (id) { const p = E0.P[id]; if (p) club[p.t] = (club[p.t] || 0) + 1; });
      // the first swap that puts the price watch on screen (a planned buy under rise pressure, by the engine's own priceStress) is
      // preferred; where the day's market has none, the best like-for-like swap. A first week that is a chip week is drawn without its chip.
      const cl = MCP.MC.classic || {}, moved = function (o, n) { try { const st = E0.priceStress(sq.map(function (id) { return id === o ? n : id; }), [n], [o], 0, Number(MCP.MC.gw.next), w0.gw, cl.sell || null); return !!st && st.risers.length > 0; } catch (e) { return false; } };
      /* 29 Dec 2026 (E-286): the players who can be swapped out were the bench alone. On the GW18 data no fit player under rise pressure
         costs as little as a bench player of his position, so no swap drew the watch. After the bench come the outfield starters
         who wear no armband; the man bought takes the starter's place in the eleven. */
      const outsFx = (w0.bench || []).slice().reverse().concat((w0.xi || []).filter(function (id) { return id !== w0.cap && id !== w0.vice && E0.P[id] && E0.P[id].p !== 1; }));
      const swaps = [].concat.apply([], outsFx.map(function (o) { const po = E0.P[o]; if (!po) return [];
        return Object.keys(E0.P).map(function (x) { return E0.P[x]; }).filter(function (p) { return p && p.p === po.p && p.st === "a" && sq.indexOf(p.id) < 0 && p.pr <= po.pr && ((club[p.t] || 0) < 3 || p.t === po.t); })
          .sort(function (a, b) { return E0.ep(b, w0.gw) - E0.ep(a, w0.gw) || a.id - b.id; }).map(function (p) { return { out: o, inn: p }; }); }));
      const sw = swaps.filter(function (x) { return moved(x.out, x.inn.id); })[0] || swaps[0];
      if (!sw) return null;
      const out = sw.out, inn = sw.inn; w0.chip = null;
      ["squad", "bench", "xi"].forEach(function (f) { if (Array.isArray(w0[f])) w0[f] = w0[f].map(function (id) { return id === out ? inn.id : id; }); });
      w0.in = [inn.id]; w0.out = [out]; w0.used = 1; P2.plan.constructed = true;
      delete P2.plan.fixedWeek; delete P2.plan.managerChoice;
      return { MC: MCP.MC, PLAN: P2, PRE: MCP.PRE, E: MCP.E };
    }
    const g0 = ws[0].gw; P2.plan.weeks = ws.slice(k).map(function (w, i) { return Object.assign({}, w, { gw: g0 + i }); }); P2.plan.constructed = true;
  }
  delete P2.plan.fixedWeek; delete P2.plan.managerChoice;
  return { MC: MCP.MC, PLAN: P2, PRE: MCP.PRE, E: MCP.E };
})();

/* A world where chasing the month costs more than the proof's tolerance, so the costly-chase sentence (plan-horizons-chase)
   renders behind its reveal whatever the live data's lenses happen to say (22 Oct 2026: on the GW8 data every chase was free). */
const MCP_DEAR = (function () {
  if (!MCP || !MCP.PLAN || !MCP.PLAN.horizons || !Array.isArray(MCP.PLAN.horizons.candidates)) return null;
  const P2 = JSON.parse(JSON.stringify(MCP.PLAN)), H2 = P2.horizons, c2 = H2.candidates.filter(function (c) { return c.key !== "plan"; })[0];
  if (!c2) return null;
  c2.score.month = H2.plan.month + 3; c2.score.season = H2.plan.season - ((isFinite(H2.tol) ? H2.tol : 0) + 6); H2.best.month = c2.key;
  return { MC: MCP.MC, PLAN: P2, PRE: MCP.PRE, E: MCP.E };
})();

/* props: the valid fixture · text: the slots that exist to be printed · variants: extra renders
   whose union has to carry every owned testid · fuzz: the props pass C starts from (sections
   closed, which is first paint, and keeps the junk pass off the wildcard solver). */
/* 21 Nov 2026 (E-205): an hour after this gameweek's deadline, while the next run's claims still apply, the Draft tab closes the
   sign-now part (df-signnow-closed) and keeps the claims; this context reaches that state. */
const CTX_AFTER_DL = (function () {
  try {
    const nx = MCP_SETTLED ? MCP_SETTLED.MC.gw.next : null, e = nx ? (MCP_SETTLED.MC.draft.events || {})[String(nx)] : null;
    return e && typeof e.dl === "string" ? F("buildCtx")(LIVE, baseState, new Date(Date.parse(e.dl) + 3600000).toISOString()) : null;
  } catch (err) { return null; }
})();
/* 4D: the three drawn views take their props from the same blocks the app does: the plan's first week through
   classicPitchView, the Draft as-is panel's eleven through asIsDraft and draftPitchPeople, the week table's figures through
   solvedPlanView, and the certainty fixtures' entries. */
const E235_CLS = MCP ? F("classicPitchView")(MCP, Number(CTX.now), { locked: false, overrides: 0 }) : null;
const E235_DRV = (function () { try { const v = F("asIsDraft")(F("draftRoster")(baseState, CTX).codes, CTX, MCP); return F("draftPitchPeople")(v, CTX) ? { people: F("draftPitchPeople")(v, CTX), formation: v.formation } : null; } catch (e) { return null; } })();
const E235_WEEKS = MCP ? F("solvedPlanView")(MCP, Number(CTX.now), { locked: false, overrides: 0 }).runway : [];
assert("V4D-the-view-fixtures-build-from-the-plan-the-roster-and-the-certainty-block",
  !!(E235_CLS && E235_CLS.ok && E235_DRV && E235_WEEKS.length > 0 && E235_WEEKS.length === MCP.PLAN.plan.weeks.length && CERT_FIX), (E235_CLS ? "classic " + E235_CLS.ok : "no classic") + " · draft " + !!E235_DRV + " · " + E235_WEEKS.length + " runway weeks · certainty " + !!CERT_FIX);
/* 11 Dec 2026 (E-238): the Bench Boost now world, at module level so pass A renders it too. It was local to the BB checks, and
   pass A relied on the shipped block carrying the path: with the Bench Boost played in GW14 the GW15 block carries none
   (no timing.bbNow, no "bbnow" candidate, PRE.bbSubs null), so ld-why-bbnow and rev-pl-hz-sure went unrendered. The world is
   the shipped plan block with a bbnow candidate, its path and a tolerance its cost sits inside, each constructed only when
   the block carries none, and (new) a Bench Boost week planted in the plan when it holds none: the last week with no chip,
   never the first. `real` says which parts were the block's own. */
/* E-286. Both the component and precompute fixtures work on deep copies. Preserve the first
   week (including a GW19 wildcard and its transfers). If it is the only week, carry the same
   fifteen into a synthetic GW20 with no moves. The real runway and no-chip checks stay on the
   unextended plan. For longer plans keep the existing last-free-week / last-week rule. */
function plantBenchBoost(pl) {
  const weeks = pl.weeks;
  const actual = weeks.find(function (w) { return w && w.chip === "bboost"; });
  if (actual) return actual;
  if (weeks.length === 1) {
    const first = weeks[0];
    weeks.push(Object.assign(clone(first), { gw: first.gw + 1, chip: null, in: [], out: [],
      used: 0, hits: 0, held: true, constructed: true }));
  }
  const free = weeks.filter(function (w, i) { return i > 0 && w && !w.chip; });
  const target = free[free.length - 1] || weeks[weeks.length - 1];
  if (target.chip) target.chipWas = target.chip;
  target.chip = "bboost";
  target.planted = true;
  return target;
}
const BBW = (function () {
  try {
    if (!MCP || !MCP.PLAN || !MCP.PLAN.plan || !MCP.PLAN.horizons || !CERT_FIX || !CALIB_FIX) return null;
    const SP0 = JSON.parse(JSON.stringify(MCP.PLAN)), pl = SP0.plan, H0 = SP0.horizons;
    // A fixed week keeps the supplied armband. This fixture needs BB5 to be free to change it.
    delete pl.fixedWeek; delete pl.managerChoice;
    if (!SP0.timing) SP0.timing = {};
    const real = { week: pl.weeks.some(function (w) { return w && w.chip === "bboost"; }), path: !!(SP0.timing.bbNow && SP0.timing.bbNow.ok === true),
      cand: (H0.candidates || []).some(function (c) { return c && c.key === "bbnow"; }) };
    plantBenchBoost(pl);
    if (!real.path) {
      const ws = JSON.parse(JSON.stringify(pl.weeks)).map(function (w, i) { return Object.assign(w, { chip: i === 0 ? "bboost" : (w.chip === "bboost" ? null : w.chip) }); });
      ws[0].epNet += 9.3;
      SP0.timing.bbNow = { ok: true, constructed: true, total: Math.round((pl.total - 0.6) * 100) / 100, weeks: ws, bbGw: ws[0].gw };
    }
    const B0 = SP0.timing.bbNow;
    let cand = (H0.candidates || []).filter(function (c) { return c && c.key === "bbnow"; })[0];
    if (!cand) {
      const pc = H0.candidates.filter(function (c) { return c && c.key === "plan"; })[0];
      cand = { key: "bbnow", label: "Bench Boost now", score: { gameweek: B0.weeks[0].epNet, month: pc.score.month, season: B0.total, byPhase: [] },
        chips: [{ gw: B0.weeks[0].gw, chip: "bboost" }].concat((pc.chips || []).filter(function (c) { return c.gw !== B0.weeks[0].gw && c.chip !== "bboost"; })), first: JSON.parse(JSON.stringify(B0.weeks[0])) };
      H0.candidates.push(cand);
    }
    H0.best.gameweek = "bbnow";
    const costOf = function (H) { return H.plan.season - H.candidates.filter(function (c) { return c.key === "bbnow"; })[0].score.season; };
    H0.tol = Math.max(isFinite(H0.tol) ? H0.tol : 0, Math.max(0, costOf(H0)) + 0.2);
    const BB_ENTRY = certE("classic", "chip-timing", "CBB", 0.469, "b", -18.9, 16.7, { a: "A-CBB Bench Boost now", b: "B-CBB the plan of record" });
    const CERT_BB = JSON.parse(JSON.stringify(CERT_FIX)); CERT_BB.entries["c-bb-now"] = BB_ENTRY;
    const mcOf = function (S, cert) { return Object.assign({}, MCP, { PLAN: S, PRE: Object.assign({}, MCP.PRE, { certainty: cert, calibration: CALIB_FIX }) }); };
    return { SP0: SP0, cand: cand, BB_ENTRY: BB_ENTRY, CERT_BB: CERT_BB, mcOf: mcOf, MBB: mcOf(SP0, CERT_BB), real: real };
  } catch (e) { return null; }
})();

const MU_ENTRY = CERT_FIX && CERT_FIX.entries ? CERT_FIX.entries["c-wc-nowfh"] : null;
const MU_MATCH = { key: "c1", id: "c-h2h-1-18", gw: 18, kind: "h2h", league: "Head-to-head league", round: "", opp: "Opponent", mine: 50, theirs: 48, pct: 61, why: "held on their last fifteen", entry: MU_ENTRY, swing: ["a player"], held: "held on their last fifteen", chips: "" };
const MU_FULL_VIEW = {
  classic: { game: "classic", ok: true, why: "", team: "You", gw: 18, next: 18, horizon: 19, redraft: null,
    weeks: [{ gw: 18, matches: [MU_MATCH, Object.assign({}, MU_MATCH, { key: "c2", id: "c-cup-1-18", kind: "cup", pct: null, why: "no chance drawn", entry: null })] }],
    later: [{ gw: 19, n: 1, text: "Head-to-head league v Opponent" }], record: ["Head-to-head league: 1 won, 0 drawn, 0 lost."],
    unread: ["One league was not read whole."], cal: false, ids: ["c-h2h-1-18"], labels: { "c-h2h-1-18": "GW18" } },
  draft: { game: "draft", ok: true, why: "", team: "You", gw: 18, next: 18, horizon: 19, redraft: 20,
    weeks: [{ gw: 18, matches: [Object.assign({}, MU_MATCH, { key: "d1", id: "d-h2h-18" })] }],
    later: [{ gw: 20, n: 1, text: "v Opponent" }], record: ["1 won, 0 drawn, 0 lost."],
    unread: [], cal: false, ids: ["d-h2h-18"], labels: { "d-h2h-18": "GW18" } },
  cert: CERT_FIX
};
const FIX = {
  Section: { props: { id: "cmd-stand", title: "Where the season stands", open: true, onToggle: noop, children: KID }, text: ["id", "title", "children"], passthrough: true },
  Reveal: { props: { id: "ld-why", label: "Why this call", open: true, onToggle: noop, children: KID }, text: ["id", "label", "children"], passthrough: true },
  Tier: { props: { k: "T0" }, text: ["k"], passthrough: true },
  BlockNote: { props: { ctx: DEGRADED[3].ctx, onConfirm: noop, where: "plan-tx" }, text: ["where"] },
  Guard: { props: { ctx: DEGRADED[3].ctx, onConfirm: noop, where: "plan-tx", children: KID }, text: ["where", "children"], passthrough: true },
  Row: { props: { cols: "22px minmax(0,1fr) auto", head: false, children: KID }, text: ["cols", "children"], passthrough: true },
  KV: { props: { k: "Overall rank", v: "5,081,388", tone: "go" }, text: ["k", "v", "tone"], passthrough: true },
  Meter: { props: { pct: 62, label: "Gameweek progress" }, text: ["label"], passthrough: true },
  /* Audit F-02/F-03: the line naming the solved plan above the app's own quick model; it renders only while the plan stands. */
  SolvedNote: { props: { mc: MCP, ctx: CTX, reveals: {}, where: "chips", text: "What follows is the app's own quick model." }, text: ["where", "text"] },
  MatchStatus: { props: { gw: CTX.nextEvent, now: CTX.now }, text: [] },
  LockedScores: {
    props: { classic: { score: "15 pts", detail: "No hit", checked: "08:00 SAST" },
      draft: { score: "11 – 4", detail: "Head to head", checked: "08:03 SAST" } }, text: [],
    variants: [{ draft: { score: "", detail: "Head to head", checked: "08:00 SAST" } }]
  },
  PlanCheck: {
    props: { game: "classic", note: { gw: CTX.nextEvent, change: "One change.", bank: 8, budget: "£0.4m left", math: "Check selling prices." } },
    variants: [{ game: "draft", note: { gw: CTX.nextEvent, change: "Two changes.", signed: true } }], text: []
  },
  MatchesWeek: { props: { view: MU_FULL_VIEW, rev: { "cmd-matches-swing": true, "cmd-matches-sure": true }, onRev: noop }, text: [],
    variants: [{ view: { classic: Object.assign({}, MU_FULL_VIEW.classic, { ok: false, why: "no Classic matches" }), draft: Object.assign({}, MU_FULL_VIEW.draft, { ok: false, why: "no Draft matches" }), cert: null }, rev: {}, onRev: noop }] },
  MatchesPlan: { props: { view: MU_FULL_VIEW, rev: { "plan-matches-later": true, "plan-matches-sure": true }, onRev: noop }, text: [],
    variants: [{ view: { classic: Object.assign({}, MU_FULL_VIEW.classic, { ok: false, why: "no Classic matches" }), draft: MU_FULL_VIEW.draft, cert: null }, rev: {}, onRev: noop }] },
  MatchesDraft: { props: { view: MU_FULL_VIEW, rev: { "df-matches-later": true, "df-matches-sure": true }, onRev: noop }, text: [],
    variants: [{ view: { classic: MU_FULL_VIEW.classic, draft: Object.assign({}, MU_FULL_VIEW.draft, { ok: false, why: "no Draft matches" }), cert: null }, rev: {}, onRev: noop }] },
  GwActionCard: {
    props: { plan: PLAN, ctx: CTX, mode: "simple", reveals: {}, onReveal: noop, onConfirm: noop, mc: MCP }, text: ["mode"],
    variants: [
      { plan: PLAN, ctx: CTX, mode: "full", reveals: allOpen(), onReveal: noop, onConfirm: noop, mc: MCP },
      { plan: PLAN_LOCKED, ctx: CTX, mode: "full", reveals: allOpen(), onReveal: noop, onConfirm: noop, mc: MCP },
      { plan: PLAN_CHIPUSED, ctx: CTX_CHIPUSED, mode: "full", reveals: allOpen(), onReveal: noop, onConfirm: noop, mc: MCP },
      { plan: PLAN_BLOCKED, ctx: DEGRADED[3].ctx, mode: "simple", reveals: {}, onReveal: noop, onConfirm: noop, mc: MCP },
      /* v110 D1: the solved card with every reveal open except the lock (which sets it aside), the app's own card when
         the PLAN block carries no plan, and the solved plan set aside by a match price typed on the Odds tab */
      { plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: MCP },
      { plan: PLAN, ctx: CTX, mode: "simple", reveals: {}, onReveal: noop, onConfirm: noop, mc: MCP_NOPLAN },
      /* E-231: the app's own card in the chip-used world, whose fifteen always carries a flag (the snapshot's own or a planted
         one), so the Flagged players reveal is drawn in a week when the real fifteen is fully fit */
      { plan: PLAN_CHIPUSED, ctx: CTX_CHIPUSED, mode: "full", reveals: {}, onReveal: noop, onConfirm: noop, mc: MCP_NOPLAN },
      { plan: PLAN, ctx: CTX_MKT, mode: "simple", reveals: {}, onReveal: noop, onConfirm: noop, mc: MCP }
    ].concat(MCP_MOVES ? [
      /* first sight (30 Nov 2026): a week with transfers, so the Out/In grid (ld-moves) is drawn whatever the committed week holds */
      { plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: MCP_MOVES }] : [])
      // E-228: the block carrying PRE.certainty, so the Why reveal's two lines and its closed ld-sure note render
      .concat(MCP_CERT_LAND ? [{ plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: MCP_CERT_LAND }] : [])
      // E-236: a usable second view with tie-breaks taken, so ld-why-solio renders whatever the day's copy holds
      .concat(MCP_SOLIO ? [{ plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: MCP_SOLIO }] : [])
      // E-238: the Bench Boost now world, so ld-why-bbnow and its line render once the chip is played and the block carries no path
      .concat(BBW ? [{ plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: BBW.MBB }] : [])
  },
  /* 2 Oct 2026: the data's age on the landing card once it is a day old. Renders nothing while the data is fresh. */
  StaleNote: { props: { ctx: Object.assign({}, CTX, { now: Date.parse(CTX.live.fetched_at) + 30 * 3600000 }) }, text: [] },
  Header: { props: { ctx: CTX, onRefresh: noop, onMenu: noop, menuOpen: false, busy: false }, text: [],
    /* IOS27-11: the same header while a refresh is in flight says "Refreshing…" in its status line, in both builds */
    variants: [{ ctx: CTX, onRefresh: noop, check: true, onMenu: noop, menuOpen: false, busy: false },
      { ctx: CTX, onRefresh: noop, onMenu: noop, menuOpen: false, busy: true },
      { ctx: CTX, onRefresh: noop, check: true, onMenu: noop, menuOpen: true, busy: true }] },
  /* IOS27-11: the one status region. `text` is what it is given to say; a value that is not text is not spoken. */
  Announcer: { props: { text: "" }, text: ["text"], variants: [{ text: "Refreshed, GW" + CTX.nextEvent + " data" }] },
  /* IOS27-15: the Lab device readout. `mode` is the storage mode App holds; a value that is not one of the four names
     reads n/a. Under this suite's window (a clock and nothing else) every browser field reads n/a. */
  DeviceReadout: { props: { mode: "local", onCopy: noop }, text: [], variants: [{ mode: "none", onCopy: noop }, { mode: "artifact", onCopy: noop }] },
  /* iOS 27: the notes above every view. First paint shows the two that can sit together (a newer build waiting, a copy
     that is not saving); the variants show a change that did not save with the reason, the first launch as an app with
     what a check found, and the check's outcome alone. `check` is text the slot prints. */
  StoreNotes: {
    props: { save: { mode: "none", err: { ui: "", state: "" } }, update: true, onReload: noop, fresh: false, onImport: noop, check: "" }, text: ["check"],
    variants: [
      { save: { mode: "local", err: { ui: "storage is full", state: "" } }, update: false, onReload: noop, fresh: true, onImport: noop, check: "Nothing newer: this is the latest build." },
      { save: { mode: "local", err: { ui: "", state: "storage is blocked here" } }, update: false, onReload: noop, fresh: false, onImport: noop, check: "Nothing newer: this is the latest build." }
    ] },
  Tabs: { props: { tab: "command", onTab: noop }, text: ["tab"] },
  Menu: { props: { mode: "simple", onMode: noop, onJump: noop }, text: ["mode"], variants: [{ mode: "full", onMode: noop, onJump: noop, plans: F("nextPlanMenu")(MCP, NEXT_T) }] },
  /* v110 D1: TabCommand ticks the dated checklist through App's on.done(key); the variant carries one tick in
     ctx.state.done, the other a match price typed on the Odds tab (the solved plan set aside) */
  TabCommand: { props: { ctx: CTX, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: MCP }, text: [],
    variants: [
      { ctx: (function () { const c = Object.assign({}, CTX); const d = {}; if (MCP && MCP.MC && MCP.MC.gw) d[MCP.MC.gw.next + ":claims"] = true; c.state = Object.assign({}, CTX.state, { done: d }); return c; })(),
        ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: MCP },
      { ctx: CTX_MKT, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: MCP }]
      // E-259: the planted cup and head-to-head matches, every part open
      .concat(MCP_MU ? [{ ctx: CTX, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: MCP_MU }] : []) },
  MoveList: { props: { ctx: CTX, tp: TP }, text: [] },
  TabPlan: {
    props: { ctx: CTX, ui: uiFor("plan", true), on: ON, plan: PLAN, onConfirm: noop, mc: MCP }, text: [],
    variants: [{ ctx: CTX, ui: uiFor("plan", true), on: ON, plan: PLAN_LOCKED, onConfirm: noop, mc: MCP },
      // v110 D2: the solved plan with every part open, then the two worlds that must hide it behind one note
      { ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP },
      { ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_SEASON || MCP },
      { ctx: CTX, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP_NOPLAN },
      { ctx: CTX_MKT, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP }]
      .concat(MCP_WC ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_WC }] : [])
      .concat(MCP_DEAR ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_DEAR }] : [])
      .concat(MCP_MOVES ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_MOVES }] : [])
      // E-228: a block carrying PRE.certainty for its plan, so the Wildcard 1 now lines and the pl-sure note render
      .concat(MCP_CERT ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_CERT }] : [])
      // E-236: the plan's first week after Solio Analytics tie-breaks, so plan-week-tb and the panel's taken lines render
      .concat(MCP_SOLIO ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_SOLIO }] : [])
      // E-238: the Bench Boost now world, so rev-pl-hz-sure and plan-bbnow-sure render once the chip is played
      .concat(BBW ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: BBW.MBB }] : [])
      // E-259: the planted cup and head-to-head matches, every part open
      .concat(MCP_MU ? [{ ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_MU }] : []),
    fuzz: { ctx: CTX, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP }
  },
  TabSquad: { props: { ctx: CTX, ui: uiFor("squad", true), on: ON, onConfirm: noop, mc: MCP }, text: [] },
  TabRivals: { props: { ctx: CTX, ui: uiFor("rivals", true), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP }, text: [],
    /* 15 Oct 2026: the route's verdict reads the plan's weekly rate, which only exists while the solved plan stands, and the
       all-open fixture opens the wc-lock reveal that sets it aside; this variant keeps every section and reveal open but that one. */
    variants: [{ ctx: CTX, ui: { mode: "full", tab: "rivals", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) }, on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP },
      { ctx: CTX, ui: { mode: "full", tab: "rivals", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) }, on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP_NODEC }]
      // the finishing forecast (30 Nov 2026): a block that carries one, so rv-forecast renders whatever the shipped block holds
      .concat(MCP_FORECAST ? [{ ctx: CTX, ui: uiFor("rivals", true), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP_FORECAST }] : [])
      // E-231: a table FPL is recalculating, so rv-table-recalc renders whatever the shipped leagues hold
      .concat(CTX_RECALC ? [{ ctx: CTX_RECALC, ui: uiFor("rivals", true), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP }] : [])
      // 4 Dec 2026: a gameweek still being played, so the survivor panel's provisional line renders
      .concat(CTX_SV_LIVE ? [{ ctx: CTX_SV_LIVE, ui: uiFor("rivals", true), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP }] : []) },
  TabDraft: {
    props: { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP }, text: [],
    variants: (CTX_LEAGUE ? [{ ctx: CTX_LEAGUE, ui: uiFor("draft", true), on: ON, state: STATE_LEAGUE, onLeague: noop, mc: MCP }] : [])
      .concat(CTX_NO_LEAGUE ? [{ ctx: CTX_NO_LEAGUE, ui: uiFor("draft", true), on: ON, state: STATE_NO_LEAGUE, onLeague: noop, mc: MCP }] : [])
      // v110 D3: a match price typed on the Odds tab, which hides every build-time Draft answer behind its own note
      .concat([{ ctx: CTX_MKT, ui: uiFor("draft", true), on: ON, state: STATE_MKT, onLeague: noop, mc: MCP }])
      // E-217: the full assault absent from the build, so its own note (df-assault-none) is drawn
      .concat(MCP_NOASSAULT ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_NOASSAULT }] : [])
      // the audit of 30 Nov: a pre-run build opened after its run's time labels the solved panel (df-solved-before)
      .concat(MCP_PRERUN && WV_PASSED ? [{ ctx: F("buildCtx")(LIVE, baseState, WV_PASSED), ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_PRERUN }] : [])
      .concat(MCP_PRERUN_LATER ? [{ ctx: F("buildCtx")(LIVE, baseState, WV_BEFORE), ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_PRERUN_LATER }] : [])
      // the review of 30 Nov: an assault from another plan draws its own note (df-assault-stale)
      .concat(MCP ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE || {}, { hash: "another-plan" }) }) }] : [])
      // E-203: the settled phase, where df-claims draws the two-part sheet (df-signnow, df-nextrun)
      .concat(MCP_SETTLED ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED }] : [])
      // E-205: after the deadline the sign-now part closes and the next run's claims stay (df-signnow-closed)
      .concat(MCP_SETTLED && CTX_AFTER_DL ? [{ ctx: CTX_AFTER_DL, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED }] : [])
      // E-207: the constructed settled copy, before and after the deadline, so df-held and df-signnow-closed render every week
      .concat(MCP_SETTLED_RICH ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_RICH }] : [])
      .concat(MCP_SETTLED_RICH && CTX_AFTER_DL ? [{ ctx: CTX_AFTER_DL, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_RICH }] : [])
      // E-236: the Draft second view with tie-breaks taken
      .concat(MCP_SOLIO ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SOLIO }] : [])
      // and the copy built from a sheet with no next run (the GW20 week), after the deadline
      .concat(MCP_SETTLED_RICH_NONEXT && CTX_AFTER_DL ? [{ ctx: CTX_AFTER_DL, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_RICH_NONEXT }] : [])
      // E-250: after the run with nothing to sign, and a next-run claim the weekly plan drops on arrival (df-assault-nosign, df-nextrun-collapsed)
      .concat(MCP_SETTLED_NOSIGN ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_NOSIGN }] : [])
      // the fix of 30 Nov 2026: a settled sheet with sign-now lines (df-sign-week, df-sign-hz) whatever the week holds
      .concat(MCP_SETTLED_LINES && MCP_SETTLED_LINES !== MCP_SETTLED ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_LINES }] : [])
      // E-219: a sign-now line that costs points later, so df-costs-later renders in a week that has none
      .concat(MCP_SETTLED_COSTS ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED_COSTS }] : [])
      // E-210: the build's head-to-head for the next deadline, so df-h2h-pre renders while a gameweek is still in play too
      .concat(MCP_H2H_NEXT ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_H2H_NEXT }] : [])
      // the finishing forecast (30 Nov 2026): a block that carries one, so df-forecast renders whatever the shipped block holds
      .concat(MCP_FORECAST ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_FORECAST }] : [])
      // E-228: the settled sheet with PRE.certainty, so the head-to-head and sheet lines and the df-sure note render
      .concat(MCP_CERT_DRAFT ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_CERT_DRAFT }] : [])
      // E-259: the planted head-to-head matches with both sides' expected points, every part open
      .concat(MCP_MU ? [{ ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_MU }] : [])
  },
  ForecastBlock: { props: { fv: F("forecastView")(MCP_FORECAST, "classic"), testid: "rv-forecast" }, text: ["testid"],
    variants: [{ fv: F("forecastView")(MCP_FORECAST, "draft"), testid: "df-forecast" }] },
  /* E-228: the certainty line, the note and the calibration scorecard, from the contract-built fixtures */
  CertaintyLine: { props: { entry: CERT_FIX ? CERT_FIX.entries["c-wc-nowfh"] : null, testid: "plan-wcnow-sure", lead: "To GW19:" }, text: ["testid", "lead"],
    variants: CERT_FIX ? [{ entry: CERT_FIX.entries["c-wc-nowfh-season"], testid: "plan-wcnow-sure-season" }] : [] },
  CertaintyNote: { props: { cert: CERT_FIX, testid: "pl-sure", game: "classic" }, text: ["testid", "game"], variants: [{ cert: CERT_FIX, testid: "df-sure", game: "draft" }] },
  /* E-259: the three match panels, from the planted matches with every part open, both games not drawn, both drawn with no
     match, the shipped block's own matches, the planted matches under another plan's certainty block (each with its why, and a dash in the Plan and Draft tables), and
     the planted matches past both horizons (every one in the fixtures after), so every part is drawn in any week */
  MatchesWeek: { props: { view: MU_VIEW, rev: allOpen(), onRev: noop }, text: [],
    variants: [{ view: MU_VIEW_NOT, rev: allOpen(), onRev: noop }, { view: MU_VIEW_EMPTY, rev: allOpen(), onRev: noop }, { view: F("matchupsView")(MCP_CERT_LAND), rev: allOpen(), onRev: noop }]
      .concat(MU_VIEW_STALE ? [{ view: MU_VIEW_STALE, rev: allOpen(), onRev: noop }] : []).concat(MU_VIEW_PAST ? [{ view: MU_VIEW_PAST, rev: allOpen(), onRev: noop }] : []) },
  MatchesPlan: { props: { view: MU_VIEW, rev: allOpen(), onRev: noop }, text: [],
    variants: [{ view: MU_VIEW_NOT, rev: allOpen(), onRev: noop }, { view: MU_VIEW_EMPTY, rev: allOpen(), onRev: noop }, { view: F("matchupsView")(MCP_CERT_LAND), rev: allOpen(), onRev: noop }]
      .concat(MU_VIEW_STALE ? [{ view: MU_VIEW_STALE, rev: allOpen(), onRev: noop }] : []).concat(MU_VIEW_PAST ? [{ view: MU_VIEW_PAST, rev: allOpen(), onRev: noop }] : []) },
  MatchesDraft: { props: { view: MU_VIEW, rev: allOpen(), onRev: noop }, text: [],
    variants: [{ view: MU_VIEW_NOT, rev: allOpen(), onRev: noop }, { view: MU_VIEW_EMPTY, rev: allOpen(), onRev: noop }, { view: F("matchupsView")(MCP_CERT_LAND), rev: allOpen(), onRev: noop }]
      .concat(MU_VIEW_STALE ? [{ view: MU_VIEW_STALE, rev: allOpen(), onRev: noop }] : []).concat(MU_VIEW_PAST ? [{ view: MU_VIEW_PAST, rev: allOpen(), onRev: noop }] : []) },
  /* 4D: the pitch view (Classic, then Draft), the season runway (and under reduced motion) and the certainty bar (a call, a coin flip, the second option favoured) */
  /* E-236: the second view's panel, Classic and Draft, from the planted usable block and from the real one */
  SolioPanel: { props: { view: MCP_SOLIO ? F("solioView")(MCP_SOLIO, "classic") : { ok: false, why: "none" }, game: "classic", rev: allOpen(), onRev: noop }, text: ["game"],
    variants: [{ view: MCP_SOLIO ? F("solioView")(MCP_SOLIO, "draft") : { ok: false, why: "none" }, game: "draft", rev: allOpen(), onRev: noop },
      { view: F("solioView")(MCP, "classic"), game: "classic", rev: {}, onRev: noop }] },
  /* 29 Dec 2026: the next gameweek's plan, its three parts, from the shipped block an hour before it was made (so no part has lapsed) */
  NextPlanPanel: { props: { view: F("nextPlanView")(MCP, "classic", NEXT_T), rev: allOpen(), onRev: noop }, text: [],
    variants: [{ view: F("nextPlanView")(MCP, "draft", NEXT_T), rev: allOpen(), onRev: noop }, { view: F("nextPlanView")(MCP, "redraft", NEXT_T), rev: { "df-redraft-board": true }, onRev: noop }] },
  PitchView: { props: { game: "Classic", caption: E235_CLS ? E235_CLS.caption : "", xi: E235_CLS ? E235_CLS.pitch.xi : [], subs: E235_CLS ? E235_CLS.pitch.subs : [] }, text: ["caption"],
    variants: E235_DRV ? [{ game: "Draft", caption: "Draft as is, no signings, " + E235_DRV.formation, xi: E235_DRV.people.xi, subs: E235_DRV.people.subs }] : [] },
  SeasonRunway: { props: { weeks: E235_WEEKS }, text: [], variants: [{ weeks: E235_WEEKS, reduced: true }, { weeks: E235_WEEKS.slice(0, 2) }] },
  SureBar: { props: { entry: CERT_FIX ? CERT_FIX.entries["c-wc-nowfh"] : null }, text: [],
    variants: CERT_FIX ? [{ entry: CERT_FIX.entries["c-wc-nowfh-season"] }, { entry: CERT_FIX.entries["c-armband-" + CERT_GW] }, { entry: CERT_FIX.entries["c-moves-" + CERT_GW], scale: [0.6, 0.75, 0.9, 0.97] }] : [] },
  CalibrationCard: { props: { view: F("calibrationView")(MCP_CERT), testid: "rw-calib" }, text: ["testid"] },
  CalibrationSection: { props: { ui: { mode: "full", tab: "review", open: allOpen(), reveals: {} }, on: ON, mc: MCP_CERT }, text: [],
    variants: [{ ui: uiFor("review", false), on: ON, mc: MCP_CERT }] },
  /* E-238: every reveal open includes "wc-lock", the planning setting that sets a whole-squad first week (wildcard, free hit)
     aside, and with it the dated chip steps (ch-timeline) and the reveal the quick model moves behind (rev-ch-quick). The
     GW15 plan opens with a Free Hit, so the all-open render alone no longer reached them; the variant opens all but the lock. */
  TabChips: { props: { ctx: CTX, ui: uiFor("chips", true), on: ON, plan: PLAN, onConfirm: noop, mc: MCP }, text: [],
    variants: [{ ctx: CTX, ui: { mode: "full", tab: "chips", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) }, on: ON, plan: PLAN, onConfirm: noop, mc: MCP }],
    fuzz: { ctx: CTX, ui: uiFor("chips", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP } },
  /* v110 D0: the two tabs the port adds (D4 Odds, D5 Review), scaffolded by the integration in src/mc_ui.jsx and
     filled by the Build phase. Same props as every tab — ctx, ui, on — plus mc, the ported engine and its blocks.
     Junk in any slot is refused with a TypeError (the contract pass C holds every component to). */
  /* v110 D4, D5 (27 Sep): TabOdds writes prices, so its `on` carries market(gw, team, xg), App's handler; its variant
     has a price of the manager's active in ctx.state.market, which draws the od-active note. The entry form, the
     calculator and the list of his prices are module-level components of their own (OddsCalc and OddsOverrides take no
     hooks, so qa/mc_render.cjs drives their buttons), fed from the baked block's next gameweek. TabReview also renders
     with PRE absent: the path that computes the post-mortem inside the tab. */
  TabOdds: {
    props: { ctx: CTX, ui: uiFor("odds", true), on: { sec: noop, rev: noop, market: noop }, mc: MCP }, text: [],
    variants: [{ ctx: (function () {
      const f = MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; })[0] : null;
      const m = {}; if (f) { m[String(f.gw)] = {}; m[String(f.gw)][f.h] = { xg: 1.5 }; m[String(f.gw)][f.a] = { xg: 1.1 }; }
      const c = Object.assign({}, CTX); c.state = Object.assign({}, CTX.state, { market: m }); return c;
    })(), ui: uiFor("odds", true), on: { sec: noop, rev: noop, market: noop }, mc: MCP }]
  },
  OddsForm: {
    props: { fixtures: MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; }) : [], E: MCP && MCP.E, market: {},
      on: { sec: noop, rev: noop, market: noop } }, text: []
  },
  OddsCalc: {
    props: { fixture: MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; })[0] : null, prices: { h: "1.45", d: "4.60", a: "7.00" },
      E: MCP && MCP.E, market: {}, on: { sec: noop, rev: noop, market: noop }, onDone: noop }, text: [],
    variants: [
      { fixture: MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; })[0] : null, prices: { h: "", d: "", a: "" },
        E: MCP && MCP.E, market: {}, on: { sec: noop, rev: noop, market: noop } },
      { fixture: MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; })[0] : null, prices: { h: "5", d: "5", a: "5" },
        E: MCP && MCP.E, market: {}, on: { sec: noop, rev: noop, market: noop } }
    ]
  },
  OddsOverrides: {
    props: { market: (function () {
      const f = MCP && MCP.MC ? MCP.MC.fixtures.filter(function (x) { return x.gw === MCP.MC.gw.next; })[0] : null;
      const m = {}; if (f) { m[String(f.gw)] = {}; m[String(f.gw)][f.h] = { xg: 1.5 }; m[String(f.gw)][f.a] = { xg: 1.1 }; } return m;
    })(), fixtures: MCP && MCP.MC ? MCP.MC.fixtures : [], E: MCP && MCP.E, on: { sec: noop, rev: noop, market: noop } }, text: [],
    variants: [{ market: {}, fixtures: MCP && MCP.MC ? MCP.MC.fixtures : [], E: MCP && MCP.E, on: { sec: noop, rev: noop, market: noop } }]
  },
  TabReview: {
    props: { ctx: CTX, ui: uiFor("review", true), on: ON, mc: MCP }, text: [],
    variants: [{ ctx: CTX, ui: uiFor("review", true), on: ON, mc: MCP ? { MC: MCP.MC, PLAN: MCP.PLAN, PRE: null, E: MCP.E } : MCP }]
  },
  TabLab: {
    props: { ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: null, storeMode: "local",
      refresh: { busy: false, err: null, okMsg: "", onRefresh: noop, onPair: noop }, mc: MCP },
    text: ["importErr"],
    variants: [{ ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: "that file had no squad in it",
      refresh: { busy: true, err: "400 invalid_request_error", okMsg: "", onRefresh: noop, onPair: noop }, mc: MCP },
      /* iOS 27: the dist build's refresh asks the server for a newer build and offers no Claude call */
      { ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: null,
        refresh: { busy: false, err: null, okMsg: "Nothing newer: this is the latest build.", onRefresh: noop, onPair: noop, dist: true }, mc: MCP },
      /* 4 Dec 2026: the claude.ai viewer without the downloads capability (no button, one line), and with it after a save */
      { ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: null, dl: { mode: "none", msg: "" },
        refresh: { busy: false, err: null, okMsg: "", onRefresh: noop, onPair: noop }, mc: MCP },
      { ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: null, dl: { mode: "viewer", msg: "Saved as mc_state_gw14.json." },
        refresh: { busy: false, err: null, okMsg: "", onRefresh: noop, onPair: noop }, mc: MCP },
      /* E-171: a viewer that offers the Claude Code Remote connector refreshes through the routine */
      { ctx: CTX, ui: uiFor("lab", true), on: ON, state: baseState, onDownload: noop, onCopy: noop, onImport: noop, importErr: null,
        refresh: { busy: false, err: null, okMsg: "", onRefresh: noop, onPair: noop, dist: false, routine: { line: "Scheduled refresh: no run recorded yet.", err: "" } }, mc: MCP }]
  },
  App: { props: {}, text: [] }
};

const missingFix = COMPONENTS.filter(function (n) { return !FIX[n]; });
assert("components-every-component-has-a-valid-props-fixture", missingFix.length === 0, missingFix.join(","));

/* 2 Oct 2026, "up to date at all times": the header says how old the data is on every screen, the tone rises past a day
   and again past three, and the landing card adds one line once the data is a day old. Each threshold driven by moving
   the clock against the snapshot's own fetched_at, never by a typed date. */
{
  const at = Date.parse(CTX.live.fetched_at), mk = function (hours) { return Object.assign({}, CTX, { now: at + hours * 3600000 }); };
  const hdr = function (h) { const r = tryRender("Header", { ctx: mk(h), onRefresh: noop, onMenu: noop, menuOpen: false, busy: false }); return r.ok ? r.html : ""; };
  const ageSpan = function (html) { const m = /<span[^>]*data-testid="data-age"[^>]*>((?:[^<]|&lt;)*)<\/span>/.exec(html); const c = /<span class="([^"]*)" data-testid="data-age"/.exec(html); return m ? { text: m[1], cls: c ? c[1] : "", empty: /class="" data-testid="data-age"/.test(html) } : null; };
  const h0 = ageSpan(hdr(0.5)), h1 = ageSpan(hdr(5)), h2 = ageSpan(hdr(30)), h3 = ageSpan(hdr(100));
  assert("FRESH-the-header-says-how-old-the-data-is-and-the-tone-rises-past-a-day-and-past-three",
    !!h0 && /<1h old|&lt;1h old/.test(h0.text) && !!h1 && /^data 5h old$/.test(h1.text) && !/warnt|out/.test(h1.cls) && !h1.empty && !!h2 && /warnt/.test(h2.cls) && !!h3 && /\bout\b/.test(h3.cls),
    JSON.stringify([h0, h1, h2, h3]));
  const sn = function (h) { const r = tryRender("StaleNote", { ctx: mk(h) }); return r.ok ? r.html : "threw"; };
  const fresh = sn(23), stale = sn(25);
  assert("FRESH-the-landing-adds-one-line-once-the-data-is-a-day-old-and-not-before", fresh === "" && /data-testid="ld-stale"/.test(stale) && /check for new data before acting/.test(stale),
    "at 23h «" + fresh + "» · at 25h «" + stale.slice(0, 120) + "»");
}

// ---------------------------------------------------------------- 5. render helpers

function render(name, props) { return RDS.renderToStaticMarkup(React.createElement(FNS[name], props)); }
function tryRender(name, props) {
  const t0 = Date.now();
  try { return { ok: true, html: render(name, props), ms: Date.now() - t0 }; }
  catch (e) { return { ok: false, err: e, ms: Date.now() - t0 }; }
}
function stripStyle(html) { return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ""); }
function visibleText(html) {
  return stripStyle(html).replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim();
}
function wordsOf(html) { return visibleText(html).split(" ").filter(Boolean).length; }

/* ERRORS.md E-070, closed in v88: MoveList shipped class="" on the captain and vice rows because
   tone was "" for both. Fixed in src/ui.jsx (className={tone || undefined}); the pin that used to
   allow those two strings is gone, so ANY empty class attribute anywhere is now a FAIL. */
function emptyClassOffenders(html) {
  return (stripStyle(html).match(/class=""/g) || []).length;
}

// ---------------------------------------------------------------- 6. pass A — valid props

console.log("");
console.log("--- pass A · valid props, the shipped snapshot ---");

const perComponent = {};
function tally(name) { return perComponent[name] || (perComponent[name] = { a: 0, aFail: 0, b: 0, bFail: 0, c: 0, cFail: 0 }); }
const MS = {};
let knownEmptyClassSeen = 0;

// E-262: the Draft route's six-point line, worked out from the race's rows and the fixture list; where the day's fixtures hold no
// such match the union gets a variant with one opponent renamed to a team expected to lead
const routeOf = function (mc) { const v = F("draftRouteView")(mc), me = mc.MC.draft.me, next = Number(mc.MC.gw.next);
  const top2 = v.rows.filter(function (r) { return !r.mine; }).slice(0, 2).map(function (r) { return r.k; });
  const gm = mc.MC.draft.matches.filter(function (m) { return !m.fin && m.gw >= next && m.gw <= v.end && (m.a === me || m.b === me); });
  return { ok: v.ok, me: me, top2: top2, rest: v.rows.filter(function (r) { return !r.mine; }).slice(2).map(function (r) { return r.k; }), gm: gm, opp: function (m) { return m.a === me ? m.b : m.a; } }; };
const sixN = function (mc) { const r = routeOf(mc); return r.ok ? r.gm.filter(function (m) { return r.top2.indexOf(r.opp(m)) >= 0; }).length : 0; };
// the race is worked out again on every plant, and the first one that really reaches the other state is used: a renamed opponent can
// reorder the two teams expected to lead
const sixPlant = function (live) { const r = routeOf(MCP); if (!r.ok || !r.gm.length || !r.rest.length) return null;
  const plant = function (to, only) { return Object.assign({}, MCP, { MC: Object.assign({}, MCP.MC, { draft: Object.assign({}, MCP.MC.draft, { matches: MCP.MC.draft.matches.map(function (m) {
    if (r.gm.indexOf(m) < 0 || (live ? r.top2.indexOf(r.opp(m)) < 0 : m !== only)) return m;
    return Object.assign({}, m, m.a === r.me ? { b: to } : { a: to }); }) }) }) }); };
  const all = live ? r.rest.map(function (to) { return plant(to, null); }) : [].concat.apply([], r.gm.map(function (g) { return r.top2.map(function (to) { return plant(to, g); }); }));
  return all.filter(function (mc) { return live ? sixN(mc) === 0 : sixN(mc) > 0; })[0] || null; };
if (FIX.TabDraft && MCP && MCP.MC && MCP.E && sixN(MCP) === 0) { const m6 = sixPlant(false);
  if (m6) FIX.TabDraft.variants = (FIX.TabDraft.variants || []).concat([Object.assign({}, FIX.TabDraft.props, { mc: m6 })]); }
COMPONENTS.forEach(function (name) {
  const fx = FIX[name];
  if (!fx) return;
  const c = tally(name);
  const variants = [fx.props].concat(fx.variants || []);
  let union = "";
  variants.forEach(function (p, i) {
    const r = tryRender(name, p);
    MS[name] = (MS[name] || 0) + r.ms;
    c.a++;
    if (!r.ok) { c.aFail++; assert("A-" + name + "-variant-" + i + "-renders-without-throwing", false, r.err && r.err.message); return; }
    union += r.html;
    const clean = stripStyle(r.html);
    const bad = [];
    if (typeof r.html !== "string" || r.html.length === 0) bad.push("empty markup");
    if (/\bundefined\b/.test(clean)) bad.push("undefined");
    if (/\bNaN\b/.test(clean)) bad.push("NaN");
    if (clean.indexOf("[object Object]") >= 0) bad.push("[object Object]");
    const extraEmpty = emptyClassOffenders(r.html);
    knownEmptyClassSeen += extraEmpty;
    if (extraEmpty) bad.push(extraEmpty + " empty class attribute(s)");
    const hex = clean.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    if (hex.length) bad.push("hex " + hex.slice(0, 4).join(","));
    if (bad.length) c.aFail++;
    assert("A-" + name + "-variant-" + i + "-markup-is-clean", bad.length === 0, bad.join(" · "));
  });
  const owned = (OWNED[name] || []).filter(function (id) { return !SSR_UNREACHABLE[id]; });
  if (owned.length) {
    const miss = owned.filter(function (id) { return union.indexOf('data-testid="' + id + '"') < 0; });
    c.a++;
    if (miss.length) c.aFail++;
    assert("A-" + name + "-renders-every-testid-it-owns", miss.length === 0,
      "missing " + miss.join(",") + " of " + owned.length);
  }
  if (VERBOSE) console.log("       " + name + " " + union.length + " chars over " + variants.length + " variant(s)");
});

assert("A-no-component-ships-an-empty-class-attribute-E070", knownEmptyClassSeen === 0,
  knownEmptyClassSeen + " empty class attribute(s) across every pass-A render (E-070 was two, on MoveList's captain and vice rows)");

/* 11 Dec 2026 (E-238) · testids that only some states draw. "Renders every testid it owns" is held over the union of a component's
   variants, and three of those checks went red on the GW15 block because five ids are drawn only in a state the block had left:
   the Out/In grid needs a first week that is a transfer week (GW15 opens with a Free Hit), the Bench Boost now sentence and
   its How-sure reveal need the chip in hand (played in GW14), and the dated chip steps were reached only through a render
   with the premium lock closed. The union rule stays, and the fixtures above now build each state from the block. What is
   new is said outright, per id and in both directions: on the shipped block the id is drawn exactly when the block's own
   state produces it (read from the block, not from the render), it follows that state into the other one (planted when the
   block lacks it, taken away when it has it), and a render judged against the other state's answer is caught. An id whose
   other state cannot be built is named as skipped with its reason, never passed. */
(function () {
  const has = function (html, id) { return html.indexOf('data-testid="' + id + '"') >= 0; };
  const stands = function (mc) { try { return F("landingPlanView")(mc, CTX, { locked: false, overrides: 0 }).state === "solved"; } catch (e) { return false; } };
  const bbDue = function (mc) { try { const B = mc.PLAN.timing && mc.PLAN.timing.bbNow, C = mc.PRE.certainty, e = C && C.hash === mc.PLAN.hash && C.entries ? C.entries["c-bb-now"] : null;
    return !!B && B.ok === true && B.weeks[0].chip === "bboost" && !!e && e.ok === true; } catch (e) { return false; } };
  const bbBest = function (mc) { try { const b = mc.PLAN.horizons.best || {}; return ["gameweek", "month", "season"].some(function (k) { return b[k] === "bbnow"; }); } catch (e) { return false; } };
  const chipWeeks = function (mc) { try { return mc.PLAN.plan.weeks.filter(function (w) { return w && typeof w.chip === "string" && w.chip; }).length; } catch (e) { return 0; } };
  const ledgerN = function (mc) { try { return F("mcLedgerOf")(mc.E, mc.MC).length; } catch (e) { return 0; } };
  const withPlan = function (fn) { const P = JSON.parse(JSON.stringify(MCP.PLAN)); fn(P); return Object.assign({}, MCP, { PLAN: P }); };
  const withLog = function (log) { return Object.assign({}, MCP, { MC: Object.assign({}, MCP.MC, { classic: Object.assign({}, MCP.MC.classic, { transfersLog: log }) }) }); };
  const noBb = function () { return withPlan(function (P) { if (P.timing) delete P.timing.bbNow; }); };
  const wcDue = function (mc) { try { const v = F("solvedPlanView")(mc, Number(CTX.now), { locked: false, overrides: 0 });
    return F("wcNowView")(mc, CTX).ok !== true && !!v && !!v.horizons && (v.horizons.lenses.length > 0 || !!v.horizons.chase) &&
      ["c-wc-now", "c-wc-now-season"].some(function (k) { return F("certaintyEntry")(mc, k) !== null; }); } catch (e) { return false; } };
  const noCalls = function () { const m = noBb(), PR = JSON.parse(JSON.stringify(m.PRE));
    if (PR.certainty && PR.certainty.entries) ["c-wc-now", "c-wc-now-season"].forEach(function (k) { if (PR.certainty.entries[k]) PR.certainty.entries[k].ok = false; });
    return Object.assign({}, m, { PRE: PR }); };
  const chipsOther = function (live) { return withPlan(function (P) { if (live) P.plan.weeks.forEach(function (w) { w.chip = null; }); else P.plan.weeks[P.plan.weeks.length - 1].chip = "wildcard"; }); };
  const PROPS = {
    TabDraft: function (mc) { const p = {}; Object.keys(FIX.TabDraft.props).forEach(function (k) { p[k] = FIX.TabDraft.props[k]; }); p.mc = mc; return p; },
    GwActionCard: function (mc) { return { plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: mc }; },
    TabPlan: function (mc) { return { ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: mc }; },
    TabChips: function (mc) { return { ctx: CTX, ui: { mode: "full", tab: "chips", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) }, on: ON, plan: PLAN, onConfirm: noop, mc: mc }; },
    TabReview: function (mc) { return { ctx: CTX, ui: uiFor("review", true), on: ON, mc: mc }; }
  };
  const GATED = [
    { c: "GwActionCard", id: "ld-moves", why: "the solved plan stands and its first week is a transfer week, not a wildcard or a free hit",
      due: function (mc) { return stands(mc) && movesWeek(mc.PLAN.plan.weeks[0]); },
      other: function (live) { return live ? withPlan(function (P) { P.plan.weeks[0].in = []; P.plan.weeks[0].out = []; }) : MCP_MOVES; } },
    { c: "GwActionCard", id: "ld-why-bbnow", why: "the solved plan stands, it carries a Bench Boost now path and the certainty block an ok c-bb-now entry for it",
      due: function (mc) { return stands(mc) && bbDue(mc); }, other: function (live) { return live ? noBb() : (BBW ? BBW.MBB : null); } },
    // restated 16 Dec 2026 (E-253): the note is drawn wherever a How-sure line is printed inside the horizons reveal. That was
    // Bench Boost now alone; it is now also the wildcard call's own lines, where no Wildcard-now panel carries the call
    { c: "TabPlan", id: "rev-pl-hz-sure", why: "a How-sure line is printed inside the horizons reveal: Bench Boost now as the best of a horizon with its ok entry, or the wildcard call's ok entries where no Wildcard-now panel carries it",
      due: function (mc) { return stands(mc) && ((bbDue(mc) && bbBest(mc)) || wcDue(mc)); }, other: function (live) { return live ? noCalls() : (BBW ? BBW.MBB : null); } },
    { c: "TabChips", id: "ch-timeline", why: "the solved plan stands and plays a chip in one of its weeks",
      due: function (mc) { return stands(mc) && chipWeeks(mc) > 0; }, other: chipsOther },
    { c: "TabChips", id: "rev-ch-quick", why: "the dated chip steps are drawn, so the quick model moves behind a reveal",
      due: function (mc) { return stands(mc) && chipWeeks(mc) > 0; }, other: chipsOther },
    // 22 Dec 2026 (E-262): none of the matches left to GW19 is against a team expected to lead. The rule is worked out here from the
    // race's own rows and the fixture list, never read from the sentence; the other state renames one opponent
    { c: "TabDraft", id: "df-route-six", why: "a Draft match left on the route is against one of the two teams expected to lead",
      due: function (mc) { return sixN(mc) > 0; },
      other: function (live) { return sixPlant(live); } },
    { c: "TabReview", id: "rev-rw-ledger-old", why: "the transfer ledger holds more rows than first paint shows (five)",
      due: function (mc) { return ledgerN(mc) > 5; },
      other: function (live) { const log = (MCP.MC.classic && MCP.MC.classic.transfersLog) || []; if (live) return withLog(log.slice(-5)); if (!log.length) return null;
        let many = []; while (many.length < 6) many = many.concat(log); return withLog(many); } }
  ];
  const rule = function (html, id, due) { return has(html, id) === due; };
  GATED.forEach(function (g) {
    const rl = tryRender(g.c, PROPS[g.c](MCP)), dueL = g.due(MCP);
    assert("A-state-" + g.id + "-is-drawn-on-the-shipped-block-exactly-when-its-state-produces-it", rl.ok && rule(rl.html, g.id, dueL),
      (dueL ? "due" : "not due") + " on this block (" + g.why + ") and " + (rl.ok ? (has(rl.html, g.id) ? "drawn" : "not drawn") : "the render threw " + (rl.err && rl.err.message)));
    let om = null; try { om = g.other(dueL); } catch (e) { om = null; }
    if (!om) { console.log("SKIP A-state-" + g.id + "-follows-its-state — the other state could not be built from this block (" + (dueL ? "nothing to take away" : "nothing to plant it from") + "), so only the shipped block's answer is held"); return; }
    const ro = tryRender(g.c, PROPS[g.c](om)), dueO = g.due(om);
    assert("A-state-" + g.id + "-follows-its-state-into-the-other-one", ro.ok && dueO !== dueL && rule(ro.html, g.id, dueO),
      "the other state (" + (dueL ? "taken away" : "planted") + "): " + (dueO ? "due" : "not due") + " and " + (ro.ok ? (has(ro.html, g.id) ? "drawn" : "not drawn") : "the render threw " + (ro.err && ro.err.message)));
    assert("A-state-mutation-" + g.id + "-judged-against-the-other-state's-answer-is-caught", ro.ok && rl.ok && !rule(ro.html, g.id, dueL) && !rule(rl.html, g.id, dueO), "");
  });
})();

// Part G, on first paint: the landing card is the one screen read before a deadline.
(function () {
  const r = tryRender("GwActionCard", FIX.GwActionCard.props);
  const w = r.ok ? wordsOf(r.html) : 0;
  assert("A-GwActionCard-first-paint-says-something-and-stays-under-the-110-word-gate",
    r.ok && w > 10 && w < 110, r.ok ? w + " visible words" : "threw");
})();

/* v110 D0 · every entry of the app's own TABS table is drawn by a module-level component named for it, that
   component owns the tab's PRIMARY section, and on first paint (ui.open empty) that section is the only one open.
   Read from the assembled file's TABS and PRIMARY, so a tab added to the strip without a panel — or a panel whose
   primary id drifts from the table — is red here, before any browser runs. */
(function () {
  const cap = function (id) { return "Tab" + id.charAt(0).toUpperCase() + id.slice(1); };
  const orphan = APP_TABS.filter(function (t) {
    const name = cap(t.id);
    return !FNS[name] || (OWNED[name] || []).indexOf("sec-" + APP_PRIMARY[t.id]) < 0;
  });
  assert("A-every-TABS-entry-has-a-Tab-component-that-owns-its-PRIMARY-section", APP_TABS.length > 0 && orphan.length === 0,
    APP_TABS.length + " tabs; without a component owning sec-<PRIMARY>: " + (orphan.map(function (t) { return t.id + " → " + cap(t.id) + " / sec-" + APP_PRIMARY[t.id]; }).join(", ") || "none"));
  const firstPaint = {};
  APP_TABS.forEach(function (t) {
    const name = cap(t.id);
    if (!FIX[name] || !FNS[name]) { firstPaint[t.id] = "no fixture"; return; }
    const p = {};
    Object.keys(FIX[name].props).forEach(function (k) { p[k] = FIX[name].props[k]; });
    p.ui = { mode: "full", tab: t.id, open: {}, reveals: {} };
    const r = tryRender(name, p);
    if (!r.ok) { firstPaint[t.id] = "threw " + (r.err && r.err.message); return; }
    const open = []; let m4; const RE = /data-testid="sec-([^"]+)" aria-expanded="true"/g;
    while ((m4 = RE.exec(r.html))) open.push(m4[1]);
    firstPaint[t.id] = open.length === 1 && open[0] === APP_PRIMARY[t.id] ? "ok" : "open [" + open.join("|") + "] expected " + APP_PRIMARY[t.id];
  });
  const badPaint = Object.keys(firstPaint).filter(function (k) { return firstPaint[k] !== "ok"; });
  assert("A-every-tab-first-paint-opens-exactly-its-PRIMARY-section", APP_TABS.length > 0 && badPaint.length === 0,
    badPaint.length ? badPaint.map(function (k) { return k + ": " + firstPaint[k]; }).join("; ") : APP_TABS.length + " tabs, each with exactly its PRIMARY open");
})();

/* ---------------------------------------------------------------- 6a. iOS 27 behaviour items (IOS27-11, -14, -15, -19)

   What a static render can prove about them; the browser proofs are qa/ios.cjs (IOS27-08, -11, -14, -15). Every expectation
   is read from the render or from the function under test, and the browser fields the readout prints are moved by
   giving the suite's window different numbers and reading the same text back (a readout that typed its numbers
   would not follow). */
console.log("");
console.log("--- iOS 27 · the behaviour items ---");
(function () {
  const html = function (name, p) { const r = tryRender(name, p); return r.ok ? r.html : ""; };
  const plainOf = function (h) { return visibleText(h).replace(/&#x27;|&#39;/g, "'"); };

  // IOS27-11 · the header line while a refresh is in flight, and the one status region
  const idle = plainOf(html("Header", FIX.Header.props)), busy = plainOf(html("Header", FIX.Header.variants[1]));
  /* 2 Oct 2026: the idle slot shows the data's age ("5h old"), which replaced the version (now on the Lab's build line). */
  assert("IOS27-11-the-header-status-reads-Refreshing-while-busy-and-the-data-age-otherwise",
    /Refreshing…/.test(busy) && !/Refreshing/.test(idle) && /\b\d+(min|h|d) old\b|<1h old/.test(idle) && !/ old\b/.test(busy),
    "idle «" + idle.slice(0, 90) + "» busy «" + busy.slice(0, 90) + "»");
  // The owner redesign moves the status chips after the header buttons. Preserve the
  // lock-time bank and never substitute live transfer/bank figures after Classic locks.
  const headerContract = function (markup, locked, refreshing) {
    return (markup.match(/data-testid="status"/g) || []).length === 1 &&
      markup.indexOf('data-testid="menu"') >= 0 &&
      markup.indexOf('data-testid="status"') > markup.indexOf('data-testid="menu"') &&
      (locked ? markup.includes("at lock") && !markup.includes("in the bank") && !markup.includes("free transfer")
              : !markup.includes("at lock") && (refreshing || markup.includes("in the bank"))) &&
      markup.includes("Refreshing…") === refreshing;
  };
  const hdr = function (locked, refreshing) {
    return html("Header", Object.assign({}, FIX.Header.props, { locked: locked ? { bank: 10 } : null, busy: refreshing }));
  };
  [false, true].forEach(function (locked) {
    [false, true].forEach(function (refreshing) {
      assert("HDR-redesign-" + (locked ? "locked" : "unlocked") + "-" + (refreshing ? "busy" : "idle"),
        headerContract(hdr(locked, refreshing), locked, refreshing), "single status row after menu, correct bank and refresh state");
    });
  });
  assert("HDR-redesign-mutation-live-bank-substitution-is-rejected",
    !headerContract(hdr(true, false).replace("at lock", "in the bank"), true, false), "mutated lock label");
  assert("HDR-redesign-mutation-duplicate-status-is-rejected",
    !headerContract(hdr(false, false).replace('data-testid="menu"', 'data-testid="status"'), false, false), "mutated status marker");
  const an0 = html("Announcer", FIX.Announcer.props), an1 = html("Announcer", FIX.Announcer.variants[0]);
  const roles = function (h) { return (h.match(/role="status"/g) || []).length; };
  assert("IOS27-11-the-announcer-is-one-role-status-node-empty-until-it-has-something-to-say",
    roles(an0) === 1 && roles(an1) === 1 && /data-testid="announce"[^>]*><\/div>/.test(an0) && new RegExp(">Refreshed, GW" + CTX.nextEvent + " data<").test(an1),
    an0 + " · " + an1);
  const annJunk = html("Announcer", { text: { a: 1 } });
  assert("IOS27-11-a-text-slot-that-is-not-text-is-not-spoken", roles(annJunk) === 1 && />\s*<\/div>/.test(annJunk) && annJunk.indexOf("[object") < 0, annJunk);
  const appShell = html("App", {});
  assert("IOS27-11-the-app-mounts-exactly-one-role-status-region-and-no-other-live-region",
    roles(appShell) === 1 && (appShell.match(/aria-live=/g) || []).length === 0, roles(appShell) + " role=status, " + (appShell.match(/aria-live=/g) || []).length + " aria-live");
  const RM = F("refreshMessage");
  const long = "HTTP 400 " + new Array(200).join("word ");
  const msgs = [RM(long, false, "", 7), RM("x\n\ny   z", false, "", 7), RM(null, false, "Applied 3 updates", 7), RM(null, true, "Nothing newer: …", 7), RM(null, true, "", 7), RM("Could not check for a newer build: " + long, true, "", 7)];
  assert("IOS27-11-every-outcome-message-is-80-characters-or-fewer-and-built-from-the-game-week-it-is-given",
    msgs.every(function (m) { return typeof m === "string" && m.length > 0 && m.length <= 80; }) && /GW7/.test(msgs[2]) && /GW7/.test(msgs[3]) && msgs[1] === "Refresh failed: x y z" &&
      msgs[0].indexOf("Refresh failed: HTTP 400 word") === 0 && msgs[2] === "Refreshed, GW7 data" && RM(null, false, "", 12) === "Refreshed, GW12 data",
    JSON.stringify(msgs.map(function (m) { return m.length + " " + m.slice(0, 40); })));

  // E-137 · the visually-hidden rule must not sit outside the viewport: the widely copied recipe's margin:-1px put the node 1px past the
  // left edge, which the element walk in qa/ios.cjs reads as horizontal overflow on every tab
  const vhRule = /\.vh\{([^}]*)\}/.exec(SRC);
  assert("IOS27-11-the-visually-hidden-rule-clips-to-one-pixel-and-has-no-negative-margin-or-offset-E-137",
    !!vhRule && /(?:^|;)\s*width:1px/.test(vhRule[1]) && /(?:^|;)\s*height:1px/.test(vhRule[1]) && /clip/.test(vhRule[1]) &&
      !/(?:^|;)\s*(?:margin[a-z-]*|top|left|right|bottom|inset[a-z-]*|text-indent)\s*:\s*-/.test(vhRule[1]),
    vhRule ? ".vh{" + vhRule[1] + "}" : "no .vh rule in the style block");

  // IOS27-15 · the readout reads the device it is on
  const RD = F("readDevice"), BT = F("bytesText");
  const rowsOf = function (rows) { const o = {}; rows.forEach(function (r) { o[r[0]] = r[1]; }); return o; };
  const LABELS = ["Window", "Screen", "Pixel ratio", "Safe area", "Display mode", "navigator.standalone", "Storage mode", "Persistent storage", "Storage used",
    "Service worker", "ariaNotify", "Share sheet for files", "storage.persist()", "Contrast", "Reduced motion", "Colour scheme"];
  const bare = rowsOf(RD("local", { persisted: "granted", usage: "12 kB of 4.0 GB" }));
  assert("IOS27-15-the-readout-lists-every-field-and-says-n/a-where-this-window-cannot-answer",
    LABELS.every(function (k) { return typeof bare[k] === "string" && bare[k].length > 0; }) && bare.Window === "n/a" && bare.Screen === "n/a" && bare["Pixel ratio"] === "n/a" &&
      bare["Safe area"] === "n/a" && bare["Service worker"] === "n/a" && bare["navigator.standalone"] === "n/a" && bare["Storage mode"] === "local" &&
      bare["Persistent storage"] === "granted" && bare["Storage used"] === "12 kB of 4.0 GB" && Object.keys(bare).every(function (k) { return !/undefined|NaN|Infinity|\[object/.test(bare[k]); }),
    JSON.stringify(bare));
  const saveWin = global.window, saveNav = global.navigator;
  let moved = {}, again = {};
  try {
    const mm = function (want) { return function (q) { return { matches: want.some(function (w) { return q.indexOf(w) >= 0; }) }; }; };
    global.window = { innerWidth: 391, innerHeight: 702, screen: { width: 393, height: 852 }, devicePixelRatio: 2.5, matchMedia: mm(["display-mode: browser", "prefers-contrast: more", "prefers-color-scheme: dark"]), __PWA__: { sw: "registered" }, __NOW__: NOW };
    Object.defineProperty(globalThis, "navigator", { value: { standalone: false, clipboard: saveNav.clipboard }, configurable: true, writable: true, enumerable: true });
    moved = rowsOf(RD("artifact", { persisted: "not granted", usage: "n/a" }));
    global.window = { innerWidth: 440, innerHeight: 800, screen: { width: 440, height: 956 }, devicePixelRatio: 3, matchMedia: mm(["display-mode: standalone", "prefers-reduced-motion: reduce", "prefers-color-scheme: light"]), __NOW__: NOW };
    Object.defineProperty(globalThis, "navigator", { value: { standalone: true, share: noop, canShare: function () { return true; }, storage: { persist: noop }, clipboard: saveNav.clipboard }, configurable: true, writable: true, enumerable: true });
    again = rowsOf(RD("none", {}));
  } finally { global.window = saveWin; Object.defineProperty(globalThis, "navigator", { value: saveNav, configurable: true, writable: true, enumerable: true }); }
  assert("IOS27-15-the-readout-follows-the-window-it-reads-never-typed-numbers",
    moved.Window === "391×702" && moved.Screen === "393×852" && moved["Pixel ratio"] === "2.5" && /standalone no · fullscreen no · browser yes/.test(moved["Display mode"]) &&
      moved["navigator.standalone"] === "false" && moved["Service worker"] === "registered" && moved.Contrast === "more" && moved["Colour scheme"] === "dark" && moved["Storage mode"] === "artifact" &&
      again.Window === "440×800" && again.Screen === "440×956" && again["Pixel ratio"] === "3" && /standalone yes · fullscreen no · browser no/.test(again["Display mode"]) &&
      again["navigator.standalone"] === "true" && again["Reduced motion"] === "reduce" && again["Colour scheme"] === "light" && again["storage.persist()"] === "yes" && again.ariaNotify === "no" &&
      again["Share sheet for files"] !== "no" && again["Service worker"] === "n/a" && again["Storage mode"] === "none",
    JSON.stringify(moved) + " · " + JSON.stringify(again));
  assert("IOS27-15-a-storage-mode-that-is-not-one-of-the-four-names-reads-n/a",
    [{ a: 1 }, 7, null, undefined, "junk", new Array(1000).join("z")].every(function (m) { return rowsOf(RD(m, {}))["Storage mode"] === "n/a"; }), "");
  assert("IOS27-15-byte-sizes-are-read-as-kB-MB-GB-and-junk-reads-n/a",
    BT(512) === "512 B" && BT(12345) === "12 kB" && BT(5.5e6) === "5.5 MB" && BT(4.2e9) === "4.2 GB" && BT(NaN) === "n/a" && BT(-1) === "n/a" && BT(undefined) === "n/a" && BT("x") === "n/a",
    [BT(512), BT(12345), BT(5.5e6), BT(4.2e9), BT(NaN)].join(","));
  const ro = html("DeviceReadout", FIX.DeviceReadout.props);
  assert("IOS27-15-the-readout-markup-is-a-list-of-labelled-values-with-a-copy-button-and-no-hex",
    LABELS.every(function (k) { return ro.indexOf(">" + k + "<") >= 0; }) && ro.indexOf('data-testid="device-copy"') >= 0 && !/#[0-9a-fA-F]{3,8}\b/.test(stripStyle(ro)), ro.length + " chars");
  const labClosed = html("TabLab", Object.assign({}, FIX.TabLab.props, { ui: { mode: "full", tab: "lab", open: {}, reveals: {} } }));
  const devSec = /data-section="lab-device"[\s\S]{0,400}?aria-expanded="(true|false)"/.exec(labClosed);
  assert("IOS27-15-the-lab-device-section-exists-and-is-closed-on-first-paint",
    !!devSec && devSec[1] === "false" && labClosed.indexOf('data-testid="device-readout"') < 0 && /data-testid="sec-lab-device"/.test(labClosed), devSec ? "aria-expanded " + devSec[1] : "no lab-device section");
  const labOpen = html("TabLab", FIX.TabLab.props);
  assert("IOS27-15-the-lab-device-section-is-listed-after-import-and-carries-the-readout-when-open",
    labOpen.indexOf('data-section="lab-device"') > labOpen.indexOf('data-section="lab-import"') && labOpen.indexOf('data-testid="device-readout"') > labOpen.indexOf('data-section="lab-device"'), "");

  // IOS27-16 (E-138) · the harness counts visible text from a walk over text nodes, never from innerText
  (function () {
    let hs = "";
    try { hs = fs.readFileSync(path.join(ROOT, "qa", "harness.cjs"), "utf8"); } catch (e) { hs = ""; }
    const a = hs.indexOf("async function visibleText(page)"), b = hs.indexOf("async function visibleWords(page)");
    const body = a >= 0 && b > a ? hs.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "") : "";
    assert("IOS27-16-harness-visibleText-walks-text-nodes-and-never-reads-innerText-E-138",
      body.length > 0 && /createTreeWalker/.test(body) && /SHOW_TEXT/.test(body) && /getClientRects/.test(body) && /aria-hidden/.test(body) && /option/.test(body) && !/innerText/.test(body) &&
        /visibleWords/.test(hs.slice(hs.indexOf("module.exports"))),
      body.length ? "innerText " + (/innerText/.test(body) ? "still read" : "not read") + ", walker " + /createTreeWalker/.test(body) : "visibleText not found in qa/harness.cjs");
  })();

  // IOS27-14 · export through the share sheet, import from a file
  const tag = function (h, testid) { const k = h.indexOf('data-testid="' + testid + '"'); if (k < 0) return ""; return h.slice(h.lastIndexOf("<", k), h.indexOf(">", k) + 1); };
  const fileIn = tag(labOpen, "import-file");
  assert("IOS27-14-import-offers-a-file-input-for-json-behind-a-44px-label-button-and-paste-stays",
    /type="file"/.test(fileIn) && /accept="application\/json,\.json"/.test(fileIn) && /<label class="btn filebtn"[^>]*>[\s\S]{0,900}Import from a file/.test(labOpen) && labOpen.indexOf('data-testid="import-text"') >= 0,
    fileIn || "no file input");
  assert("IOS27-14-the-export-button-says-Download-where-there-is-no-share-sheet-and-the-hint-names-Save-to-Files",
    /export-download"[^>]*>[\s\S]{0,900}Download</.test(labOpen) && /Save to Files/.test(plainOf(labOpen)), "");
  // the label follows the platform: with a share sheet for files it says so
  const shareNav = { share: noop, canShare: function () { return true; }, clipboard: saveNav.clipboard };
  let labShare = "", saveFile = global.File;
  try {
    Object.defineProperty(globalThis, "navigator", { value: shareNav, configurable: true, writable: true, enumerable: true });
    global.File = global.File || function File() {};
    labShare = html("TabLab", FIX.TabLab.props);
  } finally { Object.defineProperty(globalThis, "navigator", { value: saveNav, configurable: true, writable: true, enumerable: true }); global.File = saveFile; }
  assert("IOS27-14-with-a-share-sheet-for-files-the-export-button-says-Share-or-save", /export-download"[^>]*>[\s\S]{0,900}Share or save</.test(labShare), labShare ? "label not switched" : "TabLab did not render");
  assert("IOS27-14-the-export-and-file-input-helpers-are-total",
    F("canShareFiles")() === false && F("tryShare")("{}", "mc_state_gw1.json") === null && typeof F("readFileText") === "function", "");

  // IOS27-19 · keyboard hints on the league field and the import box
  const league = tag(html("TabDraft", FIX.TabDraft.props), "draft-league");
  const importBox = tag(labOpen, "import-text");
  assert("IOS27-19-the-league-field-carries-autocapitalize-none-autocorrect-off-spellcheck-false-and-enterkeyhint-done",
    /autoCapitalize="none"|autocapitalize="none"/.test(league) && /autoCorrect="off"|autocorrect="off"/.test(league) && /spellCheck="false"|spellcheck="false"/.test(league) && /enterKeyHint="done"|enterkeyhint="done"/.test(league) && !/inputmode/i.test(league),
    league || "no league input");
  assert("IOS27-19-the-import-box-carries-autocapitalize-none-autocorrect-off-and-spellcheck-false",
    /autocapitalize="none"/i.test(importBox) && /autocorrect="off"/i.test(importBox) && /spellcheck="false"/i.test(importBox), importBox || "no import box");
})();

/* ---------------------------------------------------------------- 6b. v110 §5 D2 — the Classic plan panel

   TabPlan's section plan-solved ports the kit's planHtml and priceWatchHtml (the kit's ui.js 154–182) and is the plan
   tab's PRIMARY. Every expectation below is derived at run time from the PLAN block, its replay, the baked data and
   the ported engine, so a re-solve or a re-bake moves the expectation with the panel (qa/no_frozen.cjs, E-084). The
   renders use first paint (ui.open empty), which opens plan-solved alone, so they stay cheap. Two of the timing
   verdict's branches are not reached by today's numbers, so they are reached by moving the numbers themselves, and
   the replay rule (§6: free transfers, hits and bank from PLAN.replay, never the solver's own week fields) is proved
   by corrupting the solver's fields and reading the screen. */
console.log("");
console.log("--- v110 D2 · the Classic plan panel ---");
(function () {
  const SP = MCP ? MCP.PLAN : null, EN = MCP ? MCP.E : null, MB = MCP ? MCP.MC : null;
  const pl = SP && SP.plan && SP.plan.ok === true && Array.isArray(SP.plan.weeks) && SP.plan.weeks.length ? SP.plan : null;
  const rw = SP && SP.replay && Array.isArray(SP.replay.weeks) ? SP.replay.weeks : [];
  if (!assert("D2-the-PLAN-block-carries-a-solved-plan-and-a-replay-of-every-planned-week",
    !!(pl && EN && MB && rw.length === pl.weeks.length && pl.weeks.every(function (x) { return rw.some(function (r) { return r && r.gw === x.gw; }); })),
    pl ? pl.weeks.length + " planned weeks, " + rw.length + " replayed" : "no solved plan in the PLAN block")) return;
  const w = pl.weeks[0];
  const rOf = function (g) { return rw.filter(function (r) { return r && r.gw === g; })[0] || null; };
  const r0 = rOf(w.gw);
  const nm = function (id) { return EN.P[id] ? EN.P[id].n : "?"; };
  const f0 = function (x) { return String(Math.round(x)); };
  const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  const sgn = function (x) { return (x >= 0 ? "+" : "−") + f1(Math.abs(x)); };
  const cash = function (x) { return "£" + Number(x).toFixed(1) + "m"; };
  const plain = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'")
      .replace(/\s+/g, " ").trim();
  };
  // One part of the panel: the markup from its data-testid to the next of the panel's own markers.
  const MARKS = ["plan-solved", "plan-solved-note", "plan-strip", "plan-horizons", "plan-horizons-verdict", "rev-pl-horizons", "plan-horizons-chase", "plan-horizons-lens", "plan-timing", "plan-xi", "plan-changes", "plan-price", "rev-pl-week", "plan-week-table", "sec-plan-tx"];
  const OPEN_CHANGES = { mode: "full", tab: "plan", open: {}, reveals: { "pl-changes": true } };
  // Cut at tag boundaries: from the "<" of the element carrying the testid to the "<" of the next marked element.
  const raw = function (html, id) {
    const hit = html.indexOf('data-testid="' + id + '"'); if (hit < 0) return "";
    const at = html.lastIndexOf("<", hit);
    let end = html.length;
    MARKS.forEach(function (o) {
      if (o === id) return;
      const k = html.indexOf('data-testid="' + o + '"', hit + 1);
      if (k > hit) { const s = html.lastIndexOf("<", k); if (s > hit && s < end) end = s; }
    });
    return html.slice(at, end);
  };
  const part = function (html, id) { return plain(raw(html, id)); };
  const has = function (html, id) { return html.indexOf('data-testid="' + id + '"') >= 0; };
  const props = function (over) {
    const p = {};
    Object.keys(FIX.TabPlan.props).forEach(function (k) { p[k] = FIX.TabPlan.props[k]; });
    p.ui = { mode: "full", tab: "plan", open: {}, reveals: {} };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; });
    return p;
  };
  const mcWith = function (plan) { return { MC: MB, PLAN: plan, PRE: MCP.PRE, E: EN }; };
  const T = SP.timing || null;
  const okc = function (r) { return !!(r && r.ok === true && isFinite(r.total)); };
  const wc = w.chip === "wildcard";
  const lastGw = pl.weeks[pl.weeks.length - 1].gw;

  const r1 = tryRender("TabPlan", props({}));
  if (!assert("D2-the-plan-tab-first-paint-renders", r1.ok, r1.err && r1.err.message)) return;
  const h1 = r1.html;
  const timingDue = wc && !!T && okc(T.now) && okc(T.later) && okc(T.never);
  const sAt = h1.indexOf('data-testid="sec-plan-solved"'), txAt = h1.indexOf('data-testid="sec-plan-tx"');
  const need1 = ["plan-solved", "plan-strip", "plan-xi"].concat(timingDue ? ["plan-timing"] : []).concat(w.in.length ? ["plan-changes", "rev-pl-changes"] : []);
  assert("D2-first-paint-opens-the-solved-plan-first-and-leaves-transfers-closed-with-the-week-table-behind-a-reveal",
    /data-testid="sec-plan-solved" aria-expanded="true"/.test(h1) && /data-testid="sec-plan-tx" aria-expanded="false"/.test(h1) &&
      sAt >= 0 && txAt > sAt && need1.every(function (id) { return has(h1, id); }) && !has(h1, "plan-week-table") && has(h1, "rev-pl-week"),
    "sec-plan-solved at " + sAt + ", sec-plan-tx at " + txAt + "; " + MARKS.map(function (id) { return id + (has(h1, id) ? " yes" : " no"); }).join(", "));

  // (1) the stat strip, every figure from PLAN, and the game named
  {
    const strip = part(h1, "plan-strip");
    const want = ["Expected points " + f0(pl.total) + " to GW" + lastGw];
    const wcGw = function (r) { const x = (r.weeks || []).filter(function (y) { return y.chip === "wildcard"; })[0]; return x ? x.gw : "—"; };
    // PRV8 (11 Dec 2026): the solver's path that holds the Free Hit while the plan plays it says so
    const fhHeld = pl.weeks.some(function (x) { return x.chip === "freehit"; }) && !((T && T.now && T.now.weeks) || []).some(function (x) { return x.chip === "freehit"; });
    if (pl.managerChoice && T && okc(T.now)) want.push("Solver's best " + f0(T.now.total) + " wildcard GW" + wcGw(T.now) + (fhHeld ? ", Free Hit held" : "") + "; yours " + sgn(pl.total - T.now.total));
    else if (wc && T && okc(T.later)) want.push("Wildcard later " + f0(T.later.total) + " " + sgn(pl.total - T.later.total) + " for playing it now");
    else {
      const nw = (T && okc(T.never) ? T.never : null) || (okc(SP.noWildcard) ? SP.noWildcard : null);
      want.push("Without the wildcard " + (nw ? f0(nw.total) + " the plan is " + sgn(pl.total - nw.total) : "—"));
    }
    want.push("GW" + w.gw + " " + (wc ? "Wildcard" : w.in.length ? w.in.length + " in" + (w.hits > 0 ? " (−" + 4 * w.hits + ")" : "") : "Roll") + " captain " + nm(w.cap));
    const fh = (SP.freeHit || []).filter(function (f) { return f && f.free === true && isFinite(f.gain); }).sort(function (a, b) { return b.gain - a.gain; })[0];
    // E-209: once the plan of record plays the free hit (pipeline/free_hit.py), the strip names its week and what holding it would give up
    const FHT = isFinite(pl.freeHitGw) && T && T.freehit && T.freehit.best && T.freehit.base && T.freehit.month ? T.freehit : null;
    want.push(FHT ? "Free Hit GW" + pl.freeHitGw + " best " + FHT.month.name + " week, " + sgn(FHT.best.total - FHT.base.total) + " on holding it"
      : "Free Hit " + (fh ? "GW" + fh.gw + " " + sgn(fh.gain) + " that week" : "—"));
    const miss = want.filter(function (s) { return strip.indexOf(s) < 0; });
    const lead = part(h1, "plan-solved");
    assert("D2-the-stat-strip-reads-the-plan-total-the-wildcard-case-the-next-action-and-the-free-hit-week-from-PLAN",
      miss.length === 0 && /^Classic\b/.test(lead),
      (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "strip «" + strip + "» · lead «" + lead.slice(0, 90) + "»");
  }

  // (1b) E-179/E-181: under the manager's choice the Plan tab prices it — his plan, the solver's best under the GW13 rule, never —
  //      and names the saved decision. E-291 keeps the search floor distinct from the selected wildcard week.
  if (pl.managerChoice && T && okc(T.now) && okc(T.never)) {
    /* Restated 4 Dec 2026 (Part G): the totals moved behind the closed pl-choice reveal, so the panel is read with it open;
       the head and the verdict stay on first paint (PL-CHOICE below holds which part is where). */
    const rCh = tryRender("TabPlan", props({ ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-choice": true } } }));
    const ch = part(rCh.ok ? rCh.html : "", "plan-choice"), wcAt = function (r) { const x = (r.weeks || []).filter(function (y) { return y.chip === "wildcard"; })[0]; return x ? x.gw : null; };
    const want = ["The plan considers chips from GW13 and schedules Wildcard 1 for GW" + wcAt(pl), "Your plan, wildcard GW" + wcAt(pl) + ": " + f0(pl.total),
      "wildcard GW" + wcAt(T.now) + ": " + f0(T.now.total), "No wildcard to GW" + lastGw + ": " + f0(T.never.total)];
    const miss = want.filter(function (x) { return ch.indexOf(x) < 0; });
    assert("D2-E181-the-choice-panel-prices-the-manager's-GW19-wildcard-against-the-solver's-best-and-never-and-names-the-rules", has(h1, "plan-choice") && miss.length === 0 && /tolerance of about \d+/.test(ch) &&
      /* E-231: the tolerance is the proof gap in points to one decimal, never a positive gap printed as "about 0" */
      (function () { const g = function (r) { return r && isFinite(r.gap) ? r.gap : 0; }, raw = Math.max(g(T.now), g(T.never)) * pl.total, one = Math.ceil(raw * 10 - 1e-9) / 10;
        return ch.indexOf("tolerance of about " + one) >= 0 && !(raw > 1e-9 && /tolerance of about 0(?![.\d])/.test(ch)); })(),
      (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "«" + ch.slice(0, 260) + "»");
  }
  /* PL-CHOICE (4 Dec 2026, Part G: the Plan tab back under the 500-word gate with headroom). The chip-rules panel keeps its
     head and one verdict sentence on first paint; every other sentence it printed (the three totals, the "points count only
     to" caveat, the Free Hit sentence, the pair-search sentence) is behind the closed pl-choice reveal, word for word. One
     predicate reads the closed render, one the opened; mutations: the opened render read as if it were first paint, and the
     opened render checked against a block whose "never" total moved. */
  if (pl.managerChoice && T && okc(T.now) && okc(T.never)) {
    const wcAtC = function (r) { const x = (r.weeks || []).filter(function (y) { return y.chip === "wildcard"; })[0]; return x ? x.gw : null; };
    const FHc = isFinite(pl.freeHitGw) && T.freehit && T.freehit.best && T.freehit.base && T.freehit.month ? T.freehit : null;
    const factsOf = function (S) {
      const p0 = S.plan, T0 = S.timing, F0 = isFinite(p0.freeHitGw) && T0.freehit && T0.freehit.best && T0.freehit.base && T0.freehit.month ? T0.freehit : null;
      const out = ["Your plan, wildcard GW" + wcAtC(p0) + ": " + f0(p0.total) + ".", "The solver's best under the GW13 rule, wildcard GW" + wcAtC(T0.now) + ": " + f0(T0.now.total),
        "No wildcard to GW" + lastGw + ": " + f0(T0.never.total) + ".", "Points count only to GW" + lastGw + ", so a GW" + wcAtC(p0) + " wildcard earns one week."];
      if (F0) out.push("Free Hit GW" + p0.freeHitGw + " (your rule of 30 Nov: the best " + F0.month.name + " week, " + f0(F0.best.total) + " against " + f0(F0.base.total) + " holding it, and a held one is lost at GW" + lastGw + ").");
      if (F0 && F0.pinned === true && isFinite(F0.pairsDistinct) && F0.pairsDistinct > 0) out.push("It and the Bench Boost were searched over " + F0.pairsDistinct + " pairs of weeks.");
      return out;
    };
    const facts = factsOf(SP);
    const closedOk = function (html) { const c = part(html, "plan-choice");
      return /^The plan considers chips from GW13 and schedules Wildcard 1 for GW\d+\./.test(c) && /(costs about [\d.]+ points to GW\d+|level within the tolerance of about [\d.]+ points)/.test(c) &&
        /data-testid="rev-pl-choice" aria-expanded="false"/.test(html) && !has(html, "plan-choice-more") && facts.every(function (f) { return c.indexOf(f) < 0; }); };
    const openOk = function (html, fs) { const m = part(html, "plan-choice"); return /data-testid="rev-pl-choice" aria-expanded="true"/.test(html) && has(html, "plan-choice-more") && fs.every(function (f) { return m.indexOf(f) >= 0; }); };
    const rO = tryRender("TabPlan", props({ ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-choice": true } } }));
    const hO = rO.ok ? rO.html : "";
    const missO = facts.filter(function (f) { return part(hO, "plan-choice").indexOf(f) < 0; });
    assert("PL-CHOICE-the-chip-rules-panel-shows-its-head-and-verdict-on-first-paint-with-the-totals-behind-a-closed-reveal",
      closedOk(h1) && openOk(hO, facts),
      "first paint «" + part(h1, "plan-choice").slice(0, 220) + "» · opened, missing " + (missO.length ? "«" + missO.join("» «") + "»" : "nothing") + " (" + facts.length + " facts, Free Hit " + !!FHc + ")");
    const SPn = JSON.parse(JSON.stringify(SP)); SPn.timing.never.total += 7;
    assert("PL-CHOICE-mutation-the-opened-panel-read-as-first-paint-and-a-moved-total-are-both-caught",
      !closedOk(hO) && !openOk(hO, factsOf(SPn)), "");
  }
  // (1c) E-209: the free hit in its best week of the month is named in the strip, the choice panel and the week table; the
  //      GW19 wildcard plan that still holds it names none of that. One predicate, run by the check and by its mutation.
  {
    const fhShown = function (html, gw, mName) {
      const strip = part(html, "plan-strip"), ch = part(html, "plan-choice"), wt = part(html, "plan-week-table");
      return strip.indexOf("Free Hit GW" + gw + " best " + mName + " week") >= 0 && ch.indexOf("Free Hit GW" + gw + " (your rule of 30 Nov: the best " + mName + " week") >= 0 &&
        /Free Hit: \d+ changes for this week only/.test(wt);
    };
    // restated 4 Dec 2026: the choice panel's Free Hit sentence sits behind the closed pl-choice reveal, so it is opened here
    const uiW = { mode: "full", tab: "plan", open: {}, reveals: { "pl-week": true, "pl-choice": true } };
    if (isFinite(pl.freeHitGw) && T && T.freehit && T.freehit.month && T.latest) {
      const mName = T.freehit.month.name, r = tryRender("TabPlan", props({ mc: mcWith(SP), ui: uiW }));
      assert("E-209-the-plan-tab-names-the-free-hit-week-in-the-strip-the-choice-panel-and-the-week-table", r.ok && fhShown(r.html, pl.freeHitGw, mName),
        r.ok ? "strip «" + part(r.html, "plan-strip").slice(-90) + "» · choice «" + part(r.html, "plan-choice").slice(-200) + "»" : "threw " + (r.err && r.err.message));
      const P4 = JSON.parse(JSON.stringify(SP)); P4.plan = Object.assign({}, P4.timing.latest, { managerChoice: P4.plan.managerChoice, detail: P4.plan.detail }); delete P4.timing.freehit;
      const r4 = tryRender("TabPlan", props({ mc: mcWith(P4), ui: uiW }));
      assert("E-209-mutation-the-GW19-wildcard-plan-still-holding-the-free-hit-names-no-free-hit-week", r4.ok && !fhShown(r4.html, pl.freeHitGw, mName),
        r4.ok ? "strip «" + part(r4.html, "plan-strip").slice(-90) + "»" : "threw " + (r4.err && r4.err.message));
    } else console.log("     E-209 Plan-tab free-hit checks not applicable: the plan of record plays no free hit built by free_hit.py (free hit used, or no week left for it)");
  }
  {
    const rc = tryRender("TabChips", { ctx: CTX, ui: uiFor("chips", true), on: ON, plan: PLAN, onConfirm: noop, mc: MCP });
    const rule = rc.ok ? part(rc.html, "ch-rule") : "";
    // E-291. Exercise active, used and expired states even after the season moves to the second set.
    const end = Date.parse(LIVE.events.find(function (e) { return e.id === 19; }).deadline_time);
    const trial = function (now, spent) {
      const chips = (LIVE.history.chips || []).filter(function (x) { return x.name !== "wildcard"; });
      if (spent) chips.push({ name: "wildcard", event: 17 });
      const live = Object.assign({}, LIVE, { history: Object.assign({}, LIVE.history, { chips: chips }) });
      const state = Object.assign({}, CTX, { live: live, nextEvent: 19, now: now });
      const result = tryRender("TabChips", { ctx: state, ui: uiFor("chips", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP });
      return result.ok ? part(result.html, "ch-rule") : "";
    };
    const before = trial(end - 1, false), after = trial(end, false), spent = trial(end - 1, true);
    assert("D2-E181-the-Chips-tab-shows-the-search-floor-and-the-planned-week-from-MANAGER_CHIPS",
      rc.ok && /Chip plan\s*Search from GW13 · Wildcard 1 /.test(rule) && !/Your rule/.test(rule) &&
      /Chip plan\s*Search from GW13 · Wildcard 1 planned for GW19/.test(before), "«" + rule + "» before «" + before + "»");
    assert("E-291-the-Chips-tab-retires-the-planned-wildcard-at-expiry-or-on-use",
      /Wildcard 1 window closed/.test(after) && /Wildcard 1 played in GW17/.test(spent) && !/planned for/.test(after + spent),
      "expired «" + after + "» used «" + spent + "»");
  }

  // (2) the timing verdict: proved worse only on the objective proof, settled only beyond the tolerance
  let tol = 0;
  if (timingDue) {
    const tim = part(h1, "plan-timing");
    const gap = function (r) { return isFinite(r.gap) ? r.gap : 0; };
    tol = Math.ceil(Math.max(gap(T.now), gap(T.later), gap(T.never)) * pl.total * 10 - 1e-9) / 10;   // rounded up to a tenth, as the app prints it (E-231)
    const bound = function (r) { return isFinite(r.obj) ? r.obj * (1 + gap(r)) : 0; };
    const provedNever = T.now.obj > bound(T.never);
    const edge = T.now.total - T.later.total, clear = edge > tol;
    const cEnd = EN.CFG.classicEnd;
    const lw = (T.later.weeks || []).filter(function (x) { return x && x.chip === "wildcard"; })[0];
    const bad = [];
    if (tim.indexOf("Play it in GW" + w.gw + ": " + f0(T.now.total)) < 0) bad.push("the now case");
    if (!lw || tim.indexOf("best week GW" + lw.gw + ": " + f0(T.later.total)) < 0) bad.push("the later case");
    if (tim.indexOf("Keep it unplayed to GW" + cEnd + ": " + f0(T.never.total)) < 0) bad.push("the never case");
    if (/proved worse/.test(tim) !== provedNever) bad.push("'proved worse' shown " + /proved worse/.test(tim) + " with the proof " + provedNever);
    if (/the week is settled/.test(tim) !== clear) bad.push("'settled' shown " + /the week is settled/.test(tim) + " with an edge of " + f1(edge) + " against " + tol);
    if (/treat the two weeks as level/.test(tim) === clear) bad.push("'level' wording");
    if (tim.indexOf("about " + tol + " points") < 0) bad.push("the tolerance, about " + tol + " points");
    if (!clear) {
      const ev = MB.gw.events.filter(function (e) { return e.id === w.gw; })[0] || {};
      const days = Math.max(0, Math.round((Date.parse(ev.dl) - Date.parse(NOW)) / 864e5));
      const dayText = days > 6 ? "with " + days + " days to the deadline" : "building at the deadline";
      if (tim.indexOf(dayText) < 0) bad.push("the deadline tie-breaker «" + dayText + "»");
      if (r0.ftAfter === r0.ftBefore && r0.ftBefore > 0 && tim.indexOf("your " + r0.ftBefore + " free transfer") < 0) bad.push("the " + r0.ftBefore + " replayed free transfers surviving the chip");
      const tcw = pl.weeks.filter(function (x) { return x.chip === "3xc"; })[0];
      if (tcw && (tim.indexOf(nm(tcw.cap)) < 0 || tim.indexOf("in GW" + tcw.gw) < 0)) bad.push("the Triple Captain week, " + nm(tcw.cap) + " in GW" + tcw.gw);
      if (w.in.length >= 6 && tim.indexOf(w.in.length + " of your fifteen") < 0) bad.push(w.in.length + " of the fifteen changing");
    }
    assert("D2-the-timing-verdict-says-proved-worse-only-on-the-objective-proof-and-settled-only-beyond-the-tolerance", bad.length === 0,
      (bad.length ? "wrong: " + bad.join("; ") + " · " : "") + "tolerance " + tol + ", edge " + f1(edge) + ", never proved " + provedNever + ": «" + tim.slice(0, 260) + "»");

    // the wildcard played as late as the rules allow: one short sentence at first paint with its figures, the reasoning behind a
    // reveal; both absent when the build has no latest plan
    {
      const LT = T.latest, bad2 = [];
      const more = (function () { const r = tryRender("TabPlan", props({ ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-latest": true } } })); return r.ok ? part(r.html, "plan-latest-more") : ""; })();
      if (LT && okc(LT) && LT.constructed === true) {
        const lw2 = (LT.weeks || []).filter(function (x) { return x && x.chip === "wildcard"; })[0];
        const behind = T.now.total - LT.total, wk = lw2 ? lw2.gw : EN.CFG.classicEnd;
        const short = "Played as late as the rules allow, GW" + wk + ": " + f0(LT.total) + (behind > 0 ? ", at most " + f1(behind + tol) + " behind once the tolerance is added." : ", not below the plan above.");
        if (tim.indexOf(short) < 0) bad2.push("the first-paint sentence «" + short + "»");
        if (tim.indexOf("credited with one week") >= 0) bad2.push("the reasoning leaked into first paint");
        if (behind > 0 && more.indexOf(f1(behind) + " below the plan above, so waiting to the end costs at most " + f1(behind + tol) + " points once the proof tolerance of about " + tol + " is added") < 0) bad2.push("the reveal's cost");
        if (LT.reshuffle && isFinite(LT.reshuffle.changes) && more.indexOf("(" + LT.reshuffle.changes + (LT.reshuffle.changes === 1 ? " change" : " changes") + ")") < 0) bad2.push("the reveal's number of changes");
        if (more.indexOf("a floor") < 0 || more.indexOf("credited with one week and none of the weeks after it") < 0) bad2.push("the floor and horizon caveats in the reveal");
        if (/proved worse|the week is settled|treat the two weeks as level/.test(tim.slice(tim.indexOf("Played as late")))) bad2.push("the verdict's own wording leaked into the latest sentence");
      } else if (/Played as late as the rules allow/.test(tim) || more) bad2.push("shown without a latest plan");
      assert("D2-the-timing-note-carries-the-wildcard-played-as-late-as-the-rules-allow-in-one-sentence-with-its-reasoning-behind-a-reveal", bad2.length === 0,
        bad2.length ? "wrong: " + bad2.join("; ") : (LT ? "latest " + f0(LT.total) + " against the plan " + f0(T.now.total) + ", tolerance " + tol : "this plan carries none, and none is shown"));
      const noLatest = (function () { const P2 = JSON.parse(JSON.stringify(SP)); delete P2.timing.latest; const r = tryRender("TabPlan", props({ mc: mcWith(P2) })); return r.ok ? part(r.html, "plan-timing") : "threw"; })();
      assert("D2-mutation-without-a-latest-plan-the-sentence-is-not-shown-and-the-three-cases-still-are", !/Played as late as the rules allow/.test(noLatest) && /Keep it unplayed to GW/.test(noLatest), "«" + noLatest.slice(0, 160) + "»");
      if (LT && okc(LT) && LT.constructed === true) {
        const hi = (function () { const P2 = JSON.parse(JSON.stringify(SP)); P2.timing.latest.total = P2.timing.now.total + 3; const r = tryRender("TabPlan", props({ mc: mcWith(P2) })); return r.ok ? part(r.html, "plan-timing") : "threw"; })();
        const lo = (function () { const P2 = JSON.parse(JSON.stringify(SP)); P2.timing.latest.total = P2.timing.now.total - 40; const r = tryRender("TabPlan", props({ mc: mcWith(P2) })); return r.ok ? part(r.html, "plan-timing") : "threw"; })();
        assert("D2-mutation-a-latest-plan-above-the-plan-is-not-below-it-and-one-forty-points-under-is-at-most-forty-plus-the-tolerance-behind",
          /GW\d+: \d+, not below the plan above\./.test(hi) && new RegExp(", at most " + f1(40 + tol).replace(".", "\\.") + " behind once the tolerance is added").test(lo),
          "above: «" + hi.slice(hi.indexOf("Played as late")).slice(0, 120) + "» · below by 40: «" + lo.slice(lo.indexOf("Played as late")).slice(0, 140) + "»");
      }
    }

    // the branches today's numbers do not reach, reached by moving the numbers
    const mut = function (fn) {
      const P2 = JSON.parse(JSON.stringify(SP)); fn(P2);
      const r = tryRender("TabPlan", props({ mc: mcWith(P2) }));
      return r.ok ? part(r.html, "plan-timing") : "threw " + (r.err && r.err.message);
    };
    const settled = mut(function (P2) {
      ["now", "later", "never"].forEach(function (k) { P2.timing[k].gap = 0.001; });
      P2.timing.later.total = P2.timing.now.total - 25;
    });
    const unproved = mut(function (P2) { P2.timing.never.obj = P2.timing.now.obj; P2.timing.never.gap = 0.05; });
    assert("D2-mutation-an-edge-beyond-the-tolerance-settles-the-week-and-a-never-case-inside-its-bound-is-not-proved",
      /the week is settled/.test(settled) && !/treat the two weeks as level/.test(settled) && !/What tips it/.test(settled) &&
        /still inside the proof tolerance/.test(unproved) && !/proved worse/.test(unproved),
      "edge 25 on gaps of 0.1%: «" + settled.slice(0, 200) + "» · never at the kept objective with a 5% gap: «" + unproved.slice(0, 200) + "»");
  }

  // (3) the next-gameweek eleven: the engine's expected points per player, C and V, the bench in order, the reserve keeper
  {
    const xi = part(h1, "plan-xi");
    const bad = [];
    w.xi.forEach(function (id) {
      const s = nm(id) + " " + f1(EN.ep(EN.P[id], w.gw)) + (id === w.cap ? " C" : id === w.vice ? " V" : "");
      if (xi.indexOf(s) < 0) bad.push(s);
    });
    const benchIds = w.bench.concat(w.gk2 ? [w.gk2] : []);
    benchIds.forEach(function (id) { const s = nm(id) + " " + f1(EN.ep(EN.P[id], w.gw)); if (xi.indexOf(s) < 0) bad.push("bench " + s); });
    const at = benchIds.map(function (id) { return xi.indexOf(nm(id) + " " + f1(EN.ep(EN.P[id], w.gw))); });
    const ordered = at.every(function (v, i) { return v >= 0 && (i === 0 || v > at[i - 1]); });
    assert("D2-the-eleven-prints-the-engine's-expected-points-marks-captain-and-vice-and-keeps-the-bench-order",
      bad.length === 0 && ordered && /Classic/.test(xi) && xi.indexOf("GW" + w.gw) >= 0,
      (bad.length ? "missing «" + bad.join("» «") + "» · " : "") + "bench in order " + ordered + ": «" + xi.slice(0, 240) + "»");
  }

  // (4) the change list: every sale paired with a buy (the pairs sit behind the pl-changes reveal, the bank, the
  //     budget-line warning and the kept free transfers stay on first paint), all read from the replay
  if (w.in.length) {
    const rCh = tryRender("TabPlan", props({ ui: OPEN_CHANGES }));
    const rc = rCh.ok ? raw(rCh.html, "plan-changes") : "", ch = plain(rc), first = part(h1, "plan-changes");
    const bad = [];
    if (!rCh.ok) bad.push("the render with the changes open threw " + (rCh.err && rCh.err.message));
    if (first.indexOf(cash(r0.bank)) < 0) bad.push("the replayed bank is not on first paint");
    if (/budget line/.test(first) !== (r0.bank < 0.35)) bad.push("the budget-line warning is not on first paint");
    if ((raw(h1, "plan-changes").match(/class="row"/g) || []).length !== 0) bad.push("the pair rows are on first paint instead of behind the reveal");
    w.out.concat(w.in).forEach(function (id) { if (ch.indexOf(nm(id)) < 0) bad.push(nm(id)); });
    const rows = (rc.match(/class="row"/g) || []).length;
    if (rows !== w.out.length) bad.push(rows + " pair rows for " + w.out.length + " sales");
    if (ch.indexOf(cash(r0.bank)) < 0) bad.push("the replayed bank " + cash(r0.bank));
    if (/budget line/.test(ch) !== (r0.bank < 0.35)) bad.push("the budget-line warning against a replayed bank of " + cash(r0.bank));
    if (wc && r0.ftAfter === r0.ftBefore && ch.indexOf("Your " + r0.ftBefore + " free transfer") < 0) bad.push("the " + r0.ftBefore + " kept free transfers");
    if (wc && ch.indexOf("GW" + (w.gw + 1)) < 0) bad.push("the week they are kept for, GW" + (w.gw + 1));
    assert("D2-the-change-list-pairs-every-sale-with-a-buy-and-reads-the-bank-and-free-transfers-from-the-replay", bad.length === 0,
      (bad.length ? "wrong: " + bad.join("; ") + " · " : "") + rows + " pairs: «" + ch.slice(0, 220) + "»");
  }

  // §6 proved on the screen: the solver's own ft, hits and bank corrupted, the panel still shows the replay's
  {
    const P3 = JSON.parse(JSON.stringify(SP));
    P3.plan.weeks.forEach(function (x) { x.bank = Math.round((Number(x.bank) + 7.3) * 10) / 10; x.ftBefore = 0; x.hits = 3; x.used = 9; });
    const r = tryRender("TabPlan", props({ mc: mcWith(P3), ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-week": true } } }));
    const all = r.ok ? plain(r.html) : "", wt = r.ok ? part(r.html, "plan-week-table") : "";
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    P3.plan.weeks.forEach(function (x) { if (all.indexOf(cash(x.bank)) >= 0) bad.push("the solver's GW" + x.gw + " bank " + cash(x.bank) + " is on screen"); });
    const hitMarks = (wt.match(/\(−\d+\)/g) || []).length, hitWeeks = rw.filter(function (x) { return x.hits > 0; }).length;
    if (hitMarks !== hitWeeks) bad.push(hitMarks + " hit marks in the week table for " + hitWeeks + " replayed weeks with a hit");
    rw.forEach(function (x) { if (wt.indexOf(x.ftBefore + " free, bank " + cash(x.bank)) < 0) bad.push("GW" + x.gw + " replay «" + x.ftBefore + " free, bank " + cash(x.bank) + "» missing"); });
    assert("D2-free-transfers-hits-and-bank-come-from-the-replay-even-when-the-solver-fields-are-corrupted", bad.length === 0,
      bad.length ? bad.slice(0, 5).join("; ") : rw.length + " replayed weeks shown, no corrupted solver bank or hit on screen");
  }

  // (5) the price watch, from the engine's own priceStress on the replayed bank
  {
    const st = EN.priceStress(w.squad, w.in, w.out, r0.bank, MB.gw.next, EN.CFG.classicEnd, MB.classic.sell);
    const pw = part(h1, "plan-price");
    const bad = [];
    const due = st.risers.length > 0 || st.fallers.length > 0 || st.need > 0;
    if (due !== (pw.length > 0)) bad.push("price watch shown " + (pw.length > 0) + " with " + st.risers.length + " risers, " + st.fallers.length + " fallers, need " + st.need);
    st.risers.forEach(function (i) { const s = nm(i) + " " + Math.round(EN.P[i].press * 100) + "%"; if (pw.indexOf(s) < 0) bad.push("riser «" + s + "»"); });
    st.fallers.forEach(function (i) { if (pw.indexOf(nm(i)) < 0) bad.push("faller " + nm(i)); });
    if (st.need > 0 && pw.indexOf(cash(st.need) + " short") < 0) bad.push("the shortfall " + cash(st.need));
    if (st.need > 0 && st.fix && pw.indexOf(nm(st.fix.out) + " to " + nm(st.fix.inn)) < 0) bad.push("the fix " + nm(st.fix.out) + " to " + nm(st.fix.inn));
    assert("D2-the-price-watch-names-the-engine's-risers-fallers-shortfall-and-fix", bad.length === 0 && (!due || /Classic/.test(pw)),
      (bad.length ? bad.join("; ") + " · " : "") + "«" + pw.slice(0, 240) + "»");
  }

  // (6) the week table, behind a reveal: one row per planned week with its captain and expected points
  {
    const r = tryRender("TabPlan", props({ ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-week": true } } }));
    const rt = r.ok ? raw(r.html, "plan-week-table") : "", wt = plain(rt);
    const rows = (rt.match(/class="row"/g) || []).length;
    const bad = [];
    pl.weeks.forEach(function (x) { if (wt.indexOf(nm(x.cap)) < 0 || wt.indexOf(f1(x.epNet)) < 0) bad.push("GW" + x.gw + " " + nm(x.cap) + " " + f1(x.epNet)); });
    assert("D2-the-week-table-has-one-row-per-planned-week-with-its-captain-and-expected-points", r.ok && rows === pl.weeks.length && bad.length === 0,
      rows + " rows for " + pl.weeks.length + " planned weeks" + (bad.length ? "; missing " + bad.join(", ") : ""));
  }

  // E-221 (the manager, 30 Nov: "hyperfocus on the best 11 and bench order for each discreet gameweek", in both games):
  // every planned week prints its own eleven, the armband and the bench in its stored order with the keeper last; and,
  // recomputed here by brute force over that week's fifteen on that week's expected points, no legal eleven beats the
  // shipped one and the outfield bench runs in expected-points order. Two mutations: a swapped bench and a swapped starter.
  {
    const epW = function (id, g) { const p = EN.P[id]; if (!p) return 0; const v = Number(EN.ep(p, g)); return isFinite(v) ? v : 0; };
    const bestXiEp = function (fifteen, g) {
      const gks = fifteen.filter(function (id) { return EN.P[id] && EN.P[id].p === 1; }), out = fifteen.filter(function (id) { return EN.P[id] && EN.P[id].p !== 1; });
      let best = -Infinity;
      const n = out.length;
      for (let mask = 0; mask < (1 << n); mask++) {
        let c = 0, d = 0, m = 0, f = 0, e = 0;
        for (let i = 0; i < n; i++) if (mask & (1 << i)) { c++; const q = EN.P[out[i]].p; if (q === 2) d++; else if (q === 3) m++; else f++; e += epW(out[i], g); }
        if (c !== 10 || d < 3 || d > 5 || m < 2 || m > 5 || f < 1 || f > 3) continue;
        gks.forEach(function (k) { if (e + epW(k, g) > best) best = e + epW(k, g); });
      }
      return best;
    };
    const inOrd = function (t, xs) { let at = -1; return xs.every(function (x) { const k = t.indexOf(x, at + 1); if (k < 0) return false; at = k; return true; }); };
    const weekRule = function (plan, tamper, judgeBy) {   // judgeBy: the block the lines are judged against (default: the one rendered)
      const r = tryRender("TabPlan", props({ mc: mcWith(plan), ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-week": true } } }));
      if (!r.ok) return ["render threw " + (r.err && r.err.message)];
      let lines = []; let k = -1;
      while ((k = r.html.indexOf('data-testid="plan-week-xi"', k + 1)) >= 0) lines.push(plain(r.html.slice(r.html.lastIndexOf("<", k), r.html.indexOf("</div>", k))));
      if (typeof tamper === "function") lines = tamper(lines);
      const rendered = plan; plan = judgeBy || plan;
      const bad = [];
      if (lines.length !== plan.plan.weeks.length) bad.push(lines.length + " eleven lines for " + plan.plan.weeks.length + " weeks");
      const FX = plan.plan.fixedWeek && isFinite(plan.plan.fixedWeek.gw) ? plan.plan.fixedWeek : null;
      plan.plan.weeks.forEach(function (x) {
        const fixed = !!FX && x.gw >= FX.gw && x.gw <= (isFinite(FX.lastGw) ? FX.lastGw : FX.gw);
        const head = "GW" + x.gw + (fixed ? " (your own team, fixed by your rule)" : "") + " eleven ";
        const t = lines.filter(function (l) { return l.indexOf(head) === 0; })[0] || "";
        if (!t) { bad.push("GW" + x.gw + " has no eleven line" + (fixed ? " marked as his own fixed team" : "")); return; }
        const fifteen = x.xi.concat(x.bench).concat(x.gk2 != null ? [x.gk2] : []);
        const xiSeg = t.slice(head.length, t.indexOf(". ", head.length)), bt = t.slice(t.indexOf("Bench in order:"));
        // the eleven the line prints, read back from the names: in the Bench Boost week it is recomputed, not the stored split
        const shown = x.chip === "bboost" && !fixed ? fifteen.filter(function (id) { return xiSeg.indexOf(nm(id)) >= 0; }) : x.xi;
        if (shown.length !== 11) { bad.push("GW" + x.gw + " prints " + shown.length + " starters"); return; }
        const cnt = [2, 3, 4].map(function (q) { return shown.filter(function (id) { return EN.P[id] && EN.P[id].p === q; }).length; }).join("-");
        if (xiSeg.indexOf(cnt + ":") !== 0) bad.push("GW" + x.gw + " shape is not " + cnt);
        shown.forEach(function (id) { if (xiSeg.indexOf(nm(id)) < 0) bad.push("GW" + x.gw + " misses starter " + nm(id)); });
        const benchShown = fifteen.filter(function (id) { return shown.indexOf(id) < 0 && EN.P[id] && EN.P[id].p !== 1; });
        const gkShown = fifteen.filter(function (id) { return shown.indexOf(id) < 0 && EN.P[id] && EN.P[id].p === 1; });
        const order = x.chip === "bboost" && !fixed ? benchShown.slice().sort(function (a, b) { return epW(b, x.gw) - epW(a, x.gw); }) : x.bench;
        const want = order.map(function (id, i) { return (i + 1) + " " + nm(id); }).concat(gkShown.length ? ["keeper " + nm(gkShown[0])] : []);
        if (!inOrd(bt, want)) bad.push("GW" + x.gw + " bench order is not " + want.join(", "));
        // E-222: the armband is C1 rule 2's, recomputed here: the printed eleven's best unflagged attacker (MID or FWD) on this
        // week's points, the vice the best other unflagged player; a week he fixed keeps his own
        const okP = function (id) { return EN.P[id] && EN.P[id].st === "a"; }, byEp = function (a, b) { return epW(b, x.gw) - epW(a, x.gw); };
        const att = shown.filter(function (id) { return okP(id) && (EN.P[id].p === 3 || EN.P[id].p === 4); }).sort(byEp);
        const capId = fixed ? x.cap : (att[0] != null ? att[0] : shown.filter(okP).sort(byEp)[0]);
        const viceId = fixed ? x.vice : shown.filter(function (id) { return id !== capId && okP(id); }).sort(byEp)[0];
        if (t.indexOf((x.chip === "3xc" ? "Triple Captain " : "Captain ") + nm(capId)) < 0) bad.push("GW" + x.gw + " armband is not " + nm(capId));
        if (viceId != null && t.indexOf("vice " + nm(viceId)) < 0) bad.push("GW" + x.gw + " vice is not " + nm(viceId));
        if (!fixed && EN.P[capId] && EN.P[capId].p <= 2 && att.length) bad.push("GW" + x.gw + " a defender or keeper wears the armband");
        if (fixed) return;   // his own team, as he set it: printed, never re-judged
        // the selection itself: the printed eleven is the best legal one on this week's points, the bench runs in points order,
        // and the armband is on the eleven's best (in the Bench Boost week, the fifteen's best)
        const mine = shown.reduce(function (a, id) { return a + epW(id, x.gw); }, 0), top = bestXiEp(fifteen, x.gw);
        if (mine < top - 0.01) bad.push("GW" + x.gw + " eleven " + mine.toFixed(2) + " below the best legal " + top.toFixed(2));
        for (let i = 1; i < order.length; i++) if (epW(order[i], x.gw) > epW(order[i - 1], x.gw) + 0.01) bad.push("GW" + x.gw + " bench " + nm(order[i]) + " above " + nm(order[i - 1]));
      });
      return bad;
    };
    const b0 = weekRule(SP);
    assert("E-221-every-planned-week-prints-its-best-eleven-armband-and-bench-in-order-and-no-legal-eleven-beats-it", b0.length === 0, b0.slice(0, 6).join(" · "));
    // mutation 1: the bench of the first week whose first two bench places differ in points, swapped
    const iw = pl.weeks.findIndex(function (x) { return x.chip !== "bboost" && !(SP.plan.fixedWeek && x.gw >= SP.plan.fixedWeek.gw && x.gw <= (SP.plan.fixedWeek.lastGw || SP.plan.fixedWeek.gw)) && x.bench.length >= 2 && Math.abs(epW(x.bench[0], x.gw) - epW(x.bench[1], x.gw)) > 0.02; });
    if (iw >= 0) {
      const M1 = JSON.parse(JSON.stringify(SP)), b = M1.plan.weeks[iw].bench, t0 = b[0]; b[0] = b[1]; b[1] = t0;
      assert("E-221-mutation-a-swapped-bench-is-caught", weekRule(M1).length > 0, "");
    }
    // mutation 2: a starter swapped for the best bench player of the same position who scores more that week
    const M2 = JSON.parse(JSON.stringify(SP));
    let swapped = false;
    const FX2 = SP.plan.fixedWeek && isFinite(SP.plan.fixedWeek.gw) ? SP.plan.fixedWeek : null;
    M2.plan.weeks.some(function (x) {
      if (x.chip === "bboost" || (FX2 && x.gw >= FX2.gw && x.gw <= (isFinite(FX2.lastGw) ? FX2.lastGw : FX2.gw))) return false;
      return x.bench.some(function (bid) {
        const q = EN.P[bid] && EN.P[bid].p, sid = x.xi.filter(function (id) { return EN.P[id] && EN.P[id].p === q && epW(id, x.gw) < epW(bid, x.gw) - 0.02; })[0];
        if (sid == null) return false;
        x.xi[x.xi.indexOf(sid)] = bid; x.bench[x.bench.indexOf(bid)] = sid; swapped = true; return true;
      });
    });
    if (!swapped) {   // the stored elevens are already the best: put the first eligible week's top same-position starter on the bench
      const x = M2.plan.weeks.filter(function (y) { return y.chip !== "bboost" && !(FX2 && y.gw >= FX2.gw && y.gw <= (isFinite(FX2.lastGw) ? FX2.lastGw : FX2.gw)); })[0];
      if (x) { const bid = x.bench[0], q = EN.P[bid].p, sid = x.xi.filter(function (id) { return EN.P[id].p === q; }).sort(function (a, b) { return epW(b, x.gw) - epW(a, x.gw); })[0];
        x.xi[x.xi.indexOf(sid)] = bid; x.bench[0] = sid; swapped = epW(sid, x.gw) > epW(bid, x.gw) + 0.01; } }
    assert("E-221-mutation-a-worse-starter-is-caught-by-the-brute-force", weekRule(M2).length > 0, "");
    // E-222 mutation: a line that puts the armband on the eleven's best defender (the solver's rule when he scores most) is caught
    {
      const wk = pl.weeks.filter(function (x) { return x.chip !== "bboost" && !(FX2 && x.gw >= FX2.gw && x.gw <= (isFinite(FX2.lastGw) ? FX2.lastGw : FX2.gw)); })[0];
      const dfn = wk ? wk.xi.filter(function (id) { return EN.P[id] && EN.P[id].p === 2; }).sort(function (a, b) { return epW(b, wk.gw) - epW(a, wk.gw); })[0] : null;
      if (wk && dfn != null) assert("E-222-mutation-a-defender-wearing-the-armband-is-caught",
        weekRule(SP, function (ls) { return ls.map(function (l) { return l.indexOf("GW" + wk.gw + " eleven ") === 0 ? l.replace(/Captain [^,.]+/, "Captain " + nm(dfn)) : l; }); }).length > 0, "");
    }
    if (SP.plan.fixedWeek) { const M3 = JSON.parse(JSON.stringify(SP)); M3.plan.fixedWeek = Object.assign({}, M3.plan.fixedWeek, { gw: 99, lastGw: 99 });
      assert("E-221-mutation-a-fixed-week-judged-as-the-solver's-is-caught", weekRule(M3, null, SP).length > 0 && weekRule(SP).length === 0, ""); }
  }

  // hidden behind one note: the wildcard lock, an Odds override, no solved plan, a first deadline already passed
  {
    const rLock = tryRender("TabPlan", props({ ui: { mode: "full", tab: "plan", open: {}, reveals: { "wc-lock": true } } }));
    const rMkt = tryRender("TabPlan", props({ ctx: CTX_MKT }));
    const rNo = tryRender("TabPlan", props({ mc: MCP_NOPLAN }));
    const ev = MB.gw.events.filter(function (e) { return e.id === w.gw; })[0] || {};
    const late = new Date(Date.parse(ev.dl) + 3600000).toISOString();
    const rLate = tryRender("TabPlan", props({ ctx: F("buildCtx")(LIVE, baseState, late) }));
    const mk = CTX_MKT && CTX_MKT.state && CTX_MKT.state.market ? Object.keys(CTX_MKT.state.market).length : 0;
    const note = function (r) { return r.ok ? part(r.html, "plan-solved-note") : "threw " + (r.err && r.err.message); };
    const hidden = function (r) { return r.ok && has(r.html, "plan-solved-note") && !has(r.html, "plan-strip") && !has(r.html, "plan-xi"); };
    const quick = /quick searches below still work/;
    // E-180: the lock hides a plan that opens with a whole-squad chip; a transfer-week plan stays shown under it
    const lockOk = (w.chip === "wildcard" || w.chip === "freehit") ? hidden(rLock) && /premiums/.test(note(rLock)) && quick.test(note(rLock))
      : rLock.ok && has(rLock.html, "plan-strip") && !has(rLock.html, "plan-solved-note");
    assert("D2-a-planning-setting-the-plan-was-not-solved-on-hides-it-behind-one-note-that-names-the-setting",
      lockOk &&
        mk > 0 && hidden(rMkt) && /Odds tab/.test(note(rMkt)) && quick.test(note(rMkt)),
      "lock «" + note(rLock) + "» · " + mk + " market gameweek(s) in ctx.state «" + note(rMkt) + "»");
    assert("D2-no-solved-plan-or-a-passed-first-deadline-says-so-instead-of-showing-a-plan",
      hidden(rNo) && /not solved for this data/.test(note(rNo)) && hidden(rLate) && /deadline has passed/.test(note(rLate)),
      "no plan «" + note(rNo) + "» · at " + late + " «" + note(rLate) + "»");
  }

  // (1b) The gameweek, the month and the season (the manager's ask of 15 Oct 2026). Every expectation is derived here from
  // PLAN.horizons, the plan's own weeks, the baked months (MC.gw.phases) and the feed's points (MC.classic.gws): no figure is typed.
  {
    const H = SP.horizons || null;
    const sc = function (o) { return !!o && isFinite(o.gameweek) && isFinite(o.month) && isFinite(o.season); };
    const HZ = ["gameweek", "month", "season"];
    const C = H && Array.isArray(H.candidates) ? H.candidates : [];
    const byKey = function (k) { return C.filter(function (c) { return c.key === k; })[0] || null; };
    const shipped = assert("D2-the-PLAN-block-scores-every-solved-plan-by-gameweek-month-and-season-and-names-the-best-for-each",
      !!(H && sc(H.plan) && H.month && isFinite(H.month.start) && isFinite(H.month.stop) && C.length >= 2 && byKey("plan") &&
        C.every(function (c) { return sc(c.score); }) && H.best && HZ.every(function (h) { return !!byKey(H.best[h]); })),
      H ? C.length + " candidates · best " + JSON.stringify(H.best) : "no horizons in the PLAN block");
    if (shipped) {
      const ph = (MB.gw && Array.isArray(MB.gw.phases) ? MB.gw.phases : []).filter(function (x) { return x.start <= w.gw && w.gw <= x.stop; })[0] || null;
      const net = pl.weeks.map(function (x) { return x.epNet; });
      const inM = pl.weeks.filter(function (x) { return ph && x.gw >= ph.start && x.gw <= ph.stop; }).reduce(function (a, x) { return a + x.epNet; }, 0);
      const bank0 = (MB.classic.gws || []).filter(function (g) { return ph && g.gw >= ph.start && g.gw <= ph.stop && g.gw < w.gw; }).reduce(function (a, g) { return a + g.pts - (g.hit || 0); }, 0);
      const near = function (a, b) { return Math.abs(a - b) < 0.011; };
      const pc = byKey("plan").score;
      assert("D2-horizons-the-plan's-scores-are-its-own-weeks-summed-the-month-is-the-feed's-and-the-banked-points-are-the-feed's-less-hits",
        !!ph && H.month.id === ph.id && H.month.start === ph.start && H.month.stop === ph.stop && near(H.plan.gameweek, net[0]) &&
          near(H.plan.season, net.reduce(function (a, b) { return a + b; }, 0)) && near(H.plan.month, inM) && H.month.banked === bank0 &&
          near(pc.gameweek, H.plan.gameweek) && near(pc.month, H.plan.month) && near(pc.season, H.plan.season),
        "month " + JSON.stringify(H.month) + " vs feed " + JSON.stringify(ph) + " · gw " + H.plan.gameweek + "/" + net[0] + " · month " + H.plan.month + "/" + inM.toFixed(2) + " · banked " + H.month.banked + "/" + bank0);
      const badBest = HZ.filter(function (h) { const b = byKey(H.best[h]).score[h]; return C.some(function (c) { return c.score[h] > b + 1e-9; }); });
      assert("D2-horizons-each-best-is-the-highest-of-every-candidate-on-its-own-horizon", badBest.length === 0, badBest.length ? "not the highest on " + badBest.join(",") : JSON.stringify(H.best));
      // the table, three rows, each figure in the same arithmetic as the view
      const banked = H.month.banked, mName = H.month.name, mSpan = H.month.start === H.month.stop ? "GW" + H.month.start : "GW" + H.month.start + "–" + H.month.stop;
      const pS = H.plan.season, pM = banked + H.plan.month, pG = H.plan.gameweek;
      const bg = byKey(H.best.gameweek), bm = byKey(H.best.month), bs = byKey(H.best.season);
      const cost = function (c) { return c.key === "plan" || !(pS - c.score.season > 0.05) ? "none" : "−" + f1(pS - c.score.season) + " to GW" + lastGw; };
      const mGive = bs.key !== "plan" ? pM - (banked + bs.score.month) : 0;
      /* restated 11 Dec 2026 (page review finding 0, PRV0), not loosened: a row's Best is the candidates' best unless Wildcard 1 now
         with the Free Hit (the path the Wildcard-now table prints, worked out here from timing.nowFh's own weeks) is ahead of it;
         beyond H.tol the cell is that path with what it gives up on the other horizons, inside H.tol its figure and "level" */
      const nfT = (function () { const A = SP.plan, B = SP.timing && SP.timing.nowFh, M = H.month;
        if (!B || !Array.isArray(B.weeks) || B.weeks.length !== A.weeks.length || !A.weeks.every(function (x, i) { return B.weeks[i] && B.weeks[i].gw === x.gw && isFinite(B.weeks[i].epNet); })) return null;
        const wa = A.weeks.filter(function (x) { return x.chip === "wildcard"; })[0], wb = B.weeks.filter(function (x) { return x.chip === "wildcard"; })[0];
        if (!wa || !wb || wa.gw === wb.gw) return null;
        const sm = function (f) { return B.weeks.filter(f).reduce(function (a, x) { return a + x.epNet; }, 0); };
        return { gameweek: B.weeks[0].epNet, month: sm(function (x) { return x.gw >= M.start && x.gw <= M.stop; }), season: sm(function () { return true; }) }; })();
      const hzT = isFinite(H.tol) ? H.tol : 0;
      const nfGive = function (hk) { const g = [];
        if (hk !== "gameweek" && pG - nfT.gameweek > 0.05) g.push("−" + f1(pG - nfT.gameweek) + " in GW" + w.gw);
        if (hk !== "season" && pS - nfT.season > 0.05) g.push("−" + f1(pS - nfT.season) + " to GW" + lastGw);
        if (hk !== "month" && pM - (banked + nfT.month) > 0.05) g.push("−" + f1(pM - (banked + nfT.month)) + " in " + mName);
        return g.length ? g.join(", ") : "none"; };
      const cellW = function (candFig, hk, add, fmt, candCost) { if (!nfT) return fmt(candFig) + " " + candCost; const d = add + nfT[hk] - candFig;
        return d > hzT ? fmt(add + nfT[hk]) + " " + nfGive(hk) : d > 0 ? fmt(add + nfT[hk]) + " level" : fmt(candFig) + " " + candCost; };
      const rowsWant = [
        "GW" + w.gw + " " + f1(pG) + " " + cellW(bg.score.gameweek, "gameweek", 0, f1, cost(bg)),
        mName + " (" + mSpan + ") " + f0(pM) + (banked ? " (" + f0(banked) + " banked)" : "") + " " + cellW(banked + bm.score.month, "month", banked, f0, cost(bm)),
        "To GW" + lastGw + " " + f0(pS) + (H.seasonBanked !== null && isFinite(H.seasonBanked) ? " (+" + f0(H.seasonBanked) + " banked)" : "") + " " + cellW(bs.score.season, "season", 0, f0, mGive > 0.05 ? "−" + f1(mGive) + " in " + mName : "none")
      ];
      const tbl = part(h1, "plan-horizons");
      const miss = rowsWant.filter(function (x) { return tbl.indexOf(x) < 0; });
      assert("D2-horizons-the-table-shows-this-gameweek-this-month-and-the-total-to-the-chip-stop-with-the-best-found-and-its-cost",
        has(h1, "plan-horizons") && miss.length === 0 && /^Classic, expected/.test(tbl), (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "«" + tbl.slice(0, 300) + "»");
      const ver = part(h1, "plan-horizons-verdict");
      /* E-239 (C) restated, not loosened: the candidates leave out Wildcard 1 now with the Free Hit (timing.nowFh), the path the
         Wildcard-now table prints on the same tab. Worked out here from its own weeks: where it beats the plan on a horizon by
         more than H.tol the plan is "the best found ... with Wildcard 1 in GW<plan week> (selected plan)" with the margin; within H.tol
         the verdict says level; otherwise the old wording, to the letter. */
      const hzTol = isFinite(H.tol) ? H.tol : 0;
      const nfOf = function (S) { const A = S.plan, B = S.timing && S.timing.nowFh, M = S.horizons && S.horizons.month;
        if (!B || !Array.isArray(B.weeks) || B.weeks.length !== A.weeks.length || !M || !A.weeks.every(function (x, i) { return B.weeks[i] && B.weeks[i].gw === x.gw && isFinite(B.weeks[i].epNet); })) return null;
        const wa = A.weeks.filter(function (x) { return x.chip === "wildcard"; })[0], wb = B.weeks.filter(function (x) { return x.chip === "wildcard"; })[0];
        if (!wa || !wb || wa.gw === wb.gw) return null;
        const sm = function (f) { return B.weeks.filter(f).reduce(function (a, x) { return a + x.epNet; }, 0); };
        return { gameweek: B.weeks[0].epNet, month: sm(function (x) { return x.gw >= M.start && x.gw <= M.stop; }), season: sm(function () { return true; }), wc: wa.gw }; };
      const hzWant = function (S, hzl) { const HH = S.horizons, nf = nfOf(S), out = [], C2 = HH.candidates, bk = function (k) { return C2.filter(function (c) { return c.key === k; })[0]; };
        const b2 = HH.month.banked, rows = [["gameweek", "GW" + S.plan.weeks[0].gw, HH.plan.gameweek, bk(HH.best.gameweek).score.gameweek], ["month", HH.month.name, b2 + HH.plan.month, b2 + bk(HH.best.month).score.month], ["season", "total to GW" + S.plan.weeks[S.plan.weeks.length - 1].gw, HH.plan.season, bk(HH.best.season).score.season]];
        rows.forEach(function (r) { const hk = r[0], what = r[1], mine = r[2], best = r[3], top = bk(HH.best[hk]).key === "plan" || best - mine <= 0.05, d = nf ? nf[hk] - HH.plan[hk] : null;
          out.push(top && d !== null && d > hzl ? "the best found for " + what + " with Wildcard 1 in GW" + nf.wc + " (selected plan). Wildcard 1 now is " + f1(d) + " ahead there"
            : top && d !== null && Math.abs(d) <= hzl ? "level with Wildcard 1 now for " + what : top ? "the best found for " + what : f1(best - mine) + " short of the best " + what); });
        return out; };
      // the C rule as a predicate on any verdict: a horizon Wildcard 1 now beats by more than the tolerance is never called the best found without the rule and the margin
      const cRule = function (S, v) { const nf = nfOf(S), HH = S.horizons, bad = []; if (!nf) return bad;
        [["gameweek", "GW" + S.plan.weeks[0].gw], ["month", HH.month.name], ["season", "total to GW" + S.plan.weeks[S.plan.weeks.length - 1].gw]].forEach(function (r) {
          const d = nf[r[0]] - HH.plan[r[0]], k = v.indexOf("the best found for " + r[1]);
          if (d > hzTol && k >= 0 && v.slice(k).indexOf("the best found for " + r[1] + " with Wildcard 1 in GW" + nf.wc + " (selected plan). Wildcard 1 now is " + f1(d) + " ahead") !== 0) bad.push(r[1] + ": called the best found, Wildcard 1 now " + f1(d) + " ahead");
          if (Math.abs(d) <= hzTol && k >= 0) bad.push(r[1] + ": called the best found, level with Wildcard 1 now"); });
        return bad; };
      const vWant = hzWant(SP, hzTol);
      assert("D2-horizons-the-verdict-says-how-far-the-plan-is-from-each-horizon's-best",
        vWant.every(function (x) { return ver.indexOf(x) >= 0; }) && cRule(SP, ver).length === 0, "want «" + vWant.join("» «") + "» · got «" + ver + "» · " + cRule(SP, ver).join(" · "));
      // E-239 (C) mutation: the old verdict (the candidates alone, "the best found for" each top horizon) is caught wherever Wildcard 1 now is ahead or level
      const shortOld = function (c, what, mine, best) { return c.key === "plan" || best - mine <= 0.05 ? "the best found for " + what : f1(best - mine) + " short of the best " + what; };
      const vOld = "The plan is " + [shortOld(bg, "GW" + w.gw, pG, bg.score.gameweek), shortOld(bm, mName, pM, banked + bm.score.month), shortOld(bs, "total to GW" + lastGw, pS, bs.score.season)].join(", ") + ".";
      const nf0 = nfOf(SP), bites = nf0 && ["gameweek", "month", "season"].some(function (hk) { return Math.abs(nf0[hk] - H.plan[hk]) <= hzTol || nf0[hk] - H.plan[hk] > hzTol; });
      if (bites) assert("E-239-C-mutation-the-old-verdict-calling-the-plan-the-best-found-where-Wildcard-1-now-is-ahead-or-level-is-caught", cRule(SP, vOld).length > 0, vOld);
      else console.log("SKIP E-239-C-mutation-the-old-verdict-calling-the-plan-the-best-found-where-Wildcard-1-now-is-ahead-or-level-is-caught — on this block Wildcard 1 now with the Free Hit is behind the plan beyond the tolerance on every horizon (or absent), so the old wording is the right one");
      // E-239 (C) planted: Wildcard 1 now moved behind the plan in the month (the old wording returns, to the letter) and moved to level there
      if (nf0) {
        const moveMonth = function (delta) { const S = JSON.parse(JSON.stringify(SP)), M = S.horizons.month, ws = S.timing.nowFh.weeks.filter(function (x) { return x.gw >= M.start && x.gw <= M.stop; });
          const cur = ws.reduce(function (a, x) { return a + x.epNet; }, 0), want = S.horizons.plan.month + delta; ws[ws.length - 1].epNet += want - cur; return S; };
        const vOf = function (S) { const r = tryRender("TabPlan", props({ mc: mcWith(S) })); return r.ok ? part(r.html, "plan-horizons-verdict") : "threw"; };
        const Sb = moveMonth(-(hzTol + 1)), Sl = moveMonth(hzTol / 2), vb = vOf(Sb), vl = vOf(Sl);
        assert("E-239-C-planted-Wildcard-1-now-behind-in-the-month-reads-the-best-found-and-level-reads-level",
          vb.indexOf(shortOld(bm, mName, pM, banked + bm.score.month) + (bm.key === "plan" || banked + bm.score.month - pM <= 0.05 ? "," : "")) >= 0 && vb.indexOf("the best found for " + mName + " with") < 0 &&
            vl.indexOf("level with Wildcard 1 now for " + mName) >= 0 && cRule(Sl, vl).length === 0 && cRule(Sb, vb).length === 0, "behind «" + vb + "» · level «" + vl + "»");
      }
      /* PRV0 (11 Dec 2026, page review finding 0): no horizons row prints a Best below a path the Wildcard-now table prints for
         the same weeks (its GW<first> week, its month row plus the month's banked points, its total to the chip stop). The rule
         reads the rendered table's cells and wcNowView, as the tab draws them; the mutation is the old cell (the candidates'
         best alone), asserted only where Wildcard 1 now is ahead of the candidates in the printed precision. */
      {
        const wv = F("wcNowView")(MCP, CTX);
        const cellsOf = function (html) { const r = raw(html, "plan-horizons"), out = [], re = /<span[^>]*>([^<]*)<\/span>/g; let mm; while ((mm = re.exec(r))) out.push(mm[1].replace(/&amp;/g, "&")); return out; };
        const hzRows = function (html) { const c = cellsOf(html), rows = []; for (let i = 4; i + 3 < c.length; i += 4) rows.push({ k: c[i], mine: c[i + 1], best: c[i + 2], cost: c[i + 3] }); return rows; };
        const prv0 = function (rows, W) { if (!W || !W.ok || !W.month || rows.length < 3) return ["no table or no Wildcard-now table"];
          const bad = [], want = [[0, W.rows[0].b, f1], [1, banked + W.month.b, f0], [2, W.cols[0].window, f0]];
          want.forEach(function (x) { const r = rows[x[0]], v = Number(String(r.best).replace("−", "-")), p = Number(x[2](x[1]));
            if (!(v >= p - 1e-9)) bad.push(r.k + ": Best " + r.best + " below Wildcard 1 now's " + x[2](x[1])); });
          return bad; };
        if (wv.ok && wv.month && wv.rows.length && wv.rows[0].gw === w.gw && wv.month.from === pl.weeks.filter(function (x) { return x.gw >= H.month.start; })[0].gw) {
          const R0 = hzRows(h1), b0 = prv0(R0, wv);
          assert("PRV0-no-horizons-row-prints-a-Best-below-the-path-the-Wildcard-now-table-prints-for-the-same-weeks", R0.length >= 3 && b0.length === 0, b0.join(" · ") + " · rows " + JSON.stringify(R0));
          const oldRows = [{ k: R0[0].k, best: f1(bg.score.gameweek) }, { k: R0[1].k, best: f0(banked + bm.score.month) }, { k: R0[2].k, best: f0(bs.score.season) }];
          const nfAhead = [f1(wv.rows[0].b) > f1(bg.score.gameweek), Number(f0(banked + wv.month.b)) > Number(f0(banked + bm.score.month)), Number(f0(wv.cols[0].window)) > Number(f0(bs.score.season))];
          if (Number(f1(wv.rows[0].b)) > Number(f1(bg.score.gameweek)) || nfAhead[1] || nfAhead[2]) assert("PRV0-mutation-the-old-cell-the-candidates'-best-alone-is-caught", prv0(oldRows, wv).length > 0, JSON.stringify(oldRows));
          else console.log("SKIP PRV0-mutation-the-old-cell-the-candidates'-best-alone-is-caught — on this block Wildcard 1 now is not ahead of the candidates' best on any horizon in the printed precision, so the old cell is the right one");
          // the cost cell: a path ahead beyond the tolerance never reads "none" while it gives something up against the plan; inside it reads "level"
          const costOk = function (rows) { return !nfT ? true : [["gameweek", 0, 0], ["month", 1, banked], ["season", 2, 0]].every(function (x) {
            const cand = x[0] === "gameweek" ? bg.score.gameweek : x[0] === "month" ? banked + bm.score.month : bs.score.season, d = x[2] + nfT[x[0]] - cand, r = rows[x[1]];
            return d > hzT ? r.cost === nfGive(x[0]) : d > 0 ? r.cost === "level" : r.cost !== "level"; }); };
          assert("PRV0-the-cost-cell-of-a-Wildcard-now-best-is-what-it-gives-up-and-level-inside-the-tolerance", costOk(R0), JSON.stringify(R0));
          if (nfT && (banked + nfT.month - (banked + bm.score.month) > hzT)) assert("PRV0-mutation-a-Wildcard-now-best-costed-none-is-caught", nfGive("month") === "none" || !costOk(R0.map(function (r, i) { return i === 1 ? Object.assign({}, r, { cost: "none" }) : r; })), nfGive("month"));
          else console.log("SKIP PRV0-mutation-a-Wildcard-now-best-costed-none-is-caught — Wildcard 1 now is not ahead beyond the tolerance in the month on this block");
          // planted: Wildcard 1 now moved behind the candidates in the month (the old cell returns) and level there ("level")
          if (nf0) {
            const moveM = function (delta) { const S = JSON.parse(JSON.stringify(SP)), M = S.horizons.month, ws = S.timing.nowFh.weeks.filter(function (x) { return x.gw >= M.start && x.gw <= M.stop; });
              const cur = ws.reduce(function (a, x) { return a + x.epNet; }, 0), want = bm.score.month + delta; ws[ws.length - 1].epNet += want - cur; return S; };
            const rowsOf = function (S) { const r = tryRender("TabPlan", props({ mc: mcWith(S) })); return r.ok ? hzRows(r.html) : []; };
            const Rb = rowsOf(moveM(-(hzT + 1))), Rl = rowsOf(moveM(hzT / 2)), Ra = rowsOf(moveM(hzT + 1.5));
            assert("PRV0-planted-Wildcard-1-now-behind-ahead-and-level-in-the-month-read-the-candidates'-best-its-own-figure-and-level",
              Rb.length >= 3 && Rb[1].best === f0(banked + bm.score.month) && Rb[1].cost === cost(bm) &&
                Rl.length >= 3 && Rl[1].best === f0(banked + bm.score.month + hzT / 2) && Rl[1].cost === "level" &&
                Ra.length >= 3 && Ra[1].best === f0(banked + bm.score.month + hzT + 1.5) && Ra[1].cost !== "level",
              "behind " + JSON.stringify(Rb[1]) + " · level " + JSON.stringify(Rl[1]) + " · ahead " + JSON.stringify(Ra[1]));
          }
        } else console.log("SKIP PRV0-no-horizons-row-prints-a-Best-below-the-path-the-Wildcard-now-table-prints-for-the-same-weeks — the Wildcard-now table is not drawn for the horizons' weeks on this block (" + (wv.note || "no month") + ")");
      }
      /* PRV3 (11 Dec 2026, page review finding 3): in a chip week the quick-model Transfers and Captain sections say the plan plays
         the chip and that what follows is without it; a transfer week has no such note; and a margin with no runner-up is not
         called a margin over the next plan. The chip is read from PLAN.plan.weeks[0].chip, the field the app reads. */
      {
        const txUi = { mode: "full", tab: "plan", open: { "plan-tx": true, "plan-cap": true }, reveals: {} };
        const secT = function (html, id) { const a = html.indexOf('data-section="' + id + '"'); if (a < 0) return ""; const b = html.indexOf('data-section="', a + 10); return plain(html.slice(a, b < 0 ? html.length : b)); };
        const NM = { freehit: "the Free Hit", wildcard: "Wildcard 1", bboost: "the Bench Boost", "3xc": "the Triple Captain" };
        const txRule = function (S, html) { const b = [], w0 = S.plan.weeks[0], chipW = !!(w0.chip && NM[w0.chip] && Number(w0.gw) === Number(CTX.nextEvent)), tx = secT(html, "plan-tx"), cp = secT(html, "plan-cap");
          const want = chipW ? "The plan plays " + NM[w0.chip] + " this week. These are the moves without it." : "";
          if (chipW && (tx.indexOf(want) < 0 || tx.indexOf(want) > tx.indexOf("Confidence"))) b.push("Transfers has no chip-week note before its figures");
          if (chipW && cp.indexOf("The plan plays " + NM[w0.chip] + " this week") < 0) b.push("Captain has no chip-week note");
          if (!chipW && /The plan plays .* this week/.test(tx + cp)) b.push("a chip-week note in a transfer week");
          const tp0 = (PLAN && PLAN.tp) || null, noAlt = !!(tp0 && tp0.moves && tp0.moves.length && !(tp0.alternatives && tp0.alternatives.length));
          if (tp0 && tp0.moves && tp0.moves.length && (noAlt ? tx.indexOf("Margin, no second plan passes") < 0 || tx.indexOf("Margin over the next plan") >= 0 : tx.indexOf("Margin over the next plan") < 0)) b.push("the margin label does not say whether a second plan passes");
          return b; };
        const rT = tryRender("TabPlan", props({ ui: txUi })), bT = rT.ok ? txRule(SP, rT.html) : ["threw"];
        assert("PRV3-in-a-chip-week-Transfers-and-Captain-say-the-plan-plays-the-chip-and-these-are-without-it", bT.length === 0, bT.join("; ") + " · chip " + w.chip + " · «" + (rT.ok ? secT(rT.html, "plan-tx").slice(0, 260) : "") + "»");
        if (w.chip && NM[w.chip]) {
          const oldTx = rT.ok ? rT.html.replace(/<div class="note" data-testid="plan-tx-chipweek">[^<]*<\/div>/, "").replace(/<div class="note" data-testid="plan-cap-chipweek">[^<]*<\/div>/, "") : "";
          assert("PRV3-mutation-the-old-unframed-sections-are-caught", txRule(SP, oldTx).length > 0, "");
        } else console.log("SKIP PRV3-mutation-the-old-unframed-sections-are-caught — the plan's first week plays no chip on this block; the planted chip week below holds it");
        // planted: the other state of the first week (a transfer week when the block has a chip week, a Free Hit week when it has none)
        const S2 = JSON.parse(JSON.stringify(SP)); S2.plan.weeks[0].chip = w.chip ? null : "freehit";
        const r2 = tryRender("TabPlan", props({ ui: txUi, mc: mcWith(S2) })), b2 = r2.ok ? txRule(S2, r2.html) : ["threw"];
        assert("PRV3-planted-the-other-first-week-renders-by-its-own-rule", b2.length === 0, b2.join("; ") + " · planted chip " + S2.plan.weeks[0].chip);
        const tp0 = PLAN && PLAN.tp;
        if (tp0 && tp0.moves && tp0.moves.length && !(tp0.alternatives && tp0.alternatives.length) && rT.ok) assert("PRV3-mutation-'Margin-over-the-next-plan'-with-no-runner-up-is-caught", txRule(SP, rT.html.replace("Margin, no second plan passes", "Margin over the next plan")).length > 0, "");
        else console.log("SKIP PRV3-mutation-'Margin-over-the-next-plan'-with-no-runner-up-is-caught — the quick model's week has a runner-up (or no move), so the old label is right");
        assert("PRV3-chipWeekNote-is-total-on-junk", [null, undefined, 1, "x", [], {}, { PLAN: {}, PRE: {} }, { PLAN: { plan: { weeks: [7] } }, PRE: {} }].every(function (j) { return F("chipWeekNote")(j, 15) === null; }), "");
      }
      // E-239 (C, finding 28): the Wildcard-now table's month row is labelled from the first week it actually sums
      {
        const wv = F("wcNowView")(MCP, CTX), Mo = SP.horizons.month, inMo = pl.weeks.filter(function (x) { return x.gw >= Mo.start && x.gw <= Mo.stop; });
        if (wv.ok && wv.month && inMo.length) {
          const lab = function (m) { return m.name + ", GW" + m.from + "–" + m.to; }, good = Mo.name + ", GW" + inMo[0].gw + "–" + inMo[inMo.length - 1].gw;
          const labRule = function (label) { return label === good; };
          const tblT = (function () { const r = tryRender("TabPlan", props({})); return r.ok ? visibleText(r.html) : ""; })();
          assert("E-239-C-the-Wildcard-now-month-row-is-labelled-from-the-first-week-it-sums", labRule(lab(wv.month)) && tblT.indexOf(good + " " + wv.month.b.toFixed(1) + " " + wv.month.a.toFixed(1)) >= 0, lab(wv.month) + " want " + good);
          if (Mo.start < inMo[0].gw) assert("E-239-C-mutation-a-label-from-the-month's-start-is-caught", !labRule(Mo.name + ", GW" + Mo.start + "–" + inMo[inMo.length - 1].gw), "");
          else console.log("SKIP E-239-C-mutation-a-label-from-the-month's-start-is-caught — the first planned week is the month's first, so the two labels agree");
        } else console.log("SKIP E-239-C-the-Wildcard-now-month-row-is-labelled-from-the-first-week-it-sums — the Wildcard-now table is not drawn on this block (" + (wv.note || "no month") + ")");
      }
      // E-239 (C): Part M's horizons line under the same rule (partm.cjs --print on this tree), with the old " (the best found)" as its mutation
      {
        const pm = require("child_process").spawnSync(process.execPath, [path.join(ROOT, "pipeline", "partm.cjs"), "--print"], { cwd: ROOT, encoding: "utf8" });
        const line = ((pm.stdout || "").split("\n").filter(function (l) { return l.indexOf("**Gameweek, month and season**") === 0; })[0] || "");
        const nfP = nfOf(SP), mText = function (t) { const k = t.indexOf(mName + " ("); return k < 0 ? "" : t.slice(k, t.indexOf(" · ", k) < 0 ? t.length : t.indexOf(" · ", k)); };
        const pmRule = function (t) { if (!nfP) return true; const d = nfP.month - H.plan.month, m = mText(t);
          return d > hzTol ? m.indexOf("(the best found)") < 0 && (m.indexOf("(the best found") < 0 || (m.indexOf("with Wildcard 1 in GW" + nfP.wc + " (selected plan)") >= 0 && m.indexOf(f1(d) + " more") >= 0))
            : Math.abs(d) <= hzTol ? m.indexOf("(the best found") < 0 && m.indexOf("level with Wildcard 1 now") >= 0 : true; };
        assert("E-239-C-Part-M-does-not-call-the-plan-the-best-found-for-the-month-without-the-rule-and-the-margin", line.length > 0 && pmRule(line) && line.indexOf("(your rule)") < 0, mText(line));
        const partmSrc = require("fs").readFileSync(path.join(ROOT, "pipeline", "partm.cjs"), "utf8");
        assert("E-291-Part-M-and-its-source-do-not-call-the-GW19-wildcard-your-rule",
          line.indexOf("(your rule)") < 0 && partmSrc.indexOf("(your rule)") < 0 && partmSrc.indexOf("(selected plan)") >= 0, mText(line));
        assert("E-291-mutation-Part-M-calling-the-GW19-wildcard-your-rule-is-caught",
          partmSrc.replace("(selected plan)", "(your rule)").indexOf("(your rule)") >= 0 && partmSrc.indexOf("(your rule)") < 0, "");
        const dM = nfP ? nfP.month - H.plan.month : null;
        if (dM !== null && (dM > hzTol || Math.abs(dM) <= hzTol)) assert("E-239-C-mutation-Part-M's-old-month-wording-is-caught", !pmRule(line.replace(/\(the best found with Wildcard 1[^)]*\)[^)]*\)|\(level with Wildcard 1 now[^)]*\)/, "(the best found)")), "");
        else console.log("SKIP E-239-C-mutation-Part-M's-old-month-wording-is-caught — Wildcard 1 now is behind the plan in the month on this block, so the old wording stands");
      }
      // moved: a month-best plan that gains and costs nothing measurable is a free choice; one that costs more than the tolerance keeps the balance
      // E-181: a candidate whose wildcard week differs from the manager's chosen one is never a free choice, so the free/dear
      // pair is built on one that keeps his wildcard week (or plays none); the other kind is held by its own assertion below
      const planWc = (pl.weeks.filter(function (x) { return x.chip === "wildcard"; })[0] || {}).gw;
      const breaks = function (c) { return !!pl.managerChoice && (c.chips || []).some(function (x) { return x.chip === "wildcard" && x.gw !== planWc; }); };
      const other = C.filter(function (c) { return c.key !== "plan" && !breaks(c); })[0] || C.filter(function (c) { return c.key !== "plan"; })[0];
      const rival = C.filter(function (c) { return c.key !== "plan" && breaks(c); })[0];
      if (rival) {
        const P4 = JSON.parse(JSON.stringify(SP)), H4 = P4.horizons, c4 = H4.candidates.filter(function (c) { return c.key === rival.key; })[0];
        c4.score.month = H4.plan.month + 3; c4.score.season = H4.plan.season; H4.best.month = rival.key;
        const r4 = tryRender("TabPlan", props({ mc: mcWith(P4), ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-horizons": true } } }));
        const v4 = r4.ok ? part(r4.html, "plan-horizons-verdict") : "", c4t = r4.ok ? part(r4.html, "plan-horizons-chase") : "";
        assert("D2-E181-a-horizon-best-that-moves-the-planned-wildcard-week-is-never-called-free-and-names-the-change",
          r4.ok && !/chasing [^;]*\(\+3\.0\)[^;]*free choice/.test(v4) && /compared with GW\d+ in the plan/.test(c4t),
          "verdict «" + v4.slice(0, 200) + "» · behind the reveal «" + c4t.slice(0, 200) + "»");
      }
      const withBest = function (gain, costPts) {
        const P2 = JSON.parse(JSON.stringify(SP)), H2 = P2.horizons, c2 = H2.candidates.filter(function (c) { return c.key === other.key; })[0];
        c2.score.month = H2.plan.month + gain; c2.score.season = H2.plan.season - costPts; H2.best.month = other.key; return P2;
      };
      const tolv = isFinite(H.tol) ? H.tol : 0;
      const OPEN_H = { mode: "full", tab: "plan", open: {}, reveals: { "pl-horizons": true } };
      const rFree = tryRender("TabPlan", props({ mc: mcWith(withBest(3, Math.max(0, tolv / 2))) }));
      const rDear = tryRender("TabPlan", props({ mc: mcWith(withBest(3, tolv + 6)) }));
      const rDearO = tryRender("TabPlan", props({ mc: mcWith(withBest(3, tolv + 6)), ui: OPEN_H }));
      const vFree = rFree.ok ? part(rFree.html, "plan-horizons-verdict") : "", vDear = rDear.ok ? part(rDear.html, "plan-horizons-verdict") : "";
      const cDear = rDearO.ok ? part(rDearO.html, "plan-horizons-chase") : "";
      // the free choice is said on first paint; the costly chase is priced in the table and explained behind the reveal, never on first paint
      assert("D2-horizons-moved-a-free-month-best-is-called-a-free-choice-and-a-costly-one-keeps-the-balance-behind-the-reveal",
        /chasing [^;]*\(\+3\.0\)[^;]*free choice/.test(vFree) && !/chasing [^;]*\(\+3\.0\)/.test(vDear) && rDear.ok && !has(rDear.html, "plan-horizons-chase") && has(rDear.html, "rev-pl-horizons") &&
          /^Why the plan keeps the balance: chasing [^;]*would add 3\.0 there(, but it plays the wildcard| and take [\d.]+ off the total to GW\d+)/.test(cDear),
        "free «" + vFree.slice(0, 240) + "» · dear «" + vDear.slice(0, 240) + "» · behind the reveal «" + cDear.slice(0, 240) + "»");
      const P3 = JSON.parse(JSON.stringify(SP)); P3.horizons = null;
      const rNone = tryRender("TabPlan", props({ mc: mcWith(P3) }));
      assert("D2-horizons-moved-a-build-without-the-lenses-shows-no-table-and-the-rest-of-the-plan-still-renders",
        rNone.ok && !has(rNone.html, "plan-horizons") && has(rNone.html, "plan-strip") && has(rNone.html, "plan-xi"), rNone.ok ? "rendered" : String(rNone.err && rNone.err.message));
    }
  }

  // Part G, measured here on the component alone (the browser gate in smoke.cjs adds the header and the tab strip)
  {
    const words = wordsOf(h1);
    assert("D2-the-plan-tab-first-paint-stays-under-the-500-word-gate-on-the-component-alone", words > 0 && words < 500, words + " visible words");
  }
})();

/* ---------------------------------------------------------------- 6c. v110 §5 D3 — the Draft tab

   TabDraft ports the kit's vDraft, claimSheetHtml, draftPlanHtml, contestHtml and tradesHtml (the kit's ui.js 199–279).
   df-claims ("Claims to lodge, in this order") is the draft tab's PRIMARY; df-waivers stays, closed, as "Quick check:
   the app's own claim search". Every expectation below is derived at run time from PRE.claims, PRE.trades, PLAN.draft,
   PLAN.draftIfTaken, the baked block MC and the ported engine E, so a rebuild moves the expectation with the panel
   (qa/no_frozen.cjs, E-084). The branches today's data does not reach — waivers settled, a player locked, a trade
   across positions, a re-draft moved — are reached by moving the data itself. */
console.log("");
console.log("--- v110 D3 · the Draft tab ---");
(function () {
  const EN = MCP ? MCP.E : null, MB = MCP ? MCP.MC : null, PR = MCP ? MCP.PRE : null, SP = MCP ? MCP.PLAN : null;
  const C = PR && PR.claims && Array.isArray(PR.claims.sheet) && PR.claims.sheet.length ? PR.claims : null;
  if (!assert("D3-the-precomputed-block-carries-a-claims-sheet-and-trades-and-the-plan-a-solved-Draft-roster",
    !!(EN && MB && C && PR.trades && Array.isArray(PR.trades.ask) && Array.isArray(PR.trades.both) && SP && SP.draft && SP.draft.ok === true),
    C ? C.sheet.length + " claims, " + (PR.trades ? PR.trades.both.length + " both-gain and " + PR.trades.ask.length + " ask trades" : "no trades") +
      ", PLAN.draft " + (SP && SP.draft ? SP.draft.ok : "missing") : "no claims sheet in PRE")) return;
  const nm = function (id) { return EN.P[id] ? EN.P[id].n : "?"; };
  const pos = function (id) { return EN.P[id] ? EN.POS[EN.P[id].p] : "?"; };
  const f0 = function (x) { return String(Math.round(x)); };
  const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  const sgn = function (x) { return (x >= 0 ? "+" : "−") + f1(Math.abs(x)); };
  const pct = function (x) { return Math.round(x * 100) + "%"; };
  const ordn = function (n) { const m = n % 100; return n + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"); };
  // SAST, computed here rather than borrowed from the app, so the two can disagree
  const sastDay = function (iso) {
    const t = Date.parse(iso); if (!isFinite(t)) return "";
    const d = new Date(t + 2 * 3600000);
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()] + " " + d.getUTCDate() + " " +
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " +
      String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
  };
  const plain = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'")
      .replace(/\s+/g, " ").trim();
  };
  const MARKS = ["sec-df-assault", "df-assault", "df-assault-none", "df-assault-stale", "df-assault-tonight", "df-assault-fifteen", "df-assault-values", "rev-df-assault-weekly", "df-assault-weekly",
    "rev-df-assault-h2h", "df-assault-h2h", "rev-df-assault-trades", "df-assault-trades", "sec-df-claims", "df-claims", "df-horizon", "df-phase", "df-claims-note", "df-sheet", "df-strip", "rev-df-how", "df-how-body", "df-claims-why", "df-stress", "rev-df-orderings", "df-orderings-list", "df-signnow", "df-nextrun", "df-held", "df-signnow-closed",
    "rev-df-rivals", "df-rivals-list", "sec-df-solved", "df-solved", "df-solved-note", "sec-df-waivers", "sec-df-pool", "df-pool-horizon", "rev-df-pool-app", "df-pool-app",
    "sec-df-trades", "df-trades", "df-trades-note", "sec-df-h2h"];
  const raw = function (html, id) {
    const hit = html.indexOf('data-testid="' + id + '"'); if (hit < 0) return "";
    const at = html.lastIndexOf("<", hit);
    let end = html.length;
    MARKS.forEach(function (o) {
      if (o === id) return;
      const k = html.indexOf('data-testid="' + o + '"', hit + 1);
      if (k > hit) { const s = html.lastIndexOf("<", k); if (s > hit && s < end) end = s; }
    });
    return html.slice(at, end);
  };
  const part = function (html, id) { return plain(raw(html, id)); };
  const has = function (html, id) { return html.indexOf('data-testid="' + id + '"') >= 0; };
  const inOrder = function (text, pieces) { let at = -1; return pieces.every(function (s) { const k = text.indexOf(s, at + 1); if (k < 0) return false; at = k; return true; }); };
  const props = function (over) {
    const p = {};
    Object.keys(FIX.TabDraft.props).forEach(function (k) { p[k] = FIX.TabDraft.props[k]; });
    // E-217: the claims sheet is second now, one tap away, so its own rules read it opened; first paint is read with nothing opened
    p.ui = { mode: "full", tab: "draft", open: { "df-claims": true }, reveals: {} };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; });
    return p;
  };
  // E-217: df-claims used to be the primary panel, open unless closed; it is second now, so these rules open it as before
  const uiOpen = function (open, reveals) { return { mode: "full", tab: "draft", open: Object.assign({ "df-claims": true }, open || {}), reveals: reveals || {} }; };
  // a moved copy of the baked block, with its own engine, for the branches today's data does not reach
  const moved = function (fn) { const M2 = JSON.parse(JSON.stringify(MB)); fn(M2); return { MC: M2, PLAN: SP, PRE: PR, E: MCB.MCEngine.create(M2) }; };
  const next = MB.gw.next, rd = MB.draft.league.redraft, hz = rd.fromGw - 1;

  // first paint: the claims sheet alone, the app's own search kept, closed and retitled
  const r0 = tryRender("TabDraft", props({ ui: { mode: "full", tab: "draft", open: {}, reveals: {} } }));
  if (!assert("D3-the-draft-tab-first-paint-renders", r0.ok, r0.err && r0.err.message)) return;
  const h0 = r0.html, r1 = tryRender("TabDraft", props({})), h1 = r1.ok ? r1.html : "";
  {
    /* E-217 (30 Nov 2026, the manager's "full on assault"): the Draft tab opens on the full assault, which leads with tonight's
       claim, and the claims sheet follows it, one tap away. Restated as rules, never loosened (E-193): the primary panel is
       df-assault and is the only one open; when the build carries the assault it names tonight's step (the claims sheet's own
       first instruction); df-claims comes straight after it, closed; opened, df-claims still draws the whole sheet; and the
       app's own search stays closed, after it, titled as a quick check. */
    const need = ["df-claims", "df-horizon", "df-phase", "df-sheet", "df-strip", "rev-df-how", "rev-df-orderings", "rev-df-rivals"];
    const rC = tryRender("TabDraft", props({ ui: uiOpen({ "df-claims": true }) })), hC = rC.ok ? rC.html : "";
    const aAt = h0.indexOf('data-testid="sec-df-assault"'), cAt = h0.indexOf('data-testid="sec-df-claims"'), wAt = h0.indexOf('data-testid="sec-df-waivers"');
    const title = wAt >= 0 ? plain(h0.slice(h0.lastIndexOf("<", wAt), h0.indexOf("</button>", wAt))) : "";
    const secsBetween = aAt >= 0 && cAt > aAt ? (h0.slice(aAt + 10, cAt).match(/data-testid="sec-/g) || []).length : -1;
    const dcv0 = F("draftClaimsView")(MCP, CTX.now, 0), tonightOk = !has(h0, "df-assault") || !(dcv0.act || dcv0.line) || part(h0, "df-assault-tonight").indexOf((dcv0.act || dcv0.line).slice(0, 30)) >= 0;
    assert("D3-E217-first-paint-opens-the-full-assault-with-tonight's-claim-then-the-claims-sheet-and-keeps-the-app's-own-search-closed",
      APP_PRIMARY.draft === "df-assault" && /data-testid="sec-df-assault" aria-expanded="true"/.test(h0) && (has(h0, "df-assault") || has(h0, "df-assault-none") || has(h0, "df-assault-stale")) &&
        /data-testid="sec-df-claims" aria-expanded="false"/.test(h0) && secsBetween === 0 && tonightOk &&
        /data-testid="sec-df-waivers" aria-expanded="false"/.test(h0) && /data-testid="sec-df-solved" aria-expanded="false"/.test(h0) && /data-testid="sec-df-trades" aria-expanded="false"/.test(h0) &&
        wAt > cAt && title === "Quick check: the app's own claim search" && rC.ok && need.every(function (id) { return has(hC, id); }) &&
        /data-testid="rev-df-orderings" aria-expanded="false"/.test(hC) && /data-testid="rev-df-rivals" aria-expanded="false"/.test(hC) && !has(hC, "df-orderings-list") &&
        /data-testid="rev-df-how" aria-expanded="false"/.test(hC) && !has(hC, "df-how-body") && !has(hC, "df-stress"),
      "PRIMARY.draft " + APP_PRIMARY.draft + "; sections between assault and claims " + secsBetween + "; tonight " + tonightOk + "; df-waivers title «" + title + "»; " + need.map(function (id) { return id + (has(hC, id) ? " yes" : " no"); }).join(", "));
  }

  // the Draft horizon, read from the league's own draft settings
  {
    const line = part(h1, "df-horizon");
    const want = "Draft horizon GW" + hz + ": the league re-drafts " + sastDay(rd.at) + " SAST, effective GW" + rd.fromGw;
    const mv = moved(function (M2) { M2.draft.league.redraft.fromGw = rd.fromGw + 4; M2.draft.league.redraft.at = new Date(Date.parse(rd.at) + 28 * 864e5).toISOString(); });
    const r2 = tryRender("TabDraft", props({ mc: mv }));
    const line2 = r2.ok ? part(r2.html, "df-horizon") : "threw " + (r2.err && r2.err.message);
    const want2 = "Draft horizon GW" + (hz + 4) + ": the league re-drafts " + sastDay(mv.MC.draft.league.redraft.at) + " SAST, effective GW" + (rd.fromGw + 4);
    assert("D3-the-horizon-line-reads-the-re-draft-from-the-league-settings-and-follows-it-when-it-moves",
      line.indexOf(want) >= 0 && /Draft/.test(line) && line2.indexOf(want2) >= 0,
      "«" + line + "» · moved four gameweeks and 28 days: «" + line2 + "»");
  }

  // the waiver phase: the full order, my place, the settle time and what happens either side of it
  const order = EN.waiverOrder(), me = MB.draft.me, ev = MB.draft.events[String(next)];
  {
    const ph = part(h1, "df-phase");
    const bad = [];
    if (!inOrder(ph, order.map(function (t, i) { return (i + 1) + ". " + t; }))) bad.push("the full order, in order");
    if (ph.indexOf("You are " + ordn(order.indexOf(me) + 1) + " of " + order.length) < 0) bad.push("your place, " + ordn(order.indexOf(me) + 1) + " of " + order.length);
    if (ph.indexOf("settle " + sastDay(ev.wv) + " SAST") < 0) bad.push("the settle time " + sastDay(ev.wv) + " SAST");
    if (!/every move is a claim/.test(ph)) bad.push("before it every move is a claim");
    if (ph.indexOf("signed instantly until the GW" + next + " deadline, " + sastDay(ev.dl) + " SAST") < 0) bad.push("instant signings until the GW" + next + " deadline " + sastDay(ev.dl));
    assert("D3-the-waiver-paragraph-names-the-full-order-your-place-and-the-settle-time-in-SAST", MB.draft.waiversProcessed === false && bad.length === 0,
      (bad.length ? "missing " + bad.join("; ") + " · " : "") + "«" + ph.slice(0, 260) + "»");
  }
  // moved: the order is read from waiver_pick, never re-derived from the table (Part N2) — today the two agree, so the
  // first and last picks are swapped while the table stays as it is, and the paragraph must follow the picks
  {
    const first = order[0], last = order[order.length - 1];
    const mv = moved(function (M2) {
      const a = M2.draft.entries.filter(function (e) { return e.name === first; })[0], b = M2.draft.entries.filter(function (e) { return e.name === last; })[0];
      const w = a.waiver; a.waiver = b.waiver; b.waiver = w;
    });
    const o2 = mv.E.waiverOrder();
    const byTable = MB.draft.standings.slice().sort(function (x, y) { return y.rank - x.rank; }).map(function (x) { return x.name; });
    const r2 = tryRender("TabDraft", props({ mc: mv }));
    const ph2 = r2.ok ? part(r2.html, "df-phase") : "threw " + (r2.err && r2.err.message);
    const me2 = o2.indexOf(me) + 1;
    assert("D3-moved-the-waiver-order-follows-waiver_pick-and-not-the-table",
      r2.ok && o2[0] === last && o2[o2.length - 1] === first && o2.join("|") !== byTable.join("|") &&
        inOrder(ph2, o2.map(function (t, i) { return (i + 1) + ". " + t; })) && ph2.indexOf("You are " + ordn(me2) + " of " + o2.length) >= 0,
      "picks swapped: " + o2.join(", ") + " · reverse table: " + byTable.join(", ") + " · «" + ph2.slice(0, 200) + "»");
  }

  // the sheet, in lodging order: claim, position, gain, chance it lands, worst case, and backups named
  const landed = C.landed || [], lost = C.lost || [];
  // the label is the stress test's, so it says "worst case" (22 Dec 2026: "goes to a rival" beside a first choice read as a fact)
  const worstOf = function (id) { return landed.indexOf(id) >= 0 ? "lands" : lost.indexOf(id) >= 0 ? "goes to a rival" : "not reached"; };
  {
    const raw1 = raw(h1, "df-sheet"), sh = plain(raw1);
    /* E-225 restated (E-193; the manager's rule of 30 Nov 2026, "GW13 points above all"): a week-first sheet prints each line's
       GW figure and its points to the horizon, then the chance it lands, the position, "backup for X" (or "backup" for another
       drop), "costs later" when it loses points to the horizon, and the stress-test label; above it, one line with the expected
       week. The horizon sheet keeps its own columns. */
    const WF = C.rule === "week-first";
    /* E-229 restated (E-193): the Lands cell is no longer the model's own odds where the block carries the record of lodged
       claims (PRE.calibration.maps["land-odds"], for this plan). A claim certain by rule (he picks first and it is the first
       line) says "by rule"; every other first choice prints the record's flat rate, stated here by reducing landed over lodged
       (12 of 16 is 3/4), not by the app's own search for a fraction; a backup prints none; without the map, the model's figure
       capped at 99%. Never 100%. */
    const LOm = (function () { try { const K = PR.calibration; return K && K.hash === SP.hash && K.maps && K.maps["land-odds"] ? K.maps["land-odds"].params : null; } catch (e) { return null; } })();
    const gcdOf = function (a, b) { return b ? gcdOf(b, a % b) : a; };
    const flatFrac = LOm ? (function () { const landedN = Math.round(LOm.flat * LOm.n), g = gcdOf(landedN, LOm.n); return (landedN / g) + "/" + (LOm.n / g); })() : "";
    const meFirst = EN.waiverOrder().indexOf(MB.draft.me) === 0;
    const landCell = function (S, q, i) {
      const x = S.land[q.add];
      if (typeof x !== "number" || !isFinite(x)) return "\u2014";
      if (!LOm) return Math.min(99, Math.round(x * 100)) + "%";
      if (q.kind === "backup") return "\u2014";
      return meFirst && i === 0 ? "by rule" : flatFrac;
    };
    const sheetLines = function (S) { return S.sheet.map(function (q, i) {
      return WF ? (i + 1) + " " + nm(q.add) + " for " + nm(q.drop) + " " + sgn(q.gainWeek) + " " + sgn(q.gain) + " " + landCell(S, q, i) + " " + pos(q.add) +
          (q.kind === "backup" ? (q.of != null ? " backup for " + nm(q.of) : " backup") : "") + (q.gain < 0 ? " costs later" : "") + " worst case: " + worstOf(q.add)
        : (i + 1) + " " + nm(q.add) + " for " + nm(q.drop) + " " + sgn(q.gain) + " " + landCell(S, q, i) + " " + pos(q.add) + " worst case: " + worstOf(q.add) +
        (q.kind === "backup" ? " backup for " + nm(q.of) : "");
    }); };
    const lines = sheetLines(C);
    const missOf = function (L) { return L.filter(function (s) { return sh.indexOf(s) < 0; }); };
    const miss = missOf(lines);
    const rows = (raw1.match(/class="row"/g) || []).length;
    const likeForLike = C.sheet.every(function (q) { return EN.P[q.add].p === EN.P[q.drop].p; });
    const wkLine = WF ? "GW" + C.gw + " expected " + f1(C.weekExpected) + " with these claims (" + f1(C.weekNow) + " as is, " + f1(C.weekIfAll) + " if every first choice lands)." : "";
    const wkShown = !WF || plain(raw(h1, "df-claims-week")).indexOf(wkLine) === 0;   // the week line opens the panel
    assert("D3-the-sheet-lists-every-claim-in-lodging-order-with-position-gain-chance-and-worst-case", miss.length === 0 && inOrder(sh, lines) && rows === C.sheet.length && likeForLike && wkShown,
      (miss.length ? "missing «" + miss.slice(0, 3).join("» «") + "» · " : "") + rows + " rows for " + C.sheet.length + " claims; «" + sh.slice(0, 200) + "»" + (WF ? " · week «" + plain(raw(h1, "df-claims-week")) + "»" : ""));
    if (WF) {
      // mutations: the lines without their GW figure (the horizon sheet's columns) are not what is printed, nor is another expected week
      const m1 = JSON.parse(JSON.stringify(C)); m1.sheet.forEach(function (q) { q.gainWeek = q.gain; });
      assert("E-225-mutation-the-sheet-printed-without-its-GW-figures-is-caught", missOf(sheetLines(m1)).length > 0, "");
      assert("E-225-mutation-another-expected-week-is-caught", plain(raw(h1, "df-claims-week")).indexOf("GW" + C.gw + " expected " + f1(C.weekExpected + 0.5) + " with these claims (" + f1(C.weekNow) + " as is, " + f1(C.weekIfAll) + " if every first choice lands).") !== 0, "");
      const bk = C.sheet.filter(function (q) { return q.kind === "backup"; }), cl = C.sheet.filter(function (q) { return q.gain < 0; });
      assert("E-225-the-backups-and-the-costs-later-lines-are-marked-on-the-sheet", (sh.match(/backup/g) || []).length === bk.length && (sh.match(/costs later/g) || []).length === cl.length,
        bk.length + " backups, " + cl.length + " costs later · «" + sh.slice(0, 160) + "»");
    }
    const held = (C.held || []).map(function (h) { return nm(h.add) + " for " + nm(h.drop) + ", status " + h.status; });
    assert("D3-a-flagged-pair-held-back-from-the-sheet-is-named-with-its-status", held.every(function (s) { return sh.indexOf(s) >= 0; }) &&
      (C.held || []).every(function (h) { return !C.sheet.some(function (q) { return q.add === h.add; }); }),
      (C.held || []).length + " held: " + (held.join("; ") || "none") + " · «" + sh.slice(-200) + "»");
  }

  // the strip and the stress-test note
  {
    const st = part(h1, "df-strip");
    /* E-225 restated (E-193): a week-first sheet's strip reads the horizon figures beside the week line above it: the expected
       Draft points to the horizon with today's, the stress scenario and the ceiling. */
    const WFs = C.rule === "week-first";
    const wantOf = function (X) { return WFs ? ["To GW" + hz + ", expected " + f0(X.meanValue) + " " + sgn(X.meanValue - X.valueNow) + " on " + f0(X.valueNow) + " today", "Stress scenario " + f0(X.valueStress), "Every first choice " + f0(X.valueAll) + " to GW" + hz + ", the ceiling"]
      : ["Roster today " + f0(X.valueNow) + " Draft points to GW" + hz, "Expected after claims " + f0(X.meanValue) + " " + sgn(X.meanValue - X.valueNow) + ", " + f0(X.p10) + " to " + f0(X.p90),
      "Stress scenario " + f0(X.valueStress), "Every first choice " + f0(X.valueAll) + " the ceiling"]; };
    const miss = wantOf(C).filter(function (s) { return st.indexOf(s) < 0; });
    assert("D3-the-strip-reads-roster-today-expected-after-claims-worst-case-and-the-ceiling-from-the-sheet", miss.length === 0, (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "«" + st + "»");
    if (WFs) assert("E-225-mutation-a-strip-read-off-another-expected-value-is-caught", wantOf(Object.assign({}, C, { meanValue: C.meanValue + 3 })).some(function (s) { return st.indexOf(s) < 0; }), "");
    const rHow = tryRender("TabDraft", props({ ui: uiOpen({}, { "df-how": true }) })), hHow = rHow.ok ? rHow.html : "";
    const ss = part(hHow, "df-stress");
    const nL = C.sheet.filter(function (q) { return worstOf(q.add) === "lands"; }).length, nT = C.sheet.filter(function (q) { return worstOf(q.add) === "goes to a rival"; }).length;
    const nR = C.sheet.length - nL - nT;
    const NAMES = { firsts: "all first choices, then backups", paired: "each backup under its first choice" };
    const kept = NAMES[C.strategy], other = C.strategy === "firsts" ? NAMES.paired : NAMES.firsts;
    const bad = [];
    if (ss.indexOf(nL + " of " + C.sheet.length + " claims land, " + nT + (nT === 1 ? " goes" : " go") + " to a rival first and " + nR) < 0) bad.push("the counts " + nL + "/" + nT + "/" + nR);
    // E-225 restated (E-193): a week-first list has no "ordering kept"; the note names what the list ends on under the stress test,
    // to the horizon and in the week, against the first choices alone
    if (C.rule === "week-first") {
      if (ss.indexOf("this list ends on " + f1(C.valueStress) + " Draft points to GW" + hz + " and " + f1(C.weekStress) + " in GW" + C.gw + "; the first choices alone end on " + f1(C.altValue)) < 0) bad.push("the list under the stress test " + f1(C.valueStress) + " / " + f1(C.weekStress) + " against " + f1(C.altValue));
    } else
    if (ss.indexOf(kept) < 0 || ss.indexOf(f1(C.valueStress)) < 0 || ss.indexOf(other) < 0 || ss.indexOf(f1(C.altValue)) < 0) bad.push("the kept ordering " + kept + " " + f1(C.valueStress) + " against " + f1(C.altValue));
    assert("D3-the-stress-note-counts-lands-taken-first-and-not-reached-and-names-the-ordering-it-keeps", bad.length === 0, (bad.length ? bad.join("; ") + " · " : "") + "«" + ss + "»");
    /* E-250 (16 Dec 2026): the nine-claim sheet took the opened claims panel to 553 words. The instruction and the table stay
       in view; how the list is built and the stress paragraph sit behind one reveal. Rules, each from the view and the render:
       closed, the panel says "Lodge them in exactly this order." before the table and prints neither the reasoning nor the
       stress note; opened, it prints both, the reasoning naming the week it ranks by (a week-first list) or how a gain is
       counted (any other); and every word the closed panel lost is in the opened one. */
    // E-263 (22 Dec 2026): on a list decided by hand (rec, the sheet's record) the reveal gives its date and reason, and what the app's own list would
    // expect beside it, in place of how the builder made a list
    const howRules = function (closed, opened, wf, gw, dv, rec) {
      const bAt = opened.indexOf('data-testid="df-how-body"'), bEnd = opened.indexOf('data-testid="rev-df-orderings"');
      const out = [], cT = plain(closed), oT = bAt >= 0 && bEnd > bAt ? plain(opened.slice(bAt - 5, bEnd)) : "", sAt = closed.indexOf('data-testid="df-sheet"');
      const lodge = "Lodge them in exactly this order.";
      if (cT.indexOf(lodge) < 0 || sAt < 0 || plain(closed.slice(0, sAt)).indexOf(lodge) < 0) out.push("the instruction is not in view above the table");
      if (rec ? cT.indexOf("Decided by hand, " + rec.at + ". " + lodge) < 0 : /decided by hand/i.test(cT)) out.push(rec ? "the closed panel does not say the list was decided by hand, and when" : "the closed panel calls the app's own list decided by hand");
      if (has(closed, "df-how-body") || has(closed, "df-stress") || has(closed, "df-claims-why")) out.push("the closed panel draws the reveal's body");
      if (/Stress test, the league's own processing/.test(cT) || /only break ties|less the drop's/.test(cT)) out.push("the closed panel prints the reasoning or the stress paragraph");
      if (!has(opened, "df-how-body") || !has(opened, "df-stress") || !has(opened, "df-claims-why")) out.push("the opened reveal lacks a part");
      if (oT.indexOf("Stress test, the league's own processing") < 0) out.push("the opened reveal does not print the stress paragraph");
      if (rec ? oT.indexOf("Decided by hand on " + rec.at + ". " + rec.why) < 0 || (rec.own && oT.indexOf("expects " + f1(rec.own.weekExpected) + " GW" + gw + " points from it, against ") < 0 && oT.indexOf("The app's own search gives the same list.") < 0) || oT.indexOf("First choices raise GW") >= 0
        : wf ? oT.indexOf("First choices raise GW" + gw + "'s best eleven most") < 0 || oT.indexOf("A backup is added only if it raises the expected GW" + gw + " points") < 0 || oT.indexOf("Decided by hand") >= 0
        : oT.indexOf("Gain: the player's Draft points to") < 0) out.push("the opened reveal does not say how the list is built");
      // E-252: with the view in hand, its own reasoning and stress note are in the opened reveal word for word, and neither is in the closed panel
      if (dv) { const sp = function (s) { return String(s || "").replace(/\s+/g, " ").trim(); }, W = sp(dv.claims && dv.claims.why), St = sp(dv.claims && dv.claims.stress);
        if (!W || !St) out.push("the view carries no reasoning or no stress note");
        else { if (oT.indexOf(W) < 0) out.push("the opened reveal does not print the view's reasoning word for word");
          if (oT.indexOf(St) < 0) out.push("the opened reveal does not print the view's stress note word for word");
          if (cT.indexOf(W) >= 0 || cT.indexOf(St) >= 0) out.push("the closed panel prints the view's reasoning or stress note"); } }
      return out;
    };
    const secOf = function (html) { const a = html.indexOf('data-testid="sec-df-claims"'), b = html.indexOf('data-testid="sec-', a + 10); return a >= 0 ? html.slice(a - 8, b > a ? b : html.length) : ""; };
    const closedHtml = secOf(h1), wfNow = C.rule === "week-first";
    const dvNow = F("draftTabView")(MCP, CTX.now, 0);
    const recNow = C.record || null, hr = howRules(closedHtml, hHow, wfNow, C.gw, dvNow, recNow);
    assert("E-250-the-claims-panel-keeps-the-instruction-in-view-and-the-reasoning-and-stress-note-one-tap-away", rHow.ok && hr.length === 0,
      (hr.length ? hr.join("; ") + " · " : "") + wordsOf(closedHtml) + " words closed, " + wordsOf(secOf(hHow)) + " opened");
    // the other rule's wording, planted: a sheet that is not week-first says how a gain is counted
    {
      const PRo = JSON.parse(JSON.stringify(PR)); PRo.claims.rule = wfNow ? "horizon" : "week-first"; delete PRo.claims.record;
      if (!wfNow) { PRo.claims.weekExpected = PRo.claims.weekNow = PRo.claims.weekIfAll = 40; PRo.claims.sheet.forEach(function (q) { q.gainWeek = 0.1; }); }
      const mo = { MC: MB, PLAN: SP, PRE: PRo, E: EN };
      const rc = tryRender("TabDraft", props({ mc: mo })), ro = tryRender("TabDraft", props({ mc: mo, ui: uiOpen({}, { "df-how": true }) }));
      const pr = rc.ok && ro.ok ? howRules(secOf(rc.html), ro.html, !wfNow, C.gw, F("draftTabView")(mo, CTX.now, 0)) : ["threw"];
      assert("E-250-planted-the-other-ranking-rule-keeps-the-same-split", pr.length === 0, pr.join("; ") + " (planted rule " + PRo.claims.rule + ")");
    }
    // E-263: both states whatever the week holds: a week-first sheet with a list decided by hand planted on it, and the same sheet with none; each read
    // under its own rule passes, and each read under the other's is caught
    {
      const withR = function (r) { const X = JSON.parse(JSON.stringify(PR)); X.claims.rule = "week-first"; if (!wfNow) { X.claims.weekExpected = X.claims.weekNow = X.claims.weekIfAll = 40; X.claims.sheet.forEach(function (q) { q.gainWeek = 0.1; }); }
        if (r) X.claims.record = r; else delete X.claims.record; const mo = { MC: MB, PLAN: SP, PRE: X, E: EN };
        const rc = tryRender("TabDraft", props({ mc: mo })), ro = tryRender("TabDraft", props({ mc: mo, ui: uiOpen({}, { "df-how": true }) }));
        const rl = tryRender("TabDraft", props({ mc: mo, ui: uiOpen({}, { "df-orderings": true }) }));
        return { ok: rc.ok && ro.ok && rl.ok, c: rc.ok ? secOf(rc.html) : "", o: ro.ok ? ro.html : "", l: rl.ok ? part(rl.html, "df-orderings-list") : "", dv: F("draftTabView")(mo, CTX.now, 0), C: X.claims }; };
      const planted = recNow || { at: "1 Jan 2026, 09:00 SAST", why: "A planted reason.", own: { list: [], weekExpected: 98.7, weekP10: 97.6, weekP90: 99.8, meanValue: 1 } }, A1 = withR(planted), B1 = withR(null);
      const same = JSON.parse(JSON.stringify(planted)); same.own = { list: C.sheet.map(function (q) { return { add: q.add, drop: q.drop }; }), weekExpected: 40, weekP10: 39, weekP90: 41, meanValue: 1 }; const S1 = withR(same);
      const rA = A1.ok ? howRules(A1.c, A1.o, true, C.gw, A1.dv, planted) : ["threw"], rB = B1.ok ? howRules(B1.c, B1.o, true, C.gw, B1.dv, null) : ["threw"], rS = S1.ok ? howRules(S1.c, S1.o, true, C.gw, S1.dv, same) : ["threw"];
      assert("E-263-a-list-decided-by-hand-gives-its-date-and-reason-and-the-app's-own-figure-one-tap-away-and-a-list-of-the-builder's-says-how-it-was-built", rA.length === 0 && rB.length === 0 && rS.length === 0 && /The app's own search gives the same list\./.test(plain(S1.o)),
        "by hand: " + (rA.join("; ") || "ok") + " · the same list as the app's: " + (rS.join("; ") || "ok") + " · the builder's: " + (rB.join("; ") || "ok"));
      /* The independent read of 22 Dec: under the lists compared the page still said "The list lodged is the one with the most expected GW17
         points", false for a list decided by hand. On such a list the app's own list has a row of its own, not marked lodged, and the closing
         sentence says who decided; the old sentence prints on the app's own list alone. */
      const listRules = function (V, r) { const L = V.l, D = V.C, out = [], most = "The list lodged is the one with the most expected GW" + D.gw + " points.", hand = "The list lodged was decided by hand";
        const same = !!r && !!r.own && r.own.list.length === D.sheet.length && r.own.list.every(function (q, i) { return q.add === D.sheet[i].add && q.drop === D.sheet[i].drop; });
        const row = r && r.own ? "the app's own list " + f1(r.own.weekExpected) + " " + f1(r.own.weekP10) + " to " + f1(r.own.weekP90) : "";
        if (r ? L.indexOf(most) >= 0 || L.indexOf(hand) < 0 : L.indexOf(most) < 0 || L.indexOf(hand) >= 0) out.push("the closing sentence is the other list's");
        if (r && !same ? L.indexOf(row) < 0 || L.indexOf("the app's own list lodged") >= 0 : L.indexOf("the app's own list ") >= 0) out.push("the app's own list has no row of its own, or has one it should not have");
        if (!!(r && !same && r.own && r.own.weekExpected > D.weekExpected) !== (L.indexOf("the app's own list expects more GW" + D.gw + " points") >= 0)) out.push("which list expects more is not said, or is said wrongly");
        return out; };
      const lo = JSON.parse(JSON.stringify(planted)); lo.own.weekExpected = 1.2; const L1 = withR(lo);   // a list by hand that expects more than the app's own
      const lr = [listRules(A1, planted), listRules(B1, null), listRules(S1, same), listRules(L1, lo)];
      assert("E-263-under-the-lists-compared-a-list-decided-by-hand-is-never-called-the-one-with-the-most-expected-points-and-the-app's-own-list-has-its-row", lr.every(function (x) { return x.length === 0; }),
        ["by hand", "the builder's", "the same list as the app's", "by hand and worth more than the app's"].map(function (n, i) { return n + ": " + (lr[i].join("; ") || "ok"); }).join(" · ") + " · «" + A1.l.slice(-230) + "»");
      assert("E-263-mutation-each-closing-sentence-read-on-the-other-list-is-caught", listRules(Object.assign({}, A1, { l: B1.l }), planted).length > 0 && listRules(Object.assign({}, B1, { l: A1.l }), null).length > 0 && listRules(Object.assign({}, L1, { l: A1.l }), lo).length > 0, "");
      assert("E-263-mutation-each-wording-read-under-the-other's-rule-is-caught", howRules(A1.c, A1.o, true, C.gw, A1.dv, null).length > 0 && howRules(B1.c, B1.o, true, C.gw, B1.dv, planted).length > 0, "");
    }
    // mutations: the opened render read as the closed one; the closed one read as opened; the other rule's wording expected
    assert("E-250-mutation-the-opened-panel-read-as-closed-is-caught", howRules(secOf(hHow), hHow, wfNow, C.gw, null, recNow).length > 0, howRules(secOf(hHow), hHow, wfNow, C.gw, null, recNow).slice(0, 2).join("; "));
    assert("E-250-mutation-the-closed-panel-read-as-opened-is-caught", howRules(closedHtml, h1, wfNow, C.gw, null, recNow).length > 0, howRules(closedHtml, h1, wfNow, C.gw, null, recNow).slice(0, 2).join("; "));
    assert("E-250-mutation-the-other-rule's-wording-is-caught", howRules(closedHtml, hHow, !wfNow, C.gw).length > 0, howRules(closedHtml, hHow, !wfNow, C.gw).slice(0, 1).join("; "));
    { // E-252: a view whose reasoning or stress note is a word away from the page's is caught, each alone
      const dW = Object.assign({}, dvNow, { claims: Object.assign({}, dvNow.claims, { why: dvNow.claims.why + " And one more." }) });
      const dS = Object.assign({}, dvNow, { claims: Object.assign({}, dvNow.claims, { stress: String(dvNow.claims.stress).replace(/\d/, "#") }) });
      const mW = howRules(closedHtml, hHow, wfNow, C.gw, dW, recNow), mS = howRules(closedHtml, hHow, wfNow, C.gw, dS, recNow);
      assert("E-252-mutation-a-reveal-that-is-a-word-away-from-the-view's-reasoning-or-stress-note-is-caught", mW.length === 1 && mS.length === 1 && mW[0] !== mS[0], mW.join("; ") + " · " + mS.join("; ")); }
  }

  // behind reveals: the four orderings, and each rival's modelled wants with the league's activity, team names only
  {
    const r = tryRender("TabDraft", props({ ui: uiOpen({}, { "df-orderings": true, "df-rivals": true }) }));
    const ol = r.ok ? part(r.html, "df-orderings-list") : "", rl = r.ok ? part(r.html, "df-rivals-list") : "";
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    // E-225 restated (E-193): a week-first sheet compares claim lists on the week's points (one decimal, ranges too), the lodged
    // list marked; the horizon sheet keeps its orderings
    const WFo = C.rule === "week-first", rng = function (o) { return WFo ? f1(o.p10) + " to " + f1(o.p90) : f0(o.p10) + " to " + f0(o.p90); };
    // E-263: the tag beside the name says "lodged", so the name is printed without it
    const nmO = function (o) { return o.name.replace(/, lodged$/, ""); };
    C.orderings.slice().sort(function (a, b) { return b.mean - a.mean; }).forEach(function (o) { if (ol.indexOf(nmO(o)) < 0 || ol.indexOf(f1(o.mean)) < 0 || ol.indexOf(rng(o)) < 0) bad.push("ordering " + o.name); });
    const NAMES = { firsts: "all first choices, then backups", paired: "each backup under its first choice" };
    if (ol.indexOf((WFo ? nmO(C.orderings[0]) : NAMES[C.strategy]) + " lodged") < 0 || ol.indexOf("lodged lodged") >= 0) bad.push("the lodged ordering is not marked");
    if (WFo && ol.indexOf(nmO(C.orderings[1]) + " lodged") >= 0) bad.push("a list not lodged is marked lodged");
    const teams = MB.draft.entries.map(function (e) { return e.name; });
    Object.keys(C.rivals).filter(function (k) { return k !== me; }).forEach(function (k) {
      const s = k + " " + C.rivals[k].map(nm).join(", ");
      if (rl.indexOf(s) < 0) bad.push("rival «" + s + "»");
      if (teams.indexOf(k) < 0) bad.push(k + " is not a team name in the league");
    });
    const act = MB.draft.activity;
    Object.keys(act).filter(function (k) { return k !== me; }).sort(function (a, b) { return act[b].claims - act[a].claims; }).slice(0, 3).forEach(function (k) {
      if (rl.indexOf(k + ", " + act[k].claims + " claims in " + act[k].runs + " runs") < 0) bad.push("activity " + k);
    });
    if (plain(h1).indexOf("Busiest in the league") >= 0) bad.push("the activity line is on first paint");
    assert("D3-the-orderings-and-the-rivals'-wants-sit-behind-reveals-and-name-teams-only", bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + "«" + ol.slice(0, 120) + "» «" + rl.slice(0, 160) + "»");
  }

  // the solved roster to the re-draft, and the if-taken variant with what it excludes
  {
    const A = SP.draft, B = SP.draftIfTaken;
    const r = tryRender("TabDraft", props({ ui: uiOpen({ "df-solved": true }) }));
    const so = r.ok ? part(r.html, "df-solved") : "";
    const last = A.weeks[A.weeks.length - 1];
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    if (so.indexOf(A.pairs.length + (A.pairs.length === 1 ? " claim, " : " claims, ") + sgn(A.value - A.base) + " Draft points to GW" + last + " (" + f0(A.base) + " to " + f0(A.value) + ")") < 0) bad.push("the head");
    A.pairs.forEach(function (q) {
      if (so.indexOf(nm(q.add) + " for " + nm(q.drop) + " " + pos(q.add)) < 0) bad.push(nm(q.add) + " for " + nm(q.drop));
      if (EN.P[q.add].p !== EN.P[q.drop].p) bad.push("a cross-position pair");
      if (EN.P[q.add].st !== "a" && so.indexOf(nm(q.add) + " for " + nm(q.drop) + " " + pos(q.add) + " flagged, status " + EN.P[q.add].st) < 0) bad.push(nm(q.add) + " is flagged and not marked");
    });
    if (B && B.ok && B.excluded.length) {
      if (so.indexOf("If " + SP.draftAhead + " take") < 0) bad.push("the team ahead");
      B.excluded.forEach(function (id) { if (so.indexOf(nm(id)) < 0) bad.push("excluded " + nm(id)); });
      if (so.indexOf("worth " + sgn(B.value - B.base)) < 0) bad.push("the if-taken value");
      B.pairs.forEach(function (q) { if (so.indexOf(nm(q.add) + " for " + nm(q.drop)) < 0) bad.push("if-taken " + nm(q.add)); });
    }
    assert("D3-the-solved-roster-lists-every-pair-with-its-value-and-the-if-taken-variant-with-what-it-excludes", bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + "«" + so.slice(0, 240) + "»");
  }

  // trades: "both gain" apart from "ask", position for position, each with my gain and theirs
  {
    const T = PR.trades;
    const r = tryRender("TabDraft", props({ ui: uiOpen({ "df-trades": true }) }));
    const tr = r.ok ? part(r.html, "df-trades") : "";
    // the audit of 30 Nov, restated (E-193): a flagged player to get carries his status and chance on the row
    const gn = function (id) { const p = EN.P[id]; return nm(id) + (p && p.st !== "a" ? " (" + p.st + (typeof p.cop === "number" && isFinite(p.cop) ? " " + Math.round(p.cop) + "%" : "") + ")" : ""); };
    const line = function (x) { return "Get " + gn(x.get) + " from " + x.rival + " for " + nm(x.give) + " " + pos(x.get) + " you " + sgn(x.mine) + ", they " + sgn(x.theirs); };
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    const bAt = tr.indexOf("Both sides gain"), aAt = tr.indexOf("Worth asking");
    if (bAt < 0 || aAt < bAt) bad.push("the two groups, both-gain first");
    T.both.slice(0, 4).forEach(function (x) { const k = tr.indexOf(line(x)); if (k < 0 || k > aAt) bad.push("both " + line(x)); });
    T.ask.slice(0, 3).forEach(function (x) { if (tr.indexOf(line(x), aAt) < 0) bad.push("ask " + line(x)); });
    const more = Math.max(0, T.both.length - 4) + Math.max(0, T.ask.length - 3);
    if (more && tr.indexOf(more + " more") < 0) bad.push("the " + more + " more");
    assert("D3-trades-are-split-into-both-gain-and-ask-each-position-for-position-with-both-sides'-change", bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + T.both.length + " both, " + T.ask.length + " ask: «" + tr.slice(0, 260) + "»");
    // moved: a cross-position swap and one with my own team at the top of the asks, and one both-gain swap
    const mineIds = MB.draft.rosters[me], rv = MB.draft.entries.filter(function (e) { return e.name !== me; })[0].name;
    const theirs = MB.draft.rosters[rv];
    const gk = theirs.filter(function (id) { return EN.P[id].p === 1; })[0], fw = mineIds.filter(function (id) { return EN.P[id].p === 4; })[0];
    const d1 = theirs.filter(function (id) { return EN.P[id].p === 2; })[0], d2 = mineIds.filter(function (id) { return EN.P[id].p === 2; })[0];
    const PR2 = JSON.parse(JSON.stringify(PR));
    PR2.trades.ask.unshift({ rival: rv, get: gk, give: fw, mine: 9.9, theirs: -0.1, both: false }, { rival: me, get: d2, give: d2, mine: 8.8, theirs: -0.2, both: false });
    PR2.trades.both.unshift({ rival: rv, get: d1, give: d2, mine: 2.2, theirs: 0.7, both: true });
    const r2 = tryRender("TabDraft", props({ ui: uiOpen({ "df-trades": true }), mc: { MC: MB, PLAN: SP, PRE: PR2, E: EN } }));
    const t2 = r2.ok ? part(r2.html, "df-trades") : "";
    const a2 = t2.indexOf("Worth asking");
    assert("D3-moved-a-cross-position-swap-and-a-swap-with-yourself-are-never-shown-and-a-both-gain-swap-lists-under-both",
      r2.ok && t2.indexOf("Get " + gn(gk) + " from " + rv + " for " + nm(fw)) < 0 && t2.indexOf("Get " + nm(gk) + " from " + rv + " for " + nm(fw)) < 0 && t2.indexOf("from " + me) < 0 && t2.indexOf(line(PR2.trades.both[0])) >= 0 && t2.indexOf(line(PR2.trades.both[0])) < a2,
      "«" + t2.slice(0, 260) + "»");
  }

  // free agents: ranked to the horizon with the phase-aware "how to get him"; the app's own rows kept behind a reveal
  {
    const r = tryRender("TabDraft", props({ ui: uiOpen({ "df-pool": true }, { "df-pool-app": true }) }));
    const ph = r.ok ? part(r.html, "df-pool-horizon") : "", app = r.ok ? raw(r.html, "df-pool-app") : "";
    const end = EN.CFG.draftEnd;
    const top = EN.waiverPool().map(function (p) { return { p: p, h: EN.epRange(p, next, end) }; }).sort(function (a, b) { return b.h - a.h; }).slice(0, 12);
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    const lines = top.map(function (x, i) { return (i + 1) + " " + x.p.n + " " + EN.POS[x.p.p] + " " + x.p.t; });
    lines.forEach(function (s, i) {
      const k = ph.indexOf(s);
      if (k < 0) { bad.push("row «" + s + "»"); return; }
      const rest = ph.slice(k + s.length, k + s.length + 60);
      if (rest.indexOf(f0(top[i].h) + " waiver claim") < 0) bad.push("«" + s + "» reads «" + rest + "»");
    });
    if (!inOrder(ph, lines)) bad.push("rows not in order of Draft points to GW" + end);
    const repo = F("draftPool")(CTX).slice(0, 12);
    const appRows = (app.match(/class="row"/g) || []).length;
    if (appRows !== repo.length || !repo.every(function (p) { return plain(app).indexOf(p.web_name) >= 0; })) bad.push(appRows + " of the app's own " + repo.length + " rows behind the reveal");
    assert("D3-free-agents-rank-to-the-horizon-with-how-to-get-him-and-keep-the-app's-own-rows-behind-a-reveal", bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + "«" + ph.slice(0, 220) + "»");
    // moved: waivers settled, the top free agent dropped this week (locked) — the labels and the sheet follow the phase
    const topId = top[0].p.id;
    const mv = moved(function (M2) { M2.draft.waiversProcessed = true; M2.players.forEach(function (p) { if (p.id === topId) p.ds = "l"; }); });
    const r2 = tryRender("TabDraft", props({ mc: mv, ui: uiOpen({ "df-pool": true }) }));
    const p2 = r2.ok ? part(r2.html, "df-pool-horizon") : "", ph2 = r2.ok ? part(r2.html, "df-phase") : "", n2 = r2.ok ? part(r2.html, "df-claims-note") : "";
    /* 21 Nov 2026 (E-203): after the run the build may carry a two-part sheet (PRE.claims.phase "free"). It is drawn only
       while every sign-now player can still be signed, so the expected branch follows the data: with the top free agent
       locked, the two-part sheet is drawn unless he is one of its sign-now players or drops, and hidden behind a note
       otherwise; a pre-settle PRE always steps aside with the settled note. Never the claims sheet (df-sheet). */
    const C2 = PR && PR.claims ? PR.claims : {}, two = C2.phase === "free" && Array.isArray(C2.now);
    const touches = two && C2.now.some(function (q) { return q.add === topId || q.drop === topId; });
    const sheetOk = function (r, wantTwo) {
      const n = r.ok ? part(r.html, "df-claims-note") : "";
      return r.ok && !has(r.html, "df-sheet") && (wantTwo ? has(r.html, "df-signnow") && has(r.html, "df-nextrun") && !n : !has(r.html, "df-signnow") && /settled|ownership/.test(n));
    };
    assert("D3-moved-once-waivers-settle-the-labels-read-sign-now-or-locked-and-the-sheet-steps-aside",
      r2.ok && p2.indexOf(top[0].p.n) >= 0 && /locked until next waivers/.test(p2) && /sign now/.test(p2) && !/waiver claim/.test(p2) &&
        /have settled/.test(ph2) && sheetOk(r2, two && !touches),
      "pool «" + p2.slice(0, 160) + "» · phase «" + ph2.slice(0, 100) + "» · " + (two ? (touches ? "the locked player is on the two-part sheet, so it is hidden" : "two-part sheet expected") : "pre-settle sheet, steps aside") + " · note «" + n2 + "»");
    if (two && C2.now.length) {
      // mutation: lock a player the sign-now lines bring in; the two-part sheet must step aside behind the ownership note
      const lockId = C2.now[0].add;
      const mv3 = moved(function (M2) { M2.draft.waiversProcessed = true; M2.players.forEach(function (p) { if (p.id === lockId) p.ds = "l"; }); });
      const r3 = tryRender("TabDraft", props({ mc: mv3 }));
      assert("D3-mutation-a-locked-player-among-the-sign-now-lines-hides-the-two-part-sheet", sheetOk(r3, false) && !sheetOk(r3, true),
        "locked " + nm(lockId) + ": «" + (r3.ok ? part(r3.html, "df-claims-note") : "threw") + "»");
    }
  }

  // E-203 (21 Nov 2026): once the week's waivers have run, df-claims draws two parts — the free agents to sign now, in order,
  // then what cannot be signed this week (locked until the next waiver run, with its time and the manager's place) — and
  // never the claims sheet, a backup or a first choice. Every expectation is read from the settled block and its sheet.
  if (MCP_SETTLED) {
    const CS = MCP_SETTLED.PRE.claims, ES = MCP_SETTLED.E, MS = MCP_SETTLED.MC, nS = MS.gw.next;
    const nmS = function (id) { return ES.P[id] ? ES.P[id].n : "?"; };
    const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const sday = function (iso) { const d = new Date(Date.parse(iso) + 2 * 3600000); return DAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONS[d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
    const ordS = function (n) { const m = n % 100; return n + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"); };
    const lineOf = function (q) { return nmS(q.add) + " for " + nmS(q.drop); };
    /* restated 11 Dec 2026 (page review finding 1, PRV1), not loosened: a next-run claim the assault collapsed (the weekly plan
       replaces him on arrival with a free agent who scores more that week) is not one of the rows; it is named apart, with the
       player who replaces him. Every other next-run claim stays a row, in order. */
    const COLs = MCP_SETTLED.PRE.draftAssault && MCP_SETTLED.PRE.draftAssault.ok && MCP_SETTLED.PRE.draftAssault.best && Array.isArray(MCP_SETTLED.PRE.draftAssault.best.collapsed) ? MCP_SETTLED.PRE.draftAssault.best.collapsed : [];
    const isColS = function (q) { return COLs.some(function (c) { return c.add === q.add && c.drop === q.drop; }); };
    const shownNx = function (C) { return C.next ? C.next.claims.filter(function (q) { return !isColS(q); }) : []; };
    const rS = tryRender("TabDraft", props({ mc: MCP_SETTLED }));
    const sn = rS.ok ? part(rS.html, "df-signnow") : "", nr = rS.ok ? part(rS.html, "df-nextrun") : "", all = rS.ok ? plain(rS.html) : "";
    const twoPartRules = function (snT, nrT, html, C) {
      const bad = [];
      if (!has(html, "df-signnow") || !has(html, "df-nextrun")) bad.push("the two parts are not both drawn");
      if (C.now.length ? !inOrder(snT, C.now.map(lineOf)) : snT.indexOf("Nothing to sign now") < 0) bad.push("sign-now rows are not the sheet's, in order");
      C.now.forEach(function (q) { if (nrT.indexOf(nmS(q.add) + " for ") >= 0) bad.push(nmS(q.add) + " is signed now and also claimed"); });
      if (C.next) {
        // the place is the range the table after the previous gameweek allows (waiverPlaceRange), never today's waiver_pick
        const placeS = C.next.placeMin === C.next.placeMax ? ordS(C.next.placeMin) : ordS(C.next.placeMin) + (C.next.placeMax === C.next.placeMin + 1 ? " or " : " to ") + ordS(C.next.placeMax);
        const head = "Locked until the next waiver run, " + sday(C.next.wv) + " SAST, " + (C.next.placeKnown ? "where you claim " + placeS + " of " + C.next.of : "where your place is not known yet");
        const SN = shownNx(C);
        if (SN.length && nrT.indexOf(head) < 0) bad.push("the part-two head does not carry «" + head + "»");
        if (SN.length && C.next.placeMin !== C.next.placeMax && nrT.indexOf("the table after GW" + C.next.orderAfter) < 0) bad.push("a place range is not explained by the table after GW" + C.next.orderAfter);
        if (SN.length ? !inOrder(nrT, SN.map(lineOf)) : nrT.indexOf("Nobody locked is worth a claim") < 0) bad.push("next-run rows are not the sheet's, in order");
        const colT = part(html, "df-nextrun-collapsed"), rowsT = nrT.replace(colT, "");
        C.next.claims.filter(isColS).forEach(function (q) { const c = COLs.filter(function (x) { return x.add === q.add && x.drop === q.drop; })[0];
          if (rowsT.indexOf(lineOf(q) + " ") >= 0 && colT.indexOf(lineOf(q) + " is not claimed") < 0) bad.push(lineOf(q) + " is drawn as a claim though the weekly plan replaces him on arrival");
          if (colT.indexOf(lineOf(q) + " is not claimed") < 0 || colT.indexOf(nmS(c.by)) < 0) bad.push(lineOf(q) + " is not named apart with " + nmS(c.by)); });
        C.next.claims.forEach(function (q) { if (snT.indexOf(nmS(q.add) + " for ") >= 0) bad.push(nmS(q.add) + " is locked but listed to sign now"); });
      }
      const hdT = part(html, "df-held");
      (C.heldBack || []).forEach(function (h) { if (hdT.indexOf(nmS(h.add) + " for " + nmS(h.drop)) < 0 || hdT.indexOf("status " + h.status) < 0) bad.push("held-back " + nmS(h.add) + " is not named with his drop and status"); });
      if ((C.heldBack || []).length && nrT.indexOf("Held back") >= 0) bad.push("the held-back note sits under «Cannot be signed this week»");
      if (/backup|first choice/i.test(snT + " " + nrT)) bad.push("a line says backup or first choice");
      if (/Classic/.test(snT + " " + nrT)) bad.push("a Classic word in the Draft sheet");
      if (has(html, "df-sheet") || has(html, "df-stress") || has(html, "rev-df-how") || has(html, "rev-df-orderings")) bad.push("the claims sheet's own panels are drawn as well");
      return bad;
    };
    const bad = rS.ok ? twoPartRules(sn, nr, rS.html, CS) : ["threw " + (rS.err && rS.err.message)];
    if (rS.ok && all.indexOf("Sign now, then claims for the next run") < 0) bad.push("the section title does not say sign now");
    assert("D3-settled-the-sheet-has-two-parts-sign-now-first-then-what-cannot-be-signed-this-week", bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + CS.now.length + " to sign now, " + (CS.next ? CS.next.claims.length + " for the run " + sday(CS.next.wv) : "no next run") + " · «" + sn.slice(0, 200) + "»");
    // mutation: the same rules on a copy that lists a locked player among the sign-now lines must fail
    if (CS.next && CS.next.claims.length) {
      const CM = JSON.parse(JSON.stringify(CS)); CM.now = CM.now.concat([CM.next.claims[0]]);
      const fake = sn + " " + lineOf(CM.next.claims[0]);
      assert("D3-mutation-a-locked-player-written-as-sign-now-fails-the-two-part-rules", twoPartRules(fake, nr, rS.html, CM).length > 0, "rules on the mutated copy: " + twoPartRules(fake, nr, rS.html, CM).slice(0, 2).join("; "));
    }
    // the clock (re-stated 21 Nov 2026 after the pre-ship review): an hour before this gameweek's deadline both parts are
    // drawn; an hour after it the sign-now part is closed but the next run's claims stay, because they apply until that run
    // and no rebuild falls in between; an hour after that run the sheet steps aside. With no claim waiting, it steps aside at
    // the deadline as before.
    const dlS = (MS.draft.events[String(nS)] || {}).dl;
    if (typeof dlS === "string") {
      const atIso = function (ms) { return tryRender("TabDraft", props({ mc: MCP_SETTLED, ctx: F("buildCtx")(LIVE, baseState, new Date(ms).toISOString()) })); };
      const tDl = Date.parse(dlS), rBefore = atIso(tDl - 3600000), rAfter = atIso(tDl + 3600000);
      const liveClaims = !!(CS.next && shownNx(CS).length && Date.parse(CS.next.wv) > tDl + 3600000);
      const closedRules = function (r) {
        if (!r.ok) return ["threw"];
        const b = [], snT = part(r.html, "df-signnow"), nrT = part(r.html, "df-nextrun");
        if (!has(r.html, "df-signnow-closed") || !/deadline has passed/.test(part(r.html, "df-signnow-closed"))) b.push("no closed note on the sign-now part");
        if (CS.now.some(function (q) { return snT.indexOf(lineOf(q)) >= 0; })) b.push("a sign-now row is still drawn");
        if (!inOrder(nrT, shownNx(CS).map(lineOf))) b.push("the next-run claims are not drawn, in order");
        if (plain(r.html).indexOf("Claims for the next waiver run") < 0) b.push("the title does not say claims for the next waiver run");
        return b;
      };
      if (liveClaims) {
        const bA = closedRules(rAfter);
        assert("D3-settled-after-the-deadline-the-sign-now-part-closes-and-the-next-run-claims-stay-until-that-run",
          bA.length === 0 && rBefore.ok && has(rBefore.html, "df-signnow") && !has(rBefore.html, "df-signnow-closed"),
          (bA.length ? bA.join("; ") + " · " : "") + "after «" + (rAfter.ok ? part(rAfter.html, "df-signnow-closed") : "threw") + "»");
        assert("D3-mutation-an-hour-before-the-deadline-the-closed-rules-fail", closedRules(rBefore).length > 0, closedRules(rBefore).slice(0, 2).join("; "));
        const rRun = atIso(Date.parse(CS.next.wv) + 3600000), nR = rRun.ok ? part(rRun.html, "df-claims-note") : "threw";
        assert("D3-settled-an-hour-after-the-next-waiver-run-the-sheet-steps-aside",
          rRun.ok && /deadline has passed/.test(nR) && !has(rRun.html, "df-signnow") && !has(rRun.html, "df-nextrun"), "«" + nR + "»");
      } else {
        const nA = rAfter.ok ? part(rAfter.html, "df-claims-note") : "threw";
        assert("D3-settled-after-the-deadline-with-no-claim-waiting-the-sheet-steps-aside",
          rAfter.ok && /deadline has passed/.test(nA) && !has(rAfter.html, "df-signnow") && rBefore.ok && has(rBefore.html, "df-signnow"), "after «" + nA + "»");
      }
      // the landing after the deadline names only the claims left to lodge
      if (liveClaims) {
        const cvN = F("draftClaimsView")(MCP_SETTLED, tDl + 3600000, 0), k = shownNx(CS).length;
        const wantN = k + (k === 1 ? " Draft claim" : " Draft claims") + " to lodge before the waiver run " + sday(CS.next.wv) + " SAST, first " + lineOf(shownNx(CS)[0]);
        assert("D1-settled-after-the-deadline-the-landing-names-the-claims-left-to-lodge", cvN.state === "nextonly" && cvN.line.indexOf(wantN) === 0 && !/to sign now/.test(cvN.line),
          "«" + cvN.line + "»");
        const cvB = F("draftClaimsView")(MCP_SETTLED, tDl - 3600000, 0);
        assert("D1-mutation-before-the-deadline-the-landing-is-not-the-claims-only-line", !(cvB.state === "nextonly" && cvB.line.indexOf(wantN) === 0), "«" + cvB.line + "»");
      }
    }
    // the section title follows the phase even while the section is closed (the review: it fell back to "Claims to lodge")
    {
      const closedUi = { mode: "full", tab: "draft", open: { "df-claims": false }, reveals: {} };
      const rC = tryRender("TabDraft", props({ mc: MCP_SETTLED, ui: closedUi })), tC = rC.ok ? plain(rC.html) : "";
      assert("D3-settled-the-closed-section-title-still-says-sign-now",
        rC.ok && tC.indexOf("Sign now, then claims for the next run") >= 0 && tC.indexOf("Claims to lodge, in this order") < 0, "«" + tC.slice(0, 120) + "»");
      if (MCP) {
        const rP = tryRender("TabDraft", props({ mc: MCP, ui: closedUi })), tP = rP.ok ? plain(rP.html) : "";
        assert("D3-mutation-before-waivers-process-the-closed-title-is-the-claims-one", rP.ok && tP.indexOf("Sign now, then claims for the next run") < 0, "«" + tP.slice(0, 120) + "»");
      }
    }
    // every line is checked against the block before it is drawn: a sign-now player owned by a rival or already yours, or a
    // next-run drop the signings have already dropped, hides the sheet behind the ownership note (the review found the first
    // version let all three through)
    if (CS.now.length) {
      const rosterS = ES.draftRoster().map(function (p) { return p.id; }), pos0 = ES.P[CS.now[0].add].p;
      const rival = MS.players.filter(function (p) { return p.ds === "o" && rosterS.indexOf(p.id) < 0 && p.p === pos0 && p.st === "a"; })[0];
      const mine = rosterS.filter(function (id) { return ES.P[id].p === pos0 && CS.now.every(function (q) { return q.drop !== id; }); })[0];
      const withClaims = function (C2) { return Object.assign({}, MCP_SETTLED, { PRE: Object.assign({}, MCP_SETTLED.PRE, { claims: C2 }) }); };
      const hidden = function (C2) { const r = tryRender("TabDraft", props({ mc: withClaims(C2) })); return r.ok && !has(r.html, "df-signnow") && /no longer matches/.test(part(r.html, "df-claims-note")); };
      const cases = [];
      if (rival) { const c = JSON.parse(JSON.stringify(CS)); c.now[0].add = rival.id; cases.push(["a rival's player to sign now", c]); }
      if (mine) { const c = JSON.parse(JSON.stringify(CS)); c.now[0].add = mine; cases.push(["one of your own players to sign now", c]); }
      if (CS.next && CS.next.claims.length) { const c = JSON.parse(JSON.stringify(CS)); c.next.claims[0].drop = CS.now[0].drop; cases.push(["a next-run drop a signing already dropped", c]); }
      const missed = cases.filter(function (x) { return !hidden(x[1]); }).map(function (x) { return x[0]; });
      assert("D3-settled-an-owned-sign-now-player-or-a-drop-already-gone-hides-the-sheet", cases.length >= 2 && missed.length === 0,
        cases.length + " mutated sheets" + (missed.length ? ", drawn anyway: " + missed.join("; ") : ", each hidden behind the ownership note"));
      assert("D3-mutation-the-unmutated-sheet-is-not-hidden", !hidden(CS), "control");
    }
    // the landing and the checklist count the signings (draftClaimsView), never a claim
    const cv = F("draftClaimsView")(MCP_SETTLED, Date.parse(NOW), 0);
    const sg1 = function (x) { return (x >= 0 ? "+" : "−") + (Math.round(Math.abs(x) * 10) / 10).toFixed(1); };
    const want = CS.now.length ? CS.now.length + " to sign now, first " + lineOf(CS.now[0]) + " (" + sg1(CS.now[0].gain) + ")" + (CS.now.length > 1 ? "; together " : ": ") : "Nothing to sign now";
    // a week with nothing to sign: the next-run claims that dropped a player signed above go too, so the copy is a sheet the
    // builder could write (the tighter line checks hide any other)
    const CE = JSON.parse(JSON.stringify(CS)), signed = CS.now.map(function (q) { return q.add; }); CE.now = [];
    if (CE.next) CE.next.claims = CE.next.claims.filter(function (q) { return signed.indexOf(q.drop) < 0; });
    const cvE = F("draftClaimsView")(Object.assign({}, MCP_SETTLED, { PRE: Object.assign({}, MCP_SETTLED.PRE, { claims: CE }) }), Date.parse(NOW), 0);
    assert("D1-settled-the-landing-Draft-line-counts-the-signings-and-says-so-when-there-are-none",
      cv.state === "signnow" && cv.line.indexOf(want) === 0 && !/claim,|claims,|first choice/.test(cv.line) && cvE.state === "signnow" && cvE.line.indexOf("Nothing to sign now") === 0,
      "«" + cv.line + "» · with no sign-now line «" + cvE.line + "»");
    /* PRV1 (11 Dec 2026, page review finding 1): no next-run claim is lodged for a player the weekly plan drops in the very week
       he lands, before he plays. By the manager's rule (each gameweek's points first) the weekly line wins, since it raises that
       week, so the claim collapses: the assault leaves it out of the fifteen and searches the weekly plan again, and the sheet,
       the landing's count and Part M leave it out and name it apart. The assault here is the pipeline's own, rebuilt on the
       settled copy by this code (MCP_SETTLED). */
    {
      const DA = MCP_SETTLED.PRE.draftAssault;
      const arrival = function (A) { const wk = function (g) { return (A.weekly || []).filter(function (w) { return w.gw === g; })[0] || { moves: [] }; };
        return (A.best.moves || []).filter(function (m) { return m.when === "next" && m.from > A.gw && wk(m.from).moves.some(function (l) { return l.drop === m.add; }); }); };
      if (DA && DA.ok) {
        const bad = arrival(DA), lowers = (DA.best.collapsed || []).filter(function (c) { return !(c.week.without >= c.week.with - 1e-9 && c.total.without >= c.total.with - 0.05); });
        assert("PRV1-no-next-run-claim-in-the-fifteen-is-dropped-by-the-weekly-plan-in-the-week-he-lands-and-no-collapse-lowers-that-week",
          bad.length === 0 && lowers.length === 0, bad.map(lineOf).join("; ") + " · lowers " + JSON.stringify(lowers) + " · collapsed " + JSON.stringify(DA.best.collapsed || []));
        // mutation: the old assault (the collapsed claim back in the fifteen, and the weekly line that drops him on arrival)
        const X = JSON.parse(JSON.stringify(DA));
        if (COLs.length) { const c = COLs[0], w = X.weekly.filter(function (x) { return x.gw === c.gw; })[0];
          X.best.moves.push({ add: c.add, drop: c.drop, when: "next", from: c.gw }); w.moves = w.moves.filter(function (l) { return l.drop !== c.drop; }).concat([{ add: c.by, drop: c.add }]);
          assert("PRV1-mutation-the-old-assault-claiming-a-player-the-weekly-plan-drops-on-arrival-is-caught", arrival(X).length > 0, JSON.stringify(X.best.moves));
        } else {
          const w = X.weekly.filter(function (x) { return x.gw > X.gw && x.moves.length; })[0];
          if (w) { X.best.moves.push({ add: w.moves[0].drop, drop: w.moves[0].drop, when: "next", from: w.gw });
            assert("PRV1-mutation-a-planted-claim-the-weekly-plan-drops-on-arrival-is-caught", arrival(X).length > 0, JSON.stringify(X.best.moves)); }
          else console.log("SKIP PRV1-mutation-a-planted-claim-the-weekly-plan-drops-on-arrival-is-caught — the weekly plan makes no move after this week, so no claim can be dropped on arrival");
        }
      } else console.log("SKIP PRV1-no-next-run-claim-in-the-fifteen-is-dropped-by-the-weekly-plan-in-the-week-he-lands — no assault on the settled copy (" + (DA && DA.why) + ")");
      // the sheet, the landing and the checklist: a collapsed claim is not a row and not counted; it is named apart
      const uiRule = function (mc) { const r = tryRender("TabDraft", props({ mc: mc })), b = []; if (!r.ok) return ["threw"];
        const nrT = part(r.html, "df-nextrun"), colT = part(r.html, "df-nextrun-collapsed"), rowsT = nrT.replace(colT, ""), cl = F("draftClaimsView")(mc, Date.parse(NOW), 0);
        const C2 = mc.PRE.claims, cols = mc.PRE.draftAssault && mc.PRE.draftAssault.best && Array.isArray(mc.PRE.draftAssault.best.collapsed) ? mc.PRE.draftAssault.best.collapsed : [];
        const isC = function (q) { return cols.some(function (c) { return c.add === q.add && c.drop === q.drop; }); }, shown = C2.next ? C2.next.claims.filter(function (q) { return !isC(q); }) : [];
        (C2.next ? C2.next.claims : []).filter(isC).forEach(function (q) { if (rowsT.indexOf(lineOf(q) + " ") >= 0) b.push(lineOf(q) + " drawn as a claim row"); if (colT.indexOf(lineOf(q) + " is not claimed") < 0) b.push(lineOf(q) + " not named apart"); });
        if (cl.nextCount !== shown.length) b.push("the landing counts " + cl.nextCount + " claims, the sheet " + shown.length);
        if (shown.length && cl.nextFirst !== lineOf(shown[0])) b.push("the landing's first claim is " + cl.nextFirst);
        return b; };
      // the truth the UI is held to, independent of what the block says: the claims the weekly plan drops on arrival, worked out from
      // a stream that keeps every claim (the pipeline's own first search, before the collapse)
      const MC2 = MCP_SETTLED, colsOf = function (mc) { return mc.PRE.draftAssault.best.collapsed || []; };
      if (MC2.PRE.claims.next && MC2.PRE.claims.next.claims.length) {
        const C2 = MC2.PRE.claims, b0 = uiRule(MC2);
        assert("PRV1-the-sheet-the-landing-and-the-checklist-leave-a-collapsed-claim-out-and-name-it", b0.length === 0, b0.join("; ") + " · collapsed " + JSON.stringify(colsOf(MC2)));
        // planted where the block has none: its first next-run claim collapsed for a free agent of his position the plan could sign
        const plantMc = (function () { if (colsOf(MC2).length) return null; const q = C2.next.claims[0], fa = MC2.MC.players.filter(function (p) { return p.ds === "a" && p.st === "a" && ES.P[p.id] && ES.P[q.add] && ES.P[p.id].p === ES.P[q.add].p; })[0];
          if (!fa) return null; const A2 = JSON.parse(JSON.stringify(MC2.PRE.draftAssault)); A2.best.collapsed = [{ add: q.add, drop: q.drop, gw: C2.next.gw, by: fa.id, byHow: "free", instead: { add: fa.id, drop: q.drop, how: "free" }, week: { with: 0, without: 0 }, total: { with: 0, without: 0 } }];
          return Object.assign({}, MC2, { PRE: Object.assign({}, MC2.PRE, { draftAssault: A2 }) }); })();
        if (plantMc) assert("PRV1-planted-a-collapsed-first-claim-leaves-the-sheet-and-the-landing-count", uiRule(plantMc).length === 0 && F("draftClaimsView")(plantMc, Date.parse(NOW), 0).nextCount === C2.next.claims.length - 1, uiRule(plantMc).join("; "));
        // mutation: the collapse list ignored (the old sheet): the collapsed claim is a row again and counted
        const live = colsOf(MC2).length ? MC2 : plantMc;
        if (live) { const A3 = JSON.parse(JSON.stringify(live.PRE.draftAssault)), keep = A3.best.collapsed; A3.best.collapsed = [];
          const oldMc = Object.assign({}, live, { PRE: Object.assign({}, live.PRE, { draftAssault: A3 }) }), r3 = tryRender("TabDraft", props({ mc: oldMc })), nr3 = r3.ok ? part(r3.html, "df-nextrun") : "";
          // judged against the live collapse list: the old rendering draws the collapsed claim as a row
          const caught = keep.some(function (c) { return nr3.indexOf(lineOf(c) + " ") >= 0 && nr3.indexOf(lineOf(c) + " is not claimed") < 0; }) || F("draftClaimsView")(oldMc, Date.parse(NOW), 0).nextCount !== F("draftClaimsView")(live, Date.parse(NOW), 0).nextCount;
          assert("PRV1-mutation-the-old-sheet-that-ignores-the-collapse-is-caught", caught, nr3.slice(0, 300));
        } else console.log("SKIP PRV1-mutation-the-old-sheet-that-ignores-the-collapse-is-caught — no free agent of the claim's position to plant a collapse with");
      } else console.log("SKIP PRV1-the-sheet-the-landing-and-the-checklist-leave-a-collapsed-claim-out-and-name-it — the settled copy carries no next-run claim, so nothing can collapse");
      // Part M (partm.cjs --print on this tree's data): a collapsed claim is not listed to claim; it is named apart
      {
        const PREd = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pre.json"), "utf8")), DAd = PREd.draftAssault;
        const colD = DAd && DAd.ok && DAd.best && Array.isArray(DAd.best.collapsed) ? DAd.best.collapsed : null;
        if (colD && colD.length) {
          const pm = require("child_process").spawnSync(process.execPath, [path.join(ROOT, "pipeline", "partm.cjs"), "--print"], { cwd: ROOT, encoding: "utf8" });
          const dl = ((pm.stdout || "").split("\n").filter(function (l) { return l.indexOf("**Draft GW") === 0; })[0] || ""), k = dl.indexOf("claim at the next waiver run");
          const listT = k >= 0 ? dl.slice(k, dl.indexOf(". ", dl.indexOf("): ", k) + 3) + 1) : "";
          const pmRule = function (t, lt) { return colD.every(function (c) { const L = nmS(c.add) + " for " + nmS(c.drop); return lt.indexOf(L + " (") < 0 && t.indexOf(L + " is not claimed") >= 0; }); };
          assert("PRV1-Part-M-leaves-a-collapsed-claim-off-the-next-run-list-and-names-it", dl.length > 0 && pmRule(dl, listT), dl.slice(0, 600));
          const c0 = colD[0], fakeL = (listT || "claim at the next waiver run (x): ") + " " + nmS(c0.add) + " for " + nmS(c0.drop) + " (MID)";
          assert("PRV1-mutation-Part-M's-old-list-with-the-collapsed-claim-is-caught", !pmRule(dl.replace(nmS(c0.add) + " for " + nmS(c0.drop) + " is not claimed", ""), fakeL), fakeL);
        } else console.log("SKIP PRV1-Part-M-leaves-a-collapsed-claim-off-the-next-run-list-and-names-it — data/pre.json on this tree carries no collapsed claim (built before the rule, or none collapses this week)");
      }
      // E-263 (22 Dec 2026, the independent read): before the run Part M says whose backup each line is, so that six claims for two places do not read as six signings
      {
        const Cd = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pre.json"), "utf8")).claims, Kd = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8"));
        if (Cd && Cd.phase !== "free" && !Kd.draft.waiversProcessed && Array.isArray(Cd.sheet) && Cd.sheet.length) {
          const byId = {}; Kd.players.forEach(function (p) { byId[p.id] = p; });
          const pm = require("child_process").spawnSync(process.execPath, [path.join(ROOT, "pipeline", "partm.cjs"), "--print"], { cwd: ROOT, encoding: "utf8" });
          const dl = ((pm.stdout || "").split("\n").filter(function (l) { return l.indexOf("**Draft GW") === 0; })[0] || "");
          const listOf = function (kind) { return "Lodge in this order: " + Cd.sheet.map(function (q) { return byId[q.add].n + " for " + byId[q.drop].n + " (" + EN.POS[byId[q.add].p] + ")" + (kind(q) ? ", backup " + (q.of != null ? "for " + byId[q.of].n : "(another drop)") : ""); }).join("; ") + ". "; };
          const isB = function (q) { return q.kind === "backup"; }, nB = Cd.sheet.filter(isB).length;
          assert("E-263-Part-M-says-whose-backup-each-claim-is", dl.indexOf(listOf(isB)) >= 0 && (nB === 0 || dl.indexOf(listOf(function () { return false; })) < 0), nB + " backups of " + Cd.sheet.length + " claims · " + dl.slice(0, 420));
          assert("E-263-mutation-the-list-with-every-line-read-as-a-first-choice,-or-every-line-as-a-backup,-is-not-what-Part-M-prints", (nB === 0 || dl.indexOf(listOf(function () { return false; })) < 0) && (nB === Cd.sheet.length || dl.indexOf(listOf(function () { return true; })) < 0), "");
        } else console.log("SKIP E-263-Part-M-says-whose-backup-each-claim-is — the week's waivers have run, so Part M lists signings");
      }
    }
    /* PRV2 (11 Dec 2026, page review finding 2): the Draft quick check is the older five-week engine. Wherever the claims sheet is
       drawn it is headed by the note the Classic quick panels carry (the sheet is the instruction; this is a second opinion; where
       it disagrees, the sheet stands), and while the sheet has nothing to sign it never words its rows as signings. */
    {
      const qOpen = { mode: "full", tab: "draft", open: { "df-waivers": true, "df-claims": true }, reveals: {} };
      const qText = function (mc) { const r = tryRender("TabDraft", props({ mc: mc, ui: qOpen })); if (!r.ok) return null;
        const a = r.html.indexOf('data-testid="sec-df-waivers"'); return a < 0 ? "" : plain(r.html.slice(a)); };
      const nothingOf = function (mc) { const d = F("draftTabView")(mc, Date.parse(NOW), 0); return (d.claims.state === "signnow" || d.claims.state === "nextonly") && (!d.claims.signLines.length || !!d.claims.signClosed); };
      const qRule = function (t, nothing) { const b = [];
        if (t.indexOf("The claims sheet above is the instruction") < 0 || t.indexOf("where it disagrees, the sheet stands") < 0) b.push("no instruction note");
        if (nothing && /rows are signings|signings now, if|Sign only what/.test(t)) b.push("rows worded as signings while the sheet has nothing to sign");
        if (nothing && t.indexOf("nothing to sign now") < 0) b.push("the note does not say the sheet has nothing to sign");
        return b; };
      const tS = qText(MCP_SETTLED), nS2 = nothingOf(MCP_SETTLED);
      const OLD_SCOPE = "Waivers have settled, so these rows are signings now, if the player is still free; the next rebuild re-checks them.";
      if (tS !== null && nS2) {
        assert("PRV2-the-quick-check-is-headed-as-a-second-opinion-and-never-signs-while-the-sheet-has-nothing-to-sign", qRule(tS, true).length === 0, qRule(tS, true).join("; ") + " · «" + tS.slice(0, 400) + "»");
        assert("PRV2-mutation-the-old-panel-with-no-note-and-'these-rows-are-signings-now'-is-caught", qRule(tS.replace(/The claims sheet above is the instruction[^.]*\.[^.]*\./, "").replace(/Waivers have settled\. These rows[^.]*\./, OLD_SCOPE), true).length > 0, "");
      } else if (tS !== null) console.log("SKIP PRV2-the-quick-check-...-nothing-to-sign — the settled sheet on this block has lines to sign; the planted empty case below holds the rule");
      else assert("PRV2-the-quick-check-renders-on-the-settled-block", false, "threw");
      // planted: the same block with nothing to sign (the sign-now part emptied) and, where the block has a line, one with a line
      const CEm = JSON.parse(JSON.stringify(MCP_SETTLED.PRE.claims)), signedQ = CEm.now.map(function (q) { return q.add; }); CEm.now = [];
      if (CEm.next) CEm.next.claims = CEm.next.claims.filter(function (q) { return signedQ.indexOf(q.drop) < 0; });
      const mEmpty = Object.assign({}, MCP_SETTLED, { PRE: Object.assign({}, MCP_SETTLED.PRE, { claims: CEm }) }), tE = qText(mEmpty);
      assert("PRV2-planted-nothing-to-sign-reads-as-a-second-opinion-and-says-none-is-to-be-made", tE !== null && nothingOf(mEmpty) && qRule(tE, true).length === 0 && tE.indexOf("none of them is to be made") >= 0, tE ? tE.slice(0, 300) : "threw");
      if (MCP_SIGN) { const tL = qText(MCP_SIGN), d = F("draftTabView")(MCP_SIGN, Date.parse(NOW), 0);
        assert("PRV2-planted-a-sheet-with-lines-to-sign-points-at-the-sheet-and-says-sign-only-what-it-lists", tL !== null && d.claims.signLines.length > 0 && qRule(tL, false).length === 0 && tL.indexOf("Sign only what the sheet above lists") >= 0 && tL.indexOf(OLD_SCOPE) < 0, tL ? tL.slice(0, 300) : "threw"); }
      // the pre-run phase keeps its own wording (the sheet is lodged, not signed)
      const hq = F("draftQuickHead")({ claims: { state: "sheet", signLines: [], nextLines: [] } }, false);
      assert("PRV2-before-the-run-the-quick-check-points-at-the-claims-sheet-and-is-total-on-junk", hq.head.indexOf("The claims sheet above is the instruction") === 0 && /lodge the sheet/.test(hq.scope) &&
        [null, undefined, 3, "x", [], { claims: 7 }, { claims: { state: 9, signLines: "a" } }].every(function (j) { const o = F("draftQuickHead")(j, j); return o && typeof o.head === "string" && typeof o.scope === "string"; }), JSON.stringify(hq));
    }
  }

  // a typed match price hides every build-time answer behind a note naming the Odds tab; nothing else is lost
  {
    const r = tryRender("TabDraft", props({ ctx: CTX_MKT, state: STATE_MKT, ui: uiOpen({ "df-solved": true, "df-trades": true }) }));
    const n1 = r.ok ? part(r.html, "df-claims-note") : "", n2 = r.ok ? part(r.html, "df-solved-note") : "", n3 = r.ok ? part(r.html, "df-trades-note") : "";
    assert("D3-a-typed-match-price-hides-the-sheet-the-solved-roster-and-the-trades-behind-notes-naming-the-Odds-tab",
      r.ok && [n1, n2, n3].every(function (s) { return /Odds tab/.test(s); }) && !has(r.html, "df-sheet") && !has(r.html, "df-solved") && !has(r.html, "df-trades") &&
        has(r.html, "df-phase") && has(r.html, "df-horizon"),
      "«" + n1 + "» «" + n2 + "» «" + n3 + "»");
  }

  // no sheet in this build, a settled waiver run by the clock, a sheet from another plan: each says so
  {
    const noC = { MC: MB, PLAN: SP, PRE: { hash: PR.hash }, E: EN };
    const rNo = tryRender("TabDraft", props({ mc: noC, ui: uiOpen({ "df-trades": true }) }));
    const late = new Date(Date.parse(ev.wv) + 3600000).toISOString();
    const rLate = tryRender("TabDraft", props({ ctx: F("buildCtx")(LIVE, baseState, late) }));
    const PR3 = JSON.parse(JSON.stringify(PR)); PR3.hash = "0000000000000000";
    const rOther = tryRender("TabDraft", props({ mc: { MC: MB, PLAN: SP, PRE: PR3, E: EN } }));
    const note = function (r, id) { return r.ok ? part(r.html, id) : "threw " + (r.err && r.err.message); };
    assert("D3-no-sheet-a-settled-waiver-run-or-a-sheet-from-another-plan-says-so-instead-of-a-sheet",
      /not in this build's data/.test(note(rNo, "df-claims-note")) && /not in this build's data/.test(note(rNo, "df-trades-note")) && has(rNo.html || "", "df-phase") &&
        /settled/.test(note(rLate, "df-claims-note")) && !has(rLate.html || "", "df-sheet") &&
        /different plan/.test(note(rOther, "df-claims-note")) && !has(rOther.html || "", "df-sheet"),
      "no sheet «" + note(rNo, "df-claims-note") + "» · at " + late + " «" + note(rLate, "df-claims-note") + "» · other plan «" + note(rOther, "df-claims-note") + "»");
  }

  // two games, two currencies (§1.1), and the Part G word gate on the component alone
  {
    const txt = visibleText(h1), words = wordsOf(h1);
    assert("D3-the-draft-tab-first-paint-is-labelled-Draft-and-carries-no-Classic-figure", /\bDraft\b/.test(txt) && !/\bClassic\b/i.test(txt),
      (txt.match(/\bClassic\b/gi) || []).length + " mentions of Classic on first paint");
    assert("D3-the-draft-tab-first-paint-stays-under-the-500-word-gate-on-the-component-alone", words > 0 && words < 500, words + " visible words");
  }
})();

/* ---------------------------------------------------------------- 6c++. The refresh that runs from the app (16 Oct 2026, E-171)

   The helpers behind the routine: the get_trigger payload read, the open-time rule (stale and quiet), one sentence per
   connector failure with its own fix, and the Lab's line; then the Lab and the header rendered with the routine on. Every
   input here is built in the test (a synthetic payload, never a live one). */
(function () {
  const run = F("routineRun"), due = F("autoRefreshDue"), errT = F("routineErrorText"), line = F("routineLine");
  if (!assert("R-refresh-the-helpers-are-top-level-functions", [run, due, errT, line].every(function (f) { return typeof f === "function"; }), "missing helper")) return;
  const T0 = Date.parse("2026-10-16T09:00:00Z"), iso = function (ms) { return new Date(ms).toISOString(); };
  const pay = { trigger: { id: "trig_test", enabled: true, next_run_at: iso(T0 + 90 * 60000), last_fired_at: iso(T0 - 30 * 60000),   // frozen-ok: a synthetic payload
    last_run: { status: "ROUTINE_RUN_STATUS_SUCCEEDED", fired_at: iso(T0 - 30 * 60000), finished_at: iso(T0 - 20 * 60000) } } };
  const r = run(pay), junk = [null, undefined, 3, "x", [], { trigger: [] }, { last_run: "x" }].map(run);
  assert("R-refresh-routineRun-reads-the-trigger-payload-and-nothing-else",
    r.ok && r.enabled === true && r.lastFired === pay.trigger.last_fired_at && r.status === "succeeded" && r.next === pay.trigger.next_run_at && r.finished === pay.trigger.last_run.finished_at &&
      junk.every(function (j) { return j && j.ok === false; }), JSON.stringify(r));
  const cfg = { staleH: 2, quietMin: 60 };
  const cases = [
    [due(1.5, r, T0, cfg), false, "fresh"], [due(5, run({ trigger: { enabled: true, last_fired_at: iso(T0 - 3 * 3600000) } }), T0, cfg), true, "stale"],
    [due(5, r, T0, cfg), false, "recent"], [due(5, run({ trigger: { enabled: false } }), T0, cfg), false, "paused"], [due(null, null, T0, cfg), true, "unknown age"], [due(50, run({ trigger: { enabled: true } }), T0, { staleH: 2, quietMin: 60, autoOnOpen: false }), false, "off"]];
  assert("R-refresh-opening-starts-one-only-when-the-data-is-stale-the-routine-is-on-and-nothing-started-in-the-quiet-window",
    cases.every(function (c) { return c[0].due === c[1] && c[0].why === c[2]; }), JSON.stringify(cases.map(function (c) { return c[0]; })));
  const codes = ["needs_reauth", "server_not_connected", "approval_required", "blocked_by_policy", "tool_error", "server_unavailable"];
  const texts = codes.map(function (c) { return errT(c, "Claude Code Remote", true); });
  assert("R-refresh-each-connector-failure-with-its-own-fix-has-its-own-sentence-and-an-ambiguous-start-says-it-may-have-gone-through",
    new Set(texts).size === codes.length && /Reconnect Claude Code Remote/.test(texts[0]) && /Add Claude Code Remote/.test(texts[1]) && /Permissions menu/.test(texts[2]) &&
      /may still have started/.test(texts[5]) && !/may still have started/.test(errT("server_unavailable", "Claude Code Remote", false)) && typeof errT(undefined) === "string",
    texts.join(" | "));
  const L = line(r), Lp = line(run({ trigger: { enabled: false, last_fired_at: pay.trigger.last_fired_at } }));
  assert("R-refresh-the-Lab-line-names-the-last-start-in-SAST-with-its-outcome-and-the-next-run-or-paused",
    /^Scheduled refresh: last started .+ SAST \(succeeded\); next .+ SAST\.$/.test(L) && /paused\.$/.test(Lp) && line(null) === "Scheduled refresh: no run recorded yet.", L + " | " + Lp);
  const lab = tryRender("TabLab", FIX.TabLab.variants[FIX.TabLab.variants.length - 1]);
  const txt = lab.ok ? visibleText(lab.html) : "";
  assert("R-refresh-the-Lab-with-the-routine-on-offers-one-refresh-and-drops-the-web-search-pairing",
    lab.ok && lab.html.indexOf('data-testid="lab-routine"') >= 0 && /Refresh everything now/.test(txt) && lab.html.indexOf('data-testid="refresh-pair"') < 0 && !/One search, one JSON reply/.test(txt),
    lab.ok ? txt.slice(0, 300) : String(lab.err && lab.err.message));
  const hd = tryRender("Header", { ctx: CTX, onRefresh: noop, onMenu: noop, menuOpen: false, busy: false, routine: true });
  assert("R-refresh-the-header-button-says-what-it-does-when-the-routine-is-on", hd.ok && /aria-label="Refresh everything now"/.test(hd.html), hd.ok ? "" : String(hd.err && hd.err.message));
})();

/* ---------------------------------------------------------------- 6c+. The route to first by GW19 (15 Oct 2026)

   The manager: "Make sure that a clear plan exists to win draft and all my mini leagues by the end of gw19". The Rivals
   tab's rv-route and the Draft tab's df-route are rendered and every figure is derived here: the Classic side from the
   snapshot (LIVE's standings, each leader's season and chips, the game's average, the plan's weeks), the Draft side from
   the engine's own titleRace run again on the same draws and seed. Neither section may show a chance of winning (E4). */
(function () {
  const EN = MCP ? MCP.E : null, MB = MCP ? MCP.MC : null, SP = MCP ? MCP.PLAN : null;
  if (!assert("R-route-the-blocks-the-route-reads-are-in-the-build", !!(EN && MB && SP && LIVE && LIVE.rivals), "no MC block or no rivals")) return;
  const secOf = function (html, id) { const a = html.indexOf('data-section="' + id + '"'); if (a < 0) return ""; const b = html.indexOf('data-section="', a + 10); return html.slice(a, b < 0 ? html.length : b); };
  const f1 = function (x) { return Number(x).toFixed(1); };
  // decoded text: team and league names carry "&" and apostrophes, which React writes as entities
  const txt = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
  };
  const MAP = { wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" };
  const paceOf = function (rows) { const ok = (rows || []).filter(function (r) { return Array.isArray(r) && r[0] >= 1; }); return ok.length ? ok.reduce(function (a, r) { return a + r[1] - (r[2] || 0); }, 0) / ok.length : null; };
  const leftOf = function (chips) { const used = (chips || []).filter(function (c) { return c.event <= 19 && MAP[c.name]; }).map(function (c) { return MAP[c.name]; }); return ["WC", "FH", "BB", "TC"].filter(function (k) { return used.indexOf(k) < 0; }); };
  const me = Number(LIVE.entry.id), next = Number(LIVE.next_event);
  const lv = F("landingPlanView")(MCP, CTX, { locked: false, overrides: F("overrideCount")(CTX) });
  const PLW = lv.state === "solved" && SP.plan && Array.isArray(SP.plan.weeks) ? SP.plan.weeks : [];
  const end = PLW.length ? PLW[PLW.length - 1].gw : 19, weeks = end - next + 1;
  const ppw = PLW.length ? PLW.reduce(function (a, w) { return a + w.epNet; }, 0) / PLW.length : null;
  const evs = LIVE.events.filter(function (e) { return e.finished === true && isFinite(e.average_entry_score); });
  const game = evs.reduce(function (a, e) { return a + e.average_entry_score; }, 0) / evs.length;
  const myPace = paceOf(LIVE.history.current.map(function (c) { return [c.event, c.points, c.event_transfers_cost]; }));
  const rivProps = function (over) {
    const p = {}; Object.keys(FIX.TabRivals.props).forEach(function (k) { p[k] = FIX.TabRivals.props[k]; });
    p.ui = { mode: "full", tab: "rivals", open: { "rv-route": true }, reveals: { "rv-route-each": true } };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; }); return p;
  };
  const r1 = tryRender("TabRivals", rivProps({}));
  if (!assert("R-route-the-rivals-tab-renders-with-the-route-open", r1.ok && r1.html.indexOf('data-testid="rv-route"') >= 0, r1.ok ? "no rv-route" : r1.err && r1.err.message)) return;
  const S = txt(secOf(r1.html, "rv-route"));
  // each league: gap, the weeks it is shared over, the leader's pace net of hits and the set-1 chips they hold, in table order
  const rows = [], held = { n: 0, of: 0 }, closeAtGame = [], shortAtGame = [];
  let anyAtPace = false;
  LIVE.leagues.forEach(function (L) {
    const st = L.standings.slice().sort(function (a, b) { return a.rank - b.rank; });
    const mine = st.filter(function (r) { return r.entry === me; })[0], lead = st.filter(function (r) { return r.entry !== me; })[0];
    const started = !!mine && mine.rank > 0 && st.some(function (r) { return r.total !== 0; });
    if (!started || !lead) { rows.push(L.name + " No scores yet — — —"); return; }
    const gap = lead.total - mine.total, R = LIVE.rivals[String(lead.entry)] || {}, pace = Array.isArray(R.gws) ? paceOf(R.gws) : null;
    const left = Array.isArray(R.chips) ? leftOf(R.chips) : null;
    if (left) { held.n += left.length; held.of += 4; }
    rows.push(L.name + " Leader's chips: " + (left ? (left.length ? left.join(" ") : "none") : "?") + " " + (gap <= 0 ? "+" + Math.abs(gap) : gap) + " " + (gap > 0 ? f1(gap / weeks) : "—") + " " + (pace === null ? "—" : f1(pace)));
    if (ppw !== null && gap > 0) {
      const at = function (rate) { const edge = ppw - rate; return edge > 0 && next + Math.ceil(gap / edge - 1e-9) - 1 <= end ? next + Math.ceil(gap / edge - 1e-9) - 1 : null; };
      if (pace !== null && at(pace) !== null) anyAtPace = true;
      if (at(game) !== null) closeAtGame.push(L.name); else shortAtGame.push(L.name);
    }
  });
  let at = -1;
  const outOfOrder = rows.filter(function (x) { const k = S.indexOf(x, at + 1); if (k < 0) return true; at = k; return false; });
  assert("R-route-classic-every-league-row-is-the-snapshot's-gap-shared-over-the-weeks-left-the-leader's-pace-and-chips",
    outOfOrder.length === 0 && rows.length === LIVE.leagues.length, outOfOrder.length ? "missing «" + outOfOrder.join("» «") + "» in «" + S.slice(0, 500) + "»" : "");
  const headWant = [weeks + " gameweeks to GW" + end + ".", "averaged " + f1(myPace), "the game " + f1(game), "the leaders hold " + held.n + " of their " + held.of + "."]
    .concat(ppw !== null ? ["The plan of record expects " + f1(ppw) + " a week to then"] : []);
  assert("R-route-classic-the-head-gives-the-weeks-each-pace-and-the-chips-held-on-both-sides",
    headWant.every(function (x) { return S.indexOf(x) >= 0; }), "want «" + headWant.join("» «") + "» in «" + S.slice(0, 400) + "»");
  if (ppw !== null) {
    const V = txt(secOf(r1.html, "rv-route").slice(secOf(r1.html, "rv-route").indexOf('data-testid="rv-route-verdict"')));
    assert("R-route-classic-the-verdict-names-the-leagues-the-plan-closes-at-the-game's-pace-and-the-ones-that-need-differentials",
      (anyAtPace || /no league closes on expected points alone/.test(V)) && closeAtGame.every(function (n) { return V.indexOf(n) >= 0; }) &&
        shortAtGame.every(function (n) { return V.indexOf(n) >= 0; }) && (!shortAtGame.length || /need more than expected points/.test(V)),
      "close «" + closeAtGame.join(", ") + "» short «" + shortAtGame.join(", ") + "» · «" + V.slice(0, 500) + "»");
  }
  const lines = (r1.html.match(/data-testid="rv-route-line"/g) || []).length;
  assert("R-route-classic-league-by-league-has-a-line-for-every-league-and-no-section-shows-a-chance-of-winning",
    lines === LIVE.leagues.length && !/\d\s*%/.test(S) && !/chance of (winning|first)/i.test(S), lines + " lines · " + (S.match(/[^ ]*%[^ ]*/g) || []).join(" "));
  // moved: lead one league, and strip one leader's season, then the row says so instead of inventing a figure
  {
    const L2 = JSON.parse(JSON.stringify(LIVE)), Lg = L2.leagues.filter(function (L) { return L.standings.some(function (r) { return r.entry === me; }); })[0];
    const myRow = Lg.standings.filter(function (r) { return r.entry === me; })[0], top = Lg.standings.slice().sort(function (a, b) { return b.total - a.total; })[0];
    myRow.total = top.total + 12; Lg.standings.forEach(function (r) { r.rank = r.entry === me ? 1 : r.rank + (r.rank < myRow.rank ? 1 : 0); }); myRow.rank = 1;
    const Lo = L2.leagues.filter(function (L) { return L !== Lg && L.standings.some(function (r) { return r.entry === me; }); })[0];
    const ldr = Lo.standings.slice().sort(function (a, b) { return a.rank - b.rank; }).filter(function (r) { return r.entry !== me; })[0];
    delete L2.rivals[String(ldr.entry)].gws; delete L2.rivals[String(ldr.entry)].chips;
    const r2 = tryRender("TabRivals", rivProps({ ctx: ctxOf(L2, baseState) }));
    const S2 = r2.ok ? txt(secOf(r2.html, "rv-route")) : "";
    assert("R-route-classic-moved-a-league-you-lead-shows-the-lead-and-a-leader-without-a-season-is-said-not-guessed",
      r2.ok && new RegExp(Lg.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " Leader's chips: .+? \\+12 — ").test(S2) && /You lead by 12/.test(S2) &&
        S2.indexOf(Lo.name + " Leader's chips: ? ") >= 0 && /not in this build's data/.test(S2),
      r2.ok ? "«" + S2.slice(0, 600) + "»" : String(r2.err && r2.err.message));
    // E-186: the survivor panel. With no block it says the standings arrive with the refresh; with one it shows who is
    // still in, the manager's state and a risk band, never a bare percentage.
    const svOpen = function (live) { const p = rivProps({ ctx: ctxOf(live, baseState) }); p.ui = { mode: "full", tab: "rivals", open: { "rv-survivor": true }, reveals: {} }; return tryRender("TabRivals", p); };
    const L3 = JSON.parse(JSON.stringify(LIVE)); delete L3.survivor;
    const s0 = svOpen(L3), T0 = s0.ok ? txt(secOf(s0.html, "rv-survivor")) : "";
    const L4 = JSON.parse(JSON.stringify(LIVE)); const cur = Number(L4.current_event);
    /* (4 Dec 2026, ERRORS.md E-231) Restated. The fixture was four members with the manager on the lowest score every week and
       the check asked for "Still in 4 of 4", which held only while no elimination week had been played: from GW13 the lowest
       score goes out each week, so the fixture put the manager out the moment GW13 counted, and the check went red on the
       league's own rule. The fixture now follows the rule in any week: the first elimination week is read off the panel's own
       sentence, one member has gone for each week counted so far (K), there are always three rivals left, scores are five
       apart so nobody ties, and the manager is the top scorer in one world and the bottom one in the other. */
    // the first elimination week is the rule as written (CLAUDE.md N1, "From GW13 the lowest gameweek score ..."); the panel's own sentence must say the same week
    const svRule = Number((/From GW(\d+) the lowest gameweek score after hits/.exec(fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8")) || [])[1]) || 0;
    const svSaid = Number((/from GW(\d+)/.exec(T0) || [])[1]) || 0, svFrom = svRule && svRule === svSaid ? svRule : 0, svK = svFrom ? Math.max(0, cur - svFrom + 1) : 0, svRiv = svK + 3;
    const svWorld = function (meTop) { const ids = [me]; for (let i = 0; i < svRiv; i++) ids.push(11 + i);
      return { id: 817455, members: ids.map(function (e, i) { const lvl = e === me ? (meTop ? svRiv + 1 : -1) : i; const gws = []; for (let g = 1; g <= cur; g++) gws.push([g, 50 + 5 * lvl + (g % 3), 0]); return { entry: e, gws: gws }; }) }; };
    L4.survivor = svWorld(true);
    const s1 = svOpen(L4), T1 = s1.ok ? txt(secOf(s1.html, "rv-survivor")) : "";
    const L4b = JSON.parse(JSON.stringify(LIVE)); L4b.survivor = svWorld(false);
    const s1b = svOpen(L4b), T1b = s1b.ok ? txt(secOf(s1b.html, "rv-survivor")) : "", svLeft = (svRiv + 1 - svK) + " of " + (svRiv + 1);
    // 1 Dec 2026: a table FPL is recalculating (a team joined: place 0, every total 0) is not "no scores yet". Two leagues are
    // built here from the block's own: one that had a place last gameweek (recalculating) and one that never had (not started).
    { const tbOpen = function (live) { const p = rivProps({ ctx: ctxOf(live, baseState) }); p.ui = { mode: "full", tab: "rivals", open: { "rv-table": true }, reveals: {} }; return tryRender("TabRivals", p); };
      const zero = function (lg, name, last) { lg.name = name; lg.rank = 0; lg.last_rank = last; lg.standings.forEach(function (r) { r.total = 0; r.rank = 0; }); return lg; };
      const L5 = JSON.parse(JSON.stringify(LIVE)), two = L5.leagues.filter(function (l) { return Array.isArray(l.standings) && l.standings.length > 1; });
      if (assert("RV-table-the-block-carries-two-leagues-with-tables-to-build-the-recalculating-fixture-on", two.length >= 2, two.length + " leagues with standings")) {
        zero(two[0], "Recalc League A", 15); zero(two[1], "Unstarted League B", 0);
        const t5 = tbOpen(L5), T5 = t5.ok ? txt(secOf(t5.html, "rv-table")) : "", note5 = t5.ok ? (/data-testid="rv-table-recalc"[^>]*>([^<]*)</.exec(t5.html) || [])[1] || "" : "";
        assert("RV-table-a-table-FPL-is-recalculating-is-named-as-that-with-last-week's-place-and-never-as-no-scores-yet",
          t5.ok && T5.indexOf("Recalc League A · recalculating") >= 0 && T5.indexOf("Recalc League A · no scores yet") < 0 &&
          /^FPL is recalculating /.test(note5) && note5.indexOf("Recalc League A (you were 15th after the last gameweek)") >= 0 && /no place or gap until it has finished/.test(note5),
          t5.ok ? "note «" + note5 + "» table «" + T5.slice(0, 260) + "»" : String(t5.err && t5.err.message));
        assert("RV-table-a-league-that-never-had-a-place-still-says-no-scores-yet-and-is-not-in-the-recalculating-note",
          t5.ok && T5.indexOf("Unstarted League B · no scores yet") >= 0 && T5.indexOf("Unstarted League B · recalculating") < 0 && note5.indexOf("Unstarted League B") < 0, "note «" + note5 + "»");
        // and a block with every table started carries no note and neither label
        const L6 = JSON.parse(JSON.stringify(LIVE)); L6.leagues.forEach(function (l, i) { l.rank = l.rank || i + 1; l.last_rank = l.last_rank || i + 1; (l.standings || []).forEach(function (r, j) { r.total = 500 - 3 * j; r.rank = j + 1; }); });
        const t6 = tbOpen(L6), T6 = t6.ok ? txt(secOf(t6.html, "rv-table")) : "";
        assert("RV-table-with-every-table-started-there-is-no-recalculating-note-and-neither-label",
          t6.ok && t6.html.indexOf('data-testid="rv-table-recalc"') < 0 && T6.indexOf("recalculating") < 0 && T6.indexOf("no scores yet") < 0 && L6.leagues.length > 0, t6.ok ? T6.slice(0, 200) : String(t6.err && t6.err.message));
      } }
    // N2b: the as-is panels. Classic: eleven, captain and bench from the fifteen owned today; Draft: eleven and bench from the roster.
    const asIs = function (tab, sid) { const p = {}; Object.keys(FIX[tab].props).forEach(function (k) { p[k] = FIX[tab].props[k]; });
      p.ui = { mode: "full", tab: tab === "TabSquad" ? "squad" : "draft", open: {}, reveals: {} }; p.ui.open[sid] = true; return tryRender(tab, p); };
    const aC = asIs("TabSquad", "sq-asis"), TC = aC.ok ? txt(secOf(aC.html, "sq-asis")) : "";
    const aD = asIs("TabDraft", "df-asis"), TD = aD.ok ? txt(secOf(aD.html, "df-asis")) : "";
    const elevenOf = function (t) { const m = t.match(/Starting eleven \(([0-9-]+)\) ([^]*?)(Captain|Bench)/); return m ? m[2].split(",").map(function (x) { return x.trim(); }).filter(Boolean) : []; };
    assert("N2b-as-is-elevens-and-benches-show-in-both-games",
      aC.ok && elevenOf(TC).length === 11 && /Captain, vice \S/.test(TC) && /Bench, in order \S/.test(TC) && aD.ok && elevenOf(TD).length === 11 && /Bench, in order \S/.test(TD) && !/Captain/.test(TD),
      "Classic «" + TC.slice(0, 300) + "» Draft «" + TD.slice(0, 300) + "»" + (aC.ok ? "" : " C " + String(aC.err && aC.err.message)) + (aD.ok ? "" : " D " + String(aD.err && aD.err.message)));
    assert("SURVIVOR-panel-waits-for-its-data-then-shows-alive-count-state-and-a-band",
      s0.ok && /arrive with the next refresh/.test(T0) && svFrom > 0 && s1.ok && T1.indexOf("Still in " + svLeft) >= 0 && /You alive/.test(T1) && /(low|medium|high)/.test(T1) && !/\d+(\.\d+)?%(?! \))/.test(T1.replace(/under 5%|over 15%/g, "")),
      "first elimination week GW" + svRule + " by the written rule, GW" + svSaid + " on the panel, " + svK + " counted so far, expecting " + svLeft + " · «" + T0.slice(0, 160) + "» «" + T1.slice(0, 400) + "»" + (s1.ok ? "" : " " + String(s1.err && s1.err.message)));
    assert("SURVIVOR-the-manager-on-the-lowest-score-is-shown-out-once-an-elimination-week-has-counted-and-alive-before-it",
      s1b.ok && T1b.indexOf("Still in " + svLeft) >= 0 && (svK >= 1 ? /You out/.test(T1b) && !/You alive/.test(T1b) : /You alive/.test(T1b)),
      svK + " weeks counted · «" + T1b.slice(0, 240) + "»" + (s1b.ok ? "" : " " + String(s1b.err && s1b.err.message)));
  }

  // the Draft race: the engine's own titleRace on the same draws and seed, rows by expected points, and what first takes
  const P = F("draftRouteParams")(), dEnd = Math.min(19, EN.CFG.draftEndApi), nm = MB.draft.me;
  const race = EN.titleRace(MB.gw.next, dEnd, P.draws, P.seed);
  const now = {}; MB.draft.standings.forEach(function (s) { now[s.name] = s.pts; });
  const dProps = function (over) {
    const p = {}; Object.keys(FIX.TabDraft.props).forEach(function (k) { p[k] = FIX.TabDraft.props[k]; });
    p.ui = { mode: "full", tab: "draft", open: { "df-route": true }, reveals: {} };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; }); return p;
  };
  const d1 = tryRender("TabDraft", dProps({}));
  if (!assert("R-route-the-draft-tab-renders-with-the-race-open", d1.ok && d1.html.indexOf('data-testid="df-route"') >= 0, d1.ok ? "no df-route" : d1.err && d1.err.message)) return;
  const D = txt(secOf(d1.html, "df-route"));
  const dRows = race.slice().sort(function (a, b) { return b.pts - a.pts || a.pos - b.pos; }).map(function (x) { return x.name + " " + (now[x.name] || 0) + " " + f1(x.pts) + " " + f1(x.pos); });
  at = -1;
  const dMiss = dRows.filter(function (x) { const k = D.indexOf(x, at + 1); if (k < 0) return true; at = k; return false; });
  assert("R-route-draft-the-table-is-the-engine's-race-to-GW19-by-expected-league-points-with-the-average-finish",
    dMiss.length === 0 && D.indexOf("GW" + dEnd) >= 0, dMiss.length ? "missing «" + dMiss.join("» «") + "» in «" + D.slice(0, 500) + "»" : "");
  const mine = race.filter(function (x) { return x.name === nm; })[0], others = race.filter(function (x) { return x.name !== nm; }).sort(function (a, b) { return b.pts - a.pts; });
  const games = MB.draft.matches.filter(function (m) { return !m.fin && m.gw >= MB.gw.next && m.gw <= dEnd && (m.a === nm || m.b === nm); });
  const needW = Math.max(0, Math.ceil((others[0].pts - now[nm]) / 3 - 1e-9)), expW = Math.max(0, (mine.pts - now[nm]) / 3);
  const top2 = others.slice(0, 2).map(function (x) { return x.name; });
  const sixes = games.filter(function (m) { return top2.indexOf(m.a === nm ? m.b : m.a) >= 0; }).map(function (m) { return "GW" + m.gw + " " + (m.a === nm ? m.b : m.a); });
  // the audit of 30 Nov, restated (E-193): the expected figure is the total at the stop and the part of it from the matches left;
  // a target beyond every remaining match reads "out of reach", never a count of wins larger than the matches
  const reach = needW > games.length;
  const lineWant = ["First at GW" + dEnd + " takes about " + Math.ceil(others[0].pts) + " league points", "(" + others[0].name + ")", "You have " + now[nm],
    "the model expects " + f1(mine.pts) + " at GW" + dEnd + ", " + f1(mine.pts - now[nm]) + " of them from your " + games.length,
    reach ? "first is out of reach by GW" + dEnd + ", since " + games.length + (games.length === 1 ? " win" : " wins") + " from " + games.length + " would reach " + (now[nm] + 3 * games.length)
      : "about " + needW + (needW === 1 ? " win" : " wins") + " needed against " + f1(expW) + " expected", "expected to score " + f1(mine.strength) + " a week"];
  const winsBad = new RegExp("about (\\d+) wins? needed").exec(D);
  assert("R-route-draft-mutation-never-more-wins-needed-than-matches-left", !(winsBad && Number(winsBad[1]) > games.length), winsBad ? winsBad[0] : "");
  assert("R-route-draft-the-line-says-what-first-takes-in-wins-against-the-wins-expected-and-each-side's-weekly-strength",
    lineWant.every(function (x) { return D.indexOf(x) >= 0; }), "want «" + lineWant.join("» «") + "» in «" + D.slice(0, 700) + "»");
  assert("R-route-draft-the-six-point-weeks-are-the-fixtures-against-the-two-teams-expected-to-lead-and-no-chance-of-winning-is-shown",
    (sixes.length ? sixes.every(function (x) { return D.indexOf(x) >= 0; }) && D.indexOf(sixes.length + " of the " + games.length + (sixes.length === 1 ? " is" : " are") + " against") >= 0 /* PRV14: the verb agrees with the count */ : !/six-point/.test(D)) &&
      !/\d\s*%/.test(D) && /never a chance of winning/.test(D),
    "sixes «" + sixes.join(", ") + "» · «" + D.slice(0, 700) + "»");
  // moved: a block whose next gameweek is past the stop has no race to run, and says so
  {
    const M2 = JSON.parse(JSON.stringify(MB)); M2.gw.next = dEnd + 1;
    const d2 = tryRender("TabDraft", dProps({ mc: { MC: M2, PLAN: SP, PRE: MCP.PRE, E: MCB.MCEngine.create(M2) } }));
    const D2 = d2.ok ? txt(secOf(d2.html, "df-route")) : "";
    assert("R-route-draft-moved-no-fixture-left-before-the-stop-says-so-instead-of-a-table",
      d2.ok && d2.html.indexOf('data-testid="df-route"') < 0 && /No Draft fixture is left before GW/.test(D2), d2.ok ? "«" + D2 + "»" : String(d2.err && d2.err.message));
  }
})();

/* ---------------------------------------------------------------- 6d. v110 §5 D1 — Today: the landing card and the Command tab

   GwActionCard ports the kit's vToday instruction (the kit's ui.js 70–132): when PLAN.plan exists and PLAN.hash equals
   PRE.hash, the landing states the solved plan's next-gameweek instruction, its captain and vice and the deadline in
   SAST, and the Draft claims line from PRE.claims; when anything the plan was not solved on is in play, the app's own
   card (buildPlan) stands and one line says why. TabCommand gains, before cmd-stand, the last gameweek per game
   (cmd-last), the dated checklist (cmd-next, ticks kept in state.done), the flags on both fifteens (cmd-flags) and what
   this build knows (cmd-notes). Every expectation below is derived at run time from PLAN, PRE, MC, LIVE and the two
   engines, so a rebuild moves the expectation with the screen (qa/no_frozen.cjs, E-084). E-122 (spec §7.6, "seven points
   off the lead" when the gap was eight): every league-table figure is read from the table, proved by rendering on a
   moved table and seeing the copy move. */
console.log("");
console.log("--- v110 D1 · Today: the landing card and the Command tab ---");
(function () {
  const EN = MCP ? MCP.E : null, MB = MCP ? MCP.MC : null, SP = MCP ? MCP.PLAN : null, PR = MCP ? MCP.PRE : null;
  const pl = SP && SP.plan && SP.plan.ok === true && Array.isArray(SP.plan.weeks) && SP.plan.weeks.length ? SP.plan : null;
  const rw = SP && SP.replay && Array.isArray(SP.replay.weeks) ? SP.replay.weeks : [];
  const C = PR && PR.claims && Array.isArray(PR.claims.sheet) && PR.claims.sheet.length ? PR.claims : null;
  if (!assert("D1-the-blocks-carry-a-solved-plan-with-its-replay-and-a-claims-sheet-on-one-hash-for-the-next-gameweek",
    !!(pl && EN && MB && C && rw.length && typeof PR.hash === "string" && PR.hash === SP.hash && pl.weeks[0].gw === CTX.nextEvent),
    pl ? "PLAN " + SP.hash + ", PRE " + (PR && PR.hash) + ", first week GW" + pl.weeks[0].gw + ", the snapshot's next GW" + CTX.nextEvent : "no solved plan in the PLAN block")) return;
  const w = pl.weeks[0], gw = w.gw, lastGw = pl.weeks[pl.weeks.length - 1].gw, next = MB.gw.next;
  const r0 = rw.filter(function (r) { return r && r.gw === gw; })[0] || null;
  const nmL = function (id) { return CTX.els[id] ? CTX.els[id].web_name : "?"; };
  const nmE = function (id) { return EN.P[id] ? EN.P[id].n : "?"; };
  const f0 = function (x) { return String(Math.round(x)); };
  const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  const sgn = function (x) { return (x >= 0 ? "+" : "−") + f1(Math.abs(x)); };
  const cash = function (x) { return "£" + Number(x).toFixed(1) + "m"; };
  const grpS = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };
  const ordn = function (n) { const m = n % 100; return n + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"); };
  // SAST, computed here rather than borrowed from the app, so the two can disagree: "Sat 12:00" and "Sat 10 Oct 12:00"
  const sastAt = function (iso) {
    const t = Date.parse(iso); if (!isFinite(t)) return { wd: "", day: "" };
    const d = new Date(t + 2 * 3600000), hm = String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()];
    return { wd: wd + " " + hm, day: wd + " " + d.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + hm };
  };
  const plain = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'")
      .replace(/\s+/g, " ").replace(/ ([,.;:])/g, "$1").trim();
  };
  const MARKS = ["ld-draft", "ld-aside", "rev-ld-why", "rev-ld-cost", "rev-ld-flag", "rev-ld-quick", "ld-why", "ld-cost", "ld-quick",
    "sec-cmd-matches", "cmd-matches", "sec-cmd-last", "cmd-last-classic", "cmd-last-draft", "sec-cmd-next", "cmd-todo", "sec-cmd-flags", "cmd-flags-classic", "cmd-flags-draft", "cmd-delta",
    "sec-cmd-notes", "cmd-notes-list", "sec-cmd-stand", "sec-cmd-checks", "sec-cmd-week"];
  const raw = function (html, id) {
    const hit = html.indexOf('data-testid="' + id + '"'); if (hit < 0) return "";
    const at = html.lastIndexOf("<", hit);
    let end = html.length;
    MARKS.forEach(function (o) {
      if (o === id) return;
      const k = html.indexOf('data-testid="' + o + '"', hit + 1);
      if (k > hit) { const s = html.lastIndexOf("<", k); if (s > hit && s < end) end = s; }
    });
    return html.slice(at, end);
  };
  const part = function (html, id) { return plain(raw(html, id)); };
  const has = function (html, id) { return html.indexOf('data-testid="' + id + '"') >= 0; };
  const landing = function (over) {
    const p = {};
    Object.keys(FIX.GwActionCard.props).forEach(function (k) { p[k] = FIX.GwActionCard.props[k]; });
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; });
    return p;
  };
  const cmd = function (over) {
    const p = {};
    Object.keys(FIX.TabCommand.props).forEach(function (k) { p[k] = FIX.TabCommand.props[k]; });
    p.ui = { mode: "full", tab: "command", open: {}, reveals: {} };
    Object.keys(over || {}).forEach(function (k) { p[k] = over[k]; });
    return p;
  };
  const openCmd = function (ids) { const o = {}; ids.forEach(function (id) { o[id] = true; }); return { mode: "full", tab: "command", open: o, reveals: {} }; };
  const mcWith = function (over) { return { MC: over.MC || MB, PLAN: over.PLAN || SP, PRE: "PRE" in over ? over.PRE : PR, E: over.E || EN }; };
  const ev = MB.gw.events.filter(function (e) { return e.id === gw; })[0] || {};
  const dev = MB.draft.events[String(next)] || {};
  const CHIP = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
  const kind = w.chip === "wildcard" ? "wildcard" : w.chip === "freehit" ? "freehit" : w.in.length ? "transfers" : "roll";

  // (1) the solved instruction: what to do, captain and vice, the deadline in SAST, under the spec's 100 words (§1.6)
  const r0l = tryRender("GwActionCard", landing({}));
  if (!assert("D1-the-landing-first-paint-renders", r0l.ok, r0l.err && r0l.err.message)) return;
  const h0 = r0l.html;
  {
    const lead = kind === "wildcard" ? "Play the Wildcard" : kind === "freehit" ? "Play the Free Hit"
      : kind === "transfers" ? "Make " + w.in.length + " transfer" + (w.in.length === 1 ? "" : "s") + (w.hits > 0 ? " (−" + 4 * w.hits + ")" : "") + (w.chip && CHIP[w.chip] ? " and play the " + CHIP[w.chip] : "")
        : (w.chip && CHIP[w.chip] ? "Play the " + CHIP[w.chip] : "Roll the free transfer");
    const bad = [];
    if (h0.indexOf('data-plan="solved"') < 0) bad.push("the card is not marked as the solved plan");
    // first sight (30 Nov 2026): the lead names the Classic step and its deadline with day and date; when the Draft step closes
    // first it leads, so the Classic step follows in lower case
    const leadM = /<div class="lead">([\s\S]*?)<\/div>/.exec(h0), leadT = leadM ? plain(leadM[1]) : "";
    if (leadT.toLowerCase().indexOf((lead + " by " + sastAt(ev.dl).day + " SAST.").toLowerCase()) < 0) bad.push("the lead «" + leadT + "» lacks «" + lead + " by " + sastAt(ev.dl).day + " SAST.»");
    const cm = /Captain <b>([^<]+)<\/b>, vice <b>([^<]+)<\/b>\./.exec(h0);
    if (!cm || cm[1] !== nmL(w.cap) || cm[2] !== nmL(w.vice)) bad.push("captain and vice read " + (cm ? cm[1] + " / " + cm[2] : "nothing") + ", the plan has " + nmL(w.cap) + " / " + nmL(w.vice));
    const bx = F("bestXI")(w.squad, CTX);
    if (w.xi.indexOf(w.cap) < 0) bad.push("the plan's captain is not in the plan's eleven");
    if (!bx || !Array.isArray(bx.ids) || bx.ids.indexOf(w.cap) < 0) bad.push("the plan's captain is not in the app engine's best eleven of that fifteen");
    if (kind === "wildcard" || kind === "freehit") {
      const nm = /<div class="names">([\s\S]*?)<\/div>/.exec(h0);
      const shown = nm ? plain(nm[1]).split(/[·,]/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      const want = w.squad.map(nmL);
      if (shown.length !== 15 || want.some(function (n) { return shown.indexOf(n) < 0; })) bad.push("the fifteen reads «" + shown.join("|") + "»");
    }
    if (kind === "transfers") w.in.concat(w.out).forEach(function (id) { if (plain(h0).indexOf(nmL(id)) < 0) bad.push("the move list lacks " + nmL(id)); });
    const keys = []; let km; const KRE = /<div class="panel-k">([\s\S]*?)<\/div>/g; while ((km = KRE.exec(h0))) keys.push(plain(km[1]));
    if (keys.some(function (k) { return /Classic/.test(k) && /Draft/.test(k); })) bad.push("a panel names both games");
    // each step's key opens with its number (or nothing) and then its game; the Draft step comes first only when it closes first
    if (!keys.some(function (k) { return /^(\d+\. )?Classic\b/.test(k); }) || !keys.some(function (k) { return /^(\d+\. )?Draft\b/.test(k); })) bad.push("panels «" + keys.join("» «") + "» do not name each game");
    const kD = keys.findIndex(function (k) { return /^(\d+\. )?Draft\b/.test(k); }), kC = keys.findIndex(function (k) { return /^(\d+\. )?Classic\b/.test(k); });
    const dueD = Date.parse(dev.wv), dueC = Date.parse(ev.dl), nowT = Number(CTX.now);
    const draftFirst = C && isFinite(dueD) && dueD < dueC && dueD > nowT;
    if (kD >= 0 && kC >= 0 && draftFirst !== (kD < kC)) bad.push("the steps are not in the order they close (Draft " + (dev.wv || "?") + ", Classic " + ev.dl + "): «" + keys.join("» «") + "»");
    const steps = keys.filter(function (k) { return !/chips/i.test(k); });
    if (steps.some(function (k) { return !/^\d+\. (Classic|Draft)\b/.test(k); })) bad.push("a step key is not numbered with its game: «" + steps.join("» «") + "»");
    const nums = steps.map(function (k) { const m = /^(\d+)\. /.exec(k); return m ? Number(m[1]) : null; });
    if (nums.length < 2 || nums.some(function (n, i) { return n !== i + 1; })) bad.push("the step numbers run " + nums.join(","));
    const panels = (h0.match(/class="panel"/g) || []).length, words = wordsOf(h0);
    assert("D1-the-landing-shows-the-solved-plan's-instruction-captain-vice-and-SAST-deadline-with-each-game-labelled-in-at-most-4-panels-under-100-words",
      bad.length === 0 && panels <= 4 && words < 100,
      (bad.length ? bad.join("; ") + " · " : "") + panels + " panels, " + words + " words: «" + plain(h0).slice(0, 220) + "»");
    /* E-238 (reviewed 11 Dec 2026): the card says its Classic step once. In a whole-squad week (the fifteen, GW15's Free Hit) the
       captain and vice moved into the fifteen's own panel and the separate "2. Classic, then" step went, so a Draft-first week stays
       under the word limit without dropping a step. The rule: exactly one numbered Classic step and one captain line, in every kind
       of first week; the mutation is the old second Classic step, judged by the same rule. */
    const oneClassic = function (ks, html) { return ks.filter(function (k) { return /^\d+\. Classic\b/.test(k); }).length === 1 && (html.match(/Captain <b>/g) || []).length === 1; };
    assert("E-238-the-landing-says-its-Classic-step-once-with-one-captain-line", oneClassic(steps, h0), "steps «" + steps.join("» «") + "» · " + (h0.match(/Captain <b>/g) || []).length + " captain line(s)");
    assert("E-238-mutation-the-old-second-Classic-step-is-caught", !oneClassic(steps.slice(0, 1).concat(["2. Classic, then"], steps.slice(1)), h0) && !oneClassic(steps, h0 + "Captain <b>x</b>"), "");
  }

  // (2) the Draft claims line: count, the first claim, the value if all land and under the stress test, the settle time
  {
    const drM = /<div class="panel" data-testid="ld-draft">([\s\S]*?)<\/div><\/div>/.exec(h0), dr = drM ? plain(drM[1]) : "";
    const whyD = (function () { const r = tryRender("GwActionCard", landing({ reveals: { "ld-why": true } })); const m = r.ok ? /data-testid="ld-why-draft">([\s\S]*?)<\/div>/.exec(r.html) : null; return m ? plain(m[1]) : ""; })();
    const sheet = C.sheet.filter(function (q) { return EN.P[q.add] && EN.P[q.drop] && EN.P[q.add].p === EN.P[q.drop].p; });
    const all = isFinite(C.valueAll) ? C.valueAll : C.allFirst;
    const preWv = isFinite(Date.parse(dev.wv)) && Date.parse(dev.wv) > Number(CTX.now);
    const want = (preWv ? [sastAt(dev.wv).day] : []).concat(["Claim " + nmE(sheet[0].add) + ", drop " + nmE(sheet[0].drop)]);
    /* E-225 restated (E-193): a week-first sheet's Why says what the claims do to this gameweek first, the Draft tab's week line,
       then their average worth to the horizon; the first claim named is the same sheet's first line */
    const whyOf = function (X) { return X.rule === "week-first"
      ? ["Draft: " + sheet.length + (sheet.length === 1 ? " claim" : " claims"), "GW" + X.gw + " expected " + f1(X.weekExpected) + " with these claims (" + f1(X.weekNow) + " as is, " + f1(X.weekIfAll) + " if every first choice lands)"]
        .concat(isFinite(X.meanValue) && isFinite(X.valueNow) ? [sgn(X.meanValue - X.valueNow) + " Draft points on average"] : [])
      : ["Draft: " + sheet.length + (sheet.length === 1 ? " claim" : " claims")].concat(isFinite(X.meanValue) && isFinite(X.valueNow) ? [sgn(X.meanValue - X.valueNow) + " Draft points on average"] : [])
      .concat(isFinite(all) && isFinite(X.valueNow) ? ["(" + sgn(all - X.valueNow) + " if every first choice lands" + (isFinite(X.valueStress) ? ", " + sgn(X.valueStress - X.valueNow) + " under the stress test)" : ")")] : []); };
    const wantWhy = whyOf(C);
    if (C.rule === "week-first") assert("E-225-mutation-a-Why-off-another-expected-week-is-caught", whyOf(Object.assign({}, C, { weekExpected: C.weekExpected + 0.5 })).some(function (s) { return whyD.indexOf(s) < 0; }), "");
    const miss = want.filter(function (s) { return dr.indexOf(s) < 0; }).concat(wantWhy.filter(function (s) { return whyD.indexOf(s) < 0; }).map(function (s) { return "Why: " + s; }));
    assert("D1-the-landing-Draft-step-reads-the-claims-sheet-from-PRE-and-its-figures-sit-in-the-Why-reveal-as-a-Draft-sentence",
      miss.length === 0 && /^(\d+\. )?Draft\b/.test(dr) && !/Classic/.test(dr) && !/Classic/.test(whyD), (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "«" + dr + "» · Why «" + whyD + "»");
  }

  // (3) E-122: the league-table figures are read from the table and move with it, on the landing and on the Command tab
  {
    const tableOf = function (M) {
      const st = M.draft.standings, me = st.filter(function (s) { return s.name === M.draft.me; })[0];
      const byRank = st.slice().sort(function (a, b) { return a.rank - b.rank || b.pts - a.pts; });
      let tail;
      if (me.rank === 1) {
        const second = byRank.filter(function (s) { return s !== me; })[0], clear = second ? me.pts - second.pts : 0;
        tail = "top of the table" + (clear > 0 ? ", " + clear + " clear" : ", level on league points");
      } else {
        const behind = byRank[0].pts - me.pts;
        tail = behind === 0 ? "level with the leader" : behind + " off the lead";
      }
      return { key: ordn(me.rank) + " of " + st.length + ", " + tail, row: ordn(me.rank) + " of " + st.length + " on " + me.pts + " league point" + (me.pts === 1 ? "" : "s") + ", " + tail };
    };
    const moves = [
      { why: "the leader three points further on", fn: function (M) { M.draft.standings.filter(function (s) { return s.rank === 1; })[0].pts += 3; } },
      { why: "your rank swapped with third", fn: function (M) {
        const me = M.draft.standings.filter(function (s) { return s.name === M.draft.me; })[0], o = M.draft.standings.filter(function (s) { return s.rank === 3 && s !== me; })[0];
        if (o) { o.rank = me.rank; me.rank = 3; } } },
      { why: "you top by two", fn: function (M) {
        const me = M.draft.standings.filter(function (s) { return s.name === M.draft.me; })[0], top = M.draft.standings.filter(function (s) { return s.rank === 1 && s !== me; })[0];
        if (top) { me.pts = top.pts + 2; top.rank = me.rank; me.rank = 1; } } }
    ];
    const base = tableOf(MB), bad = [];
    // first sight (30 Nov 2026): the card no longer prints the Draft table; any "Nth of M" on it must be the table's own
    const tabFig = function (html) { const m = /\b(\d+(?:st|nd|rd|th) of \d+)\b/.exec(plain(html)); return m ? m[1] : ""; };
    if (tabFig(h0) && base.key.indexOf(tabFig(h0)) !== 0) bad.push("the landing prints «" + tabFig(h0) + "», the table says «" + base.key + "»");
    const cl0 = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-last"]) }));
    if (!cl0.ok || part(cl0.html, "cmd-last-draft").indexOf("Draft table " + base.row) < 0) bad.push("cmd-last does not read «Draft table " + base.row + "»");
    const seen = [base.key];
    moves.forEach(function (mv) {
      const M2 = JSON.parse(JSON.stringify(MB)); mv.fn(M2);
      const want = tableOf(M2);
      const rl = tryRender("GwActionCard", landing({ mc: mcWith({ MC: M2 }) }));
      const rc = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-last"]), mc: mcWith({ MC: M2 }) }));
      const lk = rl.ok ? part(rl.html, "ld-draft") : "threw " + (rl.err && rl.err.message), ck = rc.ok ? part(rc.html, "cmd-last-draft") : "threw " + (rc.err && rc.err.message);
      if (want.key === base.key) bad.push(mv.why + " did not move the expectation");
      if (rl.ok && tabFig(rl.html) && want.key.indexOf(tabFig(rl.html)) !== 0) bad.push(mv.why + ": landing «" + tabFig(rl.html) + "» for «" + want.key + "»");
      if (ck.indexOf("Draft table " + want.row) < 0) bad.push(mv.why + ": cmd-last «" + ck.slice(0, 120) + "» for «" + want.row + "»");
      seen.push(want.key);
    });
    assert("D1-E122-every-league-table-figure-on-the-landing-and-the-Command-tab-is-read-from-the-table-and-moves-with-it", bad.length === 0,
      bad.length ? bad.slice(0, 4).join("; ") : seen.map(function (s) { return "«" + s + "»"; }).join(" → "));
  }

  // (4) the solved card steps aside, and says why in one line, for everything the plan was not solved on
  {
    const aside = function (r) { return r.ok ? part(r.html, "ld-aside") : "threw " + (r.err && r.err.message); };
    const app = function (r) { return r.ok && r.html.indexOf('data-plan="app"') >= 0 && r.html.indexOf('data-plan="solved"') < 0; };
    const PR2 = JSON.parse(JSON.stringify(PR)); PR2.hash = "0000000000000000";
    const SP2 = JSON.parse(JSON.stringify(SP)); SP2.plan.weeks[0].gw = gw + 1;
    const liveF = JSON.parse(JSON.stringify(LIVE));
    const capEl = liveF.elements.filter(function (e) { return e.id === w.cap; })[0];
    if (capEl) { capEl.status = "d"; capEl.chance = 75; capEl.news = "Knock - 75% chance of playing"; }
    const ctxF = F("buildCtx")(liveF, baseState, NOW);
    // past the first deadline and outside the live window: four hours after that gameweek's last kick-off
    const lastKo = Math.max.apply(null, [Date.parse(ev.dl)].concat(LIVE.fixtures.filter(function (f) { return Number(f.event) === gw; })
      .map(function (f) { return Date.parse(f.kickoff_time); }).filter(isFinite)));
    const ctxL = F("buildCtx")(LIVE, baseState, new Date(lastKo + 4 * 3600000).toISOString());
    const R = {
      hash: tryRender("GwActionCard", landing({ mc: mcWith({ PRE: PR2 }) })),
      noPre: tryRender("GwActionCard", landing({ mc: mcWith({ PRE: null }) })),
      gw: tryRender("GwActionCard", landing({ mc: mcWith({ PLAN: SP2 }) })),
      late: tryRender("GwActionCard", landing({ ctx: ctxL, plan: F("buildPlan")(ctxL, false) })),
      lock: tryRender("GwActionCard", landing({ plan: PLAN_LOCKED, reveals: { "wc-lock": true } })),
      price: tryRender("GwActionCard", landing({ ctx: CTX_MKT })),
      flag: tryRender("GwActionCard", landing({ ctx: ctxF, plan: F("buildPlan")(ctxF, false) }))
    };
    const WANT = { hash: /precomputed results/, noPre: /precomputed results/, gw: new RegExp("starts at GW" + (gw + 1)), late: /deadline has passed/, lock: /premiums are locked/,
      price: /Odds tab/, flag: /flagged/ };
    const bad = [];
    // E-180: the lock is a wildcard setting; a plan that opens with a transfer week is not solved on it and stays shown
    const wholeWeek = w.chip === "wildcard" || w.chip === "freehit";
    if (!wholeWeek) {
      if (app(R.lock) || aside(R.lock)) bad.push("lock: a transfer-week plan was set aside by the wildcard lock «" + aside(R.lock) + "»");
      delete R.lock;
    }
    Object.keys(R).forEach(function (k) {
      const a = aside(R[k]);
      if (!app(R[k])) bad.push(k + ": the solved card still shows");
      if (!WANT[k].test(a)) bad.push(k + ": the note reads «" + a + "»");
      if (!/^Solved plan set aside/.test(a)) bad.push(k + ": the note does not say the solved plan is set aside");
    });
    /* 11 Dec 2026 (E-238) restated. The old line demanded the words "Premiums locked" whenever the solved first week was a
       whole-squad week. Those words belong to the app's own WILDCARD card, and the app's own search plays the wildcard only
       when the weekly block's plan is the wildcard: a Free Hit first week (the GW15 plan, the first one ever solved) sets the
       solved card aside under the lock just the same, and the card then shown is the app's own for the locked plan, which
       this week is a transfer card and rightly says nothing about premiums. The rule, for every state: the card shown under
       the lock is the app's own card for buildPlan(ctx, true); it says "Premiums locked" and names every lock exactly when
       that plan is a locked wildcard, and otherwise opens with that plan's own lead and never says it. The locked wildcard
       card is rendered from a planted plan below, so the original words are still held every week. */
    const lockRule = function (text, pl) {
      const wc = !!pl && pl.kind === "wildcard" && pl.locked === true;
      if (wc) return text.indexOf("Premiums locked") >= 0 && (pl.locks || []).length > 0 && pl.locks.every(function (l) { return text.indexOf(l.web_name) >= 0; }) ? "" : "the locked wildcard card does not say Premiums locked with every lock named";
      if (text.indexOf("Premiums locked") >= 0) return "a card whose plan is no locked wildcard says Premiums locked";
      const lead = !pl ? null : pl.kind === "transfers" ? "Make " + pl.tp.moves.length + " transfer" : pl.kind === "hold" ? "Hold" : pl.kind === "wildcard" ? "Play Wildcard 1" : null;
      return lead && text.indexOf(lead) === 0 ? "" : "the card shown does not open with the locked plan's own lead (" + (pl ? pl.kind : "no plan") + ")";
    };
    if (R.lock && R.lock.ok) { const why = lockRule(plain(R.lock.html), PLAN_LOCKED); if (why) bad.push("lock: " + why); }
    {
      // the locked wildcard card, planted: the app's own card (no solved plan in the block) for a plan that is a locked wildcard
      const two = (CTX.squadIds || []).slice(0, 2).map(function (id) { return { web_name: nmL(id) }; });
      const PL_WC = Object.assign({}, PLAN_LOCKED, { kind: "wildcard", locked: true, locks: two, ids: (CTX.squadIds || []).slice(), conflict: null, writtenDiffer: 2, why: ["Planted."],
        capId: PLAN_LOCKED.capId || (CTX.squadIds || [])[0], viceId: PLAN_LOCKED.viceId || (CTX.squadIds || [])[1], cost: 990, bank: 10 });
      const rW = tryRender("GwActionCard", landing({ plan: PL_WC, mc: MCP_NOPLAN })), rT = tryRender("GwActionCard", landing({ plan: PLAN_LOCKED, mc: MCP_NOPLAN }));
      const tW = rW.ok ? plain(rW.html) : "", tT = rT.ok ? plain(rT.html) : "";
      assert("D1-under-the-lock-the-app's-own-card-says-Premiums-locked-with-every-lock-exactly-when-its-plan-is-a-locked-wildcard-and-otherwise-opens-with-that-plan's-lead",
        rW.ok && rT.ok && two.length === 2 && lockRule(tW, PL_WC) === "" && lockRule(tT, PLAN_LOCKED) === "",
        "planted locked wildcard: " + (lockRule(tW, PL_WC) || "ok") + " · this block's locked plan (" + PLAN_LOCKED.kind + (PLAN_LOCKED.locked ? ", locked" : "") + "): " + (lockRule(tT, PLAN_LOCKED) || "ok"));
      // mutations: a locked wildcard card that lost the panel, one that lost a lock's name, and the words on a card whose plan is not one
      const unlocked = tryRender("GwActionCard", landing({ plan: Object.assign({}, PL_WC, { locked: false }), mc: MCP_NOPLAN }));
      const other = PLAN_LOCKED.kind === "wildcard" && PLAN_LOCKED.locked ? Object.assign({}, PLAN_LOCKED, { kind: "hold", locked: false }) : PLAN_LOCKED;
      assert("D1-mutation-a-locked-wildcard-card-without-the-panel-one-missing-a-lock-and-the-words-on-another-plan's-card-are-each-caught",
        unlocked.ok && lockRule(plain(unlocked.html), PL_WC) !== "" && lockRule(tW.split(two[1].web_name).join("someone"), PL_WC) !== "" && lockRule(tW, other) !== "", "");
    }
    /* The flagged captain may be named only as a player the app's own fifteen drops (the "Not your written fifteen" panel,
       E-161): never as the captain, a pick or a buy. A name inside "The convergence rule drops …" is the card saying he is out. */
    /* (4 Dec 2026, ERRORS.md E-231) Restated for a transfer-week card: C2 step 1 makes a flagged player a forced sell, so
       the app's own card may answer the flag with a step that sells him ("Sell Haaland"). That is the card saying he is out,
       like the convergence sentence. He is still never the captain, the vice or a buy, and never named anywhere else. */
    const flagRule = function (ft, name) {
      const e = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rest = ft.replace(/The convergence rule drops [^.]*\./g, "").replace(new RegExp("\\bSell\\s+" + e + "(?![\\w'’-])", "g"), "Sell");
      if (new RegExp("(Captain|vice|Buy)\\s+" + e, "i").test(ft)) return "is named as the captain, the vice or a buy";
      const at = rest.indexOf(name);
      return at >= 0 ? "is still named outside the dropped list and the sell steps: «…" + rest.slice(Math.max(0, at - 90), at + 60) + "…»" : "";
    };
    if (R.flag.ok) { const why = flagRule(plain(R.flag.html), nmL(w.cap)); if (why) bad.push("flag: the flagged captain " + nmL(w.cap) + " " + why); }
    assert("D1-the-flag-rule-reads-a-sell-step-as-out-and-a-buy-the-armband-or-a-pick-as-still-in",
      flagRule("In order Sell Haaland · Sell Diop · Buy Barry Then Captain Isak, vice Barry", "Haaland") === "" && flagRule("In order Sell Diop · Buy Haaland", "Haaland") !== "" &&
      flagRule("Hold. Captain Haaland, vice Isak", "Haaland") !== "" && flagRule("Captain Isak, vice Haaland", "Haaland") !== "" && flagRule("Start Haaland ahead of Barry", "Haaland") !== "",
      "a sell step passes; a buy, the armband, the vice and a pick are each caught");
    assert("D1-the-solved-card-steps-aside-for-another-hash-another-gameweek-a-passed-deadline-the-lock-a-typed-price-or-a-new-flag-and-says-why", bad.length === 0,
      bad.length ? bad.slice(0, 5).join("; ") : Object.keys(R).map(function (k) { return k + " «" + aside(R[k]).slice(23, 90) + "»"; }).join(" · "));
    const rNo = tryRender("GwActionCard", landing({ mc: MCP_NOPLAN }));
    const heurLead = PLAN.kind === "wildcard" ? "Play Wildcard 1" : PLAN.kind === "transfers" ? "Make " + PLAN.tp.moves.length + " transfer" : "Hold";
    assert("D1-with-no-solved-plan-the-app's-own-card-stands-with-no-note",
      app(rNo) && !has(rNo.html, "ld-aside") && !has(rNo.html, "ld-draft") && plain(rNo.html).indexOf(heurLead) >= 0 &&
        rNo.html.indexOf("Captain <b>" + nmL(PLAN.capId) + "</b>") >= 0,
      rNo.ok ? "«" + plain(rNo.html).slice(0, 160) + "»" : "threw " + (rNo.err && rNo.err.message));
  }

  // (5) the reasoning behind reveals: why (the plan), what it costs (its replay, never the solver's fields), and the app's
  //     own answer kept behind a labelled reveal (§1.4)
  {
    const RV = { "ld-why": true, "ld-cost": true, "ld-quick": true };
    const r = tryRender("GwActionCard", landing({ reveals: RV }));
    const why = r.ok ? part(r.html, "ld-why") : "", cost = r.ok ? part(r.html, "ld-cost") : "", quick = r.ok ? part(r.html, "ld-quick") : "";
    const T = SP.timing || null, okc = function (x) { return !!(x && x.ok === true && isFinite(x.total)); };
    const nw = (T && okc(T.never) ? T.never : null) || (okc(SP.noWildcard) ? SP.noWildcard : null);
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    if (!/^Classic\b/.test(why) || why.indexOf(f0(pl.total) + " expected points to GW" + lastGw) < 0) bad.push("why «" + why.slice(0, 120) + "»");
    if (pl.managerChoice && T && okc(T.now)) {   // E-179/E-181: the solver's own best is priced beside the manager's plan
      if (why.indexOf("with chips considered from GW13") < 0 || /with your rules/.test(why) || why.indexOf(f0(T.now.total) + " (" + sgn(pl.total - T.now.total) + (isFinite(pl.freeHitGw) ? "; it holds the free hit, yours plays it in GW" + pl.freeHitGw : "") + ")") < 0) bad.push("why lacks the solver's own best and the cost of the choice, " + f0(T.now.total) + " (" + sgn(pl.total - T.now.total) + (isFinite(pl.freeHitGw) ? "; it holds the free hit, yours plays it in GW" + pl.freeHitGw : "") + ")");   // E-209: and, once yours plays the free hit, that the solver's holds it
    } else if (nw && why.indexOf(sgn(pl.total - nw.total)) < 0) bad.push("why lacks the edge over the best plan that keeps the wildcard, " + sgn(pl.total - nw.total));
    if (!r0 || cost.indexOf(cash(r0.bank)) < 0) bad.push("cost lacks the replayed bank " + (r0 ? cash(r0.bank) : "?"));
    if (r0 && /budget line/.test(cost) !== (r0.bank < 0.35)) bad.push("the budget-line warning against a replayed bank of " + cash(r0.bank));
    if (r0 && kind === "wildcard" && r0.ftAfter === r0.ftBefore && r0.ftBefore > 0 &&
      cost.indexOf("Your " + r0.ftBefore + " free transfer" + (r0.ftBefore === 1 ? " is" : "s are") + " kept for GW" + (gw + 1)) < 0) bad.push("the kept free transfers");
    if (quick.indexOf(nmL(PLAN.capId)) < 0 || !/own search/.test(quick)) bad.push("the app's own answer «" + quick.slice(0, 100) + "»");
    const SP3 = JSON.parse(JSON.stringify(SP));
    SP3.plan.weeks.forEach(function (x) { x.bank = Math.round((Number(x.bank) + 7.3) * 10) / 10; x.ftBefore = 0; x.hits = 3; x.used = 9; });
    const r3 = tryRender("GwActionCard", landing({ reveals: RV, mc: mcWith({ PLAN: SP3 }) }));
    const cost3 = r3.ok ? part(r3.html, "ld-cost") : "";
    if (!r3.ok || cost3.indexOf(cash(SP3.plan.weeks[0].bank)) >= 0 || (r0 && cost3.indexOf(cash(r0.bank)) < 0)) bad.push("with the solver's fields corrupted the cost reads «" + cost3.slice(0, 100) + "»");
    assert("D1-why-and-cost-read-the-plan-and-its-replay-and-the-app's-own-answer-sits-behind-a-labelled-reveal", bad.length === 0,
      (bad.length ? bad.join("; ") + " · " : "") + "why «" + why.slice(0, 90) + "» cost «" + cost.slice(0, 90) + "»");
  }

  // (6) the Command tab: five sections before the season panel (the matches first, E-259), which stays PRIMARY and the only one open at first paint
  const c1 = tryRender("TabCommand", cmd({}));
  if (!assert("D1-the-Command-tab-first-paint-renders", c1.ok, c1.err && c1.err.message)) return;
  {
    const order = []; let sm; const SRE = /data-testid="sec-(cmd-[a-z]+)" aria-expanded="(true|false)"/g;
    const open = [];
    while ((sm = SRE.exec(c1.html))) { order.push(sm[1]); if (sm[2] === "true") open.push(sm[1]); }
    // E-259: the week's cup and head-to-head matches come first, closed (an objective beside the plan, not the week's instruction)
    const want = ["cmd-matches", "cmd-last", "cmd-next", "cmd-flags", "cmd-notes", "cmd-stand", "cmd-checks", "cmd-week"];
    const t = plain(c1.html);
    assert("D1-the-Command-tab-adds-matches-last-next-flags-and-notes-before-cmd-stand-which-stays-PRIMARY-and-alone-open",
      order.join(",") === want.join(",") && open.join(",") === "cmd-stand" && APP_PRIMARY.command === "cmd-stand" && t.indexOf("Before GW" + next) >= 0 && wordsOf(c1.html) < 500,
      "order " + order.join(",") + "; open " + open.join(",") + "; PRIMARY " + APP_PRIMARY.command + "; " + wordsOf(c1.html) + " words");
  }

  // (7) cmd-last: the last gameweek per game, from the baked block
  {
    const r = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-last"]) }));
    const lc = r.ok ? part(r.html, "cmd-last-classic") : "", ld = r.ok ? part(r.html, "cmd-last-draft") : "";
    const lastDone = MB.gw.lastDone;
    const gws = MB.classic.gws.filter(function (g) { return g.gw <= lastDone; });
    const g = gws[gws.length - 1], prev = gws.length > 1 ? gws[gws.length - 2] : null;
    const since = function (id, from) { let s = 0; for (let k = from; k <= lastDone; k++) { const h = EN.P[id] && EN.P[id].h ? EN.P[id].h[k] : null; s += h ? h[1] : 0; } return s; };
    const want = ["Classic GW" + g.gw + " " + g.pts + " against an average of " + g.avg];
    // PRV15 (11 Dec 2026): the row names the gameweek close it reads, so it is not taken for today's rank on the landing
    if (prev) want.push("Classic overall rank, GW" + prev.gw + " to the GW" + g.gw + " close " + grpS(prev.rank) + " to " + grpS(g.rank) + (g.rank === prev.rank ? ", unchanged" : ", " + (g.rank < prev.rank ? "up " : "down ") + grpS(Math.abs(prev.rank - g.rank))));
    const cap = g.picks.filter(function (k) { return k.c; })[0];
    if (cap) want.push("Classic captain " + nmE(cap.id) + ", " + ((cap.pts || 0) * cap.mult) + " points");
    /* E-245 (16 Dec 2026), restated. A Free Hit week's moves are that week's only: each is named a Classic Free Hit swap and
       scored in that week alone. A transfer he keeps is scored from its week to the last finished one. The check used to
       expect the second wording in every week, which the week after the GW15 Free Hit is wrong. Both wordings are held
       below on this block and on a planted copy of it in the other state, so neither depends on the season's week. */
    const wk = function (id, gw) { const h = EN.P[id] && EN.P[id].h ? EN.P[id].h[gw] : null; return h ? h[1] : 0; };
    const rowsFor = function (gw, chip, log) {
      return log.filter(function (t) { return t.gw === gw; }).map(function (t) {
        return chip === "freehit"
          ? "Classic Free Hit swap, GW" + t.gw + " only " + nmE(t.in) + " for " + nmE(t.out) + ": " + wk(t.in, t.gw) + " against " + wk(t.out, t.gw) + " in GW" + t.gw
          : "Classic transfer, GW" + t.gw + " " + nmE(t.in) + " in for " + nmE(t.out) + ": " + since(t.in, t.gw) + " against " + since(t.out, t.gw) + " since GW" + t.gw;
      });
    };
    rowsFor(g.gw, g.chip, MB.classic.transfersLog || []).forEach(function (x) { want.push(x); });
    const me = MB.draft.me;
    const m = MB.draft.matches.filter(function (x) { return x.fin && x.gw <= lastDone && (x.a === me || x.b === me); }).sort(function (a, b) { return b.gw - a.gw; })[0];
    const wantD = [];
    if (m) {
      const mine = m.a === me ? m.ap : m.bp, opp = m.a === me ? m.bp : m.ap, on = m.a === me ? m.b : m.a;
      wantD.push("Draft GW" + m.gw + " " + (mine > opp ? "Won" : mine < opp ? "Lost" : "Drew") + " " + mine + "–" + opp + " against " + on);
    }
    const st = MB.draft.standings.filter(function (s) { return s.name === me; })[0];
    if (st) wantD.push("Draft record " + st.w + " won, " + st.d + " drawn, " + st.l + " lost; " + st.pf + " scored, " + st.pa + " conceded");
    const miss = want.filter(function (s) { return lc.indexOf(s) < 0; }).concat(wantD.filter(function (s) { return ld.indexOf(s) < 0; }));
    // moved: a different score and average for the last gameweek, and the copy follows
    const M2 = JSON.parse(JSON.stringify(MB)); const g2 = M2.classic.gws.filter(function (x) { return x.gw === g.gw; })[0]; g2.pts += 5; g2.avg += 1;
    const r2 = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-last"]), mc: mcWith({ MC: M2 }) }));
    const lc2 = r2.ok ? part(r2.html, "cmd-last-classic") : "";
    assert("D1-cmd-last-reads-each-game's-last-gameweek-from-the-baked-block-and-moves-with-it",
      r.ok && miss.length === 0 && !/Draft/.test(lc) && !/Classic/.test(ld) && lc2.indexOf("Classic GW" + g.gw + " " + (g.pts + 5) + " against an average of " + (g.avg + 1)) >= 0,
      (miss.length ? "missing «" + miss.join("» «") + "» · " : "") + "«" + lc.slice(0, 160) + "» «" + ld.slice(0, 160) + "»");
    /* planted: the same last gameweek read as a Free Hit week and as an ordinary one, with at least one move in its log
       (the block's own where it has one, else one planted from the week's picks). Each state prints its own wording and
       none of the other's. */
    {
      const flip = function (chip) {
        const M3 = JSON.parse(JSON.stringify(MB)), g3 = M3.classic.gws.filter(function (x) { return x.gw === g.gw; })[0];
        g3.chip = chip;
        if (!Array.isArray(M3.classic.transfersLog)) M3.classic.transfersLog = [];
        let planted = false;
        if (!M3.classic.transfersLog.some(function (t) { return t.gw === g.gw; })) {
          const held = g3.picks.map(function (k) { return k.id; });
          const out = Object.keys(EN.P).map(Number).filter(function (id) { return held.indexOf(id) < 0 && EN.P[id].p === EN.P[held[0]].p; })[0];
          M3.classic.transfersLog.push({ gw: g.gw, in: held[0], out: out }); planted = true;
        }
        const r3 = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-last"]), mc: mcWith({ MC: M3 }) }));
        return { html: r3.ok ? part(r3.html, "cmd-last-classic") : "", rows: rowsFor(g.gw, chip, M3.classic.transfersLog), log: M3.classic.transfersLog, planted: planted };
      };
      const fh = flip("freehit"), plain = flip(null);
      const has = function (h, rows) { return rows.length > 0 && rows.every(function (x) { return h.indexOf(x) >= 0; }); };
      assert("D1-cmd-last-names-a-Free-Hit-week's-moves-Classic-Free-Hit-swaps-scored-in-that-week-alone-and-an-ordinary-week's-Classic-transfers-scored-since-(E-245,-planted-in-both-states)",
        has(fh.html, fh.rows) && fh.html.indexOf("Classic transfer, GW") < 0 && has(plain.html, plain.rows) && plain.html.indexOf("Free Hit swap") < 0,
        "Free Hit week: " + fh.rows.length + " rows" + (fh.planted ? " (one planted)" : "") + " · ordinary week: " + plain.rows.length + " rows · «" + fh.html.slice(0, 120) + "»");
      // mutation: the old reading, every week's moves named transfers, is caught on the Free Hit state
      assert("D1-mutation-a-Free-Hit-week's-moves-expected-as-kept-transfers-is-caught", rowsFor(g.gw, null, fh.log).length > 0 && !has(fh.html, rowsFor(g.gw, null, fh.log)), rowsFor(g.gw, null, fh.log).length + " rows in the old wording, none printed");
    }
  }

  // (8) cmd-next: the dated checklist in SAST, in due order, each item labelled with its game, ticks read from state.done
  {
    const tickCtx = FIX.TabCommand.variants[0].ctx;
    const r = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-next"]), ctx: tickCtx }));
    const html = r.ok ? raw(r.html, "cmd-todo") : "";
    const items = []; let bm; const BRE = /<button[^>]*data-todo="([a-z]+)"[^>]*aria-pressed="(true|false)"[^>]*>([\s\S]*?)<\/button>/g;
    while ((bm = BRE.exec(html))) items.push({ id: bm[1], on: bm[2] === "true", text: plain(bm[3]) });
    const sheet = C.sheet.filter(function (q) { return EN.P[q.add] && EN.P[q.drop] && EN.P[q.add].p === EN.P[q.drop].p; });
    const both = (PR.trades && Array.isArray(PR.trades.both) ? PR.trades.both : []).filter(function (x) {
      return x && x.rival !== MB.draft.me && EN.P[x.get] && EN.P[x.give] && EN.P[x.get].p === EN.P[x.give].p;
    });
    const want = [];
    if (both.length && dev.tr) want.push({ id: "trade", due: dev.tr, has: "Propose " + nmE(both[0].get) + " from " + both[0].rival + " for " + nmE(both[0].give), game: "Draft" });
    want.push({ id: "rebuild", due: new Date(Date.parse(dev.wv || ev.dl) - 24 * 3600000).toISOString(), has: "rebuild", game: "" });
    // the audit of 30 Nov, restated: one claim reads in the singular, with no "first" and no "order"
    want.push({ id: "claims", due: dev.wv, has: sheet.length === 1 ? "Lodge the Draft claim on the Draft tab: " + nmE(sheet[0].add) + " for " + nmE(sheet[0].drop)
      : "Lodge the " + sheet.length + " Draft claims in the order on the Draft tab, first " + nmE(sheet[0].add) + " for " + nmE(sheet[0].drop), game: "Draft" });
    want.push({ id: "classic", due: ev.dl, game: "Classic",
      has: kind === "wildcard" ? "Play the Wildcard and build the planned fifteen; captain " + nmL(w.cap) + ", vice " + nmL(w.vice) : "captain " + nmL(w.cap) + ", vice " + nmL(w.vice) });
    want.push({ id: "draftxi", due: ev.dl, has: "set the Draft eleven", game: "Draft" });
    const sorted = want.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) { return Date.parse(a.x.due) - Date.parse(b.x.due) || a.i - b.i; }).map(function (o) { return o.x; });
    const bad = [];
    if (items.map(function (x) { return x.id; }).join(",") !== sorted.map(function (x) { return x.id; }).join(",")) bad.push("order " + items.map(function (x) { return x.id; }).join(",") + " against " + sorted.map(function (x) { return x.id; }).join(","));
    sorted.forEach(function (x) {
      const it = items.filter(function (y) { return y.id === x.id; })[0];
      if (!it) return;
      if (it.text.indexOf(x.has) < 0) bad.push(x.id + " «" + it.text.slice(0, 90) + "» lacks «" + x.has + "»");
      if (it.text.indexOf(sastAt(x.due).day + " SAST") < 0) bad.push(x.id + " is not dated " + sastAt(x.due).day + " SAST");
      if (x.game && it.text.indexOf(x.game) !== 0) bad.push(x.id + " is not labelled " + x.game);
      if (it.on !== (x.id === "claims")) bad.push(x.id + " tick " + it.on);
    });
    if (r.ok && plain(r.html).indexOf("1 of " + sorted.length + " done") < 0) bad.push("the count of ticks");
    assert("D1-cmd-next-is-the-dated-checklist-in-SAST-in-due-order-with-each-game-named-and-ticks-read-from-state", r.ok && bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + items.map(function (x) { return x.id + (x.on ? "✓" : ""); }).join(", "));
  }

  // (8b) settled: the next run's claims are their own checklist item, due at that run and not at this gameweek's deadline
  //      (21 Nov 2026, the pre-ship review: nothing in the checklist pointed at Thursday's claims)
  if (MCP_SETTLED && MCP_SETTLED.PRE.claims.next && MCP_SETTLED.PRE.claims.next.claims.length) {
    // restated 11 Dec 2026 (PRV1): a claim the assault collapsed is not one to lodge, so the item counts the claims the sheet draws
    const DAc = MCP_SETTLED.PRE.draftAssault && MCP_SETTLED.PRE.draftAssault.best && Array.isArray(MCP_SETTLED.PRE.draftAssault.best.collapsed) ? MCP_SETTLED.PRE.draftAssault.best.collapsed : [];
    const NX0 = MCP_SETTLED.PRE.claims.next, NX = Object.assign({}, NX0, { claims: NX0.claims.filter(function (q) { return !DAc.some(function (c) { return c.add === q.add && c.drop === q.drop; }); }) }), ES2 = MCP_SETTLED.E, k = NX.claims.length;
    const nm2 = function (id) { return ES2.P[id] ? ES2.P[id].n : "?"; };
    const itemsOf = function (mc) {
      const r = tryRender("TabCommand", cmd({ mc: mc, ui: openCmd(["cmd-next"]) }));
      const html = r.ok ? raw(r.html, "cmd-todo") : "", out = []; let bm; const BRE = /<button[^>]*data-todo="([a-z]+)"[^>]*aria-pressed="(true|false)"[^>]*>([\s\S]*?)<\/button>/g;
      while ((bm = BRE.exec(html))) out.push({ id: bm[1], text: plain(bm[3]) });
      return out;
    };
    const it = itemsOf(MCP_SETTLED).filter(function (x) { return x.id === "draftnext"; })[0];
    if (k) {
    const want = "Lodge the " + k + " Draft " + (k === 1 ? "claim" : "claims") + " for the next waiver run, in the Draft tab's order, first " + nm2(NX.claims[0].add) + " for " + nm2(NX.claims[0].drop);
    assert("D1-settled-the-next-run-claims-are-a-checklist-item-due-at-that-run",
      !!it && it.text.indexOf(want) >= 0 && it.text.indexOf(sastAt(NX.wv).day + " SAST") >= 0 && it.text.indexOf("Draft") === 0,
      it ? "«" + it.text.slice(0, 160) + "»" : "no draftnext item");
    } else assert("D1-settled-every-next-run-claim-collapsed-leaves-no-checklist-item", !it, it ? "«" + it.text.slice(0, 160) + "»" : "none");
    if (MCP) assert("D1-mutation-before-waivers-process-there-is-no-next-run-item", !itemsOf(MCP).some(function (x) { return x.id === "draftnext"; }), "pre-settle block");
  }

  // (9) cmd-flags: the flags on both fifteens, each game on its own, and what moved since the last build
  {
    const r = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-flags"]) }));
    const fc = r.ok ? part(r.html, "cmd-flags-classic") : "", fd = r.ok ? part(r.html, "cmd-flags-draft") : "", dl = r.ok ? part(r.html, "cmd-delta") : "";
    const cf = CTX.squadIds.filter(function (id) { return CTX.flags[id] && CTX.flags[id].flagged; });
    const df = EN.draftRoster().filter(function (p) { return p.st !== "a"; });
    const bad = [];
    if (!/^Classic\b/.test(fc) || !/^Draft\b/.test(fd)) bad.push("each block names its game first");
    cf.forEach(function (id) { if (fc.indexOf("Classic · " + nmL(id)) < 0) bad.push("Classic " + nmL(id)); });
    df.forEach(function (p) { if (fd.indexOf("Draft · " + p.n) < 0) bad.push("Draft " + p.n); });
    if (!cf.length && !/nobody/.test(fc)) bad.push("Classic says nothing when nobody is flagged");
    if (!df.length && !/nobody/.test(fd)) bad.push("Draft says nothing when nobody is flagged");
    const d = MB.delta;
    if (d && d.since && ((d.prices || []).length || (d.flags || []).length)) {
      const np = d.prices.length, nf = d.flags.length;
      if (dl.indexOf(np + " price change" + (np === 1 ? "" : "s") + " and " + nf + " flag change" + (nf === 1 ? "" : "s")) < 0 || dl.indexOf(sastAt(d.since).day) < 0) bad.push("the delta «" + dl + "»");
    }
    assert("D1-cmd-flags-names-every-flag-on-both-fifteens-with-each-game-apart-and-the-changes-since-the-last-build", r.ok && bad.length === 0,
      (bad.length ? bad.join("; ") + " · " : "") + cf.length + " Classic, " + df.length + " Draft: «" + fc.slice(0, 100) + "» «" + fd.slice(0, 100) + "»");
  }

  // (10) cmd-notes: what this build knows, dated: the build notes and the desk research, and the re-draft from the league
  {
    const r = tryRender("TabCommand", cmd({ ui: openCmd(["cmd-notes"]) }));
    const nt = r.ok ? part(r.html, "cmd-notes-list") : "", all = r.ok ? plain(r.html) : "";
    const bad = [];
    (PR.changes || []).forEach(function (s) { if (nt.indexOf(plain(s)) < 0) bad.push("build note «" + s.slice(0, 40) + "»"); });
    /* 16 Oct 2026: Command lists the desk notes dated after the last deadline and counts the rest, which the Lab keeps
       (they are a played week's news; listing them all grew this tab every refresh and moved browser.py's Command
       histogram past its tolerance on CI run 51). The Lab lists intel.sources, not the notes, so the line names the record. The date is parsed here on its own, not with the app's helper: a note
       speaks from its first "D Mon [YYYY]", with an "HH:MMZ" within a few characters after it, else noon. */
    const MONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const lastDl = Date.parse(((MB.gw.events || []).filter(function (e) { return e.id === MB.gw.lastDone; })[0] || {}).dl);
    const noteAt = function (n) {
      const m = /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*(?:\s+(\d{4}))?(?:\D{0,12}?(\d{2}):(\d{2})Z)?/.exec(n);
      if (!m) return null;
      const y = m[3] ? +m[3] : new Date(lastDl).getUTCFullYear();
      return Date.UTC(y, MONS.indexOf(m[2].toLowerCase()), +m[1], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0);
    };
    const deskAll = (MB.intel && MB.intel.notes) || [];
    const fresh = deskAll.filter(function (n) { const t = noteAt(n); return t === null || t >= lastDl; }), older = deskAll.filter(function (n) { return fresh.indexOf(n) < 0; });
    fresh.forEach(function (s) { if (nt.indexOf(plain(s)) < 0) bad.push("current desk note missing «" + s.slice(0, 40) + "»"); });
    older.forEach(function (s) { if (nt.indexOf(plain(s)) >= 0) bad.push("a played week's note still on Command «" + s.slice(0, 40) + "»"); });
    if (older.length && nt.indexOf(older.length + " earlier " + (older.length === 1 ? "note, written for a played gameweek, stays" : "notes, written for played gameweeks, stay") + " in the dated desk-research record (pipeline/intel.js)") < 0) bad.push("the count of earlier notes (" + older.length + ") and where they stay");
    if (!isFinite(lastDl)) bad.push("no deadline for gw.lastDone " + MB.gw.lastDone);
    if (all.indexOf("Feeds pulled " + sastAt(MB.asOf).day + " SAST") < 0) bad.push("the feed date");
    if (MB.intel && MB.intel.asOf && all.indexOf("Desk research dated " + sastAt(MB.intel.asOf).day + " SAST") < 0) bad.push("the desk-research date");
    const rd = MB.draft.league.redraft;
    if (rd && nt.indexOf("re-drafts " + sastAt(rd.at).day + " SAST, effective GW" + rd.fromGw + ", so this roster plays through GW" + (rd.fromGw - 1)) < 0) bad.push("the re-draft line");
    assert("D1-cmd-notes-lists-the-build-notes-this-weeks-desk-research-and-the-re-draft-earlier-notes-counted", r.ok && bad.length === 0,
      (bad.length ? bad.slice(0, 4).join("; ") + " · " : "") + (PR.changes || []).length + " build notes; desk notes " + fresh.length + " on Command (after the GW" + MB.gw.lastDone + " deadline), " + older.length + " counted and left to pipeline/intel.js");
  }

  // (11) the tick store: state.done keeps "<gameweek>:<item>" set to true and nothing else, total under junk
  {
    const S = F("sanitiseState");
    const rawD = { done: {} };
    rawD.done[next + ":claims"] = true; rawD.done[next + ":classic"] = false; rawD.done.abc = true; rawD.done["99:claims"] = true;
    rawD.done[next + ":CLAIMS"] = true; rawD.done["0:claims"] = true; rawD.done[next + ":x"] = true; rawD.done[next + ":rebuild"] = "yes";
    const s = S(rawD);
    const bad = [];
    if (JSON.stringify(s.done) !== JSON.stringify((function () { const o = {}; o[next + ":claims"] = true; return o; })())) bad.push("kept " + JSON.stringify(s.done));
    if (!s.done || JSON.stringify(S(s).done) !== JSON.stringify(s.done)) bad.push("not stable through a second pass");
    const p = S(JSON.parse('{"done":{"__proto__":true,"' + next + ':claims":true}}'));
    if (!p.done || typeof p.done !== "object" || Object.getPrototypeOf(p.done) !== Object.prototype || Object.keys(p.done).join(",") !== next + ":claims") bad.push("an own __proto__ key " + JSON.stringify(p.done));
    [null, undefined, "", "x", 0, [], {}, { done: "x" }, { done: [1, 2] }, { done: null }, { done: 7 }].forEach(function (j, i) {
      let o; try { o = S(j); } catch (e) { bad.push("junk #" + i + " threw"); return; }
      if (!o.done || typeof o.done !== "object" || Array.isArray(o.done) || Object.keys(o.done).length) bad.push("junk #" + i + " done " + JSON.stringify(o.done));
    });
    const many = { done: {} }; for (let g = 1; g <= 38; g++) ["claims", "classic", "draftxi", "rebuild", "trade", "extraone", "extratwo", "extrathree"].forEach(function (k) { many.done[g + ":" + k] = true; });
    const nk = Object.keys(S(many).done || {}).length;
    if (!(nk > 0 && nk < Object.keys(many.done).length)) bad.push("the map is not capped (" + nk + " kept)");
    assert("D1-state.done-keeps-gameweek-item-ticks-set-to-true-and-drops-everything-else", bad.length === 0, bad.join("; ") || "one tick kept of eight, junk refused, capped at " + nk);
  }

  // (12) two games, two currencies: every stat row in the new sections names its game; no row names both; and the season
  //      panels carry a Classic tag in their first line (E-118)
  {
    const r = tryRender("TabCommand", FIX.TabCommand.props);
    const html = r.ok ? r.html : "";
    const sec = function (id) { const a = html.indexOf('data-section="' + id + '"'); if (a < 0) return ""; const b = html.indexOf('data-section="', a + 10); return html.slice(a, b < 0 ? html.length : b); };
    const bad = [];
    ["cmd-last", "cmd-flags"].forEach(function (id) {
      let km; const KRE = /<span class="k">([\s\S]*?)<\/span>/g, s = sec(id); let n = 0;
      while ((km = KRE.exec(s))) { n++; const k = plain(km[1]); if (!/^(Classic|Draft)\b/.test(k)) bad.push(id + " row «" + k + "» names no game"); }
      if (!n && id === "cmd-last") bad.push(id + " has no rows");
    });
    let rm; const KV = /<div class="kv">([\s\S]*?)<\/div>/g;
    while ((rm = KV.exec(html))) { const t = plain(rm[1]); if (/\bClassic\b/.test(t) && /\bDraft\b/.test(t)) bad.push("row «" + t.slice(0, 60) + "» names both games"); }
    ["cmd-stand", "cmd-checks"].forEach(function (id) {
      const s = sec(id), b = s.indexOf('class="sec-b"'), c = b >= 0 ? s.indexOf("<div", b) : -1, e = c >= 0 ? s.indexOf("</div>", c) : -1;
      const first = c >= 0 && e > c ? plain(s.slice(c, e)) : "";
      if (!/^Classic\b/.test(first)) bad.push(id + " first line «" + first.slice(0, 40) + "»");
    });
    assert("D1-every-stat-row-in-the-Command-tab's-new-sections-names-its-game-none-names-both-and-the-season-panels-carry-a-Classic-tag-E118", r.ok && bad.length === 0,
      bad.slice(0, 5).join("; ") || "rows labelled, season panels tagged");
  }
})();

/* ---------------------------------------------------------------- 6d2. the Lab tab: the model tournament's promotion text (E-293)

   GW17 opened the shared gate for player xG. The panel's Promotable line followed the engine; its sentence and the
   browser check still said nothing had passed. Both states are proved here without a browser: on made-up gates
   through tourGateText, and on the rendered panel for the day's data and for the same data cut back to its first
   three gameweeks, where no gate can be open. */
console.log("");
console.log("--- E-293 · the Lab tab: the tournament's promotion text follows the engine's gates, both ways ---");
(function () {
  const TG = F("tourGateText"), TOUR = F("tournament");
  if (!assert("TG0-the-page-has-its-gate-text-function-and-the-engine's-tournament", typeof TG === "function" && typeof TOUR === "function",
    "tourGateText " + typeof TG + ", tournament " + typeof TOUR)) return;
  const gate = function (name, T, wins, hold, ok, reasons) {
    return { challenger: name, transitions: T, wins: wins, holdout: hold, need: 3, needHoldout: 2, promotable: ok, reasons: reasons || [] };
  };
  const mk = function (rows, T, crps) {
    return { transitions: T, promotableCrps: crps === true, promotable: rows.some(function (r) { return r[4]; }),
      models: rows.map(function (r) { return { key: r[0], name: r[1], wins: r[2], holdout: r[3], promotable: r[4], gate: gate(r[1], T, r[2], r[3], r[4], r[5]) }; }) };
  };
  const none = mk([["a", "Alpha", 5, 1, false, ["the trailing hold-out is 1 gameweek; the gate needs 2"]], ["b", "Beta", 2, 0, false, ["2 of 9 won; the gate needs 3"]]], 9, false);
  const one = mk([["a", "Alpha", 5, 2, true, []], ["b", "Beta", 2, 0, false, ["2 of 9 won; the gate needs 3"]]], 9, false);
  const two = mk([["a", "Alpha", 5, 2, true, []], ["b", "Beta", 4, 2, true, []]], 9, true);
  const tN = TG(none, none.models[0]), t1 = TG(one, one.models[0]), t2 = TG(two, two.models[0]), t0 = TG({ transitions: 0, models: [] }, null);
  assert("TG1-with-no-gate-open-the-text-says-not-yet-names-the-leader-and-gives-the-engine's-reason",
    tN.kv === "not yet" && tN.tone === "out" &&
      tN.line === "Alpha leads the table and led 5 of the 9 transitions, and it promotes nothing: the shared gate wants 3 scored transitions, 3 of them led and the last 2 led in a row; for the leader, the trailing hold-out is 1 gameweek; the gate needs 2" &&
      /drives nothing yet/.test(tN.tail), JSON.stringify(tN).slice(0, 300));
  assert("TG2-with-one-gate-open-the-text-says-so-with-that-model's-own-count-and-still-promotes-nothing",
    t1.kv === "gate cleared, drives nothing" &&
      t1.line.indexOf("Alpha (5 of 9 led, the last 2 in a row) has cleared the shared gate (3 scored transitions, 3 of them led and the last 2 led in a row), and that promotes nothing: no tournament model is wired to the plan") === 0 &&
      /read on CRPS, the same gate has not been cleared$/.test(t1.line) && t1.line.indexOf("Beta") < 0 && /still drives nothing/.test(t1.tail),
    JSON.stringify(t1).slice(0, 360));
  assert("TG3-with-two-gates-open-both-are-named-and-the-CRPS-clause-goes-when-that-gate-is-open-too",
    t2.line.indexOf("Alpha (5 of 9 led, the last 2 in a row) and Beta (4 of 9 led, the last 2 in a row) have cleared the shared gate") === 0 &&
      t2.line.indexOf("CRPS") < 0 && /promotes nothing/.test(t2.line), JSON.stringify(t2).slice(0, 300));
  {
    /* E-294: the simulation's junk reached this function only in the full gate; its kinds are tried here too */
    const junk = [undefined, null, NaN, -3, "x", true, [], {}, function () {}, { models: "x" }, { models: [null, 4, "m", {}], transitions: "9" },
      { models: [{ promotable: true, gate: {} }, { promotable: true, gate: { wins: NaN, transitions: {}, holdout: "2" }, name: {} }] },
      { models: [{ name: "Alpha", gate: { reasons: [undefined, "NaN of them", { a: 1 }, "a real reason"] } }], transitions: 4 }];
    const dirty = [];
    junk.forEach(function (a, i) { junk.forEach(function (b, k) {
      let out = null;
      try { out = TG(a, b && typeof b === "object" && !Array.isArray(b) && b.models ? b.models[0] : b); } catch (e) { dirty.push(i + "," + k + " threw " + e.message); return; }
      ["kv", "tone", "line", "tail"].forEach(function (f) { if (typeof out[f] !== "string" || /undefined|NaN|\[object Object\]/.test(out[f])) dirty.push(i + "," + k + " ." + f + " = " + JSON.stringify(out[f]).slice(0, 70)); });
    }); });
    const kept = TG(junk[12], junk[12].models[0]).line;
    assert("TG4b-junk-in-either-argument-never-throws-and-never-prints-undefined-NaN-or-an-object",
      dirty.length === 0 && /for the leader, a real reason$/.test(kept), dirty.length ? dirty.slice(0, 3).join(" | ") : junk.length * junk.length + " pairs; a reason that is not clean text is dropped and the clean one kept");
  }
  assert("TG4-with-nothing-scored-the-text-says-so-and-does-not-throw",
    t0.kv === "not yet" && t0.line.indexOf("No model has been scored yet, and it promotes nothing") === 0, JSON.stringify(t0).slice(0, 200));

  /* the rendered panel, judged by one rule against the engine's own tournament on the same data */
  const plainT = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'")
      .replace(/\s+/g, " ").replace(/ ([,.;:])/g, "$1").trim();
  };
  const panel = function (live) {
    const p = {}; Object.keys(FIX.TabLab.props).forEach(function (k) { p[k] = FIX.TabLab.props[k]; });
    p.ctx = Object.assign({}, CTX, { live: live }); p.ui = { mode: "full", tab: "lab", open: { "lab-tour": true }, reveals: {} };
    const r = tryRender("TabLab", p);
    if (!r.ok) return "THREW " + (r.err && r.err.message);
    const a = r.html.indexOf('data-section="lab-tour"'); if (a < 0) return "";
    const b = r.html.indexOf('data-section="', a + 10);
    return plainT(r.html.slice(a, b < 0 ? r.html.length : b));
  };
  const fits = function (txt, tour) {
    const passed = tour.models.filter(function (m) { return m.promotable === true; });
    const kv = passed.length ? /Promotable gate cleared, drives nothing/.test(txt) && !/Promotable not yet/.test(txt)
      : /Promotable not yet/.test(txt) && txt.indexOf("gate cleared") < 0;
    const named = passed.every(function (m) { return txt.indexOf(m.name + " (" + m.gate.wins + " of " + m.gate.transitions + " led, the last " + m.gate.holdout + " in a row)") >= 0; }) &&
      (passed.length ? /cleared the shared gate/.test(txt) : /leads the table and led|No model has been scored yet/.test(txt));
    return kv && named && /promotes nothing/.test(txt) && /drives nothing/.test(txt) && txt.indexOf(tour.models.length + " models score the next gameweek") >= 0 &&
      !/Eight models|three transitions ahead|-gameweek hold-out, and there/.test(txt);
  };
  const flip = function (tour) { const t = clone(tour); t.models.forEach(function (m) { m.promotable = !m.promotable; }); return t; };
  const cut = function (live, n) {
    const L = clone(live), ks = Object.keys(L.gw || {}).map(Number).filter(isFinite).sort(function (x, y) { return x - y; });
    ks.slice(n).forEach(function (k) { delete L.gw[k]; delete L.gw[String(k)]; });
    return L;
  };
  const day = TOUR(CTX.live), dayTxt = panel(CTX.live);
  const dayOpen = day.models.filter(function (m) { return m.promotable === true; }).map(function (m) { return m.name; });
  assert("TG5-the-rendered-panel-agrees-with-the-engine's-tournament-on-the-day's-data",
    fits(dayTxt, day), day.transitions + " transitions, past the gate: " + (dayOpen.length ? dayOpen.join(", ") : "none") + "; the panel's sentence: " + (function () { const i = dayTxt.indexOf("decision-grade in either direction."); return i < 0 ? dayTxt.slice(0, 150) : dayTxt.slice(i + 36, i + 500); })());
  const early = cut(CTX.live, 3), earlyT = TOUR(early), earlyTxt = panel(early);
  assert("TG6-cut-back-to-three-gameweeks-no-gate-is-open-and-the-panel-says-not-yet",
    earlyT.models.every(function (m) { return m.promotable === false; }) && earlyT.transitions < 3 && fits(earlyTxt, earlyT) && /Promotable not yet/.test(earlyTxt),
    earlyT.transitions + " transitions; panel: " + earlyTxt.slice(0, 150));
  /* a state with a gate open, found on the recorded gameweeks: the day's own if it has one, else the longest earlier run that has */
  let openL = dayOpen.length ? CTX.live : null, openAt = dayOpen.length ? "the day's data" : "";
  if (!openL) {
    const n = Object.keys(CTX.live.gw || {}).length;
    for (let k = n - 1; k >= 4 && !openL; k--) { const L = cut(CTX.live, k); if (TOUR(L).promotable === true) { openL = L; openAt = "the first " + k + " gameweeks"; } }
  }
  if (!openL) console.log("SKIP TG7 — no run of the recorded gameweeks has a gate open, so the open state is proved on made-up gates only (TG2, TG3)");
  else {
    const oT = TOUR(openL), oTxt = panel(openL);
    assert("TG7-with-a-gate-open-on-recorded-gameweeks-the-panel-names-the-model-and-still-promotes-nothing",
      oT.promotable === true && fits(oTxt, oT) && /Promotable gate cleared, drives nothing/.test(oTxt),
      openAt + ": " + oT.models.filter(function (m) { return m.promotable; }).map(function (m) { return m.name + " " + m.gate.wins + " of " + m.gate.transitions; }).join(", "));
  }
  assert("TG8-mutations-each-panel-judged-against-the-opposite-verdict-and-the-old-fixed-sentence-are-caught",
    !fits(dayTxt, flip(day)) && !fits(earlyTxt, flip(earlyT)) &&
      !fits(dayTxt.replace(/(\d+) models score the next gameweek/, "Eight models score the next gameweek"), day) &&
      !fits(earlyTxt.replace("Promotable not yet", "Promotable gate cleared, drives nothing"), earlyT),
    "four planted faults");
})();

/* ---------------------------------------------------------------- 6e. v110 §5 D6 — the Lab tab: method, limits, dated sources

   TabLab ports the kit's vLab (the kit's ui.js 357–375) and backtestHtml (376–392) as four closed sections after
   lab-refresh, and lab-data stays PRIMARY: lab-method (how the numbers are made, the optimiser included), lab-backtest
   (the walk-forward table by position), lab-limits (what the model cannot see) and lab-sources (every source dated, and
   the solve's own provenance). Every expectation below is computed here from MC, PLAN, PRE and the ported engine, with
   formatters written here rather than borrowed from the app, so the two can disagree; and every derived passage is
   proved to move by rendering on a moved block (qa/no_frozen.cjs, E-084; spec §1.7: no typed fact in copy). */
console.log("");
console.log("--- v110 D6 · the Lab tab: method, limits, dated sources ---");
(function () {
  const EN = MCP ? MCP.E : null, MB = MCP ? MCP.MC : null, SP = MCP ? MCP.PLAN : null, PR = MCP ? MCP.PRE : null;
  const BT = MB && MB.model && MB.model.backtest ? MB.model.backtest : null;
  const pl = SP && SP.plan && SP.plan.ok === true && Array.isArray(SP.plan.weeks) && SP.plan.weeks.length ? SP.plan : null;
  if (!assert("D6-the-blocks-carry-the-fitted-ratings-the-backtest-a-solved-plan-and-dated-sources",
    !!(EN && EN.calib && EN.CFG && MB && BT && BT.points && BT.points.byPos && MB.model.calib && pl && PR && MB.intel &&
      Array.isArray(MB.intel.sources) && MB.intel.sources.length && SP.replay && Array.isArray(SP.replay.weeks)),
    "calib " + JSON.stringify(EN && EN.calib) + ", backtest " + !!BT + ", plan " + !!pl + ", sources " +
      (MB && MB.intel && MB.intel.sources ? MB.intel.sources.length : 0))) return;
  const d1 = function (x) { return (x < 0 ? "−" : "") + Math.abs(x).toFixed(1); };
  const d2 = function (x) { return (x < 0 ? "−" : "") + Math.abs(x).toFixed(2); };
  const d3 = function (x) { return Number(x).toFixed(3); };
  const kx = function (x) { return String(Math.round(x * 100) / 100); };
  const pct0 = function (x) { return Math.round(x * 100) + "%"; };
  const pct2 = function (x) { return (x * 100).toFixed(2) + "%"; };
  const n0 = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };
  const secsT = function (s) { return s < 1 ? "under a second" : Math.round(s) + " s"; };
  const gwList = function (a) { const g = a.map(function (x) { return "GW" + x; }); return g.length < 2 ? g.join("") : g.slice(0, -1).join(", ") + " and " + g[g.length - 1]; };
  const NAMES = { 1: "Goalkeepers", 2: "Defenders", 3: "Midfielders", 4: "Forwards" };
  // SAST computed here (UTC+2 all year), and the same instant written in UTC, so a UTC time on screen is caught
  const stamp = function (iso, h) {
    const t = Date.parse(iso); if (!isFinite(t)) return "?";
    const d = new Date(t + h * 3600000);
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()] + " " + d.getUTCDate() + " " +
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " +
      String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
  };
  const sast = function (iso) { return stamp(iso, 2); }, utc = function (iso) { return stamp(iso, 0); };
  const plain = function (html) {
    return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'")
      .replace(/\s+/g, " ").replace(/ ([,.;:])/g, "$1").trim();
  };
  const secOf = function (html, id) { const a = html.indexOf('data-section="' + id + '"'); if (a < 0) return ""; const b = html.indexOf('data-section="', a + 10); return html.slice(a, b < 0 ? html.length : b); };
  const lab = function (open, mc) {
    const o = {}; open.forEach(function (id) { o[id] = true; });
    const p = {}; Object.keys(FIX.TabLab.props).forEach(function (k) { p[k] = FIX.TabLab.props[k]; });
    p.ui = { mode: "full", tab: "lab", open: o, reveals: {} }; p.mc = mc;
    return tryRender("TabLab", p);
  };
  const text = function (id, mc) { const r = lab([id], mc); return r.ok ? plain(secOf(r.html, id)) : "THREW " + (r.err && r.err.message); };
  const miss = function (t, need) { return need.filter(function (s) { return t.indexOf(s) < 0; }).map(function (s) { return "«" + s + "»"; }); };
  const withMC = function (edit) { const m = clone(MB); edit(m); return { MC: m, PLAN: SP, PRE: PR, E: EN }; };
  const byPos = BT.points.byPos, posKeys = Object.keys(byPos).sort();
  const cal = function (M, k) { const c = M.model && M.model.calib ? Number(M.model.calib[k]) : NaN; return isFinite(c) ? c : 1; };
  const corrOf = function (M) {
    const bp = M.model.backtest.points.byPos, ks = Object.keys(bp).sort();
    const corrected = ks.filter(function (k) { return Math.abs(cal(M, k) - 1) > 1e-9; });
    return {
      corrected: corrected, alone: ks.filter(function (k) { return corrected.indexOf(k) < 0; }),
      halfway: corrected.length > 0 && corrected.every(function (k) { return Math.abs(cal(M, k) - (1 + (bp[k].ratio - 1) / 2)) <= 0.0015; }),
      excl: ks.every(function (k) { return (Math.abs(cal(M, k) - 1) > 1e-9) === (bp[k].lo > 1 || bp[k].hi < 1); })
    };
  };

  // (1) first paint: lab-data alone open, the four new sections present, closed and in order after lab-refresh, < 500 words
  {
    const r = lab([], MCP), html = r.ok ? r.html : "";
    const st = {};
    ["lab-data", "lab-method", "lab-backtest", "lab-limits", "lab-sources"].forEach(function (id) {
      const m = new RegExp('data-testid="sec-' + id + '" aria-expanded="(true|false)"').exec(html); st[id] = m ? m[1] : "absent";
    });
    const order = ["lab-data", "lab-refresh", "lab-method", "lab-backtest", "lab-limits", "lab-sources", "lab-tour"].map(function (id) { return html.indexOf('data-section="' + id + '"'); });
    const w = r.ok ? wordsOf(html) : 0;
    assert("D6-first-paint-keeps-lab-data-the-only-open-section-adds-four-closed-sections-in-order-and-stays-under-500-words",
      r.ok && st["lab-data"] === "true" && ["lab-method", "lab-backtest", "lab-limits", "lab-sources"].every(function (id) { return st[id] === "false"; }) &&
        order.every(function (v, i) { return v >= 0 && (i === 0 || v > order[i - 1]); }) && w < 500,
      r.ok ? JSON.stringify(st) + ", section offsets " + order.join(",") + ", " + w + " visible words" : "threw " + (r.err && r.err.message));
  }

  const M0 = text("lab-method", MCP);
  // (2) the team ratings, read from the engine's own fit (E.calib, E.CFG), never typed
  {
    const c = EN.calib, next = MB.gw.next, k = Object.keys((MB.intel.start && MB.intel.start[String(next)]) || {}).length;
    const need = [c.n + " bookmaker-implied numbers from " + gwList(c.weeks), "attack exponent " + kx(c.ka), "defence exponent " + kx(c.kd),
      "typical miss is " + pct0(c.rmse), "worth " + EN.CFG.kShrink + " matches", MB.gw.lastDone + " played gameweek", k + " dated override", "for GW" + next];
    const bad = miss(M0, need);
    assert("D6-lab-method-reads-the-team-ratings-fitted-to-bookmaker-prices-and-the-player-prior-from-the-engine", bad.length === 0, bad.join(", ") + " — " + M0.slice(0, 200));
  }
  // (3) the optimiser: horizon, objective weights, detail, tolerance, time, hash and replay, all from PLAN
  {
    const pa = pl.params || {}, w0 = pl.weeks[0].gw, wN = pl.weeks[pl.weeks.length - 1].gw, rw = SP.replay;
    const need = ["from GW" + w0 + " to GW" + wN, "counts " + pa.decay + " of the week before", "bench counts " + pa.benchW, "a " + pa.tau + "-point friction",
      "worth " + pa.ftValue, "for " + pl.detail + " gameweeks", "Only squad membership is integer", "totally unimodular", "one core",
      "within " + pct2(pl.gap) + " of the best possible in " + Math.round(pl.secs) + " seconds", SP.hash,
      rw.agrees ? "agrees with the solve on all " + rw.weeks.length + " planned weeks" : "differs from the solve on"];
    const bad = miss(M0, need);
    if (/proved within [0-9.]+% of the best possible/.test(M0) === false) bad.push("no tolerance sentence");
    assert("D6-lab-method-states-the-mixed-integer-optimiser-its-tolerance-time-hash-guard-and-replay-from-PLAN", bad.length === 0, bad.join(", "));
  }
  // (4) Draft roster, waiver model and simulation sizes, each labelled with its game
  {
    const dw = SP.draft && Array.isArray(SP.draft.weeks) ? SP.draft.weeks : [], act = MB.draft.activity || {}, runs = (MB.draft.waiverRuns || []).slice().sort(function (a, b) { return a - b; });
    const claims = Object.keys(act).reduce(function (s, t) { return s + (Number(act[t].claims) || 0); }, 0);
    // E-263: what chooses the list lodged is said per kind of sheet: the stress test (after the run), the most expected gameweek points (before it), or the hand
    const claimsLine = function (X) { return "Draft claims: " + (X.record ? "the list decided by hand, valued over " + n0(X.runs) + " runs, which do not choose it."
      : X.rule === "week-first" ? X.orderings.length + " lists compared, " + n0(X.runs) + " runs each; the one with the most expected points in the coming gameweek is lodged."
      : X.orderings.length + " lodging orders, " + n0(X.runs) + " runs each, with the deterministic stress test choosing the order."); };
    const need = ["Draft roster. Solved the same way to GW" + dw[dw.length - 1], d1(SP.draft.base) + " expected Draft points as the roster stands", d1(SP.draft.value) + " solved",
      // the clause exists only when a team sits ahead in the waiver order (23 Oct 2026: waiver pick 1, nobody ahead)
      SP.draftAhead ? d1(SP.draftIfTaken.value) + " if " + SP.draftAhead : d1(SP.draft.value) + " solved.", "replays the league's own " + claims + " claims from the GW" + runs[0] + " to GW" + runs[runs.length - 1] + " waiver runs",
      "Classic GW" + PR.classicSim.gw + ": " + n0(PR.classicSim.draws) + " runs", "Draft GW" + PR.h2h.gw + " head-to-head: " + n0(PR.h2h.draws) + " runs",
      claimsLine(PR.claims)];
    const bad = miss(M0, need);
    assert("D6-lab-method-states-the-Draft-roster-solve-the-waiver-model-replayed-from-the-league's-own-log-and-the-simulation-sizes", bad.length === 0, bad.join(", "));
    const kinds = [["by hand", function (X) { X.rule = "week-first"; X.record = { at: "1 Jan 2026, 09:00 SAST", why: "Planted.", own: null }; }], ["the most expected points", function (X) { X.rule = "week-first"; delete X.record; }], ["the stress test", function (X) { delete X.rule; delete X.record; }]]
      .map(function (k) { const X = clone(PR); k[1](X.claims); return { nm: k[0], want: claimsLine(X.claims), t: text("lab-method", { MC: MB, PLAN: SP, PRE: X, E: EN }) }; });
    assert("E-263-the-Lab-says-what-chose-the-claims-list-lodged-for-each-kind-of-sheet", kinds.every(function (k, i) { return kinds.every(function (o, j) { return (k.t.indexOf(o.want) >= 0) === (i === j); }); }),
      kinds.map(function (k) { return k.nm + (k.t.indexOf(k.want) >= 0 ? " ok" : " missing «" + k.want + "»"); }).join("; "));
  }
  // (5) position corrections "only halfway", computed per position, and the sentence moves when the correction does
  {
    const co = corrOf(MB), bad = [];
    co.corrected.forEach(function (k) { const s = NAMES[k].toLowerCase() + " ×" + d3(cal(MB, k)) + " for an observed " + d2(byPos[k].ratio); if (M0.indexOf(s) < 0) bad.push("«" + s + "»"); });
    co.alone.forEach(function (k) { if (M0.indexOf(NAMES[k].toLowerCase()) < 0) bad.push("no " + NAMES[k]); });
    if (co.alone.length && M0.indexOf("left alone") < 0) bad.push("no 'left alone'");
    if (co.halfway !== (M0.indexOf("only halfway") >= 0)) bad.push("halfway " + co.halfway + " but the copy " + (co.halfway ? "does not say" : "says") + " so");
    if (co.excl !== (M0.indexOf("only where the 90% range excludes 1") >= 0)) bad.push("range rule " + co.excl + " disagrees with the copy");
    // moved: the first corrected position takes its whole observed gap, so the correction is no longer halfway
    const k0 = co.corrected[0];
    const mv = k0 ? withMC(function (m) { m.model.calib[k0] = Number(d3(m.model.backtest.points.byPos[k0].ratio)); }) : null;
    const M1 = mv ? text("lab-method", mv) : "";
    if (k0) {
      if (M1.indexOf("only halfway") >= 0) bad.push("a full-gap correction still reads 'only halfway'");
      if (M1.indexOf(NAMES[k0].toLowerCase() + " ×" + d3(mv.MC.model.calib[k0])) < 0) bad.push("the moved correction ×" + d3(mv.MC.model.calib[k0]) + " is not shown");
    } else bad.push("no corrected position to move");
    assert("D6-lab-method-names-each-position-correction-against-its-observed-ratio-says-halfway-only-when-it-is-and-moves-with-the-block", bad.length === 0,
      bad.join("; ") || co.corrected.map(function (k) { return NAMES[k] + " ×" + d3(cal(MB, k)); }).join(", "));
  }

  // (6) the backtest table, one row per position in each of its three tables, and the Brier and goals lines
  const B0 = text("lab-backtest", MCP);
  const rowT = function (M, k) {
    const x = M.model.backtest.points.byPos[k], c = cal(M, k);
    return [NAMES[k] + " " + x.n + " " + d1(x.meanPred) + " " + d1(x.meanAct),
      NAMES[k] + " " + d2(x.ratio) + " (" + d2(x.lo) + "–" + d2(x.hi) + ") " + (Math.abs(c - 1) > 1e-9 ? "×" + d3(c) : "none"),
      NAMES[k] + " " + d2(x.rho) + " / " + d2(x.rhoNaive) + " " + d1(x.mae) + " / " + d1(x.maeNaive)];
  };
  {
    const bad = [];
    posKeys.forEach(function (k) { bad.push.apply(bad, miss(B0, rowT(MB, k))); });
    const mi = BT.minutes, go = BT.goals, all = BT.points.all;
    const band = Math.round(100 * Math.max.apply(null, mi.buckets.filter(function (b) { return b.n > 0; }).map(function (b) { return Math.abs(b.pred - b.act); })));
    bad.push.apply(bad, miss(B0, [gwList(BT.weeks), "Brier score " + d3(mi.brier) + " against " + d3(mi.brierNaive), "over " + n0(mi.n) + " player-weeks",
      "within " + band + " points of the observed rate in every band", "log-likelihood " + d1(go.logLik) + " against " + d1(go.logLikNaive), "over " + go.n + " matches",
      "rank correlation " + d2(all.rho) + " against " + d2(all.rhoNaive) + " naive over " + n0(all.n) + " starts"]));
    assert("D6-lab-backtest-shows-starts-forecast-actual-ratio-and-range-rank-correlation-error-and-correction-for-every-position", bad.length === 0,
      bad.slice(0, 6).join(", ") || posKeys.length + " positions");
  }
  {
    const k = posKeys[1] || posKeys[0];
    const mv = withMC(function (m) { const x = m.model.backtest.points.byPos[k]; x.n += 11; x.meanAct += 0.5; x.rho = -0.2; m.model.backtest.minutes.brier = 0.2; });
    const B1 = text("lab-backtest", mv), was = rowT(MB, k), now = rowT(mv.MC, k);
    const bad = miss(B1, [now[0], now[2], "Brier score " + d3(0.2)]);
    if (B1.indexOf(was[0]) >= 0) bad.push("the old row «" + was[0] + "» is still drawn");
    assert("D6-lab-backtest-moves-with-the-block", bad.length === 0, bad.join(", ") || now[0]);
  }

  // (7) what it cannot see, each line computed: played weeks, the deadline in SAST, coverage per gameweek, the horizons
  const L0 = text("lab-limits", MCP);
  const coverOf = function (M) {
    const O = (M.intel && M.intel.odds) || {};
    return Object.keys(O).map(Number).filter(function (g) { return g >= M.gw.next; }).sort(function (a, b) { return a - b; }).map(function (g) {
      const fx = M.fixtures.filter(function (f) { return f.gw === g; });
      const have = (O[g] || O[String(g)] || []).filter(function (r) { return fx.some(function (f) { return f.h === r[0] && f.a === r[1]; }); }).length;
      return { g: g, have: have, all: fx.length };
    }).filter(function (c) { return c.have > 0; });
  };
  {
    const ev = (MB.gw.events || []).filter(function (e) { return e.id === MB.gw.next; })[0] || {};
    const cov = coverOf(MB), last = cov.length ? cov[cov.length - 1].g : MB.gw.next - 1;
    const need = cov.map(function (c) { return "GW" + c.g + " (" + c.have + " of " + c.all + " matches)"; }).concat([
      "A sample of " + MB.gw.lastDone + " played gameweek", "team for GW" + MB.gw.next + " stays private until its deadline, " + sast(ev.dl) + " SAST",
      "last published team, GW" + MB.gw.lastDone, "From GW" + (last + 1) + " the team ratings carry the fixtures", "GW" + pl.weeks[pl.weeks.length - 1].gw + " in Classic",
      "GW" + EN.CFG.draftEnd + " in Draft", "fixed when it is built, " + sast(PR.at) + " SAST", "Rivals' Draft elevens publish only after each deadline"]);
    const bad = miss(L0, need);
    if (L0.indexOf(utc(ev.dl)) >= 0) bad.push("the deadline is also shown in UTC");
    assert("D6-lab-limits-computes-each-line-from-the-block-played-weeks-the-SAST-deadline-bookmaker-coverage-and-both-horizons", bad.length === 0, bad.join(", ") + " — " + L0.slice(0, 160));
  }
  {
    const next = MB.gw.next;
    const mv = withMC(function (m) { const k = String(next); m.intel.odds[k] = (m.intel.odds[k] || []).slice(3); m.gw.lastDone += 1; });
    const L1 = text("lab-limits", mv), c1 = coverOf(mv.MC).filter(function (c) { return c.g === next; })[0];
    // E-189: with no odds for the next week in the block (a refresh with no desk research, 31 Oct 2026) the coverage line is
    // absent rather than reworded; the old fallback expected a phrase the app has never printed.
    const bad = miss(L1, [c1 ? "GW" + next + " (" + c1.have + " of " + c1.all + " matches)" : null, "A sample of " + mv.MC.gw.lastDone + " played gameweek"].filter(Boolean));
    if (!c1 && L1.indexOf("GW" + next + " (") >= 0) bad.push("GW" + next + " still shows a coverage line with no odds left");
    assert("D6-lab-limits-moves-with-the-bookmaker-coverage-and-the-played-weeks", bad.length === 0, bad.join(", "));
  }

  // (8) the sources, dated in SAST, and the solve's provenance, every line naming its game
  {
    const r = lab(["lab-sources"], MCP), html = r.ok ? secOf(r.html, "lab-sources") : "", S0 = plain(html);
    const tm = SP.timing || {};
    // a source's own note may quote a UTC time ("pulled 26 Sep 17:15Z"): on screen it must read in SAST, moved here with its date
    const yr = new Date(Date.parse(MB.intel.asOf || MB.asOf)).getUTCFullYear(), MONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const toSast = function (s) {
      return s.replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}):(\d{2}) ?(?:Z|UTC)\b/g, function (a, dd, mo, h, mi) {
        const x = new Date(Date.UTC(yr, MONS.indexOf(mo), +dd, +h + 2, +mi));
        return x.getUTCDate() + " " + MONS[x.getUTCMonth()] + " " + String(x.getUTCHours()).padStart(2, "0") + ":" + String(x.getUTCMinutes()).padStart(2, "0") + " SAST";
      });
    };
    const need = MB.intel.sources.map(function (s) { return plain(toSast(String(s))); }).concat([
      "feeds, pulled " + sast(MB.asOf) + " SAST", "Desk research, dated " + sast(MB.intel.asOf) + " SAST", "fitted " + sast(MB.model.at) + " SAST",
      "This build, v" + String(require(path.join(ROOT, "package.json")).version).split(".")[0] + ", " + sast(PR.at) + " SAST", "content hash " + PR.hash, "Classic plan: solved " + sast(SP.at) + " SAST",
      "within " + pct2(pl.gap) + " in " + secsT(pl.secs), "Classic wildcard timing, solved " + sast(tm.at) + " SAST"]);
    ["noWildcard", "undecayed"].forEach(function (k) { if (SP[k] && SP[k].ok) need.push("within " + pct2(SP[k].gap) + " in " + secsT(SP[k].secs)); });
    ["now", "later", "never"].forEach(function (k) { if (tm[k] && tm[k].ok) need.push(k + " within " + pct2(tm[k].gap) + " in " + secsT(tm[k].secs)); });
    if (tm.latest && tm.latest.constructed === true) need.push("latest built from never, not solved");
    if (SP.draft && SP.draft.ok) need.push("Draft roster: solved in " + secsT(SP.draft.secs));
    const bad = miss(S0, need);
    [MB.asOf, MB.intel.asOf, SP.at, PR.at].forEach(function (iso) { if (S0.indexOf(utc(iso)) >= 0) bad.push(utc(iso) + " shown in UTC"); });
    const zq = S0.match(/\d{1,2}:\d{2} ?(?:Z|UTC)\b/g);
    if (zq) bad.push("UTC time on screen: " + zq.join(", "));
    assert("D6-lab-sources-lists-every-dated-source-and-the-solve's-own-timings-and-tolerances-in-SAST", r.ok && bad.length === 0, bad.slice(0, 6).join(", "));
    const lis = []; const ul = /data-testid="lab-solve-list"[\s\S]*?<\/ul>/.exec(html); let m;
    const LI = /<li>([\s\S]*?)<\/li>/g; while (ul && (m = LI.exec(ul[0]))) lis.push(plain(m[1]));
    const unl = lis.filter(function (t) { return !/^(Classic|Draft)\b/.test(t) || (/\bClassic\b/.test(t) && /\bDraft\b/.test(t)); });
    assert("D6-every-solve-provenance-line-names-its-game-and-none-names-both", lis.length >= 3 && unl.length === 0, lis.length + " lines; " + unl.join(" | "));
  }

  // (9) the guards, in words: another hash sets the plan aside; a replay that disagrees says the replay is shown
  {
    const bad = [];
    const hx = { MC: MB, PLAN: SP, PRE: Object.assign({}, PR, { hash: "0000000000000000" }), E: EN };
    const Mh = text("lab-method", hx), Sh = text("lab-sources", hx);
    if (Mh.indexOf("so the solved plan is set aside") < 0) bad.push("method does not set the plan aside on another hash");
    if (Sh.indexOf("the solved plan's is " + SP.hash) < 0) bad.push("sources do not name both hashes");
    const rp = clone(SP); rp.replay.agrees = false; rp.replay.differences = [{ gw: pl.weeks[0].gw }];
    const Mr = text("lab-method", { MC: MB, PLAN: rp, PRE: PR, E: EN });
    if (Mr.indexOf("differs from the solve on 1 of " + rp.replay.weeks.length + " planned weeks, and the replay is what is shown") < 0) bad.push("a disagreeing replay is not reported");
    assert("D6-lab-method-says-the-plan-is-set-aside-on-another-hash-and-that-the-replay-is-shown-when-it-disagrees", bad.length === 0, bad.join("; "));
  }
  // (10) degraded: no solved plan still explains the model; no mc at all still renders every section with one honest line
  {
    const bad = [];
    const Mn = text("lab-method", MCP_NOPLAN), Sn = text("lab-sources", MCP_NOPLAN);
    if (Mn.indexOf(EN.calib.n + " bookmaker-implied numbers") < 0) bad.push("no ratings without a plan");
    if (Mn.indexOf("No solved Classic plan is in this build") < 0) bad.push("no 'no solved plan' line");
    if (Sn.indexOf("feeds, pulled " + sast(MB.asOf) + " SAST") < 0) bad.push("sources lost the feeds without a plan");
    ["lab-method", "lab-backtest", "lab-limits", "lab-sources"].forEach(function (id) {
      const t = text(id, null);
      if (/^THREW/.test(t)) bad.push(id + " threw with no mc: " + t);
      else if (t.indexOf("not in this build") < 0) bad.push(id + " says nothing with no mc");
    });
    assert("D6-the-lab-sections-degrade-to-one-honest-line-with-no-solved-plan-or-no-engine", bad.length === 0, bad.join("; "));
  }
})();

/* 27 Nov 2026 (E-207, E-208; the pre-ship review and the fix-round review). Every check here runs on constructed copies, so no
   branch depends on what the day's sheet holds:
   - the constructed settled copies are always built, with and without a next run in the day's sheet, and the copy with no
     next run still draws the after-deadline sign-now note and the held-back player;
   - after the run the phase paragraph names today's order as the run just gone, never says "You are", and says of the next
     run only what the sheet's next run supports (a range, an exact place, or that it falls after the re-draft);
   - the next-run panel gives the place in words with claims and without, and reads "where your place is not known yet" when
     it is unknown. Each predicate is a function, and each mutation runs the same function on the 26 Nov wording. */
{
  const hasId = function (html, id) { return html.indexOf('data-testid="' + id + '"') >= 0; };
  const textOf = function (html) { return String(html).replace(/<[^>]*>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " "); };
  const o = function (n) { const m = n % 100; return n + (m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"); };
  const rngOf = function (nx) { return nx.placeMin === nx.placeMax ? o(nx.placeMin) : o(nx.placeMin) + (nx.placeMax === nx.placeMin + 1 ? " or " : " to ") + o(nx.placeMax); };
  const withClaims = function (fx, mut) {
    const MCc = fx.MC, Cc = JSON.parse(JSON.stringify(fx.PRE.claims)); mut(Cc);
    return { MC: MCc, PLAN: fx.PLAN, PRE: Object.assign({}, fx.PRE, { claims: Cc }), E: fx.E };
  };
  const draw = function (fx, ctx) { return tryRender("TabDraft", { ctx: ctx || CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: fx }); };
  const phaseOf = function (html) { const i = html.indexOf('data-testid="df-phase"'); return i < 0 ? "" : textOf(html.slice(i, html.indexOf("</", i))); };
  const phaseOk = function (ph, claims) {
    const nx = claims && claims.next;
    if (ph.indexOf("The order at the run just gone") < 0 || ph.indexOf("You are ") >= 0) return false;
    if (claims && claims.next === null) return ph.indexOf("The next waiver run falls after the re-draft.") >= 0 && ph.indexOf("is a range") < 0;
    if (!nx || !nx.placeKnown) return ph.indexOf("is a range") < 0 && ph.indexOf("so you pick") < 0;
    return nx.placeMin !== nx.placeMax ? /so your place there is a range until GW\d+ is played/.test(ph)
      : ph.indexOf("so you pick " + o(nx.placeMin) + " of " + nx.of + " there") >= 0 && ph.indexOf("is a range") < 0;
  };
  const panelOk = function (txt, nx) {
    if (!nx.placeKnown) return txt.indexOf("where your place is not known yet") >= 0 && txt.indexOf("a place not yet known") < 0;
    return txt.indexOf((nx.claims.length ? "where you claim " : "where you pick ") + rngOf(nx) + " of " + nx.of) >= 0;
  };
  assert("E-207-the-constructed-settled-copies-are-built-with-and-without-a-next-run",
    !MCP_SETTLED || (!!MCP_SETTLED_RICH && !!MCP_SETTLED_RICH_NONEXT),
    MCP_SETTLED ? "with " + !!MCP_SETTLED_RICH + " · without " + !!MCP_SETTLED_RICH_NONEXT : "no settled block today");
  if (MCP_SETTLED_RICH_NONEXT && CTX_AFTER_DL) {
    const r = draw(MCP_SETTLED_RICH_NONEXT, CTX_AFTER_DL);
    assert("E-207-a-week-with-no-next-run-still-draws-df-signnow-closed-and-df-held-from-the-stand-in",
      r.ok && hasId(r.html, "df-signnow-closed") && hasId(r.html, "df-held"), r.ok ? "closed " + hasId(r.html, "df-signnow-closed") + " · held " + hasId(r.html, "df-held") : r.err && r.err.message);
  }
  if (MCP_SETTLED_RICH) {
    const base = MCP_SETTLED_RICH.PRE.claims.next;
    const cases = [
      ["a range", function (C2) { C2.next.placeMin = 1; C2.next.placeMax = 3; C2.next.placeKnown = true; }],
      ["an exact place", function (C2) { C2.next.placeMin = 2; C2.next.placeMax = 2; C2.next.placeKnown = true; }],
      ["an unknown place", function (C2) { C2.next.placeKnown = false; }],
      ["no next run", function (C2) { C2.next = null; }],
    ];
    const bad = [];
    cases.forEach(function (c) {
      const fx = withClaims(MCP_SETTLED_RICH, c[1]), r = draw(fx), ph = r.ok ? phaseOf(r.html) : "";
      if (!r.ok || !phaseOk(ph, fx.PRE.claims)) bad.push(c[0] + ": «" + ph.slice(-220) + "»");
    });
    assert("E-205-E-208-after-the-run-the-phase-paragraph-names-the-run-just-gone-and-says-only-what-the-next-run-supports", bad.length === 0, bad.join(" · ") || cases.length + " constructed cases");
    const old = "The order for that run: 1. A, 2. B. You are 2nd of 8. The next run's order is set by the table after GW12, bottom first.";
    assert("E-205-mutation-the-26-Nov-phase-wording-fails-the-same-predicate", !phaseOk(old, { next: { placeKnown: true, placeMin: 1, placeMax: 2, of: 8 } }), "refused");
    const bad2 = [];
    [["with claims", function () {}], ["without claims", function (C2) { C2.next.claims = []; }],
     ["an exact place", function (C2) { C2.next.claims = []; C2.next.placeMin = 2; C2.next.placeMax = 2; }],
     ["an unknown place", function (C2) { C2.next.placeKnown = false; }]].forEach(function (c) {
      const fx = withClaims(MCP_SETTLED_RICH, c[1]), r = draw(fx), txt = r.ok ? textOf(r.html) : "";
      if (!r.ok || !panelOk(txt, fx.PRE.claims.next)) bad2.push(c[0]);
    });
    assert("E-208-the-next-run-panel-gives-the-place-in-words-with-claims-without-and-when-unknown", bad2.length === 0 && !!base, bad2.join(", ") || "4 constructed cases");
    const old2 = "Nobody locked is worth a claim at the next waiver run, Mon 30 Nov 20:30 SAST.";
    assert("E-208-mutation-the-26-Nov-empty-panel-fails-the-same-predicate", !panelOk(old2, { placeKnown: true, placeMin: 1, placeMax: 3, of: 8, claims: [] }), "refused");
  }
}

// ---------------------------------------------------------------- 7. pass B — degraded contexts

console.log("");
console.log("--- pass B · degraded but legal contexts ---");

const CTX_COMPONENTS = ["BlockNote", "Guard", "GwActionCard", "Header", "TabCommand", "MoveList",
  "TabPlan", "TabSquad", "TabRivals", "TabDraft", "TabChips", "TabOdds", "TabReview", "TabLab"];

DEGRADED.forEach(function (d) {
  const dPlan = F("buildPlan")(d.ctx, false);
  let dTp; try { dTp = F("transferProtocol")(null, d.ctx); } catch (e) { dTp = { order: [], moves: [] }; }
  CTX_COMPONENTS.forEach(function (name) {
    const base = FIX[name].props;
    const p = {};
    Object.keys(base).forEach(function (k) { p[k] = base[k]; });
    p.ctx = d.ctx;
    if ("plan" in p) p.plan = dPlan;
    if ("tp" in p) p.tp = dTp;
    if ("state" in p) p.state = d.state;
    if ("ui" in p) p.ui = uiFor(base.ui ? base.ui.tab : "command", true);
    const c = tally(name);
    const r = tryRender(name, p);
    c.b++;
    if (!r.ok) { c.bFail++; assert("B-" + name + "-survives-" + d.key, false, r.err && r.err.message); return; }
    const clean = stripStyle(r.html);
    const bad = [];
    if (!r.html.length) bad.push("empty markup");
    // A pass-through container is judged on carrying its children, not on its own word count.
    if (FIX[name].passthrough) { if (visibleText(r.html).indexOf("child content") < 0 && wordsOf(r.html) < 3) bad.push("dropped its children and said nothing"); }
    // Three words is the shortest honest answer anywhere in the app ("Nothing to execute."),
    // so the floor is three: fewer means the panel went blank rather than explaining itself.
    else if (wordsOf(r.html) < 3) bad.push("only " + wordsOf(r.html) + " visible words — it went blank instead of saying why");
    if (/\bundefined\b/.test(clean)) bad.push("undefined");
    if (/\bNaN\b/.test(clean)) bad.push("NaN");
    if (clean.indexOf("[object Object]") >= 0) bad.push("[object Object]");
    if (emptyClassOffenders(r.html)) bad.push("undocumented empty class attribute");
    if (bad.length) c.bFail++;
    assert("B-" + name + "-survives-" + d.key, bad.length === 0, bad.join(" · "));
  });
});

/* v110 D2: the solved plan's own degraded world, a PLAN block with no plan in it, on every degraded context. The panel
   says the plan is not solved for this data, except in the blocked world, where the D3 block comes first. */
DEGRADED.forEach(function (d) {
  const p = {};
  Object.keys(FIX.TabPlan.props).forEach(function (k) { p[k] = FIX.TabPlan.props[k]; });
  p.ctx = d.ctx; p.plan = F("buildPlan")(d.ctx, false); p.mc = MCP_NOPLAN;
  p.ui = { mode: "full", tab: "plan", open: {}, reveals: {} };
  const c = tally("TabPlan");
  c.b++;
  const r = tryRender("TabPlan", p);
  const txt = r.ok ? visibleText(r.html) : "";
  const blocked = !!(d.ctx && d.ctx.block && d.ctx.block.block);
  const bad = [];
  if (!r.ok) bad.push("threw " + (r.err && r.err.message));
  else if (blocked ? !/differ/.test(txt) : !/not solved for this data/.test(txt)) bad.push(blocked ? "no D3 block" : "no 'not solved for this data' note");
  if (r.ok && residues(r.html).length) bad.push(residues(r.html).join(","));
  if (bad.length) c.bFail++;
  assert("B-TabPlan-with-no-solved-plan-says-so-" + d.key, bad.length === 0, bad.join(" · ") || txt.slice(0, 120));
});

/* v110 D3: the Draft tab's own degraded worlds, on every degraded context: a PRE block with no claims sheet and no trades
   in it, and no PRE at all. The waiver paragraph still names the order and the settle time, the claims and trades panels
   say the sheet is not in this build's data, and nothing leaks. */
DEGRADED.forEach(function (d) {
  [{ key: "no-claims", pre: MCP && MCP.PRE ? { hash: MCP.PRE.hash } : null }, { key: "no-PRE", pre: null }].forEach(function (v) {
    const p = {};
    Object.keys(FIX.TabDraft.props).forEach(function (k) { p[k] = FIX.TabDraft.props[k]; });
    p.ctx = d.ctx; p.state = d.state; p.mc = MCP ? { MC: MCP.MC, PLAN: MCP.PLAN, PRE: v.pre, E: MCP.E } : null;
    p.ui = { mode: "full", tab: "draft", open: { "df-trades": true, "df-claims": true }, reveals: {} };
    const c = tally("TabDraft");
    c.b++;
    const r = tryRender("TabDraft", p);
    const txt = r.ok ? visibleText(r.html).replace(/&#x27;|&#39;/g, "'") : "";
    const bad = [];
    if (!r.ok) bad.push("threw " + (r.err && r.err.message));
    else {
      if ((txt.match(/not in this build's data/g) || []).length < 2) bad.push("the claims and trades panels do not both say the sheet is not in this build's data");
      if (!/every move is a claim|have settled/.test(txt)) bad.push("no waiver paragraph");
      if (/data-testid="df-sheet"/.test(r.html)) bad.push("a sheet was drawn from nothing");
      if (residues(r.html).length) bad.push(residues(r.html).join(","));
    }
    if (bad.length) c.bFail++;
    assert("B-TabDraft-with-" + v.key + "-says-so-" + d.key, bad.length === 0, bad.join(" · ") || txt.slice(0, 120));
  });
});

/* The finishing forecast (30 Nov 2026). The rules: (1) every title, column, row, cell, note, footnote and cup line of a game's
   snapshot is printed in that game's panel, verbatim; (2) the Classic panel (Rivals) never prints a Draft figure and the Draft
   panel never a Classic one (N3); (3) no snapshot, no section; (4) a malformed snapshot draws nothing and never throws. Each
   rule is shown to bite: a dropped cell, the two games swapped, and a section drawn from an absent snapshot all go red. */
{
  const fvw = F("forecastView"), esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  const want = function (snap, game) { const G = snap[game], out = [G.basis, G.cup];
    G.sections.forEach(function (x) { out.push(x.title); x.cols.forEach(function (v) { out.push(v); }); (x.notes || []).forEach(function (v) { out.push(v); });
      x.rows.forEach(function (r) { out.push(r.k); r.cells.forEach(function (v) { out.push(v); }); if (r.note) out.push(r.note); }); });
    return out; };
  const missing = function (html, snap, game) { return want(snap, game).filter(function (s) { return html.indexOf(esc(s)) < 0; }); };
  const blk = function (fv, id) { const r = tryRender("ForecastBlock", { fv: fv, testid: id }); return r.ok ? r.html : ""; };
  const hC = blk(fvw(MCP_FORECAST, "classic"), "rv-forecast"), hD = blk(fvw(MCP_FORECAST, "draft"), "df-forecast");
  const mC = missing(hC, FORECAST_FIX, "classic"), mD = missing(hD, FORECAST_FIX, "draft");
  // mutation: the view loses one cell before it is drawn
  const cut = fvw(MCP_FORECAST, "classic"); cut.sections[0].rows[1].cells.pop();
  const mCut = missing(blk(cut, "rv-forecast"), FORECAST_FIX, "classic");
  assert("FC1-every-cell-of-each-game's-forecast-is-printed-verbatim", hC !== "" && hD !== "" && mC.length === 0 && mD.length === 0 && mCut.length === 1,
    "classic missing " + mC.length + ", draft missing " + mD.length + "; the dropped-cell mutation is caught (" + mCut.join(",") + ")");
  const tab = function (name, mc) { const p = name === "TabRivals" ? { ctx: CTX, ui: uiFor("rivals", true), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: mc }
      : { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: mc }; const r = tryRender(name, p); return r.ok ? r.html : ""; };
  const tR = tab("TabRivals", MCP_FORECAST), tD = tab("TabDraft", MCP_FORECAST);
  const clean = function (html, own, other) { return html.indexOf(own) >= 0 && html.indexOf(other) < 0; };
  const SWAP = Object.assign({}, FORECAST_FIX, { classic: FORECAST_FIX.draft, draft: FORECAST_FIX.classic });
  const tRs = tab("TabRivals", withForecast(SWAP));
  assert("FC2-the-Classic-forecast-never-prints-a-Draft-figure-and-the-Draft-one-never-a-Classic-figure-(N3)",
    clean(tR, "v-CLX-11", "DRX") && clean(tD, "v-DRX-11", "CLX") && !clean(tRs, "v-CLX-11", "DRX"),
    "Rivals " + clean(tR, "v-CLX-11", "DRX") + ", Draft " + clean(tD, "v-DRX-11", "CLX") + "; the two games swapped is caught");
  const tR0 = tab("TabRivals", MCP_NOFORECAST), tD0 = tab("TabDraft", MCP_NOFORECAST);
  assert("FC3-no-snapshot-no-forecast-in-either-game",
    tR0 !== "" && tD0 !== "" && tR0.indexOf("sec-rv-forecast") < 0 && tD0.indexOf("df-forecast") < 0 && tR.indexOf("sec-rv-forecast") >= 0 && tD.indexOf('data-testid="df-forecast"') >= 0,
    "absent: no section (Rivals) and no reveal (Draft, inside the route); present: both drawn");
  const JK = [null, undefined, 3, "x", [], { at: 5, classic: FORECAST_FIX.classic }, { at: "x", classic: [] }, { at: "x", classic: { sections: "y" } },
    { at: "x", classic: { sections: [null, 4, { title: 1 }, { title: "t", cols: "c", rows: [] }] } }, { at: "x", classic: { sections: [{ title: "t", cols: [], rows: [] }] } }];
  const bad = []; JK.forEach(function (j, i) { let v; try { v = fvw(withForecast(j), "classic"); } catch (e) { bad.push(i + " threw"); return; } if (v.ok) bad.push(i + " ok"); });
  let jt = 0; [null, "x", 3, [], { sections: "x", at: "y" }, { sections: [], at: 1 }].forEach(function (j) { try { blk(j, "rv-forecast"); const r = tryRender("ForecastBlock", { fv: j, testid: "rv-forecast" }); if (!r.ok) jt++; } catch (e) { jt++; } });
  assert("FC4-a-malformed-snapshot-draws-nothing-and-junk-views-are-refused", bad.length === 0 && jt === 6, bad.join("; ") || "10 malformed snapshots give ok false; 6 junk views refused");
  /* FC5 (4 Dec 2026, E-231): the forecast is one day's snapshot, and the panel names every gameweek the block has finished
     since its data, in both games; a forecast made on the block's own data names none; a gameweek not yet marked finished is
     not counted. */
  { const evs = MCP_FORECAST.MC.gw.events, t0 = Date.parse(FORECAST_FIX.dataAt), wantS = evs.filter(function (e) { return e.fin === true && Date.parse(e.dl) > t0; }).map(function (e) { return e.id; });
    const vC = fvw(MCP_FORECAST, "classic"), vD = fvw(MCP_FORECAST, "draft"), line = wantS.length ? "GW" + wantS.join(", GW") + (wantS.length > 1 ? " have" : " has") + " been played since" : "";
    const today = withForecast(Object.assign({}, FORECAST_FIX, { at: MCP_FORECAST.MC.asOf, dataAt: MCP_FORECAST.MC.asOf })), vT = fvw(today, "classic"), hT = blk(vT, "rv-forecast");
    const lastFin = evs.filter(function (e) { return e.fin === true; }).pop(), open = withForecast(FORECAST_FIX);
    open.MC = JSON.parse(JSON.stringify(open.MC)); open.MC.gw.events.forEach(function (e) { if (lastFin && e.id === lastFin.id) e.fin = false; });
    const vO = fvw(open, "classic"), wantO = wantS.filter(function (g) { return !lastFin || g !== lastFin.id; });
    assert("FC5-the-forecast-names-every-gameweek-finished-since-its-data-and-none-when-it-is-made-on-the-block's-own",
      JSON.stringify(vC.since) === JSON.stringify(wantS) && JSON.stringify(vD.since) === JSON.stringify(wantS) &&
      (wantS.length ? hC.indexOf(line) >= 0 && hD.indexOf(line) >= 0 && hC.indexOf('data-testid="rv-forecast-since"') >= 0 && hD.indexOf('data-testid="df-forecast-since"') >= 0 : hC.indexOf("been played since") < 0) &&
      vT.since.length === 0 && hT !== "" && hT.indexOf("been played since") < 0 && JSON.stringify(vO.since) === JSON.stringify(wantO),
      "since the fixture's data: " + (wantS.length ? "GW" + wantS.join(", GW") : "none") + "; made on the block's own data: " + vT.since.length + "; with the last finished gameweek reopened: " + (wantO.length ? "GW" + wantO.join(", GW") : "none")); }
}

/* E-228 · certainty and calibration (30 Nov 2026). The rules, each shown to bite:
   CE1 every printed number of a line is its entry's (the percent of the favoured option rounded down, the range of its margin)
       and the sentence names the better call ("the better call is X", or "X comes out ahead" for a head-to-head); a moved p90
       is caught; CE2 a chance of 1 (or 0 for b) prints 99%, never 100% (an unclamped print is caught); CE3 the option named is
       the one the entry favours (a and b swapped is caught); CE4 the percent is rounded down, as the pipeline does, and the
       word is read off it with the block's scale, never the entry's own word (a rounded or entry-word print is caught); CE5
       every placement draws its lines and notes, the head-to-head lines lead "After calibration:" under a sentence that says
       which figure is which, and nothing is drawn on an absent, stale-hash or malformed block, including one whose favours
       contradicts its p, one whose word is not one of the five, and one whose p alone is out of range; CE6 Classic placements
       never print a Draft entry and the reverse (N3); CE7 the first paint of every tab and of the landing card is word for word
       the same with the fixtures present (Review gains exactly the closed section's title); CE8 the note prints the method,
       every calibration figure, every limit of each entry its panel prints and none of an entry it does not (a cap of twelve
       is caught); CE9 the scorecard prints every row, the game tags, the ledger in counts (never 100%, never "−0.00") and how
       many rows it left out; CE10 the views are total on junk. */
console.log("");
console.log("--- E-228 · certainty and calibration ---");
(function () {
  if (!CERT_FIX || !CALIB_FIX || !MCP_CERT || !MCP_CERT_DRAFT || !MCP_SIGN || !MCP_SETTLED_RICH) {
    assert("CE0-the-certainty-and-calibration-fixtures-build", false, "fixtures missing: " + [["CERT_FIX", CERT_FIX], ["CALIB_FIX", CALIB_FIX], ["MCP_CERT", MCP_CERT], ["MCP_CERT_DRAFT", MCP_CERT_DRAFT], ["MCP_SIGN", MCP_SIGN], ["MCP_SETTLED_RICH", MCP_SETTLED_RICH]].filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; }).join(","));
    return;
  }
  assert("CE0-the-certainty-and-calibration-fixtures-build", true, "the certainty block, the scorecard and the sign-now and settled sheets all built");
  const cT = F("certaintyText"), cE = F("certaintyEntry"), cV = F("calibrationView");
  const vt = function (html) { return visibleText(html); };
  const lineOf = function (e, scale) { const r = tryRender("CertaintyLine", scale ? { entry: e, testid: "ce-x", scale: scale } : { entry: e, testid: "ce-x" }); return r.ok ? vt(r.html) : "threw " + (r.err && r.err.message); };
  const sg = function (x) { const r = Math.round(x); return r > 0 ? "+" + r : r < 0 ? "−" + Math.abs(r) : "0"; };
  const WORDS = ["coin flip", "leaning", "likely", "very likely", "near certain"];
  // the independent expectation: the favoured option, its percent rounded down and clamped to 1..99, the word off that chance
  const expect = function (e, scale) {
    const fa = e.favours === "a", q = fa ? e.p : 1 - e.p, pct = Math.min(99, Math.max(1, Math.floor(q * 100 + 1e-9)));
    const S = scale || [0.60, 0.75, 0.90, 0.97]; let i = 0; while (i < S.length && q >= S[i]) i++;
    const word = pct <= 55 || i === 0 ? "a coin flip" : WORDS[i];
    // E-259: a Classic cup or head-to-head match is a match too ("X comes out ahead"), in lock-step with certaintyText
    const h2h = (e.game === "draft" && /^h2h/.test(String(e.kind || ""))) || (e.game === "classic" && /^(h2h|cup)$/.test(String(e.kind || "")));
    const opt = fa ? e.a : e.b;
    return { pct: pct, opt: opt, other: fa ? e.b : e.a, lo: sg(fa ? e.p10 : -e.p90), hi: sg(fa ? e.p90 : -e.p10), word: word,
      head: "How sure: " + pct + "% that " + (h2h ? opt + " comes out ahead" : "the better call is " + opt) + " (" + word + ")." };
  };
  const problems = function (txt, e, scale) { const x = expect(e, scale), out = [];
    if (txt.indexOf("How sure: " + x.pct + "% that ") < 0) out.push("percent");
    if (txt.indexOf(x.head.replace(/ \([^)]*\)\.$/, "")) < 0) out.push("sentence or option");
    if (txt.indexOf("(" + x.word + ")") < 0) out.push("word");
    if (txt.indexOf("80% range " + x.lo + " to " + x.hi + " points") < 0) out.push("range");
    if (txt.indexOf(x.other) >= 0) out.push("names the other option");
    if ((e.basis.approx.length > 0) !== (txt.indexOf("(part approximated)") >= 0)) out.push("approx mark");
    if ((e.beyondRecord === true) !== (txt.indexOf("beyond what the record can test") >= 0)) out.push("record mark");
    return out; };
  const ids = Object.keys(CERT_FIX.entries);
  const bad1 = [];
  ids.forEach(function (id) { const p = problems(lineOf(CERT_FIX.entries[id]), CERT_FIX.entries[id]); if (p.length) bad1.push(id + ": " + p.join(",")); });
  const moved = JSON.parse(JSON.stringify(CERT_FIX.entries["c-wc-nowfh"])); moved.p90 += 5;
  const mut1 = problems(lineOf(moved), CERT_FIX.entries["c-wc-nowfh"]);
  // the old sentence ("X is the better call") on a plural option read "the plan's 5 moves is the better call": it is caught
  const oldS = "How sure: 63% that A-CWN option is the better call (leaning). 80% range −23 to +40 points.";
  const mut1b = problems(oldS, CERT_FIX.entries["c-wc-nowfh"]);
  // E-259: a Classic cup or head-to-head match printed as a choice ("the better call is X") is caught
  const mm0 = MU_IDS.classic.length ? CERT_FIX.entries[MU_IDS.classic[0].id] : null, mx0 = mm0 ? expect(mm0) : null;
  const mut1c = mm0 ? problems("How sure: " + mx0.pct + "% that the better call is " + mx0.opt + " (" + mx0.word + "). 80% range " + mx0.lo + " to " + mx0.hi + " points.", mm0) : [];
  assert("CE1-every-printed-number-of-a-certainty-line-is-its-entry's-field-and-the-sentence-names-the-better-call", bad1.length === 0 && ids.length >= 6 && mut1.indexOf("range") >= 0 && mut1b.indexOf("sentence or option") >= 0 &&
    mut1c.indexOf("sentence or option") >= 0,
    (bad1.join("; ") || ids.length + " entries printed exactly") + "; the moved-p90 mutation is caught (" + mut1.join(",") + "); the old sentence is caught (" + mut1b.join(",") + "); a Classic match as a choice is caught (" + mut1c.join(",") + ")");
  const at = function (p, fav, extra) { return Object.assign({}, CERT_FIX.entries["c-wc-nowfh"], { p: p, favours: fav || "a", word: CERT_VERBAL(p) }, extra || {}); };
  const t999 = lineOf(at(0.999)), t1 = lineOf(at(1)), t001 = lineOf(at(0.001, "b")), t0 = lineOf(at(0, "b"));
  const unclamped = function (e) { const x = expect(e), q = e.favours === "a" ? e.p : 1 - e.p; return "How sure: " + Math.floor(q * 100) + "% that the better call is " + x.opt + " (" + x.word + "). 80% range " + x.lo + " to " + x.hi + " points."; };
  assert("CE2-a-chance-of-1-prints-99%-never-100-for-either-side",
    [t999, t1].every(function (t) { return /How sure: 99% that the better call is A-CWN option /.test(t); }) &&
      [t001, t0].every(function (t) { return /How sure: 99% that the better call is B-CWN option /.test(t); }) &&
      problems(unclamped(at(1)), at(1)).indexOf("percent") >= 0 && problems(unclamped(at(0, "b")), at(0, "b")).indexOf("percent") >= 0,
    "«" + t1.slice(0, 50) + "» «" + t0.slice(0, 50) + "»; an unclamped print (100%) is caught");
  const fb = CERT_FIX.entries["c-wc-nowfh-season"], tb = lineOf(fb), sw = Object.assign({}, fb, { a: fb.b, b: fb.a });
  assert("CE3-the-option-named-is-the-one-the-entry-favours",
    tb.indexOf("the better call is " + fb.b + " (") >= 0 && tb.indexOf(fb.a) < 0 && problems(lineOf(sw), fb).length > 0,
    "«" + tb.slice(0, 120) + "»; a and b swapped is caught");
  // rounded down and the word off the chance: [p, favours, printed percent, word]
  const BANDS = [[0.5, "a", 50, "a coin flip"], [0.45, "b", 55, "a coin flip"], [0.53, "a", 53, "a coin flip"], [0.44, "b", 56, "a coin flip"], [0.596, "a", 59, "a coin flip"],
    [0.6, "a", 60, "leaning"], [0.7496, "a", 74, "leaning"], [0.75, "a", 75, "likely"], [0.8996, "a", 89, "likely"], [0.2, "b", 80, "likely"],
    [0.9, "a", 90, "very likely"], [0.9696, "a", 96, "very likely"], [0.97, "a", 97, "near certain"], [0.03, "b", 97, "near certain"]];
  const bandBad = BANDS.filter(function (b) { const t = lineOf(at(b[0], b[1])); return t.indexOf("How sure: " + b[2] + "% ") < 0 || t.indexOf("(" + b[3] + ")") < 0; }).map(function (b) { return b[0] + b[1]; });
  // the entry's own word never prints against its chance, and the block's scale is the one read
  const wrongWord = [lineOf(at(0.58, "a", { word: "near certain" })).indexOf("(a coin flip)") >= 0, lineOf(at(0.99, "a", { word: "coin flip" })).indexOf("(near certain)") >= 0,
    lineOf(at(0.58), [0.55, 0.70, 0.85, 0.95]).indexOf("How sure: 58% that the better call is A-CWN option (leaning)") >= 0,
    lineOf(at(0.58), [0.9, 0.2]).indexOf("(a coin flip)") >= 0];
  // mutations: a print rounded to the nearest (0.596 as 60%, 0.7496 as 75%) and a print of the entry's word are caught
  const roundPrint = function (p) { const e = at(p), x = expect(e); return "How sure: " + Math.round(p * 100) + "% that the better call is " + x.opt + " (" + x.word + "). 80% range " + x.lo + " to " + x.hi + " points."; };
  const bitesR = problems(roundPrint(0.596), at(0.596)).indexOf("percent") >= 0 && problems(roundPrint(0.7496), at(0.7496)).indexOf("percent") >= 0;
  const ew = at(0.58, "a", { word: "near certain" }), ewx = expect(ew);
  const bitesW = problems("How sure: 58% that the better call is " + ewx.opt + " (near certain). 80% range " + ewx.lo + " to " + ewx.hi + " points.", ew).indexOf("word") >= 0;
  assert("CE4-the-percent-is-rounded-down-and-the-word-is-read-off-it-with-the-block's-scale",
    bandBad.length === 0 && wrongWord.every(Boolean) && bitesR && bitesW,
    (bandBad.length ? "wrong at " + bandBad.join(",") : BANDS.length + " chances print their floor and word") + "; entry word ignored, scale read " + wrongWord.join("/") + "; a rounded print caught " + bitesR + ", an entry-word print caught " + bitesW);

  // the placements: Plan (inside the plan-wcnow reveal), the landing's Why reveal, the Draft head-to-heads and sheet lines, the notes, Review
  const UIP = { mode: "full", tab: "plan", open: allOpen(), reveals: allOpenExcept(["wc-lock"]) };
  const plan = function (mc) { const r = tryRender("TabPlan", { ctx: CTX, ui: UIP, on: ON, plan: PLAN, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const land = function (mc) { const r = tryRender("GwActionCard", { plan: PLAN, ctx: CTX, mode: "full", reveals: allOpenExcept(["wc-lock"]), onReveal: noop, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const draft = function (mc, ctx) { const r = tryRender("TabDraft", { ctx: ctx || CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const review = function (mc) { const r = tryRender("CalibrationSection", { ui: { mode: "full", tab: "review", open: allOpen(), reveals: {} }, on: ON, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const T = function (id) { return 'data-testid="' + id + '"'; };
  const hP = plan(MCP_CERT), hL = land(MCP_CERT_LAND), hD = draft(MCP_CERT_DRAFT), hR = review(MCP_CERT);
  // every placement, the sheet lines included (both constructed sheets exist: CE0)
  const reach = { "plan-wcnow-sure": hP, "plan-wcnow-sure-season": hP, "rev-pl-sure": hP, "pl-sure": hP, "ld-why-sure-moves": hL, "ld-why-sure-armband": hL,
    "rev-ld-sure": hL, "ld-sure": hL, "df-h2h-cal": hD, "df-h2h-sure": hD, "rev-df-sure": hD, "df-sure": hD, "df-sign-sure": hD, "df-claim-sure": hD,
    "rev-df-claims-sure": hD, "df-claims-sure": hD, "sec-rw-calib": hR, "rw-calib": hR,
    // E-259: the Draft tab's head-to-heads, week by week (the Classic panels are held in the E-259 section on the planted feed)
    "df-matches-sure": hD, "rev-df-matches-sure": hD, "df-matches-note-sure": hD };
  const miss = Object.keys(reach).filter(function (id) { return reach[id].indexOf(T(id)) < 0; });
  // and each line in a placement is its own entry's
  const inPlace = [["plan-wcnow-sure", hP, "c-wc-nowfh"], ["plan-wcnow-sure-season", hP, "c-wc-nowfh-season"], ["ld-why-sure-moves", hL, "c-moves-" + CERT_GW], ["ld-why-sure-armband", hL, "c-armband-" + CERT_GW]]
    .concat(CERT_DRAFT_IDS.h2h.map(function (id) { return ["df-h2h-sure", hD, id]; })).concat(CERT_DRAFT_IDS.sign.map(function (id) { return ["df-sign-sure", hD, id]; }))
    .concat(CERT_DRAFT_IDS.claim.map(function (id) { return ["df-claim-sure", hD, id]; }));
  const linesIn = function (html, tid) { const out = []; let m; const RE = /<div class="cert" data-testid="([^"]+)"[^>]*>([^<]*)<\/div>/g; while ((m = RE.exec(html))) if (m[1] === tid) out.push(m[2]); return out; };
  const leadOf = function (html) {
    return linesIn(html, "plan-wcnow-sure").every(function (l) { return /^To GW\d+: How sure: /.test(l); }) && linesIn(html, "plan-wcnow-sure-season").every(function (l) { return /^To GW38: How sure: /.test(l); }); };
  const h2hLead = function (html) { const ls = linesIn(html, "df-h2h-sure"); return ls.length > 0 && ls.every(function (l) { return l.indexOf("After calibration: How sure: ") === 0; }) &&
    /The win chances on each match line are the raw simulation; the line under each is the same match, today(?:'|&#x27;|&#39;)s roster, after calibration on the record\./.test(vt(html)); };
  const leadOk = leadOf(hP) && linesIn(hL, "ld-why-sure-moves").every(function (l) { return l.indexOf("GW" + CERT_GW + " moves: How sure: ") === 0; }) &&
    linesIn(hL, "ld-why-sure-armband").every(function (l) { return l.indexOf("GW" + CERT_GW + " armband: How sure: ") === 0; });
  if (!leadOk) miss.push("the horizon or week lead");
  if (!h2hLead(hD)) miss.push("the head-to-head lead or its sentence");
  // mutation: the head-to-head lines without their lead are caught
  const bitesLead = !h2hLead(hD.replace(/After calibration: /g, ""));
  if (!bitesLead) miss.push("the lead check does not bite");
  const wrong = inPlace.filter(function (t) { return !linesIn(t[1], t[0]).some(function (l) { return problems(l, CERT_FIX.entries[t[2]]).length === 0; }); }).map(function (t) { return t[2]; });
  // stale: another plan's hash; absent; malformed in eight ways
  const variantsOf = function (base) {
    const bad = function (f) { const c = JSON.parse(JSON.stringify(CERT_FIX)); f(c); return c; };
    const badK = function (f) { const c = JSON.parse(JSON.stringify(CALIB_FIX)); f(c); return c; };
    const each = function (f) { return bad(function (c) { Object.keys(c.entries).forEach(function (k) { f(c.entries[k]); }); }); };
    return [["absent", withCert(base, null, null)], ["stale", withCert(base, Object.assign({}, CERT_FIX, { hash: "another-plan" }), Object.assign({}, CALIB_FIX, { hash: "another-plan" }))],
      ["no-entries", withCert(base, bad(function (c) { c.entries = [1, 2]; }), badK(function (c) { c.rows = "x"; }))],
      ["junk-entries", withCert(base, each(function (e) { e.p = NaN; e.a = 3; }), badK(function (c) { c.rows = [null, { id: 1 }, { id: "x", game: "both", what: "w", metric: "m", raw: { v: NaN, lo: 0, hi: 1 }, n: { weeks: 1, obs: 1 }, method: "linear", verdict: "off" }]; }))],
      ["not-ok", withCert(base, each(function (e) { e.ok = false; }), badK(function (c) { c.rows.forEach(function (r) { r.method = "magic"; }); }))],
      ["out-of-range", withCert(base, each(function (e) { e.p = 1.7; e.p10 = 50; e.p90 = -50; }), badK(function (c) { c.at = "not a date"; }))],
      // one fault alone each: p above 1, p below 0, favours against p, a word that is not one of the five
      ["p-above-1", withCert(base, each(function (e) { e.p = 1.7; }), null)],
      ["p-below-0", withCert(base, each(function (e) { e.p = -0.2; }), null)],
      ["favours-against-p", withCert(base, each(function (e) { if (e.p !== 0.5) e.favours = e.favours === "a" ? "b" : "a"; else e.p = 0.31; }), null)],
      ["word-unknown", withCert(base, each(function (e) { e.word = "word-X"; }), null)],
      ["string", withCert(base, "certainty", "calibration")]];
  };
  const drew = function (html) { return html.indexOf('class="cert"') >= 0 || /rev-(pl|ld|df|df-claims)-sure/.test(html) || html.indexOf("cert-n") >= 0 || html.indexOf("sec-rw-calib") >= 0 || html.indexOf("df-h2h-cal") >= 0 ||
    /rev-(cmd|plan|df)-matches-sure/.test(html) || html.indexOf("mu-note-head") >= 0 || /data-testid="(cmd|plan|df)-matches-win">\d/.test(html); };
  const leaks = [];
  let nVar = 0;
  variantsOf(MCP_SEASON || MCP).forEach(function (v) { nVar++; const h = plan(v[1]); if (drew(h) || /^threw/.test(h)) leaks.push("plan " + v[0]); });
  variantsOf(MCP).forEach(function (v) { const h = land(v[1]); if (drew(h) || /^threw/.test(h)) leaks.push("landing " + v[0]); });
  variantsOf(MCP_SIGN).forEach(function (v) { const h = draft(v[1]); if (drew(h) || /^threw/.test(h)) leaks.push("draft " + v[0]); });
  variantsOf(MCP).forEach(function (v) { const h = review(v[1]); if (h !== "") leaks.push("review " + v[0]); });
  // mutation: the guard on p alone is what refuses "p-above-1" (with it gone the line would print 99%)
  const pOnly = Object.assign({}, CERT_FIX.entries["c-wc-nowfh"], { p: 1.7 });
  const guardP = F("certaintyValid")(pOnly, "c-wc-nowfh") === false && F("certaintyValid")(Object.assign({}, pOnly, { p: 1 }), "c-wc-nowfh") === true;
  if (!guardP) leaks.push("the p guard alone does not decide");
  assert("CE5-every-placement-draws-its-lines-on-the-fixture-and-nothing-on-an-absent-stale-or-malformed-block",
    miss.length === 0 && wrong.length === 0 && leaks.length === 0 && drew(hP) && drew(hD),
    (miss.length ? "unreached " + miss.join(",") + " · " : "") + (wrong.length ? "wrong entry in " + wrong.join(",") + " · " : "") + (leaks.length ? "drawn on " + leaks.join(",") : "") ||
      Object.keys(reach).length + " testids reached, " + inPlace.length + " lines each its own entry's, the head-to-head lead bites; " + nVar + " bad blocks x 4 placements draw nothing");
  // N3: the Classic placements print no Draft marker and the Draft placements no Classic marker; an entry that claims the other game is refused
  const dMarks = /A-D[HSCN]|B-D[HSCN]|Limit-D[HSCN]|Limit-SH-draft/, cMarks = /A-C(WN|WS|MV|AR|NV|WP|WQ)|B-C(WN|WS|MV|AR|NV|WP|WQ)|Limit-C(WN|WS|MV|AR|NV|WP|WQ)|Limit-SH-classic/;
  const cross = JSON.parse(JSON.stringify(CERT_FIX));
  cross.entries["c-wc-nowfh"].game = "draft"; cross.entries["c-moves-" + CERT_GW].game = "draft";
  CERT_DRAFT_IDS.h2h.concat(CERT_DRAFT_IDS.sign).forEach(function (id) { cross.entries[id].game = "classic"; });
  const hPx = plan(withCert(MCP_SEASON || MCP, cross, CALIB_FIX)), hLx = land(withCert(MCP, cross, CALIB_FIX)), hDx = draft(withCert(MCP_SIGN, cross, CALIB_FIX));
  const crossOk = hPx.indexOf("A-CWN") < 0 && hPx.indexOf("B-CWS") >= 0 && hLx.indexOf("A-CMV") < 0 && hLx.indexOf("A-CAR") >= 0 &&
    CERT_DRAFT_IDS.h2h.concat(CERT_DRAFT_IDS.sign).every(function (id) { return vt(hDx).indexOf(expect(CERT_FIX.entries[id]).opt) < 0; });
  // mutation: without its id, the entry check alone would accept the Draft-claimed entry; certaintyEntry refuses it
  const guardBites = F("certaintyValid")(cross.entries["c-wc-nowfh"], null) === true && cE(withCert(MCP, cross, CALIB_FIX), "c-wc-nowfh") === null;
  assert("CE6-Classic-placements-never-print-a-Draft-entry-and-Draft-placements-never-a-Classic-one-(N3)",
    !dMarks.test(vt(hP)) && !dMarks.test(vt(hL)) && !cMarks.test(vt(hD)) && cMarks.test(vt(hP)) && dMarks.test(vt(hD)) && crossOk && guardBites,
    "Plan " + !dMarks.test(vt(hP)) + ", landing " + !dMarks.test(vt(hL)) + ", Draft " + !cMarks.test(vt(hD)) + "; entries claiming the other game refused " + crossOk + "; the id guard bites " + guardBites);
  // first paint, word for word, with and without the fixtures (and the mutation: the Plan with its reveals open is not the same)
  const fp = [
    ["plan", function (mc) { return tryRender("TabPlan", { ctx: CTX, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: mc }); }, MCP_SEASON || MCP],
    ["draft", function (mc) { return tryRender("TabDraft", { ctx: CTX, ui: uiFor("draft", false), on: ON, state: baseState, onLeague: noop, mc: mc }); }, MCP_SIGN],
    ["landing", function (mc) { return tryRender("GwActionCard", FIX.GwActionCard ? Object.assign({}, FIX.GwActionCard.props, { mc: mc }) : {}); }, MCP],
    ["command", function (mc) { return tryRender("TabCommand", { ctx: CTX, ui: uiFor("command", false), on: { sec: noop, rev: noop, done: noop }, mc: mc }); }, MCP],
    ["rivals", function (mc) { return tryRender("TabRivals", { ctx: CTX, ui: uiFor("rivals", false), on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: mc }); }, MCP],
    ["chips", function (mc) { return tryRender("TabChips", { ctx: CTX, ui: uiFor("chips", false), on: ON, plan: PLAN, onConfirm: noop, mc: mc }); }, MCP],
    ["squad", function (mc) { return tryRender("TabSquad", { ctx: CTX, ui: uiFor("squad", false), on: ON, onConfirm: noop, mc: mc }); }, MCP],
    ["odds", function (mc) { return tryRender("TabOdds", Object.assign({}, FIX.TabOdds.props, { ui: uiFor("odds", false), mc: mc })); }, MCP],
    ["lab", function (mc) { return tryRender("TabLab", Object.assign({}, FIX.TabLab.props, { ui: uiFor("lab", false), mc: mc })); }, MCP]];
  const diffs = [], counts = [];
  /* Restated at integration (30 Nov 2026): once the pipeline folds the real blocks the shipped PRE carries certainty and
     calibration itself, so "without" is the block with both taken out, and the shipped block is held to the same first paint. */
  fp.forEach(function (t) { const a = t[1](withCert(t[2], null, null)), b = t[1](withCert(t[2], CERT_FIX, CALIB_FIX)), s = t[1](t[2]);
    if (!a.ok || !b.ok || !s.ok || vt(a.html) !== vt(b.html) || vt(a.html) !== vt(s.html)) diffs.push(t[0] + " " + (a.ok ? wordsOf(a.html) : "threw") + "→" + (b.ok ? wordsOf(b.html) : "threw")); else counts.push(t[0] + " " + wordsOf(a.html)); });
  // Review: App draws TabReview and then CalibrationSection; with the fixtures that is TabReview's own text plus exactly the closed title
  const TITLE = "How well calibrated is this app?";
  const MCP_BARE = withCert(MCP, null, null);
  const rvA = tryRender("TabReview", { ctx: CTX, ui: uiFor("review", false), on: ON, mc: MCP_BARE }), rvB = tryRender("TabReview", { ctx: CTX, ui: uiFor("review", false), on: ON, mc: MCP_CERT });
  const rcB = tryRender("CalibrationSection", { ui: uiFor("review", false), on: ON, mc: MCP_CERT }), rcA = tryRender("CalibrationSection", { ui: uiFor("review", false), on: ON, mc: MCP_BARE });
  const words = function (t) { return t.split(" ").filter(Boolean); };
  const reviewOk = rvA.ok && rvB.ok && rcA.ok && rcB.ok && rcA.html === "" && vt(rcB.html) === TITLE &&
    JSON.stringify(words(vt(rvB.html)).concat(words(vt(rcB.html)))) === JSON.stringify(words(vt(rvA.html)).concat(words(TITLE)));
  if (reviewOk) counts.push("review " + wordsOf(rvA.html) + "+" + words(TITLE).length); else diffs.push("review");
  const openP = tryRender("TabPlan", { ctx: CTX, ui: { mode: "full", tab: "plan", open: {}, reveals: { "plan-wcnow-weeks": true } }, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_CERT });
  const closedP = tryRender("TabPlan", { ctx: CTX, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: MCP_CERT });
  const bites = openP.ok && closedP.ok && wordsOf(openP.html) > wordsOf(closedP.html) && openP.html.indexOf('class="cert"') >= 0 && closedP.html.indexOf('class="cert"') < 0;
  assert("CE7-first-paint-of-every-tab-and-the-landing-card-is-word-for-word-the-same-with-the-fixtures-and-Review-gains-only-the-closed-title",
    diffs.length === 0 && bites && fp.length + 1 === 10,
    (diffs.length ? "changed: " + diffs.join(", ") : counts.join(", ")) + "; a line on first paint would be caught " + bites);
  // the note: method, every calibration figure; on each placement the limits of exactly the entries it prints, nothing dropped
  const note = function (game) { const r = tryRender("CertaintyNote", game ? { cert: CERT_FIX, testid: "pl-sure", game: game } : { cert: CERT_FIX, testid: "pl-sure" }); return r.ok ? vt(r.html) : ""; };
  const K = CERT_FIX.cal, nC = note("classic"), nD = note("draft"), nAll = note(null);
  const figs = ["10 000 times", "in " + K.window, Math.round(K.coverage80.raw1 * 100) + "% of outcomes one week ahead before calibration and " + Math.round(K.coverage80.w1 * 100) + "% after",
    "three weeks ahead, " + Math.round(K.coverage80.raw3 * 100) + "% before and " + Math.round(K.coverage80.w3 * 100) + "% after", K.rmse.toFixed(2) + " points a player a week",
    "against about " + K.benchRmse.toFixed(2) + " for an outside benchmark whose player pool is not known (indicative only)",
    K.origins + " deadlines", "4 149 player-weeks", "about " + Math.round(K.calSd * 100) + " points", "above " + Math.round(K.maxTested * 100) + "%"];
  const nMiss = figs.filter(function (f) { return nC.indexOf(f) < 0; });
  const cutK = JSON.parse(JSON.stringify(CERT_FIX)); cutK.cal.rmse = 3.99;
  const rCut = tryRender("CertaintyNote", { cert: cutK, testid: "pl-sure", game: "classic" }), cutMiss = figs.filter(function (f) { return !rCut.ok || vt(rCut.html).indexOf(f) < 0; });
  // the limits inside each placed note: html between the note's testid and the end of its limits block
  const noteHtml = function (html, tid) { const a = html.indexOf('data-testid="' + tid + '"'); if (a < 0) return ""; const b = html.indexOf('data-testid="' + tid + '-limits"', a); if (b < 0) return ""; const c = html.indexOf("</ul></div></div>", b); return html.slice(a, c < 0 ? html.length : c + 17); };
  const lisOf = function (h) { const out = []; let m; const RE = /<li>([^<]*)<\/li>/g; while ((m = RE.exec(h))) out.push(m[1]); return out; };
  const limCheck = function (lis, printed, all) {
    const want = [], out = [];
    printed.forEach(function (id) { CERT_FIX.entries[id].basis.limits.forEach(function (s) { if (want.indexOf(s) < 0) want.push(s); }); });
    want.forEach(function (s) { if (lis.indexOf(s) < 0) out.push("missing «" + s.slice(0, 22) + "»"); });
    all.filter(function (id) { return printed.indexOf(id) < 0; }).forEach(function (id) { CERT_FIX.entries[id].basis.limits.forEach(function (s) { if (want.indexOf(s) < 0 && lis.indexOf(s) >= 0) out.push("unprinted " + id); }); });
    lis.forEach(function (s, i) { if (lis.indexOf(s) !== i) out.push("twice «" + s.slice(0, 22) + "»"); });
    return { out: out, n: want.length };
  };
  const notes = [["pl-sure", hP, ["c-wc-nowfh", "c-wc-nowfh-season"]], ["ld-sure", hL, ["c-moves-" + CERT_GW, "c-armband-" + CERT_GW]],
    ["df-sure", hD, CERT_DRAFT_IDS.h2h.slice()], ["df-claims-sure", hD, CERT_DRAFT_IDS.sign.concat(CERT_DRAFT_IDS.claim)]];
  const limBad = [], limN = [];
  notes.forEach(function (n) { const lis = lisOf(noteHtml(n[1], n[0])), r = limCheck(lis, n[2], ids); limN.push(n[0] + " " + r.n); if (r.out.length) limBad.push(n[0] + ": " + r.out.slice(0, 3).join(", ")); });
  // the shared limit is printed once under "Every call here", each entry's own under its label
  const plN = noteHtml(hP, "pl-sure"), grouped = /pl-sure-limits-shared[\s\S]*Limit-SH-classic/.test(plN) && (plN.match(/Limit-SH-classic/g) || []).length === 1 &&
    /<div class="dim">To GW\d+:<\/div><ul><li>Limit-CWN-1/.test(plN) && /<div class="dim">To GW38:<\/div><ul><li>Limit-CWS-1/.test(plN);
  // mutation: a note capped at twelve limits is caught on Plan (fifteen to print)
  const plLis = lisOf(plN), capBites = plLis.length > 12 && limCheck(plLis.slice(0, 12), ["c-wc-nowfh", "c-wc-nowfh-season"], ids).out.length > 0;
  assert("CE8-the-note-prints-the-method-every-figure-and-every-limit-of-the-calls-its-panel-prints-and-no-other",
    nMiss.length === 0 && cutMiss.length === 1 && limBad.length === 0 && grouped && capBites && /Limit-CWN/.test(nC) && !/Limit-D/.test(nC) && /Limit-DH0/.test(nD) && !/Limit-C/.test(nD) && /Limit-CWN/.test(nAll) && /Limit-D/.test(nAll),
    (nMiss.length ? "missing «" + nMiss.join("» «") + "»" : figs.length + " figures printed") + "; a changed figure is caught (" + cutMiss.length + "); " +
      (limBad.length ? limBad.join("; ") : "limits " + limN.join(", ")) + "; grouped " + grouped + "; a cap of twelve is caught " + capBites);
  /* E-253 (16 Dec 2026, GitHub's browser run on the first GW16 push). Once the Free Hit is played the plan file carries no
     timing.nowFh, the Wildcard-now panel is not drawn, and the Plan tab printed no How-sure line although the block carries
     the live call (c-wc-now, c-wc-now-season: Wildcard 1 now against the plan of record). The rule: where the panel is not
     drawn, the opened pl-horizons reveal prints each valid entry once, under its own horizon, with its bar, and the note
     beneath prints those entries' limits and no other's; where the panel is drawn it carries the call and pl-horizons
     prints neither; closed, nothing prints; a failed entry prints no line. Both states are constructed (the plan file with
     and without timing.nowFh), so neither depends on the day's block; the tab is opened as the browser suite opens it. */
  {
    const noNow = function (mc) { const PL = JSON.parse(JSON.stringify(mc.PLAN)); if (PL.timing) delete PL.timing.nowFh; return Object.assign({}, mc, { PLAN: PL }); };
    const baseA = MCP_SEASON || MCP, WCI = ["c-wc-now", "c-wc-now-season"], played = withCert(noNow(baseA), CERT_FIX, CALIB_FIX);
    /* The third review: the heading and the note's labels were typed ("Wildcard 1 now against your plan") although c-wc-now is the
       solver's own wildcard week, which the pipeline names "Wildcard 1 now" only when that week is the next gameweek; and the season
       lead was a typed 38. Both are now held to the entry and to the horizon: the heading is the first printed entry's two options,
       each lead is "To GW" and its own last week (the plan's last week; the season block's), and both are planted away from today's. */
    const capS = function (s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); };
    const lastGwOf = function (mc) { const w = mc.PLAN.plan.weeks; return Number(w[w.length - 1].gw); };
    const seasonOf = function (mc) { const S = mc.PRE && mc.PRE.season; return S && typeof S === "object" && S.paths && S.delta ? S : null; };
    const toOf = function (mc) { const S = seasonOf(mc); return S && typeof S.to === "number" && isFinite(S.to) ? S.to : 38; };
    const IDS = function (mc) { return [["plan-wc-sure-window", "c-wc-now", "To GW" + lastGwOf(mc) + ": How sure: "], ["plan-wc-sure-season", "c-wc-now-season", "To GW" + toOf(mc) + ": How sure: "]]; };
    const blk = function (html) { const a = html.indexOf(T("plan-wc-sure")); if (a < 0) return ""; const b = html.indexOf(T("rev-pl-hz-sure"), a); return html.slice(a, b < 0 ? html.length : b); };
    const hzOpen = function (mc) { const r = tryRender("TabPlan", { ctx: CTX, ui: { mode: "full", tab: "plan", open: { "plan-solved": true }, reveals: { "pl-week": true, "pl-horizons": true, "plan-wcnow-weeks": true } }, on: ON, plan: PLAN, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
    const firstP = function (mc) { const r = tryRender("TabPlan", { ctx: CTX, ui: uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
    // what the opened tab must show; want lists the entry ids expected under pl-horizons (none where the Wildcard-now panel carries the call)
    const wcRule = function (html, cert, want, mc) {
      if (html.indexOf(T("rev-pl-horizons")) < 0) return ["the horizons reveal is not drawn"];
      const out = [];
      IDS(mc || played).forEach(function (t) { const ls = linesIn(html, t[0]), on = want.indexOf(t[1]) >= 0;
        if (ls.length !== (on ? 1 : 0)) out.push(t[0] + " drawn " + ls.length + " times");
        else if (on && (ls[0].indexOf(t[2]) !== 0 || problems(ls[0], cert.entries[t[1]]).length > 0)) out.push(t[0] + " is not its entry's line under its own horizon"); });
      if ((html.indexOf(T("plan-wc-sure")) >= 0) !== (want.length > 0)) out.push("the block is " + (want.length ? "missing" : "drawn"));
      const hm = /data-testid="plan-wc-sure-head"[^>]*>([^<]*)</.exec(html), head = hm ? hm[1].replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&") : null;
      if (want.length) { const e0 = cert.entries[want[0]] || {}; if (head !== capS(e0.a) + " against " + e0.b + ":") out.push("the heading «" + head + "» is not its entry's two options"); }
      else if (head !== null) out.push("a heading with no line under it");
      const bars = (html.match(/data-testid="sure-bar"/g) || []).length, certs = (html.match(/class="cert"/g) || []).length;
      if (bars !== certs) out.push(certs + " lines and " + bars + " bars");
      return out;
    };
    const hPl = hzOpen(played), hNow = hzOpen(withCert(baseA, CERT_FIX, CALIB_FIX));
    const rA = wcRule(hPl, CERT_FIX, WCI), rB = wcRule(hNow, CERT_FIX, []);
    assert("E-253-with-no-Wildcard-now-panel-the-opened-horizons-reveal-prints-the-wildcard-call's-How-sure-lines-each-its-own-entry's-with-its-bar",
      rA.length === 0 && hPl.indexOf(T("plan-wcnow")) < 0 && hPl.indexOf(T("rev-pl-hz-sure")) >= 0 && hPl.indexOf(">A-CWP option against B-CWP option:<") >= 0,
      rA.join("; ") || IDS(played).map(function (t) { return "«" + linesIn(hPl, t[0])[0] + "»"; }).join(" · "));
    assert("E-253-where-the-Wildcard-now-panel-is-drawn-it-carries-the-call-and-the-horizons-reveal-prints-neither-line",
      rB.length === 0 && hNow.indexOf(T("plan-wcnow-sure")) >= 0, rB.join("; ") || "the panel's own lines: " + linesIn(hNow, "plan-wcnow-sure").length + " and " + linesIn(hNow, "plan-wcnow-sure-season").length);
    const fa = firstP(withCert(noNow(baseA), null, null)), fb = firstP(played);
    assert("E-253-first-paint-is-word-for-word-the-same-with-and-without-the-block-and-prints-no-line",
      fa.indexOf("threw") !== 0 && vt(fa) === vt(fb) && fb.indexOf('class="cert"') < 0 && fb.indexOf(T("plan-wc-sure")) < 0, wordsOf(fb) + " words on first paint");
    // one entry failed, both failed, and a block for another plan
    const one = JSON.parse(JSON.stringify(CERT_FIX)); one.entries["c-wc-now-season"] = { ok: false, game: "classic", kind: "wc-timing-season", why: "planted" };
    const none = JSON.parse(JSON.stringify(CERT_FIX)); WCI.forEach(function (k) { none.entries[k].ok = false; });
    const rOne = wcRule(hzOpen(withCert(noNow(baseA), one, CALIB_FIX)), one, ["c-wc-now"]), rNone = wcRule(hzOpen(withCert(noNow(baseA), none, CALIB_FIX)), none, []);
    const rStale = wcRule(hzOpen(withCert(noNow(baseA), Object.assign({}, CERT_FIX, { hash: "another-plan" }), CALIB_FIX)), CERT_FIX, []);
    assert("E-253-a-failed-entry-prints-no-line-and-a-block-for-another-plan-prints-none", rOne.length === 0 && rNone.length === 0 && rStale.length === 0,
      "one failed: " + (rOne.join(", ") || "one line") + " · both failed: " + (rNone.join(", ") || "none") + " · another plan's: " + (rStale.join(", ") || "none"));
    // the note beneath: the limits of exactly the two entries printed, each under its label, the shared one once
    const hAll = plan(played), nHz = noteHtml(hAll, "pl-hz-sure"), lc = limCheck(lisOf(nHz), WCI, ids);
    assert("E-253-the-note-under-the-lines-prints-the-limits-of-exactly-those-two-entries-each-under-its-label",
      lc.out.length === 0 && lc.n > 0 && nHz.indexOf('<div class="dim">A-CWP option, to GW' + lastGwOf(played) + ":</div><ul><li>Limit-CWP-1") >= 0 && nHz.indexOf('<div class="dim">A-CWQ option, to GW' + toOf(played) + ":</div><ul><li>Limit-CWQ-1") >= 0 &&
        (nHz.match(/Limit-SH-classic/g) || []).length === 1 && hAll.indexOf(">How sure are these calls?<") >= 0, lc.out.slice(0, 3).join(", ") || lc.n + " limits");
    // the shipped block, in whichever state it is: its own valid entries, by the same rule (where it draws a horizons reveal to print them in)
    const shipC = MCP.PRE && MCP.PRE.certainty, shipNow = F("wcNowView")(MCP, CTX).ok === true, hShip = hzOpen(MCP), shipHz = hShip.indexOf(T("rev-pl-horizons")) >= 0;
    const shipWant = shipNow ? [] : WCI.filter(function (id) { return F("certaintyEntry")(MCP, id) !== null; });
    const rShip = shipHz ? wcRule(hShip, shipC || { entries: {} }, shipWant, MCP) : [];
    assert("E-253-the-shipped-block-prints-its-own-valid-wildcard-call-entries-by-the-same-rule", hShip.indexOf("threw") !== 0 && rShip.length === 0,
      rShip.join("; ") || (shipHz ? shipWant.length + " lines on this block (" + (shipNow ? "the Wildcard-now panel carries the call" : "no Wildcard-now panel") + ")" : "this block draws no horizons reveal, so there is nowhere to print one"));
    // the entries' own names, planted as the pipeline writes them when the solver's wildcard week is not the next gameweek
    const named2 = JSON.parse(JSON.stringify(CERT_FIX));
    named2.entries["c-wc-now"].a = "Wildcard 1 GW18"; named2.entries["c-wc-now"].b = "the plan of record";
    named2.entries["c-wc-now-season"].a = "no Wildcard 1 before GW20"; named2.entries["c-wc-now-season"].b = "the plan of record";
    const mcN = withCert(noNow(baseA), named2, CALIB_FIX), hN = plan(mcN), bN = blk(hN), nN = noteHtml(hN, "pl-hz-sure"), rN = wcRule(hN, named2, WCI, mcN);
    assert("E-253-the-heading-and-the-note's-labels-are-the-entries'-own-option-names-never-a-typed-wildcard-week-(planted)",
      rN.length === 0 && bN.indexOf(">Wildcard 1 GW18 against the plan of record:<") >= 0 && bN.indexOf("Wildcard 1 now") < 0 && nN.indexOf("Wildcard 1 now") < 0 &&
        nN.indexOf('<div class="dim">Wildcard 1 GW18, to GW' + lastGwOf(mcN) + ":</div>") >= 0 && nN.indexOf('<div class="dim">No Wildcard 1 before GW20, to GW' + toOf(mcN) + ":</div>") >= 0,
      rN.join("; ") || "«" + ((/data-testid="plan-wc-sure-head"[^>]*>([^<]*)</.exec(hN) || [])[1] || "no heading") + "»");
    // each lead is its own horizon: the season block's last gameweek planted at 37
    if (seasonOf(played)) {
      const mc37 = (function () { const P2 = JSON.parse(JSON.stringify(played.PRE)); P2.season.to = 37; return Object.assign({}, played, { PRE: P2 }); })();
      const h37 = plan(mc37), n37 = noteHtml(h37, "pl-hz-sure"), r37 = wcRule(h37, CERT_FIX, WCI, mc37);
      assert("E-253-each-line's-lead-is-its-own-horizon-the-plan's-last-week-and-the-season-block's-last-gameweek-(planted-at-37)",
        toOf(mc37) === 37 && r37.length === 0 && (linesIn(h37, "plan-wc-sure-season")[0] || "").indexOf("To GW37: How sure: ") === 0 && (linesIn(h37, "plan-wc-sure-window")[0] || "").indexOf("To GW" + lastGwOf(mc37) + ": How sure: ") === 0 &&
          n37.indexOf(", to GW37:</div>") >= 0 && wcRule(hPl, CERT_FIX, WCI, mc37).length > 0,
        r37.join("; ") || "«" + (linesIn(h37, "plan-wc-sure-window")[0] || "").slice(0, 28) + "» · «" + (linesIn(h37, "plan-wc-sure-season")[0] || "").slice(0, 28) + "»");
      // a last gameweek that is not a whole gameweek (a malformed block): no season line, the window line as before, and no throw
      const badTo = [37.5, -1, 1e21, 0, 39].map(function (t) { const P3 = JSON.parse(JSON.stringify(played.PRE)); P3.season.to = t; const m = Object.assign({}, played, { PRE: P3 }), h = plan(m);
        return { t: t, r: h.indexOf("threw") === 0 ? [h] : wcRule(h, CERT_FIX, ["c-wc-now"], m) }; });
      assert("E-253-a-season-block-whose-last-gameweek-is-not-a-whole-gameweek-prints-no-season-line-and-does-not-throw-(planted)",
        badTo.every(function (b) { return b.r.length === 0; }), badTo.map(function (b) { return b.t + ": " + (b.r[0] || "one line, the window's").slice(0, 70); }).join(" · "));
    } else console.log("SKIP E-253-each-line's-lead-is-its-own-horizon — this block carries no season block to plant its last gameweek on");
    // the window line's horizon planted away from today's: the plan cut a week short
    if (played.PLAN.plan.weeks.length >= 2) {
      const mc3 = (function () { const PL = JSON.parse(JSON.stringify(played.PLAN)); PL.plan.weeks = PL.plan.weeks.slice(0, -1); return Object.assign({}, played, { PLAN: PL }); })();
      const h3 = plan(mc3), r3 = h3.indexOf("threw") === 0 ? [h3] : wcRule(h3, CERT_FIX, WCI, mc3), l3 = linesIn(h3, "plan-wc-sure-window")[0] || "";
      assert("E-253-the-window-line's-lead-is-the-plan's-own-last-week-(planted-a-week-short)",
        lastGwOf(mc3) === lastGwOf(played) - 1 && r3.length === 0 && l3.indexOf("To GW" + lastGwOf(mc3) + ": How sure: ") === 0 && noteHtml(h3, "pl-hz-sure").indexOf(", to GW" + lastGwOf(mc3) + ":</div>") >= 0 && wcRule(hPl, CERT_FIX, WCI, mc3).length > 0,
        r3.join("; ") || "«" + l3.slice(0, 28) + "» on a plan that ends in GW" + lastGwOf(mc3));
    } else console.log("SKIP E-253-the-window-line's-lead-is-the-plan's-own-last-week — this block's plan is a single week");
    // mutations: each state read as the other, a closed reveal read as opened, the two entries exchanged, a line too many, the heading as it was typed, and a line under another week's lead
    const swapped = JSON.parse(JSON.stringify(CERT_FIX)); swapped.entries["c-wc-now"] = CERT_FIX.entries["c-wc-now-season"]; swapped.entries["c-wc-now-season"] = CERT_FIX.entries["c-wc-now"];
    const typedHead = hPl.replace(">A-CWP option against B-CWP option:<", ">Wildcard 1 now against your plan:<"), otherWeek = hPl.replace(/>To GW(\d+): How sure: /, function (m0, g) { return ">To GW" + (Number(g) + 1) + ": How sure: "; });
    const mu = [wcRule(hPl, CERT_FIX, []), wcRule(hNow, CERT_FIX, WCI), wcRule(fb, CERT_FIX, WCI), wcRule(hPl, swapped, WCI), wcRule(hPl, CERT_FIX, ["c-wc-now"]),
      typedHead === hPl ? [] : wcRule(typedHead, CERT_FIX, WCI), otherWeek === hPl ? [] : wcRule(otherWeek, CERT_FIX, WCI)];
    assert("E-253-mutation-each-state-read-as-the-other-a-closed-reveal-exchanged-entries-a-line-too-many-the-typed-heading-and-another-week's-lead-are-each-caught", mu.every(function (m) { return m.length > 0; }),
      mu.map(function (m) { return m[0] || "MISSED"; }).join(" · "));
  }
  // the scorecard
  const view = cV(MCP_CERT), card = tryRender("CalibrationCard", { view: view, testid: "rw-calib" }), cTxt = card.ok ? vt(card.html) : "";
  const num = function (x) { const a = Math.abs(x), s = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : x.toFixed(2); return Number(s) === 0 ? s.replace("-", "") : s.charAt(0) === "-" ? "−" + s.slice(1) : s; };
  const ivS = function (x) { return x ? num(x.v) + " (" + num(x.lo) + " to " + num(x.hi) + ")" : "—"; };
  const cMiss = [];
  CALIB_FIX.rows.forEach(function (r) {
    [r.what, r.metric, ivS(r.raw), ivS(r.cal), r.n.weeks + " · " + String(r.n.obs).replace(/\B(?=(\d{3})+(?!\d))/g, " "), r.verdict].concat(r.note ? [r.note] : []).concat(r.target === null ? [] : ["target " + num(r.target)])
      .forEach(function (s) { if (cTxt.indexOf(s) < 0) cMiss.push(r.id + ":" + s); });
  });
  const L = CALIB_FIX.ledger, ledS = ["58 forecasts published, 41 resolved", "Brier score " + L.brier.toFixed(3), "held " + Math.round(L.coverage80 * 100) + "%", L.note, "GW6–12 (7 weeks)", "a curve fitted to the misses"].concat(CALIB_FIX.limits);
  ledS.forEach(function (s) { if (cTxt.indexOf(s) < 0) cMiss.push("ledger:" + s); });
  if (/left out/.test(cTxt)) cMiss.push("a left-out sentence with every row sound");
  const tagOk = card.ok && /data-game="classic"[^>]*><span class="tag tag-s">Classic<\/span> What-CLA/.test(card.html) && /data-game="draft"[^>]*><span class="tag tag-d">Draft<\/span> What-DRA/.test(card.html) &&
    /data-game="both"[^>]*>What-BTH/.test(card.html) && (card.html.match(/data-testid="rw-calib-row"/g) || []).length === CALIB_FIX.rows.length;
  const dropped = JSON.parse(JSON.stringify(view)); dropped.rows[0].raw.hi = 1.99;
  const dTxt = vt(tryRender("CalibrationCard", { view: dropped, testid: "rw-calib" }).html || "");
  // a row outside the agreed shape (a method the contract does not list) is left out and counted
  const withRows = function (f) { const k = JSON.parse(JSON.stringify(CALIB_FIX)); f(k); return withCert(MCP, CERT_FIX, k); };
  const v1 = cV(withRows(function (k) { k.rows.push(Object.assign({}, k.rows[0], { id: "p-big6", method: "platt" })); k.rows.push(Object.assign({}, k.rows[1], { id: "x2", verdict: "great" })); }));
  const t1L = v1.ok ? vt(tryRender("CalibrationCard", { view: v1, testid: "rw-calib" }).html || "") : "";
  const leftOk = function (t, n) { return t.indexOf(n + (n === 1 ? " measure" : " measures") + " left out: not in the agreed shape.") >= 0; };
  const leftBites = v1.left === 2 && v1.rows.length === CALIB_FIX.rows.length && leftOk(t1L, 2) && !leftOk(t1L.replace(/\d+ measures? left out: not in the agreed shape\./, ""), 2);
  // the ledger in counts: none resolved, too few, a range that always held, a perfect Brier; never "100%"; and no "−0.00"
  const ledgerTxt = function (L2) { const k = JSON.parse(JSON.stringify(CALIB_FIX)); k.ledger = L2; const v = cV(withCert(MCP, CERT_FIX, k)); return vt(tryRender("CalibrationCard", { view: v, testid: "rw-calib" }).html || ""); };
  const l0 = ledgerTxt({ rows: 41, resolved: 0, brier: null, coverage80: null, note: "Note-L0." }), l3 = ledgerTxt({ rows: 41, resolved: 3, brier: 0.2, coverage80: 1, note: "" });
  const l9 = ledgerTxt({ rows: 41, resolved: 9, brier: 0, coverage80: 1, note: "" });
  const ledOk = l0.indexOf("Forecast ledger: 41 forecasts published, none resolved yet. Note-L0.") >= 0 && !/Brier|ranges/.test(l0.slice(l0.indexOf("Forecast ledger"))) &&
    l3.indexOf("3 resolved: too few to say yet.") >= 0 && !/Brier score|held/.test(l3.slice(l3.indexOf("Forecast ledger"))) &&
    l9.indexOf("Brier score below 0.001") >= 0 && l9.indexOf("Every settled 80% range has held so far.") >= 0 && !/100%|0\.000/.test(l9);
  const negZ = (function () { const k = JSON.parse(JSON.stringify(CALIB_FIX)); k.rows[0].raw = { v: -0.003, lo: -0.004, hi: 0.002 }; const t = vt(tryRender("CalibrationCard", { view: cV(withCert(MCP, CERT_FIX, k)), testid: "rw-calib" }).html || ""); return t.indexOf("0.00 (0.00 to 0.00)") >= 0 && t.indexOf("−0.00") < 0; })();
  assert("CE9-the-scorecard-prints-every-row-the-tags-the-ledger-in-counts-and-the-rows-it-left-out",
    view.ok && view.rows.length === CALIB_FIX.rows.length && view.left === 0 && cMiss.length === 0 && tagOk && dTxt.indexOf(ivS(CALIB_FIX.rows[0].raw)) < 0 && leftBites && ledOk && negZ,
    (cMiss.length ? "missing " + cMiss.join(" | ") : CALIB_FIX.rows.length + " rows and the ledger printed") + "; tags " + tagOk + "; a changed range is caught; left out counted " + leftBites + "; ledger in counts " + ledOk + "; no −0.00 " + negZ);
  // total on junk: the views never throw, never give NaN, and refuse every malformed block
  const JK = [null, undefined, 0, "x", [], {}, { PRE: {}, PLAN: {} }, { PRE: { certainty: CERT_FIX, calibration: CALIB_FIX }, PLAN: { hash: 5 } },
    { PRE: { certainty: [], calibration: [] }, PLAN: { hash: CERT_FIX.hash } }, { PRE: null, PLAN: { hash: CERT_FIX.hash } }];
  const jb = [];
  JK.forEach(function (j, i) {
    try { if (cE(j, "c-wc-nowfh") !== null) jb.push(i + " entry"); const v = cV(j); if (v.ok || v.rows.length) jb.push(i + " view"); const t = cT(j); if (t.ok || /NaN|undefined/.test(JSON.stringify(t))) jb.push(i + " text"); const t2 = cT(CERT_FIX.entries["c-wc-nowfh"], j); if (!t2.ok) jb.push(i + " scale"); }
    catch (e) { jb.push(i + " threw"); }
  });
  ["", "C-WC", "c-", "x-wc-now", 7, null, "c-wc-nowfh\n"].forEach(function (id) { if (cE(MCP_CERT, id) !== null) jb.push("id " + JSON.stringify(id)); });
  assert("CE10-the-certainty-and-calibration-views-are-total-on-junk", jb.length === 0, jb.join(", ") || JK.length + " junk blocks (and as scales) and 7 junk ids give nothing");
})();

/* E-259 (19 Dec 2026) · the cup and head-to-head matches, each game on its own, drawn from the planted feed (MCP_MU). The rules,
   each shown to bite:
   MU-C0 the fixtures build with exactly the entries the planted feed implies (qa/lib_matchups.cjs expected()), never a count
         the calendar moves (19 Dec 2026's review);
   MU-C1 every match prints its own entry's chance (rounded down, held to 1..99) and both sides' expected points to one decimal,
         an unchanced match prints dashes and its reason, and the wins expected is the sum of the printed entries' p; a moved p
         is caught;
   MU-C2 a match whose entry is missing or failed prints its why (and a dash in the Plan and Draft tables), the others keep their calibrated chance and the note
         counts only them, and no drawn figure ever takes a calibrated one's place (N5 and E-229 as restated on 19 Dec 2026); the
         settle rule before the review (the whole column swapped to the drawn figures, the gap given no reason) is caught;
   MU-C3 each game on its own (N3): the Plan's panel prints no Draft opponent, entry or limit and sits on the Plan tab alone, the
         Draft's prints no Classic one and sits on the Draft tab alone, and the Now tab's two blocks and two notes keep to their
         game; the halves swapped is caught;
   MU-C4 each note prints the limits of exactly the matches its panel prints, each once; "Every call here" holds only a limit
         every printed match carries, and a limit some carry sits once under their labels together; the grouping before E-259
         (a limit two of three carry printed as every call's) is caught;
   MU-C5 the Now tab: each How-sure line is its own match's entry, in order; each match names the players it turns on with each
         side's armband (a player both field named as both), the fifteen they are held on and the chips they still hold; a game
         not drawn says why in plain words; the labels before the review (one side's, off the net weight alone) are caught;
   MU-C6 absent, stale and junk: no PRE.matchups, another plan's, or junk draws no chance and says why, a certainty block for
         another plan draws the matches without a chance and says why for each, and nothing throws; the hash gate is what hides
         another plan's;
   MU-C7 first paint: the three sections are closed and print the same words whatever the matches hold;
   MU-C8 a league whose fixtures were not read is named with its why in the Plan and Now panels, and nowhere in Draft's;
   MU-C9 a cup won reads "won the cup", never a next round to come; through, out and in each read as theirs;
   MU-C10 the swing reveal names players only where a line does.
   The page's own mutations (C2, C5, C8 to C10) are a copy of the app with one anchor replaced, as the Solio block's are. */
console.log("");
console.log("--- E-259 · the cup and head-to-head matches ---");
(function () {
  // the entries the planted feed implies, by the rule (Classic: qa/lib_matchups.cjs expected() on the fixture's horizon; Draft: every
  // unfinished head-to-head of his from the next deadline to the fixture's re-draft), so no count here is one the calendar moves
  const wantC = MU_FEED && MU_HZ ? MU_LIB.expected(MU_FEED, MU_HZ.classic) : null, meD = MCP && MCP.MC && MCP.MC.draft ? MCP.MC.draft.me : null;
  const wantD = MU_HZ && meD ? (MCP.MC.draft.matches || []).filter(function (m) { return (m.a === meD || m.b === meD) && !m.fin && m.gw >= MCP.MC.gw.next && m.gw <= MU_HZ.draft; })
    .map(function (m) { return m.gw; }).sort(function (a, b) { return a - b; }).map(function (g) { return "d-h2h-" + g; }) : null;
  const idsC = MU_IDS.classic.map(function (x) { return x.id; }).join(), idsD = MU_IDS.draft.map(function (x) { return x.id; }).join();
  if (!MU_PLANTED || !MCP_MU || !MU_VIEW || !wantC || !wantD || idsC !== wantC.classic.join() || idsD !== wantD.join() || MU_IDS.classic.length < 3 || MU_IDS.draft.length < 1 || wantC.unchanced.length !== 2) {
    assert("MU-C0-the-matches-fixtures-build-with-exactly-the-entries-the-planted-feed-implies", false, "planted " + !!MU_PLANTED + (MU_THREW ? " (" + MU_THREW + ")" : "") + ", block " + !!MCP_MU +
      ", Classic «" + idsC + "» for «" + (wantC ? wantC.classic.join() : "none") + "», Draft «" + idsD + "» for «" + (wantD ? wantD.join() : "none") + "»");
    return;
  }
  const cE = F("certaintyEntry"), muV = F("matchupsView"), one = F("one");
  const missE = MU_IDS.classic.concat(MU_IDS.draft).filter(function (x) { return !cE(MCP_MU, x.id); }).map(function (x) { return x.id; });
  assert("MU-C0-the-matches-fixtures-build-with-exactly-the-entries-the-planted-feed-implies", missE.length === 0 && MU_VIEW.classic.ok === true && MU_VIEW.draft.ok === true && MU_VIEW.classic.cal === true && MU_VIEW.draft.cal === true && !!MU_PAST && !!MU_VIEW_PAST,
    MU_IDS.classic.length + " Classic and " + MU_IDS.draft.length + " Draft chanced matches, as the planted feed implies, each with a sound entry; past-horizon fixture " + (!!MU_PAST && !!MU_VIEW_PAST) + (missE.length ? "; no entry for " + missE.join(",") : ""));
  const T = function (id) { return 'data-testid="' + id + '"'; };
  const escH = function (x) { return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;"); };
  const same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  const pctOf = function (p) { return Math.min(99, Math.max(1, Math.floor(p * 100 + 1e-9))); };
  const rd = function (name, view, rev) { const r = tryRender(name, { view: view, rev: rev || allOpen(), onRev: noop }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const rowsOf = function (html, tid) { const out = []; let m; const RE = new RegExp('<span class="rt dim">([^<]*)</span><span class="rt[^"]*" data-testid="' + tid + '">([^<]*)</span>', "g");
    while ((m = RE.exec(html))) out.push([m[1], m[2]]); return out; };
  const flatC = function (M) { return [].concat.apply([], M.classic.weeks.map(function (w) { return w.matches; })); };
  // what a game's table must print, independently of the view: each match's own entry in the block it is drawn with, calibrated,
  // or a dash where the match has none (N5 and E-229 as restated on 19 Dec 2026: a drawn figure never stands in for one)
  const wantRows = function (M, cert, game) {
    const ms = game === "classic" ? flatC(M) : M.draft.weeks.map(function (w) { return { entry: w.entry }; });
    return ms.map(function (m) { const e = typeof m.entry === "string" && cert.entries[m.entry] && cert.entries[m.entry].ok === true ? cert.entries[m.entry] : null;
      return [e ? one(e.basis.sides.a.ep) + "–" + one(e.basis.sides.b.ep) : "—", e ? pctOf(e.p) + "%" : "—"]; });
  };
  const hPl = rd("MatchesPlan", MU_VIEW), hDr = rd("MatchesDraft", MU_VIEW), hWk = rd("MatchesWeek", MU_VIEW);
  /* A copy of the app with anchors replaced, evaluated beside the real one, for the page's own mutations (the Solio block's pattern,
     5 Dec 2026): an anchor not in the app exactly once, or a copy that does not transpile, says "mutation not applied" and is never
     read as a bite; a copy whose property goes red, or throws while it runs, is one. */
  const muMut = function (pairs) { let src = SRC; pairs.forEach(function (p) { if (src.split(p[0]).length !== 2) throw new Error("mutation not applied: the anchor is not in the app exactly once: " + p[0].slice(0, 60)); src = src.replace(p[0], function () { return p[1]; }); });
    let code; try { code = esbuild.transformSync(src + EPILOGUE, { loader: "jsx", jsx: "transform", format: "cjs", target: "node22" }).code; } catch (e) { throw new Error("mutation not applied: the mutated app did not transpile"); }
    const M = { exports: {} }; new Function("require", "module", "exports", code)(appRequire, M, M.exports); return M.exports.__FNS__; };
  const muBite = function (pairs, prop) { try { return prop(muMut(pairs)) === false ? "bites" : "the mutated page still passes"; } catch (e) { const m = String(e && e.message || e); return m.indexOf("mutation not applied") === 0 ? m : "bites"; } };
  const rdM = function (FN, name, view) { try { return RDS.renderToStaticMarkup(React.createElement(FN[name], { view: view, rev: allOpen(), onRev: noop })); } catch (e) { return "threw " + (e && e.message); } };

  // MU-C1
  const gotC = rowsOf(hPl, "plan-matches-win"), gotD = rowsOf(hDr, "df-matches-win"), wC = wantRows(MU_PLANTED, CERT_FIX, "classic"), wD = wantRows(MU_PLANTED, CERT_FIX, "draft");
  const sumP = function (xs) { return one(xs.reduce(function (s, x) { return s + CERT_FIX.entries[x.id].p; }, 0)); };
  const winsC = hPl.indexOf(escH("About " + sumP(MU_IDS.classic) + " wins expected from these " + MU_IDS.classic.length + " (a tie as half), after calibration.")) >= 0;
  const winsD = hDr.indexOf(escH("About " + sumP(MU_IDS.draft) + " wins expected from these " + MU_IDS.draft.length + " (a tie as half), after calibration.")) >= 0;
  const unch = [].concat.apply([], MU_PLANTED.classic.weeks.map(function (w) { return w.matches.filter(function (m) { return typeof m.entry !== "string"; }).map(function (m) { return { gw: w.gw, why: m.why }; }); }));
  const unchOk = unch.length === wantC.unchanced.length && unch.every(function (u) { return typeof u.why === "string" && u.why.length > 0 && hPl.indexOf(escH(u.why)) >= 0; });
  /* 19 Dec 2026's second read: the "moved p" here once only checked the check (an expectation built from a moved p differs from
     the page whatever the page does); a copy of the app that prints the drawn figure in place of the calibrated one is run instead. */
  const c1Rows = function (FN) { return same(rowsOf(rdM(FN, "MatchesPlan", FN.matchupsView(MCP_MU)), "plan-matches-win"), wC); };
  const bites1 = muBite([["cal: e ? pctOf(e.p) : null,", "cal: e ? pctOf(e.pRaw) : null,"]], c1Rows);
  assert("MU-C1-every-match-prints-its-own-entry's-chance-and-both-sides'-expected-points-and-the-wins-expected-is-the-sum-of-p",
    gotC.length === flatC(MU_PLANTED).length && same(gotC, wC) && gotD.length === MU_PLANTED.draft.weeks.length && same(gotD, wD) && winsC && winsD && unchOk && c1Rows(FNS) && bites1 === "bites",
    "Classic " + gotC.length + " rows " + (same(gotC, wC) ? "exact" : JSON.stringify(gotC.slice(0, 4)) + " against " + JSON.stringify(wC.slice(0, 4))) +
      "; Draft " + gotD.length + " rows " + (same(gotD, wD) ? "exact" : JSON.stringify(gotD) + " against " + JSON.stringify(wD)) +
      "; wins expected " + winsC + "/" + winsD + "; " + unch.length + " unchanced, each with its reason " + unchOk + "; the drawn figure printed in place of the calibrated one: " + bites1);

  // MU-C2 (restated 19 Dec 2026, the review's P1 and P2; seventh read: failed:/time): one entry missing and one failed with a plain why;
  // then one failed with a why that names a file, and entries whose why is "failed: <message>" or "time", none of which prints raw
  const cMiss = MU_IDS.classic[1].id, cFail = MU_IDS.classic[2].id;
  const mOf = function (id) { const x = MU_IDS.classic.filter(function (y) { return y.id === id; })[0], m = flatC(MU_PLANTED).filter(function (y) { return y.entry === id; })[0]; return { gw: x.gw, opp: m.opp.team }; };
  const whyLine = function (id, why) { const o = mOf(id); return "GW" + o.gw + " v " + o.opp + ": " + why + "."; };
  const miss1 = JSON.parse(JSON.stringify(CERT_FIX)); delete miss1.entries[cMiss];
  miss1.entries[cFail] = { ok: false, game: "classic", kind: "cup", why: "no legal eleven in the fifteen they are held on" };
  const mcMiss = withCert(muWith(MCP, MU_PLANTED), miss1, CALIB_FIX), vMiss = muV(mcMiss), hPm = rd("MatchesPlan", vMiss), hDm = rd("MatchesDraft", vMiss), hWm = rd("MatchesWeek", vMiss);
  const gotCm = rowsOf(hPm, "plan-matches-win"), wantCm = wantRows(MU_PLANTED, miss1, "classic");
  const rMiss = whyLine(cMiss, "its chance could not be drawn in this build"), rFail = whyLine(cFail, "its chance could not be drawn: no legal eleven in the fifteen they are held on");
  const restC = MU_IDS.classic.filter(function (x) { return x.id !== cMiss && x.id !== cFail; });
  const calNote = hPm.indexOf(escH("Win: your chance of coming out ahead after calibration on the record (a tie counts half), rounded down. About " + sumP(restC) + " wins expected from these " + restC.length + " (a tie as half), after calibration.")) >= 0 &&
    !/\bas drawn\b/.test(hPm);
  const nowLine = hWm.indexOf(escH("v " + mOf(cMiss).opp + " · its chance could not be drawn in this build")) >= 0;
  const draftStays = same(rowsOf(hDm, "df-matches-win"), wD) && hDm.indexOf("after calibration on the record") >= 0;
  const miss2 = JSON.parse(JSON.stringify(CERT_FIX)); miss2.entries[cFail] = { ok: false, game: "classic", kind: "cup", why: "no Draft roster in data/mc_data.json" };
  const hPf = rd("MatchesPlan", muV(withCert(muWith(MCP, MU_PLANTED), miss2, CALIB_FIX)));
  const plainOnly = hPf.indexOf(escH(whyLine(cFail, "its chance could not be drawn in this build"))) >= 0 && hPf.indexOf("mc_data") < 0;
  const miss3 = JSON.parse(JSON.stringify(CERT_FIX));
  miss3.entries[cFail] = { ok: false, game: "classic", kind: "cup", why: "failed: bad fixture shape" };
  miss3.entries[cMiss] = { ok: false, game: "classic", kind: "h2h", why: "time" };
  const mcRaw = withCert(muWith(MCP, MU_PLANTED), miss3, CALIB_FIX);
  const rawWhyHeld = function (FN) {
    const v = FN.matchupsView(mcRaw), hp = rdM(FN, "MatchesPlan", v), hw = rdM(FN, "MatchesWeek", v);
    return hp.indexOf(escH(whyLine(cFail, "its chance could not be drawn in this build"))) >= 0 &&
      hp.indexOf(escH(whyLine(cMiss, "its chance could not be drawn in this build"))) >= 0 &&
      hp.indexOf("failed:") < 0 && hp.indexOf(": time") < 0 &&
      hw.indexOf(escH("v " + mOf(cFail).opp + " · its chance could not be drawn in this build")) >= 0 &&
      hw.indexOf(escH("v " + mOf(cMiss).opp + " · its chance could not be drawn in this build")) >= 0 &&
      hw.indexOf("failed:") < 0 && hw.indexOf(": time") < 0;
  };
  const NOCH_ANCHOR = 'return w && !/\\.(json|cjs|js|jsx|py|md)\\b|\\/|:\\/\\/|^failed:|^time$/.test(w) ? "its chance could not be drawn: " + w : "its chance could not be drawn in this build";';
  const bites2rawFail = muBite([[NOCH_ANCHOR, NOCH_ANCHOR.replace("|^failed:", "")]], rawWhyHeld);
  const bites2rawTime = muBite([[NOCH_ANCHOR, NOCH_ANCHOR.replace("|^time$", "")]], rawWhyHeld);
  const c2Held = function (FN) { const h = rdM(FN, "MatchesPlan", FN.matchupsView(mcMiss)); return same(rowsOf(h, "plan-matches-win"), wantCm) && h.indexOf(escH(rMiss)) >= 0 && h.indexOf(escH(rFail)) >= 0; };
  const bites2 = muBite([["      v.cal = rows.some(function (m) { return m.cal !== null; });\n      rows.forEach(function (m) { m.pct = m.cal; if (m.cal === null && !m.why) m.why = noChance(m.want); });",
    "      v.cal = rows.length > 0 && rows.every(function (m) { return m.cal !== null; });\n      rows.forEach(function (m) { m.pct = v.cal ? m.cal : m.raw; });"]], c2Held);
  assert("MU-C2-a-match-whose-entry-is-missing-or-failed-prints-its-why-and-a-table-dash-the-others-stay-calibrated-and-no-drawn-figure-is-ever-printed",
    same(gotCm, wantCm) && gotCm.filter(function (r) { return r[1] === "—"; }).length === unch.length + 2 && hPm.indexOf(escH(rMiss)) >= 0 && hPm.indexOf(escH(rFail)) >= 0 &&
      calNote && nowLine && draftStays && plainOnly && rawWhyHeld(FNS) && bites2rawFail === "bites" && bites2rawTime === "bites" && c2Held(FNS) && bites2 === "bites",
    "Classic " + (same(gotCm, wantCm) ? "calibrated with two dashes" : JSON.stringify(gotCm.slice(0, 4)) + " against " + JSON.stringify(wantCm.slice(0, 4))) + "; reasons " + (hPm.indexOf(escH(rMiss)) >= 0) + "/" + (hPm.indexOf(escH(rFail)) >= 0) +
      "; the note calibrated over " + restC.length + " " + calNote + "; the Now line " + nowLine + "; Draft stays calibrated " + draftStays + "; a file named in a why is never printed " + plainOnly +
      "; failed:/time raw whys held " + rawWhyHeld(FNS) + " (failed: " + bites2rawFail + ", time: " + bites2rawTime + "); the old settle rule: " + bites2);

  // MU-C3
  /* The same managers play both games, so a team name can be in both halves (on the committed snapshot two Draft opponents
     are Classic opponents too): a game is told by its leagues' names, by the entry and limit marks, and by the team names
     that only its own half carries, anywhere in it (the weeks, the fixtures after and the record's results). */
  const namesIn = function (half, draft) {
    const out = [], add = function (n) { if (typeof n === "string" && n.trim() && out.indexOf(n) < 0) out.push(n); };
    if (draft) { half.weeks.concat(half.later).forEach(function (w) { add(w.opp); }); ((half.record && half.record.results) || []).forEach(function (r) { add(r.opp); }); }
    else { half.weeks.concat(half.later).forEach(function (w) { w.matches.forEach(function (m) { add(m.opp && m.opp.team); }); });
      (half.record || []).forEach(function (r) { (r.results || []).forEach(function (x) { add(x.opp && x.opp.team); }); }); }
    return out;
  };
  const cAll = namesIn(MU_PLANTED.classic, false), dAll = namesIn(MU_PLANTED.draft, true);
  const dOnly = dAll.filter(function (n) { return cAll.indexOf(n) < 0; }), cOnly = cAll.filter(function (n) { return dAll.indexOf(n) < 0; });
  const DLG = MCP_MU.MC.draft && MCP_MU.MC.draft.league && typeof MCP_MU.MC.draft.league.name === "string" ? MCP_MU.MC.draft.league.name : "";
  const CLG = ["FPL Cup"].concat(flatC(MU_PLANTED).map(function (m) { return m.kind === "h2h" && m.league ? m.league.name : null; }).filter(function (n, i, a) { return typeof n === "string" && n && a.indexOf(n) === i; }));
  const DM = new RegExp("A-D[HM]\\d|B-D[HM]\\d|Limit-D[HM]\\d|Limit-SH-draft|d-h2h-" + (DLG ? "|" + escH(DLG).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : ""));
  const CM = new RegExp("A-CM\\d|B-CM\\d|Limit-CM\\d|Limit-SH-classic|c-(h2h|cup)-|" + CLG.map(function (n) { return escH(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"));
  const hasAny = function (html, names) { return names.filter(function (n) { return html.indexOf(escH(n)) >= 0; }); };
  const cut = function (html, from, to) { const a = html.indexOf(T(from)); if (a < 0) return ""; const b = to ? html.indexOf(T(to), a + 1) : -1; return html.slice(a, b < 0 ? html.length : b); };
  const wkC = cut(hWk, "cmd-matches-classic", "cmd-matches-draft"), wkD = cut(hWk, "cmd-matches-draft", "cmd-matches-more");
  const ntC = cut(hWk, "cmd-matches-note-classic", "mu-note-head-draft"), ntD = cut(hWk, "cmd-matches-note-draft", null);
  const tP = tryRender("TabPlan", { ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: MCP_MU }), tD = tryRender("TabDraft", { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_MU });
  const tC = tryRender("TabCommand", { ctx: CTX, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: MCP_MU });
  const n3 = [];
  if (!DLG || CLG.length < 3) n3.push("the leagues' names are missing (Draft «" + DLG + "», Classic " + CLG.length + ")");
  if (hasAny(hPl, dOnly).length || DM.test(hPl) || !CM.test(hPl)) n3.push("the Plan panel: Draft-only names " + hasAny(hPl, dOnly).join("/") + ", Draft marks " + DM.test(hPl) + ", Classic marks " + CM.test(hPl));
  if (hasAny(hDr, cOnly).length || CM.test(hDr) || !DM.test(hDr)) n3.push("the Draft panel: Classic-only names " + hasAny(hDr, cOnly).join("/") + ", Classic marks " + CM.test(hDr) + ", Draft marks " + DM.test(hDr));
  if (!wkC || !wkD || hasAny(wkC, dOnly).length || DM.test(wkC) || hasAny(wkD, cOnly).length || CM.test(wkD) || !CM.test(wkC) || !DM.test(wkD)) n3.push("the Now tab's blocks mix the games");
  if (!ntC || !ntD || DM.test(ntC) || !CM.test(ntC) || CM.test(ntD) || !DM.test(ntD)) n3.push("the Now tab's notes mix the games");
  if (!tP.ok || !tD.ok || !tC.ok) n3.push("a tab threw");
  else if (tP.html.indexOf(T("plan-matches")) < 0 || tP.html.indexOf(T("df-matches")) >= 0 || tD.html.indexOf(T("df-matches")) < 0 || tD.html.indexOf(T("plan-matches")) >= 0 ||
    tC.html.indexOf(T("cmd-matches")) < 0 || tC.html.indexOf(T("plan-matches")) >= 0 || tC.html.indexOf(T("df-matches")) >= 0) n3.push("a panel on the wrong tab");
  const sw = Object.assign({}, MU_VIEW, { classic: MU_VIEW.draft, draft: MU_VIEW.classic }), hSw = rd("MatchesPlan", sw), hSwD = rd("MatchesDraft", sw);
  const bites3 = DM.test(hSw) && CM.test(hSwD);
  assert("MU-C3-each-game-on-its-own-the-Plan-panel-is-Classic-the-Draft-panel-Draft-and-the-Now-blocks-keep-apart-(N3)", n3.length === 0 && bites3,
    (n3.join("; ") || "Plan " + hasAny(hPl, cOnly).length + " Classic-only names and no Draft mark, Draft " + hasAny(hDr, dOnly).length + " Draft-only names and no Classic mark (" + (cAll.length - cOnly.length) + " team names are in both games), the Now tab's blocks and notes apart, each panel on its own tab") +
      "; the halves swapped is caught " + bites3);

  // MU-C4
  const noteOf = function (html, tid) { const a = html.indexOf(T(tid)); if (a < 0) return ""; const b = html.indexOf(T(tid + "-limits"), a); if (b < 0) return ""; const c = html.indexOf("</ul></div></div>", b); return html.slice(a, c < 0 ? html.length : c + 17); };
  const lisOf = function (h) { const out = []; let m; const RE = /<li>([^<]*)<\/li>/g; while ((m = RE.exec(h))) out.push(m[1]); return out; };
  const allIds = Object.keys(CERT_FIX.entries);
  const limBad = function (h, printed) {
    const lis = lisOf(h), want = [], out = [];
    printed.forEach(function (id) { CERT_FIX.entries[id].basis.limits.forEach(function (s) { if (want.indexOf(s) < 0) want.push(s); }); });
    want.forEach(function (s) { if (lis.indexOf(s) < 0) out.push("missing «" + s.slice(0, 24) + "»"); });
    allIds.filter(function (id) { return printed.indexOf(id) < 0; }).forEach(function (id) { CERT_FIX.entries[id].basis.limits.forEach(function (s) { if (want.indexOf(s) < 0 && lis.indexOf(s) >= 0) out.push("unprinted " + id); }); });
    lis.forEach(function (s, i) { if (lis.indexOf(s) !== i) out.push("twice «" + s.slice(0, 24) + "»"); });
    return out;
  };
  const gw0C = MU_IDS.classic.filter(function (x) { return x.gw === MU_VIEW.classic.gw; }).map(function (x) { return x.id; });
  const gw0D = MU_IDS.draft.filter(function (x) { return x.gw === MU_VIEW.draft.gw; }).map(function (x) { return x.id; });
  const placed = [["plan-matches-note-sure", hPl, MU_IDS.classic.map(function (x) { return x.id; })], ["df-matches-note-sure", hDr, MU_IDS.draft.map(function (x) { return x.id; })],
    ["cmd-matches-note-classic", hWk, gw0C], ["cmd-matches-note-draft", hWk, gw0D]];
  const nBad = [];
  placed.forEach(function (p) { const h = noteOf(p[1], p[0]); if (!h) { nBad.push(p[0] + " not drawn"); return; } const o = limBad(h, p[2]); if (o.length) nBad.push(p[0] + ": " + o.slice(0, 3).join(", ")); });
  // the grouping: three Classic matches of which two carry one more limit
  const groupsOf = function (html, tid) {
    const a = html.indexOf(T(tid + "-limits-shared")), shared = a < 0 ? [] : lisOf(html.slice(a, html.indexOf("</ul>", a)));
    const own = []; let m; const RE = new RegExp('data-testid="' + tid + '-limits-own" data-id="([^"]*)"><div class="dim">([^<]*)</div><ul>([\\s\\S]*?)</ul>', "g");
    while ((m = RE.exec(html))) own.push({ id: m[1], label: m[2], lims: lisOf(m[3]) });
    return { shared: shared, own: own };
  };
  const PAIR = "Limit-PAIR: a limit two of the three matches carry.";
  const C3 = JSON.parse(JSON.stringify(CERT_FIX)), XYZ = gw0C.slice(0, 3);
  C3.entries[XYZ[0]].basis.limits.push(PAIR); C3.entries[XYZ[1]].basis.limits.push(PAIR);
  const LAB = {}; LAB[XYZ[0]] = "Label X"; LAB[XYZ[1]] = "Label Y"; LAB[XYZ[2]] = "Label Z";
  const rPair = tryRender("CertaintyNote", { cert: C3, testid: "mu-pair", game: "classic", ids: XYZ, labels: LAB }), hPair = rPair.ok ? rPair.html : "";
  const pairCheck = function (g) {
    const pg = g.own.filter(function (x) { return x.label === "Label X and Label Y:"; })[0], all = [].concat.apply(g.shared.slice(), g.own.map(function (x) { return x.lims; }));
    return same(g.shared, certLims("classic", "CM0").filter(function (x) { return /^Limit-SH-/.test(x); })) && !!pg && same(pg.lims, [PAIR]) && all.filter(function (s) { return s === PAIR; }).length === 1 &&
      same(g.own.map(function (x) { return x.label; }), ["Label X:", "Label X and Label Y:", "Label Y:", "Label Z:"]) && g.own.every(function (x) { return x.lims.length > 0; });
  };
  const gPair = groupsOf(hPair, "mu-pair"), pairOk = XYZ.length === 3 && pairCheck(gPair);
  /* mutation: the grouping before E-259 printed a limit two entries carry under "Every call here". 19 Dec 2026's second read: it
     was once rebuilt here by editing the rendered string, which only checked the check; a copy of the app with the rule before
     E-259 (a limit any two printed entries share is every call's) is run instead. */
  const pairHeld = function (FN) { try { return pairCheck(groupsOf(RDS.renderToStaticMarkup(React.createElement(FN.CertaintyNote, { cert: C3, testid: "mu-pair", game: "classic", ids: XYZ, labels: LAB })), "mu-pair")); } catch (e) { return false; } };
  const bites4 = muBite([["return carriers[s].length === pick.length; }) : [];", "return carriers[s].length > 1; }) : [];"]], pairHeld);
  let hOld = "";
  { const k = hPair.indexOf(">Label X and Label Y:<"), a = k < 0 ? -1 : hPair.lastIndexOf("<div ", k - 1), b = k < 0 ? -1 : hPair.indexOf("</ul></div>", k);
    const sA = hPair.indexOf(T("mu-pair-limits-shared")), sB = sA < 0 ? -1 : hPair.indexOf("</ul>", sA);
    if (a >= 0 && b >= 0 && sB >= 0 && sB < a) hOld = hPair.slice(0, sB) + "<li>" + PAIR + "</li>" + hPair.slice(sB, a) + hPair.slice(b + 11); }
  const strCaught = hOld !== "" && !pairCheck(groupsOf(hOld, "mu-pair"));   // the check itself tells the old grouping apart
  assert("MU-C4-each-note-prints-the-limits-of-exactly-its-panel's-matches-and-a-shared-limit-sits-with-exactly-the-matches-that-carry-it",
    nBad.length === 0 && pairOk && pairHeld(FNS) && strCaught && bites4 === "bites",
    (nBad.join("; ") || placed.length + " notes, each with its own matches' limits and no other's") + "; grouping " + pairOk + " (" + JSON.stringify(gPair.own.map(function (x) { return x.label; })) + ")" +
      "; the grouping before E-259, as a copy of the app: " + bites4 + " (and as text, told apart: " + strCaught + ")");

  // MU-C5
  const wk0C = MU_VIEW.classic.weeks[0].matches, wk0D = MU_VIEW.draft.weeks[0].matches;
  const sureE = wk0C.filter(function (m) { return !!m.entry; }).map(function (m) { return m.entry; }).concat(wk0D.filter(function (m) { return !!m.entry; }).map(function (m) { return m.entry; }));
  const lineHtml = function (e) { return render("CertaintyLine", { entry: e, testid: "cmd-matches-sure-line", scale: CERT_FIX.scale }); };
  const inOrder = function (html, parts) { let at = 0; return parts.every(function (p) { const k = html.indexOf(p, at); if (k < 0) return false; at = k + p.length; return true; }); };
  const linesOk = sureE.length === gw0C.length + gw0D.length && inOrder(hWk, sureE.map(lineHtml)) && (hWk.match(/data-testid="cmd-matches-sure-line"/g) || []).length === sureE.length;
  // 19 Dec 2026's second read: the reversed order was once only searched for in the real page (a check of the check); a copy of
  // the app that lists this week's Classic lines in reverse is run instead
  const ordHeld = function (FN) { return inOrder(rdM(FN, "MatchesWeek", FN.matchupsView(MCP_MU)), sureE.map(lineHtml)); };
  const bitesOrd = sureE.length >= 2 ? muBite([["const sureC = wkC ? wkC.matches.filter(function (m) { return !!m.entry; }) : [],", "const sureC = wkC ? wkC.matches.filter(function (m) { return !!m.entry; }).reverse() : [],"]], ordHeld) : "fewer than two lines to order";
  const P = MCP_MU.E.P, CHIP = { wildcard: "a wildcard", freehit: "a free hit", bboost: "a bench boost", "3xc": "a triple captain" };
  const listOf = function (a) { return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; };
  // what the page must print for each swing player: the fixture's own labels, in order (MU_SWING_LABELS), never the page's rule
  const swingText = function (sw0, draft) { const L = draft ? MU_SWING_LABELS.draft : MU_SWING_LABELS.classic;
    return sw0.filter(function (x) { return P[x.id] && P[x.id].n && x.w !== 0; }).slice(0, 5).map(function (x, k) { return P[x.id].n + " (" + L[k] + ")"; }).join(", "); };
  const wk0P = MU_PLANTED.classic.weeks[0].matches;
  const wantLine = function (m, sw0) {
    const bits = [];
    if (sw0.length) bits.push("turns on " + swingText(sw0, false));
    if (m.held) bits.push(m.held.reverted ? "held on the fifteen they go back to after their free hit (GW" + m.held.event + ")" : "held on their GW" + m.held.event + " fifteen");
    if (Array.isArray(m.chipsLeft)) { const ch = m.chipsLeft.filter(function (c) { return !!CHIP[c]; }).map(function (c) { return CHIP[c]; }); bits.push(ch.length ? "they still hold " + listOf(ch) : "they hold no chip in this set"); }
    return "v " + m.opp.team + ": " + bits.join("; ") + ".";
  };
  const swC = wk0P.filter(function (m) { return typeof m.entry === "string"; }).map(function (m) { return wantLine(m, CERT_FIX.entries[m.entry].basis.swing); });
  const swD = MU_PLANTED.draft.weeks.slice(0, 1).map(function (w) { return "v " + w.opp + ": turns on " + swingText(CERT_FIX.entries[w.entry].basis.swing, true) + "."; });
  const swIn = cut(hWk, "cmd-matches-swing", "rev-cmd-matches-sure");
  const swOk = swC.length === gw0C.length && swC.concat(swD).every(function (t) { return swIn.indexOf(escH(t)) >= 0; }) && /\(yours, captain\)/.test(swIn) && /\(theirs, triple captain\)/.test(swIn) &&
    /\(your captain, in their eleven too\)/.test(swIn) && /\(their captain, in your eleven too\)/.test(swIn);
  // the labelling before the review (one side's, off the net weight alone), put back in a copy of the app, is caught
  const swHeld = function (FN) { const s = cut(rdM(FN, "MatchesWeek", FN.matchupsView(MCP_MU)), "cmd-matches-swing", "rev-cmd-matches-sure"); return swC.length > 0 && swC.every(function (t) { return s.indexOf(escH(t)) >= 0; }); };
  const bitesSw = muBite([['" (" + whose(x) + ")"', '" (" + (x.w > 0 ? "yours" : "theirs") + (!draft && Math.abs(x.w) >= 3 ? ", triple captain" : !draft && Math.abs(x.w) >= 2 ? ", captain" : "") + ")"']], swHeld);
  // a block whose swing carries no side weights says only which side each player's net weight counts for
  const noAB = JSON.parse(JSON.stringify(CERT_FIX)); noAB.entries[gw0C[0]].basis.swing.forEach(function (x) { delete x.a; delete x.b; });
  const mAB = muV(withCert(muWith(MCP, MU_PLANTED), noAB, CALIB_FIX)).classic.weeks[0].matches.filter(function (m) { return m.id === gw0C[0]; })[0];
  const abOk = !!mAB && mAB.swing.length === 5 && mAB.swing.every(function (t, k) { const x = noAB.entries[gw0C[0]].basis.swing[k]; return t === P[x.id].n + " (" + (x.w > 0 ? "counts for you" : "counts for them") + ")"; });
  const hNot = rd("MatchesWeek", MU_VIEW_NOT), shipV = muV(MCP_CERT_LAND);
  const whyOk = hNot.indexOf(escH("Not drawn in this build: the planted reason, Classic.")) >= 0 && hNot.indexOf(escH("Not drawn in this build: the planted reason, Draft.")) >= 0 &&
    [shipV.classic, shipV.draft].filter(function (g) { return !g.ok; }).every(function (g) { return typeof g.why === "string" && g.why.length > 0 && !/data\/|\.json|\.cjs|\.js\b|undefined|NaN/.test(g.why); });
  assert("MU-C5-the-Now-tab-prints-each-match's-own-line-in-order-what-it-turns-on-with-each-side's-armband-the-fifteen-held-and-the-chips-and-why-a-game-is-not-drawn",
    linesOk && ordHeld(FNS) && bitesOrd === "bites" && swOk && swHeld(FNS) && bitesSw === "bites" && abOk && whyOk,
    sureE.length + " lines in order " + linesOk + " (the Classic lines reversed in a copy of the app: " + bitesOrd + "); " + (swC.length + swD.length) + " swing lines " + swOk + " (the labels before the review: " + bitesSw + "); without side weights " + abOk + "; plain reasons " + whyOk);

  // MU-C6
  const panelOf = function (html, tid) { const a = html.indexOf(T(tid)); if (a < 0) return ""; const b = html.indexOf('data-testid="sec-', a); return html.slice(a, b < 0 ? html.length : b); };
  const STALE = Object.assign({}, MCP_MU, { PRE: Object.assign({}, MCP_MU.PRE, { hash: "another-plan" }) });
  const WHY_NONE = ["no cup or head-to-head matches were worked out for it", "no head-to-head matches were worked out for it"], WHY_STALE = ["the matches were worked out for another plan", "the matches were worked out for another plan"];
  const cases = [["absent", muWith(MCP_CERT_LAND, undefined), WHY_NONE], ["a string", muWith(MCP_CERT_LAND, "matchups"), WHY_NONE], ["another plan's", STALE, WHY_STALE],
    ["junk halves", muWith(MCP_CERT_LAND, { classic: { game: "classic", ok: true, weeks: "x", later: 3, record: null }, draft: { game: "draft", ok: true, weeks: [null, 4, { gw: "x" }], later: {}, record: 7 } }), null],
    ["junk flags", muWith(MCP_CERT_LAND, { classic: { game: "classic", ok: "yes", why: 5 }, draft: { game: "draft", ok: 1, why: ["x"] } }), ["no Classic matches were worked out for it", "no Draft matches were worked out for it"]]];
  const leak = [];
  cases.forEach(function (cs) {
    const rs = [["plan-matches", tryRender("TabPlan", { ctx: CTX, ui: UI_PLAN_SOLVED, on: ON, plan: PLAN, onConfirm: noop, mc: cs[1] }), 0],
      ["df-matches", tryRender("TabDraft", { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: cs[1] }), 1],
      ["cmd-matches", tryRender("TabCommand", { ctx: CTX, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: cs[1] }), 2]];
    rs.forEach(function (x) {
      if (!x[1].ok) { leak.push(cs[0] + " " + x[0] + " threw " + (x[1].err && x[1].err.message)); return; }
      const h = panelOf(x[1].html, x[0]), clean = stripStyle(h);
      if (!h) leak.push(cs[0] + " " + x[0] + " not drawn");
      if (/-matches-win">\d/.test(h) || h.indexOf('class="cert"') >= 0 || /matches-sure/.test(h) || /\bundefined\b|\bNaN\b|\[object Object\]/.test(clean)) leak.push(cs[0] + " " + x[0] + " drew a chance or junk");
      if (cs[2]) { const want = x[2] === 2 ? [cs[2][0], cs[2][1]] : [cs[2][x[2]]];
        want.forEach(function (w) { if (h.indexOf(escH("Not drawn in this build: " + w + ".")) < 0) leak.push(cs[0] + " " + x[0] + " does not say «" + w + "»"); }); }
    });
  });
  const staleCert = withCert(muWith(MCP, MU_PLANTED), Object.assign({}, CERT_FIX, { hash: "another-plan" }), CALIB_FIX), vSC = muV(staleCert), hSC = rd("MatchesPlan", vSC);
  // each part said apart in the detail, so a red names the part that went
  const scN = (hSC.match(/: no chance was drawn for this plan in this build\./g) || []).length;
  const scParts = { table: hSC.indexOf(T("plan-matches-table")) >= 0, rows: rowsOf(hSC, "plan-matches-win").length === flatC(MU_PLANTED).length,
    dashes: rowsOf(hSC, "plan-matches-win").every(function (r) { return r[0] === "—" && r[1] === "—"; }), noSure: hSC.indexOf("matches-sure") < 0 && hSC.indexOf('class="cert"') < 0,
    note: hSC.indexOf(escH("No chance was drawn for these matches in this build; each says why.")) >= 0, reasons: scN === MU_IDS.classic.length, notDrawn: !/\bas drawn\b/.test(hSC) };
  const scOk = Object.keys(scParts).every(function (k) { return scParts[k]; });
  const scBad = Object.keys(scParts).filter(function (k) { return !scParts[k]; }).join(",") + (scParts.reasons ? "" : " (" + scN + " reasons for " + MU_IDS.classic.length + " chanced)");
  const gate = muV(STALE).classic.ok === false && muV(MCP_MU).classic.ok === true && STALE.PRE.matchups === MCP_MU.PRE.matchups;
  let threw = 0; [null, undefined, 0, "x", [], {}, { PRE: 3, PLAN: {} }, { PRE: { matchups: { classic: [], draft: null } }, PLAN: {} }].forEach(function (j) { try { const v = muV(j); if (v.ok || v.classic.ok || v.draft.ok) threw++; } catch (e) { threw++; } });
  assert("MU-C6-absent-stale-or-junk-matches-draw-no-chance-and-say-why-a-stale-certainty-block-draws-them-without-one-and-nothing-throws",
    leak.length === 0 && scOk && gate && threw === 0,
    (leak.slice(0, 4).join("; ") || cases.length + " blocks x 3 tabs draw no chance and say why") + "; a certainty block for another plan draws the matches without a chance " + (scOk ? "true" : "false: " + scBad) +
      "; the hash gate decides " + gate + "; junk views refused " + (threw === 0));

  // MU-C7
  const fp = function (mc, open) { return [tryRender("TabCommand", { ctx: CTX, ui: open ? { mode: "full", tab: "command", open: { "cmd-matches": true }, reveals: {} } : uiFor("command", false), on: { sec: noop, rev: noop, done: noop }, mc: mc }),
    tryRender("TabPlan", { ctx: CTX, ui: open ? { mode: "full", tab: "plan", open: { "plan-matches": true }, reveals: {} } : uiFor("plan", false), on: ON, plan: PLAN, onConfirm: noop, mc: mc }),
    tryRender("TabDraft", { ctx: CTX, ui: open ? { mode: "full", tab: "draft", open: { "df-matches": true }, reveals: {} } : uiFor("draft", false), on: ON, state: baseState, onLeague: noop, mc: mc })]; };
  const fa = fp(MCP_CERT_LAND, false), fb = fp(MCP_MU, false), fo = fp(MCP_MU, true);
  const SEC = ["cmd-matches", "plan-matches", "df-matches"], fpBad = [];
  fb.forEach(function (r, i) {
    if (!r.ok || !fa[i].ok) { fpBad.push(SEC[i] + " threw"); return; }
    if (r.html.indexOf('data-testid="sec-' + SEC[i] + '" aria-expanded="false"') < 0) fpBad.push(SEC[i] + " is not closed");
    if (visibleText(r.html) !== visibleText(fa[i].html)) fpBad.push(SEC[i] + "'s tab reads differently with the planted matches");
  });
  const bites7 = fo.every(function (r, i) { return r.ok && fb[i].ok && wordsOf(r.html) > wordsOf(fb[i].html); });
  assert("MU-C7-first-paint-the-three-sections-are-closed-and-read-the-same-whatever-the-matches-hold", fpBad.length === 0 && bites7,
    (fpBad.join("; ") || fb.map(function (r, i) { return SEC[i] + " " + wordsOf(r.html) + " words"; }).join(", ")) + "; opened, each tab gains words " + bites7);

  // MU-C8: a league whose fixtures were not read is named where its matches would be, with its why (the review's D1, on the page)
  const UNREAD_LINE = "Not read in this build: Planted H2H Not Read: " + MU_LIB.PLANT.NOREAD_WHY + ".";
  const unreadIn = function (FN) { const v = FN.matchupsView(MCP_MU), hp = rdM(FN, "MatchesPlan", v), hw = rdM(FN, "MatchesWeek", v);
    return cut(hp, "plan-matches-unread", null).indexOf(escH(UNREAD_LINE)) >= 0 && cut(hw, "cmd-matches-classic-unread", null).indexOf(escH(UNREAD_LINE)) >= 0 && hp.split(escH(UNREAD_LINE)).length === 2; };
  const bites8 = muBite([['{C.ok && C.unread.length ? <div className="note" data-testid="plan-matches-unread">', '{false ? <div className="note" data-testid="plan-matches-unread">']], unreadIn);
  assert("MU-C8-a-league-whose-fixtures-were-not-read-is-named-with-its-why-in-the-Plan-and-Now-panels-and-nowhere-in-Draft's",
    unreadIn(FNS) && hDr.indexOf("Planted H2H Not Read") < 0 && bites8 === "bites", "in both " + unreadIn(FNS) + "; not in Draft's " + (hDr.indexOf("Planted H2H Not Read") < 0) + "; the Plan panel without it: " + bites8);

  // MU-C9: a cup won says so (the review's D5): after a won final "won the cup", never a next round to come; through, out and in
  const gPrev = MCP.MC.gw.next - 1;
  const CUPW = { won: "FPL Cup: won the cup, GW" + gPrev + " won 61–54 v Planted Cup Opponent.", through: "FPL Cup: through, GW" + gPrev + " won 61–54 v Planted Cup Opponent; the next round is not drawn yet.",
    out: "FPL Cup: out, GW" + gPrev + " lost 48–59 v Planted Cup Opponent.", in: "FPL Cup: in, with a tie to play." };
  const cupLines = function (FN) { const out = {}; Object.keys(CUPW).forEach(function (st) {
      const M = JSON.parse(JSON.stringify(MU_PLANTED)), r = M.classic.record.filter(function (x) { return x.kind === "cup"; })[0];
      r.status = st; r.results = st === "in" ? [] : [{ gw: gPrev, opp: { entry: 990000777, team: "Planted Cup Opponent" }, mine: st === "out" ? 48 : 61, theirs: st === "out" ? 59 : 54, result: st === "out" ? "L" : "W" }];
      out[st] = cut(rdM(FN, "MatchesPlan", FN.matchupsView(withCert(muWith(MCP, M), CERT_FIX, CALIB_FIX))), "plan-matches-record", null); });
    return out; };
  const cupHeld = function (FN) { const L = cupLines(FN); return Object.keys(CUPW).every(function (k) { return L[k].indexOf(escH(CUPW[k])) >= 0; }) && L.won.indexOf("not drawn yet") < 0; };
  const bites9 = muBite([['const st = r.status === "won" ? "won the cup" + (last ? ", " + last : "") + "." : ', "const st = "]], cupHeld);
  assert("MU-C9-a-cup-won-reads-won-the-cup-and-through-out-and-in-each-read-as-theirs", cupHeld(FNS) && bites9 === "bites",
    (cupHeld(FNS) ? "four statuses, each its own line" : JSON.stringify(cupLines(FNS)).slice(0, 300)) + "; the won line taken out: " + bites9);

  // MU-C10: the swing reveal names players only where a line does (the review's P2): drawn with no entry (another plan's certainty
  // block) its label and header say how each opponent is held; with entries, what each match turns on
  const swHead = function (FN) { const a = rdM(FN, "MatchesWeek", FN.matchupsView(staleCert)), b = rdM(FN, "MatchesWeek", FN.matchupsView(MCP_MU));
    return a.split("How each opponent is held").length === 3 && a.indexOf("What each match turns on") < 0 && a.indexOf("The players whose points move the margin most") < 0 &&
      b.indexOf("What each match turns on") >= 0 && b.indexOf(escH("The players whose points move the margin most (a player both sides field with the same armband cancels out):")) >= 0; };
  const bites10 = muBite([['label={anyC || anyD ? "What each match turns on" : "How each opponent is held"}', 'label="What each match turns on"']], swHead);
  assert("MU-C10-the-swing-reveal-names-players-only-where-a-line-does", swHead(FNS) && bites10 === "bites", "label and header " + swHead(FNS) + "; the label fixed to the players' wording: " + bites10);

  /* MU-C11 (19 Dec 2026's second read): a chance on the edge prints 1% or 99%, never 0% or 100% (N5, N7), on a copy of the fixture's
     block with one Classic match at 0.004 and one at 0.996 (no fixture reached the hold before); and each league's place says how
     its table was read: of its size only when read whole, the place alone when his row was read in a table read in part, and
     otherwise which of the two happened. Each part bites on a copy of the app. */
  const edgeCert = JSON.parse(JSON.stringify(CERT_FIX)), eLo = edgeCert.entries[MU_IDS.classic[0].id], eHi = edgeCert.entries[MU_IDS.classic[1].id];
  Object.assign(eLo, { p: 0.004, favours: "b", word: CERT_VERBAL(0.004) }); Object.assign(eHi, { p: 0.996, favours: "a", word: CERT_VERBAL(0.996) });
  const MCP_EDGE = withCert(muWith(MCP, MU_PLANTED), edgeCert, CALIB_FIX), allC = flatC(MU_PLANTED).map(function (m) { return m.entry; });
  const edgeWins = function (FN) { return rowsOf(rdM(FN, "MatchesPlan", FN.matchupsView(MCP_EDGE)), "plan-matches-win").map(function (r) { return r[1]; }); };
  const edgeHeld = function (FN) { const w = edgeWins(FN);
    return w.length === allC.length && w[allC.indexOf(MU_IDS.classic[0].id)] === "1%" && w[allC.indexOf(MU_IDS.classic[1].id)] === "99%" && w.every(function (x) { return x === "—" || /^[1-9][0-9]?%$/.test(x); }); };
  const bitesEdge = muBite([["const pctOf = function (p) { return Math.min(99, Math.max(1, Math.floor(p * 100 + 1e-9))); };", "const pctOf = function (p) { return Math.floor(p * 100 + 1e-9); };"]], edgeHeld);
  const H2 = MU_PLANTED.classic.record.filter(function (r) { return r.kind === "h2h"; });
  const recWant = H2.length >= 3 ? [H2[0], H2[1], H2[2]].map(function (r, k) { const nm = r.league && r.league.name ? r.league.name : "Head-to-head league";
    return escH(nm + ": " + ["12th on 30 points", "not in the part of its table read", "its table was not read"][k]); }) : null;
  const recHeld = function (FN) { if (!recWant) return false;
    const M = JSON.parse(JSON.stringify(MU_PLANTED)), H = M.classic.record.filter(function (r) { return r.kind === "h2h"; });
    Object.assign(H[0], { rank: 12, of: null, table: "part", pts: 30 }); Object.assign(H[1], { rank: null, of: null, table: "part", pts: null }); Object.assign(H[2], { rank: null, of: null, table: "none", pts: null });
    const L = cut(rdM(FN, "MatchesPlan", FN.matchupsView(withCert(muWith(MCP, M), CERT_FIX, CALIB_FIX))), "plan-matches-record", null);
    return recWant.every(function (t) { return L.indexOf(t) >= 0; }) && L.indexOf(" of null") < 0; };
  const bitesRec = muBite([['const at = int(r.rank) ? ordinalOf(r.rank) + (int(r.of) ? " of " + r.of : "") : r.table === "part" ? "not in the part of its table read" : r.table === "none" ? "its table was not read" : "not in the table read";',
    'const at = int(r.rank) && int(r.of) ? ordinalOf(r.rank) + " of " + r.of : "not in the table read";']], recHeld);
  assert("MU-C11-a-chance-on-the-edge-prints-1-or-99-percent-and-each-place-says-how-its-table-was-read", edgeHeld(FNS) && bitesEdge === "bites" && recHeld(FNS) && bitesRec === "bites",
    "edge cells " + JSON.stringify(edgeWins(FNS).slice(0, 4)) + "; the hold taken out: " + bitesEdge + "; the place lines " + recHeld(FNS) + " (the line before: " + bitesRec + ")");

  /* MU-C12 (19 Dec 2026's second read): the Now tab shows this gameweek (the half's next) and no other: with the next gameweek's
     matches taken out it says there is none, never a later week under this week's heading; and past the chip stop (the engine view's
     stop set to the week before the next) this gameweek's Classic matches are named with the reason no chance is drawn, which the
     Plan tab gives too (N7). Each part bites on a copy of the app. */
  const nx = MCP.MC.gw.next;
  const NOW_GONE = JSON.parse(JSON.stringify(MU_PLANTED)); NOW_GONE.classic.weeks = NOW_GONE.classic.weeks.filter(function (w) { return w.gw !== nx; });
  const PAST = (function () { try { const live = MU_LIB.plantLive(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8")));
    return MU_PIPE.matchups({ CFG: Object.assign({}, MCP.E.CFG, { classicEnd: nx - 1, draftEnd: MU_HZ.draft }), P: MCP.E.P }, MCP.MC, live); } catch (e) { return null; } })();
  const lateAt = PAST && PAST.classic && PAST.classic.ok === true && PAST.classic.weeks.length === 0 ? PAST.classic.later.filter(function (w) { return w.gw === nx; })[0] || null : null;
  // with the next gameweek's week taken out, no later week stands in for it; on the last deadline (GW38) no chanced week follows the
  // next one, so that part stands aside, named (19 Dec 2026's third read: it went red there on the calendar alone)
  const goneRuns = NOW_GONE.classic.weeks.length > 0;
  const goneHeld = function (FN) {
    const hG = cut(rdM(FN, "MatchesWeek", FN.matchupsView(withCert(muWith(MCP, NOW_GONE), CERT_FIX, CALIB_FIX))), "cmd-matches-classic", "cmd-matches-draft");
    return hG.indexOf("No cup or head-to-head match in the next gameweek.") >= 0 && hG.indexOf('class="kv"') < 0;
  };
  const pastHeld = function (FN) {
    if (!lateAt) return false;
    const vP = FN.matchupsView(withCert(muWith(MCP, PAST), CERT_FIX, CALIB_FIX)), lt = vP.classic.later.filter(function (w) { return w.gw === nx; })[0];
    const hPW = cut(rdM(FN, "MatchesWeek", vP), "cmd-matches-classic", "cmd-matches-draft"), hPP = rdM(FN, "MatchesPlan", vP);
    const headWant = lt ? "GW" + nx + ", " + lt.n + (lt.n === 1 ? " match" : " matches") + ". Objective: win every one. No chance is drawn after the chip stop (GW" + (nx - 1) + "), where the plan stops: " + lt.text + "." : null;
    return !!lt && lt.n === lateAt.matches.length && hPW.indexOf(escH(headWant)) >= 0 && hPW.indexOf('class="kv"') < 0 && hPP.indexOf(T("plan-matches-table")) < 0 &&
      hPP.indexOf(escH("No chance is drawn after the chip stop (GW" + (nx - 1) + "), where the plan stops: the fixtures after list each opponent.")) >= 0;
  };
  const bites12a = goneRuns ? muBite([["const wkC = atNext(C), wkD = atNext(D);", "const wkC = C.ok && C.weeks.length ? C.weeks[0] : null, wkD = D.ok && D.weeks.length ? D.weeks[0] : null;"]], goneHeld) : "stands aside: no chanced week follows GW" + nx;
  const bites12b = muBite([['const lateC = !wkC && C.ok && typeof C.next === "number" && Array.isArray(C.later) ? C.later.filter(function (w) { return w.gw === C.next; })[0] || null : null;', "const lateC = null;"]], pastHeld);
  const bites12c = muBite([['C.later.length && typeof C.next === "number" && typeof C.horizon === "number" && C.next > C.horizon ?', "false ?"]], pastHeld);
  assert("MU-C12-the-Now-tab-shows-this-gameweek-only-and-past-the-chip-stop-each-tab-says-why-no-chance-is-drawn",
    (goneRuns ? goneHeld(FNS) && bites12a === "bites" : true) && pastHeld(FNS) && bites12b === "bites" && bites12c === "bites",
    (lateAt ? "GW" + nx + " past a stop at GW" + (nx - 1) + ": " + lateAt.matches.length + " matches in the fixtures after" : "no past-the-stop block built") + "; the first listed week as this week: " + bites12a +
      "; the past-the-stop line taken out: " + bites12b + "; the Plan tab's line taken out: " + bites12c);

  /* MU-C13 (19 Dec 2026's second read): a half's why is printed in plain words on every tab (N7). A bracketed part that names a file,
     a path or an address (a raw error the feed carried) is left out; a why that still names one gives way to the plain default; a
     plain why prints as it is. Bites on a copy of the app that prints the why as given. */
  const RAW13 = JSON.parse(JSON.stringify(MU_PLANTED));
  RAW13.classic = { game: "classic", ok: false, why: "the cup and head-to-head feed could not be read (HTTP 503 for https://fantasy.premierleague.com/api/leagues-h2h-matches/league/1/)", record: [], weeks: [], later: [] };
  RAW13.draft = { game: "draft", ok: false, why: "ENOENT: no such file or directory, open '/srv/fpl/data/live.json'", record: null, weeks: [], later: [] };
  const PLAIN13 = JSON.parse(JSON.stringify(RAW13)); PLAIN13.classic.why = "this build's live data has no cup or head-to-head feed; the next refresh reads one";
  const plainHeld = function (FN) {
    const v = FN.matchupsView(withCert(muWith(MCP, RAW13), CERT_FIX, CALIB_FIX)), p = FN.matchupsView(withCert(muWith(MCP, PLAIN13), CERT_FIX, CALIB_FIX));
    const hW = rdM(FN, "MatchesWeek", v), hP = rdM(FN, "MatchesPlan", v), hD = rdM(FN, "MatchesDraft", v), hWp = rdM(FN, "MatchesWeek", p);
    return [hW, hP].every(function (h) { return h.indexOf(escH("Not drawn in this build: the cup and head-to-head feed could not be read.")) >= 0; }) &&
      [hW, hD].every(function (h) { return h.indexOf(escH("Not drawn in this build: no Draft matches were worked out for it.")) >= 0; }) &&
      [hW, hP, hD].every(function (h) { return !/HTTP 503|https?:|live\.json|\/srv\//.test(h); }) && hWp.indexOf(escH("Not drawn in this build: " + PLAIN13.classic.why + ".")) >= 0;
  };
  const bites13 = muBite([['    const plainWhy = function (v, max) { const w = str(v, max).replace(/\\s*\\([^()]*\\)/g, function (b) { return RAW_WHY.test(b) ? "" : b; }).trim(); return w && !RAW_WHY.test(w) ? w : ""; };',
    "    const plainWhy = function (v, max) { return str(v, max); };"]], plainHeld);
  assert("MU-C13-a-half's-why-is-printed-in-plain-words-on-every-tab-and-a-raw-error-never", plainHeld(FNS) && bites13 === "bites",
    "the raw whys printed as given: " + bites13);

  /* MU-C14 (19 Dec 2026's second read): the Plan tab's How-sure reveal prints one certainty line per Classic match printed with a chance, the
     match's own entry, in the table's order, each under its label (GW, league, opponent), as the Now tab does for its week (N5:
     every printed chance has its line; GW17 to the chip stop had a note and no line). Bites on a copy of the app that prints the
     note alone. */
  const planE = [].concat.apply([], MU_VIEW.classic.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); }));
  const planLine = function (e) { return render("CertaintyLine", { entry: e, testid: "plan-matches-sure-line", scale: CERT_FIX.scale }); };
  const planHeld = function (FN) { const h = rdM(FN, "MatchesPlan", FN.matchupsView(MCP_MU));
    return planE.length > 1 && (h.match(/data-testid="plan-matches-sure-line"/g) || []).length === planE.length &&
      inOrder(h, [].concat.apply([], planE.map(function (m) { return [escH("GW" + m.gw + " · " + m.league + " · v " + m.opp), planLine(m.entry)]; }))); };
  const bites14 = muBite([["  const sureP = has ? [].concat.apply([], C.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); })) : [], scaleP = v.cert ? v.cert.scale : undefined;",
    "  const sureP = [], scaleP = v.cert ? v.cert.scale : undefined;"]], planHeld);
  assert("MU-C14-the-Plan-tab's-How-sure-reveal-prints-each-chanced-match's-own-line-in-table-order", planHeld(FNS) && bites14 === "bites",
    planE.length + " lines" + (planE.length ? ", GW" + planE[0].gw + " to GW" + planE[planE.length - 1].gw : "") + "; the note alone, as a copy of the app: " + bites14);

  /* MU-C15 (19 Dec 2026, the third round): the Draft half past its horizon and after the re-draft, each laid out (N7: the page in each
     state the calendar reaches). With no head-to-head left and a re-draft to come, the Now tab says there is no Draft match in the next
     gameweek before the re-draft and the Draft tab that none is left before it; with none to come, neither speaks of a re-draft and
     the lede never calls a week the last before one (19 Dec 2026's third read: after the re-draft it read "GW21 to GW38, the last
     before the re-draft"); from the last deadline before the re-draft until a refresh after it, the Now tab names the next gameweek's
     match and why no chance is drawn, and with no re-draft to come (a state the engine does not write today) it names the horizon,
     never a re-draft (the fourth read). Planted on copies of the planted block's Draft half; each part bites on a copy of the app. */
  const dCopy = function (fn) { const M = JSON.parse(JSON.stringify(MU_PLANTED)); fn(M.draft); return M; };
  const D_SOON = dCopy(function (d) { d.weeks = []; d.redraft = nx + 1; });
  const D_DONE = dCopy(function (d) { d.weeks = []; d.redraft = null; d.later = []; });
  const D_KEEP = dCopy(function (d) { d.redraft = null; d.later = []; });
  const D_LAST = dCopy(function (d) { if (d.weeks.length) d.redraft = d.weeks[d.weeks.length - 1].gw + 1; });
  const D_LATE = dCopy(function (d) { d.weeks = []; d.redraft = nx; d.later = [{ gw: nx, opp: "Planted Draft XI" }].concat((d.later || []).filter(function (w) { return w.gw !== nx; })); });
  // past the horizon with no re-draft to come: a state the engine does not write today (with no re-draft the horizon is GW38, so no
  // match lies past it), held all the same so the branch says what is true if it is ever reached (19 Dec 2026's fourth read)
  const PAST_H = Math.max(1, nx - 1);
  const D_PAST = dCopy(function (d) { d.weeks = []; d.redraft = null; d.horizon = PAST_H; d.later = [{ gw: nx, opp: "Planted Draft XI" }].concat((d.later || []).filter(function (w) { return w.gw !== nx; })); });
  const vOf = function (FN, M) { return FN.matchupsView(withCert(muWith(MCP, M), CERT_FIX, CALIB_FIX)); };
  const nowD = function (FN, M) { return cut(rdM(FN, "MatchesWeek", vOf(FN, M)), "cmd-matches-draft", "cmd-matches-more"); };
  const tabD = function (FN, M) { return rdM(FN, "MatchesDraft", vOf(FN, M)); };
  const ledeOf = function (h) { const k = h.indexOf(T("df-matches-lede")); return k < 0 ? "" : h.slice(k, h.indexOf("</div>", k)); };
  const ledeRuns = !!(MU_PLANTED.draft && MU_PLANTED.draft.weeks && MU_PLANTED.draft.weeks.length);
  const redraftHeld = function (FN) {
    if (!MU_PLANTED.draft || MU_PLANTED.draft.ok !== true) return false;
    const s1 = nowD(FN, D_SOON), t1 = tabD(FN, D_SOON), s2 = nowD(FN, D_DONE), t2 = tabD(FN, D_DONE), s4 = nowD(FN, D_LATE), s5 = nowD(FN, D_PAST);
    const okSoon = s1.indexOf("No Draft match in the next gameweek before the re-draft.") >= 0 && s1.indexOf('class="kv"') < 0 &&
      t1.indexOf("No head-to-head left before the re-draft.") >= 0 && t1.indexOf(T("df-matches-table")) < 0;
    const okDone = s2.indexOf("No Draft match in the next gameweek.") >= 0 && s2.indexOf("re-draft") < 0 && s2.indexOf('class="kv"') < 0 &&
      t2.indexOf("No head-to-head left this season.") >= 0 && t2.indexOf("re-draft") < 0 && t2.indexOf(T("df-matches-table")) < 0;
    const okLate = s4.indexOf(escH("GW" + nx + ", 1 match. Objective: win it. No chance is drawn until the re-draft sets the new rosters: v Planted Draft XI.")) >= 0 && s4.indexOf('class="kv"') < 0;
    const okPast = s5.indexOf(escH("GW" + nx + ", 1 match. Objective: win it. No chance is drawn past the Draft horizon (GW" + PAST_H + "): v Planted Draft XI.")) >= 0 &&
      s5.indexOf("re-draft") < 0 && s5.indexOf('class="kv"') < 0;
    const okLede = !ledeRuns || (ledeOf(tabD(FN, D_KEEP)).indexOf("the last before the re-draft") < 0 && ledeOf(tabD(FN, D_LAST)).indexOf("the last before the re-draft") >= 0);
    return okSoon && okDone && okLate && okPast && okLede;
  };
  const bites15a = ledeRuns ? muBite([['(D.redraft && D.weeks[D.weeks.length - 1].gw === D.redraft - 1 ? ", the last before the re-draft" : "")', '(D.horizon && D.weeks[D.weeks.length - 1].gw === D.horizon ? ", the last before the re-draft" : "")']], redraftHeld) : "stands aside: the planted block has no Draft week";
  const bites15b = muBite([['{D.redraft ? "No head-to-head left before the re-draft." : "No head-to-head left this season."}', '{"No head-to-head left before the re-draft."}']], redraftHeld);
  const bites15c = muBite([['D.ok ? (D.redraft ? "No Draft match in the next gameweek before the re-draft." : "No Draft match in the next gameweek.") : "The head-to-head match."', 'D.ok ? "No Draft match in the next gameweek before the re-draft." : "The head-to-head match."']], redraftHeld);
  const bites15d = muBite([['const lateD = !wkD && D.ok && typeof D.next === "number" && Array.isArray(D.later) ? D.later.filter(function (w) { return w.gw === D.next; })[0] || null : null;', "const lateD = null;"]], redraftHeld);
  const bites15e = muBite([['(D.redraft ? "No chance is drawn until the re-draft sets the new rosters" : "No chance is drawn past the Draft horizon" + stopD)', '"No chance is drawn until the re-draft sets the new rosters"']], redraftHeld);
  assert("MU-C15-the-Draft-half-past-its-horizon-and-after-the-re-draft-says-what-is-left-and-names-the-next-match",
    redraftHeld(FNS) && (ledeRuns ? bites15a === "bites" : true) && bites15b === "bites" && bites15c === "bites" && bites15d === "bites" && bites15e === "bites",
    (MU_PLANTED.draft && MU_PLANTED.draft.ok === true ? "the planted block's Draft half, " + MU_PLANTED.draft.weeks.length + " weeks" : "the planted block's Draft half is not drawn: " + (MU_PLANTED.draft && MU_PLANTED.draft.why)) +
      "; the lede's last week by the horizon: " + bites15a + "; this season's line taken out: " + bites15b + "; the Now tab's: " + bites15c + "; the next match past the horizon unnamed: " + bites15d +
      "; the re-draft named with none to come: " + bites15e);

  /* MU-C16 (19 Dec 2026's third read): the Draft tab's How-sure reveal prints one certainty line per Draft head-to-head printed with a chance, the
     match's own entry, in the table's order, each under its label (GW, opponent), then the note (N5: every printed chance has its line;
     GW19 and GW20 printed with the note alone, and after the deadline every week but the next one). Bites on a copy of the app that
     prints the note alone. */
  const draftE = [].concat.apply([], MU_VIEW.draft.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); }));
  const draftLine = function (e) { return render("CertaintyLine", { entry: e, testid: "df-matches-sure-line", scale: CERT_FIX.scale }); };
  const draftHeld = function (FN) { const h = rdM(FN, "MatchesDraft", FN.matchupsView(MCP_MU));
    return draftE.length > 0 && (h.match(/data-testid="df-matches-sure-line"/g) || []).length === draftE.length &&
      inOrder(h, [].concat.apply([], draftE.map(function (m) { return [escH("GW" + m.gw + " · v " + m.opp), draftLine(m.entry)]; })).concat([T("df-matches-note-sure")])); };
  const bites16 = muBite([["  const sureD = has ? [].concat.apply([], D.weeks.map(function (w) { return w.matches.filter(function (m) { return !!m.entry; }); })) : [], scaleD = v.cert ? v.cert.scale : undefined;",
    "  const sureD = [], scaleD = v.cert ? v.cert.scale : undefined;"]], draftHeld);
  assert("MU-C16-the-Draft-tab's-How-sure-reveal-prints-each-chanced-head-to-head's-own-line-in-table-order", draftHeld(FNS) && bites16 === "bites",
    draftE.length + " lines" + (draftE.length ? ", GW" + draftE[0].gw + " to GW" + draftE[draftE.length - 1].gw : "") + "; the note alone, as a copy of the app: " + bites16);

  /* MU-C17 (19 Dec 2026's fifth and sixth reads): a match whose entry failed prints its why and no How-sure line on each tab, with a
     dash in the Plan and Draft tables; a game with no line in the week prints no head or note on the Now tab; and a tab with no line
     draws no reveal. CONTRACT §16 said one line per match and one note per game, which no tab does, and every plant above drew every
     entry. The sixth read found this check's first version red at GW38 (the Draft half then holds one match, so its Draft bite had
     nothing to change), the Draft table's dash and why, the Plan reveal's gate and the Now tab's reveal, Classic head and note held by
     nothing; and three of its four bites biting only because the tab threw. Three states on copies of the certainty block: (1) the week's first
     chanced Classic match and its Draft match failed; (2) every chanced Classic match of the week failed, the Draft sound; (3) every
     chanced match failed. Each state's line counts come from the sound plant's view (gw0C, gw0D, planE, draftE, which MU-C0 and MU-C1
     hold to the plant) and its table cells from wantRows, never from the state's own view. Each bite is a copy of the app that renders without a throw (where it draws lines for
     failed matches, a CertaintyLine that prints a stand-in for a missing entry, and the lines' keys by position); a bite that goes
     red only by throwing is named so, and fails this check. */
  const FAIL_WHY = "planted failure", failC = gw0C[0], failD = gw0D[0];
  const failCopy = function (ids) { const c = JSON.parse(JSON.stringify(CERT_FIX)); ids.forEach(function (k) { if (c.entries[k]) { c.entries[k].ok = false; c.entries[k].why = FAIL_WHY; } });
    return { cert: c, mcp: withCert(muWith(MCP, MU_PLANTED), c, CALIB_FIX) }; };
  const ST1 = failCopy([failC, failD]), ST2 = failCopy(gw0C), ST3 = failCopy(MU_IDS.classic.map(function (x) { return x.id; }).concat(MU_IDS.draft.map(function (x) { return x.id; })));
  const nOf = function (h, tid) { return (h.match(new RegExp('data-testid="' + tid + '"', "g")) || []).length; };
  const hasT = function (h, tid) { return h.indexOf(T(tid)) >= 0; };
  const failOf = function (v, id) { return [].concat.apply([], (v.weeks || []).map(function (w) { return w.matches; })).filter(function (m) { return m.want === id; })[0] || null; };
  // the failed matches' labels, off the real app's view of state 1: what a line or a why for each would carry
  const V1R = FNS.matchupsView(ST1.mcp), mC = failOf(V1R.classic, failC), mD = failOf(V1R.draft, failD), WHY_IN = escH("its chance could not be drawn: " + FAIL_WHY);
  const LB = mC && mD && !mC.entry && !mD.entry ? { nowC: escH("Classic · " + mC.league + " · v " + mC.opp), nowD: escH("Draft · v " + mD.opp),
    planC: escH("GW" + mC.gw + " · " + mC.league + " · v " + mC.opp), draftD: escH("GW" + mD.gw + " · v " + mD.opp),
    whyC: escH("GW" + mC.gw + " v " + mC.opp + ": its chance could not be drawn: " + FAIL_WHY + "."), whyD: escH("GW" + mD.gw + " v " + mD.opp + ": its chance could not be drawn: " + FAIL_WHY + ".") } : null;
  const W1 = { P: wantRows(MU_PLANTED, ST1.cert, "classic"), D: wantRows(MU_PLANTED, ST1.cert, "draft") }, W3 = { P: wantRows(MU_PLANTED, ST3.cert, "classic"), D: wantRows(MU_PLANTED, ST3.cert, "draft") };
  const statesOf = function (FN) {
    const tabs = function (S) { let V; try { V = FN.matchupsView(S.mcp); } catch (e) { const t = "threw " + (e && e.message); return { W: t, P: t, D: t }; }
      return { W: rdM(FN, "MatchesWeek", V), P: rdM(FN, "MatchesPlan", V), D: rdM(FN, "MatchesDraft", V) }; };
    const thr = function (x) { return [x.W, x.P, x.D].some(function (h) { return h.indexOf("threw ") === 0; }); };
    const a = tabs(ST1), b = tabs(ST2), c = tabs(ST3);
    const s1 = !!LB && nOf(a.W, "cmd-matches-sure-line") === gw0C.length - 1 + gw0D.length - 1 && hasT(a.W, "cmd-matches-note-classic") && !hasT(a.W, "cmd-matches-note-draft") &&
      !hasT(a.W, "mu-note-head-draft") && a.W.split(WHY_IN).length - 1 >= 2 && a.W.indexOf(LB.nowC) < 0 && a.W.indexOf(LB.nowD) < 0 &&
      nOf(a.P, "plan-matches-sure-line") === planE.length - 1 && a.P.indexOf(LB.planC) < 0 && same(rowsOf(a.P, "plan-matches-win"), W1.P) && a.P.indexOf(LB.whyC) >= 0 &&
      nOf(a.D, "df-matches-sure-line") === draftE.length - 1 && (draftE.length > 1 || !hasT(a.D, "df-matches-sure")) && a.D.indexOf(LB.draftD) < 0 &&
      same(rowsOf(a.D, "df-matches-win"), W1.D) && a.D.indexOf(LB.whyD) >= 0;
    const s2 = nOf(b.W, "cmd-matches-sure-line") === gw0D.length && !hasT(b.W, "mu-note-head-classic") && !hasT(b.W, "cmd-matches-note-classic") &&
      hasT(b.W, "mu-note-head-draft") && hasT(b.W, "cmd-matches-note-draft") &&
      nOf(b.P, "plan-matches-sure-line") === planE.length - gw0C.length && (planE.length > gw0C.length || !hasT(b.P, "plan-matches-sure"));
    const s3 = !hasT(c.W, "cmd-matches-sure") && !hasT(c.P, "plan-matches-sure") && !hasT(c.D, "df-matches-sure") &&
      same(rowsOf(c.P, "plan-matches-win"), W3.P) && same(rowsOf(c.D, "df-matches-win"), W3.D);
    return [{ ok: s1, threw: thr(a) }, { ok: s2, threw: thr(b) }, { ok: s3, threw: thr(c) }];
  };
  const biteClean = function (pairs) { let FN; try { FN = muMut(pairs); } catch (e) { const m = String(e && e.message || e); return m.indexOf("mutation not applied") === 0 ? m : "bites only by throwing"; }
    let r; try { r = statesOf(FN); } catch (e) { return "bites only by throwing"; }
    const red = r.filter(function (s) { return !s.ok; });
    return !red.length ? "the mutated page still passes" : red.some(function (s) { return !s.threw; }) ? "bites" : "bites only by throwing"; };
  // the app's pieces each bite rewrites (each in the app exactly once); lines drawn over a wider list keep their keys by position
  const STAND_IN = ['if (!t.ok) throw new TypeError("CertaintyLine: entry is not a certainty entry");', 'if (!t.ok) return <div className="dim" data-testid={props.testid}>{"a stand-in line"}</div>;'];
  const NOW_LINES_C = "{sureC.map(function (m) { return [<div key={\"lc\" + m.id} className=\"dim\">{\"Classic · \" + m.league + \" · v \" + m.opp}</div>, <CertaintyLine key={\"cc\" + m.id} entry={m.entry} testid=\"cmd-matches-sure-line\" scale={scale} />]; })}";
  const NOW_LINES_D = "{sureD.map(function (m) { return [<div key={\"ld\" + m.id} className=\"dim\">{\"Draft · v \" + m.opp}</div>, <CertaintyLine key={\"cd\" + m.id} entry={m.entry} testid=\"cmd-matches-sure-line\" scale={scale} />]; })}";
  const PLAN_LINES = "{sureP.map(function (m) { return [<div key={\"lp\" + m.id} className=\"dim\">{\"GW\" + m.gw + \" · \" + m.league + \" · v \" + m.opp}</div>, <CertaintyLine key={\"cp\" + m.id} entry={m.entry} testid=\"plan-matches-sure-line\" scale={scaleP} />]; })}";
  const DRAFT_LINES = "{sureD.map(function (m) { return [<div key={\"ld\" + m.id} className=\"dim\">{\"GW\" + m.gw + \" · v \" + m.opp}</div>, <CertaintyLine key={\"cd\" + m.id} entry={m.entry} testid=\"df-matches-sure-line\" scale={scaleD} />]; })}";
  const over = function (anchor, list) { return [anchor, anchor.replace(/^\{sure[A-Z]\.map\(function \(m\) \{/, "{" + list + ".map(function (m, i) {").replace(/ \+ m\.id\}/g, " + i}")]; };
  const WEEK = function (w) { return "(" + w + " ? " + w + ".matches.filter(function (m) { return m.chanced; }) : [])"; };
  const ALL = function (X) { return "[].concat.apply([], " + X + ".weeks.map(function (w) { return w.matches.filter(function (m) { return m.chanced; }); }))"; };
  const BITES17 = [
    ["a line for every chanced Classic match of the week on the Now tab", [over(NOW_LINES_C, WEEK("wkC")), STAND_IN]],
    ["a line for every chanced Draft match of the week on the Now tab", [over(NOW_LINES_D, WEEK("wkD")), STAND_IN]],
    ["a line for every chanced Classic match on the Plan tab", [over(PLAN_LINES, ALL("C")), STAND_IN]],
    ["a line for every chanced Draft match on the Draft tab, its reveal drawn for them", [over(DRAFT_LINES, ALL("D")), ["{v.cert && D.ids.length ? (", "{v.cert && " + ALL("D") + ".length ? ("], STAND_IN]],
    ["the Now tab's Classic head with no Classic line", [['{sureC.length ? muNoteHead("classic", sureC.length) : null}', '{wkC ? muNoteHead("classic", sureC.length) : null}']]],
    ["the Now tab's Classic note with no Classic line", [['{sureC.length ? <CertaintyNote cert={v.cert} testid="cmd-matches-note-classic"', '{wkC ? <CertaintyNote cert={v.cert} testid="cmd-matches-note-classic"']]],
    ["the Now tab's Draft head with no Draft line", [['{sureD.length ? muNoteHead("draft", sureD.length) : null}', '{wkD ? muNoteHead("draft", sureD.length) : null}']]],
    ["the Now tab's reveal with no line", [["{v.cert && (sureC.length || sureD.length) ? (", "{v.cert && (wkC || wkD) ? ("]]],
    ["the Plan tab's reveal with no line", [["{v.cert && C.ids.length ? (", "{v.cert && has ? ("]]],
    ["the Plan table's dash dropped", [['data-testid="plan-matches-win">{m.pct === null ? "—" : m.pct + "%"}', 'data-testid="plan-matches-win">{m.pct === null ? "" : m.pct + "%"}']]],
    ["the Plan table's why dropped", [['{unchanced ? <div className="dim" data-testid="plan-matches-unchanced">{unchanced}</div> : null}', "{null}"]]],
    ["the Draft table's dash dropped", [['data-testid="df-matches-win">{m.pct === null ? "—" : m.pct + "%"}', 'data-testid="df-matches-win">{m.pct === null ? "" : m.pct + "%"}']]],
    ["the Draft table's why dropped", [['{unchanced ? <div className="dim" data-testid="df-matches-unchanced">{unchanced}</div> : null}', "{null}"]]]
  ];
  const R17 = statesOf(FNS), bites17 = BITES17.map(function (b) { return biteClean(b[1]); });
  assert("MU-C17-a-failed-match-prints-its-why-and-no-How-sure-line-on-each-tab-a-dash-in-the-tables-and-a-game-or-tab-without-a-line-no-head-note-or-reveal",
    R17.every(function (s) { return s.ok && !s.threw; }) && bites17.every(function (b) { return b === "bites"; }),
    "(1) Classic " + failC + " and Draft " + failD + " failed: " + (gw0C.length + gw0D.length - 2) + " lines on the Now tab, " + (planE.length - 1) + " on the Plan tab, " +
    (draftE.length - 1) + " on the Draft tab" + (draftE.length > 1 ? "" : " (no reveal)") + ", each failed row a dash with its why; (2) the week's " + gw0C.length +
    " chanced Classic matches failed: " + gw0D.length + " line on the Now tab, no Classic head or note, " + (planE.length - gw0C.length) + " on the Plan tab; (3) every chanced match failed: no reveal on any tab; states " +
    R17.map(function (s) { return s.ok ? (s.threw ? "threw" : "held") : "red"; }).join("/") + "; as copies of the app, each rendering without a throw: " +
    BITES17.map(function (b, i) { return b[0] + ": " + bites17[i]; }).join(" · "));
})();

/* 4 Dec 2026 · Bench Boost now (timing.bbNow, the horizons candidate "bbnow", certainty entry c-bb-now), the export button
   inside the claude.ai viewer, the survivor panel while a gameweek is played, and the forecast whose date cannot be read.
   Every fixture is built from the shipped block (a bbnow candidate and path are constructed when the week's block carries
   none), so each rule holds on any week, and each is shown to bite. */
console.log("");
console.log("--- 4 Dec 2026 · Bench Boost now, viewer export, survivor in play, undated forecast ---");
(function () {
  if (!MCP || !MCP.PLAN || !MCP.PLAN.plan || !MCP.PLAN.horizons || !CERT_FIX || !CALIB_FIX) { assert("BB0-the-bench-boost-now-fixtures-build", false, "the block carries no plan or horizons, or the certainty fixture is missing"); return; }
  const vt = function (h) { return visibleText(h).replace(/&#x27;|&#39;/g, "'"); };
  const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  const nm = function (id) { return MCP.E.P[id] ? MCP.E.P[id].n : "?"; };
  /* the world: the shipped plan block with a bbnow candidate, its path and a tolerance the cost sits inside (BBW, built before the
     fixtures since 11 Dec 2026 so pass A renders it too), with a Bench Boost week planted in the plan when it holds none */
  if (!BBW) { assert("BB0-the-bench-boost-now-fixtures-build", false, "the Bench Boost now world could not be built from the block"); return; }
  const SP0 = BBW.SP0, pl = SP0.plan, H0 = SP0.horizons, w0 = pl.weeks[0], lastGw = pl.weeks[pl.weeks.length - 1].gw;
  const cand = BBW.cand, BB_ENTRY = BBW.BB_ENTRY, CERT_BB = BBW.CERT_BB, mcOf = BBW.mcOf, MBB = BBW.MBB;
  /* E-233 (4 Dec 2026): the substitution-adjusted gain, read from PRE.bbSubs. The fixture block is built here so every figure is known:
     the bbNow week is the shown first week (its epGain the table's own gain), the plan's Bench Boost week is the one the plan holds. */
  const bbwk = pl.weeks.filter(function (w) { return w.chip === "bboost"; })[0] || null, tblGain = cand.score.gameweek - H0.plan.gameweek;
  const BS_FIX = { n: 20000, seed: 20261201, weeks: [
    { path: "bbNow", gw: w0.gw, epGain: Math.round(tblGain * 1e3) / 1e3, simGain: Math.round((tblGain - 1.6) * 1e3) / 1e3, simSe: 0.035, chipSide: {}, baseSide: {} } ].concat(bbwk ?
    [{ path: "plan", gw: bbwk.gw, epGain: 15.186, simGain: 13.682, simSe: 0.039, chipSide: {}, baseSide: {} }] : []) };
  const withBS = function (mc, bs) { return Object.assign({}, mc, { PRE: Object.assign({}, mc.PRE, { bbSubs: bs }) }); };
  const figOf = function (mc, path, gw) { const B = mc.PRE && mc.PRE.bbSubs; const w = B && (B.weeks || []).filter(function (x) { return x.path === path && x.gw === gw; })[0];
    return w ? { sim: f1(w.simGain), ep: f1(w.epGain) } : null; };
  const MS = withBS(MBB, BS_FIX), M0 = withBS(MBB, null);
  const planR = function (mc, reveals) { const r = tryRender("TabPlan", { ctx: CTX, ui: { mode: "full", tab: "plan", open: {}, reveals: reveals || {} }, on: ON, plan: PLAN, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const partOf = function (html, tid) { const k = html.indexOf('data-testid="' + tid + '"'); if (k < 0) return ""; const a = html.lastIndexOf("<", k); const e = html.indexOf("</div>", k); return vt(html.slice(a, e < 0 ? html.length : e)); };
  // BB1 · the verdict names the chip, prints the candidate's own gain and cost (the table's figure) and the tolerance, and is his call
  const want = function (S, mc) { const H = S.horizons, c = H.candidates.filter(function (x) { return x.key === "bbnow"; })[0], cost = H.plan.season - c.score.season;
    return { gain: f1(c.score.gameweek - H.plan.gameweek), cost: cost > 0.05 ? f1(cost) : "nothing", tol: f1(H.tol), tblCost: cost > 0.05 ? "−" + f1(cost) + " to GW" + lastGw : "none", fig: mc ? figOf(mc, "bbNow", w0.gw) : null }; };
  const bbSentence = function (v) { const m = /Bench Boost now adds .*?(your call, with the moves below|your call)/.exec(v); return m ? m[0] : ""; };
  // the sentence the rule stands for: with the block's figure for this gameweek, the substitution pair; without it, the sentence as it was
  const bbRule = function (html, S, mc) { const x = want(S, mc), v = partOf(html, "plan-horizons-verdict"), s = bbSentence(v), tbl = vt(html.slice(html.indexOf('data-testid="plan-horizons"'), html.indexOf('data-testid="plan-horizons-verdict"')));
    const exp = x.fig ? "Bench Boost now adds about " + x.fig.sim + " in GW" + w0.gw + " with substitutions counted (" + x.fig.ep + " on expected points) and costs " + x.cost + " to GW" + lastGw + ", inside the solver's tolerance of about " + x.tol + ": your call"
      : "Bench Boost now adds " + x.gain + " in GW" + w0.gw + " and costs " + x.cost + " to GW" + lastGw + ", inside the solver's tolerance of about " + x.tol + " points: your call, with the moves below";
    return s === exp && s.split(/\s+/).length <= 30 && v.indexOf("chasing GW" + w0.gw) < 0 && tbl.indexOf("GW" + w0.gw + " ") >= 0 && tbl.indexOf(x.tblCost) >= 0; };
  const h0 = planR(MS);
  assert("BB1-the-horizons-verdict-names-Bench-Boost-now-with-its-substitution-adjusted-gain-the-table's-own-gain-its-cost-the-tolerance-and-his-call-in-30-words-or-fewer", bbRule(h0, SP0, MS) && want(SP0, MS).fig.ep === want(SP0).gain,
    "«" + partOf(h0, "plan-horizons-verdict") + "» want S " + (want(SP0, MS).fig || {}).sim + ", E " + want(SP0).gain + ", cost " + want(SP0).cost + ", tolerance " + want(SP0).tol);
  // without the block, with the block of another gameweek, or with the two figures swapped: the old sentence byte for byte, the old sentence, and a caught mutation
  const BS_OTHER = JSON.parse(JSON.stringify(BS_FIX)); BS_OTHER.weeks.forEach(function (w) { w.gw += 1; });
  const BS_SWAP = JSON.parse(JSON.stringify(BS_FIX)); BS_SWAP.weeks.forEach(function (w) { const t = w.simGain; w.simGain = w.epGain; w.epGain = t; });
  const hN = planR(M0), hO = planR(withBS(MBB, BS_OTHER)), hW = planR(withBS(MBB, BS_SWAP));
  const oldS = "Bench Boost now adds " + want(SP0).gain + " in GW" + w0.gw + " and costs " + want(SP0).cost + " to GW" + lastGw + ", inside the solver's tolerance of about " + want(SP0).tol + " points: your call, with the moves below";
  assert("BB1-without-bbSubs-or-with-another-gameweek's-the-old-sentence-is-printed-byte-for-byte",
    bbSentence(partOf(hN, "plan-horizons-verdict")) === oldS && bbSentence(partOf(hO, "plan-horizons-verdict")) === oldS && bbRule(hN, SP0, M0) && bbRule(hO, SP0, withBS(MBB, BS_OTHER)),
    "none «" + bbSentence(partOf(hN, "plan-horizons-verdict")) + "» · another gameweek «" + bbSentence(partOf(hO, "plan-horizons-verdict")) + "»");
  assert("BB1-mutation-simGain-swapped-with-epGain-is-caught-and-the-sentence-then-reads-the-wrong-pair",
    bbRule(h0, SP0, MS) && !bbRule(hW, SP0, MS) && bbSentence(partOf(hW, "plan-horizons-verdict")).indexOf("adds about " + want(SP0).gain + " ") > 0,
    "swapped «" + bbSentence(partOf(hW, "plan-horizons-verdict")) + "»");
  // mutations: the plan's own candidate as the best gameweek; the tolerance dropped under the cost (the free-choice sentence goes, the reveal names the chip)
  const SPp = JSON.parse(JSON.stringify(SP0)); SPp.horizons.best.gameweek = "plan";
  const SPd = JSON.parse(JSON.stringify(SP0)); SPd.horizons.candidates.filter(function (c) { return c.key === "bbnow"; })[0].score.season = SPd.horizons.plan.season - 3; SPd.horizons.tol = 1.5;
  const hp = planR(withBS(mcOf(SPp, CERT_BB), BS_FIX)), hd = planR(withBS(mcOf(SPd, CERT_BB), BS_FIX), { "pl-horizons": true });
  const chaseD = partOf(hd, "plan-horizons-chase");
  assert("BB1-mutation-the-plan's-own-candidate-as-best-and-a-cost-above-the-tolerance-both-lose-the-free-choice-sentence",
    !bbRule(hp, SPp, MS) && partOf(hp, "plan-horizons-verdict").indexOf("Bench Boost now") < 0 && !bbRule(hd, SPd, MS) && partOf(hd, "plan-horizons-verdict").indexOf("Bench Boost now") < 0 &&
      chaseD.indexOf("Bench Boost now would add about " + want(SPd, MS).fig.sim + " in GW" + w0.gw + " with substitutions counted (" + want(SPd).gain + " on expected points) and take 3.0 off the total to GW" + lastGw) >= 0,
    "plan as best «" + partOf(hp, "plan-horizons-verdict").slice(0, 160) + "» · dear, behind the reveal «" + chaseD.slice(0, 200) + "»");
  // other candidates keep today's wording byte for byte: the same candidate under another key reads "chasing GW<n> (+x) costs ..."
  const SPo = JSON.parse(JSON.stringify(SP0)); SPo.horizons.candidates.forEach(function (c) { if (c.key === "bbnow") { c.key = "lens:other"; c.label = "Another lens"; } }); SPo.horizons.best.gameweek = "lens:other";
  const vo = partOf(planR(withBS(mcOf(SPo, CERT_BB), BS_FIX)), "plan-horizons-verdict"), xo = want(SP0);
  assert("BB1-any-other-candidate-keeps-the-chasing-wording-byte-for-byte",
    vo.indexOf("chasing GW" + w0.gw + " (+" + xo.gain + ") costs " + xo.cost + " to GW" + lastGw + ", inside the proof's tolerance of about " + xo.tol + " points, so it is a free choice: the moves are below") >= 0 && vo.indexOf("Bench Boost now") < 0,
    "«" + vo + "»");
  // BB2 · the lens row's moves are the candidate's own first week: every player out and in, the captain and the chip
  const lensOf = function (html) { const out = []; let k = -1; while ((k = html.indexOf('data-testid="plan-horizons-lens"', k + 1)) >= 0) out.push(vt(html.slice(html.lastIndexOf("<", k), html.indexOf("</div>", k)))); return out; };
  const lensRule = function (html, first) { const l = lensOf(html).filter(function (x) { return x.indexOf(cand.label + " (best GW" + w0.gw) === 0; })[0] || "";
    const head = l.slice(0, l.indexOf(". Chips:"));
    return l !== "" && head.indexOf("GW" + w0.gw + ": ") >= 0 && (first.in || []).every(function (id) { return head.indexOf(nm(id)) >= 0; }) && (first.out || []).every(function (id) { return head.indexOf(nm(id)) >= 0; }) &&
      head.indexOf("captain " + nm(first.cap)) >= 0 && head.indexOf("Bench Boost") >= 0 && l.indexOf(f1(cand.score.gameweek) + " in GW" + w0.gw) >= 0; };
  const hl = planR(MBB, { "pl-horizons": true });
  const C1 = (function () { const S = JSON.parse(JSON.stringify(SP0)), c = S.horizons.candidates.filter(function (x) { return x.key === "bbnow"; })[0];
    const alt = (c.first.xi || pl.weeks[0].xi || []).filter(function (id) { return id !== c.first.cap && MCP.E.P[id] && MCP.E.P[id].p >= 3; })[0]; c.first.cap = alt; return { S: S, alt: alt }; })();
  const hlx = planR(mcOf(C1.S, CERT_BB), { "pl-horizons": true });
  assert("BB2-the-bench-boost-now-lens-row-prints-its-own-first-week's-moves-captain-and-chip", lensRule(hl, cand.first) && !lensRule(hlx, cand.first),
    (lensOf(hl).filter(function (x) { return x.indexOf(cand.label) === 0; })[0] || "no bbnow lens row").slice(0, 260) + " · another armband in its first week is caught " + !lensRule(hlx, cand.first));
  // BB3 · the certainty line under the lens row, its lead, its entry, its note; nothing without the entry, the path, or with a malformed entry
  const linesIn = function (html, tid) { const out = []; let m; const RE = /<div class="cert" data-testid="([^"]+)"[^>]*>([^<]*)<\/div>/g; while ((m = RE.exec(html))) if (m[1] === tid) out.push(m[2]); return out; };
  const exp = function (e) { const fa = e.favours === "a", q = fa ? e.p : 1 - e.p, pct = Math.min(99, Math.max(1, Math.floor(q * 100 + 1e-9))), sg = function (x) { const r = Math.round(x); return r > 0 ? "+" + r : r < 0 ? "−" + Math.abs(r) : "0"; };
    return "How sure: " + pct + "% that the better call is " + (fa ? e.a : e.b) + " (" + (pct <= 55 || q < 0.6 ? "a coin flip" : CERT_VERBAL(e.p)) + "). 80% range " + sg(fa ? e.p10 : -e.p90) + " to " + sg(fa ? e.p90 : -e.p10) + " points."; };
  const lineOk = function (html, e) { const ls = linesIn(html, "plan-bbnow-sure"); return ls.length === 1 && ls[0] === "To GW" + lastGw + ": " + exp(e); };
  const hA = planR(MBB, { "pl-horizons": true, "pl-hz-sure": true });
  const after = (function () { const k = hA.indexOf('data-testid="plan-bbnow-sure"'), l = hA.lastIndexOf('data-testid="plan-horizons-lens"', k); return k > 0 && l > 0 && vt(hA.slice(hA.lastIndexOf("<", l), k)).indexOf(cand.label) === 0; })();
  const note = (function () { const a = hA.indexOf('data-testid="pl-hz-sure"'); return a < 0 ? "" : hA.slice(a, hA.indexOf('data-testid="pl-hz-sure-limits"', a) + 4000); })();
  // restated 16 Dec 2026 (E-253): the note lists the limits of every entry printed inside the reveal. Beside Bench Boost now that is
  // the wildcard call's two, exactly where their lines are drawn (this world has no Wildcard-now panel), and never another call's
  const wcIn = function (h, tid) { return linesIn(h, tid).length === 1; };
  const noteOk = note !== "" && BB_ENTRY.basis.limits.every(function (s) { return note.indexOf(s) >= 0; }) && !/Limit-C(WN|WS|MV|AR|NV)|Limit-D/.test(note) &&
    (note.indexOf("Limit-CWP-1") >= 0) === wcIn(hA, "plan-wc-sure-window") && (note.indexOf("Limit-CWQ-1") >= 0) === wcIn(hA, "plan-wc-sure-season");
  const noBb = planR(mcOf(SP0, CERT_FIX), { "pl-horizons": true, "pl-hz-sure": true });
  const SPn = JSON.parse(JSON.stringify(SP0)); delete SPn.timing.bbNow;
  const noPath = planR(mcOf(SPn, CERT_BB), { "pl-horizons": true, "pl-hz-sure": true });
  const CBad = JSON.parse(JSON.stringify(CERT_BB)); CBad.entries["c-bb-now"].favours = "a";
  const bad = planR(mcOf(SP0, CBad), { "pl-horizons": true, "pl-hz-sure": true });
  const closedR = planR(MBB, {});
  /* Restated 16 Dec 2026 (E-253, E-193). The note under the lens rows now also serves the wildcard call's lines, so "the note
     vanishes" is two rules. Without the Bench Boost entry, its path, or with a malformed entry, the Bench Boost line and its
     limits are gone and the note stays exactly where the wildcard call's lines are drawn; with those entries failed too, the
     note is gone altogether, as before. Both are run on each of the three faults, and the full render is not "gone". */
  const noWc = function (cert) { const c = JSON.parse(JSON.stringify(cert)); ["c-wc-now", "c-wc-now-season"].forEach(function (k) { if (c.entries[k]) c.entries[k].ok = false; }); return c; };
  const wcDrawn = function (h) { return h.indexOf('data-testid="plan-wc-sure"') >= 0; }, noteDrawn = function (h) { return h.indexOf('data-testid="rev-pl-hz-sure"') >= 0; };
  const gone = function (h) { return h.indexOf('data-testid="plan-bbnow-sure"') < 0 && h.indexOf("Limit-CBB") < 0 && h.indexOf('data-testid="plan-horizons-lens"') >= 0 && noteDrawn(h) === wcDrawn(h); };
  const goneAll = function (h) { return gone(h) && !wcDrawn(h) && !noteDrawn(h); };
  const RV = { "pl-horizons": true, "pl-hz-sure": true };
  const noBbX = planR(mcOf(SP0, noWc(CERT_FIX)), RV), noPathX = planR(mcOf(SPn, noWc(CERT_BB)), RV), badX = planR(mcOf(SP0, noWc(CBad)), RV);
  assert("BB3-the-bench-boost-now-certainty-line-prints-under-its-lens-row-with-its-own-entry-and-a-note-of-exactly-its-limits",
    lineOk(hA, BB_ENTRY) && after && noteOk && hA.indexOf('data-testid="rev-pl-hz-sure" aria-expanded="true"') >= 0 && closedR.indexOf("plan-bbnow-sure") < 0,
    "line «" + (linesIn(hA, "plan-bbnow-sure")[0] || "none") + "» under the lens row " + after + ", note " + noteOk);
  assert("BB3-the-line-and-its-note-vanish-without-the-entry-without-the-path-and-with-a-malformed-entry",
    gone(noBb) && gone(noPath) && gone(bad) && goneAll(noBbX) && goneAll(noPathX) && goneAll(badX) && !gone(hA),
    "no entry " + gone(noBb) + ", no path " + gone(noPath) + ", favours against p " + gone(bad) + " · with the wildcard call's entries failed too the note is gone altogether: " + [goneAll(noBbX), goneAll(noPathX), goneAll(badX)].join(", ") +
      " · the full render read as gone is caught " + !gone(hA));
  // mutation: the line read against another call's entry is caught
  assert("BB3-mutation-the-line-checked-against-another-call's-entry-is-caught", !lineOk(hA, CERT_FIX.entries["c-wc-nowfh"]) && lineOk(hA, BB_ENTRY), "");
  // BB4 · the landing's Why: one sentence and its line after the armband line, the note covering exactly the printed ids, first paint unchanged
  const land = function (mc, reveals) { const r = tryRender("GwActionCard", { plan: PLAN, ctx: CTX, mode: "full", reveals: reveals, onReveal: noop, onConfirm: noop, mc: mc }); return r.ok ? r.html : "threw " + (r.err && r.err.message); };
  const MBL = MS;
  const openL = { "ld-why": true, "ld-sure": true };
  const hL = land(MBL, openL), hL0 = land(withBS(mcOf(SP0, CERT_FIX), BS_FIX), openL), hLn = land(withBS(mcOf(SPn, CERT_BB), BS_FIX), openL), hLc = land(MBL, {}),
    // first paint with the path, the entry and the pair against first paint with none of them, on the same plan (the world's plan may hold a planted Bench Boost week, which the chips line names)
    hLc0 = land(withBS(withCert(Object.assign({}, MCP, { PLAN: (function () { const S = JSON.parse(JSON.stringify(SP0)); delete S.timing.bbNow; return S; })() }), null, null), null), {});
  const sent = function (S, mc) { const B = S.timing.bbNow, gain = B.weeks[0].epNet - S.plan.weeks[0].epNet, cost = S.plan.total - B.total, tol = S.horizons.tol, fg = mc ? figOf(mc, "bbNow", w0.gw) : null;
    return "Bench Boost now " + (fg && gain >= 0 ? "adds about " + fg.sim + " in GW" + w0.gw + " with substitutions counted (" + f1(gain) + " on expected points)" : (gain >= 0 ? "adds " + f1(gain) : "loses " + f1(-gain)) + " expected points in GW" + w0.gw) + " and " + (cost > 0.05 ? "gives up " + f1(cost) : "gives up nothing") + " to GW" + lastGw +
      (cost <= tol ? ", inside the solver's tolerance of about " + f1(tol) + ", so the two are level and it is your call." : ", more than the solver's tolerance of about " + f1(tol) + ", so the plan's own week is ahead; it is still your call."); };
  const ldRule = function (html, S, mc) {
    const s = partOf(html, "ld-why-bbnow"), ls = (function () { const out = []; let m; const RE = /<div class="cert" data-testid="ld-why-sure-bbnow"[^>]*>([^<]*)<\/div>/g; while ((m = RE.exec(html))) out.push(m[1]); return out; })();
    const arm = html.indexOf('data-testid="ld-why-sure-armband"'), at = html.indexOf('data-testid="ld-why-bbnow"');
    const n = html.slice(html.indexOf('data-testid="ld-sure"'));
    return s === sent(S, mc) && ls.length === 1 && ls[0] === "Bench Boost now: " + exp(BB_ENTRY) && (arm < 0 || at > arm) && BB_ENTRY.basis.limits.every(function (x) { return n.indexOf(x) >= 0; }); };
  const SPdear = JSON.parse(JSON.stringify(SP0)); SPdear.horizons.tol = Math.max(0, (SP0.plan.total - SP0.timing.bbNow.total) / 2); if (!(SP0.plan.total - SP0.timing.bbNow.total > 0.05)) SPdear.timing.bbNow.total = SP0.plan.total - 2;
  const hLd = land(withBS(mcOf(SPdear, CERT_BB), BS_FIX), openL);
  assert("BB4-the-landing's-Why-says-Bench-Boost-now-in-one-sentence-with-the-substitution-pair-its-line-after-the-armband-and-its-note",
    ldRule(hL, SP0, MS) && partOf(hL, "ld-why-bbnow").indexOf("adds about " + figOf(MS, "bbNow", w0.gw).sim + " in GW" + w0.gw + " with substitutions counted (" + want(SP0).gain + " on expected points)") > 0 && partOf(hLd, "ld-why-bbnow") === sent(SPdear, MS) && /more than the solver's tolerance/.test(partOf(hLd, "ld-why-bbnow")) && !/level/.test(partOf(hLd, "ld-why-bbnow")) && /with substitutions counted/.test(partOf(hLd, "ld-why-bbnow")),
    "«" + partOf(hL, "ld-why-bbnow") + "» · tolerance under the cost «" + partOf(hLd, "ld-why-bbnow") + "»");
  const goneL = function (h) { return h.indexOf("ld-why-bbnow") < 0 && h.indexOf("ld-why-sure-bbnow") < 0 && h.indexOf("Limit-CBB") < 0 && h.indexOf('data-testid="ld-why"') >= 0; };
  assert("BB4-the-landing-sentence-and-line-vanish-without-the-entry-or-the-path-and-first-paint-does-not-grow",
    goneL(hL0) && goneL(hLn) && vt(hLc) === vt(hLc0) && wordsOf(hLc) < 110 && !ldRule(hL0, SP0, MS),
    "no entry " + goneL(hL0) + ", no path " + goneL(hLn) + ", first paint " + wordsOf(hLc) + " words with, " + wordsOf(hLc0) + " without");
  assert("BB4-bbNowWhy-is-total-on-junk-and-says-nothing-without-a-bench-boost-in-the-first-week",
    [null, 3, "x", {}, { PLAN: null }, { PLAN: { plan: { ok: true, total: 1, weeks: [] }, timing: { bbNow: { ok: true } } } }].every(function (j) { const r = F("bbNowWhy")(j); return r && r.ok === false && r.text === ""; }) &&
      F("bbNowWhy")(mcOf((function () { const S = JSON.parse(JSON.stringify(SP0)); S.timing.bbNow.weeks[0].chip = null; return S; })(), CERT_BB)).ok === false && F("bbNowWhy")(MBB).ok === true, "");
  // c1PlanArmbands walks the bbNow path: a week with the armband on a defender is moved off it
  { const S = JSON.parse(JSON.stringify(SP0)), w = S.timing.bbNow.weeks[0], def = (w.xi || []).filter(function (id) { return MCP.E.P[id] && MCP.E.P[id].p === 2; })[0];
    if (def) { w.cap = def; const out = F("c1PlanArmbands")(S, MCP.E); const cap2 = out && out.timing && out.timing.bbNow ? out.timing.bbNow.weeks[0].cap : def;
      assert("BB5-c1PlanArmbands-puts-the-bench-boost-now-path-through-C1-rule-2", cap2 !== def && MCP.E.P[cap2] && MCP.E.P[cap2].p >= 3, "armband " + nm(def) + " moved to " + nm(cap2)); } }

  // BB6 (E-233) · the landing's Why and the plan's week reveal line carry the same pair, and without the block (or with another gameweek's) they read as they did
  const hLN = land(M0, openL), hLO = land(withBS(MBB, BS_OTHER), openL), hLW = land(withBS(MBB, BS_SWAP), openL);
  assert("BB6-the-landing-sentence-is-the-old-one-without-bbSubs-or-with-another-gameweek's-and-a-swapped-pair-is-caught",
    partOf(hLN, "ld-why-bbnow") === sent(SP0, M0) && partOf(hLO, "ld-why-bbnow") === sent(SP0, M0) && partOf(hLN, "ld-why-bbnow").indexOf("substitutions") < 0 &&
      ldRule(hL, SP0, MS) && !ldRule(hLW, SP0, MS),
    "none «" + partOf(hLN, "ld-why-bbnow").slice(0, 90) + "» · swapped «" + partOf(hLW, "ld-why-bbnow").slice(0, 110) + "»");
  const weekLine = function (mc, gw) { const html = planR(mc, { "pl-week": true }); let k = -1, out = "";
    while ((k = html.indexOf('data-testid="plan-week-xi"', k + 1)) >= 0) { const t = vt(html.slice(html.lastIndexOf("<", k), html.indexOf("</div>", k))); if (t.indexOf("GW" + gw + " eleven ") === 0 || t.indexOf("GW" + gw + " (your own team, fixed by your rule) eleven ") === 0) out = t; } return out; };   // 29 Dec 2026 (E-286): a fixed week's line opens with its own words
  // Exercise the one-week cut even on a multi-week build. Only the constructed week may print the gain.
  {
    const cut = clone(SP0), first = clone(MCP.PLAN.plan.weeks.find(function (w) { return w.gw === 19 && w.chip === "wildcard"; }) || w0);
    first.gw = 19; first.chip = "wildcard";
    cut.plan.weeks = [clone(first)];
    const second = plantBenchBoost(cut.plan);
    const bb = { path: "plan", gw: 20, epGain: 15.186, simGain: 13.682, simSe: 0.039, chipSide: {}, baseSide: {} };
    const fixture = withBS(mcOf(cut, CERT_BB), { n: 20000, seed: 20261201, weeks: [bb] });
    const firstLine = weekLine(fixture, 19), secondLine = weekLine(fixture, 20);
    assert("BB6-E286-the-single-GW19-wildcard-keeps-its-fifteen-and-only-the-added-GW20-shows-the-Bench-Boost-gain",
      cut.plan.weeks.length === 2 && JSON.stringify(cut.plan.weeks[0]) === JSON.stringify(first) &&
      second === cut.plan.weeks[1] && second.gw === 20 && second.chip === "bboost" && second.constructed && second.planted &&
      !second.in.length && !second.out.length && !second.used && !second.hits && second.xi !== cut.plan.weeks[0].xi &&
      ["xi", "bench", "gk2", "squad"].every(function (k) { return JSON.stringify(second[k]) === JSON.stringify(first[k]); }) &&
      firstLine !== "" && !/Bench Boost|substitutions counted/.test(firstLine) &&
      secondLine.includes("worth about 13.7 with substitutions counted (15.2 on expected points)"),
      "GW19 " + firstLine.slice(-75) + " / GW20 " + secondLine.slice(-140));
  }
  /* 11 Dec 2026 (E-238) restated for the state after the chip is played. The world's plan always holds a Bench Boost week now (the
     block's own, or one planted on the last chipless week), so the two rules below run every week. The state the GW15 block is
     in has its own rule: a plan with no Bench Boost week prints the chip's words on no week line, with or without a bbSubs
     block (one is planted for every week to try). It is asserted where the shipped plan holds no such week and named as not
     applying where it does; its mutation is the planted week, judged by the rule for a plan without one. */
  {
    const liveBb = MCP.PLAN.plan.weeks.filter(function (w) { return w && w.chip === "bboost"; })[0] || null;
    const everyWk = { n: 20000, seed: 20261201, weeks: MCP.PLAN.plan.weeks.map(function (w) { return { path: "plan", gw: w.gw, epGain: 15.186, simGain: 13.682, simSe: 0.039, chipSide: {}, baseSide: {} }; }) };
    const noneRule = function (mc, weeks) { return weeks.every(function (w) { const l = weekLine(mc, w.gw); return l !== "" && !/Bench Boost|substitutions counted/.test(l); }); };
    if (liveBb) console.log("SKIP BB6-a-plan-with-no-Bench-Boost-week-prints-nothing-about-the-chip — not this state: the shipped plan plays the Bench Boost in GW" + liveBb.gw + ", and the two rules below hold its line");
    else {
      assert("BB6-a-plan-with-no-Bench-Boost-week-prints-nothing-about-the-chip-on-any-week-line-with-or-without-bbSubs",
        noneRule(MCP, MCP.PLAN.plan.weeks) && noneRule(withBS(MCP, everyWk), MCP.PLAN.plan.weeks) && !MCP.PRE.bbSubs,
        "GW" + MCP.PLAN.plan.weeks.map(function (w) { return w.gw; }).join(", ") + " · PRE.bbSubs " + (MCP.PRE.bbSubs ? "present" : "absent"));
      assert("BB6-mutation-a-planted-Bench-Boost-week-is-caught-by-the-no-chip-rule", !!bbwk && !noneRule(M0, pl.weeks) && !noneRule(MS, pl.weeks), "");
    }
  }
  if (!bbwk) assert("BB6-the-plan-week-reveal-line-for-a-bench-boost-week", false, "the Bench Boost world holds no Bench Boost week: none in the block and no chipless week after the first to plant one on");
  else {
    const fg = figOf(MS, "plan", bbwk.gw), tail = ", worth about " + fg.sim + " with substitutions counted (" + fg.ep + " on expected points).", base = "(Bench Boost: all fifteen score; this eleven is the one to set in case the chip is not played)";
    const lW = weekLine(MS, bbwk.gw), lN = weekLine(M0, bbwk.gw), lO = weekLine(withBS(MBB, BS_OTHER), bbwk.gw), lS = weekLine(withBS(MBB, BS_SWAP), bbwk.gw);
    const ruleW = function (line) { return line.indexOf(base + tail) > 0 && line.indexOf(base + tail) + (base + tail).length <= line.length; };
    assert("BB6-the-plan's-Bench-Boost-week-reveal-line-gains-the-pair-and-without-bbSubs-it-is-unchanged-byte-for-byte",
      ruleW(lW) && lW.replace(tail, ".") === lN && lN.indexOf(base + ".") > 0 && lN.indexOf("substitutions") < 0 && lO === lN,
      "with «" + lW.slice(-170) + "» · without «" + lN.slice(-80) + "»");
    assert("BB6-mutation-simGain-swapped-with-epGain-prints-the-wrong-pair-and-is-caught-and-no-other-week's-line-changes",
      !ruleW(lS) && lS.indexOf("worth about " + figOf(MS, "plan", bbwk.gw).ep + " with substitutions counted") > 0 &&
        pl.weeks.filter(function (w) { return w.gw !== bbwk.gw; }).every(function (w) { return weekLine(MS, w.gw) === weekLine(M0, w.gw); }), "swapped «" + lS.slice(-120) + "»");
  }
  // BB8 (E-233 review) · the pair prints only against this build's own results (same hash), and E is the table's own gain, never the engine's figure
  (function () {
    const MH = Object.assign({}, MS, { PRE: Object.assign({}, MS.PRE, { hash: String(MS.PRE.hash) + "-other" }) });
    const vH = bbSentence(partOf(planR(MH), "plan-horizons-verdict"));
    const lineH = bbwk ? weekLine(MH, bbwk.gw) : "", lineN = bbwk ? weekLine(M0, bbwk.gw) : "";
    const wyH = F("bbNowWhy")(MH).text, wyS = F("bbNowWhy")(MS).text;
    assert("BB8-with-a-pre.json-from-another-plan-hash-the-verdict-the-landing-and-the-week-line-print-the-old-words-byte-for-byte",
      vH === oldS && lineH === lineN && (!bbwk || lineH.indexOf("substitutions") < 0) && wyH.indexOf("substitutions") < 0 && wyS.indexOf("substitutions") > 0 && bbRule(h0, SP0, MS),
      "verdict «" + vH.slice(0, 80) + "» · landing «" + wyH.slice(0, 80) + "»");
    // the engine's figure split from the table's by 0.3: the sentence still prints the table's own gain
    const BS_EDGE = JSON.parse(JSON.stringify(BS_FIX)); BS_EDGE.weeks[0].epGain = Math.round((tblGain - 0.3) * 1e3) / 1e3;
    const vE = bbSentence(partOf(planR(withBS(MBB, BS_EDGE)), "plan-horizons-verdict")), wyE = F("bbNowWhy")(withBS(MBB, BS_EDGE)).text;
    assert("BB8-the-E-in-the-sentence-is-the-table's-own-gain-even-when-bbSubs-epGain-differs-from-it",
      f1(tblGain - 0.3) !== f1(tblGain) && vE.indexOf("(" + want(SP0).gain + " on expected points)") > 0 && vE.indexOf("(" + f1(tblGain - 0.3) + " on expected points)") < 0 && wyE.indexOf("(" + want(SP0).gain + " on expected points)") > 0,
      "«" + vE + "»");
  })();
  // BB7 · the precompute block: data/pre.json's bbSubs is a fresh recompute on the same seeds, and the substitutions can only cover absentees without the chip
  (function () {
    const fsx = require("fs"), pathx = require("path"), rd = function (f) { return JSON.parse(fsx.readFileSync(pathx.join(__dirname, "..", f), "utf8")); };
    /* 11 Dec 2026 (E-238) restated for the state after the chip is played, not skipped. The rule was written while every block held
       the Bench Boost, and read "data/pre.json carries a bbSubs block". With the chip played the plan and its paths hold no
       Bench Boost week, pipeline/precompute.cjs rightly writes none, and all three checks went red on a correct file. The rule
       for every state: the shipped block is exactly what a fresh recompute gives on the same data, plan, tie-breaks and
       seeds (nothing at all when no Bench Boost week exists anywhere), and every week it holds keeps simGain within four
       standard errors of epGain on a fifteen-man chip side. So the Bench Boost half still bites in a week without one, the
       same pipeline call is made on a planted plan (the Bench Boost world's: its Bench Boost week, and its bbNow path
       where the fifteen is legal), where it must give weeks that pass, twice the same. A mutation is asserted where its rule
       applies and named as skipped, with the reason, where it does not. */
    const bbFn = require("../pipeline/precompute.cjs").bbSubsBlock, MCJ = rd("data/mc_data.json"), PJ = rd("data/plan.json"), PREJ = rd("data/pre.json");
    const TBJ = PREJ.solio && PREJ.solio.tieBreaks ? PREJ.solio.tieBreaks : undefined;
    let fresh = null, why = "";
    try { fresh = bbFn(MCJ, PJ, TBJ) || null; } catch (e) { why = String(e && e.message || e); }
    const shipped = PREJ.bbSubs || null;
    const weeksOk = function (blk) { return !!blk && blk.n === 20000 && Array.isArray(blk.weeks) && blk.weeks.length >= 1 &&
      blk.weeks.every(function (w) { return Number.isFinite(w.simGain) && Number.isFinite(w.epGain) && Number.isFinite(w.simSe) && w.simSe > 0 && w.simGain <= w.epGain + 4 * w.simSe && Array.isArray(w.chipSide.xi) && w.chipSide.xi.length === 15; }); };
    const ineq = function (blk) { return !!blk && blk.weeks.every(function (w) { return w.simGain <= w.epGain + 4 * w.simSe; }); };
    // what the plan file says should be there: a Bench Boost week of the plan, a bbNow path opening with the chip
    const dueBb = (PJ.plan.weeks || []).some(function (w) { return w && w.chip === "bboost"; }) || !!(PJ.timing && PJ.timing.bbNow && PJ.timing.bbNow.weeks && PJ.timing.bbNow.weeks[0] && PJ.timing.bbNow.weeks[0].chip === "bboost");
    const dataRule = function (blk, fr, due) { return !why && JSON.stringify(blk) === JSON.stringify(fr) && (due ? weeksOk(blk) : blk === null); };
    assert("BB7-data/pre.json's-bbSubs-is-a-fresh-recompute-on-the-same-seeds-nothing-when-no-Bench-Boost-week-exists-and-simGain-never-exceeds-epGain-by-more-than-four-standard-errors",
      dataRule(shipped, fresh, dueBb), why || (shipped ? shipped.weeks.map(function (w) { return w.path + " GW" + w.gw + " ep " + w.epGain + " sim " + w.simGain + " se " + w.simSe; }).join(" · ")
        : "no bbSubs in data/pre.json, " + (dueBb ? "though the plan holds a Bench Boost week" : "and none is due: the plan and its paths play no Bench Boost") + "; a fresh recompute gives " + (fresh ? fresh.weeks.length + " week(s)" : "none")));
    // the planted Bench Boost plan, through the pipeline's own call: weeks that pass, the same twice
    const PJx = JSON.parse(JSON.stringify(PJ));
    const expectedBb = plantBenchBoost(PJx.plan);
    if (!(PJx.timing && PJx.timing.bbNow)) {
      PJx.timing = PJx.timing || {};
      const ws = clone(PJ.plan.weeks);
      if (ws[0].chip !== "freehit" && ws[0].chip !== "wildcard") {
        ws[0].chip = "bboost";
        PJx.timing.bbNow = { ok: true, constructed: true, weeks: ws };
      }
    }
    let p1 = null, p2 = null, whyP = "";
    try { p1 = bbFn(MCJ, PJx, undefined) || null; p2 = bbFn(MCJ, PJx, undefined) || null; } catch (e) { whyP = String(e && e.message || e); }
    assert("BB7-on-a-plan-with-a-Bench-Boost-week-(the-block's-own-or-planted)-the-pipeline's-recompute-gives-weeks-that-pass-the-same-twice",
      !whyP && weeksOk(p1) && JSON.stringify(p1) === JSON.stringify(p2) && p1.weeks.some(function (w) { return w.path === "plan" && w.gw === expectedBb.gw; }),
      whyP || (p1 ? p1.weeks.map(function (w) { return w.path + " GW" + w.gw + " ep " + w.epGain + " sim " + w.simGain + " se " + w.simSe; }).join(" · ") : "the recompute gave nothing for a plan that holds a Bench Boost week"));
    // mutations: simGain five over epGain, on the shipped block where it has weeks and on the planted recompute always; and a block the state does not produce
    const bend = function (blk) { const b = JSON.parse(JSON.stringify(blk)); b.weeks[0].simGain = b.weeks[0].epGain + 5; return b; };
    assert("BB7-mutation-simGain-planted-at-epGain-plus-five-is-caught-by-both-halves-of-the-rule",
      !!p1 && !weeksOk(bend(p1)) && !ineq(bend(p1)) && ineq(p1) && (shipped ? !dataRule(bend(shipped), fresh, dueBb) && !ineq(bend(shipped)) && ineq(shipped) : true),
      shipped ? "on the shipped block and the planted one" : "on the planted block; the shipped file holds none to bend");
    assert("BB7-mutation-a-bbSubs-block-shipped-when-none-is-due-and-none-shipped-when-one-is-are-each-caught",
      !!p1 && !dataRule(p1, fresh, false) && !dataRule(null, p1, true) && (dueBb ? !dataRule(null, fresh, dueBb) : !dataRule(p1, fresh, dueBb)), "");
    // the engine's epGain and the table's own gain (candidate score minus the plan's, GW) must agree to the printed decimal, so E never moves with the source.
    // Restated: the bbNow row and the "bbnow" candidate come together or not at all; where both exist they agree within 0.05.
    const cj = PJ.horizons && (PJ.horizons.candidates || []).filter(function (c) { return c.key === "bbnow"; })[0];
    const tg = cj && PJ.horizons.plan ? cj.score.gameweek - PJ.horizons.plan.gameweek : NaN, bw = (shipped && shipped.weeks.filter(function (w) { return w.path === "bbNow"; })[0]) || null;
    const agree = function (w, t) { return !!w && Number.isFinite(t) && Math.abs(w.epGain - t) < 0.05; };
    const pair = function (w, c, t) { return w ? !!c && agree(w, t) : !c; };
    assert("BB7-the-bbNow-row-and-the-bbnow-candidate-come-together-or-not-at-all-and-where-both-exist-the-epGain-agrees-with-the-table's-own-gain-within-0.05",
      pair(bw, cj, tg), bw || cj ? "table " + f1(tg) + " · bbSubs " + (bw ? bw.epGain : "none") + " · candidate " + (cj ? "present" : "absent") : "neither in this block: the Bench Boost is played");
    const pw = p1 ? p1.weeks[0] : null;
    assert("BB7-mutation-a-row-without-its-candidate-and-a-candidate-without-its-row-are-each-caught", !!pw && !pair(pw, null, NaN) && !pair(null, { key: "bbnow" }, 1), "");
    if (bw && cj) assert("BB7-mutation-a-planted-0.2-split-between-the-row-and-the-table-is-caught", !pair(Object.assign({}, bw, { epGain: bw.epGain + 0.2 }), cj, tg), "");
    else console.log("SKIP BB7-mutation-a-planted-0.2-split-between-the-row-and-the-table-is-caught — the agreement compares the solver's gain with the engine's, and this block holds neither (the Bench Boost is played); it applies again when a Bench Boost is in hand");
  })();

  // EX · the export button in the claude.ai viewer: the four modes the Lab tab draws, and the outcome lines
  const lab = function (dl) { return tryRender("TabLab", Object.assign({}, FIX.TabLab.props, { dl: dl })); };
  const lP = lab({ mode: "plain", msg: "" }), lV = lab({ mode: "viewer", msg: "Saved as mc_state_gw14.json." }), lN = lab({ mode: "none", msg: "" }), lU = lab(undefined);
  const hasT = function (r, id) { return r.ok && r.html.indexOf('data-testid="' + id + '"') >= 0; };
  assert("EX1-without-a-viewer-the-export-button-and-its-share-sheet-hint-are-today's",
    hasT(lP, "export-download") && /Save to Files/.test(vt(lP.html)) && !hasT(lP, "export-unavailable") && hasT(lU, "export-download") && vt(lU.html) === vt(lP.html), "");
  assert("EX2-in-a-viewer-without-the-capability-the-button-is-not-offered-and-one-line-names-Copy",
    lN.ok && !hasT(lN, "export-download") && partOf(lN.html, "export-unavailable") === "Saving a file is not available in this view. Use Copy instead." && !/Save to Files/.test(vt(lN.html)), "");
  assert("EX3-in-a-viewer-with-the-capability-the-button-stays-and-the-outcome-line-prints",
    hasT(lV, "export-download") && partOf(lV.html, "export-status") === "Saved as mc_state_gw14.json." && !hasT(lV, "export-unavailable") && !/Save to Files/.test(vt(lV.html)) && /saved through the viewer/.test(vt(lV.html)), "");
  const ET = F("exportSaveText");
  const outs = [ET({ status: "saved" }, "mc_state_gw14.json"), ET({ code: "declined", message: "no" }, "mc_state_gw14.json"), ET({ code: "rate_limited" }, "x.json"), ET({ code: "not_granted" }, "x.json"), ET({ code: "unavailable" }), ET(new Error("boom")), ET(null), ET("x"), ET({ status: "queued" })];
  assert("EX4-each-save-outcome-has-its-own-plain-line-declined-is-quiet-every-other-refusal-names-Copy",
    outs[0] === "Saved as mc_state_gw14.json." && outs[1] === "Not saved." && outs.slice(2).every(function (t) { return /could not be saved in this view.*Use Copy instead\.$/.test(t); }) && !/error|fail/i.test(outs[1]),
    outs.join(" | "));
  // mutation: the old path (no viewer) and the viewer-without-capability render are told apart
  assert("EX4-mutation-a-render-that-ignores-the-mode-is-caught", vt(lN.html) !== vt(lP.html) && vt(lV.html) !== vt(lP.html), "");

  // SV · the survivor panel while the current gameweek is played: its line is provisional and nobody is worded out for it
  { const cur = Number(LIVE.current_event), me = Number(LIVE.entry.id), from = (F("survivorProvisional") && 13) || 13;
    const evFrom = (/From GW(\d+) the lowest gameweek score after hits/.exec(fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8")) || [])[1];
    const S0 = Number(evFrom) || from, curW = Math.max(cur, S0 + 1);
    // a world in GW curW, unfinished, where the manager has the lowest score so far that week and was safe every week before it
    const world = function (finished) {
      const L = JSON.parse(JSON.stringify(LIVE)); L.current_event = curW; L.next_event = curW + 1;
      L.events.forEach(function (e) { if (e.id < curW) e.finished = true; if (e.id === curW) { e.finished = finished; e.is_current = true; } if (e.id > curW) e.finished = false; });
      const ids = [me, 21, 22, 23, 24, 25].concat((function () { const a = []; for (let i = 0; i < curW - S0; i++) a.push(31 + i); return a; })());
      L.survivor = { id: 817455, members: ids.map(function (e, i) { const gws = []; for (let g = 1; g <= curW; g++) {
        let v = 60 + 3 * i; if (e >= 31 && g === S0 + (e - 31)) v = 10;            // one sacrificial member goes out in each settled week
        if (e === me) v = g === curW ? 5 : 70;                                       // the manager: safe before, lowest in the week being played
        if (e >= 31 && g > S0 + (e - 31)) v = 60; gws.push([g, v, 0]); } return { entry: e, gws: gws }; }) };
      return L; };
    const open = function (L) { const p = {}; Object.keys(FIX.TabRivals.props).forEach(function (k) { p[k] = FIX.TabRivals.props[k]; }); p.ctx = ctxOf(L, baseState); p.ui = { mode: "full", tab: "rivals", open: { "rv-survivor": true }, reveals: {} }; return tryRender("TabRivals", p); };
    const secTxt = function (r) { if (!r.ok) return "threw " + (r.err && r.err.message); const a = r.html.indexOf('data-section="rv-survivor"'); return vt(r.html.slice(a)); };
    const rLive = open(world(false)), rDone = open(world(true)), tLive = secTxt(rLive), tDone = secTxt(rDone);
    const provLine = "GW" + curW + " is still being played, so its line is provisional until the gameweek is finished: on the scores so far 1 manager is on the lowest score, you among them.";
    const rule = function (t, html) { return t.indexOf(provLine) >= 0 && /You alive/.test(t) && !/You out/.test(t) && html.indexOf('data-testid="rv-survivor-provisional"') >= 0; };
    assert("SV1-while-the-current-gameweek-is-played-the-survivor-line-is-provisional-and-nobody-is-worded-out-for-it",
      rLive.ok && rule(tLive, rLive.html), "«" + tLive.slice(0, 420) + "»");
    assert("SV1-mutation-the-same-week-finished-is-settled-the-manager-is-out-and-no-provisional-line-prints",
      rDone.ok && !rule(tDone, rDone.html) && /You out/.test(tDone) && tDone.indexOf("provisional") < 0, "«" + tDone.slice(0, 300) + "»");
    const SPv = F("survivorProvisional");
    assert("SV2-survivorProvisional-is-total-on-junk", [null, 3, "x", {}, { current_event: "x" }, { current_event: 99 }, { current_event: 15, events: "x" }].every(function (j) { const r = SPv(j, me); return r && typeof r.text === "string" && r.text === ""; }), ""); }

  // FC6 · a forecast whose date cannot be read says so; a readable one says nothing of the kind
  { const fvw = F("forecastView"), blk = function (fv) { const r = tryRender("ForecastBlock", { fv: fv, testid: "rv-forecast" }); return r.ok ? r.html : ""; };
    const bad = withForecast(Object.assign({}, FORECAST_FIX, { dataAt: "sometime last week", at: "also not a date" })), badD = withForecast(Object.assign({}, FORECAST_FIX, { dataAt: "not a date" }));
    const hB = blk(fvw(bad, "classic")), hBD = blk(fvw(badD, "draft")), hG = blk(fvw(MCP_FORECAST, "classic"));
    const line = "The date of this forecast's data could not be read, so how old its Now column is cannot be told: read it as possibly out of date.";
    const says = function (h) { return vt(h).indexOf(line) >= 0 && h.indexOf('data-testid="rv-forecast-undated"') >= 0; };
    assert("FC6-a-forecast-whose-data-date-cannot-be-read-says-so-plainly", says(hB) && says(hBD) && fvw(bad, "classic").undated === true, "«" + vt(hB).slice(0, 200) + "»");
    assert("FC6-mutation-a-readable-date-prints-no-such-line", !says(hG) && fvw(MCP_FORECAST, "classic").undated === false, ""); }
})();

/* ---------------------------------------------------------------- 7f. 4D (4 Dec 2026): the pitch view, the season runway, the certainty range bars

   Three drawn views, each a module-level component with a text equivalent. Every rule below is a function over what the render
   drew and what the app prints beside it (the plan's week line, the df-asis panel, the week table, the "How sure" line); each
   mutation runs the SAME function on a deliberately wrong copy of what was drawn, so a rule that cannot fail is red here.
     PV1  pitch-classic names the eleven the plan prints for its first week, by line, C and V on the printed players, the bench
          in the printed order with the keeper last
     PV2  pitch-draft names the df-asis eleven and bench, no C or V
     PV3  a flagged player (status not "a", or a chance under 100) is marked with --amb or --pnk, nobody else; no Classic player
          on the Draft pitch and no Draft player on the Classic one (N3)
     RW1  plan-runway: one bar per planned week in the plan's order, heights proportional to the figure the week table prints,
          chips labelled on the right weeks
     RW2  the Play button: there, 44 wide by the .btn-ic rule, aria-pressed; not drawn under reduced motion; one timer at a time,
          cleared on pause, end and unmount (the browser half is qa/smoke.cjs V4D-*)
     SB1  sure-bar: p10, p90, mean and zero where the entry puts them on the bar's own scale, the favoured side tinted, a coin
          flip neutral with the zero line inside a band, no bar for an entry the line itself refuses
     Gates: no hex or rgb in the new rules, every colour a token, every text 11px or more, first paint unchanged in words. */
console.log("");
console.log("--- 4D · the pitch view, the season runway and the certainty range bars ---");
(function () {
  const dec = function (t) { return String(t).replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\u00AD|&shy;|&#173;/g, ""); };
  const attr = function (tg, k) { const m = new RegExp("(?:^|[\\s<])" + k + '="([^"]*)"').exec(tg || ""); return m ? dec(m[1]) : null; };
  const tag = function (html, tid) { const k = html.indexOf('data-testid="' + tid + '"'); return k < 0 ? "" : html.slice(html.lastIndexOf("<", k), html.indexOf(">", k) + 1); };
  const copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  const f1 = function (v) { return (Math.round(Number(v) * 10) / 10).toFixed(1); };
  const UI = function (tab, open, reveals) { return { mode: "full", tab: tab, open: open || {}, reveals: reveals || {} }; };
  const tabProps = function (name, ui, over) { const p = {}; Object.keys(FIX[name].props).forEach(function (k) { p[k] = FIX[name].props[k]; }); p.ui = ui; return Object.assign(p, over || {}); };
  const plainOf = function (h) { return dec(stripStyle(h).replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim(); };
  const same = function (a, b) { return a.length === b.length && a.slice().sort().join("|") === b.slice().sort().join("|"); };
  const SHORT = { wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" };
  const EN = MCP && MCP.E, PW = MCP && MCP.PLAN && MCP.PLAN.plan && Array.isArray(MCP.PLAN.plan.weeks) ? MCP.PLAN.plan.weeks : [];
  if (!assert("V4D-0-the-plan-of-record-carries-planned-weeks-and-the-first-week's-fifteen-to-draw", !!(EN && PW.length >= 2 && Array.isArray(PW[0].squad) && PW[0].squad.length === 15),
    PW.length + " planned weeks")) return;

  // ---- reading what a render drew
  const PITCH_RE = /<div class="pv-p( pv-pb)?"([^>]*)>([\s\S]*?)<span class="pv-n">([^<]*)<\/span><\/div>/g;
  const pitchOf = function (html, tid) {
    const at = html.indexOf('data-testid="' + tid + '"'); if (at < 0) return null;
    const end = html.indexOf('data-section="', at), seg = html.slice(at, end < 0 ? html.length : end), root = tag(html, tid), toks = [];
    let m; PITCH_RE.lastIndex = 0;
    while ((m = PITCH_RE.exec(seg))) toks.push({ bench: !!m[1], pid: Number(attr(m[2], "data-pid")), line: Number(attr(m[2], "data-line")), tag: attr(m[2], "data-tag") || "",
      flag: attr(m[2], "data-flag") || "", name: dec(m[4]), title: attr(m[2], "title") || "", shirt: dec(m[3].replace(/<[^>]*>/g, "")).trim() });
    return { root: root, aria: attr(root, "aria-label") || "", role: attr(root, "role"), game: attr(root, "data-game"), seg: seg, xi: toks.filter(function (t) { return !t.bench; }), bench: toks.filter(function (t) { return t.bench; }) };
  };
  const sqR = tryRender("TabSquad", tabProps("TabSquad", UI("squad", { "sq-pitch": true })));
  const plR = tryRender("TabPlan", tabProps("TabPlan", UI("plan", { "plan-solved": true }, { "pl-week": true })));
  const drR = tryRender("TabDraft", tabProps("TabDraft", UI("draft", { "df-asis": true })));
  assert("V4D-0-the-Squad-Plan-and-Draft-tabs-render-with-the-new-views-open", sqR.ok && plR.ok && drR.ok, [sqR, plR, drR].map(function (r) { return r.ok ? "ok" : String(r.err && r.err.message); }).join(" · "));
  if (!(sqR.ok && plR.ok && drR.ok)) return;
  const pcls = pitchOf(sqR.html, "pitch-classic"), pdr = pitchOf(drR.html, "pitch-draft");
  assert("V4D-0-each-pitch-is-drawn-in-its-own-tab-and-names-its-game-in-its-text-equivalent",
    !!pcls && !!pdr && pcls.role === "img" && pdr.role === "img" && pcls.game === "classic" && pdr.game === "draft" && /^Classic GW\d+ under the plan/.test(pcls.aria) && /^Draft as is, no signings/.test(pdr.aria) &&
      sqR.html.indexOf('data-testid="pitch-draft"') < 0 && drR.html.indexOf('data-testid="pitch-classic"') < 0,
    pcls ? "classic «" + pcls.aria.slice(0, 80) + "» draft «" + (pdr ? pdr.aria.slice(0, 60) : "none") + "»" : "no pitch-classic in the Squad tab");
  if (!pcls || !pdr) return;

  // ---- PV1 · the Classic pitch against the plan's own first-week line
  const wkLine = dec((/data-testid="plan-week-xi">([^<]*)</.exec(plR.html) || [])[1] || "");
  const printedOf = function (t) {
    const m = /^GW(\d+)\b.*? eleven (\d)-(\d)-(\d): (.*?)\. (?:Triple )?Captain (.+?), vice (.+?)\. Bench in order: (.*)$/.exec(t);
    return m ? { gw: Number(m[1]), groups: m[5].split("; ").map(function (g) { return g.split(", "); }), cap: m[6], vice: m[7], bench: m[8] } : null;
  };
  const pr0 = printedOf(wkLine);
  const pvRule = function (P, pr) {
    const bad = [];
    if (!P || !pr) return ["no pitch or no printed line"];
    const byLine = [1, 2, 3, 4].map(function (k) { return P.xi.filter(function (t) { return t.line === k; }).map(function (t) { return t.name; }); });
    if (P.xi.length !== 11) bad.push("eleven expected, " + P.xi.length + " drawn");
    if (pr.groups.length !== 4) bad.push("the printed line has " + pr.groups.length + " lines");
    pr.groups.forEach(function (g, i) { if (!same(g, byLine[i] || [])) bad.push("line " + (i + 1) + " printed «" + g.join(", ") + "» drawn «" + (byLine[i] || []).join(", ") + "»"); });
    const caps = P.xi.filter(function (t) { return t.tag === "C"; }).map(function (t) { return t.name; }), vices = P.xi.filter(function (t) { return t.tag === "V"; }).map(function (t) { return t.name; });
    if (caps.join("|") !== pr.cap) bad.push("captain drawn «" + caps.join("|") + "» printed «" + pr.cap + "»");
    if (vices.join("|") !== pr.vice) bad.push("vice drawn «" + vices.join("|") + "» printed «" + pr.vice + "»");
    if (P.bench.some(function (t) { return t.tag; })) bad.push("a bench player carries C or V");
    const outf = P.bench.filter(function (t) { return t.line !== 1; }).map(function (t) { return t.name; }), gks = P.bench.filter(function (t) { return t.line === 1; }).map(function (t) { return t.name; });
    const want = outf.map(function (n, i) { return (i + 1) + " " + n; }).join(", ") + (gks.length ? "; keeper " + gks[0] : "");
    if (pr.bench.indexOf(want) !== 0) bad.push("bench drawn «" + want + "» printed «" + pr.bench.slice(0, 120) + "»");
    if (gks.length !== 1 || P.bench[P.bench.length - 1].line !== 1) bad.push("the keeper is not the last bench place");
    return bad;
  };
  const b1 = pvRule(pcls, pr0);
  assert("PV1-pitch-classic-names-the-eleven-the-plan-prints-for-its-first-week-by-line-with-C-and-V-and-the-bench-in-the-printed-order-keeper-last",
    !!pr0 && pr0.gw === PW[0].gw && b1.length === 0 && pcls.xi.length === 11 && pcls.bench.length >= 3,
    (b1.join("; ") || "ok") + " · line «" + wkLine.slice(0, 150) + "»");
  const mSwap = copy(pcls); { const t = mSwap.bench[0]; mSwap.bench[0] = mSwap.bench[1]; mSwap.bench[1] = t; }
  const mCap = copy(pcls); { const c = mCap.xi.filter(function (t) { return t.tag === "C"; })[0], o = mCap.xi.filter(function (t) { return !t.tag && t.line !== 1; })[0]; c.tag = ""; o.tag = "C"; }
  assert("PV1-mutation-two-bench-places-swapped-and-a-captain-moved-are-both-caught", pvRule(mSwap, pr0).length > 0 && pvRule(mCap, pr0).length > 0,
    "swap " + pvRule(mSwap, pr0).length + " violations, captain " + pvRule(mCap, pr0).length);
  const mKeeper = copy(pcls); { const k = mKeeper.bench.pop(); mKeeper.bench.unshift(k); }
  assert("PV1-mutation-the-keeper-moved-to-the-front-of-the-bench-is-caught", pvRule(mKeeper, pr0).length > 0, "");
  assert("PV1-one-captain-one-vice-and-the-text-equivalent-names-them-and-every-eleven-name",
    pcls.xi.filter(function (t) { return t.tag === "C"; }).length === 1 && pcls.xi.filter(function (t) { return t.tag === "V"; }).length === 1 &&
      pcls.xi.every(function (t) { return pcls.aria.indexOf(t.name) >= 0; }) && pcls.aria.indexOf("Captain " + pr0.cap) >= 0 && pcls.aria.indexOf("vice " + pr0.vice) >= 0 && /Bench in order:/.test(pcls.aria),
    pcls.aria.slice(0, 200));

  // ---- PV2 · the Draft pitch against the df-asis panel
  const dsec = (function () { const a = drR.html.indexOf('data-section="df-asis"'), b = drR.html.indexOf('data-section="', a + 10); return drR.html.slice(a, b < 0 ? drR.html.length : b); })();
  const kvOf = function (html, key) { const m = new RegExp('<span class="k">' + key + '[^<]*</span><span class="v[^"]*">([^<]*)</span>').exec(html); return m ? dec(m[1]) : null; };
  const printedD = { xi: (kvOf(dsec, "Starting eleven \\([0-9-]+\\)") || "").split(", "), bench: (kvOf(dsec, "Bench, in order") || "").split(", ") };
  const pdRule = function (P, pr) {
    const bad = [];
    if (!P || !pr || pr.xi.length !== 11) return ["no pitch or no printed eleven (" + (pr ? pr.xi.length : "none") + ")"];
    if (P.xi.length !== 11 || !same(P.xi.map(function (t) { return t.name; }), pr.xi)) bad.push("eleven drawn «" + P.xi.map(function (t) { return t.name; }).join(", ") + "» printed «" + pr.xi.join(", ") + "»");
    if (P.bench.map(function (t) { return t.name; }).join(", ") !== pr.bench.join(", ")) bad.push("bench drawn «" + P.bench.map(function (t) { return t.name; }).join(", ") + "» printed «" + pr.bench.join(", ") + "»");
    if (P.xi.concat(P.bench).some(function (t) { return t.tag; }) || /pv-t"/.test(P.seg)) bad.push("a C or V on the Draft pitch");
    return bad;
  };
  const b2 = pdRule(pdr, printedD);
  assert("PV2-pitch-draft-names-exactly-the-df-asis-eleven-and-bench-and-has-no-captain-or-vice", b2.length === 0 && pdr.xi.length === 11 && pdr.bench.length >= 1,
    (b2.join("; ") || "ok") + " · eleven «" + printedD.xi.join(", ") + "» bench «" + printedD.bench.join(", ") + "»");
  const dSwap = copy(pdr); { const t = dSwap.bench[0]; dSwap.bench[0] = dSwap.bench[dSwap.bench.length - 1]; dSwap.bench[dSwap.bench.length - 1] = t; }
  const dCap = copy(pdr); dCap.xi[3].tag = "C";
  const dOut = copy(pdr); dOut.xi[0].name = "Somebody Else";
  assert("PV2-mutation-a-swapped-bench-a-captain-on-the-Draft-pitch-and-a-wrong-name-are-each-caught", pdRule(dSwap, printedD).length > 0 && pdRule(dCap, printedD).length > 0 && pdRule(dOut, printedD).length > 0,
    pdRule(dSwap, printedD).length + "/" + pdRule(dCap, printedD).length + "/" + pdRule(dOut, printedD).length);

  // ---- PV3 · flags, and the two games kept apart
  const flagWant = function (st, cop) {
    const c = cop === undefined ? null : cop;
    if (!(st !== "a" || (c !== null && c < 100))) return "";
    return c === 0 || ["i", "s", "u", "n"].indexOf(st) >= 0 ? "pnk" : "amb";
  };
  const flagRule = function (P, wantOf) {
    const bad = [];
    P.xi.concat(P.bench).forEach(function (t) {
      const w = wantOf(t.pid);
      if (t.flag !== w) bad.push(t.name + " drawn «" + t.flag + "» wanted «" + w + "»");
      if (!!t.flag !== (t.title.indexOf(" · doubtful") >= 0 || t.title.indexOf(" · injured") >= 0 || t.title.indexOf(" · suspended") >= 0 || t.title.indexOf(" · unavailable") >= 0 || t.title.indexOf(" · not in the squad") >= 0 || t.title.indexOf(" · out") >= 0)) bad.push(t.name + " flag and title disagree");
    });
    return bad;
  };
  // Classic: a world with a doubt (d, 75) on one starter and an injury (i, 0) on the first bench place of the first week
  (function () {
    const w0 = PW[0], idA = w0.xi.filter(function (id) { return id !== w0.cap && id !== w0.vice && EN.P[id] && EN.P[id].p !== 1; })[4], idB = w0.bench[0];
    const MCx = copy(MCP.MC);
    MCx.players.forEach(function (p) { if (p.id === idA) { p.st = "d"; p.cop = 75; } if (p.id === idB) { p.st = "i"; p.cop = 0; } });
    const Ex = MCB.MCEngine.create(MCx), mcx = { MC: MCx, PLAN: F("c1PlanArmbands")(MCB.PLAN, Ex), PRE: MCP.PRE, E: Ex };
    const r = tryRender("TabSquad", tabProps("TabSquad", UI("squad", { "sq-pitch": true }), { mc: mcx }));
    const P = r.ok ? pitchOf(r.html, "pitch-classic") : null;
    const wantOf = function (id) { const q = Ex.P[id]; return q ? flagWant(q.st, q.cop) : "?"; };
    const bad = P ? flagRule(P, wantOf) : ["no pitch"];
    const tA = P ? P.xi.concat(P.bench).filter(function (t) { return t.pid === idA; })[0] : null, tB = P ? P.xi.concat(P.bench).filter(function (t) { return t.pid === idB; })[0] : null;
    assert("PV3-Classic-flagged-players-are-marked-amber-for-a-doubt-pink-for-an-absence-and-nobody-else-is",
      !!P && bad.length === 0 && !!tA && !!tB && tA.flag === "amb" && tB.flag === "pnk" && P.xi.concat(P.bench).filter(function (t) { return t.flag; }).length >= 2 && /Flagged: /.test(P.aria),
      (bad.join("; ") || "ok") + " · doubt " + (tA ? tA.flag : "not drawn") + ", injury " + (tB ? tB.flag : "not drawn"));
    if (P) {
      const mOn = copy(P); mOn.xi.concat(mOn.bench).filter(function (t) { return !t.flag; })[0].flag = "amb";
      const mOff = copy(P); mOff.xi.concat(mOff.bench).filter(function (t) { return t.flag; })[0].flag = "";
      assert("PV3-mutation-an-unflagged-player-marked-and-a-flagged-one-left-unmarked-are-each-caught", flagRule(mOn, wantOf).length > 0 && flagRule(mOff, wantOf).length > 0, "");
    }
  })();
  // Draft: an injury and a doubt on the roster's own players, read from the same elements the panel prints
  (function () {
    const ids = pdr.xi.concat(pdr.bench).map(function (t) { return t.pid; });
    const L = copy(LIVE);
    L.elements.forEach(function (e) { if (e.id === ids[2]) { e.status = "i"; e.chance = 0; e.news = "Out"; } if (e.id === ids[ids.length - 2]) { e.status = "d"; e.chance = 50; e.news = "Doubt"; } });
    const c2 = ctxOf(L, baseState), r = tryRender("TabDraft", tabProps("TabDraft", UI("draft", { "df-asis": true }), { ctx: c2 }));
    const P = r.ok ? pitchOf(r.html, "pitch-draft") : null;
    const wantOf = function (id) { const el = c2.els[id]; return el ? flagWant(el.status, el.chance === undefined ? el.chance_of_playing_next_round : el.chance) : "?"; };
    const bad = P ? flagRule(P, wantOf) : ["no pitch"];
    const mine = P ? P.xi.concat(P.bench).filter(function (t) { return t.flag; }) : [];
    assert("PV3-Draft-flagged-players-are-marked-by-the-same-rule-and-nobody-else-is", !!P && bad.length === 0 && mine.length >= 2 && mine.some(function (t) { return t.flag === "pnk"; }) && mine.some(function (t) { return t.flag === "amb"; }),
      (bad.join("; ") || "ok") + " · " + mine.map(function (t) { return t.name + ":" + t.flag; }).join(","));
  })();
  // N3: the two pitches draw two different squads and never each other's players
  {
    const CL = PW[0].squad.slice(), v = F("asIsDraft")(F("draftRoster")(baseState, CTX).codes, CTX, MCP), DR = v && v.ok ? v.xi.concat(v.bench) : [];
    const onC = pcls.xi.concat(pcls.bench).map(function (t) { return t.pid; }), onD = pdr.xi.concat(pdr.bench).map(function (t) { return t.pid; });
    const sepRule = function (c, d) {
      const bad = [];
      c.forEach(function (id) { if (CL.indexOf(id) < 0) bad.push("Classic pitch holds " + id + ", not in the first week's fifteen"); if (DR.indexOf(id) >= 0 && CL.indexOf(id) < 0) bad.push(id + " is a Draft player on the Classic pitch"); });
      d.forEach(function (id) { if (DR.indexOf(id) < 0) bad.push("Draft pitch holds " + id + ", not on the roster"); if (CL.indexOf(id) >= 0 && DR.indexOf(id) < 0) bad.push(id + " is a Classic player on the Draft pitch"); });
      return bad;
    };
    const onlyC = CL.filter(function (id) { return DR.indexOf(id) < 0; }), onlyD = DR.filter(function (id) { return CL.indexOf(id) < 0; });
    assert("PV3-N3-no-Classic-player-is-on-the-Draft-pitch-and-no-Draft-player-on-the-Classic-one", sepRule(onC, onD).length === 0 && onC.length === 15 && onD.length === DR.length && onD.length >= 11,
      (sepRule(onC, onD).join("; ") || "ok") + " · " + onC.length + " on the Classic pitch, " + onD.length + " on the Draft one; owned in one game only: " + onlyC.length + " Classic, " + onlyD.length + " Draft");
    const injD = onlyC.length ? onD.concat([onlyC[0]]) : onD.concat([-1]), injC = onlyD.length ? onC.concat([onlyD[0]]) : onC.concat([-1]);
    assert("PV3-N3-mutation-a-Classic-only-player-on-the-Draft-pitch-and-a-Draft-only-player-on-the-Classic-one-are-each-caught", sepRule(onC, injD).length > 0 && sepRule(injC, onD).length > 0, "");
  }

  // ---- RW1 · the runway against the plan and the week table
  const rwSeg = (function () { const a = plR.html.indexOf('data-testid="plan-runway"'), b = plR.html.indexOf('data-testid="plan-week-table"', a); return a < 0 ? "" : plR.html.slice(a, b < 0 ? plR.html.length : b); })();
  const tblSeg = (function () { const a = plR.html.indexOf('data-testid="plan-week-table"'); return a < 0 ? "" : plR.html.slice(a, a + 40000); })();
  const BAR_RE = /<g class="rw-bar ([^"]*)" data-gw="(\d+)" data-ep="([^"]*)" data-h="([^"]*)"( data-chip="([A-Z]+)")?>([\s\S]*?)<\/g>/g;
  const barsOf = function (seg) {
    const out = []; let m; BAR_RE.lastIndex = 0;
    while ((m = BAR_RE.exec(seg))) {
      const fr = /<rect class="rw-f" x="([^"]*)" y="([^"]*)" width="([^"]*)" height="([^"]*)"/.exec(m[7]), ch = /<text class="rw-ch"[^>]*>([A-Z]+)<\/text>/.exec(m[7]);
      out.push({ cls: m[1], gw: Number(m[2]), ep: m[3], h: Number(m[4]), rectH: fr ? Number(fr[4]) : NaN, chip: m[6] || "", label: ch ? ch[1] : "" });
    }
    return out;
  };
  const bars = barsOf(rwSeg);
  const tableXp = (function () { const a = tblSeg.indexOf("</span></div>"); return (tblSeg.match(/<span class="rt">(-?[0-9.]+)<\/span>/g) || []).map(function (s) { return /([-0-9.]+)/.exec(s)[1]; }); })();
  const rwRule = function (B) {
    const bad = [];
    if (B.length !== PW.length) bad.push(B.length + " bars for " + PW.length + " planned weeks");
    const top = Math.max.apply(null, B.map(function (b) { return b.rectH; })), maxEp = Math.max.apply(null, PW.map(function (x) { return Number(f1(x.epNet)); }));
    PW.forEach(function (x, i) {
      const b = B[i]; if (!b) return;
      const ep = f1(x.epNet);
      if (b.gw !== x.gw) bad.push("bar " + i + " is GW" + b.gw + ", the plan's is GW" + x.gw);
      if (b.ep !== ep) bad.push("GW" + x.gw + " figure " + b.ep + " vs " + ep);
      if (!(Math.abs(b.rectH - Number(ep) * top / maxEp) <= 1)) bad.push("GW" + x.gw + " height " + b.rectH + " vs " + (Number(ep) * top / maxEp).toFixed(2));
      if (Math.abs(b.h - b.rectH) > 0.01) bad.push("GW" + x.gw + " data-h and the drawn height differ");
      const chip = SHORT[x.chip] || "";
      if (b.chip !== chip || b.label !== chip) bad.push("GW" + x.gw + " chip drawn «" + b.chip + "/" + b.label + "» wanted «" + chip + "»");
      if (chip && b.cls.indexOf("rw-c-" + chip) < 0) bad.push("GW" + x.gw + " not coloured as " + chip);
      if (tableXp[i] !== undefined && tableXp[i] !== ep) bad.push("GW" + x.gw + " the week table prints " + tableXp[i]);
    });
    return bad;
  };
  const rb = rwRule(bars);
  assert("RW1-plan-runway-has-one-bar-per-planned-week-heights-proportional-to-the-printed-figure-within-1px-and-chips-labelled-and-coloured-on-the-right-weeks",
    rb.length === 0 && bars.length === PW.length && bars[0].gw === PW[0].gw && PW.some(function (x) { return !!SHORT[x.chip]; }) && tableXp.length >= PW.length,
    (rb.join("; ") || "ok") + " · " + bars.map(function (b) { return "GW" + b.gw + " " + b.ep + " h" + b.rectH + (b.chip ? " " + b.chip : ""); }).join(", "));
  /* 11 Dec 2026 (E-238). RW1 went red on GW18's figure: the bar's own figure read "62" where the week table prints "62.0", because the
     runway carried the rounded number and wrote it raw while the table wrote the formatted text. The app now has one
     formatter for both (xpFig). Whether a week's figure is a whole number is the week's luck, so one is planted here on
     every run: a week moved to 62.04 must read "62.0" on its bar, in the table, in the runway's text equivalent and from
     xpFig itself. The mutation is the old raw number. */
  {
    /* 29 Dec 2026 (E-286): the week is the second where the plan has one and the only week where it has not. The GW18 plan is two
       weeks long (GW18, then the wildcard in GW19) and the GW19 plan will be one. */
    const wi0 = Math.min(1, MCP.PLAN.plan.weeks.length - 1);
    const PW0 = copy(MCP.PLAN); PW0.plan.weeks[wi0].epNet = 62.04; PW0.plan.weeks[wi0].ep = 62.04;
    const rW0 = tryRender("TabPlan", tabProps("TabPlan", UI("plan", { "plan-solved": true }, { "pl-week": true }), { mc: Object.assign({}, MCP, { PLAN: PW0 }) }));
    const hW0 = rW0.ok ? rW0.html : "", a0 = hW0.indexOf('data-testid="plan-runway"'), t0 = hW0.indexOf('data-testid="plan-week-table"', a0);
    const b0 = a0 < 0 ? [] : barsOf(hW0.slice(a0, t0 < 0 ? hW0.length : t0)), bar = b0.filter(function (b) { return b.gw === PW0.plan.weeks[wi0].gw; })[0];
    const tbl0 = t0 < 0 ? [] : (hW0.slice(t0, t0 + 40000).match(/<span class="rt">(-?[0-9.]+)<\/span>/g) || []).map(function (x) { return /([-0-9.]+)/.exec(x)[1]; });
    const lab0 = attr((/<svg class="rw-svg"[^>]*>/.exec(hW0) || [""])[0], "aria-label") || "";
    const whole = function (fig) { return fig === "62.0" && tbl0[wi0] === fig && lab0.indexOf("GW" + PW0.plan.weeks[wi0].gw + " " + fig) >= 0; };
    assert("RW1-a-week-whose-figure-is-a-whole-number-reads-the-same-on-its-bar-in-the-week-table-and-in-the-text-equivalent",
      !!bar && whole(bar.ep) && F("xpFig")(62.04) === "62.0" && F("xpFig")(62) === "62.0" && F("xpFig")(NaN) === "—", (bar ? "bar «" + bar.ep + "»" : "no bar") + " · table «" + tbl0[wi0] + "»");
    assert("RW1-mutation-the-raw-number-on-the-bar-is-caught", !whole(String(Number((62.04).toFixed(1)))), "«" + String(Number((62.04).toFixed(1))) + "»");
  }
  /* 29 Dec 2026 (E-286): the two bars swapped were the first and the third, and a two-week plan has no third: the suite stopped here
     on the GW18 block. They are now the tallest and the shortest of the bars there are (so the swap always moves a height); a plan
     of one week, or of weeks drawn to the same height, has its one height halved instead. */
  const hSwap = copy(bars); { const by = hSwap.slice().sort(function (a, b) { return a.rectH - b.rectH; }), lo = by[0], hi = by[by.length - 1];
    if (hSwap.length >= 2 && hi.rectH - lo.rectH > 2) { const t = lo.rectH; lo.rectH = hi.rectH; hi.rectH = t; lo.h = lo.rectH; hi.h = hi.rectH; }
    else { hSwap[0].rectH = hSwap[0].rectH / 2; } }   // one bar (29 Dec 2026, E-291): the drawn height halved and data-h left as it was; moved with it, the rule had nothing to find
  const chipOff = copy(bars); chipOff.filter(function (b) { return b.chip; })[0].label = "";
  const chipOther = copy(bars); { const c = chipOther.filter(function (b) { return b.chip; })[0]; c.chip = c.chip === "BB" ? "FH" : "BB"; c.label = c.chip; }
  assert("RW1-mutation-two-weeks'-heights-swapped-a-missing-chip-label-and-a-chip-on-the-wrong-colour-are-each-caught",
    rwRule(hSwap).length > 0 && rwRule(chipOff).length > 0 && rwRule(chipOther).length > 0, rwRule(hSwap).length + "/" + rwRule(chipOff).length + "/" + rwRule(chipOther).length);
  const rwSvg = (/<svg class="rw-svg"[^>]*>/.exec(rwSeg) || [""])[0];
  assert("RW1-the-runway's-text-equivalent-gives-every-week's-figure-captain-and-chip-and-is-Classic-only",
    attr(rwSvg, "role") === "img" && PW.every(function (x) { return (attr(rwSvg, "aria-label") || "").indexOf("GW" + x.gw + " " + f1(x.epNet)) >= 0; }) && /^Season runway, Classic:/.test(attr(rwSvg, "aria-label") || "") && /data-game="classic"/.test(rwSeg),
    (attr(rwSvg, "aria-label") || "").slice(0, 200));

  // ---- RW3 · a list the geometry refuses (a week's figure past 1000) drops the runway, never the Plan tab (v46 review)
  {
    const PB = copy(MCP.PLAN); PB.plan.weeks[Math.min(1, PB.plan.weeks.length - 1)].epNet = 5000; PB.plan.weeks[Math.min(1, PB.plan.weeks.length - 1)].ep = 5000;
    const mcB = Object.assign({}, MCP, { PLAN: PB });
    const svB = F("solvedPlanView")(mcB, Number(CTX.now), { locked: false, overrides: 0 }), gB = svB && svB.runway ? F("runwayGeom")(svB.runway) : { ok: true };
    const alone = svB && svB.runway ? tryRender("SeasonRunway", { weeks: svB.runway }) : { ok: true };
    const tabB = tryRender("TabPlan", tabProps("TabPlan", UI("plan", { "plan-solved": true }, { "pl-week": true }), { mc: mcB }));
    assert("RW3-a-runway-list-the-geometry-refuses-drops-the-runway-and-the-Plan-tab-still-renders-its-week-table",
      gB.ok === false && alone.ok === false && tabB.ok && tabB.html.indexOf('data-testid="plan-runway"') < 0 && tabB.html.indexOf('data-testid="plan-week-table"') >= 0,
      "geometry " + gB.ok + ", the runway alone " + (alone.ok ? "rendered" : "refused") + ", the tab " + (tabB.ok ? "rendered" : String(tabB.err && tabB.err.message)));
  }

  // ---- RW2 · Play
  const SR = F("SeasonRunway") ? { weeks: F("solvedPlanView")(MCP, Number(CTX.now), { locked: false, overrides: 0 }).runway } : null;
  const rPlay = tryRender("SeasonRunway", SR), playTag = rPlay.ok ? tag(rPlay.html, "plan-runway-play") : "";
  const cssPlay = /\.btn-ic\{width:44px;min-height:44px/.test(SRC) && /\.btn-sm\{min-height:32px/.test(SRC);
  assert("RW2-the-Play-button-exists-is-a-btn-ic-which-the-stylesheet-makes-44-by-44-and-starts-unpressed",
    rPlay.ok && /class="btn-sm btn-ic rw-play"/.test(playTag) && attr(playTag, "aria-pressed") === "false" && !!attr(playTag, "aria-label") && cssPlay && rPlay.html.indexOf('data-testid="plan-runway-now"') >= 0,
    playTag + " · rule " + cssPlay);
  let redOk = false, redDetail = "", propOk = false;
  {
    const saveW = global.window;
    try {
      global.window = Object.assign({}, saveW, { matchMedia: function (q) { return { matches: /prefers-reduced-motion: reduce/.test(q), addEventListener: noop, removeEventListener: noop }; } });
      const r = tryRender("SeasonRunway", SR);
      redOk = r.ok && r.html.indexOf('data-testid="plan-runway-play"') < 0 && r.html.indexOf('data-testid="plan-runway-now"') < 0 && barsOf(r.html).length === PW.length && !/rw-on|rw-off/.test(r.html);
      redDetail = r.ok ? "play " + (r.html.indexOf("plan-runway-play") >= 0) + ", bars " + barsOf(r.html).length : String(r.err && r.err.message);
      global.window = Object.assign({}, saveW, { matchMedia: function (q) { return { matches: false, addEventListener: noop, removeEventListener: noop }; } });
      const r2 = tryRender("SeasonRunway", SR);
      redOk = redOk && r2.ok && r2.html.indexOf('data-testid="plan-runway-play"') >= 0;
    } finally { global.window = saveW; }
    const rp = tryRender("SeasonRunway", Object.assign({}, SR, { reduced: true }));
    propOk = rp.ok && rp.html.indexOf('data-testid="plan-runway-play"') < 0 && barsOf(rp.html).length === PW.length;
  }
  assert("RW2-under-a-reduced-motion-render-the-Play-button-and-the-moving-line-are-absent-and-every-week-is-drawn-static-and-unhighlighted", redOk && propOk, redDetail + " · prop " + propOk);
  const srBody = (function () { const a = SRC.indexOf("function SeasonRunway(props) {"), b = SRC.indexOf("\n}\n", a); return a < 0 ? "" : SRC.slice(a, b); })();
  const effBody = srBody.slice(srBody.indexOf("React.useEffect"), srBody.indexOf("const toggle"));
  assert("RW2-the-runway-keeps-one-timeout-at-a-time-clears-it-in-the-effect's-cleanup-and-never-starts-an-interval",
    /setTimeout\(/.test(effBody) && /return function \(\) \{ clearTimeout\(t\); \}/.test(effBody) && !/setInterval/.test(srBody) && (srBody.match(/setTimeout\(/g) || []).length === 1 && /600\)/.test(effBody),
    "setTimeout " + (srBody.match(/setTimeout\(/g) || []).length + ", cleanup " + /clearTimeout\(t\)/.test(effBody));
  assert("RW2-the-stylesheet-carries-the-static-twin-for-reduced-motion-and-the-new-rules-add-no-animation-or-transition",
    /@media \(prefers-reduced-motion: reduce\)\{ \.rw-play,\.rw-now\{display:none\}/.test(SRC) && (function () {
      const a = SRC.indexOf("/* 4D · the three drawn views"), b = SRC.indexOf("/* 4D — END */", a), css = SRC.slice(a, b); return css.length > 500 && !/transition|animation|@keyframes/.test(css.replace(/no transition or animation/g, ""));
    })(), "");

  // ---- SB1 · the range bars
  const entries = []; Object.keys(CERT_FIX ? CERT_FIX.entries : {}).forEach(function (k) { entries.push({ id: k, e: CERT_FIX.entries[k] }); });
  try { const sh = MCP.PRE && MCP.PRE.certainty && MCP.PRE.certainty.entries; if (sh) Object.keys(sh).forEach(function (k) { if (F("certaintyValid")(sh[k], k)) entries.push({ id: "shipped " + k, e: sh[k] }); }); } catch (e) { /* the fixtures stand */ }
  const lineHtml = function (e) { const r = tryRender("CertaintyLine", { entry: e, testid: "ce-x" }); return r.ok ? r.html : ""; };
  const sbRule = function (html, e) {
    const bad = [], svg = tag(html, "sure-bar");
    if (!svg) return ["no bar"];
    /* v46 review: the bar is drawn from the figures the line prints (rounded to whole points, in the named option's direction)
       on a stepped scale (the smallest of 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000 at or above the larger end), labelled
       under the bar as −S, 0 and +S; restated here from the rule, not read from the source. */
    const W = Number(attr(svg, "width")), zero = W / 2, flip = e.favours === "b", r0 = function (v) { return Math.round(v) || 0; };
    const lo = r0(flip ? -e.p90 : e.p10), hi = r0(flip ? -e.p10 : e.p90), mean = r0(flip ? -e.mean : e.mean);
    const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000], big = Math.max(Math.abs(lo), Math.abs(hi), 1);
    const span = STEPS.filter(function (s) { return big <= s; })[0] || Math.ceil(big / 1000) * 1000, px = function (v) { return zero + Math.max(-span, Math.min(span, v)) / span * (W / 2 - 8); };
    const labs = []; { const seg = html.slice(html.indexOf(svg), html.indexOf("</svg>", html.indexOf(svg))); let m; const re = /<text class="sb-l"[^>]*>([^<]*)<\/text>/g; while ((m = re.exec(seg))) labs.push(dec(m[1])); }
    if (labs.join("|") !== "−" + span + "|0|+" + span) bad.push("scale labels " + labs.join(",") + " vs −" + span + ",0,+" + span);
    const rr = /<rect class="sb-r" x="([^"]*)" y="[^"]*" width="([^"]*)"/.exec(html), mc = /<circle class="sb-m" cx="([^"]*)"/.exec(html), zl = /<line class="sb-z" x1="([^"]*)"/.exec(html);
    // a range narrower than 2px is drawn 2px wide around its middle, so a printed "0 to 0" is still seen
    const thin = px(hi) - px(lo) < 2, eLo = thin ? (px(lo) + px(hi)) / 2 - 1 : px(lo), eHi = thin ? (px(lo) + px(hi)) / 2 + 1 : px(hi);
    if (!rr || Math.abs(Number(rr[1]) - eLo) > 0.5) bad.push("p10 end " + (rr ? rr[1] : "none") + " vs " + eLo.toFixed(2));
    if (!rr || Math.abs(Number(rr[1]) + Number(rr[2]) - eHi) > 0.5) bad.push("p90 end " + (rr ? (Number(rr[1]) + Number(rr[2])).toFixed(2) : "none") + " vs " + eHi.toFixed(2));
    if ((attr(svg, "aria-label") || "").indexOf("the scale runs from −" + span + " to +" + span + ".") < 0) bad.push("the text equivalent's scale is not the bar's (" + span + ")");
    if (!mc || Math.abs(Number(mc[1]) - px(mean)) > 0.5) bad.push("mean " + (mc ? mc[1] : "none") + " vs " + px(mean).toFixed(2));
    if (!zl || Math.abs(Number(zl[1]) - zero) > 0.5) bad.push("zero line");
    const coin = /\(a coin flip\)/.test(plainOf(html)), fav = /<rect class="sb-f" x="([^"]*)"/.exec(html), oth = /<rect class="sb-o" x="([^"]*)"/.exec(html), band = /<rect class="sb-band" x="([^"]*)" y="0" width="([^"]*)"/.exec(html);
    if (coin) {
      if (fav || oth) bad.push("a coin flip is tinted green or pink");
      if (/class="sb-rr"|class="sb-rl"/.test(html)) bad.push("a coin flip carries a green or pink range part");
      if (!band || !(Number(band[1]) < zero && Number(band[1]) + Number(band[2]) > zero)) bad.push("the zero line is not inside the neutral band");
    } else {
      if (!fav || !oth || band) bad.push("a call is not tinted on both sides, or carries the band");
      else { if (Number(fav[1]) < zero - 0.5) bad.push("the favoured tint is left of zero"); if (Number(oth[1]) > 0.5) bad.push("the other tint is not the left half"); }
      // the range itself is green right of zero (where the named option is ahead) and pink left of it
      const rr = /<rect class="sb-rr" x="([^"]*)" y="[^"]*" width="([^"]*)"/.exec(html), rl = /<rect class="sb-rl" x="([^"]*)" y="[^"]*" width="([^"]*)"/.exec(html);
      // present or absent by the printed figures (points), positions within half a pixel
      if (hi > 0) { if (!rr || Math.abs(Number(rr[1]) - Math.max(px(lo), zero)) > 0.5 || Math.abs(Number(rr[1]) + Number(rr[2]) - px(hi)) > 0.5) bad.push("the green part of the range"); } else if (rr) bad.push("a green part with no range right of zero");
      if (lo < 0) { if (!rl || Math.abs(Number(rl[1]) - px(lo)) > 0.5 || Math.abs(Number(rl[1]) + Number(rl[2]) - Math.min(px(hi), zero)) > 0.5) bad.push("the pink part of the range"); } else if (rl) bad.push("a pink part with no range left of zero");
    }
    const opt = flip ? e.b : e.a;
    if ((attr(svg, "aria-label") || "").indexOf("Margin of " + opt + " over ") !== 0) bad.push("the bar's text equivalent does not open on the named option «" + opt + "»");
    if (attr(svg, "data-favours") !== e.favours) bad.push("data-favours");
    if (plainOf(html).indexOf(opt) < 0) bad.push("the line does not name «" + opt + "»");
    return bad;
  };
  const sbBad = []; let sbCoin = 0, sbCall = 0, sbB = 0;
  entries.forEach(function (x) { const h = lineHtml(x.e), b = sbRule(h, x.e); if (/\(a coin flip\)/.test(plainOf(h))) sbCoin++; else sbCall++; if (x.e.favours === "b") sbB++; if (b.length) sbBad.push(x.id + ": " + b.join(", ")); });
  assert("SB1-every-rendered-certainty-line-carries-a-bar-whose-p10-p90-mean-and-zero-match-its-entry-within-half-a-pixel-on-its-own-scale-and-whose-favoured-side-matches-favours",
    entries.length >= 9 && sbBad.length === 0 && sbCoin > 0 && sbCall > 0 && sbB > 0, sbBad.slice(0, 3).join(" | ") + " · " + entries.length + " entries (" + sbCoin + " coin flips, " + sbCall + " calls, " + sbB + " favouring the second option)");
  /* Restated 16 Dec 2026 (E-250, E-237's rule: a mutation is never asserted where it cannot bite). Swapping p10 and p90 changes
     nothing on an entry whose range has no width, and the 16 Dec block carried one (Wildcard 1 GW19 against the plan of record,
     which that week was the same plan: E-251 now keeps such a path out of the entries). The swap is held on every entry with a
     range, there must be some, and a planted entry with no width shows the swap is silent there and nowhere else. */
  const ranged = entries.filter(function (x) { return x.e.p10 !== x.e.p90; });
  const swapped = ranged.length >= 9 && ranged.every(function (x) { return sbRule(lineHtml(x.e), Object.assign({}, x.e, { p10: x.e.p90, p90: x.e.p10 })).length > 0; });
  { /* E-252, restated after the third review: this held a planted flat entry against the definition of "flat", which cannot fail, and gave it
       a word that is not one of the five stored. The planted entry is now drawn: its bar passes the rule, the swap leaves that bar as it is
       (so the swap is silent there and only there), and on every entry with a range the swap is caught. */
    const swapOf = function (e) { return Object.assign({}, e, { p10: e.p90, p90: e.p10 }); };
    const flat = Object.assign({}, entries[0].e, { p10: 0, p50: 0, p90: 0, mean: 0, meanSim: 0, meanEp: 0, p: 0.5, pRaw: 0.5, word: CERT_VERBAL(0.5) }), fh = lineHtml(flat);
    const fBad = fh === "" ? ["the planted entry did not draw"] : sbRule(fh, flat), fSwap = fh === "" ? ["not drawn"] : sbRule(fh, swapOf(flat));
    assert("SB1-a-planted-entry-with-no-width-draws-its-bar-the-swap-is-silent-on-it-and-is-caught-on-every-entry-with-a-range",
      fBad.length === 0 && fSwap.length === 0 && ranged.length > 0 && ranged.every(function (x) { return sbRule(lineHtml(x.e), swapOf(x.e)).length > 0; }),
      (fBad.concat(fSwap).join(", ") || "the flat entry's word is «" + flat.word + "»") + " · " + ranged.length + " of " + entries.length + " entries have a range"); }
  const inverted = entries.every(function (x) { return sbRule(lineHtml(x.e), Object.assign({}, x.e, { favours: x.e.favours === "a" ? "b" : "a" })).length > 0; });
  const meanOff = entries.filter(function (x) { return Math.abs(x.e.mean) > 0.5; }).every(function (x) { return sbRule(lineHtml(x.e), Object.assign({}, x.e, { mean: -x.e.mean })).length > 0; });
  assert("SB1-mutation-p10-and-p90-swapped-favours-inverted-and-the-mean-mirrored-are-each-caught-on-every-entry", swapped && inverted && meanOff, "swapped " + swapped + ", inverted " + inverted + ", mean mirrored " + meanOff);
  const base = CERT_FIX ? CERT_FIX.entries["c-wc-nowfh"] : null;
  const MAL = base ? [
    ["p10 above p90", Object.assign({}, base, { p10: 5, p90: -5 })], ["favours contradicts p", Object.assign({}, base, { p: 0.9, favours: "b" })], ["a word outside the five", Object.assign({}, base, { word: "certain" })],
    ["not ok", Object.assign({}, base, { ok: false })], ["no p10", Object.assign({}, base, { p10: undefined })], ["no basis", Object.assign({}, base, { basis: undefined })], ["null", null], ["empty object", {}], ["a string", "entry"]
  ] : [];
  const malBad = MAL.filter(function (x) {
    const r = tryRender("SureBar", { entry: x[1] }), l = tryRender("CertaintyLine", { entry: x[1], testid: "ce-x" });
    return !(r.ok && r.html === "" && !l.ok && l.err instanceof TypeError && F("certaintyValid")(x[1], null) === false);
  }).map(function (x) { return x[0]; });
  assert("SB1-a-malformed-entry-renders-no-bar-by-the-same-guard-the-line-uses", MAL.length >= 8 && malBad.length === 0 && entries.every(function (x) { return F("certaintyValid")(x.e, null) === true && lineHtml(x.e).indexOf('data-testid="sure-bar"') >= 0; }), "drew or threw wrongly: " + malBad.join(", "));
  // restated in v46: the bar's only words are its three scale labels; the line's own words are unchanged and the text equivalent
  // carries the printed range and the scale
  assert("SB1-the-bar-adds-only-its-three-scale-labels-the-line-is-unchanged-and-its-text-equivalent-carries-the-printed-range-and-the-scale",
    entries.every(function (x) { const h = lineHtml(x.e), t = F("certaintyText")(x.e, undefined), svg = tag(h, "sure-bar"), lab = attr(svg, "aria-label") || "";
      const s0 = h.indexOf("<svg"), s1 = h.indexOf("</svg>"), outside = s0 >= 0 && s1 > s0 ? plainOf(h.slice(0, s0) + h.slice(s1 + 6)) : plainOf(h);
      const texts = (h.slice(s0, s1).match(/<text[^>]*>[^<]*<\/text>/g) || []).length;
      return outside === t.line && texts === 3 && lab.indexOf("80% range " + (t.lo > 0 ? "+" + t.lo : t.lo < 0 ? "−" + Math.abs(t.lo) : "0") + " to ") >= 0 && /the scale runs from −\d+ to \+\d+\./.test(lab) && attr(svg, "role") === "img"; }), "");
  // the scale labels and the text equivalent forged to the unstepped range (the larger end itself) are each caught; the big end
  // is the test's own rounding of the entry, not the source's
  const bigOf = function (e) { const fl = e.favours === "b", r0 = function (v) { return Math.round(v) || 0; }; return Math.max(Math.abs(r0(fl ? -e.p90 : e.p10)), Math.abs(r0(fl ? -e.p10 : e.p90)), 1); };
  const oddSet = entries.filter(function (x) { return [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].indexOf(bigOf(x.e)) < 0; });
  assert("SB1-mutation-scale-labels-forged-to-the-unstepped-range-and-a-text-equivalent-naming-another-scale-are-each-caught",
    oddSet.length > 0 && oddSet.every(function (x) { const h = lineHtml(x.e), big = bigOf(x.e);
      const forged = h.replace(/<text class="sb-l"([^>]*)>−\d+<\/text>/, '<text class="sb-l"$1>−' + big + "</text>").replace(/<text class="sb-l"([^>]*)>\+\d+<\/text>/, '<text class="sb-l"$1>+' + big + "</text>");
      const lab = h.replace(/the scale runs from −(\d+) to \+(\d+)\./, function (m, a) { return "the scale runs from −" + (Number(a) + 7) + " to +" + (Number(a) + 7) + "."; });
      return sbRule(forged, x.e).length > 0 && lab !== h && sbRule(lab, x.e).length > 0; }), oddSet.length + " entries off a step");
  // a coin flip given a green range part is caught
  const coinX = entries.filter(function (x) { return /\(a coin flip\)/.test(plainOf(lineHtml(x.e))); });
  assert("SB1-mutation-a-coin-flip-drawn-with-a-green-range-part-is-caught",
    coinX.length > 0 && coinX.every(function (x) { const h = lineHtml(x.e), inj = h.replace('<line class="sb-z"', '<rect class="sb-rr" x="80" y="3" width="10" height="8"></rect><line class="sb-z"'); return inj !== h && sbRule(inj, x.e).length > 0; }), coinX.length + " coin flips");
  // a printed range of 0 to 0 is still drawn, 2px wide
  if (base) {
    const z = Object.assign({}, base, { p10: 0.1, p90: 0.3, mean: 0.2 }), zOk = F("certaintyValid")(z, null) === true, zh = zOk ? lineHtml(z) : "";
    if (zOk) assert("SB1-a-range-that-rounds-to-0-to-0-is-drawn-2px-wide-around-its-point", zh.indexOf('data-testid="sure-bar"') >= 0 && sbRule(zh, z).length === 0 && /<rect class="sb-r" x="[^"]*" y="3" width="2"/.test(zh), sbRule(zh, z).join(", "));
    else console.log("SKIP SB1 zero-width range: the fixture with p10 0.1 and p90 0.3 is not a valid entry for the line, so no bar to draw");
  }

  // ---- the 3D tilt is the CSS the projection assumes
  {
    const k = /const PV_H = (\d+), PV_D = (\d+), PV_TILT = (\d+);/.exec(SRC), css3d = /\.pv-3d\{[^}]*height:(\d+)px[^}]*perspective:(\d+)px\}/.exec(SRC), plane = /\.pv-plane\{[^}]*height:(\d+)px;transform-origin:50% 100%;transform:rotateX\((\d+)deg\)\}/.exec(SRC);
    const spot = F("pitchSpot"), bottom = spot(0.5, 1), top = spot(0.5, 0), leftBottom = spot(0, 1), leftTop = spot(0, 0);
    assert("V4D-the-field's-tilt-is-static-CSS-perspective-and-rotateX-and-the-players'-projection-uses-the-same-three-numbers",
      !!k && !!css3d && !!plane && k[1] === css3d[1] && k[1] === plane[1] && k[2] === css3d[2] && k[3] === plane[2] && bottom.left === 50 && bottom.top === Number(k[1]) && top.top < bottom.top && leftTop.left > leftBottom.left && leftBottom.left === 0,
      "constants " + (k ? k.slice(1).join("/") : "none") + ", css " + (css3d ? css3d.slice(1).join("/") : "none") + " " + (plane ? plane.slice(1).join("/") : "none") + ", spots " + JSON.stringify([bottom, top, leftBottom, leftTop]));
    // the rule "the far edge is narrower than the near edge", run on the real projection and on a flat one (no tilt): the flat one must fail it
    const narrows = function (fn) { return fn(0, 0).left > fn(0, 1).left; };
    const flat = function (fx, fy) { const th = 0, d = 268 * (1 - fy), f = 720 / (720 + d * Math.sin(th)); return { left: 50 + (fx * 100 - 50) * f, top: fy * 268 }; };
    assert("V4D-mutation-a-flat-field-does-not-narrow-with-distance-and-is-caught", narrows(spot) && !narrows(flat), "tilted far edge " + spot(0, 0).left + ", flat " + flat(0, 0).left);
  }

  // ---- gates
  {
    const a = SRC.indexOf("/* 4D · the three drawn views"), b = SRC.indexOf("/* 4D — END */", a), css = SRC.slice(a, b);
    const TOK = (/const TOKENS = \[([^\]]*)\]/.exec(SRC) || [, ""])[1].match(/--[a-z0-9]+/g) || [];
    const vars = (css.match(/var\((--[a-z0-9-]+)\)/g) || []).map(function (s) { return /--[a-z0-9-]+/.exec(s)[0]; });
    const sizes = (css.match(/font-size:\s*([0-9.]+)px/g) || []).map(function (s) { return Number(/([0-9.]+)/.exec(s)[1]); });
    assert("V4D-gate-the-new-rules-carry-no-hex-or-rgb-literal-and-every-colour-is-one-of-the-21-tokens",
      css.length > 500 && !/#[0-9a-fA-F]{3,8}\b/.test(css) && !/\b(rgb|rgba|hsl|hsla)\(/.test(css) && TOK.length === 21 && vars.length > 30 && vars.every(function (v) { return TOK.indexOf(v) >= 0; }),
      css.length + " chars, " + vars.length + " var() uses, tokens " + TOK.length + ", not tokens: " + vars.filter(function (v) { return TOK.indexOf(v) < 0; }).join(","));
    assert("V4D-gate-no-new-rule-sets-a-font-size-under-11px", sizes.length >= 8 && sizes.every(function (s) { return s >= 11; }), sizes.join(","));
    const textClasses = (rPlay.html.match(/<text class="([^"]+)"/g) || []).map(function (s) { return /class="([^"]+)"/.exec(s)[1]; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    const textPx = textClasses.map(function (c) { const m = new RegExp("\\." + c + "\\{[^}]*font-size:([0-9.]+)px").exec(css); return m ? Number(m[1]) : 0; });
    assert("V4D-gate-every-new-svg-text-is-set-at-11px-or-more", textClasses.length >= 2 && textPx.every(function (p) { return p >= 11; }), textClasses.map(function (c, i) { return c + " " + textPx[i] + "px"; }).join(", "));
    const hexIn = function (html) { return (stripStyle(html).match(/#[0-9a-fA-F]{3,8}\b/g) || []).length; };
    assert("V4D-gate-no-hex-colour-in-the-new-views'-markup", hexIn(sqR.html) + hexIn(plR.html) + hexIn(drR.html) + hexIn(rPlay.html) === 0, "");
    // first paint: the views sit behind a closed section, a closed reveal and a closed section, so the word counts do not move
    const fp = function (name, tab) { const r = tryRender(name, tabProps(name, UI(tab))); return r.ok ? { w: wordsOf(r.html), has: /data-testid="(pitch-classic|pitch-draft|plan-runway|sure-bar)"/.test(r.html) } : { w: -1, has: true }; };
    const f1s = fp("TabSquad", "squad"), f1p = fp("TabPlan", "plan"), f1d = fp("TabDraft", "draft");
    console.log("       first paint words (components, static render): Squad " + f1s.w + " · Plan " + f1p.w + " · Draft " + f1d.w);
    assert("V4D-gate-first-paint-of-Squad-Plan-and-Draft-is-under-500-words-and-draws-none-of-the-new-views", [f1s, f1p, f1d].every(function (x) { return x.w > 0 && x.w < 500 && !x.has; }), [f1s, f1p, f1d].map(function (x) { return x.w + (x.has ? " (a view drawn)" : ""); }).join(" / "));
    assert("V4D-the-Squad-section-is-closed-on-first-paint-labelled-with-its-game-and-the-new-components-own-their-testids-once",
      /data-testid="sec-sq-pitch" aria-expanded="false"/.test(tryRender("TabSquad", tabProps("TabSquad", UI("squad"))).html) && (OWNED.SeasonRunway || []).indexOf("plan-runway") >= 0 && (OWNED.SureBar || []).indexOf("sure-bar") >= 0 && multi.length === 0,
      "SeasonRunway owns " + (OWNED.SeasonRunway || []).join(",") + "; SureBar owns " + (OWNED.SureBar || []).join(","));
  }
})();

// ---------------------------------------------------------------- 8. pass C — junk props

console.log("");
console.log("--- pass C · the 20 junk kinds, one slot at a time, then the whole props object ---");

const DEEP = (function () { const o = { squad: [] }; let c = o; for (let i = 0; i < 60; i++) { c.next = { i: i, s: "n" + i }; c = c.next; } return o; })();
const BIGSTR = new Array(100001).join("z");
const JUNK = [
  { k: "null", v: null }, { k: "undefined", v: undefined }, { k: "empty string", v: "" },
  { k: "non-JSON string", v: "x" }, { k: "zero", v: 0 }, { k: "negative zero", v: -0 },
  { k: "NaN", v: NaN }, { k: "Infinity", v: Infinity }, { k: "true", v: true },
  { k: "empty array", v: [] }, { k: "empty object", v: {} }, { k: "array of null", v: [null] },
  { k: "object {a:1}", v: { a: 1 } }, { k: "100k-character string", v: BIGSTR },
  { k: "40-element array", v: (function () { const a = []; for (let i = 0; i < 40; i++) a.push(i % 7 ? i : { id: i }); return a; })() },
  { k: "deep nested object", v: DEEP }, { k: "negative number", v: -7.5 }, { k: "huge number", v: 1e308 },
  { k: "function", v: function fuzzFn() { return 1; } },
  { k: "unicode keys", v: { "éè€": 1, "क": [1, 2], "日本": { z: true } } }
];
assert("C-exactly-20-junk-kinds-the-same-set-mc_full-uses", JUNK.length === 20, JUNK.length + " kinds");

const REACT_CHILD_GUARD = /Objects are not valid as a React child|Functions are not valid as a React child|is not a function or its return value is not iterable|type is invalid/;

function residues(html) {
  const clean = stripStyle(html);
  const out = [];
  if (/\bundefined\b/.test(clean)) out.push("undefined");
  if (/\bNaN\b/.test(clean)) out.push("NaN");
  if (clean.indexOf("[object Object]") >= 0) out.push("[object Object]");
  if (/\bInfinity\b/.test(clean)) out.push("Infinity");
  if (clean.indexOf("fuzzFn") >= 0) out.push("function source");
  if (clean.indexOf("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzz") >= 0) out.push("the 100k string echoed");
  return out;
}

const GLOBALS_BEFORE = Object.getOwnPropertyNames(globalThis).length;
let junkCalls = 0, junkThrew = 0, junkTypeError = 0, junkReactGuard = 0, junkOther = 0, junkRendered = 0;
const otherErrors = [];

COMPONENTS.forEach(function (name) {
  const fx = FIX[name];
  if (!fx) return;
  const c = tally(name);
  const basis = fx.fuzz || fx.props;
  const slots = Object.keys(basis);
  const textSlots = fx.text || [];
  let bad = 0, detail = "", localCalls = 0;

  const cases = [];
  slots.forEach(function (s) { JUNK.forEach(function (j) { cases.push({ slot: s, j: j }); }); });
  JUNK.forEach(function (j) { cases.push({ slot: "__all__", j: j }); });

  cases.forEach(function (cs) {
    let props;
    if (cs.slot === "__all__") props = cs.j.v;
    else { props = {}; slots.forEach(function (k) { props[k] = basis[k]; }); props[cs.slot] = cs.j.v; }
    const r = tryRender(name, props);
    junkCalls++; localCalls++;
    if (!r.ok) {
      junkThrew++;
      const msg = String(r.err && r.err.message || r.err);
      if (r.err instanceof TypeError) junkTypeError++;
      else if (REACT_CHILD_GUARD.test(msg)) junkReactGuard++;
      else {
        junkOther++;
        if (otherErrors.length < 8) otherErrors.push(name + "." + cs.slot + "=" + cs.j.k + " → " + (r.err && r.err.constructor ? r.err.constructor.name : typeof r.err) + ": " + msg.slice(0, 90));
        bad++;
        if (detail.length < 320) detail += (detail ? " · " : "") + cs.slot + "=" + cs.j.k + " → " + msg.slice(0, 70);
      }
      return;
    }
    junkRendered++;
    if (typeof r.html !== "string") { bad++; detail += " " + cs.slot + "=" + cs.j.k + " → not a string"; return; }
    if (emptyClassOffenders(r.html)) { bad++; if (detail.length < 320) detail += (detail ? " · " : "") + cs.slot + "=" + cs.j.k + " → undocumented empty class"; }
    if (cs.slot !== "__all__" && textSlots.indexOf(cs.slot) >= 0) return;   // a TEXT slot prints what it is given
    const res = residues(r.html);
    if (res.length) { bad++; if (detail.length < 320) detail += (detail ? " · " : "") + cs.slot + "=" + cs.j.k + " → " + res.join(","); }
  });

  c.c = localCalls; c.cFail = bad;
  assert("C-" + name + "-renders-or-throws-cleanly-and-never-leaks-the-junk", bad === 0,
    bad + " of " + localCalls + " junk renders: " + detail);
});

assert("C-no-junk-render-leaked-a-global",
  Object.getOwnPropertyNames(globalThis).length === GLOBALS_BEFORE,
  "globalThis grew by " + (Object.getOwnPropertyNames(globalThis).length - GLOBALS_BEFORE));
assert("C-every-throw-was-a-TypeError-or-React's-own-child-type-guard", junkOther === 0,
  junkOther + " other throws: " + otherErrors.join(" | "));
assert("C-the-junk-pass-really-exercised-both-outcomes", junkRendered > 100 && junkThrew > 20,
  junkRendered + " rendered, " + junkThrew + " threw");

// ---------------------------------------------------------------- 9. per-component report

console.log("");
console.log("--- per-component counts (A valid · B degraded · C junk) ---");
COMPONENTS.forEach(function (name) {
  const c = perComponent[name] || { a: 0, aFail: 0, b: 0, bFail: 0, c: 0, cFail: 0 };
  console.log("  " + (name + "                ").slice(0, 16) +
    " A " + (c.a - c.aFail) + "/" + c.a +
    " · B " + (c.b - c.bFail) + "/" + c.b +
    " · C " + (c.c - c.cFail) + "/" + c.c +
    (MS[name] ? "   (" + MS[name] + " ms of valid render)" : ""));
});
console.log("");
console.log("junk renders " + junkCalls + " · produced markup " + junkRendered + " · threw " + junkThrew +
  " (TypeError " + junkTypeError + ", React child guard " + junkReactGuard + ", other " + junkOther + ")");

// E-212 (30 Nov 2026): Part M is a sentence built from data, and a stray unary plus once turned "every week after it solved
// again" into "GW15NaN0.33%)" with every suite green. partm.cjs now refuses a block carrying NaN, undefined or an object's
// name; this runs it in --print mode on the committed data, and the mutation feeds the 30 Nov sentence to the same pattern.
{
  const junkIn = function (t) { return /NaN|undefined|\[object Object\]/.test(t); };   // the same pattern as partm.cjs
  const pm = require("child_process").spawnSync(process.execPath, [path.join(ROOT, "pipeline", "partm.cjs"), "--replaced", "a check run by qa/components.cjs", "--print"], { cwd: ROOT, encoding: "utf8" });
  assert("E-212-Part-M-prints-without-NaN-undefined-or-an-object-name", pm.status === 0 && (pm.stdout || "").length > 200 && !junkIn(pm.stdout || ""),
    "exit " + pm.status + " · " + ((pm.stderr || "").slice(0, 160) || (pm.stdout || "").slice(0, 80)));
  assert("E-212-mutation-the-30-Nov-sentence-is-caught", junkIn("the free hit in GW15NaN0.33%), and the fifteen rebuilt in GW19"), "");
}

/* First sight (30 Nov 2026), E-213/E-214: the standing line, the December race, the full-season view of the first wildcard,
   the Chips tab's dated steps and the flagged sales on the landing. Each is stated as a rule over whatever data is
   committed, with a mutation the rule must catch, so a new block re-tests them instead of breaking a pinned figure. */
{
  const clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  // 1. The standing line: "so far" while the week is in play, the finished row against the average once it is not.
  const sT = F("standingText");
  const ctxWith = function (fin, histPts, livePts) {
    const L = clone(CTX.live), cur = Number(CTX.currentEvent);
    const evs = clone(CTX.events).map(function (e) { if (Number(e.id) === cur) { e.finished = fin; e.average_entry_score = 11; } return e; });
    L.entry = Object.assign({}, L.entry || {}, { current_event: cur, summary_event_points: livePts });
    L.history = Object.assign({}, L.history || {}, { current: [{ event: cur, points: histPts }] });
    return Object.assign({}, CTX, { live: L, events: evs });
  };
  const inPlay = sT(ctxWith(false, 10, 29)), finished = sT(ctxWith(true, 47, 52));
  const inPlayOk = function (t) { return /so far/.test(t) && /not final/.test(t) && !/ scored /.test(t); };
  const cur = Number(CTX.currentEvent), evC = (CTX.events || []).filter(function (e) { return Number(e.id) === cur; })[0];
  const realOk = (function () {
    const t = sT(CTX);
    if (!evC) return /^Classic: rank /.test(t);
    return evC.finished === true ? / scored /.test(t) && !/so far/.test(t) : inPlayOk(t);
  })();
  assert("first-sight-standing-line-matches-the-week's-state-on-the-committed-data", realOk, sT(CTX));
  assert("first-sight-standing-line-in-play-reads-the-live-points-and-says-not-final", inPlayOk(inPlay) && /so far: 29/.test(inPlay) && !/: 10\b/.test(inPlay), inPlay);
  assert("first-sight-standing-line-finished-reads-the-history-row-against-the-average", /scored 47 against an average of 11\./.test(finished) && !/52/.test(finished), finished);
  assert("first-sight-mutation-the-30-Nov-line-fails-the-in-play-rule", !inPlayOk("Rank 5 757 634, 622 points. GW12 scored 10 against 11."), "");

  // 2. The December race: shown only on this plan's PRE, and the chips column never beats the held column (rivals only
  //    gain points in it, on the same draws).
  const D = MCP && MCP.PRE ? MCP.PRE.december : null;
  // 0.01: a bench or an armband can score below zero in a draw, so the rule allows one point in a hundred
  const chipsNoBetter = function (DD) { return !!DD && Array.isArray(DD.leagues) && DD.leagues.every(function (L) { return L.chips.first <= L.held.first + 0.01; });    };
  if (D && D.ok === true) {
    const dv = F("decemberView")(MCP);
    assert("first-sight-December-race-reads-every-league", dv.ok && dv.rows.length === D.leagues.length && dv.rows.every(function (r) { return r.held !== null && r.chips !== null && r.rival; }),
      dv.rows.length + " rows of " + D.leagues.length);
    assert("first-sight-December-rule-the-chips-column-never-beats-the-held-column", chipsNoBetter(D), D.leagues.map(function (L) { return L.name + " " + L.held.first + "/" + L.chips.first; }).join(" · "));
    const Dm = clone(D); Dm.leagues[0].chips.first = Dm.leagues[0].held.first + 0.05;
    assert("first-sight-December-mutation-a-chips-column-above-the-held-one-is-caught", !chipsNoBetter(Dm), "");
    const off = F("decemberView")(Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { hash: "not-this-plan" }) }));
    assert("first-sight-December-race-is-not-shown-on-another-plan's-PRE", off.ok === false, "");
    const rr = tryRender("TabRivals", { ctx: CTX, ui: { mode: "full", tab: "rivals", open: {}, reveals: {} }, on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: MCP });
    const dec = function (t) { return String(t).replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"'); };
    const rt = rr.ok ? visibleText(dec(rr.html)) : "";
    assert("first-sight-Rivals-opens-on-the-December-race-with-every-league", rr.ok && rr.html.indexOf('data-testid="rv-december"') >= 0 && D.leagues.every(function (L) { return rt.indexOf(L.name) >= 0; }) && APP_PRIMARY.rivals === "rv-december",
      rr.ok ? rt.slice(0, 160) : String(rr.err));
    if (D.draft && Array.isArray(D.draft.matches) && D.draft.matches.length) {
      const rd = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: { "df-december": true }, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: MCP });
      assert("first-sight-Draft-December-head-to-heads-list-every-match", rd.ok && rd.html.indexOf('data-testid="df-december"') >= 0 && D.draft.matches.every(function (m) { return visibleText(dec(rd.html.slice(rd.html.indexOf('data-testid="df-december"')))).indexOf(String(m.opp)) >= 0; }),
        rd.ok ? (rd.html.indexOf('data-testid="df-december"') < 0 ? "no df-december panel" : D.draft.matches.map(function (m) { return m.opp; }).join(", ")) : String(rd.err));
    }
  } else {
    assert("first-sight-December-race-says-it-is-not-in-this-build", F("decemberView")(MCP).ok === false, "PRE.december " + (D ? "not ok" : "absent"));
  }

  // 3. The full-season view: each path's window is the plan file's own total, season = window + rest, the deltas are the
  //    differences, and it is shown only when PRE carries it for this plan.
  const S = MCP && MCP.PRE ? MCP.PRE.season : null;
  const seasonRule = function (SS, PL) {
    const T = PL.timing || {}, near = function (a, b) { return Math.abs(Number(a) - Number(b)) <= 0.02; };
    const P = SS.paths, ok4 = ["plan", "latest", "solver", "never"].every(function (k) { return P[k] && near(P[k].season, P[k].window + P[k].rest); });
    // E-220: the fifth path, Wildcard 1 now with the free hit, ties to the plan file's timing.nowFh and its deltas are the differences
    const ok5 = !T.nowFh ? !P.nowfh : !!P.nowfh && near(P.nowfh.season, P.nowfh.window + P.nowfh.rest) && near(P.nowfh.window, T.nowFh.total) && !!SS.delta.wc_timing_fh &&
      near(SS.delta.wc_timing_fh.season, P.plan.season - P.nowfh.season) && near(SS.delta.wc_timing_fh.window, P.plan.window - P.nowfh.window) && near(SS.delta.wc_timing_fh.rest, P.plan.rest - P.nowfh.rest) &&
      !!SS.delta.freehit_now && near(SS.delta.freehit_now.season, P.nowfh.season - P.solver.season);
    return ok4 && ok5 && near(P.plan.window, PL.plan.total) && T.latest && near(P.latest.window, T.latest.total) && T.now && near(P.solver.window, T.now.total) && T.never && near(P.never.window, T.never.total) &&
      near(SS.delta.plan_vs_solver.season, P.plan.season - P.solver.season) && near(SS.delta.plan_vs_never.season, P.plan.season - P.never.season) &&
      !!SS.delta.wc_timing && near(SS.delta.wc_timing.season, P.latest.season - P.solver.season) && near(SS.delta.wc_vs_none.season, P.latest.season - P.never.season) &&
      near(SS.delta.freehit.season, P.plan.season - P.latest.season);
  };
  const rp = tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { ui: { mode: "full", tab: "plan", open: {}, reveals: {} } }));
  if (S) {
    assert("first-sight-season-rule-windows-are-the-plan-file's-totals-and-deltas-are-the-differences", seasonRule(S, MCP.PLAN),
      ["plan", "latest", "solver", "never"].map(function (k) { return S.paths[k] ? k + " " + S.paths[k].window + "+" + S.paths[k].rest + "=" + S.paths[k].season : k + " absent"; }).join(" · "));
    const Sm = clone(S); Sm.paths.plan.rest += 4;
    assert("first-sight-season-mutation-a-rest-that-does-not-add-up-is-caught", !seasonRule(Sm, MCP.PLAN), "");
    const sv = F("seasonView")(MCP);
    // E-222, restated (E-193): with the Wildcard 1 now panel leading, the held-free-hit line sits behind its reveal and shows
    // when opened; without it, the line shows on first paint as before
    const wcOn = F("wcNowView")(MCP, CTX).ok === true;
    const rpO = wcOn ? tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: MCP, ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-season-held": true } } })) : rp;
    /* Restated 16 Dec 2026 (E-251, E-193): the line said "both holding the Free Hit" on every block, and this check required
       those words, so it could only pass while the chip was unplayed. The rule now: the season block prints the view's own
       line; while the Free Hit is in hand (PRE.season.fhHeld is not false) that line says both paths hold it; once it is
       played the block names no held Free Hit at all. Both states are run, the one the block is not in on a planted copy. */
    const decS = function (h) { return String(h).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); };
    const seasonShown = function (mc, held) {
      const svx = F("seasonView")(mc), wc = F("wcNowView")(mc, CTX).ok === true;
      const r1 = tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: {}, reveals: {} } }));
      const rO2 = wc ? tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-season-held": true } } })) : r1;
      if (!svx.ok || !r1.ok || !rO2.ok) return ["the view or a render failed"];
      const a = rO2.html.indexOf('data-testid="plan-season"'), b = rO2.html.indexOf('data-testid="plan-horizons"', a);
      const blk = a >= 0 ? visibleText(decS(rO2.html.slice(a - 5, b > a ? b : rO2.html.length))) : "", out = [];
      if (a < 0) out.push("no season block");
      if (!/Full season, to GW38/.test(blk) || blk.indexOf(svx.line) < 0) out.push("the block does not print the view's line");
      if (held ? !/both holding the Free Hit/.test(blk) : /holding the Free Hit|Free Hit held/i.test(blk)) out.push(held ? "the line does not say both paths hold the Free Hit" : "the block names a held Free Hit");
      if (wc && (r1.html.indexOf('data-testid="rev-pl-season-held"') < 0 || visibleText(decS(r1.html)).indexOf(svx.line) >= 0)) out.push("under the Wildcard 1 now panel the line is not behind its reveal");
      return out;
    };
    const heldNow = S.fhHeld !== false, ssNow = seasonShown(MCP, heldNow);
    assert("first-sight-season-shows-on-the-Plan-tab-on-first-paint-or-behind-its-reveal-under-the-Wildcard-1-now-panel",
      sv.ok && rp.ok && rpO.ok && ssNow.length === 0, ssNow.join("; ") + " (Free Hit in hand on this block: " + heldNow + ")");
    {
      // the other state, planted on a copy of the block: held where it is played (the paths told apart again), played where it is held
      const PRx = clone(MCP.PRE); PRx.season.fhHeld = !heldNow; PRx.season.same = heldNow ? { latest: "plan" } : {};
      const mx = { MC: MCP.MC, PLAN: MCP.PLAN, PRE: PRx, E: MCP.E }, ssX = seasonShown(mx, !heldNow);
      assert("E-251-planted-the-season-line-in-the-other-Free-Hit-state", ssX.length === 0, ssX.join("; ") + " (planted: in hand " + !heldNow + ")");
      assert("E-251-mutation-each-state's-line-read-as-the-other-is-caught", seasonShown(MCP, !heldNow).length > 0 && seasonShown(mx, heldNow).length > 0,
        "today's as the other: " + seasonShown(MCP, !heldNow).slice(0, 1).join("") + " · planted as today's: " + seasonShown(mx, heldNow).slice(0, 1).join(""));
    }
    // the mutation the review asked for: a season block whose like-for-like delta is the free-hit-inclusive one must fail
    const Sm2 = clone(S); Sm2.delta.wc_timing = clone(Sm2.delta.plan_vs_solver);
    assert("first-sight-season-mutation-the-free-hit-inside-the-wildcard-delta-is-caught", Math.abs(S.delta.plan_vs_solver.season - S.delta.wc_timing.season) < 0.02 || !seasonRule(Sm2, MCP.PLAN), "");
    if (S.paths.nowfh) { const Sm3 = clone(S); Sm3.delta.wc_timing_fh.season += 3;
      assert("E-220-mutation-a-Wildcard-1-now-delta-that-is-not-the-difference-is-caught", !seasonRule(Sm3, MCP.PLAN), ""); }
  } else {
    assert("first-sight-season-absent-means-no-season-line", F("seasonView")(MCP).ok === false && rp.ok && rp.html.indexOf('data-testid="plan-season"') < 0, "PRE.season absent for this plan");
  }

  // E-220: the Plan tab's Wildcard 1 now / GW19 panel prints, in their own columns, the month, to GW19, GW20-38 and the season,
  // each from the plan file and the season block, every gameweek with its chip, and the verdict's season difference
  {
    const MW = MCP && MCP.PLAN && MCP.PLAN.timing && MCP.PLAN.timing.nowFh && MCP.PRE && MCP.PRE.season && MCP.PRE.season.paths && MCP.PRE.season.paths.nowfh ? MCP : MCP_SEASON;
    if (MW) {
      const draw = function (mc) { const r = tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: {}, reveals: { "plan-wcnow-weeks": true } } })); return r.ok ? visibleText(r.html).replace(/\s+/g, " ") : ""; };
      const inOrd = function (t, xs) { let at = -1; return xs.every(function (x) { const k = t.indexOf(x, at + 1); if (k < 0) return false; at = k; return true; }); };
      const sumW = function (ws, lo, hi) { return ws.filter(function (w) { return w.gw >= lo && w.gw <= hi; }).reduce(function (a, w) { return a + w.epNet; }, 0); };
      const wcRule = function (mc, t) {
        const A = mc.PLAN.plan, B = mc.PLAN.timing.nowFh, Sp = mc.PRE.season.paths, mo = B.month;
        const rows = [];
        // E-239 (C, finding 28) restated: the month row is labelled from the first week it sums (GW15-18), not the month's start (GW13),
        // whose banked weeks it does not add; the figures are the same sums as before
        const inMo = mo ? A.weeks.filter(function (w) { return w.gw >= mo.start && w.gw <= mo.stop; }) : [];
        if (mo && inMo.length) rows.push([mo.name + ", GW" + inMo[0].gw + "–" + inMo[inMo.length - 1].gw, sumW(B.weeks, mo.start, mo.stop).toFixed(1), sumW(A.weeks, mo.start, mo.stop).toFixed(1)]);
        rows.push(["To GW" + A.weeks[A.weeks.length - 1].gw, B.total.toFixed(1), A.total.toFixed(1)]);
        rows.push(["–38", Sp.nowfh.rest.toFixed(1), Sp.plan.rest.toFixed(1)]);
        rows.push(["Season, to GW38", Sp.nowfh.season.toFixed(1), Sp.plan.season.toFixed(1)]);
        const weeks = A.weeks.map(function (w, i) { return ["GW" + w.gw, B.weeks[i].epNet.toFixed(1), w.epNet.toFixed(1)]; });
        const d = Sp.nowfh.season - Sp.plan.season, dS = (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(1);
        return rows.concat(weeks).every(function (r) { return inOrd(t, r); }) && t.indexOf(dS) >= 0 && t.indexOf("Wildcard 1 now or in GW19") >= 0;
      };
      const tW = draw(MW);
      assert("E-220-the-Plan-tab-prints-Wildcard-1-now-against-GW19-each-figure-in-its-column-week-by-week-month-to-GW19-GW20-38-and-the-season", wcRule(MW, tW), tW.slice(tW.indexOf("Wildcard 1 now or"), tW.indexOf("Wildcard 1 now or") + 700));
      const Mx = Object.assign({}, MW, { PRE: JSON.parse(JSON.stringify(MW.PRE)) }); const t0 = Mx.PRE.season.paths.nowfh; Mx.PRE.season.paths.nowfh = Mx.PRE.season.paths.plan; Mx.PRE.season.paths.plan = t0;
      if (Math.abs(t0.season - Mx.PRE.season.paths.nowfh.season) > 0.05) assert("E-220-mutation-swapped-columns-are-caught", !wcRule(MW, draw(Mx)), "");
      const Mn = Object.assign({}, MW, { MC: Object.assign({}, MW.MC, { gw: Object.assign({}, MW.MC.gw, { next: MW.MC.gw.next + 1 }) }) });
      assert("E-220-the-panel-reads-now-only-when-the-wildcard-week-is-the-next-deadline", F("wcNowView")(MW, CTX).ok === true && F("wcNowView")(Mn, CTX).ok === false, "");
    }
  }

  // E-221 (the manager, 30 Nov: "score the most ... in a particular GW, Month and the full season"; his answer "Most points,
  // any player"): the horizons table carries the full season to GW38 beside the gameweek, the month and the chip stop, from
  // the season block solved for this plan; best is the highest season total of its paths. Each lens line names the eleven
  // and bench its first week would field. Mutations: a render from swapped paths, a season block of another plan.
  {
    const MS = F("seasonView")(MCP).ok ? MCP : MCP_SEASON;
    if (MS && F("seasonView")(MS).ok) {
      const drawH = function (mc) { const r = tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-horizons": true } } })); return r.ok ? visibleText(r.html).replace(/\s+/g, " ") : ""; };
      const seasonRule = function (mc, t) {
        const Sp = mc.PRE.season.paths, ks = Object.keys(Sp).filter(function (k) { return Sp[k] && isFinite(Sp[k].season); });
        const best = ks.map(function (k) { return Sp[k]; }).sort(function (a, b) { return b.season - a.season; })[0], mine = Sp.plan;
        const row = "Season, to GW" + (mc.PRE.season.to || 38) + " " + String(Math.round(mine.season)) + " " + String(Math.round(best.season));
        return t.indexOf(row) >= 0 && t.indexOf("Best full season, to GW" + (mc.PRE.season.to || 38)) >= 0;
      };
      const tH = drawH(MS);
      assert("E-221-the-horizons-table-carries-the-full-season-to-GW38-with-the-plan's-total-and-the-best-path's", seasonRule(MS, tH), tH.slice(tH.indexOf("Classic, expected"), tH.indexOf("Classic, expected") + 400));
      const Mx = Object.assign({}, MS, { PRE: JSON.parse(JSON.stringify(MS.PRE)) }), Sx = Mx.PRE.season.paths;
      // E-262: a path the season block names as the same as another is left out of the table, so it cannot be the one planted
      const alias = Mx.PRE.season.same || {};
      const top = Object.keys(Sx).filter(function (k) { return k !== "plan" && !alias[k] && Sx[k] && isFinite(Sx[k].season); }).sort(function (a, b) { return Sx[b].season - Sx[a].season; })[0];
      /* Restated 17 Dec 2026 (E-252, found by the suite's count: 794 lines on the fresh run for 795 the night before, with no
         red and no SKIP). This mutation ran only where the day's best other path stood more than a point from the plan's
         (2.13 on 16 Dec, 0.85 on 17 Dec) and said nothing where it did not. It needs no gap: a plan total moved by seven
         changes the row whatever the best path is. It runs on the day's block, and on one with the best other path planted
         ten points clear of the plan. */
      const stale = function (Mb) { const Mm = Object.assign({}, Mb, { PRE: JSON.parse(JSON.stringify(Mb.PRE)) }); Mm.PRE.season.paths.plan.season -= 7; return seasonRule(Mb, drawH(Mb)) && !seasonRule(Mb, drawH(Mm)); };
      const Mg = top ? (function () { const m = Object.assign({}, MS, { PRE: JSON.parse(JSON.stringify(MS.PRE)) }); m.PRE.season.paths[top].season = m.PRE.season.paths.plan.season + 10; return m; })() : null;
      const staleDay = stale(MS), staleGap = Mg ? stale(Mg) : null;
      assert("E-221-mutation-a-stale-season-row-is-caught", staleDay && staleGap !== false, "on the day's block " + staleDay + " · with the best other path planted ten points clear " + (staleGap === null ? "not planted: the block carries no other path" : staleGap));
      const Mo = Object.assign({}, MS, { PRE: Object.assign({}, MS.PRE, { hash: "another-plan" }) });
      assert("E-221-mutation-another-plan's-season-block-shows-no-season-row", drawH(Mo).indexOf("Season, to GW") < 0 && drawH(MS).indexOf("Season, to GW") >= 0, "");
    }
    // the lens lines: each names the first week's eleven when the block carries it (plan.cjs since 30 Nov)
    const H = MCP && MCP.PLAN && MCP.PLAN.horizons, C = H && Array.isArray(H.candidates) ? H.candidates.filter(function (c) { return c && c.first && Array.isArray(c.first.xi) && c.first.xi.length === 11 && c.key !== "plan"; }) : [];
    if (C.length) {
      /* 11 Dec 2026 (E-238) restated. The check demanded at least one lens row, and a lens row is drawn only for the best of a horizon
         that is NOT the plan itself. On the GW15 block the plan of record is the best of the gameweek, the month and the total
         to the chip stop, so the app rightly draws none, and the check went red on a plan that was simply the best. The rule,
         for every state: the rows drawn are exactly the best non-plan candidates the block names (none when the plan is the
         best of all three), and each row names the eleven its first week would field. The state with a row is planted every
         week (a candidate raised to the best of the gameweek), so the original rule still bites, with its mutations. */
      const un = function (t) { return t.replace(/&#x27;|&#39;/g, "'"); };
      const lensOf = function (mc) { const r = tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: {}, reveals: { "pl-horizons": true } } }));
        const html = r.ok ? r.html : "", out = []; let k = -1;
        while ((k = html.indexOf('data-testid="plan-horizons-lens"', k + 1)) >= 0) out.push(un(visibleText(html.slice(html.lastIndexOf("<", k), html.indexOf("</div>", k))).replace(/\s+/g, " ")));
        return out; };
      const nmP = function (id) { return MCP.E.P[id] ? MCP.E.P[id].n : "?"; };
      const withXi = function (mc) { return mc.PLAN.horizons.candidates.filter(function (c) { return c && c.first && Array.isArray(c.first.xi) && c.first.xi.length === 11 && c.key !== "plan"; }); };
      // the rows the block's state produces: the best of each horizon, where it is not the plan and carries its first week
      const dueOf = function (mc) { const B = mc.PLAN.horizons.best || {}, ks = ["gameweek", "month", "season"].map(function (h) { return B[h]; }).filter(function (k, i, a) { return typeof k === "string" && k !== "plan" && a.indexOf(k) === i; });
        return withXi(mc).filter(function (c) { return ks.indexOf(c.key) >= 0; }); };
      const lensRule = function (cs, ls) { return cs.every(function (c) { const l = ls.filter(function (x) { return x.indexOf(c.label + " (best ") === 0; })[0] || "";
        const e = l.indexOf(" eleven "); return e >= 0 && (c.first.chip === "bboost" || c.first.xi.every(function (id) { return l.slice(e).indexOf(nmP(id)) >= 0; })); }); };
      const stateRule = function (mc, ls) { const due = dueOf(mc), drawn = withXi(mc).filter(function (c) { return ls.some(function (l) { return l.indexOf(c.label + " (best ") === 0; }); });
        return drawn.length === due.length && due.every(function (c) { return drawn.indexOf(c) >= 0; }) && lensRule(due, ls); };
      const lens = lensOf(MCP), dueL = dueOf(MCP);
      assert("E-221-the-lens-rows-drawn-are-exactly-the-best-non-plan-candidates-of-the-block-none-when-the-plan-is-the-best-of-every-horizon-and-each-names-its-first-week's-eleven",
        stateRule(MCP, lens), dueL.length + " due (" + (dueL.map(function (c) { return c.label; }).join(", ") || "the plan is the best of every horizon") + ") · drawn: " + (lens.join(" | ").slice(0, 300) || "none"));
      // the planted state: one candidate made the best of the gameweek (a second one the best of the month where there is one), so rows are drawn whatever the block's bests are
      const PX = JSON.parse(JSON.stringify(MCP.PLAN)), HX = PX.horizons, cx = HX.candidates.filter(function (c) { return c && c.first && Array.isArray(c.first.xi) && c.first.xi.length === 11 && c.key !== "plan" && c.first.chip !== "bboost"; });
      if (cx[0]) { cx[0].score.gameweek = HX.plan.gameweek + 2; HX.best.gameweek = cx[0].key; }
      const cy = cx.filter(function (c) { return c !== cx[0] && c.first.xi.some(function (id) { return cx[0].first.xi.indexOf(id) < 0; }); })[0];
      if (cy) { cy.score.month = HX.plan.month + 2; HX.best.month = cy.key; }
      const MX = Object.assign({}, MCP, { PLAN: PX }), lensX = lensOf(MX), dueX = dueOf(MX);
      assert("E-221-each-horizon-lens-names-the-eleven-its-first-week-would-field", dueX.length > 0 && stateRule(MX, lensX), lensX.slice(0, 2).join(" | ").slice(0, 400));
      // mutations: a row the state does not produce (the planted rows judged on the shipped block, where they differ), a row read against an eleven with one name changed, and against another lens's eleven
      const notIn = Object.keys(MCP.E.P).map(Number).filter(function (id) { return cx[0] && cx[0].first.xi.indexOf(id) < 0 && MCP.E.P[id].n && lensX.join(" ").indexOf(MCP.E.P[id].n) < 0; })[0];
      const oneOff = dueX.map(function (c, i) { return i ? c : Object.assign({}, c, { first: Object.assign({}, c.first, { xi: c.first.xi.slice(0, 10).concat([notIn]) }) }); });
      assert("E-221-mutation-a-lens-line-read-against-an-eleven-with-one-player-changed-is-caught", dueX.length > 0 && notIn !== undefined && !lensRule(oneOff, lensX) && lensRule(dueX, lensX), "");
      if (dueL.map(function (c) { return c.key; }).join() !== dueX.map(function (c) { return c.key; }).join())
        assert("E-221-mutation-rows-the-block's-state-does-not-produce-are-caught", !stateRule(MCP, lensX) && !stateRule(MX, lens), "");
      else console.log("SKIP E-221-mutation-rows-the-block's-state-does-not-produce-are-caught — the shipped block's best candidates are already the planted ones, so there is no other state's rows to judge it against");
      if (dueX.length >= 2) {
        const swapped = dueX.map(function (c, i) { return Object.assign({}, c, { first: Object.assign({}, c.first, { xi: dueX[(i + 1) % dueX.length].first.xi }) }); });
        assert("E-221-mutation-a-lens-line-read-against-another-lens's-eleven-is-caught", !lensRule(swapped, lensX), "");
      } else console.log("SKIP E-221-mutation-a-lens-line-read-against-another-lens's-eleven-is-caught — the block carries no second candidate with a different first-week eleven to swap with");
    }
  }

  // E-222 (the audit of 30 Nov 2026): c1PlanArmbands puts every planned week through C1 rule 2 (the eleven's best unflagged
  // attacker; never a defender or keeper while an attacker is fit), keeps the solver's pick in c1 where it moves, and leaves
  // a fixed week alone. Recomputed here on the raw block; mutation: a raw week with the armband on a defender is moved.
  {
    const EN = MCP && MCP.E, RAW = MCB && MCB.PLAN;
    if (EN && RAW && RAW.plan && Array.isArray(RAW.plan.weeks)) {
      const G = F("c1PlanArmbands"), epW = function (id, g) { const v = Number(EN.ep(EN.P[id], g)); return isFinite(v) ? v : 0; };
      const fx = RAW.plan.fixedWeek && isFinite(RAW.plan.fixedWeek.gw) ? RAW.plan.fixedWeek : null;
      const isFx = function (g) { return !!fx && g >= fx.gw && g <= (isFinite(fx.lastGw) ? fx.lastGw : fx.gw); };
      const want = function (w) { const ok = function (id) { return EN.P[id] && EN.P[id].st === "a"; }, by = function (a, b) { return epW(b, w.gw) - epW(a, w.gw); };
        const att = w.xi.filter(function (id) { return ok(id) && (EN.P[id].p === 3 || EN.P[id].p === 4); }).sort(by); return att.length ? att[0] : w.xi.filter(ok).sort(by)[0]; };
      const gateRule = function (raw) { const g = G(raw, EN), bad = [];
        raw.plan.weeks.forEach(function (w, i) { const o = g.plan.weeks[i];
          if (isFx(w.gw)) { if (o.cap !== w.cap || o.c1) bad.push("GW" + w.gw + " fixed week moved"); return; }
          const c = want(w); if (o.cap !== c) bad.push("GW" + w.gw + " armband " + o.cap + " not " + c);
          if ((w.cap !== c) !== !!o.c1 || (o.c1 && o.c1.from !== w.cap)) bad.push("GW" + w.gw + " c1 note");
        });
        return bad; };
      const b0 = gateRule(RAW);
      assert("E-222-every-planned-week's-armband-passes-C1-rule-2-and-a-moved-one-keeps-the-solver's-pick", b0.length === 0, b0.join(" · "));
      const R2 = JSON.parse(JSON.stringify(RAW)), w2 = R2.plan.weeks.filter(function (w) { return !isFx(w.gw); })[0];
      const d2 = w2 ? w2.xi.filter(function (id) { return EN.P[id] && EN.P[id].p === 2; })[0] : null;
      if (w2 && d2 != null) { w2.cap = d2; const g2 = G(R2, EN), o2 = g2.plan.weeks[R2.plan.weeks.indexOf(w2)];
        assert("E-222-mutation-a-defender's-armband-in-the-raw-plan-is-moved-to-an-attacker-and-noted", o2.cap !== d2 && EN.P[o2.cap].p >= 3 && o2.c1 && o2.c1.from === d2 && gateRule(R2).length === 0, JSON.stringify(o2.c1)); }
    }
    // the as-is elevens (N2b) on the plan's own expected points: the best legal eleven of the fifteen (Classic) or the roster
    // (Draft) for the next gameweek, the bench in points order with the keeper last, the Classic armband through C1
    if (EN && MCP.MC && MCP.MC.gw && isFinite(MCP.MC.gw.next)) {
      const g = MCP.MC.gw.next, epG = function (id) { const v = Number(EN.ep(EN.P[id], g)); return isFinite(v) ? v : 0; };
      const best = function (ids) { const gks = ids.filter(function (id) { return EN.P[id].p === 1; }), out = ids.filter(function (id) { return EN.P[id].p !== 1; }); let b = -Infinity;
        for (let m = 0; m < (1 << out.length); m++) { let c = 0, d = 0, mi = 0, f = 0, e = 0;
          for (let i = 0; i < out.length; i++) if (m & (1 << i)) { c++; const q = EN.P[out[i]].p; if (q === 2) d++; else if (q === 3) mi++; else f++; e += epG(out[i]); }
          if (c !== 10 || d < 3 || d > 5 || mi < 2 || mi > 5 || f < 1 || f > 3) continue; gks.forEach(function (k) { if (e + epG(k) > b) b = e + epG(k); }); }
        return b; };
      /* 11 Dec 2026 (E-238) restated for the second view's first usable week (N2b since E-236: the as-is elevens are C1 and then any
         Solio Analytics tie-break). The rule read "the best legal eleven", and on the GW15 block the Classic as-is eleven is
         48.79 against a best of 48.98 because the tie-break started Rogers for Silva: 0.19 apart on ours, inside the 0.32
         level. That is the app doing what N6 says, so the rule now says it: the eleven is the best legal one, or it differs
         from it only by the tie-breaks PRE.solio took on this fifteen: each one's stake no larger than the game's level, the
         eleven no further below the best than the place stakes taken, and eleven, bench order and armband exactly the
         tie-broken final the block holds. With no tie-break taken the rule is the old one, to the letter, and it is also
         held on the same block with the second view taken away, so the original still bites every week. */
      const tbOf = function (mc, game, ids) {
        const S = mc && mc.PRE && mc.PRE.solio, TB = S && S.usable === true && S.tieBreaks && S.tieBreaks.usable === true ? S.tieBreaks[game] : null, key = ids.slice().sort(function (a, b) { return a - b; }).join();
        const L = TB && Array.isArray(TB.lineups) ? TB.lineups.filter(function (x) { return x && x.source === "asis" && Array.isArray(x.fifteen) && x.fifteen.slice().sort(function (a, b) { return a - b; }).join() === key; })[0] || null : null;
        return { L: L, taken: L ? L.decisions.filter(function (d) { return d && d.outcome === "taken"; }) : [], level: S ? (game === "classic" ? S.level : S.levelDraft) : NaN };
      };
      const NO_TB = { L: null, taken: [], level: NaN };
      const asIsRule = function (v, ids, classic, tb) { const bad = []; tb = tb || NO_TB;
        if (!v || !v.ok || v.xi.length !== 11) return ["no eleven"];
        const mine = v.xi.reduce(function (a, id) { return a + epG(id); }, 0), top = best(ids);
        const give = tb.taken.filter(function (d) { return d.kind === "place"; }).reduce(function (a, d) { return a + Math.abs(d.stake); }, 0);
        if (tb.taken.some(function (d) { return !(Math.abs(d.stake) <= tb.level + 1e-9); })) bad.push("a tie-break was taken beyond the level of " + tb.level);
        if (mine < top - give - 0.01) bad.push("eleven " + mine.toFixed(2) + " below the best " + top.toFixed(2) + (give ? " by more than the " + give.toFixed(2) + " its tie-breaks give up" : ""));
        if (tb.taken.length) {
          const fin = tb.L.final, srt = function (a) { return a.slice().sort(function (x, y) { return x - y; }).join(); };
          if (srt(v.xi) !== srt(fin.xi)) bad.push("the eleven is not the tie-broken one the block holds");
          // the Classic view keeps the second keeper apart (gk2); the Draft view lists him last on the bench
          if (classic ? v.bench.join() !== fin.bench.join() || [].concat(v.gk2 === undefined || v.gk2 === null ? [] : v.gk2).join() !== fin.gk2.join() : v.bench.join() !== fin.bench.concat(fin.gk2).join()) bad.push("the bench is not in the tie-broken order");
          if (classic && v.cap !== fin.cap) bad.push("armband not the tie-broken one");
        } else {
          const outf = (classic ? v.bench : v.bench.filter(function (id) { return EN.P[id].p !== 1; }));
          for (let i = 1; i < outf.length; i++) if (epG(outf[i]) > epG(outf[i - 1]) + 0.01) bad.push("bench out of points order");
          if (classic) { const ok = function (id) { return EN.P[id].st === "a"; }, att = v.xi.filter(function (id) { return ok(id) && EN.P[id].p >= 3; }).sort(function (a, b) { return epG(b) - epG(a); });
            if (att.length && v.cap !== att[0]) bad.push("armband not C1's"); }
        }
        if (!classic && EN.P[v.bench[v.bench.length - 1]].p !== 1) bad.push("the Draft keeper is not last");
        return bad; };
      const MCP_NOSOL = Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { solio: undefined }) });
      const cIds = (CTX.squadIds || []).slice(), vC = F("asIsClassic")(CTX, MCP);
      if (cIds.length === 15 && cIds.every(function (id) { return EN.P[id]; })) {
        const tC = tbOf(MCP, "classic", cIds), bC = asIsRule(vC, cIds, true, tC);
        assert("E-222-the-Classic-as-is-eleven-is-the-best-legal-eleven-on-the-plan's-points-or-differs-only-by-the-tie-breaks-taken-inside-the-level-with-the-bench-in-order-and-the-armband-right",
          bC.length === 0 && vC.model === "plan", bC.join(" · ") || (tC.taken.length ? tC.taken.length + " tie-break(s) taken on this fifteen, level " + tC.level : "no tie-break taken on this fifteen"));
        // the original rule, to the letter, on the same block with the second view taken away
        const vC0 = F("asIsClassic")(CTX, MCP_NOSOL), bC0 = asIsRule(vC0, cIds, true, NO_TB);
        assert("E-222-without-a-second-view-the-Classic-as-is-eleven-is-the-best-legal-eleven-with-the-bench-in-order-and-C1's-armband", bC0.length === 0 && vC0.model === "plan", bC0.join(" · "));
        if (tC.taken.length) {
          // mutations where a tie-break was taken: the tie-broken eleven judged with none allowed, a stake past the level, and an eleven that gave up more than its stakes
          const far = { L: tC.L, taken: tC.taken.map(function (d, i) { return i ? d : Object.assign({}, d, { stake: tC.level + 0.1 }) }), level: tC.level };
          assert("E-222-mutation-the-tie-broken-eleven-judged-with-no-tie-break-allowed-and-a-stake-past-the-level-are-each-caught",
            (vC.xi.join() === vC0.xi.join() && vC.bench.join() === vC0.bench.join() && vC.cap === vC0.cap ? true : asIsRule(vC, cIds, true, NO_TB).length > 0) && asIsRule(vC, cIds, true, far).length > 0 && asIsRule(vC0, cIds, true, tC).length > 0, "");
          // and the bound alone: an eleven worse than the best by more than the stakes taken, with the block's final made to agree with it
          const give = tC.taken.filter(function (d) { return d.kind === "place"; }).reduce(function (a, d) { return a + Math.abs(d.stake); }, 0);
          let pick = null; vC.xi.forEach(function (sId) { vC.bench.forEach(function (bId) { if (sId !== vC.cap && EN.P[sId].p !== 1 && EN.P[sId].p === EN.P[bId].p) { const d = epG(sId) - epG(bId); if (!pick || d > pick.d) pick = { s: sId, b: bId, d: d }; } }); });
          if (pick && pick.d > give + 0.02) {
            const wv = JSON.parse(JSON.stringify(vC)); wv.xi[wv.xi.indexOf(pick.s)] = pick.b; wv.bench[wv.bench.indexOf(pick.b)] = pick.s;
            const agreeing = { L: { final: { xi: wv.xi, bench: wv.bench, gk2: [].concat(wv.gk2 === undefined || wv.gk2 === null ? [] : wv.gk2), cap: wv.cap } }, taken: tC.taken, level: tC.level };
            const why = asIsRule(wv, cIds, true, agreeing);
            assert("E-222-mutation-an-eleven-worse-than-the-best-by-more-than-the-stakes-taken-is-caught-by-the-bound-alone", why.length === 1 && /below the best/.test(why[0]), why.join(" · "));
          } else console.log("SKIP E-222-mutation-an-eleven-worse-than-the-best-by-more-than-the-stakes-taken-is-caught-by-the-bound-alone — no starter and bench player of one position are further apart than the stakes taken");
        } else console.log("SKIP E-222-mutation-the-tie-broken-eleven-judged-with-no-tie-break-allowed-and-a-stake-past-the-level-are-each-caught — no tie-break was taken on the Classic as-is fifteen in this block, so the eleven is the best legal one and the old mutations below hold it");
        const vOld = F("asIsClassic")(CTX, null);
        if (vOld && vOld.ok && asIsRule(vOld, cIds, true).length) assert("E-222-mutation-the-engine.js-as-is-eleven-is-caught", true, "");
        const vX = JSON.parse(JSON.stringify(vC)), sw = vX.bench.findIndex(function (id) { return EN.P[id].p === EN.P[vX.xi[vX.xi.length - 1]].p; });
        if (sw >= 0) { const t = vX.xi[vX.xi.length - 1]; vX.xi[vX.xi.length - 1] = vX.bench[sw]; vX.bench[sw] = t;
          if (epG(t) > epG(vX.xi[vX.xi.length - 1]) + 0.01) assert("E-222-mutation-an-as-is-eleven-with-a-worse-starter-is-caught", asIsRule(vX, cIds, true, tC).length > 0, ""); }
        const rS = tryRender("TabSquad", { ctx: CTX, ui: { mode: "full", tab: "squad", open: { "sq-asis": true }, reveals: {} }, on: ON, onConfirm: noop, mc: MCP });
        const tS = rS.ok ? visibleText(rS.html).replace(/\s+/g, " ") : "";
        assert("E-222-the-Squad-tab-prints-that-eleven", rS.ok && vC.xi.every(function (id) { return tS.indexOf(CTX.els[id] ? CTX.els[id].web_name : "?") >= 0; }), tS.slice(tS.indexOf("Starting eleven"), tS.indexOf("Starting eleven") + 300));
      }
      const dIds = typeof EN.draftRoster === "function" ? EN.draftRoster().map(function (p) { return p.id; }) : [];
      // E-239 (A): the Draft tab hands asIsDraft player CODES (draftRoster(state, ctx).codes), never element ids, so the two rules
      // below call it with this roster's codes, the app's own path (they passed element ids before, a path the tab never takes)
      const dCodes = dIds.map(function (id) { return CTX.els[id] ? CTX.els[id].code : null; });
      if (dIds.length === 15 && dCodes.every(function (c) { return typeof c === "number"; })) {
        const tD = tbOf(MCP, "draft", dIds), vD = F("asIsDraft")(dCodes, CTX, MCP), bD = asIsRule(vD, dIds, false, tD);
        assert("E-222-the-Draft-as-is-eleven-is-the-best-legal-eleven-on-the-plan's-points-or-differs-only-by-the-tie-breaks-taken-inside-the-level-with-the-bench-in-order-and-the-keeper-last",
          bD.length === 0 && vD.model === "plan", bD.join(" · ") || (tD.taken.length ? tD.taken.length + " tie-break(s) taken on this roster, level " + tD.level : "no tie-break taken on this roster"));
        const vD0 = F("asIsDraft")(dCodes, CTX, MCP_NOSOL), bD0 = asIsRule(vD0, dIds, false, NO_TB);
        assert("E-222-without-a-second-view-the-Draft-as-is-eleven-is-the-best-legal-eleven-with-the-bench-in-order-and-the-keeper-last", bD0.length === 0 && vD0.model === "plan", bD0.join(" · "));
      } else assert("E-222-the-Draft-roster-is-fifteen-players-the-snapshot-holds", false, dIds.length + " ids, codes " + dCodes.join(","));
      /* E-239 (A): the df-asis panel exactly as the tab draws it. TabDraft passes draftRoster(state, ctx).codes, and the plan's
         engine table is keyed by element id: the codes must be mapped first, or the lookup misses and engine.js draws a worse
         eleven (GW15: Roefs and McBurnie in, Tzolakis and Branthwaite out, 0.98 below the best). The rule: on that path the plan
         engine draws it (model "plan"), and with the second view taken away the eleven, the bench order and the keeper last are
         exactly E.bestXI's on the plan's points; with it, asIsRule as above. The mutation is the old path (the raw codes handed to
         asIsMc, engine.js behind it). It bites only where codes differ from element ids, which the live data guarantees; where they
         do not, it is a named skip. */
      {
        const appCodes = F("draftRoster")(baseState, CTX).codes;
        const appIds = appCodes.map(function (c) { const r = F("draftEl")(c, CTX); return r && typeof r.id === "number" ? r.id : null; });
        const differ = appCodes.some(function (c, i) { return c !== appIds[i]; });
        const objs = appIds.map(function (id) { return EN.P[id]; });
        const ruleA = function (v, tb, mc) { const bad = [];
          if (!v || v.ok !== true) return ["no eleven"];
          if (v.model !== "plan") bad.push("drawn by " + (v.model || "engine.js") + ", not the plan's engine");
          if (!mc || !mc.PRE || !mc.PRE.solio) {
            const b = EN.bestXI(objs, g), srt = function (a) { return a.slice().sort(function (x, y) { return x - y; }).join(); };
            const want = b && Array.isArray(b.xi) ? { xi: b.xi.map(function (p) { return p.id; }), bench: (b.bench || []).map(function (p) { return p.id; }).concat(b.benchGk ? [b.benchGk.id] : []) } : null;
            if (!want) bad.push("E.bestXI drew nothing");
            else { if (srt(v.xi) !== srt(want.xi)) bad.push("eleven is not E.bestXI's"); if (v.bench.join() !== want.bench.join()) bad.push("bench not in E.bestXI's order with the keeper last"); }
          } else bad.push.apply(bad, asIsRule(v, appIds, false, tb));
          if (!v.bench.length || !EN.P[v.bench[v.bench.length - 1]] || EN.P[v.bench[v.bench.length - 1]].p !== 1) bad.push("the keeper is not last on the bench");
          return bad; };
        if (appIds.length === 15 && appIds.every(function (id) { return id !== null && EN.P[id]; })) {
          const v0 = F("asIsDraft")(appCodes, CTX, MCP_NOSOL), v1 = F("asIsDraft")(appCodes, CTX, MCP), tA = tbOf(MCP, "draft", appIds);
          const r0 = ruleA(v0, NO_TB, MCP_NOSOL), r1 = ruleA(v1, tA, MCP);
          assert("E-239-A-the-Draft-as-is-eleven-on-the-tab's-own-path-(roster-codes)-is-drawn-by-the-plan-engine-and-is-E.bestXI-on-the-plan's-points",
            r0.length === 0 && r1.length === 0, r0.concat(r1).join(" · ") + " · " + (v0 ? v0.xi.map(function (id) { return CTX.els[id] ? CTX.els[id].web_name : id; }).join(",") : "none"));
          if (differ) {
            // the old asIsDraft, as it stood: the raw codes straight to asIsMc, engine.js's eleven behind it
            const oldPath = function (codes, mc) { const vp = F("asIsMc")(codes, mc, false); if (vp) return vp;
              const r = F("draftXIBase")(codes, CTX); return { ok: r.ids.length === 11, formation: String(r.formation || ""), xi: r.ids.slice(), bench: r.benchIds.slice() }; };
            const m0 = ruleA(oldPath(appCodes, MCP_NOSOL), NO_TB, MCP_NOSOL), m1 = ruleA(oldPath(appCodes, MCP), tA, MCP);
            assert("E-239-A-mutation-the-raw-codes-handed-to-asIsMc-(the-old-path)-are-caught", m0.length > 0 && m1.length > 0 && F("asIsMc")(appCodes, MCP_NOSOL, false) === null, m0.join(" · "));
          } else console.log("SKIP E-239-A-mutation-the-raw-codes-handed-to-asIsMc-(the-old-path)-are-caught — on this snapshot every roster code equals its element id, so the old path cannot miss");
          // and a planted keeper-first bench (the engine.js fallback's order before E-239) is caught
          if (v0 && v0.ok && v0.bench.length === 4) { const kf = JSON.parse(JSON.stringify(v0)); kf.bench = kf.bench.slice(-1).concat(kf.bench.slice(0, -1));
            assert("E-239-A-mutation-a-keeper-first-bench-is-caught", ruleA(kf, NO_TB, MCP_NOSOL).length > 0, kf.bench.join()); }
        } else assert("E-239-A-the-tab's-roster-codes-map-to-fifteen-players-the-plan-engine-holds", false, appCodes.join(",") + " -> " + appIds.join(","));
      }
    }
  }

  // 4. The Chips tab's dated steps: one per chip week of the plan of record, in its order, each with that week's deadline.
  const ct = F("chipTimelineView")(MCP, CTX);
  const want = (MCP.PLAN.plan && Array.isArray(MCP.PLAN.plan.weeks) ? MCP.PLAN.plan.weeks : []).filter(function (w) { return typeof w.chip === "string" && w.chip; });
  assert("first-sight-chip-steps-are-the-plan's-chip-weeks-with-their-deadlines", ct.length === want.length && ct.every(function (c, i) {
    const ev = (CTX.events || []).filter(function (e) { return Number(e.id) === want[i].gw; })[0];
    const own = function (iso) { const t = Date.parse(iso); if (!isFinite(t)) return ""; const d = new Date(t + 2 * 3600000);
      return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()] + " " + d.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " +
        String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
    return c.gw === want[i].gw && c.when === (ev && ev.deadline_time ? own(ev.deadline_time) : "");
  }), ct.map(function (c) { return c.chip + " GW" + c.gw + " " + c.when; }).join(" · "));
  assert("first-sight-chip-steps-are-not-shown-on-another-plan's-PRE", F("chipTimelineView")(Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { hash: "x" }) }), CTX).length === 0, "");

  // 6. The Squad tab's selling prices are FPL's own (the baked transfer record) wherever the block carries one; moving a baked
  //    price moves the row, so the display cannot fall back to a price seeded from the season start.
  {
    const SB = MCP && MCP.MC && MCP.MC.classic && MCP.MC.classic.sell ? MCP.MC.classic.sell : null;
    const sqHtml = function (mc) { const r = tryRender("TabSquad", { ctx: CTX, ui: { mode: "full", tab: "squad", open: {}, reveals: {} }, on: ON, onConfirm: noop, mc: mc }); return r.ok ? r.html : ""; };
    const sellOf = function (html, name) { const i = html.indexOf(">" + name + " "); if (i < 0) return null; const m = /sell £(\d+\.\d)m/.exec(html.slice(i, i + 600)); return m ? Number(m[1]) : null; };
    if (SB) {
      const h = sqHtml(MCP), bad = [];
      CTX.squadIds.forEach(function (id) { const b = SB[String(id)], nm = CTX.els[id].web_name, v = sellOf(h, nm); if (b && typeof b.sell === "number" && v !== Math.round(b.sell * 10) / 10) bad.push(nm + " shows " + v + ", FPL " + b.sell); });
      assert("first-sight-Squad-sell-prices-are-FPL's-own", bad.length === 0, bad.join(" · "));
      const id0 = CTX.squadIds.filter(function (id) { return SB[String(id)]; })[0];
      if (id0) {
        const M2 = clone(MCP.MC); M2.classic.sell[String(id0)].sell = Math.round((M2.classic.sell[String(id0)].sell + 0.7) * 10) / 10;
        const v2 = sellOf(sqHtml(Object.assign({}, MCP, { MC: M2 })), CTX.els[id0].web_name);
        assert("first-sight-Squad-mutation-a-moved-baked-price-moves-the-row", v2 === M2.classic.sell[String(id0)].sell, CTX.els[id0].web_name + " " + v2);
      }
    }
  }
  // 7. The Now tab never reports a week in play as scored.
  {
    const cur = Number(CTX.currentEvent);
    const standKV = function (ctx) { const r = tryRender("TabCommand", Object.assign({}, FIX.TabCommand.props, { ctx: ctx, ui: { mode: "full", tab: "command", open: { "cmd-stand": true }, reveals: {} } })); return r.ok ? visibleText(r.html) : "threw"; };
    const mk = function (fin) { const L = clone(CTX.live); L.entry = Object.assign({}, L.entry || {}, { current_event: cur, summary_event_points: 29 }); return Object.assign({}, CTX, { live: L, events: clone(CTX.events).map(function (e) { if (Number(e.id) === cur) e.finished = fin; return e; }) }); };
    const tIn = standKV(mk(false)), tFin = standKV(mk(true));
    assert("first-sight-Now-tab-says-so-far-while-the-week-is-in-play", tIn.indexOf("GW" + cur + " so far 29, not final") >= 0 && tIn.indexOf("GW" + cur + " points") < 0, tIn.slice(0, 200));
    assert("first-sight-Now-tab-reports-the-finished-week-as-points", tFin.indexOf("GW" + cur + " points") >= 0 && tFin.indexOf("so far") < 0, "");
  }
  // 4b. After the waivers (the sign-now phase most builds ship in), the Draft step is verbs only and any figure sits in the Why reveal.
  if (MCP_SETTLED) {
    const rs = tryRender("GwActionCard", Object.assign({}, FIX.GwActionCard.props, { mode: "full", mc: MCP_SETTLED, reveals: { "ld-why": true } }));
    const ds = rs.ok ? /<div class="panel" data-testid="ld-draft">([\s\S]*?)<\/div><\/div>/.exec(rs.html) : null, wd = rs.ok ? /data-testid="ld-why-draft">([\s\S]*?)<\/div>/.exec(rs.html) : null;
    const dsT = ds ? visibleText(ds[1]) : "", wdT = wd ? visibleText(wd[1]) : "";
    assert("first-sight-sign-now-Draft-step-is-verbs-only-and-its-figures-sit-in-Why", rs.ok && (!ds || (!/[+−]\d/.test(dsT) && (!wd || /^Draft:/.test(wdT)))), "step «" + dsT + "» · Why «" + wdT + "»");
  }
  // 5. A flagged sale says why it goes; an unflagged one carries nothing.
  const lv = F("landingPlanView")(MCP, CTX, { locked: false, overrides: 0 });
  if (lv.state === "solved" && lv.pairs.length) {
    const outs = (MCP.PLAN.plan.weeks[0].out || []);
    const flagsM = Object.assign({}, CTX.flags), first = outs[0];
    flagsM[first] = Object.assign({}, flagsM[first] || {}, { flagged: true, status: "s" });
    const lvM = F("landingPlanView")(MCP, Object.assign({}, CTX, { flags: flagsM }), { locked: false, overrides: 0 });
    const nameOut = F("nameOf")(CTX, first);
    assert("first-sight-a-flagged-sale-says-why", lvM.pairs.some(function (p) { return p.out === MCP.E.P[first].n && p.why === "suspended"; }), nameOut + " → " + JSON.stringify(lvM.pairs));
    const WORD = { i: "injured", s: "suspended", d: "doubtful", u: "unavailable", n: "not available" };
    const reasonBad = lv.pairs.filter(function (p) { const f = CTX.flags[p.outId]; const want = f && f.flagged ? (WORD[f.status] || f.status || "flagged") : ""; return p.why !== want; });
    assert("first-sight-sale-reasons-match-the-flags", reasonBad.length === 0, reasonBad.map(function (p) { return p.out + " «" + p.why + "»"; }).join(", "));
  }
}

// the visible text of the df-assault panel alone (up to the claims sheet's section)
function assaultText(html) {
  const i = html.indexOf('data-testid="df-assault"'), a = i >= 0 ? html.lastIndexOf("<", i) : -1, j = a >= 0 ? html.indexOf('data-testid="sec-df-claims"', a) : -1, b = j >= 0 ? html.lastIndexOf("<", j) : -1;
  const h = a >= 0 ? html.slice(a, b > a ? b : html.length) : "";
  return visibleText(h.replace(/&amp;/g, "&")).replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").replace(/ ,/g, ",");
}
/* The audit of 30 Nov (E-217): the header names the Draft claim's close while it is ahead, and labels the deadline Classic. */
{
  const wt = CTX && CTX.draft && typeof CTX.draft.waiversTime === "string" ? Date.parse(CTX.draft.waiversTime) : NaN;
  if (isFinite(wt)) {
    const hdr = function (iso) { const r = tryRender("Header", { ctx: F("buildCtx")(LIVE, baseState, iso), busy: false, onRefresh: noop, onMenu: noop, menuOpen: false }); return r.ok ? visibleText(r.html) : ""; };
    const hdrOk = function (t) { return /Draft claims \S.* left/.test(t) && /Classic .*(to deadline|deadline closed|deadline unknown)/.test(t); };
    const before = hdr(new Date(wt - 6 * 3600000).toISOString()), after = hdr(new Date(wt + 60000).toISOString());
    assert("E-217-audit-the-header-names-the-Draft-claim's-close-while-it-is-ahead-and-labels-the-deadline-Classic", hdrOk(before), before);
    assert("E-217-audit-mutation-after-the-waiver-time-the-header-drops-the-Draft-countdown", !hdrOk(after) && /Classic /.test(after), after);
  }
}
/* The audit of 30 Nov (E-217): the Draft step does not hang on the Classic plan. With the solved plan set aside (here, a PRE from
   another plan), the app's own card still carries the claims sheet's instruction; the mutation is the card with no Draft data. */
if (MCP_PRERUN) {
  const asideMc = Object.assign({}, MCP_PRERUN, { PRE: Object.assign({}, MCP_PRERUN.PRE, { hash: "another-plan" }) });
  const card = function (mc) { const r = tryRender("GwActionCard", { plan: PLAN, ctx: CTX, mode: "simple", reveals: {}, onReveal: noop, onConfirm: noop, mc: mc }); return r.ok ? r.html : ""; };
  const dc = F("draftClaimsView")(asideMc, CTX.now, 0), want = (dc.act || dc.line || "").slice(0, 40);
  const keepsOk = function (h) { const i = h.indexOf('data-testid="ld-draft-app"'); if (!want || i < 0) return false; const j = h.indexOf("</div></div>", i);
    return visibleText(h.slice(h.lastIndexOf("<", i), j > i ? j : h.length).replace(/&amp;/g, "&")).replace(/&#x27;|&#39;/g, "'").indexOf(want) >= 0; };
  const hA = card(asideMc);
  assert("E-217-audit-with-the-solved-plan-set-aside-the-landing-keeps-the-Draft-step", keepsOk(hA), "want «" + want + "» · aside " + (hA.indexOf('data-testid="ld-aside"') >= 0));
  assert("E-217-audit-mutation-a-card-without-Draft-data-has-no-Draft-step", !keepsOk(card(null)), "");
}
/* The audit of 30 Nov (E-217): a build made before the waiver run and opened after the run's time says so on every Draft panel,
   with one predicate (the run has happened), never "claims to lodge", "until then every move is a claim" or "your claim order". */
if (MCP_PRERUN && WV_PASSED) {
  const draw = function (iso) { const r = tryRender("TabDraft", { ctx: F("buildCtx")(LIVE, baseState, iso), ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP_PRERUN });
    return r.ok ? visibleText(r.html.replace(/&amp;/g, "&")).replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ") + " " + r.html : "threw " + (r.err && r.err.message); };
  const settledOk = function (t) {
    const bad = ["Claims to lodge, in this order", "Until then every move is a claim", "before waivers settle.", "Your claim order", "waiver claim"].filter(function (x) { return t.indexOf(x) >= 0; });
    const need = ["Waivers have settled: what still applies", "after this build was made", 'data-testid="df-solved-before"', "Your place at the run just gone"].filter(function (x) { return t.indexOf(x) < 0; });
    return { ok: bad.length === 0 && need.length === 0, why: "still says " + JSON.stringify(bad) + " · missing " + JSON.stringify(need) };
  };
  const a = settledOk(draw(WV_PASSED)), b = settledOk(draw(WV_BEFORE));
  assert("E-217-audit-a-pre-run-build-opened-after-the-run's-time-says-so-on-every-Draft-panel", a.ok, a.why);
  assert("E-217-audit-mutation-the-same-build-before-the-run's-time-still-reads-as-a-claims-sheet", !b.ok, b.why);
}
/* E-217 (30 Nov 2026): the Draft full assault, as rules over whatever block is committed, each with a mutation. Restated
   after the round's review (two reviewers, two skeptics per finding): the fifteen follows the waiver phase exactly as the
   claims sheet lodges it (a flagged add held back; after the run a locked player only from the next run, E-203); the
   weekly plan leaves out the players the waiver model hands to rivals; the head-to-heads are paired (one simulation, three
   sides); the place after the run is a range (E-205); and no week left means no assault. */
{
  const A = MCP && MCP.PRE ? MCP.PRE.draftAssault : null;
  const DA = require(path.join(ROOT, "pipeline", "draft_assault.cjs")).draftAssault, ANx = require(path.join(ROOT, "src", "mc_analysis.js"));
  if (A && A.ok === true) {
    const E = MCP.E, P = E.P, roster0 = E.draftRoster().map(function (p) { return p.id; }), today = new Set(roster0), poolIds = new Set(E.waiverPool().map(function (p) { return p.id; }));
    const applied = function (X) { const r = roster0.slice(); (X.best.moves || []).forEach(function (m) { const k = r.indexOf(m.drop); if (k >= 0) r[k] = m.add; }); return r.slice().sort(); };
    const legal = function (X) {
      const r = X.best.roster, cnt = { 1: 0, 2: 0, 3: 0, 4: 0 };
      r.forEach(function (id) { if (P[id]) cnt[P[id].p]++; });
      const shape = r.length === 15 && new Set(r).size === 15 && cnt[1] === 2 && cnt[2] === 5 && cnt[3] === 5 && cnt[4] === 3;
      const addsFromPool = r.every(function (id) { return today.has(id) || poolIds.has(id); });
      const addsFit = r.every(function (id) { return today.has(id) || (P[id] && P[id].st === "a"); });
      const movesOk = (X.best.moves || []).every(function (m) { return P[m.add] && P[m.drop] && P[m.add].p === P[m.drop].p && poolIds.has(m.add) && P[m.add].st === "a"; });
      const isApplied = JSON.stringify(applied(X)) === JSON.stringify(r.slice().sort());
      return { ok: shape && addsFromPool && addsFit && movesOk && isApplied, why: "shape " + JSON.stringify(cnt) + " · adds from the pool " + addsFromPool + " · adds fit " + addsFit + " · moves like for like " + movesOk + " · today's roster with the moves " + isApplied };
    };
    const weeklyOk = function (X, processed) {
      const signed = new Set((X.best.moves || []).map(function (m) { return m.add; })), dropped = new Set((X.best.moves || []).map(function (m) { return m.drop; }).concat(X.droppedHere || [])), rival = new Set(X.rivalTaken || []); let ok = true;
      // this week belongs to the claims sheet (the audit of 30 Nov): the weekly plan starts the week after
      if ((X.weekly || []).some(function (w) { return w.gw === X.gw && (w.moves || []).length; })) ok = false;
      (X.weekly || []).forEach(function (w) { (w.moves || []).forEach(function (m) {
        if (!P[m.add] || !P[m.drop] || P[m.add].p !== P[m.drop].p || !poolIds.has(m.add) || P[m.add].st !== "a" || today.has(m.add) || signed.has(m.add) || dropped.has(m.add) || rival.has(m.add)) ok = false;
        if (processed && w.gw === X.gw && P[m.add].ds === "l") ok = false;
        signed.add(m.add); dropped.add(m.drop); }); });
      if (processed && X.rosterAt && (X.rosterAt[X.gw] || []).some(function (id) { return !today.has(id) && P[id] && P[id].ds === "l"; })) ok = false;
      return ok;
    };
    const lg = legal(A);
    assert("E-217-the-fifteen-is-legal-fit-and-today's-roster-with-its-moves-each-a-pool-player-for-a-same-position-drop", lg.ok, lg.why);
    const m1 = JSON.parse(JSON.stringify(A)), fwd = Object.keys(P).map(Number).filter(function (id) { return P[id].p === 4 && !m1.best.roster.includes(id); })[0];
    const def = m1.best.roster.filter(function (id) { return P[id] && P[id].p === 2; })[0]; m1.best.roster[m1.best.roster.indexOf(def)] = fwd;
    assert("E-217-mutation-an-illegal-fifteen-is-caught", !legal(m1).ok, "");
    const rivalOwned = Object.keys(P).map(Number).filter(function (id) { return !today.has(id) && !poolIds.has(id) && P[id].p === 3; })[0];
    if (rivalOwned) { const m2 = JSON.parse(JSON.stringify(A)), mid = m2.best.roster.filter(function (id) { return P[id] && P[id].p === 3; })[0]; m2.best.roster[m2.best.roster.indexOf(mid)] = rivalOwned;
      assert("E-217-mutation-a-rival-owned-player-in-the-fifteen-is-caught", !legal(m2).ok, ""); }
    const flagged = E.waiverPool().filter(function (p) { return p.st !== "a" && p.p === 3; })[0];
    if (flagged) { const m2b = JSON.parse(JSON.stringify(A)), mid = roster0.filter(function (id) { return P[id].p === 3 && m2b.best.roster.includes(id); })[0];
      m2b.best.roster[m2b.best.roster.indexOf(mid)] = flagged.id; m2b.best.moves.push({ add: flagged.id, drop: mid, when: "claim", from: A.gw });
      assert("E-217-mutation-a-flagged-add-in-the-fifteen-is-caught", !legal(m2b).ok, P[flagged.id].n + " " + P[flagged.id].st); }
    const held = (A.best.held || []).length;
    /* E-225 restated (E-193): with a week-first sheet before the run, the fifteen is today's roster with the sheet's first choices
       (the claims it lodges), worth that roster's Draft value to the re-draft; with an older sheet, the solved roster as before. */
    const CW = MCP.PRE && MCP.PRE.claims && MCP.PRE.claims.rule === "week-first" ? MCP.PRE.claims : null;
    const wfRoster = CW ? (function () { const r = roster0.slice(); CW.sheet.filter(function (q) { return q.kind === "first"; }).forEach(function (q) { const k = r.indexOf(q.drop); if (k >= 0) r[k] = q.add; }); return r; })() : null;
    const solvedOk = function (X) { return (X.best.held || []).length > 0 || X.waiversProcessed || (CW
      ? JSON.stringify(X.best.roster.slice().sort()) === JSON.stringify(wfRoster.slice().sort()) && Math.abs(X.values.toRedraft.best - E.squadValue(wfRoster.map(function (i) { return P[i]; }), X.gw, X.dEnd, false)) <= 0.06
      : JSON.stringify(X.best.roster.slice().sort()) === JSON.stringify(MCP.PLAN.draft.roster.slice().sort()) && Math.abs(X.values.toRedraft.best - MCP.PLAN.draft.value) <= 0.06); };
    assert("E-217-with-nothing-held-before-the-run-the-fifteen-is-the-solved-roster-worth-its-value" + (CW ? " (E-225: the week-first sheet's first choices)" : ""), solvedOk(A),
      held + " held · processed " + A.waiversProcessed + " · " + A.values.toRedraft.best + " against " + (CW ? "the first choices' roster" : MCP.PLAN.draft.value));
    if (CW && !held && !A.waiversProcessed && JSON.stringify(MCP.PLAN.draft.roster.slice().sort()) !== JSON.stringify(wfRoster.slice().sort())) {
      const m6 = JSON.parse(JSON.stringify(A)); m6.best.roster = MCP.PLAN.draft.roster.slice();
      assert("E-225-mutation-the-solver's-fifteen-in-place-of-the-sheet's-first-choices-is-caught", !solvedOk(m6), ""); }
    if (!held && !A.waiversProcessed) { const m5 = JSON.parse(JSON.stringify(A)); m5.values.toRedraft.best += 1;
      assert("E-217-mutation-a-fifteen-valued-off-the-solve-is-caught", !solvedOk(m5), ""); }
    assert("E-217-the-weekly-plan-signs-fit-pool-players-like-for-like-never-twice-never-back-and-none-the-model-gives-a-rival", weeklyOk(A, A.waiversProcessed), JSON.stringify(A.rivalTaken));
    { const m9 = JSON.parse(JSON.stringify(A)), fa = E.freeAgents().filter(function (p) { return p.st === "a" && p.p > 1 && !(A.rivalTaken || []).includes(p.id); })[0];
      if (fa) { const dr = A.best.roster.filter(function (id) { return P[id] && P[id].p === fa.p; })[0]; m9.weekly[0].moves.push({ add: fa.id, drop: dr, gain: 1 });
        assert("E-217-mutation-a-weekly-line-in-the-sheet's-own-week-is-caught", !weeklyOk(m9, false), P[fa.id].n); } }
    { const firstAdd = (function () { for (const w of A.weekly) for (const m of w.moves) return m.add; return null; })();
      if (firstAdd) { const m11 = JSON.parse(JSON.stringify(A)); m11.droppedHere = [firstAdd];
        assert("E-217-mutation-a-weekly-line-signing-back-this-gameweek's-own-drop-is-caught", !weeklyOk(m11, false), P[firstAdd].n); } }
    // flags before trades: every ask is for a fit player and carries the week it first counts
    const asksOk = function (X) { return (X.trades || []).every(function (t) { return P[t.get] && P[t.get].st === "a" && typeof t.from === "number" && t.from >= X.gw; }); };
    assert("E-217-every-trade-ask-is-for-a-fit-player-and-carries-the-week-it-first-counts", asksOk(A), JSON.stringify(A.trades));
    { const flaggedP = Object.keys(P).map(Number).filter(function (id) { return P[id].st !== "a" && !today.has(id); })[0];
      if (flaggedP && (A.trades || []).length) { const m10 = JSON.parse(JSON.stringify(A)); m10.trades[0].get = flaggedP;
        assert("E-217-mutation-a-trade-ask-for-a-flagged-player-is-caught", !asksOk(m10), P[flaggedP].n + " " + P[flaggedP].st); } }
    const floorOk = function (X) { return X.values.toRedraft.weekly >= X.values.toRedraft.best - 0.05 && Array.isArray(X.lookaheads) && X.lookaheads.every(function (t) { return t.total <= X.values.toRedraft.weekly + 0.05; }); };
    { const m6 = JSON.parse(JSON.stringify(A)); m6.values.toRedraft.weekly = m6.values.toRedraft.best - 1;
      assert("E-217-mutation-a-weekly-plan-worth-less-than-the-fifteen-is-caught", !floorOk(m6), ""); }
    assert("E-217-the-weekly-plan-is-worth-at-least-the-fifteen-held-and-is-the-best-look-ahead-tried", floorOk(A),
      A.values.toRedraft.weekly + " against " + A.values.toRedraft.best + " · " + JSON.stringify(A.lookaheads));
    const m3 = JSON.parse(JSON.stringify(A)), firstDrop = (function () { for (const w of m3.weekly) for (const m of w.moves) return m.drop; return (m3.best.moves[0] || {}).drop; })();
    if (firstDrop) { m3.weekly.push({ gw: 99, moves: [{ add: firstDrop, drop: m3.best.roster.filter(function (id) { return P[id] && P[firstDrop] && P[id].p === P[firstDrop].p; })[0], gain: 1 }] });
      assert("E-217-mutation-a-weekly-line-signing-back-a-dropped-player-is-caught", !weeklyOk(m3, false), ""); }
    // the rivals' modelled claims at this run, recomputed here as buildClaimSheet runs them
    if (!A.waiversProcessed) {
      const mineL = (MCP.PRE.claims && Array.isArray(MCP.PRE.claims.sheet) ? MCP.PRE.claims.sheet : []).map(function (c) { return { add: c.add, drop: c.drop }; });
      const rt = E.waiverSim(mineL, E.rivalClaimLists(A.gw, A.dEnd, ANx.MC_RIVAL_TOP), E.waiverOrder()).log.filter(function (x) { return x.ok && x.who !== MCP.MC.draft.me; }).map(function (x) { return x.add; });
      assert("E-217-before-the-run-the-left-out-players-are-the-waiver-model's-rival-claims", JSON.stringify(rt.slice().sort()) === JSON.stringify((A.rivalTaken || []).slice().sort()), JSON.stringify(rt) + " against " + JSON.stringify(A.rivalTaken));
      const rOut = rt.filter(function (id) { return P[id] && P[id].p > 1; })[0];
      if (rOut) { const m4 = JSON.parse(JSON.stringify(A)), dr = m4.best.roster.filter(function (id) { return P[id] && P[id].p === P[rOut].p && today.has(id); })[0];
        m4.weekly.push({ gw: 98, moves: [{ add: rOut, drop: dr, gain: 1 }] });
        assert("E-217-mutation-a-weekly-line-signing-a-player-the-model-gives-a-rival-is-caught", !weeklyOk(m4, false), P[rOut].n); }
    }
    const sum = A.h2h.filter(function (h) { return h.ok; }).reduce(function (s, h) { return s + h.winAssault; }, 0);
    const winsOk = function (X) { const t = X.h2h.filter(function (h) { return h.ok; }).reduce(function (s2, h) { return s2 + h.winAssault; }, 0); return X.winsAssault === null ? X.h2h.every(function (h) { return !h.ok; }) : Math.abs(t - X.winsAssault) <= 0.06; };
    assert("E-217-the-head-to-head-expected-wins-are-the-sum-of-the-win-chances", winsOk(A), sum.toFixed(2) + " against " + A.winsAssault);
    if (A.winsAssault !== null) { const m7 = JSON.parse(JSON.stringify(A)); m7.winsAssault += 0.5; assert("E-217-mutation-expected-wins-off-the-win-chances-are-caught", !winsOk(m7), ""); }
    // paired: one simulation, three sides; recomputed here for the first match
    const h0 = A.h2h.filter(function (h) { return h.ok; })[0];
    if (h0 && A.rosterAt && A.rosterAt[h0.gw]) {
      const side = function (ids) { return E.sideFromRoster(ids.map(function (i) { return P[i]; }), h0.gw); }, opp = E.sideFromRoster(E.draftRoster(h0.opp), h0.gw);
      const S = E.simulate(h0.gw, [side(roster0), side(A.rosterAt[h0.gw]), opp], h0.draws, h0.seed); let w0 = 0, w1 = 0;
      for (let k = 0; k < h0.draws; k++) { if (S[0][k] > S[2][k]) w0++; if (S[1][k] > S[2][k]) w1++; }
      const r3 = function (x) { return Math.round(x * 1000) / 1000; }, pairedOk = function (h) { return r3(w0 / h0.draws) === h.winNow && r3(w1 / h0.draws) === h.winAssault; };
      const unpaired = r3(E.h2h(h0.gw, side(A.rosterAt[h0.gw]), opp, h0.draws, h0.seed).win);
      assert("E-217-the-head-to-heads-are-paired-one-simulation-three-sides", pairedOk(h0), "GW" + h0.gw + " " + h0.winNow + "/" + h0.winAssault + " against " + r3(w0 / h0.draws) + "/" + r3(w1 / h0.draws));
      const hm = Object.assign({}, h0, { winAssault: unpaired !== h0.winAssault ? unpaired : r3(h0.winAssault + 0.01) });
      assert("E-217-mutation-an-unpaired-assault-figure-is-caught", !pairedOk(hm), "unpaired " + unpaired);
    }
    // the place before the run is the run's own order
    if (!A.waiversProcessed) { const k = E.waiverOrder().indexOf(MCP.MC.draft.me) + 1, pre0 = function (X) { return !!X.place && X.place.min === k && X.place.max === k && X.place.run === X.gw; };
      assert("E-217-before-the-run-the-place-is-the-run's-own-order", pre0(A), JSON.stringify(A.place));
      const m8 = JSON.parse(JSON.stringify(A)); m8.place.min = k === 1 ? 2 : k - 1; assert("E-217-mutation-another-place-before-the-run-is-caught", !pre0(m8), ""); }
    // after the run: a flipped copy with the three best fit pool players locked, the sheet built as the build builds it
    try {
      const MCs = JSON.parse(JSON.stringify(MCP.MC)); MCs.draft.waiversProcessed = true;
      const E0 = MCB.MCEngine.create(MCs), g0 = A.gw, dE = A.dEnd;
      const top = E0.waiverPool().filter(function (p) { return p.st === "a"; }).sort(function (a, b) { return E0.epRange(b, g0, dE) - E0.epRange(a, g0, dE); }).slice(0, 3).map(function (p) { return p.id; });
      MCs.players.forEach(function (p) { if (top.includes(p.id)) p.ds = "l"; });
      const Es = MCB.MCEngine.create(MCs), Ss = ANx.buildDraftSheet(Es, MCs, MCP.PLAN.draft.pairs, { fitOnly: true });
      const As = DA(Es, MCs, MCP.PLAN, { claims: Ss, trades: MCP.PRE.trades }, ANx);
      const PsL = Es.P, lockedAt0 = As.ok ? (As.rosterAt[g0] || []).filter(function (id) { return !today.has(id) && PsL[id].ds === "l"; }) : ["not ok"];
      const lockedLine = As.ok ? (As.weekly[0].moves || []).filter(function (m) { return PsL[m.add].ds === "l"; }) : [];
      const nextOk = As.ok && As.best.moves.every(function (m) { return PsL[m.add].ds === "l" ? m.when === "next" && m.from === g0 + 1 && m.land === null : m.when === "sign" && m.from === g0; });
      assert("E-217-after-the-run-no-locked-player-is-fielded-or-signed-this-week-and-each-next-run-claim-starts-the-week-after",
        As.ok && lockedAt0.length === 0 && lockedLine.length === 0 && nextOk, "locked " + top.map(function (i) { return PsL[i].n; }).join(", ") + " · fielded at GW" + g0 + " " + JSON.stringify(lockedAt0) + " · lines " + lockedLine.length + " · moves " + JSON.stringify(As.best && As.best.moves));
      const pr = ANx.waiverPlaceRange(MCs, g0 + 1);
      const placeOk = function (X) { return X.ok && !!pr && X.place.run === g0 + 1 && X.place.min === pr.min && X.place.max === pr.max; };
      assert("E-217-after-the-run-the-place-is-the-next-run's-range-not-today's-pick", placeOk(As), JSON.stringify(As.place) + " against " + JSON.stringify(pr));
      const pick = Es.waiverOrder().indexOf(MCs.draft.me) + 1, As2 = JSON.parse(JSON.stringify(As)); As2.place = { run: g0 + 1, min: pick, max: pick, of: As.place.of, after: As.place.after, known: true };
      if (pr && (pr.min !== pick || pr.max !== pick)) assert("E-217-mutation-today's-pick-as-the-place-after-the-run-is-caught", !placeOk(As2), "pick " + pick + " against " + pr.min + "–" + pr.max);
      // the panel after the run, rendered: the place sentence is the range, the week's lead is "sign now", the tags follow each move
      const mcS = { MC: MCs, PLAN: MCP.PLAN, PRE: Object.assign({}, MCP.PRE, { claims: Ss, draftAssault: As }), E: Es };
      const settledText = function (X) {
        const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: {}, reveals: { "df-assault-weekly": true } }, on: ON, state: baseState, onLeague: noop, mc: Object.assign({}, mcS, { PRE: Object.assign({}, mcS.PRE, { draftAssault: X }) }) });
        return r.ok ? assaultText(r.html) : "threw " + (r.err && r.err.message);
      };
      const ordS = function (n) { const m = n % 100, sfx = m >= 11 && m <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"; return n + sfx; };
      const settledOk = function (X, tx) {
        const want = "Your place at the GW" + (g0 + 1) + " run: " + (pr.min === pr.max ? ordS(pr.min) : ordS(pr.min) + " to " + ordS(pr.max)) + " of " + pr.of;
        const lead = X.weekly[0] && X.weekly[0].moves.length === 0 && tx.indexOf("GW" + g0 + " the sign-now part above, nothing more this week") >= 0;
        const tag = function (m) { return m.when === "sign" ? "sign" : m.when === "next" ? "GW" + m.from + " run" : "claim"; };
        const tags = X.best.moves.every(function (m) { return X.best.roster.indexOf(m.add) >= 0 ? tx.indexOf(PsL[m.add].n + " (" + tag(m) + ")") >= 0 : tx.indexOf(PsL[m.add].n + " (" + tag(m) + ") for " + PsL[m.drop].n) >= 0; });
        return !!pr && tx.indexOf(want) >= 0 && tx.indexOf("in the waiver order") < 0 && lead && tags && tx.indexOf("below the claims above") < 0 && tx.toLowerCase().indexOf("tonight") < 0;
      };
      const tS = settledText(As);
      assert("E-217-after-the-run-the-panel-prints-the-place-range-the-sign-now-lead-and-each-move's-tag", settledOk(As, tS), tS.slice(0, 1600));
      if (pr && (pr.min !== pick || pr.max !== pick)) assert("E-217-mutation-the-panel-printing-today's-pick-after-the-run-is-caught", !settledOk(As, settledText(As2)), "");
      const As3 = JSON.parse(JSON.stringify(As)); (As3.best.moves || []).forEach(function (m) { m.when = m.when === "sign" ? "claim" : "sign"; });
      if (As3.best.moves.length) assert("E-217-mutation-swapped-claim-and-sign-tags-after-the-run-are-caught", !settledOk(As, settledText(As3)), "");
      const mut = JSON.parse(JSON.stringify(As)), lk = top.filter(function (id) { return PsL[id].p > 1; })[0];
      if (lk && mut.ok) { const dr = mut.rosterAt[g0].filter(function (id) { return PsL[id].p === PsL[lk].p; })[0]; mut.rosterAt[g0][mut.rosterAt[g0].indexOf(dr)] = lk; mut.weekly[0].moves.push({ add: lk, drop: dr, gain: 1 });
        const lockedAgain = (mut.rosterAt[g0] || []).filter(function (id) { return !today.has(id) && PsL[id].ds === "l"; }).length + mut.weekly[0].moves.filter(function (m) { return PsL[m.add].ds === "l"; }).length;
        assert("E-217-mutation-a-locked-player-fielded-this-week-after-the-run-is-caught", lockedAgain > 0, PsL[lk].n); }
    } catch (e) { assert("E-217-after-the-run-no-locked-player-is-fielded-or-signed-this-week-and-each-next-run-claim-starts-the-week-after", false, "threw " + e.message); }
    // no week left before the re-draft: no assault, and it says why
    try {
      const MCn = JSON.parse(JSON.stringify(MCP.MC)); MCn.draft.league.redraft.fromGw = MCn.gw.next;
      const En = MCB.MCEngine.create(MCn), An = DA(En, MCn, MCP.PLAN, { claims: MCP.PRE.claims, trades: MCP.PRE.trades }, ANx);
      assert("E-217-with-no-week-left-before-the-re-draft-there-is-no-assault-and-it-says-why", An.ok === false && /no Draft gameweek is left/.test(String(An.why)), JSON.stringify(An).slice(0, 160));
    } catch (e) { assert("E-217-with-no-week-left-before-the-re-draft-there-is-no-assault-and-it-says-why", false, "threw " + e.message); }
    const opensOk = function (mc) {
      const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: {}, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: mc }), v = F("draftAssaultView")(mc, CTX.now, 0);
      return r.ok && r.html.indexOf('data-testid="df-assault-fifteen"') >= 0 && r.html.indexOf('data-testid="df-assault-values"') >= 0 && v.ok && v.fifteen.reduce(function (n, x) { return n + x.names.length; }, 0) === 15;
    };
    assert("E-217-the-Draft-tab-opens-on-the-assault-with-its-fifteen-and-values", opensOk(MCP), "");
    if (MCP_NOASSAULT) assert("E-217-mutation-a-build-without-the-assault-does-not-pass-for-one", !opensOk(MCP_NOASSAULT), "");
    // the eleven to set this week with the fifteen (the audit of 30 Nov): eleven of the fifteen, a legal shape, the best by the engine
    const xiOk = function (X) {
      const x = X.xiNow; if (!x || !Array.isArray(x.xi) || x.xi.length !== 11) return false;
      const ros = (X.rosterAt && X.rosterAt[X.gw]) || X.best.roster, c = { 1: 0, 2: 0, 3: 0, 4: 0 };
      x.xi.forEach(function (id) { if (P[id]) c[P[id].p]++; });
      const b = E.bestXI(ros.map(function (i) { return P[i]; }), X.gw);
      return x.xi.every(function (id) { return ros.indexOf(id) >= 0; }) && c[1] === 1 && c[2] >= 3 && c[3] >= 2 && c[4] >= 1 && !!b && Math.abs(b.tot - x.tot) <= 0.06;
    };
    assert("E-217-audit-the-assault-names-this-week's-eleven-from-the-fifteen", xiOk(A), JSON.stringify(A.xiNow));
    { const m12 = JSON.parse(JSON.stringify(A)); const outP = Object.keys(P).map(Number).filter(function (id) { return !(m12.rosterAt[m12.gw] || m12.best.roster).includes(id) && P[id].p === P[m12.xiNow.xi[5]].p; })[0];
      m12.xiNow.xi[5] = outP; assert("E-217-audit-mutation-an-eleven-with-a-player-outside-the-fifteen-is-caught", !xiOk(m12), ""); }
    const hidesOk = function (k) { return F("draftAssaultView")(MCP, CTX.now, k).ok === false; };
    assert("E-217-the-assault-hides-while-a-match-price-is-typed", hidesOk(2), "");
    assert("E-217-mutation-with-no-typed-price-the-assault-is-not-hidden", !hidesOk(0), "");
    // what the panel prints before the run (the review of 30 Nov): every values cell in its column, every tag, every
    // head-to-head line, the expected wins, and each weekly gain with its window, read off the rendered panel
    const fmtP = function (x) { return Math.round(x * 100) + "%"; }, f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
    const sg = function (x) { return (x >= 0 ? "+" : "−") + f1(Math.abs(x)); };
    const inOrd = function (text, pieces) { let at = -1; return pieces.every(function (p) { const k = text.indexOf(p, at + 1); if (k < 0) return false; at = k; return true; }); };
    const rAll = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: {}, reveals: { "df-assault-weekly": true, "df-assault-h2h": true, "df-assault-trades": true } }, on: ON, state: baseState, onLeague: noop, mc: MCP });
    const tA = rAll.ok ? assaultText(rAll.html) : "";
    const printsOk = function (X, tx) {
      const V = X.values, vals = inOrd(tx, ["GW" + X.gw + "–" + X.monthEnd, f1(V.month.asIs), f1(V.month.best), f1(V.month.weekly), "To GW" + X.dEnd + " (re-draft)", f1(V.toRedraft.asIs), f1(V.toRedraft.best), f1(V.toRedraft.weekly)]);
      const tags = X.best.moves.every(function (m) { return tx.indexOf(P[m.add].n + " (" + (m.when === "sign" ? "sign" : m.when === "next" ? "GW" + m.from + " run" : "claim") + ")") >= 0; });
      const h2 = X.h2h.filter(function (h) { return h.ok; }).every(function (h) { return tx.indexOf("GW" + h.gw + " v " + h.opp + ": win " + fmtP(h.winNow) + " → " + fmtP(h.winAssault)) >= 0; });
      const wins = X.winsAssault === null || tx.indexOf("Wins expected, as drawn: " + X.winsNow.toFixed(1) + " → " + X.winsAssault.toFixed(1) + ".") >= 0;
      const L = X.lookahead, wk = X.weekly.every(function (w) { return w.moves.every(function (m) { const hi = Math.min(X.dEnd, w.gw + L - 1); return tx.indexOf(P[m.add].n + " for " + P[m.drop].n + " (" + sg(m.gain) + (hi > w.gw ? " over GW" + w.gw + "–" + hi : " in GW" + w.gw) + ")") >= 0; }); });
      return vals && tags && h2 && wins && wk;
    };
    assert("E-217-the-panel-prints-each-value-in-its-column-each-tag-each-head-to-head-the-wins-and-each-weekly-gain-with-its-window", rAll.ok && printsOk(A, tA), tA.slice(0, 500));
    { const mv = JSON.parse(JSON.stringify(A)), V = mv.values.month; const t0 = V.asIs; V.asIs = V.best; V.best = t0;
      if (V.asIs !== V.best) assert("E-217-mutation-swapped-value-columns-are-caught", !printsOk(mv, tA), ""); }
    { const mh = JSON.parse(JSON.stringify(A)), h = mh.h2h.filter(function (x) { return x.ok && fmtP(x.winNow) !== fmtP(x.winAssault); })[0];
      if (h) { const t0 = h.winNow; h.winNow = h.winAssault; h.winAssault = t0; assert("E-217-mutation-swapped-head-to-head-figures-are-caught", !printsOk(mh, tA), "GW" + h.gw); } }
    { const mw = JSON.parse(JSON.stringify(A)); mw.lookahead = A.lookahead > 1 ? 1 : 2;
      const moved = A.weekly.some(function (w) { return w.moves.length && Math.min(A.dEnd, w.gw + A.lookahead - 1) !== Math.min(A.dEnd, w.gw + mw.lookahead - 1); });
      if (moved) assert("E-217-mutation-a-weekly-gain-printed-without-its-own-window-is-caught", !printsOk(mw, tA), "look-ahead " + A.lookahead + " against " + mw.lookahead); }
    // each weekly gain is measured over its window: the first line, recomputed from the rosters the block carries
    { const w = A.weekly.filter(function (x) { return x.moves.length; })[0];
      const before = w ? (w.gw === A.gw ? (A.best.moves.some(function (m) { return m.from > A.gw; }) ? null : A.best.roster) : (A.rosterAt[w.gw - 1] && !A.best.moves.some(function (m) { return m.from === w.gw; }) ? A.rosterAt[w.gw - 1] : null)) : null;
      if (w && before) { const m = w.moves[0], hi = Math.min(A.dEnd, w.gw + A.lookahead - 1), pl = function (ids) { return ids.map(function (i) { return P[i]; }); };
        const after = before.map(function (i) { return i === m.drop ? m.add : i; }), g = E.squadValue(pl(after), w.gw, hi, false) - E.squadValue(pl(before), w.gw, hi, false);
        const gainOk = function (x) { return Math.abs(g - x) <= 0.01; };
        assert("E-217-each-weekly-gain-is-the-value-it-adds-over-its-window", gainOk(m.gain), "GW" + w.gw + " " + P[m.add].n + ": " + m.gain + " against " + g.toFixed(3) + " over GW" + w.gw + "–" + hi);
        const gFull = E.squadValue(pl(after), w.gw, A.dEnd, false) - E.squadValue(pl(before), w.gw, A.dEnd, false);
        if (hi < A.dEnd && Math.abs(gFull - g) > 0.01) assert("E-217-mutation-the-gain-to-the-re-draft-is-not-the-window's-gain", !gainOk(gFull), gFull.toFixed(3)); } }
    // the clock: before the run's time the panel is drawn; after it, a pre-run assault steps aside with its own note
    const evA = (MCP.MC.draft.events || {})[String(A.gw)] || {};
    if (!A.waiversProcessed && typeof evA.wv === "string") {
      const at = function (iso) { const c = F("buildCtx")(LIVE, baseState, iso), r = tryRender("TabDraft", { ctx: c, ui: { mode: "full", tab: "draft", open: {}, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: MCP }); return r.ok ? r.html : ""; };
      const staleOk = function (h) { return h.indexOf('data-testid="df-assault-stale"') >= 0 && h.indexOf('data-testid="df-assault-tonight"') < 0; };
      const hAfter = at(new Date(Date.parse(evA.wv) + 60000).toISOString()), hBefore = at(new Date(Date.parse(evA.wv) - 3600000).toISOString());
      assert("E-217-after-the-run's-time-a-pre-run-assault-steps-aside-with-its-own-note", staleOk(hAfter), "");
      assert("E-217-mutation-before-the-run's-time-the-assault-is-drawn-not-hidden", !staleOk(hBefore) && hBefore.indexOf('data-testid="df-assault-tonight"') >= 0, "");
    }
    // another plan's assault: its own note
    { const mcO = Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { hash: "another-plan" }) }), v = F("draftAssaultView")(mcO, CTX.now, 0);
      assert("E-217-an-assault-from-another-plan-steps-aside-with-its-own-note", v.ok === false && v.stale === true && /another plan/.test(v.note), v.note); }
  } else {
    assert("E-217-the-assault-says-it-is-not-in-this-build", F("draftAssaultView")(MCP, CTX.now, 0).ok === false, A ? String(A.why) : "absent");
  }
}


/* E-219 (30 Nov 2026, the manager's rule "GW13 points above all", and "hyperfocus on the best 11 and bench order"): after the
   run the sign-now part is weekFirstSwaps: every fit free agent against every same-position roster player, this gameweek's
   points first, the points to the re-draft only breaking ties, never a line that lowers this gameweek. Every rule reads the
   settled constructed block (MCP_SETTLED, its sheet rebuilt by buildDraftSheet on this code) and recomputes independently from
   the engine; each has a mutation that must go red. */
if (MCP_SETTLED && MCP_SETTLED.PRE && MCP_SETTLED.PRE.claims && MCP_SETTLED.PRE.claims.phase === "free") {
  /* The fix of 30 Nov 2026: rules (a) to (f) run on a settled sheet that has sign-now lines whatever the week holds
     (MCP_SETTLED_LINES: the shipped week when it has lines, else the pre-run block marked processed), under their own names; a
     shipped week with no line runs them again under "-on-the-week-as-shipped", where (a) proves independently that no swap raises
     the week, and the empty panel has its own rule. (g) and (h) read the shipped week's assault as before. */
  const SIGN = function (BLK, sfx) {
    const MS = BLK.MC, ES = BLK.E, CS = BLK.PRE.claims, g = Number(MS.gw.next), dE = ES.CFG.draftEnd, P = ES.P;
    const UP = 0.01, TIE = 0.005, MIN = 0.25;
    const f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
    const sgn = function (x) { return (x >= 0 ? "+" : "\u2212") + f1(Math.abs(x)); };
    const txt = function (html) {
      return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, " ")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
    };
    const seg = function (html, id) {
      const hit = html.indexOf('data-testid="' + id + '"'); if (hit < 0) return "";
      const at = html.lastIndexOf("<", hit), tag = html.slice(at + 1).match(/^[a-zA-Z0-9]+/)[0];
      let depth = 0, i = at;
      const re = new RegExp("<(/?)" + tag + "\\b[^>]*?(/?)>", "g"); re.lastIndex = at;
      let m; while ((m = re.exec(html))) { if (m[2] === "/") { if (depth === 0) { i = re.lastIndex; break; } continue; } depth += m[1] ? -1 : 1; if (depth === 0) { i = re.lastIndex; break; } }
      return txt(html.slice(at, i));
    };
    const fitFA = MS.players.filter(function (p) { return p.did && !p.do && p.ds === "a" && p.st === "a"; });
    const roster0 = ES.draftRoster(), ids0 = new Set(roster0.map(function (p) { return p.id; }));
    const wk = function (sq) { const x = ES.bestXI(sq, g); return x ? x.tot : 0; };
    // the independent search: every fit free agent against every same-position roster player on `cur` (drops only original players
    // not yet dropped, adds not yet added), ranked as the rule says
    const bestSwap = function (cur, droppedS, addedS) {
      const w0 = wk(cur), h0 = ES.squadValue(cur, g, dE, false), all = [];
      let n = 0;
      cur.forEach(function (d, i) {
        if (!ids0.has(d.id) || droppedS.has(d.id)) return;
        fitFA.forEach(function (a) {
          if (a.p !== d.p || addedS.has(a.id) || ids0.has(a.id)) return; n++;
          const t = cur.slice(); t[i] = a; all.push({ add: a.id, drop: d.id, i: i, dW: wk(t) - w0, dH: ES.squadValue(t, g, dE, false) - h0 });
        });
      });
      const ok = all.filter(function (c) { return c.dW >= -TIE; }), maxW = ok.reduce(function (m, c) { return Math.max(m, c.dW); }, -Infinity);
      const from = maxW > UP ? ok.filter(function (c) { return c.dW >= maxW - TIE; }) : ok.filter(function (c) { return Math.abs(c.dW) <= TIE && c.dH >= MIN; });
      const best = from.reduce(function (b, c) { return !b || c.dH > b.dH ? c : b; }, null);
      return { best: best, n: n, all: all };
    };
    const first = bestSwap(roster0, new Set(), new Set());
    // (a) the first sign-now line is the best swap of the whole pool
    const firstOk = function (C) {
      const l = C.now[0], b = first.best;
      if (!b) return !l;
      if (!l) return false;
      const mine = first.all.find(function (c) { return c.add === l.add && c.drop === l.drop; });
      // the same pair, or a pair the rule cannot tell apart from it (same week figure within the tie and the same horizon figure)
      return !!mine && Math.abs(mine.dW - b.dW) <= TIE && Math.abs(mine.dH - b.dH) <= 1e-6 && Math.abs(l.gainWeek - mine.dW) <= 1e-6 && Math.abs(l.gain - mine.dH) <= 1e-6;
    };
    assert("E-219-the-first-sign-now-line-is-the-best-swap-of-every-fit-free-agent-against-every-same-position-player" + sfx,
      firstOk(CS), (CS.now[0] ? P[CS.now[0].add].n + " for " + P[CS.now[0].drop].n : "none") + " · best " + (first.best ? P[first.best.add].n + " for " + P[first.best.drop].n + " GW" + g + " " + first.best.dW.toFixed(3) + ", to GW" + dE + " " + first.best.dH.toFixed(3) : "none") + " · " + first.n + " swaps");
    { // mutation: a skipped better swap (the sheet led with a lesser one)
      const lesser = first.all.filter(function (c) { return c.dW >= -TIE && first.best && (c.dW < first.best.dW - TIE || c.dH < first.best.dH - 1e-6); })
        .sort(function (a, b) { return b.dW - a.dW || b.dH - a.dH; })[0];
      if (lesser) { const Cm = JSON.parse(JSON.stringify(CS)); Cm.now[0] = { add: lesser.add, drop: lesser.drop, gainWeek: lesser.dW, gain: lesser.dH };
        assert("E-219-mutation-a-sheet-that-skips-the-better-swap-is-caught" + sfx, !firstOk(Cm), P[lesser.add].n + " for " + P[lesser.drop].n); }
    }
    // (b) no line lowers this gameweek: replayed line by line on the changed roster, each line's week figure is the engine's and >= -0.005
    const noLower = function (C) {
      let cur = roster0.slice();
      return C.now.every(function (l) {
        const i = cur.findIndex(function (p) { return p.id === l.drop; }), a = P[l.add];
        if (i < 0 || !a || a.p !== cur[i].p) return false;
        const t = cur.slice(); t[i] = a; const dW = wk(t) - wk(cur); cur = t;
        return dW >= -TIE && Math.abs(dW - l.gainWeek) <= 1e-6;
      });
    };
    assert("E-219-no-sign-now-line-lowers-this-gameweek's-best-eleven" + sfx, noLower(CS), CS.now.map(function (l) { return P[l.add].n + " " + sgn(l.gainWeek); }).join(", "));
    { // mutation: a line that lowers this gameweek (the first-round swap that costs this gameweek most, put first)
      const low = first.all.filter(function (c) { return c.dW < -TIE; }).sort(function (x, y) { return x.dW - y.dW; })[0];
      if (low) { const Cm = JSON.parse(JSON.stringify(CS)); Cm.now = [{ add: low.add, drop: low.drop, gainWeek: low.dW, gain: low.dH }].concat(Cm.now.filter(function (l) { return l.add !== low.add && l.drop !== low.drop; }));
        assert("E-219-mutation-a-line-that-lowers-this-gameweek-is-caught" + sfx, !noLower(Cm), P[low.add].n + " for " + P[low.drop].n + " " + low.dW.toFixed(2)); }
      else assert("E-219-mutation-a-line-that-lowers-this-gameweek-is-caught" + sfx, false, "no swap lowers this gameweek, so the mutation has nothing to plant");
    }
    // (c) the count: every fit free agent (league status a, FPL status a, owned by nobody), and every like-for-like swap of the first round
    const countOk = function (C) { return !!C.checked && C.checked.agents === fitFA.length && C.checked.pairs === first.n; };
    assert("E-219-the-sheet-counts-every-fit-free-agent-and-every-like-for-like-swap-it-checked" + sfx, countOk(CS),
      JSON.stringify(CS.checked) + " against " + fitFA.length + " agents, " + first.n + " swaps");
    { const Cm = JSON.parse(JSON.stringify(CS)); Cm.checked.agents += 1; assert("E-219-mutation-a-wrong-free-agent-count-is-caught" + sfx, !countOk(Cm), ""); }
    // (d) weekOnly is exactly the lines that lose Draft points to the re-draft
    const key = function (l) { return l.add + ">" + l.drop; };
    const weekOnlyOk = function (C) { const a = (C.weekOnly || []).map(key).sort().join(), b = C.now.filter(function (l) { return l.gain < 0; }).map(key).sort().join(); return a === b; };
    assert("E-219-weekOnly-is-exactly-the-lines-that-cost-points-to-the-re-draft" + sfx, weekOnlyOk(CS) && CS.rule === "week-first", JSON.stringify(CS.weekOnly));
    { const Cm = JSON.parse(JSON.stringify(CS)); Cm.weekOnly = Cm.weekOnly.length ? [] : Cm.now.slice(0, 1);
      if (Cm.now.length) assert("E-219-mutation-a-wrong-costs-later-list-is-caught" + sfx, !weekOnlyOk(Cm), ""); }
    // (e) the panel prints each line's GW figure and its To GW figure, and marks each line that costs later
    const render = function (C) {
      const mc = Object.assign({}, BLK, { PRE: Object.assign({}, BLK.PRE, { claims: C }) });
      const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: { "df-claims": true }, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: mc });
      return r.ok ? r.html : "";
    };
    const printsOk = function (C, html) {
      const sn = seg(html, "df-signnow"); if (!sn) return false;
      if (sn.indexOf("GW" + g) < 0 || sn.indexOf("To GW" + dE) < 0 || sn.indexOf("Ranked by GW" + g + " points first") < 0) return false;
      if (C.checked && sn.indexOf("(" + C.checked.agents + " players, " + C.checked.pairs + " swaps)") < 0) return false;
      const marks = (html.match(/data-testid="df-costs-later"/g) || []).length;
      return marks === C.now.filter(function (l) { return l.gain < 0; }).length && C.now.every(function (l) {
        const row = new RegExp(P[l.add].n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " for " + P[l.drop].n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[^#]*?" + (l.gain < 0 ? "costs later " : "") + "\\" + sgn(l.gainWeek).charAt(0) + sgn(l.gainWeek).slice(1).replace(".", "\\.") + " \\" + sgn(l.gain).charAt(0) + sgn(l.gain).slice(1).replace(".", "\\."));
        return row.test(sn);
      });
    };
    const hS = render(CS);
    if (CS.now.length) assert("E-219-the-sign-now-panel-prints-each-line's-GW-and-To-GW-figures-and-marks-each-line-that-costs-later" + sfx, printsOk(CS, hS), seg(hS, "df-signnow").slice(0, 900));
    { const Cm = JSON.parse(JSON.stringify(CS)), l = Cm.now.find(function (x) { return x.gain < 0; }) || Cm.now[0];
      if (l) { l.gain = l.gain < 0 ? -l.gain : -Math.max(1, l.gain); Cm.weekOnly = Cm.now.filter(function (x) { return x.gain < 0; });
        assert("E-219-mutation-a-missing-or-wrong-costs-later-mark-is-caught" + sfx, !printsOk(CS, render(Cm)), P[l.add].n); } }
    // (f) the eleven and the bench order this gameweek on the roster the signings leave (df-signnow-xi): M.bestXI's, a legal shape
    let after = roster0.slice(); CS.now.forEach(function (l) { const i = after.findIndex(function (p) { return p.id === l.drop; }); if (i >= 0) after[i] = P[l.add]; });
    const legal = function (xi) { const c = [0, 0, 0, 0, 0]; xi.forEach(function (p) { c[p.p]++; }); return xi.length === 11 && c[1] === 1 && c[2] >= 3 && c[3] >= 2 && c[4] >= 1; };
    const benchName = function (p) { return p.n + (p.p === 1 ? " (GK)" : ""); };
    const bx = ES.bestXI(after, g), benchO = bx ? bx.bench.concat(bx.benchGk ? [bx.benchGk] : []) : [];
    const xiOk = function (html, bench) {
      const t = seg(html, "df-signnow-xi");
      return !!bx && legal(bx.xi) && bx.xi.every(function (p) { return after.indexOf(p) >= 0; }) &&
        // PRV5 (11 Dec 2026): with no line to sign the eleven is the roster as it is, so it is headed "nothing signed"
        t.indexOf("GW" + g + (CS.now.length ? " eleven after the signings (" : " eleven, nothing signed (") + bx.form + "): " + bx.xi.map(function (p) { return p.n; }).join(", ") + "; bench in order " + bench.map(benchName).join(", ") + ".") >= 0;
    };
    assert("E-219-the-sign-now-part-prints-this-gameweek's-best-eleven-and-bench-order-on-the-roster-the-signings-leave" + sfx, xiOk(hS, benchO), seg(hS, "df-signnow-xi"));
    if (benchO.length >= 2) { const sw = benchO.slice(); const t0 = sw[0]; sw[0] = sw[1]; sw[1] = t0;
      assert("E-219-mutation-two-bench-places-swapped-are-caught" + sfx, !xiOk(hS, sw), ""); }
    return { MS: MS, ES: ES, CS: CS, g: g, dE: dE, P: P, UP: UP, f1: f1, sgn: sgn, txt: txt, seg: seg, fitFA: fitFA, roster0: roster0, ids0: ids0, legal: legal, benchName: benchName, render: render };
  };
  const LN = MCP_SETTLED_LINES;
  if (!assert("E-219-the-sign-now-rules-run-on-a-settled-sheet-that-has-lines", !!(LN && LN.PRE.claims.now.length),
    LN ? (LN === MCP_SETTLED ? "the shipped week" : "the pre-run block marked processed") + ": " + LN.PRE.claims.now.length + " lines" : "no settled sheet with a sign-now line could be built")) { /* reported */ }
  const KL = LN ? SIGN(LN, "") : null;
  const K = LN === MCP_SETTLED && KL ? KL : SIGN(MCP_SETTLED, "-on-the-week-as-shipped");
  /* (e2) the fix of 30 Nov 2026: a sign-now part with no line says what the gameweek-first rule found (no fit free agent raises
     GW<n>, or keeps it level and adds to the re-draft), with the counts the sheet checked, and prints no other figure; the landing
     says the same in its short form. Read on the shipped week when it is empty, else on a copy of its sheet with no line. */
  {
    const CS0 = K.CS, CE = JSON.parse(JSON.stringify(CS0)), signed = CS0.now.map(function (q) { return q.add; });
    CE.now = []; CE.weekOnly = []; if (CE.next) CE.next.claims = CE.next.claims.filter(function (q) { return signed.indexOf(q.drop) < 0; });
    const BE = Object.assign({}, MCP_SETTLED, { PRE: Object.assign({}, MCP_SETTLED.PRE, { claims: CE }) });
    const gE = K.g, hE = K.dE;
    const renderE = function (C) {
      const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: { "df-claims": true }, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: Object.assign({}, BE, { PRE: Object.assign({}, BE.PRE, { claims: C }) }) });
      return r.ok ? r.html : "";
    };
    const wantE = function (C) { return "Nothing to sign now: no fit free agent raises GW" + gE + "'s best eleven, or is worth a move by GW" + hE + " at no cost to it (" + C.checked.agents + " players, " + C.checked.pairs + " swaps checked)."; };
    const emptyOk = function (C, html) {
      const sn = K.seg(html, "df-signnow"), cut0 = sn.indexOf("GW" + gE + " eleven after the signings"), cut = cut0 >= 0 ? cut0 : sn.indexOf("GW" + gE + " eleven, nothing signed"), head = cut >= 0 ? sn.slice(0, cut) : sn;
      const nums = (head.match(/\d[\d,.]*/g) || []).map(function (x) { return Number(x.replace(/,/g, "")); });
      const allowed = [gE, hE, C.checked.agents, C.checked.pairs];
      return !!sn && !!C.checked && head.indexOf(wantE(C)) >= 0 && nums.every(function (n) { return allowed.indexOf(n) >= 0; }) &&
        html.indexOf('data-testid="df-sign-week"') < 0 && html.indexOf('data-testid="df-sign-hz"') < 0 && head.indexOf("improves your roster") < 0;
    };
    const landOk = function (C, mc) { const v = F("draftClaimsView")(mc, Date.parse(NOW), 0); return v.state === "signnow" && v.line.indexOf("Nothing to sign now: no fit free agent raises GW" + gE + " (" + C.checked.agents + " checked).") === 0; };
    const hE0 = renderE(CE);
    assert("E-219-an-empty-sign-now-part-says-no-fit-free-agent-raises-the-gameweek-with-the-counts-checked-and-no-other-figure",
      !!CE.checked && emptyOk(CE, hE0) && landOk(CE, BE), (CS0.now.length ? "a copy of the shipped sheet with no line" : "the shipped week") + " · «" + K.seg(hE0, "df-signnow").slice(0, 300) + "» · landing «" + F("draftClaimsView")(BE, Date.parse(NOW), 0).line + "»");
    if (CE.checked) {
      const old = hE0.split(wantE(CE).replace(/'/g, "&#x27;")).join("Nothing to sign now: no fit free agent improves your roster to GW" + hE + ".");
      assert("E-219-mutation-the-old-to-GW-horizon-wording-is-caught", old !== hE0 && !emptyOk(CE, old), "");
      // E-229: the sentence of 30 Nov said no free agent "adds Draft points", stronger than the rule (a level swap is signed only from a set gain)
      const old2 = hE0.split(wantE(CE).replace(/'/g, "&#x27;")).join(wantE(CE).replace("or is worth a move by GW" + hE + " at no cost to it", "or keeps it level and adds Draft points to GW" + hE).replace(/'/g, "&#x27;"));
      assert("E-229-mutation-the-stronger-adds-Draft-points-wording-is-caught", old2 !== hE0 && !emptyOk(CE, old2), "");
      const Cm = JSON.parse(JSON.stringify(CE)); Cm.checked.agents += 1;
      assert("E-219-mutation-a-wrong-count-printed-in-the-empty-part-is-caught", !emptyOk(CE, renderE(Cm)), "");
      const extra = hE0.split("swaps checked).").join("swaps checked). Worth +2.4 to GW" + hE + ".");
      assert("E-219-mutation-a-figure-not-in-the-sheet-in-the-empty-part-is-caught", extra !== hE0 && !emptyOk(CE, extra), "");
    }
  }
  const MS = K.MS, ES = K.ES, CS = K.CS, g = K.g, dE = K.dE, P = K.P, UP = K.UP, f1 = K.f1, sgn = K.sgn, seg = K.seg, fitFA = K.fitFA, roster0 = K.roster0, ids0 = K.ids0, legal = K.legal, benchName = K.benchName;
  // (g) every week to the re-draft (df-assault-xiweeks): each week's eleven and bench order on that week's roster in the plan
  const A = MCP_SETTLED.PRE.draftAssault;
  if (A && A.ok && A.rosterAt) {
    const rA = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: {}, reveals: { "df-assault-weekly": true } }, on: ON, state: baseState, onLeague: noop, mc: MCP_SETTLED });
    const tW = rA.ok ? seg(rA.html, "df-assault-xiweeks") : "";
    const weekLine = function (w, swap) {
      const sq = (A.rosterAt[w] || A.end).map(function (id) { return P[id]; }), b = ES.bestXI(sq, w); if (!b || !legal(b.xi)) return null;
      const bo = b.bench.concat(b.benchGk ? [b.benchGk] : []); if (swap && bo.length >= 2) { const t0 = bo[0]; bo[0] = bo[1]; bo[1] = t0; }
      return "GW" + w + ": eleven " + b.xi.map(function (p) { return p.n; }).join(", ") + "; bench in order " + bo.map(benchName).join(", ");
    };
    const weeks = [A.gw, Math.min(A.dEnd, A.gw + 1), A.dEnd].filter(function (w, i, a) { return a.indexOf(w) === i; });
    const weeksOk = function (swap) { return weeks.every(function (w) { const s = weekLine(w, swap); return !!s && tW.indexOf(s) >= 0; }); };
    const allWeeks = (function () { let n = 0; for (let w = A.gw; w <= A.dEnd; w++) if (tW.indexOf("GW" + w + ": eleven ") >= 0) n++; return n === A.dEnd - A.gw + 1; })();
    assert("E-219-every-week-to-the-re-draft-prints-its-best-eleven-and-bench-order-on-that-week's-roster-in-the-plan", rA.ok && allWeeks && weeksOk(false),
      "weeks " + weeks.join(",") + " · " + tW.slice(0, 400));
    assert("E-219-mutation-two-bench-places-swapped-in-a-week's-line-are-caught", !weeksOk(true), "");
  } else assert("E-219-every-week-to-the-re-draft-prints-its-best-eleven-and-bench-order-on-that-week's-roster-in-the-plan", false, "the settled block carries no assault");
  // (h) each horizon alone (df-horizons): every cell recomputed from the engine. As is: today's roster. Your plan: the rosters the
  // plan fields week by week. Best: an independent greedy over every fit free agent for that window alone, floored at the plan.
  // Its cost: what that best gives up on the other rows. Best is never below the plan or as is on its own row.
  const AH = MCP_SETTLED.PRE.draftAssault;
  if (AH && AH.ok && AH.horizons && Array.isArray(AH.horizons.rows)) {
    const r1 = function (x) { return Math.round(x * 10) / 10; }, near = function (x, y) { return typeof x === "number" && Math.abs(x - y) <= 0.051; };
    const fa = fitFA.filter(function (p) { return !ids0.has(p.id); });
    const planAt = function (w) { return (AH.rosterAt[w] || AH.end).map(function (id) { return P[id]; }); };
    const planVal = function (a, b) { let v = 0; for (let w = a; w <= b; w++) v += ES.squadValue(planAt(w), w, w, false); return r1(v); };
    const greedy = function (a, b) {
      let cur = roster0.slice(), v0 = ES.squadValue(cur, a, b, false); const dr = new Set(), ad = new Set();
      for (let k = 0; k < 15; k++) {
        let bst = null;
        cur.forEach(function (d, i) { if (!ids0.has(d.id) || dr.has(d.id)) return; fa.forEach(function (x) { if (x.p !== d.p || ad.has(x.id)) return; const t = cur.slice(); t[i] = x; const v = ES.squadValue(t, a, b, false); if (!bst || v > bst.v) bst = { x: x, d: d, i: i, v: v }; }); });
        if (!bst || !(bst.v - v0 > UP)) break;
        dr.add(bst.d.id); ad.add(bst.x.id); cur = cur.slice(); cur[bst.i] = bst.x; v0 = bst.v;
      }
      return { after: cur, value: v0 };
    };
    const wins = [{ key: "week", a: AH.gw, b: AH.gw }, { key: "month", a: AH.gw, b: AH.monthEnd }, { key: "redraft", a: AH.gw, b: AH.dEnd }];
    const want = wins.map(function (w) {
      const S = greedy(w.a, w.b), plan = planVal(w.a, w.b), fromPlan = plan > r1(S.value);
      return { key: w.key, a: w.a, b: w.b, asIs: r1(ES.squadValue(roster0, w.a, w.b, false)), plan: plan, best: fromPlan ? plan : r1(S.value), fromPlan: fromPlan, after: S.after };
    });
    want.forEach(function (r) { r.cost = {}; want.forEach(function (o) { if (o !== r) r.cost[o.key] = r1((r.fromPlan ? planVal(o.a, o.b) : r1(ES.squadValue(r.after, o.a, o.b, false))) - o.best); }); });
    const cellsOk = function (X) {
      const rows = X.horizons.rows; if (rows.length !== 3) return false;
      return want.every(function (w, i) { const r = rows[i];
        return r.key === w.key && r.a === w.a && r.b === w.b && near(r.asIs, w.asIs) && near(r.plan, w.plan) && near(r.best, w.best) && (r.bestFrom === "plan") === w.fromPlan &&
          Object.keys(w.cost).every(function (k) { return near(r.cost[k], w.cost[k]); }); });
    };
    const orderOk = function (X) { return X.horizons.rows.every(function (r) { return r.best >= r.plan - 0.05 && r.best >= r.asIs - 0.05; }); };
    assert("E-219-each-horizon's-as-is-plan-best-and-cost-are-the-engine's-recomputed-and-best-is-never-below-the-plan-or-as-is",
      cellsOk(AH) && orderOk(AH), JSON.stringify(AH.horizons.rows.map(function (r) { return [r.key, r.asIs, r.plan, r.best, r.bestFrom, r.cost]; })) + " against " +
        JSON.stringify(want.map(function (r) { return [r.key, r.asIs, r.plan, r.best, r.fromPlan, r.cost]; })));
    const renderH = function (X) {
      const mc = Object.assign({}, MCP_SETTLED, { PRE: Object.assign({}, MCP_SETTLED.PRE, { draftAssault: X }) });
      const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: {}, reveals: { "df-assault-horizons": true } }, on: ON, state: baseState, onLeague: noop, mc: mc });
      return r.ok ? seg(r.html, "df-horizons") : "";
    };
    const printsH = function (X, t) {
      return t.indexOf("As is Your plan Best Its cost") >= 0 && t.indexOf("GW" + AH.gw + " first") >= 0 && X.horizons.rows.every(function (r) {
        return t.indexOf(r.label + " " + f1(r.asIs) + " " + f1(r.plan) + " " + f1(r.best) + (r.bestFrom === "plan" ? "*" : "")) >= 0; });
    };
    const tH = renderH(AH);
    assert("E-219-the-horizons-table-prints-each-row's-as-is-plan-and-best-in-their-columns", printsH(AH, tH), tH.slice(0, 600));
    { // mutation: swapped columns (as is and best on the row where they differ most)
      const Xm = JSON.parse(JSON.stringify(AH)), r = Xm.horizons.rows.slice().sort(function (x, y) { return Math.abs(y.best - y.asIs) - Math.abs(x.best - x.asIs); })[0];
      if (r && Math.abs(r.best - r.asIs) > 0.05) { const t0 = r.asIs; r.asIs = r.best; r.best = t0;
        assert("E-219-mutation-swapped-horizon-columns-are-caught", !cellsOk(Xm) && !orderOk(Xm) && !printsH(AH, renderH(Xm)), r.label); }
      else assert("E-219-mutation-swapped-horizon-columns-are-caught", false, "no row where best and as is differ, so the mutation has nothing to swap");
    }
    { // mutation: a best below the plan
      const Xm = JSON.parse(JSON.stringify(AH)), r = Xm.horizons.rows[Xm.horizons.rows.length - 1]; r.best = r.plan - 1;
      assert("E-219-mutation-a-best-below-the-plan-is-caught", !orderOk(Xm) && !cellsOk(Xm), r.label); }
  } else assert("E-219-each-horizon's-as-is-plan-best-and-cost-are-the-engine's-recomputed-and-best-is-never-below-the-plan-or-as-is", false, "the settled block carries no horizons");
} else {
  assert("E-219-the-settled-sheet-is-the-week-first-two-part-sheet", false, "no settled constructed block");
}

/* The fix of 30 Nov 2026 (CI red on a1c9545): the pre-settle panels, handed the settled two-part sheet, left the rules computing
   "GWundefined expected NaN". Whatever sheet a Draft panel is handed (the other phase's, one without its week figures, one with junk
   in its numbers, an empty one), no Draft panel prints "NaN" or "undefined": it draws its own phase's honest fallback. Every Draft
   panel is drawn with every section and reveal open (the Draft tab, the landing card with its Why, the Command checklist), on:
   the flipped settled block with the shipped settled sheet (the fixture CI went red on); the pre-run block handed the settled sheet
   with lines; the settled block handed the pre-run sheet; the pre-run sheet without its week figures; the pre-run sheet with junk in
   every figure; the settled sheet without its week figures and counts; and the flipped copy with the builder's own (empty) pre-run
   sheet. The fallback is checked by name: a settled sheet on a pre-run block is hidden behind its note, and an empty week-first
   sheet says no fit pool player raises the week, with the counts. Mutations: the CI line itself is caught by the scan, and a proper
   pre-run sheet on its own block is drawn (the hidden predicate is not vacuous). */
{
  const broken = function (t) { return /\bNaN\b|undefined/.test(t); };
  const textOf = function (html) { return visibleText(String(html).replace(/&amp;/g, "&")).replace(/&#x27;|&#39;/g, "'"); };
  const strip = function (C, keys) { const X = JSON.parse(JSON.stringify(C)); keys.forEach(function (k) { delete X[k]; });
    ["sheet", "now"].forEach(function (k) { if (Array.isArray(X[k])) X[k].forEach(function (l) { delete l.gainWeek; }); }); if (X.next && Array.isArray(X.next.claims)) X.next.claims.forEach(function (l) { delete l.gainWeek; }); return X; };
  const junk = function (C) { const X = JSON.parse(JSON.stringify(C));
    ["weekNow", "weekExpected", "weekIfAll", "weekStress", "weekP10", "weekP90", "meanValue", "valueNow", "valueStress", "valueAll", "allFirst", "altValue", "p10", "p90", "runs", "valueAfter"].forEach(function (k, i) { X[k] = [NaN, "x", null, undefined, Infinity, {}][i % 6]; });
    ["sheet", "now"].forEach(function (k) { if (Array.isArray(X[k])) X[k].forEach(function (l, i) { l.gainWeek = [NaN, "x", null][i % 3]; }); });
    X.checked = { agents: "many", pairs: NaN }; X.land = {}; X.orderings = [{ name: "list 0", mean: NaN, p10: "a", p90: null }]; return X; };
  const withSheet = function (B, C) { return B ? Object.assign({}, B, { PRE: Object.assign({}, B.PRE, { claims: C }) }) : null; };
  const flippedSettled = MCP_SETTLED ? (function () { const M2 = unrun(MCP_SETTLED.MC); return { MC: M2, PLAN: MCP_SETTLED.PLAN, PRE: MCP_SETTLED.PRE, E: MCB.MCEngine.create(M2) }; })() : null;
  const flippedOwn = flippedSettled ? (function () { try { const B = draftBlocks(flippedSettled.MC, MCB.PRE, MCB.PLAN); return { MC: flippedSettled.MC, PLAN: MCB.PLAN, PRE: B.PRE, E: B.E }; } catch (e) { return null; } })() : null;
  { // the state itself, planted in any week: a list of one line on file, the run has landed it, and the block is put back to before the run
    const ANu = require(path.join(ROOT, "src", "mc_analysis.js")), X = unrun(MCB.MC), g0 = String(X.gw.next), by = {}, seen = {}, key = function (p) { return p.n + "|" + p.t; };
    X.players.forEach(function (p) { by[p.id] = p; seen[key(p)] = (seen[key(p)] || 0) + 1; });
    const build = function (B) { try { return ANu.buildDraftSheet(MCB.MCEngine.create(B), B, MCB.PLAN.draft.pairs, { fitOnly: true }); } catch (e) { return { err: String(e && e.message || e) }; } };
    // the pair is taken from the block and not from the builder's sheet, which may have no line in a week with nobody fit to claim
    const one = function (p) { return !!p && seen[key(p)] === 1; }, mineU = X.draft.rosters[X.draft.me].map(function (id) { return by[id]; }).filter(one), freeU = X.players.filter(function (p) { return !p.do && p.ds === "a" && p.st === "a" && one(p); });
    const d0 = mineU.filter(function (m) { return freeU.some(function (q) { return q.p === m.p; }); })[0], a0 = d0 ? freeU.filter(function (q) { return q.p === d0.p; })[0] : null, l0 = a0 ? { add: a0.id, drop: d0.id } : null, Y = JSON.parse(JSON.stringify(X));
    if (l0) { const yb = {}; Y.players.forEach(function (p) { yb[p.id] = p; }); const R = Y.draft.rosters[Y.draft.me]; R[R.indexOf(l0.drop)] = l0.add; yb[l0.add].ds = "o"; yb[l0.add].do = Y.draft.me; yb[l0.drop].ds = "a"; delete yb[l0.drop].do;
      Y.intel = Y.intel || {}; Y.intel.claims = Object.assign({}, Y.intel.claims); Y.intel.claims[g0] = { at: "1 Jan 2027, 09:00 SAST", why: "A list planted by this check.", list: [[key(by[l0.add]), key(by[l0.drop])]] }; Y.draft.waiversProcessed = true; }
    const flag = JSON.parse(JSON.stringify(Y)); flag.draft.waiversProcessed = false; const good = l0 ? build(unrun(Y)) : { err: "no line to plant" }, bad = l0 ? build(flag) : {};
    assert("E264-a-settled-block-put-back-to-before-its-run-is-drawn-without-the-list-decided-by-hand-its-run-has-landed",
      !good.err && !good.record && Array.isArray(good.sheet), l0 ? "planted: " + by[l0.add].n + " for " + by[l0.drop].n + " landed, the list still on file; the builder writes its own " + (good.sheet || []).length + " lines" + (good.err ? " · " + good.err : "") : "no line to plant");
    assert("E264-mutation-put-back-by-the-flag-alone-the-same-block-is-refused-by-name", !!l0 && /claims list decided by hand cannot be lodged/.test(bad.err || ""), bad.err || "it was built");
  }
  const preC = MCP && MCP.PRE && MCP.PRE.claims, setC = MCP_SETTLED_LINES && MCP_SETTLED_LINES.PRE.claims;
  const cases = [
    ["the flipped settled block with the shipped settled sheet", flippedSettled],
    ["the pre-run block handed the settled sheet with lines", setC ? withSheet(MCP, setC) : null],
    ["the settled block handed the pre-run sheet", preC ? withSheet(MCP_SETTLED_LINES || MCP_SETTLED, preC) : null],
    ["the pre-run sheet without its week figures", preC ? withSheet(MCP, strip(preC, ["weekNow", "weekExpected", "weekIfAll", "weekStress", "weekP10", "weekP90", "checked"])) : null],
    ["the pre-run sheet with junk in every figure", preC ? withSheet(MCP, junk(preC)) : null],
    ["the settled sheet without its week figures and counts", setC ? withSheet(MCP_SETTLED_LINES, strip(setC, ["checked", "nextChecked", "valueAfter"])) : null],
    ["the settled sheet with junk in every figure", setC ? withSheet(MCP_SETTLED_LINES, junk(setC)) : null],
    ["the flipped copy with the builder's own pre-run sheet", flippedOwn]
  ];
  // the reviewer's finding of 30 Nov: no fixture handed the panels an empty sheet with its counts missing, empty or junk
  const emptyOf = function (B, C, key) { return [undefined, {}, { agents: "many", pairs: NaN }].map(function (ck) {
    if (!B || !C) return null;
    const X = JSON.parse(JSON.stringify(C)); X[key] = []; if (key === "now") X.weekOnly = [];
    if (ck === undefined) delete X.checked; else X.checked = ck;
    return withSheet(B, X); }); };
  const eS = emptyOf(MCP_SETTLED_LINES || MCP_SETTLED, setC, "now"), eP = emptyOf(MCP, preC ? Object.assign({}, preC, { rule: "week-first" }) : null, "sheet");
  ["missing", "empty", "junk"].forEach(function (w, i) { cases.push(["an empty settled sheet with its counts " + w, eS[i]]); cases.push(["an empty pre-run sheet with its counts " + w, eP[i]]); });
  const drawAll = function (mc) {
    const out = [];
    const t = tryRender("TabDraft", { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: mc }); out.push(t.ok ? t.html : "THREW TabDraft " + (t.err && t.err.message));
    const l = tryRender("GwActionCard", { plan: PLAN, ctx: CTX, mode: "full", reveals: { "ld-why": true }, onReveal: noop, onConfirm: noop, mc: mc }); out.push(l.ok ? l.html : "THREW GwActionCard " + (l.err && l.err.message));
    const c = tryRender("TabCommand", { ctx: CTX, ui: uiFor("command", true), on: { sec: noop, rev: noop, done: noop }, mc: mc }); out.push(c.ok ? c.html : "THREW TabCommand " + (c.err && c.err.message));
    return out;
  };
  const bad = [];
  let drawn = 0;
  cases.forEach(function (c) {
    if (!c[1]) { bad.push(c[0] + ": fixture missing"); return; }
    drawAll(c[1]).forEach(function (h) { drawn++; const tx = textOf(h); if (/^THREW/.test(h) || broken(tx)) bad.push(c[0] + ": " + (/^THREW/.test(h) ? h.slice(0, 120) : (tx.match(/.{0,60}(NaN|undefined).{0,40}/) || [""])[0])); });
  });
  assert("FIX-30NOV-no-Draft-panel-prints-NaN-or-undefined-whatever-sheet-it-is-handed", bad.length === 0 && drawn === cases.length * 3, (bad.length ? bad.slice(0, 4).join(" | ") : drawn + " renders clean"));
  assert("FIX-30NOV-mutation-the-CI-line-is-caught-by-the-scan", broken("Why: GWundefined expected NaN with these claims (NaN as is, NaN if every first choice lands)") && broken(textOf("<div>Cunha for Tonali \u2212NaN +1.6</div>")), "");
  // the phase's own fallback, by name
  const noteOf = function (mc) { const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: { "df-claims": true }, reveals: {} }, on: ON, state: baseState, onLeague: noop, mc: mc });
    if (!r.ok) return { sheet: false, note: "threw" };
    const i = r.html.indexOf('data-testid="df-claims-note"'), j = i >= 0 ? r.html.indexOf("</div>", i) : -1;
    return { sheet: r.html.indexOf('data-testid="df-sheet"') >= 0, note: i >= 0 ? textOf(r.html.slice(r.html.lastIndexOf("<", i), j)) : "" }; };
  const nF = noteOf(flippedSettled), nW = noteOf(cases[1][1]), nP = MCP ? noteOf(MCP) : { sheet: false, note: "" };
  const nx = MCP ? Number(MCP.MC.gw.next) : NaN;
  assert("FIX-30NOV-a-settled-sheet-on-a-pre-run-block-is-hidden-behind-its-own-note", !nF.sheet && !nW.sheet && /written after a waiver run/.test(nF.note) && /written after a waiver run/.test(nW.note) && nF.note.indexOf("GW" + nx + " run is still to come") >= 0,
    "«" + nF.note + "» · «" + nW.note + "»");
  assert("FIX-30NOV-mutation-a-pre-run-sheet-on-its-own-block-is-drawn", !!(preC && preC.sheet.length) && nP.sheet && !/written after a waiver run/.test(nP.note), preC ? preC.sheet.length + " lines" : "no pre-run sheet");
  const emptyWF = preC && MCP ? withSheet(MCP, Object.assign(JSON.parse(JSON.stringify(preC)), { sheet: [], rule: "week-first" })) : null;
  const wfB = flippedOwn && flippedOwn.PRE.claims.rule === "week-first" && !flippedOwn.PRE.claims.sheet.length ? flippedOwn : emptyWF;
  if (assert("FIX-30NOV-an-empty-week-first-claims-sheet-is-read-on-every-block", !!wfB, wfB === flippedOwn ? "the builder's own empty sheet" : wfB ? "a copy of the pre-run sheet with no line" : "no pre-run sheet to empty")) {
    const flippedOwn = wfB;   // the rule below reads this block
    const nO = noteOf(flippedOwn), ck = flippedOwn.PRE.claims.checked;
    const wantO = "No claim to lodge before the GW" + nx + " waiver run: no fit player in the waiver pool raises GW" + nx + "'s best eleven, or is worth a move by GW" + flippedOwn.E.CFG.draftEnd + " at no cost to it" +
      (ck ? " (" + ck.agents + " players, " + ck.pairs + " swaps checked)" : "") + ".";
    const lv = F("draftClaimsView")(flippedOwn, Date.parse(NOW), 0);
    assert("FIX-30NOV-an-empty-week-first-claims-sheet-says-no-fit-pool-player-raises-the-week-with-the-counts", !nO.sheet && nO.note.indexOf(wantO) === 0 && lv.state === "none" && /raises GW/.test(lv.line), "«" + nO.note + "» · landing «" + lv.line + "»");
    assert("FIX-30NOV-mutation-the-old-not-in-this-build's-data-note-is-caught", "The Draft claims sheet is not in this build's data, so there is nothing to lodge from here until the next rebuild.".indexOf(wantO) !== 0, "");
  }
}

/* E-229 (30 Nov 2026, the conformance check of the calibration layer, then an independent review of the first cut). A chance
   the app prints is the adjusted one where the block carries it, and a drawn figure is named as drawn:
   (1) the December table prints firstCal in both columns, held to 1..99, and says what was done to the figures; the range, the
       drawn figure and the judgment (in the block's own numbers) sit behind "How sure"; a block without a sound firstCal for
       every league prints the drawn figures and says so, never a mixed table;
   (2) the Draft month table prints the manager's own chance from the certainty block, rounded down (never up, whichever side
       the entry favours), all or none, with both totals on the same count (a tie as half);
   (3) the head-to-head panel names its drawn win chance, gives the calibrated one under it and the outside check beside it;
       the week line on first paint and the assault's totals are named as drawn;
   (4) the Lands column: "by rule" only when he picks first and the line is first on his list, the record's flat rate for
       every other first choice whatever the model's own odds say, none for a backup, never 100%; the note sits behind the
       orderings reveal and the landing says the same.
   The first cut gave a model certainty the record of claims certain by rule, rounded a chance up when the entry favoured the
   opponent, and compared totals on unlike counts; each has a fixture here that the first cut fails. */
console.log("");
console.log("--- E-229 · calibrated chances lead; drawn figures are named ---");
(function () {
  const cl = function (o) { return JSON.parse(JSON.stringify(o)); };
  const dec = function (t) { return String(t).replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"'); };
  const vt = function (h) { return dec(String(h).replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim(); };
  const cells = function (html, id) { const out = [], re = new RegExp('data-testid="' + id + '"[^>]*>([^<]*)<', "g"); let m; while ((m = re.exec(html))) out.push(dec(m[1])); return out; };
  const pcr = function (x) { return Math.round(x * 100); };                               // a drawn figure, as counted
  const c99 = function (x) { return Math.min(99, Math.max(1, Math.round(x * 100))); };    // an adjusted chance: never 0% or 100%
  const D = MCP && MCP.PRE ? MCP.PRE.december : null;
  const rvR = function (mc, rev) { const r = tryRender("TabRivals", { ctx: CTX, ui: { mode: "full", tab: "rivals", open: {}, reveals: rev || {} }, on: ON, plan: PLAN, simLeague: 0, onSimLeague: noop, onConfirm: noop, mc: mc }); return r.ok ? r.html : "THREW " + (r.err && r.err.message); };
  const calAll = !!(D && D.ok === true && D.leagues.length && D.leagues.every(function (L) { return ["held", "chips"].every(function (v) { const k = L[v].firstCal; return k && [k.p, k.lo, k.hi].every(function (x) { return typeof x === "number" && isFinite(x) && x >= 0 && x <= 1; }) && k.lo <= k.hi; }); }));
  if (assert("E-229-the-December-block-carries-a-calibrated-first-place-chance-for-every-league", calAll, D && D.leagues ? D.leagues.map(function (L) { return L.held.first + "/" + (L.held.firstCal ? L.held.firstCal.p : "none"); }).join(" · ") : "no December block")) {
    const h = rvR(MCP), held = cells(h, "rv-december-held"), chips = cells(h, "rv-december-chips");
    const wantH = D.leagues.map(function (L) { return c99(L.held.firstCal.p) + "%"; }), wantC = D.leagues.map(function (L) { return c99(L.chips.firstCal.p) + "%"; });
    const rawH = D.leagues.map(function (L) { return pcr(L.held.first) + "%"; }), rawC = D.leagues.map(function (L) { return pcr(L.chips.first) + "%"; });
    assert("E-229-the-December-table-prints-the-adjusted-chance-in-both-columns-and-says-what-was-done-to-it", held.join() === wantH.join() && chips.join() === wantC.join() &&
      /The chances mark your plan down for its record and widen every side's spread; ranges under How sure\./.test(vt(h)) && /points if it scores its full forecast\./.test(vt(h)) && !/not calibrated/.test(vt(h)) && !/Chances are calibrated/.test(vt(h)),
      "held " + held.join(" ") + " · chips " + chips.join(" "));
    assert("E-229-the-drawn-and-the-adjusted-figures-differ-on-this-block-so-the-rule-above-tells-them-apart", rawH.join() !== wantH.join() && rawC.join() !== wantC.join(), "drawn " + rawH.join(" "));
    const ho = rvR(MCP, { "rv-december-sure": true }), st = vt(ho);
    const rowOf = function (L) { return L.name + ": they hold " + c99(L.held.firstCal.p) + "% (range " + c99(L.held.firstCal.lo) + " to " + c99(L.held.firstCal.hi) + "%, as drawn " + pcr(L.held.first) + "%); they use chips " +
      c99(L.chips.firstCal.p) + "% (" + c99(L.chips.firstCal.lo) + " to " + c99(L.chips.firstCal.hi) + "%, as drawn " + pcr(L.chips.first) + "%)."; };
    const missR = D.leagues.filter(function (L) { return st.indexOf(rowOf(L)) < 0; });
    const k0 = D.leagues[0].held.firstCal, pr = k0.prior || {};
    const wantB = "Your plan's level is a judgment, not a fit: taken as " + pr.mean + " of its forecast, give or take " + pr.sd + ", because its record so far is below forecast. Every side's spread is widened by " + k0.k +
      ", the measured factor. Rivals are kept at their full forecast.";
    const p4 = D.leagues.map(function (L) { return Math.abs(Math.round(L.held.firstCal.per4)); }), lo4 = Math.min.apply(null, p4), hi4 = Math.max.apply(null, p4);
    const wantP = "A 4% change in the level moves a ‘they hold’ chance by about " + (lo4 === hi4 ? lo4 : lo4 + " to " + hi4) + " percentage points.";
    assert("E-229-How-sure-gives-each-league's-range-and-drawn-figure-the-judgment-in-the-block's-own-numbers-and-stays-closed-on-first-paint",
      missR.length === 0 && typeof pr.mean === "number" && st.indexOf(wantB) >= 0 && p4.every(isFinite) && st.indexOf(wantP) >= 0 && /adjusted figures, not yet tested ones\. None has been scored/.test(st) &&
        vt(h).indexOf("as drawn") < 0 && h.indexOf('data-testid="rv-december-sure-row"') < 0 && vt(h).indexOf("How sure are these chances") >= 0,
      missR.length ? "missing «" + rowOf(missR[0]) + "»" : st.indexOf(wantB) < 0 ? "basis missing: «" + wantB + "»" : st.indexOf(wantP) < 0 ? "missing «" + wantP + "»" : D.leagues.length + " leagues");
    const noCal = cl(MCP.PRE); noCal.december.leagues.forEach(function (L) { delete L.held.firstCal; delete L.chips.firstCal; });
    const hm = rvR(Object.assign({}, MCP, { PRE: noCal }));
    assert("E-229-mutation-without-the-calibrated-chance-the-table-prints-the-drawn-figures-and-says-so", cells(hm, "rv-december-held").join() === rawH.join() && cells(hm, "rv-december-chips").join() === rawC.join() &&
      /as drawn, not calibrated/.test(vt(hm)) && vt(hm).indexOf("How sure are these chances") < 0, cells(hm, "rv-december-held").join(" "));
    const junkList = [{ p: NaN, lo: 0.1, hi: 0.9 }, { p: 0.4, lo: 0.9, hi: 0.1 }, { p: 1.4, lo: 0.1, hi: 0.9 }, { p: "0.4", lo: 0.1, hi: 0.9 }, null, "x", { p: 0.4, lo: -0.1, hi: 0.9 }];
    const badJ = [];
    junkList.forEach(function (j, i) {
      const X = cl(MCP.PRE); X.december.leagues[X.december.leagues.length - 1].chips.firstCal = j;
      const hj = rvR(Object.assign({}, MCP, { PRE: X })), hjo = rvR(Object.assign({}, MCP, { PRE: X }), { "rv-december-sure": true });
      if (/^THREW/.test(hj) || /^THREW/.test(hjo) || cells(hj, "rv-december-held").join() !== rawH.join() || cells(hj, "rv-december-chips").join() !== rawC.join() || !/as drawn, not calibrated/.test(vt(hj)) || /NaN|undefined|\[object/.test(vt(hj) + vt(hjo))) badJ.push("junk " + i);
    });
    assert("E-229-mutation-one-unsound-calibrated-chance-and-the-whole-table-is-the-drawn-one-never-mixed-never-NaN", badJ.length === 0, badJ.join(", ") || junkList.length + " unsound values, each the drawn table");
    // the clamp, on literals: a chance of 1 prints 99% and a chance of 0 prints 1%, in the table and in the reveal
    const XC = cl(MCP.PRE); XC.december.leagues[0].held.firstCal.p = 1; XC.december.leagues[0].held.firstCal.hi = 1; XC.december.leagues[0].chips.firstCal.p = 0; XC.december.leagues[0].chips.firstCal.lo = 0;
    const hc = rvR(Object.assign({}, MCP, { PRE: XC }), { "rv-december-sure": true }), r0 = cells(hc, "rv-december-sure-row")[0] || "";
    assert("E-229-a-chance-of-1-prints-99%-and-a-chance-of-0-prints-1%-in-the-table-and-in-the-reveal", cells(hc, "rv-december-held")[0] === "99%" && cells(hc, "rv-december-chips")[0] === "1%" &&
      /they hold 99% \(range \d+ to 99%, as drawn/.test(r0) && /they use chips 1% \(1 to \d+%, as drawn/.test(r0), "«" + r0 + "»");
  }

  // (2) the Draft month table
  const CEn = MCP && MCP.PRE && MCP.PRE.certainty && MCP.PRE.certainty.entries ? MCP.PRE.certainty.entries : {};
  const dmAll = D && D.draft && Array.isArray(D.draft.matches) ? D.draft.matches : [];
  // the rule, stated on the entry: p is the manager's own chance (a tie as half); it prints rounded down, held to 1..99
  const calOf = function (m) { const e = CEn["d-h2h-" + m.gw]; return e && e.ok === true && typeof e.p === "number" && isFinite(e.p) ? Math.min(99, Math.max(1, Math.floor(e.p * 100 + 1e-9))) : null; };
  const rd = function (mc, open, rev) { const r = tryRender("TabDraft", { ctx: CTX, ui: { mode: "full", tab: "draft", open: open, reveals: rev || {} }, on: ON, state: baseState, onLeague: noop, mc: mc }); return r.ok ? r.html : "THREW " + (r.err && r.err.message); };
  if (assert("E-229-the-certainty-block-carries-every-Draft-match-of-the-month", dmAll.length > 0 && dmAll.every(function (m) { return calOf(m) !== null; }), dmAll.map(function (m) { return "GW" + m.gw + " " + calOf(m); }).join(", "))) {
    const hd = rd(MCP, { "df-december": true }), win = cells(hd, "df-december-win"), note = cells(hd, "df-december-note")[0] || "";
    const want = dmAll.map(function (m) { return calOf(m) + "%"; }), rawW = dmAll.map(function (m) { return m.ok ? pcr(m.win) + "%" : "—"; });
    const sumP = dmAll.reduce(function (s, m) { return s + CEn["d-h2h-" + m.gw].p; }, 0), sumR = dmAll.reduce(function (s, m) { return s + CEn["d-h2h-" + m.gw].pRaw; }, 0);
    assert("E-229-the-Draft-month-table-prints-his-own-chance-rounded-down-and-both-totals-on-the-same-count", win.join() === want.join() && want.join() !== rawW.join() &&
      note.indexOf("after calibration on the record (a tie counts half), rounded down") >= 0 && note.indexOf("About " + (Math.round(sumP * 10) / 10).toFixed(1) + " wins expected from " + dmAll.length) >= 0 &&
      isFinite(sumR) && note.indexOf(", " + (Math.round(sumR * 10) / 10).toFixed(1) + " as drawn on the same count") >= 0 && /never added to Classic/.test(note), win.join(" ") + " · «" + note + "»");
    // the review's finding: with the entry favouring the opponent the first cut printed 100 minus a floor, rounding his chance up
    const XB = cl(MCP.PRE), eB = XB.certainty.entries["d-h2h-" + dmAll[0].gw]; eB.p = 0.4099; eB.favours = "b";
    const hb = rd(Object.assign({}, MCP, { PRE: XB }), { "df-december": true });
    assert("E-229-a-chance-of-0.4099-with-the-opponent-favoured-prints-40%-never-41%", cells(hb, "df-december-win")[0] === "40%", cells(hb, "df-december-win").join(" "));
    const hn = rd(withCert(MCP, null, MCP.PRE.calibration), { "df-december": true });
    assert("E-229-mutation-without-the-certainty-block-the-Draft-month-table-prints-the-drawn-chances-and-says-so", cells(hn, "df-december-win").join() === rawW.join() && /^Win: as drawn, not calibrated/.test(cells(hn, "df-december-note")[0] || ""), cells(hn, "df-december-win").join(" "));
    const one = cl(MCP.PRE); delete one.certainty.entries["d-h2h-" + dmAll[dmAll.length - 1].gw];
    const h1x = rd(Object.assign({}, MCP, { PRE: one }), { "df-december": true });
    assert("E-229-mutation-one-match-without-an-entry-and-the-whole-column-is-the-drawn-figure", cells(h1x, "df-december-win").join() === rawW.join() && /^Win: as drawn, not calibrated/.test(cells(h1x, "df-december-note")[0] || ""), cells(h1x, "df-december-win").join(" "));

    // (3) the head-to-head panel: the build-time figure is named as drawn, the calibrated one sits under it
    const pre = MCP.PRE.h2h, hh = rd(MCP, { "df-h2h": true }), hhN = rd(withCert(MCP, null, MCP.PRE.calibration), { "df-h2h": true });
    const drawnPanel = hh.indexOf('data-testid="df-h2h-pre"') >= 0;
    assert("E-229-the-head-to-head-panel-names-its-win-chance-as-drawn-and-gives-the-calibrated-one-under-it",
      !!pre && drawnPanel && hh.indexOf("Win, draw, lose, as drawn") >= 0 && /After calibration: How sure: \d+% that /.test((cells(hh, "df-h2h-pre-sure")[0] || "")),
      drawnPanel ? "«" + (cells(hh, "df-h2h-pre-sure")[0] || "").slice(0, 140) + "»" : "the build-time panel is not drawn on this fixture (PRE.h2h GW" + (pre ? pre.gw : "?") + ", context GW" + CTX.nextEvent + ")");
    // the outside check of the same match (basis.alt), for the side the line names; absent or unsound, no line and no NaN
    const eH = pre ? CEn["d-h2h-" + pre.gw] : null, aH = eH && eH.basis ? eH.basis.alt : null;
    if (assert("E-229-the-head-to-head-entry-carries-an-outside-check-of-the-same-match", !!(aH && [aH.p, aH.lo, aH.hi].every(function (x) { return typeof x === "number" && isFinite(x); }) && aH.lo <= aH.hi), aH ? aH.p + " (" + aH.lo + " to " + aH.hi + ")" : "no basis.alt")) {
      const fa = eH.favours === "a", pcA = function (x) { return Math.min(99, Math.max(1, Math.round((fa ? x : 1 - x) * 100))); };
      const wantA = "An outside check on whole elevens puts it at about " + pcA(aH.p) + "% (" + pcA(fa ? aH.lo : aH.hi) + " to " + pcA(fa ? aH.hi : aH.lo) + "%); this record cannot yet tell the two apart.";
      assert("E-229-the-head-to-head-panel-prints-the-outside-check-beside-the-calibrated-figure", (cells(hh, "df-h2h-alt")[0] || "") === wantA && pcA(fa ? aH.lo : aH.hi) <= pcA(aH.p) && pcA(aH.p) <= pcA(fa ? aH.hi : aH.lo), "«" + (cells(hh, "df-h2h-alt")[0] || "") + "»");
      const badA = [];
      [null, "x", { p: NaN, lo: 0.1, hi: 0.9 }, { p: 0.8, lo: 0.9, hi: 0.1 }, { p: 1.8, lo: 0.1, hi: 0.9 }, { p: 0.8 }].forEach(function (j, i) {
        const X = cl(MCP.PRE); X.certainty.entries["d-h2h-" + pre.gw].basis.alt = j;
        const hx = rd(Object.assign({}, MCP, { PRE: X }), { "df-h2h": true });
        if (/^THREW/.test(hx) || hx.indexOf('data-testid="df-h2h-alt"') >= 0 || hx.indexOf('data-testid="df-h2h-pre-sure"') < 0 || /NaN|undefined/.test(vt(hx))) badA.push("junk " + i);
      });
      assert("E-229-mutation-an-absent-or-unsound-outside-check-prints-no-line-and-the-calibrated-line-stays", badA.length === 0, badA.join(", ") || "6 unsound checks, none printed");
    }
    assert("E-229-mutation-without-the-certainty-block-the-head-to-head-panel-keeps-its-own-label-and-no-calibrated-line",
      hhN.indexOf("Win, draw, lose, as drawn") < 0 && hhN.indexOf('data-testid="df-h2h-pre-sure"') < 0 && hhN.indexOf('data-testid="df-h2h-alt"') < 0 && (!drawnPanel || hhN.indexOf("Win, draw, lose") >= 0), "");
  }
  // the week line on the Draft first paint and the assault's own totals are named as drawn (the review's first finding: a drawn
  // win chance stood unlabelled on first paint beside a calibrated one for the same match)
  {
    const BS = MCP_SETTLED || MCP, t0 = vt(rd(BS, {})), tO = vt(rd(BS, {}, { "df-assault-weekly": true, "df-assault-h2h": true }));
    const wkDrawn = /win chance as drawn \d+% → \d+% against /.test(t0), anyWk = /win chance /.test(t0);
    assert("E-229-the-week-line's-win-chance-on-the-Draft-first-paint-is-named-as-drawn", anyWk && wkDrawn && !/win chance \d/.test(t0), (t0.match(/.{0,60}win chance.{0,60}/) || ["no week line with a win chance on this block"])[0]);
    assert("E-229-the-assault's-expected-wins-and-its-league-race-are-named-as-drawn-and-simulated", /Wins expected, as drawn: /.test(tO) && !/Wins expected: /.test(tO) && (!/League to GW\d+/.test(tO) || (/League to GW\d+, simulated and not calibrated, /.test(tO) && !/League to GW[^.]*\b(0|100)%/.test(tO))) &&
      F("racePc")(0) === "under 1%" && F("racePc")(0.004) === "under 1%" && F("racePc")(1) === "over 99%" && F("racePc")(0.03) === "3%" && F("racePc")(NaN) === "\u2014" && !/which leans against you/.test(tO),
      (tO.match(/Wins expected.{0,40}/) || ["no wins line"])[0] + " · " + (tO.match(/League to GW.{0,50}/) || ["no race line"])[0]);
  }

  // (4) the Lands column and the landing
  const C = MCP && MCP.PRE && MCP.PRE.claims && Array.isArray(MCP.PRE.claims.sheet) && MCP.PRE.claims.sheet.length ? MCP.PRE.claims : null;
  const LOm = MCP && MCP.PRE && MCP.PRE.calibration && MCP.PRE.calibration.maps ? MCP.PRE.calibration.maps["land-odds"] : null;
  if (assert("E-229-the-fixture-has-a-claims-sheet-and-the-scorecard-the-record-of-lodged-claims", !!(C && LOm && LOm.params && LOm.params.n >= 1), C ? C.sheet.length + " claims" : "no pre-run claims sheet")) {
    const P0 = LOm.params, landedN = Math.round(P0.flat * P0.n), gcdOf = function (a, b) { return b ? gcdOf(b, a % b) : a; }, g = gcdOf(landedN, P0.n), fracW = (landedN / g) + "/" + (P0.n / g);
    const meName = MCP.MC.draft.me, firstNow = MCP.E.waiverOrder().indexOf(meName) === 0;
    const wantOf = function (first) { return C.sheet.map(function (q, i) { return q.kind === "backup" ? "—" : first && i === 0 ? "by rule" : fracW; }); };
    const hs = rd(MCP, { "df-claims": true }), lands = cells(hs, "df-claim-land");
    assert("E-229-a-claim-certain-by-rule-says-so-every-other-first-choice-prints-the-record-as-a-fraction-a-backup-none-and-nothing-prints-100%",
      P0.n / g <= 10 && lands.join() === wantOf(firstNow).join() && hs.indexOf(">100%<") < 0 && C.sheet.some(function (q) { return q.kind !== "backup"; }),
      lands.join(" ") + " (he picks " + (firstNow ? "first" : "later") + "; the record " + landedN + " of " + P0.n + ") for the model's " + C.sheet.map(function (q) { return pcr(C.land[q.add]) + "%"; }).join(" "));
    // moved: the same sheet with his place in the order changed. The review's finding: the first cut gave any line the model put at
    // 100% the record of claims certain by rule; certain by rule is his place and the line's, never the model's odds
    const M2 = cl(MCP.MC), ents = M2.draft.entries, mine = ents.filter(function (e) { return e.name === meName; })[0];
    const other = ents.filter(function (e) { return e.name === MCP.E.waiverOrder()[firstNow ? 1 : 0]; })[0];
    const okSwap = !!(mine && other); if (okSwap) { const w = mine.waiver; mine.waiver = other.waiver; other.waiver = w; }
    const mv = okSwap ? { MC: M2, PLAN: MCP.PLAN, PRE: MCP.PRE, E: MCB.MCEngine.create(M2) } : null;
    const lands2 = mv ? cells(rd(mv, { "df-claims": true }), "df-claim-land") : [];
    const firstMv = mv ? mv.E.waiverOrder().indexOf(meName) === 0 : null, certModel = C.sheet[0].kind !== "backup" && C.land[C.sheet[0].add] >= 0.995;
    assert("E-229-moved-the-first-line-is-certain-by-rule-only-when-he-picks-first-whatever-the-model's-own-odds", !!mv && firstMv === !firstNow && lands2.join() === wantOf(firstMv).join() && lands2.join() !== lands.join(),
      "he picks " + (firstMv ? "first" : "later") + ": " + lands2.join(" ") + (certModel ? " (the model puts the first line at 100% in both)" : ""));
    const noMap = cl(MCP.PRE); delete noMap.calibration.maps["land-odds"];
    const lm = cells(rd(Object.assign({}, MCP, { PRE: noMap }), { "df-claims": true }), "df-claim-land");
    assert("E-229-mutation-without-the-record-the-model's-own-figure-prints-capped-at-99%", lm.length === C.sheet.length && lm.every(function (x, i) { return x === Math.min(99, pcr(C.land[C.sheet[i].add])) + "%"; }) && lm.indexOf("100%") < 0, lm.join(" "));
    const badL = [];
    [function (p) { p.flat = NaN; }, function (p) { p.flat = 1; }, function (p) { p.lo = 0.9; p.hi = 0.1; }, function (p) { p.n = 0; }, function (p) { p.n = 16.5; }, function (p) { p.flat = 0.95; }].forEach(function (fn, i) {
      const X = cl(MCP.PRE); fn(X.calibration.maps["land-odds"].params);
      const hx = rd(Object.assign({}, MCP, { PRE: X }), { "df-claims": true }), lx = cells(hx, "df-claim-land");
      if (/^THREW/.test(hx) || lx.join() !== lm.join() || /NaN|undefined/.test(vt(hx))) badL.push("junk " + i + ": " + lx.join(" "));
    });
    assert("E-229-mutation-an-unsound-record-is-refused-and-the-capped-model-figure-prints", badL.length === 0, badL.join(" | ") || "6 unsound records (a rate outside its own interval among them), each refused");
    const ro = rd(MCP, { "df-claims": true }, { "df-orderings": true }), noteL = cells(ro, "df-land-note")[0] || "";
    const wantN = "Lands column: the record of claims lodged, not the model's own odds. Of " + P0.n + " lodged claims that were not certain by rule, " + landedN + " landed (95% range " + pcr(P0.lo) + " to " + pcr(P0.hi) + "%)";
    assert("E-229-the-Lands-note-sits-behind-the-orderings-reveal-and-states-the-record's-own-counts", noteL.indexOf(wantN) === 0 && /A claim is certain by rule only when you pick first and it is first on your list/.test(noteL) &&
      (!P0.certain || noteL.indexOf("the model's own certainties were not (" + P0.certain.landed + " of " + P0.certain.of + " landed)") >= 0) && /still weigh each claim by the model's own odds\.$/.test(noteL) && hs.indexOf('data-testid="df-land-note"') < 0,
      "«" + noteL + "»");
    // the model-certainties clause is its own: unsound, it is dropped and the cells stand
    const XM = cl(MCP.PRE); XM.calibration.maps["land-odds"].params.certain = { landed: 11, of: 10 };
    const hmC = rd(Object.assign({}, MCP, { PRE: XM }), { "df-claims": true }, { "df-orderings": true });
    assert("E-229-an-unsound-count-of-the-model's-certainties-drops-that-clause-and-the-cells-stand", cells(hmC, "df-claim-land").join() === lands.join() && (cells(hmC, "df-land-note")[0] || "").indexOf("certainties were not") < 0 && !/NaN|undefined/.test(vt(hmC)), cells(hmC, "df-land-note")[0] || "");
    const lvw = F("draftClaimsView")(MCP, Date.parse(NOW), 0), lvm = mv ? F("draftClaimsView")(mv, Date.parse(NOW), 0) : { state: "", why: "" };
    const ruleS = /the first is certain by rule \(you pick first and it is first on your list\)|it is certain by rule \(you pick first and it is first on your list\)/, recS = new RegExp("lands about " + (landedN / g) + " times in " + (P0.n / g) + " on the record of lodged claims");
    assert("E-229-the-landing-says-certain-by-rule-only-when-he-picks-first-else-the-record-and-never-100%", lvw.state === "sheet" && lvm.state === "sheet" && (firstNow ? ruleS : recS).test(lvw.why) && (firstMv ? ruleS : recS).test(lvm.why) && !/100%/.test(lvw.why + lvm.why),
      "«" + lvw.why.slice(0, 140) + "» · moved «" + lvm.why.slice(0, 140) + "»");
    // one cell, on literals (not on the app's own arithmetic): every class, the fractions, the refusals
    const T = F("landOddsText"), lvA = { ok: true, flat: 0.75 }, lvOff = { ok: false };
    const tab = [[lvA, 0.37, {}, "3/4", "flat"], [lvA, 1, {}, "3/4", "flat"], [lvA, 1, { byRule: true }, "by rule", "rule"], [lvA, 0.9, { backup: true }, "—", "backup"], [lvA, 1, { backup: true, byRule: true }, "—", "backup"],
      [lvA, NaN, {}, "—", "none"], [lvA, 1.2, {}, "—", "none"], [lvA, -0.1, {}, "—", "none"], [lvA, "0.5", {}, "—", "none"], [lvA, 0.5, undefined, "3/4", "flat"],
      [{ ok: true, flat: 0.71 }, 0.5, {}, "5/7", "flat"], [{ ok: true, flat: 0.5 }, 0.5, {}, "1/2", "flat"], [{ ok: true, flat: 0.8 }, 0.5, {}, "4/5", "flat"], [{ ok: true, flat: 0.97 }, 0.5, {}, "97%", "flat"],
      [lvOff, 1, {}, "99%", "model"], [lvOff, 0.37, {}, "37%", "model"], [lvOff, 0, {}, "0%", "model"], [null, 0.996, { byRule: true }, "99%", "model"]];
    const badT = tab.filter(function (r) { let o; try { o = T(r[0], r[1], r[2]); } catch (e) { return true; } return !o || o.text !== r[3] || o.kind !== r[4]; });
    assert("E-229-one-Lands-cell-on-literals-every-class-the-fractions-and-the-refusals", typeof T === "function" && badT.length === 0, badT.length ? badT.map(function (r) { let o; try { o = T(r[0], r[1], r[2]); } catch (e) { o = { text: "threw" }; } return JSON.stringify(r[1]) + " → " + (o && o.text) + " (want " + r[3] + ")"; }).join(" | ") : tab.length + " cells");
    // a record with no small fraction is still the record on the landing, never "simulated waiver runs"
    if (mv || !firstNow) {
      const BN = firstNow ? mv : MCP, X97 = cl(MCP.PRE); X97.calibration.maps["land-odds"].params.flat = 0.97; X97.calibration.maps["land-odds"].params.hi = 0.99; X97.calibration.maps["land-odds"].params.lo = 0.9;
      const l97 = F("draftClaimsView")(Object.assign({}, BN, { PRE: X97 }), Date.parse(NOW), 0);
      assert("E-229-a-record-with-no-small-fraction-reads-as-the-record-on-the-landing", /lands about 97% of the time on the record of lodged claims/.test(l97.why) && !/simulated waiver runs/.test(l97.why.split(".")[0]), "«" + l97.why.slice(0, 160) + "»");
    }
  }
})();

// ---------------------------------------------------------------- 7g. Second view (Solio Analytics), E-236
/* NP (29 Dec 2026): the next gameweek's plan. Held on the shipped data/next_plan.json when there is one:
   NP1 the fifteen is legal (15 different players, 2-5-5-3, no more than 3 a club) and, on the block it was solved on, the page works out the
       solver's own totals; NP8 the page follows its data (injury, price, claim taken, claim landed, a player gone); NP2 every part is drawn before its own deadline and never after it; NP3 an unknown id or
       junk draws nothing and never throws; NP4 neither game's part carries the other's words (N3); NP5 the solved plan's own sections are the
       same bytes with and without it. */
(function (MCP) {   // its own world, read from the shipped file: an earlier section moves players between the Draft rosters of the shared MCP
  const V = F("nextPlanView"), N = MCP.PRE.nextPlan, none = function (v) { return !!v && v.ok === false; };
  assert("NP3-junk-in-any-slot-answers-ok-false-and-never-throws", [null, undefined, 7, "x", [], {}, { PRE: { nextPlan: 5 } }, { PRE: { nextPlan: { classic: { until: "2099-01-01", fifteen: 3 } } }, MC: { players: [null, 4] }, E: {} }].every(function (m) {
    return ["classic", "draft", "redraft", "other", null].every(function (g) { return none(V(m, g, 1)); }); }), "");
  if (!N) { assert("NP0-no-next-plan-in-this-build-draws-no-section", ["classic", "draft", "redraft"].every(function (g) { return none(V(MCP, g, NEXT_T)); }), "absent"); return; }
  const by = {}; MCP.MC.players.forEach(function (p) { by[p.id] = p; });
  const legal = function (C) {
    const n = [0, 0, 0, 0, 0], club = {}; C.fifteen.forEach(function (i) { n[by[i].p]++; club[by[i].t] = (club[by[i].t] || 0) + 1; });
    return new Set(C.fifteen).size === 15 && n.slice(1).join("-") === "2-5-5-3" && Object.keys(club).every(function (k) { return club[k] <= 3; }); };   // frozen-ok: rules of the game (a squad is 15, 2-5-5-3, 3 a club)
  assert("NP1-the-wildcard-fifteen-is-legal", legal(N.classic), "");
  assert("NP1-mutation-a-double-player-and-a-keeper-for-a-forward-are-each-caught", !legal({ fifteen: N.classic.fifteen.slice(1).concat([N.classic.fifteen[2]]) }) && !legal({ fifteen: N.classic.fifteen.slice(0, 14).concat([MCP.MC.players.filter(function (p) { return p.p === 1 && N.classic.fifteen.indexOf(p.id) < 0; })[0].id]) }), "");
  const c = V(MCP, "classic", NEXT_T), d = V(MCP, "draft", NEXT_T), r = V(MCP, "redraft", NEXT_T);
  /* the page's figures against the solver's own answers (kept in `solved`), only on the block it was solved on: on any later block the
     engine's figures are the right ones and `solved` is history */
  const near = function (t, v) { return t.indexOf(v.toFixed(1)) >= 0; }, S = N.solved;
  assert("NP1-on-the-block-it-was-solved-on-the-page-works-out-the-solver's-own-cost-points-and-Draft-totals", c.ok && d.ok && r.ok && (MCP.PRE.hash !== N.hash || (near(c.lead, S.cost) && near(c.lead, S.ep) && c.lead.indexOf("January " + Math.round(S.month) + " ") > 0 && near(d.lines.join(" "), S.draftEp) && near(d.lines.join(" "), S.draftNow) && near(d.lines.join(" "), S.draftOpp))),
    (MCP.PRE.hash === N.hash ? "held: " : "another block, not compared: ") + c.lead + " · " + d.lines.join(" "));
  /* NP8: the page follows its data. Each change is planted in a copy of the block and the engine rebuilt on it. */
  const world = function (f) { const M = JSON.parse(JSON.stringify(MCP.MC)), q = {}; M.players.forEach(function (p) { q[p.id] = p; }); f(M, q); return { MC: M, PLAN: MCP.PLAN, PRE: MCP.PRE, E: MCB.MCEngine.create(M) }; };
  const one = N.classic.fifteen.filter(function (i) { return c.xi.indexOf(by[i].n) >= 0; })[0], notMine = N.classic.fifteen.filter(function (i) { return !MCP.E.classicSquad().squad.some(function (p) { return p.id === i; }); })[0];
  const hurt = V(world(function (M, q) { q[one].st = "i"; q[one].cop = 0; }), "classic", NEXT_T);
  assert("NP8-an-injury-in-the-data-is-named-and-takes-the-player-out-of-the-eleven", c.warn.join().indexOf(by[one].n + " (0%") < 0 && hurt.ok && hurt.warn.join().indexOf(by[one].n + " (0% to play)") >= 0 && hurt.xi.split(". Captain")[0].split(/[;,] /).indexOf(by[one].n) < 0, hurt.warn.join(" ") + " · " + hurt.xi);
  const dear = V(world(function (M, q) { q[notMine].pr += 3; }), "classic", NEXT_T);
  assert("NP8-a-price-rise-that-breaks-the-budget-is-said", dear.ok && /over what you can spend/.test(dear.warn.join()) && !/over what you can spend/.test(c.warn.join()), dear.warn.join(" "));
  const k0 = N.draft.claims[0], rival = Object.keys(MCP.MC.draft.rosters).filter(function (x) { return x !== MCP.MC.draft.me; })[0];
  const gone = V(world(function (M, q) { q[k0["in"]].do = rival; }), "draft", NEXT_T), mine = V(world(function (M, q) { q[k0["in"]].do = M.draft.me; M.draft.rosters[M.draft.me] = M.draft.rosters[M.draft.me].filter(function (i) { return i !== k0.out; }).concat([k0["in"]]); }), "draft", NEXT_T);
  assert("NP8-a-claim-taken-by-a-rival-and-a-claim-already-landed-are-each-said-and-their-player-is-only-in-the-eleven-when-he-is-his", gone.ok && mine.ok && gone.claims[0].state === "gone" && gone.xi.indexOf(by[k0["in"]].n) < 0 && mine.claims[0].state === "done", gone.claims[0].why + " · " + mine.claims[0].why);
  const top = r.board[0], down = V(world(function (M, q) { q[top.id].st = "u"; }), "redraft", NEXT_T);
  assert("NP8-a-player-who-leaves-the-league-leaves-the-board", down.ok && down.board.length === r.board.length && !down.board.some(function (x) { return x.id === top.id; }), down.ok ? down.board[0].name : "");
  assert("NP2-each-part-is-drawn-up-to-its-own-deadline-and-not-from-it", [["classic", N.classic.until], ["draft", N.draft.until], ["redraft", N.redraft.until]].every(function (x) { const t = Date.parse(x[1]); return V(MCP, x[0], t - 1).ok && none(V(MCP, x[0], t)) && none(V(MCP, x[0], NaN)); }), "");
  const bad = function (part, f) { const M = JSON.parse(JSON.stringify(N)); f(M); return none(V(Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { nextPlan: M }) }), part, NEXT_T)); };
  assert("NP3-an-id-the-block-does-not-hold-and-floors-that-are-not-four-numbers-draw-nothing", bad("classic", function (M) { M.classic.fifteen[0] = 999999; }) && bad("draft", function (M) { M.draft.claims[0]["in"] = 999999; }) && bad("redraft", function (M) { M.redraft.floors = [1, 2]; }), "");
  const menu = function (t) { return F("nextPlanMenu")(MCP, t).map(function (x) { return x.tab + ":" + x.id; }).join(); };
  assert("NP7-the-menu-names-each-part-while-it-is-ahead-of-its-deadline-and-none-after", menu(NEXT_T) === "plan:plan-next,draft:df-next,draft:df-redraft" && menu(Date.parse(N.classic.until)) === "draft:df-redraft" && menu(Date.parse(N.redraft.until)) === "", menu(NEXT_T));
  const words = function (v) { return JSON.stringify(v); };
  assert("NP4-the-Classic-part-says-nothing-of-Draft-and-the-Draft-parts-nothing-of-the-wildcard-or-an-armband", !/\b[Dd]raft\b|waiver/.test(words(c)) && !/[Ww]ildcard|[Aa]rmband|[Cc]aptain|\bbank\b/.test(words(d) + words(r)), "");
  assert("NP4-mutation-a-captain-line-in-the-Draft-part-is-caught", /[Cc]aptain/.test(words(Object.assign({}, d, { xi: d.xi + " Captain Haaland." }))), "");
  assert("NP5-the-board-has-no-player-twice-and-is-in-order-of-its-edge", new Set(r.board.map(function (x) { return x.id; })).size === N.redraft.size && r.board.length === N.redraft.size && r.board.every(function (x, i) { return !i || Number(r.board[i - 1].b) >= Number(x.b); }), String(r.board.length));
  const strip = function (h, id) { const k = h.indexOf('data-section="' + id + '"'); if (k < 0) return null; const at = h.lastIndexOf("<", k), re = /<(\/?)div\b[^>]*>/g; let q = 0, m; re.lastIndex = at; while ((m = re.exec(h))) { q += m[1] ? -1 : 1; if (q === 0) return h.slice(0, at) + h.slice(re.lastIndex); } return null; };
  const noN = Object.assign({}, MCP, { PRE: Object.assign({}, MCP.PRE, { nextPlan: null }) });
  const ctxT = Object.assign({}, CTX, { now: NEXT_T }), rP = function (mc, open) { return tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { ctx: ctxT, mc: mc, ui: { mode: "full", tab: "plan", open: open, reveals: {} } })); };
  const rD = function (mc, open) { return tryRender("TabDraft", Object.assign({}, FIX.TabDraft.props, { ctx: ctxT, mc: mc, ui: { mode: "full", tab: "draft", open: open, reveals: {} } })); };
  const p1 = rP(MCP, { "plan-next": true, "plan-solved": true, "plan-wc": true, "plan-cap": true }), p0 = rP(noN, { "plan-solved": true, "plan-wc": true, "plan-cap": true });
  assert("NP6-the-Plan-tab-is-byte-for-byte-the-old-one-once-its-section-is-taken-out", p1.ok && p0.ok && strip(p1.html, "plan-next") === p0.html, p1.ok ? "" : String(p1.err));
  const d1 = rD(MCP, { "df-next": true, "df-redraft": true, "df-claims": true }), d0 = rD(noN, { "df-claims": true }), s1 = d1.ok ? strip(d1.html, "df-next") : null;
  assert("NP6-the-Draft-tab-is-byte-for-byte-the-old-one-once-its-two-sections-are-taken-out", d1.ok && d0.ok && s1 !== null && strip(s1, "df-redraft") === d0.html, d1.ok ? "" : String(d1.err));
})((function () { const M = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8")); return { MC: M, PLAN: MCP.PLAN, PRE: MCP.PRE, E: MCB.MCEngine.create(M) }; })());

/* SOL1  plan-solio and df-solio are closed by default; open on the real PRE they say PRE.solio's own reason or snapshot, name Solio
         Analytics, and carry no link or address (mutation: a planted ok:false with another reason).
   SOL2  each taken line prints both options' figures, ours and Solio Analytics', equal to PRE at 2 dp, the stake, the level, the minimum
         and "Gives up at most"; every other outcome prints its reason; the rule line is present (mutations: the two options' figures
         swapped in a copy of what was drawn, a taken decision dropped).
   SOL3  the Classic consumers agree on the tie-broken lineup: the landing's armband, the first week's plan-week-xi, the week table's
         captain, pitch-classic, plan-week-tb, ld-why-solio and the panel (mutation: one consumer read from a render without PRE.solio).
   SOL4  the Draft consumers agree: df-asis and df-signnow-xi against the field lineup's final where they hold the same fifteen.
   SOL5  df-solio-fa lists only players nobody owns (free agent or locked), each labelled; df-claims is byte-identical with and without PRE.solio.
   SOL6  record and verdict copy: none scored gives the GW14 sentence; five planted leads give "eligible for promotion ... until you
         approve"; the selection sentence whenever a scored week is printed; "too few" under 8; never 0% or 100%.
   SOL7  N3: plan-solio carries no Draft figure; df-solio has no armband or captain line; the game tags are right.
   SOL8  gates: no hex or rgb in the new code, no type under 11px; the closed sections add only their header words to first paint. */
{
  const rawSol = function (html, id) { const k = html.indexOf('data-testid="' + id + '"'); if (k < 0) return ""; const at = html.lastIndexOf("<", k); const tag = /^<(\w+)/.exec(html.slice(at))[1]; let depth = 0, i = at;
    const re = new RegExp("<(/?)" + tag + "\\b[^>]*>", "g"); re.lastIndex = at; let m; while ((m = re.exec(html))) { depth += m[1] ? -1 : 1; if (depth === 0) return html.slice(at, m.index + m[0].length); } return html.slice(at); };
  /* 11 Dec 2026 (E-238): the first run on a usable copy. visibleText keeps the markup's own apostrophe entity, so SOL1's usable
     branch ("Solio Analytics' GW15 figures", never reached before GW15) could not match a correct panel; the readers here
     turn the entity back, as the D1 and BB readers do. */
  const unq = function (t) { return String(t).replace(/&#x27;|&#39;/g, "'"); };
  const txt = function (html, id) { return unq(visibleText(rawSol(html, id))); };
  const allTxt = function (html, id) { const out = []; let k = -1; while ((k = html.indexOf('data-testid="' + id + '"', k + 1)) >= 0) { const at = html.lastIndexOf("<", k); out.push(unq(visibleText(rawSol(html.slice(at), id)))); } return out; };
  const lvS = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
  const f2s = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
  const plan = function (mc, open, reveals) { return tryRender("TabPlan", Object.assign({}, FIX.TabPlan.props, { mc: mc, ui: { mode: "full", tab: "plan", open: open || {}, reveals: reveals || {} } })); };
  const draft = function (mc, open, reveals) { return tryRender("TabDraft", Object.assign({}, FIX.TabDraft.props, { mc: mc, ui: { mode: "full", tab: "draft", open: open || {}, reveals: reveals || {} } })); };
  /* E-249 (16 Dec 2026): no plan in, no plan out. The function used to hand back whatever it was given, so a bare NaN came
     back as NaN and the fuzz suite's P05 went red the day two new functions re-dealt its junk. Held here in every state,
     with the rule as one function run on the shipped code and on the old body. */
  {
    const spa = F("solioPlanArmbands"), notPlans = [null, undefined, NaN, 7, "plan", [], [NaN], true];
    const rule = function (fn) { return notPlans.every(function (v) { return fn(v, MCP.PRE) === null; }) && fn(MCB.PLAN, null) === MCB.PLAN && fn(MCB.PLAN, { solio: { ok: false } }) === MCB.PLAN; };
    const old = function (PLAN) { return PLAN; };   // the old first guard: anything that is not a plan came straight back
    assert("SOL0b-solioPlanArmbands-answers-null-for-anything-that-is-not-a-plan-and-hands-a-real-plan-back-untouched-when-the-second-view-is-not-usable-(E-249)",
      rule(spa), notPlans.map(function (v) { return String(v) + "→" + String(spa(v, MCP.PRE)); }).join(" · "));
    assert("SOL0b-mutation-the-old-body-that-hands-back-what-it-was-given-is-caught", rule(old) === false, "old body passes: " + rule(old));
  }
  if (!assert("SOL0-the-planted-second-view-fixture-builds", !!MCP_SOLIO && SOLIO_FIX && SOLIO_FIX.LP, SOLIO_FIX && SOLIO_FIX.err)) { /* the rest needs it */ }
  else {
    const nm = SOLIO_FIX.nm, LP = SOLIO_FIX.LP, LF = SOLIO_FIX.LF, S = SOLIO_FIX.S;
    // SOL1
    const pc = plan(MCP, {}), dc = draft(MCP, {});
    const closed = function (r, id) { return r.ok && r.html.indexOf('data-testid="sec-' + id + '" aria-expanded="false"') >= 0 && r.html.indexOf('data-testid="' + id + '"') < 0; };
    const po = plan(MCP, { "plan-solio": true }), dO = draft(MCP, { "df-solio": true });
    const RS = MCP.PRE.solio || {};
    const expect = function (r, id, SS) { const t = txt(r.html, id + "-why") + " " + txt(r.html, id + "-snap");
      // E-264 (22 Dec 2026): each state is asked for its own words. "No tie-breaks this week|No second view" took any of them for a copy that was only too old, so a page giving another reason passed
      const state = !SS ? "no-feed" : !SS.ok ? (SS.unusable === "other-block" ? "other-block" : "no-feed") : !SS.usable ? String(SS.unusable) : "";
      const says = { "no-feed": /feed could not be read/, "other-block": /matched to other data of ours/, "other-gw": new RegExp("copy is for GW" + (SS || {}).gw + ", and the coming gameweek is GW"), "before-first": /Tie-breaks start with GW15/,
        "deadline-mismatch": /gives the GW\d+ deadline as/, "after-deadline": /copy was made after the GW\d+ deadline/, "stale": /more than the 12 hours allowed/, "no-level": /solver's tolerance could not be read/ };
      const want = state ? says[state] : /Solio Analytics' GW/;
      if (!state && String(txt(r.html, id + "-why") || "").trim()) return false;   // in use: no reason for leaving it out may stand beside its figures
      return !!want && want.test(t) && /Solio Analytics/.test(t) && rawSol(r.html, id).indexOf("<a ") < 0 && !/https?:|www\./.test(rawSol(r.html, id)); };
    // E-264 (22 Dec 2026): the reason planted is never the one the block is in, or the mutation cannot bite (a block baked without the second view's stage reads "matched to other data" itself)
    const PRx = Object.assign({}, MCP.PRE, { solio: RS.ok === false && RS.unusable === "other-block" ? { ok: true, usable: false, source: "Solio Analytics", unusable: "other-gw", gw: Number(MCP.MC.gw.next) + 1, tieBreaks: Object.assign({}, RS.tieBreaks, { why: "other-gw" }) }
      : { ok: false, why: "mapped on other data (0000)", source: "Solio Analytics", unusable: "other-block", tieBreaks: RS.tieBreaks } });
    const px = plan(Object.assign({}, MCP, { PRE: PRx }), { "plan-solio": true });
    assert("SOL1-both-second-view-sections-are-closed-by-default-and-open-say-PRE.solio's-own-reason-naming-Solio-Analytics-with-no-link",
      closed(pc, "plan-solio") && closed(dc, "df-solio") && po.ok && dO.ok && expect(po, "plan-solio", RS) && expect(dO, "df-solio", RS), txt(po.html || "", "plan-solio").slice(0, 200));
    assert("SOL1-mutation-a-planted-ok-false-with-another-reason-is-caught", px.ok && !expect(px, "plan-solio", RS), txt(px.html || "", "plan-solio-why"));
    { const pu = plan(MCP_SOLIO, { "plan-solio": true }), SU = MCP_SOLIO.PRE.solio, both = pu.ok ? pu.html.replace(/<\w+[^<>]*data-testid="plan-solio-snap"[^<>]*>/, function (m) { return '<div data-testid="plan-solio-why">No tie-breaks this week: Solio Analytics\u2019 copy was made after the deadline.</div>' + m; }) : "";
      assert("E264-a-second-view-in-use-prints-its-figures-and-no-reason-for-leaving-it-out", pu.ok && SU.ok === true && SU.usable === true && expect(pu, "plan-solio", SU), txt(pu.html || "", "plan-solio-snap").slice(0, 160));
      assert("E264-mutation-a-reason-for-leaving-it-out-printed-beside-its-figures-is-caught", pu.ok && both !== pu.html && !expect({ ok: true, html: both }, "plan-solio", SU), both === pu.html ? "the snapshot line was not found, so nothing was planted" : ""); }
    // SOL2
    const ps = plan(MCP_SOLIO, { "plan-solio": true }), items = ps.ok ? allTxt(ps.html, "plan-solio-tb-item") : [];
    const takenD = LP.decisions.filter(function (d) { return d.outcome === "taken"; });
    // the as-is eleven's lines follow the plan's, each led "As is: " (review, 5 Dec: the as-is tie-breaks are printed in Classic too)
    const asisC = SOLIO_FIX.TB.classic.lineups.filter(function (x) { return x.source === "asis" && x.fifteen.join() !== LP.fifteen.join(); })[0];
    const asisTaken = asisC ? asisC.decisions.filter(function (d) { return d.outcome === "taken"; }).length : 0;
    const sol2 = function (all) {
      const lines = all.filter(function (t) { return t.indexOf("As is: ") !== 0; }), asl = all.filter(function (t) { return t.indexOf("As is: ") === 0; });
      if (asl.filter(function (t) { return /Gives up at most/.test(t); }).length !== asisTaken) return "as-is taken lines " + asl.length + " of " + asisTaken;
      const tl = lines.filter(function (t) { return /Gives up at most/.test(t); });
      if (tl.length !== takenD.length || !takenD.length) return "taken lines " + tl.length + " of " + takenD.length;
      const bad = takenD.filter(function (d, i) { const t = tl[i], A = nm(d.ours), B = nm(d.other);
        return t.indexOf("Ours: " + A + " " + f2s(d.oursEp[0]) + ", " + B + " " + f2s(d.oursEp[1])) < 0 || t.indexOf(f2s(Math.abs(d.stake)) + " apart, inside " + lvS(SOLIO_FIX.LVC)) < 0 || (!d.solio.bound && t.indexOf("over its 0.20 minimum") < 0) || t.indexOf("Solio Analytics: " + nm(d.chosen) + " " + f2s(d.chosen === d.ours ? d.solio.a : d.solio.b)) < 0; });
      const other = lines.filter(function (t) { return !/Gives up at most/.test(t); }).filter(function (t) { return !/as ours\.|Bench Boost week|fixed by your rule|no legal swap/.test(t); });
      return bad.length ? "bad " + bad.map(function (d) { return d.kind; }).join(",") : other.length ? "other line without its reason: " + other[0] : null; };
    const swapped = items.map(function (t) { return t.replace(/Ours: (\S+) ([\d.]+), (\S+) ([\d.]+)/, "Ours: $1 $4, $3 $2"); });
    const dropped = items.filter(function (t, i) { return i !== items.findIndex(function (x) { return /Gives up at most/.test(x); }); });
    assert("SOL2-each-taken-line-prints-both-options-ours-and-Solio-Analytics-the-stake-the-level-the-minimum-and-gives-up-at-most-and-the-rule-line-is-there",
      ps.ok && sol2(items) === null && txt(ps.html, "plan-solio-rule").indexOf("The rule: Solio Analytics decides only between two options that are level on our figures, no more than " + lvS(SOLIO_FIX.LVC) + " apart") === 0, sol2(items) || items.join(" | ").slice(0, 240));
    assert("SOL2-mutations-the-two-options-figures-swapped-and-a-taken-decision-dropped-are-caught", sol2(swapped) !== null && sol2(dropped) !== null, "");
    // SOL3: the Classic consumers
    const F0 = LP.final, wantArm = function (cap, vice) { return [nm(cap), nm(vice)]; };
    const readers = function (mc) {
      const land = tryRender("GwActionCard", Object.assign({}, FIX.GwActionCard.props, { mc: mc, mode: "full", reveals: { "ld-why": true } }));
      const lm = land.ok ? /Captain <b>([^<]*)<\/b>, vice <b>([^<]*)<\/b>/.exec(land.html) : null;
      const pw = plan(mc, UI_PLAN_SOLVED.open, { "pl-week": true });
      const g0 = mc.PLAN.plan.weeks[0].gw, xl = pw.ok ? allTxt(pw.html, "plan-week-xi").filter(function (t) { return t.indexOf("GW" + g0 + " ") === 0; })[0] || "" : "";
      // a name can carry a full stop (B.Fernandes): the vice runs to the full stop that ends the sentence, not the first one
      const xm = /Captain ([^,]+), vice (.+?)\.(?= |$)/.exec(xl);
      const sq = tryRender("TabSquad", Object.assign({}, FIX.TabSquad.props, { mc: mc, ui: { mode: "full", tab: "squad", open: { "sq-pitch": true }, reveals: {} } }));
      const pv = sq.ok ? rawSol(sq.html, "pitch-classic") : "";
      return { land: lm ? [lm[1], lm[2]] : null, xi: xm ? [xm[1], xm[2]] : null, xiLine: xl, pitch: pv, tb: pw.ok ? txt(pw.html, "plan-week-tb") : "", why: land.ok ? txt(land.html, "ld-why-solio") : "" };
    };
    const R1 = readers(MCP_SOLIO), want = wantArm(F0.cap, F0.vice);
    const sol3 = function (R) { const pv = R.pitch;
      return R.land && R.land.join() === want.join() && R.xi && R.xi.join() === want.join() && F0.xi.every(function (id) { return R.xiLine.indexOf(nm(id)) >= 0; }) &&
        pv.indexOf(nm(F0.cap)) >= 0 && /Second view \(Solio Analytics\): /.test(R.tb) && /broke \d+ ti/.test(R.why) ? null : JSON.stringify({ land: R.land, xi: R.xi, want: want, tb: R.tb.slice(0, 60), why: R.why.slice(0, 60) }); };
    const R0 = readers(Object.assign({}, MCP_SOLIO, { PRE: Object.assign({}, MCP_SOLIO.PRE, { solio: undefined }), PLAN: F("c1PlanArmbands")(MCB.PLAN, MCP.E) }));
    assert("SOL3-the-landing-the-first-week-line-the-pitch-plan-week-tb-and-ld-why-solio-all-print-the-tie-broken-armband-and-eleven", F0.cap !== LP.base.cap && sol3(R1) === null, sol3(R1));
    assert("SOL3-mutation-one-consumer-read-from-a-render-without-PRE.solio-is-caught", sol3(Object.assign({}, R1, { land: R0.land })) !== null && sol3(Object.assign({}, R1, { xi: R0.xi })) !== null, JSON.stringify(R0.land));
    // SOL4: the Draft consumers
    const dsol = draft(MCP_SOLIO, { "df-solio": true, "df-asis": true, "df-claims": true });
    const asisL = SOLIO_FIX.TB.draft.lineups.filter(function (x) { return x.source === "asis"; })[0];
    const secT = function (r, id) { const k = r.html.indexOf('data-section="' + id + '"'); if (k < 0) return ""; const at = r.html.lastIndexOf("<", k); let d = 0, m; const re = /<(\/?)div\b[^>]*>/g; re.lastIndex = at; while ((m = re.exec(r.html))) { d += m[1] ? -1 : 1; if (d === 0) return visibleText(r.html.slice(at, m.index + m[0].length)); } return ""; };
    const kv = dsol.ok ? secT(dsol, "df-asis") : "";
    // the as-is Draft eleven is asIsMc on the roster df-asis passes; on the lineup's own fifteen it must be the tie-broken final
    const sol4 = function (mc) { const v = F("asIsMc")(asisL.fifteen.slice(), mc, false); return !!v && v.xi.join() === asisL.final.xi.join() && v.bench.join() === asisL.final.bench.concat(asisL.final.gk2).join(); };
    const asisChanged = asisL && asisL.final.xi.join() !== asisL.base.xi.join();
    assert("SOL4-the-Draft-as-is-eleven-(asIsMc-behind-df-asis)-is-the-tie-broken-final-on-the-same-fifteen", dsol.ok && asisChanged && sol4(MCP_SOLIO) && kv.length > 0, asisL ? asisL.final.xi.map(nm).join(",") : "no lineup");
    assert("SOL4-mutation-the-as-is-eleven-read-without-PRE.solio-is-caught", !sol4(Object.assign({}, MCP_SOLIO, { PRE: Object.assign({}, MCP_SOLIO.PRE, { solio: undefined }) })), "");
    // SOL5
    const faT = dsol.ok ? txt(dsol.html, "df-solio-fa") : "";
    const faIds = Object.keys(S.players).map(Number).filter(function (id) { return MCP.E.P[id] && (MCP.E.P[id].ds === "a" || MCP.E.P[id].ds === "l"); });
    const claimsOf = function (mc) { const r = draft(mc, { "df-claims": true }); return r.ok ? rawSol(r.html, "df-claims") : "x"; };
    const cA = claimsOf(MCP_SOLIO), cB = claimsOf(Object.assign({}, MCP_SOLIO, { PRE: Object.assign({}, MCP_SOLIO.PRE, { solio: undefined }) }));
    // (11 Dec 2026) the panel lists the five highest of Solio's figures among unowned players; the fixture now plants more than three of them, so the five are read by figure, not by id
    const faTop = faIds.slice().sort(function (a, b) { return S.players[b].s - S.players[a].s || a - b; }), faRest = faTop.slice(5).filter(function (id) { return faTop.slice(0, 5).every(function (t) { return nm(t) !== nm(id); }); });
    assert("SOL5-df-solio-fa-lists-only-unowned-players-each-labelled-and-df-claims-is-byte-identical-with-and-without-PRE.solio",
      faIds.length > 0 && faTop.slice(0, 5).every(function (id) { return faT.indexOf(nm(id) + " " + f2s(S.players[id].s)) >= 0; }) && faRest.every(function (id) { return faT.indexOf(nm(id) + " " + f2s(S.players[id].s)) < 0; }) && /\((free agent|locked until the next waiver run)\)/.test(faT) && /Information only: the claims sheet does not change\./.test(faT) && cA === cB && cA.length > 20,
      faT.slice(0, 200));
    assert("SOL5-mutation-a-claims-line-changed-in-a-copy-is-caught", cA !== cB.replace(/<div/, "<div data-x=\"1\""), "");
    // SOL6: the record and verdict copy
    const recMc = function (weeks, totals, verdict) { const S2 = Object.assign({}, S, { record: { weeks: weeks, tbTotals: totals || {}, verdict: verdict || S.record.verdict } }); return Object.assign({}, MCP_SOLIO, { PRE: Object.assign({}, MCP_SOLIO.PRE, { solio: S2 }) }); };
    const V = F("solioView");
    const none = V(recMc([{ gw: 14, scored: false, hoursBefore: 0.05 }]), "classic");
    const sw = function (g, lead) { return { gw: g, scored: true, n: 40, solio: { n: 40, rho: 0.5, mae: 2, bias: 0.4 }, ours: { n: 40, rho: 0.4, mae: 2.1, bias: -0.1 }, lead: lead, hoursBefore: 20 }; };
    const five = V(recMc([14, 15, 16, 17, 18].map(function (g) { return sw(g, "solio"); }), { classic: { taken: 9, solio: 9, ours: 0, level: 0, open: 0, moot: 0 } }, { scored: 5, countable: 5, leads: 5, winsBeforeHoldout: 3, holdout: 5, promotable: true, reasons: [] }), "classic");
    const three = V(recMc([14, 15, 16].map(function (g) { return sw(g, "solio"); }), { classic: { taken: 3, solio: 3, ours: 0, level: 0, open: 0, moot: 0 } }, { scored: 3, countable: 3, leads: 3, winsBeforeHoldout: 1, holdout: 3, promotable: false, reasons: [] }), "classic");
    const sol6 = function (n0, v5, v3) { return /no gameweek scored yet\. GW14 is the first/.test(n0.record[0]) && n0.sel === "" && /eligible for promotion.*until you approve/.test(v5.verdict) && /cut on its figures/.test(v5.sel) && /cut on its figures/.test(v3.sel) &&
      /Too few to say anything yet \(fewer than 8\)/.test(v3.tbCount) && /That is 99% its way/.test(v5.tbCount) && !/\b100%|\b0%/.test(v5.tbCount + v3.tbCount) && /drives nothing beyond tie-breaks/.test(v3.verdict); };
    assert("SOL6-record-and-verdict-copy-none-scored-gives-the-GW14-sentence-five-leads-are-eligible-pending-approval-the-selection-sentence-too-few-under-8-and-never-0%-or-100%", sol6(none, five, three),
      [none.record[0], five.verdict, three.tbCount, five.tbCount].join(" | ").slice(0, 240));
    assert("SOL6-mutations-the-selection-sentence-removed-and-the-eligible-text-on-three-leads-are-caught", !sol6(none, Object.assign({}, five, { sel: "" }), three) && !sol6(none, five, Object.assign({}, three, { verdict: five.verdict })), "");
    // SOL7: N3
    const pT = ps.ok ? txt(ps.html, "plan-solio") : "", dT = dsol.ok ? txt(dsol.html, "df-solio") : "";
    const n3 = function (p, d) { return !/\bDraft\b|df-|waiver/i.test(p) && !/[Aa]rmband|[Cc]aptain|\bvice\b/.test(d.replace(/no armband/g, "")) && ps.html.indexOf('data-section="plan-solio" data-game="classic"') >= 0 && dsol.html.indexOf('data-section="df-solio" data-game="draft"') >= 0; };
    assert("SOL7-plan-solio-carries-no-Draft-figure-and-df-solio-no-armband-or-captain-line-and-the-game-tags-are-right", n3(pT, dT), (pT.match(/\bDraft\b/) || [""])[0] + " " + (dT.match(/[Aa]rmband|[Cc]aptain/) || [""])[0]);
    assert("SOL7-mutation-a-Classic-captain-line-planted-in-df-solio-is-caught", !n3(pT, dT + " Best captain among the eleven's unflagged attackers"), "");
    // SOL8: the gates
    const blk = (function () { const a = SRC.indexOf("/* E-236 (5 Dec 2026"), b = SRC.indexOf("\n}\n", SRC.indexOf("function SolioPanel(")); return a >= 0 && b > a ? SRC.slice(a, b) : ""; })();
    const gates = function (code, html) { return code.length > 1000 && !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(code) && !/font-?[sS]ize\s*:\s*["']?(\d|10)(\.\d+)?px/.test(code) && !/style=\{\{/.test(code) && !/font-size:\s*(\d|10)px/.test(html); };
    assert("SOL8-the-new-code-carries-no-hex-or-rgb-no-inline-style-and-no-type-under-11px", gates(blk, rawSol(ps.html, "plan-solio")), blk.length + " chars");
    assert("SOL8-mutation-a-forced-9px-style-is-caught", !gates(blk + ' style={{ fontSize: "9px" }}', ""), "");
    const secText = function (r, id) { const k = r.html.indexOf('data-section="' + id + '"'); if (k < 0) return ""; const at = r.html.lastIndexOf("<", k); let d = 0, re = /<(\/?)div\b[^>]*>/g, m; re.lastIndex = at; while ((m = re.exec(r.html))) { d += m[1] ? -1 : 1; if (d === 0) return visibleText(r.html.slice(at, m.index + m[0].length)); } return ""; };
    const fp = function (t) { return t === "Second view (Solio Analytics) Classic" || t === "Second view (Solio Analytics) Draft"; };
    assert("SOL8-closed-the-two-sections-add-only-their-header-words-to-first-paint", fp(secText(pc, "plan-solio")) && fp(secText(dc, "df-solio")), "«" + secText(pc, "plan-solio") + "» «" + secText(dc, "df-solio") + "»");
    assert("SOL8-mutation-panel-text-leaking-into-first-paint-is-caught", !fp(secText(pc, "plan-solio") + " The rule"), "");
    /* The review of 5 Dec. A copy of the app with one anchor replaced, evaluated beside the real one, for the code mutations below. */
    const mutApp = function (pairs) { let src = SRC; pairs.forEach(function (p) { if (src.split(p[0]).length !== 2) throw new Error("mutation anchor not found once: " + p[0].slice(0, 60)); src = src.replace(p[0], function () { return p[1]; }); });
      const code = esbuild.transformSync(src + EPILOGUE, { loader: "jsx", jsx: "transform", format: "cjs", target: "node22" }).code, M = { exports: {} };
      new Function("require", "module", "exports", code)(appRequire, M, M.exports); return M.exports.__FNS__; };
    const mutV = function (pairs) { try { return mutApp(pairs).solioView; } catch (e) { return function () { return { threw: e.message }; }; } };
    // SOL9: a copy for another gameweek is never set beside ours (the table, the captain line, the differences, the free agents)
    const g0 = MCP_SOLIO.MC.gw.next, TBo = Object.assign({}, SOLIO_FIX.TB, { usable: false, why: "other-gw" });
    const Sother = Object.assign({}, S, { gw: g0 + 1, usable: false, unusable: "other-gw", tieBreaks: TBo });
    const mcO = Object.assign({}, MCP_SOLIO, { PRE: Object.assign({}, MCP_SOLIO.PRE, { solio: Sother }), PLAN: F("c1PlanArmbands")(MCB.PLAN, MCP.E) });
    const sol9 = function (Vf) { const c = Vf(mcO, "classic"), d = Vf(mcO, "draft");
      return !!c && !!d && !c.threw && c.ok === true && c.xi.length === 0 && c.cap === "" && c.diffHead === "" && c.diffs.length === 0 && d.xi.length === 0 && d.fa.length === 0 && d.faText === "" &&
        new RegExp("copy is for GW" + (g0 + 1) + ", and the coming gameweek is GW" + g0 + ".*not set beside").test(c.why) && c.record.length > 0 && /^Verdict:/.test(c.verdict) && c.limits.length > 3; };
    const po9 = plan(mcO, { "plan-solio": true }), do9 = draft(mcO, { "df-solio": true });
    const absent = function (r, ids) { return r.ok && ids.every(function (id) { return r.html.indexOf('data-testid="' + id + '"') < 0; }) && r.html.indexOf('data-testid="' + (ids[0].indexOf("df-") === 0 ? "df-solio-why" : "plan-solio-why") + '"') >= 0; };
    const cmpOn = SOLIO_FIX.TB && V(MCP_SOLIO, "classic").xi.length > 0;
    assert("SOL9-a-copy-for-another-gameweek-sets-no-table-captain-line-differences-or-free-agents-beside-ours-and-keeps-the-reason-record-verdict-and-limits",
      cmpOn && sol9(V) && absent(po9, ["plan-solio-xi", "plan-solio-cap", "plan-solio-diff"]) && absent(do9, ["df-solio-xi", "df-solio-diff", "df-solio-fa"]), JSON.stringify({ xi: V(mcO, "classic").xi.length, why: V(mcO, "classic").why.slice(0, 90) }));
    assert("SOL9-mutation-the-gameweek-guard-removed-is-caught", !sol9(mutV([["const cmp = S.gw === n;", "const cmp = true;"]])), "");
    // SOL10: each game's limits are its own; this week's tie-breaks are counted apart; plain durations, named options and spelled-out flags
    const vc = V(MCP_SOLIO, "classic"), vd = V(MCP_SOLIO, "draft");
    const sol10 = function (c, d) { const dl = d.limits.join(" "), cl = c.limits.join(" ");
      return !/month and season|solver|plan's own figures|chips or the bank|vice call/.test(dl) && /armband/.test(dl.replace(/Draft has no armband/, "") ) === false && /month and season views/.test(cl) && /chips or the bank/.test(cl) && /claims, trades/.test(dl); };
    assert("SOL10-the-Draft-limits-carry-no-Classic-line-(armband-month-and-season-solver-plan-vice)-and-the-Classic-limits-keep-theirs", sol10(vc, vd), vd.limits.join(" | ").slice(0, 240));
    assert("SOL10-mutation-the-Classic-limits-in-the-Draft-panel-are-caught", !sol10(vc, Object.assign({}, vd, { limits: vc.limits })) && !sol10(vc, (mutV([['draft ? "Our own figures stay as they are;', 'false ? "Our own figures stay as they are;']]))(MCP_SOLIO, "draft")), "");
    const wkN = SOLIO_FIX.TB.taken.classic;
    /* Restated 16 Dec 2026 (E-242's rule). The rule is that this week's tie-breaks are counted apart from the record's. The
       check also demanded the record's part read "none yet", which was true only until the first logged week was scored
       (GW15, on the 16 Dec refresh: "1 taken; when each week finished, 1 went Solio Analytics' way..."). The record's part
       is now held for what the record holds, on the block's own record and on two planted ones (empty, and three taken). */
    const recOf = function (mc) { const R = mc.PRE.solio.record, T = R && R.tbTotals && R.tbTotals.classic; return T && isFinite(T.taken) ? T : { taken: 0, solio: 0, ours: 0, level: 0 }; };
    const sol11 = function (c, T) {
      const week = wkN > 0 && new RegExp("This week: " + wkN + " taken, logged at the deadline").test(c.tbCount) && !/taken so far: none/.test(c.tbCount);
      const rec = T.taken > 0
        ? c.tbCount.indexOf("Classic: " + T.taken + " taken; when each week finished, " + (T.solio || 0) + " went Solio Analytics' way, " + (T.ours || 0) + " ours and " + (T.level || 0) + " were level") === 0 && !/none yet/.test(c.tbCount)
        : c.tbCount.indexOf("Classic: Tie-breaks logged at past deadlines: none yet.") === 0 && !/when each week finished/.test(c.tbCount);
      return week && rec; };
    const mcEmpty = recMc([], {}), mcThree = recMc(S.record.weeks || [], { classic: { taken: 3, solio: 1, ours: 1, level: 1 } });
    const vE = V(mcEmpty, "classic"), v3 = V(mcThree, "classic");
    assert("SOL11-a-build-that-takes-tie-breaks-says-this-week's-apart-from-the-record's-whatever-the-record-holds-(the-block's,-an-empty-one-and-three-taken)",
      sol11(vc, recOf(MCP_SOLIO)) && sol11(vE, recOf(mcEmpty)) && sol11(v3, recOf(mcThree)), "block: " + vc.tbCount + " · empty: " + vE.tbCount.slice(0, 80) + " · three: " + v3.tbCount.slice(0, 80));
    assert("SOL11-mutation-this-week's-count-dropped-is-caught", !sol11((mutV([["const wk = TB.usable && isO(TB.taken)", "const wk = false && isO(TB.taken)"]]))(MCP_SOLIO, "classic"), recOf(MCP_SOLIO)), "");
    assert("SOL11-mutation-an-empty-record-read-as-three-taken-and-three-taken-read-as-none-yet-are-each-caught", !sol11(vE, recOf(mcThree)) && !sol11(v3, recOf(mcEmpty)), "");
    const recV = V(recMc([{ gw: 14, scored: false, hoursBefore: 0.05 }, { gw: 15, scored: false, hoursBefore: 169.32 }, { gw: 16, scored: false, hoursBefore: 7.4 }]), "classic");
    const notLevel = SOLIO_FIX.LP.decisions.concat(SOLIO_FIX.LF.decisions).filter(function (d) { return d.outcome === "not-level"; })[0] || SOLIO_FIX.notLevel;
    const nlText = notLevel ? F("solioDecText")(notLevel, { nm: nm, level: 1, minGap: 0.2, cutoff: 4.36, gw: g0 }) : "Not level with " ;
    /* 11 Dec 2026 (E-242's rule): the planted flag goes on a player the free-agent line actually lists, read from the unflagged
       view, not on the first unowned id in the feed: on the post-waiver block that one is outside the line's top five, so the
       rule had nothing to see. */
    const faNames = (V(MCP_SOLIO, "draft").faText || "").replace(/^[^:]*:\s*/, "").split(/,\s*/).map(function (x) { return x.replace(/\s+\d.*$/, "").trim(); });
    const unownedIds = Object.keys(S.players).map(Number).filter(function (id) { return MCP.E.P[id] && (MCP.E.P[id].ds === "a" || MCP.E.P[id].ds === "l"); });
    const flagged = Object.assign({}, MCP.E.P), fakeId = unownedIds.filter(function (id) { return faNames.indexOf(MCP.E.P[id].n) >= 0; })[0] || unownedIds[0];
    const Pfl = {}; Object.keys(MCP.E.P).forEach(function (k) { Pfl[k] = MCP.E.P[k]; }); if (fakeId) Pfl[fakeId] = Object.assign({}, MCP.E.P[fakeId], { st: "d", cop: 75 });
    const vfl = V(Object.assign({}, MCP_SOLIO, { E: Object.assign({}, MCP.E, { P: Pfl }) }), "draft");
    const sol12 = function (rv, nl, fl) { const r = rv.record.join(" ");
      return /made about 3 minutes before the deadline/.test(r) && /made about 7 days before the deadline/.test(r) && /made about 7 hours before the deadline/.test(r) && !/\d hours before the deadline\./.test(r.replace(/about 7 hours/, "")) &&
        (!notLevel || nl.indexOf("Not level with " + nm(notLevel.other) + ":") >= 0) && /doubtful, 75% to play\)/.test(fl.faText) && !/\) \(|flagged: /.test(fl.faText); };
    assert("SOL12-plain-copy-durations-in-minutes-hours-or-days-the-not-level-line-names-the-other-option-and-a-flag-is-spelled-out-in-one-bracket", sol12(recV, nlText, vfl), [recV.record.slice(1).join(" | "), nlText, vfl.faText].join(" || ").slice(0, 240));
    /* SOL13 (11 Dec 2026, E-238; E-236's open note: "GW15's first real tie-breaks will be the first end-to-end ones"). On the shipped
       block, whatever PRE.solio took is printed wherever its lineup is printed, per game: one "Gives up at most" line per
       taken decision of the plan's lineup and of the as-is lineup where that is another fifteen (led "As is: "), both
       options' figures at two decimals, this week's count said apart from the record's, and the landing's Why naming each.
       A block that took none says so. The state rule holds on any block; its mutation is a build that drops the as-is lines. */
    (function () {
      const RSr = MCP.PRE.solio || {}, TBr = RSr.usable === true && RSr.tieBreaks && RSr.tieBreaks.usable === true ? RSr.tieBreaks : null;
      if (!TBr) { console.log("SKIP SOL13-the-shipped-block's-own-tie-breaks-are-printed-end-to-end — this block's second view is not usable (" + (RSr.unusable || RSr.why || "none") + "), so it took none; SOL1 holds the reason it prints"); return; }
      const sol13 = function (Vf, land) {
        const v = Vf(MCP, "classic"), Ls = TBr.classic.lineups, main = Ls.filter(function (x) { return x.source === "plan"; })[0], extra = Ls.filter(function (x) { return x.source === "asis" && (!main || x.fifteen.join() !== main.fifteen.join()); })[0];
        const tk = function (L) { return L ? L.decisions.filter(function (d) { return d.outcome === "taken"; }) : []; }, mT = tk(main), aT = tk(extra), bad = [];
        if (!v || v.threw || !Array.isArray(v.tb)) return ["the view did not build"];
        const lines = v.tb.map(function (x) { return x.text; }), gm = lines.filter(function (t) { return /Gives up at most/.test(t) && t.indexOf("As is: ") !== 0; }), ga = lines.filter(function (t) { return /Gives up at most/.test(t) && t.indexOf("As is: ") === 0; });
        if (gm.length !== mT.length) bad.push("plan lineup: " + gm.length + " taken lines for " + mT.length + " taken");
        if (ga.length !== aT.length) bad.push("as-is lineup: " + ga.length + " taken lines for " + aT.length + " taken");
        mT.forEach(function (d, i) { if (!gm[i] || gm[i].indexOf("Ours: " + nm(d.ours) + " " + f2s(d.oursEp[0]) + ", " + nm(d.other) + " " + f2s(d.oursEp[1])) < 0) bad.push("plan line " + i + " lacks our two figures"); });
        aT.forEach(function (d, i) { if (!ga[i] || ga[i].indexOf("Ours: " + nm(d.ours) + " " + f2s(d.oursEp[0]) + ", " + nm(d.other) + " " + f2s(d.oursEp[1])) < 0 || ga[i].indexOf(f2s(Math.abs(d.stake)) + " apart, inside " + lvS(RSr.level)) < 0 || ga[i].indexOf("Gives up at most " + f2s(Math.abs(d.stake))) < 0) bad.push("as-is line " + i + " lacks our two figures, the stake inside the level or what it gives up"); });
        const n = TBr.taken && isFinite(TBr.taken.classic) ? TBr.taken.classic : mT.length + aT.length;
        if (n > 0 ? v.tbCount.indexOf("This week: " + n + " taken") < 0 : /This week: \d+ taken/.test(v.tbCount)) bad.push("the count reads «" + v.tbCount + "» for " + n + " taken");
        if (mT.length + aT.length > 0 ? !new RegExp("broke " + (mT.length + aT.length) + " ties? ").test(land) : /broke \d+ ti/.test(land)) bad.push("the landing's Why reads «" + land.slice(0, 120) + "»");
        return bad;
      };
      const rl = tryRender("GwActionCard", Object.assign({}, FIX.GwActionCard.props, { mc: MCP, mode: "full", reveals: { "ld-why": true } })), landWhy = rl.ok ? txt(rl.html, "ld-why-solio") : "";
      const b13 = sol13(V, landWhy), took = TBr.classic.lineups.reduce(function (a, L) { return a + L.decisions.filter(function (d) { return d.outcome === "taken"; }).length; }, 0);
      assert("SOL13-on-the-shipped-block-every-tie-break-PRE.solio-took-is-printed-with-both-figures-its-stake-and-what-it-gives-up-counted-for-this-week-and-named-in-the-landing's-Why-and-none-taken-says-none",
        b13.length === 0, b13.join(" · ") || took + " taken in Classic this week · " + landWhy.slice(0, 140));
      const asTook = TBr.classic.lineups.filter(function (x) { return x.source === "asis"; }).some(function (L) { return L.decisions.some(function (d) { return d.outcome === "taken"; }); });
      if (asTook) assert("SOL13-mutation-a-build-that-drops-the-as-is-lineup's-lines-is-caught", sol13(mutV([['.concat(lines(extra, "As is: "))', '.concat([])']]), landWhy).length > 0 && sol13(V, landWhy.replace(/broke \d+/, "broke 9")).length > 0, "");
      else console.log("SKIP SOL13-mutation-a-build-that-drops-the-as-is-lineup's-lines-is-caught — no tie-break was taken on the as-is lineup in this block, so there is no line to drop");
    })();
    assert("SOL12-mutation-raw-hours-and-a-raw-status-code-are-caught", !sol12(Object.assign({}, recV, { record: recV.record.map(function (t) { return t.replace("about 3 minutes", "0.05 hours"); }) }), nlText, vfl) && !sol12(recV, nlText, Object.assign({}, vfl, { faText: vfl.faText.replace("; doubtful, 75% to play)", ") (flagged: d 75%)") })), "");
  }
}


/* E-239 (B, 11 Dec 2026): no path copy names a set-1 chip that history.chips lists as used. After the Bench Boost was played in
   GW14 five sentences still described one as part of the plan (the Wildcard-now verdict and its reveal, the season row's label
   and its lead, the Rivals lever line) and Part M said "Your plan adds the free hit and moves the bench boost". Each now reads
   the chips its path plays from the path's own weeks. The rule reads the copy from the app's own functions and Part M's helper,
   checks the rendered Plan and Rivals tabs print it, and plants a plan with the Bench Boost in hand, where the same copy must
   read as before. The mutation is the old fixed strings, judged by the same predicate. */
(function () {
  if (!MCP || !MCP.PLAN || !MCP.PLAN.plan || !MCP.PRE) { assert("E-239-B-the-block-carries-a-plan", false, "no plan"); return; }
  const CC = require(path.join(ROOT, "pipeline", "chip_copy.cjs"));
  const SET1_LAST = 19;   // N1: the first set of chips runs to the GW19 deadline
  const hist = (CTX.live && CTX.live.history && Array.isArray(CTX.live.history.chips)) ? CTX.live.history.chips : [];
  const usedOf = function (H) { return H.filter(function (c) { return c && Number(c.event) <= SET1_LAST; }).map(function (c) { return c.name; }); };
  const RX = { bboost: /bench boost/i, freehit: /free hit/i, "3xc": /triple captain/i, wildcard: /wildcard/i };
  const named = function (texts, used) { const bad = []; texts.forEach(function (t, i) { used.forEach(function (k) { if (RX[k] && RX[k].test(String(t))) bad.push("copy " + i + " names the used " + k + ": «" + String(t).slice(0, 90) + "»"); }); }); return bad; };
  const copyOf = function (mc) {
    const wv = F("wcNowView")(mc, CTX), sv = F("seasonView")(mc), dv = F("decemberView")(mc), pr = sv.rows.filter(function (r) { return r.k === "plan"; })[0];
    // a missing field (the app before E-239) reads as the old fixed string it printed, so the rule judges what was on screen
    const or = function (v, old) { return typeof v === "string" ? v : old; };
    return { wv: wv, sv: sv, dv: dv, texts: [wv.ok ? or(wv.chipsTail, " Both with the Free Hit and Bench Boost.") : "", wv.ok ? or(wv.pairNote, "Both columns play the Free Hit and the Bench Boost in their best December pair, searched as a pair; ") : "", pr ? pr.label : "",
      sv.ok ? or(sv.fhLead, "Your plan adds the Free Hit (the Bench Boost moves with it)") : "", dv.ok ? or(dv.lever, "The levers that are yours: the captain each week (a shared captain protects, a different one swings), owning the players few rivals own, and playing the Free Hit and Bench Boost in the weeks the plan names.") : "", CC.planSeasonLead(mc.PLAN.plan.weeks),
      // E-251 (16 Dec 2026): the season line and every row label of the season table are path copy too. A missing line (the app
      // before E-251) reads as the sentence it printed, a row label as it stands
      sv.ok ? or(sv.line, "Full season (model). Wildcard 1 in GW19 instead of the solver's week, both holding the Free Hit") : "", sv.ok ? sv.rows.map(function (r) { return r.label; }).join(" | ") : ""] };
  };
  const used = usedOf(hist), live = copyOf(MCP);
  /* Restated 16 Dec 2026 (E-250, E-242's rule). The like-for-like Wildcard-now path (PLAN.timing.nowFh) is built by
     pipeline/free_hit.py, which has nothing to place once the Free Hit is played: from the week after it the plan carries
     no nowFh, wcNowView is rightly not built and the Plan tab falls back to the wildcard timing table (held below, where
     the tabs are rendered). The check demanded the Wildcard-now copy on every block and went red on the first one without
     it. The season and December copy are demanded in every state; the Wildcard-now copy exactly where the plan carries
     the path; and the planted plan further down builds that path itself, so its copy is held whatever the week. */
  const hasNf = !!(MCP.PLAN.timing && MCP.PLAN.timing.nowFh);
  assert("E-239-B-the-path-copy-is-built-on-this-block-(season-and-December-always,-Wildcard-now-exactly-where-the-plan-carries-that-path)", (hasNf ? live.wv.ok : !live.wv.ok) && live.sv.ok && live.dv.ok,
    "nowFh in the plan " + hasNf + " · wcNow " + live.wv.ok + " · season " + live.sv.ok + " · december " + live.dv.ok);
  const bad = named(live.texts, used);
  // and Part M as partm.cjs prints it on this tree, its full-season paragraph
  const pm = require("child_process").spawnSync(process.execPath, [path.join(ROOT, "pipeline", "partm.cjs"), "--print"], { cwd: ROOT, encoding: "utf8" });
  const seasonPara = ((pm.stdout || "").split("\n").filter(function (l) { return l.indexOf("**Full season") === 0; })[0] || "");
  // E-251: the timing sentence before "Your plan" is path copy too ("every path holding the free hit" stood there after the
  // Free Hit was played). It is read for every used chip but the wildcard, which that sentence is about.
  const tmAt = Math.max(seasonPara.indexOf("Like for like"), seasonPara.indexOf("Every path")), ypAt = seasonPara.indexOf("Your plan");
  const pmBad = named([seasonPara.slice(ypAt)], used).concat(tmAt >= 0 && ypAt > tmAt ? named([seasonPara.slice(tmAt, ypAt)], used.filter(function (k) { return k !== "wildcard"; })) : []);
  assert("E-239-B-no-path-copy-names-a-set-1-chip-history.chips-lists-as-used-(app-and-Part-M)", bad.length === 0 && pmBad.length === 0 && seasonPara.length > 0,
    bad.concat(pmBad).join(" · ") || "used in set 1: " + (used.join(", ") || "none") + " · " + live.texts.filter(Boolean).join(" | ").slice(0, 220));
  // the tabs print exactly that copy
  const pp = {}; Object.keys(FIX.TabPlan.props).forEach(function (k) { pp[k] = FIX.TabPlan.props[k]; });
  pp.ui = { mode: "full", tab: "plan", open: {}, reveals: { "plan-wcnow-weeks": true, "pl-season-held": true } };
  const dec = function (h) { return String(h).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); };
  const rP = tryRender("TabPlan", pp), tP = rP.ok ? visibleText(dec(rP.html)) : "";
  const rp = {}; Object.keys(FIX.TabRivals.props).forEach(function (k) { rp[k] = FIX.TabRivals.props[k]; });
  rp.ui = { mode: "full", tab: "rivals", open: { "rv-december": true }, reveals: { "rv-december-how": true } };
  const rR = tryRender("TabRivals", rp), tR = rR.ok ? visibleText(dec(rR.html)) : "";
  // without the Wildcard-now path the Plan tab draws none of that panel and keeps the wildcard comparison its state has: the
  // manager's-choice note where his rule fixes the week, the timing note otherwise (E-250); the season line is printed whole (E-251)
  const noNowPanel = function (html) { return ["plan-wcnow", "plan-wcnow-table", "plan-wcnow-pair"].every(function (id) { return html.indexOf('data-testid="' + id + '"') < 0; }) &&
    (html.indexOf('data-testid="plan-choice"') >= 0 || html.indexOf('data-testid="plan-timing"') >= 0); };
  const shown = [live.wv.ok ? tP.indexOf(live.wv.verdict) >= 0 && tP.indexOf(String(live.wv.pairNote || "-").trim()) >= 0 : rP.ok && noNowPanel(rP.html),
    live.sv.ok ? tP.indexOf(live.sv.fhLead + ":") >= 0 || tP.indexOf(live.sv.line) >= 0 : true, live.sv.ok && typeof live.sv.line === "string" && live.sv.line ? tP.indexOf(live.sv.line) >= 0 : true, live.dv.ok ? tR.indexOf(live.dv.lever) >= 0 : true];
  assert("E-239-B-the-Plan-and-Rivals-tabs-print-that-copy", rP.ok && rR.ok && shown.every(Boolean), shown.join(",") + " · " + (rP.ok ? "" : String(rP.err && rP.err.message)));
  // mutation: the old fixed strings, through the same predicate (they name the Bench Boost, so they bite only once it is used)
  const OLD = [" Both with the Free Hit and Bench Boost.", "Both columns play the Free Hit and the Bench Boost in their best December pair, searched as a pair; ", "Your plan: Free Hit and Bench Boost in December, Wildcard 1 in GW19",
    "Your plan adds the Free Hit (the Bench Boost moves with it)", "The levers that are yours: the captain each week (a shared captain protects, a different one swings), owning the players few rivals own, and playing the Free Hit and Bench Boost in the weeks the plan names.",
    "Your plan adds the free hit and moves the bench boost"];
  // restated 16 Dec 2026: "caught" is at least one used chip named. It read "exactly one", which held only while the Bench Boost
  // was the one used chip these strings name; with the Free Hit played too, the strings that name both are caught twice.
  if (used.indexOf("bboost") >= 0) assert("E-239-B-mutation-each-old-fixed-string-is-caught-once-the-Bench-Boost-is-played", OLD.every(function (t) { return named([t], used).length >= 1; }), OLD.filter(function (t) { return !named([t], used).length; }).join(" | "));
  else console.log("SKIP E-239-B-mutation-each-old-fixed-string-is-caught-once-the-Bench-Boost-is-played — history.chips does not list the Bench Boost as used in set 1 on this snapshot, so the old strings were true; the planted plan below holds that state");
  /* The state with the chips in hand, on a planted plan. Restated 16 Dec 2026 (E-250): it used to plant the Bench Boost alone
     into a plan that already played the Free Hit in both columns, so the first block after the Free Hit (no Free Hit in the
     plan, no Wildcard-now path at all) could not build it and the check failed on data. It now plants whatever the state
     with both in hand lacks: the Wildcard-now path from timing.now where the plan carries none, and the Free Hit and the
     Bench Boost in the month's first chip-free weeks of both columns, each only where its column does not already play it.
     The copy must read exactly as it did with both in hand. */
  /* Restated again 17 Dec 2026 (E-252, the fourth review): the planted state still took two things from the day. A
     Wildcard-now path was planted only when the solver's own wildcard week was the next gameweek, and the chips went into
     what was left of the day's month, which on the GW16 block was exactly the two weeks it needs and a week later is one:
     "can be built" was the day's data. The state now brings its own: a month that is the plan's own weeks, named December
     (the copy held below says "December" through that name alone), and, where the plan carries no Wildcard-now path, one
     with the wildcard in the first week (the solver's own where it is that already, else built on the plan's weeks). */
  /* And a third time the same night (E-252), from a probe of the restatement above before it was pushed: with the plan
     moved a week on the state still could not be built (one week free in both columns for two chips), because the weeks
     were still the day's. This state needs four weeks: the wildcard now in the first, the plan's own in a later one, and
     two between them free in both columns. Where the plan is shorter the planted plan brings the missing weeks itself:
     copies of its first week, with no chip, in front of every path, and the next gameweek that goes with them. One
     function builds the state. It is run on the day's plan, and on that plan with each week before its wildcard week cut
     away, which on the GW16 block are the shapes of the GW17, GW18 and GW19 blocks. */
  const plantBoth = function (PLAN0, PRE0, MC0, ownWeeks) {
    const P2 = JSON.parse(JSON.stringify(PLAN0)), PRE2 = JSON.parse(JSON.stringify(PRE0)), W2 = P2.plan.weeks, moDay = P2.horizons && P2.horizons.month;
    P2.timing = P2.timing && typeof P2.timing === "object" ? P2.timing : {};
    const short = ownWeeks && W2.length ? Math.max(0, 4 - W2.length) : 0;
    [P2.plan, P2.timing.now, P2.timing.latest, P2.timing.nowFh].forEach(function (p) {
      if (!p || !Array.isArray(p.weeks) || !p.weeks.length) return;
      const g0 = p.weeks[0].gw;
      for (let i = 1; i <= short; i++) { const c = JSON.parse(JSON.stringify(p.weeks[0])); c.gw = g0 - i; c.chip = null; p.weeks.unshift(c); }
    });
    // the day's own next gameweek wherever the plan's weeks are the day's; the planted weeks' own where they are not
    const MC2 = short > 0 ? Object.assign({}, MC0, { gw: Object.assign({}, MC0.gw, { next: W2[0].gw }) }) : MC0;
    const mo = moDay && W2.length ? Object.assign({}, moDay, { name: "December", start: W2[0].gw, stop: W2[W2.length - 1].gw }) : null;
    if (mo) P2.horizons.month = mo;
    const plantedNf = short > 0 || !P2.timing.nowFh;
    if (plantedNf && mo) {
      const nowP = P2.timing.now, nowOk = !!(nowP && Array.isArray(nowP.weeks) && nowP.weeks.length === W2.length && nowP.weeks.every(function (w, i) { return w && w.gw === W2[i].gw; }) && nowP.weeks[0].chip === "wildcard");
      const src = JSON.parse(JSON.stringify(nowOk ? nowP : P2.plan));
      src.weeks.forEach(function (w, i) { w.chip = i === 0 ? "wildcard" : null; });
      P2.timing.nowFh = Object.assign(src, { wcGw: W2[0].gw, fhGw: null, bbGw: null, constructed: true });
    }
    const nf = P2.timing.nowFh;
    if (nf && mo) nf.month = { start: mo.start, stop: mo.stop, name: mo.name };
    const plays = function (ws, k) { return ws.some(function (w) { return w.chip === k; }); };
    const freeWeeks = mo && nf && Array.isArray(nf.weeks) ? P2.plan.weeks.filter(function (w) { return !w.chip && w.gw >= mo.start && w.gw <= mo.stop && nf.weeks.some(function (v) { return v.gw === w.gw && !v.chip; }); }) : [];
    const need = ["freehit", "bboost"].filter(function (k) { return !(plays(P2.plan.weeks, k) && nf && plays(nf.weeks, k)); });
    const cleanCols = need.every(function (k) { return !plays(P2.plan.weeks, k) && !(nf && plays(nf.weeks, k)); });   // a chip one column plays and the other does not is not a state this plants over
    const own0 = W2.length - short, shape = "a plan of " + own0 + (own0 === 1 ? " week" : " weeks") + (short ? " and " + short + " of its own before " + (own0 === 1 ? "it" : "them") : "");
    if (!(nf && cleanCols && freeWeeks.length >= need.length && PRE2.december && PRE2.december.me && PRE2.season))
      return { built: false, pass: false, short: short, detail: "nowFh " + !!nf + " · free December weeks in both columns " + freeWeeks.length + " for " + need.length + " chips · columns clean " + cleanCols + " · " + shape };
    need.forEach(function (k, i) {
      const w = freeWeeks[i]; w.chip = k; nf.weeks.filter(function (v) { return v.gw === w.gw; })[0].chip = k;
      if (k === "freehit") nf.fhGw = w.gw; else nf.bbGw = w.gw;
      PRE2.december.me.chips = (PRE2.december.me.chips || []).concat([{ gw: w.gw, chip: k }]).sort(function (a, b) { return a.gw - b.gw; });
    });
    // the season view of that state: the Free Hit in hand, the plan and "latest" two plans (E-251)
    PRE2.season.fhHeld = true; PRE2.season.same = {};
    const mc2 = { MC: MC2, PLAN: P2, PRE: PRE2, E: MCP.E }, c2 = copyOf(mc2), hist2 = hist.filter(function (c) { return c.name !== "bboost" && c.name !== "freehit"; });
    const want = OLD.slice(0, 2).concat([OLD[2].replace("GW19", "GW" + ((P2.plan.weeks.filter(function (w) { return w.chip === "wildcard"; })[0] || {}).gw))]).concat(OLD.slice(3));
    const got = c2.texts, ok = [got[0] === want[0], got[1] === want[1], got[2] === want[2], got[3] === want[3], got[4] === want[4], got[5] === want[5],
      got[6].indexOf(", both holding the Free Hit: ") >= 0 && got[6].indexOf(want[3] + ": ") >= 0, got[7].indexOf("Wildcard 1 in GW19, Free Hit held") >= 0 && got[7].indexOf("No first wildcard, Free Hit held") >= 0];
    return { built: true, pass: ok.every(Boolean) && named(got, usedOf(hist2)).length === 0, short: short,
      detail: ok.join(",") + " · planted " + (need.join(" and ") || "nothing") + (plantedNf ? " and the Wildcard-now path" : "") + " · " + shape + " · «" + got.join("» «").slice(0, 400) + "»" };
  };
  const dayBoth = plantBoth(MCP.PLAN, MCP.PRE, MCP.MC, true);
  if (dayBoth.built) assert("E-239-B-with-the-Free-Hit-and-the-Bench-Boost-in-hand-(planted-plan)-the-copy-names-them-and-reads-as-before", dayBoth.pass, dayBoth.detail);
  else assert("E-239-B-the-planted-plan-with-both-chips-in-hand-can-be-built", false, dayBoth.detail);
  // the same state on every shorter plan this plan still has in front of its wildcard week (planted)
  const wcAt = MCP.PLAN.plan.weeks.map(function (w) { return w.chip; }).indexOf("wildcard");
  const cutBase = function (k) {
    const PL = JSON.parse(JSON.stringify(MCP.PLAN));
    [PL.plan].concat(PL.timing && typeof PL.timing === "object" ? [PL.timing.now, PL.timing.latest, PL.timing.nowFh] : []).forEach(function (p) { if (p && Array.isArray(p.weeks)) p.weeks.splice(0, k); });
    return { PLAN: PL, MC: Object.assign({}, MCP.MC, { gw: Object.assign({}, MCP.MC.gw, { next: PL.plan.weeks[0].gw }) }) };
  };
  if (wcAt >= 1) {
    const LB = [];
    for (let k = 1; k <= wcAt; k++) { const b = cutBase(k); LB.push({ n: b.PLAN.plan.weeks.length, from: b.PLAN.plan.weeks[0].gw, own: plantBoth(b.PLAN, MCP.PRE, b.MC, true), asWas: plantBoth(b.PLAN, MCP.PRE, b.MC, false) }); }
    const said = function (x, r) { return "from GW" + x.from + " (" + x.n + (x.n === 1 ? " week" : " weeks") + "): " + (r.built ? (r.pass ? "built, reads as before" : "built, READS OTHERWISE · " + r.detail.slice(0, 200)) : "not built · " + r.detail); };
    const lbBad = LB.filter(function (x) { return !(x.own.built && x.own.pass && x.own.short === Math.max(0, 4 - x.n)); });
    assert("E-239-B-the-planted-state-builds-and-its-copy-reads-as-before-on-the-plan-with-each-week-before-its-wildcard-week-cut-away-(planted)", lbBad.length === 0,
      (lbBad.length ? lbBad.length + " of " + LB.length + " · " : "") + (lbBad.length ? lbBad : LB).map(function (x) { return said(x, x.own); }).join(" | "));
    const shortB = LB.filter(function (x) { return x.n < 4; });
    assert("E-239-B-mutation-built-from-the-day's-weeks-alone-the-state-cannot-be-built-on-a-plan-of-fewer-than-four-weeks", shortB.length > 0 && shortB.every(function (x) { return !x.asWas.built; }),
      shortB.length ? shortB.map(function (x) { return said(x, x.asWas); }).join(" | ") : "no plan of fewer than four weeks could be cut from this one (" + MCP.PLAN.plan.weeks.length + " weeks, its wildcard in week " + (wcAt + 1) + ")");
  } else console.log("SKIP E-239-B-the-planted-state-on-the-plan-with-each-week-before-its-wildcard-week-cut-away — the plan's wildcard week is its first, or the plan plays no wildcard (index " + wcAt + "): there is no week before it to cut; the day's own plan is then the shortest shape and is held above");
  /* (17 Dec 2026, the fourth review) This group stood inside the planted-plan branch above and ran only where that plan
     could be built. It needs a plan and a season block and nothing else, and stands by itself. */
    /* E-251, restated 16 Dec 2026 (E-252, E-193, E-242, and the third review). This check planted PRE.season.same on the
       block's own plan, so it held only while that plan happened to be the Wildcard 1 GW19 path, and it took the season
       stage's merge for "the same plan". The rule is read from the two paths: the plan of record is the latest path when
       the chips fall in the same weeks on the same fifteens, whatever the Free Hit's state, whatever `same` says, and
       whatever the app rewrote in a week's eleven, bench or armbands (a taken tie-break, the armband rule: the page's plan
       is that rewritten copy, Part M reads the file). Every state is planted: the plan file given the latest path's own
       weeks; that file with a player changed in the first fifteen, or with the Free Hit played in the first week where
       both paths are said to hold it; and, for each, the app's copy as the file stands and with its first week's lineup
       rewritten. The view reads the app's copy and the pipeline's reading (chip_copy.samePath, which Part M uses) reads
       the file: the two are held to one answer in every state. */
    {
      const S0 = MCP.PRE && MCP.PRE.season, base0 = MCB.PLAN && MCB.PLAN.plan && Array.isArray(MCB.PLAN.plan.weeks) && MCB.PLAN.plan.weeks.length ? MCB.PLAN : null;
      const hasL = !!(base0 && base0.timing && base0.timing.latest && Array.isArray(base0.timing.latest.weeks) && base0.timing.latest.weeks.length);
      if (base0 && S0 && typeof S0 === "object" && S0.paths && S0.delta && base0.plan.weeks.length >= 3) {
        const cl = function (x) { return JSON.parse(JSON.stringify(x)); };
        // the latest path's weeks (the plan's own where this block's file carries no latest path), any Free Hit taken out of them: both are planted
        const TLw = cl(hasL ? base0.timing.latest.weeks : base0.plan.weeks).map(function (w) { if (w.chip === "freehit") w.chip = null; return w; });
        const lastI = TLw.length - 1, laterI = TLw.findIndex(function (w, i) { return i >= 1 && i < lastI && !w.chip; });
        const outsideOf = function (i) { const all = {}; TLw.forEach(function (w) { (w.squad || []).forEach(function (id) { all[id] = 1; }); });
          const other = Object.keys(all).map(Number).filter(function (id) { return TLw[i].squad.indexOf(id) < 0; }); return other.length ? other[0] : Math.max.apply(null, TLw[i].squad) + 1; };
        const swapIn = function (w, i) { const gone = w.squad[w.squad.length - 1], inn = outsideOf(i), sw = function (l) { return Array.isArray(l) ? l.map(function (id) { return id === gone ? inn : id; }) : l; }; w.squad = sw(w.squad); w.xi = sw(w.xi); w.bench = sw(w.bench); };
        // what a taken tie-break and the armband rule do to a week in the app's copy: the same fifteen, another eleven, another bench order, the armbands exchanged
        const rewrite = function (w) {
          const c = w.cap, v = w.vice; w.cap = v; w.vice = c;
          if (Array.isArray(w.xi) && Array.isArray(w.bench) && w.bench.length > 1) { const o = w.xi.filter(function (id) { return id !== c && id !== v; })[0], i = w.bench[w.bench.length - 1];
            w.xi = w.xi.map(function (id) { return id === o ? i : id; }); w.bench = w.bench.slice(0, -1).reverse().concat([o]); }
        };
        // the rule this one replaces (the third review): the lineup read as part of the path
        const oldLineup = function (a, b) { const srt = function (x) { return Array.isArray(x) ? x.slice().sort().join(",") : "?"; }, seq = function (x) { return Array.isArray(x) ? x.join(",") : "?"; };
          return a.length === b.length && a.every(function (w, i) { const x = b[i]; return w.gw === x.gw && (w.chip || null) === (x.chip || null) && w.cap === x.cap && w.vice === x.vice && srt(w.squad) === srt(x.squad) && srt(w.xi) === srt(x.xi) && seq(w.bench) === seq(x.bench); }); };
        const mk = function (a) {
          const FILE = cl(base0), PX = cl(MCP.PRE);
          FILE.timing = FILE.timing && typeof FILE.timing === "object" ? FILE.timing : {}; FILE.timing.latest = Object.assign({}, FILE.timing.latest, { weeks: cl(TLw) });
          FILE.plan.weeks = cl(TLw);
          if (a.diff === "squad") swapIn(FILE.plan.weeks[0], 0);
          if (a.diff === "squad-last") swapIn(FILE.plan.weeks[lastI], lastI);
          if (a.diff === "chip") FILE.plan.weeks[0].chip = "freehit";
          if (a.diff === "chip-later") FILE.plan.weeks[laterI].chip = a.held ? "freehit" : "bboost";
          if (a.diff === "short") FILE.plan.weeks.pop();
          if (a.diff === "gw") FILE.plan.weeks.forEach(function (w) { w.gw += 1; });
          const APP = cl(FILE); if (a.rewritten) rewrite(APP.plan.weeks[0]);
          PX.season.fhHeld = a.held; PX.season.same = a.merged;
          const v = F("seasonView")({ MC: MCP.MC, PLAN: APP, PRE: PX, E: MCP.E });
          return { v: v, txt: [v.line, v.rows.map(function (r) { return r.label; }).join(" | ")], latest: v.rows.filter(function (r) { return r.k === "latest"; }).length,
            plan: v.rows.filter(function (r) { return r.k === "plan"; }).length, pipe: CC.samePath(FILE.plan.weeks, FILE.timing.latest.weeks),
            lineup: oldLineup(APP.plan.weeks, APP.timing.latest.weeks), merged: a.merged.latest === "plan", fw: FILE.plan.weeks, lw: FILE.timing.latest.weeks };
        };
        const rule = function (s, same, held) {
          if (!s.v.ok) return ["the view is not usable"];
          const out = [], isL = s.v.line.indexOf("Your plan is Wildcard 1 in GW19: ") >= 0, more = / more, /.test(s.v.line);
          if (s.v.planIsLatest !== same) out.push("the page reads the plan as " + (s.v.planIsLatest ? "the latest path" : "another path"));
          if (s.pipe !== same) out.push("Part M's reading is " + s.pipe);
          if (s.plan !== 1) out.push(s.plan + " plan rows");
          if (s.latest !== (same ? 0 : 1)) out.push(s.latest + " latest rows");
          if (same ? !isL || more : isL || !more) out.push("the line's last sentence is the other state's");
          if (held ? s.v.line.indexOf(", both holding the Free Hit: ") < 0 : named(s.txt, ["freehit"]).length > 0) out.push(held ? "the line does not say both paths hold the Free Hit" : "the copy names a played Free Hit");
          return out;
        };
        /* one path or two; the Free Hit in hand or played; what the season stage merged; the app's first week rewritten or not. Two paths differ
           by a fifteen in the first week or in the last, by a chip in the first week (the Free Hit, where it is in hand) or in a later one, by
           the plan being a week short, or by its gameweeks (the fourth review: every difference was in the first week, so a rule that read
           only that week, or dropped the last, the gameweek or the length, passed) */
        const KINDS = function (held) { return (held ? ["squad", "chip"] : ["squad"]).concat(["squad-last", "chip-later", "short", "gw"]); };
        const ST = [];
        [true, false].forEach(function (same) { [true, false].forEach(function (held) { [{ latest: "plan" }, {}].forEach(function (merged) { [false, true].forEach(function (rewritten) {
          (same ? [null] : KINDS(held)).forEach(function (diff) { ST.push({ same: same, held: held, merged: merged, rewritten: rewritten, diff: diff }); }); }); }); }); });
        const tagOf = function (a) { return (a.same ? "one path" : "two paths (" + a.diff + ")") + ", Free Hit " + (a.held ? "in hand" : "played") + ", merged " + JSON.stringify(a.merged) + (a.rewritten ? ", lineup rewritten" : ""); };
        const made = ST.map(function (a) { return { a: a, s: mk(a) }; }), badS = [];
        made.forEach(function (m) { const b = rule(m.s, m.a.same, m.a.held); if (b.length) badS.push(tagOf(m.a) + ": " + b.join(", ")); });
        const playedSame = made.filter(function (m) { return m.a.same && !m.a.held; });
        assert("E-251-with-the-Free-Hit-played-(planted)-no-season-copy-names-it-the-plan-is-Wildcard-1-in-GW19-once-and-is-not-set-against-itself",
          playedSame.length === 4 && playedSame.every(function (m) { return rule(m.s, true, false).length === 0; }), playedSame[0].s.v.line + " · " + playedSame[0].s.txt[1]);
        assert("E-252-the-plan-is-the-latest-path-when-its-chips-and-fifteens-are-that-path's-in-every-Free-Hit-state-whatever-the-season-stage-merged-and-whatever-the-app-rewrote-in-a-lineup-(planted)",
          badS.length === 0 && made.length === 52 && laterI >= 1, (badS.length ? badS.slice(0, 3).join(" | ") + " · " : "") + made.length + " planted states" + (hasL ? "" : " (the latest path planted from the plan's own weeks)"));
        const split = made.filter(function (m) { return m.s.v.planIsLatest !== m.s.pipe; });
        assert("E-252-the-page-on-its-rewritten-copy-and-Part-M-on-the-file-give-one-answer-on-the-plan-of-record-in-every-planted-state", split.length === 0,
          split.length ? tagOf(split[0].a) + ": the page " + split[0].s.v.planIsLatest + ", Part M " + split[0].s.pipe : made.filter(function (m) { return m.a.rewritten; }).length + " of " + made.length + " states carry a rewritten lineup");
        const twoHeld = made.filter(function (m) { return !m.a.same && m.a.held && m.a.diff === "squad" && !m.a.rewritten && m.a.merged.latest !== "plan"; })[0];
        assert("E-251-mutation-the-held-wording-and-the-plan-set-against-itself-are-each-caught-by-the-same-rule",
          !!twoHeld && rule(twoHeld.s, true, false).length >= 3 && named(twoHeld.s.txt, ["freehit"]).length >= 2 && twoHeld.s.latest === 1 && / more, /.test(twoHeld.s.v.line), twoHeld ? twoHeld.s.v.line.slice(0, 160) : "no such state");
        // the two rules this one replaces are each wrong on planted states, and every state read as its opposite is caught
        const oldMerge = made.filter(function (m) { return m.s.merged !== m.s.v.planIsLatest; }).length;                       // the season stage's merge taken for "the same plan"
        const oldWeeks = made.filter(function (m) { return m.a.same && m.a.rewritten && m.s.lineup === false; }).length;      // the lineup read as part of the path: one plan called two
        assert("E-252-mutation-the-merge-taken-for-the-same-plan-and-the-lineup-read-as-part-of-the-path-are-each-wrong-on-planted-states-and-every-state-read-as-its-opposite-is-caught",
          oldMerge === 26 && oldWeeks === 4 && made.every(function (m) { return rule(m.s, !m.a.same, m.a.held).length > 0 && rule(m.s, m.a.same, !m.a.held).length > 0; }),
          oldMerge + " of " + made.length + " states where the merge and the paths disagree · " + oldWeeks + " one-path states the lineup rule called two");
        // four narrower readings of "one path", each on the pipeline's own function: every one is wrong on planted states, the full reading on none
        const NARROW = [["the first week only", function (x, y) { return CC.samePath(x.slice(0, 1), y.slice(0, 1)); }],
          ["the last week left out", function (x, y) { return CC.samePath(x.slice(0, lastI), y.slice(0, lastI)); }],
          ["the gameweek not read", function (x, y) { const ix = function (l) { return l.map(function (w, i) { return Object.assign({}, w, { gw: i }); }); }; return CC.samePath(ix(x), ix(y)); }],
          ["the number of weeks not read", function (x, y) { const n = Math.min(x.length, y.length); return CC.samePath(x.slice(0, n), y.slice(0, n)); }]];
        const narrow = NARROW.map(function (N) { return { k: N[0], wrong: made.filter(function (m) { return N[1](m.s.fw, m.s.lw) !== m.a.same; }).length }; });
        const fullWrong = made.filter(function (m) { return CC.samePath(m.s.fw, m.s.lw) !== m.a.same; }).length;
        assert("E-252-mutation-a-reading-of-one-path-that-takes-the-first-week-only-or-drops-the-last-week-the-gameweek-or-the-number-of-weeks-is-wrong-on-planted-states",
          fullWrong === 0 && narrow.every(function (n) { return n.wrong > 0; }), narrow.map(function (n) { return n.k + ": wrong on " + n.wrong; }).join(" · ") + " · the full reading: wrong on " + fullWrong);
        // the suite's own second-view fixture takes tie-breaks on the plan's first week: the page on that copy against Part M on the file (the third review's case)
        if (MCP_SOLIO && MCP_SOLIO.PLAN && MCP_SOLIO.PLAN.plan && Array.isArray(MCP_SOLIO.PLAN.plan.weeks) && hasL) {
          const vS = F("seasonView")(MCP_SOLIO), fileSame = CC.samePath(MCB.PLAN.plan.weeks, MCB.PLAN.timing.latest.weeks), movedS = !oldLineup([MCP_SOLIO.PLAN.plan.weeks[0]], [MCB.PLAN.plan.weeks[0]]);
          assert("E-252-on-the-second-view-fixture-with-its-tie-breaks-taken-the-page-reads-the-plan-of-record-as-Part-M-reads-the-file",
            vS.planIsLatest === fileSame && (!vS.ok || vS.rows.filter(function (r) { return r.k === "latest"; }).length === (fileSame ? 0 : 1)),
            "the page " + vS.planIsLatest + ", Part M " + fileSame + " · the fixture's first week is " + (movedS ? "rewritten" : "as the file has it") + " · " + (vS.ok ? vS.rows.length + " rows" : "no season table on this fixture"));
        } else console.log("SKIP E-252-on-the-second-view-fixture-with-its-tie-breaks-taken — " + (hasL ? "the second-view fixture could not be built on this block" : "this block's plan file carries no latest-wildcard path"));
      } else console.log("SKIP E-251-with-the-Free-Hit-played-(planted) — this block carries no season block, or a plan of fewer than three weeks, to plant the states on");
    }
})();

/* E-239 (D, 11 Dec 2026): the Rivals December lead says what is counted. pipeline/december.cjs adds the month's played weeks to every
   side (D.banked) and the plan's figure carries them, while the lead said "Points in GW15-18 only ... GW13-14, already played, is not
   counted for anyone". The rule: with banked weeks, the lead names them as banked for every side with the manager's own banked points,
   names the simulated weeks apart, never says "not counted", and the title spans the whole counted month; with none, it is the old lead.
   Held on the shipped block, on a planted block with no banked week, and rendered; the mutation is the old lead and title. */
(function () {
  const D = MCP && MCP.PRE && MCP.PRE.december;
  if (!D || D.ok !== true || !Array.isArray(D.gws) || !D.gws.length) { console.log("SKIP E-239-D-the-December-lead-says-what-is-counted — this block carries no December race"); return; }
  const dRule = function (dv, Dk) { const bad = [], bw = (Array.isArray(Dk.banked) ? Dk.banked : []).filter(function (x) { return isFinite(x); }), gws = Dk.gws;
    const sim = "GW" + gws[0] + "–" + gws[gws.length - 1];
    if (!dv || !dv.ok) return ["no view"];
    if (bw.length) {
      const whole = "GW" + Math.min.apply(null, bw) + "–" + gws[gws.length - 1];
      if (dv.lead.indexOf(" banked for every side (yours " + Math.round(Dk.me.banked) + "), " + sim + " simulated") < 0) bad.push("the lead does not say the banked weeks count for every side and which weeks are simulated");
      if (/not counted/.test(dv.lead)) bad.push("the lead says the played weeks are not counted");
      if (dv.whole !== whole) bad.push("the title spans " + dv.whole + ", not " + whole);
      if (!(Dk.me.mean > Dk.me.banked)) bad.push("the plan's figure does not carry its banked points");
    } else {
      if (/banked/.test(dv.lead) || dv.lead.indexOf("Points in " + sim + " only") !== 0) bad.push("with no banked week the lead is not the old one");
      if (dv.whole !== sim) bad.push("the title spans " + dv.whole);
    }
    return bad; };
  const dv = F("decemberView")(MCP);
  if (typeof dv.lead !== "string") dv.lead = "Points in " + dv.span + " only (the app before E-239 wrote the lead in the tab)";
  const b0 = dRule(dv, D);
  const rp = {}; Object.keys(FIX.TabRivals.props).forEach(function (k) { rp[k] = FIX.TabRivals.props[k]; });
  rp.ui = { mode: "full", tab: "rivals", open: { "rv-december": true }, reveals: {} };
  const rR = tryRender("TabRivals", rp), tR = rR.ok ? visibleText(rR.html) : "";
  assert("E-239-D-the-December-lead-names-the-banked-weeks-for-every-side-and-the-simulated-weeks-and-the-title-spans-the-month-counted",
    b0.length === 0 && rR.ok && tR.indexOf(dv.lead) >= 0 && tR.indexOf(dv.month + ": who wins each league (" + dv.whole + ")") >= 0, b0.join(" · ") || dv.lead);
  const bw = Array.isArray(D.banked) ? D.banked : [];
  if (bw.length) {
    const old = Object.assign({}, dv, { whole: dv.span, lead: "Points in " + dv.span + " only, " + F("grp")(dv.draws) + " simulated runs of the month. Your plan: about " + dv.mine + " points if it scores its full forecast. " + dv.played + ", already played, is not counted for anyone." });
    assert("E-239-D-mutation-the-old-lead-and-title-are-caught", dRule(old, D).length >= 2, "");
  } else console.log("SKIP E-239-D-mutation-the-old-lead-and-title-are-caught — this block's race has no banked week, where the old lead is right; the planted block below holds the other state");
  // planted: a race with no banked week (the first planned week opens the month)
  const P2 = JSON.parse(JSON.stringify(MCP.PRE)), D2 = P2.december;
  D2.gws = [D2.month.start].concat(D2.gws.filter(function (g) { return g > D2.month.start; })); D2.banked = []; D2.me.banked = 0;
  const dv2 = F("decemberView")(Object.assign({}, MCP, { PRE: P2 }));
  if (typeof dv2.lead !== "string") dv2.lead = "";
  assert("E-239-D-planted-a-race-with-no-banked-week-keeps-the-old-lead", dRule(dv2, D2).length === 0, dv2.lead);
})();

/* E-239 (E, 11 Dec 2026): the Plan tab's plan-fb section in a chip week. When the written plan plays a chip this week (the Free Hit)
   the section is the no-chip alternative ("Without the Free Hit") and its hits, free transfers and bank are worked out from its own
   moves; it printed "plays no chip this week", "Hits none" for two moves on one free transfer, and the Free Hit's bank. A transfer
   week with no chip renders as before. Each state is held, planted where the block is in the other, and rendered; the mutation is
   the old section (the ledger's rows under "no chip") in a chip week. */
(function () {
  const W0 = new Function(require("fs").readFileSync(path.join(ROOT, "data", "weekly.js"), "utf8") + "; return WEEKLY;")();
  const NAME = { freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
  const money = function (t) { return "£" + (Number(t) / 10).toFixed(1) + "m"; };
  const row = function (v, k) { const r = v.rows.filter(function (x) { return x.k === k; })[0]; return r ? r.v : null; };
  const eRule = function (W, v) { const C = W.classic, bad = [];
    if (C.plan === "wildcard" || !isFinite(C.bank_after)) return v.week ? ["a wildcard week drawn as a transfer week"] : [];
    const chip = NAME[C.chip] ? C.chip : null, n = (C.fallback && C.fallback.moves || []).length, next = Number(W.gw) + 1;
    if (!chip) {
      if (v.title !== "This week's transfers, no chip" || !/plays no chip this week/.test(v.lead)) bad.push("a no-chip week is not titled and led as before");
      const h = Number(C.hits) || 0;
      if (row(v, "Hits") !== (h ? "−" + 4 * h + " (" + h + (h === 1 ? " transfer" : " transfers") + " over the free ones)" : "none") || row(v, "Free transfers") !== C.ft_before + " now, " + C.ft_after + " into GW" + next || row(v, "Bank after") !== money(C.bank_after)) bad.push("a no-chip week's rows are not the ledger's");
      return bad;
    }
    if (v.title !== "Without the " + NAME[chip] || /plays no chip/.test(v.lead) || v.lead.indexOf("plays the " + NAME[chip] + " this week") < 0) bad.push("a " + NAME[chip] + " week is titled «" + v.title + "»");
    const ft = Number(C.ft_before), h = Math.max(0, n - ft);
    if (row(v, "Hits") !== (h ? "−" + 4 * h + " (" + h + (h === 1 ? " transfer" : " transfers") + " over the free ones)" : "none")) bad.push("hits read «" + row(v, "Hits") + "» for " + n + " moves on " + ft + " free");
    if (row(v, "Free transfers") !== ft + " now, " + Math.min(5, Math.max(0, ft - n) + 1) + " into GW" + next) bad.push("free transfers read «" + row(v, "Free transfers") + "»");
    // the bank from the saved state's selling prices, worked out here (N1: paid plus half any rise, rounded down; a fall in full)
    const st = CTX.state, pur = {}; (st && st.squad || []).forEach(function (q) { pur[q.id] = q.purchase; });
    const sell = function (id) { const now = Number(CTX.els[id].now_cost), p = Number(pur[id]); return isFinite(p) && p > 0 && now > p ? p + Math.floor((now - p) / 2) : now; };
    const ok = n > 0 && C.fallback.moves.every(function (m) { return CTX.squadIds.indexOf(m.out) >= 0 && CTX.els[m.out] && CTX.els[m.in]; });
    const bank = ok ? Number(st.bank) + C.fallback.moves.reduce(function (a, m) { return a + sell(m.out) - Number(CTX.els[m.in].now_cost); }, 0) : NaN;
    if (ok ? row(v, "Bank after") !== money(bank) : row(v, "Bank after") !== null) bad.push("bank reads «" + row(v, "Bank after") + "», its moves leave " + (ok ? money(bank) : "no bank worked out"));
    return bad; };
  const chipW = JSON.parse(JSON.stringify(W0)), noChipW = JSON.parse(JSON.stringify(W0));
  const live = NAME[W0.classic.chip] ? "chip" : "none";
  if (live === "none") chipW.classic.chip = "freehit"; else noChipW.classic.chip = null;
  /* 22 Dec 2026 (E-262): a hold is a legal fallback (GW17 makes no transfer), so the chip week's moves are planted when the day has
     none: one like-for-like swap from the squad he owns, to a fit player of the same position. */
  if (!(chipW.classic.fallback && chipW.classic.fallback.moves && chipW.classic.fallback.moves.length)) {
    const el = CTX.els, own = CTX.squadIds, o = own.filter(function (id) { return el[id] && el[id].element_type === 3; })[0];
    const i = o == null ? null : Object.keys(el).map(function (k) { return el[k]; }).filter(function (x) { return x.element_type === 3 && x.status === "a" && own.indexOf(x.id) < 0 && x.now_cost <= el[o].now_cost; }).sort(function (a, b) { return b.total_points - a.total_points || a.id - b.id; })[0];
    if (!i || !chipW.classic.fallback) { assert("E-239-E-the-block's-fallback-has-moves-to-price", false, "no fallback moves and none could be planted"); return; }
    chipW.classic.fallback.moves = [{ out: o, in: i.id }];
  }
  if (typeof F("fbSectionView") !== "function") { assert("E-239-E-a-chip-week's-plan-fb-is-the-no-chip-alternative-with-its-own-hits-free-transfers-and-bank-and-a-transfer-week-renders-as-before", false, "the app has no fbSectionView"); return; }
  const vL = F("fbSectionView")(W0, CTX), vC = F("fbSectionView")(chipW, CTX), vN = F("fbSectionView")(noChipW, CTX);
  const bL = eRule(W0, vL), bC = eRule(chipW, vC), bN = eRule(noChipW, vN);
  assert("E-239-E-a-chip-week's-plan-fb-is-the-no-chip-alternative-with-its-own-hits-free-transfers-and-bank-and-a-transfer-week-renders-as-before",
    bL.length === 0 && bC.length === 0 && bN.length === 0, (bL.concat(bC, bN).join(" · ") || "this block: " + live + " · " + vL.title + " · " + vL.rows.map(function (r) { return r.k + " " + r.v; }).join(", ")));
  // rendered: the Plan tab prints the view's title, lead and rows for the block's own week
  const pp = {}; Object.keys(FIX.TabPlan.props).forEach(function (k) { pp[k] = FIX.TabPlan.props[k]; });
  pp.ui = { mode: "full", tab: "plan", open: { "plan-fb": true }, reveals: {} };
  const rP = tryRender("TabPlan", pp), tP = rP.ok ? visibleText(rP.html.replace(/&#x27;/g, "'")) : "";
  const hid = /Matches are running/.test(tP);
  if (hid) console.log("SKIP E-239-E-the-Plan-tab-prints-the-section's-title-lead-and-rows — matches are running at this block's clock, so the transfer panels are hidden");
  else assert("E-239-E-the-Plan-tab-prints-the-section's-title-lead-and-rows", rP.ok && tP.indexOf(vL.title) >= 0 && tP.indexOf(vL.lead) >= 0 && vL.rows.every(function (r) { return tP.indexOf(r.k + " " + r.v) >= 0; }), tP.slice(tP.indexOf(vL.title), tP.indexOf(vL.title) + 300));
  // mutation: the old section in a chip week (titled "no chip", the ledger's own rows)
  const C = chipW.classic, h0 = Number(C.hits) || 0;
  const old = { week: true, title: "This week's transfers, no chip", lead: "The written plan plays no chip this week: these are its transfers, held to the same rules.",
    rows: [{ k: "Hits", v: h0 ? "−" + 4 * h0 + " (" + h0 + (h0 === 1 ? " transfer" : " transfers") + " over the free ones)" : "none" }, { k: "Free transfers", v: C.ft_before + " now, " + C.ft_after + " into GW" + (Number(chipW.gw) + 1) }, { k: "Bank after", v: money(C.bank_after) }] };
  assert("E-239-E-mutation-the-old-section-(no-chip-title-and-the-chip-week's-ledger)-in-a-chip-week-is-caught", eRule(chipW, old).length > 0, eRule(chipW, old).join(" · "));
})();

/* E-239 (G, 11 Dec 2026): the Draft Second view's table heading. Before the waiver run the Draft field lineup is the roster the claims
   would leave (hypothetical: it held the backup claim Ajayi and the first choice Tonali, and not his own Elvedi and Tielemans), yet the
   table was headed "your eleven and bench". The rule: a hypothetical field lineup's heading says so and never "your eleven"; a real
   one keeps the old heading. Held on the shipped block (or named as not applying), on a planted copy of the other state, rendered;
   the mutation is the old heading on a hypothetical lineup. */
(function () {
  const S = MCP && MCP.PRE && MCP.PRE.solio, TB = S && S.tieBreaks, L = TB && TB.draft && Array.isArray(TB.draft.lineups) ? TB.draft.lineups.filter(function (x) { return x && x.source === "field"; })[0] : null;
  if (!L) { console.log("SKIP E-239-G-the-Draft-second-view-heading-says-when-the-lineup-is-hypothetical — this block's second view carries no Draft field lineup"); return; }
  const gRule = function (head, hyp) { return hyp ? head.indexOf("hypothetical until the waiver run") >= 0 && head.indexOf("your eleven") < 0 : head.indexOf("your eleven and bench") >= 0 && head.indexOf("hypothetical") < 0; };
  const withHyp = function (h) { const P2 = JSON.parse(JSON.stringify(MCP.PRE)); P2.solio.tieBreaks.draft.lineups.forEach(function (x) { if (x.source === "field") x.hypothetical = h; }); return Object.assign({}, MCP, { PRE: P2 }); };
  const v0 = F("solioView")(MCP, "draft"), vO = F("solioView")(withHyp(!L.hypothetical), "draft");
  if (!v0.xiHead) { console.log("SKIP E-239-G-the-Draft-second-view-heading-says-when-the-lineup-is-hypothetical — the view is not usable on this block (" + (v0.why || "not usable") + ")"); return; }
  /* Restated 16 Dec 2026 (E-242's rule). The view writes the heading whenever it is usable, but the tab draws the table only
     when Solio Analytics' copy is for the coming gameweek (v.xi has rows). On 16 Dec the feed could not be read, the last good
     copy was GW15's and the coming gameweek was GW16: no table, rightly, and the check went red looking for its heading. So:
     the heading rule is held on the view in both states, as before; the tab prints the heading where it draws the table, and
     where it rightly draws none it prints no heading and says why; and a copy planted for the coming gameweek draws the
     table with its heading in every state, so the rendered leg never depends on the day's feed. */
  const drawn = function (v) { return Array.isArray(v.xi) && v.xi.length > 0; };
  const forGw = function (mc) { const P2 = JSON.parse(JSON.stringify(mc.PRE)); P2.solio.gw = Number(mc.MC.gw.next); return Object.assign({}, mc, { PRE: P2 }); };
  const tabText = function (mc) { const dp = {}; Object.keys(FIX.TabDraft.props).forEach(function (k) { dp[k] = FIX.TabDraft.props[k]; });
    dp.mc = mc; dp.ui = { mode: "full", tab: "draft", open: { "df-solio": true }, reveals: {} };
    const r = tryRender("TabDraft", dp); return { ok: r.ok, t: r.ok ? visibleText(r.html.replace(/&#x27;/g, "'")) : "" }; };
  const rD = tabText(MCP), tD = rD.t, mcP = forGw(MCP), vP = F("solioView")(mcP, "draft"), rP = tabText(mcP);
  // a drawn table carries its heading exactly once (the third review: "at least once" passed a heading printed twice)
  const tabRule = function (v, t) { return drawn(v) ? t.split(v.xiHead).length === 2 : t.indexOf(v.xiHead) < 0 && !!v.why && t.indexOf(v.why) >= 0; };
  const onBlock = tabRule(v0, tD);
  assert("E-239-G-the-Draft-second-view-heading-says-hypothetical-for-the-roster-the-claims-would-leave-and-your-eleven-only-for-a-real-one",
    gRule(v0.xiHead, !!L.hypothetical) && gRule(vO.xiHead, !L.hypothetical) && rD.ok && onBlock, (L.hypothetical ? "hypothetical" : "real") + " on this block (" + (drawn(v0) ? "table drawn" : "no table: the copy is for another gameweek") + "): «" + v0.xiHead + "» · other: «" + vO.xiHead + "»");
  assert("E-239-G-a-copy-for-the-coming-gameweek-(planted)-draws-the-table-and-the-tab-prints-its-heading",
    drawn(vP) && gRule(vP.xiHead, !!L.hypothetical) && rP.ok && rP.t.indexOf(vP.xiHead) >= 0, vP.xi.length + " rows · «" + vP.xiHead + "»");
  /* Restated 16 Dec 2026 (E-252, E-237): the mutation appended the heading and then looked for it, which is always found, so
     it could not fail. Each mutated tab now goes through the rule the check itself holds: on the block, the heading taken
     out of a drawn table, or put on a tab that rightly draws none, or the reason taken out; on the planted copy, the
     heading taken out; and the planted tab read against a view with no rows. */
  { const without = function (t, s) { return t.split(s).join(" "); };
    const mBlock = drawn(v0) ? !tabRule(v0, without(tD, v0.xiHead)) && !tabRule(v0, tD + " " + v0.xiHead) : !tabRule(v0, tD + " " + v0.xiHead) && !tabRule(v0, without(tD, v0.why));
    const mPlant = tabRule(vP, rP.t) && !tabRule(vP, without(rP.t, vP.xiHead)) && !tabRule(vP, rP.t + " " + vP.xiHead) && !tabRule(Object.assign({}, vP, { xi: [], why: "the copy is for another gameweek" }), rP.t);
    assert("E-239-G-mutation-a-tab-that-prints-the-heading-with-no-table-or-a-table-with-no-heading-is-caught", mBlock && mPlant,
      "on the block (" + (drawn(v0) ? "table drawn" : "no table") + ") " + mBlock + " · on the planted copy " + mPlant); }
  const n = (/^GW(\d+)/.exec(v0.xiHead) || [])[1];
  assert("E-239-G-mutation-the-old-heading-on-a-hypothetical-lineup-is-caught", !gRule("GW" + n + ": your eleven and bench beside Solio Analytics", true), "");
})();

/* E-239 (A2, 11 Dec 2026, finding 31): the Draft tab's "Draft XI" section printed engine.js's eleven while the "As is" panel on
   the same tab printed the plan engine's. The rule: where the plan engine draws the as-is eleven, the Draft XI section prints that
   eleven and its bench in that order (one tab, one best eleven); engine.js's eleven is the fallback only. Held on the view
   function and on the rendered tab; the mutation is the old section (engine.js's eleven whatever the plan engine drew), which
   bites wherever the two elevens differ and is a named skip where they happen to agree. */
(function () {
  if (!MCP) { console.log("SKIP E-239-A2-the-Draft-XI-section-prints-the-plan-engine's-as-is-eleven — no ported engine on this block"); return; }
  const codes = F("draftRoster")(baseState, CTX).codes, asIs = F("asIsDraft")(codes, CTX, MCP), quick = F("draftXI")(codes, CTX);
  const v = F("draftXiView")(asIs, quick), nm = function (id) { return CTX.els[id] ? CTX.els[id].web_name : "#" + id; };
  const dp = {}; Object.keys(FIX.TabDraft.props).forEach(function (k) { dp[k] = FIX.TabDraft.props[k]; });
  dp.ui = { mode: "full", tab: "draft", open: { "df-xi": true, "df-asis": true }, reveals: {} };
  const r = tryRender("TabDraft", dp), h = r.ok ? r.html.replace(/&#x27;|&#39;/g, "'") : "";
  const cut = function (id) { const k = h.indexOf('data-testid="' + id + '"'); return k < 0 ? "" : visibleText(h.slice(k, k + 4000)); };
  const sect = cut("df-xi-plan"), benchLine = asIs && asIs.ok ? asIs.bench.map(nm).join(", ") : "";
  const sameSet = function (a, b) { return a.slice().sort(function (x, y) { return x - y; }).join() === b.slice().sort(function (x, y) { return x - y; }).join(); };
  const rule = function (view) { const bad = [];
    if (!asIs || asIs.ok !== true || asIs.model !== "plan") return ["the plan engine drew no as-is eleven"];
    if (view.source !== "plan") bad.push("the section stands on " + view.source + ", not the plan engine");
    if (!sameSet(view.ids, asIs.xi)) bad.push("the section's eleven is not the as-is eleven");
    if (view.bench.join() !== asIs.bench.join()) bad.push("the section's bench is not the as-is bench in order");
    return bad; };
  const r0 = rule(v);
  assert("E-239-A2-the-Draft-XI-section-prints-the-plan-engine's-as-is-eleven-and-bench-order-(one-tab-one-best-eleven)",
    r0.length === 0 && r.ok && sect.length > 0 && asIs.xi.every(function (id) { return sect.indexOf(nm(id)) >= 0; }) && sect.indexOf("Bench, in order") >= 0 && sect.indexOf(benchLine) >= 0 && h.indexOf('data-testid="df-xi-engine"') < 0,
    r0.join(" · ") + " · section «" + sect.slice(0, 200) + "»");
  // the fallback is still engine.js's eleven, and nothing where neither drew
  const fb = F("draftXiView")(null, quick), none = F("draftXiView")(null, null), junk = F("draftXiView")({ ok: true, model: "plan", xi: [1, 2] }, 7);
  assert("E-239-A2-engine.js's-eleven-is-the-fallback-only-and-junk-draws-nothing",
    fb.source === (quick && quick.ids && quick.ids.length ? "engine" : "none") && none.source === "none" && junk.source === "none" && F("draftXiView")(Object.assign({}, asIs, { model: "engine" }), quick).source !== "plan", fb.source + " / " + none.source + " / " + junk.source);
  // mutation: the old section, engine.js's eleven whatever the plan engine drew
  const old = { source: "engine", formation: String(quick.formation || ""), ids: (quick.ids || []).slice(), bench: (quick.benchIds || []).slice() };
  if (asIs && asIs.ok && quick && quick.ids && (!sameSet(quick.ids, asIs.xi) || (quick.benchIds || []).join() !== asIs.bench.join()))
    assert("E-239-A2-mutation-the-old-section-(engine.js's-eleven)-is-caught", rule(old).length > 0, rule(old).join(" · ") + " · engine.js: " + old.ids.map(nm).join(",") + " | plan: " + asIs.xi.map(nm).join(","));
  else { const sw = { source: "plan", formation: v.formation, ids: v.ids.slice(), bench: v.bench.slice(1).concat(v.bench.slice(0, 1)) };
    assert("E-239-A2-mutation-a-bench-out-of-the-as-is-order-is-caught", rule(sw).length > 0 && rule(old).length > 0, rule(sw).join(" · "));
    console.log("SKIP E-239-A2-mutation-the-old-section-(engine.js's-eleven)-differs — on this block engine.js and the plan engine name the same eleven and bench, so the old section is caught only by its source"); }
})();

/* PRV4 (11 Dec 2026, page review finding 4): the Chips tab names each chip, never prices a chip of the current set already in
   history.chips as playable (its regret row says "played GW<n>"), never says a spent chip waits for a window, and names the Free
   Hit as played this week by the plan when the plan's first week plays it. Held on the block, with the old rendering as the
   mutation, and on a planted state with every chip in hand. */
{
  const ALI = { wildcard: "WC", bboost: "BB", "3xc": "TC", freehit: "FH" }, NMC = { TC: "Triple Captain", BB: "Bench Boost", FH: "Free Hit", WC: "Wildcard" };
  const plainC = function (h) { return String(h).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim(); };
  const secOf = function (h, id) { const a = h.indexOf('data-section="' + id + '"'); if (a < 0) return ""; const b = h.indexOf('data-section="', a + 10); return h.slice(a, b < 0 ? h.length : b); };
  const rowsOf = function (h) { const r = secOf(h, "ch-regret"), out = [], re = /<span[^>]*>([^<]*)<\/span>/g; let m; const c = []; while ((m = re.exec(r))) c.push(m[1]); for (let i = c.indexOf("Verdict") + 1; i > 0 && i + 3 < c.length; i += 4) out.push({ chip: c[i], now: c[i + 1], later: c[i + 2], verdict: c[i + 3] }); return out; };
  const uiC = { mode: "full", tab: "chips", open: { "ch-now": true, "ch-solver": true, "ch-regret": true }, reveals: { "ch-quick": true } };
  const render = function (ctx, mc) { const r = tryRender("TabChips", { ctx: ctx, ui: uiC, on: ON, plan: F("buildPlan")(ctx, false), onConfirm: noop, mc: mc }); return r.ok ? r.html : null; };
  const truth = function (ctx, mc) { const nx = Number(ctx.nextEvent), set = nx >= 20 ? 2 : 1, spent = {};
    ((ctx.live.history || {}).chips || []).forEach(function (c) { const k = ALI[c.name], ev = Number(c.event); if (k && (ev >= 20 ? 2 : 1) === set) spent[k] = ev; });
    const w0 = mc && mc.PLAN && mc.PLAN.plan && mc.PLAN.plan.weeks[0], pc = w0 && Number(w0.gw) === nx && mc.PRE.hash === mc.PLAN.hash ? ALI[w0.chip] || null : null;
    return { spent: spent, planChip: pc && !spent[pc] ? pc : null }; };
  const rule = function (html, T) { const b = []; if (!html) return ["threw"];
    const used = plainC(secOf(html, "ch-now")), wait = plainC((html.match(/data-testid="ch-wait"[^>]*>([^<]*)</) || [])[1] || ""), rows = rowsOf(html);
    if (/\b(3xc|bboost|freehit)\b/.test(used)) b.push("a raw feed code is printed");
    Object.keys(T.spent).forEach(function (k) { const r = rows.filter(function (x) { return x.chip === k; })[0];
      if (!r || /\d/.test(r.now) || /\d/.test(r.later) || r.verdict !== "played GW" + T.spent[k]) b.push(k + " is priced as playable: " + JSON.stringify(r));
      const wk = wait.indexOf("wait"), nm = wait.indexOf(NMC[k]); if (wk >= 0 && nm >= 0 && nm < wk && !/No set/.test(wait)) b.push(NMC[k] + " is said to wait for a window"); });
    if (T.planChip === "FH") { const r = rows.filter(function (x) { return x.chip === "FH"; })[0]; if (!r || r.verdict !== "the plan plays it this week") b.push("the Free Hit the plan plays this week is priced: " + JSON.stringify(r)); }
    ["TC", "BB", "FH", "WC"].filter(function (k) { return !T.spent[k] && T.planChip !== k; }).forEach(function (k) { const r = rows.filter(function (x) { return x.chip === k; })[0]; if (!r || !/\d/.test(r.now)) b.push(k + " in hand is not priced"); });
    return b; };
  const T0 = truth(CTX, MCP), h0 = render(CTX, MCP), b0 = rule(h0, T0);
  assert("PRV4-the-Chips-tab-names-chips-and-never-prices-a-spent-chip-or-says-it-waits", b0.length === 0, b0.join("; ") + " · spent " + JSON.stringify(T0));
  // mutation: the old tab (feed codes, every chip priced, the engine's own window sentence) judged by the same rule
  const one = function (x) { return (Math.round(x * 10) / 10).toFixed(1); };
  if (h0 && (Object.keys(T0.spent).length || T0.planChip)) {
    const oldRows = ["TC", "BB", "FH", "WC"].map(function (c) { const r = F("chipRegret")(c, CTX, {}); return "<span>" + c + "</span><span>" + one(r.useNow) + "</span><span>" + one(r.bestLater) + "</span><span>" + r.verdict + "</span>"; }).join("");
    const usedOld = ((CTX.live.history || {}).chips || []).map(function (c) { return c.name + " GW" + c.event; }).join(", ");
    const hOld = '<div data-section="ch-now">Used so far ' + usedOld + ' <div data-testid="ch-wait">' + F("chipWindows")(CTX.live).recommendation.note + '</div></div><div data-section="ch-regret"><span>Chip</span><span>Now</span><span>Later</span><span>Verdict</span>' + oldRows + "</div>";
    assert("PRV4-mutation-the-old-Chips-tab-is-caught", rule(hOld, T0).length > 0, rule(hOld, T0).slice(0, 3).join("; "));
  } else console.log("SKIP PRV4-mutation-the-old-Chips-tab-is-caught — no chip of this set is spent or played by the plan this week on this block, so the old tab is the right one");
  // planted: every chip in hand (history.chips emptied) prices every chip and prints none as played
  const L2 = JSON.parse(JSON.stringify(LIVE)); L2.history = Object.assign({}, L2.history || {}, { chips: [] });
  const C2 = F("buildCtx")(L2, baseState, NOW), T2 = truth(C2, MCP), h2 = render(C2, MCP), b2 = rule(h2, T2);
  assert("PRV4-planted-every-chip-in-hand-prices-each-and-names-none-as-played", b2.length === 0 && h2 && plainC(secOf(h2, "ch-now")).indexOf("Used so far none") >= 0 && (h2.match(/played GW/g) || []).length === 0, b2.join("; "));
  // planted: a set-one chip played after the plan's week would be priced by the old view; a raw code in history is named
  const L3 = JSON.parse(JSON.stringify(LIVE)); L3.history = Object.assign({}, L3.history || {}, { chips: [{ name: "3xc", event: 7 }, { name: "freehit", event: 9 }] });
  const C3 = F("buildCtx")(L3, baseState, NOW), T3 = truth(C3, MCP), h3 = render(C3, MCP), b3 = rule(h3, T3);
  assert("PRV4-planted-a-spent-Free-Hit-is-played-not-priced-and-not-the-plan's", b3.length === 0 && h3 && plainC(secOf(h3, "ch-now")).indexOf("Triple Captain GW7, Free Hit GW9") >= 0, b3.join("; ") + " · " + (h3 ? plainC(secOf(h3, "ch-now")).slice(0, 200) : ""));
  assert("PRV4-chipsTabView-is-total-on-junk", [null, undefined, 3, "x", [], { history: 7 }, { history: { chips: [null, 4, { name: 9 }] } }].every(function (j) { const v = F("chipsTabView")(j, j, j); return v && typeof v.usedText === "string" && typeof v.waitNote === "string"; }), "");
}

/* PRV-minor (11 Dec 2026, page review findings 5, 6, 8, 11, 12, 13, 14, 18): each a rule on the view the app calls, with the old
   wording as its mutation; a mutation that cannot bite on this block is a named skip. */
{
  // 5: after the run with nothing to sign, the Draft step is the next run's and nothing is written "with the signings"
  if (MCP_SETTLED) {
    const dcv5 = F("draftClaimsView")(MCP_SETTLED, Date.parse(NOW), 0), dav5 = F("draftAssaultView")(MCP_SETTLED, Date.parse(NOW), 0);
    const nothing5 = (dcv5.state === "signnow" || dcv5.state === "nextonly") && !(dcv5.state === "signnow" && dcv5.count > 0);
    const r5 = function (v) { const b = []; if (!v.ok) return b;
      if (nothing5 && /with the signings|after the signings/.test(v.weekLine)) b.push("weekLine: " + v.weekLine);
      if (nothing5 && dcv5.nextCount && v.stepHead !== "1. Next waiver run") b.push("step head " + v.stepHead);
      if (nothing5 && v.noSignLine !== "Nothing to sign for GW" + v.gw + ".") b.push("no nothing-to-sign line");
      if (v.afterRun && !v.moves.every(function (m) { return m.tag === "GW" + v.afterRun + " run"; })) b.push("titled after the run with a change made now");
      return b; };
    if (nothing5) {
      assert("PRV5-after-the-run-with-nothing-to-sign-the-Draft-step-is-the-next-run's-and-nothing-is-'with-the-signings'", dav5.ok && r5(dav5).length === 0, r5(dav5).join("; ") + " · " + dav5.weekLine);
      const old5 = Object.assign({}, dav5, { stepHead: "1. Now", noSignLine: "", weekLine: dav5.weekLine.replace(/, nothing signed: ([\d.]+) Draft points as is/, " with the signings: $1 Draft points ($1 as is)") });
      assert("PRV5-mutation-the-old-'1.-Now'-step-and-'with-the-signings'-line-are-caught", r5(old5).length > 0, JSON.stringify([old5.stepHead, old5.weekLine]));
    } else console.log("SKIP PRV5-after-the-run-with-nothing-to-sign — the settled sheet signs someone on this block");
    if (MCP_SIGN) { const dv5s = F("draftAssaultView")(MCP_SIGN, Date.parse(NOW), 0), c5s = F("draftClaimsView")(MCP_SIGN, Date.parse(NOW), 0);
      assert("PRV5-planted-a-week-with-a-signing-keeps-'1.-Now'-and-no-nothing-to-sign-line", !dv5s.ok || c5s.count === 0 || (dv5s.stepHead === "1. Now" && !dv5s.noSignLine), dv5s.stepHead + " · " + dv5s.noSignLine); }
    // 6: the landing's Draft step, with nothing to sign, is the eleven due at this gameweek's deadline, then the next claim
    const lv6 = F("landingPlanView")(MCP_SETTLED, CTX, {}), dEv = (MCP_SETTLED.MC.draft.events || {})[String(MCP_SETTLED.MC.gw.next)] || {};
    if (nothing5 && lv6.state === "solved" && typeof dEv.dl === "string" && Date.parse(dEv.dl) > Number(CTX.now)) {
      const r6 = function (act, due) { return act.indexOf("Set the Draft eleven; nothing to sign.") === 0 && due === dEv.dl && (!dcv5.nextCount || act.indexOf("claim " + dcv5.nextFirst) > 0); };
      assert("PRV6-the-landing's-Draft-step-is-the-eleven-by-the-deadline-when-nothing-is-to-sign", r6(lv6.draftAct, lv6.draftDue), lv6.draftAct + " · " + lv6.draftDue);
      assert("PRV6-mutation-the-old-claim-only-step-due-at-the-next-run-is-caught", !r6(dcv5.act, dcv5.due), dcv5.act);
    } else console.log("SKIP PRV6-the-landing's-Draft-step-is-the-eleven — not a settled, nothing-to-sign block before its deadline (" + lv6.state + ")");
  }
  // 12: a Free Hit week's bank line is what the fifteen leaves unspent, and the bank he holds comes back the week after
  {
    const lv12 = F("landingPlanView")(MCP, CTX, {}), w12 = MCP.PLAN.plan.weeks[0];
    const r12 = function (t) { return w12.chip !== "freehit" || (t.indexOf("the Free Hit fifteen leaves ") >= 0 && t.indexOf("the bank is back to " + F("money")(CTX.bank) + " in GW" + (Number(w12.gw) + 1)) >= 0 && t.indexOf("the bank after the Free Hit is") < 0); };
    if (w12.chip === "freehit") {
      assert("PRV12-a-Free-Hit-week's-bank-line-says-unspent-and-the-bank-coming-back", r12(lv12.costText), lv12.costText);
      assert("PRV12-mutation-the-old-'the-bank-after-the-Free-Hit-is'-is-caught", !r12(lv12.costText.replace(/the Free Hit fifteen leaves (£[\d.]+m) unspent; the bank is back to −?£[\d.]+m in GW\d+/, "the bank after the Free Hit is $1")), "");
    } else console.log("SKIP PRV12-a-Free-Hit-week's-bank-line — the plan's first week plays no Free Hit on this block");
  }
  // 13: a negative sum prints "−£0.2m"
  assert("PRV13-a-negative-sum-prints-its-sign-in-front", F("money")(-2) === "−£0.2m" && F("money")(5) === "£0.5m" && F("money")(-0.4) === "£0.0m" && F("money")("x") === "—", F("money")(-2));
  assert("PRV13-mutation-the-old-'£-0.2m'-is-caught", /£-/.test("£" + (-2 / 10).toFixed(1) + "m") && !/£-/.test(F("money")(-2)), "");
  // 8 and 11: the solver tile says the Free Hit is held where the plan plays it; the Wildcard-now path label is said once
  {
    const sv = F("solvedPlanView")(MCP, CTX.now, {}), tile = (sv.strip || []).filter(function (x) { return x.k === "Solver's best"; })[0];
    const plFh = MCP.PLAN.plan.weeks.some(function (x) { return x.chip === "freehit"; }), ch = MCP.PLAN.timing && MCP.PLAN.timing.now, chFh = ch && (ch.weeks || []).some(function (x) { return x.chip === "freehit"; });
    if (tile && plFh && !chFh) assert("PRV8-the-solver's-tile-says-the-Free-Hit-is-held", tile.sub.indexOf(", Free Hit held;") > 0 && !/Free Hit held/.test(tile.sub.replace(", Free Hit held", "")), tile.sub);
    else console.log("SKIP PRV8-the-solver's-tile-says-the-Free-Hit-is-held — no solver tile, or both paths play the Free Hit, on this block");
    const sw = F("seasonView")(MCP), nf = (sw.rows || []).filter(function (r) { return r.k === "nowfh"; })[0];
    const r11 = function (l) { return l.indexOf("Wildcard 1 now") === 0 && l.indexOf("Wildcard 1 now: Wildcard 1") < 0 && !/free hit/.test(l); };
    if (nf) { assert("PRV11-the-Wildcard-now-path-label-is-said-once-with-the-chip's-name", r11(nf.label), nf.label);
      assert("PRV11-mutation-the-doubled-lower-case-label-is-caught", !r11("Wildcard 1 now: Wildcard 1 GW15 (now), free hit GW17"), ""); }
    else console.log("SKIP PRV11-the-Wildcard-now-path-label — the season block carries no Wildcard-now path");
  }
  // 14: plurals and the two stamps
  {
    const rD = tryRender("TabDraft", { ctx: CTX, ui: uiFor("draft", true), on: ON, state: baseState, onLeague: noop, mc: MCP }), tD = rD.ok ? visibleText(rD.html) : "";
    assert("PRV14-no-'1-of-the-N-are'-and-no-'by-1-points'", !/\b1 of the \d+ are\b/.test(tD) && !/\bby 1 points\b/.test(tD), (tD.match(/\d+ of the \d+ (is|are)[^.]*/) || [""])[0]);
    assert("PRV14-mutation-'1-of-the-5-are'-is-caught", /\b1 of the \d+ are\b/.test("1 of the 5 are against the two teams"), "");
  }
}

done();
