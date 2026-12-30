/*
 * qa/smoke.cjs — the UX-standard suite (CLAUDE.md H1 "smoke" row, Part G, CONTRACT §7).
 *
 * Drives the real UI in Chromium through qa/harness.cjs. Every gate in Part G is one or
 * more named checks; the error-ledger regressions carry their E-number in the name so
 * ERRORS.md can point at the assertion that holds the rule.
 *
 * One browser, serial pages, one esbuild bundle reused for every page (4 CPUs).
 *
 * Run: node qa/smoke.cjs
 */

"use strict";

const path = require("path");
const H = require(path.join(__dirname, "harness.cjs"));

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist", "index.html");
const LIVE = require(path.join(ROOT, "data", "live.json"));
// The engine is required here for ONE reason: the panel checks below compare what the screen
// prints against what the engine computes, rather than against a number typed into the test.
const ENG = require(path.join(ROOT, "src", "engine.js"));
// v110 D1 (E-114): the solved plan and the build's precomputed results, read only to know which card the landing must
// show and what the solved card recommends; every figure compared below is read from them or from the snapshot.
const PLAN = require(path.join(ROOT, "data", "plan.json"));
const PRE = require(path.join(ROOT, "data", "pre.json"));
/* E-259 (19 Dec 2026, the review's T3): the committed snapshot carries no cup or head-to-head feed, so no page built from it lays out a
   drawn Classic match row. This builds a copy of the app whose PRE carries the matches qa/lib_matchups.cjs plants on the snapshot (the
   pipeline's own matchups() call) and their chances (the pipeline's own certainty build, 1000 draws), with what that feed implies
   (expected()): MATCH-3 holds the copy's Plan table and Now block to it. Nothing here is written to the tree. With pastStop the
   engine's chip stop is set to the week before the next (19 Dec 2026's second read: from GW20 no Classic match is chanced, and
   MATCH-3 had no layout for it): every match then sits in the fixtures after, and MATCH-4 holds the page to it in any week. */
function plantedMatches(opts) {
  try {
    const pastStop = !!(opts && opts.pastStop);
    const fs = require("fs"), LMU = require(path.join(__dirname, "lib_matchups.cjs")), MCE = require(path.join(ROOT, "src", "mc_engine.js"));
    const MC = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8"));
    const live = LMU.plantLive(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8")));
    const EX = LMU.expected(live.matchupFeed, MCE.create(MC).CFG.classicEnd);
    const P2 = JSON.parse(JSON.stringify(PRE));
    const E2 = MCE.create(MC); if (pastStop) E2.CFG.classicEnd = MC.gw.next - 1;
    P2.matchups = require(path.join(ROOT, "pipeline", "matchups.cjs")).matchups(E2, MC, live);
    if (!P2.matchups || !P2.matchups.classic || P2.matchups.classic.ok !== true) return { why: "the planted matches did not build" + (P2.matchups && P2.matchups.classic ? ": " + P2.matchups.classic.why : "") };
    // past the stop no Classic match is chanced, so the block's own chances stand (its Draft head-to-heads)
    if (!pastStop) P2.certainty = require(path.join(ROOT, "pipeline", "certainty.cjs")).build({ root: ROOT, n: 1000, inputs: { MC: MC, PLAN: PLAN, PRE: P2 } });
    const src = fs.readFileSync(H.appPath, "utf8"), parts = src.split("\nconst PRE = ");
    if (parts.length !== 2) return { why: "the app holds its PRE block " + (parts.length - 1) + " times, not once" };
    const end = parts[1].indexOf(";\n");
    if (end < 0) return { why: "the app's PRE block has no end" };
    const rows = [].concat.apply([], P2.matchups.classic.weeks.map(function (w) { return w.matches.map(function (m) { return { gw: w.gw, why: m.why, entry: m.entry }; }); }));
    const lat = (P2.matchups.classic.later || []).filter(function (w) { return w.gw === MC.gw.next; })[0];
    return { html: H.buildPage({ appSource: parts[0] + "\nconst PRE = " + JSON.stringify(P2) + parts[1].slice(end) }), EX: EX, next: MC.gw.next, rows: rows,
      horizon: E2.CFG.classicEnd, laterNext: lat ? lat.matches.length : 0, weeksN: P2.matchups.classic.weeks.length,
      unread: "Not read in this build: Planted H2H Not Read: " + LMU.PLANT.NOREAD_WHY + "." };
  } catch (e) { return { why: String((e && e.message) || e).split("\n")[0] }; }
}

// E-084: these were "2026-09-11T08:00:00Z" and "2026-09-12T15:00:00Z" — the Friday and the
// Saturday of GW4. The snapshot moved on to GW6 and every clock-relative check in this suite
// went red on an app that was correct. Both are derived from the snapshot's own is_next event
// now, so a refresh moves them with it (E-011).
const isoAt = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
const NEXT_EV = LIVE.events.filter(function (e) { return e.is_next; })[0] || LIVE.events[LIVE.events.length - 1];
const NEXT_DL = Date.parse(NEXT_EV.deadline_time);
const NEXT_LAST_KO = Math.max.apply(null, [NEXT_DL].concat(
  LIVE.fixtures.filter(function (f) { return Number(f.event) === Number(LIVE.next_event); })
    .map(function (f) { return Date.parse(f.kickoff_time); }).filter(isFinite)));
const NOW = isoAt(NEXT_DL - 26 * 3600000);          // the day before the next deadline
const LIVE_NOW = isoAt(NEXT_DL + 5 * 3600000);      // inside the live window of the next gameweek
// v110 D0: nine tabs — odds and review join before lab (GAP_v110 D4, D5). Every count below is TABS.length, and
// "suite-TABS-equal-the-app-tab-strip" compares this list once with the rendered .tabi ids, so the two cannot drift.
const TABS = ["command", "plan", "squad", "rivals", "draft", "chips", "odds", "review", "lab"];
const PRIMARY = { command: "cmd-stand", plan: "plan-solved", squad: "sq-fifteen", rivals: "rv-december", draft: "df-assault", chips: "ch-now", odds: "od-next", review: "rw-classic", lab: "lab-data" };
const TOKENS = ["--amb", "--bg", "--bg2", "--bg3", "--blu", "--cyn", "--dim", "--err", "--focus", "--grn", "--grn2", "--line", "--mute", "--ok", "--pnk", "--pnk2", "--pur", "--shadow", "--text", "--warn", "--wht"];
const FLOORS = { ".btn": 44, ".btn-sm": 32, ".btn-ic": 44, ".tabi": 52, ".sec-h": 48, ".menu-i": 44, ".inp": 44, ".row": 38, ".reveal": 44 };
const GAKPO = 367;

// ---------------------------------------------------------------- small helpers

function words(s) { return String(s || "").trim().split(/\s+/).filter(Boolean).length; }

/* v110 D0 · the tab strip rule (CLAUDE.md Part G, 27 Sep 2026), measured rather than read from the stylesheet: every
   child of .tabs by its client rect (an element walk — a strip can clip or scroll while the document's scrollWidth
   stays pinned at the viewport), the strip's own scroll box and the document's, and each label's natural width (a
   clone with no max-width) against the width it was given. Returns plain numbers for the suite to judge. */
function stripProbe() {
  const tabs = document.querySelector(".tabs");
  const cells = Array.prototype.map.call(tabs ? tabs.children : [], function (e) {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), sp = e.querySelector("span");
    const inner = r.width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let label = null;
    if (sp) {
      const ls = getComputedStyle(sp), c = sp.cloneNode(true);
      c.style.cssText = "position:absolute;visibility:hidden;max-width:none;white-space:nowrap;overflow:visible;display:inline";
      e.appendChild(c); const natural = c.getBoundingClientRect().width; c.remove();
      label = { shown: ls.display !== "none" && ls.visibility !== "hidden", fs: parseFloat(ls.fontSize), natural: natural, rendered: sp.getBoundingClientRect().width };
    }
    return { id: e.getAttribute("data-tab"), left: r.left, right: r.right, w: r.width, h: r.height, inner: inner, aria: e.getAttribute("aria-label") || "", label: label };
  });
  return { vw: window.innerWidth, docSW: document.documentElement.scrollWidth, docCW: document.documentElement.clientWidth,
    stripSW: tabs ? tabs.scrollWidth : -1, stripCW: tabs ? tabs.clientWidth : -1, cells: cells };
}
/* Judges one stripProbe reading against the rule: at every width the strip fits (document, strip box and element
   walk), the cells are equal, at least Apple's 28 wide (HIG minimum; nine cells cannot reach 44, the named exception in Part G) and 24 by WCAG 2.5.8, and 52 high (Part G), and each keeps its name in
   aria-label; wider than 380px every label is shown at 11px or more and uncut; at 380px and narrower the cells are
   icon-only. Returns the list of breaches, empty when the reading passes. */
function stripBreaches(m, count) {
  const bad = [];
  const w = m.vw, widths = m.cells.map(function (c) { return c.w; });
  if (m.cells.length !== count) bad.push(w + ": " + m.cells.length + " cells, not " + count);
  if (m.docSW > m.docCW) bad.push(w + ": document scrollWidth " + m.docSW + " > " + m.docCW);
  if (m.stripSW > m.stripCW) bad.push(w + ": strip scrollWidth " + m.stripSW + " > " + m.stripCW);
  if (widths.length && Math.max.apply(null, widths) - Math.min.apply(null, widths) > 1) bad.push(w + ": widths spread " + (Math.max.apply(null, widths) - Math.min.apply(null, widths)).toFixed(2));
  m.cells.forEach(function (c) {
    if (c.left < -0.5 || c.right > w + 0.5) bad.push(w + ": " + c.id + " spans " + c.left.toFixed(2) + "–" + c.right.toFixed(2));
    if (c.w < 28 || c.h < 28) bad.push(w + ": " + c.id + " is " + c.w.toFixed(2) + "x" + c.h.toFixed(2) + " (Apple's minimum 28x28; WCAG 2.5.8 floor 24x24)");
    if (c.h < 52 - 0.5) bad.push(w + ": " + c.id + " is " + c.h.toFixed(2) + " high (Part G .tabi 52)");
    if (!c.aria.trim()) bad.push(w + ": " + c.id + " has no aria-label");
    if (!c.label) { bad.push(w + ": " + c.id + " has no label span"); return; }
    if (w > 380) {
      if (!c.label.shown) bad.push(w + ": " + c.id + " label hidden");
      else if (c.label.fs < 11) bad.push(w + ": " + c.id + " label " + c.label.fs + "px (floor 11)");
      else if (c.label.natural > c.label.rendered + 0.01 || c.label.natural > c.inner + 0.01) bad.push(w + ": " + c.id + " label cut, " + c.label.natural.toFixed(2) + "px in " + Math.min(c.label.rendered, c.inner).toFixed(2));
    } else if (c.label.shown) bad.push(w + ": " + c.id + " label shown at " + w + "px, where the rule is icon-only");
  });
  return bad;
}
function stripSummary(m) {
  const shown = m.cells.filter(function (c) { return c.label && c.label.shown; });
  const tight = shown.map(function (c) { return { id: c.id, room: c.inner - c.label.natural, natural: c.label.natural }; }).sort(function (a, b) { return a.room - b.room; })[0];
  return m.vw + "px: " + m.cells.length + " × " + (m.cells[0] ? m.cells[0].w.toFixed(2) + "x" + m.cells[0].h.toFixed(2) : "?") +
    ", document " + m.docSW + "/" + m.docCW + ", strip " + m.stripSW + "/" + m.stripCW + ", " +
    (shown.length ? shown.length + " labels, tightest " + tight.id + " " + tight.natural.toFixed(2) + "px with " + tight.room.toFixed(2) + "px spare" : "icon-only");
}

function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }

/* The snapshot as it would look with the NEXT gameweek under way: the same data, plus the
   live rows and picks the API serves once the deadline has passed. Nothing else is changed,
   so current_event stays where a pre-deadline pull leaves it. */
function nextGwRunning() {
  const live = deepCopy(LIVE);
  const cur = String(LIVE.current_event), nxt = String(LIVE.next_event);
  const picks = live.picks[cur].picks;
  const rows = {};
  picks.forEach(function (p, i) { rows[p.element] = [90, 1, (i % 5) + 2, 0.2, 0.1, 0.8, 9, 20, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; });
  live.gw[nxt] = { elements: rows, fixture_xg: {} };
  live.picks[nxt] = { active_chip: null, picks: picks };
  return live;
}

/* v110 D1 (E-114): a saved state with one match price typed on the Odds tab (state.market), the setting that sets the
   solved plan aside on the landing while leaving the app's own engine untouched (src/engine.js never reads it). The
   gameweek and the team are read from the snapshot, never typed. */
function withPrice(state) {
  const s = deepCopy(state);
  const g = String(LIVE.next_event), t = LIVE.teams[0].short_name;
  s.market = {}; s.market[g] = {}; s.market[g][t] = { xg: 1.5 };
  return s;
}

/* One element's flag lifted, or added, and nothing else touched. */
function withFlag(id, on) {
  const live = deepCopy(LIVE);
  const el = live.elements.filter(function (e) { return Number(e.id) === Number(id); })[0];
  if (el) { el.status = on ? "d" : "a"; el.chance = on ? 75 : null; el.news = on ? "Knock - 75% chance of playing" : ""; }
  return live;
}

/* (11 Dec 2026, ERRORS.md E-241) The flag pair's helpers, at module level so the subject can be chosen before section 3's
   own helpers are declared. escN escapes a name for a pattern; outSaidText cuts the places where the card says a player is
   out (the convergence sentence, E-161, and a sell step for him, E-231); goneFrom is the rule: he is never captain, vice or
   a buy, and named nowhere else. pickBuy and cardVice resolve the subject to one element id, never to a name alone. */
function escN(name) { return String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function outSaidText(text, name) {
  const t = String(text).replace(/The convergence rule drops [^.]*\./g, "");
  return name ? t.replace(new RegExp("\\bSell\\s+" + escN(name) + "(?![\\w'’-])", "g"), "Sell") : t;
}
function goneFrom(name, text) {
  return !new RegExp("(Captain|vice|Buy)\\s+" + escN(name), "i").test(text) && !new RegExp(escN(name)).test(outSaidText(text, name));
}
/* The card's own buy: an element not in the saved fifteen, fit, named on the card, and the only element in the snapshot
   with that name (a namesake makes the name unreadable as an id, so no subject is better than the wrong one). */
function pickBuy(text, owned, elements, fit) {
  const named = function (n) { return elements.filter(function (e) { return e.web_name === n; }).length; };
  return elements.filter(function (e) {
    return !owned.has(Number(e.id)) && fit(e) && new RegExp(escN(e.web_name)).test(text) && named(e.web_name) === 1;
  })[0] || null;
}
/* The card's own vice, read whole up to the full stop that ends the line ("vice B.Fernandes." is B.Fernandes, not "B"),
   and resolved to the one owned element of that name; null when none or more than one. */
function cardVice(text, owned, elements) {
  const m = String(text).replace(/\s+/g, " ").match(/vice\s+(.+?)\.(?=\s|$)/);
  if (!m) return null;
  const hits = elements.filter(function (e) { return e.web_name === m[1].trim() && owned.has(Number(e.id)); });
  return hits.length === 1 ? hits[0] : null;
}

/* The candidates for the subject of the flag pair, chosen from the snapshot rather than named: flagged players who
   started their club's last three, by five-week xP. Hard-coding Gakpo meant the pair stopped testing anything the week
   his form dropped out of the solve (E-084). Until 23 Oct 2026 the subject was the first who walked into the engine's
   wildcard fifteen once unflagged; that stood in for "the card would name him" only while the card was a wildcard
   card. In a transfer week the card names its buys and its armband, not the fifteen it keeps, so the wildcard proxy
   picked Calvert-Lewin, whom the card never names flagged or not (E-189). The subject is now settled on the page itself:
   the first candidate the app's own card names once his flag is lifted (section 3). */
function flagCandidates() {
  const base = ENG.buildCtx(LIVE, null, NOW);
  return base.elList
    .filter(function (el) { return el.status !== "a" || (el.chance !== null && el.chance < 100); })
    .filter(function (el) { const g = base.gwStats[el.id]; return g && g.starts_last3 >= 3; })
    .sort(function (a, b) { return base.xp[b.id].xp5 - base.xp[a.id].xp5; })
    .slice(0, 8)
    .map(function (el) { return { id: el.id, name: el.web_name, status: el.status, chance: el.chance }; });
}

async function openAllSections(page) {
  const ids = await page.evaluate(function () {
    return Array.prototype.map.call(document.querySelectorAll(".section"), function (s) { return s.getAttribute("data-section"); });
  });
  for (const id of ids) {
    const sel = '[data-testid="sec-' + id + '"]';
    if ((await page.getAttribute(sel, "aria-expanded")) !== "true") await page.click(sel);
  }
  return ids;
}

async function openAllReveals(page) {
  const ids = await page.evaluate(function () {
    return Array.prototype.map.call(document.querySelectorAll(".reveal"), function (r) { return r.getAttribute("data-testid"); });
  });
  for (const id of ids) {
    const sel = '[data-testid="' + id + '"]';
    if ((await page.getAttribute(sel, "aria-expanded")) !== "true") await page.click(sel);
  }
  return ids;
}

async function landingText(page) {
  return page.evaluate(function () { const l = document.querySelector(".landing"); return l ? l.innerText : ""; });
}

// ---------------------------------------------------------------- the suite

async function main() {
  const missing = H.appMissing();
  if (missing) { H.assert("app-file-exists", false, missing); return H.done("smoke"); }

  // Three bundles: the shipped snapshot, the flag-lifted control, and the snapshot as it
  // looks once GW4 kicks off. buildPage() bakes inlineData into the HTML, so a scenario
  // that needs its own snapshot needs its own page.
  const html = H.buildPage({});
  const SUBJECTS = flagCandidates();
  const htmlLive = H.buildPage({ inlineData: nextGwRunning() });
  const MU = plantedMatches();
  const browser = await H.launch();

  // E-027: Playwright 1.63 looks for Chromium build 1243 while the sandbox carries 1194, so
  // launch() pins executablePath to /opt/pw-browsers/chromium when it exists and falls back
  // to Playwright's own install on the CI runner. Either way a real browser must be running
  // before a single UI claim is made, and the suite says which one it got.
  H.assert("E027-harness-launched-a-real-chromium-and-says-which-build",
    !!browser && browser.isConnected() && /^\d+\.\d+/.test(String(browser.version())),
    "chromium " + (browser ? browser.version() : "no browser") + " via " +
      (require("fs").existsSync(H.CHROMIUM_PATH) ? H.CHROMIUM_PATH + " (preinstalled)" : "the Playwright default install"));

  const pageErrors = [];
  function watch(p) {
    p.on("pageerror", function (e) { pageErrors.push(String(e && e.message ? e.message : e)); });
    p.on("console", function (m) {
      // A mocked 400 and an aborted cross-origin fetch are the point of two of the checks
      // below; only script errors count here.
      if (m.type() !== "error") return;
      const t = m.text();
      if (/Failed to load resource/i.test(t) || /net::ERR_/.test(t)) return;
      pageErrors.push("console: " + t);
    });
  }

  // A scenario gets its own BrowserContext: page.addInitScript accumulates across open()
  // calls and localStorage is shared inside a context, so reusing one page would let an
  // earlier seed rewrite mc_ui on the reload the persistence check depends on.
  let context = null, page = null;
  async function fresh(opts) {
    if (context) { await context.close(); context = null; page = null; }
    context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    watch(page);
    await H.open(page, opts);
    return page;
  }

  try {
    // ---------------------------------------------------------- 1. both modes render

    await fresh({ html: html, mode: "simple", now: NOW });
    const simple = await page.evaluate(function () {
      const root = document.querySelector(".mc-root");
      if (!root) return null;
      const first = root.querySelector(".landing, .section, .card");
      const sec = root.querySelector(".section");
      const stand = root.querySelector('[data-testid="standing"]');
      return {
        mode: root.getAttribute("data-mode"),
        landing: !!root.querySelector(".landing"),
        boundary: root.querySelectorAll(".boundary").length,
        firstIsLanding: !!first && first.classList.contains("landing"),
        beforeSections: !sec || !!(first && (first.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING)),
        beforeStanding: !stand || !!(first && (first.compareDocumentPosition(stand) & Node.DOCUMENT_POSITION_FOLLOWING)),
        tabs: root.querySelectorAll(".tabi").length,
        cardHtml: (function () { const l = root.querySelector(".landing"); return l ? l.innerHTML : ""; })(),
        panels: root.querySelectorAll(".landing .panel").length,
        plan: (function () { const l = root.querySelector(".landing"); return l ? l.getAttribute("data-plan") || "" : ""; })(),
        text: (function () { const l = root.querySelector(".landing"); return l ? l.innerText : ""; })()
      };
    });
    // v110 D1 (E-114): the app's seeded state, read back from storage once the app has written it, so the checks written
    // for the app's own card can reopen the same session with one match price typed on the Odds tab (withPrice).
    let SEEDED = null;
    try {
      await page.waitForFunction(function () { return !!window.localStorage.getItem("mc_state"); }, null, { timeout: 5000 });
      SEEDED = await page.evaluate(function () { return JSON.parse(window.localStorage.getItem("mc_state")); });
    } catch (e) { SEEDED = null; }
    const STATE_PRICE = SEEDED && Array.isArray(SEEDED.squad) && SEEDED.squad.length ? withPrice(SEEDED) : null;
    H.assert("simple-mode-renders", !!simple && simple.landing && simple.boundary === 0 && simple.mode === "simple",
      simple ? "landing=" + simple.landing + " boundary=" + simple.boundary + " mode=" + simple.mode : "no .mc-root");
    H.assert("simple-mode-landing-is-the-first-card-in-mc-root", !!simple && simple.firstIsLanding && simple.beforeSections && simple.beforeStanding,
      simple ? "firstIsLanding=" + simple.firstIsLanding + " beforeSections=" + simple.beforeSections + " beforeStanding=" + simple.beforeStanding : "no page");

    const simpleWords = simple ? words(simple.text) : -1;
    H.assert("landing-card-under-110-visible-words", simpleWords > 0 && simpleWords < 110, "visible words in .landing = " + simpleWords + " (gate < 110)");
    H.assert("landing-card-has-at-most-4-panels", !!simple && simple.panels <= 4, simple ? simple.panels + " .panel children" : "no page");

    await fresh({ html: html, mode: "full", now: NOW });
    const full = await page.evaluate(function () {
      const root = document.querySelector(".mc-root");
      if (!root) return null;
      const first = root.querySelector(".landing, .section, .card");
      const sec = root.querySelector(".section");
      return {
        mode: root.getAttribute("data-mode"), tab: root.getAttribute("data-view"),
        landing: !!root.querySelector(".landing"), boundary: root.querySelectorAll(".boundary").length,
        firstIsLanding: !!first && first.classList.contains("landing"),
        beforeSections: !sec || !!(first && (first.compareDocumentPosition(sec) & Node.DOCUMENT_POSITION_FOLLOWING)),
        tabs: root.querySelectorAll(".tabi").length,
        tabIds: Array.prototype.map.call(root.querySelectorAll(".tabi"), function (e) { return e.getAttribute("data-tab"); }),
        cardHtml: (function () { const l = root.querySelector(".landing"); return l ? l.innerHTML : ""; })()
      };
    });
    H.assert("full-mode-renders", !!full && full.landing && full.boundary === 0 && full.mode === "full" && full.tabs === TABS.length,
      full ? "landing=" + full.landing + " boundary=" + full.boundary + " tabs=" + full.tabs + " (suite TABS " + TABS.length + ")" : "no .mc-root");
    H.assert("suite-TABS-equal-the-app-tab-strip", !!full && full.tabIds.join(",") === TABS.join(","),
      full ? "rendered [" + full.tabIds.join(",") + "] · suite [" + TABS.join(",") + "]" : "no .mc-root");
    H.assert("full-mode-landing-is-the-first-card-in-mc-root", !!full && full.firstIsLanding && full.beforeSections,
      full ? "firstIsLanding=" + full.firstIsLanding + " beforeSections=" + full.beforeSections : "no page");
    H.assert("E022-both-modes-share-GwActionCard", !!simple && !!full && simple.cardHtml.length > 0 && simple.cardHtml === full.cardHtml,
      "simple " + (simple ? simple.cardHtml.length : -1) + " chars, full " + (full ? full.cardHtml.length : -1) + " chars, identical=" + (!!simple && !!full && simple.cardHtml === full.cardHtml));

    // ---------------------------------------------------------- 2. per-tab first paint

    const tabWords = {}, tabSecs = {};
    for (const t of TABS) {
      await page.click('[data-testid="tab-' + t + '"]');
      await page.waitForFunction(function (id) { const r = document.querySelector(".mc-root"); return r && r.getAttribute("data-view") === id; }, t, { timeout: 10000 });
      const r = await page.evaluate(function () {
        const root = document.querySelector(".mc-root");
        return {
          text: root.innerText,
          boundary: root.querySelectorAll(".boundary").length,
          open: Array.prototype.filter.call(root.querySelectorAll(".section"), function (s) { return s.querySelector(".sec-h").getAttribute("aria-expanded") === "true"; }).map(function (s) { return s.getAttribute("data-section"); }),
          count: root.querySelectorAll(".section").length
        };
      });
      tabWords[t] = words(r.text);
      tabSecs[t] = r;
    }
    const overWords = TABS.filter(function (t) { return tabWords[t] >= 500; });
    H.assert("every-tab-under-500-visible-words-on-first-paint", overWords.length === 0,
      TABS.map(function (t) { return t + " " + tabWords[t]; }).join(", ") + " (gate < 500)");
    H.assert("every-tab-renders-at-least-one-Section", TABS.every(function (t) { return tabSecs[t].count >= 1; }),
      TABS.map(function (t) { return t + " " + tabSecs[t].count; }).join(", "));
    const primaryBad = TABS.filter(function (t) { return tabSecs[t].open.length !== 1 || tabSecs[t].open[0] !== PRIMARY[t]; });
    H.assert("every-tab-opens-exactly-one-primary-Section", primaryBad.length === 0,
      TABS.map(function (t) { return t + " [" + tabSecs[t].open.join("|") + "] expected " + PRIMARY[t]; }).join("; "));
    H.assert("no-boundary-on-any-tab-in-either-mode",
      TABS.every(function (t) { return tabSecs[t].boundary === 0; }) && !!simple && simple.boundary === 0,
      "full-mode tabs " + TABS.map(function (t) { return t + ":" + tabSecs[t].boundary; }).join(",") + "; simple-mode landing:" + (simple ? simple.boundary : "n/a"));

    // ---------------------------------------------------------- 3. flagged player (C1 rule 2)

    const realText = simple ? simple.text : "";
    const oneLine = realText.replace(/\n/g, " ");
    const rx = (n) => new RegExp(String(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    // E-114 (v110 D1): the landing shows the solved plan (data-plan="solved") whenever PLAN and PRE share a hash, and the
    // app's own card (data-plan="app") whenever that plan is set aside. This pair was written for the app's own card, so
    // it reads that card on both pages, each opened with one match price typed on the Odds tab (withPrice); the solved
    // card is held by the check after the next one.
    async function appCard(h) {
      const p = await fresh({ html: h, mode: "simple", now: NOW, state: STATE_PRICE });
      return { text: await landingText(p), plan: await p.getAttribute(".landing", "data-plan") };
    }
    const appReal = STATE_PRICE ? await appCard(html) : { text: "", plan: "" };
    // Half one: the flag is what keeps the subject out. Control = the same snapshot with his
    // flag lifted and nothing else changed. The subject is the first candidate that control names (E-189).
    let appCtrl = { text: "", plan: "" }, appFlag = appReal, SUBJECT = null, how = "";
    if (STATE_PRICE) {
      for (const c of SUBJECTS) {
        const ctrl = await appCard(H.buildPage({ inlineData: withFlag(c.id, false) }));
        // E-241: a name shared by two elements cannot say which of them the card means, so such a candidate is passed over
        if (rx(c.name).test(ctrl.text) && LIVE.elements.filter(function (e) { return e.web_name === c.name; }).length === 1) { SUBJECT = c; appCtrl = ctrl; how = "a flagged player in the snapshot, his flag lifted for the control"; break; }
      }
    }
    // E-189: a week can have no such player (23 Oct 2026, a transfer-week card: none of the flagged starters reaches it
    // with the flag lifted). The pair is then run on the card's own buy, the same way round as half two: the shipped card
    // is the control, and the same snapshot with only his flag added must drop him. One flag apart either way.
    /* (11 Dec 2026, ERRORS.md E-241) The subject is resolved to ONE element id before a flag is planted, never by name alone
       (D3, E-012's class). On the GW15 data the app's own card was a hold card ("Captain Haaland, vice Gomez") that names no
       buy; the old search took the first unowned fit element whose name the card prints, which was a second Gomez (id 359,
       another club), flagged him, and found the owned Gomez (id 127, the vice) still on the card: red, on an app that was
       right. Now a name counts only where it is one element's alone in the snapshot (pickBuy), and a card that names no buy
       runs the pair on its own vice (cardVice), resolved to the one owned element of that name. An owned player flagged may
       be named only where the card puts him out (a sell step, E-194, E-231); never as captain, vice or a buy (gone(), below). */
    const OWNED = new Set(((SEEDED && SEEDED.squad) || []).map(function (q) { return Number(q.id); }));
    const fitEl = function (e) { return e.status === "a" && (e.chance === null || e.chance === undefined || Number(e.chance) >= 100); };
    if (!SUBJECT && STATE_PRICE) {
      const buy = pickBuy(appReal.text, OWNED, LIVE.elements, fitEl);
      if (buy) {
        SUBJECT = { id: buy.id, name: buy.web_name, status: "a, flag added by the test:", chance: 75, kind: "buy" };
        appCtrl = appReal;
        appFlag = await appCard(H.buildPage({ inlineData: withFlag(buy.id, true) }));
        how = "the card's own buy, unflagged in the snapshot, with a 75% flag added";
      }
    }
    if (!SUBJECT && STATE_PRICE) {
      const vice = cardVice(appReal.text, OWNED, LIVE.elements);
      if (vice && fitEl(vice)) {
        SUBJECT = { id: vice.id, name: vice.web_name, status: "a, flag added by the test:", chance: 75, kind: "vice" };
        appCtrl = appReal;
        appFlag = await appCard(H.buildPage({ inlineData: withFlag(vice.id, true) }));
        how = "the card names no buy, so its own vice (owned, id-resolved), unflagged in the snapshot, with a 75% flag added";
      }
    }
    const ctrlText = appCtrl.text;
    const subjectOut = function (subj, ctrl, flagged) {
      if (!subj) return false;
      if (subj.kind === "vice") return new RegExp("vice\\s+" + subj.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\.(?=\\s|$)").test(ctrl.replace(/\n/g, " ")) && goneFrom(subj.name, flagged.replace(/\n/g, " "));
      return rx(subj.name).test(ctrl) && !rx(subj.name).test(flagged);
    };
    H.assert("C1-flagged-player-is-absent-from-the-recommendation",
      !!SUBJECT && appFlag.plan === "app" && appCtrl.plan === "app" && subjectOut(SUBJECT, ctrlText, appFlag.text),
      SUBJECT ? "on the app's own card (landing " + appFlag.plan + " / " + appCtrl.plan + " with a typed price): subject " + SUBJECT.name + " (id " + SUBJECT.id + ", " + how + "; status " + SUBJECT.status + " " + SUBJECT.chance +
        "%); unflagged the card names him = " + rx(SUBJECT.name).test(ctrlText) + "; flagged the card names him = " + rx(SUBJECT.name).test(appFlag.text) +
        (SUBJECT.kind === "vice" ? " (an owned vice may stay only as a sale), flagged card «" + appFlag.text.replace(/\s+/g, " ").slice(0, 110) + "»" : "")
        : "none of " + SUBJECTS.length + " flagged candidates (" + SUBJECTS.map(function (c) { return c.name; }).join(", ") + ") is named on the app's card once unflagged, the card names no fit buy whose name is one element's alone, and no owned vice resolves to one id — the control is unsound");
    /* E-241 mutations, on planted inputs so they bite in every week: (1) the GW15 namesake case — a hold card naming an owned
       Gomez as vice, with an unowned fit Gomez in the snapshot — picks no buy and resolves the vice to the owned id; the old
       name-only search would have taken the namesake; (2) an app that ignores the flag (the flagged card is the control) is
       caught on both kinds of subject; (3) "vice B.Fernandes." is read whole, not stopped at "B."; (4) an owned vice the
       flagged card sells passes, one it still names as vice or buys is caught. */
    {
      const els = [{ id: 1, web_name: "Gomez", status: "a", chance: null }, { id: 2, web_name: "Gomez", status: "a", chance: null },
        { id: 3, web_name: "Haaland", status: "a", chance: null }, { id: 4, web_name: "B.Fernandes", status: "a", chance: null }, { id: 5, web_name: "Barry", status: "a", chance: null }];
      const owned = new Set([1, 3, 4]);
      const hold = "Hold — no transfer clears the bar. THEN Captain Haaland, vice Gomez. GW15 DEADLINE";
      const oldPick = els.filter(function (e) { return !owned.has(e.id) && fitEl(e) && rx(e.web_name).test(hold); })[0];
      const v = cardVice(hold, owned, els), vB = cardVice("THEN Captain Haaland, vice B.Fernandes. GW15", owned, els);
      const bSubj = { id: 5, name: "Barry", kind: "buy" }, vSubj = { id: 1, name: "Gomez", kind: "vice" };
      const buyCard = "IN ORDER Sell Gomez · Buy Barry THEN Captain Haaland, vice B.Fernandes.";
      H.assert("C1-E241-mutations-a-namesake-is-never-the-subject-an-app-that-ignores-the-flag-is-caught-and-a-full-stop-inside-a-name-is-read-whole",
        !!oldPick && oldPick.id === 2 && pickBuy(hold, owned, els, fitEl) === null && !!v && v.id === 1 && !!vB && vB.id === 4 &&
          !subjectOut(bSubj, buyCard, buyCard) && subjectOut(bSubj, buyCard, "Hold. Captain Haaland, vice B.Fernandes.") &&
          !subjectOut(vSubj, hold, hold) && subjectOut(vSubj, hold, "IN ORDER Sell Gomez · Buy Barry THEN Captain Haaland, vice B.Fernandes.") &&
          !subjectOut(vSubj, hold, "IN ORDER Sell Janelt · Buy Gomez THEN Captain Haaland, vice B.Fernandes.") && !subjectOut(vSubj, hold, "Captain Gomez, vice Haaland."),
        "old name-only pick id " + (oldPick ? oldPick.id : "none") + " (the namesake), new pick " + JSON.stringify(pickBuy(hold, owned, els, fitEl)) + ", vice resolves to id " + (v ? v.id : "none") +
          ", «vice B.Fernandes.» resolves to id " + (vB ? vB.id : "none") + "; flag ignored caught on a buy " + !subjectOut(bSubj, buyCard, buyCard) + " and on a vice " + !subjectOut(vSubj, hold, hold) +
          "; a flagged vice sold passes " + subjectOut(vSubj, hold, "IN ORDER Sell Gomez · Buy Barry THEN Captain Haaland, vice B.Fernandes.") + ", bought or captained caught " +
          (!subjectOut(vSubj, hold, "IN ORDER Sell Janelt · Buy Gomez THEN Captain Haaland, vice B.Fernandes.") && !subjectOut(vSubj, hold, "Captain Gomez, vice Haaland.")));
    }
    // Half two: the other direction, which cannot age at all. Take whoever the shipped plan
    // actually captains, flag him, and he must leave the armband, the vice slot and the fifteen.
    const shippedCap = (oneLine.match(/Captain\s+([^,.·]+)/) || [])[1];
    const capEl = shippedCap ? LIVE.elements.filter(function (e) { return e.web_name === shippedCap.trim(); })[0] : null;
    let capFlaggedText = "";
    if (capEl) {
      const capPage = await fresh({ html: H.buildPage({ inlineData: withFlag(capEl.id, true) }), mode: "simple", now: NOW });
      capFlaggedText = (await landingText(capPage)).replace(/\n/g, " ");
    }
    // E-114: the same, on the app's own card (a typed price sets the solved plan aside): its captain, flagged, leaves it too
    const appOne = appReal.text.replace(/\n/g, " ");
    const appCap = (appOne.match(/Captain\s+([^,.·]+)/) || [])[1];
    const appCapEl = appCap ? LIVE.elements.filter(function (e) { return e.web_name === appCap.trim(); })[0] : null;
    let appCapFlagged = "";
    if (appCapEl && STATE_PRICE) {
      const acp = await fresh({ html: H.buildPage({ inlineData: withFlag(appCapEl.id, true) }), mode: "simple", now: NOW, state: STATE_PRICE });
      appCapFlagged = (await landingText(acp)).replace(/\n/g, " ");
    }
    /* E-161, E-167: a flagged player may still be NAMED on the card, inside "The convergence rule drops …", which is the
       card saying he is out; he must never be the captain, the vice, a pick or a buy. The sentence is cut before the name
       is looked for, exactly as the components twin cuts it. */
    /* (4 Dec 2026, ERRORS.md E-231) Restated for a transfer-week card. C2 step 1 makes a flagged player a forced sell, so
       in a week with a transfer to spend the app's own card answers a flag on the captain with "Sell Haaland": the card
       saying he goes, as the convergence sentence does on a wildcard card. That is the rule being kept, and this check read
       his name in the sell step as the rule being broken. He may be named only where the card says he is out, in the
       convergence sentence or as a step that sells him; never as the captain, the vice, a buy or a pick. */
    // E-241: the three helpers moved to module level unchanged (escN, outSaidText, goneFrom), so section 3's first check can use them.
    const outSaid = outSaidText;
    const gone = goneFrom;
    H.assert("C1-the-flag-rule-reads-a-sell-step-as-out-and-anything-else-as-still-in",
      gone("Haaland", "Make 2 transfers. IN ORDER Sell Haaland · Sell Diop · Buy Barry THEN Captain Isak, vice Barry") &&
      !gone("Haaland", "IN ORDER Sell Diop · Buy Haaland THEN Captain Isak") && !gone("Haaland", "Hold. Captain Haaland, vice Isak") &&
      !gone("Haaland", "Captain Isak, vice Haaland") && !gone("Haaland", "Sell Diop. Start Haaland ahead of Barry") && !gone("Haaland", "IN ORDER Sell Haalander · Buy Barry"),
      "a sell step passes; a buy, the armband, the vice, a pick and a longer name that only starts the same are each caught");
    H.assert("C1-flagged-player-is-never-captain-nor-vice",
      !!capEl && new RegExp("Captain\\s+" + shippedCap.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(oneLine) &&
      gone(shippedCap.trim(), capFlaggedText) && !!appCapEl && gone(appCap.trim(), appCapFlagged),
      (capEl ? "the shipped " + (simple ? simple.plan : "?") + " card captains " + shippedCap.trim() + " (id " + capEl.id + "); with a 75% flag on him and nothing else changed the landing reads «" +
        capFlaggedText.slice(0, 120) + "»" : "no captain could be read off the shipped landing: «" + oneLine.slice(0, 120) + "»") +
        " · the app's own card captains " + (appCap ? appCap.trim() : "nobody") + "; flagged, it reads «" + appCapFlagged.slice(0, 100) + "»");

    // E-114 (v110 D1) · the solved card: it shows exactly when the data says it should, every player it recommends is
    // unflagged in the snapshot and named on it, and a flag on one of them (its vice, named on the card) sets the plan
    // aside: the app's own card answers and leaves him out.
    {
      const w1 = PLAN.plan && PLAN.plan.ok === true && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks[0] : null;
      const ev1 = w1 ? LIVE.events.filter(function (e) { return Number(e.id) === w1.gw; })[0] : null;
      const expectSolved = !!(w1 && typeof PRE.hash === "string" && PRE.hash === PLAN.hash && w1.gw === Number(LIVE.next_event) &&
        ev1 && Date.parse(ev1.deadline_time) > Date.parse(NOW));
      const byId = {}; LIVE.elements.forEach(function (e) { byId[e.id] = e; });
      const flaggedEl = function (e) { return !e || e.status !== "a" || (e.chance !== null && e.chance !== undefined && e.chance < 100); };
      const whole = !!w1 && (w1.chip === "wildcard" || w1.chip === "freehit");
      const recIds = w1 ? (whole ? w1.squad : w1.in).concat([w1.cap, w1.vice]).filter(function (v, i, a) { return a.indexOf(v) === i; }) : [];
      const nmOf = function (id) { return byId[id] ? byId[id].web_name : "id " + id; };
      const flaggedRec = recIds.filter(function (id) { return flaggedEl(byId[id]); }).map(nmOf);
      const unnamed = recIds.filter(function (id) { return !byId[id] || !rx(byId[id].web_name).test(realText); }).map(nmOf);
      const vEl = w1 ? byId[w1.vice] : null;
      let vText = "", vPlan = "";
      if (vEl) {
        const vp = await fresh({ html: H.buildPage({ inlineData: withFlag(vEl.id, true) }), mode: "simple", now: NOW });
        vText = (await landingText(vp)).replace(/\n/g, " "); vPlan = await vp.getAttribute(".landing", "data-plan");
      }
      H.assert("C1-the-solved-landing-names-only-unflagged-players-and-a-new-flag-on-one-sets-it-aside",
        expectSolved && !!simple && simple.plan === "solved" && recIds.length > 0 && flaggedRec.length === 0 && unnamed.length === 0 &&
          // E-194: when the vice is an owned player, a flag makes him a forced sale (C2 step 1), and "Sell <him>" is the card
          // putting him out, as "The convergence rule drops …" is (E-161). He must never be captain, vice or a buy.
          !!vEl && vPlan === "app" && !new RegExp("(Captain|vice)\\s+" + vEl.web_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(vText) &&
          !rx(vEl.web_name).test(outSaid(vText).replace(new RegExp("Sell\\s+" + vEl.web_name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "")),
        "data says solved " + expectSolved + ", landing " + (simple ? simple.plan : "?") + "; " + recIds.length + " recommended, flagged " + (flaggedRec.join(",") || "none") +
          ", not named " + (unnamed.join(",") || "none") + "; vice " + (vEl ? vEl.web_name : "?") + " flagged → landing " + vPlan + " «" + vText.slice(0, 90) + "»");
    }

    // ---------------------------------------------------------- 4. type floor and touch floors

    await fresh({ html: html, mode: "full", now: NOW });
    let minFont = { px: 999, sel: "(nothing measured)" };
    const formSeen = { px: 999, n: 0, sel: "(none)" };
    const floorMin = {};
    Object.keys(FLOORS).forEach(function (k) { floorMin[k] = { min: null, where: "" }; });

    async function measure(label) {
      const r = await page.evaluate(function (FLOORS) {
        const vis = function (el) {
          const b = el.getBoundingClientRect(), cs = getComputedStyle(el);
          return b.width > 0 && b.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0;
        };
        let mn = { px: 999, sel: "" };
        Array.prototype.forEach.call(document.querySelectorAll(".mc-root *"), function (el) {
          if (el.tagName === "STYLE") return;
          if (!Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })) return;
          if (!vis(el)) return;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (isFinite(fs) && fs < mn.px) mn = { px: fs, sel: (el.getAttribute("class") || el.tagName.toLowerCase()) + " «" + el.textContent.trim().slice(0, 24) + "»" };
        });
        const fl = {};
        Object.keys(FLOORS).forEach(function (k) {
          let min = null, where = "";
          Array.prototype.forEach.call(document.querySelectorAll(".mc-root " + k), function (el) {
            if (!vis(el)) return;
            const h = el.getBoundingClientRect().height;
            if (min === null || h < min) { min = h; where = el.textContent.trim().slice(0, 24); }
          });
          fl[k] = { min: min, where: where };
        });
        let fm = { px: 999, n: 0, sel: "" };
        Array.prototype.forEach.call(document.querySelectorAll(".mc-root input, .mc-root select, .mc-root textarea"), function (el) {
          if (!vis(el)) return;
          fm.n++;
          const f3 = parseFloat(getComputedStyle(el).fontSize);
          if (isFinite(f3) && f3 < fm.px) fm = { px: f3, n: fm.n, sel: el.tagName.toLowerCase() + "[" + (el.getAttribute("data-testid") || el.getAttribute("aria-label") || "") + "]" };
        });
        return { mn: mn, fl: fl, fm: fm };
      }, FLOORS);
      if (r.mn.px < minFont.px) minFont = { px: r.mn.px, sel: r.mn.sel + " on " + label };
      formSeen.n += r.fm.n;
      if (r.fm.px < formSeen.px) formSeen.px = r.fm.px, formSeen.sel = r.fm.sel + " on " + label;
      Object.keys(FLOORS).forEach(function (k) {
        const v = r.fl[k];
        if (v.min === null) return;
        if (floorMin[k].min === null || v.min < floorMin[k].min) floorMin[k] = { min: v.min, where: v.where + " on " + label };
      });
    }

    for (const t of TABS) {
      await page.click('[data-testid="tab-' + t + '"]');
      await page.waitForTimeout(120);
      await openAllSections(page);
      await openAllReveals(page);
      await page.waitForTimeout(150);
      await measure("full/" + t);
    }
    await page.click('[data-testid="menu"]');
    await page.waitForSelector(".menu");
    await measure("full/menu");
    await page.click('[data-testid="menu"]');

    H.assert("E023-type-floor-no-visible-text-under-11px", minFont.px >= 11,
      "smallest visible computed font-size " + minFont.px + "px on " + minFont.sel + " (floor 11px)");

    Object.keys(FLOORS).forEach(function (k) {
      const got = floorMin[k];
      H.assert("E024-touch-floor-" + k.replace(".", "") + "-" + FLOORS[k] + "px",
        got.min !== null && got.min >= FLOORS[k] - 0.5,
        got.min === null ? "no visible " + k + " element was rendered anywhere" : "minimum height " + got.min.toFixed(1) + "px on «" + got.where + "» (floor " + FLOORS[k] + ")");
    });

    H.assert("E023-form-controls-are-16px-or-larger-so-focus-does-not-zoom", formSeen.n > 0 && formSeen.px >= 16,
      formSeen.n + " visible input/select/textarea readings, smallest computed font-size " + formSeen.px + "px on " + formSeen.sel + " (floor 16px, WebKit's zoom-on-focus rule)");
    {
      const hb = await page.evaluate(function () {
        const r = document.querySelector('[data-testid="refresh"]'), m = document.querySelector('[data-testid="menu"]');
        if (!r || !m) return null;
        const a = r.getBoundingClientRect(), b = m.getBoundingClientRect();
        return { rw: a.width, rh: a.height, mw: b.width, mh: b.height, gap: b.left - a.right };
      });
      H.assert("E024-header-refresh-and-menu-are-44x44-with-12px-between",
        !!hb && hb.rw >= 43.5 && hb.rh >= 43.5 && hb.mw >= 43.5 && hb.mh >= 43.5 && hb.gap >= 11.99,
        hb ? "refresh " + hb.rw.toFixed(2) + "x" + hb.rh.toFixed(2) + ", menu " + hb.mw.toFixed(2) + "x" + hb.mh.toFixed(2) + ", gap " + hb.gap.toFixed(2) + " (Apple 44x44 pt, about 12 pt between bordered controls)" : "header buttons not found");
    }

    // ---------------------------------------------------------- 5. colour tokens and hex literals

    const colour = await page.evaluate(function () {
      let decl = null;
      for (const sheet of document.styleSheets) {
        let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
        for (const rule of rules) {
          if (rule.selectorText && rule.selectorText.trim() === ".mc-root") {
            const names = [];
            for (let i = 0; i < rule.style.length; i++) if (rule.style[i].indexOf("--") === 0) names.push(rule.style[i]);
            if (names.length) decl = names.sort();
          }
        }
      }
      const clone = document.querySelector(".mc-root").cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll("style"), function (s) { s.parentNode.removeChild(s); });
      const hex = clone.innerHTML.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
      return { names: decl, hex: Array.from(new Set(hex)) };
    });
    const names = colour.names || [];
    H.assert("E025-exactly-21-colour-tokens-on-mc-root",
      names.length === 21 && names.join(",") === TOKENS.join(","),
      names.length + " custom properties declared on .mc-root: " + names.join(" "));
    H.assert("E025-zero-hex-colour-literals-in-rendered-markup", colour.hex.length === 0,
      colour.hex.length ? "found " + colour.hex.join(", ") : "none outside the single <style> block");

    /* The page shipped a second <style> in the HTML shell carrying --bg and --text again as
       raw hex, outside the token definitions and free to drift from them. Exactly one style
       block in the rendered document may carry hex, and it has to be the app's own. */
    const sheets = await page.evaluate(function () {
      return Array.prototype.map.call(document.querySelectorAll("style"), function (st) {
        const t = st.textContent || "";
        return {
          hex: Array.from(new Set(t.match(/#[0-9a-fA-F]{3,8}\b/g) || [])).length,
          inRoot: !!st.closest(".mc-root"),
          head: t.replace(/\s+/g, " ").slice(0, 48)
        };
      });
    });
    const hexSheets = sheets.filter(function (x) { return x.hex > 0; });
    H.assert("exactly-one-style-block-in-the-page-carries-hex-colour",
      hexSheets.length === 1 && hexSheets[0].inRoot,
      sheets.length + " style blocks, hex counts [" + sheets.map(function (x) { return x.hex + (x.inRoot ? " in .mc-root" : " in the shell"); }).join(", ") + "]");

    // ---------------------------------------------------------- 6. tabs and horizontal scroll

    const tabGeom = await page.evaluate(function () {
      const t = Array.prototype.map.call(document.querySelectorAll(".tabi"), function (e) {
        return { id: e.getAttribute("data-tab"), testid: e.getAttribute("data-testid"), aria: e.getAttribute("aria-label"), w: Math.round(e.getBoundingClientRect().width * 10) / 10 };
      });
      return t;
    });
    const widths = tabGeom.map(function (t) { return t.w; });
    const spread = widths.length ? Math.max.apply(null, widths) - Math.min.apply(null, widths) : 999;
    H.assert("every-TABS-entry-is-an-equal-width-icon-tab",
      tabGeom.length === TABS.length && spread <= 1 &&
      tabGeom.every(function (t, i) { return t.id === TABS[i] && t.testid === "tab-" + TABS[i] && !!t.aria; }),
      tabGeom.length + " tabs [" + tabGeom.map(function (t) { return t.id + " " + t.w + "px"; }).join(", ") + "], width spread " + spread.toFixed(1) + "px");

    /* data-tab belongs to the tab buttons and to nothing else (CONTRACT §7). The root
       carried it too, so the page exposed eight of them with "command" twice; the root's
       current tab is data-view now. */
    const tagged = await page.evaluate(function () {
      return Array.prototype.map.call(document.querySelectorAll("[data-tab]"), function (e) {
        return { id: e.getAttribute("data-tab"), tabi: /\btabi\b/.test(e.getAttribute("class") || "") };
      });
    });
    H.assert("exactly-one-data-tab-element-per-TABS-entry",
      tagged.length === TABS.length && tagged.every(function (t) { return t.tabi; }) &&
        tagged.map(function (t) { return t.id; }).join(",") === TABS.join(","),
      tagged.length + " elements carry data-tab: " + tagged.map(function (t) { return t.id + (t.tabi ? "" : " (not a tab button)"); }).join(", "));

    const scrolls = [];
    for (const w of [360, 390]) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const t of TABS) {
        await page.click('[data-testid="tab-' + t + '"]');
        await page.waitForTimeout(90);
        const r = await page.evaluate(function () { return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
        if (r.sw > r.cw) scrolls.push(w + "px/" + t + " " + r.sw + ">" + r.cw);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    H.assert("no-horizontal-scroll-at-360px-and-390px", scrolls.length === 0,
      scrolls.length ? scrolls.join("; ") : (2 * TABS.length) + " measurements (2 widths x " + TABS.length + " tabs), scrollWidth never exceeded clientWidth");

    // E-171 (16 Oct 2026) · the refresh that runs from the app. A stand-in for the viewer's connector (window.claude.use("mcp"))
    // records every call; the trigger id is read from the app's own source, never typed here.
    {
      const SRC = require("fs").readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8");
      const TRIG = ((/const REFRESH_ROUTINE = \{[^}]*trigger: "([^"]+)"/.exec(SRC)) || [])[1] || null;
      const FETCHED = Date.parse(LIVE.fetched_at);
      const stub = function (o) {
        return function (cfg) {
          window.__MCP_CALLS__ = [];
          window.claude = { use: async function (n) {
            if (n !== "mcp") return null;
            return { callTool: async function (server, tool, input) {
              window.__MCP_CALLS__.push({ server: server, tool: tool, input: input });
              if (tool === "get_trigger") return { content: [], payload: { trigger: { id: input.trigger_id, enabled: true, last_fired_at: cfg.lastFired, next_run_at: cfg.next, last_run: { status: "ROUTINE_RUN_STATUS_SUCCEEDED", fired_at: cfg.lastFired } } } };
              if (tool === "fire_trigger") { if (cfg.fireErr) { const e = new Error("stub"); e.code = cfg.fireErr; throw e; } return { content: [], payload: { ok: true } }; }
              const e = new Error("unknown tool"); e.code = "bad_request"; throw e;
            } };
          } };
        };
      };
      // its own context, closed after each case: the shared page the next checks use is never touched (E-172)
      let rctx = null;
      async function routinePage(now, cfg) {
        if (rctx) { await rctx.close(); rctx = null; }
        rctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const rp = await rctx.newPage(); watch(rp);
        await rp.addInitScript(stub(), cfg);
        await H.open(rp, { mode: "simple", now: now });
        await rp.waitForTimeout(900);
        return rp;
      }
      const calls = async function (p) { return p.evaluate(function () { return window.__MCP_CALLS__ || []; }); };
      // stale (five hours after the snapshot) and quiet (last start three hours earlier): opening starts one refresh
      const nowStale = isoAt(FETCHED + 5 * 3600000);
      const pA = await routinePage(nowStale, { lastFired: isoAt(FETCHED + 2 * 3600000), next: isoAt(FETCHED + 6 * 3600000) });
      const cA = await calls(pA), noteA = await pA.evaluate(function () { const n = document.querySelector('[data-testid="routine-note"]'); return n ? n.innerText : ""; });
      // 20 Oct 2026: refresh only 48 h before each deadline (the manager), so even stale data starts nothing on opening
      H.assert("E171-opening-stale-data-reads-the-routine-and-starts-nothing-(48-hour-rule)",
        !!TRIG && cA.length === 1 && cA[0].tool === "get_trigger" && cA.every(function (c) { return c.server === "Claude Code Remote" && c.input && c.input.trigger_id === TRIG; }) &&
          !/Refresh started/.test(noteA),
        JSON.stringify(cA).slice(0, 300) + " · note «" + noteA.slice(0, 120) + "»");
      // stale but a refresh started ten minutes ago: no second start
      const pB = await routinePage(nowStale, { lastFired: isoAt(FETCHED + 5 * 3600000 - 10 * 60000), next: isoAt(FETCHED + 6 * 3600000) });
      const cB = await calls(pB);
      H.assert("E171-a-refresh-started-inside-the-quiet-window-is-not-started-again-on-opening",
        cB.length === 1 && cB[0].tool === "get_trigger", JSON.stringify(cB).slice(0, 200));
      // fresh data: nothing starts on opening; the header button starts one and says so
      const pC = await routinePage(NOW, { lastFired: isoAt(FETCHED - 3600000), next: isoAt(FETCHED + 3600000) });
      const cC0 = await calls(pC), label = await pC.getAttribute('[data-testid="refresh"]', "aria-label");
      await pC.click('[data-testid="refresh"]'); await pC.waitForTimeout(500);
      const cC1 = await calls(pC), noteC = await pC.evaluate(function () { const n = document.querySelector('[data-testid="routine-note"]'); return n ? n.innerText : ""; });
      H.assert("E171-with-fresh-data-opening-starts-nothing-and-the-refresh-button-starts-one",
        cC0.length === 1 && cC0[0].tool === "get_trigger" && label === "Refresh everything now" && cC1.length === 2 && cC1[1].tool === "fire_trigger" && /Refresh started/.test(noteC),
        JSON.stringify(cC1).slice(0, 220) + " · label " + label + " · note «" + noteC.slice(0, 80) + "»");
      // a lapsed connector: the reason and its fix, never a generic failure
      const pD = await routinePage(nowStale, { lastFired: isoAt(FETCHED), next: isoAt(FETCHED + 6 * 3600000), fireErr: "needs_reauth" });
      await pD.click('[data-testid="refresh"]'); await pD.waitForTimeout(500);   // nothing starts on opening now (E-178): press ↻
      const errD = await pD.evaluate(function () { const n = document.querySelector('[data-testid="err"]'); return n ? n.innerText : ""; });
      H.assert("E171-a-lapsed-connector-says-reconnect-it", /Reconnect Claude Code Remote/.test(errD), "«" + errD + "»");
      if (rctx) { await rctx.close(); rctx = null; }
    }

    // 4 Dec 2026 · no table cell is cut off at 390 or 360: the horizons table's first column ("December (GW13–18)", "Season,
    // to GW38") was clipped with an ellipsis at 390. Every cell of plan-horizons, plan-wcnow-table and df-horizons is measured:
    // its content fits its box (scrollWidth ≤ clientWidth) and no cell is set to end in an ellipsis while its text overflows.
    // Self-test: a deliberately clipped cell planted in the same table must be caught, or the detector is not trusted.
    {
      const clipProbe = function (tids) {
        const out = { tables: {}, bad: [] };
        tids.forEach(function (tid) {
          const root = document.querySelector('[data-testid="' + tid + '"]');
          if (!root) { out.tables[tid] = -1; return; }
          const cells = root.querySelectorAll(".row > *");
          out.tables[tid] = cells.length;
          Array.prototype.forEach.call(cells, function (c) {
            const cs = getComputedStyle(c), txt = (c.innerText || "").replace(/\s+/g, " ").trim();
            const over = c.scrollWidth > c.clientWidth + 0.5;
            const ell = cs.textOverflow === "ellipsis" && cs.overflowX !== "visible" && c.scrollWidth > c.clientWidth;
            if (over || ell) out.bad.push(window.innerWidth + "px " + tid + " «" + txt.slice(0, 40) + "» " + c.scrollWidth + ">" + c.clientWidth + (ell ? " (ellipsis)" : ""));
          });
        });
        return out;
      };
      const plant = function (tid) {
        const root = document.querySelector('[data-testid="' + tid + '"]'), row = root ? root.querySelector(".row") : null;
        if (!row) return false;
        const sp = document.createElement("span"); sp.className = "nm"; sp.setAttribute("data-planted", "1");
        sp.style.cssText = "display:block;width:40px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
        sp.textContent = "A label far too long for its column";
        row.appendChild(sp); return true;
      };
      const unplant = function () { Array.prototype.forEach.call(document.querySelectorAll("[data-planted]"), function (e) { e.remove(); }); };
      let cctx = null;
      const clipPage = async function (tab, open, reveals) {
        if (cctx) { await cctx.close(); cctx = null; }
        cctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const cp = await cctx.newPage(); watch(cp);
        await H.open(cp, { html: html, mode: "full", now: NOW, ui: { mode: "full", tab: tab, open: open, reveals: reveals } });
        await cp.waitForTimeout(200);
        return cp;
      };
      const found = [], counts = [];
      let selfTest = null, selfNote = "";
      const cases = [["plan", { "plan-solved": true }, { "pl-horizons": true }, ["plan-horizons", "plan-wcnow-table"]],
        ["draft", { "df-assault": true }, { "df-assault-horizons": true }, ["df-horizons"]]];
      for (const c of cases) {
        const cp = await clipPage(c[0], c[1], c[2]);
        for (const w of [390, 360]) {
          await cp.setViewportSize({ width: w, height: 844 });
          await cp.waitForTimeout(120);
          const m = await cp.evaluate(clipProbe, c[3]);
          Object.keys(m.tables).forEach(function (t) { counts.push(w + "px " + t + " " + m.tables[t] + " cells"); });
          m.bad.forEach(function (b) { found.push(b); });
          if (selfTest === null && c[0] === "plan" && w === 390) {
            const planted = await cp.evaluate(plant, "plan-horizons");
            const mp = await cp.evaluate(clipProbe, ["plan-horizons"]);
            await cp.evaluate(unplant);
            selfTest = planted && mp.bad.some(function (b) { return /A label far too long/i.test(b); });
            if (!selfTest) selfNote = "planted " + planted + ", found " + JSON.stringify(mp.bad).slice(0, 200);
          }
        }
      }
      if (cctx) { await cctx.close(); cctx = null; }
      // plan-horizons must have been measured (it is the table the defect was found in)
      const measured = counts.some(function (s) { return /^390px plan-horizons [1-9]/.test(s); }) && counts.some(function (s) { return /^360px plan-horizons [1-9]/.test(s); });
      H.assert("no-cell-of-the-horizons-and-wildcard-tables-is-clipped-at-390-or-360", measured && found.length === 0,
        (found.length ? found.slice(0, 6).join("; ") : counts.join(", ")) + (measured ? "" : " · plan-horizons was not measured"));
      H.assert("clip-detector-self-test-a-planted-ellipsis-cell-is-caught", selfTest === true, "planted cell caught: " + selfTest + (selfNote ? " · " + selfNote : ""));
    }

    // 4 Dec 2026 · Export inside the claude.ai viewer. A stand-in for the viewer (window.claude.use("downloads")) records every
    // save; anchor clicks and the clipboard are counted, so the saved data is compared with what Copy writes. Outside a viewer the
    // old path runs (one anchor click, no save); in it the anchor is never clicked and save is called once per tap.
    {
      const viewerStub = function (cfg) {
        window.__SAVES__ = []; window.__ANCHORS__ = 0; window.__CLIP__ = null;
        const ac = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () { window.__ANCHORS__++; if (!cfg.keepAnchor) return; return ac.call(this); };
        try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: function (t) { window.__CLIP__ = t; return Promise.resolve(); } } }); } catch (e) { /* none */ }
        if (cfg.viewer) window.claude = { use: async function (n) {
          if (n !== "downloads" || cfg.none) return null;
          return { save: async function (o) { window.__SAVES__.push(o); if (cfg.reject) { const e = { code: cfg.reject, message: "stub" }; throw e; } return { status: "saved" }; } };
        } };
      };
      let ectx = null;
      const exportCase = async function (cfg) {
        if (ectx) { await ectx.close(); ectx = null; }
        ectx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: false });
        const ep = await ectx.newPage(); watch(ep);
        await ep.addInitScript(viewerStub, cfg);
        await H.open(ep, { html: html, mode: "full", now: NOW, ui: { mode: "full", tab: "lab", open: { "lab-export": true }, reveals: {} } });
        await ep.waitForTimeout(300);
        const btn = await ep.$('[data-testid="export-download"]');
        let clip = null;
        if (btn) {
          await ep.click('[data-testid="export-download"]'); await ep.waitForTimeout(400);
          if (await ep.$('[data-testid="export-copy"]')) { await ep.click('[data-testid="export-copy"]'); await ep.waitForTimeout(200); clip = await ep.evaluate(function () { return window.__CLIP__; }); }
        }
        const r = await ep.evaluate(function () { const t = function (id) { const n = document.querySelector('[data-testid="' + id + '"]'); return n ? n.innerText.trim() : ""; };
          return { saves: window.__SAVES__, anchors: window.__ANCHORS__, status: t("export-status"), none: t("export-unavailable") }; });
        r.button = !!btn; r.clip = clip;
        return r;
      };
      const FILE = "mc_state_gw" + LIVE.next_event + ".json";
      const sv = await exportCase({ viewer: true }), dc = await exportCase({ viewer: true, reject: "declined" }), un = await exportCase({ viewer: true, reject: "unavailable" });
      const nn = await exportCase({ viewer: true, none: true }), pl = await exportCase({ viewer: false });
      if (ectx) { await ectx.close(); ectx = null; }
      const oneSave = function (r) { return r.button && r.saves.length === 1 && r.saves[0].filename === FILE && typeof r.saves[0].data === "string" && r.saves[0].data === r.clip && (function () { try { return !!JSON.parse(r.saves[0].data); } catch (e) { return false; } })() && r.anchors === 0; };
      H.assert("export-in-the-viewer-calls-save-once-with-the-file-name-and-the-exact-json-and-never-clicks-an-anchor",
        oneSave(sv) && oneSave(dc) && oneSave(un),
        "saved " + JSON.stringify({ n: sv.saves.length, f: sv.saves[0] && sv.saves[0].filename, same: !!sv.saves[0] && sv.saves[0].data === sv.clip, anchors: sv.anchors }) + " · declined " + dc.saves.length + "/" + dc.anchors + " · unavailable " + un.saves.length + "/" + un.anchors);
      H.assert("export-in-the-viewer-says-saved-says-not-saved-quietly-on-decline-and-names-Copy-on-any-other-refusal",
        sv.status === "Saved as " + FILE + "." && dc.status === "Not saved." && /could not be saved in this view\. Use Copy instead\.$/.test(un.status),
        "«" + sv.status + "» «" + dc.status + "» «" + un.status + "»");
      H.assert("export-in-a-viewer-without-the-capability-offers-no-button-and-one-line-names-Copy",
        !nn.button && nn.none === "Saving a file is not available in this view. Use Copy instead." && nn.saves.length === 0 && nn.anchors === 0, JSON.stringify(nn).slice(0, 200));
      // the old path, and the mutation it is: without window.claude the anchor download runs (one click, no save), so the zero above is the viewer's
      H.assert("export-outside-the-viewer-keeps-the-anchor-download-in-the-tap's-own-tick",
        pl.button && pl.anchors === 1 && pl.saves.length === 0 && pl.status === "" && pl.none === "", JSON.stringify({ anchors: pl.anchors, saves: pl.saves.length, status: pl.status }));
    }

    // v110 D0 · the strip rule of CLAUDE.md Part G (27 Sep 2026), at 360, 390 and 430, by element walk.
    {
      const readings = [], breaches = [];
      for (const w of [360, 390, 430]) {
        await page.setViewportSize({ width: w, height: 844 });
        await page.waitForTimeout(90);
        const m = await page.evaluate(stripProbe);
        readings.push(stripSummary(m));
        stripBreaches(m, TABS.length).forEach(function (b) { breaches.push(b); });
      }
      await page.setViewportSize({ width: 390, height: 844 });
      H.assert("tab-strip-fits-with-labels-above-380px-and-icon-only-at-360", breaches.length === 0,
        breaches.length ? breaches.slice(0, 6).join("; ") : readings.join(" · "));
    }

    // ---------------------------------------------------------- 7. header and menu

    const header = await page.evaluate(function () {
      const h1 = document.querySelector('h1[data-testid="title"]');
      const st = document.querySelector('[data-testid="status"]');
      const rf = document.querySelector('button[data-testid="refresh"]');
      const mn = document.querySelector('button[data-testid="menu"]');
      return {
        title: h1 ? h1.textContent.trim() : "", status: st ? st.innerText.replace(/\s+/g, " ").trim() : "",
        refresh: !!rf && !!rf.getAttribute("aria-label"), menu: !!mn && !!mn.getAttribute("aria-label")
      };
    });
    H.assert("header-carries-title-status-refresh-and-menu",
      header.title.length > 0 && header.status.length > 0 && header.refresh && header.menu,
      "h1 «" + header.title + "» · status «" + header.status + "» · refresh=" + header.refresh + " · menu=" + header.menu);

    await page.click('[data-testid="menu"]');
    await page.waitForSelector(".menu");
    const menu = await page.evaluate(function () {
      return {
        all: document.querySelectorAll(".menu-i").length,
        modes: Array.prototype.map.call(document.querySelectorAll(".menu-i[data-mode]"), function (e) { return e.getAttribute("data-mode"); }),
        others: Array.prototype.map.call(document.querySelectorAll(".menu-i[data-menu]"), function (e) { return e.getAttribute("data-menu"); })
      };
    });
    /* 29 Dec 2026: the menu also carries the way in to the next gameweek's plan, one item for each part still ahead of its own
       deadline. The expected list is built from data/next_plan.json and the clock, so it is right before, between and after them. */
    const NXP = (function () { const fsN = require("fs"), f = path.join(ROOT, "data", "next_plan.json"); return fsN.existsSync(f) ? JSON.parse(fsN.readFileSync(f, "utf8")) : {}; })();
    const nextItems = [["classic", "plan-next"], ["draft", "df-next"], ["redraft", "df-redraft"]].filter(function (x) { return NXP[x[0]] && Date.parse(NXP[x[0]].until) > Date.now(); }).map(function (x) { return x[1]; });
    H.assert("header-menu-opens-with-2-mode-items-the-4-standing-ones-and-one-for-each-live-part-of-the-next-plan",
      menu.all === 6 + nextItems.length && menu.modes.length === 2 && menu.others.join() === ["guide", "glossary", "export", "import"].concat(nextItems).join() &&
      menu.modes.indexOf("simple") >= 0 && menu.modes.indexOf("full") >= 0,
      menu.all + " items: modes [" + menu.modes.join(",") + "] plus [" + menu.others.join(",") + "]");

    // ---------------------------------------------------------- 8. playbook and glossary from the menu

    await page.click('.menu-i[data-menu="guide"]');
    await page.waitForTimeout(250);
    const guide = await page.evaluate(function () {
      const root = document.querySelector(".mc-root");
      const s = root.querySelector('.section[data-section="lab-guide"]');
      return { tab: root.getAttribute("data-view"), open: s ? s.querySelector(".sec-h").getAttribute("aria-expanded") : null, chars: s ? s.innerText.trim().length : 0, menu: root.querySelectorAll(".menu").length };
    });
    H.assert("playbook-guide-renders-from-the-header-menu",
      guide.tab === "lab" && guide.open === "true" && guide.chars > 300 && guide.menu === 0,
      "tab=" + guide.tab + " open=" + guide.open + " " + guide.chars + " characters of guide text, menu closed=" + (guide.menu === 0));

    await page.click('[data-testid="menu"]');
    await page.click('.menu-i[data-menu="glossary"]');
    await page.waitForTimeout(250);
    const gloss = await page.evaluate(function () {
      const s = document.querySelector('.section[data-section="lab-gloss"]');
      return { open: s ? s.querySelector(".sec-h").getAttribute("aria-expanded") : null, rows: s ? s.querySelectorAll(".kv").length : 0, chars: s ? s.innerText.trim().length : 0 };
    });
    H.assert("glossary-renders-from-the-header-menu",
      gloss.open === "true" && gloss.rows >= 5 && gloss.chars > 150,
      "open=" + gloss.open + " " + gloss.rows + " glossary rows, " + gloss.chars + " characters");

    // ---------------------------------------------------------- 9. press feedback and reduced motion

    const active = await page.evaluate(function () {
      const hits = [];
      for (const sheet of document.styleSheets) {
        let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
        for (const rule of rules) {
          if (!rule.selectorText || rule.selectorText.indexOf(":active") < 0) continue;
          const tr = (rule.style && rule.style.transform ? rule.style.transform : "").replace(/\s+/g, "");
          if (!/scale\(0?\.97\)/.test(tr)) continue;
          const plain = rule.selectorText.split(",").map(function (s) { return s.replace(/:active/g, "").trim(); }).filter(Boolean);
          let matched = 0;
          plain.forEach(function (sel) { try { matched += document.querySelectorAll(sel).length; } catch (e) { /* skip */ } });
          hits.push({ sel: rule.selectorText.slice(0, 90), transform: tr, matched: matched });
        }
      }
      return hits;
    });
    const pressed = active.filter(function (h) { return h.matched > 0; });
    H.assert("press-feedback-active-scale-97-on-interactive-elements", pressed.length > 0,
      pressed.length ? pressed[0].transform + " on " + pressed[0].matched + " rendered elements via «" + pressed[0].sel + "»" : "no :active rule setting scale(.97) matched a rendered element");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(150);
    const reduced = await page.evaluate(function () {
      const els = Array.prototype.slice.call(document.querySelectorAll(".mc-root .btn, .mc-root .btn-sm, .mc-root .tabi, .mc-root .sec-h, .mc-root .reveal"));
      const bad = [];
      els.forEach(function (e) {
        const cs = getComputedStyle(e);
        const live = (cs.transitionDuration || "").split(",").concat((cs.animationDuration || "").split(","))
          .map(function (s) { return parseFloat(s) || 0; }).some(function (v) { return v > 0; });
        if (live) bad.push((e.getAttribute("class") || "") + " " + cs.transitionDuration + "/" + cs.animationDuration);
      });
      return { n: els.length, bad: bad };
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    H.assert("prefers-reduced-motion-kills-transitions", reduced.bad.length === 0,
      reduced.n + " interactive elements measured under the emulated media feature; still animating: " + (reduced.bad.length ? reduced.bad.slice(0, 3).join(" | ") : "none"));

    // ---------------------------------------------------------- 10. gwbar

    const gwbar = await page.evaluate(function () {
      const g = document.querySelector(".gwbar");
      if (!g) return null;
      const i = g.querySelector("i");
      return { pct: Number(g.getAttribute("data-pct")), aria: Number(g.getAttribute("aria-valuenow")), role: g.getAttribute("role"), width: i ? i.style.width : "" };
    });
    H.assert("gwbar-reports-cycle-progress-between-0-and-100",
      !!gwbar && isFinite(gwbar.pct) && gwbar.pct >= 0 && gwbar.pct <= 100 && gwbar.aria === gwbar.pct && gwbar.role === "progressbar" && gwbar.width === gwbar.pct + "%",
      gwbar ? "data-pct=" + gwbar.pct + " aria-valuenow=" + gwbar.aria + " bar width " + gwbar.width : "no .gwbar rendered");

    // ---------------------------------------------------------- 11. dead taps and the pool

    let disabled = [], blocks = null;
    for (const mode of ["full", "simple"]) {
      await fresh({ html: html, mode: mode, now: NOW });
      const tabs = mode === "full" ? TABS : ["command"];
      for (const t of tabs) {
        if (mode === "full") { await page.click('[data-testid="tab-' + t + '"]'); await page.waitForTimeout(100); await openAllSections(page); await page.waitForTimeout(120); }
        const r = await page.evaluate(function () {
          const sel = ".mc-root button, .mc-root input, .mc-root select, .mc-root textarea";
          const all = Array.prototype.slice.call(document.querySelectorAll(sel));
          return {
            total: all.length,
            dead: all.filter(function (e) { return e.disabled === true || e.getAttribute("aria-disabled") === "true"; })
              .map(function (e) { return e.getAttribute("data-testid") || e.getAttribute("class"); }),
            blocks: document.querySelectorAll(".block").length,
            confirms: document.querySelectorAll('[data-testid^="confirm-"]').length,
            squadCheck: (function () { const s = document.querySelector('.section[data-section="sq-confirm"]'); return s ? s.innerText.replace(/\s+/g, " ") : ""; })()
          };
        });
        disabled = disabled.concat(r.dead.map(function (d) { return mode + "/" + t + ":" + d; }));
        if (mode === "full" && t === "squad") blocks = r;
      }
    }
    H.assert("zero-dead-taps", disabled.length === 0,
      disabled.length ? disabled.join(", ") : "every rendered control across both modes and all " + TABS.length + " tabs was enabled");
    H.assert("pool-collapses-when-the-fifteen-is-complete",
      !!blocks && blocks.blocks === 0 && blocks.confirms === 0 && /matches the entry/.test(blocks.squadCheck),
      blocks ? blocks.blocks + " .block notices, " + blocks.confirms + " confirm controls; squad check reads «" + blocks.squadCheck.slice(0, 60) + "»" : "squad tab not measured");

    // ---------------------------------------------------------- 12. refbar (E-018: mock a 400, a 500 is retried)

    await fresh({
      html: html, mode: "full", now: NOW,
      mocks: {
        "https://fantasy.premierleague.com/**": function (route) { return route.abort(); },
        "https://api.anthropic.com/**": async function (route) {
          await new Promise(function (r) { setTimeout(r, 700); });
          return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "smoke: deliberate 400" } }) });
        }
      }
    });
    const beforeRefresh = await landingText(page);
    await page.click('[data-testid="refresh"]');
    let sawBar = false;
    try {
      await page.waitForSelector(".refbar", { timeout: 5000 });
      sawBar = true;
    } catch (e) { sawBar = false; }
    H.assert("refbar-appears-while-a-refresh-is-pending", sawBar, sawBar ? ".refbar rendered after clicking the header refresh" : ".refbar never appeared within 5s");

    let cleared = false;
    try {
      await page.waitForFunction(function () { return document.querySelectorAll(".refbar").length === 0; }, null, { timeout: 20000 });
      cleared = true;
    } catch (e) { cleared = false; }
    const after400 = await page.evaluate(function () {
      const e = document.querySelector('[data-testid="err"]');
      return { err: e ? e.innerText.replace(/\s+/g, " ").slice(0, 120) : null, bars: document.querySelectorAll(".refbar").length };
    });
    const afterRefresh = await landingText(page);
    H.assert("E018-refbar-clears-after-a-400-and-the-snapshot-is-unchanged",
      cleared && after400.bars === 0 && !!after400.err && /400/.test(after400.err) && afterRefresh === beforeRefresh,
      "cleared=" + cleared + " bars=" + after400.bars + " error «" + after400.err + "» landing unchanged=" + (afterRefresh === beforeRefresh));

    // ---------------------------------------------------------- 13. persistence (E-002 / E-022)

    // No seeded mc_ui: the harness rewrites its seed on every navigation, so the only
    // honest way to test a reload is to let the app write its own.
    await fresh({ html: html, now: NOW });
    await page.click('[data-testid="menu"]');
    await page.click('.menu-i[data-mode="full"]');
    await page.waitForTimeout(200);
    await page.click('[data-testid="tab-rivals"]');
    await page.waitForTimeout(150);
    await page.click('[data-testid="sec-rv-own"]');
    await page.click('[data-testid="sec-rv-december"]');
    await page.waitForTimeout(150);
    await page.click('[data-testid="tab-command"]');
    await page.waitForTimeout(150);
    await page.click('[data-testid="rev-ld-why"]');
    await page.waitForTimeout(150);
    await page.click('[data-testid="tab-rivals"]');
    await page.waitForTimeout(300);
    const snapBefore = await page.evaluate(function () {
      const root = document.querySelector(".mc-root");
      return {
        mode: root.getAttribute("data-mode"), tab: root.getAttribute("data-view"),
        secs: Array.prototype.map.call(root.querySelectorAll(".section"), function (s) { return s.getAttribute("data-section") + ":" + s.querySelector(".sec-h").getAttribute("aria-expanded"); })
      };
    });
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector(".mc-root");
    await page.waitForTimeout(700);
    const snapAfter = await page.evaluate(function () {
      const root = document.querySelector(".mc-root");
      return {
        mode: root.getAttribute("data-mode"), tab: root.getAttribute("data-view"),
        secs: Array.prototype.map.call(root.querySelectorAll(".section"), function (s) { return s.getAttribute("data-section") + ":" + s.querySelector(".sec-h").getAttribute("aria-expanded"); })
      };
    });
    await page.click('[data-testid="tab-command"]');
    await page.waitForTimeout(250);
    const revAfter = await page.getAttribute('[data-testid="rev-ld-why"]', "aria-expanded");
    H.assert("E002-E022-saved-tab-and-open-sections-survive-a-reload",
      snapAfter.mode === "full" && snapAfter.tab === "rivals" && snapAfter.secs.join(",") === snapBefore.secs.join(","),
      "before " + snapBefore.mode + "/" + snapBefore.tab + " [" + snapBefore.secs.join(" ") + "] · after " + snapAfter.mode + "/" + snapAfter.tab + " [" + snapAfter.secs.join(" ") + "]");
    H.assert("reveals-survive-a-reload", revAfter === "true", "rev-ld-why aria-expanded after reload = " + revAfter);

    /* iOS 27, IOS27-04 (E-135): the artifact's storage is text only, and the harness's window.storage now refuses anything
       else with a TypeError and counts it. After a session of saves and a reload the count is 0, the first save was read back
       (data-store names the copy an artifact's), and neither storage note is on screen. The seeds the harness writes are
       objects, the copy an older build saved, so every test that seeds state also proves an old object still loads. */
    {
      const st = await page.evaluate(function () {
        const r = document.querySelector(".mc-root");
        return { refused: window.__STORAGE_NONTEXT__, store: r ? r.getAttribute("data-store") : null, notes: document.querySelectorAll('[data-testid="store-none"], [data-testid="store-err"]').length };
      });
      H.assert("IOS27-04-the-app-writes-text-only-to-window-storage-and-reads-its-first-save-back",
        st.refused === 0 && st.store === "artifact" && st.notes === 0,
        "non-string set() calls refused " + st.refused + ", data-store " + JSON.stringify(st.store) + ", storage notes on screen " + st.notes);
    }

    // v110 D1 · the Command tab's dated checklist (cmd-next): a tap ticks an item, the tick is written with the state
    // through window.storage (state.done, "<gameweek>:<item>") and it survives a reload. The item is read off the page.
    {
      await fresh({ html: html, mode: "full", now: NOW, ui: { mode: "full", tab: "command", open: { "cmd-next": true }, reveals: {} } });
      let first = null;
      try {
        await page.waitForSelector('[data-testid="cmd-todo"] .todo', { timeout: 10000 });
        first = await page.evaluate(function () { const b = document.querySelector('[data-testid="cmd-todo"] .todo'); return b ? { id: b.getAttribute("data-todo"), pressed: b.getAttribute("aria-pressed") } : null; });
      } catch (e) { first = null; }
      const sel = first ? '[data-testid="cmd-todo"] .todo[data-todo="' + first.id + '"]' : "";
      const t0 = Date.now();
      let flipped = false;
      if (first) {
        await page.click(sel);
        try {
          await page.waitForFunction(function (s) { const b = document.querySelector(s); return !!b && b.getAttribute("aria-pressed") === "true"; }, sel, { timeout: 10000 });
          flipped = true;
        } catch (e) { flipped = false; }
      }
      const tickMs = Date.now() - t0;
      await page.waitForTimeout(300);
      const stored = await page.evaluate(function () {
        try { const s = JSON.parse(window.localStorage.getItem("mc_state")); return s && s.done && typeof s.done === "object" ? Object.keys(s.done).filter(function (k) { return s.done[k] === true; }) : []; }
        catch (e) { return null; }
      });
      let after = null;
      if (first) {
        await page.reload({ waitUntil: "load" });
        await page.waitForSelector(".mc-root");
        try { await page.waitForSelector(sel, { timeout: 10000 }); after = await page.getAttribute(sel, "aria-pressed"); } catch (e) { after = null; }
      }
      const key = first && Array.isArray(stored) ? stored.filter(function (k) { return /^\d+:[a-z]+$/.test(k) && k.slice(k.indexOf(":") + 1) === first.id; })[0] : null;
      H.assert("D1-a-checklist-tick-is-saved-with-the-state-and-survives-a-reload",
        !!first && first.pressed === "false" && flipped && !!key && after === "true",
        first ? "item " + first.id + " was " + first.pressed + ", after the tap " + (flipped ? "true" : "not true") + " in " + tickMs + " ms; stored ticks [" + (stored || []).join(",") + "]; after a reload " + after
          : "no checklist item rendered in cmd-next");
      console.log("(measured: checklist tick " + tickMs + " ms from tap to aria-pressed on " + (first ? first.id : "?") + ")");
    }

    // ---------------------------------------------------------- 14. the LIVE window

    await fresh({ html: htmlLive, mode: "full", now: LIVE_NOW });
    const liveLanding = await landingText(page);
    const livePts = (liveLanding.replace(/\s+/g, " ").match(/(-?\d+) points so far/) || [])[1];
    H.assert("LIVE-window-landing-shows-live-points-and-no-transfer-instruction",
      /Matches are running/.test(liveLanding) && livePts !== undefined && isFinite(Number(livePts)) &&
      !/Play Wildcard/.test(liveLanding) && !/\bSell\b/.test(liveLanding) && !/\bBuy\b/.test(liveLanding),
      "landing at " + LIVE_NOW + ": «" + liveLanding.replace(/\s+/g, " ").slice(0, 110) + "»");

    await page.click('[data-testid="tab-plan"]');
    await page.waitForTimeout(150);
    await openAllSections(page);
    await page.waitForTimeout(200);
    const livePlan = await page.evaluate(function () {
      const out = {};
      Array.prototype.forEach.call(document.querySelectorAll(".section"), function (s) {
        out[s.getAttribute("data-section")] = { text: s.innerText.replace(/\s+/g, " "), rows: s.querySelectorAll(".sec-b .row").length };
      });
      return out;
    });
    const txPanels = ["plan-tx", "plan-wc", "plan-fb"];
    const stillOpen = txPanels.filter(function (id) { return !livePlan[id] || !/Matches are running/.test(livePlan[id].text) || livePlan[id].rows > 0; });
    H.assert("LIVE-window-hides-every-transfer-panel", stillOpen.length === 0,
      stillOpen.length ? stillOpen.map(function (id) { return id + " «" + livePlan[id].text.slice(0, 70) + "»"; }).join("; ")
        : txPanels.join(", ") + " all show the whistle note and render no move rows");

    // The regression the fix closes: the snapshot still says current_event 3 (a Friday
    // pull) while GW4 is being played, so the window has to come from the clock.
    await fresh({ html: html, mode: "full", now: LIVE_NOW });
    const staleLanding = await landingText(page);
    H.assert("LIVE-window-is-keyed-on-the-clock-not-on-the-snapshot-current_event",
      /Matches are running/.test(staleLanding) && !/Play Wildcard/.test(staleLanding),
      "shipped snapshot has current_event " + LIVE.current_event + " and next_event " + LIVE.next_event +
      "; at " + LIVE_NOW + " the landing reads «" + staleLanding.replace(/\s+/g, " ").slice(0, 90) + "»");

    // ---------------------------------------------------------- 15. copy once the deadline has passed
    //
    // hoursText returned the bare word "closed" and every call site appended its own suffix,
    // so from 12:30Z on the Saturday the header read "closed to deadline" and the landing
    // "closed left, nobody flagged". Every countdown phrase is complete at its call site now.

    // 13:00Z on the Saturday is inside the live window, so the landing shows live points and
    // only the header prints a countdown; 09:00Z on the Tuesday is past the last kick-off, so
    // the landing is back and prints one too. Both times are walked, on every tab in TABS.
    // Derived from the snapshot (E-084): just after the next deadline, which is inside the live
    // window, and then past the last kick-off of that gameweek, where the landing comes back.
    const POST_DEADLINE = [isoAt(NEXT_DL + 3 * 3600000), isoAt(NEXT_LAST_KO + 14 * 3600000)];
    const brokenCopy = [];
    const headerPost = {};
    let lateLanding = "";
    for (const when of POST_DEADLINE) {
      await fresh({ html: html, mode: "full", now: when });
      for (const t of TABS) {
        await page.click('[data-testid="tab-' + t + '"]');
        await page.waitForFunction(function (id) { const r = document.querySelector(".mc-root"); return r && r.getAttribute("data-view") === id; }, t, { timeout: 10000 });
        await openAllSections(page);
        await page.waitForTimeout(160);
        const seen = await page.evaluate(function () {
          const root = document.querySelector(".mc-root");
          const st = root.querySelector('[data-testid="status"]');
          return { text: root.innerText.replace(/\s+/g, " "), status: st ? st.innerText.replace(/\s+/g, " ") : "" };
        });
        headerPost[when] = seen.status;
        const m = seen.text.match(/closed (to deadline|left)/i);
        if (m) brokenCopy.push(when + " " + t + " «" + seen.text.slice(Math.max(0, seen.text.indexOf(m[0]) - 40), seen.text.indexOf(m[0]) + 44) + "»");
      }
      if (when === POST_DEADLINE[1]) {
        // The tab loop ends on Lab; the landing only renders on Command in full mode.
        await page.click('[data-testid="tab-command"]');
        await page.waitForTimeout(200);
        lateLanding = (await landingText(page)).replace(/\s+/g, " ");
      }
    }
    H.assert("no-half-sentence-copy-once-the-deadline-has-passed", brokenCopy.length === 0,
      brokenCopy.length ? brokenCopy.join(" | ")
        : "neither " + POST_DEADLINE.join(" nor ") + " rendered \"closed to deadline\" or \"closed left\" on any of the " + TABS.length + " tabs");
    H.assert("the-header-says-the-deadline-is-closed-in-a-whole-phrase",
      POST_DEADLINE.every(function (w) { return /deadline closed/.test(headerPost[w] || ""); }),
      POST_DEADLINE.map(function (w) { return w + " «" + (headerPost[w] || "") + "»"; }).join(" · "));
    H.assert("the-landing-deadline-panel-reads-as-a-sentence-after-the-deadline",
      /closed, (nobody flagged|\d+ flagged)/.test(lateLanding),
      "landing at " + POST_DEADLINE[1] + ": «" + lateLanding.slice(0, 150) + "»");

    // ---------------------------------------------------------- 15. D3 block (E-012)

    const squad = LIVE.picks[String(LIVE.current_event)].picks.map(function (p) { return p.element; });
    const mismatched = squad.slice(0, 14).concat([GAKPO]);
    const d3state = {
      version: 87, exported_at: null, entry: 3546875,
      squad: mismatched.map(function (id) { return { id: id, purchase: null }; }),
      bank: 0, ft: 3, value: 1000, confirmed_gw: 2, leagues: [],
      draft: { league_id: null, roster: [], watchlist: [] },
      ui: { mode: "full", tab: "command", open: {}, reveals: {} }, ledger: [],
      refresh: { pair: "sonnet46", last: null }
    };
    await fresh({ html: html, mode: "full", state: d3state, now: NOW });
    const d3landing = await landingText(page);
    const guarded = { plan: ["plan-tx", "plan-wc", "plan-cap", "plan-xi", "plan-time", "plan-fb"], rivals: ["rv-buys", "rv-cap", "rv-sim"], chips: ["ch-now", "ch-regret"] };
    const unblocked = [];
    for (const t of Object.keys(guarded)) {
      await page.click('[data-testid="tab-' + t + '"]');
      await page.waitForTimeout(120);
      await openAllSections(page);
      await page.waitForTimeout(150);
      const r = await page.evaluate(function (ids) {
        return ids.map(function (id) {
          const s = document.querySelector('.section[data-section="' + id + '"]');
          return { id: id, block: !!(s && s.querySelector(".block")), confirm: !!(s && s.querySelector('[data-testid^="confirm-"]')), rows: s ? s.querySelectorAll(".sec-b .row").length : -1 };
        });
      }, guarded[t]);
      r.forEach(function (x) { if (!x.block || !x.confirm || x.rows > 0) unblocked.push(t + "/" + x.id + " block=" + x.block + " confirm=" + x.confirm + " rows=" + x.rows); });
    }
    H.assert("E012-D3-a-squad-that-differs-from-the-entry-picks-blocks-the-landing",
      /Confirm the squad first/.test(d3landing) && /differ/.test(d3landing) && !/Play Wildcard/.test(d3landing),
      "landing «" + d3landing.replace(/\s+/g, " ").slice(0, 110) + "»");
    H.assert("E012-D3-every-recommendation-panel-is-suppressed-until-confirmed", unblocked.length === 0,
      unblocked.length ? unblocked.join("; ") : "11 guarded panels (plan x6, rivals x3, chips x2) all showed the block notice, a confirm button and no recommendation rows");

    await page.click('[data-testid="tab-plan"]');
    await page.waitForTimeout(150);
    await page.click('[data-testid="confirm-plan-tx"]');
    await page.waitForTimeout(500);
    const afterConfirm = await page.evaluate(function () {
      const s = document.querySelector('.section[data-section="plan-tx"]');
      return { blocks: document.querySelectorAll(".block").length, rows: s ? s.querySelectorAll(".sec-b .row").length : -1, text: s ? s.innerText.replace(/\s+/g, " ").slice(0, 80) : "" };
    });
    H.assert("E012-D3-confirming-the-API-squad-clears-the-block",
      afterConfirm.blocks === 0 && afterConfirm.rows > 0,
      afterConfirm.blocks + " blocks left, plan-tx renders " + afterConfirm.rows + " move rows: «" + afterConfirm.text + "»");

    // ---------------------------------------------------------- E-060 the lock drives the answer everywhere

    {
      const lockShots = {};
      for (const locked of [false, true]) {
        const lc = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const lp = await lc.newPage();
        await H.open(lp, {
          mode: "full", tab: "command", now: NOW, html: html,
          ui: { mode: "full", tab: "command", open: {}, reveals: locked ? { "wc-lock": true } : {} }
        });
        lockShots[locked ? "locked" : "pure"] = await lp.evaluate(function () {
          const l = document.querySelector(".landing");
          const names = l ? l.querySelector(".names") : null;
          const t = l ? l.innerText : "";
          // E-241: the vice is read to the full stop that ends the line, so "vice B.Fernandes." is not cut at "B."
          const m = t.replace(/\s+/g, " ").match(/Captain\s+([^,]+),\s*vice\s+(.+?)\.(?=\s|$)/);
          return {
            fifteen: names ? names.innerText.replace(/\s+/g, " ").trim() : "",
            captain: m ? m[1].trim() : "",
            vice: m ? m[2].trim() : "",
            words: t.trim().split(/\s+/).length,
            plan: l ? l.getAttribute("data-plan") || "" : "",
            text: t.replace(/\s+/g, " ")
          };
        });
        await lc.close();
      }
      // E-114 (v110 D1): the unlocked landing is the solved card when PLAN and PRE share a hash, so the app's own unlocked
      // card is read too, on a page with one typed price (withPrice): the lock must still change the app's own fifteen,
      // and it must set the solved card aside.
      {
        const lc = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const lp = await lc.newPage();
        await H.open(lp, { mode: "full", tab: "command", now: NOW, html: html, state: STATE_PRICE, ui: { mode: "full", tab: "command", open: {}, reveals: {} } });
        lockShots.app = await lp.evaluate(function () {
          const l = document.querySelector(".landing");
          const names = l ? l.querySelector(".names") : null;
          const t = l ? l.innerText : "";
          const m = t.replace(/\s+/g, " ").match(/Captain\s+([^,]+),\s*vice\s+(.+?)\.(?=\s|$)/);
          return { fifteen: names ? names.innerText.replace(/\s+/g, " ").trim() : "", captain: m ? m[1].trim() : "", vice: m ? m[2].trim() : "",
            words: t.trim().split(/\s+/).length, plan: l ? l.getAttribute("data-plan") || "" : "", text: t.replace(/\s+/g, " ") };
        });
        await lc.close();
      }
      const a = lockShots.pure, b = lockShots.locked, c = lockShots.app;
      // E-180: the lock is a wildcard setting. When the written plan opens with a transfer week the app's own card has no
      // fifteen to move and the solved card stays (it was not solved on the lock); the twin holds that instead.
      /* (11 Dec 2026, ERRORS.md E-241) Restated on the first week's own chip, read from data/plan.json, the field the app's
         solvedPlanView reads. The branch used to key on WEEKLY.classic.plan !== "wildcard", and weekly.js labels a Free Hit
         week "transfers" (GW15): the check expected the solved card to stay under the lock, while the app, by its E-180 rule,
         sets aside any whole-squad week (wildcard or free hit), because that fifteen was not solved on the lock. The rule in
         each state: a transfer week keeps the solved card and its armband under the lock; a whole-squad week is set aside and
         says why, and the lock moves the app's own fifteen only where its card carries one (a wildcard card). A card with no
         fifteen (a hold or a transfer card) reads the same locked and unlocked. Every name read off a card must be one
         element's name in the snapshot (the vice used to be read as "B"). lockRule holds it; the mutations follow. */
      const w0 = PLAN.plan && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks[0] : null;
      const w0chip = w0 ? w0.chip || "" : "";
      const isName = function (n) { return LIVE.elements.some(function (e) { return e.web_name === n; }); };
      const lockRule = function (a, b, c, chip) {
        const whole = chip === "wildcard" || chip === "freehit";
        const named = function (x) { return x.captain !== "" && x.captain !== "\u2014" && x.vice !== "" && x.vice !== "\u2014" && isName(x.captain) && isName(x.vice); };
        const short = a.words < 110 && b.words < 110 && c.words < 110;
        if (!whole) return a.plan === "solved" && b.plan === "solved" && a.captain === b.captain && a.vice === b.vice && named(a) && named(b) && short && c.plan === "app" && c.captain !== "";
        const base = a.plan === "solved" && b.plan === "app" && /Solved plan set aside: the premiums are locked/.test(b.text) && c.plan === "app" &&
          named(a) && named(b) && named(c) && short && a.fifteen !== b.fifteen;
        return base && (c.fifteen !== ""
          ? b.fifteen !== "" && b.fifteen !== c.fifteen                                  // a wildcard card: the lock moves its fifteen
          : b.fifteen === "" && b.captain === c.captain && b.vice === c.vice);           // no fifteen on the card: nothing for the lock to move
      };
      const lockDetail = "first week GW" + (w0 ? w0.gw : "?") + " chip " + (w0chip || "none") + " · unlocked (" + a.plan + "): captain " + a.captain + ", vice " + a.vice + ", " + a.words + " words · locked (" + b.plan + "): captain " + b.captain + ", vice " + b.vice + ", " + b.words + " words" +
        (b.plan === "app" ? " «" + (b.text.match(/Solved plan set aside:[^.]*\./) || [""])[0] + "»" : "") + " · the app's own card (" + c.plan + "): captain " + c.captain + ", vice " + c.vice + ", " + c.words + " words, " +
        (c.fifteen ? "a fifteen, which the lock " + (c.fifteen === b.fifteen ? "does not move" : "moves") : "no fifteen on it (a hold or transfer card), locked it reads captain " + b.captain + ", vice " + b.vice);
      if (!(w0chip === "wildcard" || w0chip === "freehit")) H.assert("locking-the-premiums-leaves-a-transfer-week-plan-on-the-landing-with-its-armband-(E-180)",
        !!STATE_PRICE && lockRule(a, b, c, w0chip), lockDetail);
      else H.assert("locking-the-premiums-changes-the-landing-fifteen-and-keeps-a-captain",
        !!STATE_PRICE && lockRule(a, b, c, w0chip), lockDetail);
      // E-241 mutations on planted readings, so both kinds of first week are held whichever this week is.
      {
        const sv = { plan: "solved", captain: "Haaland", vice: "B.Fernandes", words: 96, fifteen: "Tzolakis · Gabriel", text: "" };
        const hold = { plan: "app", captain: "Haaland", vice: "Gomez", words: 40, fifteen: "", text: "Hold. Solved plan set aside: 1 match price is overridden on the Odds tab." };
        const holdL = Object.assign({}, hold, { text: "Hold. Solved plan set aside: the premiums are locked in on the Plan tab." });
        const wcC = Object.assign({}, hold, { fifteen: "Raya · Saliba" }), wcL = Object.assign({}, holdL, { fifteen: "Raya · Gabriel" });
        const cut = Object.assign({}, sv, { vice: "B" });   // the old reading of "vice B.Fernandes."
        const okT = lockRule(sv, sv, hold, null), okFH = lockRule(sv, holdL, hold, "freehit"), okWC = lockRule(sv, wcL, wcC, "wildcard");
        const m1 = lockRule(sv, holdL, hold, null);                                   // a transfer week set aside by the lock
        const m2 = lockRule(sv, sv, hold, "freehit");                                 // a free-hit week the lock left solved
        const m3 = lockRule(sv, Object.assign({}, wcL, { fifteen: wcC.fifteen }), wcC, "wildcard");   // a wildcard card the lock did not move
        const m4 = lockRule(cut, cut, hold, null);                                    // a vice cut at the full stop
        const m5 = lockRule(sv, Object.assign({}, holdL, { vice: "Gabriel" }), hold, "freehit");      // a card with no fifteen that the lock changed
        H.assert("locking-the-premiums-E241-mutations-each-kind-of-first-week-passes-its-own-rule-and-the-other-week's-answer-a-still-wildcard-card-a-cut-vice-and-a-moved-hold-card-are-caught",
          okT && okFH && okWC && !m1 && !m2 && !m3 && !m4 && !m5,
          "transfer week " + okT + ", free-hit week " + okFH + ", wildcard week " + okWC + " · caught: transfer week set aside " + !m1 + ", free-hit week kept solved " + !m2 +
            ", wildcard fifteen not moved " + !m3 + ", vice read as «B» " + !m4 + ", hold card changed by the lock " + !m5);
      }
    }

    // ---------------------------------------------------------- F4 / F5 / F8 caveat panels

    // Part F: every roadmap item ships with a UI caveat, and the caveat is a test gate like any
    // other. Each number below is compared against the engine's own answer, never a literal.
    await fresh({ html: html, mode: "full", ui: { mode: "full", tab: "lab", open: {}, reveals: {} }, now: NOW });
    await page.click('[data-testid="sec-lab-minutes"]');
    await page.waitForSelector('[data-section="lab-minutes"] .sec-b .row', { timeout: 20000 });
    await page.click('[data-testid="rev-lab-min-terms"]');
    await page.click('[data-testid="rev-lab-min-rel"]');
    const minPanel = await page.evaluate(function () {
      const sec = document.querySelector('[data-section="lab-minutes"] .sec-b');
      return sec ? sec.innerText : "";
    });
    const mwfLive = ENG.minutesWalkForward(LIVE, { bins: 5 });
    const lastFit = mwfLive.folds.filter(function (f) { return f.fitted; }).slice(-1)[0];
    H.assert("F4-the-lab-panel-prints-the-engine's-own-Brier-scores-and-names-the-driver",
      !!lastFit &&
      minPanel.indexOf(lastFit.incumbent.brier.toFixed(4)) >= 0 &&
      minPanel.indexOf(lastFit.challenger.brier.toFixed(4)) >= 0 &&
      /Driving P\(start\)[\s\S]{0,40}Laplace/.test(minPanel) &&
      /minutes logistic/i.test(minPanel),
      "panel shows Laplace " + (lastFit ? lastFit.incumbent.brier.toFixed(4) : "—") + " and logistic " +
        (lastFit ? lastFit.challenger.brier.toFixed(4) : "—") + " for GW" + (lastFit ? lastFit.from + "→" + lastFit.to : "?") +
        "; first 160 chars: " + minPanel.slice(0, 160).replace(/\n/g, " | "));
    // E-084: the last clause was /the gate needs 3/, which is what the engine's note says while
    // the gate is SHUT. Five finished gameweeks opened it, and the panel correctly stopped
    // saying that. The panel must state the gate's own verdict, whichever way it has gone.
    const gateOpen = mwfLive.gate.promotable === true;
    const gateWording = gateOpen ? /(gate|promot)/i.test(minPanel) : /the gate needs 3/i.test(minPanel);
    H.assert("F4-the-lab-panel-says-the-flag-and-the-European-load-were-not-fitted",
      /flag/i.test(minPanel) && /european load/i.test(minPanel) &&
      /not a status per gameweek/i.test(minPanel) && /Premier League/i.test(minPanel) && gateWording,
      "the two declared-but-unfitted terms are named; the walk-forward gate is " + (gateOpen ? "OPEN" : "shut") +
      " (" + mwfLive.comparable + " fittable transitions, " + mwfLive.wins + " won, hold-out " + mwfLive.holdout +
      ") and the panel " + (gateWording ? "states it" : "does NOT state it"));
    H.assert("F4-the-reliability-curve-prints-what-it-said-against-what-happened",
      /said/i.test(minPanel) && /happened/i.test(minPanel) &&
      minPanel.indexOf(Math.round(lastFit.challenger.reliability.bins[0].meanPred * 100) + "%") >= 0,
      "five bins, the first forecasting " + Math.round(lastFit.challenger.reliability.bins[0].meanPred * 100) + "%");

    await page.click('[data-testid="sec-lab-tour"]');
    await page.waitForSelector('[data-section="lab-tour"] .sec-b .row', { timeout: 20000 });
    const tourPanel = await page.evaluate(function () {
      const sec = document.querySelector('[data-section="lab-tour"] .sec-b');
      return sec ? sec.innerText : "";
    });
    const tourLive = ENG.tournament(LIVE);
    const pxg = tourLive.models.filter(function (m) { return m.key === "player_xg"; })[0];
    // E-293: this read "promotable not yet" and "every model's gate shut" as fixed facts. GW17 opened
    // the gate for player xG, the page said so, and the check went red on a correct page. The panel
    // must state the gate's own verdict whichever way it has gone, and promote nothing either way.
    const tourPassed = tourLive.models.filter(function (m) { return m.promotable === true; });
    const tourKv = tourPassed.length ? /Promotable[\s\S]{0,20}gate cleared, drives nothing/i.test(tourPanel) && !/Promotable[\s\S]{0,20}not yet/i.test(tourPanel)
      : /Promotable[\s\S]{0,20}not yet/i.test(tourPanel) && !/gate cleared/i.test(tourPanel);
    const tourNamed = tourPassed.every(function (m) {
      return tourPanel.indexOf(m.name + " (" + m.gate.wins + " of " + m.gate.transitions + " led, the last " + m.gate.holdout + " in a row)") >= 0;
    }) && (tourPassed.length ? /cleared the shared gate/i.test(tourPanel) : /leads the table and led/i.test(tourPanel));
    H.assert("F5-the-tournament-panel-carries-the-ninth-model-states-the-gate's-own-verdict-and-promotes-nothing",
      /Player xG/.test(tourPanel) &&
      tourPanel.indexOf(pxg.spearman.toFixed(2)) >= 0 &&
      tourKv && tourNamed &&
      /promotes nothing/i.test(tourPanel) && /drives nothing/i.test(tourPanel) &&
      (tourLive.promotable === true) === (tourPassed.length > 0),
      "player_xg ρ " + pxg.spearman.toFixed(4) + " leading " + pxg.wins + " of " + tourLive.transitions +
        " transitions, promotable " + pxg.promotable + "; " + tourPassed.length + " model(s) past the gate; the panel's Promotable line " +
        (tourKv ? "agrees" : "DISAGREES") + " and its sentence " + (tourNamed ? "names them" : "DOES NOT name them"));

    await page.click('[data-testid="tab-chips"]');
    await page.click('[data-testid="sec-ch-solver"]');
    await page.waitForSelector('[data-section="ch-solver"] .sec-b .kv', { timeout: 30000 });
    await page.click('[data-testid="rev-ch-solver-how"]');
    const chipPanel = await page.evaluate(function () {
      const sec = document.querySelector('[data-section="ch-solver"] .sec-b');
      return sec ? sec.innerText : "";
    });
    const solveLive = ENG.chipSolver(ENG.buildCtx(LIVE, null, NOW), {});
    const benchBoosted = solveLive.plan.filter(function (a) { return a.chip !== "WC"; });
    H.assert("F8-the-chip-panel-says-no-window-is-confirmed-and-assigns-no-bench-boost",
      /No window is confirmed yet/.test(chipPanel) &&
      /Confirmed windows[\s\S]{0,20}none/i.test(chipPanel) &&
      chipPanel.indexOf("BB") < 0 && chipPanel.indexOf("TC") < 0 && chipPanel.indexOf("FH") < 0 &&
      benchBoosted.length === 0 && solveLive.confirmed === false,
      "engine: " + solveLive.doubles.length + " doubles, " + solveLive.blanks.length + " blanks, plan " +
        (solveLive.plan.map(function (a) { return a.chip + " GW" + a.event; }).join(", ") || "empty") +
        "; panel first 140 chars: " + chipPanel.slice(0, 140).replace(/\n/g, " | "));
    H.assert("F8-the-chip-panel-states-both-set-expiries-and-the-Free-Hit-upper-bound",
      /Set one[\s\S]{0,40}GW19/.test(chipPanel) && /Set two[\s\S]{0,40}GW20 to GW38/.test(chipPanel) &&
      /upper bound/i.test(chipPanel) && /never two chips in one gameweek/i.test(chipPanel),
      "set one to the GW19 deadline, set two GW20 to GW38, the Free Hit labelled an upper bound and the one-chip-a-gameweek rule stated");

    // ---------------------------------------------------------- v89 the PWA must not cost the file:// mode

    /* dist/index.html gained a manifest link and a service-worker registration in v89, and the
       way this app is actually opened today is from a file:// URL — where a registration
       rejects, and on some engines throws synchronously. The protocol guard is what keeps that
       mode alive, so this check boots the SHIPPED file exactly as the manager does, with a spy
       over navigator.serviceWorker.register, and reads what the guard decided. The same boot is
       re-measured under WebKit in qa/webkit.js, because Safari is the target device. */
    {
      const pc = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const pp = await pc.newPage();
      const pwaErrs = [];
      pp.on("pageerror", function (e) { pwaErrs.push(String(e && e.message ? e.message : e)); });
      pp.on("console", function (m) {
        if (m.type() !== "error") return;
        const t = m.text();
        if (/Failed to load resource/i.test(t) || /net::ERR_/.test(t) || /[Mm]anifest/.test(t)) return;
        pwaErrs.push("console: " + t);
      });
      await pp.addInitScript(H.SW_SPY);
      await pp.goto("file://" + DIST, { waitUntil: "load" });
      await pp.waitForSelector(".mc-root", { timeout: 25000 });
      const pwa = await pp.evaluate(function () {
        const r = document.querySelector(".mc-root");
        const meta = document.querySelector('meta[name="theme-color"]');
        let store = false;
        try { localStorage.setItem("mc_probe", "1"); store = localStorage.getItem("mc_probe") === "1"; localStorage.removeItem("mc_probe"); } catch (e) { store = false; }
        return {
          state: window.__PWA__ ? String(window.__PWA__.sw) : "no __PWA__ on the page",
          protocol: window.__PWA__ ? String(window.__PWA__.protocol) : "",
          calls: (window.__SWCALLS__ || []).slice(),
          spyErr: window.__SWSPY_ERR__ || "",
          manifest: !!document.querySelector('link[rel="manifest"]'),
          appleIcon: !!document.querySelector('link[rel="apple-touch-icon"]'),
          theme: meta ? String(meta.getAttribute("content")) : "",
          landing: !!r.querySelector(".landing"),
          boundary: r.querySelectorAll(".boundary").length,
          store: store
        };
      });
      await pc.close();
      H.assert("PWA-the-shipped-file-still-boots-from-a-file-url-with-no-service-worker-exception",
        pwa.landing && pwa.boundary === 0 && pwa.state === "skipped-not-http" && pwa.calls.length === 0 &&
          pwaErrs.length === 0 && pwa.store,
        "file://" + DIST + " → landing " + pwa.landing + ", boundaries " + pwa.boundary + ", protocol " +
          pwa.protocol + ", __PWA__.sw " + pwa.state + ", register() calls " + JSON.stringify(pwa.calls) +
          ", localStorage writable " + pwa.store + ", page errors " +
          (pwaErrs.length ? pwaErrs.slice(0, 2).join(" | ") : "none"));
      H.assert("PWA-the-shipped-page-links-the-manifest-the-apple-icon-and-the-theme-colour",
        pwa.manifest && pwa.appleIcon && /^#[0-9a-fA-F]{6}$/.test(pwa.theme),
        "manifest link " + pwa.manifest + ", apple-touch-icon " + pwa.appleIcon + ", theme-color " +
          (pwa.theme || "absent"));
    }

    // ---------------------------------------------------------- 4D · pitch view, season runway, certainty bars (4 Dec 2026)
    //
    // The browser half of the rules qa/components.cjs states over the markup: what only a layout engine can measure (widths at
    // 360, 390 and 430, the type floor as rendered, the 44 by 44 Play button, the timers), and the reduced-motion and
    // contrast media. The word counts of first paint are the suite's own (every-tab-under-500, landing-under-110).
    {
      const UIS = {
        squad: { mode: "full", tab: "squad", open: { "sq-pitch": true }, reveals: {} },
        draft: { mode: "full", tab: "draft", open: { "df-asis": true }, reveals: {} },
        plan: { mode: "full", tab: "plan", open: { "plan-solved": true }, reveals: { "pl-week": true, "pl-horizons": true, "plan-wcnow-weeks": true } }
      };
      const probe = function () {
        const vw = window.innerWidth, out = { sw: document.documentElement.scrollWidth, vw: vw, boxes: [], wide: 0, minPx: 99, minEff: 99, texts: 0 };
        ["pitch-classic", "pitch-draft", "plan-runway"].forEach(function (id) {
          const e = document.querySelector('[data-testid="' + id + '"]');
          if (e) { const r = e.getBoundingClientRect(); out.boxes.push({ id: id, l: r.left, r: r.right, w: r.width }); }
        });
        Array.prototype.forEach.call(document.querySelectorAll(".pv *, .rw *, .sb"), function (e) {
          const r = e.getBoundingClientRect();
          if (r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5)) out.wide++;
        });
        Array.prototype.forEach.call(document.querySelectorAll(".pv, .pv *, .rw .rw-now, .rw text"), function (e) {
          const own = Array.prototype.some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
          if (!own) return;
          out.texts++;
          const px = parseFloat(getComputedStyle(e).fontSize);
          let eff = px;
          const svg = e.closest("svg");
          if (svg && svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) eff = px * svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
          if (px < out.minPx) out.minPx = px;
          if (eff < out.minEff) out.minEff = eff;
        });
        // E-241: what the views drew, counted apart from the type probe, so the count of texts measured is checked against the data
        out.pvNames = document.querySelectorAll(".pv-n").length;
        out.bars = document.querySelectorAll(".rw .rw-f").length;
        out.chipLabels = Array.prototype.filter.call(document.querySelectorAll(".rw text.rw-ch"), function (e) { return e.textContent.trim(); }).length;
        out.gwLabels = Array.prototype.filter.call(document.querySelectorAll(".rw text.rw-gw"), function (e) { return e.textContent.trim(); }).length;
        return out;
      };
      const widths = [360, 390, 430], res = {};
      for (const tab of Object.keys(UIS)) {
        await fresh({ html: html, mode: "full", now: NOW, ui: UIS[tab] });
        await page.waitForSelector('[data-testid="' + (tab === "plan" ? "plan-runway" : "pitch-" + (tab === "squad" ? "classic" : "draft")) + '"]', { timeout: 10000 });
        for (const w of widths) {
          await page.setViewportSize({ width: w, height: 844 });
          await page.waitForTimeout(150);
          res[tab + "@" + w] = await page.evaluate(probe);
        }
      }
      const keys = Object.keys(res);
      H.assert("V4D-no-horizontal-scroll-at-360-390-and-430-with-the-pitches-and-the-runway-open-and-no-part-of-them-leaves-the-viewport",
        keys.every(function (k) { const r = res[k]; return r.sw <= r.vw && r.wide === 0 && r.boxes.length >= 1 && r.boxes.every(function (b) { return b.l >= -0.5 && b.r <= r.vw + 0.5; }); }),
        keys.map(function (k) { const r = res[k]; return k + " scroll " + r.sw + "/" + r.vw + " out " + r.wide + " box " + r.boxes.map(function (b) { return b.id + " " + b.w.toFixed(0); }).join(","); }).join(" · "));
      /* (11 Dec 2026, ERRORS.md E-241) The floor was "at least 8 texts measured", a guard against a probe that measures nothing.
         GW15's runway has five planned weeks (GW15-19) and two chip weeks, so it draws seven labels, every one at 11px, and the
         guard went red on a view with no small text. The guard now asks for exactly what the data says each view draws: a
         pitch names fifteen players (the squad shape, B2), and the runway draws one bar per planned week of data/plan.json, one
         chip label per chip week and a GW label every stride-th week (runwayGeom's own rule on src/ui.jsx's RW_W and RW_PAD),
         and the probe must have measured at least that many texts. A view with fewer drawn labels than its data, or any text
         under 11px as computed or as rendered, is red. */
      const PW = PLAN.plan && Array.isArray(PLAN.plan.weeks) ? PLAN.plan.weeks : [];
      const RWC = (function () { try { const m = require("fs").readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8").match(/const RW_W = (\d+),[^;]*RW_PAD = (\d+);/); return m ? { w: Number(m[1]), pad: Number(m[2]) } : null; } catch (e) { return null; } })();
      const want = (function () {
        const n = PW.length, slot = RWC && n ? (RWC.w - 2 * RWC.pad) / n : 0, stride = slot >= 18 ? 1 : Math.ceil(18 / (slot || 1));
        return { bars: n, chips: PW.filter(function (w) { return !!w.chip; }).length, gws: n ? Math.ceil(n / stride) : 0 };
      })();
      const v4dOk = function (k, r) {
        const drawn = k.indexOf("plan") === 0
          ? !!RWC && want.bars > 0 && r.bars === want.bars && r.chipLabels === want.chips && r.gwLabels === want.gws && r.texts >= want.chips + want.gws
          : r.pvNames === 15 && r.texts >= 15;
        return drawn && r.minPx >= 11 && r.minEff >= 10.99;
      };
      H.assert("V4D-the-type-floor-holds-in-the-new-views-as-computed-and-as-rendered-SVG-text-included",
        keys.every(function (k) { return v4dOk(k, res[k]); }),
        keys.map(function (k) { const r = res[k]; return k + " " + r.texts + " texts" + (k.indexOf("plan") === 0 ? " (bars " + r.bars + "/" + want.bars + ", chip labels " + r.chipLabels + "/" + want.chips + ", GW labels " + r.gwLabels + "/" + want.gws + ")" : " (" + r.pvNames + " names)") + ", min " + r.minPx + "px computed, " + r.minEff.toFixed(2) + "px rendered"; }).join(" · "));
      // E-241 mutations on the live plan view at 390: a runway label forced to 9px, and one chip label taken out, are each caught.
      {
        await fresh({ html: html, mode: "full", now: NOW, ui: UIS.plan });
        await page.waitForSelector('[data-testid="plan-runway"]', { timeout: 10000 });
        const base = await page.evaluate(probe);
        await page.evaluate(function () { const st = document.createElement("style"); st.id = "e241-9px"; st.textContent = ".rw text.rw-gw{font-size:9px !important}"; document.head.appendChild(st); });
        const small = await page.evaluate(probe);
        await page.evaluate(function () { const st = document.getElementById("e241-9px"); if (st) st.remove(); const ch = document.querySelector(".rw text.rw-ch"); if (ch) ch.remove(); });
        const lost = await page.evaluate(probe);
        H.assert("V4D-E241-mutations-a-9px-runway-label-and-a-missing-chip-label-are-each-caught",
          v4dOk("plan@390", base) && !v4dOk("plan@390", small) && (want.chips === 0 || !v4dOk("plan@390", lost)),
          "as drawn " + v4dOk("plan@390", base) + " (" + base.texts + " texts, min " + base.minEff.toFixed(2) + "px) · 9px label caught " + !v4dOk("plan@390", small) + " (min " + small.minEff.toFixed(2) + "px) · chip label removed caught " + !v4dOk("plan@390", lost) + " (" + lost.chipLabels + " of " + want.chips + ")" +
            (want.chips > 0 ? "" : " · SKIP the removal half: the plan has no chip week, so there is no chip label to remove"));
      }

      // v46 review and re-check: every pitch name is read whole (at most two lines, never cut off by itself or by the pitch), and no two
      // players' shirts or names touch, at 360, 390 and 430, in both games. Each clause has a self-test: a forced clip with
      // text-overflow:clip (so only the measured overflow can see it), and forced one-line names wide enough to collide.
      // Restated 16 Dec 2026 (E-253, E-237): the collision self-test forced the names onto one line and let their own length
      // do the colliding, so it bit only when the day's eleven put long names side by side; GW16's 4-3-3, with two short
      // surnames in its back four, gave none. Each name box is now forced to 140px: every legal formation has
      // a line of four or more, a pitch 430px wide cannot hold four 140px boxes apart, so the test never reads the names.
      const pitchProbe = function (force) {
        if (force) { const st = document.createElement("style"); st.textContent = force; document.head.appendChild(st); }
        const out = { n: 0, clipped: [], tall: [], hits: [] };
        document.querySelectorAll('[data-testid="pitch-classic"], [data-testid="pitch-draft"]').forEach(function (root) {
          const box = root.getBoundingClientRect(), toks = [];
          root.querySelectorAll(".pv-n").forEach(function (e) {
            out.n++; const cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || 12.1, pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth), r = e.getBoundingClientRect();
            if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || cs.textOverflow === "ellipsis" || r.left < box.left - 0.5 || r.right > box.right + 0.5) out.clipped.push(e.textContent);
            if (r.height > 2 * lh + pad + 1.5) out.tall.push(e.textContent);
          });
          root.querySelectorAll(".pv-over .pv-p").forEach(function (t) { const sh = t.querySelector(".pv-sh"), nm = t.querySelector(".pv-n"); toks.push({ who: nm ? nm.textContent : "?", r: [sh.getBoundingClientRect(), nm.getBoundingClientRect()] }); });
          const meet = function (x, y) { return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 0.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 0.5; };
          for (let i = 0; i < toks.length; i++) for (let j = i + 1; j < toks.length; j++)
            if (toks[i].r.some(function (x) { return toks[j].r.some(function (y) { return meet(x, y); }); })) out.hits.push(toks[i].who + "/" + toks[j].who);
        });
        return out;
      };
      const clip = {};
      for (const w of [360, 390, 430]) {
        await page.setViewportSize({ width: w, height: 844 });
        for (const k of ["squad", "draft"]) { await fresh({ html: html, mode: "full", now: NOW, ui: UIS[k] }); await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(150); clip[w + " " + k] = await page.evaluate(pitchProbe, ""); }
      }
      await page.setViewportSize({ width: 360, height: 844 });
      await fresh({ html: html, mode: "full", now: NOW, ui: UIS.squad }); await page.setViewportSize({ width: 360, height: 844 }); await page.waitForTimeout(150);
      const forcedClip = await page.evaluate(pitchProbe, ".pv-n{width:40px!important;max-width:40px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:clip!important}");
      await fresh({ html: html, mode: "full", now: NOW, ui: UIS.squad }); await page.setViewportSize({ width: 360, height: 844 }); await page.waitForTimeout(150);
      const forcedHit = await page.evaluate(pitchProbe, ".pv-over .pv-p{width:140px!important}.pv-n{min-width:140px!important;max-width:none!important;white-space:nowrap!important}");
      await page.setViewportSize({ width: 390, height: 844 });
      H.assert("V4D-PV-every-pitch-name-is-whole-on-at-most-two-lines-at-360-390-and-430-in-both-games-and-a-forced-clip-is-caught",
        Object.keys(clip).every(function (k) { return clip[k].n >= 11 && clip[k].clipped.length === 0 && clip[k].tall.length === 0; }) && forcedClip.clipped.length > 0,
        Object.keys(clip).map(function (k) { return k + " " + clip[k].n + " names, clipped " + (clip[k].clipped.join("/") || "none") + ", over two lines " + (clip[k].tall.join("/") || "none"); }).join(" · ") + " · self-test: " + forcedClip.clipped.length + " clipped under a forced text-overflow:clip");
      H.assert("V4D-PV-no-two-players'-shirts-or-names-touch-at-360-390-and-430-in-both-games-and-forced-wide-names-are-caught",
        Object.keys(clip).every(function (k) { return clip[k].hits.length === 0; }) && forcedHit.hits.length > 0,
        Object.keys(clip).map(function (k) { return k + " " + (clip[k].hits.join(", ") || "clear"); }).join(" · ") + " · self-test: " + forcedHit.hits.length + " collisions under names forced to 140px on one line");

      // Play: the button, its size, its state, its line, its timers
      await fresh({ html: html, mode: "full", now: NOW, ui: UIS.plan });
      await page.waitForSelector('[data-testid="plan-runway-play"]', { timeout: 10000 });
      await page.evaluate(function () {
        window.__T = { live: {}, set: 0, cleared: 0 };
        const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
        window.setTimeout = function (f, ms) {
          if (ms !== 600 || typeof f !== "function") return st.apply(null, arguments);
          const rest = Array.prototype.slice.call(arguments, 2); let id;
          id = st(function () { delete window.__T.live[id]; f.apply(null, rest); }, ms);
          window.__T.live[id] = 1; window.__T.set++; return id;
        };
        window.clearTimeout = function (id) { if (window.__T.live[id]) { delete window.__T.live[id]; window.__T.cleared++; } return ct(id); };
      });
      const live = function () { return page.evaluate(function () { return Object.keys(window.__T.live).length; }); };
      const playState = function () {
        return page.evaluate(function () {
          const b = document.querySelector('[data-testid="plan-runway-play"]'), r = b ? b.getBoundingClientRect() : null;
          return { has: !!b, w: r ? r.width : 0, h: r ? r.height : 0, pressed: b ? b.getAttribute("aria-pressed") : null,
            now: (document.querySelector('[data-testid="plan-runway-now"]') || {}).textContent || "",
            on: document.querySelectorAll(".rw-bar.rw-on").length, off: document.querySelectorAll(".rw-bar.rw-off").length, bars: document.querySelectorAll(".rw-bar").length };
        });
      };
      const s0 = await playState();
      H.assert("V4D-RW2-the-Play-button-is-44-by-44-starts-unpressed-and-no-bar-is-highlighted-or-timed-before-it-is-pressed",
        s0.has && Math.abs(s0.w - 44) <= 0.5 && Math.abs(s0.h - 44) <= 0.5 && s0.pressed === "false" && s0.on === 0 && s0.off === 0 && s0.now === "" && (await live()) === 0 && s0.bars >= 2,
        "button " + s0.w.toFixed(1) + "x" + s0.h.toFixed(1) + ", pressed " + s0.pressed + ", highlighted " + s0.on + ", timers " + (await live()) + ", bars " + s0.bars);
      await page.click('[data-testid="plan-runway-play"]');
      await page.waitForTimeout(150);
      const s1 = await playState(), l1 = await live();
      H.assert("V4D-RW2-Play-sets-aria-pressed-highlights-the-first-week-and-says-its-figure-captain-and-chip-in-one-short-line-with-one-timer-running",
        s1.pressed === "true" && s1.on === 1 && s1.off === s1.bars - 1 && /^GW\d+ · \d+\.\d xP · captain \S/.test(s1.now) && s1.now.length < 70 && l1 === 1,
        "pressed " + s1.pressed + ", on " + s1.on + ", off " + s1.off + ", line «" + s1.now + "», timers " + l1);
      const dimProbe = function (force) {
        let st = null; if (force) { st = document.createElement("style"); st.textContent = force; document.head.appendChild(st); }
        const eff = function (el) { let o = 1; for (let e = el; e && e.tagName && e.tagName.toLowerCase() !== "body"; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; };
        const texts = Array.prototype.map.call(document.querySelectorAll('[data-testid="plan-runway"] .rw-gw, [data-testid="plan-runway"] .rw-ch'), eff);
        const faces = Array.prototype.map.call(document.querySelectorAll('[data-testid="plan-runway"] .rw-off .rw-f'), eff);
        if (st) st.remove();
        return { texts: texts.length, dimText: texts.filter(function (o) { return o < 0.999; }).length, faces: faces.length, dimFaces: faces.filter(function (o) { return o < 0.999; }).length };
      };
      const dimNow = await page.evaluate(dimProbe, ""), dimOld = await page.evaluate(dimProbe, ".rw-off{opacity:.45!important}");
      H.assert("V4D-RW2-while-Play-runs-the-weeks-off-the-highlight-dim-their-bars-but-every-label-stays-at-full-strength-and-the-old-group-dimming-is-caught",
        dimNow.texts >= 2 && dimNow.dimText === 0 && dimNow.faces >= 1 && dimNow.dimFaces === dimNow.faces && dimOld.dimText > 0,
        dimNow.texts + " labels, " + dimNow.dimText + " dimmed; " + dimNow.faces + " bar faces off the highlight, " + dimNow.dimFaces + " dimmed · self-test: " + dimOld.dimText + " labels dimmed under the old rule");
      await page.waitForTimeout(700);
      const s2 = await playState();
      H.assert("V4D-RW2-the-highlight-steps-on-about-every-600-ms-to-the-next-week", s2.on === 1 && s2.now !== s1.now && s2.pressed === "true", "line «" + s1.now + "» then «" + s2.now + "»");
      await page.click('[data-testid="plan-runway-play"]');
      await page.waitForTimeout(100);
      const s3 = await playState(), l3 = await live();
      await page.waitForTimeout(900);
      const s4 = await playState();
      H.assert("V4D-RW2-Pause-stops-it-clears-the-timer-and-keeps-the-week-it-stopped-on",
        s3.pressed === "false" && l3 === 0 && s4.now === s3.now && s4.on === 1, "pressed " + s3.pressed + ", timers " + l3 + ", line «" + s3.now + "» then «" + s4.now + "»");
      // Play again, then leave the tab: the unmount must leave no timer
      await page.click('[data-testid="plan-runway-play"]');
      await page.waitForTimeout(100);
      const l5 = await live();
      await page.click('[data-testid="tab-squad"]');
      await page.waitForFunction(function () { const r = document.querySelector(".mc-root"); return r && r.getAttribute("data-view") === "squad"; }, null, { timeout: 5000 });
      await page.waitForTimeout(900);
      const l6 = await live(), gone = await page.evaluate(function () { return document.querySelectorAll('[data-testid="plan-runway"]').length; });
      H.assert("V4D-RW2-no-timer-is-left-running-after-the-runway-unmounts-and-none-fires-into-the-new-tab", l5 === 1 && l6 === 0 && gone === 0 && (await page.evaluate(function () { return window.__T.cleared; })) >= 2,
        "timers while playing " + l5 + ", after leaving " + l6 + ", runway nodes " + gone);
      // once through: the highlight ends by itself
      await page.click('[data-testid="tab-plan"]');
      await page.waitForSelector('[data-testid="plan-runway-play"]', { timeout: 10000 });
      const n = (await playState()).bars;
      await page.click('[data-testid="plan-runway-play"]');
      await page.waitForFunction(function () { const b = document.querySelector('[data-testid="plan-runway-play"]'); return b && b.getAttribute("aria-pressed") === "false"; }, null, { timeout: 600 * (n + 3) + 3000 });
      const s7 = await playState();
      H.assert("V4D-RW2-it-plays-through-the-weeks-once-and-stops-by-itself-with-nothing-highlighted-and-no-timer", s7.pressed === "false" && s7.on === 0 && s7.off === 0 && s7.now === "" && (await live()) === 0, "pressed " + s7.pressed + ", on " + s7.on + ", timers " + (await live()));

      // reduced motion: the button is not drawn, the bars are, and nothing is highlighted; both from the start and when the setting flips
      const rctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const rpage = await rctx.newPage();
      watch(rpage);
      await H.open(rpage, { html: html, mode: "full", now: NOW, ui: UIS.plan });
      await rpage.waitForSelector('[data-testid="plan-runway"]', { timeout: 10000 });
      const red = await rpage.evaluate(function () { return { play: document.querySelectorAll('[data-testid="plan-runway-play"]').length, now: document.querySelectorAll('[data-testid="plan-runway-now"]').length, bars: document.querySelectorAll(".rw-bar").length, hl: document.querySelectorAll(".rw-on,.rw-off").length }; });
      await rctx.close();
      await fresh({ html: html, mode: "full", now: NOW, ui: UIS.plan });
      await page.waitForSelector('[data-testid="plan-runway-play"]', { timeout: 10000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForFunction(function () { return document.querySelectorAll('[data-testid="plan-runway-play"]').length === 0; }, null, { timeout: 3000 }).catch(function () {});
      const flip = await page.evaluate(function () { return { play: document.querySelectorAll('[data-testid="plan-runway-play"]').length, bars: document.querySelectorAll(".rw-bar").length }; });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      H.assert("V4D-RW2-under-prefers-reduced-motion-the-Play-button-is-not-drawn-from-the-start-or-when-the-setting-changes-and-every-bar-is-still-there-static",
        red.play === 0 && red.now === 0 && red.bars >= 2 && red.hl === 0 && flip.play === 0 && flip.bars === red.bars,
        "from the start: play " + red.play + ", bars " + red.bars + ", highlighted " + red.hl + " · after the change: play " + flip.play + ", bars " + flip.bars);

      // the pitch and the bars under Increase Contrast and in forced colours: still drawn, names still readable
      for (const mode of [{ contrast: "more" }, { forcedColors: "active" }]) {
        await fresh({ html: html, mode: "full", now: NOW, ui: UIS.squad });
        let supported = true;
        try { await page.emulateMedia(mode); } catch (e) { supported = false; }
        await page.waitForTimeout(150);
        const m = await page.evaluate(function () { return { names: document.querySelectorAll('[data-testid="pitch-classic"] .pv-n').length, wide: document.documentElement.scrollWidth <= window.innerWidth, hidden: Array.prototype.filter.call(document.querySelectorAll('[data-testid="pitch-classic"] .pv-n'), function (e) { const r = e.getBoundingClientRect(); return r.width < 8; }).length }; });
        H.assert("V4D-the-pitch-is-still-drawn-with-every-name-under-" + Object.keys(mode)[0] + "-" + mode[Object.keys(mode)[0]], supported && m.names === 15 && m.wide && m.hidden === 0, "supported " + supported + ", names " + m.names + ", no horizontal scroll " + m.wide + ", collapsed names " + m.hidden);
      }

      /* the sure bar beside a How-sure line: a bar, no new words.
         Restated 16 Dec 2026 (E-253, E-193, E-237). The check opened the Plan tab alone and required a line there whenever the
         build's certainty block belonged to its plan. That held while a Wildcard-now panel or a Bench Boost lens carried one.
         After the GW15 Free Hit neither exists and the tab drew none (the app now prints the wildcard call's lines inside
         pl-horizons), and once Wildcard 1 is played the Plan tab will have no call to print at all. The rule for a line is
         unchanged (its bar directly beneath, 100 to 160px wide, three labels at 11px or more) and is read on both tabs that
         print lines behind a reveal this suite opens: the Plan tab and the Draft tab's head-to-heads. "There must be some"
         is asked of a tab only where the page draws the place for a line and the block carries a valid entry for it. */
      const sureProbe = function () {
        const q = function (id) { return !!document.querySelector('[data-testid="' + id + '"]'); };
        const bars = Array.prototype.slice.call(document.querySelectorAll('[data-testid="sure-bar"]'));
        const h2 = document.querySelector('[data-testid="df-assault-h2h"]');
        return { n: bars.length, lines: document.querySelectorAll(".cert").length, wcnow: q("plan-wcnow"), hz: q("rev-pl-horizons"), h2h: !!h2,
          h2hLines: h2 ? h2.querySelectorAll('.cert[data-testid="df-h2h-sure"]').length : 0,
          wcSure: document.querySelectorAll('[data-testid="plan-wc-sure"] .cert').length,
          ok: bars.every(function (b) { const c = b.previousElementSibling; const r = b.getBoundingClientRect(); return !!c && c.classList.contains("cert") && r.width > 100 && r.width <= 160.5 && r.height >= 14 && b.querySelectorAll("text").length === 3 && Array.prototype.every.call(b.querySelectorAll("text"), function (t) { const vb = b.viewBox && b.viewBox.baseVal ? b.viewBox.baseVal.width : 0; return parseFloat(getComputedStyle(t).fontSize) >= 11 && vb > 0 && parseFloat(getComputedStyle(t).fontSize) * r.width / vb >= 10.99; }); }) };
      };
      /* The third review: the Plan tab was read with no wait, and a read that found neither a line nor a place for one passed.
         Each tab is now read once its own content is on the page, and where the fold that carries the wildcard call is due
         (the plan file scores the plan by gameweek, month and season: the condition the page draws pl-horizons on, restated
         here) a block with a valid call and no fold drawn is red, and so is a Plan tab whose runway never draws. Inside the
         fold the wildcard call's own lines are counted, one for each valid entry, so another line's bar cannot stand in for
         one. A plan file with no horizons has no place for the line and the detail says so. On the Draft tab the lines inside
         the opened head-to-heads are counted against the rows that are due one by the build's own data (each head-to-head the
         assault lists that has a valid entry, once a gameweek), wherever the assault section is drawn: a page that loses the
         reveal is red (the fourth review). */
      await fresh({ html: html, mode: "full", now: NOW, ui: UIS.plan });
      let planDrawn = true; try { await page.waitForSelector('[data-testid="plan-runway"]', { timeout: 10000 }); } catch (e) { planDrawn = false; }
      const sure = await page.evaluate(sureProbe);
      await fresh({ html: html, mode: "full", now: NOW, ui: { mode: "full", tab: "draft", open: { "df-assault": true }, reveals: { "df-assault-h2h": true } } });
      let draftDrawn = true; try { await page.waitForSelector('[data-testid="df-assault"]', { timeout: 10000 }); } catch (e) { draftDrawn = false; }
      await page.waitForTimeout(150);
      const sureD = await page.evaluate(sureProbe);
      // the lines are drawn only when the build's certainty block belongs to its plan; then every drawn line has its bar
      const certLive = !!(PRE.certainty && PLAN.hash && PRE.certainty.hash === PLAN.hash);
      const isObj = function (v) { return !!v && typeof v === "object" && !Array.isArray(v); }, finN = function (x) { return typeof x === "number" && isFinite(x); };
      const EN = certLive && isObj(PRE.certainty.entries) ? PRE.certainty.entries : {};
      const validIds = function (re) { return Object.keys(EN).filter(function (k) { return re.test(k) && EN[k] && EN[k].ok === true; }); };
      const HZ = isObj(PLAN.horizons) ? PLAN.horizons : null, hs3 = function (o) { return isObj(o) && finN(o.gameweek) && finN(o.month) && finN(o.season); };
      const hzDue = planDrawn && !!HZ && hs3(HZ.plan) && isObj(HZ.month) && finN(HZ.month.start) && finN(HZ.month.stop) && Array.isArray(HZ.candidates) && isObj(HZ.best);
      const wcIds = validIds(/^c-wc-now(-season)?$/);
      const wantPlan = !certLive ? 0 : sure.wcnow ? validIds(/^c-wc-nowfh(-season)?$/).length : sure.hz ? wcIds.length : 0;
      const hzMissing = certLive && hzDue && wcIds.length > 0 && !sure.hz;
      const seenGw = {}, h2hRows = isObj(PRE.draftAssault) && Array.isArray(PRE.draftAssault.h2h) ? PRE.draftAssault.h2h.filter(function (h) { return isObj(h) && h.ok; }) : [];
      const wantH2h = !draftDrawn ? 0 : h2hRows.filter(function (h) { const k = "d-h2h-" + h.gw; if (seenGw[k] || !(EN[k] && EN[k].ok === true)) return false; seenGw[k] = true; return true; }).length;
      H.assert("V4D-SB1-a-certainty-bar-sits-directly-under-each-How-sure-line-that-is-drawn-and-carries-only-its-three-scale-labels-at-11px-or-more",
        planDrawn && sure.n === sure.lines && sure.ok && sureD.n === sureD.lines && sureD.ok && !hzMissing &&
          (certLive ? sure.n >= wantPlan && sure.wcSure === (sure.hz && !sure.wcnow ? wcIds.length : 0) && sureD.h2hLines === wantH2h : sure.n === 0 && sureD.n === 0),
        sure.n + " bars for " + sure.lines + " lines on the Plan tab (" + (!planDrawn ? "the plan's runway was not drawn" : sure.wcnow ? "the Wildcard-now panel" : sure.hz ? "inside the horizons fold" : hzDue ? "the horizons fold is due and not drawn" : "this plan file has no horizons fold, so there is no place for one") + ", at least " + wantPlan + " due) · " +
          sureD.h2hLines + " head-to-head lines for " + wantH2h + " due on the Draft tab (" + (sureD.h2h ? "the reveal opened" : draftDrawn ? "the head-to-heads reveal is not drawn" : "the assault section was not drawn") + "; " + sureD.n + " bars for " + sureD.lines + " lines in all) · the build's certainty block " +
          (certLive ? "belongs to the plan" : "is absent or another plan's") + " · each beneath its line with its three scale labels: " + (sure.ok && sureD.ok));
    }

    // ---------------------------------------------------------- E-236 · the second view (Solio Analytics), 5 Dec 2026
    //
    // SOLIO-1 both sections closed on first paint, their bodies hidden and empty; SOLIO-2 the visible words inside each section are
    // exactly its header's (the tab word gates are the suite's own above); SOLIO-3 opened at 390 and 360: no horizontal scroll, the
    // type floor as rendered, the limits reveal at the touch floor, with a self-check that a forced 9px child is caught.
    {
      const secProbe = function (id) {
        const s = document.querySelector('[data-section="' + id + '"]'); if (!s) return null;
        const h = s.querySelector(".sec-h"), b = s.querySelector(".sec-b");
        const vis = function (el) { return (el.innerText || "").replace(/\s+/g, " ").trim(); };
        return { exp: h ? h.getAttribute("aria-expanded") : null, hidden: b ? b.hidden : null, kids: b ? b.children.length : -1, words: vis(s), head: h ? vis(h) : "" };
      };
      await fresh({ html: html, mode: "full", now: NOW, ui: { mode: "full", tab: "plan", open: {}, reveals: {} } });
      const p0 = await page.evaluate(secProbe, "plan-solio");
      await fresh({ html: html, mode: "full", now: NOW, ui: { mode: "full", tab: "draft", open: {}, reveals: {} } });
      const d0 = await page.evaluate(secProbe, "df-solio");
      H.assert("SOLIO-1-both-second-view-sections-are-closed-on-first-paint-with-their-bodies-hidden-and-empty",
        !!p0 && !!d0 && p0.exp === "false" && d0.exp === "false" && p0.hidden === true && d0.hidden === true && p0.kids === 0 && d0.kids === 0, JSON.stringify([p0, d0]));
      H.assert("SOLIO-2-the-visible-words-inside-each-closed-section-are-exactly-its-header's",
        !!p0 && !!d0 && p0.words === p0.head && d0.words === d0.head && /^Second view \(Solio Analytics\)/.test(p0.head) && /^Second view \(Solio Analytics\)/.test(d0.head), "«" + (p0 && p0.words) + "» «" + (d0 && d0.words) + "»");
      const probe3 = function (id) {
        const s = document.querySelector('[data-section="' + id + '"]'), out = { sw: document.documentElement.scrollWidth, vw: window.innerWidth, min: 99, rev: null, texts: 0 };
        if (!s) return out;
        Array.prototype.forEach.call(s.querySelectorAll(".sec-b *"), function (e) {
          const own = Array.prototype.some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
          if (!own || !e.getBoundingClientRect().width) return; out.texts++;
          const px = parseFloat(getComputedStyle(e).fontSize); if (px < out.min) out.min = px;
        });
        const r = s.querySelector(".reveal"); if (r) { const b = r.getBoundingClientRect(); out.rev = { w: b.width, h: b.height }; }
        return out;
      };
      const r3 = {};
      for (const pair of [["plan", "plan-solio"], ["draft", "df-solio"]]) {
        const ui = { mode: "full", tab: pair[0], open: {}, reveals: {} }; ui.open[pair[1]] = true;
        await fresh({ html: html, mode: "full", now: NOW, ui: ui });
        for (const w of [390, 360]) { await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120); r3[pair[1] + "@" + w] = await page.evaluate(probe3, pair[1]); }
      }
      // self-check: a forced 9px child is caught by the same probe
      await page.evaluate(function () { const s = document.querySelector('[data-section="df-solio"] .sec-b'); if (s) { const d = document.createElement("div"); d.textContent = "probe"; d.style.fontSize = "9px"; s.appendChild(d); } });
      const forced = await page.evaluate(probe3, "df-solio");
      await page.setViewportSize({ width: 390, height: 844 });
      const k3 = Object.keys(r3);
      H.assert("SOLIO-3-opened-at-390-and-360-no-horizontal-scroll-type-at-11px-or-more-and-the-limits-reveal-at-the-touch-floor-and-a-forced-9px-child-is-caught",
        k3.every(function (k) { const r = r3[k]; return r.sw <= r.vw && r.texts > 0 && r.min >= 11 && (r.rev === null || r.rev.h >= 44); }) && forced.min < 11,
        k3.map(function (k) { const r = r3[k]; return k + " scroll " + r.sw + "/" + r.vw + " min " + r.min + "px over " + r.texts + (r.rev ? " reveal " + r.rev.h.toFixed(0) : ""); }).join(" · ") + " · forced " + forced.min + "px");
    }

    // ---------------------------------------------------------- E-259 · the cup and head-to-head matches, 19 Dec 2026
    //
    // MATCH-1 the three sections (Now, Plan, Draft) are closed on first paint with their bodies hidden and empty, and read exactly
    // their headers; MATCH-2 opened with every part at 390 and 360: no horizontal scroll, type at 11px or more, each reveal at the
    // touch floor, each Now block tagged with its own game only, every Win cell a whole percent from 1 to 99 or a dash, one with a
    // figure for each match the build carries a sound chance for, and a game not drawn saying why in plain words; with a
    // self-check that a forced 9px child and the other game's tag planted in the Draft block are each caught.
    {
      const secProbe = function (id) {
        const s = document.querySelector('[data-section="' + id + '"]'); if (!s) return null;
        const h = s.querySelector(".sec-h"), b = s.querySelector(".sec-b");
        const vis = function (el) { return (el.innerText || "").replace(/\s+/g, " ").trim(); };
        return { exp: h ? h.getAttribute("aria-expanded") : null, hidden: b ? b.hidden : null, kids: b ? b.children.length : -1, words: vis(s), head: h ? vis(h) : "" };
      };
      const firsts = {};
      for (const pair of [["command", "cmd-matches"], ["plan", "plan-matches"], ["draft", "df-matches"]]) {
        await fresh({ html: html, mode: "full", now: NOW, ui: { mode: "full", tab: pair[0], open: {}, reveals: {} } });
        firsts[pair[1]] = await page.evaluate(secProbe, pair[1]);
      }
      H.assert("MATCH-1-the-three-match-sections-are-closed-on-first-paint-with-their-bodies-hidden-and-empty-and-read-exactly-their-headers",
        Object.keys(firsts).every(function (k) { const p = firsts[k]; return !!p && p.exp === "false" && p.hidden === true && p.kids === 0 && p.words === p.head; }) &&
          /This gameweek's matches, each game/.test(firsts["cmd-matches"].head) && /Matches to win, GW by GW/.test(firsts["plan-matches"].head) && /Matches to win, GW by GW/.test(firsts["df-matches"].head),
        JSON.stringify(firsts));
      const probeM = function (id) {
        const s = document.querySelector('[data-section="' + id + '"]'), out = { sw: document.documentElement.scrollWidth, vw: window.innerWidth, min: 99, texts: 0, revs: [], tags: null, wins: [], why: [] };
        if (!s) return out;
        Array.prototype.forEach.call(s.querySelectorAll(".sec-b *"), function (e) {
          const own = Array.prototype.some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
          if (!own || !e.getBoundingClientRect().width) return; out.texts++;
          const px = parseFloat(getComputedStyle(e).fontSize); if (px < out.min) out.min = px;
        });
        Array.prototype.forEach.call(s.querySelectorAll(".reveal"), function (r) { out.revs.push(Math.round(r.getBoundingClientRect().height)); });
        const tagsIn = function (tid) { const b = s.querySelector('[data-testid="' + tid + '"]'); return b ? Array.prototype.map.call(b.querySelectorAll(".tag"), function (t) { return t.textContent.trim(); }) : null; };
        out.tags = { classic: tagsIn("cmd-matches-classic"), draft: tagsIn("cmd-matches-draft") };
        Array.prototype.forEach.call(s.querySelectorAll('[data-testid$="-matches-win"]'), function (w) { out.wins.push(w.textContent.trim()); });
        Array.prototype.forEach.call(s.querySelectorAll('[data-testid$="-why"]'), function (w) { out.why.push(w.textContent.trim()); });
        return out;
      };
      const r2 = {};
      for (const pair of [["plan", "plan-matches", ["plan-matches-later", "plan-matches-sure"]], ["draft", "df-matches", ["df-matches-later", "df-matches-sure"]], ["command", "cmd-matches", ["cmd-matches-swing", "cmd-matches-sure"]]]) {
        const ui = { mode: "full", tab: pair[0], open: {}, reveals: {} }; ui.open[pair[1]] = true; pair[2].forEach(function (k) { ui.reveals[k] = true; });
        await fresh({ html: html, mode: "full", now: NOW, ui: ui });
        for (const w of [390, 360]) { await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120); r2[pair[1] + "@" + w] = await page.evaluate(probeM, pair[1]); }
      }
      const okR = function (r) { return r.sw <= r.vw && r.texts > 0 && r.min >= 11 && r.revs.every(function (h) { return h >= 44; }); };
      const okTags = function (r) { const t = r.tags; return !!t && !!t.classic && !!t.draft && t.classic.length > 0 && t.draft.length > 0 && t.classic.every(function (x) { return x === "Classic"; }) && t.draft.every(function (x) { return x === "Draft"; }); };
      const okWins = function (r) { return r.wins.every(function (x) { const m = /^(\d{1,2})%$/.exec(x); return x === "—" || (!!m && +m[1] >= 1 && +m[1] <= 99); }); };
      const okWhy = function (r) { return r.why.every(function (x) { return /^(Not drawn in this build: .+\.|No .+\.)$/.test(x) && !/data\/|\.json|\.cjs/.test(x); }); };
      // a figure for each match the build carries a sound chance for (a dash and its reason where one is missing, never the drawn figure)
      const certOk = !!(PRE.certainty && PLAN.hash && PRE.certainty.hash === PLAN.hash && PRE.hash === PLAN.hash), EN2 = certOk && PRE.certainty.entries ? PRE.certainty.entries : {};
      const half = function (g) { return PRE.matchups && PRE.matchups[g] && PRE.matchups[g].ok === true ? PRE.matchups[g] : null; };
      const soundIn = function (ids) { return ids.filter(function (id) { return typeof id === "string" && EN2[id] && EN2[id].ok === true; }).length; };
      const wantD = half("draft") ? soundIn(half("draft").weeks.map(function (w) { return w.entry; })) : 0;
      const wantC = half("classic") ? soundIn([].concat.apply([], half("classic").weeks.map(function (w) { return w.matches.map(function (m) { return m.entry; }); }))) : 0;
      const figs = function (r) { return r.wins.filter(function (x) { return /\d/.test(x); }).length; };
      const k2 = Object.keys(r2), cm = r2["cmd-matches@390"];
      // self-checks on the Now tab's page: a forced 9px child, and the Classic tag planted in the Draft block
      await page.evaluate(function () { const b = document.querySelector('[data-testid="cmd-matches-draft"]'); if (b) { const t = document.createElement("span"); t.className = "tag tag-s"; t.textContent = "Classic"; b.appendChild(t);
        const d = document.createElement("div"); d.textContent = "probe"; d.style.fontSize = "9px"; b.appendChild(d); } });
      const forced = await page.evaluate(probeM, "cmd-matches");
      await page.setViewportSize({ width: 390, height: 844 });
      H.assert("MATCH-2-opened-at-390-and-360-the-match-panels-fit-read-at-11px-or-more-tag-each-block-with-its-own-game-and-print-each-chance-as-a-whole-percent-or-say-why",
        k2.length === 6 && k2.every(function (k) { return okR(r2[k]) && okWins(r2[k]) && okWhy(r2[k]); }) && okTags(cm) && okTags(r2["cmd-matches@360"]) &&
          figs(r2["df-matches@390"]) === wantD && figs(r2["plan-matches@390"]) === wantC && (half("classic") ? true : r2["plan-matches@390"].why.length === 1) &&
          forced.min < 11 && !okTags(forced),
        k2.map(function (k) { const r = r2[k]; return k + " scroll " + r.sw + "/" + r.vw + " min " + r.min + "px over " + r.texts + " reveals " + r.revs.join("/") + " wins " + r.wins.join(",") + (r.why.length ? " why «" + r.why.join(" | ").slice(0, 90) + "»" : ""); }).join(" · ") +
          " · tags " + JSON.stringify(cm.tags) + " · figures Draft " + figs(r2["df-matches@390"]) + "/" + wantD + ", Classic " + figs(r2["plan-matches@390"]) + "/" + wantC + " · the planted 9px child read " + forced.min + "px and the planted tag caught " + !okTags(forced));

      // MATCH-3 (T3 of 19 Dec 2026's review): drawn Classic rows laid out, on the copy whose PRE carries the planted feed's matches.
      // At 390 and 360 the Plan table and the Now block fit (no page scroll, no scroll inside the table, no cell cut off), read at
      // 11px or more with each reveal at the touch floor; the Plan table prints a whole percent from 1 to 99 for each match the feed
      // implies a chance for and a dash for every other, the reasons for those, and the league not read; the Now block prints this
      // gameweek's chanced Classic matches each with a whole percent and the others with their reason. Self-check: an unbreakable
      // name planted in a match cell is caught.
      const M3 = "MATCH-3-drawn-Classic-rows-on-a-planted-feed-fit-at-390-and-360-print-a-whole-percent-for-each-chanced-match-and-a-dash-and-why-for-every-other";
      /* A planted page with no Classic chance (the next gameweek past the chip stop): at 390 and 360 the Plan section fits with no table
         of chances, says no chance is drawn after the chip stop and why, lists the next gameweek first in the fixtures after and names
         the league not read; the Now block fits, keeps each game's tag, prints no Classic line and its heading names the next
         gameweek's matches with the same reason (N7; 19 Dec 2026's second read). */
      const noChanceLayout = async function (P) {
        const bad = [], seen = [];
        const textOf2 = function (tid) { const e = document.querySelector('[data-testid="' + tid + '"]'); return e ? (e.innerText || "").replace(/\s+/g, " ").trim() : null; };
        const laterFirst = function () { const e = document.querySelector('[data-testid="plan-matches-later"] .dfln'); return e ? (e.innerText || "").replace(/\s+/g, " ").trim() : null; };
        const kvCount = function () { return document.querySelectorAll('[data-testid="cmd-matches-classic"] .kv').length; };
        const hasTable = function () { return !!document.querySelector('[data-testid="plan-matches-table"]'); };
        const whyWant = "No chance is drawn after the chip stop (GW" + P.horizon + "), where the plan stops: the fixtures after list each opponent.";
        if (P.weeksN !== 0 || P.laterNext < 1) return { ok: false, detail: "the planted block is not past the chip stop: " + P.weeksN + " chanced weeks, " + P.laterNext + " matches after it in GW" + P.next };
        await fresh({ html: P.html, mode: "full", now: NOW, ui: { mode: "full", tab: "plan", open: { "plan-matches": true }, reveals: { "plan-matches-later": true } } });
        for (const w of [390, 360]) {
          await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120);
          const r = await page.evaluate(probeM, "plan-matches"), why = await page.evaluate(textOf2, "plan-matches-why"), lf = await page.evaluate(laterFirst);
          const tb = await page.evaluate(hasTable), unr = await page.evaluate(textOf2, "plan-matches-unread");
          seen.push("plan@" + w + " scroll " + r.sw + "/" + r.vw + " min " + r.min + "px reveals " + r.revs.join("/"));
          if (!okR(r)) bad.push("plan@" + w + " does not fit or reads under 11px");
          if (tb || r.wins.length) bad.push("plan@" + w + " draws a table of chances");
          if (why !== whyWant) bad.push("plan@" + w + " why «" + why + "»");
          if (!lf || lf.indexOf("GW" + P.next + " ") !== 0) bad.push("plan@" + w + " fixtures after «" + String(lf).slice(0, 80) + "»");
          if (unr !== P.unread) bad.push("plan@" + w + " not-read line «" + unr + "»");
        }
        const headWant = "GW" + P.next + ", " + P.laterNext + (P.laterNext === 1 ? " match" : " matches") + ". Objective: win every one. No chance is drawn after the chip stop (GW" + P.horizon + "), where the plan stops: ";
        await fresh({ html: P.html, mode: "full", now: NOW, ui: { mode: "full", tab: "command", open: { "cmd-matches": true }, reveals: {} } });
        for (const w of [390, 360]) {
          await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120);
          const r = await page.evaluate(probeM, "cmd-matches"), head = await page.evaluate(textOf2, "cmd-matches-classic-head"), kv = await page.evaluate(kvCount);
          seen.push("now@" + w + " scroll " + r.sw + "/" + r.vw + " min " + r.min + "px");
          if (!okR(r) || !okTags(r)) bad.push("now@" + w + " does not fit, reads under 11px or mixes the games' tags");
          if (!head || head.indexOf(headWant) < 0) bad.push("now@" + w + " heading «" + String(head).slice(0, 160) + "»");
          if (kv) bad.push("now@" + w + " " + kv + " Classic lines printed");
        }
        await page.setViewportSize({ width: 390, height: 844 });
        return { ok: bad.length === 0, detail: bad.length ? bad.slice(0, 4).join(" · ") : seen.join(" · ") + " · GW" + P.next + ": " + P.laterNext + " matches, no chance past the stop at GW" + P.horizon };
      };
      if (!MU.html) H.assert(M3, false, MU.why || "no planted page");
      else if (!MU.EX.classic.length) { const nc = await noChanceLayout(MU); H.assert(M3, nc.ok, "no Classic match is chanced on this block (the next gameweek is past the chip stop): " + nc.detail); }
      else {
        const clipM = function (tid) {
          const root = document.querySelector('[data-testid="' + tid + '"]'), out = { cells: 0, bad: [], inner: null };
          if (!root) return out;
          out.inner = root.scrollWidth > root.clientWidth + 0.5 ? root.scrollWidth + ">" + root.clientWidth : "";
          Array.prototype.forEach.call(root.querySelectorAll(".row > *"), function (c) { out.cells++;
            if (c.scrollWidth > c.clientWidth + 0.5) out.bad.push("«" + (c.innerText || "").replace(/\s+/g, " ").trim().slice(0, 30) + "» " + c.scrollWidth + ">" + c.clientWidth); });
          return out;
        };
        const textOf = function (tid) { const e = document.querySelector('[data-testid="' + tid + '"]'); return e ? (e.innerText || "").replace(/\s+/g, " ").trim() : null; };
        const nowLines = function () { return Array.prototype.map.call(document.querySelectorAll('[data-testid="cmd-matches-classic"] .kv .v'), function (e) { return e.textContent.replace(/\s+/g, " ").trim(); }); };
        const pc = /^(\d{1,2})%$/, wantFig = MU.EX.classic.length, wantDash = MU.rows.length - wantFig;
        const whys = MU.rows.filter(function (r) { return !r.entry; }).map(function (r) { return r.why; });
        const atNext = MU.EX.classic.filter(function (id) { return new RegExp("-" + MU.next + "$").test(id); }).length, nextRows = MU.rows.filter(function (r) { return r.gw === MU.next; });
        const r3 = {}, bad3 = [];
        await fresh({ html: MU.html, mode: "full", now: NOW, ui: { mode: "full", tab: "plan", open: { "plan-matches": true }, reveals: { "plan-matches-later": true, "plan-matches-sure": true } } });
        let selfCaught = null;
        for (const w of [390, 360]) {
          await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120);
          const r = await page.evaluate(probeM, "plan-matches"), c = await page.evaluate(clipM, "plan-matches-table");
          const unch = await page.evaluate(textOf, "plan-matches-unchanced"), unr = await page.evaluate(textOf, "plan-matches-unread");
          const figs3 = r.wins.filter(function (x) { const m = pc.exec(x); return !!m && +m[1] >= 1 && +m[1] <= 99; }).length, dashes = r.wins.filter(function (x) { return x === "—"; }).length;
          r3["plan@" + w] = "scroll " + r.sw + "/" + r.vw + " min " + r.min + "px reveals " + r.revs.join("/") + " cells " + c.cells + " figures " + figs3 + "/" + wantFig + " dashes " + dashes + "/" + wantDash;
          if (!okR(r)) bad3.push("plan@" + w + " does not fit or reads under 11px");
          if (r.wins.length !== MU.rows.length || figs3 !== wantFig || dashes !== wantDash) bad3.push("plan@" + w + " Win cells " + r.wins.join(","));
          if (c.cells === 0 || c.inner || c.bad.length) bad3.push("plan@" + w + " cut off: " + (c.inner ? "the table scrolls " + c.inner + " " : "") + c.bad.slice(0, 3).join("; "));
          if (!unch || !whys.length || !whys.every(function (y) { return unch.indexOf(y + ".") >= 0; })) bad3.push("plan@" + w + " reasons «" + String(unch).slice(0, 120) + "»");
          if (unr !== MU.unread) bad3.push("plan@" + w + " not-read line «" + unr + "»");
          if (w === 360 && selfCaught === null) {
            await page.evaluate(function () { const n = document.querySelector('[data-testid="plan-matches-table"] .row:not(.head) .nmw') || document.querySelectorAll('[data-testid="plan-matches-table"] .nmw')[1];
              if (n) { const sp = document.createElement("span"); sp.setAttribute("data-planted", "1"); sp.style.whiteSpace = "nowrap"; sp.textContent = " Planted-Unbreakable-League-Name-That-Cannot-Wrap"; n.appendChild(sp); } });
            const cp = await page.evaluate(clipM, "plan-matches-table");
            selfCaught = !!cp.inner || cp.bad.some(function (b) { return /Planted-Unbreakable/.test(b); });
            await page.evaluate(function () { Array.prototype.forEach.call(document.querySelectorAll("[data-planted]"), function (e) { e.remove(); }); });
          }
        }
        await fresh({ html: MU.html, mode: "full", now: NOW, ui: { mode: "full", tab: "command", open: { "cmd-matches": true }, reveals: { "cmd-matches-swing": true, "cmd-matches-sure": true } } });
        for (const w of [390, 360]) {
          await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(120);
          const r = await page.evaluate(probeM, "cmd-matches"), lines = await page.evaluate(nowLines);
          const withPc = lines.filter(function (t) { const m = / · (\d{1,2})%$/.exec(t); return !!m && +m[1] >= 1 && +m[1] <= 99; }).length;
          const withWhy = nextRows.filter(function (x) { return !x.entry; }).every(function (x) { return lines.some(function (t) { return t.slice(-(x.why.length + 3)) === " · " + x.why; }); });
          r3["now@" + w] = "scroll " + r.sw + "/" + r.vw + " min " + r.min + "px reveals " + r.revs.join("/") + " lines " + lines.length + " with a percent " + withPc + "/" + atNext;
          if (!okR(r) || !okTags(r)) bad3.push("now@" + w + " does not fit, reads under 11px or mixes the games' tags");
          if (lines.length !== nextRows.length || withPc !== atNext || !withWhy) bad3.push("now@" + w + " lines " + lines.slice(0, 6).join(" | ").slice(0, 200));
        }
        await page.setViewportSize({ width: 390, height: 844 });
        H.assert(M3, bad3.length === 0 && wantFig > 0 && selfCaught === true,
          (bad3.length ? bad3.slice(0, 4).join(" · ") : Object.keys(r3).map(function (k) { return k + " " + r3[k]; }).join(" · ")) + " · the planted unbreakable name caught " + selfCaught +
            (wantFig > 0 ? "" : " · the planted feed implies no chanced match on this block"));
      }
      // MATCH-4 (19 Dec 2026's second read): past the chip stop in any week, on the same plant with the engine's stop set to the week
      // before the next, so the layout that MATCH-3 meets from GW20 is laid out every run
      const M4 = "MATCH-4-past-the-chip-stop-the-Plan-and-Now-tabs-name-this-gameweek's-matches-and-why-no-chance-is-drawn-and-fit-at-390-and-360";
      const MU4 = plantedMatches({ pastStop: true });
      if (!MU4.html) H.assert(M4, false, MU4.why || "no planted page");
      else { const nc4 = await noChanceLayout(MU4); H.assert(M4, nc4.ok, nc4.detail); }
    }

    // ---------------------------------------------------------- close

    console.log("(measured: landing " + simpleWords + " words / " + (simple ? simple.panels : "?") + " panels · tab words " +
      TABS.map(function (t) { return t + " " + tabWords[t]; }).join(" ") + ")");
    console.log("(measured: type floor " + minFont.px + "px on " + minFont.sel + " · touch floors " +
      Object.keys(FLOORS).map(function (k) { return k + " " + (floorMin[k].min === null ? "n/a" : floorMin[k].min.toFixed(1)); }).join(" ") + ")");
    H.assert("no-uncaught-page-errors-during-the-suite", pageErrors.length === 0,
      pageErrors.length ? pageErrors.slice(0, 3).join(" | ") : "no pageerror and no console error in " + "any of the runs above");
  } finally {
    await browser.close();
  }

  return H.done("smoke");
}

main().catch(function (e) {
  H.assert("smoke-suite-ran-to-completion", false, e && e.message ? e.message : String(e));
  H.done("smoke");
});
