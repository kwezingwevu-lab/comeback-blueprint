/* verify-tests/shift.cjs — copies of the committed snapshot and engine block moved to a later next gameweek (read only). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = "/home/user/comeback-blueprint/fpl";
const rd = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const clone = (x) => JSON.parse(JSON.stringify(x));
function shiftLive(LIVE, G) {
  const L = clone(LIVE);
  L.current_event = G - 1; L.next_event = G;
  if (Array.isArray(L.events)) L.events.forEach((e) => { e.is_current = e.id === G - 1; e.is_next = e.id === G; e.is_previous = e.id === G - 2; e.finished = e.id <= G - 1; });
  return L;
}
function shiftMC(MC, G) {
  const M = clone(MC);
  M.gw.next = G; M.gw.live = G - 1; M.gw.lastDone = G - 1;
  M.gw.events.forEach((e) => { e.fin = e.id <= G - 1; });
  return M;
}
module.exports = { ROOT, rd, clone, shiftLive, shiftMC };
