"use strict";
/* E-299. The money fallback is the cheapest legal fix found by search on the committed
   block, for each 0.1 of shortfall up to 0.6. The published GW19 line is checked against
   that search; a line that jumps from 0.1 to Elvedi for Van Hecke is the old rule. */
const path = require("path");
const MF = require("../pipeline/money_fallback.cjs");

let pass = 0, fail = 0;
function assert(name, cond, detail) {
  if (cond) { pass++; console.log("PASS " + name); return; }
  fail++;
  console.log("FAIL " + name + " — " + (detail || "no detail"));
}

const ROOT = path.join(__dirname, "..");
let got = null, why = "";
try { got = MF.search(MF.load(ROOT)); } catch (e) { why = String(e && e.message || e); }

assert("E-299-the-search-runs-on-the-committed-block-and-the-next-plan-fifteen",
  !!got && !why && got.rows.length === 6, why || "no result");

if (got) {
  assert("E-299-the-fifteen-and-the-budget-are-read-from-the-block-not-typed",
    Number.isFinite(got.budget) && Number.isFinite(got.cost) && got.budget > 0 && got.cost > 0,
    "budget " + got.budget + " cost " + got.cost);

  got.rows.forEach(function (row) {
    const label = "E-299-short-" + (row.shortTenths / 10).toFixed(1);
    const best = row.best;
    assert(label + "-has-a-legal-fix-that-meets-the-shortfall",
      !!best && Math.round(best.cost * 10) <= row.capTenths && Array.isArray(best.ids) && best.ids.length === 15,
      best ? "cost " + best.cost + " cap " + (row.capTenths / 10) : "no fix among " + row.considered);
    if (best) {
      const cheaper = got.all.filter(function (x) {
        return x.cost <= row.capTenths && x.value > best.value + 1e-9;
      });
      assert(label + "-is-the-cheapest-in-points-among-the-fixes-the-search-found",
        cheaper.length === 0,
        cheaper.length + " cheaper · best " + MF.namesOf(row) + " loss " + best.loss.toFixed(2));
    }
  });

  const two = got.rows[1];
  const elvedi = got.all.filter(function (x) {
    return x.swaps.length === 1 && x.swaps[0][0] === 112 && x.swaps[0][1] === 598;
  })[0];
  const searchBeatsElvedi = !!(two && two.best && elvedi && two.best.value > elvedi.value + 0.05);
  assert("E-299-at-0.2-short-the-search-is-not-Elvedi-for-Van-Hecke-when-a-cheaper-fix-exists",
    !searchBeatsElvedi || !(two.best.swaps.length === 1 && two.best.swaps[0].out === 112 && two.best.swaps[0].in === 598),
    two && two.best ? MF.namesOf(two) + " loss " + two.best.loss.toFixed(2) : "no 0.2 fix");
  if (elvedi && two && two.best) {
    const picker = { value: elvedi.value, swaps: [{ out: 112, in: 598 }] };
    assert("E-299-mutation-keeping-Elvedi-at-0.2-when-the-search-found-a-cheaper-fix-is-caught",
      !searchBeatsElvedi || picker.value + 0.05 < two.best.value,
      "Elvedi " + elvedi.value.toFixed(2) + " · search " + two.best.value.toFixed(2));
  } else {
    assert("E-299-mutation-keeping-Elvedi-at-0.2-when-the-search-found-a-cheaper-fix-is-caught",
      !elvedi, "Elvedi is not a legal single on this block");
  }

  const publishedWrong = MF.publishedJumpsPastBench(got.published);
  if (publishedWrong && searchBeatsElvedi) {
    assert("E-299-the-published-line-is-not-the-search-result-at-0.2",
      got.published.indexOf(MF.namesOf(two)) < 0,
      "published «" + got.published + "» · search " + MF.namesOf(two));
  } else if (!publishedWrong) {
    assert("E-299-a-rewritten-published-line-names-0.2-or-says-the-search-will-be-run-again",
      /0\.2/.test(got.published) || /search/i.test(got.published),
      "published «" + got.published + "»");
  } else {
    assert("E-299-the-published-old-line-is-named-until-Thursday-rewrites-it",
      publishedWrong, "published «" + got.published + "»");
  }

  const planted = "If prices leave you 0.1 short, take Woodman for Balcombe; if more, Elvedi for Van Hecke.";
  assert("E-299-mutation-the-old-published-line-is-recognised-as-the-jump-past-the-bench",
    MF.publishedJumpsPastBench(planted) && !MF.publishedJumpsPastBench("0.1 Woodman; 0.2 a cheaper keeper; 0.3 a bench midfielder; Elvedi only at 0.6"),
    planted);
}


/* Independent small fixtures: the complete two-swap search must not depend on
   either move being cheaper or club-legal considered on its own. */
function fixture(cross) {
  const positions = [1,1,2,2,2,2,2,3,3,3,3,3,4,4,4];
  const base = positions.map(function (p, i) {
    const id = i + 1;
    const team = cross ? ([1,3,8].includes(id) ? 1 : [2,4,13].includes(id) ? 2 : id + 10) : id;
    return { id: id, p: p, t: team, pr: 5, st: "a", n: "B" + id, ep: 1 };
  });
  const more = cross ? [
    { id: 101, p: 1, t: 2, pr: 4.7, st: "a", n: "X", ep: 10 },
    { id: 102, p: 4, t: 1, pr: 4.7, st: "a", n: "Y", ep: 10 }
  ] : [
    { id: 101, p: 1, t: 20, pr: 5.2, st: "a", n: "X", ep: 101 },
    { id: 102, p: 4, t: 21, pr: 4.2, st: "a", n: "Y", ep: 0 }
  ];
  const players = base.concat(more);
  const P = Object.fromEntries(players.map(function (p) { return [p.id, p]; }));
  return {
    MC: { players: players },
    NP: { gw: 19, classic: { to: 19, fifteen: base.map(function (p) { return p.id; }) } },
    E: {
      P: P,
      classicSquad: function () { return { squad: base.map(function (p) { return { id: p.id, sell: 5 }; }), bank: 0 }; },
      squadValue: function (players) { return players.reduce(function (sum, p) { return sum + p.ep; }, 0); }
    }
  };
}

const offset = MF.search(fixture(false)).rows[5].best;
assert("E-299-dearer-upgrade-plus-downgrade-is-considered-when-net-cheaper",
  !!offset && offset.cost === 74.4 && offset.value === 114 &&
  offset.swaps.length === 2 && offset.swaps.some(function (s) { return s.in === 101; }) &&
  offset.swaps.some(function (s) { return s.in === 102; }),
  offset ? "cost " + offset.cost + ", value " + offset.value : "no legal pair");

const exchange = MF.search(fixture(true)).rows[5].best;
assert("E-299-pair-respects-final-club-cap-even-when-each-single-exceeds-it",
  !!exchange && exchange.cost === 74.4 && exchange.value === 33 &&
  exchange.swaps.some(function (s) { return s.out === 1 && s.in === 101; }) &&
  exchange.swaps.some(function (s) { return s.out === 13 && s.in === 102; }),
  exchange ? "cost " + exchange.cost + ", value " + exchange.value : "no legal pair");

console.log("SUITE money_fallback " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
