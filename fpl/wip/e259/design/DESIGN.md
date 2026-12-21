# E-259 — every cup and head-to-head match, every week (design, 19 Dec 2026)

Manager's asks (19 Dec 2026): "Make sure that winning every weekly fpl cup and H2H game as well to maximise points scoring";
"Include this as a permanent part of the app and GW by GW objectives".

Rule kept: the plan's objective stays expected points (E-220/E-221); matches are objectives that are shown, chanced and
explained, never a reason to re-optimise the plan. Classic and Draft never added or compared (N3). Chances: calibrated
where the block carries an entry, else named "as drawn"; floored 1-99 (N5). Team names and entry ids only (privacy).

## LIVE.matchupFeed (data/fetch_live.cjs, non-fatal, after forecastFeed)
{ at, event (current_event: the last event whose picks are public), me: {entry, team},
  h2h: [{ id, name, rows: [{ event, opp (entry id | null = the league AVERAGE), team (opponent team name | null), bye, ko,
                            koName (string|null), done (event finished), mine, theirs (match points when done, else null),
                            result ("W"|"D"|"L"|null) }] }],
  cups: [{ league (cup league id), name (the classic league whose cup_league is it, e.g. "Overall"), rows: [{ event, opp, team,
           round (knockout_name), done, mine, theirs, result ("W"|"L"|null, from winner) }] }],
  cupStatus: { start, stop, qualifying, type, qualification_event, qualification_state, qualification_rank, qualification_numbers },
  opponents: { "<entry>": { event, active_chip, picks[{element,is_captain,multiplier,position}], prevEvent?, prevPicks?,
                            gws [[event, points, hitCost]], chips [{name, event}] } },   // only entries NOT in LIVE.rivals
  window: { from, to }, requests, why?, warnings: [] }
Rows mapped field by field; entry_N_player_name never read. Opponents fetched for events window.from..window.to
(current_event .. next_event + 3, capped at 38), H2H and cup, excluding LIVE.rivals (same record shape as rivals).

## PRE.matchups (pipeline/matchups.cjs, pure, no draws; precompute folds it before certainty)
{ classic: { game: "classic", ok, why?, liveAt, picksEvent, next, horizon (E.CFG.classicEnd), team,
             record: [{ kind: "h2h"|"cup", league: {id, name}, rank, of, pts, w, d, l, results: [{gw, opp, team, result}] }],
             weeks: [{ gw, matches: [{ kind, league: {id, name, ko}, opp: {entry, team} | {average: true} | {bye: true},
                                      round?, entry: "c-h2h-<league>-<gw>" | "c-cup-<league>-<gw>", picksEvent, reverted,
                                      chipsLeft: [..] | null, known: bool }] }],
             later: [{ gw, kind, league: {id, name}, opp: {entry, team} | {average: true} | {bye: true} }] },
  draft:   { game: "draft", ok, why?, next, horizon (E.CFG.draftEnd), team: MC.draft.me,
             record: { rank, of, pts, w, d, l, results: [{gw, opp, result}] },
             weeks: [{ gw, opp, entry: "d-h2h-<gw>" }], later: [{ gw, opp }] } }
Guards: classic ok false when LIVE.next_event !== MC.gw.next, or no matchupFeed.

## PRE.certainty entries (pipeline/certainty.cjs, drawn last, one family per match, class "given")
c-h2h-<league>-<gw>, c-cup-<league>-<gw>: a = his team name, b = the opponent's team name; his side = the plan of record's
week (pathSide: C1 armband, Solio tie-break on the first week, chips, hits sure -4); theirs = their last published fifteen
held (free hit reverted), best eleven by E.bestXI with its armband, no chip; approx ["bestXI-sides"].
basis.sides { a: {ep}, b: {ep} } (engine expected points of each side as fielded) and basis.swing [{id, w, ep}] (top
players by |w x ep|; common players cancel) — also added to d-h2h.

## Page
Now tab: Section cmd-matches "This week's matches" (closed; not primary): a Classic block (each cup and H2H match: the
league, the opponent, both sides' expected points, the chance after calibration with its word, chips the opponent still
holds) and a Draft block; reveals for the swing players and How sure.
Plan tab: Section plan-matches "Matches to win, GW by GW" (closed; outside plan-solved): one table per game to its horizon,
then the later fixtures (no chance), and each league's record (rank, points, W-D-L) read from the table at draw time.
