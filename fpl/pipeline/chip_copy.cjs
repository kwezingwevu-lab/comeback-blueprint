/* pipeline/chip_copy.cjs — E-239 (B, 11 Dec 2026). Part M's sentences about a path name the chips that path actually plays,
   read from its own weeks, never a fixed pair. After the Bench Boost was played in GW14 Part M still said "Your plan adds the
   free hit and moves the bench boost" although no path plays one in GW15-19. The app's own copy (src/ui.jsx planChipCopy)
   reads the same weeks the same way; qa/components.cjs holds both to the rule and plants a plan with the Bench Boost in hand. */
"use strict";
const NAME = { wildcard: "wildcard", freehit: "free hit", bboost: "bench boost", "3xc": "triple captain" };
/* the chips a list of planned weeks plays, in week order, leaving out those in skip */
function pathChips(weeks, skip) {
  const out = [], sk = Array.isArray(skip) ? skip : [];
  (Array.isArray(weeks) ? weeks : []).forEach((w) => {
    if (w && typeof w.chip === "string" && NAME[w.chip] && !sk.includes(w.chip) && Number.isFinite(Number(w.gw))) out.push({ chip: w.chip, gw: Number(w.gw), name: NAME[w.chip] });
  });
  return out;
}
/* the season line's lead: the free hit and any bench boost the plan of record plays */
function planSeasonLead(weeks) {
  const c = pathChips(weeks, ["wildcard"]), has = (k) => c.some((x) => x.chip === k);
  return has("freehit") ? "Your plan adds the free hit" + (has("bboost") ? " and moves the bench boost" : "") : has("bboost") ? "Your plan moves the bench boost" : "Your plan";
}
/* E-239 (C): Wildcard 1 now with the Free Hit (PLAN.timing.nowFh) scored on the horizons' own terms (the first planned week, the
   planned weeks inside the month with the banked weeks apart, the total to the chip stop), only when it is the path the Plan tab's
   Wildcard-now table prints (weeks lined up with the plan's, the wildcard in another week). The same reading as src/ui.jsx
   nowFhHorizons; qa/components.cjs holds the two equal. */
function nowFhHorizons(PLAN) {
  const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v), fin = (x) => typeof x === "number" && Number.isFinite(x);
  const A = isO(PLAN) && isO(PLAN.plan) ? PLAN.plan : null, B = isO(PLAN) && isO(PLAN.timing) ? PLAN.timing.nowFh : null, M = isO(PLAN) && isO(PLAN.horizons) ? PLAN.horizons.month : null;
  if (!A || !isO(B) || !Array.isArray(A.weeks) || !Array.isArray(B.weeks) || A.weeks.length !== B.weeks.length || !A.weeks.length || !isO(M) || !fin(M.start) || !fin(M.stop)) return null;
  if (!A.weeks.every((w, i) => isO(w) && isO(B.weeks[i]) && B.weeks[i].gw === w.gw && fin(B.weeks[i].epNet))) return null;
  const wcA = A.weeks.find((w) => w.chip === "wildcard"), wcB = B.weeks.find((w) => w.chip === "wildcard");
  if (!wcA || !wcB || wcA.gw === wcB.gw) return null;
  return { gameweek: B.weeks[0].epNet, month: B.weeks.filter((w) => w.gw >= M.start && w.gw <= M.stop).reduce((a, w) => a + w.epNet, 0),
    season: B.weeks.reduce((a, w) => a + w.epNet, 0), planWc: wcA.gw, nowWc: wcB.gw };
}
/* E-251 (16 Dec 2026): is a first-set chip still in hand for the planning window? The same reading pipeline/export.js gives
   the solver (classic.chipsUsed up to the chip stop), so every stage that words a path says "held" of a chip only while it
   is. After the GW15 Free Hit the season view, the certainty labels and Part M went on saying "the free hit held". */
function chipInHand(DATA, cEnd, name) {
  const used = DATA && DATA.classic && Array.isArray(DATA.classic.chipsUsed) ? DATA.classic.chipsUsed : [];
  return !used.some((c) => c && c.name === name && Number(c.gw) <= Number(cEnd));
}
module.exports = { pathChips, planSeasonLead, nowFhHorizons, chipInHand };
