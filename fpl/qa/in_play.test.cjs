"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inPlay, expectedDeadlineEvent, entryReconciles, priceReconciles } = require("./in_play.cjs");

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

test("An overnight change must preserve the season opening price", () => {
  const s = {now_cost: 71, cost_change_start: -2};
  assert.ok(priceReconciles(s, {now_cost: 70, cost_change_start: -3}));
  assert.ok(priceReconciles(s, {now_cost: 72, cost_change_start: -1}));
  assert.ok(!priceReconciles(s, {now_cost: 72, cost_change_start: -2}));
  assert.ok(!priceReconciles(s, {now_cost: 73, cost_change_start: null}));
});
