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
| Roof heights (z 0 = floor) | flat, no visible parapet: wing 12.0, storage north strip 12.7, south strip 13.5 m, strip edge y -20.8 at the E notch; rooftop unit top 15.7 m. NRCan HRDEM 2020 LiDAR (the old 11.4 m guess from equal shadows was low) | [lidar] |
| Wing level 2 | ≈ 5.0 m (window rows z 0.5-3.8 and 5.6-8.6 from cana_p2a) | [seen] |
| NE loading recess | 10.4 x 8.4 m undercroft under L2 (plan F01 notch), soffit 5.0 m, dock door on the back wall facing E | [plan] + [seen] |
| N entrance inset | 2.9 x 2 m glazed inset at x 0.6-3.5 | [plan], glazing [inferred] |
| Rooftop unit | 14 x 9.6 m at x 34-48, y -18.4 to -8.8, top 15.7 m (3.0 m above the middle strip) | [seen] satellite, height [lidar] |
| Low enclosure along the wing E face | 10 x 2 m, 2.6 m tall, dark | [seen] |
| Grade | walls run to z -0.5 to hide small grade changes; the N side has steps | [inferred] |

## Materials (archkit library)

| Part | Material | Mark |
|---|---|---|
| Storage block walls, light grey panels | `cf_metal_silver` x (0.86, 0.87, 0.89) | [seen] N and E; S and W [inferred] |
| Wing walls, charcoal standing seam | `cf_ribbed_dark` | [seen] N and E; W [inferred] |
| Entrance panel, orange horizontal cladding (x 3.5-13.7, z 0-4.6, 4 batten lines) | `cf_metal_white` x (0.95, 0.58, 0.24) | [seen]; batten spacing [inferred] |
| Windows (recessed 0.15 m, sills) | `cf_glass_blue`, `cf_mullion_black`, sills `cf_metal_silver` | [seen] N spans from cana_p2a (mirrored); W face 4 windows [inferred] |
| Storage N face east part ground glazing (19 m from the NE corner), white overhead door | `cf_glass_blue` curtain, `cf_metal_white` | [seen] |
| Storage N face west part small glazing | `cf_glass_blue` curtain | [seen, far] |
| Roof | `cf_roof_grey` | [seen] satellite |
| Rooftop unit | `cf_rooftop_mech` | [seen] |

Lo tier: 3 materials (`cf_metal_white` to silver, `cf_mullion_black` and `cf_glass_blue` to ribbed_dark, `cf_rooftop_mech` to roof grey).

## Entrances

No OSM entrance node is stored for HDL (`osm_doors.py HDL` lists none; Overpass unreachable, so no
node ids). Doors come from the view-only photos; positions follow the plan notches, doors [inferred].

| Entrance | Where | Look | Mark |
|---|---|---|---|
| N main (camera `ent_N`) | back wall of the 2.9 x 2.1 m N inset at x 0.6-3.5, y 25.0 (plan F01), beside the orange panel | pair of glass leaves, transom to z 3.6, recess 0.15, side walls glazed with 1.05 m bays, soffit L2, opener post | inset [plan]+[seen]; leaves, glass, opener [inferred] |
| NE dock (`ent_NE_dock`) | back wall of the NE recess, facing E, u 2.5-6.0 | one white overhead door 3.3 m wide, 3.6 m high, soffit 5.0 m | [seen] kasian_1; width [inferred] |
| Storage N overhead (`ent_storage_N`) | storage N face east part, 23.5-26.5 m from the NE corner | white overhead door 2.8 m wide, 4.0 m high, next to ground glazing | [seen] kasian_1; width [inferred] |

Steps/ramp not modelled (grade slopes a little to the N, no clear view) [inferred].
Not modelled: roof seam at y about -20 (shown as a step wall), ductwork on the wing roof, light poles, the lettering.
No Street View or web lookups were made in the remodel (no saved view-only files in this worktree);
all [seen] marks are from the original session's reading of the listed photos.

[inferred]: S face and W face of the storage block (plain grey panels), W face of the wing (4 upper
windows), door leaf counts and widths, inset side glazing, orange batten lines, grade.
