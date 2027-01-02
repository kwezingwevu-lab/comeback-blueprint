#!/usr/bin/env node
/* pipeline/sheet_text.cjs — the Draft sheet as plain text for a reply, every figure under its own label (E-232, E-233).
 *
 *   node pipeline/sheet_text.cjs            prints it from data/pre.json and data/mc_data.json
 *
 * WHY. On 4 Dec 2026 a reply read the claims sheet's `gain` (points to the Draft horizon) as the coming gameweek's points
 * and `gainWeek` (the coming gameweek) as the horizon's, and advised lodging one claim of four (E-232). The two columns
 * differ only in a field name. This file is the one place a reply takes Draft sheet figures from: each number is printed
 * with the gameweeks it covers, and sheetText() returns the same rows as data, so qa/mc_optimisers.cjs can check each label
 * against a recompute from the engine and catch a copy with the columns crossed.
 *
 * WHAT IT PRINTS. Before the waiver run: the claims sheet in lodging order (first choices and backups), each with its gain
 * in the coming gameweek and its gain from that gameweek to the re-draft. A first choice is measured on the roster the
 * first choices above it leave, a backup on the roster as it is (src/mc_analysis.js weekFirstClaims), and the text says so.
 * After the run: the sign-now lines and the claims for the next run, each on the roster the lines above leave, with its
 * gain in the gameweek it first counts, its gain from that gameweek to the re-draft and, where the block carries it and the
 * FPL month ends before the re-draft, its gain to the month's last gameweek. A line that loses Draft points to the re-draft
 * (its horizon figure is negative) ends with the words "costs later", the mark the app's sheet and data/weekly.js carry
 * (E-240, 11 Dec 2026: the text printed the negative figure and never the words).
 *
 * WHAT IT DOES NOT PRINT. How likely a claim is to land. The model's own land odds have shown no skill and may read 0% or
 * 100%; the figure to quote is the app's Lands column, the record of lodged claims (N5, E-229), and the text points there.
 *
 * Draft expected points throughout; nothing here is a Classic figure and nothing is added across the two games (N3).
 * Names are players' only. */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v), fin = (v) => typeof v === "number" && isFinite(v);
const sg = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* an ISO time as South African time (UTC+2 all year), or null */
function sast(iso) {
  const t = typeof iso === "string" ? Date.parse(iso) : NaN; if (!isFinite(t)) return null;
  const d = new Date(t + 2 * 3600000), p2 = (n) => (n < 10 ? "0" : "") + n;
  return DAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + p2(d.getUTCHours()) + ":" + p2(d.getUTCMinutes()) + " SAST";
}
/* the last gameweek of the FPL month holding g, capped at the re-draft: src/mc_analysis.js monthEndOf, restated */
function monthEnd(MC, g, end) {
  const ph = (isO(MC) && isO(MC.gw) && Array.isArray(MC.gw.phases) ? MC.gw.phases : []).find((x) => isO(x) && x.id !== 1 && x.start <= g && g <= x.stop);
  return ph ? Math.min(ph.stop, end) : null;
}

/* Rows as data ({ part, n, add, drop, kind, gw, text, figures: [{ label, field, value }] }) and the lines printed from them.
   Total: junk in gives { ok: false, why } and never throws. */
function sheetText(PRE, MC, ENG) {
  try {
    if (!isO(PRE) || !isO(PRE.claims) || !isO(MC) || !isO(MC.gw) || !fin(MC.gw.next)) return { ok: false, why: "no claims block or no engine data", rows: [], lines: [] };
    const E = ENG.create(MC), P = E.P, C = PRE.claims, g = MC.gw.next, dEnd = E.CFG.draftEnd;
    const nm = (id) => (isO(P[id]) ? P[id].n : "player " + id), rows = [], lines = [];
    const figs = (l, gw) => {
      const mEnd = monthEnd(MC, gw, dEnd), out = [];
      if (fin(l.gainWeek)) out.push({ label: "gain in GW" + gw, field: "gainWeek", value: l.gainWeek });
      if (fin(l.gain)) out.push({ label: gw === dEnd ? "gain to the re-draft, GW" + dEnd + " alone" : "gain GW" + gw + " to GW" + dEnd, field: "gain", value: l.gain });
      if (fin(l.gainMonth) && mEnd !== null && mEnd !== dEnd) out.push({ label: "gain in the FPL month, GW" + gw + (mEnd > gw ? " to GW" + mEnd : " alone"), field: "gainMonth", value: l.gainMonth });
      return out;
    };
    const push = (part, list, gw) => list.forEach((l, i) => {
      if (!isO(l) || !fin(l.add) || !fin(l.drop)) return;
      const f = figs(l, gw), backup = l.kind === "backup", later = fin(l.gain) && l.gain < 0;   // the app's own rule for the mark: the horizon figure is negative
      const text = (i + 1) + ". " + nm(l.add) + " for " + nm(l.drop) + (backup ? " (backup" + (fin(l.of) ? " for " + nm(l.of) : "") + ")" : "") + f.map((x) => " · " + x.label + " " + sg(x.value)).join("") + (later ? " · costs later" : "");
      rows.push({ part, n: i + 1, add: l.add, drop: l.drop, kind: typeof l.kind === "string" ? l.kind : null, gw, figures: f, costsLater: later, text }); lines.push("  " + text);
    });
    lines.push("Draft sheet for GW" + g + ". Draft expected points; never a Classic figure and never added to one.");
    if (C.phase === "free") {
      const now = Array.isArray(C.now) ? C.now : [], NX = isO(C.next) ? C.next : null, nxt = NX && Array.isArray(NX.claims) ? NX.claims : [];
      lines.push("After the waiver run." + (isO(C.checked) && fin(C.checked.agents) ? " Checked " + C.checked.agents + " fit free agents, " + C.checked.pairs + " swaps." : ""));
      lines.push(now.length ? "Sign now (each line on the roster the lines above leave):" : "Sign now: none.");
      if (isO(C.signRecord) && typeof C.signRecord.at === "string" && typeof C.signRecord.why === "string") lines.push("Decided by hand on " + C.signRecord.at + ". " + C.signRecord.why);   // E-315
      push("now", now, g);
      if (NX && fin(NX.gw)) {
        // E-255 (18 Dec 2026): the run's gameweek, time and place are said whether or not it holds a claim; with no claim the line used to drop all three.
        // The place is a figure only once the block knows it (placeKnown, as pipeline/weekly.cjs and the app say it); an upper end the block lacks is not printed.
        const when = sast(NX.wv), place = NX.placeKnown === false ? "; place not yet known" + (fin(NX.of) ? " (of " + NX.of + ")" : "")
          : fin(NX.placeMin) && fin(NX.of) ? "; place " + NX.placeMin + (fin(NX.placeMax) && NX.placeMax !== NX.placeMin ? " to " + NX.placeMax : "") + " of " + NX.of : "";
        const run = "first counts in GW" + NX.gw + "; " + (when || "its time is not in the block") + place;
        lines.push(nxt.length ? "Claim at the next waiver run (" + run + "; each line on the roster the lines above leave):" : "Claim at the next waiver run (" + run + "): none.");
        push("next", nxt, NX.gw);
      }
    } else {
      const sheet = Array.isArray(C.sheet) ? C.sheet : [];
      lines.push("Before the waiver run: lodge in this order. A first choice is measured on the roster the first choices above it leave; a backup on the roster as it is.");
      if (isO(C.record) && typeof C.record.at === "string" && typeof C.record.why === "string") lines.push("Decided by hand on " + C.record.at + ". " + C.record.why);   // E-263
      push("claim", sheet, g);
      lines.push("How likely each is to land: read the app's Lands column (the record of lodged claims). The model's own land odds are not quoted.");
    }
    return { ok: true, gw: g, end: dEnd, phase: C.phase === "free" ? "free" : "claims", rows, lines };
  } catch (e) { return { ok: false, why: String(e && e.message || e), rows: [], lines: [] }; }
}
module.exports = { sheetText, sast, monthEnd };

if (require.main === module) {
  const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
  const r = sheetText(rd("data/pre.json"), rd("data/mc_data.json"), require(path.join(ROOT, "src", "mc_engine.js")));
  if (!r.ok) { console.error("sheet_text: " + r.why); process.exit(1); }
  console.log(r.lines.join("\n"));
}
