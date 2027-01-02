/* Both games' best eleven and bench order for one gameweek, on the engine's expected points, from the squads as the feeds
   hold them. GW=<week> (default: the plan's). Run pull.sh first.
   Draft ids are not Classic ids for every player (E-298): a Draft player is joined through the code both games share and
   then checked against the Draft id the block carries, and the script stops on any disagreement. */
"use strict";
const { work, block, engine, plan } = require("./paths.cjs");
const MC = block(), E = engine(MC), { PLAN, G0 } = plan();
const GW = Number(process.env.GW || G0);
const boot = work("bootstrap.json"), fixtures = work("fixtures.json"), picks = work("picks.json"), transfers = work("transfers.json");
const dboot = work("draft_bootstrap.json"), dleague = work("draft_league.json"), dstatus = work("draft_status.json");
const POS = { 1: "GK", 2: "DEF", 3: "MID", 4: "FWD" };
const P = Object.fromEntries(MC.players.map((p) => [p.id, p]));
const C = Object.fromEntries(boot.elements.map((e) => [e.id, e])), byCode = Object.fromEntries(boot.elements.map((e) => [e.code, e]));
const D = Object.fromEntries(dboot.elements.map((e) => [e.id, e]));
const club = Object.fromEntries(boot.teams.map((t) => [t.id, t.short_name]));
const sast = (iso) => iso ? new Date(new Date(iso).getTime() + 2 * 3600 * 1000).toISOString().slice(5, 16).replace("T", " ") : "time to come";
const games = {};
fixtures.filter((f) => f.event === GW).forEach((f) => {
  (games[f.team_h] = games[f.team_h] || []).push(club[f.team_a] + " (H) " + sast(f.kickoff_time));
  (games[f.team_a] = games[f.team_a] || []).push(club[f.team_h] + " (A) " + sast(f.kickoff_time));
});
const ep = (p) => E.ep(p, GW);
const flag = (e) => e && (e.status !== "a" || e.news) ? "  FLAG " + e.status + (e.chance_of_playing_next_round == null ? "" : " " + e.chance_of_playing_next_round + "%") + " " + e.news : "";
const line = (p) => {
  const d = ((E.parts(p, GW) || {}).det || [])[0] || {}, e = C[p.id];
  return p.n + " (" + p.t + " " + POS[p.p] + ") " + ep(p).toFixed(2) + ", start " + (d.pStart == null ? "?" : d.pStart.toFixed(2)) + ", v " + ((e && games[e.team]) || ["no match"]).join(" + ") + flag(e);
};
/* The best eleven again, by trying every formation, so the engine's answer never stands alone. */
function byHand(sq) {
  const of = (k) => sq.filter((p) => p.p === k).sort((a, b) => ep(b) - ep(a)), g = of(1), d = of(2), m = of(3), f = of(4);
  let best = null;
  for (let nd = 3; nd <= 5; nd++) for (let nm = 2; nm <= 5; nm++) {
    const nf = 10 - nd - nm;
    if (nf < 1 || nf > 3 || nd > d.length || nm > m.length || nf > f.length) continue;
    const xi = [g[0], ...d.slice(0, nd), ...m.slice(0, nm), ...f.slice(0, nf)], tot = xi.reduce((s, p) => s + ep(p), 0);
    if (!best || tot > best.tot) best = { tot, form: nd + "-" + nm + "-" + nf };
  }
  return best;
}
function show(title, sq, armband) {
  const b = E.bestXI(sq, GW), h = byHand(sq);
  console.log("\n== " + title + ", GW" + GW + ": " + b.form + ", " + b.tot.toFixed(2) + (armband ? ", with the armband " + (b.tot + b.capV).toFixed(2) + " (captain " + b.cap.n + ", vice " + b.vice.n + ")" : "")
    + " | by hand " + h.form + " " + h.tot.toFixed(2) + (Math.abs(h.tot - b.tot) < 1e-9 ? ", the same" : ", NOT THE SAME"));
  [1, 2, 3, 4].forEach((k) => b.xi.filter((p) => p.p === k).sort((x, y) => ep(y) - ep(x)).forEach((p) => console.log("   " + line(p))));
  b.bench.forEach((p, i) => console.log("   bench " + (i + 1) + ": " + line(p)));
  console.log("   bench keeper: " + line(b.benchGk));
}
console.log("block of " + JSON.stringify(MC.asOf) + "; Classic squad locked for GW" + picks.entry_history.event);
/* Classic: the last locked squad, then every transfer the feed shows for a later week, in time order. */
const ids = picks.picks.map((k) => k.element);
const later = transfers.filter((t) => t.event > picks.entry_history.event).sort((a, b) => (a.time < b.time ? -1 : 1));
later.forEach((t) => { const i = ids.indexOf(t.element_out); if (i < 0) throw new Error("the feed sells " + t.element_out + ", which is not in the squad"); ids[i] = t.element_in; });
console.log("transfers since: " + (later.map((t) => C[t.element_out].web_name + " to " + C[t.element_in].web_name).join(", ") || "none on the feed (it can lag a deadline by an hour)"));
show("Classic, the squad he holds", ids.map((i) => P[i]), true);
if (GW >= G0) show("Classic, the wildcard plan", PLAN.map((i) => P[i]), true);
/* Draft: his fifteen, joined by code and checked against the block's Draft id. */
const me = dleague.league_entries.find((e) => e.entry_name === (process.env.DRAFT_TEAM || "Yoh-Nited"));
if (!me) throw new Error("his Draft team is not in the league feed");
const squad = dstatus.element_status.filter((s) => s.owner === me.entry_id).map((s) => {
  const d = D[s.element], c = byCode[d.code], p = c && P[c.id];
  if (!p || p.p !== d.element_type || (p.did != null && p.did !== d.id)) throw new Error("Draft id " + s.element + " (" + d.web_name + ") does not join: block has " + (p ? p.n + ", Draft id " + p.did : "nobody"));
  return p;
});
if (squad.length !== 15) throw new Error("the Draft squad has " + squad.length + " players");
console.log("\nDraft ids that are another player's id in Classic: " + (dstatus.element_status.filter((s) => s.owner === me.entry_id && byCode[D[s.element].code].id !== s.element).map((s) => D[s.element].web_name + " " + s.element + " (Classic " + byCode[D[s.element].code].id + ")").join(", ") || "none"));
show("Draft, the squad he holds", squad, false);
