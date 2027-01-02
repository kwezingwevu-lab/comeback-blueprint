#!/usr/bin/env node
/* qa/forecast.cjs — the finishing-forecast stage (pipeline/forecast.cjs) and its record (pipeline/forecast_cal.cjs).

   Each rule is stated as the rule it stands for (E-193), never as the day's reading, and each carries at least one mutation that
   goes red. The block's own feed is used where it is present; the head-to-head and overall-table paths are also exercised on a
   feed this suite builds itself from the block (two head-to-head leagues, one with a knockout and an AVERAGE row, and a
   monotone overall table), so they are tested whatever the day's refresh carried.

     node qa/forecast.cjs */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = path.join(__dirname, "..");
const FC = require(path.join(ROOT, "pipeline", "forecast.cjs")), CALB = require(path.join(ROOT, "pipeline", "forecast_cal.cjs"));
const LED = require(path.join(ROOT, "pipeline", "score_ledger.cjs"));
const rd = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));
let pass = 0, fail = 0, skipped = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log("PASS " + name + (detail ? " — " + detail : "")); } else { fail++; console.log("FAIL " + name + (detail ? " — " + detail : "")); } };
const skip = (name, why) => { skipped++; console.log("SKIP " + name + " — " + why); };
/* a copy of pipeline/forecast.cjs with one anchor replaced, loaded beside the real one (each anchor must occur exactly once) */
const Module = require("module");
function mutantFC(anchor, repl) {
  const file = path.join(ROOT, "pipeline", "forecast.cjs"), src = fs.readFileSync(file, "utf8");
  if (src.split(anchor).length !== 2) throw new Error("mutation anchor not found exactly once: " + anchor.slice(0, 60));
  const m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src.replace(anchor, repl), file); return m.exports;
}
const t0 = Date.now();

const MC = rd("data/mc_data.json"), LIVE = rd("data/live.json"), PLAN = rd("data/plan.json"), CAL = rd("data/forecast_cal.json");
const SMALL = { leagues: 6000, field: 30000, me: 4000, h2h: 800, draft: 4000 };
const build = (o) => FC.build(Object.assign({ root: ROOT, sims: SMALL }, o || {}));
const ME = LIVE.entry.id, fin = LIVE.events.filter((e) => e.finished).map((e) => e.id), last = Math.max(...fin);
const ord = FC.ord, rk = FC.rk;

/* ───────── a feed built from the block, for the paths the day's refresh may not carry ───────── */
function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
const zOf = (p) => { let lo = -8, hi = 8; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (0.5 * (1 + erf(m / Math.SQRT2)) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
function plantedFeed() {
  const N = (MC.classic.leagues.find((l) => l.id === 314) || {}).n || LIVE.total_players;
  const events = fin.map((g) => ({ id: g, ranked: N, chips: { bboost: Math.round(0.015 * N), freehit: Math.round(0.012 * N), wildcard: Math.round(0.01 * N), "3xc": Math.round(0.008 * N) } }));
  const myT = LIVE.history.current[LIVE.history.current.length - 1].total_points, myR = LIVE.history.current[LIVE.history.current.length - 1].overall_rank;
  const sd = 95, mu = myT - sd * zOf(1 - (myR - 1) / N);           // a normal table through his own place
  const pages = [1].concat([0.0005, 0.002, 0.01, 0.03, 0.06, 0.1, 0.15, 0.22, 0.3, 0.38, 0.46, 0.55, 0.65, 0.75, 0.85, 0.93].map((s) => Math.floor((Math.round(s * N) - 1) / 50) + 1));
  const overall = { ranked: N, pages: [...new Set(pages)].sort((a, b) => a - b).map((p) => ({ page: p, rows: Array.from({ length: 50 }, (_, j) => { const r = (p - 1) * 50 + j + 1; return [r, Math.max(0, Math.round(mu + sd * zOf(1 - (r - 0.5) / N))), 50]; }) })) };
  const mk = (L, withAvg, ko) => { const others = L.standings.filter((r) => r.entry !== ME).slice(0, withAvg ? L.standings.length - 2 : L.standings.length - 1);
    const rows = [{ entry: ME, entry_name: "Kwezi's Team", total: 18, points_for: myT }].concat(others.map((r, i) => ({ entry: r.entry, entry_name: r.entry_name, total: 3 * ((i * 7) % 12), points_for: r.total })));
    if (withAvg) rows.push({ entry: null, entry_name: "AVERAGE", total: 12, points_for: 687 });
    rows.sort((a, b) => b.total - a.total || b.points_for - a.points_for);
    const st = rows.map((r, i) => ({ entry: r.entry, entry_name: r.entry_name, rank: i + 1, total: r.total, points_for: r.points_for, matches_played: last, matches_won: r.total / 3, matches_drawn: 0, matches_lost: last - r.total / 3 }));
    const opps = st.filter((r) => r.entry !== ME), lastReg = ko ? 35 : 38;
    const mine = []; for (let g = 1; g <= lastReg; g++) mine.push({ event: g, opp: opps[(g * 5) % opps.length].entry, bye: false, ko: false });
    return { id: 900000 + L.id, name: "Planted H2H " + L.name, start: 1, ko: ko || null, standings: st, mine }; };
  const big = LIVE.leagues.slice().sort((a, b) => b.standings.length - a.standings.length);
  return { at: LIVE.fetched_at, events, cup: { start: null, stop: null, qualifying: null, type: null, status: null, matches: 0 }, h2h: [mk(big[0], true, 3), mk(big[1], false, null)], overall, warnings: [], requests: 0 };
}
const FEED = plantedFeed();
const withFeed = (feed) => Object.assign(clone(LIVE), { forecastFeed: feed });
const LIVEF = withFeed(FEED);

/* ───────── the rules, as functions, so each mutation can be fed to the same rule ───────── */
const TOP_KEYS = "at,basis,classic,dataAt,draft,source", GAME_KEYS = "basis,cup,sections";
function schemaBad(F) {
  const bad = [];
  if (!F || typeof F !== "object") return ["not an object"];
  if (Object.keys(F).sort().join(",") !== TOP_KEYS) bad.push("top keys " + Object.keys(F).sort().join(","));
  if (typeof F.at !== "string" || typeof F.dataAt !== "string" || typeof F.basis !== "string" || typeof F.source !== "string") bad.push("at/dataAt/basis/source");
  ["classic", "draft"].forEach((g) => { const G = F[g]; if (!G || Object.keys(G).sort().join(",") !== GAME_KEYS) { bad.push(g + " keys"); return; }
    if (typeof G.basis !== "string" || typeof G.cup !== "string" || !Array.isArray(G.sections)) bad.push(g + " basis/cup/sections");
    (G.sections || []).forEach((s, i) => { if (typeof s.title !== "string" || !Array.isArray(s.cols) || !s.cols.every((c) => typeof c === "string") || !Array.isArray(s.rows) || !s.rows.length || !Array.isArray(s.notes) || !s.notes.every((n) => typeof n === "string")) bad.push(g + " section " + i);
      (s.rows || []).forEach((r, j) => { if (typeof r.k !== "string" || !r.k || !Array.isArray(r.cells) || r.cells.length !== (s.cols || []).length || !r.cells.every((c) => typeof c === "string") || (r.note !== undefined && typeof r.note !== "string")) bad.push(g + " " + s.title + " row " + j); }); }); });
  return bad;
}
const parseR = (cell) => { const m = /^\s*([\d.]+)(m|k)?(?:st|nd|rd|th)?\s*\(\s*([\d.]+)(m|k)?\s*[–-]\s*([\d.]+)(m|k)?\s*\)\s*$/.exec(String(cell)); if (!m) return null; const u = (v, s) => parseFloat(v) * (s === "m" ? 1e6 : s === "k" ? 1e3 : 1); return { p50: u(m[1], m[2]), p10: u(m[3], m[4]), p90: u(m[5], m[6]) }; };
const pctOf = (s) => { const m = /^(under |over )?([\d.]+)%$/.exec(String(s).trim()); return m ? parseFloat(m[2]) / 100 : null; };
function lawsBad(F, live) {
  const bad = [], sizes = {}; (live.leagues || []).forEach((L) => { sizes[L.name] = L.standings.length; });
  (live.forecastFeed && live.forecastFeed.h2h || []).forEach((h) => { sizes[h.name] = (h.standings || []).length; });
  const Nr = (MC.classic.leagues.find((l) => l.id === 314) || {}).n || live.total_players;
  ["classic", "draft"].forEach((g) => F[g].sections.forEach((s) => s.rows.forEach((r) => r.cells.forEach((c, j) => {
    const q = parseR(c); if (!q) return; if (!(q.p10 <= q.p50 && q.p50 <= q.p90)) bad.push(s.title + " / " + r.k + " " + s.cols[j] + " " + c + ": median outside its range");
    const isPlace = /(st|nd|rd|th) \(/.test(c); if (isPlace) { const n = /league place|Mini|Head/.test(s.title) ? (g === "draft" ? MC.draft.entries.length : sizes[r.k]) : null; if (n && (q.p10 < 1 || q.p90 > n)) bad.push(r.k + " " + c + ": outside 1.." + n); }
    if (s.title === "Overall rank" && /Central|Floor|face/.test(r.k) && (q.p10 < 1 || q.p90 > Nr)) bad.push(r.k + " " + c + ": outside 1.." + Nr); }))));
  // the chance of first never exceeds the chance of top 3, in every note that gives both and in the Draft table
  F.classic.sections.forEach((s) => s.rows.forEach((r) => { const m = /first ((?:under |over )?[\d.]+%)[^;]*; top 3 ((?:under |over )?[\d.]+%)/.exec(r.note || ""); if (m && pctOf(m[1]) > pctOf(m[2])) bad.push(r.k + ": first " + m[1] + " above top 3 " + m[2]); }));
  const D = F.draft.sections[0]; if (D) { const f = D.rows.find((r) => r.k === "First"), t = D.rows.find((r) => r.k === "Top 3"); if (f && t) f.cells.forEach((c, j) => { if (pctOf(c) !== null && pctOf(t.cells[j]) !== null && pctOf(c) > pctOf(t.cells[j])) bad.push("Draft first " + c + " above top 3 " + t.cells[j]); }); }
  // no printed chance is 0% or 100%
  const text = JSON.stringify(F); const z = text.match(/(^|[^\d.])(0|100)(\.0+)?%/g); if (z) bad.push("a chance printed as " + z.join(", "));
  return bad;
}
function nowBad(F, live) {
  const bad = [], mini = F.classic.sections.find((s) => /^Mini-leagues/.test(s.title)), j = mini ? mini.cols.indexOf("Now") : -1;
  (live.leagues || []).forEach((L) => { const me = L.standings.find((r) => r.entry === ME), row = mini && mini.rows.find((r) => r.k === L.name);
    const want = me && me.rank > 0 ? ord(me.rank) + " of " + L.standings.length : "recalculating";
    if (!row || row.cells[j] !== want) bad.push(L.name + ": " + (row ? row.cells[j] : "no row") + " against " + want);
    else if (me && me.rank > 0 && LED.leagueFor(L.name, row.cells[j], MC).id !== L.id) bad.push(L.name + ": the forecast ledger cannot place it on the block's league"); });
  const H = live.history.current[live.history.current.length - 1], ov = F.classic.sections.find((s) => s.title === "Overall rank");
  const pts = ov && ov.rows.find((r) => r.k === "Your points"), cen = ov && ov.rows.find((r) => r.k === "Central case");
  if (!pts || pts.cells[0] !== String(H.total_points)) bad.push("points now " + (pts && pts.cells[0]) + " against " + H.total_points);
  if (!cen || cen.cells[0] !== rk(H.overall_rank)) bad.push("overall rank now " + (cen && cen.cells[0]) + " against " + rk(H.overall_rank));
  const h2h = F.classic.sections.find((s) => /^Head-to-head/.test(s.title));
  (live.forecastFeed && !live.forecastFeed.why && live.forecastFeed.h2h || []).forEach((h) => { const me = (h.standings || []).find((r) => r.entry === ME), row = h2h.rows.find((r) => r.k === h.name);
    if (me && (!row || row.cells[0] !== ord(me.rank) + " of " + h.standings.length)) bad.push(h.name + ": " + (row && row.cells[0])); });
  const D = F.draft.sections[0], dme = MC.draft.standings.find((s) => s.name === MC.draft.me);
  if (D) { const pl = D.rows.find((r) => r.k === "Place"), hp = D.rows.find((r) => r.k === "H2H points");
    if (!pl || pl.cells[0] !== ord(dme.rank) + " of " + MC.draft.entries.length) bad.push("Draft place now " + (pl && pl.cells[0]));
    if (!hp || hp.cells[0] !== String(dme.pts)) bad.push("Draft points now " + (hp && hp.cells[0])); }
  return bad;
}
const textOf = (G) => JSON.stringify(G.sections) + G.cup + G.basis;

/* ═════════ 1. the committed file is the stage's own output, and the stage is deterministic ═════════ */
const t1 = Date.now();
const FULL = FC.build({ root: ROOT });
const fullTxt = JSON.stringify(FULL, null, 1) + "\n", committed = fs.readFileSync(path.join(ROOT, "data", "forecast.json"), "utf8");
const secs = (Date.now() - t1) / 1000;
ok("1a data/forecast.json is byte for byte what pipeline/forecast.cjs builds on the committed block (" + Buffer.byteLength(committed) + " bytes, built in " + secs.toFixed(1) + " s, inside the 60 s budget)", committed === fullTxt && secs < 60,
  committed === fullTxt ? "" : "differs: rerun node pipeline/forecast.cjs");
const A = JSON.stringify(build({ live: LIVEF })), B = JSON.stringify(build({ live: LIVEF }));
const Cs = JSON.stringify(FC.build({ root: ROOT, live: LIVEF, sims: Object.assign({}, SMALL, { leagues: SMALL.leagues + 1 }) }));
ok("1b two builds on the same inputs give the same bytes; mutation: one more simulation gives other bytes, so the comparison bites", A === B && A !== Cs, A.length + " bytes");
ok("1c the time on the forecast is the block's own (mc_data.json asOf), never the clock", FULL.at === MC.asOf && FULL.dataAt === MC.asOf, FULL.at);
const F1 = JSON.parse(A);

/* ═════════ 2. the schema the app reads ═════════ */
const sb = schemaBad(FULL).concat(schemaBad(F1));
const mut2 = clone(F1); mut2.classic.sections[0].rows[1].cells.pop();
const mut2b = clone(F1); mut2b.extra = 1;
ok("2a every section has a title, its columns, notes and rows with k and cells of the columns' length, all strings; the top and game keys are exactly the app's (at, dataAt, basis, source; basis, sections, cup)", sb.length === 0 && schemaBad(mut2).length > 0 && schemaBad(mut2b).length > 0, sb.join("; ") || "mutations: a dropped cell and an extra top key are caught");
// what pipeline/precompute.cjs folds (a string time) and what the app's forecastView keeps (a section with a title, columns and rows)
const pre = (F) => F && typeof F === "object" && typeof F.at === "string";
const viewKeeps = (F, g) => F[g].sections.filter((x) => x && typeof x.title === "string" && Array.isArray(x.cols) && Array.isArray(x.rows) && x.rows.length > 0).length;
ok("2b precompute.cjs folds it as it stands (a string time) and the app keeps every section of both games", pre(FULL) && viewKeeps(FULL, "classic") === FULL.classic.sections.length && viewKeeps(FULL, "draft") === FULL.draft.sections.length && !pre(Object.assign(clone(FULL), { at: 5 })),
  FULL.classic.sections.length + " Classic and " + FULL.draft.sections.length + " Draft sections");

/* ═════════ 3. the Now column is today's standings exactly ═════════ */
const nb = nowBad(FULL, LIVE).concat(nowBad(F1, LIVEF));
const mut3 = clone(F1); { const s = mut3.classic.sections[0]; const r = s.rows.find((x) => /^\d/.test(x.cells[0])); const m = /^(\d+)/.exec(r.cells[0]); r.cells[0] = ord(+m[1] + 1) + r.cells[0].replace(/^\d+(st|nd|rd|th)/, ""); }
const mut3b = clone(F1); mut3b.classic.sections[1].rows.find((r) => r.k === "Your points").cells[0] = "681";
ok("3 every mini-league's place and size now are live.json's, each places on the block's own league for the forecast ledger; his points and overall rank now are his history's; the head-to-head and Draft places now are their tables'", nb.length === 0 && nowBad(mut3, LIVEF).length > 0 && nowBad(mut3b, LIVEF).length > 0,
  nb.join("; ") || "mutations: a place moved by one and his points one short are caught");

/* ═════════ 4. ordering laws ═════════ */
const lb = lawsBad(FULL, LIVE).concat(lawsBad(F1, LIVEF));
const mut4a = clone(F1); { const s = mut4a.classic.sections[0], r = s.rows.find((x) => parseR(x.cells[2])); const q = parseR(r.cells[2]); r.cells[2] = ord(q.p90 + 1) + " (" + q.p10 + "–" + q.p90 + ")"; }
const mut4b = clone(F1); { const r = mut4b.classic.sections[0].rows.find((x) => /first [^;]+; top 3 [\d.]+%/.test(x.note || "") && !/top 3 99\.[5-9]%/.test(x.note)); r.note = r.note.replace(/first (?:under |over )?[\d.]+%/, "first 99.5%"); }
const mut4c = clone(F1); mut4c.draft.sections[0].rows.find((r) => r.k === "Top 3").cells[2] = "100%";
const mut4d = clone(F1); { const r = mut4d.classic.sections[2].rows.find((x) => parseR(x.cells[2])); r.cells[2] = "40th (1–" + 999 + ")"; }
ok("4a every median lies inside its 10th–90th range, every place between 1 and its league's size, every overall rank between 1 and the ranked count; first never above top 3; no chance printed as 0% or 100%", lb.length === 0 &&
  lawsBad(mut4a, LIVEF).length > 0 && lawsBad(mut4b, LIVEF).length > 0 && lawsBad(mut4c, LIVEF).length > 0 && lawsBad(mut4d, LIVEF).length > 0,
  lb.join("; ") || "mutations: a median past its range, first above top 3, a printed 100% and a place past the league's size are each caught");
const pc = [[0, "under 0.1%"], [0.0004, "under 0.1%"], [0.001, "0.1%"], [0.5, "50%"], [0.995, "99.5%"], [0.9995, "over 99.9%"], [1, "over 99.9%"]];
ok("4b the chance formatter never prints 0% or 100% (seven planted chances)", pc.every(([p, s]) => FC.pct(p) === s), pc.map(([p]) => p + "→" + FC.pct(p)).join(", "));
// the floor against the central case: when the floor's level is below the central level, its median place is never better
const floorLaw = (F, dbg) => { const bad = []; const s = F.classic.sections[0], gw = Object.keys(dbg.rule), below = gw.reduce((t, g) => t + dbg.rule[g], 0) < gw.reduce((t, g) => t + dbg.cal[g], 0);
  if (!below) return null;
  s.rows.forEach((r) => { const c = parseR(r.cells[s.cols.indexOf("GW38")]), f = /^(\d+)/.exec(r.cells[s.cols.indexOf("GW38 floor")]); if (c && f && +f[1] < c.p50) bad.push(r.k + ": floor " + r.cells[s.cols.indexOf("GW38 floor")] + " better than central " + c.p50); }); return bad; };
/* Restated 22 Dec 2026 (E-262): the law was demanded of the block's own floor even when his record so far runs above the central
   case, where the check's own sentence says it does not apply. Then the planted floor alone is held, and it is planted below the
   central level whatever the block's gap: 4 a week under it, not 4 under wherever the floor stands. */
const lvlSum = (d, k) => Object.keys(d[k]).reduce((t, g) => t + d[k][g], 0);
const B0 = build({ live: LIVEF }), above = Math.max(0, (lvlSum(B0._debug, "rule") - lvlSum(B0._debug, "cal")) / Object.keys(B0._debug.rule).length), Bl = build({ live: LIVEF, tweak: { floorShift: -4 - above } });
const law0 = floorLaw(B0, B0._debug), lawL = floorLaw(Bl, Bl._debug);
const swap = clone(Bl); swap.classic.sections[0].rows.forEach((r) => { const s = swap.classic.sections[0]; const j = s.cols.indexOf("GW38"), k = s.cols.indexOf("GW38 floor"); const c = parseR(r.cells[j]); if (c) { const f = /^(\d+)/.exec(r.cells[k]); r.cells[k] = ord(Math.max(1, c.p50 - 1)); r.cells[j] = ord(c.p50) + " (" + c.p10 + "–" + c.p90 + ")"; void f; } });
const levelsBelow = lvlSum(B0._debug, "rule").toFixed(0) + " against " + lvlSum(B0._debug, "cal").toFixed(0);
ok("4c when the floor's level is below the central level the floor's median place is never better than the central one: on the block (the floor's level to GW38 " + levelsBelow + " points" + (law0 === null ? ", not below, so the law does not apply" : "") + ") and with the floor planted 4 a week under the central level; mutation: a floor one place better than the central case is caught",
  (law0 === null ? lvlSum(B0._debug, "rule") >= lvlSum(B0._debug, "cal") : law0.length === 0) && Array.isArray(lawL) && lawL.length === 0 && floorLaw(swap, Bl._debug).length > 0, (law0 || []).concat(lawL || []).join("; "));
// and the floor is labelled and shown beside the central case
ok("4d a floor and a central case are both shown and labelled (mini-leagues, overall rank, head-to-head notes, cup line)", F1.classic.sections[0].cols.includes("GW38 floor") && F1.classic.sections[1].rows.some((r) => r.k === "Central case") && F1.classic.sections[1].rows.some((r) => r.k === "Floor: your record") &&
  F1.classic.sections[2].rows.every((r) => /Floor: /.test(r.note || "")) && /floor/.test(F1.classic.cup) && /Central case/.test(F1.classic.basis) && /Floor/.test(F1.classic.basis));

/* ═════════ 5. monotonicity (common random numbers: the same draws, one input moved) ═════════ */
const pFirst = (F) => F._debug.res.map((r) => { let a = 0, b = 0; for (let i = 0; i < r.c38.length; i++) { if (r.c38[i] === 1) a++; if (r.c19[i] === 1) b++; } return { g38: a / r.c38.length, g19: b / r.c19.length }; });
const p0 = pFirst(B0), pUp = pFirst(build({ live: LIVEF, tweak: { meShift: 1.5 } })), pDn = pFirst(build({ live: LIVEF, tweak: { meShift: -1.5 } }));
const names = B0._debug.leagues.map((L) => L.name);
ok("5a raising his level never lowers his chance of first in any league at GW19 or GW38 (planted +1.5 a week); mutation: lowering it is seen as a fall", p0.every((x, k) => pUp[k].g38 >= x.g38 && pUp[k].g19 >= x.g19) && p0.some((x, k) => pDn[k].g38 < x.g38),
  names.map((n, k) => n.slice(0, 12) + " " + p0[k].g38.toFixed(3) + "→" + pUp[k].g38.toFixed(3)).join(", "));
const rAdd = {}; B0._debug.leagues.forEach((L) => { if (L.others.length) rAdd[L.others[0].entry] = 25; });
const pRv = pFirst(build({ live: LIVEF, tweak: { rivalAdd: rAdd } })), pRvMinus = pFirst(build({ live: LIVEF, tweak: { rivalAdd: Object.fromEntries(Object.keys(rAdd).map((k) => [k, -25])) } }));
ok("5b adding 25 points to a rival's total in every league never raises his chance of first; mutation: taking them away is seen as a rise", p0.every((x, k) => pRv[k].g38 <= x.g38 && pRv[k].g19 <= x.g19) && p0.some((x, k) => pRvMinus[k].g38 > x.g38),
  names.map((n, k) => n.slice(0, 12) + " " + p0[k].g38.toFixed(3) + "→" + pRv[k].g38.toFixed(3)).join(", "));

/* ═════════ 6. rivals' chips: a chip in hand is played, a spent one is not ═════════ */
const CH = ["wildcard", "freehit", "bboost", "3xc"];
const rivalIds = Object.keys(LIVE.rivals).filter((k) => Array.isArray(LIVE.rivals[k].gws));
const spent = rivalIds[0], fresh = rivalIds[1];
const L6 = clone(LIVEF); L6.rivals[spent].chips = CH.map((c, i) => ({ name: c, event: 2 + i })); L6.rivals[fresh].chips = [];
const B6 = build({ live: L6 }), R6 = B6._debug.rivals, rS = R6.find((r) => String(r.id) === spent), rF = R6.find((r) => String(r.id) === fresh);
const heldOk = R6.filter((r) => r.known).every((r) => { const used = (L6.rivals[String(r.id)].chips || []); const u1 = used.filter((c) => c.event <= 19).map((c) => c.name), u2 = used.filter((c) => c.event >= 20).map((c) => c.name);
  return JSON.stringify(r.set1) === JSON.stringify(CH.filter((c) => u1.indexOf(c) < 0)) && JSON.stringify(r.set2) === JSON.stringify(CH.filter((c) => u2.indexOf(c) < 0)); });
const use = FC.K.RIVAL_USE.v, n6 = B6._debug.N1, tol = (k) => 4 * Math.sqrt(k * use * (1 - use) / n6) + 1e-9;
const sumHeld = R6.reduce((s, r) => s + r.set1.length + r.set2.length, 0), sumPlayed = R6.reduce((s, r) => s + r.played, 0);
const L6m = clone(L6); L6m.rivals[spent].chips = [];   // mutation: his chips forgotten
const rSm = build({ live: L6m })._debug.rivals.find((r) => String(r.id) === spent);
ok("6 every rival holds exactly the chips his history has not spent; one with all four set-one chips spent plays only his four set-two chips (" + rS.played.toFixed(2) + " a simulation), one with none spent plays about eight (" + rF.played.toFixed(2) + "); across " + R6.length + " rivals " + sumHeld + " chips held, " + sumPlayed.toFixed(1) + " played a simulation (" + (use * sumHeld).toFixed(1) + " expected); mutation: his spent chips forgotten gives him eight again",
  heldOk && rS.set1.length === 0 && rS.set2.length === 4 && Math.abs(rS.played - 4 * use) < tol(4) && rF.set1.length === 4 && Math.abs(rF.played - 8 * use) < tol(8) && Math.abs(sumPlayed - use * sumHeld) < tol(sumHeld) && rSm.set1.length === 4 && rSm.played > 4 * use + tol(4));

/* ═════════ 7. Classic and Draft never mixed (N3) ═════════ */
/* Structural (review of E-234): the sections each game may hold are named; a team name is checked only where it belongs to one
   game alone (two teams are in both: a Classic rival may legitimately be named), as a whole token; a sum of the two games is
   looked for as a whole cell or as "<n> points" in the prose, never inside a rank such as 695k or 4.695m. */
const CLASSIC_TITLES = [/^Mini-leagues: your place$/, /^Overall rank$/, /^Head-to-head leagues$/];
const dUni = new Set(MC.draft.entries.map((e) => e.name).concat([MC.draft.me]).filter(Boolean));
const cUni = new Set(); const addC = (n) => { if (n) cUni.add(n); };
LIVE.leagues.forEach((L) => { addC(L.name); L.standings.forEach((r) => addC(r.entry_name)); });
[FEED].concat(LIVE.forecastFeed ? [LIVE.forecastFeed] : []).forEach((f) => (f.h2h || []).forEach((h) => { addC(h.name); (h.standings || []).forEach((r) => addC(r.entry_name)); }));
const shared = [...dUni].filter((n) => cUni.has(n)), dOnly = [...dUni].filter((n) => !cUni.has(n)), cOnly = [...cUni].filter((n) => !dUni.has(n) && n !== "AVERAGE");
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), token = (n) => new RegExp("(^|[^\\p{L}\\p{N}])" + esc(n) + "($|[^\\p{L}\\p{N}])", "u");
const n3 = (F) => { const bad = []; const ct = textOf(F.classic), dt = textOf(F.draft);
  F.classic.sections.forEach((s) => { if (!CLASSIC_TITLES.some((re) => re.test(s.title))) bad.push("a section that is not a Classic one under classic: " + s.title); });
  F.draft.sections.forEach((s) => { if (CLASSIC_TITLES.some((re) => re.test(s.title))) bad.push("a Classic section under draft: " + s.title); });
  dOnly.forEach((n) => { if (token(n).test(ct)) bad.push("Draft team " + n + " in a Classic section"); });
  cOnly.forEach((n) => { if (token(n).test(dt)) bad.push("Classic name " + n + " in a Draft section"); });
  if (/\bDraft\b/.test(JSON.stringify(F.classic.sections)) || /\bClassic\b/.test(JSON.stringify(F.draft.sections))) bad.push("a section names the other game");
  const dPts = MC.draft.standings.find((s) => s.name === MC.draft.me), my = LIVE.history.current[LIVE.history.current.length - 1].total_points;
  const cells = []; const prose = []; ["classic", "draft"].forEach((g) => { F[g].sections.forEach((s) => { s.rows.forEach((r) => { r.cells.forEach((c) => cells.push(String(c).trim())); if (r.note) prose.push(r.note); }); prose.push(...s.notes); }); prose.push(F[g].cup, F[g].basis); });
  [my + dPts.pts, my + dPts.pf].forEach((v) => { if (cells.indexOf(String(v)) >= 0 || new RegExp("(^|[^\\d.,])" + v + " points\\b").test(prose.join(" "))) bad.push("a Classic and Draft sum " + v + " is printed"); });
  if (!/never added/.test(F.basis)) bad.push("the basis does not say the two are never added"); return bad; };
const swap7 = clone(F1); swap7.classic.sections.push(swap7.draft.sections[0]);
const myT7 = LIVE.history.current[LIVE.history.current.length - 1].total_points, d7 = MC.draft.standings.find((s) => s.name === MC.draft.me);
const sum7 = clone(F1); sum7.classic.sections[1].notes.push("All told " + (myT7 + d7.pf) + " points.");
const sum7c = clone(F1); sum7c.classic.sections[1].rows.push({ k: "Both games", cells: [String(myT7 + d7.pts)].concat(sum7c.classic.sections[1].cols.slice(1).map(() => "")) });
const named7 = clone(F1); named7.classic.sections[0].rows[0].note += " " + dOnly[0] + " 12% to win.";
// controls: a shared team named in a Classic note, and a rank that merely contains a sum's digits, are not breaches
const ctl7 = clone(F1); ctl7.classic.sections[0].rows[0].note += (shared.length ? " " + shared[0] + " 12% to win." : "") + " Ranked " + (myT7 + d7.pts) + "k and 4." + (myT7 + d7.pf) + "m.";
const n3b = n3(FULL).concat(n3(F1));
ok("7 the Classic sections are the three Classic ones and none of them is under draft; no Draft-only team in a Classic section and no Classic-only name in a Draft one, as whole names (" + shared.length + " teams in both games may be named); no Classic + Draft sum as a whole cell or as points in the prose; the basis says they are never added; mutations: a Draft section among the Classic ones, a Draft team named in a Classic note, a sum in the prose and a sum as a cell are each caught; controls: a team in both games and a rank holding a sum's digits are not",
  n3b.length === 0 && n3(swap7).length > 0 && n3(named7).length > 0 && n3(sum7).length > 0 && n3(sum7c).length > 0 && n3(ctl7).length === 0,
  n3b.join("; ") || ("shared: " + (shared.join(", ") || "none") + (n3(ctl7).length ? "; the control fired: " + n3(ctl7).join("; ") : "")));

/* ═════════ 8. privacy ═════════ */
const NAMEKEY = /"(player_name|player_first_name|player_last_name|first_name|last_name|firstName|lastName)"\s*:/;
const calTxt = fs.readFileSync(path.join(ROOT, "data", "forecast_cal.json"), "utf8");
ok("8 no key named player_name, first or last name in data/forecast.json or data/forecast_cal.json; mutation: a planted player_name is caught", !NAMEKEY.test(committed) && !NAMEKEY.test(calTxt) && NAMEKEY.test(JSON.stringify(Object.assign(clone(F1), { x: { player_name: "x" } }))));

/* ═════════ 9. a feed that fails says what it could not do ═════════ */
/* every gap the build records is said, with its own reason, in the part of the forecast it belongs to (review of E-234: one
   "not forecast" anywhere used to vouch for all of them) */
const gapSilent = (F, gaps) => { const ov = F.classic.sections.find((s) => s.title === "Overall rank"), h = F.classic.sections.find((s) => /^Head-to-head/.test(s.title));
  const inRows = (s, why, k) => !!s && s.rows.some((r) => (k === undefined || r.k === k) && (r.note || "").indexOf(why) >= 0);
  return gaps.map((g) => { let m;
    if ((m = /^overall: (.+)$/.exec(g))) return inRows(ov, m[1]) ? null : "overall silent";
    if ((m = /^h2h: (.+)$/.exec(g))) return inRows(h, m[1]) ? null : "head-to-head silent";
    if ((m = /^h2h (.+?): (.+)$/.exec(g))) return inRows(h, m[2], m[1]) ? null : "head-to-head league " + m[1] + " silent";
    if ((m = /^cup: (.+)$/.exec(g))) return F.classic.cup.indexOf(m[1]) >= 0 ? null : "cup silent";
    return "a gap of no known kind: " + g; }).filter(Boolean); };
const cases = [
  ["no feed at all", { feed: null }],
  ["the whole feed failed", { feed: { at: LIVE.fetched_at, why: "HTTP 503 planted" } }],
  ["one head-to-head league failed", { feed: Object.assign(clone(FEED), { h2h: [Object.assign(clone(FEED.h2h[0]), { why: "HTTP 404 planted" }), FEED.h2h[1]] }) }],
  ["the overall table could not be read", { feed: Object.assign(clone(FEED), { overall: { why: "no page of the overall table could be read" } }) }],
];
const fres = cases.map(([lab, tw]) => { try { const F = build({ live: LIVE, tweak: tw }); return { lab, F, err: null }; } catch (e) { return { lab, F: null, err: e.message }; } });
const saidOf = (lab, F, gaps) => { if (!F) return lab + ": no forecast"; const ov = F.classic.sections[1], h = F.classic.sections[2], bad = [];
  if (lab !== "one head-to-head league failed" && !/Not forecast on this refresh/.test(ov.rows[0].note || "")) bad.push("overall silent");
  if (/no feed|whole feed/.test(lab) && !(/Not forecast on this refresh/.test(h.rows[0].note || "") && /was not read on this refresh/.test(F.classic.cup))) bad.push("head-to-head or cup silent");
  if (/one head-to-head/.test(lab) && !h.rows.some((r) => /could not be read \(HTTP 404 planted\)/.test(r.note || ""))) bad.push("the failed league is silent");
  if (/one head-to-head/.test(lab) && !h.rows.some((r) => parseR(r.cells[2]))) bad.push("the league that was read is not forecast");
  if (!gaps.length) bad.push("no gap recorded");
  gapSilent(F, gaps).forEach((x) => bad.push(x));
  if (schemaBad(F).length || lawsBad(F, LIVE).length) bad.push("schema or laws: " + schemaBad(F).concat(lawsBad(F, LIVE)).join(", "));
  if (!h.rows.length) bad.push("the head-to-head section is empty (the ledger check needs its rows)");
  return bad.length ? lab + ": " + bad.join(", ") : null; };
const said = fres.map((x) => (x.F ? saidOf(x.lab, x.F, x.F._debug.gaps) : x.lab + ": threw " + x.err)).filter(Boolean);
// mutations through the same rule: the overall gap left silent; the cup's reason dropped while the overall row still speaks
const g0 = fres[0].F ? fres[0].F._debug.gaps : [];
const silentOv = clone(fres[0].F); silentOv.classic.sections[1].rows[0].note = "";
const cupWhy = (g0.find((g) => /^cup: /.test(g)) || "cup: ").slice(5), silentCup = clone(fres[0].F); silentCup.classic.cup = silentCup.classic.cup.replace(cupWhy, "");
const mOv = saidOf("no feed at all", silentOv, g0) || "", mCup = saidOf("no feed at all", silentCup, g0) || "";
ok("9 a failed fetch (none, all of it, one head-to-head league, the overall table) gives a forecast that says what it could not do, each gap with its own reason in its own part (the overall rows, that league's row, the cup line), keeps its schema and its laws, and never throws; mutations through the same rule: the overall gap left silent, and the cup's reason dropped while the overall row still speaks, are each caught",
  said.length === 0 && /overall silent/.test(mOv) && /cup silent/.test(mCup) && !/overall silent/.test(mCup),
  said.join("; ") || fres.map((x) => x.lab + " (" + x.F._debug.gaps.length + " gaps said)").join(", "));

/* F0 of the review of E-234: without the game's chip counts the field's chips come from the rivals' own, never twice (inside kappa
   and again as each rival's held chips) and never dropped from the field's weeks to come; the notes say which source was used */
const dbgFull = FULL._debug, dbgNull = fres[0].F._debug, kIncl = CAL.constants.kappaIncl.value;
const chipBad = (F, d, dFull) => { const bad = [];
  if (dFull.chipSource !== "game") bad.push("the committed block's own build did not use the game's chip counts (" + dFull.chipSource + ")");
  if (d.chipSource !== "rivals") bad.push("no-feed chip source " + d.chipSource);
  if (!(Math.abs(d.kappa - dFull.kappa) < Math.abs(kIncl - dFull.kappa))) bad.push("kappa " + d.kappa.toFixed(4) + " is no nearer the game's " + dFull.kappa.toFixed(4) + " than the chips-inside " + kIncl);
  if (!(Object.values(d.boostF).every((b) => b > 0))) bad.push("the field's chips to come were dropped");
  const said_ = F.classic.sections[0].notes.some((n) => /chip counts were not read on this refresh/.test(n)), saidFull = FULL.classic.sections[0].notes.some((n) => /chip counts were not read/.test(n));
  if (!said_) bad.push("the mini-league notes do not say the chip counts were not read"); if (saidFull) bad.push("the full build says the chip counts were not read");
  return bad; };
const cbNull = chipBad(fres[0].F, dbgNull, dbgFull);
const mutK = mutantFC("if (CR.length >= 3 && CR.every((r) => r.gw in boostPast)) {", "if (haveChipCounts && CR.length >= 3 && CR.every((r) => r.gw in boostPast)) {");
const mutN = mutantFC("if (!haveChipCounts) miniSection.notes.push(chipNote);", "void chipNote;");
const bK = mutK.build({ root: ROOT, sims: SMALL, live: LIVE, tweak: { feed: null } }), bN = mutN.build({ root: ROOT, sims: SMALL, live: LIVE, tweak: { feed: null } });
ok("9b with no chip counts the field's chips are estimated from the rivals' own: kappa " + dbgNull.kappa.toFixed(4) + " against the game's " + dbgFull.kappa.toFixed(4) + " (the chips-inside " + kIncl + "), the field's chips to come kept, and the notes say so; mutations: the old chips-inside kappa and a silent note are each caught",
  cbNull.length === 0 && chipBad(bK, bK._debug, dbgFull).length > 0 && chipBad(bN, bN._debug, dbgFull).length > 0, cbNull.join("; "));

/* ═════════ 10. N5: every chance is named as drawn; the biggest uncertainty is stated ═════════ */
ok("10 both games say their chances are as drawn, not calibrated (N5, E-229), and the Classic mini-leagues state the biggest unknown, whether the plan's edge is real, in numbers", /as drawn, not calibrated/.test(FULL.classic.basis) && /as drawn, not calibrated/.test(FULL.draft.basis) &&
  /^The biggest unknown is whether the plan's edge is real: [+−]\d+\.\d a week over the field on the plan, [+−]\d+\.\d a week on your record so far\./.test(FULL.classic.sections[0].notes[0]));

/* ═════════ 11. the record (data/forecast_cal.json) ═════════ */
const origins = CAL.provenance.origins, miss = CAL.provenance.missing, oGw = origins.map((o) => o.gw);
/* Every finished deadline is either an origin or listed as missing, once, with a reason pipeline/forecast_cal.cjs gives when it
   re-derives the week from git (no block before the deadline, no engine at that commit, a block that does not parse, or a block
   for another gameweek). A gap in the middle of the record is allowed when it is named that way (review of E-234: a week whose
   block was never committed before its deadline is a fact of history, not a fault to loosen a test for). With git history
   present, 11c re-derives every reason as well. */
const reasonOk = (why, g) => { if (typeof why !== "string" || !why.trim()) return false; let m;
  if ((m = /^no engine block \(data\/mc_data\.json\) was committed before the GW(\d+) deadline$/.exec(why))) return +m[1] === g;
  if ((m = /^the block at that commit is for GW(\d+|\?)$/.exec(why))) return m[1] !== String(g);
  return why === "the commit before the deadline holds no src/mc_engine.js" || why === "the block at that commit does not parse"; };
const covers = (C, lastFin) => { const o = C.provenance.origins.map((x) => x.gw), m = C.provenance.missing; if (!o.length) return false;
  for (let g = 1; g <= lastFin; g++) { const nO = o.filter((x) => x === g).length, mm = m.filter((x) => x.gw === g); if (nO + mm.length !== 1) return false; if (mm.length && !reasonOk(mm[0].why, g)) return false; }
  return o.every((g) => g >= 1 && g <= lastFin) && m.every((x) => x.gw >= 1 && x.gw <= lastFin); };
const dropped = clone(CAL); dropped.provenance.origins = dropped.provenance.origins.filter((o) => o.gw !== 9);
const toMissing = (why) => { const c = clone(CAL); c.provenance.origins = c.provenance.origins.filter((o) => o.gw !== 9); c.provenance.missing.push({ gw: 9, commit: "0000000", why }); return c; };
const namedGap = toMissing("the block at that commit is for GW8"), noReason = toMissing(""), madeUp = toMissing("left out by hand");
ok("11a every finished deadline, GW1 to GW" + last + " (the block's last finished one), is either an origin or listed as missing once with a reason the record re-derives (" + miss.length + " missing: GW" + miss.map((m) => m.gw).join(", GW") + "); mutations: an origin dropped, a missing week with no reason and one with a made-up reason are each caught; control: a week in the middle missing for a block of another gameweek is accepted",
  covers(CAL, last) && CAL.lastFinished === last && !covers(dropped, last) && !covers(noReason, last) && !covers(madeUp, last) && covers(namedGap, last),
  "origins " + origins.map((o) => "GW" + o.gw + " " + o.commit).join(", ") + "; missing " + miss.map((m) => "GW" + m.gw).join(" ") + " (" + (miss[0] && miss[0].why) + ")");
const STORE = require(path.join(ROOT, "pipeline", "origin_store.cjs"));
let gitOk = true; try { cp.execFileSync("git", ["-C", ROOT, "cat-file", "-e", origins[0].commit + "^{commit}"], { stdio: "ignore" }); } catch (e) { gitOk = false; }
const snapOk = !!(STORE.loadIndex(ROOT) && origins.every((o) => STORE.archiveHas(ROOT, o.gw, "data/mc_data.json")));
if (gitOk || snapOk) {
  const readMc = (commit) => JSON.parse(STORE.readAtText(ROOT, commit, "data/mc_data.json"));
  const badO = origins.filter((o) => { try { const M = readMc(o.commit);
    const blob = STORE.blobAt(ROOT, o.commit, "data/mc_data.json"); return M.gw.next !== o.gw || blob !== o.blob || M.asOf !== o.blockAsOf; } catch (e) { return true; } });
  const wrong = clone(CAL); wrong.provenance.origins[2].gw = 99;
  const badW = wrong.provenance.origins.filter((o) => { try { const M = readMc(o.commit); return M.gw.next !== o.gw; } catch (e) { return true; } });
  ok("11b every origin's commit holds a block whose gw.next is that origin's gameweek, with the recorded blob and time (re-read from git, or from the committed snapshot when a squash merge has dropped that ancestry); mutation: an origin filed under the wrong gameweek is caught", badO.length === 0 && badW.length === 1, badO.map((o) => "GW" + o.gw).join(", "));
  const refit = CALB.build({ root: ROOT }), refitD = CALB.build({ root: ROOT, drop: [9] });
  ok("11c data/forecast_cal.json is what pipeline/forecast_cal.cjs fits from git or the committed snapshots on this block, constant for constant; mutation: the fit with GW9 left out differs and fails the coverage rule", JSON.stringify(refit) === JSON.stringify(CAL) && JSON.stringify(refitD.constants) !== JSON.stringify(CAL.constants) && !covers(refitD, last),
    "plan factor " + CAL.constants.plan.factor + " (" + CAL.constants.plan.factorLow + "–" + CAL.constants.plan.factorHigh + "), kappa " + CAL.constants.kappaIncl.value + ", Draft level " + CAL.constants.draft.level);
} else {
  skip("11b and 11c (the record re-read and refitted from git or the committed snapshots)", "NOT RUN: this checkout has neither git history holding " + origins[0].commit + " nor the committed origin snapshots, so the origins could not be re-read");
}
ok("11d every fitted constant carries its standard error, weeks and provenance, and the forecast names the weeks it rests on", ["kappaIncl", "engineField"].every((k) => Number.isFinite(CAL.constants[k].value) && Number.isFinite(CAL.constants[k].se) && CAL.constants[k].weeks === origins.length) &&
  Number.isFinite(CAL.constants.plan.sSe) && Number.isFinite(CAL.constants.plan.relativeSd) && CAL.constants.plan.weeks === origins.length && typeof CAL.constants.plan.prior.source === "string" &&
  Number.isFinite(CAL.constants.draft.slopeSe) && typeof CAL.fittedOn === "string" && FULL.classic.basis.indexOf("GW" + CAL.window.from + "–" + CAL.window.to) >= 0 && FULL.source.indexOf("GW" + CAL.window.from + "–" + CAL.window.to) >= 0);

/* ═════════ 12. the chain runs the stage between WEEKLY and PRECOMPUTE, once ═════════ */
const chain = fs.readFileSync(path.join(ROOT, "pipeline", "fullchain.sh"), "utf8").split("\n");
// the stage line may name its log for the chain to print on a failure (st NAME rc [log])
const chainBad = (ls) => { const at = (re) => ls.findIndex((l) => re.test(l)), iF = at(/^node pipeline\/forecast\.cjs > pipeline\/logs\/forecast\.log 2>&1; st FORECAST \$\?( pipeline\/logs\/forecast\.log)?$/);
  return iF >= 0 && iF > at(/st SEASON /) && iF > at(/st WEEKLY /) && iF < at(/st PRECOMPUTE /) && ls.filter((l) => /forecast\.cjs/.test(l)).length === 1 ? null : "the FORECAST stage is missing, out of place or run twice"; };
const iF0 = chain.findIndex((l) => /st FORECAST /.test(l)), iP0 = chain.findIndex((l) => /st PRECOMPUTE /.test(l));
const late = chain.slice(); if (iF0 >= 0 && iP0 >= 0) { const [ln] = late.splice(iF0, 1); late.splice(late.findIndex((l) => /st PRECOMPUTE /.test(l)) + 1, 0, ln); }
const twice = chain.slice(); if (iF0 >= 0) twice.splice(iF0, 0, chain[iF0]);
ok("12 pipeline/fullchain.sh runs the stage once, after SEASON and WEEKLY and before PRECOMPUTE; mutations: the stage moved after PRECOMPUTE and run twice are each caught", chainBad(chain) === null && chainBad(late) !== null && chainBad(twice) !== null, chainBad(chain) || "");

console.log("SUITE forecast " + pass + "/" + (pass + fail) + (skipped ? " · " + skipped + " skipped" : "") + " · " + ((Date.now() - t0) / 1000).toFixed(1) + " s");
process.exit(fail ? 1 : 0);
