/* What every script of this folder needs to know: where the app is, where the pulled feeds and the outputs go, and
   which fifteen is being weighed.
   WORK stays outside the repository on purpose: the league feeds carry other managers' names (see qa/privacy.cjs). */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");                                   // fpl/
const WORK = path.resolve(process.env.GW_WORK || path.join(os.tmpdir(), "gw19_start"));
if (!path.relative(path.resolve(ROOT, ".."), WORK).startsWith("..")) {
  console.error("GW_WORK is inside the repository (" + WORK + "). Put it outside: the feeds are never committed.");
  process.exit(2);
}
fs.mkdirSync(WORK, { recursive: true });
const json = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
/* A file of the work folder; a missing one says which command makes it. */
const work = (f) => {
  const p = path.join(WORK, f);
  if (!fs.existsSync(p)) {
    console.error("missing " + p + ": run pull.sh" + (f === "squad_money.json" ? ", then money.cjs," : "") + " first.");
    process.exit(2);
  }
  return json(p);
};
/* The data block the engine runs on: the one in the tree, or a saved copy named by MC_DATA. */
const block = () => json(process.env.MC_DATA || path.join(ROOT, "data", "mc_data.json"));
const engine = (MC) => require(path.join(ROOT, "src", "mc_engine.js")).create(MC);
/* The wildcard plan of record. Its ids are read here and typed nowhere, so a re-solved fifteen is weighed as it stands. */
function plan() {
  const f = path.join(ROOT, "data", "next_plan.json");
  if (!fs.existsSync(f)) { console.error("data/next_plan.json is gone: these scripts weigh the plan it holds."); process.exit(2); }
  const p = json(f);
  return { PLAN: p.classic.fifteen, G0: p.gw, G1: p.classic.to, claims: p.draft.claims };
}
/* Kept, bought and sold, from the fifteen and the players he owns. */
const split = (PLAN, owned) => ({
  KEEP: PLAN.filter((i) => owned.includes(i)),
  BUY: PLAN.filter((i) => !owned.includes(i)),
  SELL: owned.filter((i) => !PLAN.includes(i))
});
module.exports = { ROOT, WORK, json, work, block, engine, plan, split };
