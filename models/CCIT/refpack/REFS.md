# CCIT reference pack

Calgary Centre for Innovative Technology, University of Calgary. Research building of the
Schulich School of Engineering, opened 2000-2002 (UCalgary archives photo of the official
opening). Architect not found. Neighbours: END to the NE, ENE to the SE, CSSH to the S.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493215
(51.0803784, -114.1334904).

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
- **W (wing)** [seen kv 201/203, S half]: curtain glass of the W strip; N half [inferred] same.
- **E (wing, faces the lawn)** [seen kv 205/206 near the S end only]: grey metal panels with small
  windows; the rest [inferred] same.
- **N (NW block, recess, high bay)** [inferred]: same grey punched panels; high-bay top band blank.
- **E block S and E faces** [inferred]: same grey punched panels (ref1 shows only a light colour).
- Entrances, canopies, signage [inferred: not modelled, positions unknown].
- Penthouse side walls: metal_panel_h, light [inferred].

## Cameras

- ref1: hand-set far camera (bearing 170 deg, ~36 deg down, 470 mm). The point fit (`REF1_PTS`)
  drifts with rms ~15 px on the blurry aerial, so the cmp is a rough massing check only.
- ref2: `mk.fit_camera` on 8 points (`REF2_PTS`), rms 8.4 px.
- ref3: hand-set from the GPS position (-40, -128), 32 mm, pitched up 13 deg; the point fit slides
  along the lens/distance valley because the S face is nearly planar. Render and photo agree on
  the top of every part within ~3 px.
