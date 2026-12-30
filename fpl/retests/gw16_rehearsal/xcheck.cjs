#!/usr/bin/env node
/* xcheck.cjs — an independent reconciliation of the built data block against the raw game feeds.
 *
 * Usage: node xcheck.cjs <fpl dir> [--feeds <dir>] [--json <out file>]
 *
 * It shares no code with the pipeline: every expected value is worked out here from the raw public
 * feeds in pipeline/feeds (the same pull the bake read), then compared field by field with
 * data/mc_data.json, data/weekly.js and state/kwezi.json. It prints one PASS or FAIL line per check
 * group with the count of field comparisons behind it, and exits 1 on any FAIL. It writes nothing
 * into the tree and prints no rival manager's personal name (team names only).
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

const args = process.argv.slice(2);
const ROOT = path.resolve(args[0] || ".");
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const FEEDS = path.resolve(opt("--feeds") || path.join(ROOT, "pipeline/feeds"));
const OUT = opt("--json");

const rd = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const feed = (n) => rd(path.join(FEEDS, n));
const has = (n) => fs.existsSync(path.join(FEEDS, n));

const results = [];
let comparisons = 0;
function group(name, fn) {
  const fails = []; let n = 0; const notes = [];
  const eq = (label, got, want, tol) => {
    n++;
    const ok = (typeof want === "number" && typeof got === "number" && tol != null) ? Math.abs(got - want) <= tol : JSON.stringify(got) === JSON.stringify(want);
    if (!ok) fails.push(label + ": block " + JSON.stringify(got) + " v feed " + JSON.stringify(want));
    return ok;
  };
  const truth = (label, cond, detail) => { n++; if (!cond) fails.push(label + (detail ? ": " + detail : "")); return !!cond; };
  const note = (s) => notes.push(s);
  try { fn({ eq, truth, note }); } catch (e) { fails.push("the check itself threw: " + (e && e.message)); }
  comparisons += n;
  results.push({ name, n, fails, notes });
  console.log((fails.length ? "FAIL " : "PASS ") + name + " · " + n + " comparisons" + (fails.length ? " · " + fails.length + " differ" : ""));
  fails.slice(0, 12).forEach((f) => console.log("     " + f));
  if (fails.length > 12) console.log("     … and " + (fails.length - 12) + " more");
  notes.forEach((s) => console.log("     note: " + s));
}
const r1 = (x) => Math.round(x * 10) / 10;

// ---------------------------------------------------------------- inputs
const D = rd(path.join(ROOT, "data/mc_data.json"));
const boot = feed("bootstrap.json"), fixtures = feed("fixtures.json"), entry = feed("entry.json"), hist = feed("history.json"), transfers = feed("transfers.json");
const dboot = feed("dbootstrap.json"), dgame = feed("d_game.json"), ddet = feed("d_details.json"), dstat = feed("d_status.json"), dentry = feed("dentry.json");
const E = entry.id;
const elById = new Map(boot.elements.map((e) => [e.id, e]));
const teamShort = new Map(boot.teams.map((t) => [t.id, t.short_name]));
const delById = new Map(dboot.elements.map((e) => [e.id, e]));
const codeToDraft = new Map(dboot.elements.map((e) => [e.code, e]));
const blockById = new Map(D.players.map((p) => [p.id, p]));
const evNext = boot.events.find((e) => e.is_next) || null;
const evCur = boot.events.find((e) => e.is_current) || null;
const finished = boot.events.filter((e) => e.finished).map((e) => e.id);
const lastDone = finished.length ? Math.max.apply(null, finished) : 0;

// ---------------------------------------------------------------- 1. the calendar
group("calendar: gameweek in play, next gameweek and every deadline", ({ eq, truth }) => {
  eq("gw.next", D.gw.next, evNext ? evNext.id : null);
  eq("gw.lastDone", D.gw.lastDone, lastDone);
  if (evCur) eq("gw.live", D.gw.live, evCur.id);
  truth("38 events", D.gw.events.length === boot.events.length, D.gw.events.length + " v " + boot.events.length);
  for (const e of boot.events) {
    const b = D.gw.events.find((x) => x.id === e.id);
    if (!truth("event " + e.id + " present", !!b)) continue;
    eq("GW" + e.id + " deadline", b.dl, e.deadline_time);
    eq("GW" + e.id + " finished", b.fin, e.finished);
    if (e.finished) { eq("GW" + e.id + " average", b.avg, e.average_entry_score); eq("GW" + e.id + " highest", b.hi, e.highest_score); }
  }
});

// ---------------------------------------------------------------- 2. fixtures
group("fixtures: all rows, gameweek, sides, kick-off, result", ({ eq, truth }) => {
  truth("fixture count", D.fixtures.length === fixtures.length, D.fixtures.length + " v " + fixtures.length);
  const bf = new Map(D.fixtures.map((f) => [f.id, f]));
  for (const f of fixtures) {
    const b = bf.get(f.id);
    if (!truth("fixture " + f.id + " present", !!b)) continue;
    eq("fx" + f.id + " gw", b.gw, f.event);
    eq("fx" + f.id + " home", b.h, teamShort.get(f.team_h));
    eq("fx" + f.id + " away", b.a, teamShort.get(f.team_a));
    eq("fx" + f.id + " kick-off", b.ko, f.kickoff_time);
    eq("fx" + f.id + " finished", !!b.fin, !!f.finished);
    if (f.finished) { eq("fx" + f.id + " home score", b.hs, f.team_h_score); eq("fx" + f.id + " away score", b.as, f.team_a_score); }
  }
});

// ---------------------------------------------------------------- 3. every player in the block
group("players: price, status, chance of playing, points, minutes, club, position, name", ({ eq, truth, note }) => {
  let nullChance = 0;
  for (const p of D.players) {
    const e = elById.get(p.id);
    if (!truth("player " + p.id + " exists in the feed", !!e)) continue;
    eq(p.n + " price", p.pr, e.now_cost / 10, 1e-9);
    eq(p.n + " status", p.st, e.status);
    if (e.chance_of_playing_next_round == null) { nullChance++; truth(p.n + " chance (feed blank)", p.cop === 100 || p.cop == null || e.status !== "a", "block " + p.cop + " with status " + e.status); }
    else eq(p.n + " chance next round", p.cop, e.chance_of_playing_next_round);
    eq(p.n + " total points", p.pts, e.total_points);
    eq(p.n + " minutes", p.mins, e.minutes);
    eq(p.n + " club", p.t, teamShort.get(e.team));
    eq(p.n + " position", p.p, e.element_type);
    eq(p.n + " name", p.n, e.web_name);
    eq(p.n + " ownership", p.own, Number(e.selected_by_percent), 1e-9);
  }
  note(D.players.length + " of the feed's " + boot.elements.length + " players are in the block; " + nullChance + " have a blank chance in the feed");
});

// ---------------------------------------------------------------- 4. Classic: the season record
group("Classic: every played gameweek's points, total, rank, bank, value, transfers, hits, bench", ({ eq, truth }) => {
  eq("entry id", D.classic.entry, E);
  eq("team name", D.classic.name, entry.name);
  eq("overall points", D.classic.total, entry.summary_overall_points);
  eq("overall rank", D.classic.rank, entry.summary_overall_rank);
  truth("gameweeks on record", D.classic.gws.length === hist.current.length, D.classic.gws.length + " v " + hist.current.length);
  for (const h of hist.current) {
    const g = D.classic.gws.find((x) => x.gw === h.event);
    if (!truth("GW" + h.event + " present", !!g)) continue;
    eq("GW" + h.event + " points", g.pts, h.points);
    eq("GW" + h.event + " total", g.total, h.total_points);
    eq("GW" + h.event + " overall rank", g.rank, h.overall_rank);
    eq("GW" + h.event + " gameweek rank", g.gwRank, h.rank);
    eq("GW" + h.event + " bank", g.bank, h.bank / 10, 1e-9);
    eq("GW" + h.event + " value", g.value, h.value / 10, 1e-9);
    eq("GW" + h.event + " transfers", g.tx, h.event_transfers);
    eq("GW" + h.event + " hit", g.hit, h.event_transfers_cost);
    eq("GW" + h.event + " bench points", g.bench, h.points_on_bench);
    const ev = boot.events.find((x) => x.id === h.event);
    if (ev && ev.finished) eq("GW" + h.event + " game average", g.avg, ev.average_entry_score);
  }
  const chips = hist.chips.map((c) => ({ name: c.name, gw: c.event }));
  eq("chips played", D.classic.chipsUsed, chips);
});

// ---------------------------------------------------------------- 5. Classic: the fifteen of every gameweek on file
group("Classic: the picks of every gameweek (player, place, multiplier, captain, vice, points, minutes)", ({ eq, truth }) => {
  for (const g of D.classic.gws) {
    if (!has("picks" + g.gw + ".json") || !has("live" + g.gw + ".json")) { truth("GW" + g.gw + " picks feed present", false); continue; }
    const pk = feed("picks" + g.gw + ".json"), lv = feed("live" + g.gw + ".json");
    const liveBy = new Map(lv.elements.map((e) => [e.id, e.stats]));
    eq("GW" + g.gw + " chip", g.chip || null, pk.active_chip || null);
    truth("GW" + g.gw + " fifteen picks", g.picks.length === pk.picks.length, g.picks.length + " v " + pk.picks.length);
    for (const p of pk.picks) {
      const b = g.picks.find((x) => x.pos === p.position);
      if (!truth("GW" + g.gw + " place " + p.position, !!b)) continue;
      eq("GW" + g.gw + " place " + p.position + " player", b.id, p.element);
      eq("GW" + g.gw + " place " + p.position + " multiplier", b.mult, p.multiplier);
      eq("GW" + g.gw + " place " + p.position + " captain", !!b.c, !!p.is_captain);
      eq("GW" + g.gw + " place " + p.position + " vice", !!b.v, !!p.is_vice_captain);
      const s = liveBy.get(p.element);
      if (s) { eq("GW" + g.gw + " place " + p.position + " points", b.pts, s.total_points); eq("GW" + g.gw + " place " + p.position + " minutes", b.mins, s.minutes); }
    }
    // the official total rebuilt from the picks: multiplier times points, less the hit
    const rebuilt = pk.picks.reduce((a, p) => a + p.multiplier * ((liveBy.get(p.element) || {}).total_points || 0), 0) - pk.entry_history.event_transfers_cost;
    const rec = (D.classic.recon || []).find((x) => x.gw === g.gw);
    if (rec) { eq("GW" + g.gw + " reported", rec.reported, pk.entry_history.points - pk.entry_history.event_transfers_cost); eq("GW" + g.gw + " rebuilt", rec.rebuilt, rebuilt); }
  }
});

// ---------------------------------------------------------------- 6. Classic: selling prices and the transfer log
const curPicks = (() => { const g = Math.max.apply(null, hist.current.map((h) => h.event)); return has("picks" + g + ".json") ? { gw: g, pk: feed("picks" + g + ".json") } : null; })();
/* The fifteen he owns for the next deadline (restated 16 Dec 2026, ERRORS.md E-245). This tool was written before any
   Free Hit and took the latest published picks as his squad, the same mistake the pipeline made: a Free Hit week's
   fifteen is for that week only, and after it the squad and the bank go back to what they were at the deadline before.
   So, read from the raw feeds and by this file's own rule (it shares no code with the pipeline): walk back from the
   latest published week past every week whose picks carry active_chip "freehit" or that history.chips records as one;
   a transfer made in such a week buys nothing he keeps, so it never sets a purchase price. */
const fhWeeks = new Set((hist.chips || []).filter((c) => c.name === "freehit").map((c) => c.event));
const ownPicks = (() => {
  if (!curPicks) return null;
  let g = curPicks.gw, pk = curPicks.pk;
  while (g > 1 && (pk.active_chip === "freehit" || fhWeeks.has(g))) { fhWeeks.add(g); g -= 1; if (!has("picks" + g + ".json")) return null; pk = feed("picks" + g + ".json"); }
  return pk.active_chip === "freehit" || fhWeeks.has(g) ? null : { gw: g, pk, revertedFrom: g === curPicks.gw ? null : curPicks.gw };
})();
const keptTx = () => transfers.filter((t) => !fhWeeks.has(t.event)).sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
group("Classic: purchase and selling price of each of the fifteen, by the game's rule", ({ eq, truth, note }) => {
  if (!curPicks) { truth("current picks present", false); return; }
  if (!truth("the fifteen he owns is in the feeds (the week behind a Free Hit week was pulled)", !!ownPicks)) return;
  if (ownPicks.revertedFrom) note("GW" + ownPicks.revertedFrom + " was a Free Hit week: the fifteen he owns is GW" + ownPicks.gw + "'s, and the " + transfers.filter((t) => fhWeeks.has(t.event)).length + " transfers of the Free Hit week price nobody");
  const fifteen = ownPicks.pk.picks.map((p) => p.element);
  eq("selling rows are exactly the fifteen he owns", Object.keys(D.classic.sell).map(Number).sort((a, b) => a - b), fifteen.slice().sort((a, b) => a - b));
  const sortedTx = keptTx();
  for (const id of fifteen) {
    const e = elById.get(id), b = D.classic.sell[String(id)];
    if (!truth("selling row for " + (e ? e.web_name : id), !!b)) continue;
    const lastIn = sortedTx.filter((t) => t.element_in === id).pop();
    const paid = lastIn ? lastIn.element_in_cost : e.now_cost - e.cost_change_start;
    const sell = e.now_cost > paid ? paid + Math.floor((e.now_cost - paid) / 2) : e.now_cost;
    eq(e.web_name + " now", b.now, e.now_cost / 10, 1e-9);
    eq(e.web_name + " paid", b.paid, paid / 10, 1e-9);
    eq(e.web_name + " sells for", b.sell, sell / 10, 1e-9);
  }
  truth("transfer log length", D.classic.transfersLog.length === transfers.length, D.classic.transfersLog.length + " v " + transfers.length);
  for (const t of transfers) {
    const b = D.classic.transfersLog.find((x) => x.at === t.time && x.in === t.element_in);
    if (!truth("transfer " + t.time + " present", !!b)) continue;
    eq("transfer GW", b.gw, t.event); eq("transfer out", b.out, t.element_out);
    eq("transfer in cost", b.inCost, t.element_in_cost / 10, 1e-9); eq("transfer out cost", b.outCost, t.element_out_cost / 10, 1e-9);
  }
  // free transfers into the next gameweek, replayed here from the played weeks and proved against the hits the game charged
  const cap = D.rules && D.rules.maxFt ? D.rules.maxFt : 5;
  let ft = 1, proved = true; const rows = hist.current.slice().sort((a, b) => a.event - b.event);
  for (const h of rows) {
    if (h.event === 1) { ft = 1; continue; }
    const chip = (hist.chips.find((c) => c.event === h.event) || {}).name;
    if (chip === "wildcard" || chip === "freehit") { continue; }
    const hit = 4 * Math.max(0, h.event_transfers - ft);
    if (hit !== h.event_transfers_cost) proved = false;
    ft = Math.min(cap, Math.max(0, ft - h.event_transfers) + 1);
  }
  if (proved) eq("free transfers into the next gameweek", D.classic.ftNext, ft);
  else note("the plain free-transfer replay does not reproduce every hit the game charged, so it proves nothing here; the block says " + D.classic.ftNext);
  eq("bank of the latest published week", D.classic.gws[D.classic.gws.length - 1].bank, hist.current[hist.current.length - 1].bank / 10, 1e-9);
  if (ownPicks) { const hw = D.classic.gws.find((g) => g.gw === ownPicks.gw); eq("bank of the week whose fifteen he owns (GW" + ownPicks.gw + ")", hw ? hw.bank : null, ownPicks.pk.entry_history.bank / 10, 1e-9); }
});

// ---------------------------------------------------------------- 7. Classic: the mini-leagues
group("Classic: rank and last rank in every league the entry is in", ({ eq, truth }) => {
  const mine = entry.leagues.classic;
  truth("league count", D.classic.leagues.length === mine.length, D.classic.leagues.length + " v " + mine.length);
  for (const l of mine) {
    const b = D.classic.leagues.find((x) => x.id === l.id);
    if (!truth("league " + l.id + " present", !!b)) continue;
    eq(l.name + " rank", b.rank, l.entry_rank); eq(l.name + " last rank", b.last, l.entry_last_rank);
    if (has("lg_" + l.id + ".json")) {
      const st = feed("lg_" + l.id + ".json").standings.results.find((r) => r.entry === E);
      if (st) { eq(l.name + " rank in the table", b.rank, st.rank); }
    }
  }
});

// ---------------------------------------------------------------- 8. state/kwezi.json
group("saved state: the fifteen, purchase prices, bank and free transfers match the feed", ({ eq, truth }) => {
  const S = rd(path.join(ROOT, "state/kwezi.json"));
  if (!curPicks) { truth("current picks present", false); return; }
  if (!truth("the fifteen he owns is in the feeds", !!ownPicks)) return;
  eq("entry", S.entry, E);
  eq("confirmed gameweek", S.confirmed_gw, curPicks.gw);
  const want = ownPicks.pk.picks.slice().sort((a, b) => a.position - b.position).map((p) => p.element);
  eq("fifteen (in place order)" + (ownPicks.revertedFrom ? ", GW" + ownPicks.gw + "'s after the GW" + ownPicks.revertedFrom + " Free Hit" : ""), S.squad.map((s) => s.id), want);
  const sortedTx = keptTx();
  for (const s of S.squad) {
    const e = elById.get(s.id); const lastIn = sortedTx.filter((t) => t.element_in === s.id).pop();
    eq((e ? e.web_name : s.id) + " purchase", s.purchase, lastIn ? lastIn.element_in_cost : e.now_cost - e.cost_change_start);
  }
  eq("bank", S.bank, ownPicks.pk.entry_history.bank);
  eq("value", S.value, ownPicks.pk.entry_history.value);
  eq("free transfers", S.ft, D.classic.ftNext);
  eq("the live snapshot's free transfers", rd(path.join(ROOT, "data/live.json")).ft_available, D.classic.ftNext);
});

// ---------------------------------------------------------------- 9. Draft: league, table, order, calendar
const leById = new Map(ddet.league_entries.map((e) => [e.id, e]));
const myLe = ddet.league_entries.find((e) => e.entry_id === dentry.entry.id);
group("Draft: league table, waiver order, deadlines, waiver and trade times, game phase", ({ eq, truth }) => {
  eq("draft entry", D.draft.entry, dentry.entry.id);
  eq("my team name", D.draft.me, dentry.entry.name);
  eq("league id", D.draft.league.id, ddet.league.id);
  eq("league name", D.draft.league.name, ddet.league.name);
  eq("waivers processed", D.draft.waiversProcessed, dgame.waivers_processed);
  eq("game current event", D.draft.gameCurrent, dgame.current_event);
  eq("game event finished", D.draft.gameFinished, dgame.current_event_finished);
  truth("eight entries", D.draft.entries.length === ddet.league_entries.length, D.draft.entries.length + " v " + ddet.league_entries.length);
  for (const le of ddet.league_entries) {
    const b = D.draft.entries.find((x) => x.lid === le.id);
    if (!truth("entry " + le.entry_name + " present", !!b)) continue;
    eq(le.entry_name + " entry id", b.eid, le.entry_id); eq(le.entry_name + " name", b.name, le.entry_name); eq(le.entry_name + " waiver place", b.waiver, le.waiver_pick);
  }
  for (const s of ddet.standings) {
    const nm = leById.get(s.league_entry).entry_name; const b = D.draft.standings.find((x) => x.name === nm);
    if (!truth("table row " + nm, !!b)) continue;
    eq(nm + " rank", b.rank, s.rank); eq(nm + " won", b.w, s.matches_won); eq(nm + " drawn", b.d, s.matches_drawn); eq(nm + " lost", b.l, s.matches_lost);
    eq(nm + " league points", b.pts, s.total); eq(nm + " points for", b.pf, s.points_for); eq(nm + " points against", b.pa, s.points_against);
  }
  truth("match count", D.draft.matches.length === ddet.matches.length, D.draft.matches.length + " v " + ddet.matches.length);
  for (const m of ddet.matches) {
    const a = leById.get(m.league_entry_1).entry_name, bn = leById.get(m.league_entry_2).entry_name;
    const b = D.draft.matches.find((x) => x.gw === m.event && x.a === a && x.b === bn);
    if (!truth("match GW" + m.event + " " + a + " v " + bn, !!b)) continue;
    eq("GW" + m.event + " " + a + " points", b.ap, m.league_entry_1_points); eq("GW" + m.event + " " + bn + " points", b.bp, m.league_entry_2_points); eq("GW" + m.event + " finished", !!b.fin, !!m.finished);
  }
  for (const e of dboot.events.data) {
    const b = D.draft.events[String(e.id)];
    if (!truth("draft event " + e.id, !!b)) continue;
    eq("Draft GW" + e.id + " deadline", b.dl, e.deadline_time); eq("Draft GW" + e.id + " waivers", b.wv, e.waivers_time); eq("Draft GW" + e.id + " trades", b.tr, e.trades_time);
  }
});

// ---------------------------------------------------------------- 10. Draft: who owns whom
group("Draft: all eight rosters and every player's ownership, joined across the two games by player code", ({ eq, truth, note }) => {
  const ownerOf = new Map(dstat.element_status.map((s) => [s.element, s]));
  const entryNameById = new Map(ddet.league_entries.map((e) => [e.entry_id, e.entry_name]));
  // rosters from the feed, as Classic ids through the code join
  const classicByCode = new Map(boot.elements.map((e) => [e.code, e]));
  const want = {};
  for (const s of dstat.element_status) {
    if (s.owner == null) continue;
    const nm = entryNameById.get(s.owner); const de = delById.get(s.element); const ce = de ? classicByCode.get(de.code) : null;
    (want[nm] = want[nm] || []).push(ce ? ce.id : "draft:" + s.element);
  }
  const names = Object.keys(want);
  truth("eight rosters", Object.keys(D.draft.rosters).length === names.length, Object.keys(D.draft.rosters).length + " v " + names.length);
  for (const nm of names) {
    const b = D.draft.rosters[nm];
    if (!truth("roster " + nm, Array.isArray(b))) continue;
    const srt = (a) => a.slice().sort((x, y) => String(x).localeCompare(String(y), "en", { numeric: true }));
    eq(nm + " fifteen", srt(b), srt(want[nm]));
    truth(nm + " has fifteen", want[nm].length === 15, String(want[nm].length));
  }
  let owned = 0, free = 0;
  for (const p of D.players) {
    if (p.did == null) continue;
    const s = ownerOf.get(p.did); if (!s) continue;
    const de = delById.get(p.did);
    truth(p.n + " draft id joins on the same player code", !!de && elById.get(p.id).code === de.code);
    if (s.owner != null) { owned++; eq(p.n + " owner", p.do || null, entryNameById.get(s.owner)); }
    else { free++; truth(p.n + " unowned", !p.do, "block owner " + p.do); }
    eq(p.n + " draft status", p.ds, s.status);
  }
  note(owned + " owned and " + free + " unowned players compared");
});

// ---------------------------------------------------------------- 11. Draft: my elevens
group("Draft: my saved fifteen of every gameweek and each player's points", ({ eq, truth }) => {
  const classicByCode = new Map(boot.elements.map((e) => [e.code, e]));
  for (const g of D.draft.myGws) {
    if (!has("d_picks" + g.gw + ".json") || !has("dlive" + g.gw + ".json")) { truth("Draft GW" + g.gw + " feeds present", false); continue; }
    const pk = feed("d_picks" + g.gw + ".json"), lv = feed("dlive" + g.gw + ".json");
    for (const p of pk.picks) {
      const de = delById.get(p.element); const ce = de ? classicByCode.get(de.code) : null;
      const b = g.picks.find((x) => x.pos === p.position);
      if (!truth("Draft GW" + g.gw + " place " + p.position, !!b)) continue;
      eq("Draft GW" + g.gw + " place " + p.position + " player", b.id, ce ? ce.id : null);
      const st = lv.elements[String(p.element)];
      if (st && st.stats) eq("Draft GW" + g.gw + " place " + p.position + " points", b.pts, st.stats.total_points);
    }
  }
});

// ---------------------------------------------------------------- 12. the decisions block against the feed
function loadWeekly() {
  const src = fs.readFileSync(path.join(ROOT, "data/weekly.js"), "utf8");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src + "\n;this.__W=(typeof WEEKLY!==\"undefined\")?WEEKLY:null;", ctx, { timeout: 5000 });
  return ctx.__W;
}
group("decisions: the Classic week is legal on today's prices and flags, and is for the right gameweek", ({ eq, truth, note }) => {
  const W = loadWeekly();
  eq("decisions are for the next gameweek", W.gw, evNext ? evNext.id : null);
  const plan = rd(path.join(ROOT, "data/plan.json"));
  const sin = rd(path.join(ROOT, "data/solver_in.json"));
  eq("decisions carry the plan's hash", W.hash, plan.hash);
  eq("the plan was solved on this data (export hash)", plan.hash, sin.hash);
  const c = W.classic; const fifteen = c.wildcard15 || [];
  truth("fifteen players", fifteen.length === 15, String(fifteen.length));
  truth("no duplicate", new Set(fifteen).size === fifteen.length);
  const els = fifteen.map((id) => elById.get(id));
  truth("every player exists", els.every(Boolean));
  if (els.every(Boolean)) {
    const by = (t) => els.filter((e) => e.element_type === t).length;
    eq("2 keepers", by(1), 2); eq("5 defenders", by(2), 5); eq("5 midfielders", by(3), 5); eq("3 forwards", by(4), 3);
    const clubs = {}; els.forEach((e) => { clubs[e.team] = (clubs[e.team] || 0) + 1; });
    truth("at most three from a club", Object.values(clubs).every((n) => n <= 3), JSON.stringify(clubs));
    truth("captain is in the fifteen", fifteen.includes(c.captain)); truth("vice is in the fifteen", fifteen.includes(c.vice)); truth("captain and vice differ", c.captain !== c.vice);
    const flagged = els.filter((e) => e.status !== "a" || (e.chance_of_playing_next_round != null && e.chance_of_playing_next_round < 100));
    if (flagged.length) note("flagged in the planned fifteen: " + flagged.map((e) => e.web_name + " (" + e.status + " " + e.chance_of_playing_next_round + "%)").join(", "));
    const cap = elById.get(c.captain); truth("captain is not flagged", cap && cap.status === "a" && (cap.chance_of_playing_next_round == null || cap.chance_of_playing_next_round === 100), cap ? cap.web_name + " " + cap.status + " " + cap.chance_of_playing_next_round : "");
    // the budget: what is sold, at selling prices, plus the bank must cover what is bought at today's prices
    if (curPicks && truth("the fifteen he owns is in the feeds", !!ownPicks)) {
      const own = ownPicks.pk.picks.map((p) => p.element); const sortedTx = keptTx();
      const sellOf = (id) => { const e = elById.get(id); const lastIn = sortedTx.filter((t) => t.element_in === id).pop(); const paid = lastIn ? lastIn.element_in_cost : e.now_cost - e.cost_change_start; return e.now_cost > paid ? paid + Math.floor((e.now_cost - paid) / 2) : e.now_cost; };
      const outs = own.filter((id) => !fifteen.includes(id)), ins = fifteen.filter((id) => !own.includes(id));
      eq("as many in as out", ins.length, outs.length);
      const bankAfter = ownPicks.pk.entry_history.bank + outs.reduce((a, id) => a + sellOf(id), 0) - ins.reduce((a, id) => a + elById.get(id).now_cost, 0);
      truth("the bank is not negative after the moves", bankAfter >= 0, "bank after " + bankAfter / 10);
      if (typeof c.bank_after === "number") eq("bank after, as the block prints it", c.bank_after, bankAfter);
      const moves = (c.transfers || []);
      eq("the listed moves are the difference between the two fifteens", [moves.map((m) => m.out).sort((a, b) => a - b), moves.map((m) => m.in).sort((a, b) => a - b)], [outs.slice().sort((a, b) => a - b), ins.slice().sort((a, b) => a - b)]);
      const chip = c.chip || null; const free = (chip === "freehit" || chip === "wildcard") ? Infinity : D.classic.ftNext;
      const hits = Math.max(0, moves.length - free) * 4;
      eq("hits, from the free transfers the feed gives", c.hits, hits === Infinity ? 0 : hits);
    }
  }
});

group("decisions: the Draft sheet names only players the league's feed lets him sign, and drops only his own", ({ eq, truth, note }) => {
  const W = loadWeekly(); const d = W.draft || {};
  const ownerOf = new Map(dstat.element_status.map((s) => [s.element, s]));
  const mineCodes = new Set(dstat.element_status.filter((s) => myLe && s.owner === myLe.entry_id).map((s) => (delById.get(s.element) || {}).code));
  truth("my roster in the feed is fifteen", mineCodes.size === 15, String(mineCodes.size));
  const claims = d.claims || [];
  let last = Infinity, ordered = true; const gains = [];
  for (const cl of claims) {
    const din = codeToDraft.get(cl.in), dout = codeToDraft.get(cl.out);
    if (!truth("claim in " + cl.in + " is a known player", !!din) || !truth("claim out " + cl.out + " is a known player", !!dout)) continue;
    const sIn = ownerOf.get(din.id);
    truth(din.web_name + " is unowned in the league", sIn && sIn.owner == null, sIn ? "owner " + sIn.owner : "no status row");
    truth(dout.web_name + " is on his roster", mineCodes.has(cl.out));
    eq(din.web_name + " for " + dout.web_name + " is like for like by position", din.element_type, dout.element_type);
    truth(din.web_name + " is not flagged", din.status === "a" && (din.chance_of_playing_next_round == null || din.chance_of_playing_next_round === 100), din.status + " " + din.chance_of_playing_next_round);
    const m = /([+\-−]\d+(?:\.\d+)?) Draft expected points in GW(\d+)/.exec(cl.why || "");
    if (m) { const g = Number(m[1].replace("−", "-")); gains.push(din.web_name + " " + m[1]); truth(din.web_name + " does not lower the coming gameweek", g >= 0, m[1]); if (g > last + 1e-9) ordered = false; last = Math.min(last, g); eq(din.web_name + " gain is for the next gameweek", Number(m[2]), evNext ? evNext.id : null); }
  }
  if (claims.length) note("claims in sheet order with their coming-gameweek gain: " + (gains.join("; ") || "no gain figures printed"));
  if (claims.length > 1 && !ordered) note("the sheet is not in strict order of coming-gameweek gain (a backup may sit behind its first choice by design)");
  const nr = d.next_run && (d.next_run.claims || d.next_run.list) || [];
  if (nr.length) note(nr.length + " next-run claim(s) listed");
  // the eleven
  const xi = d.xi || null;
  if (xi) {
    const ids = [xi.gk].concat(xi.def || [], xi.mid || [], xi.fwd || []);
    truth("eleven players", ids.length === 11, String(ids.length));
    const insAll = new Set(claims.map((c) => c.in));
    for (const code of ids) { const de = codeToDraft.get(code); truth((de ? de.web_name : code) + " is his or a listed signing", mineCodes.has(code) || insAll.has(code)); }
    const types = ids.map((c) => (codeToDraft.get(c) || {}).element_type);
    eq("one keeper", types.filter((t) => t === 1).length, 1);
    truth("3 to 5 defenders", types.filter((t) => t === 2).length >= 3 && types.filter((t) => t === 2).length <= 5);
    truth("2 to 5 midfielders", types.filter((t) => t === 3).length >= 2 && types.filter((t) => t === 3).length <= 5);
    truth("1 to 3 forwards", types.filter((t) => t === 4).length >= 1 && types.filter((t) => t === 4).length <= 3);
    truth("formation label matches", xi.formation === [(xi.def || []).length, (xi.mid || []).length, (xi.fwd || []).length].join("-"), xi.formation);
  }
});

// ---------------------------------------------------------------- 13. the page carries this block and nothing older
group("the built page carries this data and this plan, and Classic and Draft files agree on the clock", ({ eq, truth, note }) => {
  const W = loadWeekly(); const html = fs.readFileSync(path.join(ROOT, "dist/index.html"), "utf8"); const app = fs.readFileSync(path.join(ROOT, "app/FPL_Mission_Control.jsx"), "utf8");
  truth("the page holds the block's time", html.includes(D.asOf), D.asOf);
  truth("the app file holds the block's time", app.includes(D.asOf), D.asOf);
  truth("the page holds the plan's hash", html.includes(W.hash), W.hash);
  const live = rd(path.join(ROOT, "data/live.json"));
  const ageMin = (Date.parse(D.asOf) - Date.parse(live.fetched_at)) / 60000;
  truth("the two snapshots were taken within ten minutes of each other", Math.abs(ageMin) <= 10, r1(ageMin) + " min apart");
  const pre = rd(path.join(ROOT, "data/pre.json"));
  if (pre.hash) eq("precomputed panels carry the plan's hash", pre.hash, W.hash);
  note("block baked " + D.asOf + "; live snapshot " + live.fetched_at);
});

// ---------------------------------------------------------------- verdict
const bad = results.filter((r) => r.fails.length);
console.log("------------------------------------------------------------");
console.log((bad.length ? "XCHECK NOT ALL PASS" : "XCHECK ALL PASS") + " · " + (results.length - bad.length) + "/" + results.length + " groups · " + comparisons + " field comparisons · feeds " + FEEDS);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), root: ROOT, groups: results.map((r) => ({ name: r.name, comparisons: r.n, fails: r.fails, notes: r.notes })), comparisons, pass: !bad.length }, null, 1));
process.exit(bad.length ? 1 : 0);
