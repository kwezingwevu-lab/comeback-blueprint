/* Write a copy of qa/matchups.cjs into this folder that reads the committed files moved to next = G (env SHIFT_G), or the
   committed files unchanged when SHIFT_G is unset. Only three anchors change; each must be in the source exactly once. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = "/home/user/comeback-blueprint/fpl";
const src = fs.readFileSync(path.join(ROOT, "qa", "matchups.cjs"), "utf8");
const rep = (s, from, to) => { if (s.split(from).length !== 2) throw new Error("anchor not once: " + from); return s.replace(from, () => to); };
let out = src;
out = rep(out, 'const ROOT = path.resolve(__dirname, "..");', 'const ROOT = ' + JSON.stringify(ROOT) + ';');
out = rep(out, 'const LIVE = rd("data/live.json"), MC = rd("data/mc_data.json"), PLAN = rd("data/plan.json"), PRE = rd("data/pre.json");',
  'const SH = require(' + JSON.stringify(path.join(__dirname, "shift.cjs")) + '), SG = process.env.SHIFT_G ? Number(process.env.SHIFT_G) : null;\n' +
  'const LIVE = SG ? SH.shiftLive(rd("data/live.json"), SG) : rd("data/live.json"), MC = SG ? SH.shiftMC(rd("data/mc_data.json"), SG) : rd("data/mc_data.json"), PLAN = rd("data/plan.json"), PRE = rd("data/pre.json");');
out = rep(out, 'const LM = require("./lib_matchups.cjs");', 'const LM = require(' + JSON.stringify(path.join(ROOT, "qa", "lib_matchups.cjs")) + ');');
fs.writeFileSync(path.join(__dirname, "matchups_shifted.cjs"), out);
console.log("wrote matchups_shifted.cjs");
