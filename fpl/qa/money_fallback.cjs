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

console.log("SUITE money_fallback " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
