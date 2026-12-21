/* Read-only copies of qa/certainty.cjs and qa/mc_separation.cjs that read the committed block and live.json moved to next = SHIFT_G
   (the shift harness's moves), and with RD_NULL=1 the block after the re-draft (league.redraft null). Each anchor must appear exactly
   the number of times stated. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = "/home/user/comeback-blueprint/fpl", HERE = __dirname, SHP = path.join("<SCRATCH>/sweep6c/prev/shift.cjs");
const rep = (s, from, to, n) => { const k = s.split(from).length - 1; if (k !== (n || 1)) throw new Error("anchor " + k + " times, not " + (n || 1) + ": " + from.slice(0, 80)); return s.split(from).join(to); };
const PRE = 'const SHX_ = require(' + JSON.stringify(SHP) + '), SG = process.env.SHIFT_G ? Number(process.env.SHIFT_G) : null;\n' +
  'const SHMC = (m) => { if (!m) return m; const x = SG ? SHX_.shiftMC(m, SG) : m; if (process.env.RD_NULL && x.draft && x.draft.league) x.draft.league.redraft = null; return x; };\n' +
  'const SHLV = (l) => (SG ? SHX_.shiftLive(l, SG) : l);\n';
// certainty
let c = fs.readFileSync(path.join(ROOT, "qa", "certainty.cjs"), "utf8");
c = rep(c, 'const ROOT = path.resolve(__dirname, "..");', 'const ROOT = ' + JSON.stringify(ROOT) + ';\n' + PRE);
c = rep(c, 'const MC = read("data/mc_data.json"), PLAN = read("data/plan.json")', 'const MC = SHMC(read("data/mc_data.json")), PLAN = read("data/plan.json")');
c = rep(c, 'LMU.plantLive(read("data/live.json"))', 'LMU.plantLive(SHLV(read("data/live.json")))');
c = rep(c, 'require("./lib_matchups.cjs")', 'require(' + JSON.stringify(path.join(ROOT, "qa", "lib_matchups.cjs")) + ')');
fs.writeFileSync(path.join(HERE, "cert_x.cjs"), c);
// separation
let s = fs.readFileSync(path.join(ROOT, "qa", "mc_separation.cjs"), "utf8");
s = rep(s, 'const ROOT = path.resolve(__dirname, "..");', 'const ROOT = ' + JSON.stringify(ROOT) + ';\n' + PRE);
s = rep(s, 'require(path.join(__dirname, "lib_prerun.cjs"))', 'require(' + JSON.stringify(path.join(ROOT, "qa", "lib_prerun.cjs")) + ')');
s = rep(s, 'require("./lib_matchups.cjs")', 'require(' + JSON.stringify(path.join(ROOT, "qa", "lib_matchups.cjs")) + ')');
s = rep(s, 'const MC = readJson("data/mc_data.json"), PLAN = readJson("data/plan.json")', 'const MC = SHMC(readJson("data/mc_data.json")), PLAN = readJson("data/plan.json")');
s = rep(s, 'LMU.plantLive(readJson("data/live.json"))', 'LMU.plantLive(SHLV(readJson("data/live.json")))');
s = rep(s, 'const FNS = MOD.exports.__FNS__ || {}, B = MOD.exports.__MC__ || {}, LIVE = MOD.exports.__LIVE__, TABS = MOD.exports.__TABS__ || [];',
  'const FNS = MOD.exports.__FNS__ || {}, B = MOD.exports.__MC__ || {}, LIVE = MOD.exports.__LIVE__, TABS = MOD.exports.__TABS__ || [];\n' +
  'if ((SG || process.env.RD_NULL) && B.MC) { const X = SHMC(B.MC); Object.keys(B.MC).forEach(function (k) { delete B.MC[k]; }); Object.assign(B.MC, X); console.log("# harness: the app block moved to next GW" + SG + (process.env.RD_NULL ? ", re-draft done" : "")); }');
fs.writeFileSync(path.join(HERE, "sep_x.cjs"), s);
console.log("wrote cert_x.cjs and sep_x.cjs");
