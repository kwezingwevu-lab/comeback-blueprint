#!/usr/bin/env node
/* Two runs of one block, or two blocks, compared file by file (ERRORS.md E-279).
   On 25 December 2026 three runs of one block were called "equal in every field" by a scratch script that read two files; the
   season solve, which it never opened, had moved, and a record and a note to the owner carried the wrong run's figure. This
   helper reads every file either side holds under fpl/, says what differs in each, always prints the season solve path by path
   with its tolerance, the certainty lines one by one and the plan week by week, and ends with what it did not compare.

   Usage:
     node retests/gw16_rehearsal/block_compare.cjs <A> <B>
        A and B are each a git revision (HEAD, a commit, a tag), the word WORK for the working tree as it stands, or a
        directory that holds a copy of this folder (fpl/).
     node retests/gw16_rehearsal/block_compare.cjs --selftest
   Exit 0 nothing differs · 1 something differs · 2 it could not run.
   It prints what moved, never why; "equal" in a record names this helper and the two sides it was given. */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { spawnSync } = require("child_process");
const FPL = path.resolve(__dirname, "..", "..");
/* Never read: installed packages, git's own files, and the raw feeds (git-ignored; they hold rival managers' names). */
const SKIP = ["node_modules/", ".git/", "pipeline/feeds/"];
const skipped = (rel) => SKIP.some((s) => ("/" + rel + "/").indexOf("/" + s) >= 0) || /^feeds(\/|$)/.test(rel);
/* A side is a block only when it holds these; two empty or half-made copies must never read as equal. */
const NEED = ["data/mc_data.json", "data/plan.json", "data/pre.json", "data/solver_season.json"];

const blobHash = (buf) => crypto.createHash("sha1").update("blob " + buf.length + "\0").update(buf).digest("hex");
function git(args) {
  const r = spawnSync("git", args, { cwd: FPL, maxBuffer: 512 * 1024 * 1024 });
  if (r.status !== 0) throw new Error("git " + args.slice(0, 3).join(" ") + ": " + String(r.stderr || "").trim().split("\n")[0]);
  return r.stdout;
}

/* One side: { label, files: Map(rel -> { hash, read() }) }. */
function side(spec) {
  const files = new Map();
  if (spec === "WORK") {
    const list = (args) => git(args).toString("utf8").split("\0").filter(Boolean);
    list(["ls-files", "-z", "--", "."]).concat(list(["ls-files", "-z", "--others", "--exclude-standard", "--", "."])).forEach((rel) => {
      const p = path.join(FPL, rel);
      if (skipped(rel) || !fs.existsSync(p) || !fs.statSync(p).isFile()) return;
      let buf = null; const read = () => buf || (buf = fs.readFileSync(p));
      files.set(rel, { get hash() { return blobHash(read()); }, read: read });
    });
    return { label: "WORK (the working tree, tracked files and new ones git does not ignore)", files: files };
  }
  if (fs.existsSync(spec) && fs.statSync(spec).isDirectory()) {
    const root = path.resolve(spec);
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name), rel = path.relative(root, p).split(path.sep).join("/");
      if (skipped(rel)) return;
      if (e.isDirectory()) return walk(p);
      if (!e.isFile()) return;
      let buf = null; const read = () => buf || (buf = fs.readFileSync(p));
      files.set(rel, { get hash() { return blobHash(read()); }, read: read });
    });
    walk(root);
    return { label: "the directory " + root, files: files };
  }
  let full;
  try { full = git(["rev-parse", "--verify", "--quiet", spec + "^{commit}"]).toString("utf8").trim(); }
  catch (e) { throw new Error("\"" + spec + "\" is neither WORK, a directory nor a git revision"); }
  const when = git(["show", "-s", "--format=%cI", full]).toString("utf8").trim();
  git(["ls-tree", "-r", "-z", full, "--", "."]).toString("utf8").split("\0").filter(Boolean).forEach((line) => {
    const tab = line.indexOf("\t"), meta = line.slice(0, tab).split(" "), rel = line.slice(tab + 1);
    if (meta[1] !== "blob" || skipped(rel)) return;
    let buf = null;
    files.set(rel, { hash: meta[2], read: () => buf || (buf = git(["cat-file", "blob", meta[2]])) });
  });
  return { label: "revision " + full.slice(0, 7) + " (committed " + when + ")", files: files };
}

const group = (rel) => (/^(data|dist|app|state)\//.test(rel) || rel === "CLAUDE.md") ? "block" : /^pipeline\/logs\//.test(rel) ? "log" : rel === "pipeline/intel.js" ? "typed" : "other";
const num = (x) => { const s = (Math.round(x * 10000) / 10000).toString(); return s; };
/* When a run was made: only named keys count. A kick-off, a deadline or a waiver time is a fact of the block, not a stamp. */
const isStampKey = (k) => /(^|\.)(at|asOf|since|[A-Za-z]+At|[A-Za-z]+_at)$/.test(k);
const isStamp = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/.test(v);
/* Ids are names, not amounts: they are counted, never ranked as a move. */
const isId = (k) => /(^|\.)(id|cap|vice|gk2|entry|owner|rank|drop)$|(^|\.)(in|out|bench|xi|squad|pool|roster|rosters|excluded|ids)(\.\d+)+$/.test(k);
const SECRET = /(^|\.)(mgr|player_name|first_name|last_name|player_first_name|player_last_name)$/;
/* How long something took (a window's seconds, a stage's milliseconds) is not a figure of the block: it is counted apart. */
const isTiming = (k) => /(^|\.)(secs|ms|seconds|elapsed)$/.test(k);
const parse = (buf) => { try { return JSON.parse(buf.toString("utf8")); } catch (e) { return undefined; } };

function flat(v, pre, out) {
  if (v !== null && typeof v === "object") {
    const ks = Array.isArray(v) ? v.map((_, i) => i) : Object.keys(v);
    if (!ks.length) out.set(pre, Array.isArray(v) ? "[]" : "{}");
    for (const k of ks) flat(v[k], pre === "" ? String(k) : pre + "." + k, out);
  } else out.set(pre, v);
  return out;
}
/* What differs between two parsed JSON values, path for path. */
function jsonDiff(a, b) {
  const fa = flat(a, "", new Map()), fb = flat(b, "", new Map());
  const d = { values: Math.max(fa.size, fb.size), differ: 0, stamps: 0, timings: 0, onlyA: 0, onlyB: 0, numeric: 0, ids: 0, words: 0, top: [], text: [] };
  fa.forEach((va, k) => {
    if (!fb.has(k)) { d.onlyA++; return; }
    const vb = fb.get(k);
    if (va === vb) return;
    d.differ++;
    if (isStampKey(k) && isStamp(va) && isStamp(vb)) { d.stamps++; return; }
    if (isTiming(k) && typeof va === "number" && typeof vb === "number") { d.timings++; return; }
    if (isId(k) && typeof va === "number" && typeof vb === "number") { d.ids++; return; }
    if (typeof va === "number" && typeof vb === "number") { d.numeric++; d.top.push([Math.abs(vb - va), k, va, vb]); return; }
    d.words++;
    if (SECRET.test(k)) { if (d.text.length < 3) d.text.push(k + " (changed)"); return; }
    if (d.text.length < 3) d.text.push(k + " (" + JSON.stringify(va).slice(0, 40) + " -> " + JSON.stringify(vb).slice(0, 40) + ")");
  });
  fb.forEach((vb, k) => { if (!fa.has(k)) d.onlyB++; });
  d.top.sort((x, y) => y[0] - x[0]); d.top = d.top.slice(0, 3);
  return d;
}
function describe(rel, A, B) {
  const ja = /\.json$/.test(rel) ? parse(A) : undefined, jb = /\.json$/.test(rel) ? parse(B) : undefined;
  if (ja !== undefined && jb !== undefined) {
    const d = jsonDiff(ja, jb), bits = [];
    const apart = [d.stamps ? d.stamps + " of them time stamps" : "", d.timings ? d.timings + " of them how long a step took" : ""].filter(Boolean).join(", ");
    bits.push(d.differ + " of " + d.values + " values differ, matched by position" + (apart ? " (" + apart + ")" : "") + (d.differ && !d.onlyA && !d.onlyB && d.differ === d.stamps + d.timings ? " · NO FIGURE DIFFERS" : "") + (!d.differ && !d.onlyA && !d.onlyB ? " · the same values, written differently (key order, spacing or -0)" : ""));
    if (d.ids) bits.push(d.ids + " player, entry or rank ids changed");
    if (d.top.length) bits.push("largest numeric move " + d.top.map((t) => num(t[0]) + " at " + t[1] + " (" + num(t[2]) + " -> " + num(t[3]) + ")").join(", then ") + (d.numeric > d.top.length ? ", " + d.numeric + " numbers moved in all" : ""));
    if (d.text.length) bits.push("e.g. " + d.text.join("; ") + (d.words > d.text.length ? " and " + (d.words - d.text.length) + " more such changes" : ""));
    if (d.onlyA || d.onlyB) bits.push("values only in A " + d.onlyA + ", only in B " + d.onlyB);
    return { text: bits.join(" · "), diff: d };
  }
  const la = A.toString("utf8").split("\n"), lb = B.toString("utf8").split("\n"), sa = new Set(la), sb = new Set(lb);
  return { text: A.length + " -> " + B.length + " bytes · " + la.filter((l) => !sb.has(l)).length + " lines only in A, " + lb.filter((l) => !sa.has(l)).length + " only in B", diff: null };
}

/* The three reads that are always printed, equal or not. */
function seasonLines(a, b) {
  if (!a && !b) return ["  not found on either side"];
  const P = (x) => (x && x.paths) || {}, names = Array.from(new Set(Object.keys(P(a)).concat(Object.keys(P(b)))));
  const same = !!(a && b && a.hash === b.hash && a.planKey === b.planKey);
  const out = [], one = (x, n) => { const p = P(x)[n]; return p && typeof p.season === "number" ? num(p.season) + " (tolerance " + (typeof p.tol === "number" ? num(p.tol) : "?") + ")" : "absent"; };
  names.forEach((n) => {
    const pa = P(a)[n], pb = P(b)[n], both = pa && pb && typeof pa.season === "number" && typeof pb.season === "number";
    const verdict = (m, t) => m === 0 ? "" : !same ? " · the two sides solved different inputs, so the tolerance does not judge it" : typeof pa.tol !== "number" || typeof pb.tol !== "number" ? " · no tolerance in the file, not judged" : Math.abs(m) <= t + 1e-6 ? " · no more than the larger printed tolerance" : " · MORE than the larger printed tolerance";
    const moved = both ? pb.season - pa.season : null, tol = both ? Math.max(pa.tol || 0, pb.tol || 0) : null;
    out.push("  " + n.padEnd(8) + " A " + one(a, n) + " · B " + one(b, n) + (both ? " · moved " + (moved >= 0 ? "+" : "") + num(moved) + verdict(moved, tol) : ""));
  });
  const meta = (x) => x ? "hash " + x.hash + ", plan key " + x.planKey + ", proven " + x.proven + ", time limit " + x.tl + " s, gap " + x.gap : "absent";
  out.push("  A: " + meta(a)); out.push("  B: " + meta(b));
  out.push("  the windows are solved one after another, each from the squad the one before it kept, so the tolerance is a guide and not a limit (E-280)");
  const slow = (x) => Object.keys(P(x)).reduce((acc, n) => acc.concat(((P(x)[n].windows) || []).filter((w) => !/Optimal/.test(String(w.status)) || (x.tl && w.secs >= x.tl)).map((w) => n + " GW" + w.from + "-" + w.to)), []);
  ["A", "B"].forEach((s, i) => { const x = i ? b : a; if (x) out.push("  " + s + ": windows that stopped at the time limit or without a proof: " + (slow(x).join(", ") || "none")); });
  return out;
}
function certaintyLines(a, b) {
  const E = (x) => (x && x.certainty && x.certainty.entries) || null;
  if (!E(a) && !E(b)) return { lines: ["  not found on either side"], changed: 0 };
  const ids = Array.from(new Set(Object.keys(E(a) || {}).concat(Object.keys(E(b) || {})))), lines = []; let changed = 0;
  const fav = (e) => e.favours === "a" || e.favours === "b" ? e[e.favours] : e.favours;
  const one = (e) => !e ? "absent" : e.p === null || e.p === undefined ? "not drawn" : "p " + num(e.p) + ", favours " + JSON.stringify(fav(e)) + (e.a !== undefined ? " of " + JSON.stringify([e.a, e.b]) : "") + ", \"" + e.word + "\"";
  ids.forEach((id) => {
    const ea = (E(a) || {})[id], eb = (E(b) || {})[id], sa = one(ea), sb = one(eb);
    const call = (e) => e ? JSON.stringify([fav(e), e.word, e.a, e.b]) : "absent", moved = call(ea) !== call(eb);
    if (moved) changed++;
    lines.push("  " + id.padEnd(22) + " A " + sa + (sa === sb ? " · B the same to 4 decimals" : " · B " + sb + (moved ? " · THE CALL OR ITS WORD CHANGED" : " · same call, same word")));
  });
  return { lines: lines, changed: changed };
}
function planLines(a, b) {
  if (!a && !b) return ["  not found on either side"];
  const out = ["  hash A " + (a ? a.hash : "absent") + " · B " + (b ? b.hash : "absent") + ((a && b) ? (a.hash === b.hash ? " · the same" : " · DIFFERENT") : "")];
  const W = (x) => (x && x.plan && Array.isArray(x.plan.weeks)) ? x.plan.weeks : [];
  const key = (w, f) => JSON.stringify(f === "xi" ? (w.xi || []).slice().sort((p, q) => p - q) : w[f] === undefined ? null : w[f]);
  const gws = Array.from(new Set(W(a).concat(W(b)).map((w) => w.gw))).sort((p, q) => p - q);
  gws.forEach((g) => {
    const wa = W(a).find((w) => w.gw === g), wb = W(b).find((w) => w.gw === g);
    if (!wa || !wb) { out.push("  GW" + g + " only in " + (wa ? "A" : "B")); return; }
    const diff = ["in", "out", "chip", "cap", "vice", "xi", "bench", "gk2", "ep", "bank", "hits", "ft"].filter((f) => key(wa, f) !== key(wb, f));
    out.push("  GW" + g + (diff.length ? " DIFFERS in: " + diff.join(", ") : " the same transfers, chip, armband, eleven, bench order, reserve keeper, points and bank"));
  });
  return out;
}

function compare(specA, specB, print) {
  const say = print || console.log, A = side(specA), B = side(specB);
  [A, B].forEach((S) => NEED.forEach((n) => { if (!S.files.has(n)) throw new Error(S.label + " is not a block: it has no " + n + " (give the folder fpl/ itself)"); if (parse(S.files.get(n).read()) === undefined) throw new Error(S.label + ": " + n + " is not readable as JSON"); }));
  const names = Array.from(new Set(Array.from(A.files.keys()).concat(Array.from(B.files.keys())))).sort();
  const onlyA = names.filter((n) => !B.files.has(n)), onlyB = names.filter((n) => !A.files.has(n));
  const both = names.filter((n) => A.files.has(n) && B.files.has(n)), differ = both.filter((n) => A.files.get(n).hash !== B.files.get(n).hash);
  say("BLOCK COMPARE");
  say("A = " + A.label); say("B = " + B.label);
  say("files: A " + A.files.size + " · B " + B.files.size + " · the same in both " + (both.length - differ.length) + " · differ " + differ.length + " · only in A " + onlyA.length + " · only in B " + onlyB.length);
  const titles = { block: "BLOCK FILES (data/, dist/, app/, state/, CLAUDE.md)", typed: "TYPED BY HAND (pipeline/intel.js)", log: "LOGS (pipeline/logs/)", other: "OTHER FILES (code, tests, records)" };
  const detail = {};
  ["block", "typed", "log", "other"].forEach((g) => {
    const mine = differ.filter((n) => group(n) === g), all = both.filter((n) => group(n) === g);
    say(""); say(titles[g] + ": " + mine.length + " of " + all.length + " differ");
    mine.forEach((n) => {
      if (g === "log" || g === "other") { say("  " + n); return; }
      const d = describe(n, A.files.get(n).read(), B.files.get(n).read()); detail[n] = d; say("  " + n.padEnd(28) + " " + d.text);
    });
  });
  const J = (S, rel) => S.files.has(rel) ? parse(S.files.get(rel).read()) || null : null;
  say(""); say("THE SEASON SOLVE (data/solver_season.json), path by path, each with its own tolerance");
  seasonLines(J(A, "data/solver_season.json"), J(B, "data/solver_season.json")).forEach((l) => say(l));
  const cert = certaintyLines(J(A, "data/pre.json"), J(B, "data/pre.json"));
  say(""); say("THE CERTAINTY LINES (data/pre.json certainty.entries), one by one");
  cert.lines.forEach((l) => say(l));
  say(""); say("THE PLAN (data/plan.json), week by week");
  planLines(J(A, "data/plan.json"), J(B, "data/plan.json")).forEach((l) => say(l));
  say(""); say("NOT COMPARED");
  say("  folders never read: " + SKIP.join(", ") + " (packages, git's own files, and the raw feeds, which git ignores)");
  say("  files on one side only" + (onlyA.length + onlyB.length ? ":" : ": none"));
  onlyA.forEach((n) => say("    only in A: " + n)); onlyB.forEach((n) => say("    only in B: " + n));
  say("  symbolic links and file modes; files git ignores (the working tree); logs and other files are named, not described");
  say("  a revision holds only what was committed: files that were untracked at the time are not in it");
  say("  the published page: it is not in the repository; it is read back with the artifact tools");
  say("  why anything moved: this lists what differs, and a solve to a tolerance may differ inside it");
  const total = differ.length + onlyA.length + onlyB.length;
  say(""); say("BLOCK COMPARE: " + (total ? differ.filter((n) => group(n) === "block").length + " block files, " + differ.filter((n) => group(n) === "typed").length + " typed, " + differ.filter((n) => group(n) === "log").length + " logs and " + differ.filter((n) => group(n) === "other").length + " other files differ; " + (onlyA.length + onlyB.length) + " on one side only; certainty calls changed: " + cert.changed : "nothing differs in " + both.length + " files"));
  return { code: total ? 1 : 0, differ: differ, onlyA: onlyA, onlyB: onlyB, detail: detail, certChanged: cert.changed };
}

function selftest() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "mc-blockcmp-")), put = (d, rel, v) => { const p = path.join(T, d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
  const season = (plan, solver) => ({ hash: "h", planKey: "k", proven: true, tl: 600, gap: 0.005, paths: { plan: { season: plan, tol: 3.4, windows: [{ from: 20, to: 27, status: "Optimal", secs: 98 }] }, solver: { season: solver, tol: 1.2, windows: [{ from: 20, to: 27, status: "Time limit reached", secs: 600 }] } } });
  const cert = (p, fav) => ({ certainty: { entries: { "c-wc-now": { a: fav, b: "the other", p: p, favours: "a", word: "coin flip" }, "c-cap": { a: "Haaland captain", b: "Ødegaard captain", p: 0.8, favours: "a", word: "likely" } } } });
  const plan = (cap) => ({ hash: "abc", plan: { weeks: [{ gw: 17, xi: [3, 1, 2], bench: [4, 5], cap: cap, vice: 2, in: [], out: [] }] } });
  put("a", "data/mc_data.json", { asOf: "2026-12-25T13:08:00Z", players: [{ id: 1, ep: 2.5 }] }); put("b", "data/mc_data.json", { asOf: "2026-12-25T13:44:00Z", players: [{ id: 1, ep: 2.5 }] });
  put("a", "data/solver_season.json", season(1434.57, 1434.15)); put("b", "data/solver_season.json", season(1434.38, 1436.06));
  put("a", "data/pre.json", cert(0.52, "Wildcard 1 now")); put("b", "data/pre.json", cert(0.52, "the plan of record"));
  put("a", "data/plan.json", plan(1)); put("b", "data/plan.json", plan(1));
  put("a", "data/same.json", { x: 1 }); put("b", "data/same.json", { x: 1 });
  put("a", "data/timed.json", { at: "2026-12-25T13:08:00Z", windows: [{ total: 525.67, secs: 219.3 }], ms: 12 }); put("b", "data/timed.json", { at: "2026-12-25T13:44:00Z", windows: [{ total: 525.67, secs: 222 }], ms: 15 });
  put("a", "dist/index.html", "<html>one</html>\n"); put("b", "dist/index.html", "<html>two</html>\n");
  put("a", "data/moved.json", { at: "2026-12-25T13:08:00Z", ko: "2026-12-26T15:00:00Z" }); put("b", "data/moved.json", { at: "2026-12-25T13:44:00Z", ko: "2027-01-20T19:45:00Z" });
  put("a", "data/grew.json", { at: "2026-12-25T13:08:00Z", p: [1] }); put("b", "data/grew.json", { at: "2026-12-25T13:44:00Z", p: [1, 99] });
  put("a", "data/order.json", "{\"a\":1,\"b\":2}"); put("b", "data/order.json", "{\"b\":2,\"a\":1}");
  put("a", "data/extra.json", { only: "a" }); put("a", "node_modules/x/index.js", "skipped"); put("b", "pipeline/feeds/d.json", "skipped too");
  put("a", "qa/t.cjs", "same\n"); put("b", "qa/t.cjs", "same\n"); put("a", "pipeline/logs/x.log", "1\n"); put("b", "pipeline/logs/x.log", "2\n");
  const lines = [], r = compare(path.join(T, "a"), path.join(T, "b"), (l) => lines.push(l)), text = lines.join("\n");
  const same = compare(path.join(T, "a"), path.join(T, "a"), () => {});
  const flip = compare(path.join(T, "b"), path.join(T, "a"), () => {});
  let pass = 0, fail = 0; const ok = (name, cond, why) => { if (cond) { pass++; console.log("PASS " + name); } else { fail++; console.log("FAIL " + name + (why ? " — " + why : "")); } };
  ok("the two sides differ and the exit code says so (1), and a side against itself is 0 with nothing listed", r.code === 1 && same.code === 0 && same.differ.length === 0 && same.onlyA.length === 0);
  ok("the season solve is listed as a file that differs, with its largest move (1.91 on the solver's path)", r.differ.indexOf("data/solver_season.json") >= 0 && /largest numeric move 1\.91 at paths\.solver\.season/.test(text), (r.detail["data/solver_season.json"] || {}).text);
  ok("the season solve is printed path by path: the plan's path moved -0.19 within its tolerance, the solver's +1.91 more than its own", /plan\s+A 1434\.57 \(tolerance 3\.4\) · B 1434\.38 \(tolerance 3\.4\) · moved -0\.19 · no more than the larger/.test(text) && /solver\s+A 1434\.15 \(tolerance 1\.2\) · B 1436\.06 \(tolerance 1\.2\) · moved \+1\.91 · MORE than the larger/.test(text), text.split("\n").filter((l) => /^\s+(plan|solver)\s/.test(l)).join(" | "));
  ok("a window that stopped at its time limit is named on both sides", (text.match(/windows that stopped at the time limit or without a proof: solver GW20-27/g) || []).length === 2);
  ok("a certainty line whose call changed is flagged and counted once; one that did not is not", r.certChanged === 1 && /c-wc-now.*THE CALL OR ITS WORD CHANGED/.test(text) && /c-cap\s+A p 0\.8, favours "Haaland captain" of \["Haaland captain","Ødegaard captain"\], "likely" · B the same/.test(text));
  ok("the plan is printed week by week, and an eleven in another order is the same eleven", /GW17 the same transfers, chip, armband, eleven, bench order, reserve keeper, points and bank/.test(text));
  ok("a time stamp that moved is counted as a time stamp, not as a figure", /data\/mc_data\.json\s+1 of \d+ values differ, matched by position \(1 of them time stamps\)/.test(text) && !/data\/mc_data\.json.*largest numeric move/.test(text));
  ok("a file that differs only in a time stamp and in how long two steps took is listed, and says that no figure differs", /data\/timed\.json\s+3 of \d+ values differ, matched by position \(1 of them time stamps, 2 of them how long a step took\) · NO FIGURE DIFFERS/.test(text) && !/data\/timed\.json.*largest numeric move/.test(text), (r.detail["data/timed.json"] || {}).text);
  ok("a file on one side only is listed under what was not compared, and an equal file is not listed at all", r.onlyA.join() === "data/extra.json" && /only in A: data\/extra\.json/.test(text) && !/data\/same\.json/.test(text));
  ok("the skipped folders are never read and the report says so", !/node_modules\/x|feeds\/d\.json/.test(text) && /folders never read: node_modules\/, \.git\/, pipeline\/feeds\//.test(text));
  ok("the built page and a log that differ are listed in their groups", /dist\/index\.html\s+17 -> 17 bytes/.test(text) && /LOGS \(pipeline\/logs\/\): 1 of 1 differ\n\s+pipeline\/logs\/x\.log/.test(text));
  ok("swapping the sides swaps the signs and nothing else", flip.code === 1 && flip.differ.join() === r.differ.join() && flip.onlyB.join() === "data/extra.json" && flip.certChanged === 1);
  ok("a kick-off that moved is a real difference, a block that grew never says that no figure differs, and a file in another key order says it holds the same values",
    /data\/moved\.json\s+2 of 2 values differ, matched by position \(1 of them time stamps\) · e\.g\. ko/.test(text) && !/data\/(moved|grew)\.json.*NO FIGURE/.test(text) && /data\/order\.json\s+0 of 2 .*the same values, written differently/.test(text));
  const other = JSON.parse(fs.readFileSync(path.join(T, "b", "data/solver_season.json"), "utf8")); other.hash = "h2"; put("b", "data/solver_season.json", other);
  const wk = plan(1); wk.plan.weeks[0].ep = 60; wk.plan.weeks[0].cap = 2; put("b", "data/plan.json", wk);
  const l2 = []; compare(path.join(T, "a"), path.join(T, "b"), (l) => l2.push(l)); const t2 = l2.join("\n");
  ok("different inputs are never judged by the tolerance, and a week whose armband and points moved says so", !/larger printed tolerance/.test(t2) && (t2.match(/solved different inputs/g) || []).length === 2 && /GW17 DIFFERS in: cap, ep/.test(t2));
  const refuses = (d, re) => { try { compare(path.join(T, d), path.join(T, d), () => {}); return false; } catch (e) { return re.test(e.message); } };
  fs.mkdirSync(path.join(T, "empty")); put("bad", "data/mc_data.json", {}); put("bad", "data/plan.json", {}); put("bad", "data/pre.json", {}); put("bad", "data/solver_season.json", "{broken");
  ok("an empty folder and a block with a broken file are refused, never called equal", refuses("empty", /is not a block/) && refuses("bad", /not readable as JSON/));
  put("deep", "fpl/pipeline/feeds/lg.json", "x"); put("deep", "feeds/lg.json", "x"); put("deep", "keep.json", "x");
  ok("raw feeds are skipped at any depth", Array.from(side(path.join(T, "deep")).files.keys()).join() === "keep.json");
  const work = side("WORK"), head = side("HEAD"), one = "data/plan_reference.json";
  ok("the revision reader, the working-tree reader and git agree on a file's hash and its bytes", work.files.get(one).hash === head.files.get(one).hash && head.files.get(one).read().equals(fs.readFileSync(path.join(FPL, one))) && String(git(["hash-object", one])).trim() === work.files.get(one).hash);
  let threw = false; try { side("no-such-revision-or-folder"); } catch (e) { threw = /neither WORK, a directory nor a git revision/.test(e.message); }
  ok("a side that is neither a folder nor a revision is refused by name", threw);
  try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* a leftover temp dir is not a failure */ }
  console.log("SELFTEST block_compare " + pass + "/" + (pass + fail));
  return fail ? 1 : 0;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === "--selftest") process.exit(selftest());
  if (args.length !== 2) { console.log("usage: node retests/gw16_rehearsal/block_compare.cjs <A> <B>   (each a git revision, WORK or a directory)   |   --selftest"); process.exit(2); }
  try { process.exit(compare(args[0], args[1]).code); } catch (e) { console.log("BLOCK COMPARE could not run: " + String((e && e.message) || e)); process.exit(2); }
}
module.exports = { compare: compare, jsonDiff: jsonDiff };
