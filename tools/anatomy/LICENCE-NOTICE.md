# Licence of the muscle mesh data

**What is covered.** `out/muscles_*.bin` and `.json`, `src/mm/mm_data.js`, and any mesh or picture made from them, are adapted from the Z-Anatomy atlas and are shared under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**, creativecommons.org/licenses/by-sa/4.0. Anyone may use, change and share them with the credit below and under the same licence. They are provided as is, without warranty.

**The app's code.** This file does not license it. The atlas's authors ask an app that includes their shapes to share its code on the same terms (see below). The owner was asked on 29 Dec 2026 and chose to build the shapes in on those terms; that decision is recorded separately, not here.

**The credit to show** (kept in `groups.json`, `map.credit`; `build_map.py` writes it into the data and the app shows it on Track, Regions)
- "Z-Anatomy" – CC-BY-SA 4.0. 3D Models & Anatomy (Human): Kousaku Okubo, Gauthier Kervyn.
- "BodyParts3D" – The Database Center for Life Science – CC-BY 4.0
- The changes made for this app. The full list is in `src/mm/MESH_LICENCE.md`.

**Where this comes from (read on 29 Dec 2026)**
- The repository's `Readme.md`: "It includes models derived from 'BodyParts3D' and definitions that heavily rely on Wikipedia. It was made by Gauthier Kervyn (design, 3D, anatomy) and Marcin Zielinski (Python script)."
- The repository's `License.txt` states no terms itself: "Licensing terms, authorship and credits for all Z-Anatomy repositories (human model, animal models, application) are maintained in a single reference document: Z-LICENSE", a Google document it links to.
- That document was read twice on 29 Dec 2026 through a page reader that quotes and condenses, and later the same day from the document itself. The credit lines already in this file match it. The atlas `License.txt` in the source repository still holds no terms of its own.
- An earlier brief named BodyParts3D's licence as CC BY-SA 2.1 Japan; the document says CC-BY 4.0. BodyParts3D release 3.0 was under the first and release 4.0 is under the second.

**What the document says about apps and dates, as quoted by the reader**
1. "the integration of (a part of) the model inside an app made to read it requires sharing the modified model" "and the code of this app." "Exported pictures and videos are also derivative works)."
2. "All the code and content shared by 'Z-Anatomy' is under CC-BY-SA 4.0" "(Before 2027) or CC-BY-NC-SA 4.0 license (From 2027)." This copy was taken on 29 Dec 2026, at commit eac6a02. Do not refresh it from a later release without reading the terms again.
3. Some other parts of the atlas (inner ear, kidney, brain, cranial nerves) carry their own credits, two of them non-commercial. None of them is used here.
