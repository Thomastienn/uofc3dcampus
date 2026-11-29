# ENB reference pack

Engineering Block B, Schulich School of Engineering, University of Calgary. One of the original
precast blocks (A-D built 1964-68; the 1966 archive photo shows its concrete panels going on).
Its east face is now clad in grey metal rainscreen panels with full-height green glass slots.
It sits on the east side of the complex: Block C (ENC) wraps its W side and the W part of its
N side, Block A (ENA) abuts its S side east of x -5.5, Block G (ENG) touches its SW corner.

Marks: **[seen]** in a listed photo (ref = committable, vo = view-only), **[plan]** from
`plans/`, **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493216
(51.0806847, -114.1314659). z 0 = floor 01.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ../refs/ref1_kv_e.jpg | CC BY-SA 4.0 | road to the E, ~25-40 m, ground | Whole E face: grey metal panels (~1.2 m grid), 4 glass slots (S corner, two near the middle, N corner), flat parapet, no B1 exposed |
| vo_esri_enb.jpg | view only | aerial, roofs lean ~0.35 m E per m of height | Roof: F04 block on the W half (level with Block C's S block), lower F01-F03 roof with ducts on the E half and along the N strip, courtyard steps N of the block |
| kv/10197651.jpg | view only | E, ground | Same E face, overcast |

Coverage: E face 1 committable + 1 view-only; roof aerial only; N face (courtyard, x -1.7..15.2
from grade, the rest above Block C's 4 m east strip) no photo; S face above Block A's 8 m north
wing no photo; W face hidden by Block C.

## Plans

`python3 -I models/_tools/extract_plans.py ENB`: outline/OSM IoU 0.90-0.92 for B2-F03, F04
footprint/OSM 0.905. Both long plan edges sit ~0.6 m north of OSM (N 12.8 vs 12.1, S -10.7 vs
-11.3, the latter also Block A's north wall), so the build shifts the plan rings by
**dy = -0.55 m** (5 cm short of ENA). The plans are 1 m wider to the W than OSM; the build keeps the
plan width but cuts at x -24.0, 6 cm short of ENC's east wall (-24.06). F02's west stair bump
(to x -27.2) lies inside ENC and is dropped. The 0.35 m sawtooth bays on the F03 south edge
(x -5.8..6.7) are not modelled.

## Massing

| Item | Value | Mark |
|---|---|---|
| F01-F03 block | plan F01 ring (SW notch to y -13.6), roof 12.0, parapet 0.9 (top 12.9) | ring [plan]; 3 storeys above grade on the E face [seen ref1, ~13 m]; storey 4.0 m [inferred] |
| F04 | plan F04 ring, W half (x -24.0..-5.2, y -13.1..6.05), roof 16.0, parapet 0.9 | ring [plan], roof level with ENC's S block [seen aerial, continuous roof] |
| B1, B2 | below grade, not modelled; walls run to z -0.6 | [inferred]: ref1 shows no basement on the E face; courtyard steps start ~3 m N of the N face |
| F04 roof unit | 4.7 x 3.9 x 1.5 m at (-16.8, -5.5) | [seen aerial], height [inferred]; a second unit at x ~ -26 is on ENC's side |
| F03 roof | E-W duct, N-S duct, 3 m unit, 1 m high | [seen aerial], heights [inferred] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| E face | panel_white tinted (0.66, 0.67, 0.69); curtain_green slots at u 0-1.15, 9.7-10.8, 12.6-13.7, 22.4-23.5 m from the S end | [seen ref1]; slot positions from a projective fit of the photo |
| N face | same panels, slots at the NE corner and near x -1 | [inferred] |
| S, W faces, F04 | same panels, no slots | [inferred] (mostly hidden by ENA, ENC, ENG) |
| Roofs | roof_membrane, metal_light parapet cap and inner face | [seen aerial] white membrane |

## ref1 camera

mk.fit_camera has only coplanar E-face points; a small LM fit with camera height 1.5 m gave loc
(35.4, -4.9, 1.5), target (15.7, 0.7, 5.4), 21.4 mm, rms 31 px (phone thumbnail distortion; the top
and bottom edges do not agree with one wall height). Points (768 x 432): SE top (15.2, -11.24,
12.9) -> (78, 36); SE base -> (78, 308); NE top (15.2, 11.16, 12.9) -> (588, 140); NE base
(15.2, 12.27, 0) -> (605, 330); slot bases (-1.53, 0) -> (346, 319), (1.37, 0) -> (410, 322).
