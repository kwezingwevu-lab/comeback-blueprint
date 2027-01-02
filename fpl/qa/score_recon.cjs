"use strict";
/*
 * Reconcile the official Classic score feeds while a gameweek is unfinished.
 *
 * The entry endpoint, the history row, the picks entry_history and the live
 * player scores are four official readings of the same week. They can lag one
 * another by a point while bonus is provisional. A check that requires every
 * reading to be equal goes red on that lag. A check that ignores disagreement
 * misses a wrong snapshot or a wrong live total.
 *
 * The rule used here:
 *   · history GW points and total must equal picks entry_history
 *   · the live reconstruction (locked multipliers × event live points, minus hits)
 *     must equal one of the two official event scores
 *   · the entry endpoint must equal the live reconstruction, or the history/picks
 *     pair, so a one-feed lag is named rather than treated as a wrong snapshot
 *   · a third figure, a history/picks split, or a live total that matches neither
 *     official pair still fails
 */

function int(v) {
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
}

function liveEventScore(picks, live) {
  if (!picks || !Array.isArray(picks.picks) || !live || !Array.isArray(live.elements)) return null;
  const byId = new Map(live.elements.map((e) => [Number(e.id), e]));
  let total = 0;
  for (const p of picks.picks) {
    const el = byId.get(Number(p.element));
    const pts = el && el.stats ? int(el.stats.total_points) : null;
    const mul = int(p.multiplier);
    if (pts === null || mul === null || mul < 0) return null;
    total += pts * mul;
  }
  const cost = picks.entry_history ? int(picks.entry_history.event_transfers_cost) : 0;
  if (cost === null || cost < 0 || cost % 4 !== 0) return null;
  return total - cost;
}

function historyRow(history, event) {
  const rows = history && Array.isArray(history.current) ? history.current : [];
  const hit = rows.filter((r) => r && Number(r.event) === Number(event));
  return hit.length === 1 ? hit[0] : null;
}

function reconcile(opts) {
  const event = Number(opts && opts.event);
  const entry = opts && opts.entry;
  const history = opts && opts.history;
  const picks = opts && opts.picks;
  const live = opts && opts.live;
  const snap = opts && opts.snapshot;
  const reasons = [];

  if (!Number.isInteger(event) || event < 1) reasons.push("no gameweek to reconcile");
  const entryPts = entry ? int(entry.summary_event_points) : null;
  const entryTot = entry ? int(entry.summary_overall_points) : null;
  const snapTot = snap ? int(snap.summary_overall_points) : null;
  if (entryPts === null || entryTot === null) reasons.push("entry points missing");
  if (snapTot === null) reasons.push("snapshot overall points missing");
  if (entry && snap && Number(entry.current_event) !== event) reasons.push("entry current_event is not the week in play");

  const row = historyRow(history, event);
  const histPts = row ? int(row.points) : null;
  const histTot = row ? int(row.total_points) : null;
  const histCost = row ? int(row.event_transfers_cost) : null;
  if (!row) reasons.push("history has no single row for GW" + event);
  else if (histPts === null || histTot === null || histCost === null) reasons.push("history GW" + event + " points missing");

  const pickPts = picks && picks.entry_history ? int(picks.entry_history.points) : null;
  const pickTot = picks && picks.entry_history ? int(picks.entry_history.total_points) : null;
  const pickCost = picks && picks.entry_history ? int(picks.entry_history.event_transfers_cost) : null;
  if (pickPts === null || pickTot === null || pickCost === null) reasons.push("picks entry_history missing");
  if (row && picks && picks.entry_history) {
    if (histPts !== pickPts) reasons.push("history GW points " + histPts + " vs picks " + pickPts);
    if (histTot !== pickTot) reasons.push("history overall " + histTot + " vs picks " + pickTot);
    if (histCost !== pickCost) reasons.push("history hits " + histCost + " vs picks " + pickCost);
  }

  const livePts = liveEventScore(picks, live);
  if (livePts === null) reasons.push("live reconstruction failed");

  const histOk = histPts !== null && pickPts !== null && histPts === pickPts && histTot === pickTot;
  const liveMatchesEntry = livePts !== null && entryPts !== null && livePts === entryPts;
  const liveMatchesHist = livePts !== null && histPts !== null && livePts === histPts;
  if (livePts !== null && !liveMatchesEntry && !liveMatchesHist) {
    reasons.push("live reconstruction " + livePts + " matches neither entry " + entryPts + " nor history/picks " + histPts);
  }
  if (entryPts !== null && histPts !== null && entryPts !== histPts && !liveMatchesEntry && !liveMatchesHist) {
    reasons.push("entry event " + entryPts + " vs history/picks " + histPts + " with no live reading to stand with either");
  }
  if (entryTot !== null && snapTot !== null && entryTot < snapTot) {
    reasons.push("entry overall " + entryTot + " is below the snapshot " + snapTot);
  }

  const lag = histOk && entryPts !== null && histPts !== null && entryPts !== histPts;
  const detail = [
    "entry GW" + event + " " + entryPts + " / overall " + entryTot,
    "history/picks " + histPts + " / " + histTot,
    "live reconstruction " + livePts,
    lag ? "official feeds lag by " + Math.abs(entryPts - histPts) + " while GW" + event + " is unfinished" : "official feeds agree"
  ].join("; ");

  return { ok: reasons.length === 0, detail: reasons.length ? reasons.join("; ") + " · " + detail : detail, livePts, lag };
}

module.exports = { liveEventScore, historyRow, reconcile };
