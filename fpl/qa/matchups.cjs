#!/usr/bin/env node
/* qa/matchups.cjs — every cup and head-to-head match, week by week, in both games (E-259).

     node qa/matchups.cjs

   The manager's asks of 19 Dec 2026: "Make sure that winning every weekly fpl cup and H2H game as well to maximise points
   scoring", then "Include this as a permanent part of the app and GW by GW objectives". The chain is
     data/fetch_live.cjs buildMatchupFeed → LIVE.matchupFeed (data/validate_live.cjs holds its shape)
       → pipeline/matchups.cjs → PRE.matchups → pipeline/certainty.cjs c-h2h-<league>-<gw> / c-cup-<league>-<gw>
       → pipeline/score_ledger.cjs (settles each once played) and the app (qa/components.cjs MU rules).
   Each stage is held here on its own inputs, every rule with a mutation that bites:
     MU1  the feed builder on synthetic raw rows that carry planted personal names: the rows mapped (results, a cup tie never
          drawn, knockout, average, bye, a name cut by code point), no personal name kept, only the window's opponents that
          no league already carries are read, a failed read is a warning, a listed league whose fixtures were not read whole
          is named unread, and the page reader takes a league's fixtures whole only when its last page says so;
     MU2  the snapshot check on the planted feed (qa/lib_matchups.cjs), and ten malformed feeds each refused for its own rule;
     MU3  the matches: every week of the window with its entry ids, the planted cases (all in the next deadline's week: the
          average, an unread fifteen, a free hit, a knockout, the cup round, an unread league), the chips each opponent still
          holds, the fixtures after, the record (an unread league's W-D-L never counted; a cup in, through, won or out), the
          guards, the Draft half, N3, and data/pre.json's matchups a fresh recompute;
     MU4  the chances: exactly the entries the planted feed implies (qa/lib_matchups.cjs expected(), never a count the calendar
          moves, E-064), each of the given class with its basis, its limits (the tie-break of a cup, a knockout round and a
          league each its own) and the alternative on the outside slope; every other entry drawn exactly as without them;
     MU5  the ledger: each match entry becomes a row that settles on the game's own result (a cup tie or a knockout round
          never at half), and one series never holds both games (N3).
   From GW20, while the chip stop is GW19, no Classic match is chanced: the cases sit in the fixtures after, expected() lists
   none, and each check says so rather than counting what is not there. */
"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const rd = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log("PASS " + name); } else { fail++; console.log("FAIL " + name + (detail ? " — " + detail : "")); } return !!cond; };
const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const clone = (x) => JSON.parse(JSON.stringify(x));

const LIVE = rd("data/live.json"), MC = rd("data/mc_data.json"), PLAN = rd("data/plan.json"), PRE = rd("data/pre.json");
const LM = require("./lib_matchups.cjs");
const MU = require(path.join(ROOT, "pipeline", "matchups.cjs"));
const MCE = require(path.join(ROOT, "src", "mc_engine.js"));
const FL = require(path.join(ROOT, "data", "fetch_live.cjs")), { buildMatchupFeed } = FL;
const SC = require(path.join(ROOT, "data", "scrub.cjs"));
const CERT = require(path.join(ROOT, "pipeline", "certainty.cjs"));
const LED = require(path.join(ROOT, "pipeline", "score_ledger.cjs"));
const Module = require("module");

/* A mutant of one source file, compiled under that file's own name so its relative requires resolve. As qa/certainty.cjs's
   harness holds (1 Dec 2026): an anchor that is not in the source exactly once, or a mutated source that does not load,
   says "mutation not applied" and is never read as a bite; a mutated source that goes red, or throws while the property
   runs, is one. */
function mutant(rel, from, to) {
  const file = path.join(ROOT, rel), src = fs.readFileSync(file, "utf8");
  if (src.split(from).length !== 2) throw new Error("mutation not applied: the anchor is not in " + rel + " exactly once: " + from.slice(0, 60));
  const m = new Module(file + ".mutant", null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  try { m._compile(src.replace(from, () => to), file); } catch (e) { throw new Error("mutation not applied: the mutated " + rel + " did not load (" + String(e && e.message).slice(0, 80) + ")"); }
  return m.exports;
}
const biteOf = async (run) => { try { return (await run()) === false ? "bites" : "the mutated source still passes"; }
  catch (e) { const m = String(e && e.message || e); return /^mutation not applied/.test(m) ? m : "bites"; } };

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "fpl-matchups-"));
const validate = (L) => {
  const f = path.join(TMP, "live_" + Math.random().toString(36).slice(2) + ".json");
  fs.writeFileSync(f, JSON.stringify(L));
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, "data", "validate_live.cjs"), f], { encoding: "utf8" });
  fs.unlinkSync(f);
  const line = (r.stdout || "").split("\n").filter((l) => /matchup feed holds/.test(l))[0] || "";
  return { code: r.status, line, out: r.stdout || "" };
};

(async function main() {
  const cur = LIVE.current_event, nxt = Number.isInteger(LIVE.next_event) ? LIVE.next_event : cur, to = Math.min(38, nxt + 3);
  const ME = LIVE.entry.id;

  // ---------------------------------------------------------------- MU1 · the feed builder
  console.log("--- MU1 · the feed builder on synthetic rows ---");
  const rivalIds = Object.keys(LIVE.rivals).map(Number).sort((a, b) => a - b);
  const RIVAL = rivalIds[0];
  const picksOf = (id, extra) => LIVE.rivals[id].picks.map((p) => Object.assign({ is_vice_captain: false }, p, extra || {}));
  const NAMES = ["Planted Person Alpha", "Planted Person Beta", "Planted Person Gamma", "Planted Person Delta"];
  const row = (id, ev, a, b, more) => Object.assign({ id, event: ev, entry_1_entry: a, entry_2_entry: b, entry_1_name: a === ME ? LIVE.entry.name : "Team " + a,
    entry_2_name: b === ME ? LIVE.entry.name : b === null ? null : "Team " + b, entry_1_player_name: NAMES[id % 4], entry_2_player_name: NAMES[(id + 1) % 4],
    entry_1_points: 0, entry_2_points: 0, entry_1_win: 0, entry_1_draw: 0, entry_1_loss: 0, entry_2_win: 0, entry_2_draw: 0, entry_2_loss: 0,
    is_knockout: false, knockout_name: null, is_bye: false, winner: null, league: 41 }, more || {});
  const LONG = "Y".repeat(79) + "\u{1F600}\u{1F600}";
  /* 19 Dec 2026's second read: the rows planted outside the window sat at min(38, next + k), so from GW35, when the window ends
     at GW38, they landed inside it and their opponents were read. They sit after the window while it has weeks after it, and
     before the last finished week once it has none, never inside it and never on another row's key (event and opponent). */
  const room = 38 - to, late = (k) => (room > 0 ? to + 1 + ((k - 1) % room) : cur - 3 - k);
  const h2hRows = [
    row(1, cur - 2, ME, 501, { entry_1_points: 60, entry_2_points: 50, winner: ME }),
    row(2, cur - 1, 502, ME, { entry_1_points: 40, entry_2_points: 70, entry_2_win: 1 }),
    row(3, cur, ME, 503, { entry_1_points: 55, entry_2_points: 55, entry_1_draw: 1, entry_2_draw: 1 }),
    row(3, cur, ME, 503, { entry_1_points: 55, entry_2_points: 55, entry_1_draw: 1, entry_2_draw: 1 }),     // the same fixture twice
    row(4, cur - 3, ME, 504, { entry_1_points: 41, entry_2_points: 52, winner: 504 }),
    row(5, nxt, ME, 5555),
    row(6, Math.min(to, nxt + 1), ME, null),                                                                   // the league average
    row(7, Math.min(to, nxt + 2), RIVAL, ME),                                                                  // a rival: never read here
    row(8, nxt + 3 <= 38 ? nxt + 3 : nxt, ME, 6666),
    row(9, late(1), ME, 7777),                                                                                 // outside the window
    row(10, Math.min(to, nxt + 1), 801, 802),                                                                  // not his fixture
    row(11, late(2), ME, 9999, { is_knockout: true, knockout_name: "Semi-final" }),
    row(12, late(3), ME, 8888, { entry_2_name: LONG }),
    row(13, late(4), ME, null, { is_bye: true })
  ];
  const cupRows = [
    row(101, cur - 1, ME, 601, { league: 77, entry_1_points: 50, entry_2_points: 50, knockout_name: "Round of 4194304", winner: ME }),
    row(102, cur, 602, ME, { league: 77, entry_1_points: 48, entry_2_points: 48, knockout_name: "Round of 2097152", entry_2_draw: 1 }),
    row(103, nxt, ME, 5556, { league: 77, knockout_name: "Round of 1048576" })
  ];
  const calls = [];
  const get = async (url) => {
    calls.push(url);
    const m = /\/entry\/(\d+)\/(?:event\/(\d+)\/picks|history)\/$/.exec(url);
    if (!m) throw new Error("unexpected request " + url);
    const id = Number(m[1]), ev = m[2] ? Number(m[2]) : null;
    if (id === 5555 && ev === cur) return { active_chip: "freehit", picks: picksOf(rivalIds[1]), entry_history: { points: 70 } };
    if (id === 5555 && ev === cur - 1) return { active_chip: null, picks: picksOf(rivalIds[2]) };
    if (id === 5555 && ev === null) return { current: [{ event: 1, points: 50, event_transfers_cost: 4, rank: 9 }, { event: 2, points: 61, event_transfers_cost: 0 }],
      chips: [{ name: "freehit", event: cur, time: "2026-12-12T10:00:00Z" }], past: [{ season_name: "2025/26", total_points: 2101 }] };
    if (id === 5556 && ev === cur) return { active_chip: null, picks: picksOf(rivalIds[3]) };
    if (id === 5556 && ev === null) throw new Error("HTTP 503");
    if (id === 6666) throw new Error("HTTP 404");
    throw new Error("unexpected request " + url);
  };
  const events = []; for (let g = 1; g <= 38; g++) events.push({ id: g, finished: g <= cur });
  const X = {
    entryId: ME, at: "2026-12-19T09:00:00Z", current_event: cur, next_event: nxt,
    entry: { name: LIVE.entry.name, player_first_name: "Planted", player_last_name: "Manager",
      leagues: { h2h: [{ id: 41, name: "Synthetic \uFFFDH2H League", entry_rank: 3 }, { id: 42, name: "Synthetic Unread League", entry_rank: 1 }], classic: [{ id: 314, name: "Overall", cup_league: 77 }], cup_matches: cupRows,
        cup: { matches: [], status: { qualification_event: 3, qualification_numbers: 9000000, qualification_rank: 1200000, qualification_state: "QUALIFIED" } } } },
    bootstrap: { events, game_settings: { cup_start_event_id: 3, cup_stop_event_id: 34, cup_qualifying_method: "points", cup_type: "knockout" } },
    h2hRaw: { 41: h2hRows }, rivals: LIVE.rivals, get
  };
  const F = await buildMatchupFeed(X);
  const text = JSON.stringify(F);
  const H = F.h2h[0], byId = {}; H.rows.forEach((r) => { byId[r.event + ":" + r.opp] = r; });
  const res = (ev, opp) => (byId[ev + ":" + opp] || {}).result;
  ok("MU1-the-feed-is-the-shape-the-snapshot-holds",
    Object.keys(F).sort().join(",") === "at,cupStatus,cups,event,h2h,me,opponents,requests,warnings,window" && F.event === cur && F.me.entry === ME && F.me.team === LIVE.entry.name &&
      F.window.from === nxt && F.window.to === to && H.rows.every((r) => Object.keys(r).sort().join(",") === "bye,done,event,ko,koName,mine,opp,result,team,theirs"),
    Object.keys(F).sort().join(",") + " · window " + JSON.stringify(F.window));
  ok("MU1-results-are-read-from-the-winner-or-the-side's-flags-a-duplicate-fixture-once-and-a-row-not-his-never",
    res(cur - 2, 501) === "W" && res(cur - 1, 502) === "W" && res(cur, 503) === "D" && res(cur - 3, 504) === "L" &&
      H.rows.filter((r) => r.event === cur && r.opp === 503).length === 1 && !H.rows.some((r) => r.opp === 801 || r.opp === 802) &&
      byId[(cur - 1) + ":502"].mine === 70 && byId[(cur - 1) + ":502"].theirs === 40,
    H.rows.map((r) => r.event + ":" + r.opp + ":" + r.result).join(" "));
  const avg = byId[Math.min(to, nxt + 1) + ":null"], bye = H.rows.find((r) => r.bye), ko = H.rows.find((r) => r.opp === 9999), lng = H.rows.find((r) => r.opp === 8888);
  ok("MU1-the-league-average-a-bye-and-a-knockout-are-each-what-the-game-says",
    !!avg && avg.team === null && avg.bye === false && !avg.done && !!bye && bye.opp === null && bye.team === null && !!ko && ko.ko === true && ko.koName === "Semi-final" &&
      H.rows.filter((r) => !r.ko).every((r) => r.koName === null), JSON.stringify([avg, bye, ko]).slice(0, 300));
  const cps = Array.from(lng ? lng.team : "");
  ok("MU1-a-name-is-cut-at-80-characters-by-code-point-and-the-feed's-U+FFFD-marks-are-dropped",
    !!lng && cps.length === 80 && cps[79] === "\u{1F600}" && !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(lng.team) && H.name === "Synthetic H2H League" && text.indexOf("\uFFFD") < 0,
    lng ? cps.length + " code points, last «" + cps[79] + "», league «" + H.name + "»" : "the long row is missing");
  const C = F.cups[0], cBy = {}; (C ? C.rows : []).forEach((r) => { cBy[r.event] = r; });
  ok("MU1-the-cup-is-tied-to-its-classic-league-a-level-tie-with-a-winner-is-won-and-a-draw-flag-is-never-a-draw",
    !!C && C.league === 77 && C.classic === 314 && C.name === "Overall" && cBy[cur - 1].result === "W" && cBy[cur].result === null && cBy[cur].done === true &&
      cBy[nxt].round === "Round of 1048576" && cBy[nxt].done === false && C.rows.every((r) => Object.keys(r).sort().join(",") === "bye,done,event,mine,opp,result,round,team,theirs") &&
      F.cupStatus.start === 3 && F.cupStatus.qualification_state === "QUALIFIED",
    C ? C.rows.map((r) => r.event + ":" + r.result).join(" ") : "no cup");
  const seenNames = NAMES.concat(["Planted", "Manager\""]).filter((n) => text.indexOf(n) >= 0);
  const keyHit = (o) => JSON.stringify(o).match(/"([A-Za-z0-9_$]+)"\s*:/g) || [];
  const namedKeys = keyHit(F).filter((k) => SC.NAME_KEY_RE.test(k.slice(1, k.indexOf('"', 1))));
  ok("MU1-no-personal-name-or-personal-name-key-survives-the-builder", seenNames.length === 0 && namedKeys.length === 0,
    (seenNames.length ? "names " + seenNames.join(", ") : "") + (namedKeys.length ? " keys " + namedKeys.join(",") : ""));
  // the mutation: a builder that copied the raw row whole would carry the planted names under prefixed keys; both checks see it
  const leaky = clone(F); leaky.h2h[0].rows[0].entry_2_player_name = NAMES[1];
  const leakKeys = keyHit(leaky).filter((k) => SC.NAME_KEY_RE.test(k.slice(1, k.indexOf('"', 1))));
  ok("MU1-mutation-a-row-copied-whole-is-caught-by-the-key-and-the-value-checks-and-the-scrubber-drops-it",
    leakKeys.length === 1 && JSON.stringify(leaky).indexOf(NAMES[1]) >= 0 && JSON.stringify(SC.scrubNames(leaky)).indexOf(NAMES[1]) < 0, leakKeys.join(","));
  const opIds = Object.keys(F.opponents).sort().join(",");
  const asked = (id) => calls.some((u) => u.indexOf("/entry/" + id + "/") >= 0);
  ok("MU1-only-the-window's-opponents-no-league-carries-are-read-a-failed-read-is-a-warning-and-every-request-is-counted",
    opIds === "5555,5556" && !asked(RIVAL) && !asked(7777) && !asked(501) && asked(6666) && F.warnings.some((w) => /6666/.test(w) && /404/.test(w)) &&
      F.warnings.some((w) => /5556 history/.test(w)) && F.requests === calls.length && !Object.prototype.hasOwnProperty.call(F.opponents, "6666"),
    "opponents " + opIds + " · requests " + F.requests + "/" + calls.length + " · warnings " + F.warnings.join(" | "));
  const FH = F.opponents["5555"] || {}, O2 = F.opponents["5556"] || {};
  const pickKeys = (ps) => Array.isArray(ps) && ps.length === 15 && ps.every((p) => Object.keys(p).sort().join(",") === "element,is_captain,multiplier,position");
  ok("MU1-an-opponent-back-from-a-free-hit-carries-the-fifteen-before-it-and-each-record-is-a-rival's-shape",
    FH.active_chip === "freehit" && FH.prevEvent === cur - 1 && pickKeys(FH.picks) && pickKeys(FH.prevPicks) &&
      FH.prevPicks.map((p) => p.element).join() === LIVE.rivals[rivalIds[2]].picks.map((p) => p.element).join() &&
      JSON.stringify(FH.chips) === JSON.stringify([{ name: "freehit", event: cur }]) && JSON.stringify(FH.gws) === "[[1,50,4],[2,61,0]]" &&
      O2.active_chip === null && pickKeys(O2.picks) && O2.prevPicks === undefined && O2.gws === undefined && O2.chips === undefined,
    JSON.stringify({ fh: Object.keys(FH), o2: Object.keys(O2) }));
  // and the builder's own output passes the snapshot check when it stands in a snapshot (the committed one, its feed replaced)
  const LX = clone(LIVE); LX.matchupFeed = F;
  const vx = validate(LX);
  ok("MU1-the-builder's-output-passes-the-snapshot-check", vx.code === 0 && /^PASS/.test(vx.line), vx.line || vx.out.split("\n").filter((l) => /^FAIL/.test(l)).join(" | "));
  // a listed league whose fixtures were not read whole (a page failed, or it ran past the page cap): named unread, with no rows
  // and a warning, never a league of no matches (19 Dec 2026's review: one failed read printed "0 won, 0 drawn, 0 lost" and
  // dropped the league's matches from every week without a word)
  const unreadOf = (FF) => (FF && Array.isArray(FF.h2h) ? FF.h2h.find((l) => l.id === 42) : null);
  const unreadOk = (FF) => { const U = unreadOf(FF); return !!U && Object.keys(U).sort().join(",") === "id,name,rows,why" && U.rows.length === 0 && U.why === "its fixtures could not be read in this refresh" &&
    U.name === "Synthetic Unread League" && FF.warnings.indexOf("head-to-head league 42: its fixtures were not read whole") >= 0 && FF.h2h.length === 2; };
  ok("MU1-a-listed-league-whose-fixtures-were-not-read-whole-is-named-unread-with-no-rows-and-a-warning", unreadOk(F), JSON.stringify(unreadOf(F)));
  const biteU = await biteOf(async () => unreadOk(await mutant("data/fetch_live.cjs", "if (!Array.isArray(raw)) { warnings.push(", "if (false) { warnings.push(").buildMatchupFeed(X)));
  ok("MU1-mutation-the-builder-before-the-fix-an-unread-league-with-no-why-and-no-warning-is-caught", biteU === "bites", biteU);
  // the page reader the refresh uses for those fixtures: whole only when the last page read says there is no next one; past the
  // cap of three pages it is not whole, and a page that cannot be read rejects (the refresh then keeps none of the league's rows)
  const pager = (hasNext, readable) => { const asked = []; return { asked, get: async (mp) => { asked.push(mp); if (mp > readable) throw new Error("HTTP 503 on page " + mp);
    return { results: [{ id: mp, event: mp }], has_next: hasNext(mp) }; } }; };
  const pagesOk = async (F0) => {
    const a = pager((mp) => mp < 2, 9), A = await F0.readFixturePages(a.get, 3), b = pager(() => true, 9), B2 = await F0.readFixturePages(b.get, 3);
    const seen = []; await F0.readFixturePages(pager((mp) => mp < 2, 9).get, 3, (r) => seen.push(r.map((x) => x.id).join()));
    let rej = ""; try { await F0.readFixturePages(pager(() => true, 1).get, 3); } catch (e) { rej = String(e && e.message); }
    return A.whole === true && A.rows.map((x) => x.id).join() === "1,2" && a.asked.join() === "1,2" && B2.whole === false && B2.rows.length === 3 && b.asked.join() === "1,2,3" &&
      seen.join("|") === "1|2" && /HTTP 503 on page 2/.test(rej); };
  ok("MU1-a-league's-fixtures-are-whole-only-when-the-last-page-read-says-there-is-no-next-one-and-an-unreadable-page-rejects", await pagesOk(FL), "");
  const biteP = await biteOf(() => pagesOk(mutant("data/fetch_live.cjs", "if (mp >= maxPages) return { rows, whole: false };", "if (mp >= maxPages) return { rows, whole: true };")));
  ok("MU1-mutation-a-league-cut-at-the-page-cap-taken-as-whole-is-caught", biteP === "bites", biteP);

  // ---------------------------------------------------------------- MU2 · the snapshot check
  console.log("--- MU2 · the snapshot check on the planted feed ---");
  const PL = LM.plantLive(LIVE), PF = PL.matchupFeed;
  const v0 = validate(PL);
  ok("MU2-the-planted-feed-passes-the-snapshot-check", v0.code === 0 && /^PASS/.test(v0.line), v0.line || v0.out.split("\n").filter((l) => /^FAIL/.test(l)).join(" | "));
  const failedFeed = clone(LIVE); failedFeed.matchupFeed = { at: LIVE.fetched_at, why: "HTTP 503 on the league's fixtures" };
  const vf = validate(failedFeed);
  ok("MU2-a-failed-feed-of-its-time-and-reason-alone-passes", vf.code === 0 && /^PASS/.test(vf.line), vf.line);
  // each refused for the rule it breaks, read off the check's own line ("wrong: <rule>; <rule>"), so a mutation refused for some
  // other reason, or one the calendar turns legal (19 Dec 2026's review: a window mutation that was a legal feed at GW36), fails
  const wrongOf = (v) => { const m = / — wrong: (.*)$/.exec(v.line); return m ? m[1].split("; ") : []; };
  const said = (rule) => (v) => v.code !== 0 && /^FAIL/.test(v.line) && wrongOf(v).indexOf(rule) >= 0;
  const rivalInWin = (PF.h2h.flatMap((l) => l.rows).concat(PF.cups.flatMap((c) => c.rows)).find((r) => r.event >= PF.window.from && r.event <= PF.window.to && Number.isInteger(r.opp) && !!PL.rivals[String(r.opp)]) || {}).opp;
  const MUT = [
    ["an extra key on a row", (L) => { L.matchupFeed.h2h[0].rows[0].note = "x"; }, said("head-to-head rows")],
    ["a prefixed personal-name key on a row", (L) => { L.matchupFeed.h2h[0].rows[0].entry_2_player_name = "Planted Person"; },
      (v) => v.code !== 0 && /^FAIL/.test(v.line) && /^FAIL no personal-name key anywhere in the snapshot/m.test(v.out)],
    ["an opponent the leagues already carry, with a fixture in the window", (L) => { L.matchupFeed.opponents[String(rivalInWin)] = clone(L.rivals[String(rivalInWin)]); }, said("no opponent is already a rival")],
    ["an opponent with no fixture in the window", (L) => { L.matchupFeed.opponents["990000999"] = clone(L.matchupFeed.opponents[String(LM.PLANT.FH_OPP)]); }, said("every opponent plays the entry inside the window")],
    ["a feed of another gameweek", (L) => { L.matchupFeed.event = cur - 1; }, said("event")],
    ["a window one week wider than three weeks on", (L) => { L.matchupFeed.window.to += 1; }, said("window")],
    ["a drawn cup tie", (L) => { L.matchupFeed.cups[0].rows[0].result = "D"; }, said("cup rows")],
    ["an unread league that carries rows", (L) => { L.matchupFeed.h2h.find((l) => l.why).rows = [clone(L.matchupFeed.h2h[0].rows[0])]; }, said("head-to-head rows")],
    ["an unread league with an empty why", (L) => { L.matchupFeed.h2h.find((l) => l.why).why = ""; }, said("head-to-head rows")],
    ["a failed feed that carries data", (L) => { L.matchupFeed = { at: L.fetched_at, why: "x", h2h: [] }; }, (v) => v.code !== 0 && /^FAIL .* — failed: x$/.test(v.line)]
  ];
  const caught = MUT.map((m) => { const L = clone(PL); m[1](L); const v = validate(L); return { what: m[0], ok: m[2](v), got: v.line.replace(/^.* — /, "") }; });
  ok("MU2-each-of-ten-malformed-feeds-is-refused-for-its-own-rule", caught.length === 10 && caught.every((c) => c.ok),
    caught.filter((c) => !c.ok).map((c) => c.what + " (" + c.got + ")").join("; ") || caught.length + " refused, each by its rule");

  // ---------------------------------------------------------------- MU3 · the matches
  console.log("--- MU3 · the matches, week by week ---");
  const E = MCE.create(MC);
  const R = MU.matchups(E, MC, PL), CL = R.classic, DR = R.draft;
  const horizon = E.CFG.classicEnd, lastW = Math.min(horizon, to);
  // the entries the planted feed implies by the rule (qa/lib_matchups.cjs expected()), and whether the next deadline's week is
  // chanced at all: from GW20, while the chip stop is GW19, it is not, and every case sits in the fixtures after
  const EX = LM.expected(PF, horizon), chancedWeek = nxt <= lastW;
  const planted = (g) => PF.h2h.map((l) => ({ kind: "h2h", l })).concat(PF.cups.map((c) => ({ kind: "cup", l: c }))).flatMap((x) => x.l.rows.filter((r) => r.event === g).map((r) => ({ kind: x.kind, r, l: x.l })));
  const wkBad = [];
  for (let g = nxt; g <= lastW; g++) {
    const w = CL.weeks.find((x) => x.gw === g), P = planted(g);
    if (!P.length) { if (w) wkBad.push("GW" + g + " listed with no fixture"); continue; }
    if (!w || w.matches.length !== P.length) { wkBad.push("GW" + g + " " + (w ? w.matches.length : 0) + " of " + P.length); continue; }
    P.forEach((p, i) => { const m = w.matches[i], id = p.kind === "cup" ? p.l.league : p.l.id;
      if (m.kind !== p.kind || m.league.id !== id || (p.r.opp === null ? !m.opp.average : m.opp.entry !== p.r.opp)) wkBad.push("GW" + g + " match " + i);
      const want = p.r.opp === null || p.r.opp === LM.PLANT.UNREAD_OPP ? null : (p.kind === "cup" ? "c-cup-" : "c-h2h-") + id + "-" + g;
      if (m.entry !== want) wkBad.push("GW" + g + " entry " + m.entry + " not " + want); });
  }
  ok("MU3-every-week-of-the-window-lists-every-fixture-with-its-entry-id", CL.ok === true && CL.game === "classic" && wkBad.length === 0 && (chancedWeek ? CL.weeks.length > 0 : CL.weeks.length === 0) &&
      CL.weeks.every((w) => w.gw >= nxt && w.gw <= lastW) && CL.weeks.map((w) => w.gw).join() === EX.weeks.join(),
    (CL.ok ? "" : "not built: " + CL.why + " · ") + (wkBad.join("; ") || CL.weeks.map((w) => "GW" + w.gw + " " + w.matches.length).join(", ")));
  const all = CL.weeks.flatMap((w) => w.matches.map((m) => Object.assign({ gw: w.gw }, m)));
  // every planted case is in the next deadline's week, so each is chanced (or not) by its own rule in any week of the season
  const at0 = ((CL.weeks.find((w) => w.gw === nxt) || {}).matches) || [], lat0 = ((CL.later.find((w) => w.gw === nxt) || {}).matches) || [];
  const av = at0.find((m) => m.opp.average), un = at0.find((m) => m.opp.entry === LM.PLANT.UNREAD_OPP), fh = at0.find((m) => m.opp.entry === LM.PLANT.FH_OPP);
  const koM = at0.find((m) => m.round === LM.PLANT.KO_NAME), cupM = at0.find((m) => m.kind === "cup");
  const FHrec = PF.opponents[String(LM.PLANT.FH_OPP)];
  ok("MU3-the-planted-cases-the-average-an-unread-fifteen-a-free-hit-a-knockout-and-the-cup-round-are-each-what-they-are-in-the-next-deadline's-week",
    chancedWeek ? (at0.length === 5 && !!av && av.entry === null && /average/.test(av.why) && !!un && un.entry === null && un.why === "their fifteen was not read" &&
      !!fh && !!fh.held && fh.held.reverted === true && fh.held.event === cur - 1 && fh.held.fifteen.join() === FHrec.prevPicks.map((p) => p.element).join() && fh.entry === "c-h2h-" + PF.h2h[0].id + "-" + nxt &&
      !!koM && koM.kind === "h2h" && koM.entry === "c-h2h-" + PF.h2h[1].id + "-" + nxt && !!cupM && cupM.round === LM.PLANT.ROUND_NEXT && cupM.league.classic === 314 && cupM.entry === "c-cup-" + LM.PLANT.CUP_LEAGUE + "-" + nxt)
      : (CL.weeks.length === 0 && lat0.length === 5 && lat0.some((m) => m.opp.average) && lat0.some((m) => m.opp.entry === LM.PLANT.UNREAD_OPP) && lat0.some((m) => m.opp.entry === LM.PLANT.FH_OPP) &&
        lat0.some((m) => m.kind === "cup") && lat0.every((m) => m.entry === undefined)),
    chancedWeek ? JSON.stringify({ n: at0.length, av: av && av.why, un: un && un.why, fh: fh && fh.held && { ev: fh.held.event, rev: fh.held.reverted }, ko: koM && koM.entry, cup: cupM && cupM.round })
      : "GW" + nxt + " is past the chip stop (GW" + horizon + "): " + lat0.length + " cases in the fixtures after, none chanced");
  // a league whose fixtures were not read: named in unread with its why, its W-D-L never counted from rows it does not have, and
  // no week lists it (19 Dec 2026's review: such a league printed "0 won, 0 drawn, 0 lost" and its matches went missing unsaid)
  const unreadHeld = (C) => { const u = (C.unread || []).find((x) => x.league.id === LM.PLANT.NOREAD_LEAGUE), r = C.record.find((x) => x.kind === "h2h" && x.league.id === LM.PLANT.NOREAD_LEAGUE);
    return C.ok === true && (C.unread || []).length === 1 && !!u && u.kind === "h2h" && u.why === LM.PLANT.NOREAD_WHY && !!r && r.unread === true && r.w === null && r.d === null && r.l === null &&
      r.results.length === 0 && C.weeks.concat(C.later).every((w) => w.matches.every((m) => m.league.id !== LM.PLANT.NOREAD_LEAGUE)) &&
      C.record.filter((x) => x.kind === "h2h" && x.league.id !== LM.PLANT.NOREAD_LEAGUE).every((x) => x.unread === false); };
  ok("MU3-a-league-whose-fixtures-were-not-read-is-named-unread-its-W-D-L-never-counted-and-no-week-lists-it", unreadHeld(CL),
    JSON.stringify({ unread: CL.unread, record: CL.record.find((x) => x.league.id === LM.PLANT.NOREAD_LEAGUE) }));
  const biteN = await biteOf(() => unreadHeld(mutant("pipeline/matchups.cjs", "n = (k) => (L.why ? null : done.filter((r) => r.result === k).length);", "n = (k) => done.filter((r) => r.result === k).length;").matchups(E, MC, PL).classic));
  ok("MU3-mutation-an-unread-league's-W-D-L-counted-from-no-rows-is-caught", biteN === "bites", biteN);
  /* 19 Dec 2026's second read: the plant gives the unread league no rows, so "no week lists it" above held whatever the pipeline
     did, and the snapshot check (MU2) was the only guard. Here its rows are planted (another league's, the snapshot check left
     out): the pipeline itself uses none of them. */
  const PLr = clone(PL), Lr = PLr.matchupFeed.h2h.find((x) => x.id === LM.PLANT.NOREAD_LEAGUE), donor = PLr.matchupFeed.h2h.find((x) => x.id !== LM.PLANT.NOREAD_LEAGUE && x.rows.length > 0);
  if (Lr && donor) Lr.rows = clone(donor.rows);
  const unreadDropped = (MUx) => !!Lr && !!donor && Lr.rows.length > 0 && unreadHeld(MUx.matchups(MCE.create(MC), MC, PLr).classic);
  ok("MU3-an-unread-league's-rows-are-never-used-even-where-the-feed-carries-them", unreadDropped(MU), Lr && donor ? Lr.rows.length + " rows planted on the unread league" : "no league to plant from");
  const biteR = await biteOf(() => unreadDropped(mutant("pipeline/matchups.cjs", "rows: !why && Array.isArray(l.rows) ? l.rows : [], why }; })", "rows: Array.isArray(l.rows) ? l.rows : [], why }; })")));
  ok("MU3-mutation-an-unread-league's-rows-listed-is-caught", biteR === "bites", biteR);
  // chips: the set the week belongs to, only chips played up to the feed's own gameweek
  const chipBad = [];
  all.filter((m) => m.held).forEach((m) => {
    const Rr = PF.opponents[String(m.opp.entry)] || PL.rivals[String(m.opp.entry)], set = m.gw <= 19 ? [1, 19] : [20, 38];
    const used = Rr.chips.filter((c) => c.event >= set[0] && c.event <= set[1] && c.event <= cur).map((c) => c.name);
    const want = ["wildcard", "freehit", "bboost", "3xc"].filter((c) => used.indexOf(c) < 0);
    if (JSON.stringify(m.chipsLeft) !== JSON.stringify(want)) chipBad.push("GW" + m.gw + " v " + m.opp.entry + ": " + JSON.stringify(m.chipsLeft) + " not " + JSON.stringify(want));
  });
  const Rc = { chips: [{ name: "bboost", event: cur + 1 }, { name: "wildcard", event: 2 }] };
  const upToBites = JSON.stringify(MU.chipsLeft(Rc, nxt, cur)) !== JSON.stringify(MU.chipsLeft(Rc, nxt)) && MU.chipsLeft(Rc, nxt, cur).indexOf("bboost") >= 0 && MU.chipsLeft({}, nxt, cur) === null;
  ok("MU3-the-chips-each-opponent-still-holds-are-of-the-week's-set-counted-to-the-feed's-own-gameweek", chipBad.length === 0 && upToBites,
    (chipBad.join("; ") || all.filter((m) => m.held).length + " held matches") + "; a chip played after the feed's gameweek counts only without the bound: " + upToBites);
  const laterOk = CL.later.length > 0 && CL.later.every((w) => w.gw > lastW && w.gw <= 38) && CL.later.map((w) => w.gw).join() === Array.from({ length: 38 - lastW }, (_, i) => lastW + 1 + i).filter((g) => g >= nxt && planted(g).length).join();
  ok("MU3-the-fixtures-after-the-window-run-to-GW38-with-opponents-only", laterOk && CL.later.every((w) => w.matches.every((m) => m.entry === undefined && isO(m.opp))),
    CL.later.length + " weeks, GW" + (CL.later[0] || {}).gw + " to GW" + (CL.later[CL.later.length - 1] || {}).gw);
  const FFH = (LIVE.forecastFeed && LIVE.forecastFeed.h2h) || [];
  const recBad = [];
  CL.record.filter((r) => r.kind === "h2h").forEach((r) => {
    const T = FFH.find((x) => x.id === r.league.id), my = T && T.standings.find((s) => s.entry === ME);
    // the size only from a table read whole, by the fetcher's tag or, without one, from its rows and its why (19 Dec 2026's third read:
    // this line still wanted the size from a table with its own why, and went red on the right pipeline)
    const tagT = T && ["whole", "part", "none"].indexOf(T.table) >= 0 ? T.table : null, tbl = !T ? "none" : tagT || (!T.standings.length ? "none" : T.why ? "part" : "whole");
    if (T && my && (r.rank !== my.rank || r.table !== tbl || r.of !== (tbl === "whole" ? T.standings.length : null) || r.pts !== my.total || r.w !== my.matches_won || r.d !== my.matches_drawn || r.l !== my.matches_lost)) recBad.push(r.league.name + " table");
    const L = PF.h2h.find((x) => x.id === r.league.id), done = L.rows.filter((x) => x.done && x.result).slice(-MU.RECENT);
    if (r.results.map((x) => x.gw + x.result).join() !== done.map((x) => x.event + x.result).join()) recBad.push(r.league.name + " results");
  });
  const cupRec = CL.record.find((r) => r.kind === "cup");
  ok("MU3-each-league's-record-is-the-table's-own-place-points-and-W-D-L-and-its-last-results-and-the-cup-says-it-is-in",
    recBad.length === 0 && CL.record.filter((r) => r.kind === "h2h").length === PF.h2h.length && !!cupRec && cupRec.status === "in",
    recBad.join("; ") || CL.record.map((r) => (r.league.name || r.kind) + " " + (r.kind === "cup" ? r.status : r.rank + "/" + r.of)).join(" · "));
  /* The table behind each record (19 Dec 2026's second and third reads), on a table planted here for the plant's first league (the
     snapshot's own, or the plant's own when the snapshot carries fewer than two), so no state of the real feed (a failure, one league,
     a table with its own why) can turn the check red. Read whole, the place is "of" its size; in part the size is never counted and
     the place is kept only where his row was read; not read at all (the first page failed, or the feed failed), neither. The
     fetcher's tag says which (a fixture page that failed after the whole table leaves a table read whole, though the league carries a
     why); a feed without it reads part from a why and none from no rows. W-D-L without his row is counted from the league's finished
     fixtures, planted as two wins and a draw, so a count that swaps wins and losses is seen. */
  const L0 = PF.h2h[0], RAWS = [["W", 70, 52], ["W", 61, 58], ["D", 50, 50]];
  const tablePlant = (T0) => { const P = clone(PL), Lp = P.matchupFeed.h2h.find((x) => x.id === L0.id);
    Lp.rows.filter((x) => x.done && x.result).forEach((x, i) => { const R0 = RAWS[i % RAWS.length]; Object.assign(x, { result: R0[0], mine: R0[1], theirs: R0[2] }); });
    P.forecastFeed = T0 === null ? { at: PL.fetched_at, why: "planted failure" }
      : { at: PL.fetched_at, events: [], h2h: [Object.assign({ id: L0.id, name: L0.name, start: 1, ko: null, mine: [] }, T0)], overall: null, warnings: [] };
    return P; };
  const ROWS = Array.from({ length: 8 }, (_, i) => ({ entry: i === 2 ? ME : 990000301 + i, entry_name: "Planted Table " + i, rank: i + 1, total: 40 - 3 * i, points_for: 600 - 10 * i,
    matches_played: 15, matches_won: 9 - i, matches_drawn: 2, matches_lost: 4 + i }));
  const ROWS_NO_ME = ROWS.filter((r) => r.entry !== ME), MYROW = ROWS.find((r) => r.entry === ME), WDL = { w: 2, d: 1, l: 0 };
  const recOf = (MUx, P) => (MUx.matchups(MCE.create(MC), MC, P).classic.record || []).find((r) => r.kind === "h2h" && r.league.id === L0.id) || null;
  const TCASES = [
    // [what, the planted table (null: the feed failed), the reading, the size, his place from his row]
    ["read whole", { standings: ROWS }, "whole", ROWS.length, true],
    ["read whole and tagged, then a fixture page failed", { standings: ROWS, table: "whole", why: "HTTP 503" }, "whole", ROWS.length, true],
    ["in part with his row, untagged with its why", { standings: ROWS, why: "HTTP 503" }, "part", null, true],
    ["in part, tagged", { standings: ROWS, table: "part", why: "stopped at ten pages of its table" }, "part", null, true],
    ["in part without his row", { standings: ROWS_NO_ME, why: "stopped at ten pages of its table" }, "part", null, false],
    ["not read, the first page failed, untagged", { standings: [], why: "HTTP 503" }, "none", null, false],
    ["not read, tagged", { standings: [], table: "none", why: "HTTP 503" }, "none", null, false],
    ["the feed failed", null, "none", null, false]
  ];
  const tableBad = (MUx) => TCASES.map(([what, T0, table, of, fromRow]) => {
    const r = recOf(MUx, tablePlant(T0)); if (!r) return what + ": no record";
    const want = fromRow ? { rank: MYROW.rank, of, table, w: MYROW.matches_won, d: MYROW.matches_drawn, l: MYROW.matches_lost, fromTable: true }
      : { rank: null, of: null, table, w: WDL.w, d: WDL.d, l: WDL.l, fromTable: false };
    const got = { rank: r.rank, of: r.of, table: r.table, w: r.w, d: r.d, l: r.l, fromTable: r.fromTable };
    return JSON.stringify(got) === JSON.stringify(want) ? null : what + ": " + JSON.stringify(got) + " not " + JSON.stringify(want); }).filter(Boolean);
  const tableHeld = (MUx) => !!L0 && L0.rows.filter((x) => x.done && x.result).length === RAWS.length && tableBad(MUx).length === 0;
  ok("MU3-a-table-read-whole-in-part-or-not-at-all-gives-the-size-only-when-whole-and-W-D-L-without-his-row-from-the-fixtures", tableHeld(MU),
    tableBad(MU).join("; ") || TCASES.length + " tables planted on league " + (L0 && L0.id) + ", each read as its tag or its rows say");
  const biteTb = await biteOf(() => tableHeld(mutant("pipeline/matchups.cjs", 'of: table === "whole" && S.length ? S.length : null, table,', "of: S.length || null, table,")));
  const biteW = await biteOf(() => tableHeld(mutant("pipeline/matchups.cjs", "n = (k) => (L.why ? null : done.filter((r) => r.result === k).length);", "n = (k) => null;")));
  const biteSw = await biteOf(() => tableHeld(mutant("pipeline/matchups.cjs", ': n("W"), d:', ': n("L"), d:')));
  const biteTag = await biteOf(() => tableHeld(mutant("pipeline/matchups.cjs", 'const table = !T ? "none" : tag || (!S0.length ? "none" : typeof T.why === "string" && T.why ? "part" : "whole");',
    'const table = !T ? "none" : typeof T.why === "string" && T.why ? "part" : "whole";')));
  ok("MU3-mutation-a-size-from-a-table-read-in-part-W-D-L-never-counted-wins-counted-as-losses-or-the-tag-ignored-is-caught",
    biteTb === "bites" && biteW === "bites" && biteSw === "bites" && biteTag === "bites", [biteTb, biteW, biteSw, biteTag].join(" · "));
  // the validator holds the tag (19 Dec 2026's third read): whole, part with its why, or none with no rows; anything else is refused
  const fcLine = (v) => v.out.split("\n").filter((l) => /forecast feed holds entry ids/.test(l))[0] || "";
  const tagChecks = [
    ["tagged none with rows", { standings: ROWS, table: "none", why: "HTTP 503" }, false],
    ["tagged part without a why", { standings: ROWS, table: "part" }, false],
    ["tagged with another word", { standings: ROWS, table: "most" }, false],
    ["tagged whole, a fixture page failed", { standings: ROWS, table: "whole", why: "HTTP 503" }, true],
    ["tagged part with its why", { standings: ROWS, table: "part", why: "stopped at ten pages of its table" }, true],
    ["tagged none with no rows", { standings: [], table: "none", why: "HTTP 503" }, true],
    ["untagged", { standings: ROWS }, true],
    ["tagged part with no rows", { standings: [], table: "part", why: "stopped at ten pages of its table" }, false],
    // each value (19 Dec 2026's fifth read: the keys alone passed a row whose entry was 0 and a fixture of his against himself)
    ["a table row whose entry is 0", { standings: ROWS.concat([Object.assign({}, ROWS[0], { entry: 0, rank: 9 })]) }, false],
    ["the league average's row, entry null", { standings: ROWS.concat([Object.assign({}, ROWS[0], { entry: null, entry_name: "AVERAGE", rank: 9 })]) }, true],
    ["his own entry as his opponent", { standings: ROWS, mine: [{ event: 16, opp: ME, bye: false, ko: false }] }, false],
    ["an opponent of 0", { standings: ROWS, mine: [{ event: 16, opp: 0, bye: false, ko: false }] }, false],
    ["a fixture in GW39", { standings: ROWS, mine: [{ event: 39, opp: 990000601, bye: false, ko: false }] }, false],
    ["a flag that is not true or false", { standings: ROWS, mine: [{ event: 16, opp: 990000601, bye: 0, ko: false }] }, false],
    ["the league average and a bye as his opponents", { standings: ROWS, mine: [{ event: 17, opp: null, bye: false, ko: false }, { event: 37, opp: null, bye: true, ko: true }] }, true],
    // 19 Dec 2026's sixth read: three of the rules above were held by no case
    ["a knockout flag of 1", { standings: ROWS, mine: [{ event: 16, opp: 990000601, bye: false, ko: 1 }] }, false],
    ["a fixture in GW0", { standings: ROWS, mine: [{ event: 0, opp: 990000601, bye: false, ko: false }] }, false],
    ["a fixture in GW16.5", { standings: ROWS, mine: [{ event: 16.5, opp: 990000601, bye: false, ko: false }] }, false],
    ["an opponent of -5", { standings: ROWS, mine: [{ event: 16, opp: -5, bye: false, ko: false }] }, false],
    ["a table row whose entry is text", { standings: ROWS.concat([Object.assign({}, ROWS[0], { entry: "990000777", rank: 9 })]) }, false]
  ].map(([what, T0, good]) => { const l = fcLine(validate(tablePlant(T0))); return { what, ok: good ? /^PASS/.test(l) : /^FAIL/.test(l), l }; });
  ok("MU3-the-validator-holds-a-forecast-table's-tag-and-each-row's-entry-and-each-fixture's-gameweek-opponent-and-flags", tagChecks.every((c) => c.ok),
    tagChecks.filter((c) => !c.ok).map((c) => c.what + " («" + c.l.slice(0, 70) + "»)").join("; ") || tagChecks.length + " cases, each passed or refused by its rule");
  /* The forecast feed's head-to-head league read (data/fetch_live.cjs readH2hLeague, lifted out of the refresh on 19 Dec 2026's fourth
     read so the tag the refresh writes is run here): each state the refresh can meet, with the tag, the why and the fixtures it keeps for
     the matchup feed (only when every fixture page was read), and the snapshot check passing what it writes. The stub serves the API's
     own shapes (19 Dec 2026's fifth read: it served only the fields kept, his fixtures always as entry 1 and the league's fields at their
     fallbacks, so a wrong mapping passed every check): a table row carries every field the API sends, a manager's name among them; the
     first table page holds his row and the league average's (entry null), with the league's knockout rounds and first gameweek; the first
     fixture page holds his match as entry 1, as entry 2, against the league average, a knockout tie, a bye and a row with no gameweek,
     both managers named, and each later page one match. Each fixture kept is held to its gameweek, opponent and flags; each row to the
     nine fields kept and to their values as served, the place, the last place and the sort order planted apart (19 Dec 2026's sixth
     read: the rows were held by their keys alone, so a value read from the wrong field passed); the league's fields to the first page
     or, where it is not read, to the caller's first gameweek (3, not the fetcher's fallback of 1), one state serving no knockout rounds;
     and a table of exactly ten pages and fixtures of exactly three pages are read whole. */
  const H2H_NAME = "Planted Personal Name", TEN = "stopped at ten pages of its table", H2H_OPP = 990000601, H2H_KO = 3, H2H_START = 5, H2H_CALLER = 3;
  const KEPT = "entry,entry_name,matches_drawn,matches_lost,matches_played,matches_won,points_for,rank,total";
  const apiRow = (r, p) => Object.assign({}, r, { id: 7000 + p, player_name: H2H_NAME, last_rank: r.rank + 20, rank_sort: r.rank + 40, division: 99 });
  const tablePage = (p) => (p === 1 ? [apiRow(Object.assign({}, ROWS[0], { entry: ME, rank: 1 }), 1), apiRow(Object.assign({}, ROWS[1], { entry: null, entry_name: "AVERAGE", rank: 2 }), 1)]
    : [apiRow(Object.assign({}, ROWS[(p - 1) % ROWS.length], { entry: 990000500 + p, rank: p + 1 }), p)]);
  const fx = (event, e1, e2, bye, ko) => ({ event, entry_1_entry: e1, entry_1_name: "Planted Team One", entry_1_player_name: H2H_NAME, entry_2_entry: e2,
    entry_2_name: "Planted Team Two", entry_2_player_name: H2H_NAME, is_bye: bye, is_knockout: ko });
  const FIX1 = [ // the first fixture page as the API sends it, and his fixture as the feed keeps it (null: no gameweek, dropped)
    [fx(15, ME, H2H_OPP, false, false), { event: 15, opp: H2H_OPP, bye: false, ko: false }],
    [fx(16, H2H_OPP + 1, ME, false, false), { event: 16, opp: H2H_OPP + 1, bye: false, ko: false }],
    [fx(17, ME, null, false, false), { event: 17, opp: null, bye: false, ko: false }],
    [fx(36, H2H_OPP + 2, ME, false, true), { event: 36, opp: H2H_OPP + 2, bye: false, ko: true }],
    [fx(37, ME, null, true, true), { event: 37, opp: null, bye: true, ko: true }],
    [fx(null, ME, H2H_OPP, false, false), null]
  ];
  const fixPage = (p) => (p === 1 ? FIX1.map((x) => x[0]) : [fx(20 + p, ME, H2H_OPP, false, false)]);
  const mineOf = (k) => (k < 1 ? [] : FIX1.map((x) => x[1]).filter(Boolean).concat(Array.from({ length: k - 1 }, (_, i) => ({ event: 22 + i, opp: H2H_OPP, bye: false, ko: false }))));
  const h2hStub = (s, served) => async (url) => {
    let m = url.match(/\/leagues-h2h\/\d+\/standings\/\?page_standings=(\d+)$/);
    if (m) { const p = Number(m[1]); if (s.tableFail && p >= s.tableFail) throw new Error("HTTP 503 table page " + p);
      const results = s.empty ? [] : tablePage(p); if (served) served.push(...results);
      return { league: p === 1 ? { id: L0.id, name: L0.name, ko_rounds: s.koNull ? null : H2H_KO, start_event: H2H_START } : undefined,
        standings: { has_next: p < s.tablePages, page: p, results } }; }
    m = url.match(/\/leagues-h2h-matches\/league\/\d+\/\?page=(\d+)&entry=(\d+)$/);
    if (m) { const p = Number(m[1]); if (Number(m[2]) !== ME) throw new Error("fixtures asked for entry " + m[2]);
      if (s.fixFail && p >= s.fixFail) throw new Error("HTTP 502 fixture page " + p);
      return { has_next: p < s.fixPages, page: p, results: fixPage(p) }; }
    throw new Error("an address the league read does not ask for: " + url);
  };
  const H2H_STATES = [
    // [what, the stub, the tag, the why, table rows, fixtures kept for the matchup feed, a warning, fixture pages read, the first table page read]
    ["read whole", { tablePages: 1, fixPages: 1 }, "whole", undefined, 2, true, false, 1, true],
    ["a table of one page that held no row", { tablePages: 1, fixPages: 1, empty: true }, "whole", undefined, 0, true, false, 1, true],
    ["the first table page failed", { tablePages: 3, tableFail: 1, fixPages: 1 }, "none", "HTTP 503 table page 1", 0, false, true, 0, false],
    ["an empty first page, then a failed one", { tablePages: 3, tableFail: 2, fixPages: 1, empty: true }, "none", "HTTP 503 table page 2", 0, false, true, 0, true],
    ["a later table page failed", { tablePages: 3, tableFail: 2, fixPages: 1 }, "part", "HTTP 503 table page 2", 2, false, true, 0, true],
    ["the stop at ten pages", { tablePages: 99, fixPages: 1 }, "part", TEN, 11, true, false, 1, true],
    ["ten pages that held no row", { tablePages: 99, fixPages: 1, empty: true }, "none", TEN, 0, true, false, 1, true],
    ["a table of exactly ten pages", { tablePages: 10, fixPages: 1 }, "whole", undefined, 11, true, false, 1, true],
    ["read whole, then a fixture page failed", { tablePages: 1, fixPages: 2, fixFail: 2 }, "whole", "HTTP 502 fixture page 2", 2, false, true, 1, true],
    ["the stop at ten pages, then a fixture page failed", { tablePages: 99, fixPages: 1, fixFail: 1 }, "part", TEN + "; HTTP 502 fixture page 1", 11, false, true, 0, true],
    ["read whole, fixtures of exactly three pages, no knockout rounds", { tablePages: 1, fixPages: 3, koNull: true }, "whole", undefined, 2, true, false, 3, true],
    ["read whole, the fixtures past their three pages", { tablePages: 1, fixPages: 99 }, "whole", undefined, 2, false, false, 3, true]
  ];
  const h2hRead = (F0, s, served) => F0.readH2hLeague({ id: L0.id, name: L0.name, start_event: H2H_CALLER }, h2hStub(s, served), ME, "https://planted.invalid/api");
  // each row as the nine fields kept, in KEPT's order (the average's entry null, any other as a number), so a value read from the wrong field shows
  const keptOf = (x) => KEPT.split(",").map((k) => (k === "entry" ? (x.entry === null || x.entry === undefined ? null : Number(x.entry)) : x[k]));
  const h2hBad = async (F0) => { const bad = [];
    for (const [what, s, table, why, nRows, kept, warn, fixRead, page1] of H2H_STATES) {
      const served = []; let r; try { r = await h2hRead(F0, s, served); } catch (e) { bad.push(what + ": threw " + String(e && e.message)); continue; }
      const o = r.out, got = { table: o.table, why: o.why, rows: o.standings.length, raw: r.raw === null ? null : r.raw.length,
        warn: typeof r.warning === "string" && r.warning.indexOf("head-to-head league " + L0.id + ": ") >= 0, ko: o.ko, start: o.start,
        average: o.standings.filter((x) => x.entry === null).length, fields: o.standings.every((x) => Object.keys(x).sort().join(",") === KEPT),
        values: o.standings.map((x) => KEPT.split(",").map((k) => x[k])), mine: o.mine, named: JSON.stringify(o).indexOf(H2H_NAME) >= 0 };
      const want = { table, why, rows: nRows, raw: kept ? FIX1.length + fixRead - 1 : null, warn, ko: page1 && !s.koNull ? H2H_KO : null, start: page1 ? H2H_START : H2H_CALLER,
        average: page1 && !s.empty ? 1 : 0, fields: true, values: served.map(keptOf), mine: mineOf(fixRead), named: false };
      if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(what + ": " + JSON.stringify(got) + " not " + JSON.stringify(want)); }
    return bad; };
  const h2hNow = await h2hBad(FL);
  ok("MU3-the-forecast-feed's-head-to-head-read-tags-each-state-keeps-the-table's-why-takes-the-fixtures-only-when-read-whole-and-maps-what-the-API-sends", h2hNow.length === 0,
    h2hNow.join("; ") || H2H_STATES.length + " states, each tagged, explained and kept by its rule; his fixtures as entry 1 and 2, against the league average, a knockout tie and a bye mapped, one with no gameweek dropped; the rows kept to nine fields, the average's entry null; the league's knockout rounds and first gameweek read; no manager's name written");
  const h2hVal = [];
  for (const [what, s] of H2H_STATES) { const r = await h2hRead(FL, s), l = fcLine(validate(tablePlant(r.out))); if (!/^PASS/.test(l)) h2hVal.push(what + " («" + l.slice(0, 70) + "»)"); }
  ok("MU3-the-snapshot-check-passes-what-each-state-of-the-head-to-head-read-writes", h2hVal.length === 0, h2hVal.join("; ") || H2H_STATES.length + " states passed");
  const h2hHeld = async (F0) => (await h2hBad(F0)).length === 0;
  const H2H_CATCH = 'if (!tableDone) out.table = out.standings.length ? "part" : "none";';
  const biteRead = [
    await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", 'out.table = !out.why ? "whole" : out.standings.length ? "part" : "none"; tableDone = true;', 'out.table = "whole"; tableDone = true;'))),
    await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", H2H_CATCH, 'if (!tableDone) out.table = "part";'))),
    await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", H2H_CATCH, 'out.table = out.standings.length ? "part" : "none";'))),
    await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", 'out.why = out.why ? out.why + "; " + e.message : e.message;', "out.why = e.message;"))),
    await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", "if (FX.whole) raw = FX.rows;", "raw = FX.rows;")))];
  ok("MU3-mutation-a-table-always-whole-a-failed-first-page-read-as-part-the-tag-reset-by-a-fixture-page-the-table's-why-replaced-or-fixtures-kept-unread-is-caught",
    biteRead.every((b) => b === "bites"), biteRead.join(" · "));
  // the mapping (19 Dec 2026's fifth read): each of these passed every check while the stub served only the fields kept
  const H2H_MAP = [
    ["his side always entry 1", "const mineIs1 = Number(m.entry_1_entry) === entry, opp = mineIs1 ? m.entry_2_entry : m.entry_1_entry;", "const mineIs1 = true, opp = m.entry_2_entry;"],
    ["the bye and knockout flags swapped", "bye: !!m.is_bye, ko: !!m.is_knockout", "bye: !!m.is_knockout, ko: !!m.is_bye"],
    ["the gameweek moved", "return { event: m.event, opp:", "return { event: m.event + 1, opp:"],
    ["the league average as entry 0", "opp: opp === null || opp === undefined ? null : Number(opp)", "opp: Number(opp)"],
    ["a fixture with no gameweek kept", "results.filter((m) => Number.isInteger(m.event))", "results.filter((m) => true)"],
    ["the API's rows kept whole", ".map((r) => ({ entry: r.entry === null || r.entry === undefined ? null : Number(r.entry),", ".map((r) => ({ ...r, entry: r.entry === null || r.entry === undefined ? null : Number(r.entry),"],
    ["the average's row as entry 0", "entry: r.entry === null || r.entry === undefined ? null : Number(r.entry),", "entry: Number(r.entry),"],
    ["the knockout rounds never read", "out.ko = Number(S.league.ko_rounds) || null;", "out.ko = null;"],
    ["the first gameweek never read", "out.start = Number(S.league.start_event) || out.start;", "out.start = out.start;"],
    ["the ten-page stop tested before the page's own end", '      if (!S.standings || !S.standings.has_next) break;\n      if (++page > 10) { out.why = "stopped at ten pages of its table"; break; }',
      '      if (++page > 10) { out.why = "stopped at ten pages of its table"; break; }\n      if (!S.standings || !S.standings.has_next) break;'],
    ["the three-page cap tested before the page's own end", "    if (!M.has_next) return { rows, whole: true };\n    if (mp >= maxPages) return { rows, whole: false };",
      "    if (mp >= maxPages) return { rows, whole: false };\n    if (!M.has_next) return { rows, whole: true };"],
    // 19 Dec 2026's sixth read: each passed every check while the rows were held by their keys alone and the league's fallbacks were planted
    ["the caller's first gameweek ignored", "start: Number(lg.start_event) || 1,", "start: 1,"],
    ["the knockout rounds' fallback 0, not null", "out.ko = Number(S.league.ko_rounds) || null;", "out.ko = Number(S.league.ko_rounds) || 0;"],
    ["the place read from rank_sort", "rank: r.rank, total: r.total,", "rank: r.rank_sort, total: r.total,"],
    ["the place read from last_rank", "rank: r.rank, total: r.total,", "rank: r.last_rank, total: r.total,"],
    ["the total and the points for swapped", "total: r.total, points_for: r.points_for,", "total: r.points_for, points_for: r.total,"],
    ["the wins read from the losses", "matches_won: r.matches_won,", "matches_won: r.matches_lost,"],
    ["the team name read from the row's id", "entry_name: r.entry_name, rank: r.rank,", "entry_name: String(r.id), rank: r.rank,"]
  ];
  const biteMap = [];
  for (const [what, from, to] of H2H_MAP) biteMap.push([what, await biteOf(() => h2hHeld(mutant("data/fetch_live.cjs", from, to)))]);
  ok("MU3-mutation-his-side-the-flags-the-gameweek-the-league-average-a-fixture-with-no-gameweek-the-rows-kept-whole-or-any-kept-value-misread-the-league's-fields-and-fallbacks-or-either-page-stop-is-caught",
    biteMap.every((b) => b[1] === "bites"), biteMap.map((b) => b[0] + ": " + b[1]).join(" · "));
  // the cup's status from its last row: in while the tie is unplayed, through after a won round, won after a won final (the round
  // named Final, or the FPL Cup's own last week), out after a loss (19 Dec 2026's review: a won final read "through")
  const cupStatus = (MUx, patch) => { const L = clone(PL), c = L.matchupFeed.cups[0], last = c.rows[c.rows.length - 1];
    Object.assign(last, { done: true, mine: 60, theirs: 50, result: "W" }, patch.row || {}); if (patch.stop !== undefined) L.matchupFeed.cupStatus.stop = patch.stop;
    return (MUx.matchups(E, MC, L).classic.record.find((r) => r.kind === "cup") || {}).status; };
  const cupHeld = (MUx) => [cupStatus(MUx, { row: { round: LM.PLANT.ROUND_NEXT } }), cupStatus(MUx, { row: { round: "Final" } }), cupStatus(MUx, { row: { round: LM.PLANT.ROUND_NEXT }, stop: nxt }),
    cupStatus(MUx, { row: { result: "L", mine: 40, theirs: 50 } })].join() === "through,won,won,out";
  ok("MU3-the-cup-reads-through-after-a-won-round-won-after-a-won-final-or-its-last-week-and-out-after-a-loss", cupHeld(MU),
    [cupStatus(MU, { row: { round: LM.PLANT.ROUND_NEXT } }), cupStatus(MU, { row: { round: "Final" } }), cupStatus(MU, { row: { round: LM.PLANT.ROUND_NEXT }, stop: nxt }), cupStatus(MU, { row: { result: "L" } })].join());
  const biteC = await biteOf(() => cupHeld(mutant("pipeline/matchups.cjs", '(final ? "won" : "through")', '"through"')));
  ok("MU3-mutation-a-won-final-read-as-through-is-caught", biteC === "bites", biteC);
  // the guards: each refusal said, nothing thrown, the Draft half untouched
  const noFeed = MU.matchups(E, MC, LIVE.matchupFeed ? Object.assign(clone(LIVE), { matchupFeed: undefined }) : LIVE);
  const whyFeed = MU.matchups(E, MC, Object.assign(clone(LIVE), { matchupFeed: { at: LIVE.fetched_at, why: "HTTP 503" } }));
  const otherGw = MU.matchups(E, MC, Object.assign(clone(PL), { next_event: nxt + 1 }));
  let junk = null, threw = "";
  try { junk = [MU.matchups(null, null, null), MU.matchups(E, MC, "x"), MU.matchups(E, MC, { matchupFeed: { h2h: "x", cups: 3, window: null } }), MU.matchups(E, MC, Object.assign(clone(PL), { matchupFeed: Object.assign({}, PF, { h2h: "x" }) })), MU.matchups(E, { gw: { next: nxt + 1 } }, PL)]; }
  catch (e) { threw = String(e && e.message); }
  ok("MU3-each-guard-says-why-in-plain-words-and-nothing-throws",
    !threw && noFeed.classic.ok === false && /no cup or head-to-head feed/.test(noFeed.classic.why) && whyFeed.classic.ok === false && /HTTP 503/.test(whyFeed.classic.why) &&
      otherGw.classic.ok === false && /GW/.test(otherGw.classic.why) && noFeed.draft.ok === true && junk.every((x) => isO(x) && isO(x.classic) && x.classic.ok === false && typeof x.classic.why === "string" && x.classic.why.length > 0) &&
      [noFeed, whyFeed, otherGw].concat(junk).every((x) => !/data\/|\.json|\.cjs|undefined|NaN/.test(x.classic.why + " " + (x.draft.why || ""))),
    threw || [noFeed.classic.why, whyFeed.classic.why, otherGw.classic.why].join(" | "));
  // each half is worked out on its own (19 Dec 2026's second read): a half that throws is folded ok false with a plain why, the other
  // half stands as it is, and the raw message goes to the caller's log, never to the block
  const throwing = (o, k) => { const c = clone(o); Object.defineProperty(c, k, { get() { throw new Error("planted failure at /srv/fpl/pipeline/planted.cjs:1"); }, enumerable: true }); return c; };
  const halfAlone = (MUx) => { try {
    const told = [], log = (m) => told.push(m);
    const a = MUx.matchups(E, Object.assign(clone(MC), { draft: throwing(MC.draft, "matches") }), PL, log);
    const b = MUx.matchups(E, MC, Object.assign(clone(PL), { matchupFeed: throwing(PF, "h2h") }), log);
    return JSON.stringify(a.classic) === JSON.stringify(R.classic) && a.draft.ok === false && a.draft.game === "draft" && /could not be worked out/.test(a.draft.why) &&
      JSON.stringify(b.draft) === JSON.stringify(R.draft) && b.classic.ok === false && b.classic.game === "classic" && /could not be worked out/.test(b.classic.why) &&
      [a.draft.why, b.classic.why].every((w) => !/planted|\/srv\/|\.cjs/.test(w)) && told.length === 2 && told.every((m) => /planted failure/.test(m)); } catch (e) { return false; } };
  ok("MU3-a-half-that-throws-is-folded-with-a-plain-why-the-other-half-stands-and-the-message-goes-to-the-log", halfAlone(MU), "");
  const biteH = await biteOf(() => halfAlone(mutant("pipeline/matchups.cjs", 'return { classic: half("classic", () => classicHalf(M, MC, LIVE)), draft: half("draft", () => draftHalf(M, MC)) };', "return { classic: classicHalf(M, MC, LIVE), draft: draftHalf(M, MC) };")));
  ok("MU3-mutation-the-halves-worked-out-together-so-one-throw-takes-both-is-caught", biteH === "bites", biteH);
  // the Draft half: the same matches the certainty stage draws (unfinished, next deadline to the re-draft), then the rest
  const me = MC.draft.me, dEnd = E.CFG.draftEnd;
  const mineD = MC.draft.matches.filter((m) => (m.a === me || m.b === me) && !m.fin);
  const wantW = mineD.filter((m) => m.gw >= MC.gw.next && m.gw <= dEnd).map((m) => m.gw + ":" + (m.a === me ? m.b : m.a) + ":d-h2h-" + m.gw).join();
  const wantL = mineD.filter((m) => m.gw > dEnd).map((m) => m.gw).join();
  const st = MC.draft.standings.find((s) => s.name === me);
  ok("MU3-the-Draft-half-is-every-head-to-head-to-the-re-draft-with-its-entry-then-the-rest-and-the-table's-own-record",
    DR.ok === true && DR.game === "draft" && DR.weeks.map((w) => w.gw + ":" + w.opp + ":" + w.entry).join() === wantW && DR.later.map((w) => w.gw).join() === wantL &&
      !!st && DR.record.rank === st.rank && DR.record.of === MC.draft.standings.length && DR.record.w === st.w && DR.record.l === st.l,
    DR.weeks.map((w) => "GW" + w.gw).join(",") + " · later " + DR.later.length + " · " + (DR.record ? DR.record.rank + " of " + DR.record.of : "no record"));
  /* The Draft half's re-draft (19 Dec 2026's fourth read: no check read it): its first gameweek while one is to come, null once none
     is left (the bake writes league.redraft null after the last draft, and the horizon is then GW38). Planted both ways on copies of
     the block, so it holds whatever the calendar, and each way with a mutation. */
  const RD_TO = Math.min(38, MC.gw.next + 2), RD_OWN = MC.draft.league.redraft && Number.isInteger(MC.draft.league.redraft.fromGw) ? MC.draft.league.redraft.fromGw : null;
  const MC_SOON = clone(MC); MC_SOON.draft.league.redraft = { at: "2027-01-05T20:00:00Z", fromGw: RD_TO, done: false, order: "rank" };
  const MC_NONE = clone(MC); MC_NONE.draft.league.redraft = null;
  const rdHalf = (MUx, MCx) => MUx.matchups(MCE.create(MCx), MCx, PL).draft;
  const redraftHeld = (MUx) => { const a = rdHalf(MUx, MC_SOON), b = rdHalf(MUx, MC_NONE), c = rdHalf(MUx, MC);
    return a.redraft === RD_TO && a.horizon === RD_TO - 1 && b.redraft === null && b.horizon === 38 && c.redraft === RD_OWN; };
  ok("MU3-the-Draft-half-names-the-re-draft's-first-gameweek-while-one-is-to-come-and-none-after-the-last", redraftHeld(MU),
    "planted GW" + RD_TO + ": " + rdHalf(MU, MC_SOON).redraft + "; none left: " + rdHalf(MU, MC_NONE).redraft + " to GW" + rdHalf(MU, MC_NONE).horizon + "; this block: " + DR.redraft);
  const RD_LINE = "const redraft = D && isO(D.league) && isO(D.league.redraft) && int(D.league.redraft.fromGw) ? D.league.redraft.fromGw : null;";
  const biteRd = [await biteOf(() => redraftHeld(mutant("pipeline/matchups.cjs", RD_LINE, "const redraft = null;"))),
    await biteOf(() => redraftHeld(mutant("pipeline/matchups.cjs", RD_LINE, "const redraft = int(horizon) ? horizon + 1 : null;")))];
  ok("MU3-mutation-the-re-draft-never-named-or-read-off-the-horizon-is-caught", biteRd.every((b) => b === "bites"), biteRd.join(" · "));
  ok("MU3-each-half-belongs-to-one-game-and-carries-nothing-of-the-other-(N3)",
    CL.game === "classic" && DR.game === "draft" && JSON.stringify(DR).indexOf("c-h2h-") < 0 && JSON.stringify(DR).indexOf("c-cup-") < 0 && JSON.stringify(CL).indexOf("d-h2h-") < 0,
    "");
  ok("MU3-the-matches-are-deterministic", JSON.stringify(MU.matchups(MCE.create(MC), MC, PL)) === JSON.stringify(R), "");
  // data/pre.json's matchups are a fresh recompute on the committed files (and a changed copy is caught)
  const fresh = MU.matchups(MCE.create(MC), MC, LIVE);
  const shipped = PRE.matchups;
  // the change planted is one every block carries (19 Dec 2026's second read: popping a Draft week changed nothing once the Draft
  // half had no week left before the re-draft, and the check then failed for a reason its label does not name)
  const tampered = clone(shipped || {}); if (tampered.classic) tampered.classic.next = (Number(tampered.classic.next) || 0) + 1;
  ok("MU3-data/pre.json's-matchups-are-a-fresh-recompute-on-the-committed-files",
    PRE.hash === PLAN.hash && JSON.stringify(shipped) === JSON.stringify(fresh) && JSON.stringify(tampered) !== JSON.stringify(fresh),
    shipped ? "classic " + (shipped.classic && shipped.classic.ok) + ", draft " + (shipped.draft && shipped.draft.ok) : "data/pre.json carries no matchups");

  // ---------------------------------------------------------------- MU4 · the chances
  console.log("--- MU4 · the chances ---");
  const N = 2000, t0 = Date.now();
  const preWith = Object.assign(clone(PRE), { matchups: R, certainty: null, bbSubs: null });
  const preWithout = Object.assign(clone(PRE), { matchups: fresh.classic.ok ? Object.assign({}, fresh, { classic: Object.assign({}, fresh.classic, { ok: false, why: "held out", weeks: [] }) }) : fresh, certainty: null, bbSubs: null });
  const CW = CERT.build({ root: ROOT, now: () => 0, n: N, inputs: { MC, PLAN, PRE: preWith } });
  const CO = CERT.build({ root: ROOT, now: () => 0, n: N, inputs: { MC, PLAN, PRE: preWithout } });
  const ms = Date.now() - t0;
  const chanced = all.filter((m) => m.entry);
  const eBad = [];
  // the limit prints the outside-slope figures held to 1..99, as the stage's pc holds them (19 Dec 2026's third read: this line
  // still rebuilt them unheld, so a correct 99 read as a fault and a 100 would have passed)
  const pcH = (x) => Math.min(99, Math.max(1, Math.round(x * 100)));
  const check = (m, e) => {
    if (!e || e.ok !== true) { eBad.push(m.entry + " " + (e ? "not ok: " + e.why : "missing")); return; }
    if (e.game !== "classic" || e.kind !== m.kind || e.a !== PF.me.team || e.b !== m.opp.team) eBad.push(m.entry + " names");
    if (!isO(e.basis.shrink) || e.basis.shrink.class !== "given") eBad.push(m.entry + " class " + (e.basis.shrink && e.basis.shrink.class));
    const bm = e.basis.match || {}, koRound = m.kind === "h2h" && typeof m.round === "string" && m.round.length > 0;
    if (bm.league !== m.league.id || bm.opp !== m.opp.entry || bm.held !== m.held.event || bm.reverted !== m.held.reverted || bm.knockout !== (m.kind === "cup" || koRound)) eBad.push(m.entry + " basis.match");
    if (!isO(e.basis.sides) || !Number.isFinite(e.basis.sides.a.ep) || !Number.isFinite(e.basis.sides.b.ep) || !Array.isArray(e.basis.swing) || e.basis.swing.length === 0) eBad.push(m.entry + " sides or swing");
    const lims = e.basis.limits.join(" ");
    if (lims.indexOf("Their transfer hits are not counted.") < 0) eBad.push(m.entry + " hits limit");
    // the tie-break each kind of match has: a cup's goals, a knockout round's own (no draw, no league points), a league's draw
    if (m.kind === "cup" ? !/goals scored that week, then fewest conceded, then a coin toss/.test(lims)
      : koRound ? !/a knockout round has no draw, and the league settles a level score by its own tie-break/.test(lims) || /three points for a win/.test(lims)
      : !/three points for a win and one for a draw/.test(lims) || /knockout round/.test(lims)) eBad.push(m.entry + " tie limit");
    // the alternative: the same draws with the given class's slope set to the outside walk-forward on whole elevens, kept beside
    // the figure and printed in its note (as the Draft head-to-head carries it; qa/certainty.cjs recomputes the Draft one)
    const a = e.basis.alt;
    if (!isO(a) || !(a.lo <= a.p && a.p <= a.hi) || !Number.isFinite(a.beta0) || !Array.isArray(a.ci95) || !/outside measurement/.test(String(a.source)) ||
      !e.basis.limits.some((x) => /outside walk-forward on whole elevens/.test(x) && x.indexOf(pcH(a.p) + "% (" + pcH(a.lo) + "–" + pcH(a.hi) + "%)") >= 0)) eBad.push(m.entry + " alternative");
    if (m.held.reverted && lims.indexOf("go back to after their free hit (GW" + (cur - 1) + "'s)") < 0) eBad.push(m.entry + " free-hit limit");
    if (!(e.p >= 0 && e.p <= 1) || (e.p !== 0.5 && (e.favours === "a") !== (e.p > 0.5))) eBad.push(m.entry + " p/favours");
  };
  chanced.forEach((m) => check(m, CW.entries[m.entry]));
  const strays = Object.keys(CW.entries).filter((id) => /^c-(h2h|cup)-/.test(id) && !chanced.some((m) => m.entry === id));
  ok("MU4-exactly-the-held-matches-the-planted-feed-implies-have-one-sound-entry-each-of-the-given-class-with-its-basis-limits-and-alternative",
    chanced.map((m) => m.entry).join() === EX.classic.join() && (chancedWeek ? chanced.length > 0 : chanced.length === 0) && eBad.length === 0 && strays.length === 0,
    (eBad.join("; ") || chanced.length + " entries, as the planted feed implies (" + EX.classic.length + ")") + (strays.length ? "; strays " + strays.join(",") : "") +
      (chanced.map((m) => m.entry).join() === EX.classic.join() ? "" : "; got " + chanced.map((m) => m.entry).join(",") + " for " + EX.classic.join(",")));
  // the mutations: an entry of the searched class, one that names the wrong opponent, one without the hits limit, a knockout round
  // that says the league gives points for a draw, and one without its alternative are each named; then the stage itself with the
  // knockout read as a league match (the code before 19 Dec 2026's review)
  const m0 = chanced.find((m) => m.kind === "h2h" && !m.round), mk = chanced.find((m) => m.kind === "h2h" && typeof m.round === "string" && m.round.length > 0);
  if (m0 && mk) {
    const before = eBad.length, e0 = CW.entries[m0.entry], ek = CW.entries[mk.entry];
    const wc = clone(e0); wc.basis.shrink.class = "searched"; check(m0, wc);
    const wo = clone(e0); wo.b = "Another Team"; check(m0, wo);
    const wl = clone(e0); wl.basis.limits = wl.basis.limits.filter((l) => l !== "Their transfer hits are not counted."); check(m0, wl);
    const wk = clone(ek); wk.basis.limits = wk.basis.limits.map((l) => (/a knockout round has no draw/.test(l) ? "A drawn match counts as half a win (it happens in 1.2% of the simulations); the league gives three points for a win and one for a draw." : l)); check(mk, wk);
    const wa = clone(e0); delete wa.basis.alt; check(m0, wa);
    const named = eBad.splice(before);
    ok("MU4-mutation-a-match-passed-as-searched-naming-another-opponent-without-its-hits-limit-a-knockout-with-a-league's-draw-or-without-its-alternative-is-caught",
      named.length === 5 && /class searched/.test(named[0]) && /names/.test(named[1]) && /hits limit/.test(named[2]) && /tie limit/.test(named[3]) && /alternative/.test(named[4]), named.join("; "));
    const biteK = await biteOf(() => { const Rk = mutant("pipeline/certainty.cjs", 'const ko = kind === "cup" || (typeof m.round === "string" && m.round.length > 0);', 'const ko = kind === "cup";')
      .build({ root: ROOT, now: () => 0, n: 1000, inputs: { MC, PLAN, PRE: preWith } }); const b0 = eBad.length; check(mk, Rk.entries[mk.entry]); return eBad.splice(b0).length === 0; });
    ok("MU4-mutation-the-stage-giving-a-knockout-round-a-league's-draw-rule-is-caught", biteK === "bites", biteK);
  } else {
    ok("MU4-mutation-a-match-passed-as-searched-naming-another-opponent-without-its-hits-limit-a-knockout-with-a-league's-draw-or-without-its-alternative-is-caught",
      !chancedWeek && chanced.length === 0, "no Classic match is chanced after the chip stop (GW" + horizon + "), so there is no entry to mutate");
    ok("MU4-mutation-the-stage-giving-a-knockout-round-a-league's-draw-rule-is-caught", !chancedWeek && chanced.length === 0, "no knockout round is chanced after the chip stop (GW" + horizon + ")");
  }
  const moved = Object.keys(CO.entries).filter((id) => { const a = CO.entries[id], b = CW.entries[id]; return !b || a.ok !== b.ok || (a.ok && (a.p !== b.p || a.p10 !== b.p10 || a.p90 !== b.p90 || a.pRaw !== b.pRaw)); });
  ok("MU4-every-other-entry-is-drawn-exactly-as-without-the-matches", Object.keys(CO.entries).length > 0 && moved.length === 0, moved.join(",") || Object.keys(CO.entries).length + " entries identical");
  /* The stage's own clock (STOP_AT) binds only a standalone run: the chain holds it still, as the two runs above do, so neither
     could time out and the check that stood here could not fail (19 Dec 2026's second read). One run keeps the real clock, with
     the matches in, at the suite's draws. */
  const tR = Date.now(), CR = CERT.build({ root: ROOT, n: N, inputs: { MC, PLAN, PRE: preWith } }), msR = Date.now() - tR;
  // scaled to the stage's own draws (19 Dec 2026's third read: at the suite's 2000 it went red only past a slowdown of about eighteen
  // times, where a standalone run at N_DRAWS stops at about four and a half): the time per draw here, times N_DRAWS, inside STOP_AT
  const projR = Math.round(msR * CERT.N_DRAWS / N);
  ok("MU4-a-standalone-run-with-the-matches-keeps-inside-the-stage's-own-clock-scaled-to-its-own-draws",
    Object.keys(CR.entries).length > 0 && !Object.keys(CR.entries).some((id) => CR.entries[id].why === "time") && Number.isFinite(CERT.STOP_AT) && Number.isFinite(CERT.N_DRAWS) && projR < CERT.STOP_AT,
    msR + " ms on the real clock at " + N + " draws, " + projR + " ms scaled to the stage's " + CERT.N_DRAWS + " (it stops at " + CERT.STOP_AT + " ms); " + ms + " ms for the two held-clock runs");

  // ---------------------------------------------------------------- MU5 · the ledger
  console.log("--- MU5 · the ledger ---");
  const preL = Object.assign(clone(PRE), { certainty: CW });
  const got = LED.rowsFrom(preL, { DATA: MC, PLAN });
  // a cup tie or a knockout round has no draw (the game settles a level score by its tie-break): its row carries no half and says so
  const koOf = (id) => { const m = chanced.find((x) => x.entry === id); return !!m && (m.kind === "cup" || (typeof m.round === "string" && m.round.length > 0)); };
  const rowsHeld = (rows) => { const mr = rows.filter((r) => r.resolve && r.resolve.type === "classic-match");
    return mr.length === chanced.length && mr.every((r) => { const m = /^cert:c-(h2h|cup)-(\d+)-(\d+)$/.exec(r.id), ko = koOf(String(r.id).slice(5));
      return !!m && r.resolve.kind === m[1] && r.resolve.league === +m[2] && r.resolve.gw === +m[3] && Number.isInteger(r.resolve.opp) && r.game === "classic" &&
        (ko ? r.resolve.ties === null && /a level score goes to the tie-break, never a draw\)$/.test(r.target) : r.resolve.ties === "half" && /a level score counts half\)$/.test(r.target)); }) &&
      (!chancedWeek || (mr.some((r) => koOf(String(r.id).slice(5))) && mr.some((r) => !koOf(String(r.id).slice(5))))); };
  const mRows = got.rows.filter((r) => r.resolve && r.resolve.type === "classic-match");
  ok("MU5-every-match-entry-becomes-one-ledger-row-that-settles-on-the-match-a-cup-tie-or-knockout-round-never-at-half", rowsHeld(got.rows),
    mRows.length + " rows for " + chanced.length + " entries; " + mRows.filter((r) => r.resolve.ties === null).length + " without a half");
  const biteT = await biteOf(() => rowsHeld(mutant("pipeline/score_ledger.cjs", 'ties: ko ? null : "half"', 'ties: "half"').rowsFrom(preL, { DATA: MC, PLAN }).rows));
  ok("MU5-mutation-a-cup-or-knockout-row-settling-a-level-score-at-half-is-caught", chancedWeek ? biteT === "bites" : chanced.length === 0, chancedWeek ? biteT : "no match is chanced after the chip stop (GW" + horizon + ")");
  // the settling rows: the pipeline's own when a match is chanced, else rows of the same shape on the planted feed's next week
  const synth = (kind) => (kind === "cup" ? { id: "cert:c-cup-" + LM.PLANT.CUP_LEAGUE + "-" + nxt, game: "classic", resolveGw: nxt, resolve: { type: "classic-match", kind: "cup", league: LM.PLANT.CUP_LEAGUE, gw: nxt, opp: PF.cups[0].rows[PF.cups[0].rows.length - 1].opp, ties: null } }
    : { id: "cert:c-h2h-" + PF.h2h[0].id + "-" + nxt, game: "classic", resolveGw: nxt, resolve: { type: "classic-match", kind: "h2h", league: PF.h2h[0].id, gw: nxt, opp: LM.PLANT.FH_OPP, ties: "half" } });
  const r0 = mRows.find((r) => r.resolve.kind === "h2h" && r.resolve.ties === "half") || synth("h2h"), rk = mRows.find((r) => r.resolve.ties === null) || synth("cup");
  const settleRow = (row, result, done, over) => { const L = clone(PL), F2 = L.matchupFeed;
    const lst = row.resolve.kind === "cup" ? F2.cups.find((c) => c.league === row.resolve.league) : F2.h2h.find((l) => l.id === row.resolve.league), x = lst.rows.find((y) => y.event === row.resolve.gw && y.opp === row.resolve.opp);
    x.done = done; x.result = result; x.mine = done ? 50 : null; x.theirs = done ? 40 : null; if (over) over(L); return LED.settle(row, MC, { LIVE: L }); };
  const settleWith = (result, done, over) => settleRow(r0, result, done, over);
  const sW = settleWith("W", true), sL = settleWith("L", true), sD = settleWith("D", true), sN = settleWith(null, false);
  const sNoFeed = LED.settle(r0, MC, { LIVE: Object.assign(clone(LIVE), { matchupFeed: undefined }) }), sWhy = LED.settle(r0, MC, { LIVE: Object.assign(clone(LIVE), { matchupFeed: { at: "x", why: "y" } }) });
  const sOther = LED.settle(Object.assign({}, r0, { resolve: Object.assign({}, r0.resolve, { opp: 1 }) }), MC, { LIVE: (function () { const L = clone(PL); L.matchupFeed.h2h.forEach((l) => l.rows.forEach((y) => { y.done = true; y.result = "W"; })); return L; })() });
  ok("MU5-a-win-settles-1-a-loss-0-a-draw-half-and-an-unplayed-match-no-feed-or-another-opponent-nothing",
    sW === 1 && sL === 0 && sD === 0.5 && sN === null && sNoFeed === null && sWhy === null && sOther === null, JSON.stringify([sW, sL, sD, sN, sNoFeed, sWhy, sOther]));
  const kW = settleRow(rk, "W", true), kL = settleRow(rk, "L", true), kD = settleRow(rk, "D", true);
  ok("MU5-a-cup-tie-or-knockout-round-settles-on-its-tie-break-winner-and-a-level-result-is-never-half", kW === 1 && kL === 0 && kD === null, rk.id + " " + JSON.stringify([kW, kL, kD]));
  // N3 in the ledger's series table: a Classic match and a Draft head-to-head both log kind certainty:h2h, and one series never
  // holds both games (19 Dec 2026's review: one Brier averaged the two and took one game's label)
  const ledRow = (game, i, gw, outcome) => ({ id: game + "-n3-" + i, game, kind: "certainty:h2h", event: game + "-n3-ev-" + i, cond: null, target: "a planted row", resolveGw: gw, made: gw, p: 0.6, outcome,
    scoredAt: "2026-12-19T00:00:00Z", resolve: { type: "h2h" } });
  const LN = { rows: [ledRow("classic", 1, 10, 1), ledRow("classic", 2, 11, 0), ledRow("draft", 1, 10, 1), ledRow("draft", 2, 11, 1)] };
  const seriesHeld = (Lx) => { const S = Lx.summarise(LN, MC, { minWeeks: 1 }), h = S.series.filter((x) => x.series === "certainty:h2h");
    return h.length === 2 && h.map((x) => x.game).sort().join() === "classic,draft" && h.every((x) => x.scored === 2 && x.brier !== null); };
  ok("MU5-one-series-never-holds-both-games-(N3)", seriesHeld(LED), JSON.stringify(LED.summarise(LN, MC, { minWeeks: 1 }).series.map((x) => [x.series, x.game, x.horizon, x.scored])));
  const biteS = await biteOf(() => seriesHeld(mutant("pipeline/score_ledger.cjs", 'return (r.game || "?") + "|" + (r.kind || "?")', 'return (r.kind || "?")')));
  ok("MU5-mutation-a-series-keyed-on-kind-alone-pooling-the-two-games-is-caught", biteS === "bites", biteS);
  /* And on the committed ledger itself (data/forecast_ledger.json): every series counts its own game's rows and no other, and the
     series hold every row once. The finishing forecast logs the league places of both games under one kind, so before this
     change eight of its series (forecast:league-place at 3, 4, 5, 6, 22, 23, 24 and 25 weeks) pooled Classic and Draft rows under
     one game's label from 30 Nov 2026, while the note the Review tab prints said "Classic and Draft are never pooled". None had
     settled, so no score pooled the two; the count of series and the per-series lines were wrong. */
  const REAL = (() => { try { return rd("data/forecast_ledger.json"); } catch (e) { return null; } })();
  const hzOf = (r) => { const m = LED.madeOf(r, MC); return m === null ? null : r.resolveGw - m; };
  const ownGame = (Lx) => { const S = Lx.summarise(REAL, MC), cnt = {};
    REAL.rows.forEach((r) => { const k = (r.game || null) + "|" + (r.kind || null) + "|" + hzOf(r); cnt[k] = (cnt[k] || 0) + 1; });
    return S.series.length > 0 && S.series.every((x) => cnt[x.game + "|" + x.series + "|" + x.horizon] === x.logged) && S.series.reduce((t, x) => t + x.logged, 0) === REAL.rows.length; };
  const shared = REAL ? Array.from(new Set(REAL.rows.map((r) => r.kind))).filter((k) => ["classic", "draft"].every((g) => REAL.rows.some((r) => r.kind === k && r.game === g))) : [];
  ok("MU5-on-the-committed-ledger-every-series-counts-only-its-own-game's-rows-(" + (REAL ? REAL.rows.length + " rows, " + LED.summarise(REAL, MC).series.length + " series; kinds both games log: " + (shared.join(", ") || "none") : "no ledger") + ")",
    !!REAL && ownGame(LED), REAL ? "" : "data/forecast_ledger.json could not be read");
  if (shared.length) {
    const biteR = await biteOf(() => ownGame(mutant("pipeline/score_ledger.cjs", 'return (r.game || "?") + "|" + (r.kind || "?")', 'return (r.kind || "?")')));
    ok("MU5-mutation-on-the-committed-ledger-the-key-before-this-change-pools-the-two-games-and-is-caught", biteR === "bites", biteR);
  } else ok("MU5-no-kind-on-the-committed-ledger-is-logged-by-both-games-so-the-key-before-this-change-pools-nothing-here", !!REAL);

  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* the system's own temp clean-up has it */ }
  console.log("SUITE matchups " + pass + "/" + (pass + fail));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("FAIL matchups-suite-threw — " + (e && e.stack || e)); console.log("SUITE matchups " + pass + "/" + (pass + fail + 1)); process.exit(1); });
