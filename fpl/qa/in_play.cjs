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
function checkTotals(id, snapshot, entry, history) {
  const rows = history && history.current;
  if (!entry || !snapshot || entry.current_event !== id || snapshot.current_event !== id - 1)
    return { ok: false, detail: "entry or snapshot belongs to a different gameweek" };
  if (!Array.isArray(rows)) return { ok: false, detail: "gameweek history missing" };
  const prior = rows.filter(r => r && r.event === id - 1);
  const current = rows.filter(r => r && r.event === id);
  if (prior.length !== 1 || current.length !== 1 || rows.some(r => !r || r.event > id))
    return { ok: false, detail: "missing, duplicate or future gameweek in history" };
  const total = prior[0].total_points;
  const { points, event_transfers_cost: cost } = current[0];
  if (![total, points, cost, entry.summary_event_points, entry.summary_overall_points].every(Number.isSafeInteger)
      || cost < 0 || cost % 4 !== 0)
    return { ok: false, detail: "invalid score or transfer cost" };
  if (total !== snapshot.summary_overall_points)
    return { ok: false, detail: "previous gameweek total differs from the saved snapshot" };
  if (entry.summary_event_points !== points)
    return { ok: false, detail: "gameweek points disagree between entry and history", retry: true };
  if (entry.summary_overall_points !== total + points - cost)
    return { ok: false, detail: "overall points disagree with previous total plus gameweek points less transfer costs", retry: true };
  return { ok: true, detail: "in-play points and transfer costs reconcile" };
}

function entryReconciles(id, snapshot, entry, history) {
  return checkTotals(id, snapshot, entry, history).ok;
}

// Re-read only a disagreement between valid in-play scores. Neither half of
// the first reading may fill a gap in the second, even on a network failure.
function verifyEntry({ boot, id, owner, snapshot, entry, history }, readPair, now = Date.now) {
  const playing = inPlay(boot, id, now());
  function assess(e, h) {
    if (!e || e.id !== owner) return { ok: false, detail: "unexpected entry identity" };
    if (!Number.isSafeInteger(e.summary_overall_rank) || e.summary_overall_rank <= 0)
      return { ok: false, detail: "missing or invalid overall rank" };
    if (playing) return checkTotals(id, snapshot, e, h);
    if (!Number.isSafeInteger(e.summary_overall_points) || e.summary_overall_points !== snapshot?.summary_overall_points)
      return { ok: false, detail: "overall points differ from the saved snapshot outside play" };
    return { ok: true, detail: "overall points match the snapshot and rank is present" };
  }
  const first = assess(entry, history);
  if (!first.retry) return first;
  try {
    const fresh = readPair();
    if (!inPlay(boot, id, now())) return { ok: false, detail: "gameweek window closed during retry" };
    const second = assess(fresh.entry, fresh.history);
    return { ok: second.ok, detail: second.detail + " after one fresh entry and history read" };
  } catch {
    return { ok: false, detail: first.detail + ". Fresh entry and history read failed" };
  }
}

function priceReconciles(snapshot, live) {
  const a = snapshot.now_cost, b = live.now_cost;
  const x = snapshot.cost_change_start, y = live.cost_change_start;
  return [a,b,x,y].every(Number.isSafeInteger) && a > 30 && a < 200 && b > 30 && b < 200
    && b - a === y - x;
}
module.exports = { byId, isNext, isCurrent, inPlay, expectedDeadlineEvent, entryReconciles, verifyEntry, priceReconciles };
