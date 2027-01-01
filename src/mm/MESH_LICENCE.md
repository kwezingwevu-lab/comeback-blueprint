# Licence of the muscle-map mesh (mm_data.js)

## What the file is

`mm_data.js` is a 3D figure of the human body made from the **Z-Anatomy atlas** (github.com/Z-Anatomy/Models-of-human-anatomy, commit
eac6a02, read on 29 Dec 2026), which itself is derived from BodyParts3D. It replaced the figure made straight from BodyParts3D releases 3.0 and
4.0 on 29 Dec 2026; no mesh of that figure is left in it. It is made by `tools/anatomy/build_map.py`, and anyone can make it again.

## What was changed

Chosen muscles and the atlas's body surface only. The sheet of the latissimus dorsi over the lower back and the sheet of the external oblique
over the abs were cut away, so the erector muscles and rectus abdominis show. The body surface was joined into one, closed at the eyes, nose and
groin, smoothed, and drawn in under the muscles everywhere but at the head, hands and feet. Everything was simplified (fewer triangles), parts
that cannot be seen were dropped, the left half was kept and is mirrored by the app, and the shapes were regrouped into 16 groups, scaled to a
figure 2 units tall and packed into one file, with shading values computed from the shapes.

## The licence

The file is adapted from the atlas and is shared under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**,
creativecommons.org/licenses/by-sa/4.0. Anyone may use, change and share it with the credit below, and must share changed versions under the same
licence. It is given as is, without warranty.

## The terms, as read

The atlas's `License.txt` states no terms itself and names one document, "Z-LICENSE", for all of them. The repository files here do not hold that document. Read on 29 Dec 2026 from the document itself (export of the Google document named by `License.txt`). The credit lines below match it. Earlier the same day it had been read only through a page reader that quotes and condenses:

- "All the code and content shared by 'Z-Anatomy' is under CC-BY-SA 4.0" "(Before 2027) or CC-BY-NC-SA 4.0 license (From 2027)."
- "the integration of (a part of) the model inside an app made to read it requires sharing the modified model" "and the code of this app."
- "Derivative works must be shared under CC-BY-SA 4.0."
- "Attribution: You must credit the authors and provide a link to the license."
- Credits it lists for the human models: "BodyParts3D" – The Database Center for Life Science – CC-BY 4.0; "Z-Anatomy" – CC-BY-SA 4.0; "3D Models &
  Anatomy (Human): Kousaku Okubo, Gauthier Kervyn". It lists other sources for the white matter, cranial nerves, inner ear and kidney; none of those
  parts is used here.

The copy used was taken before 2027. Do not make this file again from a later release of the atlas without reading the terms again.

This file is about the shapes only. It does not state or change a licence for the app's code; the owner's decision of 29 Dec 2026 on that is
recorded separately.

## The credit (carried in the file's `credit` field and shown by the app)

It is kept in `tools/anatomy/groups.json` (`map.credit`) and written into the data by the build script:

"Z-Anatomy" – CC-BY-SA 4.0. 3D Models & Anatomy (Human): Kousaku Okubo, Gauthier Kervyn. "BodyParts3D" – The Database Center for Life Science –
CC-BY 4.0. Then the list of changes.

## The notice the app shows under the credit

build.py reads the lines between the two markers below and writes them, with the `credit` field of the mesh data, into the built app (both
`dist/ComebackBlueprint.html` and `dist/artifact.html`), where Track › Regions shows them as plain text under "How the body counts". Addresses are
written out without a scheme and are never links (house rule: no hyperlinks).

<!-- app-notice -->
Licences: the figure is shared under Creative Commons Attribution-ShareAlike 4.0 International (creativecommons.org/licenses/by-sa/4.0); BodyParts3D, which it builds on, is under Creative Commons Attribution 4.0 International (creativecommons.org/licenses/by/4.0).
The mesh is provided as is, without warranty.
Anyone may use, change and share the figure with this credit, under the same licence.
<!-- /app-notice -->
