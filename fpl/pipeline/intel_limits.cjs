#!/usr/bin/env node
/* The desk notes and source lines of pipeline/intel.js against the limits of the page that prints them (ERRORS.md E-278).
   The Command tab keeps a desk note only when it is shorter than a set length, and the Lab prints the first so-many characters
   of each of the first so-many source lines; a text over a limit is dropped or cut without a word. The limits, and the number of
   desk notes the tab lists, are read from src/ui.jsx here, never typed, so nothing that measures with this file can drift from
   the page. Not measured: a note whose first date is before the last deadline is counted by the tab as an earlier note.
   It is the chain's first stage (pipeline/fullchain.sh LIMITS, before the pull), and qa/bake.cjs A7 measures with the same two
   functions, so the chain and the gate cannot disagree about a text.
   Usage: node pipeline/intel_limits.cjs [fpl dir]
   Exit 0 every text fits · 1 a text is over a limit · 2 a limit or the texts could not be read (update the patterns below). */
"use strict";
const fs = require("fs"), path = require("path");

/* The three limits, read from the page's source text. Throws (limitNotRead) naming what it could not find: an unread limit is
   never taken to mean no limit. */
function readLimits(ui) {
  const stop = function (msg) { const e = new Error("LIMIT NOT READ: " + msg); e.limitNotRead = true; throw e; };
  if (typeof ui !== "string" || !ui.length) stop("src/ui.jsx is empty or not text");
  // each guard is looked for only inside the function that applies it, comments dropped, and must be there exactly once
  const bodyTo = function (name, at) {
    const from = ui.lastIndexOf("function " + name + "(", at);
    if (from < 0) stop("the function " + name);
    const b = ui.slice(from, at);
    if (/\nfunction [A-Za-z]/.test(b)) stop("the function " + name + " around the line that reads the texts");
    return b.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  };
  // the Command tab: commandView's own guard on a desk note, and how many notes it lists
  const deskAt = ui.indexOf("const desk = (Array.isArray(intel.notes) ? intel.notes : []).map(txt)");
  if (deskAt < 0) stop("the line that reads intel.notes in commandView");
  const guards = [];
  bodyTo("commandView", deskAt).replace(/const txt = function \(s\) \{ return typeof s === "string" && s\.length > 0 && s\.length < (\d+) \? s : ""; \};/g, function (a, n) { guards.push(+n); return a; });
  if (guards.length !== 1) stop("the length guard on a desk note (" + guards.length + " found in commandView)");
  const nr = /view\.notes\.desk = fresh\.slice\(0, (\d+)\)/.exec(ui.slice(deskAt, deskAt + 1500));
  if (!nr) stop("the number of desk notes the Command tab lists");
  // the Lab: the cut applied to a source line, and how many lines it lists
  const srcAt = ui.indexOf("(Array.isArray(intel.sources) ? intel.sources : [])");
  if (srcAt < 0) stop("the line that reads intel.sources in the Lab");
  const cuts = [];
  bodyTo("labView", srcAt).replace(/const txt = function \(x\) \{ return typeof x === "string" \? x\.slice\(0, (\d+)\) : ""; \};/g, function (a, n) { cuts.push(+n); return a; });
  if (cuts.length !== 1) stop("the cut on a source line (" + cuts.length + " found in labView)");
  const rows = /\.filter\(Boolean\)\.slice\(0, (\d+)\)/.exec(ui.slice(srcAt, srcAt + 300));
  if (!rows) stop("the number of source lines the Lab lists");
  const L = { noteBelow: guards[0], srcMax: cuts[0], srcRows: +rows[1], noteRows: +nr[1] };
  if (!(L.noteBelow > 0 && L.srcMax > 0 && L.srcRows > 0 && L.noteRows > 0)) stop("a limit of zero (" + JSON.stringify(L) + ")");
  return L;
}

/* Every text of INTEL that the page would drop or cut, or whose clock the page's own check refuses, one plain line each; empty when all fit. */
function measure(I, L) {
  const notes = Array.isArray(I && I.notes) ? I.notes : [], sources = Array.isArray(I && I.sources) ? I.sources : [];
  const bad = [];
  ["notes", "sources"].forEach(function (k) { if (!Array.isArray(I && I[k])) bad.push(k + " is missing or not a list, so the page would show none"); });
  Array.from(notes).forEach(function (n, i) {
    if (typeof n !== "string" || !n.trim().length) bad.push("note " + i + " is not text");
    else if (n.length >= L.noteBelow) bad.push("note " + i + " is " + n.length + " characters; the Command tab drops a note of " + L.noteBelow + " or more: «" + n.slice(0, 60) + "»");
  });
  Array.from(sources).forEach(function (s, i) {
    if (typeof s !== "string" || !s.trim().length) { bad.push("source line " + i + " is not text"); return; }
    if (s.length > L.srcMax) bad.push("source line " + i + " is " + s.length + " characters; the Lab prints the first " + L.srcMax + ": «" + s.slice(0, 60) + "»");
    // the Lab prints a UTC time in SAST; components D6 refuses one that is not written "D Mon HH:MMZ", its day in front of it
    const left = s.replace(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}):(\d{2}) ?(?:Z|UTC)\b/g, "").match(/\d{1,2}:\d{2} ?(?:Z|UTC)\b/g);
    if (left) bad.push("source line " + i + " has a UTC time not written D Mon HH:MMZ (" + left.join(", ") + "): «" + s.slice(0, 60) + "»");
  });
  if (notes.length > L.noteRows) bad.push(notes.length + " desk notes; the Command tab lists the first " + L.noteRows + " of a gameweek");
  if (sources.length > L.srcRows) bad.push(sources.length + " source lines; the Lab lists the first " + L.srcRows);
  return bad;
}

/* The command: prints what it read and measured, returns the exit code. */
function cli(dir) {
  const ROOT = path.resolve(dir || ".");
  let L, I;
  try { L = readLimits(fs.readFileSync(path.join(ROOT, "src", "ui.jsx"), "utf8")); }
  catch (e) { console.log(e && e.limitNotRead ? e.message : "LIMIT NOT READ: src/ui.jsx: " + String((e && e.message) || e)); return 2; }
  try { I = require(path.join(ROOT, "pipeline", "intel.js")); }
  catch (e) { console.log("INTEL NOT READ: pipeline/intel.js: " + String((e && e.message) || e).split("\n")[0]); return 2; }
  if (!(I && Array.isArray(I.notes) && I.notes.length && Array.isArray(I.sources) && I.sources.length)) { console.log("INTEL NOT READ: pipeline/intel.js gives no list of notes, or none of sources"); return 2; }
  const notes = I.notes, sources = I.sources;
  const longest = function (a) { return Math.max.apply(null, a.map(function (x) { return String(x).length; }).concat([0])); };
  const bad = measure(I, L);
  console.log("limits read from src/ui.jsx: a desk note under " + L.noteBelow + " characters · a source line at most " + L.srcMax + " · at most " + L.srcRows + " source lines · at most " + L.noteRows + " desk notes");
  console.log(notes.length + " notes (longest " + longest(notes) + ") · " + sources.length + " source lines (longest " + longest(sources) + ")");
  if (bad.length) { bad.forEach(function (b) { console.log("OVER: " + b); }); console.log("INTEL LIMITS: " + bad.length + " over"); return 1; }
  console.log("INTEL LIMITS: every text fits");
  return 0;
}

module.exports = { readLimits: readLimits, measure: measure, cli: cli };
if (require.main === module) process.exit(cli(process.argv[2]));
