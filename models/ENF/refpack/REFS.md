# ENF reference pack

Engineering Block F, Schulich School of Engineering, University of Calgary. Completed 1982 (civil
engineering wing), the last block of the original complex. No front entry: access is through the
link with Engineering Block E (ENE), whose south block stands against ENF's north edge
(x -5.6..21.5). A full renovation is still only a proposal (UToday, 22 Oct 2026), so the 2017-18
photos show the building as it is in late 2026.

Marks: **[seen]** in a listed photo, **[plan]** refpack/plans, **[lidar]** NRCan HRDEM 1 m (2020),
**[sat]** Esri World Imagery, **[inferred]** not seen. Frame: metres, +X east, +Y north, origin =
vertex-mean centroid of OSM way/270493220 (51.079437, -114.1325947). z 0 = floor 01 = 1115.5 m asl
(data/floor_levels.json 6.2), 1.15 m above the S and E lawn (LiDAR datum + 4.2 m). Heights in this
file are from that lawn; build.py draws them so and moves the model by DZ = -1.15.

## Remodel of 2026-12-21: what changed, from which photo

| Part | Change | Photo, date |
|---|---|---|
| S face | flat wall with thin piers replaced by folded precast: 18 bays of 3.03 m, one-storey piers, each floor shifted half a bay, ledges at 0.9 / 5.45 / 9.87 / 14.1, windows 0.86 x 2.1 m on both sides of the fold | sv_S2, Jun 2026 (rectified with the fitted camera, ~1 px on the pier points); W half ref1 Apr 2018, ref2 Nov 2017 |
| S face, floor 03 | windows by half bay (`F03_S`): two bays with, about one without | sv_S2; ref1 and ref2 W of x 2; x 16..18 and 21..25 hidden by trees [inferred] |
| N face | same folds; floor 03 one pair of windows in 6 m | plan 03 [plan]; photos of rooms 304 and 334; floors 01 and 02 [inferred] |
| E face | two dark slots from the ground to the roof beside the bump, the wrong windows at the S corner removed; two-step top band; panel joints on the floor lines; gear 2.2 m, open to the left | sv_E, sv_Eclose2, Jul 2026 |
| W face | same two slots, joints and top band; school name and a 3 m gear; pale overhead door 3.5 x 4.4 m, no canopies | ref4, Aug 2017 (no newer view) |
| W stair tower | ends at the main roof (it was drawn up to 18.4); a sloped metal roof rises from it to the west strip | ref4; LiDAR 14.6-15.2 at x -26..-24, 17.5 at x -20; City aerial Sep 2026 |
| P1 boxes | dark louvres on the E end of the east box and beside the W stair roof | ref1, ref4; N end of the E louvre from the set-back LiDAR edge |
| Roof | dark coping; guardrail on the W half of the S edge (it was on the W edge) | sv_S2; City aerial Sep 2026 |
| S lawn | mesh cage with a painted panel, x 11..15 | sv_S2; distance from the wall [inferred] |
| Colour | warm cream piers and end walls, folded panels darker | sv_E, sv_S2 |

## Photos

| File | Licence | Viewpoint, date | Shows |
|---|---|---|---|
| ref1_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~60 m, 5 Apr 2018 | S face (E two-thirds), E face, P1 east box |
| ref2_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~45-75 m, 30 Nov 2017 | S face W half, SW corner, P1 steps |
| ref3_kv_s.jpg | CC BY-SA 4.0 (KartaView) | road S of the plaza, 8 Mar 2018 | E face and bump, SE corner |
| ref4_kv_w.jpg | CC BY-SA 4.0 (KartaView 105702077, also ENE's ref1) | W parking lot, ~65 m, 24 Aug 2017 | W face, W stair tower, loading door, guardrail |
| view_only/vo_esri_top.jpg | Esri terms | aerial (roofs lean ~4-5 m E) | roof, P1 boxes, rooftop units |

Street View (view-only, never committed): UC Geospatial photospheres, Jun-Jul 2026, shots in refs/view_only/SHOTS.md; `VIEWS["sv_Eclose2"]` renders the E stair door. S face: no doors [seen]. [inferred] still: W man and stair doors, N face, OSM N service door (no photo). Earlier note: Google car panos render black headless and in headed mode; the pano thumbnail
endpoint returns 403; no photo spheres near ENF (only inside the Taylor Institute). Not used.
N face (exposed parts x -25.1..-5.6 and 21.5..29.3): no usable photo.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring minus collinear nodes; N edge on ENE's nodes pulled 5 cm S | [plan] IoU 0.96 |
| Main roof | 14.5 (LiDAR 18.7 - 4.2); parapet top 15.1 | [lidar]; parapet [inferred] |
| Storeys | F01 0, F02 4.7, F03 9.4 (photo window rows scaled to the LiDAR roof) | [seen] [lidar] |
| P1 east box | x -1.8..17.1, y -6.9..9.55, roof 20.2 (LiDAR 24.4) | [plan] [lidar] [sat] |
| P1 west strip | x -21.1..-1.85, y -6.85..0.85; roof 18.4 (LiDAR 22.6) | [plan] [lidar] |
| W stair tower | ends at the main roof; sloped metal roof x -24.4..-20.6 up to 17.5 behind it | [seen] ref4 [lidar] |
| E bump | main roof height | [seen] ref1, ref3 |
| Grade | S/E lawn 0 (model z -1.15); W face (loading yard) -3.4; NW -4.2: B1 exposed there and on the W 6 m of the S face | [lidar] |
| Rooftop units | 13 small fans on the N half of the east box, 12 vents on the west strip | [sat]; sizes [inferred] |

## Facades

| Face | Model | Mark |
|---|---|---|
| S | see the table of 2026-12-21; F01 blank (top of the double-height B1 lab), flat plinth under 0.9 | [seen] sv_S2, ref1, ref2 |
| N exposed parts | folds as S, plus F01 windows; B1 blank on the NW part | [plan]; windows of F01, F02 [inferred] |
| N against ENE | plain wall, hidden by ENE | [plan] |
| E, E bump | smooth precast, joints every ~1.4 m and on the ledge and nose lines, two-step top band from 14.0; slots u L-1.2..L and 0..1.2 beside the bump; name u 2.4-4.75, gear u 5.9, z 11.5, r 1.12 | [seen] sv_E, sv_Eclose2 |
| E stair door | OSM node (30.8, 0.1): single 0.9 m leaf at grade, solid grey with one narrow glazed lite, grey frame, no transom, canopy, steps or ramp | [seen sv Jul 2026 sv_Eclose, sv_Eclose2] |
| W, W bump | as E; overhead door y -9.15..-5.65 at yard level; name u 2.75-6.1, gear u 7.45, z 11.6, r 1.5 | [seen] ref4 |
| P1 boxes | plain precast, joints every ~3 m, low parapet | [seen] S and E sides; N, W [inferred] |
| Colour | cf_precast_cream x (0.98, 0.95, 0.91), folded panels x (0.8, 0.79, 0.75) more | [seen] sv_E, sv_S2 |
| Roofs | grey membrane (main, east box), paler west strip, dark coping | City aerial Sep 2026 |

## Cameras

ref1-3: the first model's joint KartaView fit; the road is ~2.1 m below the S lawn [lidar] so the
dashcams sit at z ~-0.8, lifted to 0.1 over the render ground. ref4: GPS fix, yaw/lens by eye,
lifted from the lot (z -2.6), so B1 is cut off. The LiDAR heights put the roofline ~1 m higher than
the old photo fit (parapet 14.0): visible in cmp_ref1; LiDAR trusted. vo_top against the Esri crop
(renders/view_only/cmp_vo_top.jpg): footprint, P1 boxes and units match once the lean is allowed for.

E face school name re-checked 2026-12-03 (Google Street View, view only): uppercase SCHULICH over School of Engineering in warm grey. https://www.google.com/maps/@51.07946,-114.1317293,1118a,15y,263h,112t

## Entrances

| Entrance | Position | Look |
|---|---|---|
| W loading door, y -9.15..-5.65, grade -3.4 | [seen] ref4; OSM service node (-25.1, -7.0) | pale overhead door, 3.5 x 4.4 m, recessed, no canopy [seen ref4] |
| W man door, y -2.3 | dark at the foot of the slot in ref4 [inferred]; OSM has no node | [inferred] single glazed bronze steel door, 2.2 m |
| W bump end stair exit, (-26.8, 0.2) | [seen] OSM entrance=staircase; position of the door on the face [inferred] | [inferred] single glazed door at yard grade |
| E bump end stair exit, (30.8, 0.1) | [seen] OSM entrance=staircase | [inferred] single glazed door at lawn grade, no steps |
| OSM service node (-5.4, 15.7) | 5 m N of ENF, on ENE's S block | not modelled (ENE's) |

W cameras ent_W* are rendered with `MK_GROUND=-4.55` (yard below the lawn ground).
