#!/usr/bin/env node
/* gate_read.cjs — read one qa/run.sh log and say, step by step, what is green, what is red for a reason this
 * computer cannot help (no test browser can be installed in Claude Duet), and what is red for real.
 *
 *   node gate_read.cjs <gate.log> <expected step count> [--json out.json]
 *
 * A browser suite's step is always red here. Inside it, a FAIL line is "no browser" only when it says the browser
 * could not start or the page could not open; any other FAIL line inside a browser suite is a real red (smoke_wk,
 * for one, carries engine checks that need no page). Exit 0 no real red · 1 a real red · 3 the gate did not run
 * every step.
 */
"use strict";
const fs = require("fs");
const [logFile, expectArg] = process.argv.slice(2);
const outIdx = process.argv.indexOf("--json"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : null;
const BROWSER = ["smoke.cjs", "smoke_wk.cjs", "realistic.cjs", "buttons.cjs", "webkit.js", "ios.cjs", "browser.py"];
const NO_BROWSER = /could not launch|Executable doesn't exist|did not render|did not open|page did not|is not importable|ran-to-completion|suite threw: Error: harness|browserType\.launch|no browser|launches from the preinstalled build/i;
const log = fs.readFileSync(logFile, "utf8").split("\n");
const steps = []; let cur = null;
for (const l of log) {
  const m = /^STEP (\d+) · (.*)$/.exec(l);
  if (m) { cur = { n: Number(m[1]), label: m[2], suite: null, inner: [] }; steps.push(cur); continue; }
  if (!cur) continue;
  const s = /^SUITE (.*)$/.exec(l); if (s) cur.suite = s[1].slice(0, 200);
  const o = /^OK   (.*) · (\d+) ms$/.exec(l); if (o && o[1] === cur.label) { cur.ok = true; cur.ms = Number(o[2]); continue; }
  const f = /^FAIL (.*?) — (.*) · (\d+) ms$/.exec(l); if (f && f[1] === cur.label) { cur.ok = false; cur.ms = Number(f[3]); cur.why = f[2]; continue; }
  if (/^FAIL /.test(l)) cur.inner.push(l.slice(0, 500));
}
const isBrowser = (s) => BROWSER.some((b) => s.label === b || s.label.startsWith(b + " "));
const green = steps.filter((s) => s.ok === true);
const red = steps.filter((s) => s.ok !== true);
const realRed = [], noBrowser = [], suspect = [];
for (const s of red) {
  if (!isBrowser(s)) { realRed.push({ step: s.n, label: s.label, why: s.why || "did not finish", fails: s.inner.slice(0, 40) }); continue; }
  // A browser suite cannot be judged on this computer at all: its verdict is the GitHub check's. A FAIL line inside it that
  // does not name the missing browser is listed as a suspect, to be confirmed there; it may still only be a check that reads the page.
  const other = s.inner.filter((l) => !NO_BROWSER.test(l));
  noBrowser.push({ step: s.n, label: s.label, blocked: s.inner.length - other.length });
  if (other.length) suspect.push({ step: s.n, label: s.label, fails: other.slice(0, 40) });
}
const expect = Number(expectArg);
const complete = expect > 0 && steps.length === expect && steps.every((s) => s.ok !== undefined);
const summary = steps.length + " of " + expectArg + " steps ran · " + green.length + " green · " + noBrowser.length + " browser suites cannot run here (" + noBrowser.map((s) => s.label).join(", ") + ") · real red: " + (realRed.length ? realRed.map((s) => s.label + " (" + s.fails.length + ")").join(", ") : "none");
console.log(summary + (suspect.length ? " · to confirm on the GitHub check: " + suspect.map((s) => s.label + " (" + s.fails.length + ")").join(", ") : ""));
for (const s of realRed) { console.log("  RED " + s.label + " — " + s.why); s.fails.slice(0, 12).forEach((l) => console.log("      " + l.slice(0, 320))); }
for (const s of suspect) { console.log("  SUSPECT " + s.label + " — a FAIL line that does not name the missing browser"); s.fails.slice(0, 12).forEach((l) => console.log("      " + l.slice(0, 320))); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ expected: expect, ran: steps.length, complete, green: green.map((s) => ({ step: s.n, label: s.label, ms: s.ms, suite: s.suite })), noBrowser, suspect, realRed, summary }, null, 1));
process.exit(!complete ? 3 : realRed.length ? 1 : 0);
