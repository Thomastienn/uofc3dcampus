# HDL reference pack

Taylor Family High Density Library, University of Calgary, Spy Hill campus (11711 85 St NW).
Phase I 2009-10, expansion 2018 (+4 500 m², LEED Gold). Architect: Kasian. Contractor: CANA.
An environmentally controlled book storage block plus a two-storey processing/office wing.

Marks: **[seen]** = visible in a listed photo (all view-only, see `../refs/SOURCES.md`).
**[plan]** = read from `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/307470170
(51.1596201, -114.2145404). z = 0 is the ground floor.

## Photos

No committable photo exists (see `../refs/SOURCES.md` for the search). `REFS = 0`.

| View-only file | Viewpoint | Shows |
|---|---|---|
| vo_kasian_1.jpg | from NE, ground, ~60 m | storage block N face (east part) with ground glazing and a white overhead door, storage block E face receding, wing E face with 2 upper windows, NE loading recess with dock door, low dark enclosure along the wing E face |
| vo_cana_p2a.jpg | from N, ground, ~100 m. **Published mirrored** (the grey block widths and the loading recess only match the plan and the other photos when flipped) | full wing N face: 2 window rows, orange entrance panel, storage block ends left and right, equal-ish roof heights |
| vo_williams.jpg, vo_kasian_2.jpg, vo_ucnews.jpg | from NE/N, close | NE loading recess with lit soffit, orange horizontal cladding with the "High Density Library" sign, charcoal standing-seam metal, punched windows, steps (ground slopes a little to the N) |
| vo_esri_sat.jpg | satellite, near nadir | roof layout: wing roof, storage roof split at y ≈ -20, rooftop unit at the E end of the middle strip, SE notch; shadows of all parts about equal length |
| vo_kasian_0, vo_cana_p1, vo_cana_p2b, vo_ucfac, vo_ua | interior | tall mobile shelving (storage block is one tall volume), tall wing windows |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| N (wing + storage ends) | 0 | 5 |
| E | 0 | 1 (kasian_1, oblique) |
| S | 0 | 0 |
| W | 0 | 0 |
| Roof | 0 | 1 (satellite) |

## Plans (`plans/`)

UCalgary wayfinding plans, 2 levels. F01 outline/OSM IoU 0.922. F02 IoU 0.332 is expected:
F02 has 3 holes where the storage block is open to below (one tall volume), so only its outer
ring is used. Plan vs OSM: the plan wing is 24 m deep and starts 18 m from the W end; OSM gives
20.5 m and 20.4 m. The satellite agrees with the plan (24 m, 18 m, main block 42 m deep vs OSM
44.5 m), so **the model uses the plan F02 outer ring**, in the plan's placement (no offset).

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | plan F02 outer ring: storage block 107 x 42 m (SE notch 8.4 x 1.3 m), wing 58 x 24 m on its N side, 2.5 m step at the wing SE corner | [plan] |
| Roof height, storage block and wing | 11.4 m, flat, no visible parapet. Equal shadows on the satellite; equal tops at the junction in kasian_1 | [seen] |
| Wing level 2 | ≈ 5.0 m (window rows z 0.5-3.8 and 5.6-8.6 from cana_p2a) | [seen] |
| NE loading recess | 10.4 x 8.4 m undercroft under L2 (plan F01 notch), soffit 5.0 m, dock door on the back wall facing E | [plan] + [seen] |
| N entrance inset | 2.9 x 2 m glazed inset at x 0.6-3.5 | [plan], glazing [inferred] |
| Rooftop unit | 14 x 9.6 m at x 34-48, y -18.4 to -8.8, 2.4 m tall | [seen] satellite, height [inferred] |
| Low enclosure along the wing E face | 10 x 2 m, 2.6 m tall, dark | [seen] |
| Grade | walls run to z -0.5 to hide small grade changes; the N side has steps | [inferred] |

## Materials

| Part | Tile | Mark |
|---|---|---|
| Storage block walls | `neutral` x (0.80, 0.81, 0.83), light grey metal panels | [seen] N and E; S and W [inferred] |
| Wing walls | `metal_seam` x (0.36, 0.37, 0.40), charcoal standing seam | [seen] N and E; W [inferred] |
| Wing windows | `curtain_grey` quads, N face spans read from cana_p2a (mirrored) | [seen]; W face 4 windows [inferred] |
| Entrance panel | `neutral` x (0.95, 0.58, 0.24), orange horizontal cladding, x 3.5-13.7, z 0-4.6 | [seen] |
| Storage N face east part | `glass_pale` ground glazing (19 m from the NE corner), white `garage_door` | [seen] |
| Storage N face west part | small `glass_pale` patch | [seen, far] |
| Roof | `roof_membrane` x 0.85 | [seen] satellite |

[inferred]: S face and W face of the storage block (plain grey panels, no openings modelled),
W face of the wing (4 upper windows), rooftop unit height, entrance inset glazing, grade.
Not modelled: roof seam at y ≈ -20, ductwork on the wing roof, light poles, the lettering.
