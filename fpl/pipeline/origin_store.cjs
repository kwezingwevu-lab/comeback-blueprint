#!/usr/bin/env node
/* pipeline/origin_store.cjs — committed snapshots of each issued calibration origin.
   The certainty and forecast records used to be re-read from git ancestry (the last commit of
   data/mc_data.json before each deadline). A squash merge onto main drops that ancestry, so the
   snapshots live in data/origins/ and are the record whenever HEAD cannot see the origin commit.
   Git is still preferred when the origin commit is an ancestor of HEAD: the snapshot is then
   checked against it, never trusted on its own. */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");

const REL = "data/origins";
const FILES = { "data/mc_data.json": "mc_data.json", "src/mc_engine.js": "mc_engine.js", "data/plan.json": "plan.json" };

function git(root, args, input) {
  const opt = { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] };
  if (input !== undefined) { opt.input = input; opt.stdio = ["pipe", "pipe", "pipe"]; }
  return cp.execFileSync("git", ["-C", root].concat(args), opt);
}
function gitText(root, args) { return git(root, args).toString(); }
function prefixOf(root) { try { return gitText(root, ["rev-parse", "--show-prefix"]).trim(); } catch (e) { return ""; } }
function objectExists(root, spec) { try { git(root, ["cat-file", "-e", spec]); return true; } catch (e) { return false; } }
function isAncestor(root, commit) {
  try { git(root, ["merge-base", "--is-ancestor", commit, "HEAD"]); return true; } catch (e) { return false; }
}
function hashBytes(root, buf) {
  return cp.execFileSync("git", ["-C", root, "hash-object", "--stdin"], { input: buf, encoding: "utf8", maxBuffer: 1 << 28 }).trim();
}

function indexPath(root) { return path.join(root, REL, "index.json"); }
function loadIndex(root) {
  try { return JSON.parse(fs.readFileSync(indexPath(root), "utf8")); } catch (e) { return null; }
}
function originRow(root, gw) {
  const idx = loadIndex(root);
  return idx && Array.isArray(idx.origins) ? idx.origins.find((o) => o && o.gw === gw) || null : null;
}
function gwForCommit(root, commit) {
  const idx = loadIndex(root), c = String(commit || "");
  if (!idx || !Array.isArray(idx.origins) || !c) return null;
  const hit = idx.origins.find((o) => o && typeof o.commit === "string" && (o.commit === c || o.commit.startsWith(c) || c.startsWith(o.commit)));
  return hit ? hit.gw : null;
}
function archiveFile(root, gw, rel) {
  const name = FILES[rel];
  return name ? path.join(root, REL, "gw" + gw, name) : null;
}
function archiveHas(root, gw, rel) {
  const p = archiveFile(root, gw, rel || "data/mc_data.json");
  return !!(p && fs.existsSync(p));
}
function readArchive(root, gw, rel) {
  const p = archiveFile(root, gw, rel);
  if (!p) return null;
  try { return fs.readFileSync(p); } catch (e) { return null; }
}

function showGit(root, commit, rel) {
  return git(root, ["show", commit + ":" + prefixOf(root) + rel]);
}
function blobGit(root, commit, rel) {
  try { return gitText(root, ["rev-parse", commit + ":" + prefixOf(root) + rel]).trim(); } catch (e) { return null; }
}

/* Read a path as it stood at an origin commit: git when the object is present, otherwise the snapshot. */
function readAt(root, commit, rel) {
  if (commit && (objectExists(root, commit + "^{commit}") || objectExists(root, commit))) {
    try { return showGit(root, commit, rel); } catch (e) { /* snapshot below */ }
  }
  const gw = gwForCommit(root, commit);
  if (gw != null) {
    const buf = readArchive(root, gw, rel);
    if (buf) return buf;
  }
  throw new Error("cannot read " + rel + " at " + commit + " (git object missing and no committed snapshot)");
}
function readAtText(root, commit, rel) { return readAt(root, commit, rel).toString(); }
function blobAt(root, commit, rel) {
  const fromGit = blobGit(root, commit, rel);
  if (fromGit) return fromGit;
  try { return hashBytes(root, readAt(root, commit, rel)); } catch (e) { return null; }
}

function lastBeforeGit(root, iso, rel, fmt) {
  try { return gitText(root, ["log", "--full-history", "-1", "--before=" + iso, "--format=" + (fmt || "%H"), "HEAD", "--", rel]).trim() || null; } catch (e) { return null; }
}
function blockNext(root, commit) {
  try { const M = JSON.parse(readAtText(root, commit, "data/mc_data.json")); return M && M.gw ? M.gw.next : null; } catch (e) { return null; }
}

/* Last pre-deadline block for gameweek g. Git ancestry of HEAD when that history still holds it;
   otherwise the committed snapshot. A squash merge leaves git with either nothing or a later
   block for another gameweek: both fall through to the snapshot. */
function originForDeadline(root, g, deadline) {
  const gitC = lastBeforeGit(root, deadline, "data/mc_data.json", "%h");
  if (gitC && blockNext(root, gitC) === g) return { commit: gitC, source: "git" };
  const row = originRow(root, g);
  if (row && archiveHas(root, g, "data/mc_data.json") && archiveHas(root, g, "src/mc_engine.js")) {
    return { commit: row.commit, source: "archive", blob: row.blob || null, asOf: row.asOf || null };
  }
  return { commit: gitC, source: gitC ? "git-other" : "none", next: gitC ? blockNext(root, gitC) : null };
}

function firstEngineNext(root) {
  let gitFirst = null;
  try {
    const shas = gitText(root, ["rev-list", "--reverse", "HEAD", "--", "data/mc_data.json"]).split("\n").filter(Boolean);
    const pre = prefixOf(root);
    for (const sha of shas) {
      if (!objectExists(root, sha + ":" + pre + "src/mc_engine.js")) continue;
      const nxt = blockNext(root, sha);
      if (nxt) { gitFirst = { sha, next: nxt, source: "git" }; break; }
    }
  } catch (e) { gitFirst = null; }
  const idx = loadIndex(root);
  const arch = idx && Array.isArray(idx.origins) && idx.origins.length ? idx.origins.slice().sort((a, b) => a.gw - b.gw)[0] : null;
  /* A squash merge makes the first engine block on this branch a late gameweek. The snapshots still hold the first issued one. */
  if (gitFirst && arch && gitFirst.next > arch.gw) return { sha: arch.commit, next: arch.gw, source: "archive" };
  if (gitFirst) return gitFirst;
  if (arch) return { sha: arch.commit, next: arch.gw, source: "archive" };
  return null;
}

function firstCal(root) {
  try {
    const pre = prefixOf(root);
    const shas = gitText(root, ["log", "--diff-filter=A", "--format=%H", "--", "data/certainty_cal.json"]).split("\n").filter(Boolean);
    if (shas.length) {
      const rec = JSON.parse(gitText(root, ["show", shas[shas.length - 1] + ":" + pre + "data/certainty_cal.json"]));
      if (rec && rec.origins === 7 && rec.window === "GW6–12") return rec;
    }
  } catch (e) { /* snapshot below */ }
  try { return JSON.parse(fs.readFileSync(path.join(root, REL, "cal", "first.json"), "utf8")); } catch (e) { return null; }
}
function everyCal(root) {
  const out = [];
  try {
    const pre = prefixOf(root);
    gitText(root, ["log", "--format=%H", "--", "data/certainty_cal.json"]).split("\n").filter(Boolean).forEach((sha) => {
      try { out.push(JSON.parse(gitText(root, ["show", sha + ":" + pre + "data/certainty_cal.json"]))); } catch (e) { /* skip */ }
    });
  } catch (e) { /* archive below */ }
  const dir = path.join(root, REL, "cal");
  try {
    fs.readdirSync(dir).filter((n) => n.endsWith(".json") && n !== "index.json").forEach((n) => {
      try { out.push(JSON.parse(fs.readFileSync(path.join(dir, n), "utf8"))); } catch (e) { /* skip */ }
    });
  } catch (e) { /* none */ }
  return out;
}
function headCal(root) {
  try { return JSON.parse(gitText(root, ["show", "HEAD:" + prefixOf(root) + "data/certainty_cal.json"])); } catch (e) {
    try { return JSON.parse(fs.readFileSync(path.join(root, "data", "certainty_cal.json"), "utf8")); } catch (e2) { return null; }
  }
}

function writeIfChanged(file, buf) {
  let old = null; try { old = fs.readFileSync(file); } catch (e) { old = null; }
  if (old && Buffer.compare(old, Buffer.isBuffer(buf) ? buf : Buffer.from(buf)) === 0) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
  return true;
}

/* Snapshot every issued origin the current scripts name, when git can still read that commit.
   Called from the --write path so a later squash still has the blocks. */
function snapshotOrigins(root, origins) {
  const idx = loadIndex(root) || { v: 1, origins: [] };
  const byGw = {};
  (idx.origins || []).forEach((o) => { if (o && o.gw) byGw[o.gw] = o; });
  Object.keys(origins || {}).map(Number).sort((a, b) => a - b).forEach((gw) => {
    const commit = origins[gw];
    if (!commit) return;
    let mc, eng, plan = null;
    try { mc = readAt(root, commit, "data/mc_data.json"); eng = readAt(root, commit, "src/mc_engine.js"); } catch (e) { return; }
    try { plan = readAt(root, commit, "data/plan.json"); } catch (e) { plan = null; }
    const dirGw = path.join(root, REL, "gw" + gw);
    writeIfChanged(path.join(dirGw, "mc_data.json"), mc);
    writeIfChanged(path.join(dirGw, "mc_engine.js"), eng);
    if (plan) writeIfChanged(path.join(dirGw, "plan.json"), plan);
    let asOf = null, next = null;
    try { const M = JSON.parse(mc.toString()); asOf = M.asOf || null; next = M.gw && M.gw.next; } catch (e) { /* keep */ }
    byGw[gw] = { gw, commit: String(commit).slice(0, 7), blob: hashBytes(root, mc), asOf, next };
  });
  const originsOut = Object.keys(byGw).map(Number).sort((a, b) => a - b).map((g) => byGw[g]);
  writeIfChanged(indexPath(root), Buffer.from(JSON.stringify({ v: 1, origins: originsOut }, null, 1) + "\n"));
  return originsOut;
}

function snapshotCal(root) {
  const src = path.join(root, "data", "certainty_cal.json");
  let buf; try { buf = fs.readFileSync(src); } catch (e) { return; }
  const dir = path.join(root, REL, "cal");
  fs.mkdirSync(dir, { recursive: true });
  const first = path.join(dir, "first.json");
  if (!fs.existsSync(first)) {
    try {
      const rec = JSON.parse(buf.toString());
      if (rec && rec.origins === 7) writeIfChanged(first, buf);
    } catch (e) { /* keep */ }
  }
  const blob = hashBytes(root, buf).slice(0, 12);
  writeIfChanged(path.join(dir, blob + ".json"), buf);
}

module.exports = {
  REL, loadIndex, originRow, gwForCommit, archiveHas, readAt, readAtText, blobAt,
  lastBeforeGit, originForDeadline, firstEngineNext, firstCal, everyCal, headCal,
  snapshotOrigins, snapshotCal, isAncestor, objectExists, hashBytes
};
