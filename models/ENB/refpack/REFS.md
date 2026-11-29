# ENB reference pack

Engineering Block B, Schulich School of Engineering, University of Calgary. One of the original
precast blocks (A-D built 1964-68; the 1966 archive photo shows its concrete panels going on).
Its east face (on the road) is now clad in grey metal rainscreen panels with full-height green
glass slots; the other faces keep the original tan exposed-aggregate precast (N face seen,
view-only, see below).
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
| kv/23927662, 173165595, 195513535, 10197649, 23927660, 34139863 | view only (CC BY-SA, not needed in git) | E road, 2017-18, full-res | E face and NE corner: grey panels stop at the N-corner glass slot; beyond it only ENC's cream wall and gold box. ENB's N face is edge-on from the road (trees) |
| uc_fac_003.jpg | view only | plaza N of the complex, ground | Tan exposed-aggregate precast block, 3 storeys of staggered punched windows, full-height diagonal pilasters leaning alternately, flat parapet with a cap; cream stair tower and glazed block at its W end, then the glass entrance cube and a cream wall with the Schulich logo. Identified as ENB's N face (ENC agent's tip): **probable, not confirmed** (see N face below) |
| vo_esri_top.jpg | view only | EPSG:3857 export, 80 m square | Roof edges: lean ~0.36 m E and ~0.1 m N per m of height |

Coverage: E face 1 committable + 7 view-only; roof aerial; N face (plaza, x -1.7..15.2 from
grade, the rest above Block C's 4.6 m east strip) 1 view-only photo, identification probable;
S face above Block A's 8 m north wing no photo; W face hidden by Block C.

N-face identification (uc_fac_003): for: ENB is a 1964-68 precast block (1966 archive photo),
only its road face was reclad, the 1983 aerial shows 3-storey blocks with diagonal precast
pilasters, and the photo's layout (precast face left, glass cube and the cream N lecture theatre
with the Schulich logo right) fits a camera in the plaza between ENB and ENC's N lecture theatre
looking W. Against: a hand camera from the plaza shows the N face much more foreshortened than
the photo, and the photo's glazed block W of the stair tower is nearly as tall as the precast
parapet, while ENC models its E strip there at 4.6 m. No camera was fitted (no reliable
correspondences), so the cmp in renders/view_only/ is composition only.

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
| F04 | plan F04 ring, W half (x -24.0..-5.2, y -13.1..6.05), roof 16.0, parapet 0.9 | ring [plan]; N edge [seen aerial: 7.8 m in the image = 6.05 + 16.9 m x 0.1 N lean, same lean as the F03 N parapet 13.6 vs 12.27]; roof level with ENC's S block [seen aerial, continuous roof]. The aerial E edge reads -1.4 m, i.e. -7.4 with the 0.36 m/m E lean measured on the F03 roof edge, or -5.3 with ENC's 0.18-0.23 m/m: plan value kept |
| B1, B2 | below grade, not modelled; walls run to z -0.6 | [inferred]: ref1 shows no basement on the E face; courtyard steps start ~3 m N of the N face |
| F04 roof unit | 4.7 x 3.9 x 1.5 m at (-16.8, -5.5) | [seen aerial], height [inferred]; a second unit at x ~ -26 is on ENC's side |
| F03 roof | E-W duct, N-S duct, 3 m unit, 1 m high | [seen aerial], heights [inferred] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| E face | panel_white tinted (0.66, 0.67, 0.69); curtain_green slots at u 0-1.15, 9.7-10.8, 12.6-13.7, 22.4-23.5 m from the S end | [seen ref1 + 7 KartaView]; slot positions from a projective fit of the photo |
| N face | tan precast (cream_precast / precast_punched_25 tinted (0.76, 0.68, 0.62)), 6 m bays with windows in every other bay, staggered per storey; 0.3 x 0.25 m diagonal pilasters every 3 m leaning +-1.2 m, full height E of x -1.7, from z 4.7 above ENC's E strip W of it | [seen vo uc_fac_003, identification probable]; window rhythm approximate; storey height not measurable (no scale) |
| S, W faces, F04 | same tan precast, no pilasters | [inferred] (mostly hidden by ENA, ENC, ENG); F04 N face behind the parapet seen as tan in uc_fac_003 [probable] |
| Roofs | roof_membrane, metal_light parapet cap and inner face | [seen aerial] white membrane |

## ref1 camera

mk.fit_camera has only coplanar E-face points; a small LM fit with camera height 1.5 m gave loc
(35.4, -4.9, 1.5), target (15.7, 0.7, 5.4), 21.4 mm, rms 31 px (phone thumbnail distortion; the top
and bottom edges do not agree with one wall height). Points (768 x 432): SE top (15.2, -11.24,
12.9) -> (78, 36); SE base -> (78, 308); NE top (15.2, 11.16, 12.9) -> (588, 140); NE base
(15.2, 12.27, 0) -> (605, 330); slot bases (-1.53, 0) -> (346, 319), (1.37, 0) -> (410, 322).
