#!/usr/bin/env node
/* Before the chain: the desk notes and source lines of pipeline/intel.js against the limits of the page that prints them
   (ERRORS.md E-278). The Command tab keeps a desk note only when it is shorter than a set length, and the Lab prints the
   first so-many characters of each of the first so-many source lines; a text over a limit is dropped or cut without a word,
   and qa/components.cjs (D1-cmd-notes, D6-lab-sources) finds it only after a five-minute chain. The three limits are read
   from src/ui.jsx here, not typed, so this file cannot drift from the page.
   Usage: node retests/gw16_rehearsal/intel_limits.cjs [fpl dir]
   Exit 0 every text fits · 1 a text is over a limit · 2 a limit could not be read from src/ui.jsx (update the patterns). */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(process.argv[2] || ".");
const ui = fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8");
const stop = function (msg) { console.log("LIMIT NOT READ: " + msg); process.exit(2); };

// the Command tab: commandView's own guard, the last one declared before the desk notes are read
const deskAt = ui.indexOf("const desk = (Array.isArray(intel.notes) ? intel.notes : []).map(txt)");
if (deskAt < 0) stop("the line that reads intel.notes in commandView");
const guards = [];
ui.slice(0, deskAt).replace(/const txt = function \(s\) \{ return typeof s === "string" && s\.length > 0 && s\.length < (\d+) \? s : ""; \};/g, function (a, n) { guards.push(+n); return a; });
if (!guards.length) stop("the length guard on a desk note");
const NOTE_BELOW = guards[guards.length - 1];

// the Lab: the cut applied to a source line, and how many lines it lists
const srcAt = ui.indexOf("(Array.isArray(intel.sources) ? intel.sources : [])");
if (srcAt < 0) stop("the line that reads intel.sources in the Lab");
const cuts = [];
ui.slice(0, srcAt).replace(/const txt = function \(x\) \{ return typeof x === "string" \? x\.slice\(0, (\d+)\) : ""; \};/g, function (a, n) { cuts.push(+n); return a; });
if (!cuts.length) stop("the cut on a source line");
const SRC_MAX = cuts[cuts.length - 1];
const rows = /\.filter\(Boolean\)\.slice\(0, (\d+)\)/.exec(ui.slice(srcAt, srcAt + 300));
if (!rows) stop("the number of source lines the Lab lists");
const SRC_ROWS = +rows[1];

const I = require(path.join(ROOT, "pipeline", "intel.js"));
const notes = Array.isArray(I.notes) ? I.notes : [], sources = Array.isArray(I.sources) ? I.sources : [];
const bad = [];
notes.forEach(function (n, i) {
  if (typeof n !== "string" || !n.length) bad.push("note " + i + " is not text");
  else if (n.length >= NOTE_BELOW) bad.push("note " + i + " is " + n.length + " characters; the Command tab drops a note of " + NOTE_BELOW + " or more: «" + n.slice(0, 60) + "»");
});
sources.forEach(function (s, i) {
  if (typeof s !== "string" || !s.length) { bad.push("source line " + i + " is not text"); return; }
  if (s.length > SRC_MAX) bad.push("source line " + i + " is " + s.length + " characters; the Lab prints the first " + SRC_MAX + ": «" + s.slice(0, 60) + "»");
  // the Lab moves "D Mon HH:MMZ" to SAST; a UTC time with no date in front of it stays on screen in UTC and fails D6
  const left = s.replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}):(\d{2}) ?(?:Z|UTC)\b/g, "").match(/\d{1,2}:\d{2} ?(?:Z|UTC)\b/g);
  if (left) bad.push("source line " + i + " has a UTC time with no date before it (" + left.join(", ") + "): «" + s.slice(0, 60) + "»");
});
if (sources.length > SRC_ROWS) bad.push(sources.length + " source lines; the Lab lists the first " + SRC_ROWS);

console.log("limits read from src/ui.jsx: a desk note under " + NOTE_BELOW + " characters · a source line at most " + SRC_MAX + " · at most " + SRC_ROWS + " source lines");
console.log(notes.length + " notes (longest " + Math.max.apply(null, notes.map(function (n) { return String(n).length; }).concat([0])) + ") · " + sources.length + " source lines (longest " + Math.max.apply(null, sources.map(function (s) { return String(s).length; }).concat([0])) + ")");
if (bad.length) { bad.forEach(function (b) { console.log("OVER: " + b); }); console.log("INTEL LIMITS: " + bad.length + " over"); process.exit(1); }
console.log("INTEL LIMITS: every text fits");
