/*
 * qa/smoke_wk.cjs — every recommendation this app can put on screen, checked against
 * the live API and against the six rules (CLAUDE.md H1 "smoke_wk" row, bar 32/32).
 *
 * Two sources, deliberately separated (CLAUDE.md H2):
 *   - a fresh pull of fantasy.premierleague.com / draft.premierleague.com is used wherever
 *     the check is a RECONCILIATION (deadline, a buy's availability, a flag, the draft
 *     waiver window). If the network is unreachable those checks fall back to
 *     data/live.json and the SUITE line says so — a reconciliation against the snapshot
 *     is a weaker statement and is never reported as if it were the live one.
 *   - data/live.json is used wherever the check is an ENGINE PROPERTY (legality, budget,
 *     margin, P(start), team strength, the draft code join).
 *
 * Two checks are read out of the real UI through the harness (the deadline as shown and
 * the wildcard timing series as shown), because "the numbers shown" is the claim.
 *
 * Run: node qa/smoke_wk.cjs
 */

"use strict";

const fs = require("fs");
const path = require("path");
const H = require("./harness.cjs");
const INPLAY = require("./in_play.cjs");

const ROOT = H.ROOT;
const E = require(path.join(ROOT, "src", "engine.js"));
const LIVE = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8"));
const STATE = JSON.parse(fs.readFileSync(path.join(ROOT, "state", "kwezi.json"), "utf8"));
const WEEKLY = new Function(fs.readFileSync(path.join(ROOT, "data", "weekly.js"), "utf8") + "\nreturn WEEKLY;")();
// v110 D1 (E-114): the solved plan and the build's precomputed results. The landing shows the plan's first week whenever
// the two share a hash for the next gameweek, so its captain and its recommendations are held here beside the app's own.
const PLAN = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "plan.json"), "utf8"));
const PRE = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pre.json"), "utf8"));
const W1 = PLAN.plan && PLAN.plan.ok === true && Array.isArray(PLAN.plan.weeks) && PLAN.plan.weeks.length ? PLAN.plan.weeks[0] : null;
/* E-236 (a restated comparison, not a loosening): the armband every surface prints is C1 rule 2 then any Solio Analytics tie-break
   (pipeline/solio.cjs printedArmband), not the raw solver's W1.cap; the eleven it is checked against is the printed one. */
const SOLM = require(path.join(ROOT, "pipeline", "solio.cjs"));
const MCD = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8"));
const TBS = PRE && PRE.hash === PLAN.hash && PRE.solio ? PRE.solio.tieBreaks : null;
const ARM = W1 ? SOLM.printedArmband(TBS, PLAN, MCD) : { cap: null, vice: null };
const ARMXI = W1 ? ((SOLM.lineupFor(TBS, "classic", "plan", W1.gw, W1.chip || "-", SOLM.fifteenOf(W1)) || {}).xi || W1.xi) : [];
/* A saved state with one match price typed on the Odds tab (state.market): the setting that sets the solved plan aside on
   the landing and leaves the app's own engine untouched. Gameweek and team are read from the snapshot, never typed. */
function withPrice(state) {
  const s = JSON.parse(JSON.stringify(state));
  const g = String(LIVE.next_event), t = LIVE.teams[0].short_name;
  s.market = {}; s.market[g] = {}; s.market[g][t] = { xg: 1.5 };
  return s;
}

const assert = H.assert;
const ENTRY = 3546875;

// Mocked time (H2): the snapshot's own fetched_at, so every relative number in this file
// is reproducible whatever day the suite is run.
const NOW = LIVE.fetched_at;

const ctx = E.buildCtx(LIVE, STATE, NOW);

// The draft-league half (C5 · F2), replayed from the recorded public responses in
// qa/fixtures/draft/ through data/draft_league.cjs — the same shaping function the fetcher
// runs. LCTX is this app on a snapshot that HAS a league; ctx is the shipped one, which has
// none, so both halves of the honest/real split are exercised in the same suite.
const DF = require("./fixtures/draft_fixture.cjs");
const DF_RAW1 = DF.raw(1);
const LIVE_L1 = DF.withLeague(LIVE, 1, { meEntryId: 1 });
const LCTX = E.buildCtx(LIVE_L1, STATE, NOW);
let LEAGUE_LIVE = null;
const SELL_GAIN_MIN = 4;
const CONVERGENCE = 0.60;

const nm = (id) => (ctx.els[id] ? ctx.els[id].web_name : "id " + id);
const list = (ids) => ids.map(nm).join(", ") || "none";
const fx1 = (x) => Number(x).toFixed(1);

// ---------------------------------------------------------------- the recommendations under test

const tp = E.transferProtocol(null, ctx);
const wc = E.wildcardSolver(ctx, {});
const timing = E.wildcardTiming(ctx);
const squad = ctx.squadIds.slice();
const inSquad = new Set(squad);

const WRITTEN = WEEKLY.classic || {};
const fbMoves = (WRITTEN.fallback && WRITTEN.fallback.moves) || [];
const fbSquad = squad.filter((id) => !fbMoves.some((m) => Number(m.out) === id)).concat(fbMoves.map((m) => Number(m.in)));
const fbXI = E.bestXI(fbSquad, ctx);
const postSquad = squad.filter((id) => !tp.moves.some((m) => m.out === id)).concat(tp.moves.map((m) => m.in));
const postXI = E.bestXI(postSquad, ctx);
const wcXI = wc.ok && wc.xi ? wc.xi : { ids: [], capId: null, bench: [] };

// Every player the app proposes to BUY, on any path it can take this week.
const buys = [...new Set([].concat(
  tp.moves.map((m) => Number(m.in)),
  wc.ok ? wc.ids.filter((id) => !inSquad.has(id)) : [],
  fbMoves.map((m) => Number(m.in))
))].sort((a, b) => a - b);

// Every player it proposes to SELL.
const sells = [...new Set([].concat(
  tp.moves.map((m) => Number(m.out)),
  fbMoves.map((m) => Number(m.out))
))].sort((a, b) => a - b);

// Every fifteen it can display.
const fifteens = [
  { label: "engine wildcard fifteen", ids: wc.ok ? wc.ids : [], budget: ctx.budget },
  { label: "written wildcard fifteen (weekly block)", ids: (WRITTEN.wildcard15 || []).map(Number), budget: ctx.budget },
  { label: "fifteen after the transfer plan", ids: postSquad, budget: null },
  { label: "fifteen after the written fallback", ids: fbSquad, budget: null },
  { label: "the fifteen owned today", ids: squad, budget: null }
].filter((f) => f.ids.length);

// Every captain it can name.
const captains = [
  { label: "wildcard path", id: wcXI.capId, xi: wcXI.ids },
  { label: "fallback path", id: fbXI.capId, xi: fbXI.ids },
  { label: "written fallback captain", id: Number(WRITTEN.captain) || null, xi: fbXI.ids },
  { label: "transfer plan", id: tp.captain, xi: tp.xi || postXI.ids },
  { label: "solved plan (the printed armband)", id: W1 ? ARM.cap : null, xi: W1 ? ARMXI : [] }
].filter((c) => c.id);

// ---------------------------------------------------------------- fresh pull (reconciliations only)

const API = "https://fantasy.premierleague.com/api";
const DRAFT_API = "https://draft.premierleague.com/api";
let FRESH = null;           // {boot, draft} or null when offline
let OFFLINE_WHY = "";

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { "user-agent": "fpl-mission-control-qa" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
  return r.json();
}
async function pull() {
  try {
    const [boot, draft] = await Promise.all([getJSON(API + "/bootstrap-static/"), getJSON(DRAFT_API + "/bootstrap-static")]);
    FRESH = { boot: boot, draft: draft, byId: new Map(boot.elements.map((e) => [Number(e.id), e])) };
  } catch (e) {
    OFFLINE_WHY = e && e.message ? String(e.message) : String(e);
    FRESH = null;
  }
  // The league endpoints, for the "are they still public and still shaped like this" check.
  // League 1 is a public league used as a fixture, not the manager's own.
  try {
    const [details, status] = await Promise.all([getJSON(DRAFT_API + "/league/1/details"), getJSON(DRAFT_API + "/league/1/element-status")]);
    LEAGUE_LIVE = { details: details, status: status };
  } catch (e) { LEAGUE_LIVE = null; }
}
// The live view of one classic element: fresh when the API answered, the snapshot otherwise.
function liveEl(id) {
  if (FRESH && FRESH.byId.has(Number(id))) {
    const b = FRESH.byId.get(Number(id));
    return { id: Number(b.id), web_name: b.web_name, status: b.status, chance: b.chance_of_playing_next_round === undefined ? null : b.chance_of_playing_next_round, starts: Number(b.starts), now_cost: Number(b.now_cost), src: "live" };
  }
  const l = ctx.els[id];
  return l ? { id: Number(l.id), web_name: l.web_name, status: l.status, chance: l.chance === undefined ? null : l.chance, starts: Number(l.starts), now_cost: Number(l.now_cost), src: "snapshot" } : null;
}
const SRC = () => (FRESH ? "live API" : "snapshot (offline)");
function flaggedLive(e) { return !e || e.status !== "a" || (e.chance !== null && e.chance < 100); }

// ---------------------------------------------------------------- the UI pass

async function collectUI() {
  const out = { ok: false, why: "", status: "", landing: "", landingPlan: "", landingApp: "", landingAppPlan: "", timing: "", txText: "", draftRows: [], draftText: "", poolText: "" };
  let browser = null;
  try {
    browser = await H.launch();
    const page = await browser.newPage();
    await H.open(page, {
      mode: "full", state: STATE, now: NOW,
      ui: { mode: "full", tab: "command", open: {}, reveals: {} },
      mocks: { "https://fantasy.premierleague.com/**": (route) => route.abort(), "https://api.anthropic.com/**": (route) => route.abort() }
    });
    out.status = await page.evaluate(() => { const e = document.querySelector('[data-testid="status"]'); return e ? e.innerText : ""; });
    out.landing = await page.evaluate(() => { const e = document.querySelector(".landing"); return e ? e.innerText : ""; });
    out.landingPlan = await page.evaluate(() => { const e = document.querySelector(".landing"); return e ? e.getAttribute("data-plan") || "" : ""; });

    await page.click('[data-testid="tab-plan"]');
    await page.waitForSelector('[data-section="plan-time"]', { timeout: 15000 });
    // E-112: v110 D2 made the solved plan (plan-solved) the plan tab's PRIMARY, so Transfers is closed on first paint.
    // The sells check reads what the manager sees once he opens it, so it is opened, and read only once its body shows.
    if ((await page.getAttribute('[data-testid="sec-plan-tx"]', "aria-expanded")) !== "true") await page.click('[data-testid="sec-plan-tx"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="plan-tx"] .sec-b');
      return !!s && !s.hidden && s.innerText.trim().length > 0;
    }, null, { timeout: 15000 });
    out.txText = await page.evaluate(() => { const e = document.querySelector('[data-section="plan-tx"]'); return e ? e.innerText : ""; });
    await page.click('[data-testid="sec-plan-time"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="plan-time"]');
      return !!s && /Weekly gap/.test(s.innerText);
    }, null, { timeout: 20000 });
    out.timing = await page.evaluate(() => document.querySelector('[data-section="plan-time"]').innerText);

    await page.click('[data-testid="tab-draft"]');
    // E-113: v110 D3 made the claims sheet (df-claims) the draft tab's PRIMARY, so the app's own claim search (df-waivers)
    // is closed on first paint. The checks below read what the manager sees once he opens it, so it is opened first.
    await page.waitForSelector('[data-testid="sec-df-waivers"]', { timeout: 15000 });
    if ((await page.getAttribute('[data-testid="sec-df-waivers"]', "aria-expanded")) !== "true") await page.click('[data-testid="sec-df-waivers"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-waivers"]');
      return !!s && /waivers process/.test(s.innerText);
    }, null, { timeout: 20000 });
    out.draftText = await page.evaluate(() => document.querySelector('[data-section="df-waivers"]').innerText);
    out.draftRows = await page.evaluate(() => Array.prototype.map.call(
      document.querySelectorAll('[data-section="df-waivers"] .row'),
      (r) => r.innerText.replace(/\s+/g, " ").trim()
    ));
    await page.click('[data-testid="sec-df-pool"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-pool"] .sec-b');
      return !!s && !s.hidden && s.innerText.trim().length > 0;
    }, null, { timeout: 15000 });
    out.poolText = await page.evaluate(() => document.querySelector('[data-section="df-pool"]').innerText);
    // E-114 (v110 D1): the app's own card, which answers whenever the solved plan is set aside, on a page opened with one
    // match price typed on the Odds tab. A new page is a new browser context, so the two sessions share no storage.
    const page2 = await browser.newPage();
    await H.open(page2, {
      mode: "full", state: withPrice(STATE), now: NOW,
      ui: { mode: "full", tab: "command", open: {}, reveals: {} },
      mocks: { "https://fantasy.premierleague.com/**": (route) => route.abort(), "https://api.anthropic.com/**": (route) => route.abort() }
    });
    out.landingApp = await page2.evaluate(() => { const e = document.querySelector(".landing"); return e ? e.innerText : ""; });
    out.landingAppPlan = await page2.evaluate(() => { const e = document.querySelector(".landing"); return e ? e.getAttribute("data-plan") || "" : ""; });
    out.ok = true;
  } catch (e) {
    out.why = e && e.message ? String(e.message) : String(e);
  } finally {
    if (browser) { try { await browser.close(); } catch (e) { /* nothing left to close */ } }
  }
  return out;
}

/* The same build, opened on a snapshot that carries a draft league. Everything read here is
   what the manager would see once he pastes his league id. */
async function collectDraftUI() {
  const out = { ok: false, why: "", waiverText: "", poolText: "", poolRows: [], h2hText: "", xiText: "" };
  let browser = null;
  try {
    browser = await H.launch();
    const page = await browser.newPage();
    await H.open(page, {
      mode: "full", state: STATE, now: NOW, inlineData: LIVE_L1,
      ui: { mode: "full", tab: "draft", open: {}, reveals: {} },
      mocks: { "https://fantasy.premierleague.com/**": (route) => route.abort(), "https://api.anthropic.com/**": (route) => route.abort() }
    });
    // E-113: df-waivers is closed on first paint since v110 D3; open it, then read it
    await page.waitForSelector('[data-testid="sec-df-waivers"]', { timeout: 20000 });
    if ((await page.getAttribute('[data-testid="sec-df-waivers"]', "aria-expanded")) !== "true") await page.click('[data-testid="sec-df-waivers"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-waivers"]');
      return !!s && /waivers process/.test(s.innerText);
    }, null, { timeout: 20000 });
    out.waiverText = await page.evaluate(() => document.querySelector('[data-section="df-waivers"]').innerText);

    await page.click('[data-testid="sec-df-pool"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-pool"] .sec-b');
      return !!s && !s.hidden && /Unclaimed and available/.test(s.innerText);
    }, null, { timeout: 20000 });
    out.poolText = await page.evaluate(() => document.querySelector('[data-section="df-pool"]').innerText);
    // E-113: since v110 D3 the free-agent panel leads with the Draft engine's ranking to the horizon, and the app's own
    // five-week rows sit behind the df-pool-app reveal. Check 34 is about those rows, so the reveal is opened and only
    // its rows are read, in order.
    if ((await page.getAttribute('[data-testid="rev-df-pool-app"]', "aria-expanded")) !== "true") await page.click('[data-testid="rev-df-pool-app"]');
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="df-pool-app"] .row').length > 0, null, { timeout: 20000 });
    out.poolRows = await page.evaluate(() => Array.prototype.map.call(
      document.querySelectorAll('[data-testid="df-pool-app"] .row'),
      (r) => r.innerText.replace(/\s+/g, " ").trim()
    ));

    await page.click('[data-testid="sec-df-h2h"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-h2h"] .sec-b');
      return !!s && !s.hidden && /Projected|No head-to-head/.test(s.innerText);
    }, null, { timeout: 30000 });
    out.h2hText = await page.evaluate(() => document.querySelector('[data-section="df-h2h"]').innerText);

    await page.click('[data-testid="sec-df-xi"]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-section="df-xi"] .sec-b');
      return !!s && !s.hidden && s.innerText.trim().length > 0;
    }, null, { timeout: 30000 });
    out.xiText = await page.evaluate(() => document.querySelector('[data-section="df-xi"]').innerText);
    out.ok = true;
  } catch (e) {
    out.why = e && e.message ? String(e.message) : String(e);
  } finally {
    if (browser) { try { await browser.close(); } catch (e) { /* nothing left to close */ } }
  }
  return out;
}

// SAST, computed here rather than borrowed from the app, so the two can disagree.
function sast(iso) {
  const t = Date.parse(iso);
  if (!isFinite(t)) return "";
  const d = new Date(t + 2 * 3600000);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return days[d.getUTCDay()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
}

function sastDated(iso) {
  const t = Date.parse(iso);
  if (!isFinite(t)) return "";
  const d = new Date(t + 2 * 3600000);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return days[d.getUTCDay()] + " " + d.getUTCDate() + " " + mons[d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
}

// ---------------------------------------------------------------- checks

async function main() {
  await pull();
  const ui = await collectUI();
  const dui = await collectDraftUI();          // one browser at a time (4 CPUs)

  // ---- 1 · the deadline the app works to is the live is_next deadline, or, while that
  // snapshot week is still in play, the live deadline of the week being played.
  {
    const boot = FRESH ? FRESH.boot : { events: LIVE.events };
    const snapNext = Number(LIVE.next_event);
    const playing = !!(FRESH && INPLAY.inPlay(boot, snapNext));
    const liveEv = playing ? INPLAY.byId(boot.events, snapNext) : (boot.events.filter((e) => e.is_next)[0] || null);
    const want = liveEv ? String(liveEv.deadline_time) : null;
    const liveNext = boot.events.filter((e) => e.is_next)[0] || null;
    assert("deadline-equals-events-is-next",
      !!want && String(ctx.deadline) === want && Number(ctx.nextEvent) === Number(liveEv.id),
      playing
        ? "in-play GW" + snapNext + ": app GW" + ctx.nextEvent + " " + String(ctx.deadline) + " vs " + SRC() + " GW" + liveEv.id + " " + String(want) + " (live is_next GW" + (liveNext ? liveNext.id : "?") + ")"
        : "app GW" + ctx.nextEvent + " " + String(ctx.deadline) + " vs " + SRC() + " is_next GW" + (liveEv ? liveEv.id : "?") + " " + String(want));
  }

  // ---- 2 · and that deadline is what the page actually shows
  {
    // first sight (30 Nov 2026, E-215): the solved card names the deadline with its date ("Tue 1 Dec 20:30"), the app's own card
    // in the short form ("Tue 20:30"); both are computed here, apart from the app, and the landing must carry one of them
    const want = sastDated(ctx.deadline) + "» or «" + sast(ctx.deadline);
    const okGw = /\bGW4\b|\bGW\d+\b/.test(ui.status) && ui.status.indexOf("GW" + ctx.nextEvent) >= 0;
    const okDl = !!sast(ctx.deadline) && (ui.landing.indexOf(sastDated(ctx.deadline)) >= 0 || ui.landing.indexOf(sast(ctx.deadline)) >= 0);
    assert("deadline-shown-on-the-page",
      ui.ok && okGw && okDl,
      ui.ok ? "header \"" + ui.status.replace(/\n/g, " · ") + "\"; landing " + (okDl ? "names " + want : "does not name " + want) : "the page did not render: " + ui.why);
  }

  // ---- 3 · C1 rule 1 AND C2 step 1: a sell has no starts in three, or the gain clears the hit
  // with margin, or the player is unavailable.
  //
  // E-082: this check read C1 rule 1 on its own and ignored `m.forced`, so it allowed exactly
  // two of the three justifications the master prompt gives. C2 step 1 is explicit —
  // "sells := players with starts_last3==0 or status!='a' (forced)" — and a 75% doubt is a
  // status that is not "a". It went red the first week the protocol forced out a player who was
  // starting (Brobbey, status d, three starts of three, a gain of only 2.44), which is a
  // recommendation the engine is entitled to make and the check could not express. Selling a
  // starter on a doubt is the aggressive end of the protocol, so the third justification is
  // allowed only when the reason is ON SCREEN with the player's name against it.
  {
    const bad = [];
    const statusForced = [];
    tp.moves.forEach((m) => {
      const gs = ctx.gwStats[m.out] || { starts_last3: 0 };
      if (gs.starts_last3 === 0) return;
      if (m.gain > SELL_GAIN_MIN) return;
      const row = (tp.forced || []).filter((f) => Number(f.id) === Number(m.out))[0];
      const unavailable = !!row && String(ctx.els[m.out].status) !== "a";
      if (!unavailable) { bad.push(nm(m.out) + " has " + gs.starts_last3 + " starts, gains only " + m.gain.toFixed(2) + " and is status a"); return; }
      statusForced.push({ id: m.out, reason: row.reason });
      const shown = ui.ok && new RegExp(nm(m.out).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\s\\S]{0,80}" + String(ctx.els[m.out].status)).test(ui.txText);
      if (!shown) bad.push(nm(m.out) + " is sold on a status of " + ctx.els[m.out].status + " and the panel does not say so");
    });
    assert("sells-have-no-starts-in-three-or-beat-the-hit-by-four-or-are-unavailable-and-say-so",
      !bad.length,
      tp.moves.length + " sells: " + tp.moves.map((m) => nm(m.out) + (m.forced ? " (forced, " + (ctx.gwStats[m.out] || {}).starts_last3 + "/3 starts, status " + ctx.els[m.out].status + ")" : " (+" + m.gain.toFixed(2) + " xp5)")).join("; ") +
      "; sold on a status alone and named on screen: " + (statusForced.length ? statusForced.map((f) => nm(f.id) + " — " + f.reason).join(", ") : "none") +
      (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 4 · E-010: never sell a player who started his club's last match after a spell out
  {
    const protectedIds = squad.filter((id) => (ctx.gwStats[id] || {}).konsa === true);
    const bad = sells.filter((id) => (ctx.gwStats[id] || {}).konsa === true);
    // The rule must be live in this data, not vacuous: a protected player in the squad, or (23 Oct 2026, when nobody in the
    // fifteen had just returned from a spell out) at least one protected player anywhere in the league's feed.
    const leagueProtected = Object.keys(ctx.gwStats || {}).filter((id) => (ctx.gwStats[id] || {}).konsa === true);
    assert("sells-respect-the-konsa-rule",
      !bad.length && (protectedIds.length > 0 || leagueProtected.length > 0),
      "protected (returned to the XI after a spell out): " + list(protectedIds) + " (" + leagueProtected.length + " in the league's feed); proposed sells: " + list(sells) + (bad.length ? " — SOLD A PROTECTED PLAYER: " + list(bad) : ""));
  }

  // ---- 5 · every buy is available in the live API
  {
    const bad = buys.filter((id) => { const e = liveEl(id); return !e || e.status !== "a"; });
    assert("buys-are-status-a-live",
      buys.length > 0 && !bad.length,
      buys.length + " buys checked against the " + SRC() + ": " + buys.map((id) => { const e = liveEl(id); return nm(id) + " " + (e ? e.status : "missing"); }).join(", "));
  }

  // ---- 6 · and has actually been starting
  {
    const bad = buys.filter((id) => { const e = liveEl(id); const gs = ctx.gwStats[id] || { starts_last3: 0 }; return !e || !(e.starts >= 1) || gs.starts_last3 < 1; });
    assert("buys-have-started-recently",
      buys.length > 0 && !bad.length,
      buys.map((id) => nm(id) + " " + (ctx.gwStats[id] || {}).starts_last3 + "/3 starts, " + (liveEl(id) || {}).starts + " this season").join("; ") + (bad.length ? " — failing: " + list(bad) : ""));
  }

  // ---- 7 · E-019: no flagged player is ever bought
  {
    const bad = buys.filter((id) => flaggedLive(liveEl(id)));
    assert("buys-are-unflagged-live",
      !bad.length,
      "no flag on any of the " + buys.length + " buys per the " + SRC() + (bad.length ? " — flagged: " + bad.map((id) => { const e = liveEl(id); return nm(id) + " " + e.status + " " + e.chance + "%"; }).join(", ") : ""));
  }

  // ---- 8 · E-021: no buy the rivals already own (≥60%) without an explicit lock
  {
    // A lock is the only exemption the solver takes (wildcardSolver opts.locks); the weekly
    // block is where one would be declared, and this week declares none.
    const locks = new Set(((WRITTEN.locks) || []).map(Number));
    const bad = buys.filter((id) => !locks.has(id) && E.convergenceRisk(id, ctx).risk);
    const worst = buys.map((id) => ({ id: id, own: E.rivalOwnMax(id, ctx).max })).sort((a, b) => b.own - a.own)[0];
    const excluded = (WRITTEN.wildcard15 || []).map(Number).filter((id) => E.rivalOwnMax(id, ctx).max >= CONVERGENCE && !(wc.ok && wc.ids.indexOf(id) >= 0));
    assert("buys-below-the-convergence-gate",
      !bad.length,
      "highest rival ownership among the buys " + (worst ? nm(worst.id) + " " + Math.round(worst.own * 100) + "%" : "n/a") + ", gate 60%; over the gate in the written fifteen and kept out of the engine's: " + list(excluded) + " (locks declared: " + (locks.size ? [...locks].map(nm).join(", ") : "none") + ")" + (bad.length ? " — over the gate: " + list(bad) : ""));
  }

  // ---- 9 · B3: legal15 on every proposed fifteen
  {
    const bad = [];
    fifteens.forEach((f) => {
      const r = E.legal15(E.costedSquad(f.ids, ctx), ctx.els, f.budget === null ? 1e9 : f.budget);   // kept players at their selling price (2 Oct 2026)
      if (!r.ok) bad.push(f.label + ": " + r.reasons.join(", "));
    });
    assert("legal15-on-every-proposed-fifteen",
      fifteens.length >= 4 && !bad.length,
      fifteens.map((f) => f.label + " " + E.legal15(E.costedSquad(f.ids, ctx), ctx.els, f.budget === null ? 1e9 : f.budget).cost + (f.budget === null ? "" : "/" + f.budget)).join(" · ") + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 10 · E-005 / E-009: three per club in the squad, two per club incoming
  {
    const bad = [];
    fifteens.forEach((f) => {
      const c = E.clubCounts(f.ids, ctx.els);
      Object.keys(c).forEach((t) => { if (c[t] > 3) bad.push(f.label + " has " + c[t] + " from team " + t); });
    });
    [{ label: "transfer plan", ins: tp.moves.map((m) => m.in) }, { label: "written fallback", ins: fbMoves.map((m) => Number(m.in)) }].forEach((g) => {
      const c = E.clubCounts(g.ins, ctx.els);
      Object.keys(c).forEach((t) => { if (c[t] > 2) bad.push(g.label + " brings in " + c[t] + " from team " + t); });
    });
    assert("club-cap-three-per-club-and-two-incoming",
      !bad.length,
      fifteens.map((f) => { const c = E.clubCounts(f.ids, ctx.els); return f.label + " max " + Math.max.apply(null, Object.keys(c).map((k) => c[k])); }).join(" · ") + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 11 · E-007: the budget is built from raw prices, never a display-rounded one
  {
    let sellSum = 0;
    const raws = [];
    ctx.squad.forEach((s) => { const p = E.sellPrice(Number(ctx.els[s.id].now_cost), s.purchase); sellSum += p; raws.push(p); });
    const budget = ctx.bank + sellSum;
    const integers = raws.every((v) => Number.isInteger(v)) && Number.isInteger(budget) && Number.isInteger(ctx.budget);
    const wcOk = !wc.ok || (Number.isInteger(wc.cost) && wc.cost + wc.bank === ctx.budget && wc.cost <= ctx.budget);
    assert("budget-from-raw-prices",
      integers && ctx.budget === budget && wcOk,
      "selling value " + sellSum + " + bank " + ctx.bank + " = " + budget + " tenths, app budget " + ctx.budget + "; wildcard cost " + wc.cost + " + bank left " + wc.bank + (wcOk ? " reconciles" : " DOES NOT reconcile"));
  }

  // ---- 12 · and nothing leaves the bank negative
  {
    const raw = (moves) => moves.reduce((b, m) => b + E.sellPrice(Number(ctx.els[m.out].now_cost), (ctx.purchase[m.out] === undefined ? null : ctx.purchase[m.out])) - Number(ctx.els[m.in].now_cost), ctx.bank);
    const tpBank = raw(tp.moves.map((m) => ({ out: m.out, in: m.in })));
    const fbBank = raw(fbMoves.map((m) => ({ out: Number(m.out), in: Number(m.in) })));
    assert("bank-after-the-plan-is-not-negative",
      tp.bankAfter >= 0 && tpBank >= 0 && tp.bankAfter === tpBank && fbBank >= 0 && (!wc.ok || wc.bank >= 0),
      "transfer plan leaves " + tp.bankAfter + " (recomputed raw " + tpBank + "), written fallback " + fbBank + ", wildcard " + wc.bank + " tenths");
  }

  // ---- 12b · E-185 (23 Oct 2026): C1 rule 3 on the solved first week. A player with P(start) below 0.5 never starts
  // while a fit player (0.75 or more) of the same position sits on the bench. Probabilities are the engine's own,
  // flag factor applied (ctx.xp), so Saka (flagged 50%) is 0.47 in the eleven.
  {
    const xiW = W1 && Array.isArray(W1.xi) ? W1.xi.map(Number) : [];
    const benchW = W1 && Array.isArray(W1.bench) ? W1.bench.map(Number) : [];
    const pOf = (id) => ((ctx.xp && ctx.xp[id]) || {}).pstart;
    const breaks = [];
    xiW.forEach((id) => {
      const pid = pOf(id);
      if (!(pid < 0.5)) return;
      const pos = ctx.els[id] && ctx.els[id].element_type;
      const fit = benchW.filter((b) => ctx.els[b] && ctx.els[b].element_type === pos && pOf(b) >= 0.75);
      if (fit.length) breaks.push(nm(id) + " (P " + pid.toFixed(2) + ") starts over " + fit.map(nm).join(", "));
    });
    assert("first-week-eleven-follows-C1-rule-3-no-sub-half-start-over-a-fit-bench-player-(E-185)",
      !!W1 && xiW.length === 11 && breaks.length === 0,
      W1 ? (breaks.length ? "rule 3 breaks: " + breaks.join("; ") : "the GW" + W1.gw + " eleven of " + xiW.length + " keeps rule 3") : "no solved plan");
  }

  // ---- 13 · E-019: the captain is in the XI, on the wildcard path
  // E-114 (v110 D1): the landing shows the solved plan whenever PLAN and PRE share a hash for the next gameweek and its
  // deadline is ahead, and the app's own card whenever that plan is set aside. Both are held. The solved card's captain
  // must be named on it and sit in the plan's own eleven AND in this engine's best eleven of that fifteen; the app's own
  // card (read with a typed price when the solved card shows) keeps today's assertion on the wildcard path.
  {
    const inXi = !!wcXI.capId && wcXI.ids.indexOf(wcXI.capId) >= 0;
    const ev1 = W1 ? LIVE.events.filter((e) => Number(e.id) === W1.gw)[0] : null;
    const expectSolved = !!(W1 && typeof PRE.hash === "string" && PRE.hash === PLAN.hash && W1.gw === Number(ctx.nextEvent) &&
      ev1 && Date.parse(ev1.deadline_time) > Date.parse(NOW));
    const appText = expectSolved ? ui.landingApp : ui.landing, appPlan = expectSolved ? ui.landingAppPlan : ui.landingPlan;
    const shown = ui.ok ? appText.indexOf("Captain " + nm(wcXI.capId)) >= 0 : false;
    const onCard = ui.ok ? appText.indexOf(nm(wcXI.capId)) >= 0 : false;
    let solvedOk = true, solvedWhy = "";
    if (expectSolved) {
      const bx = E.bestXI(W1.squad, ctx);
      // E-236: the printed armband, held equal to data/weekly.js's (WRITTEN.captain/vice) and to printedArmband; a landing fed a
      // different captain (the raw solver's, or any other) is caught by the same named-test
      const capNamed = (text, id) => text.indexOf("Captain " + nm(id)) >= 0;
      const named = capNamed(ui.landing, ARM.cap) && Number(WRITTEN.captain) === ARM.cap && Number(WRITTEN.vice) === ARM.vice;
      const other = ARMXI.filter((id) => id !== ARM.cap && ctx.els[id] && ctx.els[id].element_type >= 3)[0];
      const mutCaught = other === undefined || !capNamed(ui.landing, other);
      const inPlanXi = ARMXI.indexOf(ARM.cap) >= 0, inEngXi = !!bx && Array.isArray(bx.ids) && bx.ids.indexOf(ARM.cap) >= 0;
      solvedOk = ui.landingPlan === "solved" && named && inPlanXi && inEngXi && mutCaught;
      solvedWhy = "solved card (" + ui.landingPlan + "): printed captain " + nm(ARM.cap) + " (solver's " + nm(W1.cap) + ")" + (named ? " named and written" : " NOT named or not written") + (mutCaught ? "" : ", a landing naming another attacker would pass") + (inPlanXi ? ", in the printed eleven" : ", NOT in the printed eleven") +
        (inEngXi ? ", in this engine's best eleven of that fifteen (" + bx.formation + ")" : ", NOT in this engine's best eleven of that fifteen") + " · ";
    }
    // E-180: when the written plan opens with a transfer week there is no wildcard path on the app's own card; its card is the
    // weekly protocol's, and the twin holds that card's captain to the same test (named, in the eleven of the squad after the moves).
    const wcPath = WRITTEN.plan === "wildcard";
    let tpOk = true, tpWhy = "";
    if (!wcPath) {
      const after = ctx.squadIds.filter((id) => !tp.moves.some((m) => m.out === id)).concat(tp.moves.map((m) => m.in));
      const bxT = E.bestXI(after, ctx);
      tpOk = ui.ok && !!tp.captain && appText.indexOf("Captain " + nm(tp.captain)) >= 0 && !!bxT && bxT.ids.indexOf(tp.captain) >= 0 && appPlan === "app";
      tpWhy = "transfer week: the app's own card names captain " + nm(tp.captain) + (tpOk ? ", in the eleven after its moves" : " — NOT shown or not in the eleven: " + appText.slice(0, 120).replace(/\n/g, " · "));
    }
    if (!wcPath) assert("captain-in-the-xi-on-the-transfer-path-(E-180)", tpOk && solvedOk, solvedWhy + tpWhy);
    else assert("captain-in-the-xi-on-the-wildcard-path",
      wc.ok && inXi && shown && onCard && appPlan === "app" && solvedOk,
      solvedWhy + "the app's own card (" + appPlan + (expectSolved ? ", a typed price sets the solved plan aside" : "") + "): wildcard XI " + wcXI.formation + ", captain " + nm(wcXI.capId) +
        (inXi ? " is in the eleven" : " is NOT in the eleven") + "; the card " + (shown ? "names him and lists him in the fifteen" : "does not: " + appText.slice(0, 120).replace(/\n/g, " · ")));
  }

  // ---- 14 · and on the fallback path, where no chip is played
  // E-083: this check is named "on the fallback path" and read `WEEKLY.classic.captain`, which is
  // the captain of the WILDCARD fifteen. It passed through v87 and v88 only because the same
  // player captained both paths. The moment they differed — the wildcard fifteen captains Groß,
  // who is not in the fallback fifteen at all — it went red on a plan that was correct.
  // It reads `fallback.captain` now, and the wildcard captain is asserted separately below.
  {
    const engineOk = !!fbXI.capId && fbXI.ids.indexOf(fbXI.capId) >= 0;
    const fbCap = Number((WRITTEN.fallback || {}).captain);
    const fbVice = Number((WRITTEN.fallback || {}).vice);
    const writtenOk = fbXI.ids.indexOf(fbCap) >= 0;
    const viceOk = fbXI.ids.indexOf(fbVice) >= 0 && fbVice !== fbCap;
    assert("captain-in-the-xi-on-the-fallback-path",
      engineOk && writtenOk && viceOk,
      "fallback XI " + fbXI.formation + " (" + list(fbXI.ids) + "); engine captain " + nm(fbXI.capId) + (engineOk ? " in the eleven" : " NOT in the eleven") +
      "; written fallback captain " + nm(fbCap) + (writtenOk ? " in the eleven" : " NOT in the eleven") +
      "; written fallback vice " + nm(fbVice) + (viceOk ? " in the eleven and not the captain" : " NOT usable"));
  }

  // ---- 14b · and the WRITTEN wildcard captain belongs to the WRITTEN wildcard fifteen's eleven
  {
    const w15 = (WRITTEN.wildcard15 || []).map(Number);
    const wxi = w15.length === 15 ? E.bestXI(w15, ctx) : { ids: [], formation: "" };
    const cap = Number(WRITTEN.captain), vice = Number(WRITTEN.vice);
    const capOk = w15.indexOf(cap) >= 0 && wxi.ids.indexOf(cap) >= 0;
    const viceOk = w15.indexOf(vice) >= 0 && wxi.ids.indexOf(vice) >= 0 && vice !== cap;
    const flaggedCap = (ctx.flags[cap] || {}).flagged || (ctx.flags[vice] || {}).flagged;
    assert("captain-and-vice-in-the-xi-of-the-written-wildcard-fifteen",
      w15.length === 15 && capOk && viceOk && !flaggedCap,
      "written fifteen " + w15.length + " players, eleven " + wxi.formation + "; captain " + nm(cap) + (capOk ? " in it" : " NOT in it") +
      "; vice " + nm(vice) + (viceOk ? " in it and not the captain" : " NOT usable") + (flaggedCap ? "; one of them is FLAGGED" : "; neither is flagged"));
  }

  // ---- 15 · C1 rule 2: a flagged player is never captain, on any path
  {
    const bad = captains.filter((c) => { const fl = ctx.flags[c.id] || {}; const e = liveEl(c.id); return fl.flagged || flaggedLive(e); });
    assert("captain-is-never-flagged",
      captains.length >= 3 && !bad.length,
      captains.map((c) => c.label + " " + nm(c.id) + " " + (liveEl(c.id) || {}).status).join(" · ") + " (" + SRC() + ")" + (bad.length ? " — flagged: " + bad.map((c) => nm(c.id)).join(", ") : ""));
  }

  // ---- 16 · P(start) is a probability, for every player in the snapshot
  {
    const bad = [];
    ctx.elList.forEach((el) => {
      const p = E.pStart(el, ctx.gwStats);
      const q = ctx.xp[el.id] ? ctx.xp[el.id].pstart : p;
      if (!(p >= 0 && p <= 1) || !(q >= 0 && q <= 1) || Math.abs(p - q) > 1e-9) bad.push(el.web_name + " " + p);
    });
    const ps = ctx.elList.map((el) => ctx.xp[el.id].pstart);
    assert("pstart-in-range-for-every-element",
      !bad.length,
      ctx.elList.length + " players, P(start) between " + Math.min.apply(null, ps).toFixed(3) + " and " + Math.max.apply(null, ps).toFixed(3) + (bad.length ? " — out of range: " + bad.slice(0, 3).join(", ") : ""));
  }

  // ---- 17 · C1 rule 3: a doubt never starts ahead of a certainty he could swap with
  {
    const bad = [];
    [{ label: "wildcard XI", xi: wcXI.ids, all: wc.ok ? wc.ids : [] }, { label: "XI after the transfers", xi: postXI.ids, all: postSquad }].forEach((g) => {
      if (!g.xi.length) return;
      const on = new Set(g.xi);
      g.xi.forEach((sid) => {
        const sp = ctx.xp[sid].pstart;
        if (sp >= 0.5) return;
        g.all.filter((bid) => !on.has(bid) && ctx.els[bid].element_type === ctx.els[sid].element_type).forEach((bid) => {
          if (ctx.xp[bid].pstart >= 0.75) bad.push(g.label + ": " + nm(sid) + " " + sp.toFixed(2) + " starts ahead of " + nm(bid) + " " + ctx.xp[bid].pstart.toFixed(2));
        });
      });
    });
    const lowest = wcXI.ids.length ? Math.min.apply(null, wcXI.ids.map((id) => ctx.xp[id].pstart)) : 1;
    assert("xi-never-starts-a-doubtful-over-a-certain",
      !bad.length,
      "lowest P(start) in the wildcard eleven " + lowest.toFixed(2) + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 18 · E-019: no flagged player appears in any recommendation at all
  {
    // E-114 (v110 D1): the solved card recommends its first week's fifteen (a wildcard or free hit) or its buys, and its vice
    const solvedRec = W1 ? ((W1.chip === "wildcard" || W1.chip === "freehit") ? W1.squad : W1.in).concat([W1.vice]) : [];
    const rec = [...new Set([].concat(wc.ok ? wc.ids : [], buys, captains.map((c) => c.id), wcXI.ids, solvedRec))];
    const bad = rec.filter((id) => (ctx.flags[id] && ctx.flags[id].flagged) || flaggedLive(liveEl(id)));
    const flaggedNow = ctx.elList.filter((el) => ctx.flags[el.id].flagged).length;
    assert("no-flagged-player-in-any-recommendation",
      !bad.length && rec.length >= 15,
      rec.length + " recommended players, none flagged; " + flaggedNow + " players carry a flag in the snapshot (" + SRC() + " agrees)" + (bad.length ? " — flagged in a recommendation: " + list(bad) : ""));
  }

  // ---- 19 · C4: the timing series is internally consistent
  {
    /* Restated 16 Dec 2026 (E-252, E-193; E-237's class). The check read the horizons in their listed order ("5 GWs", "to GW19",
       "to GW38") and required the weeks and the sums to rise down the list. That holds only while GW19 is five or more weeks
       away: from GW16 the GW19 window is the shortest, and from GW35 the season's end is nearer than five weeks. The rules as
       they hold in every gameweek: each horizon's weeks are what its label says, both ends counted (E-042); a longer horizon
       never sums to less than a shorter one; no horizon sums to more than its weeks at the weekly gap (the old five-week cap,
       for every row); and the GW19 row is the break-even the grid is built on. Run on the block and, on the engine with the
       next gameweek moved, in the states the season has not reached. */
    /* The third review: a sum that was not a number (NaN, text, missing) compared false both ways and passed every clause, a label
       listed twice in place of another passed, and the "short past long" mutation was caught by the cap, not by the clause it was
       written for. Every row's weeks and sum must now be numbers, each of the three labels is listed exactly once, the engine is
       moved to every gameweek of the season, and each mutation is made on a series built to be clean with room on every side, so
       that it is caught by its own clause. */
    const timingRule = function (t, nextGw) {
      const h = Array.isArray(t.horizons) ? t.horizons : [], out = [];
      const want = { "5 GWs": 5, "to GW19 (set 1 expiry)": Math.max(0, 19 - nextGw + 1), "to GW38": Math.max(0, 38 - nextGw + 1) };
      if (h.length !== 3) out.push(h.length + " horizons, not three");
      Object.keys(want).forEach((k) => { const n = h.filter((x) => x && x.label === k).length; if (n !== 1) out.push("«" + k + "» is listed " + n + " times, not once"); });
      if (!Number.isFinite(t.weeklyGap) || t.weeklyGap < 0) out.push("the weekly gap is not a number at or above zero");
      const good = h.filter((x) => x && Number.isInteger(x.weeks) && Number.isFinite(x.sumDeficit));
      h.forEach((x) => { if (good.indexOf(x) < 0) out.push((x && x.label) + " carries weeks or a sum that is not a number"); });
      good.forEach((x) => {
        if (!(x.label in want)) out.push("an unknown horizon «" + x.label + "»");
        else if (x.weeks !== want[x.label]) out.push(x.label + " counts " + x.weeks + " weeks, not " + want[x.label]);
        if (x.sumDeficit > x.weeks * t.weeklyGap + 1e-9) out.push(x.label + " sums to more than " + x.weeks + " weeks at the weekly gap");
        if (x.sumDeficit < -1e-9) out.push(x.label + " sums below zero");
      });
      good.forEach((a) => good.forEach((b) => { if (a !== b && a.weeks <= b.weeks && a.sumDeficit > b.sumDeficit + 1e-9) out.push(a.label + " (" + a.weeks + " weeks) sums to more than " + b.label + " (" + b.weeks + ")"); }));
      const g19 = good.filter((x) => /GW19/.test(x.label))[0];
      if (!g19 || !t.breakeven || !Number.isFinite(t.breakeven.byGw19) || Math.abs(g19.sumDeficit - t.breakeven.byGw19) > 1e-9) out.push("the GW19 row is not the break-even");
      return out;
    };
    const bad = timingRule(timing, ctx.nextEvent);
    const h = timing.horizons;
    assert("timing-horizons-reconcile", bad.length === 0,
      (bad.length ? bad.join("; ") + " · " : "") + "next GW" + ctx.nextEvent + "; weekly gap " + fx1(timing.weeklyGap) + " over " + timing.swapsNeeded + " swaps; " + h.map((x) => x.label + " (" + x.weeks + ") " + fx1(x.sumDeficit)).join(" · ") + "; breakeven by GW19 " + fx1(timing.breakeven.byGw19));
    // the same engine with the next gameweek moved to every gameweek of the season: before GW15 (five or more weeks from GW19), the weeks up to it, past it, and the run-in
    const moved = Array.from({ length: 38 }, (_, i) => i + 1).map((g) => { let t2 = null, err = ""; try { t2 = E.wildcardTiming(Object.assign({}, ctx, { nextEvent: g })); } catch (e) { err = String(e && e.message || e); }
      return { g: g, bad: t2 ? timingRule(t2, g) : ["threw: " + err], n: t2 ? (t2.horizons || []).length : 0 }; });
    const movedBad = moved.filter((m) => m.n !== 3 || m.bad.length > 0);
    assert("timing-horizons-reconcile-in-every-gameweek-(planted)", movedBad.length === 0,
      movedBad.length ? movedBad.length + " of 38: " + movedBad.slice(0, 4).map((m) => "GW" + m.g + " " + m.bad[0]).join(" · ") : "the next gameweek planted at each of GW1 to GW38: " + moved.length + " clean");
    // mutations, each on a copy built to be clean: a weekly gap of 2 and every row summing to its own weeks
    const clean = () => { const c = JSON.parse(JSON.stringify(timing)); c.weeklyGap = 2; c.horizons.forEach((x) => { x.sumDeficit = x.weeks; if (/GW19/.test(x.label)) c.breakeven.byGw19 = x.sumDeficit; }); return c; };
    const byW = (c) => c.horizons.slice().sort((a, b) => a.weeks - b.weeks);
    const MUT = [
      ["GW19 left out of its window (E-042)", (c) => { c.horizons.forEach((x) => { if (/GW19/.test(x.label)) x.weeks -= 1; }); }, / counts -?\d+ weeks, not /],
      ["the longest horizon summing below a shorter one", (c) => { const s = byW(c); s[s.length - 1].sumDeficit = s[s.length - 2].sumDeficit - 0.5; }, / weeks\) sums to more than /],
      ["a row past its cap", (c) => { const s = byW(c); s[s.length - 1].sumDeficit = s[s.length - 1].weeks * c.weeklyGap + 1; }, / weeks at the weekly gap$/],
      ["a sum that is not a number", (c) => { byW(c)[2].sumDeficit = NaN; }, /not a number/],
      ["a sum that is text", (c) => { const x = byW(c)[2]; x.sumDeficit = String(x.sumDeficit); }, /not a number/],
      ["a missing sum", (c) => { delete byW(c)[2].sumDeficit; }, /not a number/],
      ["one horizon listed twice in place of another", (c) => { c.horizons[0] = JSON.parse(JSON.stringify(c.horizons[2])); }, /is listed \d+ times, not once/]
    ];
    const cleanBad = timingRule(clean(), ctx.nextEvent);
    const mres = MUT.map((m) => { const c = clean(); m[1](c); const r = timingRule(c, ctx.nextEvent); const hit = r.filter((s) => m[2].test(s)); return { k: m[0], r: r, own: hit.length > 0, hit: hit[0] || "", only: r.length > 0 && hit.length === r.length }; });
    const old = (t) => t.horizons.every((x, i) => i === 0 || x.weeks >= t.horizons[i - 1].weeks);   // the rule as it stood
    assert("timing-horizons-mutations-are-caught-each-by-its-own-clause-and-the-old-listed-order-rule-is-shown-to-be-a-rule-about-the-calendar",
      cleanBad.length === 0 && mres.every((m) => m.own) && mres[1].only &&
        old(E.wildcardTiming(Object.assign({}, ctx, { nextEvent: 12 }))) && !old(E.wildcardTiming(Object.assign({}, ctx, { nextEvent: 17 }))),
      (cleanBad.length ? "the clean series is not clean: " + cleanBad[0] + " · " : "") + mres.map((m) => m.k + ": " + (m.own ? m.hit : "MISSED" + (m.r.length ? " (" + m.r[0] + ")" : ""))).join(" · "));
  }

  // ---- 20 · and the sensitivity grid is the same series, shifted by the later window
  {
    const bad = [];
    const base = timing.breakeven.byGw19;
    timing.grid.filter((g) => g.deficitMult === 1).forEach((g) => {
      if (Math.abs(g.nowAdvantageBy.gw19 - (base - g.laterValue)) > 1e-9) bad.push("later " + g.laterValue + " → " + g.nowAdvantageBy.gw19.toFixed(2) + ", expected " + (base - g.laterValue).toFixed(2));
    });
    const mults = [0.5, 0.75, 1, 1.25, 1.5];
    mults.forEach((m, i) => {
      if (i === 0) return;
      const a = timing.grid.filter((g) => g.deficitMult === mults[i - 1] && g.laterValue === 0)[0];
      const b = timing.grid.filter((g) => g.deficitMult === m && g.laterValue === 0)[0];
      if (a && b && b.nowAdvantageBy.gw19 < a.nowAdvantageBy.gw19 - 1e-9) bad.push("a bigger deficit multiplier lowered the now-advantage");
    });
    assert("timing-grid-reconciles-with-the-horizons",
      timing.grid.length === 30 && !bad.length,
      timing.grid.length + " cells; at deficit ×1 the row runs " + timing.grid.filter((g) => g.deficitMult === 1).map((g) => Math.round(g.nowAdvantageBy.gw19)).join(", ") + " against later windows 0/10/20/30/45/60" + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 21 · and those are the numbers on the screen
  {
    const want = [fx1(timing.weeklyGap) + " pts", String(timing.swapsNeeded)].concat(timing.horizons.map((x) => fx1(x.sumDeficit) + " pts"));
    const missing = ui.ok ? want.filter((w) => ui.timing.indexOf(w) < 0) : want;
    const labelsOk = ui.ok && timing.horizons.every((x) => ui.timing.indexOf(x.label) >= 0);
    assert("timing-numbers-shown-match-the-engine",
      ui.ok && !missing.length && labelsOk,
      ui.ok ? "panel carries " + want.join(" / ") + (missing.length ? " — missing from the panel: " + missing.join(", ") + " | panel: " + ui.timing.replace(/\n/g, " · ").slice(0, 200) : "") : "the timing panel did not render: " + ui.why);
  }

  // ---- 22 · E-011: Hull is not the best defence — the goals model said so, xG does not
  {
    const st = E.teamStrength(LIVE);
    const short = {}; LIVE.teams.forEach((t) => { short[t.id] = t.short_name; });
    const byXg = Object.keys(st.TS).map((id) => ({ id: Number(id), sn: short[id], def: st.TS[id].def })).sort((a, b) => a.def - b.def);
    const byGoals = Object.keys(st.TS_GOALS).map((id) => ({ id: Number(id), sn: short[id], def: st.TS_GOALS[id].def })).sort((a, b) => a.def - b.def);
    const hullXg = byXg.findIndex((r) => r.sn === "HUL");
    const hullGoals = byGoals.findIndex((r) => r.sn === "HUL");
    assert("hull-is-not-the-best-defence-on-xg",
      hullXg > 0,
      "on expected goals Hull rank " + (hullXg + 1) + " of " + byXg.length + " (def " + (byXg[hullXg] ? byXg[hullXg].def.toFixed(3) : "?") + "); on goals conceded Hull rank " + (hullGoals + 1) + " — the goals model is what rated them best and inverted a captaincy call");
  }

  // ---- 23 · Arsenal is where the xG model puts the best defence
  {
    const st = E.teamStrength(LIVE);
    const short = {}; LIVE.teams.forEach((t) => { short[t.id] = t.short_name; });
    const byXg = Object.keys(st.TS).map((id) => ({ sn: short[id], def: st.TS[id].def })).sort((a, b) => a.def - b.def);
    const ars = byXg.findIndex((r) => r.sn === "ARS");
    assert("arsenal-is-the-best-or-near-best-defence-on-xg",
      ars >= 0 && ars <= 1,
      "Arsenal rank " + (ars + 1) + " on expected goals against (def " + byXg[ars].def.toFixed(3) + "); top three " + byXg.slice(0, 3).map((r) => r.sn + " " + r.def.toFixed(3)).join(", "));
  }

  // ---- 24 · the OVER/UNDER tag is present wherever the gap is half a goal a game
  {
    const tags = E.overUnderTags(LIVE);
    const bad = [];
    tags.forEach((t) => {
      if (!t.g) return;
      const df = (t.gf - t.xgf) / t.g, da = (t.ga - t.xga) / t.g;
      if (df >= 0.5 && t.tagFor !== "OVER") bad.push(t.short_name + " scoring +" + df.toFixed(2) + " untagged");
      if (df <= -0.5 && t.tagFor !== "UNDER") bad.push(t.short_name + " scoring " + df.toFixed(2) + " untagged");
      if (da >= 0.5 && t.tagAgainst !== "OVER") bad.push(t.short_name + " conceding +" + da.toFixed(2) + " untagged");
      if (da <= -0.5 && t.tagAgainst !== "UNDER") bad.push(t.short_name + " conceding " + da.toFixed(2) + " untagged");
      if (Math.abs(df) < 0.5 && t.tagFor) bad.push(t.short_name + " tagged " + t.tagFor + " at only " + df.toFixed(2));
      if (Math.abs(da) < 0.5 && t.tagAgainst) bad.push(t.short_name + " tagged " + t.tagAgainst + " against at only " + da.toFixed(2));
    });
    const tagged = tags.filter((t) => t.tagFor || t.tagAgainst);
    assert("over-under-tag-where-the-gap-is-half-a-goal-a-game",
      tags.length === LIVE.teams.length && tagged.length > 0 && !bad.length,
      tagged.length + " of " + tags.length + " teams tagged, e.g. " + tagged.slice(0, 4).map((t) => t.short_name + " " + (t.tagFor || "-") + "/" + (t.tagAgainst || "-")).join(", ") + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 25 · E-026: draft and classic are joined on code, never on id
  {
    const claims = (WEEKLY.draft && WEEKLY.draft.claims) || [];
    const bad = [];
    claims.forEach((c) => {
      [c.out, c.in].forEach((code) => {
        const rec = E.draftEl(code, ctx);
        if (!rec || !rec.classic || !rec.draft) bad.push("code " + code + " does not resolve on both sides");
      });
    });
    // and the join is proved where it matters: a player whose draft id is not his classic id
    const shifted = LIVE.draft.elements.filter((d) => { const c = ctx.byCode[d.code]; return c && Number(c.id) !== Number(d.id); });
    const ex = shifted[0];
    const wrong = ex ? ctx.els[ex.id] : null;
    const exOk = !!ex && E.draftEl(ex.code, ctx).classic.id !== ex.id;
    // 21 Nov 2026 (E-203): after the waiver run the block writes only free agents to sign now, and a week with none is legitimate
    const settled25 = !!(LIVE.draft && LIVE.draft.game && LIVE.draft.game.waivers_processed);
    assert("draft-claims-join-on-code-not-id",
      (settled25 || claims.length >= 1) && !bad.length && exOk,   // the written block's own length, never a typed count (E-084, E-094)
      claims.length + " claims, all " + (2 * claims.length) + " codes resolve in both tables; worked example " + (ex ? ex.web_name + " draft id " + ex.id + " vs classic id " + ctx.byCode[ex.code].id + " (keying on the draft id would give " + (wrong ? wrong.web_name : "nobody") + ")" : "none") + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 25b · the written Draft lines speak to the waiver phase the live API is in (CLAUDE.md N2; 16 Oct 2026). Before
  // the run every line is a claim with its stress-test label (and, since FIX-11DEC, without the model's land odds); once `game.waivers_processed` is true
  // the run has happened, so each line says "sign now" for a player the league feed has as status a and "locked until the
  // next waiver run" for one it has as status l, and none still quotes a run that is over.
  // 21 Nov 2026 (E-203): after the run `claims` holds only free agents to sign now (status a, never a backup, a first
  // choice or a locked player) and `next_run` holds the locked players worth a claim at the next run (status l, each
  // written as locked, none of them also signed now). Before the run the lines are claims, as before.
  {
    const claims = (WEEKLY.draft && WEEKLY.draft.claims) || [];
    const nextRun = WEEKLY.draft ? WEEKLY.draft.next_run : undefined;
    const settled = !!(LIVE.draft && LIVE.draft.game && LIVE.draft.game.waivers_processed);
    const st = {}; ((LIVE.draft && LIVE.draft.ownership) || []).forEach((o) => { st[o.code] = o.status; });
    const rules = (cl, nr, stat) => {
      const bad = [];
      cl.forEach((c) => {
        const w = String(c.why || ""), s = stat[c.in];
        if (settled) {
          if (/simulated waiver runs|stress test:/.test(w)) bad.push(c.in + " still quotes the settled run");
          if (!/sign now/.test(w) || /backup|first choice|locked/.test(w) || s !== "a") bad.push(c.in + " (status " + s + ") reads: " + w.slice(0, 90));
        } else if (!/stress test:/.test(w) || /sign now/.test(w)) bad.push(c.in + " is not written as a claim: " + w.slice(0, 90));
        // FIX-11DEC (11 Dec 2026): the app prints this line, so the model's own land odds are not written into it (N5, E-233; one
        // read "lands in 100% of 2000 simulated waiver runs"). The chance to quote is the Lands column, the record of lodged claims.
        else if (/simulated waiver runs|lands in \d+\s?%/.test(w)) bad.push(c.in + " quotes the model's own land odds: " + w.slice(0, 140));
      });
      if (settled) {
        if (nr === undefined) bad.push("no next_run after the waiver run");
        const ins = {}; cl.forEach((c) => { ins[c.in] = true; });
        ((nr && nr.claims) || []).forEach((c) => {
          const w = String(c.why || ""), s = stat[c.in];
          if (!/locked until the next waiver run/.test(w) || s !== "l" || ins[c.in]) bad.push("next run " + c.in + " (status " + s + ") reads: " + w.slice(0, 90));
        });
      }
      return bad;
    };
    const bad = rules(claims, nextRun, st);
    assert("draft-lines-match-the-waiver-phase",
      (settled || claims.length >= 1) && !bad.length,
      claims.length + " lines" + (settled ? " to sign now and " + (nextRun && nextRun.claims ? nextRun.claims.length : 0) + " for the next run" : "") + ", waivers " + (settled ? "settled" : "not yet run") + ": " + claims.map((c) => c.in + " " + (st[c.in] || "?")).join(", ") + (bad.length ? " — " + bad.join("; ") : ""));
    if (claims.length) {
      // mutation (FIX-11DEC), in either phase: the first line with the model's land odds written back into it must fail the rules
      const clO = claims.map((c, i) => i ? c : Object.assign({}, c, { why: String(c.why).replace(/, (stress test:|sign now)/, ", lands in 100% of 2000 simulated waiver runs, $1") }));
      assert("FIX-11DEC-mutation-a-line-quoting-the-model's-own-land-odds-goes-red", clO[0].why !== claims[0].why && rules(clO, nextRun, st).length > 0, rules(clO, nextRun, st).slice(0, 1).join("") || "the odds could not be planted in: " + String(claims[0].why).slice(0, 90));
    }
    if (settled && claims.length) {
      // mutations: a sign-now player the league has locked, and a sign-now line written as a backup, must each fail the rules
      const stM = Object.assign({}, st); stM[claims[0].in] = "l";
      const clM = claims.map((c, i) => i ? c : Object.assign({}, c, { why: c.why.replace("sign now", "backup for someone, sign now") }));
      assert("E203-mutation-a-player-who-cannot-be-signed-among-the-sign-now-lines-goes-red", rules(claims, nextRun, stM).length > 0, rules(claims, nextRun, stM).slice(0, 1).join(""));
      assert("E203-mutation-a-sign-now-line-called-a-backup-goes-red", rules(clM, nextRun, st).length > 0, rules(clM, nextRun, st).slice(0, 1).join(""));
    }
  }

  // ---- 25c · once waivers have settled, the written Draft eleven holds only players the manager owns or can sign before
  // the deadline (status a). A locked player (status l) waits for the next run and cannot play this gameweek (5 Nov 2026:
  // the eleven listed Mbeumo, McAtee and Tonali, all locked; the open weekly.cjs defect named in RETEST_v110, 31 Oct).
  {
    const D = WEEKLY.draft || {}, x = D.xi || {};
    const codes = [].concat(x.gk ? [x.gk] : [], x.def || [], x.mid || [], x.fwd || []);
    const settled = !!(LIVE.draft && LIVE.draft.game && LIVE.draft.game.waivers_processed);
    // data/draft_league.cjs translates element-status owners to the league-entry id at the boundary (E-063), so that is the id compared
    const me = LIVE.draft && LIVE.draft.me ? LIVE.draft.me.leagueEntryId : null;
    const own = {}; ((LIVE.draft && LIVE.draft.ownership) || []).forEach((o) => { own[o.code] = o; });
    // 21 Nov 2026 (E-200, E-203): after the run the eleven holds only players the manager owns and has not dropped in a
    // sign-now line, or that line's own signing. Any other free agent (a backup, 20 Nov: Palacios) is not a signing.
    const cl = D.claims || [], ins = {}, outs = {}; cl.forEach((c) => { ins[c.in] = true; outs[c.out] = true; });
    const badOf = (cs) => cs.filter((c) => { const o = own[c]; return !o || !((o.owner === me && o.status === "o" && !outs[c]) || (ins[c] && o.status === "a")); });
    const bad = badOf(codes);
    assert("draft-eleven-holds-only-owned-or-signable-players-after-waivers",
      codes.length === 11 && (!settled || !bad.length),
      codes.length + " in the eleven, waivers " + (settled ? "settled" : "not yet run (claims may still land)") +
        (bad.length ? "; not playable this gameweek: " + bad.map((c) => c + " (" + ((own[c] || {}).status || "?") + ")").join(", ") : ""));
    if (settled) {
      // mutation: a free agent who is not one of the sign-now lines, put in the eleven, must be found
      const stray = ((LIVE.draft && LIVE.draft.ownership) || []).find((o) => o.status === "a" && !ins[o.code]);
      const mutated = stray ? codes.slice(0, 10).concat([stray.code]) : null;
      assert("E200-mutation-a-free-agent-who-is-not-a-signing-in-the-eleven-goes-red", !!mutated && badOf(mutated).length > 0, stray ? "planted " + stray.code : "no stray free agent in the feed");
    }
  }

  // ---- 26 · and the size of that mismatch reconciles against the live API, not a frozen number
  //
  // This check used to assert "59 of 655" as a constant. The game added a player on
  // 11 September 2026 and the two tables became 656 long, so the constant failed on a
  // snapshot that was entirely correct — a dated observation pretending to be an invariant
  // (ERRORS.md E-064). What is actually invariant is that EVERY draft element joins to a
  // classic element by code, and that the size of the id shift in the snapshot is the size
  // of the id shift the live API reports right now. Both are asserted; neither is frozen.
  {
    let joined = 0, differ = 0;
    LIVE.draft.elements.forEach((d) => { const c = ctx.byCode[d.code]; if (!c) return; joined++; if (Number(c.id) !== Number(d.id)) differ++; });
    const unjoined = LIVE.draft.elements.length - joined;
    let liveDiffer = null, liveJoined = null;
    if (FRESH) {
      const byCode = new Map(FRESH.boot.elements.map((e) => [Number(e.code), e]));
      liveDiffer = 0; liveJoined = 0;
      FRESH.draft.elements.forEach((d) => {
        const c = byCode.get(Number(d.code));
        if (!c) return;
        liveJoined++;
        if (Number(c.id) !== Number(d.id)) liveDiffer++;
      });
    }
    const reconciles = liveDiffer === null ? true : (differ === liveDiffer && Math.abs(joined - liveJoined) <= 2);
    assert("draft-ids-differ-from-classic-and-the-count-reconciles-live",
      joined === LIVE.draft.elements.length && unjoined === 0 && differ > 0 && reconciles,
      differ + " of " + joined + " draft ids differ from the classic id in the snapshot (" + unjoined + " unjoined)" +
      (liveDiffer === null ? "; the live API was unreachable, so the count was not reconciled" :
        "; the " + SRC() + " says " + liveDiffer + " of " + liveJoined + " right now") +
      " — 59 of 655 was the recorded figure on 11 Sep 2026, before the game added a player");
  }

  // ---- 27 · C5: forced replacements first, then the largest gain
  {
    const claims = E.draftWaivers(STATE, ctx);
    // The roster the claims are built from: the league's own when the live data carries it (it moves at every waiver run,
    // so after the 9 Oct run the saved state's list was a week old: E-158), the saved state's otherwise.
    const RI = E.draftRoster(STATE, ctx);
    const roster = new Set((RI.codes && RI.codes.length ? RI.codes : (STATE.draft.roster || [])).map(Number));
    const bad = [];
    let seenUnforced = false;
    claims.forEach((c) => {
      if (c.forced && seenUnforced) bad.push("forced claim " + c.outName + " ranked below an upgrade");
      if (!c.forced) seenUnforced = true;
      if (!roster.has(Number(c.out))) bad.push(c.outName + " is not on the roster (" + RI.source + ")");
      if (roster.has(Number(c.in))) bad.push(c.inName + " is already on the roster");
    });
    const group = (f) => claims.filter((c) => c.forced === f);
    [true, false].forEach((f) => {
      const g = group(f);
      g.forEach((c, i) => { if (i && c.gain > g[i - 1].gain + 1e-9) bad.push((f ? "forced" : "upgrade") + " claims are not in descending gain"); });
    });
    assert("draft-claims-forced-replacements-first",
      claims.length > 0 && !bad.length,
      claims.length + " claims: " + claims.slice(0, 4).map((c) => c.priority + ". " + c.outName + "→" + c.inName + " " + fx1(c.gain) + (c.forced ? " forced" : "")).join(" · ") + (bad.length ? " — " + bad.join("; ") : ""));
  }

  // ---- 28 · the written claims are audited against the draft API, and the shortfalls are shown
  // E-126. "A gain" is measured by the engine that ranks the claims — src/mc_engine.js, expected points from the next
  // gameweek to the Draft horizon read from league.drafts (v110 law §1.2: "Draft plans to GW20") — and no longer by
  // src/engine.js draftEV, whose xp5 is the five-gameweek horizon that law replaced. draftEV's verdict is still
  // computed and printed, so the two engines' disagreement is visible, never silent. Two guards are ADDED: the
  // written list must be the claims sheet itself, line for line (buildClaimSheet on the plan's pairs with fitOnly, so
  // no flagged player is lodged as a first choice or a backup), and the block, the plan and the baked data must share one content hash,
  // so a stale block goes red instead of being audited as if it were current. Status "a" on every incoming player
  // and the on-screen shortfall notes are unchanged.
  {
    const claims = (WEEKLY.draft && WEEKLY.draft.claims) || [];
    const draftFresh = FRESH ? new Map(FRESH.draft.elements.map((e) => [Number(e.code), e])) : null;
    const MCD = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "mc_data.json"), "utf8"));
    const PLANF = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "plan.json"), "utf8"));
    const MM = require(path.join(ROOT, "src", "mc_engine.js")).create(MCD);
    const AN = require(path.join(ROOT, "src", "mc_analysis.js"));
    const dNext = MCD.gw.next, dHorizon = MM.CFG.draftEnd;
    const pOf = (code) => { const c = ctx.byCode[code]; return c ? MM.P[c.id] : null; };
    const bad = [];
    const notes = [];
    const disagree = [];
    // 21 Nov 2026 (E-203): after the waiver run each sign-now line's gain is the roster's (src/mc_engine.js squadValue to
    // the Draft horizon on the roster the lines above leave), replayed here; before it, player for player, as before.
    const settled28 = !!MCD.draft.waiversProcessed;
    /* E-225 restated (E-193; the manager's rule of 30 Nov 2026, "GW13 points above all"): before the run a week-first sheet
       lodges a claim because it raises GW next's best eleven, even when it costs points to the horizon. So a written line is
       valid when it is forced, a gain to the horizon, or (week-first) a gain in GW next above 0.01, each measured here on the
       roster the sheet's rule names: a first choice on the roster the earlier first choices leave, a backup on today's.
       Measured with src/mc_engine.js bestXI and squadValue, not with the builder. */
    const SB28 = AN.buildDraftSheet(MM, MCD, PLANF.draft.pairs, { fitOnly: true }), WF28 = !settled28 && SB28.rule === "week-first";
    /* E-255 restated (18 Dec 2026; E-193, E-219): after the run the sheet's sign-now part is week-first too (weekFirstSwaps, the
       manager's rule of 30 Nov 2026), so a signing can raise GW next's best eleven and cost points to the horizon. This check
       still held a settled line to the horizon alone, and went red on the first settled block that carried such a line (GW16:
       one that raised the week by 0.09 and lost 0.71 to the re-draft). After the run a written line is valid when it is forced,
       a gain to the horizon, or, on a week-first sheet, a gain in GW next above 0.01 on the roster the lines above leave; and on
       a week-first sheet, before the run or after it, a line says "costs later" in its own words exactly when it loses points
       to the horizon. Both are measured here with src/mc_engine.js bestXI and squadValue, not with the builder, and each is
       shown to bite through the audit itself on a planted line, in either phase. */
    const WFS28 = settled28 && SB28.rule === "week-first";
    const vxi = (sq) => (MM.bestXI(sq, dNext) || { tot: 0 }).tot;
    const wfGains = (list) => { let rf = MM.draftRoster(); const r0 = MM.draftRoster(); return list.map((c) => {
      const po = pOf(c.out), pi = pOf(c.in), backup = /\bbackup\b/.test(String(c.why || "")), base = backup ? r0 : rf;
      if (!po || !pi || base.indexOf(po) < 0) return { gain: NaN, week: NaN };
      const t = base.map((x) => x === po ? pi : x), g = { gain: MM.squadValue(t, dNext, dHorizon, false) - MM.squadValue(base, dNext, dHorizon, false), week: vxi(t) - vxi(base) };
      if (!backup) rf = t; return g; }); };
    /* E-263 (22 Dec 2026, the independent read): a list decided by hand may give points up in the week and to the horizon, so on such a
       list a written line stands on its figures being there; every other rule of the audit still holds it. */
    const byHand28 = !settled28 && !!SB28.record;
    const lineOkOn = (weekFirst, hand) => (forced, g) => forced || g.gain > 0 || (weekFirst && g.week > 0.01) || (!!hand && isFinite(g.gain) && isFinite(g.week));
    /* E-264 (22 Dec 2026): on a list decided by hand a line can lose points to the horizon without raising the week, and
       "kept for GW17 points first" would be false of it: such a line says "costs Draft points to GW20; decided by hand", and no other line does. */
    const saysLater = (why) => /\(costs later: kept for GW\d+ points first\)/.test(String(why || "")), saysHand = (why) => /\(costs Draft points to GW\d+; decided by hand\)/.test(String(why || ""));
    const laterOk = (gain, why, week, hand) => !isFinite(gain) || Math.abs(gain) < 1e-6 || (hand && gain < 0 && !(week > 0.01) ? saysHand(why) && !saysLater(why) : saysLater(why) === (gain < 0) && !saysHand(why));
    /* The audit of a written list, one function (the independent read of 18 Dec 2026, E-243): the lines' faults, the notes
       and the five-week disagreements. The mutations below run this same function on changed lists, so each passes through
       the very lines that name a fault. `weekFirst` is the sheet's rule; `over` replaces the measured figures of one line
       by planted ones (the week and the horizon), so the two rules can be shown to bite whatever swaps the day's pool holds. */
    const audit28 = (list, weekFirst, over, hand) => {
      const bad = [], notes = [], disagree = [], G = WF28 || WFS28 ? wfGains(list) : null, lineOk = lineOkOn(weekFirst, hand);
      let rosterNow = MM.draftRoster();
      list.forEach((c, ci) => {
        const out = E.draftEl(c.out, ctx), inn = E.draftEl(c.in, ctx);
        const outLive = draftFresh && draftFresh.get(Number(c.out)) ? draftFresh.get(Number(c.out)) : out.draft;
        const inLive = draftFresh && draftFresh.get(Number(c.in)) ? draftFresh.get(Number(c.in)) : inn.draft;
        const outEv = E.draftEV(out, ctx), inEv = E.draftEV(inn, ctx);
        const forced = String(outLive.status) !== "a" || outEv.starts_last3 === 0;
        const po = pOf(c.out), pi = pOf(c.in);
        let gain = NaN, week = G ? G[ci].week : NaN;
        if (po && pi && settled28) {
          const trial = rosterNow.map((x) => x === po ? pi : x);
          gain = rosterNow.indexOf(po) >= 0 ? MM.squadValue(trial, dNext, dHorizon, false) - MM.squadValue(rosterNow, dNext, dHorizon, false) : NaN;
          rosterNow = trial;
        } else if (po && pi && WF28) gain = G[ci].gain;
        else if (po && pi) gain = MM.epRange(pi, dNext, dHorizon) - MM.epRange(po, dNext, dHorizon);
        if (over && over.at === ci) { gain = over.gain; week = over.week; }
        if (!po || !pi) bad.push("code " + (po ? c.in : c.out) + " is not in the baked block");
        else if (!lineOk(forced, { gain: gain, week: week })) bad.push(out.web_name + "→" + inn.web_name + " is neither forced nor a gain to GW" + dHorizon + " (" + gain.toFixed(2) + ")" + (weekFirst ? " nor a gain in GW" + dNext + " (" + week.toFixed(2) + ")" : ""));
        // on a week-first sheet a line's own words say "costs later" exactly when it loses points to the horizon, on the roster the sheet's rule names
        if (po && pi && G && !laterOk(gain, c.why, week, hand)) bad.push(out.web_name + "→" + inn.web_name + (gain < 0 ? " loses " + (-gain).toFixed(2) + " to GW" + dHorizon + (hand && !(week > 0.01) ? " and its line does not say that it costs points and was decided by hand" : " and its line does not say costs later") : " gains " + gain.toFixed(2) + " to GW" + dHorizon + (saysHand(c.why) ? " and its line says that it costs points and was decided by hand" : " and its line says costs later")));
        if (!forced && inEv.ev - outEv.ev <= 0) disagree.push(out.web_name + "→" + inn.web_name + " " + (inEv.ev - outEv.ev).toFixed(2));
        if (String(inLive.status) !== "a") bad.push(inn.web_name + " is status " + inLive.status + " in the draft API");
        if (inEv.starts_last3 < 3) notes.push(inn.web_name + " has " + inEv.starts_last3 + " of 3 starts");
      });
      return { bad: bad, notes: notes, disagree: disagree };
    };
    const wfNow28 = WF28 || WFS28;
    { const A = audit28(claims, wfNow28, null, byHand28); A.bad.forEach((x) => bad.push(x)); A.notes.forEach((x) => notes.push(x)); A.disagree.forEach((x) => disagree.push(x)); }
    {
      /* E-255 mutations (E-242's rule, E-254's rule). One line is planted after the written ones, whatever they are: a fit free
         agent for a rostered outfield player who is not forced out and whom no written line touches. Its figures are planted
         too, so each rule is run on the case that tests it: the line that raises the week and costs later (GW16's own
         figures, +0.09 and −0.71), the line at the 0.01 mark, the line that lowers both, and the line that gains to the
         horizon. Each verdict is the audit's own list of faults, read for the planted line by name. */
      const codeOf28 = (q) => Number((ctx.els[q.id] || {}).code), outs28 = claims.map((c) => Number(c.out)), ins28 = claims.map((c) => Number(c.in));
      const liveOf = (code) => { const el = E.draftEl(code, ctx); return draftFresh && draftFresh.get(code) ? draftFresh.get(code) : (el ? el.draft : null); };
      const free28 = (q) => { const code = codeOf28(q), el = isFinite(code) ? E.draftEl(code, ctx) : null, lv = el ? liveOf(code) : null; return !!el && !!lv && String(lv.status) === "a"; };
      const dP = MM.draftRoster().filter((q) => q.p !== 1 && outs28.indexOf(codeOf28(q)) < 0 && ins28.indexOf(codeOf28(q)) < 0 && free28(q) && E.draftEV(E.draftEl(codeOf28(q), ctx), ctx).starts_last3 > 0)[0];
      const aP = dP ? MM.waiverPool().filter((q) => q.st === "a" && q.p === dP.p && ins28.indexOf(codeOf28(q)) < 0 && outs28.indexOf(codeOf28(q)) < 0 && free28(q))[0] : null;
      const WORDS = " (costs later: kept for GW" + dNext + " points first)", HWORDS = " (costs Draft points to GW" + dHorizon + "; decided by hand)";
      const planted = (words) => ({ out: codeOf28(dP), in: codeOf28(aP), why: aP.n + " for " + dP.n + ", planted" + (words === "hand" ? HWORDS : words ? WORDS : "") + ", sign now" });
      const tag = dP && aP ? E.draftEl(codeOf28(dP), ctx).web_name + "→" + E.draftEl(codeOf28(aP), ctx).web_name : null;
      // the audit's faults for the planted line, by kind
      const said = (weekFirst, figs, words, hand) => { const A = audit28(claims.concat([planted(words)]), weekFirst, { at: claims.length, gain: figs.gain, week: figs.week }, hand), mine = A.bad.filter((x) => x.indexOf(tag + " ") === 0);
        return { rule: mine.some((x) => / is neither forced nor a gain to GW/.test(x)), unsaid: mine.some((x) => / and its line does not say (costs later|that it costs points and was decided by hand)$/.test(x)), oversaid: mine.some((x) => / and its line says (costs later|that it costs points and was decided by hand)$/.test(x)) }; };
      const up = { gain: -0.71, week: 0.09 }, flat = { gain: -0.71, week: 0.01 }, down = { gain: -0.71, week: -0.2 }, gains = { gain: 0.3, week: -0.2 };
      const can = !!tag;
      assert("E255-a-planted-line-that-raises-the-week-and-costs-later-stands-on-a-week-first-sheet-and-is-caught-when-read-by-the-horizon-alone",
        can && !said(true, up, true).rule && said(false, up, true).rule && !said(true, gains, false).rule && !said(false, gains, false).rule,
        can ? "planted after the " + claims.length + " written: " + tag + ", +0.09 in GW" + dNext + " and −0.71 to GW" + dHorizon + " stands week-first and is caught on the horizon alone; +0.30 to the horizon stands on both" : "no rostered player and free agent could be planted");
      assert("E225-mutation-a-written-claim-that-lowers-the-week-and-the-horizon-is-caught",
        can && said(true, down, true).rule && said(false, down, true).rule && said(true, flat, true).rule,
        can ? tag + " planted at −0.20 in GW" + dNext + " and −0.71 to GW" + dHorizon + ": caught on a week-first sheet and on a horizon sheet; at +0.01 in the week (not above it): caught" : "no line could be planted");
      assert("E263-a-line-that-lowers-the-week-stands-on-a-list-decided-by-hand-with-its-words-and-its-figures-and-not-without-them",
        can && !said(true, down, "hand", true).rule && said(true, down, true, false).rule && said(true, { gain: NaN, week: -0.2 }, "hand", true).rule,
        can ? tag + " planted at −0.20 in GW" + dNext + " and −0.71 to GW" + dHorizon + ": stands by hand, is caught on the builder's own list, and is caught by hand when a figure is missing" : "no line could be planted");
      assert("E264-a-line-by-hand-that-lowers-the-week-says-it-costs-points-and-was-decided-by-hand-never-that-it-is-kept-for-the-week",
        can && (!wfNow28 || (!said(true, down, "hand", true).unsaid && said(true, down, true, true).unsaid && said(true, down, false, true).unsaid && !said(true, up, true, true).unsaid && said(true, up, "hand", true).unsaid && said(true, down, "hand", false).unsaid)),
        !can ? "no line could be planted" : wfNow28 ? tag + ": with its own words it stands; with the week's words, with none, or with those words on a line that does raise the week or on the builder's own list, it is caught" : "the sheet is not week-first, so no line carries the words and the rule is not applied");
      // the words rule is the week-first sheet's (the horizon sheet before the run writes no such words)
      const w1 = can && wfNow28 ? { a: said(true, up, true), b: said(true, up, false), c: said(true, gains, true), d: said(true, gains, false) } : null;
      assert("E255-mutation-a-line-that-loses-to-the-horizon-without-the-words-costs-later-or-gains-with-them-is-caught",
        can && (!wfNow28 || (!w1.a.unsaid && !w1.a.oversaid && w1.b.unsaid && w1.c.oversaid && !w1.d.unsaid && !w1.d.oversaid)),
        !can ? "no line could be planted" : wfNow28 ? tag + ": a loss with the words and a gain without them stand; a loss without them and a gain with them are each named" : "the sheet is not week-first, so no line carries the words and the rule is not applied");
      // the day's own line, where the block has one that is kept on the week alone: the same audit, read by the horizon, names it
      const G0 = wfNow28 ? wfGains(claims) : [], wk0 = claims.map((c, i) => i).filter((i) => isFinite(G0[i].gain) && G0[i].gain < 0 && G0[i].week > 0.01)[0];
      if (wk0 !== undefined) { const nm0 = E.draftEl(claims[wk0].out, ctx).web_name + "→" + E.draftEl(claims[wk0].in, ctx).web_name, hz = audit28(claims, false).bad.filter((x) => x.indexOf(nm0 + " ") === 0 && / is neither forced nor a gain to GW/.test(x)).length;
        const stripped = audit28(claims.map((c, i) => i === wk0 ? Object.assign({}, c, { why: String(c.why).replace(/ \(costs later: kept for GW\d+ points first\)/, "") }) : c), wfNow28).bad.filter((x) => x.indexOf(nm0 + " ") === 0 && / does not say costs later$/.test(x)).length;
        const forced0 = (() => { const lv = liveOf(Number(claims[wk0].out)); return !lv || String(lv.status) !== "a" || E.draftEV(E.draftEl(claims[wk0].out, ctx), ctx).starts_last3 === 0; })();
        assert("E255-mutation-the-block's-own-week-only-line-is-caught-when-read-by-the-horizon-alone-and-when-its-words-are-struck",
          (forced0 || hz === 1) && stripped === 1 && saysLater(claims[wk0].why), nm0 + ": +" + G0[wk0].week.toFixed(2) + " in GW" + dNext + ", " + G0[wk0].gain.toFixed(2) + " to GW" + dHorizon + (forced0 ? "; its drop is forced, so the line rule passes it either way" : "")); }
    }
    let exportHash = null;
    try { exportHash = require(path.join(ROOT, "pipeline", "export.js")).buildInput(MCD, MM).hash; } catch (e) { exportHash = null; }
    const oneHash = !!WEEKLY.hash && WEEKLY.hash === PLANF.hash && PLANF.hash === exportHash;
    if (!oneHash) bad.push("the weekly block (" + WEEKLY.hash + "), the plan (" + PLANF.hash + ") and the baked data (" + exportHash + ") do not share one content hash");
    else {
      const codeOf = (id) => Number((ctx.els[id] || {}).code);
      const LN = AN.sheetLines(AN.buildDraftSheet(MM, MCD, PLANF.draft.pairs, { fitOnly: true }));
      const seq = (a) => a.map((q) => codeOf(q.drop) + ">" + codeOf(q.add)), wr = (a) => (a || []).map((c) => Number(c.out) + ">" + Number(c.in));
      const same = (cl, nr) => JSON.stringify(seq(LN.now)) === JSON.stringify(wr(cl)) && (LN.phase !== "free" || JSON.stringify(seq(LN.next)) === JSON.stringify(wr(nr && nr.claims)));
      const nr = WEEKLY.draft ? WEEKLY.draft.next_run : null;
      if (!same(claims, nr)) bad.push("the written lines are not the builder's line for line (" + claims.length + " written, " + LN.now.length + " from the builder" + (LN.phase === "free" ? ", next run " + wr(nr && nr.claims).length + " written, " + LN.next.length + " from the builder" : "") + ")");
      if (settled28 !== (LN.phase === "free")) bad.push("the builder's phase " + LN.phase + " is not the block's");
      if (settled28 && claims.length !== LN.now.length) bad.push(claims.length + " written against " + LN.now.length + " from the builder");
      if (claims.length >= 2) {
        // mutation: the same lines with the first two swapped are not the builder's
        const sw = claims.slice(); const t0 = sw[0]; sw[0] = sw[1]; sw[1] = t0;
        assert("E203-mutation-two-written-lines-swapped-are-not-the-builder's", !same(sw, nr), "swapped " + sw[0].in + " and " + sw[1].in);
      }
    }
    // A shortfall that is real must be on screen, not hidden (Isidor: no free-agent forward has three starts).
    const shownIssues = ui.ok ? notes.filter((n) => { const who = n.split(" has ")[0]; return new RegExp(who.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\\s\\S]{0,160}of 3 starts").test(ui.draftText); }) : [];
    assert("draft-claims-are-valid-against-the-draft-api",
      (settled28 || claims.length >= 1) && !bad.length && shownIssues.length === notes.length,   // the block's own length (E-084, E-094); after the run the builder's count, checked above
      claims.length + " written claims checked against the " + (draftFresh ? "live draft API" : "snapshot (offline)") + ", gains to GW" + dHorizon + " by src/mc_engine.js, the sheet line for line and one content hash" + "; src/engine.js draftEV (five gameweeks) disagrees on " + disagree.length + (disagree.length ? " (" + disagree.join(", ") + ")" : "") + "; shortfalls named on screen: " + (notes.join("; ") || "none") + (bad.length ? " — invalid: " + bad.join("; ") : "") + (shownIssues.length !== notes.length ? " — a shortfall is not shown in the waivers panel" : ""));
  }

  // ---- 28b · E-203 (21 Nov 2026): the next waiver run's claims carry the league's own waiver time and the manager's place,
  // and every drop is on the roster the sign-now lines leave, position for position. All values are read from
  // data/live.json; none is typed. The place (re-stated 21 Nov 2026, E-205): this league orders each run by the table after
  // the previous gameweek, bottom first, so today's waiver_pick is the order of the run just gone. The range is worked out
  // here on its own from the raw feed's standings and matches: every result of every unplayed match before the run, a tie
  // on points counting both ways while points for can still move.
  {
    const D = WEEKLY.draft || {}, settled = !!(LIVE.draft && LIVE.draft.game && LIVE.draft.game.waivers_processed);
    if (settled) {
      const nr = D.next_run, g = LIVE.draft.game, evs = LIVE.draft.events || [], ents = LIVE.draft.entries || [];
      const meId = LIVE.draft.me ? LIVE.draft.me.leagueEntryId : null, mine = ents.find((e) => e.leagueEntryId === meId);
      const run = Number(g.next_event) + 1, ev = evs.find((e) => e.id === run);
      const own = {}; ((LIVE.draft && LIVE.draft.ownership) || []).forEach((o) => { own[o.code] = o; });
      const cl = D.claims || [], ins = {}, outs = {}; cl.forEach((c) => { ins[c.in] = true; outs[c.out] = true; });
      const etype = (code) => { const r = E.draftEl(code, ctx); return r ? r.element_type : null; };
      const placeRange = (runGw) => {
        const pts = {}, pf = {};
        (LIVE.draft.standings || []).forEach((st) => { pts[st.leagueEntry] = st.total; pf[st.leagueEntry] = st.pointsFor; });
        if (!(meId in pts)) return null;
        const open = (LIVE.draft.matches || []).filter((m) => m.event < runGw && !m.finished && (m.entry1 in pts) && (m.entry2 in pts));
        let lo = Infinity, hi = -Infinity;
        const go = (i, p) => {
          if (i === open.length) {
            let below = 0, level = 0;
            Object.keys(p).forEach((k) => { if (Number(k) === meId) return; if (p[k] < p[meId]) below++; else if (p[k] === p[meId]) { if (open.length) level++; else if (pf[k] < pf[meId]) below++; } });
            lo = Math.min(lo, below + 1); hi = Math.max(hi, below + level + 1); return;
          }
          const m = open[i];
          [[3, 0], [1, 1], [0, 3]].forEach(([u, v]) => { const q = Object.assign({}, p); q[m.entry1] += u; q[m.entry2] += v; go(i + 1, q); });
        };
        go(0, Object.assign({}, pts));
        return { min: lo, max: hi };
      };
      const rules = (x) => {
        const bad = [];
        if (!ev) { if (x !== null) bad.push("a next_run is written but the feed has no gameweek " + run); return bad; }
        if (!x) { bad.push("no next_run although the feed has gameweek " + run); return bad; }
        if (x.gw !== run) bad.push("gw " + x.gw + " is not " + run);
        if (x.waivers !== ev.waivers_time) bad.push("waivers " + x.waivers + " is not the feed's " + ev.waivers_time);
        const R = placeRange(run);
        if (!R) bad.push("the feed's standings do not name the manager, so no place can be checked");
        else if (x.place_min !== R.min || x.place_max !== R.max) bad.push("place " + x.place_min + "–" + x.place_max + " is not the table's " + R.min + "–" + R.max);
        if (x.order_after !== run - 1) bad.push("order_after " + x.order_after + " is not GW" + (run - 1));
        if (x.place_known !== true) bad.push("place_known is not true although the standings name the manager");
        if ("place" in x) bad.push("a single place is written (today's waiver_pick is last run's order)");
        if (x.of !== ents.length) bad.push("of " + x.of + " is not " + ents.length + " entries");
        const usedDrop = {};
        (x.claims || []).forEach((c) => {
          const o = own[c.out], okDrop = ins[c.out] || (o && o.owner === meId && o.status === "o" && !outs[c.out]);
          if (!okDrop || usedDrop[c.out]) bad.push("drop " + c.out + " is not on the roster the signings leave"); usedDrop[c.out] = true;
          if (etype(c.in) === null || etype(c.in) !== etype(c.out)) bad.push(c.in + " for " + c.out + " is not position for position");
        });
        return bad;
      };
      const bad = rules(nr === undefined ? null : nr);
      assert("draft-next-run-claims-carry-the-league's-own-waiver-time-and-place", !bad.length,
        (nr ? "GW" + nr.gw + " " + nr.waivers + ", place " + nr.place_min + (nr.place_max !== nr.place_min ? " to " + nr.place_max : "") + " of " + nr.of + " (the table after GW" + nr.order_after + "), " + nr.claims.length + " claims" : "no next run") + (bad.length ? " — " + bad.join("; ") : ""));
      if (nr && ev) {
        const thisWeek = (evs.find((e) => e.id === Number(g.next_event)) || {}).waivers_time;
        const m1 = Object.assign({}, nr, { waivers: thisWeek });
        const m2 = cl.length && nr.claims.length ? Object.assign({}, nr, { claims: [Object.assign({}, nr.claims[0], { out: cl[0].out })].concat(nr.claims.slice(1)) }) : null;
        assert("E203-mutation-this-week's-waiver-time-on-the-next-run-goes-red", rules(m1).length > 0, rules(m1).slice(0, 1).join(""));
        const m3 = Object.assign({}, nr, { place_max: nr.place_max < nr.of ? nr.place_max + 1 : nr.place_max - 1 });
        assert("E205-mutation-a-place-the-table-does-not-allow-goes-red", rules(m3).length > 0, rules(m3).slice(0, 1).join(""));
        const m4 = Object.assign({}, nr, { place: mine ? mine.waiverPick : 1 });
        assert("E205-mutation-today's-waiver-pick-written-as-the-place-goes-red", rules(m4).length > 0, rules(m4).slice(0, 1).join(""));
        if (m2) assert("E203-mutation-a-next-run-drop-already-dropped-by-a-signing-goes-red", rules(m2).length > 0, rules(m2).slice(0, 1).join(""));
      }
    }
  }

  // ---- 29 · C5 watchlist rule: KEEP only with three starts of three
  {
    const keepers = ctx.elList.filter((el) => (ctx.gwStats[el.id] || {}).starts_last3 === 3 && el.status === "a").slice(0, 5).map((el) => el.code);
    const audit = E.watchlistAudit(keepers, ctx);
    const bad = audit.keep.filter((code) => { const r = E.draftEl(code, ctx); return (ctx.gwStats[r.classic.id] || {}).starts_last3 !== 3; });
    const appAudit = E.watchlistAudit(STATE.draft.watchlist, ctx);
    assert("watchlist-keep-only-with-three-starts",
      keepers.length === 5 && audit.keep.length === 5 && !audit.drop.length && !bad.length && appAudit.keep.length === 0 && appAudit.detail.length === 0,
      audit.keep.length + " of " + keepers.length + " three-start players KEEP (" + audit.detail.map((d) => d.name + " " + d.starts_last3 + "/3").join(", ") + "); the app's own watchlist is empty, so the audit returns nothing rather than a verdict");
  }

  // ---- 30 · and DROP on none
  {
    const dead = ctx.elList.filter((el) => (ctx.gwStats[el.id] || {}).starts_last3 === 0).slice(0, 5).map((el) => el.code);
    const audit = E.watchlistAudit(dead, ctx);
    const bad = audit.keep.length;
    assert("watchlist-drop-on-zero-starts",
      dead.length === 5 && audit.drop.length === 5 && !bad,
      audit.drop.length + " of " + dead.length + " no-start players DROP (" + audit.detail.map((d) => d.name + " " + d.starts_last3 + "/3").join(", ") + ")");
  }

  /* E-241: the rule for a week that ships moves, shared by check 31 and its mutations (31b). With a runner-up the margin is
     the plan less the first genuinely different one (E-008) and above 0; with none, the runner-up is the hold (value 0), so
     the margin is the plan's own value, which must clear holding unless a forced sell carries the plan (C2 step 1). The
     confidence is the word the engine's own thresholds give that margin, LOW only for a forced sell under MED. */
  const marginKey = (p) => p ? p.moves.map((m) => m.out).sort((a, b) => a - b).join(",") + ">" + p.moves.map((m) => m.in).sort((a, b) => a - b).join(",") : "";
  const marginShippedOk = (T) => {
    const a0 = T.alternatives[0] || null, forced = T.moves.some((m) => m.forced);
    const word = T.margin >= E.MARGIN_HIGH ? "HIGH" : T.margin >= E.MARGIN_MED ? "MED" : null;
    const confOk = word ? T.confidence === word : (T.confidence === "LOW" && forced);
    if (!(T.moves.length > 0 && confOk)) return false;
    if (!a0) return Math.abs(T.margin - T.value) < 1e-9 && (T.value > 0 || forced);
    return T.alternatives.every((p) => marginKey(p) !== marginKey(T)) && Math.abs(T.margin - (T.value - a0.value)) < 1e-9 && T.margin > 0;
  };

  // ---- 31 · E-008: the margin is measured against a genuinely different plan
  {
    const bestIns = tp.moves.map((m) => m.in).sort((a, b) => a - b).join(",");
    const bestOuts = tp.moves.map((m) => m.out).sort((a, b) => a - b).join(",");
    const alt = tp.alternatives[0] || null;
    const altIns = alt ? alt.moves.map((m) => m.in).sort((a, b) => a - b).join(",") : "";
    const altOuts = alt ? alt.moves.map((m) => m.out).sort((a, b) => a - b).join(",") : "";
    const different = !!alt && (altIns !== bestIns || altOuts !== bestOuts);
    const reconciles = !!alt && Math.abs(tp.margin - (tp.value - alt.value)) < 1e-9;
    /* (4 Dec 2026, ERRORS.md E-231) Restated for the week the protocol holds. C2 step 4 says a margin under 0.8 is LOW and
       the answer is "hold": nothing is shipped, so moves is empty, value, k and hits are 0, and the engine keeps the best
       plan it considered at the head of `alternatives` with the next genuinely different one behind it. This check asked
       for moves on every week and went red on the first week the protocol held for a thin margin (GW14: 13.88 against
       13.65). E-008's rule is the same on both paths: the margin is the best plan less the next plan that is a different
       set of players out or in, never the same pair swapped. */
    const setKey = (p) => p ? p.moves.map((m) => m.out).sort((a, b) => a - b).join(",") + ">" + p.moves.map((m) => m.in).sort((a, b) => a - b).join(",") : "";
    const MED = E.MARGIN_MED;   // the engine's own threshold (exported 4 Dec 2026), C2 step 4's 0.8
    assert("margin-the-engine-exports-its-hold-threshold-and-it-is-C2-step-4's", MED === 0.8 && E.MARGIN_HIGH === 2.0, "MARGIN_MED " + MED + ", MARGIN_HIGH " + E.MARGIN_HIGH);
    const holdOk = (T) => {
      const a0 = T.alternatives[0] || null, a1 = T.alternatives[1] || null;
      return T.confidence === "hold" && T.moves.length === 0 && T.value === 0 && T.k === 0 && T.hits === 0 && !!a0 && a0.moves.length > 0
        && (!a1 || setKey(a1) !== setKey(a0)) && Math.abs(T.margin - (a1 ? a0.value - a1.value : a0.value)) < 1e-9 && T.margin >= 0 && T.margin < MED;
    };
    /* (11 Dec 2026, ERRORS.md E-241) Restated for a week where one plan alone passes every gate. Holding is always a
       genuinely different plan (no player out, none in, value 0), so when the search finds no second plan the runner-up is
       the hold and the margin is the plan's own value; the engine says so (res.margin = best.value, alternatives empty).
       On GW15's data exactly one plan passes: Evanilson makes a fourth Bournemouth player unless Hill goes, and Hill to
       Gabriel needs Isak's money with £0.0m in the bank, so the pair is the only legal plan with each swap clearing C1
       rule 1. The check demanded a second plan and went red on a correct answer. shippedOk holds both shapes: with
       alternatives, the margin is best less the first genuinely different one; without, the margin is the plan's value,
       which must clear holding (above 0), and the confidence is the thresholds' word for it. */
    const shippedOk = marginShippedOk;
    const shipped = tp.moves.length > 0;
    assert("margin-against-a-genuinely-different-plan",
      shipped ? shippedOk(tp) : holdOk(tp),
      shipped
        ? "best plan " + tp.value.toFixed(2) + " (" + tp.moves.map((m) => m.outName + "→" + m.inName).join(", ") + "), next genuinely different " + (alt ? alt.value.toFixed(2) + " (" + alt.moves.map((m) => m.outName + "→" + m.inName).join(", ") + ")" : "the hold (no other plan passes every gate), 0.00") + ", margin " + tp.margin.toFixed(2) + " → " + tp.confidence
        : "the protocol holds: best considered " + (tp.alternatives[0] ? tp.alternatives[0].value.toFixed(2) + " (" + tp.alternatives[0].moves.map((m) => m.outName + "→" + m.inName).join(", ") + ")" : "none") + ", next genuinely different " + (tp.alternatives[1] ? tp.alternatives[1].value.toFixed(2) + " (" + tp.alternatives[1].moves.map((m) => m.outName + "→" + m.inName).join(", ") + ")" : "none") + ", margin " + tp.margin.toFixed(2) + " under " + MED + " → " + tp.confidence);
    /* The hold path is held every week, not only in a week the protocol happens to hold: when this week ships moves, the
       protocol is asked again at each free-transfer count and the first answer that holds for a thin margin is the one the
       rule and its mutations run on (more free transfers can give a hold: the larger plans cluster). If no count holds,
       the check says so and nothing is claimed. */
    const holdTp = !shipped ? tp : [0, 1, 2, 3, 4, 5].map((n) => { try { return E.transferProtocol(Object.assign({}, STATE, { ft: n }), ctx); } catch (e) { return null; } })
      .filter((T) => T && T.confidence === "hold" && T.moves.length === 0 && T.alternatives.length >= 2)[0] || null;
    assert("margin-the-hold-path-holds-the-same-rule-at-a-free-transfer-count-where-the-protocol-holds", !holdTp || holdOk(holdTp),
      holdTp ? "ft " + holdTp.ft + ": best considered " + holdTp.alternatives[0].value.toFixed(2) + ", next " + holdTp.alternatives[1].value.toFixed(2) + ", margin " + holdTp.margin.toFixed(2) : "the protocol ships moves at every free-transfer count from 0 to 5 on this snapshot, so there is no hold to test");
    if (holdTp) { const tp = holdTp;
      // the same pair swapped as runner-up, with the margin such a runner-up would give (0), so nothing but the genuinely-different clause can catch it
      const swapped = Object.assign({}, tp, { margin: 0, alternatives: [tp.alternatives[0], Object.assign({}, tp.alternatives[0], { moves: tp.alternatives[0].moves.slice().reverse() })].concat(tp.alternatives.slice(2)) });
      const offBy = Object.assign({}, tp, { margin: tp.margin + 0.5 });
      const withMoves = Object.assign({}, tp, { value: tp.alternatives[0].value });
      assert("margin-mutations-on-a-hold-week-the-same-pair-swapped-as-runner-up-a-margin-half-a-point-off-and-a-hold-that-still-reports-the-plan's-value-are-each-caught",
        !holdOk(swapped) && !holdOk(offBy) && !holdOk(withMoves), "same pair swapped " + !holdOk(swapped) + " · margin off " + !holdOk(offBy) + " · value kept " + !holdOk(withMoves));
    }
  }

  /* ---- 31b · E-241: both shipped shapes held every week, with mutations. The other shape is found by asking the protocol
     again at each free-transfer count (as the hold path above is): a count that ships with alternatives, and one that ships
     with none. Where no count gives a shape, it is a named skip that says so. */
  {
    const shippedOk = marginShippedOk;
    const runs = [0, 1, 2, 3, 4, 5].map((n) => { try { return E.transferProtocol(Object.assign({}, STATE, { ft: n }), ctx); } catch (e) { return null; } }).filter((T) => T && T.moves.length > 0);
    const withAlt = runs.filter((T) => T.alternatives.length > 0)[0] || null;
    const alone = runs.filter((T) => T.alternatives.length === 0)[0] || null;
    const say = (T) => "ft " + T.ft + ": " + T.value.toFixed(2) + " (" + T.moves.map((m) => m.outName + "→" + m.inName).join(", ") + "), margin " + T.margin.toFixed(2) + " " + T.confidence;
    // When no count ships a runner-up, the shape is planted on a real shipped plan: one genuinely different runner-up a
    // point below it (margin 1.00, MED), so the rule and its mutations still run, and the detail says it was planted.
    const altBase = withAlt || (alone ? Object.assign({}, alone, { margin: 1, confidence: "MED",
      alternatives: [{ value: alone.value - 1, k: 1, hits: 0, moves: [{ out: -1, in: -2, outName: "planted", inName: "planted", gain: 0 }] }] }) : null);
    if (altBase) {
      const same = Object.assign({}, altBase, { alternatives: [Object.assign({}, altBase.alternatives[0], { moves: altBase.moves.slice().reverse() })].concat(altBase.alternatives.slice(1)), margin: 0 });
      const off = Object.assign({}, altBase, { margin: altBase.margin + 0.5 });
      assert("margin-E241-a-plan-with-alternatives-is-measured-against-the-first-genuinely-different-one-and-the-same-pair-swapped-or-a-margin-off-by-half-a-point-is-caught",
        shippedOk(altBase) && !shippedOk(same) && !shippedOk(off),
        (withAlt ? say(withAlt) : "planted on " + say(alone) + " (no free-transfer count from 0 to 5 ships a runner-up on this snapshot): a runner-up 1.00 below, MED") +
          " · same pair swapped caught " + !shippedOk(same) + " · margin off caught " + !shippedOk(off));
    } else console.log("SKIP margin-E241-a-plan-with-alternatives — no free-transfer count from 0 to 5 ships a plan on this snapshot, so there is no plan to measure or plant on");
    if (alone) {
      const vsAir = Object.assign({}, alone, { margin: alone.value + 1 });                   // a margin against a runner-up that does not exist
      const vsSelf = Object.assign({}, alone, { margin: 0, confidence: "hold" });             // the plan measured against itself
      const badWord = Object.assign({}, alone, { confidence: alone.confidence === "HIGH" ? "MED" : "HIGH" });
      assert("margin-E241-a-plan-that-alone-passes-every-gate-is-measured-against-the-hold-and-a-margin-against-nothing-against-itself-or-with-the-wrong-word-is-caught",
        shippedOk(alone) && !shippedOk(vsAir) && !shippedOk(vsSelf) && !shippedOk(badWord),
        say(alone) + " against the hold (0) · a margin of value+1 caught " + !shippedOk(vsAir) + " · margin 0 against itself caught " + !shippedOk(vsSelf) + " · the wrong word caught " + !shippedOk(badWord));
    } else console.log("SKIP margin-E241-a-plan-that-alone-passes-every-gate — at every free-transfer count from 0 to 5 that ships a plan, the search also finds a genuinely different one, so the hold is never the runner-up on this snapshot");
  }

  // ---- 32 · E-004: the free-transfer budget is respected, and a hit is charged when it is not
  {
    // E-090: this used to pin the search's own three-swap limit, so raising the plan to the week's
    // real limit turned a correct plan red. The invariant is the WEEK's limit — free transfers plus
    // one hit, capped at five — read from the engine rather than retyped here.
    const weekCap = Math.min(ctx.ft + 1, E.MAX_GREEDY_SWAPS);
    const ok1 = tp.k <= weekCap && tp.hits === Math.max(0, tp.k - ctx.ft) * 4;
    const zero = E.transferProtocol(Object.assign({}, STATE, { ft: 0 }), ctx);
    const ok2 = zero.moves.length === 0 || (zero.k <= 1 && zero.hits === zero.k * 4);
    const two = E.transferProtocol(Object.assign({}, STATE, { ft: 1 }), ctx);
    const ok3 = two.k <= 2 && two.hits === Math.max(0, two.k - 1) * 4;
    assert("ft-budget-respected",
      ok1 && ok2 && ok3,
      "at FT " + ctx.ft + ": " + tp.k + " transfers of a week limit of " + weekCap + ", hit " + tp.hits +
      "; forced to FT 0: " + zero.k + " transfers, hit " + zero.hits + " (" + zero.confidence + "); at FT 1: " + two.k + " transfers, hit " + two.hits);
  }

  // ---- 33 · the draft league endpoints this build depends on are still public and still shaped
  {
    let src = "recorded fixture (qa/fixtures/draft)", det = DF_RAW1.details, stat = DF_RAW1.status;
    if (LEAGUE_LIVE) { src = "live draft API"; det = LEAGUE_LIVE.details; stat = LEAGUE_LIVE.status; }
    const missing = ["league_entries", "matches", "standings"].filter((k) => !Array.isArray(det[k]));
    const entryFields = det.league_entries && det.league_entries[0]
      ? ["id", "entry_id", "entry_name", "waiver_pick"].filter((f) => !(f in det.league_entries[0])) : ["no entries at all"];
    const statusRows = Array.isArray(stat.element_status) ? stat.element_status : [];
    const statusFields = statusRows[0] ? ["element", "owner", "status"].filter((f) => !(f in statusRows[0])) : ["no element_status rows"];
    const entryIds = new Set((det.league_entries || []).map((e) => e.entry_id).filter((x) => x !== null && x !== undefined));
    const leagueEntryIds = new Set((det.league_entries || []).map((e) => e.id));
    const owners = [...new Set(statusRows.map((r) => r.owner).filter((x) => x !== null))];
    const ownersAreEntryIds = owners.length > 0 && owners.every((o) => entryIds.has(o));
    const trapped = owners.filter((o) => !leagueEntryIds.has(o));
    assert("draft-league-endpoints-are-public-and-shaped-as-documented",
      !missing.length && !entryFields.length && !statusFields.length && ownersAreEntryIds,
      src + ": league " + (det.league ? det.league.id + " " + JSON.stringify(det.league.name) : "?") + ", " +
      (det.league_entries || []).length + " teams, " + statusRows.length + " element-status rows, " + owners.length + " owners" +
      (missing.length ? "; missing arrays " + missing.join(",") : "") +
      (entryFields.length ? "; missing entry fields " + entryFields.join(",") : "") +
      (statusFields.length ? "; missing status fields " + statusFields.join(",") : "") +
      "; owner is an entry id (E-063): " + ownersAreEntryIds + ", " + trapped.length + " of them not league-entry ids");
  }

  // ---- 34 · with a league id the Draft tab shows the real pool, in the engine's order
  {
    const pool = E.draftPool(LCTX);
    const rostered = new Set();
    Object.keys(LCTX.draft.rosters).forEach((k) => LCTX.draft.rosters[k].forEach((code) => rostered.add(code)));
    const want = pool.slice(0, 12);
    const rows = dui.poolRows || [];
    const bad = [];
    want.forEach((p, i) => {
      const row = rows[i];
      if (!row) { bad.push("row " + (i + 1) + " is missing"); return; }
      if (row.indexOf(p.web_name) < 0) bad.push("row " + (i + 1) + " reads " + JSON.stringify(row) + ", the engine ranks " + p.web_name);
      if (rostered.has(p.code)) bad.push(p.web_name + " is on somebody's fifteen");
      if (row.indexOf(p.starts_last3 + "/3") < 0) bad.push(p.web_name + " does not carry the three-start rule on screen");
    });
    assert("draft-tab-shows-the-real-pool-when-a-league-id-is-present",
      dui.ok && want.length === 12 && rows.length >= 12 && !bad.length,
      dui.ok ? rows.length + " rows on screen against the engine's ranking of " + pool.length + " free agents; top three " +
        want.slice(0, 3).map((p) => p.web_name + " " + p.ev.toFixed(1)).join(", ") + (bad.length ? " — " + bad.slice(0, 3).join("; ") : "") :
        "the page did not open: " + dui.why);
  }

  // ---- 35 · and the claim order and this week's opponent, both read from the league
  {
    const wo = E.waiverOrder(LCTX);
    const h = E.h2hOpponent(LCTX, LCTX.nextEvent);
    const proj = E.h2hProjection(LCTX, {});
    const orderLine = wo.mine ? wo.mine.position + " of " + wo.mine.of : "";
    const oppRow = h.ok ? LCTX.draft.entryById[h.opponent.leagueEntryId] : null;
    const oppName = oppRow ? oppRow.name : "";
    // A failed projection is a failed check, not a thrown suite (E-052): a suite that dies
    // half way through reports fewer assertions and reads like a smaller pass.
    const margin = proj.ok && typeof proj.margin === "number" ? (proj.margin >= 0 ? "+" : "") + proj.margin.toFixed(1) : "";
    const bad = [];
    if (!wo.ok) bad.push("no waiver order: " + wo.note);
    if (!h.ok) bad.push("no head-to-head fixture: " + h.note);
    if (!proj.ok) bad.push("no projection: " + proj.note);
    if (!orderLine || dui.waiverText.indexOf(orderLine) < 0) bad.push("the waivers panel does not say you claim " + (orderLine || "anything"));
    if (!oppName || dui.h2hText.indexOf(oppName) < 0) bad.push("the head-to-head panel does not name " + (oppName || "an opponent"));
    /* Audit F-05: when the build-time head-to-head was made on this build's data for this gameweek, it is the figure of
       record and the phone's 400-draw margin sits behind a closed reveal; the panel must show the baked means and win
       chance. Otherwise the phone's margin must be on screen, as before. */
    const PREJ = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "pre.json"), "utf8")), PLJ = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "plan.json"), "utf8"));
    const baked = PREJ.h2h && PREJ.hash === PLJ.hash && Number(PREJ.h2h.gw) === Number(LCTX.nextEvent) ? PREJ.h2h : null;
    if (baked) {
      const want = baked.me.mean.toFixed(1) + " against " + baked.them.mean.toFixed(1), win = Math.round(baked.win * 100) + "%";
      if (dui.h2hText.indexOf(want) < 0 || dui.h2hText.indexOf(win) < 0) bad.push("the baked head-to-head (" + want + ", win " + win + ") is not on screen");
    } else if (!margin || dui.h2hText.indexOf(margin) < 0) bad.push("the margin " + (margin || "(none computed)") + " is not on screen");
    if (!/(ceiling|floor|highest expected points)/.test(dui.h2hText)) bad.push("the panel does not say which way the eleven leans");
    assert("draft-tab-shows-the-claim-order-and-the-head-to-head",
      dui.ok && !bad.length,
      dui.ok ? "claim order " + (orderLine || "unknown") + ", GW" + h.gw + " against " + (oppName || "nobody") +
        (proj.ok ? ", projected " + proj.mine.mean.toFixed(1) + " to " + proj.theirs.mean.toFixed(1) + " (margin " + margin + ", lean " + proj.lean + ")" : ", no projection") +
        (bad.length ? " — " + bad.join("; ") : "") : "the page did not open: " + dui.why);
  }

  // ---- 36 · without a league id it says the pool is unknown instead of guessing; with one, it lists the league's
  // own free agents and says nothing about an unknown pool. E-125: this used to assume the shipped snapshot had no
  // league. Which branch runs is read from state/kwezi.json, the file where the manager supplies the id — never
  // from a remembered fact — and each branch asserts both what must be on screen and what must not.
  {
    const supplied = STATE.draft && Number.isInteger(STATE.draft.league_id) ? STATE.draft.league_id : null;
    const honest = /cannot be listed without the draft league id/.test(ui.draftText);
    const poolNote = /unknown until a draft league id is saved/.test(ui.poolText);
    const claims = E.draftWaivers(STATE, ctx);
    if (supplied === null) {
      assert("draft-tab-admits-the-pool-is-unknown-without-a-league-id",
        ui.ok && honest && poolNote && !ctx.draft.hasPool && claims.length > 0 && claims.every((c2) => c2.pool === "assumed"),
        ui.ok ? "no league supplied; waivers panel carries the honest notice: " + honest + "; free-agent panel: " +
          JSON.stringify(ui.poolText.replace(/\s+/g, " ").trim().slice(0, 90)) + "; all " + claims.length +
          " engine claims labelled assumed" : "the page did not open: " + ui.why);
    } else {
      const shown = /Unclaimed and available\s*(\d+)/.exec(ui.poolText.replace(/\s+/g, " "));
      const fa = (LIVE.draft.freeAgents || []).length;
      assert("draft-tab-admits-the-pool-is-unknown-without-a-league-id",
        ui.ok && !honest && !poolNote && ctx.draft.hasPool && LIVE.draft.league_id === supplied && !!shown && Number(shown[1]) === fa &&
          claims.length > 0 && claims.every((c2) => c2.pool === "api"),
        ui.ok ? "league " + supplied + " supplied in state/kwezi.json; the free-agent panel lists " + (shown ? shown[1] : "none") + " against the snapshot's " + fa +
          "; no unknown-pool notice on screen: " + (!honest && !poolNote) + "; all " + claims.length + " engine claims labelled api: " +
          claims.every((c2) => c2.pool === "api") : "the page did not open: " + ui.why);
    }
  }

  const c = H.counts();
  if (!FRESH) console.log("NOTE reconciliations fell back to data/live.json — the API was unreachable (" + OFFLINE_WHY + ")");
  H.done("smoke_wk" + (FRESH ? "" : " (offline)"));
  return c;
}

main().catch(function (e) {
  console.log("FAIL smoke_wk — the suite threw: " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : String(e)));
  console.log("SUITE smoke_wk " + H.counts().pass + "/" + (H.counts().total + 1));
  process.exit(1);
});
