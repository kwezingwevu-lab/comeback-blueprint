"use strict";
const fs = require("fs"), path = require("path");
const rep = (s, from, to) => { const k = s.split(from).length - 1; if (k !== 1) throw new Error("anchor " + k + " times: " + from.slice(0, 70)); return s.split(from).join(to); };
let s = fs.readFileSync(path.join(__dirname, "comp_mu.cjs"), "utf8");
s = rep(s, 'console.log("# review4: the app block moved to next GW" + SG); }',
  'console.log("# review4: the app block moved to next GW" + SG); }\nif (process.env.RD_NULL && MCB.MC) { MCB.MC.draft.league.redraft = null; const d = MCB.PRE && MCB.PRE.matchups && MCB.PRE.matchups.draft; if (d && typeof d === "object") { d.redraft = null; d.horizon = 38; d.later = []; } console.log("# probe: re-draft done (redraft null, Draft horizon 38, no fixtures after)"); }\nif (process.env.FEED_FAIL && MCB.PRE && MCB.PRE.matchups && MCB.PRE.matchups.classic) { MCB.PRE.matchups.classic = { game: "classic", ok: false, why: "the cup and head-to-head feed could not be read (planted)", record: [], weeks: [], later: [] }; console.log("# probe: the shipped Classic half failed"); }');
s = rep(s, 'const next = MB.gw.next, rd = MB.draft.league.redraft, hz = rd.fromGw - 1;', 'const next = MB.gw.next, rd = MB.draft.league.redraft || { fromGw: 39, at: "2027-05-30T00:00:00Z" }, hz = rd.fromGw - 1;');
s = rep(s, 'const mv = moved(function (M2) { M2.draft.league.redraft.fromGw = rd.fromGw + 4;', 'const mv = moved(function (M2) { M2.draft.league.redraft = M2.draft.league.redraft || { fromGw: rd.fromGw, at: rd.at }; M2.draft.league.redraft.fromGw = rd.fromGw + 4;');
fs.writeFileSync(path.join(__dirname, "comp_rd.cjs"), s);
console.log("wrote comp_rd.cjs");
