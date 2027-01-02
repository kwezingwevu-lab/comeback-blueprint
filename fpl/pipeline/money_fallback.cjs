"use strict";
/* E-299. A money fallback is searched, not picked. For each 0.1 of shortfall up to 0.6
   the cheapest legal fix in points is found on the committed block: same position, club
   cap, selling price for a player he owns, live price for a buy. Singles and pairs.
   Prices come from data/mc_data.json and the engine's sell map; none are typed here.
   On a points tie the fix that frees the least money still covering the shortfall wins. */

const path = require("path");

function tenths(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) throw new Error("price is not a number");
  return Math.round(n * 10);
}

function load(root) {
  root = root || path.join(__dirname, "..");
  const MC = require(path.join(root, "data", "mc_data.json"));
  const NP = require(path.join(root, "data", "next_plan.json"));
  const E = require(path.join(root, "src", "mc_engine.js")).create(MC);
  return { MC: MC, NP: NP, E: E };
}

function clubsOk(ids, P) {
  const c = {};
  for (let i = 0; i < ids.length; i++) {
    const t = P[ids[i]] && P[ids[i]].t;
    if (!t) return false;
    c[t] = (c[t] || 0) + 1;
    if (c[t] > 3) return false;
  }
  return true;
}

function shapeOk(ids, P) {
  const n = [0, 0, 0, 0, 0];
  for (let i = 0; i < ids.length; i++) {
    const p = P[ids[i]];
    if (!p || !(p.p >= 1 && p.p <= 4)) return false;
    n[p.p]++;
  }
  return ids.length === 15 && n[1] === 2 && n[2] === 5 && n[3] === 5 && n[4] === 3;
}

function search(block) {
  const src = block || load();
  const MC = src.MC, NP = src.NP, E = src.E;
  const own = E.classicSquad();
  if (!own || !Array.isArray(own.squad) || own.squad.length !== 15) throw new Error("no classic squad of 15");
  if (!NP || !NP.classic || !Array.isArray(NP.classic.fifteen) || NP.classic.fifteen.length !== 15) {
    throw new Error("next_plan.json holds no Classic fifteen");
  }
  const sell = {};
  own.squad.forEach(function (p) { sell[p.id] = tenths(p.sell); });
  const P = E.P;
  const PLAN = NP.classic.fifteen.slice();
  PLAN.forEach(function (id) { if (!P[id]) throw new Error("fifteen id " + id + " is not on the block"); });
  const G0 = NP.gw, G1 = NP.classic.to;
  const price = function (id) { return sell[id] != null ? sell[id] : tenths(P[id].pr); };
  const costOf = function (ids) { return ids.reduce(function (s, id) { return s + price(id); }, 0); };
  const budget = own.squad.reduce(function (s, p) { return s + tenths(p.sell); }, 0) + tenths(own.bank);
  const cache = {};
  const value = function (ids) {
    const key = ids.join(",");
    if (cache[key] == null) cache[key] = E.squadValue(ids.map(function (id) { return P[id]; }), G0, G1, true);
    return cache[key];
  };
  const baseVal = value(PLAN);
  const baseCost = costOf(PLAN);

  function apply(swaps) {
    const ids = PLAN.slice();
    for (let i = 0; i < swaps.length; i++) {
      const out = swaps[i][0], inn = swaps[i][1];
      const at = ids.indexOf(out);
      if (at < 0 || ids.indexOf(inn) >= 0) return null;
      if (!P[inn] || P[inn].p !== P[out].p) return null;
      ids[at] = inn;
    }
    if (new Set(ids).size !== 15 || !shapeOk(ids, P) || !clubsOk(ids, P)) return null;
    return ids;
  }

  const pool = MC.players.filter(function (p) { return p && p.st === "a" && PLAN.indexOf(p.id) < 0; });
  const downs = [];
  PLAN.forEach(function (out) {
    pool.forEach(function (inn) {
      if (inn.p !== P[out].p) return;
      const ids = apply([[out, inn.id]]);
      if (!ids) return;
      const c = costOf(ids);
      if (c >= baseCost) return;
      downs.push({ swaps: [[out, inn.id]], ids: ids, cost: c, value: value(ids) });
    });
  });
  const pairs = [];
  for (let i = 0; i < downs.length; i++) {
    for (let j = i + 1; j < downs.length; j++) {
      const a = downs[i].swaps[0], b = downs[j].swaps[0];
      if (a[0] === b[0] || a[1] === b[1]) continue;
      const ids = apply([a, b]);
      if (!ids) continue;
      const c = costOf(ids);
      if (c >= baseCost) continue;
      pairs.push({ swaps: [a, b], ids: ids, cost: c, value: value(ids) });
    }
  }
  const all = downs.concat(pairs);

  const rows = [];
  for (let k = 1; k <= 6; k++) {
    const need = budget - k;
    const fits = all.filter(function (x) { return x.cost <= need; });
    fits.sort(function (a, b) {
      return b.value - a.value || a.swaps.length - b.swaps.length || b.cost - a.cost;
    });
    const best = fits[0] || null;
    rows.push({
      shortTenths: k,
      capTenths: need,
      considered: fits.length,
      best: best && {
        swaps: best.swaps.map(function (pair) {
          return { out: pair[0], in: pair[1], outName: P[pair[0]].n, inName: P[pair[1]].n };
        }),
        ids: best.ids,
        cost: best.cost / 10,
        value: best.value,
        loss: baseVal - best.value
      }
    });
  }

  const published = (NP.classic.lines || []).filter(function (l) { return typeof l === "string" && /short/.test(l); })[0] || "";
  return {
    budget: budget / 10,
    cost: baseCost / 10,
    slackTenths: budget - baseCost,
    baseVal: baseVal,
    rows: rows,
    published: published,
    all: all
  };
}

/* The published GW19 line of 29 December: 0.1 Woodman, then Elvedi for any larger shortfall. */
function publishedJumpsPastBench(line) {
  return typeof line === "string" && /0\.1 short/.test(line) && /Elvedi for Van Hecke/.test(line) && !/0\.2/.test(line);
}

function namesOf(row) {
  if (!row || !row.best) return "";
  return row.best.swaps.map(function (s) { return s.inName + " for " + s.outName; }).join(" and ");
}

module.exports = { load: load, search: search, publishedJumpsPastBench: publishedJumpsPastBench, namesOf: namesOf, tenths: tenths };
