/*
 * qa/in_play.cjs — the live API window between a deadline and that gameweek finishing.
 *
 * After a deadline the game marks the week just locked as is_current and moves is_next
 * to the following week. A snapshot pulled before the deadline still has next_event
 * equal to the week now in play, and the app still works to that week's deadline.
 * Checks that compare the snapshot to live is_next therefore go red for the whole
 * in-play window, even though the snapshot and the app are consistent with each other.
 *
 * This helper names that window from the live events list. It does not skip a check:
 * during in-play the snapshot's next_event must be live is_current, live is_next must
 * be the week after, and the app deadline must be the in-play week's own deadline.
 * Overnight price changes in that window are reconciled against cost_change_start.
 */
"use strict";

function eventsOf(boot) {
  return boot && Array.isArray(boot.events) ? boot.events : [];
}

function byId(events, id) {
  const n = Number(id);
  return (events || []).filter(function (e) { return e && Number(e.id) === n; })[0] || null;
}

function isNext(events) {
  return (events || []).filter(function (e) { return e && e.is_next; })[0] || null;
}

function isCurrent(events) {
  return (events || []).filter(function (e) { return e && e.is_current; })[0] || null;
}

function inPlay(boot, snapNext, nowMs) {
  const events = eventsOf(boot);
  const ev = byId(events, snapNext);
  const cur = isCurrent(events);
  const nxt = isNext(events);
  if (!ev || !cur || !nxt) return false;
  const t = nowMs == null ? Date.now() : Number(nowMs);
  const dl = Date.parse(ev.deadline_time);
  return ev.finished === false && isFinite(dl) && isFinite(t) && dl <= t
    && Number(cur.id) === Number(snapNext)
    && Number(nxt.id) === Number(snapNext) + 1;
}

function expectedDeadlineEvent(boot, snapNext, nowMs) {
  const events = eventsOf(boot);
  if (inPlay(boot, snapNext, nowMs)) return byId(events, snapNext);
  return isNext(events);
}

module.exports = { eventsOf, byId, isNext, isCurrent, inPlay, expectedDeadlineEvent };
