/* qa/lib_matchups.cjs — a cup and head-to-head feed planted on a snapshot, for the suites (E-259).

   WHY. data/live.json carries LIVE.matchupFeed only once a refresh has run data/fetch_live.cjs since E-259 (19 Dec 2026), and
   the Classic half of PRE.matchups is drawn only from it. The suites need that half drawn whichever snapshot is committed, so
   this builds a feed in the shape the fetcher writes and data/validate_live.cjs holds (CONTRACT §3), from the snapshot's own
   records: no name, id or pick enters the repository through it.

   WHAT IT PLANTS (deterministic: the same snapshot gives the same feed).
     h2h      the snapshot's own head-to-head leagues from LIVE.forecastFeed.h2h (ids and names, so the record reads the real
              table), else two leagues of its own. Each: the last three finished gameweeks (results W, D and L), every week of
              the window (from the next deadline to three weeks on, never past 38), and every week after it to GW38.
     cups     one cup of the game's Overall league (classic 314, the FPL Cup): a won tie last gameweek and a tie at the next
              deadline.
     the window's opponents are the snapshot's own rivals (LIVE.rivals: a whole fifteen and their chips), each with the team
              name the six leagues give it, except five planted cases, ALL IN THE NEXT DEADLINE'S WEEK (the first week of the
              window, which the matches chance in any week of the season up to the chip stop; the first read of 19 Dec 2026
              found the cases spread over the window, so a refresh one week on pushed the knockout past the chip stop and five
              suites went red on the calendar alone):
                - an opponent back from a free hit (the first league's match; held on the fifteen before it, in opponents);
                - a knockout round (the second league's match);
                - the league average, in a planted league of its own (no opponent, so no chance);
                - an opponent whose fifteen was not read, in a planted league of its own (in neither record, named in the
                  warnings, so no chance);
                - a head-to-head league whose fixtures were not read (rows none and a why, as the fetcher writes it).
   The rows' scores and results are planted, never read; nothing here is a fact about the season.

     plantFeed(LIVE)        -> the feed      plantLive(LIVE) -> a copy of LIVE carrying it
     expected(feed, last)   -> { classic: [entry ids], unchanced: [{gw, opp}], weeks: [gw…] }: the entries pipeline/matchups.cjs must
                               give, by the rule (every fixture from the next deadline to min(last, the window's end) against an
                               opponent who is held gets c-h2h-<league>-<gw> or c-cup-<league>-<gw>), so no suite compares a
                               count to a number the calendar moves (E-064, E-084); last is the last week the matches are
                               chanced in, the engine's E.CFG.classicEnd (the chip stop). Past it, from GW20 while the chip stop
                               is 19, nothing is chanced: the cases sit in the fixtures after and expected() lists none
     PLANT                  the planted ids and names; every case is in feed.window.from */
"use strict";

const isO = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const int = (v) => Number.isInteger(v);

/* Planted entry and league ids, far above any id the game has issued (they are 7 digits), so none can collide with a real one. */
const PLANT = {
  CUP_LEAGUE: 990000001,            // the cup's own league id (the game gives each cup a league id of its own)
  OVERALL: 314,                     // the game's Overall classic league: its cup is the FPL Cup
  FH_OPP: 990000017,                // an opponent back from a free hit (carried in opponents)
  UNREAD_OPP: 990000023,            // an opponent whose fifteen was not read (carried nowhere)
  AVG_LEAGUE: 990000103,            // a planted head-to-head league whose match at the next deadline is against its average
  UNREAD_LEAGUE: 990000104,         // a planted head-to-head league whose opponent's fifteen was not read
  NOREAD_LEAGUE: 990000105,         // a planted head-to-head league whose fixtures were not read at all
  NOREAD_WHY: "its fixtures could not be read in this refresh",
  ROUND_DONE: "Round of 4194304",
  ROUND_NEXT: "Round of 2097152",
  KO_NAME: "Planted knockout"
};

function namesOf(LIVE) {
  const names = {};
  (Array.isArray(LIVE.leagues) ? LIVE.leagues : []).forEach((l) => (isO(l) && Array.isArray(l.standings) ? l.standings : []).forEach((r) => {
    if (isO(r) && int(r.entry) && typeof r.entry_name === "string" && r.entry_name.trim() && !names[r.entry]) names[r.entry] = r.entry_name;
  }));
  return names;
}

function plantFeed(LIVE) {
  if (!isO(LIVE) || !int(LIVE.current_event) || !isO(LIVE.entry) || !int(LIVE.entry.id) || !isO(LIVE.rivals)) throw new Error("lib_matchups: the snapshot has no current event, entry or rivals");
  const cur = LIVE.current_event, from = int(LIVE.next_event) ? LIVE.next_event : cur, to = Math.min(38, from + 3);
  const names = namesOf(LIVE);
  // the rivals with a whole fifteen, their chips and a team name, in entry order; none back from a free hit (held as they are)
  const pool = Object.keys(LIVE.rivals).map(Number).filter((id) => {
    const R = LIVE.rivals[id];
    return isO(R) && Array.isArray(R.picks) && R.picks.length === 15 && Array.isArray(R.chips) && R.active_chip !== "freehit" && !!names[id] && id !== LIVE.entry.id;
  }).sort((a, b) => a - b);
  if (pool.length < 12) throw new Error("lib_matchups: the snapshot carries " + pool.length + " usable rivals (12 needed)");
  let k = 0;
  const nextRival = () => pool[k++ % pool.length];
  const fixture = (g, opp, team, extra) => Object.assign({ event: g, opp, team, bye: false, ko: false, koName: null, done: false, mine: null, theirs: null, result: null }, extra || {});
  const vs = (g, extra) => { const r = nextRival(); return fixture(g, r, names[r], extra); };

  const FF = isO(LIVE.forecastFeed) && Array.isArray(LIVE.forecastFeed.h2h) ? LIVE.forecastFeed.h2h.filter((l) => isO(l) && int(l.id) && typeof l.name === "string") : [];
  const leagues = (FF.length >= 2 ? FF.slice(0, 2).map((l) => ({ id: l.id, name: l.name })) : [{ id: 990000101, name: "Planted H2H One" }, { id: 990000102, name: "Planted H2H Two" }]);
  const RESULTS = [["W", 64, 51], ["D", 55, 55], ["L", 47, 62]];
  const h2h = leagues.map((L, li) => {
    const rows = [];
    // the last three finished gameweeks, one result of each kind (turned round in the second league)
    for (let i = 0; i < 3; i++) {
      const g = cur - 2 + i; if (g < 1) continue;
      const R = RESULTS[li === 0 ? i : 2 - i];
      rows.push(vs(g, { done: true, mine: R[1], theirs: R[2], result: R[0] }));
    }
    for (let g = from; g <= to; g++) {
      if (li === 0 && g === from) rows.push(fixture(g, PLANT.FH_OPP, "Planted Free Hit XI"));                 // back from a free hit
      else if (li === 1 && g === from) rows.push(vs(g, { ko: true, koName: PLANT.KO_NAME }));                  // a knockout round
      else rows.push(vs(g));
    }
    for (let g = to + 1; g <= 38; g++) rows.push(vs(g));
    return { id: L.id, name: L.name, rows };
  });
  h2h.push({ id: PLANT.AVG_LEAGUE, name: "Planted H2H Average", rows: [fixture(from, null, null)] });                       // the league average
  h2h.push({ id: PLANT.UNREAD_LEAGUE, name: "Planted H2H Unread", rows: [fixture(from, PLANT.UNREAD_OPP, "Planted Unread XI")] }); // fifteen not read
  h2h.push({ id: PLANT.NOREAD_LEAGUE, name: "Planted H2H Not Read", rows: [], why: PLANT.NOREAD_WHY });                    // fixtures not read
  const cups = [{ league: PLANT.CUP_LEAGUE, classic: PLANT.OVERALL, name: "Overall", rows: [
    vs(cur, { round: PLANT.ROUND_DONE, done: true, mine: 61, theirs: 54, result: "W" }),
    vs(from, { round: PLANT.ROUND_NEXT })
  ].map((r) => { const c = Object.assign({}, r); delete c.ko; delete c.koName; return c; }) }];
  // the free-hit opponent: two rivals' fifteens, the second the one they go back to; their season is the first rival's
  const A = LIVE.rivals[pool[0]], Bv = LIVE.rivals[pool[1]];
  const fh = { event: cur, active_chip: "freehit", picks: A.picks.map((p) => Object.assign({}, p)), prevEvent: cur - 1, prevPicks: Bv.picks.map((p) => Object.assign({}, p)),
    gws: Array.isArray(A.gws) ? A.gws.map((g) => g.slice()) : [], chips: [{ name: "freehit", event: cur }] };
  return {
    at: typeof LIVE.fetched_at === "string" ? LIVE.fetched_at : null,
    event: cur,
    me: { entry: LIVE.entry.id, team: typeof LIVE.entry.name === "string" ? LIVE.entry.name : null },
    h2h,
    cups,
    cupStatus: { start: cur, stop: null, qualifying: null, type: null, qualification_event: null, qualification_state: null, qualification_rank: null, qualification_numbers: null },
    opponents: { [String(PLANT.FH_OPP)]: fh },
    window: { from, to },
    requests: 4,
    warnings: ["opponent " + PLANT.UNREAD_OPP + " GW" + cur + " picks: HTTP 404 (planted)", "head-to-head league " + PLANT.NOREAD_LEAGUE + ": its fixtures were not read whole"]
  };
}

function plantLive(LIVE) {
  const L = JSON.parse(JSON.stringify(LIVE));
  L.matchupFeed = plantFeed(L);
  return L;
}

/* The entries the matches must carry on this feed, by the rule pipeline/matchups.cjs states (not by running it): the weeks from
   the next deadline to min(last, the window's end), every fixture there against an opponent who is held (an entry id, not the
   unread one) chanced, the average and the unread opponent not. A league with a why has no rows, so it gives nothing. */
function expected(feed, last) {
  const out = { classic: [], unchanced: [], weeks: [] };
  if (!isO(feed) || !isO(feed.window) || !int(feed.window.from) || !int(feed.window.to)) return out;
  const top = int(last) ? Math.min(last, feed.window.to) : feed.window.to;
  const lists = (Array.isArray(feed.h2h) ? feed.h2h : []).map((l) => ({ pre: "c-h2h-", id: l.id, rows: l.rows }))
    .concat((Array.isArray(feed.cups) ? feed.cups : []).map((c) => ({ pre: "c-cup-", id: c.league, rows: c.rows })));
  for (let g = feed.window.from; g <= top; g++) {
    let any = false;
    lists.forEach((L) => (Array.isArray(L.rows) ? L.rows : []).filter((r) => isO(r) && r.event === g).forEach((r) => {
      any = true;
      if (int(r.opp) && r.opp !== PLANT.UNREAD_OPP) out.classic.push(L.pre + L.id + "-" + g); else out.unchanced.push({ gw: g, opp: r.opp });
    }));
    if (any) out.weeks.push(g);
  }
  return out;
}

module.exports = { plantFeed, plantLive, expected, PLANT };
