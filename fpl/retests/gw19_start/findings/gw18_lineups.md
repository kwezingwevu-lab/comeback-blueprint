# GW18: both elevens and bench orders

Three readers, 29 December 2026, 17:26 to 17:34 UTC, before the lock.

All three agreed with the elevens that were sent, and found three steps he had to make by hand. Their brief said that a player's id is the same in both games. It is not (E-298); the Draft reader found that and mapped the squad correctly.

Below is what each reader returned, unedited except for file paths and notes about the tools. Figures are as read at that time.

## Classic xi

**Transfers on record.** none

**Cases**

- case: K; formation: 4-3-3; xi: Trafford (LEE GKP) ep 4.50; Silva (BOU DEF) ep 4.78; Hill (BOU DEF) ep 4.56; Muharemović (LEE DEF) ep 4.39; De Cuyper (BHA DEF) ep 3.76; Tavernier (BOU MID) ep 4.81; Rogers (CHE MID) ep 4.19; Ødegaard (ARS MID) ep 4.06; Haaland (MCI FWD) ep 6.03; Isak (LIV FWD) ep 4.71; Calvert-Lewin (LEE FWD) ep 4.23; captain: Haaland (MCI FWD) ep 6.03; vice: Tavernier (BOU MID) ep 4.81; bench order: Janelt (BRE MID) ep 3.38; Gomez (BHA MID) ep 3.10; Konsa (ARS DEF) ep 2.64; bench keeper: Verbruggen (BHA GKP) ep 3.95; total ep: 50.02; agrees with engine bestXI: yes; note: Kinsky (496) out, Trafford (385) in is NOT on record, so it is applied here. Eleven sums to 50.02 (56.05 with the captain doubled), +0.55 on N. Trafford starts in goal ahead of Verbruggen (4.50 v 3.95). ACTION POINT: Kinsky sat in the bench keeper slot in gameweek 17, so Trafford lands on the bench after the transfer and has to be swapped into goal by hand; left there, the transfer adds nothing this week. Second-best formation is 3-4-3 at 49.64 (Janelt for De Cuyper), 0.39 behind. Captain is clear (Haaland 1.22 ahead); vice is a near tie (Tavernier 4.81, Silva 4.78). E.bestXI agrees on the eleven, formation, captain, vice, bench order and bench keeper. Leeds count becomes 3 (Trafford, Muharemović, Calvert-Lewin): legal, at the limit. Cost estimate from feed prices: bank 0.9 after gameweek 17; Kinsky sells 4.5, Trafford costs 5.2, leaving about 0.2. Availability check: all 17 players (the fifteen plus Trafford and Gibbs-White) are status a, news empty, chance of playing next round null or 100 in the live feed at 17:26 UTC, hence no flags.
- case: B; formation: 4-3-3; xi: Trafford (LEE GKP) ep 4.50; Silva (BOU DEF) ep 4.78; Hill (BOU DEF) ep 4.56; Muharemović (LEE DEF) ep 4.39; De Cuyper (BHA DEF) ep 3.76; Tavernier (BOU MID) ep 4.81; Gibbs-White (NFO MID) ep 4.56; Ødegaard (ARS MID) ep 4.06; Haaland (MCI FWD) ep 6.03; Isak (LIV FWD) ep 4.71; Calvert-Lewin (LEE FWD) ep 4.23; captain: Haaland (MCI FWD) ep 6.03; vice: Tavernier (BOU MID) ep 4.81; bench order: Janelt (BRE MID) ep 3.38; Gomez (BHA MID) ep 3.10; Konsa (ARS DEF) ep 2.64; bench keeper: Verbruggen (BHA GKP) ep 3.95; total ep: 50.4; agrees with engine bestXI: yes; note: K plus Rogers (40) out, Gibbs-White (480) in. Gibbs-White takes Rogers's place in the eleven (4.56 v 4.19); he inherits Rogers's starting slot, so no extra swap for him. Eleven sums to 50.40 (56.42 with the captain doubled), +0.38 on K and +0.93 on N. Captain, vice, bench order and bench keeper are the same as K, and the Trafford-into-goal swap still applies. E.bestXI agrees on everything. Cost estimate: Rogers has no transfer-in record, so taken as owned since gameweek 1 at 7.5 and selling at about 7.8 (feed price 8.1); Gibbs-White costs 7.9; with K that leaves about 0.1 in the bank. Tight, and not verified against the private team page. Whether the second transfer costs a 4-point hit was not checked; a hit would outweigh the +0.38 for this gameweek alone.
- case: N; formation: 4-3-3; xi: Verbruggen (BHA GKP) ep 3.95; Silva (BOU DEF) ep 4.78; Hill (BOU DEF) ep 4.56; Muharemović (LEE DEF) ep 4.39; De Cuyper (BHA DEF) ep 3.76; Tavernier (BOU MID) ep 4.81; Rogers (CHE MID) ep 4.19; Ødegaard (ARS MID) ep 4.06; Haaland (MCI FWD) ep 6.03; Isak (LIV FWD) ep 4.71; Calvert-Lewin (LEE FWD) ep 4.23; captain: Haaland (MCI FWD) ep 6.03; vice: Tavernier (BOU MID) ep 4.81; bench order: Janelt (BRE MID) ep 3.38; Gomez (BHA MID) ep 3.10; Konsa (ARS DEF) ep 2.64; bench keeper: Kinsky (TOT GKP) ep 3.37; total ep: 49.47; agrees with engine bestXI: yes; note: Squad exactly as on record for entry 3546875: the gameweek 17 fifteen, because no gameweek 18 transfer is on record (transfers feed read at 17:26 UTC lists 27 transfers, the latest in gameweek 16: Ødegaard in for Mbeumo, 19 Dec 10:56 UTC). Eleven sums to 49.47 (55.50 with the captain doubled). Against the gameweek 17 line-up on record this needs one change: Tavernier, who was first on the bench, starts, and Gomez drops out; vice-captain moves from Ødegaard to Tavernier; captain stays Haaland. Gameweek 17 bench was Tavernier, Janelt, Konsa; it becomes Janelt, Gomez, Konsa. The same Tavernier-for-Gomez change applies in K and B. E.bestXI agrees on the eleven, formation, captain, vice, bench order and bench keeper. Working files: xi/classic/run.js (not kept) and xi/classic/result.json. (not kept)

**Flags.** none

**Could not check.** 1) The line-up, captain, vice and bench order currently saved for gameweek 18: that page is private (needs the manager's login), so the comparison is against the gameweek 17 picks; if the saved team still mirrors gameweek 17, Tavernier is on the bench and Gomez is starting. 2) Free transfers available and exact selling prices, so whether B (two transfers) costs a 4-point hit; the bank figures are estimates from feed prices and season-start prices. 3) The transfers feed was read once at 17:26 UTC; a transfer confirmed after that, or hidden by a cached response, would not show. 4) Expected points come from the engine's data snapshot of 07:10 UTC today (MC.asOf) and were not rebuilt on fresh data; status, chance of playing and price for all 17 players match the live feed, but team news after the snapshot and confirmed line-ups are not reflected. 5) Gameweek 18 fixtures in the engine data were not compared with the live fixtures feed.

## Draft xi

**Squad**

- Tzolakis (HUL GK) ep 4.00
- Roefs (SUN GK) ep 2.79
- Silva (BOU DEF) ep 4.78
- Hill (BOU DEF) ep 4.56
- Elvedi (LEE DEF) ep 4.11
- Branthwaite (EVE DEF) ep 3.57
- Murillo (NFO DEF) ep 3.44
- Mbeumo (MUN MID) ep 4.17
- Mainoo (MUN MID) ep 3.86
- Anthony (BRE MID) ep 3.62
- Ahoka (SUN MID) ep 3.51
- Gomez (BHA MID) ep 3.10
- N.Jackson (AVL FWD) ep 3.71
- Isidor (SUN FWD) ep 3.22
- Gonzalo (FUL FWD) ep 1.54

**Formation.** 5-4-1

**Eleven**

- Tzolakis (HUL GK) ep 4.00
- Silva (BOU DEF) ep 4.78
- Hill (BOU DEF) ep 4.56
- Elvedi (LEE DEF) ep 4.11
- Branthwaite (EVE DEF) ep 3.57
- Murillo (NFO DEF) ep 3.44
- Mbeumo (MUN MID) ep 4.17
- Mainoo (MUN MID) ep 3.86
- Anthony (BRE MID) ep 3.62
- Ahoka (SUN MID) ep 3.51
- N.Jackson (AVL FWD) ep 3.71

**Bench order**

- Isidor (SUN FWD) ep 3.22
- Gomez (BHA MID) ep 3.10
- Gonzalo (FUL FWD) ep 1.54

**Bench keeper.** Roefs (SUN GK) ep 2.79

**Expected points.** 43.32

**Agrees with the engine.** yes

**Flags**

- No official flags: all fifteen have status 'a', no news text and no chance_of_playing_next_round below 100, in both the Draft feed and the Classic feed (fetched 17:26 UTC).
- ID WARNING, contradicts the task's premise: four of the fifteen have a different id in the Draft game than in the Classic game and MC.players. Tzolakis is Draft 571 / MC 572, Silva is Draft 555 / MC 566, Elvedi is Draft 599 / MC 598, Ahoka is Draft 614 / MC 613. Looked up by raw Draft id, MC.players returns Florentino (IPS MID), Matthews (CRY GK), Cherif (COV FWD) and Hadjam (BHA DEF), which gives a wrong 3-5-2 at 38.55. I mapped through MC.players[].did and confirmed it against the feeds' player code: 15 of 15 match on name, club and position, and the squad is 2 GK, 5 DEF, 5 MID, 3 FWD. Any other step that matched Draft ids straight to MC ids needs re-checking. E.bestXI agrees only when it is given these correctly mapped players.
- Isidor (SUN FWD), first substitute: chance_of_playing_this_round is 75 in the Draft feed (next round 100, no news text). The app's stored note, not re-checked, says he was a 19-minute substitute on 26 Dec with his workload being managed. As a forward he can replace N.Jackson, the lone forward in the eleven, which a midfielder on the bench could not.
- Gonzalo (FUL FWD), third substitute: no official flag, but the app's stored note, not re-checked, has him benched on 26 Dec with previews starting Muniz; the engine uses a 30% start chance, hence ep 1.54.
- The app's stored Draft roster (data built 07:10 UTC today) still holds Madueke and Mukiele instead of Mainoo and Murillo, so the app's own Draft line-up is behind today's two signings. The eleven here uses the live fifteen.
- Close call for the last starting place: 5-4-1 totals 43.32, 4-4-2 (Isidor in for Murillo) 43.10, 5-3-2 43.03, 4-5-1 42.98, 3-5-2 42.63.
- Tzolakis (HUL GK) and Elvedi (LEE DEF) are on opposite sides of Hull v Leeds tonight, so their clean sheets work against each other; both are still in the best eleven on expected points.

**Opponents**

- Tzolakis (HUL GK): LEE (H), 29 Dec 19:30 UTC
- Roefs (SUN GK): MUN (A), 30 Dec 19:30 UTC
- Silva (BOU DEF): CRY (A), 30 Dec 19:30 UTC
- Hill (BOU DEF): CRY (A), 30 Dec 19:30 UTC
- Elvedi (LEE DEF): HUL (A), 29 Dec 19:30 UTC
- Branthwaite (EVE DEF): MCI (H), 29 Dec 20:15 UTC
- Murillo (NFO DEF): NEW (A), 30 Dec 19:30 UTC
- Mbeumo (MUN MID): SUN (H), 30 Dec 19:30 UTC
- Mainoo (MUN MID): SUN (H), 30 Dec 19:30 UTC
- Anthony (BRE MID): COV (A), 30 Dec 19:30 UTC
- Ahoka (SUN MID): MUN (A), 30 Dec 19:30 UTC
- Gomez (BHA MID): TOT (A), 29 Dec 19:30 UTC
- N.Jackson (AVL FWD): LIV (H), 30 Dec 20:15 UTC
- Isidor (SUN FWD): MUN (A), 30 Dec 19:30 UTC
- Gonzalo (FUL FWD): ARS (H), 30 Dec 19:30 UTC

**GW18 transactions**

- Free-agent signing (kind f), accepted (result a), 29 Dec 13:29:01 UTC, transaction 29128288: in Mainoo (MUN MID), out Madueke (ARS MID)
- Free-agent signing (kind f), accepted (result a), 29 Dec 13:29:01 UTC, transaction 29128289: in Murillo (NFO DEF), out Mukiele (SUN DEF)

**Could not check.** 1) The line-up and bench order currently saved in the Draft game for gameweek 18: it needs the manager's login, so I cannot say whether it already matches this eleven. 2) Team news beyond the two official feeds as fetched at 17:26 UTC; the stored notes on Isidor and Gonzalo come from the app's data and were not re-checked at source. 3) The expected points are the engine's, from the app's data built at 07:10 UTC today; I did not refresh that data or test the model. Checked and fine: entry "Yoh-Nited" is entry_id 279275 (league-entry id 281896), ownership matches on entry_id (exactly 15; matching on id gives 0), none of the fifteen is in an accepted trade, the Draft deadline for gameweek 18 is 18:00 UTC, and a brute-force search over every legal eleven gives the same 5-4-1. Working files are in xi/draft (not kept) (run2.js is the corrected calculation; run.js is the first pass that used raw ids and is wrong).

## Late news

**Fixtures**

- HUL v LEE | Tue 2026-12-29 19:30 UTC | before 20:30 UTC today: YES | Classic: Muharemović (LEE DEF) ep 4.39, Calvert-Lewin (LEE FWD) ep 4.23 | possible buy: Trafford (LEE GK) ep 4.50
- TOT v BHA | Tue 2026-12-29 19:30 UTC | before 20:30 UTC today: YES | Classic: Verbruggen (BHA GK) ep 3.95, De Cuyper (BHA DEF) ep 3.76, Gomez (BHA MID) ep 3.10, Kinsky (TOT GK) ep 3.37 | Draft: Gomez (BHA MID) ep 3.10, Hadjam (BHA DEF) ep 1.14
- EVE v MCI | Tue 2026-12-29 20:15 UTC | before 20:30 UTC today: YES | Classic: Haaland (MCI FWD) ep 6.03 | Draft: Branthwaite (EVE DEF) ep 3.57
- COV v BRE | Wed 2026-12-30 19:30 UTC | before 20:30 UTC today: no | Classic: Janelt (BRE MID) ep 3.38 | Draft: Anthony (BRE MID) ep 3.62, Cherif (COV FWD) ep 1.92
- CRY v BOU | Wed 2026-12-30 19:30 UTC | before 20:30 UTC today: no | Classic: Tavernier (BOU MID) ep 4.81, Silva (BOU DEF) ep 4.78, Hill (BOU DEF) ep 4.56 | Draft: Hill (BOU DEF) ep 4.56, Matthews (CRY GK) ep 0.42
- FUL v ARS | Wed 2026-12-30 19:30 UTC | before 20:30 UTC today: no | Classic: Ødegaard (ARS MID) ep 4.06, Konsa (ARS DEF) ep 2.64 | Draft: Gonzalo (FUL FWD) ep 1.54
- MUN v SUN | Wed 2026-12-30 19:30 UTC | before 20:30 UTC today: no | Draft: Mbeumo (MUN MID) ep 4.17, Mainoo (MUN MID) ep 3.86, Isidor (SUN FWD) ep 3.22, Roefs (SUN GK) ep 2.79
- NEW v NFO | Wed 2026-12-30 19:30 UTC | before 20:30 UTC today: no | Draft: Murillo (NFO DEF) ep 3.44 | possible buy: Gibbs-White (NFO MID) ep 4.56
- AVL v LIV | Wed 2026-12-30 20:15 UTC | before 20:30 UTC today: no | Classic: Isak (LIV FWD) ep 4.71 | Draft: N.Jackson (AVL FWD) ep 3.71
- IPS v CHE | Wed 2026-12-30 20:15 UTC | before 20:30 UTC today: no | Classic: Rogers (CHE MID) ep 4.19 | Draft: Florentino (IPS MID) ep 2.52

**Flags**

- No player flagged. Checked 30 distinct players (15 in Classic entry 3546875, the 2 possible buys, 15 in Draft entry Yoh-Nited, entry id 279275; Hill and Gomez are in both squads). Every one has status "a" and empty news; chance_of_playing_next_round is null for 18 and 100 for 12. Feed read at 17:26 UTC; the newest news_added stamp anywhere in the feed was 2026-12-29 16:30 UTC, so it was being updated today.

**Late news**

- player: Haaland (MCI FWD) ep 6.03; club: Manchester City; finding: Neither ruled out nor confirmed rested. He was missing from City's training footage on 27 Dec; Maresca said "We need to think about resting players for sure because they cannot play every game"; City then pictured him training on Monday 28 Dec, which "suggests the striker should be available for selection". The paper adds: "it still remains to be seen if the in-form striker is rested, particularly with a home game against Tottenham on the horizon."; source: Evening Standard, syndicated on Yahoo Sports: "Man City drop huge Erling Haaland fitness update after Enzo Maresca hint" (page opened); published: 2026-12-29 09:07 UTC
- player: Haaland (MCI FWD) ep 6.03; club: Manchester City; finding: Projected City XI starts him (forwards: Semenyo, Haaland, Doku). Out: Kovačić only; questionable: none. Notes that Maresca said on Monday he needs to think about resting players over the festive period.; source: USA Today: "Manchester City predicted lineup vs. Everton" (page opened); published: 2026-12-29 12:16 UTC
- player: Haaland (MCI FWD) ep 6.03; club: Manchester City; finding: Headline says he "eases Everton fears": pictured training before the Everton game, Kovacic still out, Maresca considering resting players. No statement that he is out.; source: dave.sport: "Man City Injury News: Haaland Eases Everton Fears" (search summary only, page not opened); published: about 14:30 UTC on 2026-12-29 (search listing said 3 hours old at 17:28 UTC)
- player: Haaland (MCI FWD) ep 6.03; club: Manchester City; finding: Preview has him leading the line in the predicted XI; Kovacic is the only player on City's injury list.; source: The Football Faithful: "Everton vs Manchester City – Match preview and team news" (page opened); published: 2026-12-29 05:00 UTC, just outside the 12-hour window (page text last modified 2026-12-28 13:41 UTC)
- player: Haaland (MCI FWD) ep 6.03; club: Manchester City; finding: Origin of the rest talk, older than 12 hours. Maresca, asked about rotation against Everton: "We need to think about resting players for sure because again, they cannot play every game because it's not normal for a human being to play every three days." He named no player.; source: Fantasy Football Scout: "FPL Gameweek 18 team news: Monday's live injury updates" (page opened); published: 2026-12-28 13:55 UTC, updated 23:13 UTC
- player: Isak (LIV FWD) ep 4.71; club: Liverpool; finding: Expected to start; a rest is discussed for the following game, not this one: "he may have to wait until the Coventry game for a rest - particularly if neither Barcola or Gakpo are ready to start." Predicted XI includes him. This Is Anfield also has him up top, "given another chance to find form".; source: Evening Standard: "Liverpool XI vs Aston Villa: Confirmed team news and predicted lineup"; This Is Anfield predicted XI (search summaries only, pages not opened); published: Evening Standard about 16:30 UTC and This Is Anfield about 14:30 UTC on 2026-12-29 (search listing ages, approximate)
- player: Isidor (SUN FWD) ep 3.22; club: Sunderland; finding: Not injured now: he returned from a hamstring issue as a substitute in gameweek 17 and "now looks ready to start". Le Bris: "if everything is alright on Monday, Tuesday and so on, he should be able to start now." The start is likely but was still conditional on training.; source: Fantasy Football Scout: "FPL Gameweek 18 team news: Tuesday's live injury updates" (page opened); published: 2026-12-29 13:30 UTC, updated 14:37 UTC
- player: Muharemović (LEE DEF) ep 4.39, Calvert-Lewin (LEE FWD) ep 4.23, Trafford (LEE GK) ep 4.50; club: Leeds United; finding: Found nothing saying any of the three is out. Predicted Leeds XI: "Trafford; Justin, Muharemovic, Elvedi; Bogle, Ampadu, Tanaka, Bard; Wilson, Okafor; Calvert-Lewin". Monday's press-conference summary for Leeds read "no wholesale rotation". A line-up listing about one hour old still had Calvert-Lewin in it.; source: TNT Sports Hull v Leeds preview; Fantasy Football Scout Monday team news; footballpredictions.com (search summaries; only the Fantasy Football Scout page opened); published: TNT Sports about 06:30 UTC on 2026-12-29; Fantasy Football Scout 2026-12-28 13:55 UTC (updated 23:13 UTC); footballpredictions.com about 16:30 UTC on 2026-12-29
- player: Verbruggen (BHA GK) ep 3.95, De Cuyper (BHA DEF) ep 3.76, Gomez (BHA MID) ep 3.10; club: Brighton; finding: Found nothing negative. All three are in the predicted Brighton XIs I saw; "Bart Verbruggen is expected in goal".; source: bolavip, Last Word On Sports, and Yahoo Sports "Brighton XI vs Tottenham Hotspur" (search summaries only); published: bolavip about 14:30 UTC, Last Word On Sports about 10:30 UTC, Yahoo Sports about 05:00 UTC, all 2026-12-29
- player: Tavernier (BOU MID) ep 4.81, Silva (BOU DEF) ep 4.78, Hill (BOU DEF) ep 4.56; club: Bournemouth; finding: Found nothing negative; these previews are at or beyond the 12-hour mark. Predicted XI: "Petrovic; Smith, Hill, Silva, Soler; Adams, Scott; Rayan, Kroupi, Tavernier; Evanilson". The absentee named for Bournemouth is Truffert (ban).; source: The Stats Zone preview; thefalse9 preview (search summaries only); published: The Stats Zone about 01:30 UTC and thefalse9 about 07:30 UTC on 2026-12-29 (search listing ages, approximate)
- player: Rogers (CHE MID) ep 4.19; club: Chelsea; finding: No fitness or rest issue mentioned. His manager defended him amid fan criticism of his displays: "his commitment, his attitude, his quality, there is no doubt about it."; source: Fantasy Football Scout: "FPL Gameweek 18 team news: Tuesday's live injury updates" (page opened); published: 2026-12-29 13:30 UTC, updated 14:37 UTC
- player: All other likely starters in both squads; finding: Found nothing published in the last 12 hours saying any other likely starter is injured, ill, suspended or due a rest. A name scan of the two Fantasy Football Scout press-conference pages turned up no mention of Ødegaard, Konsa, Janelt, Kinsky, Gibbs-White, Mbeumo, Mainoo, N.Jackson, Anthony, Murillo, Roefs, Florentino, Cherif, Gonzalo, Hadjam or Matthews. Forest's reported knocks are to Jair, Schlager and Munoz, not Murillo or Gibbs-White. Branthwaite is in The Football Faithful's predicted Everton XI.; source: Fantasy Football Scout Monday and Tuesday team-news pages (opened, scanned for names only); The Football Faithful; published: Fantasy Football Scout 2026-12-28 13:55 UTC (updated 23:13 UTC) and 2026-12-29 13:30 UTC (updated 14:37 UTC); The Football Faithful 2026-12-29 05:00 UTC

**Haaland.** Fit and expected to start, with a real rest risk that cannot be settled before the lock.  Feed (read 17:26 UTC): status "a", chance of playing 100, no news text. His news_added stamp of 2026-10-19 is an old, cleared flag.  Web: I found no report from the last 12 hours saying he is injured, ill, suspended or definitely rested, and none ruling a rest out. - The rest talk comes from Maresca's pre-match quotes, released Monday 28 Dec: "We need to think about resting players for sure because again, they cannot play every game because it's not normal for a human being to play every three days." He named no player. Haaland was also missing from City's training footage on 27 Dec. - City then pictured him training on Monday 28 Dec. Evening Standard (via Yahoo Sports, 29 Dec 09:07 UTC) says he "should be available for selection" but "it still remains to be seen if the in-form striker is rested, particularly with a home game against Tottenham on the horizon". - Both predicted City line-ups I opened today start him (USA Today, 12:16 UTC; The Football Faithful, 05:00 UTC). Kovačić is City's only listed absentee. Haaland has started all 17 league games.  Everton v Man City kicks off at 20:15 UTC, so the team sheet comes after the 18:00 UTC deadline. If he got no minutes, the first outfield substitute would come on and any captaincy on him would pass to the vice-captain, so bench order matters more than usual this week.

**Could not check.** Stopped at the 6-minute limit (feeds read 17:26 UTC, searches run 17:27 to 17:30 UTC). - Official line-ups: none are out before the 18:00 UTC deadline. On the usual 75-minutes-before-kick-off release (from general knowledge, not checked today) they come at about 18:15 UTC for the two 19:30 games and 19:00 UTC for Everton v Man City. - Classic squad: it is the gameweek 17 picks unchanged. The public transfers feed had no event-18 rows at 17:26 UTC and event-18 picks are not public before the deadline (404). A transfer confirmed after 17:26 UTC is not reflected. - No dedicated news search was run for Ødegaard, Konsa, Rogers, Janelt, Kinsky, Gibbs-White, Mbeumo, Mainoo, N.Jackson, Anthony, Branthwaite, Murillo, Roefs, Florentino, Cherif, Gonzalo, Hadjam or Matthews. They were covered only by the name scan of the two Fantasy Football Scout pages, and I did not read those pages' club sections in full. - Items marked "search summary only" were not opened. Their times are the search listing's relative ages read at about 17:28 UTC, so approximate. - Calvert-Lewin: an unopened Last Word On Sports gameweek 18 predictions piece (about 10:00 UTC today) carries a picture captioned "Dominic Calvert-Lewin Injury Status vs Sunderland". Every Hull v Leeds preview I saw lists him to start, so it looks like a reused older picture, but that is unverified. - Silva (BOU DEF, id 566): I assumed this is the António Silva named in the Bournemouth previews; not verified against the feed's full name. - Pages were read through the Firecrawl connector's stored copies (Fantasy Football Scout Tuesday page copied 17:28 UTC, Monday page 17:09 UTC, USA Today 16:38 UTC, Yahoo/Evening Standard 16:18 UTC, The Football Faithful 08:51 UTC). The direct fetch tool could not reach www.fantasyfootballscout.co.uk (it would have to be allowed in the session's network settings) or www.usatoday.com. - Expected points are the engine's E.ep(player, 18) from mc_data.json as it stands; I did not check how recent that data file is.
