#!/usr/bin/env node
/*
 * qa/refresh_players.cjs — the in-play player check and the official-score reconciliation.
 * Prints PASS/FAIL lines and a SUITE total. Exit 1 on any FAIL.
 */
"use strict";

const refresh = require("../data/refresh_players.cjs");
const SCORE = require("./score_recon.cjs");

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (cond) { pass++; console.log("PASS " + name + (detail ? " — " + detail : "")); }
  else { fail++; console.log("FAIL " + name + (detail ? " — " + detail : "")); }
};

const now = Date.parse("2026-09-10T00:00:00Z");
const events = [4, 5].map((id, i) => ({
  id, finished: false, deadline_time: new Date(now + (i ? 1 : -1) * 86400000).toISOString()
}));
const player = { id: 1, code: 2, team: 3, web_name: "Example", element_type: 2,
  selected_by_percent: 2, status: "a", news: "", chance: null, now_cost: 50 };
const saved = { next_event: 4, current_event: 3, fetched_at: "2026-09-08T00:00:00Z",
  events, elements: [player], entry: { summary_overall_points: 100 } };
function feed() {
  return { events: events.map((e, i) => ({ ...e, is_current: i === 0, is_next: i === 1 })),
    elements: [{ ...player, selected_by_percent: "3.4", status: "d", news: "Knock",
      chance_of_playing_next_round: 75, now_cost: 51, extra: "not imported" }] };
}

{
  const result = refresh(saved, feed(), now);
  ok("only the four public player fields and a separate check time change",
    result.fetched_at === saved.fetched_at &&
    /* frozen-ok: synthetic fixture, not a live snapshot */
    result.entry.summary_overall_points === 100 &&
    /* frozen-ok: synthetic fixture, not a live snapshot */
    result.elements[0].now_cost === 50 &&
    /* frozen-ok: synthetic fixture, not a live snapshot */
    result.elements[0].selected_by_percent === 3.4 &&
    result.elements[0].status === "d" &&
    result.elements[0].news === "Knock" &&
    result.elements[0].chance === 75 &&
    result.players_checked_at === new Date(now).toISOString() &&
    saved.elements[0].status === "a");
  let threw = false;
  try { refresh(result, feed(), now); } catch (e) { threw = /newer/.test(e.message); }
  ok("a second check at the same instant is refused", threw);
}

{
  const faults = [
    ["closure", (f) => { f.events[0].finished = true; }],
    ["moved deadline", (f) => { f.events[1].deadline_time = "2026-09-12T00:00:00Z"; }],
    ["recycled id", (f) => { f.elements[0].code++; }],
    ["duplicate row", (f) => { f.elements.push(f.elements[0]); }],
    ["invalid share", (f) => { f.elements[0].selected_by_percent = "101"; }]
  ];
  const missed = [];
  faults.forEach(([name, change]) => {
    const f = feed();
    change(f);
    try { refresh(saved, f, now); missed.push(name); } catch (e) { /* expected */ }
  });
  ok("reject closure, moved deadline, recycled ID, duplicate row and invalid share",
    missed.length === 0, missed.length ? "not caught: " + missed.join(", ") : "5 planted faults caught");
}

{
  const boot = feed();
  boot.teams = [{ id: 3, code: 3 }];
  boot.elements.push({
    id: 9, code: 90, team: 3, web_name: "New", element_type: 2,
    selected_by_percent: "0.1", status: "a", news: "", chance_of_playing_next_round: null,
    now_cost: 45, cost_change_event: 0, cost_change_start: 0, total_points: 0, minutes: 0, starts: 0,
    expected_goals: "0", expected_assists: "0", expected_goals_conceded: "0",
    defensive_contribution: 0, bps: 0, ict_index: "0", form: "0",
    goals_scored: 0, assists: 0, clean_sheets: 0, goals_conceded: 0, bonus: 0,
    yellow_cards: 0, red_cards: 0, own_goals: 0, penalties_missed: 0, penalties_saved: 0, saves: 0,
    transfers_in_event: 0, transfers_out_event: 0
  });
  const savedDraft = {
    ...saved,
    draft: {
      elements: [{ id: 1, code: 2, web_name: "Example", team: 3, element_type: 2, status: "a", chance: null, news: "", starts: 0, minutes: 0, total_points: 0 }],
      ownership: [{ code: 2, owner: null, status: "a", owned: false }],
      freeAgents: [2],
      entries: [],
      counts: { owned: 0, unowned: 1, freeAgents: 1 }
    }
  };
  const result = refresh(savedDraft, boot, now, {
    draftBoot: { teams: [{ id: 3, code: 3 }], elements: [
      { id: 1, code: 2, web_name: "Example", team: 3, element_type: 2, status: "a", chance_of_playing_next_round: null, news: "", starts: 0, minutes: 0, total_points: 0 },
      { id: 9, code: 90, web_name: "New", team: 3, element_type: 2, status: "a", chance_of_playing_next_round: null, news: "", starts: 0, minutes: 0, total_points: 0 }
    ] },
    status: { element_status: [{ element: 9, owner: null, status: "a" }] }
  });
  ok("a new player is appended and existing prices stay",
    result.elements.length === 2 &&
    /* frozen-ok: synthetic fixture, not a live snapshot */
    result.elements[0].now_cost === 50 &&
    result.elements[1].id === 9 &&
    /* frozen-ok: synthetic fixture, not a live snapshot */
    result.elements[1].now_cost === 45 &&
    result.draft.elements.length === 2 &&
    result.draft.freeAgents.indexOf(90) >= 0);
}

function picksOf(points, total, cost) {
  return {
    picks: [
      { element: 1, multiplier: 2 },
      { element: 2, multiplier: 1 },
      { element: 3, multiplier: 0 }
    ],
    entry_history: { points, total_points: total, event_transfers_cost: cost }
  };
}
function liveOf(a, b, c) {
  return { elements: [
    { id: 1, stats: { total_points: a } },
    { id: 2, stats: { total_points: b } },
    { id: 3, stats: { total_points: c } }
  ] };
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 56, summary_overall_points: 1040 },
    history: { current: [{ event: 18, points: 56, total_points: 1040, event_transfers_cost: 0 }] },
    picks: picksOf(56, 1040, 0),
    live: liveOf(20, 16, 9)
  });
  ok("agreeing official feeds pass", r.ok && !r.lag, r.detail);
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 56, summary_overall_points: 1040 },
    history: { current: [{ event: 18, points: 57, total_points: 1041, event_transfers_cost: 0 }] },
    picks: picksOf(57, 1041, 0),
    live: liveOf(20, 16, 9)
  });
  ok("history/picks one point ahead of entry and live still passes, and names the lag",
    r.ok && r.lag && /lag by 1/.test(r.detail), r.detail);
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 57, summary_overall_points: 1041 },
    history: { current: [{ event: 18, points: 56, total_points: 1040, event_transfers_cost: 0 }] },
    picks: picksOf(56, 1040, 0),
    live: liveOf(20, 16, 9)
  });
  ok("entry one point ahead of history/picks still passes when live stands with history",
    r.ok && r.lag, r.detail);
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 50, summary_overall_points: 1034 },
    history: { current: [{ event: 18, points: 57, total_points: 1041, event_transfers_cost: 0 }] },
    picks: picksOf(57, 1041, 0),
    live: liveOf(20, 16, 9)
  });
  ok("a live reconstruction that matches neither official pair fails", !r.ok, r.detail);
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 56, summary_overall_points: 1040 },
    history: { current: [{ event: 18, points: 57, total_points: 1041, event_transfers_cost: 0 }] },
    picks: picksOf(56, 1040, 0),
    live: liveOf(20, 16, 9)
  });
  ok("history and picks disagreeing with each other fails", !r.ok, r.detail);
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 56, summary_overall_points: 900 },
    history: { current: [{ event: 18, points: 56, total_points: 1040, event_transfers_cost: 0 }] },
    picks: picksOf(56, 1040, 0),
    live: liveOf(20, 16, 9)
  });
  ok("overall points below the snapshot fail", !r.ok, r.detail);
}

{
  const livePts = SCORE.liveEventScore(picksOf(56, 1040, 0), liveOf(20, 16, 9));
  ok("live reconstruction doubles the captain and ignores the bench", livePts === 56, String(livePts));
}

{
  const r = SCORE.reconcile({
    event: 18,
    snapshot: { summary_overall_points: 984 },
    entry: { current_event: 18, summary_event_points: 56, summary_overall_points: 1040 },
    history: { current: [{ event: 18, points: 57, total_points: 1041, event_transfers_cost: 0 }] },
    picks: picksOf(57, 1041, 0),
    live: liveOf(20, 15, 9)
  });
  ok("a live reconstruction one point off both official pairs fails", !r.ok, r.detail);
}

console.log("SUITE refresh_players " + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);
