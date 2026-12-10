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
| N main (`ent_N`, view-only cmp `renders/view_only/cmp_N_main*.jpg`) | back wall of the 2.9 x 2.1 m N inset at x 0.6-3.5, y 25.0 (plan F01), W of the orange panel | glass pair, white frames, glazed sidelights and transom, flat ochre canopy + fascia (1.0 m out), no steps; inset E side = orange panel, inset W side glazed | [seen sv Jul 2026] sv_N_main_zoom; inset notch [plan]; leaf width 0.95 [inferred] |
| NE dock (`ent_NE_dock`) | back wall of the NE recess, facing E, u 2.5-6.0 | white overhead door 3.3 x 3.6 m, dark bumper shroud with yellow tops, 3 yellow bollards, pale concrete apron | [seen sv Jul 2026] sv_NE_recess; door width, bollard spacing [inferred] |
| Storage N overhead (`ent_storage_N`) | storage N face east part, 23.5-26.5 m from the NE corner | white overhead door 2.8 x 4.0 m, dark bumper shroud, 2 yellow bollards, concrete apron, steel stair + landing with rails W of the door | [seen sv Jul 2026] sv_N_storage_dock / _door; stair position, width [inferred] |
| Storage E vestibule | E face near N end, u 17.6-20.8 | small white flat-roofed box 1.6 m out, glazed side | [seen sv Jul 2026] sv_E; size [inferred] |
| W man doors (2) | W face, wall 1 u 17, wall 2 u 10 | small single doors, 1.3 m opening, white frame, at ground | [seen sv Jul 2026] sv_W_zoom, far; positions [inferred] |

Photo date for all [seen sv Jul 2026] marks: Street View, UC Geospatial, Jul 2026, view-only (`refs/view_only/SHOTS.md` in the main checkout, gitignored).
Storage E face: ground glazing band 3.6 m high, mullions every 3 m, light-grey ribbed panels above [seen sv Jul 2026] sv_E, sv_E_north.
Storage S face: blank [seen sv Jul 2026] sv_S (model blank, matches). Wall, roof and trim colours (dark charcoal ribbed wing, light grey storage panels, orange entrance panel) and the 2-row punched N windows match the sv shots.
Possible man doors flanking the storage dock door: unclear in sv_N_storage_door, not modelled.
Main entrance steps/ramp: none, path flush [seen sv Jul 2026]. Dock stair: 5 risers [inferred].
Not modelled: roof seam at y about -20 (shown as a step wall), ductwork on the wing roof, light poles, the lettering.
Street View shots (5 panos, Jul 2026) were read from the main checkout `refs/view_only/`; older [seen] marks come from the original session.

[inferred] (no photo shows it): wing W face (4 upper windows), door leaf and opening widths, W man door positions, dock stair size, bollard spacing, orange batten lines, grade, man doors flanking the storage dock (not modelled).
