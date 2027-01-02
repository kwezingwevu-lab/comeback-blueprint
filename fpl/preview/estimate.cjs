"use strict";

// A separate, provisional Classic calculation. This cannot produce an entry
// note, update a balance or mark a result as verified. The caller checks the
// origin, event path, freshness and timing of all five public responses.
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
const id = n => integer(n, 1, Number.MAX_SAFE_INTEGER);
const score = n => integer(n, -100, 500);
function check(ok) {
  if (!ok) throw new Error("Estimate unavailable");
}
function index(rows, key = "id") {
  check(Array.isArray(rows));
  const by = new Map();
  for (const row of rows) {
    check(id(row[key]) && !by.has(row[key]));
    by.set(row[key], row);
  }
  return by;
}
function utc(s) {
  check(typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s));
  const t = Date.parse(s);
  check(new Date(t).toISOString() === s.replace("Z", ".000Z"));
  return t;
}
function roster(rows, players) {
  const team = index(rows, "element");
  check(team.size === 15 && index(rows, "position").size === 15);
  const clubs = new Map(), counts = [0,0,0,0,0], xi = [0,0,0,0,0];
  for (const p of rows) {
    const {element_type:type, team:club} = players.get(p.element);
    check(p.position <= 15 && integer(type, 1, 4) && id(club));
    clubs.set(club, (clubs.get(club) || 0) + 1);
    check(clubs.get(club) <= 3);
    counts[type]++;
    if (p.position <= 11) xi[type]++;
  }
  check(counts.join() === "0,2,5,5,3" && xi[1] === 1 && xi[2] >= 3 && xi[3] >= 2 && xi[4] >= 1);
  return team;
}

function estimate({boot, entry, history, picks, event}, live, state, now) {
  const gw = live.next_event, prior = gw - 1;
  check(integer(gw, 2, 37) && live.current_event === prior && live.entry.current_event === prior &&
    id(entry.id) && live.entry.id === entry.id && state.entry === entry.id && entry.current_event === gw &&
    state.confirmed_gw === prior && integer(state.bank, 0, 1500) && state.bank === live.entry.last_deadline_bank);
  const calendar = index(boot.events), saved = index(live.events);
  check(boot.events.filter(e => e.is_current).length === 1 && boot.events.filter(e => e.is_next).length === 1);
  const week = calendar.get(gw), next = calendar.get(gw + 1);
  check(week.is_current === true && week.finished === false && week.data_checked === false &&
    next.is_next === true && next.finished === false && calendar.get(prior).finished === true &&
    saved.get(prior).finished === true && saved.get(gw).finished === false);
  for (const k of [1, prior, gw, gw + 1, 38]) {
    check(utc(saved.get(k).deadline_time) === utc(calendar.get(k).deadline_time));
  }
  const lock = utc(week.deadline_time), snapshot = utc(live.fetched_at);
  check(Number.isSafeInteger(now) && utc(calendar.get(prior).deadline_time) <= snapshot &&
    snapshot < lock && lock <= now && now < utc(next.deadline_time));

  // A lagging pair must form a consistent older score. Entry must separately
  // reconcile to the very same settled prior total, transfer cost and bank.
  const ledger = index(history.current, "event"), prev = ledger.get(prior), row = ledger.get(gw);
  const direct = picks.entry_history, cost = row.event_transfers_cost, transfers = row.event_transfers;
  check(history.current.at(-1) === row && id(prev.total_points) && prev.total_points === live.entry.summary_overall_points);
  for (const k of ["event","points","total_points","rank","overall_rank","bank","value",
                    "event_transfers","event_transfers_cost","points_on_bench"]) {
    check(Number.isSafeInteger(row[k]) && direct[k] === row[k]);
  }
  for (const k of ["rank_sort","percentile_rank","overall_rank_percentage"]) {
    // FPL can encode overall_rank_percentage as a decimal string.
    if (k in row || k in direct) {
      const v = row[k];
      check(v === direct[k] && (Number.isFinite(v) || (k === "overall_rank_percentage" &&
        typeof v === "string" && /^\d{1,3}(?:\.\d+)?$/.test(v) && Number(v) <= 100)));
    }
  }
  check(id(row.rank) && id(row.overall_rank) && id(entry.summary_event_rank) && id(entry.summary_overall_rank) &&
    integer(row.bank, 0, 1500) && row.bank === entry.last_deadline_bank &&
    id(row.value) && row.value === entry.last_deadline_value && integer(transfers, 0, 15) &&
    (transfers > 0 || row.bank === state.bank) &&
    integer(state.ft, 0, 5) && cost === 4 * Math.max(0, transfers - state.ft));
  check(score(row.points) && row.total_points === prev.total_points + row.points - cost &&
    row.points !== entry.summary_event_points && row.total_points !== entry.summary_overall_points);

  const previous = live.picks[prior];
  check(previous.active_chip !== undefined && previous.active_chip !== "freehit" && picks.active_chip === null &&
    Array.isArray(picks.automatic_subs) && picks.automatic_subs.length === 0);
  const old = index(live.elements), fresh = index(boot.elements), results = index(event.elements);
  const before = roster(previous.picks, old), after = roster(picks.picks, fresh);
  check(index(state.squad).size === 15 && state.squad.every(p => before.has(p.id)));
  check([...after.keys()].filter(player => !before.has(player)).length === transfers);
  const codes = new Set();
  for (const player of new Set([...before.keys(), ...after.keys()])) {
    const a = old.get(player), b = fresh.get(player);
    check(id(a.code) && !codes.has(a.code) && a.code === b.code && a.team === b.team && a.element_type === b.element_type);
    codes.add(a.code);
  }

  // Do not speculate about bench promotions, captain substitutions or chips.
  // Require the event feed, its fixture breakdown and bootstrap to agree
  // player by player, including the substitutes with zero multipliers.
  let gross = 0, captains = 0, deputies = 0;
  for (const p of picks.picks) {
    const starter = p.position <= 11, player = fresh.get(p.element);
    const {stats, explain} = results.get(p.element);
    check(p.element_type === player.element_type && typeof p.is_captain === "boolean" &&
      typeof p.is_vice_captain === "boolean" && !(p.is_captain && p.is_vice_captain));
    if (p.is_captain) captains++;
    if (p.is_vice_captain) deputies++;
    check(starter || (!p.is_captain && !p.is_vice_captain));
    check(p.multiplier === (starter ? p.is_captain ? 2 : 1 : 0));
    if (starter) check(stats.played === true && stats.can_auto_sub_out === false && id(stats.minutes) && explain.length > 0);
    let subtotal = 0;
    for (const fixture of index(explain, "fixture").values()) {
      check(Array.isArray(fixture.stats));
      const labels = new Set();
      for (const item of fixture.stats) {
        check(typeof item.identifier === "string" && item.identifier && !labels.has(item.identifier) && score(item.points));
        labels.add(item.identifier);
        subtotal += item.points;
      }
    }
    check(score(subtotal) && subtotal === stats.total_points && subtotal === player.event_points);
    gross += subtotal * p.multiplier;
  }
  const net = gross - cost;
  check(captains === 1 && deputies === 1 && score(gross) && gross === entry.summary_event_points &&
    Number.isSafeInteger(entry.summary_overall_points) && prev.total_points + net === entry.summary_overall_points);
  return {gw, gross, cost, net};
}

function computeEstimate(source, live, state, now = Date.now()) {
  try { return estimate(source, live, state, now); }
  catch { throw new Error("Estimate unavailable"); }
}
module.exports = {computeEstimate};
