/* review6 (copied from review5): write comp_x.cjs, a copy of qa/components.cjs (read only on the repo) that
     - moves the app's embedded block (MCB.MC) and the data/live.json read by the matches plant to next = SHIFT_G (env) when set
       (shift.cjs's moves, copied from review3), so MU-C0..MU-C16 run on that week; other sections run too and are ignored,
     - prints the detail on PASS too.
   Only anchors change; each must be in the source exactly the number of times stated. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = process.env.TREE || "/home/user/comeback-blueprint/fpl", HERE = __dirname;
const rep = (s, from, to, n) => { const k = s.split(from).length - 1; if (k !== (n || 1)) throw new Error("anchor " + k + " times, not " + (n || 1) + ": " + from.slice(0, 80)); return s.split(from).join(to); };
let out = fs.readFileSync(process.env.SRC || path.join("/home/user/comeback-blueprint/fpl", "qa", "components.cjs"), "utf8");
out = rep(out, 'const ROOT = path.resolve(__dirname, "..");', 'const ROOT = ' + JSON.stringify(ROOT) + ';\nconst SH = require(' + JSON.stringify(path.join(HERE, "prev", "shift.cjs")) + '), SG = process.env.SHIFT_G ? Number(process.env.SHIFT_G) : null;');
out = rep(out, 'require(path.join(__dirname, "lib_prerun.cjs"))', 'require(' + JSON.stringify(path.join(ROOT, "qa", "lib_prerun.cjs")) + ')');
out = rep(out, 'require(path.join(__dirname, "lib_matchups.cjs"))', 'require(' + JSON.stringify(path.join(ROOT, "qa", "lib_matchups.cjs")) + ')');
out = rep(out, 'pathx.join(__dirname, "..", f)', 'pathx.join(' + JSON.stringify(ROOT) + ', f)');
out = rep(out, 'const MCB = MODULE.exports.__MC__ || {};', 'const MCB = MODULE.exports.__MC__ || {};\nif (SG && MCB.MC) { const S = SH.shiftMC(MCB.MC, SG); Object.keys(MCB.MC).forEach(function (k) { delete MCB.MC[k]; }); Object.assign(MCB.MC, S); console.log("# review4: the app block moved to next GW" + SG); }');
out = rep(out, 'JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8"))', '(SG ? SH.shiftLive(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8")), SG) : JSON.parse(fs.readFileSync(path.join(ROOT, "data", "live.json"), "utf8")))', 2);
out = rep(out, '  if (cond) { pass++; console.log("PASS " + name); return true; }', '  if (cond) { pass++; console.log("PASS " + name + (detail === undefined ? "" : " — " + String(detail).slice(0, 600))); return true; }');
out = rep(out, 'require("../pipeline/precompute.cjs")', 'require(' + JSON.stringify(path.join(ROOT, "pipeline", "precompute.cjs")) + ')');
if (process.env.MU_ONLY) out = rep(out, '})();\n\n/* 4 Dec 2026 · Bench Boost now (timing.bbNow', '})();\ndone();\n\n/* 4 Dec 2026 · Bench Boost now (timing.bbNow');
fs.writeFileSync(path.join(HERE, (process.env.MU_ONLY ? "comp_mu" : "comp_x") + (process.env.TREE ? "_" + path.basename(process.env.TREE) : "") + ".cjs"), out);
console.log("wrote comp_x.cjs");
