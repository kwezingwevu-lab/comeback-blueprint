"use strict";
// A separately dated result for previews made between weekly refreshes.
// Read the official entry from stdin. Never persist the input or identifiers.
const {collect} = require("../pipeline/cup_results.cjs");
function note(entry, live) {
  if (!entry || entry.id !== live.entry.id) throw new Error("Wrong entry");
  const last = collect(entry, live.events).filter(m => m.winner !== null).at(-1);
  if (!last) return null;
  const e = live.events.find(x => x.id === last.event);
  if (!e.finished || !Number.isFinite(Date.parse(e.deadline_time))) throw new Error("Unconfirmed cup week");
  return {gw:e.id, deadline:e.deadline_time, won:last.winner===entry.id, mine:last.mine, theirs:last.theirs};
}
if (require.main === module) {
  const result = note(JSON.parse(require("node:fs").readFileSync(0,"utf8")),require("../data/live.json"));
  if (result) console.log(JSON.stringify({...result, checked:new Date().toISOString()}));
}
module.exports = note;
