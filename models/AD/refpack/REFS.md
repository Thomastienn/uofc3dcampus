# AD reference pack

Administration Building (AD), University of Calgary, 539 Campus Place NW. Opened September 1960
as the Arts and Education Building; inner courtyard roofed over in 1969 (now the glass-vaulted
atrium); renovated about 2013-2015 (LEED Canada Gold). Two storeys above ground plus basement B1.
Street View from Jun-Jul 2026 shows no later change to the exterior.

Marks: **[seen]** in a photo or Street View, **[lidar]** NRCan HRDEM 1 m DSM/DTM (2020),
**[sat]** Esri World Imagery, **[plan]** UCalgary floor plans in `plans/`, **[inferred]** deduced.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973043
(51.0781224, -114.1271246). z = 0 is floor 01 = LiDAR datum + 0.85 m (ground at the W entrance
+0.86, E entrance +0.19) [lidar].

## Sources

| Source | Date | Covers | Use |
|---|---|---|---|
| Google Street View, UC Geospatial panoramas (view only) | Jun-Jul 2026 | WSW face straight on (`sv_w`), WSW face from the S (`sv_sw`), ENE face oblique (`sv_e`), NNW end through trees (`sv_n`) | facade rhythm, materials, entrances; `refs/view_only/sv_*.png` |
| Esri World Imagery z19 (view only) | unknown, summer | roof | vault, roof units, membrane colour; `refs/view_only/sat_esri_z19.jpg` |
| NRCan HRDEM 1 m LiDAR (view only) | 2020 | roof, ground | every height; `refs/view_only/lidar*` |
| UCalgary floor plans 01, 02, B1 | current | footprint, entrance notches, atrium hole, bridge | `plans/` |
| Wikimedia Commons ref1-ref3 (committable) | see SOURCES | atrium interior, distant roof, bridge interior | context only |

Street View worked through the `agent-browser` skill. No panorama exists at the SSE end (it faces
the Professional Faculties building across a narrow passage). The `sv_e` screenshot did not match
a camera built from its URL heading, so it was used by eye only.

## Massing

| Part | Value | Mark |
|---|---|---|
| Walls | floor 02 outline, 92.6 x 43.1 m rectangle on a NNW-SSE axis; floor 01 the same except three entrance notches | [plan] |
| Roof | flat membrane at z 8.65 (DSM 9.5 m above datum), light grey with drainage seams | [lidar] [sat] |
| Overhang | 1.2 m all round (OSM ring = roof edge; LiDAR eave edge 0.5-2 m out of the walls) | [lidar] [plan] |
| Eave | sloped light soffit from the wall head (7.85) to a thin dark fascia (8.35-8.65) | [seen] |
| Atrium vault | glazed barrel vault along the long axis, U -25.5..23 (48.5 m), 11.5 m wide, centred 1.5 m ENE of the axis, curb 0.5 m, ridge z 11.35 (DSM 12.2) | [lidar] [sat] |
| Penthouse | L-shaped, W of the vault's N end, ~12 x 10 m, top z 10.25 (DSM 11.1), dark top | [lidar] [sat] |
| S roof unit | across the building near the S end, 6 x 19 m, top z 10.25, dark top; possibly sloped on its S side (DSM falls 11.1 -> 10.1) | [lidar] [sat] |
| Small roof units | three ~1.6 m boxes | [sat, positions approximate] |
| Bridge | enclosed walkway N to Social Sciences at floor 01 level, roof z 3.6 (DSM 4.45), over a dip (ground to -4.25) | [plan] [lidar] |
| Bridge supports | two columns under the dip | [inferred] |

## Facades

Redone 2026-12-21 from the Jun-Jul 2026 panoramas (`sv_W4`, `sv_NW`, `sv_E3`, `sv_N`). Their 80 deg view was
cut from 720 to 577 px, so the cameras in `build.py` use 68 deg; bay pitch and storey lines then agree.

- Walls [seen sv_W4, sv_NW Jul 2026]: smooth painted off-white, no speckle, fine horizontal joints every
  ~1.35 m; one full-height dark joint on the WSW pier S of bay 5 [seen sv_W4].
- Long faces (WSW, ENE) [seen sv_W4, sv_NW Jul 2026, sv_E3 Jun 2026]: a 20-bay grid (pitch 4.63 m), piers ~2.1 m,
  bays 2.5 m. Each bay: plain sage-grey panels over, between and under two window rows (0.95-2.95, 4.8-7.0) down to
  the plinth; thin pale frame lines; a pale post 0.14 m wide on the bay centre, full height.
- Two-storey glass bays: WSW bay 16 [seen sv_sw 2026], ENE bay 4 [seen sv_E3 Jun 2026].
- Plinth: stone, top at z 0.1 [seen sv_E3, sv_N]; hidden by shrubs on most of the WSW side.
- NNW end [seen sv_N Jul 2026]: blank 9.6 m corners, four ribbon-window bays of 6 m between sage piers 0.6 m wide.
  Four lights per window [inferred, reflections hide the bars].
- N corner, on the NNW end: covered basement exit stair, stone walls and a dark sloping top [seen sv_N Jul 2026;
  plan B1]. 5.5 x 3.2 m, 2.7 m high falling to grade [lidar]. The three low walls the model had at the W corner are gone:
  no photo shows them.
- SSE end [inferred]: same as the NNW end without the stair (no panorama exists in the passage).
- Eave: level along both long faces [lidar, +-0.1 m]; the waves in the panoramas are stitching.

## Entrances (ak.entrance)

- WSW bays 4 and 17 (OSM nodes at model -35.3,18.1 and -3.5,-37.2), ENE bay 3 (36.0,-14.7). Bay 17 copies bay 4
  [seen sv_W17 Jul 2026, small: same canopy and glazing; doors not resolved].
- Doors: four leaves, each with two lites, cream frames, transom row, 2.6 m deep porch, dark mat [seen sv_W4,
  sv_E3; depth from plan]. In the photo a narrow light sits between the two pairs; the kit puts the spare width at the sides.
- Canopies: thin butterfly plate, dark edge 0.13 m, pale underside lowest at the wall over the doors (z 2.6), rising
  outwards and to pointed tips; two lights, a bent downpipe at each side [seen sv_W4, sv_NW, sv_E3]. WSW 6.7 m wide,
  2.7 m deep. ENE measures smaller on sv_E3: 4.4 m wide, 1.2 m deep.
- Glass panel over each entrance, z 3.3 to the soffit: 11 narrow lights, pale mullions, three full-width cross bars and
  two extra bars in every other light [seen sv_W4, sv_E3].
- ENE steps: low and wide, running 1.3 m past the porch on the right, no rails or side wall [seen sv_E3; riser count 4 inferred].
- Not modelled (no photo): OSM nodes (10.1, 40.3) bridge-link door and its ramp, (40.7, -38.6) exit 9 m off the
  SSE end, (24.9, 55.0) "19" on the bridge side.

## Known gaps

- Roof, bridge and SSE end have no photo from 2020 or later: unchanged, from LiDAR 2020 and undated satellite.
- Roof seams, the vault's end details, patterned upper glass in some bays and rooftop railings are not modelled.
