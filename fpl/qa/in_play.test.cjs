"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inPlay, expectedDeadlineEvent, entryReconciles, verifyEntry, priceReconciles } = require("./in_play.cjs");

const lock = "2030-01-01T18:30:00Z";
const deadline = Date.parse(lock);
const cur = { id: 18, is_current: true, finished: false, deadline_time: lock };
const next = { id: 19, is_next: true, finished: false, deadline_time: "2030-01-05T18:30:00Z" };
const boot = { events: [cur, next] };

test("Only a locked, unfinished gameweek can use its own deadline", () => {
  assert.equal(expectedDeadlineEvent(boot, 18, deadline - 1), next);
  assert.equal(expectedDeadlineEvent(boot, 18, deadline), cur);
  assert.equal(expectedDeadlineEvent(boot, 18, Date.parse(next.deadline_time)), next);
  for (const events of [[], [cur], [cur, next, cur], [{ ...cur, finished: true }, next],
    [cur, { ...next, id: 20 }], [cur, { ...next, deadline_time: "" }], [{ ...cur, is_current: false }, next]]) {
    assert.equal(inPlay({events}, 18, deadline), false);
  }
  assert.equal(inPlay(boot, 17, deadline), false);
});

test("The score increase must be fully accounted for by official history and transfer costs", () => {
  const snapshot = { current_event: 17, summary_overall_points: 701 };
  const entry = { current_event: 18, summary_overall_points: 714, summary_event_points: 17 };
  const before = { event: 17, total_points: 701 };
  const active = { event: 18, points: 17, event_transfers_cost: 4 };
  const matches = (e, ...current) => entryReconciles(18, snapshot, e, {current});
  assert.ok(matches(entry, before, active));
  assert.ok(matches({ ...entry, summary_overall_points: 696, summary_event_points: -1 }, before, { ...active, points: -1 }));
  assert.ok(!matches(entry, before));
  assert.ok(!matches(entry, active, active, before));
  assert.ok(!matches(entry, before, { ...active, event_transfers_cost: null }));
  assert.ok(!matches(entry, before, { ...active, points: 18 }));
  assert.ok(!matches(entry, { ...before, total_points: 700 }, active));
  assert.ok(!matches({ ...entry, summary_overall_points: 715 }, before, active));
});

function sample() {
  const entry = { id: 101, current_event: 18, summary_overall_points: 714, summary_event_points: 17, summary_overall_rank: 831 };
  const snapshot = { current_event: 17, summary_overall_points: 701 };
  const history = { current: [{ event: 17, total_points: 701 }, { event: 18, points: 17, event_transfers_cost: 4 }] };
  return { boot, id: 18, owner: 101, snapshot, entry, history };
}

test("Only an in-play disagreement gets a second reading", () => {
  let calls = 0;
  const read = () => { calls++; return sample(); };
  const check = (s, t = deadline) => verifyEntry(s, read, () => t).ok;
  assert.equal(check(sample()), true);
  assert.equal(check(sample(), deadline - 1), false);
  const settled = sample();
  settled.entry.summary_overall_points = settled.snapshot.summary_overall_points;
  assert.equal(check(settled, deadline - 1), true);
  for (const invalidate of [
    s => s.entry.id++, s => s.entry.current_event++, s => { s.entry.summary_overall_rank = null; },
    s => s.history.current.pop(), s => s.history.current.push(s.history.current[1]),
    s => s.history.current[0].total_points++, s => s.history.current[1].event_transfers_cost++,
    s => { s.history.current[1].points = null; }
  ]) {
    const s = sample();
    invalidate(s);
    assert.equal(check(s), false);
  }
  assert.equal(calls, 0);
});

test("A fresh pair can resolve a transient disagreement but cannot borrow either old record", () => {
  const stale = sample();
  stale.entry.summary_event_points++;
  const updated = sample();
  updated.entry.summary_event_points += 2;
  updated.entry.summary_overall_points += 2;
  updated.history.current[1].points += 2;
  for (const [response, ok] of [
    [updated, true], [stale, false], [{ entry: sample().entry }, false], [{ history: updated.history }, false],
    [{ ...updated, entry: { ...updated.entry, id: 102 } }, false],
    [{ ...updated, entry: { ...updated.entry, summary_overall_rank: 0 } }, false],
    [{ ...updated, entry: { ...updated.entry, summary_overall_points: 714 } }, false]
  ]) {
    let calls = 0;
    const result = verifyEntry(stale, () => { calls++; return response; }, () => deadline);
    assert.equal(calls, 1);
    assert.equal(result.ok, ok);
    assert.doesNotMatch(result.detail, /101|102|714|716|831/);
  }
  const persistent = verifyEntry(stale, () => stale, () => deadline);
  assert.match(persistent.detail, /gameweek points disagree/);
});

test("The retry fails closed on a transport failure or deadline crossing", () => {
  const s = sample();
  s.entry.summary_overall_points++;
  let calls = 0;
  const failed = verifyEntry(s, () => { calls++; throw new Error("private error 101"); }, () => deadline);
  assert.equal(calls, 1);
  assert.equal(failed.ok, false);
  assert.match(failed.detail, /overall points disagree.*read failed/);
  assert.doesNotMatch(failed.detail, /private|101|715|831/);
  let now = deadline;
  const crossed = verifyEntry(s, () => { now = Date.parse(next.deadline_time); return sample(); }, () => now);
  assert.equal(crossed.ok, false);
  assert.match(crossed.detail, /window closed/);
});

test("An overnight change must preserve the season opening price", () => {
  const s = {now_cost: 71, cost_change_start: -2};
  assert.ok(priceReconciles(s, {now_cost: 70, cost_change_start: -3}));
  assert.ok(priceReconciles(s, {now_cost: 72, cost_change_start: -1}));
  assert.ok(!priceReconciles(s, {now_cost: 72, cost_change_start: -2}));
  assert.ok(!priceReconciles(s, {now_cost: 73, cost_change_start: null}));
});
