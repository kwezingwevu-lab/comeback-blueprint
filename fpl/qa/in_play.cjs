"use strict";

// A locked snapshot is still the reference for the week being played. It
// stops being valid as soon as that week closes, even before the next kickoff.
function byId(events, id) {
  return events.find(e => e && e.id === id) || null;
}
function isNext(events) {
  return events.find(e => e && e.is_next === true) || null;
}
function isCurrent(events) {
  return events.find(e => e && e.is_current === true) || null;
}
function inPlay(boot, id, now = Date.now()) {
  const events = boot && boot.events;
  if (!Array.isArray(events) || !Number.isInteger(id) || id < 1 || id >= 38) return false;
  const cur = isCurrent(events), next = isNext(events);
  if (!cur || !next || cur.id !== id || next.id !== id + 1) return false;
  if (events.filter(e => e && e.is_next).length !== 1 || events.filter(e => e && e.is_current).length !== 1) return false;
  if (events.filter(e => e && (e.id === id || e.id === id + 1)).length !== 2) return false;
  return cur.finished === false && next.finished === false && Number.isFinite(now)
    && Date.parse(cur.deadline_time) <= now && now < Date.parse(next.deadline_time);
}
function expectedDeadlineEvent(boot, id, now) {
  return inPlay(boot, id, now) ? isCurrent(boot.events) : isNext(boot.events);
}

// Both totals and the event score must agree across independent endpoints.
// The history total for the active week can lag, so use the last closed
// week's total as the baseline and deduct the current transfer hit once.
function entryReconciles(id, snapshot, entry, history) {
  const rows = history && history.current;
  if (!Array.isArray(rows) || !entry || !snapshot || entry.current_event !== id || snapshot.current_event !== id - 1) return false;
  const prior = rows.filter(r => r && r.event === id - 1);
  const current = rows.filter(r => r && r.event === id);
  if (prior.length !== 1 || current.length !== 1 || rows.some(r => !r || r.event > id)) return false;
  const total = prior[0].total_points;
  const { points, event_transfers_cost: cost } = current[0];
  return [total, points, cost].every(Number.isSafeInteger) && cost >= 0 && cost % 4 === 0
    && total === snapshot.summary_overall_points && entry.summary_event_points === points
    && entry.summary_overall_points === total + points - cost;
}

function priceReconciles(snapshot, live) {
  const a = snapshot.now_cost, b = live.now_cost;
  const x = snapshot.cost_change_start, y = live.cost_change_start;
  return [a,b,x,y].every(Number.isSafeInteger) && a > 30 && a < 200 && b > 30 && b < 200
    && b - a === y - x;
}
module.exports = { byId, isNext, isCurrent, inPlay, expectedDeadlineEvent, entryReconciles, priceReconciles };
