#!/usr/bin/env node
/* pipeline/partm.cjs — write Part M of CLAUDE.md (the human-readable copy of the plan of record) from the files the
   app ships, so the block is generated and never typed (CLAUDE.md N4: Part M is the one place a gameweek, a deadline
   or a price may be written, dated, with the words "verify before trusting").

   node pipeline/partm.cjs [--date YYYY-MM-DD] [--replaced "<one sentence on the plan this one replaces>"] [--print]

   Reads data/plan.json (the plan, the timing cases, the free-hit weeks, the gameweek / month / season lenses),
   data/mc_data.json (names, flags, deadlines, the Draft calendar), data/weekly.js (locks, the C2 fallback, the Draft
   claims) and data/pre.json (the claims sheet's stress test). The paragraph "What happened to the plans before this
   one" is carried over from the Part M already in CLAUDE.md, with --replaced appended to it: history is kept, not
   regenerated. The Tournament and F4 sentences are carried over too. Writes CLAUDE.md in place unless --print.
   Classic and Draft figures are never added together (N3); every Classic figure is Classic expected points. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const PLAN = read("data/plan.json"), MC = read("data/mc_data.json"), PRE = fs.existsSync(path.join(ROOT, "data/pre.json")) ? read("data/pre.json") : null;
const WEEKLY = new Function(fs.readFileSync(path.join(ROOT, "data/weekly.js"), "utf8") + "; return WEEKLY;")();
const M = require(path.join(ROOT, "src", "mc_engine.js")).create(MC);
const CC = require(path.join(ROOT, "pipeline", "chip_copy.cjs"));   // E-239 (B): the chips a path plays, from its weeks

const P = {}; MC.players.forEach((p) => { P[p.id] = p; });
const nm = (id) => (P[id] ? P[id].n : "#" + id);
const f0 = (x) => String(Math.round(x)), f1 = (x) => (Math.round(x * 10) / 10).toFixed(1), f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
const sgn = (x) => (x >= 0 ? "+" : "-") + f2(Math.abs(x));
const cash = (x) => "£" + Number(x).toFixed(1) + "m";
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const sast = (iso) => { const d = new Date(Date.parse(iso) + 2 * 3600000); return DAY[d.getUTCDay()] + " " + d.getUTCDate() + " " + MON[d.getUTCMonth()] + " " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0") + " SAST"; };
const andList = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
const CHIP = { wildcard: "Wildcard 1", bboost: "Bench Boost", "3xc": "Triple Captain", freehit: "Free Hit" };
const date = opt("--date") || new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);

const pl = PLAN.plan, w = pl.weeks[0], gw = w.gw, last = pl.weeks[pl.weeks.length - 1].gw, rp = PLAN.replay.weeks[0];
const ev = MC.gw.events.find((e) => e.id === gw);
const flagged = (id) => { const p = P[id]; return p && (p.st !== "a" || (p.cop !== null && p.cop !== undefined && p.cop < 100)); };
const flagTxt = (id) => nm(id) + " " + P[id].st + " " + (P[id].cop === null || P[id].cop === undefined ? "" : P[id].cop + "%");
const own = M.classicSquad().squad.map((p) => p.id);

/* Classic */
const wc = w.chip === "wildcard";
const sells = w.out.map(nm), buys = w.in.map(nm), keeps = own.filter((i) => w.squad.includes(i)).map(nm);
let lead;
if (wc) lead = "play Wildcard 1";
else if (w.in.length) lead = "make " + w.in.length + (w.in.length === 1 ? " transfer" : " transfers") + (w.chip ? " and play the " + CHIP[w.chip] : "");
else lead = w.chip ? "play the " + CHIP[w.chip] + " with no transfer" : "roll the transfer";
const ftAfter = rp.ftAfter, hits = rp.hitCount;
const later = pl.weeks.slice(1).filter((x) => x.chip).map((x) => "**" + CHIP[x.chip] + " GW" + x.gw + "**" + (x.chip === "3xc" || x.chip === "bboost" ? " (captain " + nm(x.cap) + ")" : ""));
const fh = (PLAN.freeHit || []).filter((f) => f.free).sort((a, b) => b.gain - a.gain)[0];
const T = PLAN.timing, tol = (pl.gap || 0) * pl.total;
const wcWeek = pl.weeks.find((x) => x.chip === "wildcard");
let timing = "";
const choice = pl.managerChoice && T && T.now ? T.now : null;   // E-179/E-181: the plan of record is the manager's; the solver's best is priced beside it
const wcOf = (r) => ((r && r.weeks) || []).find((x) => x.chip === "wildcard");
/* E-209: the free hit in its best week of the month (pipeline/free_hit.py), the other weeks priced beside it */
const FHT = pl.freeHitGw && T && T.freehit && T.freehit.best ? T.freehit : null;
const fhLine = FHT ? " The free hit goes in GW" + pl.freeHitGw + ", the best " + FHT.month.name + " week: " + f2(FHT.best.total) + " to GW" + last + " against " + f2(FHT.base.total) +
  " holding it (set one expires at GW" + last + ", so a held free hit is lost); the squad and the bank go back after it. The other weeks: " +
  FHT.cands.filter((c) => c.gw !== pl.freeHitGw).map((c) => "GW" + c.gw + " " + f2(c.total)).join(", ") + "." +
  (FHT.monthBest !== pl.freeHitGw ? " " + FHT.month.name + " alone scores most with it in GW" + FHT.monthBest + "." : "") +
  (function () {   // E-211: the two chip weeks searched together
    if (!FHT.pinned) return FHT.pinSkip ? " The bench boost was not searched with it: " + FHT.pinSkip + "." : "";
    const seen = {}, ps = (FHT.pairs || []).filter((x) => x.ok).sort((a, b) => b.total - a.total).filter((x) => { const k = x.gw + ":" + x.bbGw; if (seen[k]) return false; seen[k] = 1; return true; });
    const next = ps.filter((x) => !(x.gw === pl.freeHitGw && x.bbGw === FHT.best.bbGw)).slice(0, 2);
    return " The free hit and the bench boost were searched together over " + FHT.pairsDistinct + " pairs of weeks" + (next.length ? "; the next best: " + next.map((x) => "free hit GW" + x.gw + " with bench boost GW" + x.bbGw + " " + f2(x.total)).join(", ") : "") + ".";
  })() : "";
if (choice && T.never) {
  timing = (pl.fixedWeek ? (pl.fixedWeek.weeks > 1 ? " GW" + pl.fixedWeek.gw + "–GW" + pl.fixedWeek.lastGw + " are the manager's own weeks (" + pl.fixedWeek.why + "); GW" + (pl.fixedWeek.lastGw + 1) + " onward is solved from the squad they leave." : " GW" + pl.fixedWeek.gw + " is the manager's own week (" + pl.fixedWeek.why + "); GW" + (pl.fixedWeek.gw + 1) + " onward is solved from the squad it leaves.") : "") + " The solver's own best under the GW13 rule plays the wildcard in GW" + ((wcOf(choice) || {}).gw || "—") + ": " + f2(choice.total) + " (" + sgn(choice.total - pl.total) + " against your GW" + (wcWeek ? wcWeek.gw : last) + " choice" + (FHT ? "; it holds the free hit" : "") + ")." +
    " Never: " + f2(T.never.total) + " (" + sgn(T.never.total - pl.total) + ")." +
    " The proof's tolerance is about " + f1(tol) + " points.";
} else if (T && T.later && T.never) {
  const lw = (T.later.weeks || []).find((x) => x.chip === "wildcard");
  // E-310 (31 Dec 2026): in the last week the chip can be played there is no later week to price
  timing = (wc && gw >= last ? " GW" + gw + " is the last week the wildcard can be played."
    : wc ? " Wildcard in GW" + (lw ? lw.gw : "a later week") + " instead: " + f2(T.later.total) + " (" + sgn(T.later.total - pl.total) + ")."
    : " The wildcard: " + (wcWeek ? "the plan plays it in GW" + wcWeek.gw : "the plan keeps it to GW" + last) + "; the best plan that holds it until GW" + (gw + 1) + " or later is worth " + f2(T.later.total) + (lw ? " (wildcard GW" + lw.gw + ")" : "") + ".") +
    " Never: " + f2(T.never.total) + " (" + sgn(T.never.total - pl.total) + ")." +
    (T.latest ? " Wildcard as late as the rules allow, GW" + ((T.latest.weeks || []).slice(-1)[0] || {}).gw + ": " + f2(T.latest.total) + " (" + sgn(T.latest.total - pl.total) + "), built from the never plan, a floor." : "") +
    " The proof's tolerance is about " + f1(tol) + " points.";
}
/* E-236: the armband every surface prints (C1 rule 2, then any Solio Analytics tie-break), and the second view's sentence per game (N3) */
const SOL = require(path.join(ROOT, "pipeline", "solio.cjs"));
const SOLP = PRE && PRE.hash === PLAN.hash && PRE.solio ? PRE.solio : null;
const ARM = SOL.printedArmband(SOLP ? SOLP.tieBreaks : null, PLAN, MC);
const SHORTW = { "no-feed": "no copy from Solio Analytics", "other-gw": "its copy is for another gameweek", "before-first": "they start with GW" + SOL.FIRST_GW, "after-deadline": "its copy came after the deadline",
  "deadline-mismatch": "the deadlines differ", stale: "its copy was last read over 12 hours before our data", "other-block": "matched to other data", "no-level": "no tolerance to call level" };
const secondView = (game, src) => {
  if (!SOLP || !SOLP.ok) return " Second view (Solio Analytics): not used for GW" + gw + " (" + (SOLP ? SHORTW[SOLP.unusable] || SOLP.why : "no copy from Solio Analytics") + ").";
  if (!SOLP.usable) return " Second view (Solio Analytics): not used for GW" + gw + " (" + (SHORTW[SOLP.unusable] || SOLP.unusable) + ").";
  const L = ((SOLP.tieBreaks[game] || {}).lineups || []).find((x) => x.source === src), items = L ? L.decisions.filter((d) => d.outcome === "taken").map((d) => SOL.shortItem(d, nm)) : [];
  const n = (SOLP.record && SOLP.record.verdict) ? SOLP.record.verdict.countable : 0;
  return " Second view (Solio Analytics, its GW" + SOLP.gw + " copy of " + sast(SOLP.generatedAt) + "): " + (items.length ? "it broke " + items.length + " tie" + (items.length === 1 ? "" : "s") + ": " + items.join("; ") : "no level call needed it") +
    "; it drives nothing beyond tie-breaks (" + n + " gameweek" + (n === 1 ? "" : "s") + " scored).";
};
const locks = (WEEKLY.classic.locks || []).filter((i) => w.squad.includes(i)).map(nm);
let classic = "**Classic GW" + gw + ": " + lead + "** (deadline " + sast(ev.dl) + "). " +
  (wc ? w.in.length + " of fifteen change. " : "") +
  (w.in.length ? "Sell " + sells.join(", ") + "; buy " + buys.join(", ") + (hits ? " (" + hits + (hits === 1 ? " hit, −4" : " hits, −" + 4 * hits) + ")" : "") + ". " : "") +
  (wc && keeps.length ? keeps.join(", ") + (keeps.length === 1 ? " stays. " : " stay. ") : "") +
  "Captain **" + nm(ARM.cap) + "**, vice **" + nm(ARM.vice) + "**. " + cash(rp.bank) + " in the bank, " +
  (wc ? ftAfter + " free transfers kept (a wildcard week keeps the count)." : ftAfter + (ftAfter === 1 ? " free transfer" : " free transfers") + " into GW" + (gw + 1) + ".") +
  (later.length ? " Then " + later.join(", ") + "." : "") +
  (fh ? " The free hit is held (best week GW" + fh.gw + ", " + sgn(fh.gain) + ")." : "") + fhLine +
  " The plan is worth " + f2(pl.total) + " Classic expected points to GW" + last + (choice && FHT ? (pl.freeHitGw > gw ? ", " + (FHT.best.from && FHT.best.from !== "latest" ? "the plan solved with the bench boost pinned to GW" + FHT.best.pin : "the proven no-wildcard plan") + " to GW" + (pl.freeHitGw - 1) + ", the free hit in GW" + pl.freeHitGw : ", the free hit this week") + ", every week after it solved again from the squad it hands back, and the fifteen rebuilt in GW" + ((wcWeek || {}).gw || last) + ": built from proofs (the largest gap " + ((pl.gap || 0) * 100).toFixed(2) + "%), not itself a solve, so a floor."
    : choice ? ", the proven no-wildcard plan (within " + ((pl.gap || 0) * 100).toFixed(2) + "% of the best plan without a wildcard) to GW" + (((wcWeek || {}).gw || last) - 1) + " with the fifteen rebuilt in GW" + ((wcWeek || {}).gw || last) + ", a plan built from a proof, not itself a solve."
    : ", proved within " + ((pl.gap || 0) * 100).toFixed(2) + "% of the best possible.") + timing +
  (locks.length ? " " + andList(locks) + (locks.length === 1 ? " is the declared lock" : " are the declared locks") + " (at or over the C1.6 rival-ownership gate, kept on purpose)." : "") + secondView("classic", "plan");

/* the gameweek, the month and the season (15 Oct 2026) */
let horizons = "";
const H = PLAN.horizons;
if (H && H.plan && Array.isArray(H.candidates) && H.best) {
  // the same reading as the Plan tab's table (src/ui.jsx, view.horizons): the best of every plan solved on this input,
  // per horizon, and what it takes off the total to the chip stop
  const C = H.candidates, byKey = (k) => C.find((c) => c.key === k) || null, b = H.month.banked || 0, mN = H.month.name, span = "GW" + H.month.start + "–" + H.month.stop;
  const costC = (c) => H.plan.season - c.score.season;
  // E-181: under the manager's choice a candidate that plays the wildcard in another week breaks his rule; never "free"
  const breaks = (c) => !!choice && !!wcWeek && (c.chips || []).some((x) => x.chip === "wildcard" && x.gw !== wcWeek.gw);
  // E-233 (4 Dec 2026): Bench Boost now's gain in its week counted with the game's substitutions, from data/pre.json bbSubs (same hash only)
  const bbw = PRE && PRE.hash === PLAN.hash && PRE.bbSubs && Array.isArray(PRE.bbSubs.weeks) ? PRE.bbSubs.weeks.find((w) => w && w.path === "bbNow" && w.gw === gw && Number.isFinite(w.simGain) && Number.isFinite(w.epGain)) : null;
  const subsTxt = (c, label, tg) => bbw && c.key === "bbnow" && label === "GW" + gw ? ", which adds about " + f1(bbw.simGain) + " with substitutions counted, " + f1(Number.isFinite(tg) ? tg : bbw.epGain) + " on expected points" : "";
  /* E-239 (C, findings 11 and 27): Wildcard 1 now with the Free Hit (timing.nowFh, the path the Plan tab's Wildcard-now table
     prints) is not among the candidates. Where it beats the plan on a horizon by more than the tolerance the plan is the best
     found only with Wildcard 1 in his week, and the line says by how much; within the tolerance it says level. */
  const NF = CC.nowFhHorizons(PLAN), nfD = (hk, mine) => (NF && Number.isFinite(NF[hk]) ? NF[hk] - mine : null);
  const bestTxt = (hk, mine) => { const d = nfD(hk, mine);
    const tl = Number.isFinite(H.tol) ? H.tol : tol;   // the same tolerance the Plan tab's table reads
    return d !== null && d > tl ? " (the best found with Wildcard 1 in GW" + NF.planWc + " (selected plan); Wildcard 1 now scores " + f1(d) + " more)"
      : d !== null && Math.abs(d) <= tl ? " (level with Wildcard 1 now, " + sgn(d) + ", inside the tolerance)" : " (the best found)"; };
  const bitC = (c, label, mine, best, hk, mineRaw) => !c ? "" : label + " " + f1(mine) + (c.key === "plan" || best - mine <= 0.05 ? bestTxt(hk, mineRaw) :
    " (best found " + f1(best) + " with \u201c" + c.label + "\u201d" + subsTxt(c, label, best - mine) + ", costing " + f1(costC(c)) + " to GW" + last + (breaks(c) ? ", but it plays the wildcard in GW" + c.chips.find((x) => x.chip === "wildcard").gw + ", against your GW" + wcWeek.gw + " choice" : costC(c) <= tol + 1e-9 ? ", inside the tolerance: a free choice" : "") + ")");
  const bg = byKey(H.best.gameweek), bm = byKey(H.best.month), bs = byKey(H.best.season);
  horizons = "**Gameweek, month and season** (the manager's ask of 15 Oct 2026; Classic expected points, hits off). " +
    [bitC(bg, "GW" + gw, H.plan.gameweek, bg && bg.score.gameweek, "gameweek", H.plan.gameweek),
     bitC(bm, mN + " (" + span + ", " + f0(b) + " banked)", b + H.plan.month, bm && b + bm.score.month, "month", H.plan.month),
     bitC(bs, "to GW" + last + (H.seasonBanked !== null && H.seasonBanked !== undefined ? " (+" + f0(H.seasonBanked) + " banked)" : ""), H.plan.season, bs && bs.score.season, "season", H.plan.season)]
      .filter(Boolean).join(" · ") + ". The plan of record is never replaced by a lens or a timing case; the Plan tab shows what each would change.";
}

/* Draft */
const dev = (MC.draft.events || {})[String(gw)] || {};
// E-263: before the run each line also says whether it is a first choice or whose backup it is (the second part of its reason)
const cl = (WEEKLY.draft.claims || []).map((c) => { const w = c.why ? c.why.split(",") : [""]; return w[0] + (!MC.draft.waiversProcessed && w[1] && /^ backup/.test(w[1]) ? "," + w[1].split(":")[0] : ""); });
const cs = PRE && PRE.claims ? PRE.claims : null;
let draft = "**Draft GW" + gw + ": " + (cl.length ? cl.length + (MC.draft.waiversProcessed ? (cl.length === 1 ? " move" : " moves") : (cl.length === 1 ? " claim" : " claims")) : (MC.draft.waiversProcessed ? "no move" : "no claim")) + "** (" +
  (dev.wv ? (MC.draft.waiversProcessed ? "waivers settled " : "waivers settle ") + sast(dev.wv) : "waiver time not in the feed") + (dev.tr ? "; trades close " + sast(dev.tr) : "") + "). " +
  (MC.draft.waiversProcessed
    ? (function () {
        // after the run (E-203): weekly.cjs writes the free agents to sign now in claims, and the locked players worth a
        // claim at the next run in next_run, each drop taken from the roster the signings leave
        // page review finding 1 (11 Dec 2026): a next-run claim the Draft assault collapsed (the weekly plan replaces him on
        // arrival with a free agent who scores more that week) is not lodged; it is named apart, as the app's sheet does
        const DA = PRE && PRE.hash === PLAN.hash && PRE.draftAssault && PRE.draftAssault.ok && Number(PRE.draftAssault.gw) === gw && PRE.draftAssault.best && Array.isArray(PRE.draftAssault.best.collapsed) ? PRE.draftAssault.best.collapsed.filter((c) => c && P[c.add] && P[c.drop] && P[c.by]) : [];
        const colKey = DA.map((c) => nm(c.add) + " for " + nm(c.drop));
        const nr = WEEKLY.draft.next_run, nx = nr && Array.isArray(nr.claims) ? nr.claims.map((c) => c.why ? c.why.split(",")[0] : "").filter((t) => colKey.every((k) => t.indexOf(k + " (") !== 0 && t !== k)) : [];
        const colTxt = DA.length ? DA.map((c) => nm(c.add) + " for " + nm(c.drop) + " is not claimed: the week-by-week plan would replace " + nm(c.add) + " with " + nm(c.by) + " in GW" + c.gw + " before he plays, because " + nm(c.by) + " scores more that week" + (c.instead && P[c.instead.add] && P[c.instead.drop] ? "; it signs " + nm(c.instead.add) + " for " + nm(c.instead.drop) + " in GW" + c.gw + " instead" : "")).join(". ") + ". " : "";
        // the place is a range until the gameweek before the run is played: this league orders each run by the table
        // after the previous gameweek, bottom first (waiverPlaceRange in src/mc_analysis.js)
        const ordN = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th");
        const where = !nr ? "" : nr.place_known !== true ? "your place is not known yet"
          : "you claim " + (nr.place_min === nr.place_max ? ordN(nr.place_min) : ordN(nr.place_min) + (nr.place_max === nr.place_min + 1 ? " or " : " to ") + ordN(nr.place_max)) + " of " + nr.of +
            (nr.place_min === nr.place_max ? "" : ", set by the table after GW" + nr.order_after);
        const worth = cs && isFinite(cs.valueAfter) && isFinite(cs.valueNow) ? " Roster " + f1(cs.valueNow) + " today, " + f1(cs.valueAfter) + " after the signings (Draft expected points to GW" + M.CFG.draftEnd + ")." : "";
        const hand = cs && cs.signRecord ? cs.signRecord : null, own0 = hand && Array.isArray(hand.own) && hand.own.length ? hand.own[0] : null;   // E-315
        return (cl.length ? "Sign now, as free agents, in this order: " + cl.join("; ") + "." + worth + " " + (hand ? "Decided by hand on " + hand.at + ": " + hand.why + " " : "")
          : hand ? "Sign nobody before the GW" + gw + " deadline. Decided by hand on " + hand.at + ": " + hand.why + (own0 ? " The app's own rule, GW" + gw + " points first, would sign " + nm(own0.add) + " for " + nm(own0.drop) + "." : "") + " "
          : "Nothing to sign now: no fit free agent raises GW" + gw + "'s best eleven, or is worth a move by GW" + M.CFG.draftEnd + " at no cost to it. ") +
          (nr ? (nx.length ? "Cannot be signed this week, so claim at the next waiver run (" + sast(nr.waivers) + ", " + where + "; each drop assumes the signings above): " + nx.join("; ") + ". "
                           : "Nobody locked is worth a claim at the next waiver run (" + sast(nr.waivers) + (where ? ", where " + where.replace(/^you claim/, "you pick") : "") + "). ") + colTxt
              : "The next waiver run falls after the re-draft. ");
      })()
    : (cl.length ? "Lodge in this order: " + cl.join("; ") + ". " : "") +
  (cs && cs.record ? "Decided by hand on " + cs.record.at + ": " + cs.record.why + " " : "") +   // E-263
  (cs && isFinite(cs.valueStress) ? "Worth " + f1(cs.valueStress) + " Draft expected points to GW" + M.CFG.draftEnd + " under the stress test, a mean of " + f1(cs.meanValue) + " over " + cs.runs + " simulated waiver runs, against " + f1(cs.valueNow) + " today." : "")) + secondView("draft", "field");

/* the leagues to GW19 (the manager's ask of 15 Oct 2026: "a clear plan to win draft and all my mini leagues by the end of
   gw19"). Classic from the engine's leagueRoute on data/live.json with the plan's own weekly rate; Draft from the ported
   engine's titleRace on the app's draws and seed. Points, wins and places only: no chance of winning (E4). */
let leagues = "";
try {
  const EG = require(path.join(ROOT, "src", "engine.js")), LIVE = read("data/live.json");
  const R = EG.leagueRoute(EG.buildCtx(LIVE, null, Date.now()), { end: last, planPerWeek: pl.weeks.reduce((a, x) => a + x.epNet, 0) / pl.weeks.length });
  const st = R.leagues.filter((x) => x.started && x.leader && x.gap > 0);
  const paces = st.map((x) => x.leader.pace).filter((x) => x !== null);
  const closeG = st.filter((x) => x.overtakeGwAtGame !== null), shortG = st.filter((x) => x.overtakeGwAtGame === null);
  const atPace = st.filter((x) => x.overtakeGw !== null);
  const classicL = "Classic, " + R.weeksLeft + " gameweeks: " + st.map((x) => x.name + " −" + x.gap + " (" + f1(x.need) + " a week; the leader " +
    (x.leader.pace === null ? "unread" : "averaging " + f1(x.leader.pace)) + ", chips left " + (x.leader.chipsLeft ? (x.leader.chipsLeft.join(" ") || "none") : "unread") + ")").join("; ") +
    ". The plan expects " + f1(R.planPerWeek) + " a week; you have averaged " + f1(R.mine.pace) + ", the game " + f1(R.gamePace) +
    (paces.length ? ", the leaders " + f1(Math.min.apply(null, paces)) + " to " + f1(Math.max.apply(null, paces)) + " (chips spent included)" : "") + ". " +
    (atPace.length ? "At the leaders' pace the plan alone overtakes in " + andList(atPace.map((x) => x.name)) + ". " : "At the leaders' pace no league closes on expected points alone. ") +
    (closeG.length ? "If they fall back to the game's average it takes " + andList(closeG.map((x) => x.name + " by GW" + x.overtakeGwAtGame)) + ". " : "") +
    ((() => { const spent = st.filter((x) => x.leader.chipsLeft && x.leader.chipsLeft.length <= 2); return spent.length ? "The leaders of " + andList(spent.map((x) => x.name + " (" + (4 - x.leader.chipsLeft.length) + " spent)")) + " have already played at least two set-1 chips, so their pace so far has had help you still hold. " : ""; })()) +
    (shortG.length ? andList(shortG.map((x) => x.name)) + " need more than expected points: a choice level on expected points goes to the player and captain fewer of that league own, and the chips are the swing (you hold " + R.mine.chipsLeft.length + " of 4; the leaders " + R.chipsHeldByLeaders + " of " + 4 * st.filter((x) => x.leader.chipsLeft).length + ")." : "");
  const D = M.titleRace(MC.gw.next, Math.min(19, M.CFG.draftEndApi), EG.DRAFT_ROUTE_DRAWS, EG.DRAFT_ROUTE_SEED), me = MC.draft.me;
  const nowPts = {}; MC.draft.standings.forEach((x) => { nowPts[x.name] = x.pts; });
  const mineD = D.find((x) => x.name === me), oth = D.filter((x) => x.name !== me).sort((a, b) => b.pts - a.pts);
  const dEnd = Math.min(19, M.CFG.draftEndApi), games = MC.draft.matches.filter((m) => !m.fin && m.gw >= MC.gw.next && m.gw <= dEnd && (m.a === me || m.b === me));
  const top2 = oth.slice(0, 2).map((x) => x.name), sixes = games.filter((m) => top2.includes(m.a === me ? m.b : m.a)).map((m) => "GW" + m.gw + " " + (m.a === me ? m.b : m.a));
  const myRank = (MC.draft.standings.find((x) => x.name === me) || {}).rank;
  const needW = Math.max(0, Math.ceil((oth[0].pts - nowPts[me]) / 3 - 1e-9));
  const strongest = oth.slice().sort((a, b) => b.strength - a.strength)[0];
  const draftL = "Draft, " + games.length + " matches to GW" + dEnd + ": " + (myRank ? "rank " + myRank + " of " + MC.draft.standings.length + " on " : "") + nowPts[me] + " league points. The engine's race (" +
    EG.DRAFT_ROUTE_DRAWS + " draws, today's rosters) expects " + f1(mineD.pts) + " against " + f1(oth[0].pts) + " for " + oth[0].name + ": first takes about " + Math.ceil(oth[0].pts) + (needW > games.length
      ? ", out of reach by GW" + dEnd + " (" + games.length + " wins from " + games.length + " would reach " + (nowPts[me] + 3 * games.length) + "). "
      : ", so about " + needW + " wins of " + games.length + " against " + f1((mineD.pts - nowPts[me]) / 3) + " expected. ") + (sixes.length ? sixes.length + " are six-pointers (" + sixes.join(", ") + "). " : "") +
    "Your eleven is expected to score " + f1(mineD.strength) + " a week" + (strongest && mineD.strength >= strongest.strength ? ", the most in the league: the deficit is the table, not the team." : " against " + f1(strongest.strength) + " for the strongest.");
  leagues = "**Leagues to GW19** (the manager's ask of 15 Oct 2026; Classic and Draft never added together; points, wins and places, no chance of winning, E4). " + classicL + " " + draftL;
} catch (e) { leagues = "**Leagues to GW19:** not written (" + e.message + ")."; }

/* flags */
const dIds = M.draftRoster().map((p) => p.id);
const cf = own.filter(flagged).map(flagTxt), df = dIds.filter(flagged).map(flagTxt), pf = w.squad.filter(flagged).map(flagTxt);
const flags = "**Flags on both fifteens (" + date + "):** Classic — " + (cf.length ? cf.join(", ") : "none") + ". Draft — " + (df.length ? df.join(", ") : "none") + ". " +
  (pf.length ? "The plan's GW" + gw + " fifteen carries " + pf.join(", ") + "." : "The plan's GW" + gw + " fifteen carries no flagged player.");

/* carried over: the history paragraph and the Tournament / F4 sentences */
const cm = fs.readFileSync(path.join(ROOT, "CLAUDE.md"), "utf8");
const a = cm.indexOf("# PART M"), z = cm.indexOf("\n---\n", a);
if (a < 0 || z < 0) { console.error("partm.cjs: no Part M in CLAUDE.md"); process.exit(3); }
const old = cm.slice(a, z);
const hm = old.match(/\*\*What happened to the plans before this one\.\*\*[\s\S]*?(?=\n\n\*\*)/);
let history = hm ? hm[0].trim() : "**What happened to the plans before this one.** (no earlier record in this file)";
if (opt("--replaced")) history += " " + opt("--replaced").trim();
const tm = old.match(/\*\*Tournament:\*\*[\s\S]*$/);
const used = (MC.classic.chipsUsed || []).map((c) => c.name + " GW" + c.gw);
const chips = "**Chips:** " + (used.length ? "used " + used.join(", ") : "all four of both sets unused") + ". Set 1 expires at the GW" + MC.rules.chipStop + " deadline." + (tm ? " " + tm[0].trim() : "");

/* the month's leagues and the full season (data/pre.json, written on this data by precompute; the manager's asks of 30 Nov 2026) */
let monthL = "", seasonL = "";
if (PRE && PRE.hash === PLAN.hash && PRE.december && PRE.december.ok) {
  const R = PRE.december, pc = (x) => Math.round(x * 100) + "%";
  // E-229: the calibrated chance leads where the block carries one (firstCal, pipeline/december.cjs); the drawn figure is named as drawn
  const c99 = (x) => Math.min(99, Math.max(1, Math.round(x * 100)));
  const calOk = (c) => !!c && [c.p, c.lo, c.hi].every((x) => typeof x === "number" && isFinite(x) && x >= 0 && x <= 1) && c.lo <= c.hi;
  const firstS = (S) => calOk(S.firstCal) ? "in about " + c99(S.firstCal.p) + "% after adjustment (range " + c99(S.firstCal.lo) + " to " + c99(S.firstCal.hi) + "%" + "; " + pc(S.first) + " of draws as drawn)" : "in " + pc(S.first) + " of draws, as drawn";
  const CE = PRE.certainty && PRE.certainty.hash === PLAN.hash && PRE.certainty.entries ? PRE.certainty.entries : {};
  const h2hCal = (m) => { const e = CE["d-h2h-" + m.gw]; return e && e.ok === true && typeof e.p === "number" && isFinite(e.p) && e.p >= 0 && e.p <= 1 ? e.p : null; };
  // the drawn figure on the same count (a tie as half), and both rounded down as the app rounds them
  const h2hRaw = (m) => { const e = CE["d-h2h-" + m.gw]; return e && typeof e.pRaw === "number" && isFinite(e.pRaw) && e.pRaw >= 0 && e.pRaw <= 1 ? e.pRaw : null; };
  const fl = (x) => Math.min(99, Math.max(1, Math.floor(x * 100 + 1e-9))) + "%";
  const dm = R.draft && Array.isArray(R.draft.matches) ? R.draft.matches.filter((x) => x.ok) : [], allCal = dm.length > 0 && dm.every((x) => h2hCal(x) !== null);
  monthL = "**" + R.month.name + " leagues** (GW" + R.gws[0] + "–" + R.gws[R.gws.length - 1] + (R.banked && R.banked.length ? ", with GW" + R.banked[0] + (R.banked.length > 1 ? "–" + R.banked[R.banked.length - 1] : "") + " banked" : "") + "; Classic only; a model, " + R.draws + " draws on shared scorelines; rival picks as of " + (R.liveAt || "?") + "). The plan scores " + f1(R.me.mean) + " in the simulation. " +
    R.leagues.map((L) => L.name + ": first " + firstS(L.held) + " if the rivals hold their teams, " + firstS(L.chips) + " once their chips and transfers are counted" +
      (L.chips.toBeat ? " (to beat: " + L.chips.toBeat.name + ", " + f1(L.chips.toBeat.mean) + ")" : "") + "; captain " + L.captain.name + " shared by " + L.captain.sharedBy + " of " + L.captain.of + (L.missing ? " (" + L.missing + " rivals unread)" : "")).join("; ") + ". " +
    (R.draft && Array.isArray(R.draft.matches) && R.draft.matches.length ? "Draft, apart" + (allCal ? " (the chance of coming out ahead after calibration, a tie as half, rounded down; the drawn figure on the same count in brackets)" : " (as drawn)") + ": " +
      R.draft.matches.map((m) => "GW" + m.gw + " v " + m.opp + (m.ok ? " " + (allCal ? fl(h2hCal(m)) + (h2hRaw(m) !== null ? " (" + fl(h2hRaw(m)) + ")" : "") : pc(m.win)) : "")).join(", ") + ", about " +
      (allCal ? f1(dm.reduce((s, x) => s + h2hCal(x), 0)) + " wins expected" + (dm.every((x) => h2hRaw(x) !== null) ? " (" + f1(dm.reduce((s, x) => s + h2hRaw(x), 0)) + " as drawn)." : ".") : R.draft.expectedWins + " wins expected.") : "");
}
if (PRE && PRE.hash === PLAN.hash && PRE.season && PRE.season.delta && PRE.season.paths) {
  // the review of 30 Nov 2026: the wildcard's timing is compared between paths that all hold the free hit (latest, solver,
  // never); the plan against latest is the free hit's own worth; "level after GW19" is read against each path's proof
  const Z = PRE.season, d = Z.delta, P4 = Z.paths, g = Z.from - 1;
  const tolOf = (a, b) => (Number(P4[a] && P4[a].tol) || 0) + (Number(P4[b] && P4[b].tol) || 0);
  // E-252: what the other first-set chips are doing is read from the chip record, and "the plan is the latest path" as the app reads it
  const otherHeld = ["bboost", "3xc"].filter((n) => CC.chipInHand(MC, g, n));   // says nothing about a chip still in hand: only its absence is claimed
  const planIsLatest = CC.samePath(PLAN.plan && PLAN.plan.weeks, PLAN.timing && PLAN.timing.latest && PLAN.timing.latest.weeks);
  const after = (k, a, b) => Math.abs(d[k].rest) <= tolOf(a, b) ? "level after GW" + g + " within the solves' proofs (" + sgn(d[k].rest) + ")" : sgn(d[k].rest) + " after GW" + g + ", outside the solves' proofs";
  seasonL = "**Full season, the first wildcard** (a model to GW" + Z.to + "; GW" + Z.from + "–" + Z.to + " solved in windows from where each path leaves the squad after GW" + g + "). " +
    (d.wc_timing ? (Z.fhHeld !== false ? "Like for like, every path holding the free hit: " : "Every path from the same squad" + (otherHeld.length ? "" : ", with no other first-set chip left") + ": ") + "Wildcard 1 in GW19 scores " + f1(P4.latest.season) + "; in GW" + ((/GW(\d+)/.exec(P4.solver.label) || [])[1] || "?") + ", as the solver would, " + f1(P4.solver.season) +
      " (" + sgn(d.wc_timing.season) + " for GW19: " + sgn(d.wc_timing.window) + " to GW" + g + ", " + after("wc_timing", "latest", "solver") + "); never, " + f1(P4.never.season) + " (" + sgn(d.wc_vs_none.season) + " for GW19). " +
      // E-251: where the plan of record IS Wildcard 1 in GW19 (one solve for both), it is not set against itself
      (planIsLatest ? "Your plan is Wildcard 1 in GW19: " + f1(P4.plan.season) + " (" + sgn(d.plan_vs_solver.season) + " on the solver's best)."
        : CC.planSeasonLead(pl.weeks) + ": " + f1(P4.plan.season) + " (" + sgn(d.freehit.season) + " on Wildcard 1 GW19 alone, " + sgn(d.plan_vs_solver.season) + " on the solver's best).")
      : "Your plan " + f1(P4.plan.season) + "; the solver's own best " + f1(P4.solver.season) + " (" + sgn(d.plan_vs_solver.season) + " for yours); no first wildcard " + f1(P4.never.season) + " (" + sgn(d.plan_vs_never.season) + " for yours).") +
    (Z.proven ? "" : " Not every window is proven to 1%.");
}
const block = ["# PART M — CURRENT PLAN (v110 · " + date + " · verify before trusting)",
  "> The plan of record is `data/plan.json` (the optimiser's, replayed from the rules) and `data/weekly.js`, which\n> `pipeline/weekly.cjs` writes from it. Nothing here is an input: this block is the human-readable copy, written\n> by `pipeline/partm.cjs` from those files at the moment of writing, dated, and it carries the record of the plan it replaced.",
  history, classic].concat(horizons ? [horizons] : []).concat(seasonL ? [seasonL] : []).concat([draft]).concat(leagues ? [leagues] : []).concat(monthL ? [monthL] : []).concat([flags, chips]).join("\n\n") + "\n";
// E-212 (30 Nov 2026): a sentence assembled from data must never reach the file as NaN, undefined or an object's name
const junk = block.match(/NaN|undefined|\[object Object\]/);   // no \b: "GW15NaN0" has no word boundary around NaN
if (junk) { console.error("partm.cjs refused: the block carries '" + junk[0] + "' near: " + block.slice(Math.max(0, junk.index - 120), junk.index + 40)); process.exit(3); }
if (args.includes("--print")) { process.stdout.write(block); process.exit(0); }
fs.writeFileSync(path.join(ROOT, "CLAUDE.md"), cm.slice(0, a) + block + cm.slice(z));
console.log("partm.cjs wrote Part M of CLAUDE.md for GW" + gw + " (" + date + "), plan " + PLAN.hash);
