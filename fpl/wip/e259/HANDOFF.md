# E-259 — work in progress, saved 21 Dec 2026

This folder is not part of the app and no suite reads it. It holds the parts of E-259 (every cup and head-to-head match, week by
week, in both games; CLAUDE.md N7) that lived outside the working tree when the session was paused at the manager's request. Remove
the folder when E-259 is committed in full on the session branch.

## Where E-259 stands

- **The tree** is the commit before this one on this branch, exactly as it stood on 19 Dec at 22:25Z (fix6 applied, nothing after).
- **Checked on that tree (19 Dec):** matchups 57/57, components 837/837. Gate8 ran from 21:43:25Z to 22:25:35Z: 38 steps green and
  5 red. verify.sh 30/36 and smoke_wk 53/57 were red on live drift (two prices, one ownership drift over the 1.5pp gate, the deadline
  moving to GW17, the entry's points and rank, and two flags, a suspension among them). webkit, ios and browser.py were red because
  they cannot launch in the cloud sandbox. Every suite E-259 touches was green.
- **Sweeps (19 Dec), each next gameweek from GW16 to GW38:**
  - matchups: 57/57 at GW16; 53/57 from GW17 on, the four reds being the known clock-shift artefacts (MU1 through the snapshot check,
    MU2 planted and failed feed, MU3 pre.json recompute).
  - MU-C0 to MU-C17: held at every week, and at GW22 and GW38 after the 5 Jan re-draft.
  - mc_separation: 62/62 at every week tried.
  - certainty: E-259's own checks pass at every week. The other reds come from the shifted plan, pre.json and second view.
- **Two faults found by the sweep (fix7a):**
  - A-MatchesPlan-renders-every-testid-it-owns goes red from GW35, when the Classic feed has no later rows.
  - A-MatchesDraft-renders-every-testid-it-owns goes red at every refresh after the re-draft, when the Draft horizon is GW38.
- **The seventh read:**
  - Its wording lens finished, and its verifier confirmed all four findings (fix7b below).
  - Its tests lens never ran: it stopped on the weekly usage limit. Run it on the fix6-to-fix7 diff before the ledger.

## Finish in this order (from fpl/)

1. **fix7a.** Run `python3 wip/e259/fix7a/batch_fix7a.py qa/components.cjs`. Each anchor is asserted once, and nothing is
   written on a miss.
   - It adds MU_LIVE and MU_PAST, the pipeline's own call with each game's horizon set one week before the next gameweek, so every
     planted match sits in the fixtures after.
   - It adds MU_VIEW_PAST as a fifth variant of the three match panels' every-part checks. Components goes from 837 to 840 checks.
   - Verified on a scratch copy at GW22 after the re-draft, and at GW38 after the re-draft with the Classic feed failed.
   - Not yet run at GW35 to GW37 without the re-draft, nor at GW16 in the full suite.
2. **fix7b, the seventh read's wording findings (all confirmed):**
   - (a) **MU-C17's comment** (components.cjs, about 4987 to 4989) claims too much is held by nothing. MU-C2's c2Held holds the Plan
     table's dash and why, and CE5 holds the Draft reveal's gate. Write instead: "the Draft table's dash and why, the Plan reveal's
     gate and the Now tab's reveal, Classic head and note held by nothing; and three of its four bites biting only because the tab
     threw". The counts gw0C, gw0D, planE and draftE come from the sound plant's view, which MU-C0 and MU-C1 hold to the plant,
     never from the state's own view.
   - (b) **MU-C17's detail** reads "the week's N Classic matches failed". It should read "the week's N chanced Classic matches
     failed".
   - (c) **Comments that still say every match without a chance prints a dash.** The dash prints only in the Plan and Draft tables.
     They are in src/ui.jsx at about 1402 to 1403 and 1456 to 1458, and in components.cjs at 750 and 1072. MU-C2's header at 4516
     and its assert name at 4617 say the same.
   - (d) **noChance** (src/ui.jsx, about 1459) prints certainty.cjs's "failed: <message>" as it stands. A why matching
     /^failed:|^time$/ should read "its chance could not be drawn in this build". Plant such a why in MU-C2 with a bite. Then run
     `node build.cjs` (app/, dist/ and the sw.js cache name change) and update the TEST line's cache name.
3. **Rerun and gate.**
   - Rerun components and matchups.
   - Sweep fix7a at GW35 to GW38, and at GW22 after the re-draft (harness below).
   - Run gate9 with `bash qa/run.sh`. Expect the same five reds; prove the live-drift ones against the base as before.
4. **Ledger.**
   - Fill `@@SWEEP6@@` in ledger/entry_fix6.txt.
   - Narrow the third bullet of entry_cause6.txt to say that MU-C17 held none of the gates it promised.
   - Add a seventh-read block: the four findings, the verifier's extras (point 2a), and its tests lens not run.
   - Add fix7a with its cause, fix and rule.
   - Extend ledger/mk_entry4.py for the seventh read and run it:
     `python3 mk_entry4.py <folder> <title file> <caught-add file> <tail file>`.
   - In entry_tail_v4.txt, set `@@MUC17SWEEP@@` to "MU-C0 to MU-C17 held at every next gameweek from GW16 to GW38, and at GW22
     and GW38 after the re-draft", and update the gate times and counts to gate9.
   - Append the result to ERRORS.md after E-258: one blank line between entries, and the file ending in one newline.
   - Title counts by read:
     - first: 13
     - second: 29 (4 of them in the first read's fixes)
     - third: 16
     - fourth: 6
     - fifth: 11
     - sixth: 11
     - seventh: 4 from the wording lens, plus the verifier's extras; its tests lens did not run
   - Fill ledger/retest_v4.md (`@@N6@@` = eleven, `@@SIXTH@@`, the seventh read, gate9) and append it to retests/RETEST_v110.md.
     No version bump.
5. **Finish.**
   - Rerun privacy, no_frozen and unit_engine after the doc edits.
   - Commit in the K1 form, push to the session branch, and delete this folder in that commit.

## The scripts in harness/ and fix7a/

- Each generator writes a copy of one suite with its clock moved to the next gameweek `SHIFT_G`:
  - harness/verify-tests/mkshift_suite.cjs: matchups
  - harness/sweep6c/mk_comp.cjs and fix7a/mk_comp.cjs: components, matches only with `MU_ONLY=1`; the fix7a copy takes `SRC=` the
    components file to shift
  - harness/sweep_cs/mk.cjs: certainty and mc_separation
- `RD_NULL=1` plants the state after the 5 Jan re-draft (fix7a/mk_rd.cjs, harness/probe_later/mk.cjs). `FEED_FAIL=1` fails the shipped
  Classic half.
- The old scratch folder is written `<SCRATCH>` in the JavaScript and read from `$SCRATCH` in run.sh. Point both at a working folder,
  with verify-tests/shift.cjs copied to `<SCRATCH>/sweep6c/prev/shift.cjs`.
- In the post-re-draft probes, components lines about 2254 and 2286 need stand-ins (the known unguarded re-draft reads, E-260).

## Open after E-259 (E-260, before the 5 Jan re-draft)

- Re-draft-null guards in components (D3, about 2254, and the moved(...) line, about 2286), in export_hash and in bake A7.
- The four certainty checks that go red when the clock is shifted, and the forecast's raw why and part-size.
- The priced armband-for-matches option (N7 says it is not offered yet).
