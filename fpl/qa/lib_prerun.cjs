/*
 * qa/lib_prerun.cjs — the two kinds of Draft block, rebuilt from the block itself, for qa/mc_separation.cjs and
 * qa/mc_optimisers.cjs (the fix of 30 Nov 2026, the second round after qa/components.cjs's 456477b).
 *
 * WHY
 *   A block baked after the week's Draft waiver run (MC.draft.waiversProcessed true) is not a pre-run block with a flag
 *   flipped: its rosters already hold the run's claims, so a "pre-run" sheet built on the flipped copy is a sheet for a
 *   week that never existed. And its sign-now part can be empty (30 Nov 19:17Z: 364 fit free agents, 1,637 swaps, none
 *   raises GW13), so a rule or a mutation that needs a sign-now line has nothing to read. House rule E-193: never loosen a
 *   rule; run each on real figures on BOTH kinds of block.
 *
 * WHAT IT GIVES
 *   rewindRun(MC)    the block as it stood before the run: this gameweek's processed waiver claims (MC.draft.tx, kind
 *                    "w", gw = gw.next) taken back out of the rosters in reverse, ownership (do, ds) restored, the run's
 *                    entries removed from tx, waiverRuns and activity, and the league's mode back to "waivers". It is
 *                    qa/components.cjs's rewindRun (456477b), the same steps; on the 30 Nov 19:17Z block it gives back
 *                    the 17:28 SAST (15:28Z) pre-run block's rosters and ownership exactly (checked by the suites'
 *                    callers through `same` below, against e067780's data when it is at hand).
 *   preRun(MC)       { MC, rewound, taken }: the shipped block when it is pre-run, else rewindRun of it.
 *   settledLines(MC, ENG, AN, pairs)
 *                    a settled block whose two-part sheet has sign-now lines, whatever the week holds: the shipped block
 *                    when it is settled and its sheet has lines; otherwise the pre-run block (rewound if need be) marked
 *                    processed, as if the run had passed with no claim landing, so the players it would have taken are
 *                    free agents. Every sheet on it comes from the builder's own call. { MC, M, sheet, source } or null.
 *   processedClaims(MC)  this gameweek's processed waiver claims that landed.
 *   plantQualifier(MC, ENG, gw, ds)
 *                    { MC, id } or null: a copy of the block in which one fit outfield free agent with a fixture in GW gw
 *                    is given Draft status ds ("a" signable now, "l" locked until the next run) and his goal and assist
 *                    figures are raised until his GW gw figure is above every player of his position that week, so a
 *                    like-for-like swap for him raises that week's best eleven on any roster. For a mutation that needs a
 *                    qualifying line when the week holds none (E-193: the rule bites whatever the week holds).
 *
 * Nothing here is typed from a week: every figure comes from the block and the engine.
 */
"use strict";
const clone = (o) => JSON.parse(JSON.stringify(o));

function processedClaims(MC0) {
  const g = Number(MC0.gw.next), tx = MC0.draft && Array.isArray(MC0.draft.tx) ? MC0.draft.tx : [];
  return tx.filter((t) => t && t.gw === g && t.kind === "w" && t.ok === true);
}

function rewindRun(MC0) {
  const R = clone(MC0), D = R.draft, g = Number(R.gw.next), byId = {};
  D.waiversProcessed = false;
  R.players.forEach((p) => { byId[p.id] = p; });
  const tx = Array.isArray(D.tx) ? D.tx : [], run = tx.filter((t) => t && t.gw === g && t.kind === "w");
  run.filter((t) => t.ok === true).reverse().forEach((t) => {
    const r = D.rosters[t.who], i = Array.isArray(r) ? r.indexOf(t.in) : -1;
    if (i < 0 || !byId[t.in] || !byId[t.out]) throw new Error("the run's claim " + t.in + " for " + t.out + " by " + t.who + " is not on the settled rosters");
    r[i] = t.out; delete byId[t.in].do; byId[t.in].ds = "a"; byId[t.out].do = t.who; byId[t.out].ds = "o";
  });
  D.tx = tx.filter((t) => run.indexOf(t) < 0);
  if (Array.isArray(D.waiverRuns) && D.waiverRuns[D.waiverRuns.length - 1] === g) D.waiverRuns = D.waiverRuns.slice(0, -1);
  if (D.activity && Array.isArray(D.waiverRuns)) Object.keys(D.activity).forEach((k) => {
    const a = D.activity[k], mine = run.filter((t) => t.who === k);
    if (!a) return;
    a.runs = D.waiverRuns.length; a.claims -= mine.length; a.won -= mine.filter((t) => t.ok === true).length; if (mine.length) a.active -= 1;
  });
  if (D.league && D.league.mode === "free-agency") D.league.mode = "waivers";
  return R;
}

function preRun(MC0) {
  if (!(MC0.draft && MC0.draft.waiversProcessed === true)) return { MC: MC0, rewound: false, taken: 0 };
  return { MC: rewindRun(MC0), rewound: true, taken: processedClaims(MC0).length };
}

function markProcessed(MC0) {
  const X = clone(MC0); X.draft.waiversProcessed = true;
  if (X.draft.league && X.draft.league.mode === "waivers") X.draft.league.mode = "free-agency";
  return X;
}

function settledLines(MC0, ENG, AN, pairs) {
  const build = (X) => { const M = ENG.create(X); return { M: M, sheet: AN.buildDraftSheet(M, X, pairs, { fitOnly: true }) }; };
  if (MC0.draft && MC0.draft.waiversProcessed === true) {
    const b = build(MC0);
    if (b.sheet.phase === "free" && b.sheet.now.length) return { MC: MC0, M: b.M, sheet: b.sheet, source: "the shipped settled block" };
  }
  const pr = preRun(MC0), X = markProcessed(pr.MC), b = build(X);
  return b.sheet.phase === "free" && b.sheet.now.length
    ? { MC: X, M: b.M, sheet: b.sheet, source: (pr.rewound ? "the pre-run block (the run's " + pr.taken + " processed claims taken back out)" : "the shipped pre-run block") + " marked processed" }
    : null;
}

function plantQualifier(MC0, ENG, gw, ds) {
  const M0 = ENG.create(MC0);
  const cands = M0.waiverPool().filter((p) => p.st === "a" && p.p !== 1 && M0.ep(p, gw) > 0).sort((a, b) => M0.ep(b, gw) - M0.ep(a, gw)).slice(0, 5);
  for (const c of cands) for (let boost = 4; boost <= 256; boost *= 2) {
    const X = clone(MC0), q = X.players.find((p) => p.id === c.id); q.ds = ds; q.xg = (q.xg || 0) + boost; q.xa = (q.xa || 0) + boost;
    const Mx = ENG.create(X), best = Math.max.apply(null, X.players.filter((p) => p.p === c.p && p.id !== c.id).map((p) => Mx.ep(Mx.P[p.id], gw)));
    if (Mx.ep(Mx.P[c.id], gw) > best + 1) return { MC: X, id: c.id };
  }
  return null;
}

/* the rosters and the Draft ownership of two blocks, compared: "" when they are the same, else the first difference */
function sameDraft(A, B) {
  const names = Object.keys(A.draft.rosters).sort();
  if (names.join("|") !== Object.keys(B.draft.rosters).sort().join("|")) return "managers differ";
  for (const n of names) { const a = A.draft.rosters[n].slice().sort((x, y) => x - y).join(","), b = B.draft.rosters[n].slice().sort((x, y) => x - y).join(","); if (a !== b) return n + "'s roster differs"; }
  const ob = {}; B.players.forEach((p) => { ob[p.id] = p; });
  for (const p of A.players) { const q = ob[p.id]; if (q && ((p.do || null) !== (q.do || null) || p.ds !== q.ds)) return "player " + p.id + " ownership differs (" + p.do + "/" + p.ds + " against " + q.do + "/" + q.ds + ")"; }
  return "";
}

module.exports = { rewindRun: rewindRun, preRun: preRun, markProcessed: markProcessed, settledLines: settledLines, processedClaims: processedClaims, sameDraft: sameDraft, plantQualifier: plantQualifier };
