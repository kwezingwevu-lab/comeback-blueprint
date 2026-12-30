"use strict";
const assert = require("node:assert/strict");
const { load, tenths, publishedJumpsPastBench } = require("../pipeline/money_fallback.cjs");
const { E, NP } = load();
const X = NP.classic;
const lines = X.lines.join(" ");
assert.ok(!publishedJumpsPastBench(lines), "Do not recommend a starter downgrade for every shortfall over £0.1m");

// Verify the six example swaps only while this note is attached to the plan.
// An updated plan gets its own search, without carrying these player IDs over.
if (lines.includes("Combine Hughes with")) {
  const owned = E.classicSquad();
  const sell = new Map(owned.squad.map(p => [p.id, tenths(p.sell)]));
  const budget = tenths(owned.bank) + [...sell.values()].reduce((sum, n) => sum + n, 0);
  const value = ids => E.squadValue(ids.map(id => E.P[id]), NP.gw, X.to, true);
  const v = value(X.fifteen);
  const keeperA = [661,352], keeperB = [661,111], mid = [613,212], def = [112,598];
  const cases = [[keeperA], [keeperB], [mid], [mid,keeperA], [mid,keeperB], [def]];
  for (const [i, swaps] of cases.entries()) {
    const ids = X.fifteen.slice();
    for (const [out, into] of swaps) {
      const pos = ids.indexOf(out);
      assert.ok(pos >= 0 && !ids.includes(into));
      assert.equal(E.P[into].st, "a");
      assert.equal(E.P[into].p, E.P[out].p);
      assert.ok(lines.includes(E.P[into].n) && lines.includes(E.P[out].n));
      ids[pos] = into;
    }
    const clubs = new Map();
    let cost = 0;
    for (const id of ids) {
      const p = E.P[id];
      clubs.set(p.t, (clubs.get(p.t) || 0) + 1);
      cost += sell.get(id) ?? tenths(p.pr);
    }
    assert.equal(new Set(ids).size, 15);
    assert.ok(Math.max(...clubs.values()) <= 3);
    assert.equal(budget - cost, i + 1);
    const label = "£" + ((i + 1) / 10).toFixed(1) + "m";
    assert.ok(lines.includes(label));
    const loss = v - value(ids);
    if (i < 5) assert.ok(loss < 0.1);
    else assert.ok(lines.includes(loss.toFixed(1) + " projected points through GW" + X.to));
    console.log("PASS", label, "budget, position, availability, club limit and forecast");
  }
}
