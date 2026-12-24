/* pipeline/intel.js — desk research the feeds cannot see. Dated, sourced, and only ever an override
   (v110 §5 A7). This is the one hand-typed input to the bake: bookmaker match prices by gameweek,
   the gameweek 5 market anchors kept for calibration, per-gameweek start-probability overrides where
   dated reporting is ahead of the official flag, notes and sources. Every entry carries a date;
   qa/bake.cjs refuses an undated one. Re-read for gameweek 7 on 15 Oct 2026 (odds for gameweeks 7 and 8, overrides, notes, sources) and in full on 2 Oct 2026; first dated 26 Sep 2026, ported from the v111 kit; the lines
   marked "Carried from the 22 Sep block" or ending in a reporting date were undated in the kit and
   carry the date the block's own sources give, nothing more.
   Consumed by pipeline/bake.js (default --intel path); a .json path there means "use that file's
   intel key" instead, which is how the parity test bakes the reference block with its own INTEL. */
"use strict";

/* Start chances read on 24 Dec 2026 from two predicted line-up pages, all twenty clubs on each: Fantasy Football Pundit (page updated 23 Dec: eight
   clubs' sections carry that date, FFP_23DEC below, and twelve still carry 22 Dec) and LikelyXI (24 Dec 17:47Z; its copy of 15:49Z was read first, and the later one moved only the Manchester United and Nottingham Forest figures). The table replaces the one read on
   22 Dec, which is in this file's history. One rule for every row: gameweek 17 is the mean of the two pages (the one page where only one lists
   him); gameweeks 18 to 20 sit halfway between that and the model's own season rate. What this season's results could test is the same halfway
   with a recent-form start rate in the pages' place: it forecast two to four weeks ahead better than the season rate alone. The pages stand in
   for recent form; no past copy of them is on file to test them directly.
   Who is listed: players in both squads, the plan's buys, every rival's Draft roster and the leading unowned players, where the pages and the
   model differ by 0.12 or more. A player the game has flagged keeps the game's figure. Four rows are listed at a smaller gap so that players weighed
   against each other are read alike: Elvedi (LEE) with the defenders he is weighed against, and Anderson (MCI), Janelt (BRE) and Mainoo (MUN), each
   named in the Draft claims list of 24 Dec, so that both players of a claim take their figure from the same two pages. Mainoo's gap fell from 0.14 to
   0.115 between the two copies of LikelyXI; left to the 0.12 line, his figure would have dropped to the model's on a four-point move of one page.
   Two rows carry the player's own rate in place of the model's, which reads weeks lost to a ban or an injury as benchings: Murillo (NFO) without the
   match he was banned for, and Hinshelwood (BHA) without the five gameweeks he was injured. OWN_RATE says so in their reasons.
   One row is for gameweek 17 only: Valdimarsson (BRE) stands in for Kelleher, banned until 30 Dec, and Brentford's gameweek 18 match is on the 30th.
   Row: [name and club, Fantasy Football Pundit, LikelyXI, the season rate]. */
const XI_24DEC = [
  ["Calafiori|ARS", 0.70, 0.17, 0.75], ["Konsa|ARS", 0.50, 0.68, 0.76], ["Madueke|ARS", 0.90, 0.89, 0.65], ["Saliba|ARS", 0.60, 0.71, 0.46],
  ["Tzolis|ARS", 0.80, 0.86, 0.65], ["Alysson|AVL", 0.80, 0.80, 0.51], ["Hinshelwood|BHA", 0.60, 0.82, 0.44], ["Struijk|BHA", 0.90, 0.85, 0.48],
  ["Scott|BOU", 0.70, 0.91, 0.59], ["Anthony|BRE", 0.80, 0.91, 0.70], ["Damsgaard|BRE", 0.70, 0.91, 0.59], ["Janelt|BRE", 0.90, 0.91, 0.91],
  ["Schade|BRE", 0.50, 0.16, 0.57], ["Valdimarsson|BRE", 0.95, 0.88, 0.03], ["Acheampong|CHE", 0.80, 0.85, 0.69], ["Caicedo|CHE", 0.90, 0.85, 0.74],
  ["Estêvão|CHE", 0.50, 0.77, 0.24], ["Martinez|CHE", 0.95, 0.95, 0.81], ["Palmer|CHE", 0.80, 0.69, 0.88], ["Welbeck|CHE", 0.40, 0.82, 0.33],
  ["Mfuni|COV", 0.90, 0.85, 0.74], ["Thomas-Asante|COV", 0.80, 0.85, 0.59], ["Torp|COV", 0.80, 0.85, 0.48], ["Henderson|CRY", 0.95, 0.89, 0.72],
  ["Lerma|CRY", 0.70, 0.81, 0.41], ["Armstrong|EVE", 0.90, 0.77, 0.62], ["Gonzalo|FUL", 0.50, 0.42, 0.62], ["Muniz|FUL", 0.80, 0.91, 0.43],
  ["Reed|FUL", 0.10, 0.56, 0.11], ["Tete|FUL", 0.80, 0.85, 0.51], ["Ansah|HUL", 0.40, 0.77, 0.05], ["Emersonn|IPS", 0.60, 0.76, 0.81],
  ["Enciso|IPS", 0.70, 0.91, 0.97], ["Flemming|IPS", 0.40, 0.48, 0.21], ["Elvedi|LEE", 0.90, 0.85, 0.85], ["Nmecha|LEE", 0.30, 0.31, 0.08],
  ["Gakpo|LIV", 0.90, 0.85, 0.60], ["Mac Allister|LIV", 0.90, 0.85, 0.73], ["Anderson|MCI", 0.90, 0.85, 0.92], ["Cherki|MCI", 0.40, 0.13, 0.52],
  ["Matheus N.|MCI", 0.50, 0.77, 0.46], ["Ndiaye|MCI", 0.70, 0.22, 0.84], ["Semenyo|MCI", 0.50, 0.82, 0.50], ["Cunha|MUN", 0.50, 0.26, 0.58],
  ["Mainoo|MUN", 0.70, 0.77, 0.62], ["Mbeumo|MUN", 0.70, 0.65, 0.87], ["Tielemans|MUN", 0.70, 0.57, 0.81], ["Botman|NEW", 0.50, 0.55, 0.40],
  ["Fernandez-Pardo|NEW", 0.80, 0.85, 0.48], ["Osula|NEW", 0.30, 0.25, 0.46], ["Willock|NEW", 0.40, 0.25, 0.62], ["Diomande|NFO", 0.90, 0.85, 0.60],
  ["Murillo|NFO", 0.50, 0.78, 0.97], ["N.Williams|NFO", 0.70, 0.29, 0.86], ["Ahoka|SUN", 0.90, 0.93, 0.63], ["Danso|SUN", 0.90, 0.91, 0.66],
  ["O'Nien|SUN", 0.90, 0.93, 0.64], ["Kudus|TOT", 0.80, 0.85, 0.69], ["Maddison|TOT", 0.60, 0.85, 0.49], ["Pedro Porro|TOT", 0.70, 0.85, 0.62],
  ["Solanke|TOT", 0.80, 0.85, 0.65]
];
const r2 = (x) => Math.round(100 * x + 1e-6) / 100, pc = (x) => Math.round(100 * x) + "%";
const OWN_RATE = { "Murillo|NFO": "his season rate without the match he was banned for 97% (the model reads it as a benching and says 86%)",
  "Hinshelwood|BHA": "three starts in the last four, and his season rate without the five gameweeks he was injured 44% (the model reads them as benchings and says 32%)" };
const GW17_ONLY = new Set(["Valdimarsson|BRE"]);
const FFP_23DEC = new Set(["BHA", "CHE", "EVE", "LEE", "LIV", "MCI", "NEW", "SUN"]);
const xiStart = (later) => Object.fromEntries(XI_24DEC.filter(([k]) => !(later && GW17_ONLY.has(k))).map(([k, ffp, lxi, model]) => {
  const pages = [ffp, lxi].filter((x) => x !== null), mean = pages.reduce((a, x) => a + x, 0) / pages.length;
  const said = [ffp !== null ? pc(ffp) + " (Fantasy Football Pundit, " + (FFP_23DEC.has(k.split("|")[1]) ? "23" : "22") + " Dec)" : null, lxi !== null ? pc(lxi) + " (LikelyXI, 24 Dec 17:47Z)" : null].filter(Boolean).join(" and ");
  return [k, { p: Math.max(0.01, r2(later ? (mean + model) / 2 : mean)), why: "Predicted line-ups: " + said + "; " + (OWN_RATE[k] || "the model's season rate " + pc(model)) + (later ? ". Halfway between the two for a later gameweek." : ". The pages' figure for the coming gameweek.") }];
}));

const INTEL = {
  asOf: "2026-12-24T19:10:00Z",
  /* Gameweek 5 market numbers (allaboutfpl / Fantasy Football Scout clean-sheet odds and RotoWire prices, 17 Sep). Kept as calibration anchors now the week is played. */
  market5: { MCI: { xg: 2.36, cs: 0.48 }, NEW: { xg: 2.01, cs: 0.35 }, NFO: { xg: 1.88, cs: 0.38 }, LIV: { xg: 1.84 }, ARS: { xg: 1.80, cs: 0.34 }, EVE: { xg: 1.80, cs: 0.34 }, MUN: { xg: 1.80 }, CHE: { xg: 1.77 }, LEE: { xg: 1.77, cs: 0.33 }, TOT: { cs: 0.31 } },
  /* Average bookmaker match prices (home, draw, away), OddsPortal, read 26 September. Every fixture
     was checked against the official fixtures feed for its gameweek and its home side before it was
     entered here: OddsPortal groups by date, and it also carried a spurious Brentford v Liverpool row
     on 11 October that the feed places in gameweek 7 alone. Gameweek 7 is now fully priced, ten of ten,
     where the 21 September read had only three. */
  odds: {
    /* Average bookmaker match prices (home, draw, away), read 15 Oct 2026 about 18:47Z from Betexplorer's Premier League fixtures
       page (OddsPortal's sister site, the same match ids), rendered with the Nimble connector from a UK location: gameweek 7 is the
       average of 17 bookmakers, gameweek 8 of 12. OddsPortal's own league page, read the same minute, shows the best price, not
       the average (59 of 60 cells at or above these), so it is the cross-check and not the input. Every row was checked against
       the official fixtures feed for its gameweek, its home side and its kick-off (the page shows UTC+1); none was spurious.
       Gameweek 9 was not yet priced. Gameweek 6 is played and its prices are gone: they moved no projection after its deadline.
       Since the 2 Oct read, Everton v Chelsea moved most (2.82/3.65/2.28 to 3.18/3.67/2.15). */
    7: [["EVE", "CHE", 3.18, 3.67, 2.15], ["BRE", "LIV", 2.36, 3.62, 2.84], ["FUL", "HUL", 1.71, 3.92, 4.66], ["MCI", "IPS", 1.24, 6.67, 10.09], ["NEW", "AVL", 2.25, 3.67, 2.98],
        ["BOU", "SUN", 2.07, 3.53, 3.50], ["BHA", "CRY", 1.55, 4.47, 5.37], ["LEE", "MUN", 2.34, 3.57, 2.89], ["NFO", "ARS", 5.78, 3.86, 1.62], ["TOT", "COV", 1.48, 4.60, 6.28]],
    8: [["IPS", "NFO", 3.01, 3.47, 2.25], ["AVL", "MCI", 4.41, 4.08, 1.70], ["ARS", "EVE", 1.38, 4.64, 8.38], ["COV", "FUL", 2.90, 3.51, 2.31], ["CHE", "TOT", 1.81, 3.94, 3.89],
        ["CRY", "NEW", 2.63, 3.51, 2.50], ["HUL", "BRE", 4.52, 3.89, 1.71], ["LIV", "BHA", 2.02, 3.83, 3.25], ["MUN", "BOU", 1.80, 4.03, 3.84], ["SUN", "LEE", 2.78, 3.32, 2.49]],
  },

  /* Start-probability overrides by gameweek, where dated reporting is ahead of the official flag.
     Only players in one of the two squads, the plan or the claims pool are listed: an override on a
     player nobody can pick changes nothing. Each one says which way it moves the official number.
     Gameweek 5 is played; its three overrides are kept as the record of what the model believed, and
     carry the date of the block they came from. */
  start: {
    5: { "João Pedro|CHE": { p: 0.15, why: "ESPN Brasil: knee, about three and a half weeks. He did miss Brentford. Carried from the 22 Sep block." }, "Shaw|MUN": { p: 0.40, why: "Carrick: 'half a chance'. Carried from the 22 Sep block." }, "N.Jackson|AVL": { p: 0.55, why: "Hooked at half-time the week before. Carried from the 22 Sep block." } },
    6: {
      /* Re-read 9 Oct 2026 10:30–11:00Z, after Thursday's pressers and the first of Friday's (Fantasy Football Scout's
         dated live team-news pages, 8 and 9 Oct). Each line says which way it moves the official flag and on what reporting. */
      "João Pedro|CHE": { p: 0.90, why: "Up from 0.40. Alonso, Friday: 'now they have trained well and they are ready to go… for tomorrow they will be good' (Fantasy Football Scout, 9 Oct); the feed cleared his flag at 16:17Z." },
      "Semenyo|MCI": { p: 0.45, why: "Kept below the flag. Left Ghana with a 'swollen leg' (Mirror via Fantasy Football Scout, 8 Oct); Maresca took no question on him on 9 Oct (Fantasy Football Scout, 9 Oct)." },
      "Brobbey|SUN": { p: 0.01, why: "OUT for gameweek 6. Le Bris: hamstring, 'short-term… it won't be too long', on the same timeline as Diarra, about a week (Fantasy Football Scout and Metro, 8 Oct)." },
      "van Ewijk|COV": { p: 0.65, why: "Up from 0.50. Lampard: 'Milan is back training with us… We hope he'll be alright if he comes through the next few days' (Fantasy Football Scout, 8 Oct). Coventry play Monday 12 Oct." },
      "Dunk|BHA": { p: 0.90, why: "Up from 0.70. Hurzeler said he returns after the stiff neck (Fantasy Football Scout, 9 Oct, presser); the feed has him fit." },
      "Havertz|ARS": { p: 0.30, why: "Up from 0.05. Arteta, Friday: 'Ezri and Kai we will see tomorrow', a late fitness test after the hamstring on Germany duty (Fantasy Football Scout, 9 Oct)." },
      "Mykolenko|EVE": { p: 0.50, why: "Kept. Moyes, Friday: 'has got a chance for Sunday, the extra day might help. We'll see' (Fantasy Football Scout, 9 Oct)." },
      "Haaland|MCI": { p: 0.95, why: "Fit. Maresca: 'He's good… recovered, and is ready for Anfield' (Fantasy Football Scout, 9 Oct, presser). Came off for Norway on 4 Oct, which the club treats as fatigue." },
      "Konsa|ARS": { p: 0.50, why: "Down from 0.60. Late fitness test on the dead leg: 'Ezri and Kai we will see tomorrow' (Arteta via Fantasy Football Scout, 9 Oct)." },
      "Tzolis|ARS": { p: 0.01, why: "Reported out about three weeks with a hamstring after 18 minutes for Greece (Evening Standard via Fantasy Football Scout, 8 Oct); not confirmed by the club." },
      "Joelinton|NEW": { p: 0.10, why: "Jaissle: 'They have the potential to be in the squad but… not in the starting XI' (Fantasy Football Scout, 8 Oct)." },
    },
    7: {
      /* Read 15 Oct 2026 about 18:50Z, after Thursday's pressers (Liverpool, Newcastle, Hull, Coventry) and the team news given at
         Wednesday's European pressers (Brighton, Bournemouth, Sunderland, Palace), through the Parallel Search and Exa connectors.
         Only players in the current fifteen, the plan's buys or the claims pool are listed, and only where the dated reporting is
         ahead of the official flag in the feed pulled 15 Oct 18:41Z; where the feed already carries the doubt it is left to the feed. */
      "Shaw|MUN": { p: 0.50, why: "BELOW the 75% flag. Took a knock against Spurs and did not travel to Madrid; Carrick: 'Luke and Kobbie had issues in the game on Saturday, so we're kind of working through that' (Manchester Evening News, 12 Oct); listed doubtful (Yorkshire Evening Post, 15 Oct). Carrick speaks on Friday." },
      "Mainoo|MUN": { p: 0.50, why: "BELOW the 75% flag. The same knock and the same Carrick quote as Shaw (Manchester Evening News, 12 Oct); doubtful (Yorkshire Evening Post, 15 Oct)." },
      "Szoboszlai|LIV": { p: 0.50, why: "BELOW the 75% flag. Hamstring; Iraola: 'It's early for us to say, we have still tomorrow's training... I leave the chance open this time, yes' (liverpoolfc.com, 15 Oct)." },
      "Mykolenko|EVE": { p: 0.35, why: "BELOW the 75% flag. Missed Hull with a muscle injury and is not in the training footage Everton released on 15 Oct (everton.news, 15 Oct, the outlet's inference); Premier Injuries 50/50 (via GoodisonNews, 12 Oct, an aggregator). Moyes speaks on Friday." },
      "Brobbey|SUN": { p: 0.45, why: "BELOW the feed's 100%. Bench in Europe on 15 Oct; Le Bris: 'They're training with the squad now, so they will be ready' (Sunderland Echo, 16 Oct 05:00Z), with no word on starting." },
      "Mendy|HUL": { p: 0.01, why: "OUT against the feed's 100%. Jakirovic: 'he will be out for two weeks' (Hull Live via Fantasy Football Scout, 15 Oct)." },
      "Isidor|SUN": { p: 0.25, why: "BELOW the flag. 'Major doubt': did not travel for the European tie and is not ruled out (Sunderland Echo, 16 Oct 05:00Z)." },
      "Meunier|SUN": { p: 0.01, why: "OUT. Le Bris on the weekend: 'it's a no' (Sunderland Echo, 16 Oct 05:00Z)." },
      "Mateta|CRY": { p: 0.15, why: "BELOW the flag. Glasner gives him only 'some chance this weekend' (cpfc.co.uk, 15 Oct 19:39Z)." },
      "Kesler-Hayden|COV": { p: 0.6, why: "Available again after the knock (Coventry Live, 16 Oct 04:00Z); minutes on return uncertain." },
    },
    11: {
      /* Read 20 Nov 2026 about 17:15Z, the day's second read, after Thursday's and Friday's pressers. Two pages were opened and
         dated; everything else a search returned was older than 16 Nov or undated and was discarded. One override: the only
         player in either fifteen where dated reporting and the official flag disagree. */
      "Guéhi|MCI": { p: 0.35, why: "BELOW the feed's 75%, which has not moved since 7 Nov. 'Major doubt' with a hip injury; his 'chances of featuring against the Cottagers are understood to be slim' (Sports Mole, 18 Nov). He went off in the Forest defeat on 7 Nov and withdrew from the England squad. Not lower than 0.35: the feed moved Khusanov and Matheus N. to 50% on 20 Nov and left him where he was, so the club has not ruled him out." },
    },
    17: Object.assign(xiStart(false), {
      /* Read 24 Dec 2026 between 18:15Z and 19:10Z, after every club's Boxing Day press conference but Manchester United's, which is on 26 Dec after the
         deadline. The table above, then the players whose own dated news moves them off it. */
      "Mbeumo|MUN": { p: 0.62, why: "The mean of the two pages (70% and 65%) and Premier Injuries' 50%: ankle or foot, a late fitness test (Premier Injuries, 24 Dec 10:57Z); a copy of that page stamped 23 Dec 16:52Z showed 25%, which one of the two readers saw. 'Bryan Mbeumo should be fit enough to start' (Racing Post, 24 Dec 15:53Z), with no source named; two predicted elevens start him and one lists him as a doubt (Fantasy Football Scout and RotoWire, 23 Dec; Evening Standard, 22 Dec), and LikelyXI's eleven now plays Dorgu in his place (LikelyXI, 24 Dec 17:47Z). The game has no flag on him, and Pochettino speaks only on Boxing Day, after the deadline (Manchester Evening News, 24 Dec 12:10Z)." },
      "Haaland|MCI": { p: 0.88, why: "BELOW the model's 98%, at the mean of the two pages (90% and 85%). Maresca: 'We need to think to give him some rest, for sure. I don't know at which moment but it's something we need to think about' (Shields Gazette, 24 Dec 12:00Z). He has started all 16 league matches (mancity.com, 23 Dec), nothing says the rest comes at Newcastle (Chronicle Live, 23 Dec 12:42Z), and he is expected to lead the line there (Evening Standard, 24 Dec)." },
      "Welbeck|CHE": { p: 0.40, why: "BELOW the two pages' 61%, at Fantasy Football Pundit's 40% (23 Dec). LikelyXI's 82% counts recent starts and cannot see that João Pedro came back as a substitute on 21 Dec. Alonso decides on Saturday whether João Pedro starts (BBC Sport, 23 Dec), and three previews start him with Welbeck on the bench (Racing Post, 24 Dec 15:53Z; Evening Standard, 23 Dec; Fantasy Football Scout, 23 Dec)." },
      "João Pedro|CHE": { p: 0.60, why: "ABOVE the model's 36%, at Fantasy Football Pundit's 60% (23 Dec), on the news given under Welbeck: back as a substitute on 21 Dec after two months out, with Alonso to decide on Saturday whether he starts (BBC Sport, 23 Dec). LikelyXI's 20% counts recent starts, of which he has none." },
      "Marmoush|TOT": { p: 0.45, why: "BELOW the two pages' 60%. LikelyXI's 70% has him on the left, where Williams-Barnett is available again; De Zerbi backed Solanke, 'who decides is the coach', and said he will rotate with Brighton three days later (tottenhamhotspur.com, 22 Dec). Solanke starts in three previews (The False 9, 24 Dec 17:48Z; Evening Standard, 22 Dec; Spurs Web, 22 Dec) and Marmoush in one (Sports Mole, 24 Dec 13:26Z)." },
    }),
    18: Object.assign(xiStart(true), {
      "Madueke|ARS": { p: 0.50, why: "BELOW the rule's 77%. Saka is not expected to start at Crystal Palace on 27 Dec and could be back against Fulham on 30 Dec, which would cost Madueke the place (Sports Mole, 24 Dec 10:09Z); Arteta: 'we're not going to rush him back' (BBC Sport, 23 Dec)." },
      "Haaland|MCI": { p: 0.93, why: "Halfway between the two pages' 88% and the model's 98%: the rest Maresca spoke of has no date, 'I don't know at which moment' (Shields Gazette, 24 Dec 12:00Z)." },
    }),
    19: Object.assign(xiStart(true), {
      "Madueke|ARS": { p: 0.50, why: "BELOW the rule's 77%. Saka is not expected to start at Crystal Palace on 27 Dec and could be back against Fulham on 30 Dec, which would cost Madueke the place (Sports Mole, 24 Dec 10:09Z); Arteta: 'we're not going to rush him back' (BBC Sport, 23 Dec)." },
      "Haaland|MCI": { p: 0.93, why: "Halfway between the two pages' 88% and the model's 98%: the rest Maresca spoke of has no date, 'I don't know at which moment' (Shields Gazette, 24 Dec 12:00Z)." },
    }),
    20: Object.assign(xiStart(true), {
      "Madueke|ARS": { p: 0.50, why: "BELOW the rule's 77%. Saka is not expected to start at Crystal Palace on 27 Dec and could be back against Fulham on 30 Dec, which would cost Madueke the place (Sports Mole, 24 Dec 10:09Z); Arteta: 'we're not going to rush him back' (BBC Sport, 23 Dec)." },
      "Haaland|MCI": { p: 0.93, why: "Halfway between the two pages' 88% and the model's 98%: the rest Maresca spoke of has no date, 'I don't know at which moment' (Shields Gazette, 24 Dec 12:00Z)." },
    }),
  },
  /* A Draft claims list decided by hand (E-263). The builder in src/mc_analysis.js ranks its list on each player's expected points and cannot see three
     things: a doubt that clears before the deadline, the automatic substitutions, and a free agent signed after the waiver run. Where those decide the
     list, it is set here for that gameweek, in lodging order, each line [in, out]. The sheet lodges it as written, values it exactly as it values its
     own, and keeps the builder's own list beside it. A line the game would refuse stops every rebuild by name, and so does a claimed player the feed
     has flagged since: read the list again, edit it here, then rebuild. Not read once that gameweek's waivers have run. */
  claims: {
    17: {
      at: "24 Dec 2026, 21:10 SAST",
      list: [["Anthony|BRE", "Hinshelwood|BHA"], ["Ahoka|SUN", "Anderson|MCI"], ["Mainoo|MUN", "Hinshelwood|BHA"], ["Madueke|ARS", "Ampadu|LEE"], ["Janelt|BRE", "Ampadu|LEE"], ["Gonzalo|FUL", "McBurnie|HUL"], ["Welbeck|CHE", "McBurnie|HUL"]],
      why: "Lines 1, 2 and 4 are the app's own first choices on the start chances of 24 Dec; Mainoo backs up Anthony, and Janelt and the two forwards are cover. Anthony, Ahoka and Madueke each expect more GW17 points than Hinshelwood, Anderson and the banned Ampadu; Saka is not expected to start at Crystal Palace, so Madueke should. Mbeumo is kept, giving up about 0.02 points to the app's own list: he is a doubt with no word from his manager before the deadline. McBurnie is out until mid-January. Gonzalo and Welbeck would start on the bench, so their gain reads +0.0: cover for a late withdrawal.",
    },
  },
  notes: [
    "Read 24 Dec 2026 between 18:15Z and 19:10Z for gameweek 17 (deadline Sat 26 Dec 11:00Z, 13:00 SAST), after every club's Boxing Day press conference but Manchester United's: Pochettino speaks on Boxing Day itself, after the deadline (Manchester Evening News and Fantasy Football Scout, 24 Dec). The start chances are read again from the two line-up pages (Fantasy Football Pundit, 22 and 23 Dec; LikelyXI, 24 Dec 17:47Z) by the rule of 22 Dec, and fifteen news items were read a second time by two independent readers, who confirmed each. Mbeumo (MUN): 50% and a late fitness test on Premier Injuries (24 Dec 10:57Z); 62% for gameweek 17. Saka (ARS) had not trained with the squad on 23 Dec, 'at the end of the week, if everything goes to plan, he will play a part there' (Arteta, arsenal.com, 23 Dec), and is not expected to start at Crystal Palace (Evening Standard, 23 Dec; Sports Mole, 24 Dec), so Madueke should start this week. Haaland (MCI): 'We need to think to give him some rest, for sure' (Maresca, Shields Gazette, 24 Dec); 88% for gameweek 17. João Pedro (CHE) is back and Alonso decides on Saturday whether he starts ahead of Welbeck (BBC Sport, 23 Dec). Isidor (SUN) is 'back training, so he should be close to the team by the end of the week' (Le Bris, Liverpool Echo, 24 Dec); the feed's 75% stands. Konsa or Saliba (ARS) is close to an even call: two previews start Saliba (Racing Post, 24 Dec; Evening Standard, 23 Dec) and the model pages keep Konsa. Hinshelwood (BHA), Anthony (BRE), Ahoka (SUN) and Mainoo (MUN) are in each predicted eleven opened. Ampadu (LEE) is banned for this match alone; McBurnie (HUL) needs 'three weeks more' at the least (Jakirovic, Yorkshire Post, 23 Dec); Stach (LEE) is 'very doubtful' (Farke, Yorkshire Post, 24 Dec). The Draft claims list of 20:45 SAST was confirmed on these readings at 21:10 SAST, with no line changed. To re-read on 26 Dec before the deadline.",
    "Read 22 Dec 2026 about 13:20Z for gameweek 17 (deadline Sat 26 Dec 11:00Z, 13:00 SAST), before the Boxing Day press conferences. For unflagged players in both squads, the plan's buys, the rivals' Draft rosters and the leading free agents, the start chance comes from two predicted line-up pages of 22 Dec (Fantasy Football Pundit and LikelyXI) where they and the model differ by 12 percentage points or more; everyone else keeps the model's. Mbeumo (MUN) was seen limping on 20 Dec and the club has said nothing: 42% for gameweek 17. No return date is known, and gameweeks 18 to 20 assume he is back. Murillo (NFO) is back from a one-match ban, but the pages average 68%, so there is no claim for him this week. Hinshelwood (BHA) has started three of the last four: 73%. Isidor (SUN): Le Bris hopes he is close for Everton (safc.com, 20 Dec) and Premier Injuries has him at 50% (21 Dec); the feed's 75% stands. Ampadu (LEE) is banned until 29 Dec and McBurnie (HUL) is out, possibly until 16 Jan (Premier Injuries, 22 Dec). Draft claims close at the waiver run itself, Friday 25 Dec 13:00 SAST; Thursday 24 Dec 13:00 SAST is only the trade cut-off. To re-read on Friday 25 Dec before the run and on 26 Dec before the deadline.",
    "Read 20 Nov 2026 about 17:15Z for gameweek 11 (deadline Sat 21 Nov 11:00Z, 13:00 SAST), the second read of the day. Guéhi (MCI): 'major doubt', hip, chances 'understood to be slim' (Sports Mole, 18 Nov) against the feed's 75%, unchanged since 7 Nov; his start chance is set to 0.35. Khusanov (MCI) 'major doubt', to be assessed (Sports Mole, 18 Nov); the feed moved him and Matheus N. to 50% at 15:30Z on 20 Nov. Le Bris confirmed that Xhaka (calf, 'we will see') and Brobbey (front of the thigh, a new injury, 'we'll have to assess weekly') both miss Aston Villa (Premier League News Now, 20 Nov, quoting Thursday's press conference); the feed already has both out, so no override. From search summaries only, pages not opened: Tonali, Mukiele, Richards (CRY) and Pinnock are in predicted elevens (The Hard Tackle, 20 Nov). The feed flagged Fulham's Lecomte and Smith Rowe out at 11:30Z on 20 Nov. Searches for every other player in either fifteen returned nothing dated 16 to 20 Nov.",
    "Read 23 Oct 2026 about 05:40Z for gameweek 8 (deadline Fri 23 Oct 17:30Z, 19:30 SAST). Saka (ARS) came off inside ten minutes at Bayern on 21 Oct with a thigh problem (RotoWire, 21 Oct); the official feed now has him d 50% 'Thigh injury', so the feed's flag stands and no override is added. Semenyo (MCI) out about eight weeks with the knee, to mid-December (Maresca via Fantasy Football Scout, 22 Oct 13:00Z); the feed has him i 0%. Haaland 'the only one 100% available' (Maresca, same page). Murillo, Sels and Gibbs-White fit (Glasner via Fantasy Football Scout, 21 Oct 14:15Z). Brobbey stays at the feed's 75%. Arteta had not spoken when read; re-check Saka after his presser.",
    "Re-read 16 Oct 2026 about 07:50Z before Friday's pressers: Isidor a major doubt, Meunier out, Brobbey ready but unproven (Sunderland Echo, 16 Oct 05:00Z); Mateta 'some chance' (cpfc.co.uk, 15 Oct 19:39Z); Kesler-Hayden available (Coventry Live, 16 Oct 04:00Z); Szoboszlai and Gakpo still doubts (Liverpool.com, 16 Oct 06:03Z, the feed's flags kept); Reece James a doubt (the feed's 75% kept). Manchester City, Chelsea, United, Arsenal and Everton speak later on Friday; the routine re-reads after them.",
    "Read 15 Oct 2026 about 18:50Z for gameweek 7 (deadline Sat 17 Oct 10:00Z, 12:00 SAST), through the Parallel Search and Exa connectors. No injury reported against Raya, Gabriel, Saka, Konsa or Havertz (Arsenal; Saka was ill and benched against Lille, then scored and assisted: Arteta via Hayters, 13 Oct; the Evening Standard expects him to start, 15 Oct), Haaland (two goals against PSG; 'Man City are not believed to have any injury concerns', Evening Standard, 14 Oct), Palmer and João Pedro (played against Bournemouth, Evening Standard, 12 Oct), Tarkowski, Barry, Diop, Janelt, Groß, Hall, Tavernier, Silva, Thomas, van Ewijk, Leno, Affengruber, Gonzalo, Calvert-Lewin, Stach, Trafford, Tzolakis or Kinsky. Out or doubtful elsewhere: Isak, Gakpo and Szoboszlai doubts and Gravenberch suspended (Iraola, liverpoolfc.com, 15 Oct); Saliba, Hincapié and Tzolis out (Evening Standard, 15 Oct); Sesko doubtful and Dorgu out (Yorkshire Evening Post, 15 Oct); Mateta not yet available (Sage via Fantasy Football Scout, 14 Oct); Ruggeri out more than a month (Emery, Birmingham Live, 13 Oct); Milenković and Igor Jesus out (Nottingham Post, 13 Oct); Kulusevski and Porro doubtful (Evening Standard, 15 Oct).",
    "Still to come before the gameweek 7 deadline: Maresca on Friday 16 Oct at 12:30Z (mancity.com, 12 Oct); Moyes and Carrick on Friday, times not published (everton.news and United In Focus, read 15 Oct); the other clubs had not published times when read. Re-read the flags after them; Shaw, Mainoo, Szoboszlai, Mykolenko and Brobbey are the overrides they decide.",
    "Friday afternoon re-read, 9 Oct 2026 16:20Z (Fantasy Football Scout's Friday live page; feed pulled 16:17Z): nothing against Raya, Gabriel, Saka, Tarkowski, Barry, Diop, Janelt, Groß, Affengruber, Gonzalo, Leno or Haaland. O'Neil has 'a fully fit squad' (Ipswich); Arbeloa: 'everybody is fit and available' bar Cairney and Robinson (Fulham); Andrews ruled out only Milambo and Dasilva (Brentford). Palmer and João Pedro 'ready to go' (Alonso); Tzolis out 'a few weeks' (Arteta). Newcastle, Leeds and Bournemouth were not on that page; their Thursday pressers carried nothing against Hall, Stach or Tavernier.",
    "Re-read 9 Oct 2026 after Thursday's pressers (Bournemouth, Coventry, Leeds, Sunderland, Newcastle) and Friday's first three (Manchester City, Brighton, Fulham), from Fantasy Football Scout's live team-news pages of 8 and 9 Oct. Arsenal, Chelsea, Everton, Manchester United, Palace, Brentford, Liverpool, Villa and others spoke on Friday afternoon after this read: re-check Saka, Raya, Gabriel, Tarkowski, Barry, Mbeumo and Stach before the deadline. Nothing found against any of them. Scott (BOU) is out four to five weeks (Rose, 8 Oct); Daniel James (LEE) misses Arsenal (Farke, 8 Oct); Isak and Gakpo are injured (Iraola, 8 Oct).",
    "Re-read 2 Oct 2026. The September and October international windows are merged: no Premier League football between 20 September and Saturday 10 October. International matches are still to come on 3 to 6 October (England v Croatia on 3 Oct and v Czechia on 6 Oct with Saka and Hall; Brazil v India in Kolkata on 3 Oct with Gabriel; Côte d'Ivoire v Cameroon on 3 Oct with Mbeumo; Portugal v Norway on 4 Oct with Haaland), so new knocks are still possible. Sources: England fixtures page, Daily Cannon 29 Sep, Africa Soccer 1 Oct, ESPN UK, all read 2 Oct.",
    "No gameweek 6 press-conference schedule is published yet (Fantasy Football Scout, the Premier League site and Hayters checked 2 Oct). Saturday's clubs usually speak on Thursday 8 or Friday 9 Oct; Coventry and Newcastle, who play on Monday 12 Oct, may not speak before the deadline, which matters for Thomas and Hall. Set the claims and build the wildcard as late as the deadlines allow, and re-check after the pressers.",
    "Prices are not paused for the break: the official daily price page (premierleague.com, 1 Oct) reports rises at 00:00 BST each day. Barry rose to £5.7m on 28 Sep and Tarkowski to £6.2m on 1 Oct. The feed pulled 2 Oct 07:25Z shows no further move since the 1 Oct build.",
    "Fit on international duty, dated: Saka started for England on 29 Sep and came off on 71 minutes (England match centre; GiveMeSport, 30 Sep, thought he 'didn't look fully fit', an opinion); Hall played 90 minutes v Czechia (Fantasy Football Hub, 1 Oct); Haaland started Wales 2-1 Norway on 1 Oct; Gabriel started Brazil's 4-2 win over Australia on 29 Sep; Mbeumo played 90 minutes for Cameroon on 29 Sep; Stach played 6 minutes v Greece on 27 Sep and is not in Germany's squad for the rest of the window.",
    "Konsa (ARS, in the current fifteen and sold by the plan) missed England training with 'minor issues' and was an unused substitute on 29 Sep (Tuchel via Hayters, 28 Sep; Fantasy Football Scout, 30 Sep). Mainoo (MUN, held back from the Draft claims as flagged) withdrew from England but 'is not thought to be injured', likely load management (Evening Standard, 2 Oct, a report without a club statement).",
    "Pundits on captaincy, gameweek 6 (opinion, dated): The Scout backs Saka, who 'now has spot-kick duties' (premierleague.com, 1 Oct); OneFPL says the armband 'should not be automatically locked on Haaland' (26–27 Sep); Fantasy Football Scout calls Saka 'the more convincing attacking option' (30 Sep). RotoWire's projections (updated 1 Oct) put Bruno 6.56 and Palmer 5.94 above Saka 5.82 and Haaland 5.81. Haaland is about 74% owned and Saka about 14% (RotoWire), so a Saka armband is a large differential against the field.",
    "Pundits on the plan's picks (opinion, dated): Tarkowski, Hall, Groß, Barry and Haaland recur in published wildcard drafts (Fantasy Football Scout 26 Sep, Ingenuity Fantasy 28 Sep, Fantasy Football Fix 1 Oct); Branthwaite, Barry, Gonzalo and Leno are named as differentials (premierleague.com, 27 Sep). Against the plan: no published draft found runs three Everton players, and Everton's defence has conceded fewer than its 6.9 expected goals against suggests (Fantasy Football Scout, 29 Sep); Fantasy Football Scout calls Gabriel 'prohibitively pricy' at £8.0m (30 Sep); The Scout ranks Crystal Palace's and Leeds's next five fixtures among the worst (29 Sep), which touches Benitez and Stach.",
    "Chip risk, flagged by a pundit: Manchester City host PSG on Wednesday 14 Oct, Ipswich on Saturday 17 Oct (the plan's Triple Captain week for Haaland) and AEK on Tuesday 20 Oct; Fantasy Football Scout names gameweek 7 City's 'possible biggest rotation risk' (28 Sep), while guessing he is more likely rested against AEK. The plan's Bench Boost in gameweek 9 has Saka and Gabriel at Anfield.",
    "Afternoon re-read at 2 Oct 13:45Z: no availability news changed on any listed player. Ukraine's coach confirmed Mykolenko misses tonight's match (Fantasy Football Scout, 2 Oct 11:45Z: 'we cannot count on Mykolenko, he is not feeling very well'); Sunderland still 'awaiting news' on Brobbey (Sunderland Echo, 2 Oct 11:00Z); Hall is in contention to start for England on 3 Oct (Read Newcastle, 2 Oct). Groß is September's Player of the Month and Raya its Save of the Month (premierleague.com, 2 Oct): no availability bearing. OddsPortal, read again at 2 Oct 13:45Z, moved three gameweek 6 fixtures by 0.05 or more on a leg since the 2 Oct 07:25Z read in this block: Arsenal v Leeds 1.36/4.73/7.67, Chelsea v Bournemouth 1.71/4.05/4.19, Manchester United v Tottenham 1.69/4.08/4.27; the other seven are within 0.03 on every leg. The block keeps the 2 Oct 07:25Z prices: the moves shift no implied probability by more than about half a point, the plan is re-solved after the Thursday pressers in any case, and a re-solve on this drift would replace a proven plan with the same one.",
    "The Second Chance League (premierleague.com, 2 Oct): a global league that starts scoring from zero at the gameweek 6 deadline; every existing team is entered automatically; no cup. It changes nothing in either game's plan.",
    "There are two players called Hughes. He owns id 212, the Crystal Palace midfielder, who is fit and unflagged. The one carrying 'Groin injury - Unknown return date' is id 278, a Hull defender. Match on id, never on the name. Read from the feed pulled 26 Sep and unchanged on 2 Oct.",
  ],
  sources: [
    "Fantasy Football Pundit's predicted elevens, page updated 23 Dec, and LikelyXI's, 24 Dec 17:47Z (start chances, all twenty clubs)",
    "Premier Injuries, 24 Dec 10:57Z, Racing Post, 24 Dec, and Manchester Evening News, 23 and 24 Dec (Mbeumo; Pochettino speaks on Boxing Day); mancity.com and Chronicle Live, 23 Dec, and Shields Gazette, 24 Dec (Maresca on Haaland); arsenal.com, BBC Sport and Evening Standard, 23 Dec, football.london and Sports Mole, 24 Dec (Saka, Madueke, Konsa)",
    "BBC Sport and football.london, 23 Dec (Alonso on João Pedro); Sunderland Echo, 23 Dec, and Liverpool Echo, 24 Dec (Le Bris on Isidor and Brobbey); Yorkshire Post, 23 and 24 Dec (Jakirovic on McBurnie, Farke on Stach); tottenhamhotspur.com, 22 Dec, The False 9 and Sports Mole, 24 Dec (Solanke, Marmoush)",
    "Official Fantasy Premier League and FPL Draft feeds, pulled 24 Dec",
    "Fantasy Football Pundit's predicted elevens, 22 Dec, and LikelyXI's, 22 Dec 10:47Z (start chances, all twenty clubs)",
    "Premier Injuries, 21 and 22 Dec, The Standard, 21 Dec, and 3 Added Minutes, 22 Dec (Mbeumo, McBurnie, Saka); Football Insider, 21 Dec (Madueke); RotoWire, 20 Dec, and Injury Wire, 21 Dec (Murillo); safc.com, 20 Dec (Le Bris on Isidor); Squawka's tracker, 22 Dec, and Fantasy Football Scout, 21 and 22 Dec; official Fantasy Premier League and FPL Draft feeds, pulled 22 Dec",
    "Sports Mole, 18 Nov (Manchester City's injury list for Fulham: Guéhi, Khusanov, Semenyo); Premier League News Now, 20 Nov (Le Bris on Xhaka and Brobbey); The Hard Tackle, 20 Nov (predicted elevens, search summaries only); official Fantasy Premier League and FPL Draft feeds, pulled 20 Nov",
    "Fantasy Football Scout, 21 Oct 14:15Z and 22 Oct 13:00Z (gameweek 8 team news: Glasner, Maresca); RotoWire (Adam Zdroik), 21 Oct (Saka); official Fantasy Premier League feed read 23 Oct 05:35Z",
    "Sunderland Echo, 16 Oct 05:00Z (Le Bris on Isidor, Meunier, Brobbey); cpfc.co.uk, 15 Oct 19:39Z (Mateta); Coventry Live, 16 Oct 04:00Z (Kesler-Hayden); Liverpool.com, 16 Oct 06:03Z",
    "Official Fantasy Premier League and FPL Draft feeds, pulled 16 Oct 09:20Z",
    "Betexplorer Premier League fixtures (average of 17 bookmakers for gameweek 7, 12 for gameweek 8), read 15 Oct 18:47Z through the Nimble connector; OddsPortal's league page read the same minute as the cross-check",
    "liverpoolfc.com, 15 Oct (Iraola's press conference); BBC, 15 Oct (Jaissle, Lampard); Hull Live via Fantasy Football Scout, 15 Oct (Jakirovic)",
    "Manchester Evening News, 12 Oct (Carrick on Shaw and Mainoo); Yorkshire Evening Post, 15 Oct (Leeds v Manchester United team news)",
    "Evening Standard, 12, 14 and 15 Oct (Chelsea, Manchester City and Arsenal team news); Hayters live, 13 Oct (Arteta on Saka); football.london, 15 Oct (predicted line-up)",
    "everton.news, 15 Oct, and GoodisonNews, 12 Oct (Mykolenko); Everything Sunderland AFC, 15 Oct, and Fantasy Football Scout, 14 Oct (Brobbey, Le Bris)",
    "Fantasy Football Scout, 14 Oct (Hurzeler, Rose, Le Bris and Sage at their European press conferences); Birmingham Live, 13 Oct (Emery); Nottingham Post, 13 Oct",
    "Fantasy Football Scout, gameweek 6 early team news and Thursday's live injury updates (8 Oct) and Friday's live injury updates (9 Oct, read before the afternoon pressers)",
    "Official Fantasy Premier League and FPL Draft feeds, pulled 9 Oct 10:32Z",
    "Official Fantasy Premier League and FPL Draft feeds, pulled 2 Oct 07:25Z and again 2 Oct 13:26Z (nothing a decision rests on moved)",
    "Fantasy Football Scout, 2 Oct 11:45Z (international-break injury bulletin: Mykolenko); Sunderland Echo, 2 Oct 11:00Z (Brobbey); Read Newcastle, 2 Oct (Hall); premierleague.com, 2 Oct (monthly awards; Second Chance League); OddsPortal re-read at 2 Oct 13:45Z",
    "OddsPortal average match prices for gameweeks 6 and 7, read 2 Oct 07:25Z (live scrape; gameweek 6 read twice and matched)",
    "Premier Injuries injury table, read 2 Oct (an aggregator; each entry quotes its own dated report)",
    "Evening Standard, 2 Oct, on João Pedro seeing a specialist, on Havertz and on Mainoo's withdrawal",
    "Roundtable via Yahoo, 29 Sep, on João Pedro's knee (speculation)",
    "premierleague.com, 28 Sep, carrying Alonso's pre-break target for João Pedro",
    "Man City News, 1 Oct, on Semenyo (a fan site)",
    "Ghana FA president Kurt Okraku on Semenyo, quoted 24 Sep",
    "Sunderland Echo, 27 Sep, and Football Insider, 2 Oct, on Brobbey",
    "Rotowire, 22 Sep, carrying Lampard on van Ewijk",
    "Sussex Express, 28 Sep, on Dunk",
    "The Times via ArsenalInsider, 27 Sep, and ReadArsenal, 2 Oct, on Havertz",
    "UNN and Sport Witness, 1 Oct, on Mykolenko leaving the Ukraine camp",
    "Hayters via Yahoo, 28 Sep, and Fantasy Football Scout, 30 Sep, on Konsa",
    "England match centre, Sports Illustrated and GiveMeSport, 29–30 Sep; VAVEL, 29 Sep and 1 Oct; United in Focus, 29 Sep; Fantasy Football Hub, 1 Oct (international minutes)",
    "premierleague.com, 1 Oct: The Scout's gameweek 6 wildcard squad, and the daily price-change page",
    "premierleague.com, 27 and 29 Sep: differentials by position, and the fixture ranking",
    "OneFPL, 26–27 Sep; RotoWire (Adam Zdroik), updated 1 Oct; Fantasy Football Scout, 26, 28, 29 and 30 Sep; Ingenuity Fantasy, 28 Sep; Fantasy Football Fix, 1 Oct (pundit opinion)",
    "allaboutfpl and Fantasy Football Scout gameweek 5 clean-sheet odds, 17 Sep (calibration anchors only)",
  ],
};

module.exports = INTEL;
