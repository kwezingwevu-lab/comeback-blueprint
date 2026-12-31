"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { collect, valid, result } = require("../pipeline/cup_results.cjs");
const events = [{ id: 1, finished: true }, { id: 2, finished: false }];
const row = { event: 1, is_knockout: true, is_bye: false, league: 5, entry_1_entry: 12, entry_2_entry: 15,
  entry_1_points: 58, entry_2_points: 46, winner: 12, knockout_name: "Round of 32", entry_1_player_name: "Private" };
const read = (...matches) => collect({id: 15, leagues: {classic: [{short_name: "overall",cup_league: 5}], cup_matches:matches}},events);
test("the later club cup does not undo Overall elimination or leak a name", () => {
  const rows = read({...row, league: 6, event: 2}, row);
  assert.equal(rows.length, 1);
  assert.match(result(rows, 15, events), /GW1 .*Round of 32.*lost 46–58 and are out/);
  assert.doesNotMatch(JSON.stringify(rows), /Private/);
  assert.deepEqual(read({...row, league: 6}), []);
  assert.deepEqual(read({...row, is_bye: true}), []);
});
test("both sides of the draw, ties and unpublished results", () => {
  assert.match(result(read({...row, entry_1_entry: 15, entry_2_entry: 12, winner: 15}), 15, events), /won 58–46/);
  assert.match(result(read({...row,entry_1_points:46}),15,events), /on a tiebreak/);
  for (const change of [{winner:null}, {event:2}]) {
    const rows = read({...row,...change});
    assert.equal(rows[0].mine, null);
    assert.match(result(rows,15,events), /pending/);
  }
  assert.equal(read({...row, knockout_name:'Private'})[0].round,null);
});
test("mutations cannot alter an outcome, invent a round or add identifying fields", () => {
  const [r] = read(row);
  for (const change of [{winner:15}, {winner:999}, {opponent:15}, {event:2}, {mine:null}, {name:'Private'}, {round:'Private'}]) {
    assert.equal(valid([{...r,...change}],15,events), false);
  }
  assert.throws(()=>read(row,row));
  assert.throws(()=>read(row,{...row,event:2}));
});
test("preview note is anonymised and belongs to this entry and this season", () => {
  const note = require("../preview/cup-note.cjs");
  const entry = {id:15, leagues:{classic:[{short_name:"overall",cup_league:5}], cup_matches:[row]}};
  const live = {entry:{id:15},events:[{...events[0],deadline_time:"2026-09-01T11:00:00Z"}]};
  assert.deepEqual(note(entry, live), {gw:1,deadline:"2026-09-01T11:00:00Z",won:false,mine:46,theirs:58});
  assert.throws(()=>note({...entry,id:1},live));
  live.events[0].finished=false;
  assert.equal(note(entry,live),null);
});
