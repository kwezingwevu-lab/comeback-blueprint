# GW19 plan: solver results as they stood at 12:21 UTC, 29 Dec 2026 (work in progress, nothing here is a final pick)

Expected points from the app's own forecasts (eng/solver_in.json and eng/season_in.json, pulled 07:10 UTC 29 Dec, before GW18). Prices from the live feed at 12:00 UTC. Every plan arrives at GW24 with 5 free transfers unless the row says otherwise. GW18 figures for A and B are the GW18 thread's (56.43 with its two transfers, 55.51 standing still).

| Plan | Tonight | Haaland | File | GW18 | GW19-23 | GW24-27 | GW18-27 | Transfers GW20-23 | FT at GW24 |
|---|---|---|---|---|---|---|---|---|---|
| A | two transfers tonight, wildcard Fri | free | out/s1_hold.json | 56.43 | 307.86 | 259.44 | 623.73 | 0 | 5 |
| A | two transfers tonight, wildcard Fri | Haaland kept | out/r1_A_haal.json | 56.43 | 307.80 | 260.89 | 625.12 | 0 | 5 |
| A2 | as A but January transfers allowed (arrives GW24 with fewer than 5) | free | out/s2_free.json | 56.43 | 309.75 | 258.80 | 624.98 | 3 | 2 |
| B | no transfer tonight, wildcard Fri | free | out/s3_notonight.json | 55.51 | 310.80 | 258.66 | 624.97 | 2 | 5 |
| B | no transfer tonight, wildcard Fri | Haaland kept | out/r4_B_haal.json | 55.51 | 309.27 | 259.18 | 623.96 | 2 | 5 |
| C | wildcard tonight (GW18) | free | out/r2_C_wc18.json | 56.01 | 310.80 | 258.66 | 625.47 | 2 | 5 |
| C | wildcard tonight (GW18) | Haaland kept | out/r3_C_wc18_haal.json | 56.08 | 309.18 | 259.18 | 624.44 | 2 | 5 |

All seven totals sit within 1.7 points of each other over ten gameweeks; the solver tolerance alone is about 1.2. On these forecasts tonight's choice, Haaland or no Haaland, and holding all January are level.

## Candidate fifteen 1: no Haaland, fifteen starters (plan A, free)

| Pos | Player | Club | Cost | Kept or bought | GW19 | GW20 | GW21 | GW22 | GW23 |
|---|---|---|---|---|---|---|---|---|---|
| G | Trafford | LEE | 5.2 | kept at selling price | 4.6 | 3.6 | 4.3 | 4.0 | 4.6 |
| G | Kinsky | TOT | 4.5 | bought | 2.7 | 3.8 | 3.8 | 3.6 | 3.9 |
| D | Silva | BOU | 5.2 | kept at selling price | 4.9 | 3.9 | 6.2 | 4.6 | 6.0 |
| D | Gabriel | ARS | 8.4 | bought | 5.8 | 4.8 | 5.5 | 5.5 | 3.8 |
| D | Hill | BOU | 5.8 | kept at selling price | 4.7 | 3.8 | 5.9 | 4.5 | 5.7 |
| D | Muharemović | LEE | 5.4 | kept at selling price | 4.9 | 3.7 | 4.7 | 4.6 | 5.3 |
| D | Jacquet | LIV | 5.3 | bought | 5.0 | 4.2 | 4.9 | 3.7 | 4.8 |
| M | B.Fernandes | MUN | 11.7 | bought | 4.4 | 5.9 | 5.4 | 5.1 | 5.2 |
| M | Gibbs-White | NFO | 7.9 | kept at selling price | 5.7 | 5.5 | 4.2 | 4.9 | 4.7 |
| M | Tavernier | BOU | 6.7 | kept at selling price | 4.8 | 3.7 | 6.1 | 4.1 | 5.4 |
| M | Groß | BHA | 6.4 | bought | 5.4 | 4.5 | 4.6 | 4.6 | 4.8 |
| M | Gomez | BHA | 5.0 | kept at selling price | 4.1 | 3.6 | 3.7 | 3.7 | 3.8 |
| F | Isak | LIV | 9.1 | kept at selling price | 6.4 | 4.8 | 6.6 | 5.6 | 5.4 |
| F | Calvert-Lewin | LEE | 6.2 | kept at selling price | 4.8 | 4.3 | 4.1 | 5.3 | 5.6 |
| F | Barry | EVE | 5.7 | bought | 3.5 | 4.7 | 5.2 | 4.7 | 3.9 |

Budget 98.6, bank after the wildcard 0.1.

- GW19, 63.55: Trafford, Gabriel, Hill, Muharemović, Jacquet, Silva, Tavernier, Groß, Gibbs-White, Calvert-Lewin, Isak. Captain Isak. Bench: B.Fernandes, Gomez, Barry, Kinsky.
- GW20, 56.04: Kinsky, Gabriel, Hill, Jacquet, Silva, Groß, B.Fernandes, Gibbs-White, Barry, Calvert-Lewin, Isak. Captain B.Fernandes. Bench: Muharemović, Tavernier, Gomez, Trafford.
- GW21, 65.83: Trafford, Gabriel, Hill, Muharemović, Jacquet, Silva, Tavernier, Groß, B.Fernandes, Barry, Isak. Captain Isak. Bench: Gibbs-White, Calvert-Lewin, Gomez, Kinsky.
- GW22, 58.99: Trafford, Gabriel, Hill, Muharemović, Silva, Groß, B.Fernandes, Gibbs-White, Barry, Calvert-Lewin, Isak. Captain Isak. Bench: Tavernier, Jacquet, Gomez, Kinsky.
- GW23, 63.45: Trafford, Hill, Muharemović, Jacquet, Silva, Tavernier, Groß, B.Fernandes, Gibbs-White, Calvert-Lewin, Isak. Captain Silva. Bench: Barry, Gomez, Gabriel, Kinsky.

February transfers the solver plans (to be redone on fresh data): GW24 in De Cuyper, Haaland, Ahoka, out Jacquet, Isak, B.Fernandes.

## Candidate fifteen 2: Haaland kept, thin bench (plan A, Haaland locked)

| Pos | Player | Club | Cost | Kept or bought | GW19 | GW20 | GW21 | GW22 | GW23 |
|---|---|---|---|---|---|---|---|---|---|
| G | Trafford | LEE | 5.2 | kept at selling price | 4.6 | 3.6 | 4.3 | 4.0 | 4.6 |
| G | Balcombe | BRE | 4.0 | bought | 0.7 | 0.6 | 2.2 | 2.4 | 2.2 |
| D | Silva | BOU | 5.2 | kept at selling price | 4.9 | 3.9 | 6.2 | 4.6 | 6.0 |
| D | Hill | BOU | 5.8 | kept at selling price | 4.7 | 3.8 | 5.9 | 4.5 | 5.7 |
| D | Muharemović | LEE | 5.4 | kept at selling price | 4.9 | 3.7 | 4.7 | 4.6 | 5.3 |
| D | Jacquet | LIV | 5.3 | bought | 5.0 | 4.2 | 4.9 | 3.7 | 4.8 |
| D | Van Hecke | TOT | 5.1 | bought | 2.9 | 4.5 | 4.4 | 4.5 | 4.9 |
| M | Gibbs-White | NFO | 7.9 | kept at selling price | 5.7 | 5.5 | 4.2 | 4.9 | 4.7 |
| M | Tavernier | BOU | 6.7 | kept at selling price | 4.8 | 3.7 | 6.1 | 4.1 | 5.4 |
| M | Groß | BHA | 6.4 | bought | 5.4 | 4.5 | 4.6 | 4.6 | 4.8 |
| M | Ødegaard | ARS | 6.7 | kept at selling price | 5.3 | 4.3 | 4.5 | 4.8 | 3.8 |
| M | Ahoka | SUN | 4.4 | bought | 3.3 | 3.1 | 2.7 | 3.0 | 2.7 |
| F | Haaland | MCI | 15.7 | kept at selling price | 6.2 | 5.3 | 7.1 | 5.9 | 5.6 |
| F | Isak | LIV | 9.1 | kept at selling price | 6.4 | 4.8 | 6.6 | 5.6 | 5.4 |
| F | Barry | EVE | 5.7 | bought | 3.5 | 4.7 | 5.2 | 4.7 | 3.9 |

Budget 98.6, bank after the wildcard 0.0.

- GW19, 64.56: Trafford, Hill, Muharemović, Jacquet, Silva, Ødegaard, Tavernier, Groß, Gibbs-White, Isak, Haaland. Captain Isak. Bench: Barry, Ahoka, Van Hecke, Balcombe.
- GW20, 54.44: Trafford, Hill, Van Hecke, Jacquet, Silva, Ødegaard, Groß, Gibbs-White, Barry, Isak, Haaland. Captain Gibbs-White. Bench: Muharemović, Tavernier, Ahoka, Balcombe.
- GW21, 67.04: Trafford, Hill, Muharemović, Jacquet, Silva, Ødegaard, Tavernier, Groß, Barry, Isak, Haaland. Captain Haaland. Bench: Van Hecke, Gibbs-White, Ahoka, Balcombe.
- GW22, 58.58: Trafford, Hill, Van Hecke, Muharemović, Silva, Ødegaard, Groß, Gibbs-White, Barry, Isak, Haaland. Captain Haaland. Bench: Tavernier, Jacquet, Ahoka, Balcombe.
- GW23, 63.18: Trafford, Hill, Van Hecke, Muharemović, Jacquet, Silva, Tavernier, Groß, Gibbs-White, Isak, Haaland. Captain Silva. Bench: Barry, Ødegaard, Ahoka, Balcombe.

February transfers the solver plans (to be redone on fresh data): GW24 in De Cuyper, Calvert-Lewin, out Jacquet, Isak; GW25 in Gabriel, Hume, out Van Hecke, De Cuyper; GW27 in De Cuyper, out Gabriel.


## Added 14:50 SAST by Claude Code: the absence test

January (GW19-23, no transfer). "Jan sim" draws injuries (5% a week, three weeks on average) and late absences, with bench and vice covering; the last columns force that many absentees out of the fifteen every week.

| Fifteen | Jan sim | 0 out | 1 out | 2 out | 3 out |
|---|---|---|---|---|---|
| No Haaland, fifteen starters (h0_bw40_ms85) | 308.1 | 307.7 | 305.0 | 301.3 | 296.5 |
| No Haaland, candidate 1 (s1_hold) | 306.5 | 307.9 | 304.0 | 299.4 | 294.4 |
| **Haaland kept, candidate 2 (r1_A_haal), chosen** | 305.0 | 307.8 | 303.0 | 297.4 | 289.9 |
| Haaland kept, Gomez and Ajayi bench (h1_bw15_ms85) | 304.0 | 306.5 | 301.6 | 296.1 | 289.2 |
| Haaland kept, no Isak, deeper (h1_bw25_noisak) | 301.3 | 303.8 | 299.9 | 295.2 | 289.5 |

The search over one and two swaps ended on candidate 2 as the best fifteen with Haaland, from three starting points. February (exact solve, five free transfers): 260.9 for it, 259.4 to 260.5 for the best without him.
