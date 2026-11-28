# TFDL_hq reference photos

Reuses the photos and licences listed in `../../TFDL/refs/SOURCES.md`
(ref1-ref4 committed there, vo1 view-only). Comparison renders in
`../renders/cmp_*.jpg` pair a render with those photos.

Extra full-resolution copies, used only by `tools/trace_north.py` and kept in
`refs/dl/` (gitignored, re-download to reproduce the trace):

| File | Source | Author | License |
|------|--------|--------|---------|
| dl/ref1_big.jpg | https://commons.wikimedia.org/wiki/File:Taylor_Family_Digital_Library_-_University_of_Calgary_-_DSC00189.JPG (3840 px thumbnail) | Daderot | CC0 |
| dl/ref4_big.jpg | https://www.flickr.com/photos/oclcpar/4352164244 (1024 px "b" size) | OCLC Research (Günter Waibel) | CC BY 2.0 |

The north-face panel pattern in build.py (`NORTH_ROWS`) is derived from ref1
(CC0). ref4 was only looked at (rectified) to judge the long-face style; no
photo pixels are baked into the model. The two textures in the GLB are
generated procedurally by build.py.

Searched Commons (category "Taylor Family Digital Library" and related
searches); the other hits were interiors or other buildings.

Footprint: OpenStreetMap way/539331376, (c) OpenStreetMap contributors, ODbL.
