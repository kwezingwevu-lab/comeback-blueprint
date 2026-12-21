// The planted feed, expected() and the pipeline's matches across the season, on shifted copies of the snapshot (no file written).
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const ROOT = "/home/user/comeback-blueprint/fpl";
const rd = (r) => JSON.parse(fs.readFileSync(path.join(ROOT, r), "utf8")), clone = (x) => JSON.parse(JSON.stringify(x));
const LIVE0 = rd("data/live.json"), MC0 = rd("data/mc_data.json");
const LM = require(path.join(ROOT, "qa/lib_matchups.cjs")), MU = require(path.join(ROOT, "pipeline/matchups.cjs")), MCE = require(path.join(ROOT, "src/mc_engine.js"));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "mu-sweep-"));
const feedLine = (L) => { const f = path.join(TMP, "l.json"); fs.writeFileSync(f, JSON.stringify(L)); const r = cp.spawnSync(process.execPath, [path.join(ROOT, "data/validate_live.cjs"), f], { encoding: "utf8" });
  return { line: (r.stdout.split("\n").find((l) => /matchup feed holds/.test(l)) || ""), out: r.stdout }; };
const rows = [];
for (let nxt = 16; nxt <= 38; nxt++) {
  const cur = nxt - 1, L = clone(LIVE0); L.current_event = cur; L.next_event = nxt;
  const MC = clone(MC0); MC.gw.next = nxt; MC.gw.cur = cur;
  const E = MCE.create(MC), horizon = E.CFG.classicEnd, PL = LM.plantLive(L), PF = PL.matchupFeed, to = Math.min(38, nxt + 3), lastW = Math.min(horizon, to);
  const R = MU.matchups(E, MC, PL).classic, EX = LM.expected(PF, horizon), chancedWeek = nxt <= lastW;
  const all = R.weeks.flatMap((w) => w.matches), ids = all.filter((m) => m.entry).map((m) => m.entry);
  const at0 = ((R.weeks.find((w) => w.gw === nxt) || {}).matches) || [], lat0 = ((R.later.find((w) => w.gw === nxt) || {}).matches) || [];
  const cases = chancedWeek ? at0.length === 5 && at0.some((m) => m.opp.average && m.entry === null) && at0.some((m) => m.opp.entry === LM.PLANT.UNREAD_OPP && m.entry === null) &&
      at0.some((m) => m.opp.entry === LM.PLANT.FH_OPP && m.held && m.held.reverted && m.entry) && at0.some((m) => m.round === LM.PLANT.KO_NAME && m.entry) && at0.some((m) => m.kind === "cup" && m.entry)
    : R.weeks.length === 0 && lat0.length === 5;
  const unread = R.unread.length === 1 && R.record.find((x) => x.league.id === LM.PLANT.NOREAD_LEAGUE).w === null;
  const planted = (g) => PF.h2h.concat(PF.cups).flatMap((l) => l.rows).filter((r) => r.event === g).length;
  const laterOk = R.later.map((w) => w.gw).join() === Array.from({ length: 38 - lastW }, (_, i) => lastW + 1 + i).filter((g) => g >= nxt && planted(g)).join();
  // the validator's verdict on the feed line only (a shifted snapshot fails other lines by design)
  const v0 = feedLine(PL), wrongOf = (v) => { const m = / — wrong: (.*)$/.exec(v.line); return m ? m[1].split("; ") : []; };
  const rivalInWin = (PF.h2h.flatMap((l) => l.rows).concat(PF.cups.flatMap((c) => c.rows)).find((r) => r.event >= PF.window.from && r.event <= PF.window.to && Number.isInteger(r.opp) && !!PL.rivals[String(r.opp)]) || {}).opp;
  const MUT = [[(x) => { x.matchupFeed.window.to += 1; }, "window"], [(x) => { x.matchupFeed.opponents[String(rivalInWin)] = clone(x.rivals[String(rivalInWin)]); }, "no opponent is already a rival"],
    [(x) => { x.matchupFeed.opponents["990000999"] = clone(x.matchupFeed.opponents[String(LM.PLANT.FH_OPP)]); }, "every opponent plays the entry inside the window"],
    [(x) => { x.matchupFeed.h2h.find((l) => l.why).rows = [clone(x.matchupFeed.h2h[0].rows[0])]; }, "head-to-head rows"]];
  let mutOk = true, mutMiss = [];
  for (const [f, rule] of MUT) { const x = clone(PL); try { f(x); } catch (e) { mutOk = false; mutMiss.push("threw " + rule); continue; } const v = feedLine(x); if (!/^FAIL/.test(v.line) || wrongOf(v).indexOf(rule) < 0) { mutOk = false; mutMiss.push(rule + ": " + v.line.slice(0, 80)); } }
  rows.push({ nxt, chanced: ids.length, expected: EX.classic.length, same: ids.join() === EX.classic.join(), cases, unread, laterOk, feedPass: /^PASS/.test(v0.line), mutOk, mutMiss });
}
fs.rmSync(TMP, { recursive: true, force: true });
rows.forEach((r) => console.log("GW" + r.nxt + " chanced " + r.chanced + "/" + r.expected + " same " + r.same + " cases " + r.cases + " unread " + r.unread + " later " + r.laterOk + " feed " + r.feedPass + " mutations " + r.mutOk + (r.mutMiss.length ? " " + r.mutMiss.join(" | ") : "")));
const bad = rows.filter((r) => !(r.same && r.cases && r.unread && r.laterOk && r.feedPass && r.mutOk));
console.log(bad.length ? "SWEEP RED at " + bad.map((r) => "GW" + r.nxt).join(",") : "SWEEP GREEN GW16-GW38");
