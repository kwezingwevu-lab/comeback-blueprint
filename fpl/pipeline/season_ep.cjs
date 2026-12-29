#!/usr/bin/env node
/* pipeline/season_ep.cjs — the inputs of the full-season view (the manager's ask of 30 Nov 2026: "a view on the points
   delta for the full season if I take the first wildcard after GW18 but before the GW19 deadline").

   node pipeline/season_ep.cjs [--data data/mc_data.json] [--plan data/plan.json] [--out data/season_in.json]

   Writes, for every player the solver sees, the engine's expected points for each gameweek after the planning window to
   the end of the season (the same M.ep the export gives the solver, rounded the same way), and the state each path leaves
   after its last planned week (squad, bank, free transfers, set-one chips, and which of the input fifteen it never sold):
     plan    the plan of record (the free hit and bench boost in their best December pair, Wildcard 1 in GW19),
     latest  Wildcard 1 in GW19 with the free hit held (timing.latest: the plan before the free hit was placed),
     solver  the solver's own best (timing.now: the wildcard where it wants it, the free hit held),
     never   no first wildcard at all (timing.never, the free hit held).
   latest, solver and never all hold the free hit, so the wildcard's timing is compared like for like between them; the
   plan against latest is the free hit's own worth (the review of 30 Nov 2026). pipeline/season.py solves the rest of the
   season from each state. Prices are held at today's (a model can't know them). The plan digest (planKey) ties the result
   to this exact plan file, not only to the data: a re-solve on the same data gives another digest, and precompute.cjs
   folds the season view only when both match. Refuses, naming why, when the plan was made on other data. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");

// the digest of what the season view is computed from: every path's weeks (squad, chip, bank, free transfers)
function planKey(PLAN) {
  const T = (PLAN && PLAN.timing) || {};
  const wk = (pl) => (pl && Array.isArray(pl.weeks) ? pl.weeks.map((w) => [w.gw, w.chip || null, (w.squad || []).slice().sort((a, b) => a - b), w.bank, w.ftBefore, w.used]) : null);
  // E-220: the Wildcard 1 now path joins the digest only when the plan file carries it, so a block without it keeps its key
  const parts = [wk(PLAN && PLAN.plan), wk(T.latest), wk(T.now), wk(T.never)];
  if (T.nowFh) parts.push(wk(T.nowFh));
  return crypto.createHash("sha1").update(JSON.stringify(parts)).digest("hex").slice(0, 16);
}
module.exports = { planKey };

if (require.main === module) {
  const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? path.resolve(argv[i + 1]) : path.join(ROOT, d); };
  const DATA_P = opt("--data", "data/mc_data.json"), PLAN_P = opt("--plan", "data/plan.json"), OUT_P = opt("--out", "data/season_in.json");
  const refuse = (m) => { console.log("season_ep.cjs refused: " + m); process.exit(3); };
  const DATA = JSON.parse(fs.readFileSync(DATA_P, "utf8")), PLAN = JSON.parse(fs.readFileSync(PLAN_P, "utf8"));
  const M = require(path.join(ROOT, "src", "mc_engine.js")).create(DATA);
  const input = require(path.join(ROOT, "pipeline", "export.js")).buildInput(DATA, M);
  if (PLAN.hash !== input.hash) refuse("the plan was made on other data (plan " + PLAN.hash + ", data " + input.hash + ")");
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const cEnd = M.CFG.classicEnd, last = 38, gws = [];
  for (let g = cEnd + 1; g <= last; g++) gws.push(g);
  const ids = input.players.map((p) => p.id);
  const ep = {};
  DATA.players.filter((p) => ids.includes(p.id)).forEach((p) => { ep[p.id] = gws.map((g) => r3(M.ep(p, g))); });
  const maxFt = DATA.rules.maxFt, own0 = new Set(input.classic.squad);
  // the state a plan leaves after its last week: the ledger from the rules (Part N1), as plan.cjs replays it. orig is the part
  // of the input fifteen held in every non-free-hit week (never sold), which keeps its selling price; anyone else was bought
  // at today's price.
  function endState(pl, label) {
    if (!pl || pl.ok === false || !Array.isArray(pl.weeks) || !pl.weeks.length) return null;
    const w = pl.weeks[pl.weeks.length - 1], chipWeek = w.chip === "wildcard" || w.chip === "freehit";
    const ft = chipWeek ? w.ftBefore : Math.max(1, Math.min(maxFt, w.ftBefore - w.used + 1));
    const played = pl.weeks.filter((x) => x.chip).map((x) => x.chip);
    let orig = new Set(own0);
    pl.weeks.filter((x) => x.chip !== "freehit").forEach((x) => { const s = new Set(x.squad); orig = new Set([...orig].filter((i) => s.has(i))); });
    return { label, total: pl.total, gws: pl.weeks.map((x) => x.gw), squad: w.squad.slice(), bank: w.bank, ft, chipsPlayed: played, orig: [...orig],
      weeks: pl.weeks.map((x) => ({ gw: x.gw, chip: x.chip || null, epNet: x.epNet })) };
  }
  const T = PLAN.timing || {};
  const wcOf = (pl) => ((pl && pl.weeks) || []).find((x) => x.chip === "wildcard");
  // E-251: "the free hit held" is said only while it is in hand. Once it is played every path simply has none, the plan of
  // record and "latest" are the same plan, and pipeline/season.py solves the rest of the season once for both.
  const fhHeld = require(path.join(ROOT, "pipeline", "chip_copy.cjs")).chipInHand(DATA, cEnd, "freehit");
  const paths = {
    plan: endState(PLAN.plan, "your plan: " + (PLAN.plan.chipChoice ? PLAN.plan.chipChoice.split(":")[0] + ", " : "") + "Wildcard 1 GW" + ((wcOf(PLAN.plan) || {}).gw || "?")),
    latest: endState(T.latest, "Wildcard 1 GW" + ((wcOf(T.latest) || {}).gw || "?") + (fhHeld ? ", the free hit held" : "")),
    solver: endState(T.now, "the solver's own best (Wildcard 1 GW" + ((wcOf(T.now) || {}).gw || "?") + ")"),
    never: endState(T.never, "no first wildcard before GW" + (cEnd + 1)),
  };
  Object.keys(paths).forEach((k) => { if (!paths[k]) refuse("the plan file has no '" + k + "' path"); });
  // E-220: Wildcard 1 now with the free hit and bench boost in their best December pair, beside the plan of record (optional)
  if (T.nowFh) {
    const nf = endState(T.nowFh, "Wildcard 1 GW" + T.nowFh.wcGw + " (now), free hit GW" + T.nowFh.fhGw + (T.nowFh.bbGw ? ", bench boost GW" + T.nowFh.bbGw : ""));
    if (nf) paths.nowfh = nf;
  }
  const sell = Object.assign({}, input.classic.sell);
  const out = { hash: input.hash, planKey: planKey(PLAN), at: PLAN.at, from: cEnd + 1, to: last, gws, ep, sell, maxFt, clubLimit: DATA.rules.clubLimit,
    usedBefore: (DATA.classic.chipsUsed || []).filter((c) => c.gw <= cEnd).map((c) => c.name), fhHeld, paths };
  fs.writeFileSync(OUT_P, JSON.stringify(out));
  console.log("season_ep.cjs wrote " + path.relative(ROOT, OUT_P) + " · hash " + out.hash + " · plan " + out.planKey + " · GW" + gws[0] + "–" + last + " for " + Object.keys(ep).length + " players · paths " +
    Object.keys(paths).map((k) => k + " " + paths[k].total + " (bank " + paths[k].bank + ", " + paths[k].ft + " FT, chips " + (paths[k].chipsPlayed.join("/") || "none") + ", " + paths[k].orig.length + " never sold)").join(" · "));
}
