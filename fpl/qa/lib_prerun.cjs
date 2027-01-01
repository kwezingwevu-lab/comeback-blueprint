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
 *   rewindRun(MC)    the block as it stood before the run: first this gameweek's accepted free-agent moves (kind "f", ok,
 *                    gw = gw.next), which come after the run because free agency opens once it has passed, taken back out
 *                    newest first, each checked against the ownership it should leave, and every free-agent row of the
 *                    gameweek out of tx and activity's free count, failed ones too, as bake counts them (E-257); then its
 *                    processed waiver claims (MC.draft.tx, kind "w", gw = gw.next) taken back out of
 *                    the rosters in reverse; ownership (do, ds) restored, those entries removed from tx, waiverRuns and
 *                    activity (claims, won, active, free), and the league's mode back to "waivers". It was
 *                    qa/components.cjs's rewindRun (456477b), the same steps; since E-257 components.cjs imports this one
 *                    and keeps no copy. On the 30 Nov 19:17Z block it gives back
 *                    the 17:28 SAST (15:28Z) pre-run block's rosters and ownership exactly (that block held no free-agent
 *                    move, so E-257's first step leaves it as it was; checked by the suites'
 *                    callers through `same` below, against e067780's data when it is at hand).
 *                    It refuses a block whose log fills bake's window (TX_WINDOW rows) with nothing older than this
 *                    gameweek: the earliest of the gameweek's rows may have been cut, and part of a run is not taken back.
 *   preRun(MC)       { MC, rewound, taken, free }: the shipped block when it is pre-run, else rewindRun of it; taken and
 *                    free count the run's processed claims and the free-agent moves after it that were taken back (E-257).
 *   settledLines(MC, ENG, AN, pairs)
 *                    a settled block whose two-part sheet has sign-now lines, whatever the week holds: the shipped block
 *                    when it is settled and its sheet has lines; otherwise the pre-run block (rewound if need be) marked
 *                    processed, as if the run had passed with no claim landing, so the players it would have taken are
 *                    free agents. Every sheet on it comes from the builder's own call. { MC, M, sheet, source } or null.
 *                    A block that carries signings decided by hand for the week is read without them (byRule, E-315).
 *   byRule(MC)       the block without the coming gameweek's signings decided by hand; the block itself when it has none.
 *   processedClaims(MC)  this gameweek's processed waiver claims that landed.
 *   freeMoves(MC)    this gameweek's accepted free-agent moves, every one of them made after the run (E-257).
 *   takenText(pr)    what preRun took back, in the words a check prints (E-257: the free-agent moves are counted too).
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
/* pipeline/bake.js keeps the league's last 40 transactions (dtx.slice(-40)); pipeline/score_ledger.cjs's TX_WINDOW is the same */
const TX_WINDOW = 40;

/* E-258 (the third read of E-257): every filter here compares the gameweek with ===, so a row whose gameweek is text or missing
   would be passed by without a sound. The log is read through this one check, which refuses such a block. */
function gwRows(MC0) {
  const tx = MC0.draft && Array.isArray(MC0.draft.tx) ? MC0.draft.tx : [], odd = tx.filter((t) => t && !Number.isInteger(t.gw));
  if (odd.length) throw new Error("the league's log in the block has " + odd.length + " row" + (odd.length === 1 ? "" : "s") + " whose gameweek is not a whole number (" + JSON.stringify(odd[0].gw) + "), so GW" + Number(MC0.gw.next) + "'s rows cannot be told from the rest");
  return tx;
}

function processedClaims(MC0) {
  const g = Number(MC0.gw.next);
  return gwRows(MC0).filter((t) => t && t.gw === g && t.kind === "w" && t.ok === true);
}

function freeMoves(MC0) {
  const g = Number(MC0.gw.next);
  return gwRows(MC0).filter((t) => t && t.gw === g && t.kind === "f" && t.ok === true);
}

function rewindRun(MC0) {
  const R = clone(MC0), D = R.draft, g = Number(R.gw.next), byId = {};
  D.waiversProcessed = false;
  R.players.forEach((p) => { byId[p.id] = p; });
  const tx = gwRows(R), run = tx.filter((t) => t && t.gw === g && t.kind === "w");
  /* a full window with nothing older than this gameweek may have lost its earliest rows, the run's first claims among them:
     refuse rather than take back part of the run (E-257, the reads of the fix; score_ledger waits on the same window) */
  if (tx.length >= TX_WINDOW && !tx.some((t) => t && t.gw < g)) throw new Error("the league's log in the block may be cut: its " + tx.length + " rows hold nothing older than GW" + g + ", so the run's earliest claims may be missing (bake keeps the last " + TX_WINDOW + ")");
  /* free agency opens only once the run has passed, so this gameweek's free-agent moves came after it: take them back out
     first, newest first, or a claim whose player was later dropped (19 Dec 07:53Z: a rival signed Matheus N. for Struijk,
     whom they had claimed in the run) is not on the rosters to rewind. Newest first by time, the log's own order breaking a
     tie; each move must find the player it signed still on the mover's roster and his, and the player it dropped owned by
     nobody, or the order is wrong and the rewind refuses rather than write an ownership the rosters contradict. A failed
     row moved no one: it only leaves tx and the free count, as the run's failed claims leave tx and the claims count. */
  const fRows = tx.filter((t) => t && t.gw === g && t.kind === "f"), free = fRows.filter((t) => t.ok === true);
  /* times are read as times, not compared as text: within one second "…:02Z" sorts after "…:02.500000Z" as text (E-258).
     Date.parse keeps whole milliseconds, so moves inside one millisecond fall to the log's own order, which is the feed's */
  const atOf = (t) => { const v = typeof t.at === "string" ? Date.parse(t.at) : NaN; return Number.isFinite(v) ? v : -Infinity; };
  free.map((t, k) => [t, k]).sort((a, b) => (atOf(b[0]) - atOf(a[0])) || (b[1] - a[1])).forEach((e) => {
    const t = e[0], r = D.rosters[t.who], i = Array.isArray(r) ? r.indexOf(t.in) : -1, what = "the free-agent move " + t.in + " for " + t.out + " by " + t.who;
    if (!byId[t.in] || !byId[t.out]) throw new Error(what + " names a player the block does not carry");
    if (i < 0) throw new Error(what + " is not on the settled rosters");
    if (byId[t.in].do !== t.who || byId[t.out].do) throw new Error(what + " does not match the ownership it should leave (taken back out of order)");
    r[i] = t.out; delete byId[t.in].do; byId[t.in].ds = "a"; byId[t.out].do = t.who; byId[t.out].ds = "o";
  });
  run.filter((t) => t.ok === true).reverse().forEach((t) => {
    const r = D.rosters[t.who], i = Array.isArray(r) ? r.indexOf(t.in) : -1, what = "the run's claim " + t.in + " for " + t.out + " by " + t.who;
    if (!byId[t.in] || !byId[t.out]) throw new Error(what + " names a player the block does not carry");
    if (i < 0) throw new Error(what + " is not on the settled rosters");
    r[i] = t.out; delete byId[t.in].do; byId[t.in].ds = "a"; byId[t.out].do = t.who; byId[t.out].ds = "o";
  });
  D.tx = tx.filter((t) => run.indexOf(t) < 0 && fRows.indexOf(t) < 0);
  if (Array.isArray(D.waiverRuns) && D.waiverRuns[D.waiverRuns.length - 1] === g) D.waiverRuns = D.waiverRuns.slice(0, -1);
  if (D.activity && Array.isArray(D.waiverRuns)) Object.keys(D.activity).forEach((k) => {
    const a = D.activity[k], mine = run.filter((t) => t.who === k);
    if (!a) return;
    a.runs = D.waiverRuns.length; a.claims -= mine.length; a.won -= mine.filter((t) => t.ok === true).length; if (mine.length) a.active -= 1;
    if (typeof a.free === "number") a.free -= fRows.filter((t) => t.who === k).length;
  });
  if (D.league && D.league.mode === "free-agency") D.league.mode = "waivers";
  // E-263: a claims list decided by hand (intel.claims) belongs to the run just taken back; the rebuilt block is for judging the builder's own list
  if (R.intel && R.intel.claims) delete R.intel.claims[String(g)];
  return R;
}

function preRun(MC0) {
  if (!(MC0.draft && MC0.draft.waiversProcessed === true)) return { MC: MC0, rewound: false, taken: 0, free: 0 };
  return { MC: rewindRun(MC0), rewound: true, taken: processedClaims(MC0).length, free: freeMoves(MC0).length };
}

function takenText(pr) {
  const f = pr.free || 0;
  return (f ? "the " + f + " free-agent move" + (f === 1 ? "" : "s") + " after the run and " : "") + "the run's " + pr.taken + " processed claims taken back out";
}

function markProcessed(MC0) {
  const X = clone(MC0); X.draft.waiversProcessed = true;
  if (X.draft.league && X.draft.league.mode === "waivers") X.draft.league.mode = "free-agency";
  return X;
}

/* E-315 (31 Dec 2026): the signings decided by hand for the coming gameweek (intel.signings) stand in place of the rule's own. A check that asks for the
   rule's lines reads the block without them; a block that carries none is handed back as it is. */
function byRule(MC0) {
  const g = MC0 && MC0.gw ? String(MC0.gw.next) : "", I = MC0 && MC0.intel;
  if (!(I && I.signings && I.signings[g])) return MC0;
  const X = clone(MC0); delete X.intel.signings[g]; return X;
}

function settledLines(MC1, ENG, AN, pairs) {
  const MC0 = byRule(MC1);
  const build = (X) => { const M = ENG.create(X); return { M: M, sheet: AN.buildDraftSheet(M, X, pairs, { fitOnly: true }) }; };
  if (MC0.draft && MC0.draft.waiversProcessed === true) {
    const b = build(MC0);
    if (b.sheet.phase === "free" && b.sheet.now.length) return { MC: MC0, M: b.M, sheet: b.sheet, source: "the shipped settled block" + (MC0 === MC1 ? "" : " without its signings decided by hand") };
  }
  const pr = preRun(MC0), X = markProcessed(pr.MC), b = build(X);
  return b.sheet.phase === "free" && b.sheet.now.length
    ? { MC: X, M: b.M, sheet: b.sheet, source: (pr.rewound ? "the pre-run block (" + takenText(pr) + ")" : "the shipped pre-run block") + " marked processed" }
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

module.exports = { rewindRun: rewindRun, preRun: preRun, markProcessed: markProcessed, settledLines: settledLines, byRule: byRule, processedClaims: processedClaims, freeMoves: freeMoves, takenText: takenText, TX_WINDOW: TX_WINDOW, sameDraft: sameDraft, plantQualifier: plantQualifier };
