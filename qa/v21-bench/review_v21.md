# v21 review, 29 Dec 2026

**Verdict: ready once P1 is fixed; fix 2 to 5 in the same pass.** No text failed 4.5:1 in any view or Track pane at 390 (seeded, folds open), or in six views at 375. Nothing overflows at either width.

All CSS below was injected together and re-shot (`fix2_*.png`, `fix_demo.png`), except the select height in 5 and the thumb in 11; item 10 was tried in a slightly different form. The tried version is `shots_rev/fix.css`. Shots are in `shots_rev/` unless noted. No test section was run on it.

## P1
**1. Fields lost their edge.** `.cell`, `.field input/select`, `.sel`, `.chk`. v21 took the field fill from 1.23:1 to 1.07:1 against the card (1.36 to 1.04 on the page). The outline is 1.39:1 and the empty tick box 1.74:1; controls need 3:1. The set grid is the most used control. `S1.png`, `S5.png`
```css
.cell,.field input,.field select,select.sel,.coach-in textarea,.ai-log textarea,#aiMeal textarea,.rw-f select,.rw-f input,.chk:not(.on){border-color:#5F6C87}
```
This gives 3.3:1 on a card and 3.7:1 on the page. Check that the gold focus border still wins.

## P2
**2. Demo card jumps on a mistake.** Tapping "Knees cave in" takes the card from 698 to 677 px, so the mistake buttons rise 21 px under the thumb. `D1.png`. Fixed in 3 (698 and 698).

**3. Demo controls: order and colour.** The slider ends 128 px above Pause/Slow, with three lines of text between. The gold cue "Pause · 1 s" sits above a gold "Pause" button, one word with two meanings. When Slow is on, it looks identical to Play. `D2.png`
```css
.demo-b:not([hidden]){display:flex;flex-direction:column}
.demo-ctl{order:1;margin-top:4px}
.demo-cue{order:2;min-height:20px;margin:12px 0 4px}
.demo-work{order:3;min-height:42px}
.demo-note{order:4}.demo-fx,.demo-gap{order:5}.demo-hint{order:6}
.demo-btn[data-dc="play"],.demo-btn[data-dc="step"]{color:var(--text);border-color:var(--line);background:var(--panel-3)}
```
Check that long cues do not wrap at 20 px. CSS order leaves focus order behind, so move `.demo-ctl` after `.demo-seek` in the markup too. In `demoPhase`, show "Hold" where the cue is exactly "Pause".

**4. Two note styles side by side.** `.note` has the left edge; `.verdict`, `.lastt`, tier labels and the inline Events boxes keep full tinted outlines. Worst on Numbers, Lift and Events. `S5.png`, `shots_int/numbers_s1.png`
```css
.verdict.ok,.verdict.warn,.lastt,.supp-tier.t1 .st-label,.supp-tier.t2 .st-label,.supp-tier.t3 .st-label{border:0;border-left:3px solid;border-radius:var(--r-sm)}
.verdict.ok,.supp-tier.t1 .st-label{border-left-color:rgba(66,215,125,.7)}
.verdict.warn{border-left-color:rgba(247,96,96,.8)}
.lastt,.supp-tier.t2 .st-label{border-left-color:rgba(255,197,61,.75)}
.supp-tier.t3 .st-label{border-left-color:rgba(63,216,200,.7)}
#raceCal div[style*="border:1px solid rgba"]{border-color:transparent!important}
```

**5. Targets under 44 px** (all older than v21): Fill 36, roadmap switch 36, segments, Track tabs and row delete 40, rest-timer buttons 40, Undo 36, three selects/inputs 42, header boxes 34, tick 42 wide.
```css
.seg button,.track-tabs button,.lastt .btn,.log-row .del,#restTimer button,#toast .undo,select.sel,.field select{min-height:44px}
.log-row .del,#restTimer #restEnd{min-width:44px;width:44px}
```
The tick column has no room for more width. Header boxes need a `::after` hit area.

**6. Static panels painted as buttons.** Event cards and "Baseline tapes" use `--panel-3`, now the button fill. `shots_int/run_s2.png`, `home_s2.png`
```css
#raceCal div[style*="background:var(--panel-3)"],#milestoneCard div[style*="background:var(--panel-3)"]{background:var(--ink-2)!important}
```

**7. 11 px text the layer missed:** `.supp-ev` (whole italic sentences), `.mp-macros`, shop names, `.dose` captions, chart hint.
```css
.supp-ev,.chart-read .hint,.mp-macros,.pt-n small,.dose .dv small{font-size:12.5px}
```

**8. Demo hint** is 11.5 px and says two things. At 13 px the present text wraps to three lines, so cut `DEMO_HINT3` to "Drag to turn. Double-tap to zoom in or out." and set `.demo-hint{font-size:13px;color:var(--text-2)}`. Keep "The written cue is the rule" in the how-to fold.

## P3
**9. Fold arrows sit 3.1 px above centre** on nearly every fold (older). `.tool-h .chev{display:grid;place-items:center}.tool-h .chev svg{display:block}`

**10. Track log row:** date 46, weight 44, Log 47.5 px high, tops uneven (older). `.quick .field input,.quick .field select,.quick>.btn{height:46px;min-height:46px}.quick>.btn{padding-block:0}`

**11. Two sliders, two looks:** Regions has a white 28 px thumb, the demo a gold 22 px one. `S4.png`. Use one; 28 px suits a moving thumb: `.demo-seek::-webkit-slider-thumb{width:28px;height:28px;margin-top:-12px}`

**12. Slider speaks a raw 0 to 1000.** No `aria-valuetext`. Set it to the cue text when the phase changes, not on each 100 ms tick.

**13. Two equal cyan buttons** on Lift's run card ("Log this run", "Save the pace check"). On a time-trial day make the first `.btn-ghost`. `shots_int/lift_s1.png`

**14. The goal race wears the danger colour** in Roadmap's `.note.red` "Next milestone". Use `.note.cyan`. `F4.png`

**15. Emoji beside line icons:** lightning, flag, camera, bed. Swap for `ICON` glyphs when next in that code.

## Demo states
- Loading: good; the drawn figure holds the place and mistakes are visibly disabled.
- Failed: honest and the height holds (698), but the note floats in a 135 px gap. Acceptable.
- Zoomed: clean and useful (`demo_zoom.png`), with no on-screen way out except the hint.
- Slider hit area: 298 x 44, correct.

## Keep
1. Flat primary button against quiet secondaries: Home's next step is found at once.
2. Prose out of mono, at 13.5 to 14.5 px in `--read`.
3. Coloured run bars and neutral card titles.

## Lost from BEFORE
- The visible field fill (item 1).
- Some compactness: Fuel 21,142 to 22,641 px (+7%), Events +4%, Lift and Home +2%. Guide is 4% shorter. Fair price for legibility; add no more.

## Not covered
Safari, the real keyboard, saved photos, AI controls and SVG text contrast. At 375 the Track date clips to "12/29/202" in Chromium, before and after alike; iOS writes dates differently, so check it on the phone.
