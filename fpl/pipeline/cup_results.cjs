"use strict";
// E-287. An entry may play the Overall Cup and a club or mini-league cup
// on different weeks. A later match alone tells us nothing about progression.
const id = n => Number.isSafeInteger(n) && n > 0;
const roundName = s => typeof s === "string" &&
  /^(?:Round of [1-9]\d{0,8}|(?:Quarter[ -]?|Semi[ -]?)?Finals?)$/i.test(s) ? s : null;

function valid(rounds, me, events) {
  if (!id(me) || !Array.isArray(events) || !Array.isArray(rounds)) return false;
  let prior = 0, eliminated = false;
  for (const r of rounds) {
    if (eliminated || !r || Object.keys(r).sort().join(",") !== "event,mine,opponent,round,theirs,winner") return false;
    if (!id(r.event) || r.event <= prior || !id(r.opponent) || me === r.opponent ||
        (r.round !== null && !roundName(r.round))) return false;
    const event = events.find(e => e.id === r.event);
    if (!event) return false;
    prior = r.event;
    if (r.winner === null) {
      if (r.mine !== null || r.theirs !== null) return false;
    } else {
      if (event.finished !== true || !Number.isSafeInteger(r.mine) || !Number.isSafeInteger(r.theirs) ||
          ![me, r.opponent].includes(r.winner)) return false;
      // Tied scores are decided by the game's published winner.
      if (r.mine !== r.theirs && (r.mine > r.theirs) !== (r.winner === me)) return false;
      eliminated = r.winner !== me;
    }
  }
  return true;
}

function collect(entry, events) {
  const leagues = entry.leagues || {};
  const overall = (leagues.classic || []).filter(l => l.short_name === "overall");
  if (overall.length !== 1 || !id(overall[0].cup_league)) return [];
  const rounds = [];
  for (const m of leagues.cup_matches || []) {
    if (m.league !== overall[0].cup_league || !m.is_knockout || m.is_bye) continue;
    const first = m.entry_1_entry === entry.id;
    if (!first && m.entry_2_entry !== entry.id) continue;
    const final = events.some(e => e.id === m.event && e.finished === true) && m.winner != null;
    rounds.push({
      event: m.event, round: roundName(m.knockout_name),
      opponent: first ? m.entry_2_entry : m.entry_1_entry,
      mine: final ? (first ? m.entry_1_points : m.entry_2_points) : null,
      theirs: final ? (first ? m.entry_2_points : m.entry_1_points) : null,
      winner: final ? m.winner : null
    });
  }
  rounds.sort((a, b) => a.event - b.event);
  if (!valid(rounds, entry.id, events)) throw new Error("Inconsistent Overall Cup results");
  return rounds;
}

function result(rounds, me, events) {
  if (!valid(rounds, me, events) || !rounds.length) return "";
  const r = rounds.at(-1);
  const label = "Overall Cup · GW" + r.event + (r.round ? " · " + r.round : "") + ". ";
  if (r.winner === null) return label + "The result is pending.";
  const win = r.winner === me;
  return label + (win ? "You won " : "You lost ") + r.mine + "–" + r.theirs +
    (r.mine === r.theirs ? " on a tiebreak" : "") + (win ? "." : " and are out of the Overall Cup.");
}
module.exports = { collect, valid, result };
