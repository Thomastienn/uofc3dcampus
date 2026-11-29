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
- **03 is misplaced** in layout.json: IoU 0.127. Its sheet is shifted about +25.0 m east,
  +0.4 m north (the neighbour buildings on the sheet are shifted the same way). Corrected in
  build.py by (-25.0 + 0.8, -0.38 - 0.3) m; the shifted outline then matches the 3-storey
  region with IoU 0.93.
- **P1 is misplaced** too (IoU 0.095). Two small wall notches on the P1 outline match notches
  on the 03 and 01 outlines; offset (-22.2, -5.37) m, plus the same (+0.8, -0.3) m plan-to-OSM
  shift = (-21.4, -5.67) m.
- Plans vs OSM: walls agree within about 0.9 m. OSM is used for every outer wall.

## Massing

Heights: the City of Calgary 3D dataset lumps the engineering complex into one structure, so it
gives no CCIT height. Heights below are ratios read on ref2 and ref3 (vertical extent of each part
against the grey 3-storey part, and its width against the 24.05 m S face): grey part 3.5-3.8 storey
spacings tall, blue strip 1.32x, W strip 1.09x, fin 1.36x. Absolute scale +-1.5 m.

| Item | Value | Source |
|---|---|---|
| Footprint | OSM way/270493215 | OSM |
| W strip (glazed), x -31.5..-24.9, y -52.05..4.75 (S end juts 3 m) | top 17.2 m | [seen] ref2, ref3, kv 201/203 |
| Wing + neck + NW block (rest of the old TALL ring) | 3 storeys of 4.5 m + 2.3 m blank parapet band, top 15.8 m (was 14.4) | [plan] 03 outline; [seen] ref2/ref3 (3 window rows, height ratio) |
| Penthouse strip x -25.6..-14.9, y -48.93..5.4 (S edge moved 0.33 m south, flush), and box on the NW block x -17..-3.5, y 2.7..17.35 | roof 20.4 m + 0.5 m parapet, top 20.9 m (was 20.5) | [plan] P1; [seen] ref2/ref3 S end; the NW box height [inferred] (same) |
| White fin at x -24.9 on the S face | top 21.5 m | [seen] ref2/ref3 |
| E block S and E ring (LOW) | 2 storeys + 2.3 m band, top 11.3 m | [plan] 01/02; [seen] ref1 (lower W part); height [inferred] |
| High bay x 11.2..33.4, y 2.1..30.8 | same top as the wing, 15.8 m | [plan] slab hole; [seen] ref1 (taller blank E part); exact height [inferred] |
| Rooftop units on the NW block | two 3.0 m boxes (0.7 m above the parapet) | [seen] Esri vertical; size [inferred] |
| Ground | flat, z 0 = floor 01 at parking-lot level on the S side; B1/B2 buried | [seen] ref3 (S side); N side [inferred] (the complex ground falls ~6.7 m northward overall, City 3D data) |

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
