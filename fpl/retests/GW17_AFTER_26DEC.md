# GW17 after the deadline: what the public feeds showed

Read on Saturday 26 December 2026. The pull finished at 14:34 UTC (16:34 SAST), three and a half hours after the Classic deadline of 11:00 UTC (13:00 SAST). This is a record of the public feeds. It is not a new menu, not a rebuild, and not a publish.

The Saturday 10:00 SAST check in `HANDOVER.md` section 9 was still switched off, and by the time this was read the deadline had already passed, so section 7 step 4 could no longer change a GW17 team. The GW18 block was not started. Section 7 puts that block on Monday 28 December, after an independent read of the open lists, and section 9 keeps that check switched off until the repository owner says otherwise. `pipeline/pull.sh` is the read-only pull the pipeline already uses. It was pointed at a directory outside the checkout (`FEEDS=/tmp/fpl-feeds-gw17 bash pipeline/pull.sh 17` from `fpl/`). Exit 0. Gameweek in play 17. 102 feeds fetched, 0 kept, 0 missing. Nothing under `pipeline/feeds/` was written, and those files are not committed. No sign-in.

## Deadlines, as the feeds had them at 14:34Z

Classic `bootstrap-static` `events`, and Draft `bootstrap-static` `events.data`:

| Gameweek | Classic deadline (UTC) | Draft waivers (UTC) | Draft trades (UTC) | Classic `finished` | Classic `data_checked` |
|---|---|---|---|---|---|
| GW16 | 2026-12-19 11:00 | 2026-12-18 11:00 | 2026-12-17 11:00 | true | true |
| GW17 | 2026-12-26 11:00 | 2026-12-25 11:00 | 2026-12-24 11:00 | false | false |
| GW18 | 2026-12-29 18:00 | 2026-12-28 18:00 | 2026-12-27 18:00 | false | false |

Classic: GW17 `is_current` true, GW18 `is_next` true. GW16 average entry score 68, the same figure the handover already had. Draft `/api/game`: `current_event` 17, `next_event` 18, `current_event_finished` false, `waivers_processed` false, `processing_status` "n". That refusal in `pull.sh` (E-198) did not fire: the GW18 waiver run is still in the future (Monday 28 December, 18:00 UTC).

`event-status`: 26 December points `"l"` (live), `bonus_added` false; 27 December not started. Of the ten GW17 fixtures, one had kicked off: Aston Villa 2–0 Leeds, 90 minutes, `started` true, `finished_provisional` true, `finished` false. The other nine were still at 0 minutes, including Newcastle v Manchester City (20:00Z), Hull v Liverpool (17:30Z), Manchester United v Nottingham Forest (Sunday 16:30Z) and Crystal Palace v Arsenal (Sunday 19:00Z).

## Classic (entry 3546875, team name "Kwezi's Team")

The public picks for GW17 are published. `entry/3546875/event/17/picks/` answered with a fifteen. There is no field on that feed, or on `entry/3546875/`, for the minute the team was saved. What is proved is the fifteen the game is using after the deadline. It is the team of record in section 3 of the handover, and it is not a copy of the GW16 fifteen, so a change was saved before the lock.

GW17, no chip (`active_chip` null; `history.chips` is still only Triple Captain in GW7, Bench Boost in GW14, Free Hit in GW15). No GW17 transfer: `history.current` for event 17 has `event_transfers` 0 and `event_transfers_cost` 0, and `transfers` has no event 17 row. The last transfer is still the GW16 one at 2026-12-19T10:56:17Z. Bank at the deadline `last_deadline_bank` 9 (£0.9m). Squad value `last_deadline_value` 1008 (£100.8m). The free-transfer count is not a field on the entry. The derivation in `data/fetch_live.cjs` (`deriveFt`), run on this public history, gives 2 free transfers for the next deadline. That is the public derivation, not the signed-in screen.

Eleven, in pick order: Verbruggen; Hill, Silva, De Cuyper, Muharemović; Ødegaard (vice), Gomez, Rogers; Calvert-Lewin, Haaland (captain, multiplier 2), Isak. Bench in sub order: Tavernier, Janelt, Konsa, with Kinsky in the reserve-keeper slot (position 12, multiplier 0). Same fifteen, same captain, same vice, same bench order and same reserve keeper as the team of record. Against GW16, Rogers starts where Tavernier started, and the vice is Ødegaard rather than Hill.

Flags on that fifteen, from the same Classic bootstrap: every one `status` "a" and `news` empty. Haaland, Isak, Konsa, Janelt and Calvert-Lewin are published at chance 100 for this round and the next. The other ten have no chance figure. No new flag on Haaland, Isak or Konsa. Prices: all fifteen `now_cost` values match `data/live.json` fetched 2026-12-25T16:22:51Z. None moved.

Live points, from `event/17/live` at this pull, are not a result. Calvert-Lewin 2 (90 minutes) and Muharemović 1 (90 minutes); everyone else on the fifteen 0. Multiplied total 3. `entry.summary_event_points` is 3 and `summary_overall_points` is 922, with `summary_overall_rank` 2,921,017. `history.current` for event 17 still has `points` 0 and `overall_rank` 2,823,561, which is the GW16 rank (GW16 row: 103 points, total 919, overall rank 2,823,561). The two endpoints do not agree while the gameweek is live. Bonus has not been added. GW17 is not finished.

## Draft (entry 279275, team name "Yoh-Nited", league 46148)

The public picks for GW17 are published (`entry/279275/event/17`). Draft rows all carry multiplier 1, including the bench, so the eleven is read from positions 1 to 11. There is again no saved-at time.

The fifteen is the post-waiver roster the handover already had: Roefs, Tzolakis, Branthwaite, Elvedi, Hill, Mukiele, Silva, Ahoka, Anthony, Gomez (code 514254, Brighton), Madueke, Mbeumo, Gonzalo, Isidor, N.Jackson. Isidor is still held. Marmoush (code 438234) has `owner` null on `league/46148/element-status`, and so does Ansah. The league transactions feed has no row for entry 279275 after the seven waiver claims lodged at 2026-12-25T10:53:12Z (four accepted, three lapsed, the same results as section 3). The withdrawn Marmoush-for-Isidor signing was not made.

The eleven that is actually set is not the eleven of record.

| | Eleven of record (25 December) | Published after the deadline |
|---|---|---|
| Goalkeeper | Tzolakis | Roefs |
| Outfield ten | Silva, Branthwaite, Hill, Mukiele, Elvedi; Gomez, Anthony, Madueke, Ahoka; N.Jackson | The same ten, in a different pick order |
| Bench | Mbeumo, Gonzalo, Isidor; Roefs | Tzolakis; then Mbeumo, Isidor, Gonzalo |

Set beside the GW16 picks, every player who was not claimed sits in the same position, and each accepted claim sits in the position of the player he replaced: Anthony where Hinshelwood was (9), Ahoka where Anderson was (8), Madueke where Ampadu was (7), Gonzalo where McBurnie was (15). Roefs was already the GW16 starter and stayed there. The feeds do not say whether a lineup was opened after the waiver run. They do say the published GW17 eleven is that GW16 shape with those four replacements, and that this is not Tzolakis in goal with the bench order that was sent (Mbeumo, Gonzalo, Isidor). The block of 25 December had already measured Roefs in goal at about −0.11 against Tzolakis on that day's draws. This read does not score it again. Nothing can be changed now: the deadline has passed.

Flags on that fifteen, from the Draft bootstrap at the same pull: Mbeumo `status` "a", both chances empty, `news` empty. Isidor `status` "a", chance 75 this round and 100 the next, `news` empty, `news_added` 2026-12-13T16:30:05Z. No other owned player has a news string. Ampadu, now unowned, is still "Suspended until 29 Dec" at chance 0. McBurnie, now unowned, is still a thigh injury at chance 0. No independent match report was read for this record, so whether Mbeumo plays on 27 December is exactly as open as section 4 left it. The game itself has no new flag on him.

League table, from `league/46148/details` standings: Yoh-Nited (league-entry 281896) is still 5th of 8 on 22. `entry/279275/public` has `event_points` 0 and `overall_points` 743. `waiver_pick` on the league entry is 4. GW17 is not finished, so Monday's waiver order is not the table yet. One other team has a free-agent row after the waiver run: Saka Potatoes (entry 279242) at 2026-12-25T16:54:39Z, a Liverpool defender also published as Gomez (code 171287) for Matheus N. That is not Yoh-Nited's Gomez, who is still owned by 279275.

## What this does not prove

- The minute either lineup was saved. The public picks have no timestamp. Classic is proved only as the fifteen now locked, and as a change from the GW16 fifteen. Draft is proved only as the fifteen and the positions now locked.
- The signed-in Classic screen. The free-transfer figure of 2 is `deriveFt` on the public history, which the handover already treats as not the same thing as that screen.
- Any GW17 points total, rank, or bonus. One match is provisionally complete, the history row has not moved, and the entry summary has.
- Mbeumo's fitness, from a club or a report. Not read. The game flag is unchanged.
- The GW18 solve, the Monday claims, and the open lists named in section 7 (E-254, E-255, E-256, E-260 to E-274, E-281). Not started. A full chain was not run: the Saturday window had closed, the timed checks stay off, and a rebuild is a publish path this record does not take.
- That the page on the artifact matches this pull. The page was not rebuilt and was not published.
