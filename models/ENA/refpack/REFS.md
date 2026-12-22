# ENA reference pack

Engineering Block A, Schulich School of Engineering, University of Calgary: 1960s exposed-aggregate
precast block, the east block of the engineering complex. Block G (ENG) stands against its whole
west side, Block B (ENB) against the north wing's north side, the ICT glass link touches the NE corner
of the south block (x 9.1..11.9, y 10.1..14.4) and the N wing E face for y 10.1..14.4.

Marks: **[seen]** photo / Street View (vo = view-only), **[plan]** floor plans in `plans/`,
**[lidar]** NRCan HRDEM 1 m DSM/DTM (2020), **[sat]** Esri World Imagery, **[inferred]** deduced.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493217
(51.080257, -114.1314034). z 0 = floor 01 = 1115.5 m asl (LiDAR datum 1111.79 + 3.7).

## Sources and dates

| Source | Date | Shows |
|---|---|---|
| vo_sv0, vo_sv2 (UC Geospatial photo sphere at x 4.9, y -46.5, Google Maps) | Jul 2026 | S faces: smooth cream SW wall with logo, door, louvres; ribbed SE projection; ENG glass cube W |
| vo_sv5, vo_sv7 (photo sphere at x 30.9, y -15.1; another at x 18.3, y -10.8) | Jul 2026 | E face: aggregate pillow panels between deep fins, window rhythm, plinth, NE ramp with blue railing |
| vo_sv9, vo_sv11 (photo sphere at x 18.2, y 31.1) | May/Jul 2026 | N wing E face: blank khaki precast panels, two small vents, ICT glass link |
| ../refs/ref1_jgcab_se.jpg (CC BY-SA) | Dec 2016 | dusk, far SE; ENA small at right, behind trees |
| refs/view_only/lidar_heights.txt, lidar.npz | 2020 | all heights |
| refs/view_only/sat_overlay.png (Esri z20 + OSM ring + LiDAR edge) | current Esri | roof layout, diagonal N wing step, rooftop units, penthouse |

Street View: Google car panos are not near ENA; the UC Geospatial user photo spheres worked in
headless agent-browser. No renovation of ENA's envelope found; the photos (2026) match the 1960s fabric.

## Massing

| Item | Value | Mark |
|---|---|---|
| South block | OSM ring y -35.3..10.1, clipped at x -9.9 (ENG); F01-F03, storey 4.3 | footprint OSM, storeys [plan], heights [lidar] |
| Roof / coping | 13.3 / 13.7 (1128.8 / 1129.2 asl) | [lidar] |
| F04 penthouse | x -9.9..0.1, y -29.2..-15.8, coping 17.9 (1133.0 asl); S face flush with the S facade | [plan F04] [lidar] [seen sv0] |
| North wing (lecture theatre F01-F02) | y 10.1..36, roof 11.5 W of a diagonal step (5.8, 10.1)-(0.6, 36), 10.4 E of it | [plan] [lidar] [sat] |
| NE roof box | x 4.2..8.85, y 30..35.75, top 12.6 | [sat] position, height [lidar] rough |
| Rooftop units | 4 x 13 m at (-5.5, -7.5), 5 x 5 m at (-0.5, 6.2), 1.4-1.6 m tall; one on the penthouse | [lidar] [sat] |
| Grade | E -1.4 (S end) to -2.9 (N end), N wing E -2.6, S plaza -0.4..+0.3 | [lidar] |

OSM vs LiDAR: the LiDAR roof edges sit ~1-1.5 m outside the OSM ring on the E and S (edge bleed of 1 m
cells plus the 0.6 m fins/coping). The model keeps the OSM ring so it meets ENG/ENB/ICT, which use it.
The plan west wall (x -12) overlaps ENG; ignored as before.

## Facades

| Face | Description | Mark |
|---|---|---|
| E (x 11.6-11.9, 45.4 m) | 15 bays of 3.03 m. Three rows of exposed-aggregate panels (z 0.7-4.1, 4.87-8.25, 9.02-12.3) that fold out in a flat V (0.12 m at the edges, 0.55 m in the middle); the middle row is shifted by half a bay. Smooth pale fins 0.25 m wide, one storey high: they stand on the panels below and run up to the row above. Smooth folded cornice (z 13.05-13.7) and foot ledge (z -0.5..-0.04), with short fins (teeth) between their bays. Rows 1 and 3: a pair of 0.82 x 2.6 m windows in every other bay; row 2: one window per bay, in its N half | [seen sv_E_far, sv_E_near, Jul 2026]; heights and bays read through a camera fitted to sv_E_far (rms 1.5 px); depths [inferred within ~0.1 m] |
| SE projection S (x 3.7..11.6, y -35.3) | smooth cream panels 0.79 m wide between aggregate grooves 0.13 m wide; the grooves shift by half a panel in a short row at each floor (z 3.75-4.7, 7.95-8.85, 12.15-13); plain cornice that leans out 0.3 m; dark foot below z 0.45 | [seen sv_S_proj, Jun 2026]; W part behind a tree, same pattern [inferred] |
| SE projection W (x 3.7) | smooth, blank | [seen sv_S, Jun 2026] |
| SW S face (x -9.9..3.7, y -29.1) | smooth cream panels up to the penthouse top (x < 0.1) and to 13.7 E of it; near-black solid door pair (2 m) at x -3.9, no canopy, louvres low W and high E; Schulich name and gear high on the wall [seen SV Jul 2026] | [seen sv S Jun 2026, sv0, sv2]; louvres [seen]; no canopy [seen sv S, sv S_proj] |
| N wing E (x 9.1..9.2) | blank khaki panels, hairline joints 5.6 m apart and at z -0.55, 3.05, 6.65; two pale vent hoods near grade | [seen sv_NE_face, sv_NE_door, Jul 2026] |
| W (ENG), N (ENB), N of the south block above the N wing/ICT link | plain aggregate party walls | [inferred], hidden by the neighbours |
| Penthouse E/N faces | smooth cream, one louvre on E | [inferred] (seen only from the air) |
| Ramp landing | concrete block 4.8 m long, 3 m out, top z -0.55, light blue railing, at y -6.9..-2.1 | [seen sv_E_far, sv_E_near, Jul 2026: both sight lines meet there]; the ramp itself not modelled |

Materials: cf_stucco in three tints (E panels, S wall and penthouse, N wing: cf_aggregate is much darker than
the sunlit panels in the photos), cf_precast_cream (fins, ledges, cornices, SE projection), cf_aggregate
(grooves and foot of the SE projection), cf_glass_clear, cf_trim_dark (window frames, door, flashing),
cf_roof_white (membrane, tinted grey), cf_roof_gravel (N wing), cf_rooftop_mech. lo draws on cf_stucco, glass, roof.

## Cameras

ref1: ENG's fitted camera moved into this frame (see build.py); ENA is small in it and the render puts
it a little right of the pale block in the photo. View-only cmps in `renders/view_only/`: vo_sv0 lines
up closely (door, ribbed block, wall tops); vo_sv7 matches the bay rhythm and row count but sits a
little large/high (pano position or pitch off by a few metres/degrees).

vo_E_far and vo_S_proj are fitted to sv_E_far.png and sv_S_proj.png: Google's headings are 10-13 degrees off at
these spheres (nominal 280 is really 268.5), so positions read with the nominal heading are wrong.

## Facade pass, 2026-12-21

Folded E bays shifted per storey, pale fins, teeth, cornice and foot ledge; the grooved SE projection (was
corrugated ribs); neutral cream S wall (was mottled) with its louvres at x -9.0, z 3.7 and x 1.2, z 12.2; hairline
joints on the N wing; dark roof flashing; ramp landing moved S by 2-3 bays. Not changed: massing, heights, the S door pair.
Its x may be ~1 m too far W (the two photos put it at x -1.5..-2.2, OSM node -2.1; the model has -2.9).
