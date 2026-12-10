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

## Photos

| File | Licence | Viewpoint, date | Shows |
|---|---|---|---|
| ref1_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~60 m, 5 Apr 2018 | S face (E two-thirds), E face, P1 east box |
| ref2_kv_se.jpg | CC BY-SA 4.0 (KartaView) | road SE, ~45-75 m, 30 Nov 2017 | S face W half, SW corner, P1 steps |
| ref3_kv_s.jpg | CC BY-SA 4.0 (KartaView) | road S of the plaza, 8 Mar 2018 | E face and bump, SE corner |
| ref4_kv_w.jpg | CC BY-SA 4.0 (KartaView 105702077, also ENE's ref1) | W parking lot, ~65 m, 24 Aug 2017 | W face, W stair tower, loading door, guardrail |
| view_only/vo_esri_top.jpg | Esri terms | aerial (roofs lean ~4-5 m E) | roof, P1 boxes, rooftop units |

Street View (view-only, never committed): UC Geospatial photospheres, Jun-Jul 2026, shots in refs/view_only/SHOTS.md; `VIEWS["sv_Eclose2"]` renders the E stair door. S face: ground storey blank, ~3 m dark gate/louvre panel near the W end (not modelled, [seen sv Jun 2026 sv_S2]); no S doors [seen]. Wall colour, window rows and piers checked on sv_S, sv_S2: match. [inferred] still: W loading/man/stair doors and their canopies, N face, OSM N service door (no photo). Earlier note: Google car panos render black headless and in headed mode; the pano thumbnail
endpoint returns 403; no photo spheres near ENF (only inside the Taylor Institute). Not used.
N face (exposed parts x -25.1..-5.6 and 21.5..29.3): no usable photo.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring minus collinear nodes; N edge on ENE's nodes pulled 5 cm S | [plan] IoU 0.96 |
| Main roof | 14.5 (LiDAR 18.7 - 4.2); parapet top 15.1 | [lidar]; parapet [inferred] |
| Storeys | F01 0, F02 4.7, F03 9.4 (photo window rows scaled to the LiDAR roof) | [seen] [lidar] |
| P1 east box | x -1.8..17.1, y -6.9..9.55, roof 20.2 (LiDAR 24.4) | [plan] [lidar] [sat] |
| P1 west strip | x -21.1..-1.85, y -6.85..0.85 plus the W stair tower; roof 18.4 (LiDAR 22.6) | [plan] [lidar] |
| W stair tower | the footprint's W bump carried up to 18.4 | [seen] ref4 |
| E bump | main roof height | [seen] ref1, ref3 |
| Grade | S/E lawn 0 (model z -1.15); W face (loading yard) -3.4; NW -4.2: B1 exposed there and on the W 6 m of the S face | [lidar] |
| Rooftop units | 13 small fans on the N half of the east box, 12 vents on the west strip | [sat]; sizes [inferred] |

## Facades

| Face | Model | Mark |
|---|---|---|
| S | piers 0.3 x 0.45 every ~1.5 m (plan sawtooth); F02/F03 windows 1.04 x 2.7 in two of four bays (pairs flank every other pier); the top 1.0-1.3 m of each storey leans back 0.35 m (the lit sloped panels); plain 1.2 m top band flush with the piers; F01 blank (top of the double-height B1 lab) | [seen] ref1, ref2; window counts approximate |
| N exposed parts | same as S plus F01 windows; B1 blank on the NW part | [inferred] from the 01 plan |
| N against ENE | plain wall, hidden by ENE | [plan] |
| E, E bump | blank precast, panel joints every ~2.4 m; school name in plain lettering on the S part (u 3.6, z 10.4-12.1) with a 16-point gear logo to its right (u 8.9, z 11.7, r 0.6); dark glazed slot of 3 stacked windows (u 0.2-1.4) at the junction with the bump | [seen sv Jul 2026 sv_E, sv_Eclose2]; slot and logo size approximate |
| E stair door | OSM node (30.8, 0.1): single 0.9 m leaf at grade, solid grey with one narrow glazed lite, grey frame, no transom, canopy, steps or ramp | [seen sv Jul 2026 sv_Eclose, sv_Eclose2] |
| W, W bump | blank precast with joints; overhead loading door (y -9.3..-5.5) and a man door at yard level; roof guardrail on the S part | [seen] ref4; door sizes [inferred] |
| P1 boxes | plain precast, joints every ~3 m, low parapet | [seen] S and E sides; N, W [inferred] |
| Colour | cf_precast_cream tint (0.74, 0.76, 0.81): sunlit wall ~1 : 0.96 : 0.86 | [seen] |
| Roofs | grey membrane (main, east box), paler west strip, light coping | [sat] |

## Cameras

ref1-3: the first model's joint KartaView fit; the road is ~2.1 m below the S lawn [lidar] so the
dashcams sit at z ~-0.8, lifted to 0.1 over the render ground. ref4: GPS fix, yaw/lens by eye,
lifted from the lot (z -2.6), so B1 is cut off. The LiDAR heights put the roofline ~1 m higher than
the old photo fit (parapet 14.0): visible in cmp_ref1; LiDAR trusted. vo_top against the Esri crop
(renders/view_only/cmp_vo_top.jpg): footprint, P1 boxes and units match once the lean is allowed for.

E face school name re-checked 2026-12-03 (Google Street View, view only): uppercase SCHULICH over School of Engineering in warm grey; the round gear logo to its right is not drawn. https://www.google.com/maps/@51.07946,-114.1317293,1118a,15y,263h,112t

## Entrances

| Entrance | Position | Look |
|---|---|---|
| W loading door, y -9.3..-5.5, grade -3.4 | [seen] ENE ref1 / ref4; OSM service node (-25.1, -7.0) | [inferred] 3.6 m double panelled overhead-door leaves, 4.3 m, flat precast canopy 0.5 m out [seen ref4] |
| W man door, y -3.0 | [seen] ref4; OSM has no node | [inferred] single glazed bronze steel door, 2.2 m, small canopy |
| W bump end stair exit, (-26.8, 0.2) | [seen] OSM entrance=staircase; position of the door on the face [inferred] | [inferred] single glazed door at yard grade |
| E bump end stair exit, (30.8, 0.1) | [seen] OSM entrance=staircase | [inferred] single glazed door at lawn grade, no steps |
| OSM service node (-5.4, 15.7) | 5 m N of ENF, on ENE's S block | not modelled (ENE's) |

W cameras ent_W* are rendered with `MK_GROUND=-4.55` (yard below the lawn ground). `renders/cmp_ent_Wload.jpg`: after (left) | before (right).
