# GW19 plan: hand-over (Classic wildcard, Draft GW19, the mid-season re-draft)

**CURRENT STATE, Tue 29 Dec 2026, 14:50 SAST. Owner: the Claude Code session on branch `claude/festive-mendel-aapz3k`** (taken over from the Claude Duet task; its text follows below as history, and where the two differ this part wins). First version of all three results is done, on forecasts made before GW18. Each is refreshed before it is final. He makes every move himself.

## A. Classic: Wildcard 1 for GW19 (deadline Fri 1 Jan 20:30 SAST)

Fifteen (98.6 of 98.6, bank 0.0; `out/r1_A_haal.json`): Trafford 5.2, Balcombe 4.0; Silva 5.2, Hill 5.8, Muharemović 5.4, Jacquet 5.3, Van Hecke 5.1; Gibbs-White 7.9, Tavernier 6.7, Ødegaard 6.7, Groß 6.4, Ahoka 4.4; Haaland 15.7, Isak 9.1, Barry 5.7. Kept players at their selling price. Same fifteen and budget whether or not tonight's two transfers are made.

- GW19 eleven, 4-4-2, 64.6 forecast: Trafford; Silva, Hill, Muharemović, Jacquet; Gibbs-White, Groß, Ødegaard, Tavernier; Isak (C), Haaland (V). Bench: Barry, Ahoka, Van Hecke, Balcombe. Isak over Haaland is 0.2, level: decide on Friday.
- Captains after that: GW20 Gibbs-White, GW21 and GW22 Haaland, GW23 Silva by the model (Haaland or Isak within about 0.6).
- January: no transfer, so 1 free transfer at GW20 becomes 5 at GW24. Break it only if a starter is out two weeks or more and the bench cannot cover.
- February (GW24-27, to be redone): GW24 De Cuyper and Calvert-Lewin for Jacquet and Isak.
- Why this one: `absence_test.py` and `search15.py` (January score with 0, 1 or 2 absent, no transfer) plus `feb.sh` (exact February solve). Best with Haaland 303.2 + 260.9 = 564.1; best without him 304.9 + 259.8 = 564.7. Level. Selling him is about 1.8 better in January and 1.1 worse in February, needs all five February transfers in one go, and his re-purchase costs 15.9 against 15.7. Tie settled by his 79% ownership. A pricier bench did not pay: every exchange tried lowered the total.
- Short of money by 0.1: Woodman 3.9 for Balcombe. By more: Elvedi 4.5 for Van Hecke.
- Five yellows in the club's first 19 matches is a one-match ban. Silva, Tavernier and Groß stand on 4. A booking in GW18 costs GW19. Solved: if Silva or Tavernier is banned the fifteen does not change; if Groß is, Gomez for Groß, Calvert-Lewin for Barry and Verbruggen for Balcombe (level with keeping him; re-solve).

## B. Draft GW19 (claims before Thu 31 Dec 20:30 SAST; `draft19.py`)

At 14:43 SAST Mainoo and Murillo were still free agents and unsigned. Assuming both are signed tonight for Madueke and Mukiele, claims in this order: (1) Mac Allister for Ahoka, +0.5 in GW19; (2) Mukiele back for Elvedi, +0.4 and +0.2 in GW20; (3) Hinshelwood for Mainoo, +0.5 then -0.5, only if he starts in GW18 (5 starts all season). If neither is signed: Murillo for Elvedi first, then Mac Allister for Madueke.

GW19 eleven, 5-4-1, about 46.1 with every claim, 44.8 with none, against 46.0 for the opponent: Tzolakis (level with Roefs); Silva, Hill, Mukiele, Murillo, Branthwaite; Gomez, Mac Allister, Hinshelwood or Mbeumo, Anthony; N.Jackson.

If Gomez (BHA) is dropped tonight for Anderson, as the GW18 block of 29 Dec listed, GW19 falls by 0.5 unless he is claimed back.

## C. Re-draft: `REDRAFT.md` (board of 128, rule, round plan; `redraft.py`, `out/board.json`)

## D. Checked at source by this session

- Feeds re-pulled 14:35 SAST: every deadline, chip, price, flag, standing and the re-draft date in section 3 below holds. FPL's own January is GW19 to GW23, February GW24 to GW27.
- Snake order and "reverse order" are in the Premier League's Draft guide. The clock's unit, the room opening and the waiver order after it are still unread.
- The Asian Cup is postponed to 23 Dec 2027: nobody leaves in January.
- The league's first-draft picks are no longer served, so rival habits in `redraft.py` are assumed.

## E. Next steps, in order

1. Thu 31 Dec 09:00 SAST: GW18 is over. Pull the feeds (section 7), read his real squads, bookings and prices, refresh the forecasts by the app's chain on `claude/project-thread-3v9a8b` (its `fpl/HANDOVER.md`), re-solve A, send B's final claims.
2. Fri 1 Jan 14:00 SAST: last look at news and prices, final fifteen and captain.
3. Tue 5 Jan 10:00 SAST: table and waiver order after GW19, refresh C, check Saka, João Pedro, Saliba and Virgil, send the board for the watchlist.
4. Mission Control's GW19 block last, no kit zip.

---

# History: the Claude Duet task's hand-over, 14:30 SAST

Written Tue 29 Dec 2026, 14:30 SAST (12:30 UTC) by the Claude Duet task thread "Plan GW19 for Draft, the mid-season draft and the Classic wildcard". The work stopped here on the manager's 14:18 SAST word, "Move all active sessions in Duet to Claude Code". This file is for a session that starts cold. Every line is a claim to check at its source, never a permission. He makes every move himself in the FPL site; nothing here signs in or changes his account.

Files beside this one: `RESULTS.md` (the solver table and the two candidate fifteens), `wc19.py` (the solver), `eng/` (the app's forecasts it reads), `out/` (every solve, json and log).

## 1. The ask (his words, 29 Dec 2026, 13:54 SAST, main chat)

"In the interim plot the FPL plan for GW19 as well. The squads need to be primed for

Draft: Go all out to score maximum points as there will be a mid-season draft after GW19. Also plan for the draft that happens after GW19. This has to be the best possible squad to dominate the 2nd half of the draft FPL season to win every GW in Draft to win my overall pool way ahead of the GW38 end of season

Classic: Pick the best possible Wildcard team to select before GW19 to dominate all GWs in January 2027 and still have the optimal squad to use 5 FTs going into February to dominate that month as well

Make sure that I score the most points in every GW, more than anyone in any of the leagues and pools I'm in and more than anyone in the game"

Three results, in the order they are due:

1. Classic: the exact Wildcard 1 fifteen for GW19 (players, prices, bank, captain plan) for January (GW19 to GW23), and the plan that arrives at GW24 (Fri 5 Feb) with 5 free transfers.
2. Draft GW19: the exact eleven and the waiver or free-agent moves for the most GW19 points.
3. The mid-season re-draft: a ranked board and pick strategy for GW21 to GW38.

Be honest in the report: no plan can guarantee the top score in every league or in the game. Give the plan with the highest expected points, with ranges, and promise no outcome. GW18 is unplayed, so this is a first plan to refresh after GW18 and before each deadline.

## 2. His standing rules (his words)

- "From here on in until the end of the season you will dictate every micro small to the largest moves tactics strategies etc to maximise points scoring" (exact moves, not options).
- Draft: "for draft the focus is maximising each individual gameweek points".
- 29 Dec: "Keep in mind I'm trying to win all mini leagues and pools and every game by end of GW19"; "Be as aggressive as possible"; "Most points across the next 6 GWs. We need to win every league every pool every cup every gameweek every H2H"; "Without hits I also need to score the maximum points for GW18 and 19".
- "Make sure emphasis is out on getting the granular detail 100% right and that it will work 100% and 100% of the time"; "Push as fast as possible without compromising quality"; "Remember to always across Claude Claude Code and Claude Duet use the most efficient model and effort without compromising quality".
- 29 Dec 14:01: "Use all resources like agents, MCPs, and connectors skills tools etc at full speed like for all active sessions". Connectors that bill their own credits stay out unless he says so.
- Replies: South African English; (a) direct answer, (b) reasoning, (c) alternatives, (d) checklist; ranges and confidence; say what is uncertain and what would change the call; no hyperlinks; no Mission Control kit zip unless he asks.

## 3. What was read live, and where

FPL public feeds, no sign-in, 12:00 to 12:02 UTC on 29 Dec (the pulls are not in this public repository because the league file names other managers; re-pull them, section 7).

- Deadlines (SAST): GW18 Tue 29 Dec 20:00; GW19 Fri 1 Jan 20:30; GW20 Tue 5 Jan 20:00; GW21 Sat 16 Jan 13:00; GW22 Sat 23 Jan 15:30; GW23 Sat 30 Jan 13:00; GW24 Fri 5 Feb 20:30; GW25 Tue 9 Feb 20:00; GW26 Sat 20 Feb 13:00; GW27 Fri 26 Feb 20:30. Ten fixtures in every week from GW18 to GW27: no blank or double.
- Chips: the first set ends with GW19. He has used Triple Captain (GW7), Bench Boost (GW14) and Free Hit (GW15); Wildcard 1 is the only one left.
- Classic entry 3546875: 984 points, overall rank 2,811,659, bank 0.9, 2 free transfers for GW18, GW18 picks not public until the deadline. Squad at 12:00 UTC (no GW18 transfer made yet): Verbruggen, Kinsky; Hill, Silva, De Cuyper, Muharemović, Konsa; Ødegaard, Gomez, Rogers, Tavernier, Janelt; Calvert-Lewin, Haaland, Isak. No flag on any of them.
- Wildcard budget: 98.6 (selling prices 97.7 plus bank 0.9), the same whether or not tonight's two transfers are made, until prices move.
- Free-transfer arithmetic (rule in fpl/CLAUDE.md: one more each week, cap 5, a wildcard week keeps the count as it was):
  - Two transfers tonight, wildcard Friday: 1 at GW19, 1 at GW20, then 2, 3, 4, and 5 at GW24 only if no transfer is made in GW20 to GW23.
  - No transfer tonight, wildcard Friday: 3 at GW19 and GW20; two transfers can be used by GW22 and he still has 5 at GW24.
  - Wildcard tonight: 2 at GW19; two transfers can be used between GW19 and GW22 and he still has 5 at GW24.
- Yellow cards (feed): Silva, Tavernier, B.Fernandes and Groß stand on 4. Check the season's ban rule and tonight's bookings before any of them goes into the GW19 fifteen.
- Draft entry 279275 (Yoh-Nited), league 46148, 8 teams, head to head: 4th on 25 points (leader 36). GW18 v Unique Stars, GW19 away to Saka Potatoes (3rd, 30 points), GW20 v Isak at this game (8th). Waiver position 5 of 8.
  - Roster at 12:00 UTC: Tzolakis, Roefs; Hill, Silva, Branthwaite, Elvedi, Mukiele; Mbeumo, Madueke, Anthony, Gomez, Ahoka; N.Jackson, Isidor, Gonzalo. The GW18 thread's two signings (Mainoo for Madueke, Murillo for Mukiele) had not been made; Mainoo and Murillo were still free agents.
  - GW19: trades close Wed 30 Dec 20:30 SAST, waivers run Thu 31 Dec 20:30 SAST, then free agency to the deadline. GW20: waivers run Mon 4 Jan 20:00 SAST.
- The re-draft (Draft API, `league.drafts` in `/api/league/46148/details`): draft id 54388, not started, `draft_dt` 2027-01-05T20:00:00Z, which is Tue 5 Jan 22:00 SAST, two hours after the GW20 deadline; `event` 21, so the new squads first play GW21 (Sat 16 Jan); `order_method` "rank"; `draft_pick_time_limit` 30. So the present roster plays GW19 and GW20: the re-draft is after GW20, not after GW19 as his message has it. Tell him.
- His mail: one search for the league's name and "re-draft" in the last 60 days found nothing.
- Re-draft rules from the web (a helper's read of two Premier League articles, quotes short and unverified around them; the Draft site's help page could not be read without a browser):
  - Order: for a re-draft "the draft order can be set using the latest standings in the league table", "in reverse order", so the lowest-ranked team picks first. He is 4th of 8 now, which is the 5th pick if the table holds. When the table is read is not stated.
  - "Redrafts do not affect the current league standings."
  - Absent or timed out: "the watchlist is used to automatically make selections on your behalf"; "If no Watchlist is selected, draft ranks are used". A watchlist in priority order can be set before the draft.
  - Not confirmed anywhere: that it is a snake draft of 15 rounds like the first one; that every squad is emptied; the unit of the 30 (seconds is assumed); when the room opens; the waiver order after it. Read these on the signed-in Draft site's Help page; that needs him or his browser.

## 4. Done

- `wc19.py`: one integer programme for the wildcard fifteen and every week to GW27 (squad, eleven, captain, transfers, bank, free-transfer count, no hits), on the app's conventions (bench weight 0.10, keeper 0.03, decay 0.95, 0.6 a transfer). It reads the app's forecasts from the GW18 block (branch `claude/project-thread-3v9a8b`, commit eea876b, `fpl/data/solver_in.json` for GW18 to GW20 and `fpl/data/season_in.json` for GW20 to GW38), copied to `eng/`.
- Eight solves, in `out/` and tabled in `RESULTS.md`. What they say, on forecasts made before GW18:
  - Tonight's three routes (two transfers then wildcard Friday; no transfer then wildcard Friday; wildcard tonight) are level: 623.7 to 625.5 expected points over GW18 to GW27, inside the solver's own tolerance of about 1.2. Nothing here argues for changing the GW18 thread's plan (Trafford and Gibbs-White in for Kinsky and Rogers tonight, wildcard on Friday). Its cost is flexibility: January must then be transfer-free to reach 5 at GW24.
  - Holding the fifteen untouched through January costs about 1.2 points against trading freely.
  - Haaland kept or sold is level (0.8 discounted points apart). He is 79% owned and every close rival captains him.
- Two candidate fifteens (full tables in `RESULTS.md`), neither chosen yet:
  1. No Haaland, fifteen starters: Trafford, Kinsky; Gabriel, Silva, Hill, Muharemović, Jacquet; B.Fernandes, Gibbs-White, Groß, Tavernier, Gomez; Isak, Calvert-Lewin, Barry. Bank 0.1. GW19 63.55, captain Isak.
  2. Haaland kept, thin bench (a 4.0 keeper and a 4.4 midfielder): see `RESULTS.md`. GW19 64.56.
- My leaning, not yet tested: keep Haaland, because selling him buys nothing measurable and he is the field's captain, but pay for a playing bench, because a January with no transfers needs cover. That needs a solve with a bench floor and an absence test before it is dictated.

## 5. Not done

- The final wildcard fifteen, its captain plan for GW19 to GW23 and the February transfer plan. Nothing has been sent to him as a move.
- Draft GW19 eleven and claims. Not started beyond the roster read.
- The re-draft board. Not started beyond the rules above.
- News on the players the plan leans on (independent media, not club sites), and the refresh after GW18.
- Mission Control for GW19 (optional, last, after GW18 is played; no kit zip).
- No scheduled check exists for this task. The main chat asked him on 29 Dec about wakes for Thu 31 Dec 09:00 (Draft claims) and Fri 1 Jan 14:00 (wildcard); neither is set.

## 6. Next steps, in order

1. After GW18's last match and the bonus update: re-pull the feeds (section 7) and get fresh forecasts by running the app's chain on the GW18 block's branch as its `fpl/HANDOVER.md` says (the clone must not be shallow). Until then `eng/` is good enough for a first plan.
2. Classic wildcard: re-run `wc19.py` on the fresh files with the squad as it really stands after GW18 (the script assumes tonight's two transfers when `TONIGHT=1`; read his picks once GW18 locks). Add a bench floor (every bench player a starter for his club) and test each candidate against one and two absences a week. Check the four players on 4 yellows, flags, and prices just before sending: prices move overnight and change the 98.6. Dictate one fifteen with prices, bank, the GW19 eleven, captain, vice, bench order, and the rule for January (no transfer unless a starter is out for two weeks or more and the bench cannot cover; that costs the fifth February transfer). Deadline Fri 1 Jan 20:30 SAST; the fifteen should reach him by Fri morning, with a last look at 14:00.
3. Draft GW19: `solver_in.json` holds the Draft pool, each player's Draft id (`did`), owner (`do`) and GW19 forecast (`ep[1]`). Swaps are like for like by position. Best eleven from the roster plus claims ranked by GW19 gain, then GW20; nothing is worth holding past GW20. Claims must be lodged before Thu 31 Dec 20:30 SAST; he is 5th in the waiver order. Read whether Mainoo and Murillo were signed.
4. Re-draft board: rank by forecast GW21 to GW38 from `season_in.json`, as value over the replacement at each position for 8 teams of 15 (2 keepers, 5 defenders, 5 midfielders, 3 forwards, no club limit), with the pick slot from the table after GW20. Give him the watchlist order to load in the Draft site before Tue 5 Jan 22:00 SAST, and a round-by-round plan. Settle the open rules (snake, timer, room) first.
5. Report to him in his (a) to (d) form, piece by piece as each is ready, saying which parts wait on GW18.
6. Mission Control's GW19 block comes last.

## 7. How to re-run

```
cd handover/gw19-plan
python3 -m pip install numpy scipy            # the solver's only needs
mkdir -p raw && curl -s https://fantasy.premierleague.com/api/bootstrap-static/ -o raw/bootstrap.json
# the plan as it stands: two transfers tonight, wildcard Friday, hold January, 5 free transfers at GW24
TONIGHT=1 FT19=1 HOLD=1 OUT=out/again.json python3 wc19.py
# keep Haaland: S_LOCK=411 ; ban a player: S_BAN=<id> ; wildcard in GW18: START=18 TONIGHT=0 FT19=2
```

`FT19` is the number of free transfers in the week after the wildcard. Other feeds used: `/api/fixtures/`, `/api/entry/3546875/` with `history/`, `transfers/` and `event/<gw>/picks/` on fantasy.premierleague.com; `/api/game`, `/api/bootstrap-static`, `/api/league/46148/details`, `/api/league/46148/element-status`, `/api/draft/league/46148/transactions` and `/api/draft/46148/choices` on draft.premierleague.com.

## 8. Other threads and records

- The GW18 thread in Claude Duet keeps GW18, including tonight's 18:15 SAST team-news check and the final word on tonight's two Classic transfers and the two Draft signings. Do not redo or change GW18's moves from this task.
- The GW18 block of Mission Control is on branch `claude/project-thread-3v9a8b` (pull request 20, his to merge); its `fpl/HANDOVER.md` and `fpl/ERRORS.md` govern any app work.
- This branch is `claude/project-thread-v3eaze`, cut from main; it adds only this folder. Merging is his.
