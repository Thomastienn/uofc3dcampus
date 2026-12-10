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

- Long faces (WSW, ENE) [seen sv_w, sv_sw, sv_e]: a 20-bay grid (pitch 4.63 m). Smooth off-white
  precast piers ~2.1 m wide alternate with 2.5 m recessed bays. Each bay: a pale blue-grey panel
  under the soffit, an upper window pair (5.0-7.2), a pale blue-grey spandrel panel, a lower window
  pair (1.1-3.1); silver frames, dark glass, centre mullion. Bay count checked on `sv_sw`: 11 normal
  bays between the two WSW entrances.
- WSW entrances [seen, plan notches]: bay 4 (N) and bay 17 (S), each a 4 m bay glazed full height
  with a silver curtain grid above a thin flat canopy at ~3.3 m. Bay 16 (next to the S entrance) is
  a two-storey glass bay [seen sv_sw]. Some bays have patterned (fritted) upper glass [seen, not modelled].
- ENE entrance [seen sv_e, plan notch]: bay 3, recessed porch under the upper glazing; bay 4 a
  two-storey glass bay [seen sv_e; bay index inferred from the plan notch].
- Plinth [seen sv_e]: rubble sandstone band to ~0.6 m; on the WSW side mostly hidden by shrubs.
- NNW end [seen sv_n, through trees]: blank off-white corners (~8 m), centre with ribbon windows in
  bays between thin piers, blue-grey spandrel band between floors. Bay count 4 [inferred].
- SSE end [inferred]: mirrored from the NNW end (no view found).
- Window heights are read off `sv_w` with the LiDAR roof height as scale (+-0.3 m).

## Known gaps

- Entrance porches are modelled as glass at the bay recess depth (0.2 m); the plan shows 2.6 m deep
  notches at ground level.
- Roof seams, the vault's end details, fritted glass, the pier joints and rooftop railings are not
  modelled.
- The top-down Eevee render shows a dark band over the N end of the roof; the roof face's vertex
  colour is uniform, so it is a render (shadow) artefact, not geometry.

## Entrances (ak.entrance)

Photos: Street View (UC Geospatial) `sv_W4`, `sv_NW`, `sv_W17`, `sv_E3`, `sv_N`, Jun-Jul 2026, view-only
(`refs/view_only/SHOTS.md`). Check render: `renders/view_only/cmp_W4.jpg` (model | photo).

- WSW bay 4 and bay 17 (OSM nodes at model -35.3,18.1 and -3.5,-37.2) [seen sv W4 Jul 2026, sv W17 Jul 2026].
  Position, thin flat canopy ~3.3 m high with front corners swept up (wings), 2-storey curtain glazing
  above, flush glazed doors, silver frame [seen sv W4 Jul 2026]. W17 canopy same as W4 [seen sv W17 Jul 2026,
  small]. Leaf count (pair), transom/sidelights, 0.5 m recess, opener post, wing size [inferred].
- ENE bay 3 (OSM node 36.0,-14.7) [seen sv E3 Jun 2026]: deeper porch under flush 2-storey glazing,
  no canopy, low wide steps the width of the bay with a low stone side wall on the right, no rails
  (rails removed). Riser count (4), 2.6 m depth [plan], leaf count [inferred].
- NNW end [seen sv N Jul 2026]: no door; stone-clad stair well at the W corner added as 3 low stone
  walls; its size and the steps down are [inferred] (steps are under the render ground).
- SSE end: no pano, no door modelled [inferred].
- Not modelled (no photo): OSM nodes (10.1, 40.3) bridge-link door and its ramp, (40.7, -38.6) exit
  9 m off the SSE end, (24.9, 55.0) "19" on the bridge side.
- Wall, trim, roof colours and window rhythm compared with all five shots: cream piers, pale
  blue-grey spandrel, dark glass, thin dark fascia with soffit all match [seen]; unchanged.
- Cmp: `renders/ent_WSW_N_before_after.jpg` (before | after).
