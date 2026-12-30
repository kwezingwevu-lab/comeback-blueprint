# qa/v21-bench — helpers of the 29 Dec 2026 round (not part of `qa/run.sh`)

Written on the Claude Duet machine; the paths inside point at `/home/user/work/w29/...` and need changing to run elsewhere.

- `audit.js`: phone-width contact sheets of whole views on a mocked date.
- `d3shot.js`: a shot of the 3D demo card per exercise (a seed whose last line is `window.__CB_3D_FULL=1;` forces the studio picture on a software renderer).
- `sec.sh`, `multi.sh`, `sec2.py`: run one section, or a list, of `qa/qa_full.js` on a build (`sec2.py` carries the shared helpers that `sec.sh` drops).
- `plan_dump.js`: weekly sets per muscle group and region, and every exercise of every day, as the engine computes them on a date.
- `thickness_table.md`: the set changes of the thickness focus, made by running the engine (LEDGER 57).
- `review_v21.md`: the independent review of the new look, with measured values.
- `helpers_common_rules.md`: the rules every helper of this round worked under.
- `anat_probe.py`: lists Z-Anatomy's `Startup.blend` through Blender's `bpy` module (IMPROVEMENTS K99).
- `homefig.js <folder>`: the seven new home figures at four moments each. `view.js <date> <jobs.json>`: run a line of page code, then a picture of one element. Both run in Claude Code as they are.
- `review_v21_1.md`: the second reading of v21.1.
