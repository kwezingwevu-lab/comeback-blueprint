# Muscle shapes from the Z-Anatomy atlas

Real muscle bodies, taken from the atlas by script. Stage 2 (29 Dec 2026) built them into the app's 3D body map with `build_map.py`; `extract.py` and `render.py` (stage 1) make the stand-alone muscle pack.

## Make the inputs again (keep them outside the git worktree)
1. `git clone --depth 1 https://github.com/Z-Anatomy/Models-of-human-anatomy ATLAS` (read at commit eac6a02), then `unzip ATLAS/Z-Anatomy.zip -d ZIP`. The atlas is `ZIP/Z-Anatomy/Startup.blend`, 307 MB.
2. `python3.11 -m venv BPY && BPY/bin/pip install bpy` (used here: Blender 5.0.1).

## Build the app's body map
- About three minutes: `BPY/bin/python -I tools/anatomy/build_map.py ZIP/Z-Anatomy/Startup.blend --out src/mm/mm_data.js`, then `python3 build.py`. Same input gives the same bytes (checked with two runs).
- `groups.json`, `map`, holds every choice: the extra neutral muscles, which skin regions stay true, the lines the two sheets are cut along, the midline strips, the darkest shading allowed and the credit. Muscle names, map keys and detail weights come from the list above it.
- How it works: the left half of each muscle; the atlas's skin joined into one closed surface, true at the head, hands and feet and drawn in 3.5 mm under the muscles elsewhere, so no gap shows; the lats' sheet over the lower back and the oblique's sheet over the abs left out, so the erectors and rectus abdominis show; faces no level camera can see dropped; the triangles spent by visible area and weight; normals taken from the full-detail shapes; shading by ray casting.
- Result: 17,127 vertices, 30,356 triangles a half (60,589 on screen, 58,144 before), 495 KB (525 KB before).

## Run the stage 1 pack
- Extract, about 4 seconds: `BPY/bin/python -I tools/anatomy/extract.py ZIP/Z-Anatomy/Startup.blend --out OUT --tris 40000` (`--mirror` packs the left half only).
- Picture, about 15 seconds: `BPY/bin/python -I tools/anatomy/render.py OUT/muscles_40k.json OUT/proof.png front,side,back`
- `groups.json` maps each atlas muscle to the app's groups and sets its share of the triangles. Same input gives the same bytes (checked twice).

## What the atlas holds
- Metres, z up, front is -y, the body's left is +x. Heel 0.011, crown of the skull 1.705: 1.694 m tall. The right side mirrors the left to under 0.001 mm.
- `NAME.l` and `NAME.r` are the bodies. `.ol .or .el .er` (and `.o1l`, `.e2r`) are origin and insertion patches on the bones, `.j .i` label lines, `.t .s .st` text, `.g` group parents. Only exact `NAME.l/.r` meshes are taken.
- The names of the upper and lower trapezius are swapped in the file ("Ascending part" is the neck part). `groups.json` maps them by where they are.
- The lats' lumbar sheet covers the erectors and the oblique's sheet covers the abs, so `groups.json` cuts both sheets along a line (`split`), as the present map does.

## Pack
`NAME.bin`: uint16 positions x3 for every vertex (`pmin + q * pscale`, metres, y up, front +z), then uint16 indices that start at 0 for each muscle. `NAME.json`: per muscle `atlas, part, side, group, regions, mesh, v0, nv, i0, ni`. Normals are not stored.

## INTEGRATION DESIGN (stage 1's plan; the body map below was built as planned, data only)
**What the body map expects.** One object, `window.MM_DATA`, `v:1`: `n`, `t`, `mirror:true` (half a body, x from 0 up; the module reflects it and welds the midline), `groups:[{id,key,name}]`, `q:{pmin,pscale}`, and base64 `pos` (uint16 x3), `nrm` (int8 x3), `gid` (uint8 group id a vertex), `ao` (uint8 shading), `idx` (uint16, or uint32 with `idx32`), `credit`. y up, front +z, 2 units tall, centred on 0. `build.py` inlines it as `#mm-data`; `gmMeshData()` parses it at the first mount.
**Picking and colour.** A tap casts a ray through a grid of triangles and returns the group key of the hit; colour is one tint a group (`gid`). `GM_GROUPS[].mesh` in `app_full.js` ties map keys to the ten rows. The pack's `mesh` field already uses those keys.
**Data only, or a module change?** Data only. Pack the left half, add normals, an occlusion value and `gid` for each vertex, scale to 2 units, write MM_DATA. Lighting or picking single muscles (say one vastus) would need more group ids and a change to `GM_GROUPS`, not to the module, which takes up to 96 groups.
**Inside or instead of the present body?** Instead of its muscles. The two bodies share an ancestor but not proportions: the best straight fit of six groups (x 1.147, y 1.132, z 1.046; y offset -0.960) still leaves up to 0.063 units, about 5 cm, so new muscles on the old bones would show gaps. The pack has no head, hands, feet, knees, front of the neck or midline strip. Stage 2 should take those from the same atlas ("1: Skeletal system", "9: Regions of human body") as the neutral `body` group.
**Size.** Estimate at the 40k budget: 20,291 half triangles and 10,296 vertices with normals, gid and ao come to about 314 KB of base64; a neutral body as heavy as today's adds about 180 KB; together about 495 KB against 525 KB now.
**Tests that would move.** GMR1 (parsed once, at the first mount), GMB12 (inlined mesh equals the source) and GMS3 (the exact list of map keys) hold if the keys stay. GMB8 pins the two licence names and addresses in the credit, so it changes with the licence. GMR2 (a tap on the front and back of the thigh), GMR3 and GMB4 (which way a group faces) and `gmTapW` in `qa/webkit.js` read real geometry: rerun them and expect to re-aim, not to rewrite. `MESH_LICENCE.md` and the notice `build.py` reads from it must change in the same commit.
**On a phone.** About 61,000 triangles after mirroring against 58,000 now, drawn the same way with the same 20 bytes a vertex: no real change expected at 40k. 80k would double the triangles and add about 310 KB. Not measured on a device.
**The 3D exercise figure** (`src/demo/ex3d.js`). A skinned body of 21,804 vertices and 19 joints (pelvis, chest, head; thigh, shin, foot, upper arm, four forearm parts and grip a side), bent on the processor, 1.82 m tall, with one clip a movement. Attaching these muscles means: (1) fit the atlas to that body's rest pose, limb by limb, (2) give each vertex joint weights, for instance copied from the nearest skin points, (3) write them in the rig's format for each of the four rigs, (4) redo the core mesh, since every clip lists muscle faces by triangle number. Muscles crossing the hip, knee and shoulder would pinch without hand correction. That is a project of its own, with a real risk of looking worse than the skin. The cheaper gain: use the atlas shapes, laid over the skin in the rest pose, to bake muscle relief into the figure's picture.
**Z-Biomechanics.7z** (listed and unpacked with `cmake -E tar`): one 138 MB `Startup.blend` with the skeleton, muscle attachment patches, a 237-bone armature and 22 actions (walk, jog, jumps, push and pull a heavy box, range of motion). It has no muscle bodies, no vertex weights and no gym lifts, so it does not help the figure. Its attachment points could later drive a muscle's line of pull.
