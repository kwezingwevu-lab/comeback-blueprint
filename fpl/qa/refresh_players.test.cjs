"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const refresh = require("../data/refresh_players.cjs");

const now = Date.parse("2026-09-10T00:00:00Z");
const events = [4, 5].map((id, i) => ({
  id, finished: false, deadline_time: new Date(now + (i ? 1 : -1) * 86400000).toISOString()
}));
const player = { id: 1, code: 2, team: 3, web_name: "Example", element_type: 2,
  selected_by_percent: 2, status: "a", news: "", chance: null, now_cost: 50 };
const saved = { next_event: 4, current_event: 3, fetched_at: "2026-09-08T00:00:00Z",
  events, elements: [player] };
function feed() {
  return {events: events.map((e,i) => ({...e, is_current: i===0, is_next: i===1})),
    elements: [{...player, selected_by_percent: "3.4", status: "d", news: "Knock",
      chance_of_playing_next_round: 75, now_cost: 51, extra: "not imported"}]};
}
test("only the four public player fields and a separate check time change", () => {
  const result = refresh(saved, feed(), now);
  assert.deepEqual(result, {...saved, players_checked_at: new Date(now).toISOString(),
    elements: [{...player, selected_by_percent: 3.4, status: "d", news: "Knock", chance: 75}]});
  assert.equal(saved.elements[0].status, "a");
  assert.throws(() => refresh(result, feed(), now), /newer/);
});
test("reject closure, moved deadline, recycled ID, duplicate row and invalid share", () => {
  for (const change of [f => f.events[0].finished = true, f => f.events[1].deadline_time = "2026-09-12T00:00:00Z",
    f => f.elements[0].code++, f => f.elements.push(f.elements[0]), f => f.elements[0].selected_by_percent = "101"]) {
    const f = feed();
    change(f);
    assert.throws(() => refresh(saved, f, now));
  }
});
