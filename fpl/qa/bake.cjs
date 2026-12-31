#!/usr/bin/env node
/*
 * qa/bake.cjs — the bake reproduces the reference block, and the block holds what the spec says
 * (v110 §5 A2 snapshot equality, A4 reconciliation, A5 free-transfer ledger, A6 transfer ledger,
 * A7 INTEL; §1.5 privacy).
 *
 *   node qa/bake.cjs
 *
 * WHAT IT PROVES
 *   A2  pipeline/bake.js, run on the frozen reference feeds with the reference block's own INTEL and
 *       no previous bake, reproduces reference/v109/app/data.json path for path. The kit reads its
 *       clock from Date.now(), so the suite pins the clock to the reference block's own asOf through
 *       a Node preload written at test time; the bake is not changed for it and NO path is excluded
 *       from the comparison. The only paths the port may add are the v111 additions the kit carries
 *       over v109 — delta, players[].press, draft.events[].tr, draft.activity, draft.waiverRuns — and
 *       they are named here so anything else that appears is a failure, not a surprise.
 *   A4  Every classic.recon row has rebuilt === reported, on the reference bake and on the committed
 *       repo block, and rebuilt is what the spec says — Σ(points × multiplier) − hit — recomputed here
 *       from the picks, so a bake that copied `reported` into `rebuilt` would fail.
 *   A5  classic.ftNext equals golden.classic.ftNext with ftSure true, the block's value is what the
 *       exported ledger function returns on the block's own weeks, and the rule itself is proved on
 *       synthetic histories: a wildcard or free-hit week keeps the count, an ordinary week adds one,
 *       the cap is 1 + max_extra_free_transfers, a hit week leaves 1 (v110 §4, Part N1).
 *   A6  The reference bake's classic.transfersLog equals the reference data's, and every entry carries
 *       the player in, the player out, the gameweek and the price paid; the points each has scored
 *       since are derived from the per-gameweek lines the same way the reference interface does it,
 *       and the buyer's figure is cross-checked against the published squads, a second source.
 *   A7  pipeline/intel.js: asOf is an ISO instant; every note and every source carries a date and fits the
 *       limits of the page that prints it, read from the page's code, and the chain stops at its first stage on one that does not (E-278); every
 *       odds row is [HOME, AWAY, h, d, a] with prices above 1, both clubs real and the pairing a real
 *       fixture of that gameweek; every start override has p in (0, 1] and a dated why; and the Draft
 *       horizon is READ from d_details.json's league.drafts (§7.12), proved by baking a feeds tree
 *       whose unfinished draft sits one gameweek later and watching the block follow it.
 *   Privacy  The serialised output holds no personal-name key and no short_name on any league entry.
 *
 * NO FROZEN LIVE VALUES (E-084, E-094)
 *   Every expectation is read from reference/v109/app/{data,golden}.json, from the feeds, or derived
 *   from the block under test. The synthetic ledger histories are rules of the game and are marked.
 *
 * MUTATIONS
 *   Each parity check is broken in a copy and must fail: a changed price, a recon row off by one, a
 *   "wildcard adds one" ledger, a transfer without its player in, a planted personal name, and a
 *   moved re-draft. A check that cannot fail reads as proof and proves nothing (E-070).
 */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const BAKE = path.join(ROOT, "pipeline", "bake.js");
const INTEL_JS = path.join(ROOT, "pipeline", "intel.js");
const REF_FEEDS = path.join(ROOT, "reference", "v109", "live");
const REF_DATA = path.join(ROOT, "reference", "v109", "app", "data.json");
const GOLDEN = path.join(ROOT, "reference", "v109", "app", "golden.json");
const REPO_BLOCK = path.join(ROOT, "data", "mc_data.json");

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log("PASS " + name); return true; }
  fail++; console.log("FAIL " + name + (detail ? " — " + detail : ""));
  return false;
};
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { return null; } };
const sha = (p) => { try { return require("crypto").createHash("sha1").update(fs.readFileSync(p)).digest("hex"); } catch (e) { return null; } };
const isIsoInstant = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/.test(s) && isFinite(Date.parse(s));
/* A date in prose: a day and a month name ("25 Sep", "10 October", "8 and 9 October"), or an ISO date. */
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*";
const hasDate = (s) => typeof s === "string" && (new RegExp("\\b\\d{1,2}\\s+" + MONTH + "\\b").test(s) || /\b\d{4}-\d{2}-\d{2}\b/.test(s));

/* ---------------------------------------------------------------- deep comparison, path for path */
function fmt(v) { const s = JSON.stringify(v); return s === undefined ? String(v) : (s.length > 60 ? s.slice(0, 57) + "..." : s); }
/* Every path the reference holds must be in `got` with the same value (→ diffs); every path `got`
   holds that the reference does not is reported separately (→ extra). */
function deepDiff(ref, got, at, diffs, extra) {
  const tr = ref === null ? "null" : Array.isArray(ref) ? "array" : typeof ref;
  const tg = got === null ? "null" : Array.isArray(got) ? "array" : typeof got;
  if (tr !== tg) { diffs.push({ path: at, ref: fmt(ref), got: fmt(got) }); return; }
  if (tr === "array") {
    if (ref.length !== got.length) diffs.push({ path: at + ".length", ref: ref.length, got: got.length });
    const n = Math.min(ref.length, got.length);
    for (let i = 0; i < n; i++) deepDiff(ref[i], got[i], at + "[" + i + "]", diffs, extra);
    for (let i = n; i < got.length; i++) extra.push(at + "[" + i + "]");
    return;
  }
  if (tr === "object") {
    for (const k of Object.keys(ref)) {
      if (!Object.prototype.hasOwnProperty.call(got, k)) { diffs.push({ path: at + "." + k, ref: fmt(ref[k]), got: "(absent)" }); continue; }
      deepDiff(ref[k], got[k], at + "." + k, diffs, extra);
    }
    for (const k of Object.keys(got)) if (!Object.prototype.hasOwnProperty.call(ref, k)) extra.push(at + "." + k);
    return;
  }
  if (!(ref === got || (Number.isNaN(ref) && Number.isNaN(got)))) diffs.push({ path: at, ref: fmt(ref), got: fmt(got) });
}
const compare = (ref, got) => { const diffs = [], extra = []; deepDiff(ref, got, "$", diffs, extra); return { diffs, extra }; };
/* players[12].press → players[*].press; draft.events.6.tr → draft.events.*.tr */
const shape = (p) => p.replace(/^\$\./, "").replace(/\[\d+\]/g, "[*]").replace(/\.\d+(?=\.|$)/g, ".*");
const firstTen = (diffs) => diffs.slice(0, 10).map((d) => d.path + " ref " + d.ref + " got " + d.got).join("\n       ");

/* ---------------------------------------------------------------- the privacy walk */
const NAME_KEYS = ["player_first_name", "player_last_name", "player_name"];
function privacyScan(doc) {
  const out = { nameKeys: [], initials: [] };
  (function walk(v, at) {
    if (v === null || typeof v !== "object") return;
    if (Array.isArray(v)) { v.forEach((x, i) => walk(x, at + "[" + i + "]")); return; }
    const keys = Object.keys(v);
    for (const k of keys) if (NAME_KEYS.indexOf(k) !== -1) out.nameKeys.push(at + "." + k);
    const entryLike = ["entry_id", "entry_name", "waiver_pick"].some((m) => keys.indexOf(m) !== -1);
    if (entryLike && keys.indexOf("short_name") !== -1) out.initials.push(at + ".short_name");
    for (const k of keys) walk(v[k], at + "." + k);
  })(doc, "$");
  return out;
}

/* ---------------------------------------------------------------- running the bake */
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "mc-bake-qa-"));
/* The clock preload: Date.now() and new Date() answer the pinned instant; everything else on Date is
   untouched. Written here so the bake needs no clock argument of its own. */
const CLOCK = path.join(TMP, "clock.cjs");
fs.writeFileSync(CLOCK, [
  '"use strict";',
  "const T = Date.parse(process.env.QA_NOW);",
  "if (!isFinite(T)) throw new Error('QA_NOW is not an instant: ' + process.env.QA_NOW);",
  "const R = Date;",
  "class Pinned extends R { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }",
  "globalThis.Date = Pinned;"
].join("\n"));
function runBake(args, opts) {
  const o = opts || {};
  const cwd = o.cwd || TMP;
  fs.mkdirSync(cwd, { recursive: true });
  const env = Object.assign({}, process.env, o.now ? { QA_NOW: o.now } : {});
  const nodeArgs = (o.now ? ["-r", CLOCK] : []).concat([BAKE], args);
  const r = spawnSync(process.execPath, nodeArgs, { cwd, env, encoding: "utf8", timeout: 90000 });
  return { status: r.status, stdout: r.stdout || "", stderr: r.stderr || "" };
}

/* ---------------------------------------------------------------- the checks */
const refData = readJson(REF_DATA), golden = readJson(GOLDEN);
const refBoot = readJson(path.join(REF_FEEDS, "bootstrap.json")), refDet = readJson(path.join(REF_FEEDS, "d_details.json"));
ok("the reference feeds, block and golden numbers are readable",
  !!refData && !!golden && !!golden.classic && !!refBoot && Array.isArray(refBoot.teams) && !!refDet && !!refDet.league,
  [!!refData, !!golden, !!refBoot, !!refDet].join(","));

let B = null;
try { B = require(BAKE); } catch (e) { B = { __err: e.message }; }
ok("pipeline/bake.js loads as a module and exports the ledger and the bake",
  B && typeof B.ftLedger === "function" && typeof B.bake === "function",
  B && B.__err ? B.__err.split("\n")[0] : "exports: " + Object.keys(B || {}).join(","));

let INTEL = null;
try { INTEL = require(INTEL_JS); } catch (e) { INTEL = null; }
ok("pipeline/intel.js exports the INTEL block",
  !!INTEL && typeof INTEL === "object" && ["asOf", "market5", "odds", "start", "notes", "sources"].every((k) => k in INTEL),
  INTEL ? "keys: " + Object.keys(INTEL).join(",") : "not loadable");

const refDataSha = sha(REF_DATA);
const repoBlockSha = sha(REPO_BLOCK);

/* ================================================================ A2 — snapshot equality */
let got = null, refLine = "";
{
  const runDir = path.join(TMP, "run"), outFile = path.join(TMP, "out", "ref_bake.json");
  const r = refData ? runBake(["--feeds", REF_FEEDS, "--intel", REF_DATA, "--prev", "none", "--out", outFile], { cwd: runDir, now: refData.asOf }) : { status: -1, stdout: "", stderr: "no reference block" };
  refLine = r.stdout.trim().split("\n").pop() || "";
  got = readJson(outFile);
  ok("A2 the bake runs on the reference feeds with the clock pinned to the reference asOf and prints its summary",
    r.status === 0 && !!got && /^baked /.test(refLine),
    "exit " + r.status + " · " + (r.stderr.trim().split("\n")[0] || refLine).slice(0, 160));
  ok("A2 the pinned clock took: the output's asOf is the reference block's own",
    !!got && !!refData && got.asOf === refData.asOf, got ? got.asOf + " vs " + (refData && refData.asOf) : "no output");

  const cmp = got && refData ? compare(refData, got) : { diffs: [{ path: "$", ref: "block", got: "(no output)" }], extra: [] };
  ok("A2 every path in reference/v109/app/data.json is reproduced — " + (cmp.diffs.length ? cmp.diffs.length + " differing" : "0 differing, 0 excluded"),
    cmp.diffs.length === 0, "first ten:\n       " + firstTen(cmp.diffs));

  const ADDED = ["delta", "gw.phases", "gw.overlays", "players[*].press", "draft.events.*.tr", "draft.activity", "draft.waiverRuns"];   // gw.phases: the game's months (15 Oct 2026); gw.overlays: its phases that are not months (4 Dec 2026, E-231)
  const extraShapes = [...new Set(cmp.extra.map(shape))].sort();
  ok("A2 the only paths the port adds are the v111 additions: " + ADDED.join(", "),
    got !== null && extraShapes.length === ADDED.length && ADDED.slice().sort().every((a, i) => a === extraShapes[i]),
    "added: " + extraShapes.join(", "));
  ok("A2 with --prev none the delta block is the empty one the kit writes when it has nothing to compare against",
    !!got && !!got.delta && got.delta.since === null && Array.isArray(got.delta.prices) && got.delta.prices.length === 0 && Array.isArray(got.delta.flags) && got.delta.flags.length === 0,
    got ? fmt(got.delta) : "no output");

  /* Mutation: the comparer must see a leaf. */
  if (got) {
    const copy = JSON.parse(JSON.stringify(got)); copy.players[0].pr = copy.players[0].pr + 1;
    const m = compare(refData, copy);
    ok("A2 mutation: one player's price changed in a copy is reported at its path, and nothing else moves",
      m.diffs.length === cmp.diffs.length + 1 && m.diffs.some((d) => d.path === "$.players[0].pr"), firstTen(m.diffs) || "nothing reported");
  }

  /* The bake writes nothing but --out: the run directory stays empty, no ../app/data.json appears,
     and neither the reference block nor the committed repo block changed. */
  const runFiles = fs.existsSync(runDir) ? fs.readdirSync(runDir) : ["(missing)"];
  const strayApp = fs.existsSync(path.join(TMP, "app", "data.json"));
  ok("A2 the bake wrote nothing outside --out: run directory empty, no ../app/data.json, reference and repo blocks untouched",
    runFiles.length === 0 && !strayApp && sha(REF_DATA) === refDataSha && sha(REPO_BLOCK) === repoBlockSha,
    "run dir: [" + runFiles.join(",") + "] stray app/data.json: " + strayApp + " ref changed: " + (sha(REF_DATA) !== refDataSha) + " repo changed: " + (sha(REPO_BLOCK) !== repoBlockSha));
}

/* ================================================================ A4 — reconciliation */
const repo = readJson(REPO_BLOCK);
ok("A4 the committed repo block data/mc_data.json exists and parses",
  !!repo && !!repo.classic && Array.isArray(repo.classic.recon) && Array.isArray(repo.classic.gws), repo ? "keys: " + Object.keys(repo).join(",") : "missing or unparseable");

/* A9 (15 Oct 2026) — the game's months. gw.phases is read from bootstrap-static and never typed: on the committed block
   the months tile gameweeks 1 to the last event in order, each named, with no gap and no overlap, and "Overall" (the
   season) is not one of them; the plan is scored by gameweek, by month and by season from these. */
{
  const tiles = (ph, last) => {
    if (!Array.isArray(ph) || !ph.length) return "no months";
    let at = 1;
    for (const x of ph) {
      if (!x || typeof x.name !== "string" || !x.name || x.name === "Overall") return "bad month " + JSON.stringify(x);
      if (x.start !== at || !(x.stop >= x.start)) return "gap or overlap at " + JSON.stringify(x) + " (expected start " + at + ")";
      at = x.stop + 1;
    }
    return at - 1 === last ? "" : "the months end at GW" + (at - 1) + ", the season at GW" + last;
  };
  const lastEv = repo && repo.gw && Array.isArray(repo.gw.events) ? repo.gw.events.length : 0;
  const why = repo && repo.gw ? tiles(repo.gw.phases, lastEv) : "no gw block";
  ok("A9 the committed block's months (gw.phases) tile GW1–" + lastEv + " in order, named, without gap or overlap, Overall left out",
    why === "", why || (repo.gw.phases.map((x) => x.name + " " + x.start + "–" + x.stop).join(", ")));
  const bootPath = path.join(ROOT, "pipeline", "feeds", "bootstrap.json");
  const boot = fs.existsSync(bootPath) ? readJson(bootPath) : null;
  /* (4 Dec 2026, ERRORS.md E-231) The game added a phase that is not a month ("Festive Fixtures", GW16 to 19, across
     December and January). The rule above is unchanged: gw.phases are months and tile the season. What is new is where the
     rest goes: every other phase of the feed is carried in gw.overlays, so nothing the game publishes is dropped and
     nothing that is not a month is read as one. */
  const key = (x) => x.name + ":" + x.start + "-" + x.stop;
  const overlays = repo && repo.gw ? repo.gw.overlays : null;
  ok("A9 the block carries gw.overlays, an array of named phases with whole gameweeks, none of them a month of the block",
    Array.isArray(overlays) && overlays.every((x) => x && typeof x.name === "string" && x.name && x.name !== "Overall" && Number.isInteger(x.start) && Number.isInteger(x.stop) && x.stop >= x.start)
      && overlays.every((x) => !(repo.gw.phases || []).some((m) => key(m) === key(x))),
    Array.isArray(overlays) ? (overlays.map(key).join(", ") || "none") : "gw.overlays is " + JSON.stringify(overlays));
  const { splitPhases } = require(path.join(ROOT, "pipeline", "bake.js"));
  const FEED = [{ id: 2, name: "August", start: 1, stop: 2 }, { id: 3, name: "September", start: 3, stop: 5 }, { id: 4, name: "Winter", start: 6, stop: 8 }, { id: 5, name: "Cup Weeks", start: 4, stop: 6 }];
  const sp = splitPhases(FEED, 8), spLow = splitPhases([{ id: 1, name: "Decoy", start: 6, stop: 7 }].concat(FEED), 8), spNone = splitPhases(FEED.filter((x) => x.name !== "September"), 8);
  const spWide = splitPhases([{ id: 1, name: "Autumn Run", start: 3, stop: 8 }].concat(FEED), 8);   // listed first and spanning two whole months: with the lower id tried first it would replace them
  ok("A9 splitPhases: the months are the one chain that tiles the season, a phase lying across two of them is an overlay, a phase that starts on a month's gameweek but leads nowhere is an overlay too, so is one listed first that spans two whole months, and with no chain nothing is guessed (all come back as months, for the tiling check to refuse)",
    sp.months.map((x) => x.name).join() === "August,September,Winter" && sp.overlays.map((x) => x.name).join() === "Cup Weeks" && tiles(sp.months, 8) === ""
      && spLow.months.map((x) => x.name).join() === "August,September,Winter" && spLow.overlays.map((x) => x.name).sort().join() === "Cup Weeks,Decoy"
      && spWide.months.map((x) => x.name).join() === "August,September,Winter" && spWide.overlays.map((x) => x.name).sort().join() === "Autumn Run,Cup Weeks"
      && spNone.overlays.length === 0 && spNone.months.length === 3 && tiles(spNone.months, 8) !== "",
    "months " + sp.months.map((x) => x.name).join() + " · overlays " + sp.overlays.map((x) => x.name).join() + " · with a dead-end decoy " + spLow.overlays.map((x) => x.name).join() + " · no chain: " + tiles(spNone.months, 8));
  ok("A9 mutation: a bake that leaves the overlay among the months turns the tiling check red",
    tiles(FEED, 8) !== "" && tiles(sp.months, 8) === "", "an unsplit list: " + (tiles(FEED, 8) || "passed"));
  if (boot && Array.isArray(boot.phases)) {
    const feed = boot.phases.filter((x) => x.name !== "Overall").map((x) => ({ id: x.id, name: x.name, start: x.start_event, stop: x.stop_event }));
    const fs2 = splitPhases(feed, lastEv);
    const sameMonths = fs2.months.map(key).join(",") === (repo.gw.phases || []).map(key).join(",");
    const sameOver = fs2.overlays.map(key).join(",") === (overlays || []).map(key).join(",");
    const all = (repo.gw.phases || []).concat(overlays || []).map(key).sort().join(","), want = feed.map(key).sort().join(",");
    ok("A9 the months and the overlays are the feed's own, name for name and gameweek for gameweek, and between them every phase of the feed but Overall is carried (pipeline/feeds/bootstrap.json)",
      sameMonths && sameOver && all === want, "feed " + want + " · block months " + (repo.gw.phases || []).map(key).join(",") + " · overlays " + (overlays || []).map(key).join(","));
    const dropped = (repo.gw.phases || []).concat((overlays || []).slice(1)).map(key).sort().join(",");
    ok("A9 mutation: a block that drops one of the feed's phases, or files a month under the overlays, no longer matches the feed",
      (!(overlays || []).length || dropped !== want) && (repo.gw.phases || []).slice(1).concat(overlays || []).map(key).sort().join(",") !== want
        && fs2.months.slice(1).map(key).join(",") !== (repo.gw.phases || []).map(key).join(","),
      (overlays || []).length ? "one overlay dropped: " + (dropped !== want ? "caught" : "missed") : "no overlay in this feed; a dropped month is caught");
  } else ok("A9 the feeds are absent here, so the months are checked against the block alone (a clean checkout has no pipeline/feeds)", true, "no pipeline/feeds/bootstrap.json");
}

/* Σ(points × multiplier) − hit, recomputed here from the picks. */
const rebuild = (g) => g.picks.reduce((a, k) => a + (k.pts || 0) * k.mult, 0) - (g.hit || 0);
function reconCheck(label, block) {
  if (!block) { ok("A4 " + label + ": every recon row has rebuilt === reported", false, "no block"); return; }
  const rows = block.classic.recon, gws = block.classic.gws;
  const bad = rows.filter((r) => r.rebuilt !== r.reported);
  ok("A4 " + label + ": every recon row has rebuilt === reported — " + (rows.length - bad.length) + " of " + rows.length + ", one per published gameweek (" + gws.length + ")",
    rows.length > 0 && rows.length === gws.length && bad.length === 0, JSON.stringify(bad));
  const notRebuilt = rows.filter((r) => { const g = gws.find((x) => x.gw === r.gw); return !g || rebuild(g) !== r.rebuilt; });
  ok("A4 " + label + ": rebuilt is Σ(points × multiplier) − hit recomputed from the picks, not a copy of reported",
    notRebuilt.length === 0, JSON.stringify(notRebuilt));
}
reconCheck("reference bake", got);
reconCheck("repo block", repo);
if (got) {
  const copy = JSON.parse(JSON.stringify(got)); copy.classic.recon[0].rebuilt += 1;
  ok("A4 mutation: a recon row moved by one point stops matching",
    copy.classic.recon.some((r) => r.rebuilt !== r.reported), "the mutated row still matched");
  /* The mutation that matters is at the feed. On data that reconciles, a bake that copied `reported`
     into `rebuilt` is indistinguishable from one that computed it, so the official total of the last
     published gameweek is moved by one point in a copy of the feeds: the block must then carry the
     mismatch — reported follows the feed, rebuilt stays what the picks add up to — and the gate must
     refuse that block. This is what "the gate fails if any gameweek mismatches" means. */
  const lastPicks = fs.readdirSync(REF_FEEDS).filter((f) => /^picks\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5))).pop();
  const feeds3 = path.join(TMP, "feeds_offbyone"); fs.mkdirSync(feeds3, { recursive: true });
  for (const f of fs.readdirSync(REF_FEEDS)) if (f !== lastPicks) fs.symlinkSync(path.join(REF_FEEDS, f), path.join(feeds3, f));
  const pk = readJson(path.join(REF_FEEDS, lastPicks)); pk.entry_history.points += 1;
  fs.writeFileSync(path.join(feeds3, lastPicks), JSON.stringify(pk));
  const out3 = path.join(TMP, "out", "offbyone.json");
  const r3 = runBake(["--feeds", feeds3, "--intel", REF_DATA, "--prev", "none", "--out", out3], { cwd: path.join(TMP, "run3"), now: refData.asOf });
  const off = readJson(out3);
  const gwN = parseInt(lastPicks.slice(5));
  const row = off && off.classic.recon.find((r) => r.gw === gwN), refRow = got.classic.recon.find((r) => r.gw === gwN);
  ok("A4 mutation at the feed: an official total one point off makes the bake's recon row mismatch — reported follows the feed, rebuilt stays the picks' sum — so the gate would refuse the block",
    r3.status === 0 && !!row && !!refRow && row.reported === refRow.reported + 1 && row.rebuilt === refRow.rebuilt && row.rebuilt !== row.reported,
    "exit " + r3.status + " row " + (row ? fmt(row) : "none") + " reference row " + (refRow ? fmt(refRow) : "none") + " " + r3.stderr.trim().split("\n")[0]);
}

/* ================================================================ A5 — free-transfer ledger */
ok("A5 reference bake: classic.ftNext equals golden.classic.ftNext and ftSure is true",
  !!got && !!golden && got.classic.ftNext === golden.classic.ftNext && got.classic.ftSure === true,
  got ? "ftNext " + got.classic.ftNext + " (golden " + (golden && golden.classic.ftNext) + ") ftSure " + got.classic.ftSure : "no output");
if (B && typeof B.ftLedger === "function") {
  const same = (block) => { const L = B.ftLedger(block.classic.gws, block.gw.next, block.classic.maxFt); return L.ft === block.classic.ftNext && L.ftSure === block.classic.ftSure; };
  ok("A5 the block's ftNext is what the exported ftLedger returns on the block's own weeks (reference bake and repo block)",
    !!got && same(got) && !!repo && same(repo), (got ? "ref ok " + same(got) : "no ref") + (repo ? " · repo ok " + same(repo) : " · no repo block"));
  ok("A5 repo block: ftNext sits inside [1, maxFt] and maxFt is 1 + max_extra_free_transfers read from the block's rules",
    !!repo && repo.classic.ftNext >= 1 && repo.classic.ftNext <= repo.rules.maxFt && repo.classic.maxFt === repo.rules.maxFt,
    repo ? "ftNext " + repo.classic.ftNext + " maxFt " + repo.classic.maxFt : "no repo block");

  /* The rule itself, on synthetic histories (v110 §4 Classic; Fantasy Football Scout, 20 Jul 2026).
     frozen-ok: a rule of the game, not a live value — these weeks are built here, not read from a feed. */
  const W = (gw, tx, chip, hit) => ({ gw, tx, chip: chip || null, hit: hit || 0 });
  const CAP = 5;                                     // 1 + max_extra_free_transfers of 4, the game's own cap
  const plain = [W(2, 0), W(3, 0)];                  // nothing spent: 1 → 2 → 3 in hand for GW4
  const wc = [W(2, 0), W(3, 8, "wildcard")];         // a wildcard week keeps the count exactly: 2 stays 2
  const fh = [W(2, 0), W(3, 6, "freehit")];          // a free-hit week likewise
  const hit = [W(2, 2, null, 4)];                    // 1 in hand, 2 made, one hit: 1 used → 1 in hand again
  const many = [W(2, 0), W(3, 0), W(4, 0), W(5, 0), W(6, 0), W(7, 0)];   // 1 + 6 arrivals, capped
  const at = (h, next) => B.ftLedger(h, next, CAP).ft;
  ok("A5 rule: an ordinary week with no transfer adds one (1 → 2 → 3)", at(plain, 4) === 3, "got " + at(plain, 4));
  ok("A5 rule: a wildcard week keeps the count exactly as it was, nothing spent and nothing added", at(wc, 4) === at(plain.slice(0, 1), 3) && at(wc, 4) === 2, "got " + at(wc, 4) + ", expected the count going in, 2");
  ok("A5 rule: a free-hit week keeps the count exactly as it was", at(fh, 4) === 2, "got " + at(fh, 4));
  ok("A5 rule: a hit week leaves 1 (one free used, the paid-for one does not count)", at(hit, 3) === 1, "got " + at(hit, 3));
  ok("A5 rule: the cap is 1 + max_extra_free_transfers", at(many, 8) === CAP && B.ftLedger(many, 8, 3).ft === 3, "got " + at(many, 8) + " at cap 5, " + B.ftLedger(many, 8, 3).ft + " at cap 3");
  ok("A5 rule: ftSure is false until the gameweek in play has published its picks",
    B.ftLedger([W(2, 0)], 4, CAP).ftSure === false && B.ftLedger([W(2, 0), W(3, 0)], 4, CAP).ftSure === true,
    JSON.stringify([B.ftLedger([W(2, 0)], 4, CAP), B.ftLedger([W(2, 0), W(3, 0)], 4, CAP)]));
  /* Mutation: the §7.5 defect — a wildcard week ADDING one — must disagree with the ledger. */
  const wcAdds = (h, next) => { let ft = 1; for (let g = 2; g < next; g++) { const w = h.find((x) => x.gw === g); const chip = w && (w.chip === "wildcard" || w.chip === "freehit"); ft = chip ? Math.min(CAP, ft + 1) : Math.min(CAP, ft - (w ? Math.min(ft, w.tx || 0) : 0) + 1); } return ft; };
  ok("A5 mutation: a ledger where the wildcard week adds one disagrees with ftLedger on the wildcard history (§7.5 is what this test catches)",
    wcAdds(wc, 4) !== at(wc, 4) && wcAdds(plain, 4) === at(plain, 4), "mutant " + wcAdds(wc, 4) + " vs ledger " + at(wc, 4));
} else {
  for (let i = 0; i < 9; i++) ok("A5 ledger check " + (i + 1) + " (needs pipeline/bake.js to export ftLedger)", false, "no ftLedger");
}

/* ================================================================ A5b — the fifteen he owns after a Free Hit week (E-245) */
/* A Free Hit week's fifteen is for that week only: after it the squad and the bank go back to what they were at the
   deadline before it, and a transfer made in that week buys nothing he keeps. Until 16 Dec 2026 the bake priced the
   latest published week's fifteen whatever its chip, so after the GW15 Free Hit classic.sell listed thirteen players he
   no longer owned and none of the thirteen he did. The rule is held on synthetic weeks in every run (frozen-ok: built
   here, not read from a feed), and on the repo block in whichever state it is in. */
if (B && typeof B.heldWeek === "function" && typeof B.paidPrices === "function") {
  const P = (ids) => ids.map((id, i) => ({ id, pos: i + 1 }));
  const G = (gw, ids, chip) => ({ gw, chip: chip || null, picks: P(ids) });
  const T = (event, time, inn, cost) => ({ event, time, element_in: inn, element_in_cost: cost });
  const own = [1, 2, 3], fhIds = [7, 8, 9], next = [1, 2, 4];
  const plainW = [G(1, own), G(2, own)], afterFh = [G(1, own), G(2, own), G(3, fhIds, "freehit")], afterWc = [G(1, own), G(2, own), G(3, fhIds, "wildcard")];
  const twice = afterFh.concat([G(4, [10, 11, 12], "freehit")]), afterBb = [G(1, own), G(2, own, "bboost")];
  const weekAfter = afterFh.concat([G(4, next)]);                       // the week after the week after: an ordinary week published behind the Free Hit week
  const holed = [G(1, own), G(3, fhIds, "freehit")];                    // the week behind the Free Hit week is missing from the feeds
  // player 2 was bought in GW2 for 50; in the GW3 Free Hit he was "bought" again for 99 and player 7 for 60; player 4 was bought in GW4 for 70
  const log = [T(2, "2026-09-01T10:00:00Z", 2, 50), T(3, "2026-09-08T10:00:00Z", 7, 60), T(3, "2026-09-08T10:00:01Z", 2, 99), T(4, "2026-09-15T10:00:00Z", 4, 70)];
  /* the rule, as one function of the bake module, so the mutation checks below run it on altered copies of pipeline/bake.js */
  const heldRule = (M) => { const hw = (w) => { const h = M.heldWeek(w); return h ? h.gw : null; };
    const got = { plain: hw(plainW), afterFreeHit: hw(afterFh), twoInARow: hw(twice), weekAfter: hw(weekAfter), afterWildcard: hw(afterWc), afterBenchBoost: hw(afterBb), onlyAFreeHit: hw([G(1, fhIds, "freehit")]), weekBehindMissing: hw(holed), none: hw([]) };
    return { ok: got.plain === 2 && got.afterFreeHit === 2 && got.twoInARow === 2 && got.weekAfter === 4 && got.afterWildcard === 3 && got.afterBenchBoost === 2 && got.onlyAFreeHit === null && got.weekBehindMissing === null && got.none === null, got }; };
  const paidRule = (M) => { const fh = M.paidPrices(log, weekAfter), wc = M.paidPrices(log, afterWc.concat([G(4, next)]));
    return { ok: fh[2] === 50 && fh[7] === undefined && fh[4] === 70 && wc[2] === 99 && wc[7] === 60 && wc[4] === 70, got: { afterFreeHit: fh, afterWildcard: wc } }; };
  const hr = heldRule(B), pr = paidRule(B);
  ok("A5b rule: the held week is the latest published week that is not a Free Hit week, reached week by week (an ordinary, wildcard or Bench Boost week is its own; a week missing behind a Free Hit week is never skipped over)",
    hr.ok, JSON.stringify(hr.got));
  ok("A5b rule: a transfer made in a Free Hit week sets no purchase price; one made in a wildcard week, or in the week after a Free Hit, does",
    pr.ok, JSON.stringify(pr.got));
  /* Mutations on the code itself (E-237: a mutation that the rule cannot tell from the real code proves nothing). Each is
     pipeline/bake.js with one line changed, loaded as its own module, and must fail the rule the real module passes. */
  const bakeWith = (anchor, to) => { const file = path.join(ROOT, "pipeline", "bake.js"), src = fs.readFileSync(file, "utf8");
    if (src.split(anchor).length !== 2) return { err: "the anchor is not in pipeline/bake.js exactly once: " + anchor };
    const Mod = require("module"), m = new Mod(file + ".mutant", null); m.filename = file; m.paths = Mod._nodeModulePaths(path.dirname(file));
    try { m._compile(src.replace(anchor, to), file); } catch (e) { return { err: "the mutant did not load: " + e.message }; }
    return { M: m.exports }; };
  const mHeld = bakeWith('while (w && w.chip === "freehit") {', "while (false) {"), mPaid = bakeWith("if (!fh.has(t.event)) paid[t.element_in]", "if (true) paid[t.element_in]");
  ok("A5b mutation: a bake whose held week is the latest week whatever its chip fails the held-week rule the real bake passes",
    !mHeld.err && hr.ok && heldRule(mHeld.M).ok === false, mHeld.err || "mutant " + JSON.stringify(heldRule(mHeld.M).got));
  ok("A5b mutation: a bake that lets a Free Hit week's transfers set purchase prices fails the price rule the real bake passes",
    !mPaid.err && pr.ok && paidRule(mPaid.M).ok === false, mPaid.err || "mutant " + JSON.stringify(paidRule(mPaid.M).got));
  if (repo) {
    const gws = repo.classic.gws, last = gws[gws.length - 1], held = B.heldWeek(gws), keys = Object.keys(repo.classic.sell).map(Number).sort((a, b) => a - b);
    const heldIds = held ? held.picks.map((k) => k.id).sort((a, b) => a - b) : [];
    const afterFreeHit = last.chip === "freehit";
    ok("A5b repo block: classic.sell prices exactly the fifteen he owns" + (afterFreeHit ? " (GW" + (held ? held.gw : "?") + "'s, the week he went back to after the GW" + last.gw + " Free Hit)" : " (the latest published week's)"),
      !!held && held.chip !== "freehit" && keys.join(",") === heldIds.join(",") && (afterFreeHit ? held.gw < last.gw : held.gw === last.gw),
      "sell lists " + keys.length + " players · held week GW" + (held ? held.gw : "none") + " · latest published GW" + last.gw + " chip " + (last.chip || "none"));
    const fhW = new Set(gws.filter((g) => g.chip === "freehit").map((g) => g.gw));
    const lastBuy = (id) => { const t = repo.classic.transfersLog.filter((x) => x.in === id && !fhW.has(x.gw)).sort((a, c) => String(a.at).localeCompare(String(c.at))).pop(); return t ? t.inCost : null; };
    const wrong = keys.filter((id) => { const want = lastBuy(id); return want != null && Math.abs(repo.classic.sell[id].paid - want) > 1e-9; });
    const fhBuys = repo.classic.transfersLog.filter((x) => fhW.has(x.gw)).length;
    ok("A5b repo block: every bought player's price paid is his latest purchase outside a Free Hit week" + (fhBuys ? " (" + fhBuys + " Free Hit transfers in the log price nobody)" : ""),
      wrong.length === 0 && keys.every((id) => { const c = repo.classic.sell[id]; return c.sell <= c.now + 1e-9 && (c.now <= c.paid + 1e-9 ? Math.abs(c.sell - c.now) < 1e-9 : c.sell >= c.paid - 1e-9); }),
      wrong.length ? "wrong: " + wrong.join(",") : keys.length + " prices checked");
  } else ok("A5b repo block (needs data/mc_data.json)", false, "no repo block");
} else {
  for (let i = 0; i < 6; i++) ok("A5b held-week check " + (i + 1) + " (needs pipeline/bake.js to export heldWeek and paidPrices)", false, "no heldWeek");
}

/* ================================================================ A6 — transfer ledger */
ok("A6 the reference bake's classic.transfersLog equals the reference data's, and it is not empty",
  !!got && !!refData && refData.classic.transfersLog.length > 0 && compare(refData.classic.transfersLog, got.classic.transfersLog).diffs.length === 0,
  got ? fmt(got.classic.transfersLog) : "no output");
/* Points since, the way the reference interface derives them: Σ h[g][1] for g from the transfer's
   gameweek to the last finished one. The buyer's figure is cross-checked against the published
   squads, which come from a different part of the feeds. */
function ledgerRows(block) {
  const P = {}; block.players.forEach((p) => { P[p.id] = p; });
  const last = block.gw.lastDone;
  return block.classic.transfersLog.map((t) => {
    const hi = (P[t.in] && P[t.in].h) || {}, ho = (P[t.out] && P[t.out].h) || {};
    let pi = 0, po = 0; for (let g = t.gw; g <= last; g++) { pi += hi[g] ? hi[g][1] : 0; po += ho[g] ? ho[g][1] : 0; }
    /* (4 Dec 2026, E-231) The cross-check against the published squads runs over the gameweeks the buyer was in the squad and
       the game has finished: from the transfer's own gameweek to the one before he was next sold, or the last finished one.
       Two things broke the older form (every pick from the transfer's gameweek on, against his history to the last finished
       one) in the same week. A refresh made between a deadline and the game marking that gameweek finished carries its live
       picks, which the history side does not count yet. And a buyer who is later sold goes on scoring in his history after he
       has left the picks: van Ewijk, bought in GW7 and sold in GW13, had 14 points since against 5 while held. `pi`, the
       points since that the interface shows, is unchanged and still runs to the last finished gameweek. */
    // a Free Hit gameweek's picks are the one-week squad: a held buyer is out of them and still scores in his history, so that week is left out of both sides
    const fhWeek = {}; block.classic.gws.forEach((g) => { if (g.chip === "freehit") fhWeek[g.gw] = true; });
    /* (22 Dec 2026, E-263) A Free Hit signing is his for that week alone: he is compared on that week's one-week squad and on no later week. A player
       sold in a Free Hit week is back the week after, so that sale ends no hold; inside the week itself it does. Until GW16 closed no finished week had
       followed the Free Hit, and the nine GW15 signings who scored in GW16 then read as still held. */
    const one = fhWeek[t.gw] === true, counts = (g) => (one ? g === t.gw : !fhWeek[g]);
    const log = block.classic.transfersLog, sold = log.filter((x) => x.out === t.in && ((x.gw > t.gw && !fhWeek[x.gw]) || (x.gw === t.gw && String(x.at) > String(t.at)))).sort((a, b) => a.gw - b.gw)[0];
    const end = Math.min(last, sold ? sold.gw - 1 : last, one ? t.gw : last);
    let piHeld = 0; for (let g = t.gw; g <= end; g++) if (counts(g)) piHeld += hi[g] ? hi[g][1] : 0;
    const fromPicks = block.classic.gws.filter((g) => g.gw >= t.gw && g.gw <= end && counts(g.gw)).reduce((a, g) => { const k = g.picks.find((x) => x.id === t.in); return a + (k ? (k.pts || 0) : 0); }, 0);
    const shape = Number.isInteger(t.in) && Number.isInteger(t.out) && Number.isInteger(t.gw) && typeof t.inCost === "number" && typeof t.outCost === "number" && typeof t.at === "string";
    return { gw: t.gw, in: t.in, out: t.out, paid: t.inCost, pi, po, piHeld, heldTo: end, fromPicks, shape, known: !!P[t.in] && !!P[t.out] };
  });
}
function ledgerCheck(label, block) {
  if (!block) { ok("A6 " + label + ": every entry carries in, out, gw, the price paid and the points since", false, "no block"); return; }
  const rows = ledgerRows(block);
  const bad = rows.filter((r) => !r.shape || !r.known || r.piHeld !== r.fromPicks);
  ok("A6 " + label + ": every entry carries in, out, gw, the price paid, and the points since (in " + rows.map((r) => r.pi).join(",") + " · out " + rows.map((r) => r.po).join(",") + "); the buyer's points while held (" + rows.map((r) => r.piHeld).join(",") + ") agree with the published squads",
    rows.length > 0 && bad.length === 0, JSON.stringify(bad));
}
ledgerCheck("reference bake", got);
ledgerCheck("repo block", repo);
if (repo && repo.classic.transfersLog.length) {
  /* E-231: the two sides are compared inside the finished gameweeks only. One point planted on a buyer's pick in a finished
     gameweek is still caught; the same block one gameweek earlier (the game not yet marking its last gameweek finished, the
     picks carrying its live points) still agrees, which is the state the check failed on by construction on 4 Dec 2026. */
  const off = (rows) => rows.filter((r) => r.piHeld !== r.fromPicks).length;
  const t = repo.classic.transfersLog.find((x) => x.gw <= repo.gw.lastDone && repo.classic.gws.some((g) => g.gw === x.gw && g.picks.some((k) => k.id === x.in)));
  const planted = JSON.parse(JSON.stringify(repo));
  if (t) { const g = planted.classic.gws.find((w) => w.gw === t.gw); g.picks.find((k) => k.id === t.in).pts = (g.picks.find((k) => k.id === t.in).pts || 0) + 1; }
  const early = JSON.parse(JSON.stringify(repo)); early.gw.lastDone = repo.gw.lastDone - 1;
  // a buyer later sold: his history after the sale must not be counted against the picks he is no longer in
  const resold = ledgerRows(repo).filter((r) => r.heldTo < repo.gw.lastDone && r.pi !== r.piHeld);
  // a Free Hit week: the buyer taken out of one finished week's picks. Marked as a Free Hit week the check still agrees; not marked, it does not.
  // The week is one with no move of its own and is not the block's Free Hit week: marking a week of real moves would turn them into one-week moves (E-263).
  const isFh = (g) => repo.classic.gws.some((w) => w.gw === g && w.chip === "freehit"), quiet = (w) => w.chip !== "freehit" && !repo.classic.transfersLog.some((y) => y.gw === w.gw);
  const fhT = repo.classic.transfersLog.filter((x) => !isFh(x.gw)).map((x) => ({ x, g: repo.classic.gws.find((w) => w.gw > x.gw && w.gw <= repo.gw.lastDone && quiet(w) && w.picks.some((k) => k.id === x.in && (k.pts || 0) !== 0) && !repo.classic.transfersLog.some((y) => y.out === x.in && y.gw <= w.gw && y.gw > x.gw)) })).filter((z) => z.g)[0];
  const fhOn = JSON.parse(JSON.stringify(repo)), fhOff = JSON.parse(JSON.stringify(repo));
  if (fhT) [fhOn, fhOff].forEach((blk, i) => { const w = blk.classic.gws.find((y) => y.gw === fhT.g.gw); w.picks = w.picks.filter((k) => k.id !== fhT.x.in); if (i === 0) w.chip = "freehit"; });
  ok("A6 mutation: a held buyer taken out of one finished week's picks agrees when that week is marked a Free Hit week and disagrees when it is not" + (fhT ? " (GW" + fhT.g.gw + ")" : " (no held buyer has scored in a later finished week to try it on)"),
    !fhT || (off(ledgerRows(fhOn)) === 0 && off(ledgerRows(fhOff)) === 1), fhT ? "marked " + off(ledgerRows(fhOn)) + " off · not marked " + off(ledgerRows(fhOff)) + " off" : "");
  /* E-263: a Free Hit move planted in a quiet finished week that has a finished week after it, built from the block: a buyer he holds through it (B) goes
     out for a player he does not own (X), for that week. B stays held past it, X is held in that week alone, and both agree with the picks. The same plant
     without the chip's mark is an ordinary move, which the picks of the week after contradict; and a point on X's pick in the Free Hit week is caught. */
  const H = (id, g) => { const p = repo.players.find((q) => q.id === id), h = p && p.h && p.h[g]; return h ? h[1] || 0 : 0; };
  let plant = null;
  repo.classic.gws.forEach((w) => {
    const w2 = repo.classic.gws.find((v) => v.gw === w.gw + 1);
    if (plant || !quiet(w) || !w2 || w2.chip === "freehit" || w2.gw > repo.gw.lastDone) return;
    const buy = repo.classic.transfersLog.find((x) => !isFh(x.gw) && x.gw < w.gw && [w, w2].every((v) => v.picks.some((k) => k.id === x.in)) && H(x.in, w2.gw) !== 0 && !repo.classic.transfersLog.some((y) => y.out === x.in && y.gw > x.gw && y.gw <= w2.gw));
    const X = repo.players.find((p) => H(p.id, w.gw) !== 0 && H(p.id, w2.gw) !== 0 && !repo.classic.gws.some((v) => v.picks.some((k) => k.id === p.id)));
    if (buy && X) plant = { w: w.gw, B: buy, X: X.id };
  });
  const withPlant = (chip, extra) => { const c = JSON.parse(JSON.stringify(repo)), w = c.classic.gws.find((v) => v.gw === plant.w), k = w.picks.find((q) => q.id === plant.B.in);
    k.id = plant.X; k.pts = H(plant.X, plant.w) + (extra || 0); w.chip = chip; c.classic.transfersLog.push({ gw: plant.w, in: plant.X, out: plant.B.in, inCost: 5, outCost: 5, at: "2026-01-01T00:00:00Z" }); return ledgerRows(c); };
  const rowOf = (rows, id, g) => rows.find((r) => r.in === id && r.gw === g);
  const pOn = plant ? withPlant("freehit") : null, pOff = plant ? withPlant(w0(plant.w)) : null, pPt = plant ? withPlant("freehit", 1) : null;
  function w0(g) { return repo.classic.gws.find((v) => v.gw === g).chip; }
  const own = ledgerRows(repo).filter((r) => isFh(r.gw));
  ok("A6 mutation: a Free Hit signing is compared on that week's squad alone and the player he replaced stays held past it; the same move without the chip's mark, or with one point on his pick, is caught" + (plant ? " (planted in GW" + plant.w + ")" : " (no quiet finished week to plant one in)") + "; the block's own Free Hit signings agree on their week (" + own.length + ")",
    own.every((r) => r.heldTo <= r.gw && r.piHeld === r.fromPicks) && (!plant || (off(pOn) === 0 && rowOf(pOn, plant.X, plant.w).heldTo === plant.w && rowOf(pOn, plant.X, plant.w).piHeld !== 0 && rowOf(pOn, plant.B.in, plant.B.gw).heldTo > plant.w && off(pOff) > 0 && off(pPt) === 1)),
    plant ? "with the mark " + off(pOn) + " off · without it " + off(pOff) + " off · a point on his pick " + off(pPt) + " off" : "");
  ok("A6 mutation: one point planted on a buyer's pick in the gameweek he was bought no longer agrees with his history; the block read one gameweek earlier (its last gameweek live, not finished) still agrees; and a buyer sold since is checked on the weeks he was held (" + (resold.length ? resold.length + " such, whose points since differ from his points while held, so the older comparison fails on him" : "none in this block has scored since leaving") + ")",
    !!t && off(ledgerRows(repo)) === 0 && off(ledgerRows(planted)) === 1 && off(ledgerRows(early)) === 0 && resold.every((r) => r.pi !== r.fromPicks && r.piHeld === r.fromPicks),
    t ? "planted " + off(ledgerRows(planted)) + " off · one gameweek earlier " + off(ledgerRows(early)) + " off" : "no transfer inside the finished gameweeks to plant on");
}
if (got) {
  const copy = JSON.parse(JSON.stringify(got)); delete copy.classic.transfersLog[0].in;
  const shapeOk = copy.classic.transfersLog.every((t) => Number.isInteger(t.in));
  ok("A6 mutation: a transfer stripped of its player in fails the shape check", !shapeOk, "the entry without `in` passed");
}

/* ================================================================ A7 — INTEL */
const teamsOf = (block) => new Set((block ? block.teams : refBoot.teams).map((t) => t.s || t.short_name));
if (INTEL) {
  ok("A7 intel.asOf is an ISO instant", isIsoInstant(INTEL.asOf), String(INTEL.asOf));
  const undatedNotes = (INTEL.notes || []).filter((n) => !hasDate(n));
  const undatedSources = (INTEL.sources || []).filter((s) => !hasDate(s));
  ok("A7 every note carries a date (" + (INTEL.notes || []).length + " notes) and every source carries a date (" + (INTEL.sources || []).length + " sources)",
    (INTEL.notes || []).length > 0 && (INTEL.sources || []).length > 0 && undatedNotes.length === 0 && undatedSources.length === 0,
    "undated notes: " + undatedNotes.map((n) => JSON.stringify(n.slice(0, 70))).join(" · ") + " undated sources: " + undatedSources.map((s) => JSON.stringify(s.slice(0, 70))).join(" · "));
  /* E-263 (22 Dec 2026): the Lab tab prints a source to 400 characters and the Command tab drops a note of 2,000 or more; a longer one is caught here,
     before the solve, and not by the page's own check after it.
     E-278 (25 Dec 2026): the limits are no longer typed here. pipeline/intel_limits.cjs reads them from the page's own code (src/ui.jsx) and measures
     the texts; the chain runs it as its first stage (LIMITS, before the pull) and this suite measures with the same two functions, so the page,
     the chain and the gate cannot drift apart. The Lab's count of source lines (the first 60) is held here too, so the list is trimmed or the page's
     limit raised with its test before a line falls off the end. */
  const LIM = require(path.join(ROOT, "pipeline", "intel_limits.cjs"));
  let lim = null, limWhy = "";
  try { lim = LIM.readLimits(fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8")); } catch (e) { limWhy = String((e && e.message) || e); }
  ok("A7 the page's text limits are read from src/ui.jsx: a desk note under " + (lim ? lim.noteBelow.toLocaleString("en-US") : "?") + " characters, a source line at most " + (lim ? lim.srcMax : "?") + ", at most " + (lim ? lim.srcRows : "?") + " source lines",
    lim !== null && [lim.noteBelow, lim.srcMax, lim.srcRows, lim.noteRows].every((n) => Number.isInteger(n) && n > 0), limWhy);
  const notRead = (ui) => { try { LIM.readLimits(ui); return false; } catch (e) { return e.limitNotRead === true; } };
  ok("A7 mutation: a page with no length guard, an empty page and a page that is not text are each refused, never read as no limit", notRead("const x = 1;") && notRead("") && notRead(null), "");
  const UI = fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8"), GUARD = 's.length < ' + (lim ? lim.noteBelow : 0) + ' ? s : ""', atCmd = UI.indexOf("function commandView(");
  const uiWith = (f) => UI.slice(0, atCmd) + UI.slice(atCmd).replace(GUARD, f), decoy = 'function early() { const txt = function (s) { return typeof s === "string" && s.length > 0 && s.length < 9000 ? s : ""; }; }\n';
  ok("A7 mutation: a changed limit in commandView is read as changed, a same-shaped guard in an earlier function is not taken for it, and a commandView whose own guard is gone is refused",
    lim !== null && LIM.readLimits(uiWith('s.length < 1500 ? s : ""')).noteBelow === 1500 && LIM.readLimits(decoy + UI).noteBelow === lim.noteBelow && notRead(decoy + uiWith('s.length <= 1500 ? s : ""')), "");
  /* If the page could not be read the check above is red; the texts are still measured, against the limits as they stood on 25 Dec 2026. */
  const L = lim || { noteBelow: 2000, srcMax: 400, srcRows: 60, noteRows: 40 };
  const tooLong = (I) => LIM.measure(I, L).length;
  ok("A7 every source is short enough for the page to print whole (" + L.srcMax + " characters) and every note too (under " + L.noteBelow.toLocaleString("en-US") + "), no source carries a UTC time without its date, and the " + (INTEL.sources || []).length + " source lines are within the " + L.srcRows + " the Lab lists",
    tooLong(INTEL) === 0, LIM.measure(INTEL, L).join(" · ") + " (longest source " + Math.max(...(INTEL.sources || [""]).map((x) => String(x).length)) + ", longest note " + Math.max(...(INTEL.notes || [""]).map((x) => String(x).length)) + ")");
  const dated = (n) => Array.from({ length: n }, (_, i) => "1 Dec 2026 line " + i);
  ok("A7 mutation: a source one character over the limit, a note at the limit, one source line too many, a source with an undated UTC time and a note that is not text are each caught; texts at the limits pass",
    tooLong({ sources: ["x".repeat(L.srcMax + 1)], notes: [] }) === 1 && tooLong({ sources: [], notes: ["x".repeat(L.noteBelow)] }) === 1 &&
    tooLong({ sources: dated(L.srcRows + 1), notes: [] }) === 1 && tooLong({ sources: ["read at 10:45Z"], notes: [] }) === 1 && tooLong({ sources: [], notes: [7] }) === 1 &&
    tooLong({ sources: ["x".repeat(L.srcMax)].concat(dated(L.srcRows - 1)), notes: ["x".repeat(L.noteBelow - 1)] }) === 0 && tooLong({ sources: ["read on 25 Dec 10:45Z"], notes: [] }) === 0 &&
    tooLong({ sources: [], notes: dated(L.noteRows + 1) }) === 1 && tooLong({}) === 2 && tooLong({ sources: [], notes: "one long string" }) === 1, "");
  /* The chain's first stage, run for real on a copy: the chain script, the module and the page's code as they stand, and a pipeline/intel.js made here.
     The copy holds no pull script, so a run that passes LIMITS stops at the next stage with "not found" (127) and nothing reaches the network. */
  const chainRun = (name, intelText, dropStage) => {
    const d = path.join(TMP, name); fs.mkdirSync(path.join(d, "pipeline"), { recursive: true }); fs.mkdirSync(path.join(d, "src"), { recursive: true });
    const sh = fs.readFileSync(path.join(ROOT, "pipeline", "fullchain.sh"), "utf8");
    fs.writeFileSync(path.join(d, "pipeline", "fullchain.sh"), dropStage ? sh.split("\n").filter((l) => !/intel_limits\.cjs/.test(l) || /^#/.test(l)).join("\n") : sh);
    fs.copyFileSync(path.join(ROOT, "pipeline", "intel_limits.cjs"), path.join(d, "pipeline", "intel_limits.cjs"));
    fs.copyFileSync(path.join(ROOT, "src", "ui.jsx"), path.join(d, "src", "ui.jsx"));
    fs.writeFileSync(path.join(d, "pipeline", "intel.js"), intelText);
    const r = spawnSync("bash", [path.join(d, "pipeline", "fullchain.sh"), d, "none"], { encoding: "utf8", timeout: 60000 });
    return { status: r.status, out: String(r.stdout || "") + String(r.stderr || "") };
  };
  const overNote = 'module.exports = { notes: ["25 Dec 2026 " + "x".repeat(' + L.noteBelow + ')], sources: ["25 Dec 2026 a source"] };\n';
  const fitNote = 'module.exports = { notes: ["25 Dec 2026 a note"], sources: ["25 Dec 2026 a source"] };\n';
  const stopped = (r) => r.status === 1 && /^LIMITS 1 /m.test(r.out) && /^OVER: note 0 is /m.test(r.out) && !/^PULL /m.test(r.out);
  const cOver = chainRun("chain_over", overNote, false), cFit = chainRun("chain_fit", fitNote, false), cDrop = chainRun("chain_drop", overNote, true);
  ok("A7 the chain stops at LIMITS on a desk note the page would drop: exit 1, the note named, and the pull never starts", stopped(cOver), "exit " + cOver.status + " · " + cOver.out.slice(0, 300).replace(/\n/g, " | "));
  const cBroken = [["chain_throw", 'throw new Error("typo");\n'], ["chain_none", "module.exports = {};\n"]].map(([n, t]) => chainRun(n, t, false));
  const cSrc = chainRun("chain_src", 'module.exports = { notes: ["25 Dec 2026 a note"], sources: ["x".repeat(' + (L.srcMax + 1) + ')] };\n', false);
  ok("A7 the chain stops at LIMITS, before the pull, on an intel.js that does not load, on one that exports no texts (exit 2 each) and on a source line that is too long (exit 1)",
    cBroken.every((r) => r.status === 2 && /^LIMITS 2 /m.test(r.out) && !/^PULL /m.test(r.out)) && cSrc.status === 1 && /^LIMITS 1 /m.test(cSrc.out) && !/^PULL /m.test(cSrc.out), cBroken.concat([cSrc]).map((r) => r.status).join(","));
  ok("A7 the chain passes LIMITS on texts that fit and goes on to the pull, its next stage", /^LIMITS 0 /.test(cFit.out) && /^PULL 127 /m.test(cFit.out) && cFit.status === 127 && cFit.out.indexOf("LIMITS 0 ") < cFit.out.indexOf("PULL 127 "),
    "exit " + cFit.status + " · " + cFit.out.slice(0, 300).replace(/\n/g, " | "));
  ok("A7 mutation: with the LIMITS stage taken out of the chain the same note reaches the pull, so the check above would be red", !stopped(cDrop) && !/^LIMITS /m.test(cDrop.out) && /^PULL 127 /m.test(cDrop.out),
    "exit " + cDrop.status + " · " + cDrop.out.slice(0, 300).replace(/\n/g, " | "));

  /* The odds are dated 26 Sep and the repo block is baked from the 26 Sep feeds, so the fixtures the
     rows must match are the repo block's; the club list is the season's twenty either way. */
  const fxBlock = repo || got;
  const T = teamsOf(fxBlock);
  const oddsRows = [];
  Object.keys(INTEL.odds || {}).forEach((g) => (INTEL.odds[g] || []).forEach((r) => oddsRows.push({ gw: +g, r })));
  const badOdds = oddsRows.filter(({ gw, r }) => !(Array.isArray(r) && r.length === 5 && T.has(r[0]) && T.has(r[1]) && r[0] !== r[1] && [2, 3, 4].every((i) => typeof r[i] === "number" && r[i] > 1)
    && (!fxBlock || fxBlock.fixtures.some((f) => f.gw === gw && f.h === r[0] && f.a === r[1]))));
  ok("A7 every odds row is [HOME, AWAY, h, d, a] with the three prices above 1, both clubs in the feeds' team list and the pairing a real fixture of that gameweek — " + oddsRows.length + " rows over gameweeks " + Object.keys(INTEL.odds || {}).join(","),
    oddsRows.length > 0 && badOdds.length === 0, JSON.stringify(badOdds.slice(0, 3)));

  const startRows = [];
  Object.keys(INTEL.start || {}).forEach((g) => Object.keys(INTEL.start[g]).forEach((k) => startRows.push({ gw: g, key: k, o: INTEL.start[g][k] })));
  const badStart = startRows.filter(({ key, o }) => { const team = key.split("|")[1]; return !(o && typeof o.p === "number" && o.p > 0 && o.p <= 1 && T.has(team) && hasDate(o.why)); });
  ok("A7 every start override has p in (0, 1], a Name|TEAM key with a real club, and a why carrying a date — " + startRows.length + " overrides over gameweeks " + Object.keys(INTEL.start || {}).join(","),
    startRows.length > 0 && badStart.length === 0, badStart.map((b) => b.gw + " " + b.key + " " + fmt(b.o)).join(" · "));

  /* E-174 (16 Oct 2026): an override for gameweek N can only rest on reporting published before N's deadline. A source
     citation reads "(Outlet, 16 Oct)" or "(Outlet, 16 Oct 05:00Z)"; one dated after the deadline means the line was
     written for a later week and filed under the wrong one (16 Oct reporting landed in the gameweek 6 block and
     overwrote its Brobbey line). A citation without a time counts from 00:00Z that day. */
  const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  const dlOf = {}; (((repo || got || {}).gw || {}).events || []).forEach((e) => { dlOf[e.id] = Date.parse(e.dl); });
  const citeRe = new RegExp(",\\s*(\\d{1,2})\\s+(" + MONTH + ")(?:\\s+(\\d{2}):(\\d{2})Z)?\\)", "g");
  const lateCites = (why, dl) => {
    const late = []; let m; citeRe.lastIndex = 0;
    while ((m = citeRe.exec(String(why)))) {
      const mo = MON[m[2].slice(0, 3).toLowerCase()], y0 = new Date(dl).getUTCFullYear();
      const at = [y0 - 1, y0, y0 + 1].map((y) => Date.UTC(y, mo, +m[1], m[3] ? +m[3] : 0, m[4] ? +m[4] : 0))
        .sort((a, b) => Math.abs(a - dl) - Math.abs(b - dl))[0];
      if (at > dl) late.push(m[0].slice(1, -1).trim());
    }
    return late;
  };
  const undl = startRows.filter(({ gw }) => !isFinite(dlOf[gw]));
  const lateStart = startRows.map((r) => ({ r, late: isFinite(dlOf[r.gw]) ? lateCites(r.o && r.o.why, dlOf[r.gw]) : [] })).filter((x) => x.late.length);
  ok("A7 every start override cites only reporting published before its own gameweek's deadline (E-174) — " + startRows.length + " overrides checked",
    startRows.length > 0 && undl.length === 0 && lateStart.length === 0,
    "no deadline for: " + undl.map((u) => u.gw + " " + u.key).join(",") + " · late: " + lateStart.map((x) => "GW" + x.r.gw + " " + x.r.key + " cites " + x.late.join(", ")).join(" · "));
  {
    const g = Object.keys(dlOf).map(Number).filter((n) => INTEL.start && INTEL.start[n]).sort((a, b) => a - b)[0];
    const after = new Date(dlOf[g] + 6 * 86400000), stamp = after.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][after.getUTCMonth()];
    ok("A7 mutation: an override for GW" + g + " citing (Outlet, " + stamp + "), six days after that deadline, is caught",
      g != null && lateCites("Out (Some Outlet, " + stamp + ").", dlOf[g]).length === 1 && lateCites("Out (Some Outlet, " + stamp + " 09:00Z).", dlOf[g] + 7 * 86400000).length === 0,
      "gameweek " + g + ", stamp " + stamp);
  }

  /* E-263 (22 Dec 2026): a Draft claims list decided by hand is dated to the minute and before that gameweek's waiver run, gives its reason, and
     names every player by name and club. Whether the game would take each line is the builder's own refusal (qa/mc_optimisers.cjs). */
  const wvOf = {}; { const ev = ((repo || got || {}).draft || {}).events || {}; Object.keys(ev).forEach((g) => { wvOf[g] = Date.parse(ev[g] && ev[g].wv); }); }
  const handAt = (s) => { const m = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4}), (\d{2}):(\d{2}) SAST$/.exec(String(s)), mo = m ? MON[m[2].toLowerCase()] : null; return m && mo != null ? Date.UTC(+m[3], mo, +m[1], +m[4] - 2, +m[5]) : NaN; };
  const handBad = (g, c, wv) => { const bad = [], at = handAt(c && c.at), nameOk = (k) => typeof k === "string" && k.split("|").length === 2 && k.split("|")[0].length > 0 && T.has(k.split("|")[1]);
    if (!isFinite(at)) bad.push("no date to the minute"); else if (!(isFinite(wv) && at < wv)) bad.push("not before GW" + g + "'s waiver run");
    if (!(c && typeof c.why === "string" && c.why.length > 20 && c.why.length < 600)) bad.push("no reason, or one the page would not show");
    if (!(c && Array.isArray(c.list) && c.list.length && c.list.every((q) => Array.isArray(q) && q.length === 2 && q.every(nameOk)))) bad.push("a line that is not two players by name and club");
    return bad; };
  const hands = Object.keys(INTEL.claims || {}), handOff = hands.map((g) => [g, handBad(g, INTEL.claims[g], wvOf[g])]).filter((x) => x[1].length);
  ok("A7 every Draft claims list decided by hand (E-263) is dated before its gameweek's waiver run, gives its reason and names every player by name and club — " + (hands.length ? "gameweeks " + hands.join(",") : "none on file"),
    handOff.length === 0, handOff.map((x) => "GW" + x[0] + ": " + x[1].join(", ")).join(" · "));
  { const club = Array.from(T)[0], wv0 = Date.UTC(2026, 11, 25, 11), good = { at: "22 Dec 2026, 15:20 SAST", why: "A reason long enough to read.", list: [["One|" + club, "Two|" + club]] }, w = (o) => handBad(17, Object.assign({}, good, o), wv0).length;
    ok("A7 mutation: a list decided by hand with no time, dated after the run, with no reason, with an unknown club or with a line of one player is caught, and a good one passes",
      w({}) === 0 && w({ at: "22 Dec 2026" }) === 1 && w({ at: "25 Dec 2026, 13:01 SAST" }) === 1 && w({ why: "" }) === 1 && w({ list: [["One|ZZZ", "Two|" + club]] }) === 1 && w({ list: [["One|" + club]] }) === 1 && w({ list: [] }) === 1, ""); }

  /* E-314 (31 Dec 2026): the line-up table of 28 December, read on the pull of the 31st, still gave eighteen flagged players the pages' chance to start: five
     banned men stood at 23% to 92%. The table's rule had always been that a flagged player keeps the game's figure, but it was applied when the table was
     made and never again. A table row now carries `tab` and the engine lets the game's flag stand over it (avail in src/mc_engine.js); a chance set by hand
     has no `tab` and still outranks the flag. Checked on a copy of the block with the flag planted. */
  if (fxBlock) {
    const EM = require(path.join(ROOT, "src", "mc_engine.js")), nx = Number(fxBlock.gw.next), nameOf = (p) => p.n + "|" + p.t, seen = {}; fxBlock.players.forEach((p) => { seen[nameOf(p)] = (seen[nameOf(p)] || 0) + 1; });
    const who = fxBlock.players.find((p) => p.st === "a" && seen[nameOf(p)] === 1 && p.mins > 500);
    const figure = (row, st) => { const D = JSON.parse(JSON.stringify(fxBlock)), q = D.players.find((p) => p.id === who.id); q.st = st; q.cop = st === "a" ? 100 : 0; D.intel = Object.assign({}, D.intel, { start: { [nx]: { [nameOf(q)]: row } } }); const v = EM.create(D).avail(q, nx); return v.pStart != null ? v.pStart : v.a; };
    const row = { p: 0.66, why: "Predicted line-ups, 28 Dec", tab: true }, hand = { p: 0.66, why: "By hand, 28 Dec" };
    ok("A7 a start chance read from the line-up pages stands for a player the game has not flagged and gives way once it flags him; one set by hand stands either way (E-314)",
      !!who && figure(row, "a") === 0.66 && figure(row, "s") === 0 && figure(hand, "a") === 0.66 && figure(hand, "s") === 0.66, who ? [figure(row, "a"), figure(row, "s"), figure(hand, "a"), figure(hand, "s")].join(" ") : "nobody to plant on");
    const rows = []; Object.keys(INTEL.start || {}).filter((g) => Number(g) >= nx).forEach((g) => Object.keys(INTEL.start[g]).forEach((k) => { const o = INTEL.start[g][k]; if (/^Predicted line-ups:/.test(String(o.why))) rows.push(o); }));
    ok("A7 every start chance read from the line-up pages for a gameweek still to come carries the mark the flag rule reads — " + rows.length + " rows", rows.every((o) => o.tab === true), rows.filter((o) => o.tab !== true).length + " without it");
  }

  /* E-315 (31 Dec 2026): a list of signings decided by hand speaks to the days between the run and the deadline, so it is dated between the two. An
     empty list is a decision (sign nobody) and is held to its date and its reason like any other. */
  const dlD = {}; { const ev = ((repo || got || {}).draft || {}).events || {}; Object.keys(ev).forEach((g) => { dlD[g] = Date.parse(ev[g] && ev[g].dl); }); }
  const signBad = (g, c, wv, dl) => { const at = handAt(c && c.at), empty = !!(c && Array.isArray(c.list) && !c.list.length);
    const bad = handBad(g, empty ? Object.assign({}, c, { list: [["One|" + Array.from(T)[0], "Two|" + Array.from(T)[0]]] }) : c, dl).map((x) => x.replace("'s waiver run", "'s Draft deadline"));
    if (isFinite(at) && !(isFinite(wv) && at >= wv)) bad.push("dated before GW" + g + "'s waiver run");
    return bad; };
  const signs = Object.keys(INTEL.signings || {}), signOff = signs.map((g) => [g, signBad(g, INTEL.signings[g], wvOf[g], dlD[g])]).filter((x) => x[1].length);
  ok("A7 every Draft signings list decided by hand (E-315) is dated between its gameweek's waiver run and its deadline, gives its reason and names every player by name and club — " + (signs.length ? "gameweeks " + signs.join(",") : "none on file"),
    signOff.length === 0, signOff.map((x) => "GW" + x[0] + ": " + x[1].join(", ")).join(" · "));
  { const club = Array.from(T)[0], wv0 = Date.UTC(2026, 11, 25, 11), dl0 = Date.UTC(2026, 11, 26, 11), good = { at: "25 Dec 2026, 15:20 SAST", why: "A reason long enough to read.", list: [] }, w = (o) => signBad(17, Object.assign({}, good, o), wv0, dl0).length;
    ok("A7 mutation: a signings list dated before the run or after the deadline, with no reason or with a line of one player is caught, and an empty one with its date and reason passes",
      w({}) === 0 && w({ list: [["One|" + club, "Two|" + club]] }) === 0 && w({ at: "25 Dec 2026, 12:59 SAST" }) === 1 && w({ at: "26 Dec 2026, 13:01 SAST" }) === 1 && w({ why: "" }) === 1 && w({ list: [["One|" + club]] }) === 1 && w({ list: null }) === 1, ""); }

  /* E-263 (22 Dec 2026, the independent read): the page prints the desk research baked into its block. A start chance or a claims list edited in
     pipeline/intel.js after the bake stayed out of the page with every suite green, so the block is held to the file as it stands. */
  { const same = (a, b) => JSON.stringify(a) === JSON.stringify(JSON.parse(JSON.stringify(b))), offIn = (I) => Object.keys(Object.assign({}, I, INTEL)).filter((k) => !same(I[k], INTEL[k] === undefined ? null : INTEL[k]) && !(I[k] === undefined && INTEL[k] === undefined));
    const BI = repo && repo.intel ? repo.intel : null, offK = BI ? offIn(BI) : ["no block"];
    ok("A7 the shipped block carries pipeline/intel.js as it stands (start chances, claims decided by hand, notes, sources, odds), so an edit after the bake cannot stay out of the page unseen", !!BI && offK.length === 0, "differs in: " + offK.join(", "));
    if (BI) { const cp = () => JSON.parse(JSON.stringify(INTEL)), m1 = cp(), m2 = cp(), m3 = cp(), g1 = Object.keys(m1.start)[0], k1 = Object.keys(m1.start[g1])[0];
      m1.start[g1][k1].p = Math.round((1 - m1.start[g1][k1].p) * 100) / 100 + 0.01; m2.claims = Object.assign({}, m2.claims, { 38: { at: "x", list: [], why: "y" } }); m3.notes = m3.notes.slice(1);
      ok("A7 mutation: one start chance, one claims list or one note that is not the file's is caught, each named, and the file against itself is not", offIn(cp()).length === 0 && offIn(m1).join() === "start" && offIn(m2).join() === "claims" && offIn(m3).join() === "notes", [offIn(m1), offIn(m2), offIn(m3)].map((x) => x.join()).join(" · ")); } }

  /* market5 anchors: a team code and numbers in range, so a typo cannot ride in as an anchor. */
  const badM5 = Object.keys(INTEL.market5 || {}).filter((t) => !(T.has(t) && Object.keys(INTEL.market5[t]).every((k) => (k === "xg" && INTEL.market5[t].xg > 0 && INTEL.market5[t].xg < 5) || (k === "cs" && INTEL.market5[t].cs > 0 && INTEL.market5[t].cs < 1))));
  ok("A7 every market5 anchor names a real club with xg in (0, 5) and cs in (0, 1)", Object.keys(INTEL.market5 || {}).length > 0 && badM5.length === 0, badM5.join(","));
} else {
  for (let i = 0; i < 5; i++) ok("A7 INTEL check " + (i + 1) + " (needs pipeline/intel.js)", false, "no INTEL");
}

/* The Draft horizon is READ from league.drafts (§7.12): the reference feed's unfinished draft names
   the first gameweek of the new rosters, and the block carries exactly that. */
{
  const unfinished = refDet && (refDet.league.drafts || []).find((d) => !d.draft_completed);
  ok("A7 §7.12 the reference bake's league.redraft.fromGw is the unfinished draft's event read from d_details.json, and drafts[] has one row per draft",
    !!got && !!unfinished && got.draft.league.redraft && got.draft.league.redraft.fromGw === unfinished.event && got.draft.league.drafts.length === refDet.league.drafts.length,
    got ? "block " + fmt(got.draft.league.redraft) + " feed event " + (unfinished && unfinished.event) : "no output");
  ok("A7 §7.12 the repo block's redraft is its own unfinished draft and its horizon starts after the next gameweek",
    !!repo && repo.draft.league.redraft && repo.draft.league.drafts.some((d) => !d.done && d.fromGw === repo.draft.league.redraft.fromGw) && repo.draft.league.redraft.fromGw > repo.gw.next,
    repo ? fmt(repo.draft.league.redraft) + " next " + repo.gw.next : "no repo block");

  /* Mutation: a feeds tree identical to the reference except that the unfinished draft sits one
     gameweek later. A bake that typed the horizon would not move. */
  if (got && unfinished) {
    const feeds2 = path.join(TMP, "feeds_moved"); fs.mkdirSync(feeds2, { recursive: true });
    for (const f of fs.readdirSync(REF_FEEDS)) if (f !== "d_details.json") fs.symlinkSync(path.join(REF_FEEDS, f), path.join(feeds2, f));
    const det2 = JSON.parse(JSON.stringify(refDet)); det2.league.drafts.find((d) => !d.draft_completed).event = unfinished.event + 1;
    fs.writeFileSync(path.join(feeds2, "d_details.json"), JSON.stringify(det2));
    const out2 = path.join(TMP, "out", "moved.json");
    const r = runBake(["--feeds", feeds2, "--intel", REF_DATA, "--prev", "none", "--out", out2], { cwd: path.join(TMP, "run2"), now: refData.asOf });
    const moved = readJson(out2);
    ok("A7 §7.12 mutation: moving the unfinished draft one gameweek later in the feed moves the block's horizon with it (read, not typed)",
      r.status === 0 && !!moved && moved.draft.league.redraft.fromGw === unfinished.event + 1,
      "exit " + r.status + " block " + (moved ? fmt(moved.draft.league.redraft) : "none") + " " + r.stderr.trim().split("\n")[0]);
  }
}

/* ================================================================ privacy */
function privacyCheck(label, block) {
  if (!block) { ok("privacy " + label + ": no personal-name key and no short_name on a league entry", false, "no block"); return; }
  const s = privacyScan(block);
  const text = JSON.stringify(block);
  const bare = NAME_KEYS.filter((k) => text.indexOf('"' + k + '"') !== -1);
  ok("privacy " + label + ": no key named player_first_name, player_last_name or player_name, and no short_name on any object carrying entry_id, entry_name or waiver_pick",
    s.nameKeys.length === 0 && s.initials.length === 0 && bare.length === 0, s.nameKeys.concat(s.initials).concat(bare).slice(0, 5).join(", "));
}
privacyCheck("reference bake", got);
privacyCheck("repo block", repo);
{
  const planted = { draft: { entries: [{ entry_id: 1, entry_name: "T", waiver_pick: 3, short_name: "ZZ" }], standings: [{ entry: 2, player_name: "Planted Name" }] } };
  const s = privacyScan(planted);
  ok("privacy mutation: a planted player_name and a planted league-entry short_name are both found",
    s.nameKeys.length === 1 && s.initials.length === 1, JSON.stringify(s));
}

/* ---------------------------------------------------------------- tidy up */
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* a leftover temp dir is not a failure */ }

console.log("SUITE bake " + pass + "/" + (pass + fail) + (refLine ? " · " + refLine.slice(0, 120) : ""));
process.exit(fail ? 1 : 0);
