"use strict";

// E-288. A forecast is scored against its own official month, never a season
// rank, a partially played month, or an overlapping promotional phase.
const fs = require("node:fs");
const path = require("node:path");

function dueMonths(ledger, events, months) {
  const due = new Map();
  const completeCalendar = months.length > 0 && months[months.length - 1].stop === events.length &&
    months.every((m, i) => m.start === (i ? months[i - 1].stop + 1 : 1));
  const last = Math.max(0, ...events.filter(e => e.finished === true).map(e => e.id));
  for (const row of ledger.rows) {
    const r = row.resolve;
    if (row.outcome != null || row.void || !r || r.type !== "classic-league-month" || r.to > last) continue;
    if (!Number.isSafeInteger(r.id) || r.id < 1 || !Number.isInteger(r.from) ||
        !Number.isInteger(r.to) || r.from < 1 || r.from > r.to || row.resolveGw !== r.to) {
      throw new Error("Bad monthly forecast target");
    }
    const phase = months.find(p => p.start === r.from && p.stop === r.to);
    if (!completeCalendar || !phase || !Number.isSafeInteger(phase.id) || phase.id < 1) throw new Error("Missing official forecast month");
    for (let g = r.from; g <= r.to; g++) {
      if (!events.some(e => e.id === g && e.finished === true)) throw new Error("Incomplete forecast month");
    }
    // A league carries one result. After an interrupted refresh, clear the oldest
    // outstanding month first. The next refresh will pick up any remaining one.
    if (!due.has(r.id) || r.to < due.get(r.id).to) {
      due.set(r.id, { phase: phase.id, from: r.from, to: r.to });
    }
  }
  return due;
}

function tasks(directory, events, months) {
  const file = path.join(directory, "forecast_ledger.json");
  return dueMonths(JSON.parse(fs.readFileSync(file, "utf8")), events, months);
}

function ownPoints(history, month) {
  let total = 0;
  for (let g = month.from; g <= month.to; g++) {
    const rows = history.current.filter(h => h.event === g);
    if (rows.length !== 1 || !Number.isInteger(rows[0].points) || !Number.isInteger(rows[0].event_transfers_cost)) {
      throw new Error("Incomplete history for monthly standings");
    }
    total += rows[0].points - rows[0].event_transfers_cost;
  }
  return total;
}

// Each request uses the official phase id. That id is not echoed in the
// response. Reconcile the entry's monthly points with the same pull's history
// before accepting the game's rank, including shared first place.
async function fetchMonths(due, leagues, entry, history, read) {
  for (const [id, m] of due) {
    const league = leagues.find(l => l.id === id);
    if (!league) throw new Error("Monthly forecast league missing from standings");
    const points = ownPoints(history, m);
    let rank = null;
    for (let page = 1; page <= 50; page++) {
      const raw = await read(id, m.phase, page);
      const s = raw && raw.standings;
      if (!raw || raw.league?.id !== id || !s || s.page !== page ||
          (raw.phase != null && raw.phase !== m.phase) ||
          typeof s.has_next !== "boolean" || !Array.isArray(s.results)) {
        throw new Error("Invalid monthly standings page");
      }
      const mine = s.results.filter(r => r.entry === entry);
      if (mine.length) {
        const row = mine[0];
        if (mine.length !== 1 || !Number.isInteger(row.rank) || row.rank < 1 || row.total !== points) {
          throw new Error("Monthly rank or points do not reconcile");
        }
        rank = row.rank;
        break;
      }
      if (!s.has_next) break;
    }
    if (!rank) throw new Error("Own entry not found in monthly standings");
    league.month = { from: m.from, to: m.to, rank };
  }
}

// A stale live.json beside new raw feeds cannot supply a result, even if the
// league id still matches. Copy only the three fields the ledger consumes.
function attachMonths(due, leagues, bootstrap, live) {
  if (!due.size) return;
  const next = bootstrap.events.find(e => e.is_next);
  const current = bootstrap.events.find(e => e.is_current);
  if (live.current_event !== current?.id || live.next_event !== next?.id ||
      !bootstrap.events.every(e => live.events.some(x => x.id === e.id &&
        x.deadline_time === e.deadline_time && x.finished === e.finished))) {
    throw new Error("Monthly standings and bake refer to different gameweeks");
  }
  for (const [id, m] of due) {
    const league = leagues.find(l => l.id === id);
    const result = live.leagues.find(l => l.id === id)?.month;
    if (!league || !result || result.from !== m.from || result.to !== m.to ||
        !Number.isInteger(result.rank) || result.rank < 1) throw new Error("Missing or wrong monthly standing");
    league.month = { from: m.from, to: m.to, rank: result.rank };
  }
}

module.exports = { tasks, dueMonths, fetchMonths, attachMonths };
