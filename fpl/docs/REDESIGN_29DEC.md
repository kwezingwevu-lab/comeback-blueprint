# Look and feel, 29 December 2026

Branch `claude/project-thread-8wy1i4`, cut from `claude/project-thread-bu56wk` at c9036ab (v110, the
GW17 evening block). This file is the hand-over for that branch. `HANDOVER.md` belongs to the
gameweek owner and is not touched here.

## The ask

Two messages from Kwezi on 29 December:

- "Update ui and ux and overall look and feel to be more modern"
- "Make it intuitively and logically understandable at a very first immediate glance"

The second leads the design: the first screen has to say what to do, by when, and whether the data
can be trusted, before anything is read closely.

## What changed

One source file, `src/ui.jsx`, and the three files `node build.cjs` generates from it (`app/`,
`dist/index.html`, `dist/sw.js`). No data, engine, calculation, recommendation, wording or version
change. The icons and the manifest are byte-identical, because no colour token moved.

1. **Header.** The title has the top line to itself beside the two buttons. The status moved out of
   the title block to a full-width second line, and each item on it is a chip: the gameweek on
   green, the lock time, the data age in its own tone, the mode. Before, the same four facts ran
   together as one grey sentence under the title.
2. **Tabs.** The strip keeps its geometry (nine across at 390, icons only at 380 and under, sticky
   under the status band). The boxes around the eight closed tabs are gone; the open tab is the
   only one drawn, on the raised surface with a mint outline, so "where am I" is one shape.
3. **The instruction.** The landing line is 21px at weight 800. The step tiles under it are filled
   panels, and their small headings carry the game: blue for Classic, purple for Draft.
4. **Sections.** A closed section is one clean row (52px) with no second rule under it; the rule
   appears when it opens. Draft sections wear the purple tag, so the two games are told apart
   down the whole page by the same two colours as the landing.
5. **Numbers.** Values in key and value rows are semibold with tabular figures; long values wrap
   instead of pushing the row wider.
6. **Shape and rhythm.** Radii moved to one scale (9 tags, 10 small buttons, 12 buttons, inputs and
   notes, 14 panels, 16 sections and menus, 20 the landing card, 22 round buttons). Icons are a
   little larger (20 in tabs, 19 in round buttons, 18 in section rows). Menu rows are 48px.

## What was left alone, and why

The suites pin a good deal of the look. Each of these was considered and dropped because a named
check forbids it, not for taste.

| Idea | Why not here |
|---|---|
| New palette, or a light theme | `qa/visual.cjs` fixes the 21 tokens on `.mc-root` and every contrast pairing; `qa/browser.py` holds a recorded luminance histogram per tab. The icons and manifest are also generated from the tokens. |
| Bottom tab bar | `qa/ios.cjs` requires the tab strip sticky under the status band, and section jumps to land below it. |
| Card shadows, gradients, blur, a highlight line on sections | E-235: each of these broke the iPhone suite on GitHub once already. |
| A bright filled primary button | Moves the `qa/browser.py` luminance grid past its maximum. |
| Heavier or wider tab labels | "Review" has about 2.4px to spare at 390. |
| Extra classes on rows, panels, notes and tags | The component suite matches those class strings exactly. |
| New words on the landing | The landing is capped at four panels and 110 words. |

Any of the first four is a fair next step. Each needs a machine with a real browser to re-record
the `qa/browser.py` baseline and, for the tab bar, a reworked iPhone test. That is a decision for
Kwezi, not a quiet change.

## How it was checked

On the build machine (no browser can be installed there):

- `node build.cjs` reproduces the committed `app/` and `dist/` byte for byte.
- `qa/visual.cjs` 57 of 57 — contrast for every token pairing in use, the type floor, every touch
  target floor, nine tabs fitting at 390 and at 380 and under, the header contract.
- `qa/components.cjs` 832 of 832, `qa/mc_render.cjs` 73 of 73, `qa/mc_separation.cjs` 51 of 51.
- The data and engine suites, unchanged by this work, run to confirm nothing leaked: tdz clean on
  sources and built app, privacy 25, no_frozen 6, validate_live 162, waiver_log 10, prices 12,
  parity 51, bake 71, export_hash 36, unit_engine 286, mc_data 27, mc_maths 19, mc_projections 15,
  mc_rules 48, mc_property 12, mc_simulation 22, mc_optimisers 215.
- Approximate pictures of all nine tabs before and after, drawn without a browser (server render to
  static HTML, then a PDF engine). Good for composition, not proof of what Safari paints.

On GitHub, in real Chromium and WebKit: see "Real-browser results" below.

`qa/verify.sh` is red on this branch with six `live-…` lines (prices, ownership, deadline, next
event, entry points, finished gameweek count). The same six are red on the untouched c9036ab: the
committed block is GW17 and the live game is on GW18. They clear when the GW18 block lands. Because
`gate.yml` stops at that step, it never reaches its browser suites on this branch. A temporary
workflow, `.github/workflows/fpl-redesign-preview.yml`, ran those suites on their own for this
branch, beside the commit it started from. It did its job and was removed again, so this branch
adds no workflow. It is in commit ff62c43 if a later layout change needs the same proof before the
gate can give it: `git checkout ff62c43 -- .github/workflows/fpl-redesign-preview.yml`.

## Real-browser results

From the two `fpl-redesign-preview` runs of 29 December, on commits 3dd19b7 and ff62c43 (the same
app files), which ran the redesign beside the untouched c9036ab on GitHub's runners, in Chromium
and in WebKit with the iPhone 17, 17 Pro and 17 Pro Max profiles. Both runs gave the same totals:

| Suite | Redesign | c9036ab |
|---|---|---|
| smoke (Chromium) | 101 of 101 | 101 of 101 |
| smoke_wk | 53 of 55 | 53 of 55 |
| realistic | 8 of 8 | 8 of 8 |
| buttons | 10 of 10 | 10 of 10 |
| webkit (Safari engine) | 59 of 59 | 59 of 59 |
| ios (iPhone 17 profiles) | 78 of 78 | 78 of 78 |
| browser.py (390x844 render) | 185 of 185 | 185 of 185 |

The two red lines in `smoke_wk` are the same two on both sides and are live-data lines, not layout:
`deadline-equals-events-is-next` and `draft-ids-differ-from-classic-and-the-count-reconciles-live`.
Both compare the committed GW17 block with the live game and clear with the GW18 block.

`qa/browser.py` passed against the baseline already recorded in it, so the baseline was not
re-recorded. The largest moves on the redesign: luminance grid mean 5.63 against a tolerance of 40
and maximum 33.6 against 90 (the Command tab, where the header grew a line); histogram 3.51 points
against 4.5. The untouched c9036ab reads 3.54 on the same histogram check, so that margin was
already thin before this work and is not the redesign's doing. It is worth the gameweek owner's
eye when the GW18 block lands.

What the screenshots show on the iPhone 17 Pro profile: the header is about 50 CSS pixels taller
(a larger title and two rows of chips) and the instruction and its tiles are set larger, so the
first screen holds the instruction, both game steps and the chip plan, and the "Bank and free
transfers" and "Second opinion" rows now start below the fold. That is the trade made for the
first glance; it is one line of CSS each way if Kwezi wants it tighter.

## Merging with the GW18 branch

The GW18 work rebuilds `app/` and `dist/` with new data, so those three generated files will
conflict with this branch. Resolve by taking either side for the generated files, keeping both
sides' changes in `src/`, and running `node build.cjs`; the build is the source of truth for
generated files. `src/ui.jsx` conflicts only if the GW18 work edits the base stylesheet block or
the header component.

## Not done

- No merge, and the live page was not updated. Both are Kwezi's.
- Not seen on a physical iPhone. Safe-area insets and the installed-app display mode are always
  zero in the test browsers.
- No kit zip.
