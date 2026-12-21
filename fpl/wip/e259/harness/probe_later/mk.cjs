/* Probe (read only on the repo): a copy of sweep6c/comp_mu.cjs that can also play the block after the re-draft
   (RD_NULL=1: MC.draft.league.redraft null, as the bake writes once the 5 Jan re-draft is done, and the committed PRE.matchups
   Draft half as a refresh would then write it: horizon 38, no re-draft, no fixtures after). Line 2254's known unguarded read
   (accepted, E-260) is given a stand-in so the run reaches the matches section. */
"use strict";
const fs = require("fs"), path = require("path");
const rep = (s, from, to) => { const k = s.split(from).length - 1; if (k !== 1) throw new Error("anchor " + k + " times: " + from.slice(0, 70)); return s.split(from).join(to); };
let s = fs.readFileSync(path.join(__dirname, "..", "sweep6c", "comp_mu.cjs"), "utf8");
s = rep(s, 'console.log("# review4: the app block moved to next GW" + SG); }',
  'console.log("# review4: the app block moved to next GW" + SG); }\nif (process.env.RD_NULL && MCB.MC) { MCB.MC.draft.league.redraft = null; const d = MCB.PRE && MCB.PRE.matchups && MCB.PRE.matchups.draft; if (d && typeof d === "object") { d.redraft = null; d.horizon = 38; d.later = []; } console.log("# probe: re-draft done (redraft null, Draft horizon 38, no fixtures after)"); }');
s = rep(s, 'const next = MB.gw.next, rd = MB.draft.league.redraft, hz = rd.fromGw - 1;', 'const next = MB.gw.next, rd = MB.draft.league.redraft || { fromGw: 39, at: "2027-05-30T00:00:00Z" }, hz = rd.fromGw - 1;');
fs.writeFileSync(path.join(__dirname, "comp_rd.cjs"), s);
console.log("wrote comp_rd.cjs");
