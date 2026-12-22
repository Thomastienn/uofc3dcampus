# CCIT reference pack

Calgary Centre for Innovative Technology, University of Calgary. Research building of the
Schulich School of Engineering, opened 2000-2002 (UCalgary archives photo of the official
opening). Architect not found. Neighbours: END to the NE, ENE to the SE, CSSH to the S.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493215
(51.0803784, -114.1334904).

## Remodel 2026-12-21 (wins over the older sections below where they differ)

Photos: `sv_W` = refs/view_only/sv_gpu_W_h90*_2023-05.jpg, `sv_W_road` = sv_W_road_2023-05.png, `sv_S` = sv_S_2023-05.png,
`sv_N` = sv_N_h200_2023-05.jpg, `sv_farW` = sv_farW_h90_2026-07.png (all view only), ref2 (2017, CC BY-SA).

| Part | Now | Source |
|---|---|---|
| Level rhythm | white lines, ledges and window heads sit on z = 2.35 + 4.7 k; blue cladding has a line every 2.35 m | [seen ref2, sv_W, sv_N] |
| Glass wing | white band per storey, two thin bars between, joints hardly visible; band opens into two bars on the S face and the last 7 m of the W face; S end 4.9 m wide with a dark slot to the fin (OSM: 6.6 m) | [seen sv_W, sv_W_road, ref2], [plan 01] |
| S face | horizontal blue laps, 4 white boxes with a window, column with a bar every 1.17 m, grey part with 2.9 x 0.9 m slots, fin 1 m proud | [seen ref2, sv_S] |
| NW block W face, N end | ribbon window under a ledge per storey, pale grey panel below (tint set from sunlit panel against white column, neck and portal in sv_W), white columns and top band | [seen sv_W, sv_N]; N column of the W face and the B1 row [inferred] |
| NW block N and E faces | blue laps, ribbon windows, white corner boxes, dark glass slot | [seen sv_N] |
| Neck | W wall at x -25.6 up to the penthouse parapet (19.7; no roof step at 14.5), 9 m glass block of five rows, louvres at 16.5-17.4; blue recess N of it | [seen sv_W, sv_farW], [plan 01], [lidar] |
| Portal and main door | 9.2 m wide, 6.2 m tall, 2.7 m clear of the wall; door centre (-28.3, -0.55), 1.95 m N of the old model and 0.75 m from the OSM node | [seen sv_W30], camera solved from two OSM corners |
| Penthouse box on the NW block | blue with white lines and vertical bars | W, N [seen sv_W, sv_N]; S, E [inferred] |
| E block | high bay grey concrete with fin, stair glazing and blue door panel; W edge x 10.8 (OSM 8.0); arms blue | N side [seen sv_N], [plan 01], [lidar]; S face blue with glazing strip and white pier [seen sv_S], their x +-5 m; E arm S and E walls [inferred] |
| Annex E of the high bay | concrete box x 32-36.4, y 17.4-30.9, top 0.9; not in OSM | [seen sv_N], [plan B1], [lidar] |
| Roof units | screen on the NW block 16.6, stacks 22.4, wing unit 21.9 | [lidar]; first two also [seen sv_N] |
| Wing E face | slot windows as on the S face | near the S end [seen kv 205/206]; rest [inferred] |

Checked after the build: S face (`renders/cmp_ref2_kv_s.jpg`), `sv_W`, `sv_N`, `close` (run with MK_GROUND=-2.5) and the overview; no two
faces of different colour share a plane in hi, md or lo. `renders/cmp_ref3_kv_ssw.jpg` and `renders/ent_W_before_after.jpg` still show the old one.
The high-bay parapet reads about 0.8 m taller in sv_N than the LiDAR edge used here (8.2).

## Photos

Free ground photos of CCIT are scarce (Commons has none). KartaView sequence 552537 (CC BY-SA 4.0)
crosses the parking lot south of the wing and covers the S face; nothing usable covers the N or E
faces.

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg | Commons File:UofC-Aerial.JPG (Qyd) | CC BY 2.5 | S faces of the W wing and the E block, from high in the SSE, winter, ~2 km | Wing = 3 roof strips; centre strip tallest, glazed S end; glazed W strip with lit floors; E block lower part at W, taller blank part at E |
| ../refs/ref2_kv_s.jpg | KartaView 105702113 | CC BY-SA 4.0 | Wing S face from the SSW, ~47 m | W to E: glazed W strip (dark blue glass, ~12 horizontal bands); white full-height fin; 2.5 m glazed column; blue ribbed-metal strip with white joints and a few small windows, tallest; light grey metal-panel part with one stack of small windows (3 storeys) |
| ../refs/ref3_kv_ssw.jpg | KartaView 105702107 | CC BY-SA 4.0 | Same face, ~80 m S, nearly frontal | Height ratios (below); building base at parking-lot level |
| ../refs/view_only/kv552537/kv_201, 203 | KartaView (view only copy) | CC BY-SA 4.0 | Wing W face from the SW | W strip is curtain glass with horizontal mullions along the W face |
| ../refs/view_only/kv552537/kv_205, 206 | KartaView (view only copy) | CC BY-SA 4.0 | Wing SE corner | Large light grey metal panels, small strip windows, same on the E face near the S end |
| ../refs/view_only/vo_esri_hr.jpg | Esri World Imagery | view only | Vertical | L-shaped roof plan; wing roof in 3 strips (W strip darker), units on the centre strip; mech units on the NW block roof; E block: flat roofs, step at x ~13 |

The yellow-topped glass block that ENE's ref1 labels "CCIT" is ENG (matches the ArchDaily photo in
models/ENC/refs/view_only/), not CCIT.

## Plans (UCalgary floor plans, derived outlines only)

`plans/outlines.json`, floors B2, B1, 01, 02, 03, P1.

- B1, 01, 02 sit on OSM (B1 IoU 0.868). 01 and 02 are low against OSM (0.56, 0.64) only
  because of large slab holes in the E block: there is no floor 01/02 slab over
  x 10..33, y 2..31 or x -4..10, y 2..19 (B2 pit there). Read as a high bay.
- 03: shifted (+0.9, -0.27) m onto OSM, the outline matches the 3-storey region with IoU 0.93.
- P1: two small wall notches on the P1 outline match notches on the 03 and 01 outlines;
  shifted by the same (+0.9, -0.25) m plan-to-OSM offset.
- Plans vs OSM: walls agree within about 0.9 m. OSM is used for every outer wall.

## Massing

Heights (ground-fit rework): from the NRCan HRDEM 2020 DSM/DTM (models/_tools/lidar_heights.py);
the photo ratios below were read from the S lot, which is at B1 level, so they undershoot. Earlier: the City of Calgary 3D dataset lumps the engineering complex into one structure, so it
gives no CCIT height. Heights below are ratios read on ref2 and ref3 (vertical extent of each part
against the grey 3-storey part, and its width against the 24.05 m S face): grey part 3.5-3.8 storey
spacings tall, blue strip 1.32x, W strip 1.09x, fin 1.36x. Absolute scale +-1.5 m.

| Item | Value | Source |
|---|---|---|
| Footprint | OSM way/270493215 | OSM |
| W strip (glazed), x -31.5..-24.9, y -52.05..4.75 (S end juts 3 m) | B1 + 3 storeys of glass from -4.5, top 14.6 m (was 17.2 from the lot) | [seen] ref2, ref3, kv 201/203; [lidar] DSM 19.1 above datum |
| Wing + neck + NW block (rest of the old TALL ring) | B1 (-4.5..0) + 3 storeys of 4.7 m, roof 14.1, parapet top 14.5 m | [plan] 03 outline; [seen] ref2 (4 window rows from the lot); [lidar] roof 18.6, edges 18.9 above datum |
| Penthouse strip x -25.6..-14.9, y -48.93..5.4 (S edge moved 0.33 m south, flush), and box on the NW block x -17..-3.5, y 2.7..17.35 | roof 18.9 m + 0.8 m parapet, top 19.7 m | [plan] P1; [seen] ref2/ref3 S end; [lidar] roof 23.3, edges 24.3 above datum (both boxes) |
| White fin at x -24.9 on the S face | from the plinth to 20.3 m (just above the penthouse parapet) | [seen] ref2/ref3 |
| E block (old LOW ring + high bay, one ring EB) | B1 + 2 storeys of 3.9 m, roof 7.8, parapet top 8.2 m | [plan] B1/01/02; [lidar] roof 12.2-12.3 above datum over the whole block |
| High bay x 11.2..33.4, y 2.1..30.8 | not taller than the E block (LiDAR roof is level); ref1's taller blank part was misread | [lidar] |
| Rooftop units on the NW block | two 2.2 m boxes on the wing roof | [seen] Esri vertical; [lidar] DSM 20.5-21 above datum |
| Ground | z 0 = floor 01 (data/floor_levels.json 5.9). B1 floor -4.5 (old base; LiDAR datum 1110.74 m = -4.46). DTM at the walls: S lot -2.6..-4.6, W -3.6..-4.3, N -3.7..-4.4, E-block E -1.8..-4.1, E-block S and wing E ~-1.5. B1 exposed on S, W, N; walls end in a 0.5 m concrete plinth at -5.0 | [lidar] NRCan HRDEM 1 m DTM 2020; [seen] ref2 (4 rows from the lot) |

## Faces

- **S (wing end)** [seen ref2, ref3]: W strip curtain glass (glass_blue, darkened), white fin
  (swatch white), 2.5 m glazed column, blue ribbed strip (metal_panel_h tinted blue) up to the
  penthouse parapet, grey panel part (precast_punched_25 tinted light grey, stucco band above).
- **W (wing)** [seen kv 201/203, sv 2023-05]: curtain glass of the W strip with thin bars every ~1.17 m, ~1.4 m mullions, thick white band at each floor line [seen sv 2023-05]. **Neck W face** [seen sv 2023-05]: light grey panel wall (not glass), 5-row navy ribbon block 7.1 m wide from 5.5 to 9.7 m over the portal; above 10 m [inferred] plain panel.
- **NW block W face** [mismatch, not fixed]: the photo shows a white block with navy ribbon windows and a pale spandrel band, 11 m wide, left of the neck; it could not be tied to a footprint face (trees), model keeps the punched grid [inferred].
- **E (wing, faces the lawn)** [seen kv 205/206 near the S end only]: grey metal panels with small
  windows; the rest [inferred] same.
- **N (NW block, recess, high bay)** [inferred]: same grey punched panels; high-bay top band blank.
- **E block S and E faces** [inferred]: same grey punched panels (ref1 shows only a light colour).
- Entrances: see Entrances below. "SCHULICH SCHOOL OF ENGINEERING" engraved over the W door, on the portal front, modelled [seen sv_W30, May 2023]; other signage not modelled.
- Penthouse side walls: metal_panel_h, light [inferred].

## Entrances

OSM nodes (`python3 models/_tools/osm_doors.py CCIT`, local osm_paths.json positions, no node ids: Overpass blocked):

| Door | OSM tags | Model | Look |
|---|---|---|---|
| Main, W face of the neck, centre (-27.35, -2.5) | `entrance=main, access=permissive, wheelchair=yes` (OSM node (-27.3, 0.2), 2.7 m north of the photo position) | built: white portal box 8.3 m wide, 5.5 m tall, 1 m proud; opening 3.8 m with 0.3 m recess, door pair (2 x 0.82 m, white frames) in the left part, 0.4 m dark transom, sidelights; 14 risers, 7 m long, 6.3 m wide stair down to plaza -2.5 with 4 blue handrails; no canopy, no opener post | position, door pair, white frames, transom, portal box, stair, blue rails [seen sv 2023-05, refs/view_only/sv_gpu_W_*]; riser count, plaza level, stair flare (real stair widens downward), wall-mounted opener plate [inferred] |
| E block S face near the E end, node (45.8, 12.0), 1.7 m off the wall | `entrance=yes` | built: 2 leaves 0.9 m, 0.3 m recess, clear glass, floor z -3.3 (DTM +1.16 above datum) | position [inferred] (node snapped to the S wall of the E arm); look [inferred] |
| (59.0, 1.9), 17.7 m from the footprint | `entrance=yes, access=permissive` | not modelled (too far from the building) | |
| S face (-21.2, -48.9), N face (-10.1, 29.7) | `entrance=staircase, access=private` | not modelled (private) | |
| (-23.7, 7.9), E side of the neck | `entrance=emergency, access=private` | not modelled (private) | |

Cameras `ent_W` (needs `MK_GROUND=-2.5`), `ent_E` (needs `MK_GROUND=-3.3`); view-only `sv_W`, `sv_W30` (`VIEWS`, Street View May 2023, camera (-43.3,-1.6) solved from the glass wing corner, not the pano URL point; cmp in renders/view_only/, not committed). Before/after of the main door: `renders/ent_W_before_after.jpg` (old model | new, same camera).

## Materials (archkit library, 8)

cf_glass_blue (tint 0.8/0.85/0.95; W strip and S column darker 0.6/0.7/0.9 [seen ref2]), cf_mullion_silver,
cf_ribbed_silver (S strip, tint blue 0.30/0.45/0.85 [seen ref2/ref3]; parapet band of the W strip),
cf_metal_white (light grey panels, tint 0.9/0.92/0.95, also fin, coping and canopy [seen ref2]),
cf_concrete_grey (plinth, sills), cf_roof_grey, cf_rooftop_mech, cf_glass_clear (entrances).
Window grid on the N and E faces (1.8 m wide every 6 m) is [inferred]; the S-face stack and strip windows [seen].

## Cameras

All hand-set (the old point fits are kept only as notes): ref2 and ref3 from the S parking lot at B1 level
(render with `MK_GROUND=-4.5`); ref3 from GPS (-40, -128), 32 mm, pitched up 13 deg, because the S face is
nearly planar and the point fit slides along the lens/distance valley. ref1 (Qyd aerial, hand-set far camera,
bearing 170 deg, ~36 deg down, 470 mm; point fit drifts with rms ~15 px) is no longer rendered; no cmp is kept (old one removed, it showed the old model).
Old build (git history, models/CCIT/build.py before the archkit commit) used these point lists as checks:
ref2 8 points rms 8.4 px.
