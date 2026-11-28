# ENG reference pack

Engineering Block G, Schulich School of Engineering (CNRL Engineering Complex), University of
Calgary. Built 2014-16 as an infill of the former courtyard of the horseshoe formed by Blocks
A (E), C (N), D (NW) and E (W); opened Nov 2016. Architects Diamond Schmitt + Gibbs Gage.
It adds a central atrium with a skylight and clerestories. Only the south face is a true street
facade; the W, N and E walls stand against the old blocks.

Marks: **[seen]** in a listed photo (ref = committable, vo = view-only), **[plan]** from the
floor plans in `plans/`, **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/452550147
(51.0801556, -114.1320662). z 0 = floor 01.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ../refs/ref1_jgcab_ti.jpg | CC BY-SA 4.0 | from SE, ~150 m, dusk | S face glazing (3 storeys), cream penthouse S and E faces with a dark band, 2-storey glass link to Block E at left, SE glass pavilion behind trees |
| vo_dsai_south.jpg | view only | from SW, ~120 m | 4-storey glass S face, projecting glass corner, cream top volume, lower glass link |
| vo_uc_schulich_2026.jpg | view only | from SW, ground, close | glass S face (dark blue, mullion grid) with pale cream band above |
| vo_dsai_elevations.jpg | view only | E-W and N-S sections | storey and roof heights (E-W section scale checked: G width 60 m = plan width) |
| vo_esri_aerial_eng.jpg | view only | aerial | roof layout: atrium skylight (N), fans (middle), raised solar box (S) |

Coverage: S face 1 committable + 3 view-only; E face upper part 1 + aerial; W, N faces none
(they abut Blocks E and C); roof: aerial only.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py ENG`. Plan footprint / OSM IoU 0.89, centroid
offset (-1.5, 0.3) m: no correction applied. Per-floor outline / OSM IoU 0.67-0.82 because
floors 02-04 run straight to x 36.4 over the wedge x 25-36, y 15-46 that OSM gives to Block A
(way/270493217). The aerial shows G's roof there, so the plan wins. **Warning:** an ENA model
built on its OSM ring will overlap ENG in that wedge.

## Massing

| Item | Value | Mark |
|---|---|---|
| Storeys | 4 above grade (01-04), B1, part B2 | [plan] |
| Storey height | 4.6 m; roof 18.4 m | [seen] E-W section (roof 18.4, skylight top 22.8) |
| Main block | plan F04 ring x -16.5..36.4, y -8.9..45.8 (+ NE stair bump to y 48.1) | [plan] |
| West strip x -23..-16.5 | 3 storeys, dark glazed roof at 13.8 m | [seen] aerial dark strip, ref1 setback; [inferred] glazed roof |
| Parapet | 0.8 m, cream | [inferred] |
| Atrium skylight | x -14.4..28.7, y 31.2..42.9, 18.4-22.8 m, glazed walls and roof | [plan] hole F03/F04, [seen] aerial + section |
| Cream penthouse | x -15..35, y -4.6..17.4 (4.3 m back from S face), top 22.5 m, solar array on top | [seen] aerial, ref1; height from ref1 camera fit + photo ratios (19-26 m range) |
| Mechanical units | 3 louvred boxes 2 m on the middle roof | [seen] aerial, sizes [inferred] |
| SE glass pavilion | OSM x 25.2..35, y -27.1..-8.9, 14.6 m, all glass, over the sunken 240-seat theatre stair | [seen] vo_dsai_ext2 / ref1 (partly); height [inferred] |
| SW link to Block E | OSM ring x -26..-19.2, y -25.4..-8.9, 2 storeys glass, 9.2 m + fascia | [seen] ref1 |
| Sunken theatre (B1, SE) | below grade, not modelled | [plan] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| S face floors 1-3 | glass_blue | [seen] |
| Floor 4 + parapet, all faces; penthouse | cream_precast tinted (1, 0.96, 0.74) for the pale gold metal panels | [seen] S, E; [inferred] W, N |
| Penthouse S dark band | louvre_mech tinted gold | [seen] ref1 (dark band), louvres [inferred] |
| W, N, E walls floors 1-3 | cream_precast grey | [inferred], hidden by Blocks E, C, A |
| Pavilion | curtain_clear, glass_pale roof | [seen] glass; roof [inferred] |

## ref1 camera

mk.fit_camera diverges (5 nearly coplanar points), so a small LM fit (scratch, not committed) solved loc/target/lens
with the camera height fixed at 1.7 m: loc (113.4, -99.6, 1.7), target (37.2, -72.9, 19.8),
21.5 mm, rms 7.6 px. Points (model xyz -> px at 768 x 469): penthouse NE top (35, 17.4, 22.5)
-> (717.0, 248.8); SE top (35, -4.6, 22.5) -> (659.2, 242.2); SW top (-15, -4.6, 22.5) ->
(523.6, 277.5); S face W end glass top (-23, -8.9, 13.8) -> (505.2, 293.2); same at ground ->
(505.2, 353.9). In the photo Block A (white) and trees hide the E face and the pavilion.
