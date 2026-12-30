#!/usr/bin/env node
/* pipeline/forecast_cal.cjs — rebuilds data/forecast_cal.json, the constants the finishing forecast (pipeline/forecast.cjs)
   takes from the record. Offline, like pipeline/certainty_cal.cjs: it reads git history, so the forecast stage never calls it.
   Run it once a gameweek, after the results are in and the pre-deadline block of that week is committed.

   THE RECORD. For every finished gameweek g of data/live.json, the origin is the last commit touching data/mc_data.json before
   g's deadline. It counts only when that commit also holds src/mc_engine.js and its block's gw.next is g; otherwise the week is
   listed under `missing` with the reason (GW1–5: no engine block was ever committed before those deadlines). At each origin
   the engine and the block are read as they stood (git show) and scored on what happened (data/live.json gw[g], the published
   average of each event, data/mc_data.json's finished Draft matches):
     field     the ownership-weighted squad: sum over players of own/100 × E.ep(p, g), and the same weights on actual points
     plan      the plan of record's first week at that commit (data/plan.json weeks[0], when it is week g): its eleven, armband
               (and bench in a bench-boost week) on E.ep and on actual points, gross of hits, no automatic substitutions
     draft     each Draft team's best eleven on its roster at that commit, E.bestXI(E.draftRoster(name), g).tot, against the
               team's actual score in that week's match

   WHAT IT FITS (standard errors from the spread of the weekly ratios or the regression's own residuals):
     kappaIncl     published average / field EP (chips inside the average); forecast.cjs takes the field's chips out again
                   when the block carries the game's chip counts, from the weekly rows stored here
     engineField   actual / EP on the field's squads (is the engine biased on what the field holds?)
     plan          actual / EP on the plan's own elevens; s = plan / engineField − 1 is the plan-specific shortfall, shrunk
                   towards 0 with a prior SD (PRIOR, a named assumption of 30 Nov 2026); factor = engineField × (1 + s)
     draftLevel    actual / EP over every Draft team-week; draftSlope the within-week slope of actual on EP; the residual SDs
                   at the level and at the slope, and the SD of the weekly common shock

     node pipeline/forecast_cal.cjs --print        fit and print, write nothing
     node pipeline/forecast_cal.cjs --write        write data/forecast_cal.json
   build(opts) returns the object (opts.root is the fpl directory; opts.drop lists origin gameweeks to leave out, for tests).
   Deterministic: no clock, no random numbers; fittedOn is the data's own time (data/live.json fetched_at). */
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), Module = require("module");
const STORE = require("./origin_store.cjs");

/* Named assumptions, dated, with their source. */
const PRIOR = { sd: 0.10, sdHigh: 0.05, source: "30 Nov 2026 rank analysis (model/README.md): an optimised eleven is expected to fall short of its expected points by 0–20%; prior SD 0.10 on the shortfall for the central case, 0.05 for the high case, none (the raw record) for the low case" };
const r4 = (x) => (Number.isFinite(x) ? Math.round(x * 10000) / 10000 : null);
const r2 = (x) => (Number.isFinite(x) ? Math.round(x * 100) / 100 : null);
const sum = (a) => a.reduce((s, x) => s + x, 0), mean = (a) => (a.length ? sum(a) / a.length : NaN);
const sd = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(sum(a.map((x) => (x - m) * (x - m))) / (a.length - 1)); };

function git(root, args) { return cp.execFileSync("git", ["-C", root].concat(args), { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).toString(); }
function prefixOf(root) { try { return git(root, ["rev-parse", "--show-prefix"]).trim(); } catch (e) { return null; } }
function show(root, pre, commit, rel) { return STORE.readAtText(root, commit, rel); }
function has(root, pre, commit, rel) { try { STORE.readAt(root, commit, rel); return true; } catch (e) { return false; } }
function blobOf(root, pre, commit, rel) { return STORE.blobAt(root, commit, rel); }
function loadEngine(src, tag) { const m = new Module("fce_" + tag); m.paths = []; m._compile(src, "/virtual/mc_engine_" + tag + ".js"); return m.exports; }

function origin(root, pre, g, dl, LIVE, MCNOW) {
  const found = STORE.originForDeadline(root, g, dl);
  if (!found || found.source === "none") return { gw: g, why: "no engine block (data/mc_data.json) was committed before the GW" + g + " deadline" };
  const commit = found.commit;
  if (found.source === "git-other") return { gw: g, commit: String(commit).slice(0, 7), why: "the block at that commit is for GW" + (found.next || "?") };
  if (!has(root, pre, commit, "src/mc_engine.js")) return { gw: g, commit: commit.slice(0, 7), why: "the commit before the deadline holds no src/mc_engine.js" };
  let MC; try { MC = JSON.parse(show(root, pre, commit, "data/mc_data.json")); } catch (e) { return { gw: g, commit: commit.slice(0, 7), why: "the block at that commit does not parse" }; }
  if (!MC || !MC.gw || MC.gw.next !== g) return { gw: g, commit: commit.slice(0, 7), why: "the block at that commit is for GW" + (MC && MC.gw ? MC.gw.next : "?") };
  const E = loadEngine(show(root, pre, commit, "src/mc_engine.js"), g).create(MC);
  const act = {}; const GL = LIVE.gw && LIVE.gw[String(g)] && LIVE.gw[String(g)].elements || {};
  Object.keys(GL).forEach((k) => { act[+k] = Number(GL[k][2]) || 0; });
  let fEP = 0, fAct = 0;
  (MC.players || []).forEach((p) => { const w = (Number(p.own) || 0) / 100; if (!w) return; const e = E.ep(p, g); if (Number.isFinite(e)) { fEP += w * e; fAct += w * (act[p.id] || 0); } });
  const ev = (LIVE.events || []).find((e) => e.id === g), avg = ev ? Number(ev.average_entry_score) : NaN;
  let plan = null;
  if (has(root, pre, commit, "data/plan.json")) {
    try {
      const P = JSON.parse(show(root, pre, commit, "data/plan.json")), w = P && P.plan && P.plan.weeks && P.plan.weeks[0];
      if (w && w.gw === g && Array.isArray(w.xi) && w.xi.length === 11) {
        const mult = w.chip === "3xc" ? 3 : 2, bb = w.chip === "bboost", bench = (w.bench || []).concat(w.gk2 ? [w.gk2] : []);
        const epOf = (id) => (E.P[id] ? E.ep(E.P[id], g) : 0);
        const ep = sum(w.xi.map(epOf)) + (mult - 1) * epOf(w.cap) + (bb ? sum(bench.map(epOf)) : 0);
        const got = sum(w.xi.map((id) => act[id] || 0)) + (mult - 1) * (act[w.cap] || 0) + (bb ? sum(bench.map((id) => act[id] || 0)) : 0);
        plan = { chip: w.chip || null, ep: r2(ep), actual: got, epNet: Number.isFinite(w.epNet) ? w.epNet : null };
      }
    } catch (e) { plan = null; }
  }
  const draft = [];
  const D = MCNOW && MCNOW.draft ? MCNOW.draft : null;
  if (D && Array.isArray(D.matches) && MC.draft && Array.isArray(MC.draft.entries)) {
    const scored = {}; D.matches.filter((m) => m.gw === g && m.fin === true).forEach((m) => { scored[m.a] = m.ap; scored[m.b] = m.bp; });
    MC.draft.entries.forEach((en) => { const nm = en.name; if (!(nm in scored)) return; let b = null; try { b = E.bestXI(E.draftRoster(nm), g); } catch (e) { b = null; }
      if (b && Number.isFinite(b.tot)) draft.push({ team: nm, ep: r2(b.tot), actual: scored[nm] }); });
  }
  return { gw: g, commit: commit.slice(0, 7), blob: blobOf(root, pre, commit, "data/mc_data.json"), blockAsOf: MC.asOf || null, blockNext: MC.gw.next,
    field: { ep: r2(fEP), actual: r2(fAct), avg }, plan, draft };
}

function fit(rows) {
  const out = {};
  const F = rows.filter((r) => Number.isFinite(r.field.ep) && r.field.ep > 0 && Number.isFinite(r.field.avg));
  const kw = F.map((r) => r.field.avg / r.field.ep), kIncl = sum(F.map((r) => r.field.avg)) / sum(F.map((r) => r.field.ep));
  out.kappaIncl = { value: r4(kIncl), se: r4(sd(kw) / Math.sqrt(kw.length)), weeks: F.length, note: "published average (chips inside) over the engine's ownership-weighted squad EP" };
  out.commonShockIncl = { value: r2(sd(F.map((r) => r.field.avg - kIncl * r.field.ep))), weeks: F.length, note: "SD of the published average around kappaIncl × field EP: a shock every manager shares" };
  const ef = sum(F.map((r) => r.field.actual)) / sum(F.map((r) => r.field.ep));
  out.engineField = { value: r4(ef), se: r4(sd(F.map((r) => r.field.actual / r.field.ep)) / Math.sqrt(F.length)), weeks: F.length, ep: r2(sum(F.map((r) => r.field.ep))), actual: r2(sum(F.map((r) => r.field.actual))) };
  const PL = rows.filter((r) => r.plan && r.plan.ep > 0 && Number.isFinite(r.field.ep) && r.field.ep > 0);
  if (PL.length >= 3) {
    const pr = sum(PL.map((r) => r.plan.actual)) / sum(PL.map((r) => r.plan.ep)), efP = sum(PL.map((r) => r.field.actual)) / sum(PL.map((r) => r.field.ep));
    const d = PL.map((r) => r.plan.actual / r.plan.ep - r.field.actual / r.field.ep), sHat = pr / efP - 1, sSe = sd(d) / Math.sqrt(d.length);
    const post = (tau) => { const w = tau * tau / (tau * tau + sSe * sSe); return { m: sHat * w, sd: Math.sqrt(1 / (1 / (tau * tau) + 1 / (sSe * sSe))) }; };
    const c = post(PRIOR.sd), h = post(PRIOR.sdHigh);
    out.plan = { ratio: r4(pr), engineFieldSameWeeks: r4(efP), weeks: PL.length, ep: r2(sum(PL.map((r) => r.plan.ep))), actual: sum(PL.map((r) => r.plan.actual)),
      field: sum(PL.map((r) => r.field.avg)), sHat: r4(sHat), sSe: r4(sSe), sPost: r4(c.m), sPostSd: r4(c.sd),
      factor: r4(efP * (1 + c.m)), factorLow: r4(efP * (1 + sHat)), factorHigh: r4(efP * (1 + h.m)), relativeSd: r4(c.sd * efP), prior: PRIOR };
  } else out.plan = null;
  const DR = []; rows.forEach((r) => (r.draft || []).forEach((x) => DR.push({ gw: r.gw, ep: x.ep, act: x.actual })));
  if (DR.length >= 16) {
    const lv = sum(DR.map((x) => x.act)) / sum(DR.map((x) => x.ep)), wk = [...new Set(DR.map((x) => x.gw))];
    const ratios = wk.map((g) => { const R = DR.filter((x) => x.gw === g); return sum(R.map((x) => x.act)) / sum(R.map((x) => x.ep)); });
    let sxy = 0, sxx = 0; const dev = [];
    wk.forEach((g) => { const R = DR.filter((x) => x.gw === g), mE = mean(R.map((x) => x.ep)), mA = mean(R.map((x) => x.act)); R.forEach((x) => { sxy += (x.ep - mE) * (x.act - mA); sxx += (x.ep - mE) * (x.ep - mE); dev.push({ de: x.ep - mE, da: x.act - mA }); }); });
    const slope = sxy / sxx, rssS = sum(dev.map((x) => (x.da - slope * x.de) ** 2)), rssL = sum(dev.map((x) => (x.da - lv * x.de) ** 2));
    const common = wk.map((g) => { const R = DR.filter((x) => x.gw === g); return mean(R.map((x) => x.act)) - lv * mean(R.map((x) => x.ep)); });
    out.draft = { teamWeeks: DR.length, weeks: wk.length, level: r4(lv), levelSe: r4(sd(ratios) / Math.sqrt(ratios.length)),
      slope: r4(slope), slopeSe: r4(Math.sqrt(rssS / (DR.length - wk.length - 1) / sxx)),
      sdAtLevel: r2(Math.sqrt(rssL / (DR.length - wk.length))), sdAtSlope: r2(Math.sqrt(rssS / (DR.length - wk.length - 1))), sdCommon: r2(sd(common)),
      note: "each Draft team's best eleven on its roster as the block stood before the deadline, against its actual match score; the within-week residuals are the noise of one side against another, the weekly common shock moves only points scored" };
  } else out.draft = null;
  return out;
}

function build(opts) {
  opts = opts || {}; const root = path.resolve(opts.root || path.join(__dirname, ".."));
  const LIVE = opts.live || JSON.parse(fs.readFileSync(path.join(root, "data", "live.json"), "utf8"));
  const MCNOW = opts.mc || JSON.parse(fs.readFileSync(path.join(root, "data", "mc_data.json"), "utf8"));
  const pre = prefixOf(root); if (pre === null && !STORE.loadIndex(root)) throw new Error("not a git checkout: the record is read from git history or the committed origin snapshots");
  const drop = new Set(opts.drop || []);
  const fin = (LIVE.events || []).filter((e) => e.finished === true).sort((a, b) => a.id - b.id);
  const rows = [], missing = [];
  fin.forEach((e) => { if (drop.has(e.id)) return; const o = origin(root, pre, e.id, e.deadline_time, LIVE, MCNOW); if (o.why) missing.push(o); else rows.push(o); });
  const constants = fit(rows);
  const weeks = rows.map((r) => r.gw);
  return {
    v: 1,
    fittedOn: LIVE.fetched_at || null,
    window: weeks.length ? { from: weeks[0], to: weeks[weeks.length - 1], weeks: weeks.length } : null,
    lastFinished: fin.length ? fin[fin.length - 1].id : null,
    provenance: {
      origins: rows.map((r) => ({ gw: r.gw, commit: r.commit, blob: r.blob, blockAsOf: r.blockAsOf, blockNext: r.blockNext })),
      missing: missing.map((m) => ({ gw: m.gw, commit: m.commit || null, why: m.why })),
      actuals: "data/live.json gw[g].elements (actual points), events[].average_entry_score, data/mc_data.json draft.matches (finished Draft scores), fetched " + (LIVE.fetched_at || "?"),
      method: "pipeline/forecast_cal.cjs: the last commit touching data/mc_data.json before each deadline, its engine and block read from git, scored on what happened"
    },
    constants,
    rows: rows.map((r) => ({ gw: r.gw, field: r.field, plan: r.plan, draft: r.draft }))
  };
}

if (require.main === module) {
  const argv = process.argv.slice(2), root = path.join(__dirname, "..");
  const out = build({ root });
  const txt = JSON.stringify(out, null, 1) + "\n";
  const c = out.constants;
  console.log("forecast_cal: origins GW" + out.provenance.origins.map((o) => o.gw + " " + o.commit).join(", GW") + "; missing " + out.provenance.missing.map((m) => "GW" + m.gw).join(" "));
  console.log("  kappaIncl " + c.kappaIncl.value + " (SE " + c.kappaIncl.se + "), engineField " + c.engineField.value + ", plan " + (c.plan ? c.plan.ratio + " → factor " + c.plan.factor + " [" + c.plan.factorLow + ", " + c.plan.factorHigh + "], relSd " + c.plan.relativeSd : "none") +
    ", draft " + (c.draft ? "level " + c.draft.level + " slope " + c.draft.slope + " (SE " + c.draft.slopeSe + ") sd " + c.draft.sdAtLevel + "/" + c.draft.sdAtSlope + " common " + c.draft.sdCommon : "none"));
  if (argv.includes("--write")) { fs.writeFileSync(path.join(root, "data", "forecast_cal.json"), txt); console.log("wrote data/forecast_cal.json (" + Buffer.byteLength(txt) + " bytes)"); STORE.snapshotOrigins(root, Object.fromEntries(out.provenance.origins.map((o) => [o.gw, o.commit]))); }
  else if (!argv.includes("--print")) console.log("(nothing written: --write to write data/forecast_cal.json)");
}
module.exports = { build, fit, PRIOR };
