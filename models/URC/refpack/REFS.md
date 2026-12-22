# URC reference pack

University Research Centre (URC), 3535 Research Road NW, University Innovation Quarter (ex
Research Park), University of Calgary. The UCalgary Research Park map (view only, see
`../refs/SOURCES.md`) labels this building "URC". It is the former **Esso / Imperial Oil Research
Centre**, built by CANA in 1990: an office wing and a lab wing joined by full-height covered atria.

Marks: **[lidar]** = NRCan HRDEM 1 m LiDAR (2020), `lidar_heights.py`. **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647430
(51.0849647, -114.1359765). z = 0 is the floor of storey 01 at the N entrance, 0.3 m above the LiDAR ground datum (1107.92 m asl; N/NE/NW ground +0.3, E/W +0.2, S +0.1; S service yard -0.5 at (-3.2, -25.4)).

## Look as of 2026 (remodel of 2026-12-21; wins over every older section below)

Sources: Street View, image capture Jul 2026, panos and viewpoints in `../refs/view_only/SHOTS.md` (sv_*); City of Calgary /
EagleView aerial of 16-18 Sep 2026, 0.094 m/px (its roofs lean 0.23 m east per metre of height); LiDAR 2020 at 0.5 m.
The 1990 CANA photos are no longer used for looks. Not redistributable, so no photo is committed.

| Part | Now | Mark |
|---|---|---|
| Walls | near-white panels, no beige | [seen] all sv_* |
| N face | four segments; ribbon storeys that step out 1.35 m per floor towards the ground, sills 4.4 / 8.3 / 12.1, heads 6.2 / 10.1 / 13.9; louvre row 16.4-19.1 of horizontal slats, six or seven panels per segment; white eave slope 19.8 to 21.1 | [seen] sv_NE_h233, sv_NW_h172, heights measured on both; aerial (5 bars), [lidar] |
| N face, storey 1 ribbon | 0.6-2.3, same pattern | [inferred]: behind trees |
| Grille slots | N corners, E end of the third segment, the three S towers | [seen] sv_NE, sv_NW_h172, sv_S, sv_SW2 |
| NE corner | closed white walls; end wall 18.5 high, cut to 16.6 at the corner; a white slope rises from it to the N roof 2.4 m behind | [seen] sv_NE_h233 (Jul 2026), [lidar] |
| Crest and name | university shield with motto ribbon and "UNIVERSITY OF / CALGARY" in dark letters, 6 m wide; E end wall (name 11.8-13.6, crest 15.1-17.8) and N wall over the entrance (17.7-19.5) | [seen] sv_NE_h233, sv_E, sv_NW_h146 (Jul 2026); motto text left out, letter shapes are Blender's font |
| W and E portals | gabled red frame, eaves 19.2, peak 22.3, white cheeks down to the roof [inferred]; W y 31.4..41.8, E y 13.7..23.7; white glazing bars | [seen] sv_E, aerial; bar heights partly [inferred] |
| E wall | N of the portal blank and as tall as the offices; ribbons with red heads S of it | [seen] sv_E, sv_NE; the S end of the ribbons is behind trees [inferred] |
| W wall | red-headed ribbons in two groups | [seen] aerial, sv_SW3 (partly hidden) |
| S walls | three lab storeys 5.7 m apart, ribbons 0.9-2.5, 6.6-8.2, 12.3-13.9 with a red strip over each; core ribbons without red, red roof rails | [seen] sv_S*, sv_SW*; walls of the two E parts partly [inferred] from the W wing |
| N entrance | white wall with a gabled recess 9 m wide (eaves 14.0, peak 16.5), splayed white reveal and a thin red frame round the glass; walkway with a level pitched glass roof (eaves 7.0, ridge 8.7, y 49.6 to 62.5) and two red gables (peak 10.0) | [seen] sv_NW_h146, aerial, [lidar]; sizes +-0.7 m; its bend to the W at the N end is left out; door pair kept from before |
| Atrium roofs | one white slope per segment from the N roof down to the lab roofs, glass with a white 1.25 m grid | [seen] aerial, [lidar] slope |
| Raised blocks, towers | sloped white N and S edges; two 25.6 m plant towers | [seen] sv_S, sv_SW_h45, aerial, [lidar] |
| Plant | three open white cages round fans, ribbed units and white ducts on the core | [seen] aerial; heights [lidar] |
| S terrace | five tilted solar panels in red frames. The old 8.4 m "roof level" there was LiDAR hitting these panels | [seen] aerial, sv_SW_h45 |
| S annex | blank white walls, two blue yard doors | [seen] sv_SW_h45; E and S sides [inferred] |
| W shed, S yard building | white roof slope over a red fascia; ribs and horizontal-slat louvres on the street side; W of it a shed in vertical ribbed steel, 4.8 to 5.4 high, behind a 2.6 m concrete panel wall; yard wall 2.9 m | [seen] sv_S, sv_SW3, aerial. Not in OSM |

Not modelled: flagpoles, the duct hood on the shed, the berm, yard tanks and bins, storage pens on the E side.

## Photos and data

No committable photo was found (see `../refs/SOURCES.md`). View only:

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| vo_cana_15-0001.jpg | CANA, Esso Research Centre page | All rights reserved | N face plus the W end, from NNW across the parking lot, ~90 m, 1990 | 4 storeys; white precast; 3 ribbon-window storeys and a tall top storey of large windows; N face stepped in 4 segments; glazed entrance vestibule in a tall red frame, glazed walkway with 2 lower red arches; tall red portal on the W end |
| vo_cana_14-0001.jpg | same | All rights reserved | Interior atrium | Full-height atrium, glazed roof |
| vo_esri_sat.jpg, work tiles | Esri World Imagery z18/z19 | All rights reserved | Roof, near-nadir | Roof layout, skylights, plant, red frames |
| Bing aerial z19 (work tiles, `../renders/view_only/vo_bing_top.jpg`) | Bing Maps aerial | All rights reserved | Roof, near-nadir, sun from the S | Raised roof blocks (shadow strips on their N side), plant, glazed strips along the N faces, entrance walkway |
| vo_pdf4.pdf | UCalgary Research Park map (2020) | (c) University of Calgary | Plan map | Confirms the building is "URC" |

Height data (not a photo): City of Calgary Open Data "3D Buildings - Citywide" (cchr-krqg),
struct_id 1377257: ground 1111.30 m at (13.5, 60.4) (N entrance walkway) and 1106.87 m at
(-3.2, -25.4) (S service yard, W side of the annex); rooftop max 1134.01 m at (13.7, 11.3),
which is 22.7 m above the N grade. Struct 1376839 is a separate 5 m outbuilding S of the annex
(y -51..-59), not modelled. The City polygon includes the N glazing strips.

## Checks (renders in `../renders/view_only/`, view only)

- `cmp_vo_cana.jpg`: mk.fit_camera on 12 corner and storey-line points, rms 12.5 px, camera at
  eye height (z 1.6). Massing, segment steps, storey bands, entrance and W portal line up.
  With the old 18.0 m top, the best fit needed a camera 12 m under the ground.
- `cmp_vo_top.jpg`: top view against the Bing aerial. Footprint, skylights, raised blocks, plant,
  N glazing, walkway and red portals line up within about 1 m.

## Plans and placement

- extract_plans: footprint/OSM IoU 0.911 (F02-F04), F01 outline/OSM 0.918. OK.
- The plan sheets are stretched about 7 % in y against OSM and the aerials: plan N edge +5.6 m,
  S edge -0.2 m, and sit 1.1 m E. OSM rules the footprint (both aerials agree with it; the Bing
  roof shadows show it is near-nadir). Plan-only features are mapped with
  y_osm = 0.9365 * y_plan - 2.06, x_osm = x_plan - 1.1.
- B1 (fixed layout.json, IoU 0.78) runs about 4.8 m N of the W two N faces, partly under the N glazing strips.

## Massing (first archkit round, 2026-12-10; plan positions of the raised blocks, atria and portals were corrected above)

The old model used one flat 18.5 m roof from the photo fit. LiDAR (6 m cell medians, parapets and plant
included, minus 0.3 m) shows the roof is stepped, so the model uses level zones (the first round clipped level
rectangles to the OSM ring; tops are zone tops incl. 0.6 m parapet [inferred]). LiDAR roof levels
(DSM peaks, above datum): 5.9 (303 m2), 8.7 (60), 16.1 (502), 17.7 (668), 21.5 (1680), 25.3 (134); top 27.9
(99th pct 25.9), footprint 7113 m2. The City rooftop max (1134.0 m asl = 26.1 above datum) agrees with the
LiDAR top; the old "22.7 m" was measured from the 1111.3 m N berm walkway (+3.4 above the datum; LiDAR
ground at the walkway (13.5, 60.4) is +2.84, at the entrance (12, 48) +0.33).

| Item | Value | Mark |
|---|---|---|
| Main block | OSM ring minus S annex and SW shed, 4 storeys | [plan] F02-F04 + [seen] |
| Floor lines | F1 0, F2 5.0, F3 9.0, F4 13.2 | [seen] photo fit + City data; +-0.5 m |
| Tall N and E roof level | 21.2 (x -52..-21 y>34; x -21..21 y>28; x 15..45 y 22..39; x 45..68 y 18..33) | [lidar] |
| W wing | 17.3 (y -10..24.5), 19.1 strip x -27..-21 | [lidar] |
| Core / labs | 16.0 | [lidar] |
| Atrium glazed roofs | 18.5 (x -52..-27, y 24.5..34), 17.9 (x -21..15, y 22..28), 19.0 (x 15..45, y 15..22), 18.4 (x 45..68, y 7.5..18); pyramid skylight on the inset rectangle | [lidar] levels; [seen] Esri/Bing strips; the old build had them at y 32.5..36.9 / 26.9..31.3 / 20.4..24.6 / 15..19.4, LiDAR levels fit better |
| Raised blocks | R3 x -48..-21, y 14..24.5 top 21.9; R1 x 12.5..41, y 3..15 top 21.8; R2 x 41..68.5, y -6..7.5 top 21.9 | [lidar] + [seen] aerial shadows (old: R1/R2 22.0, R3 21.0) |
| Roof plant | x -33..-21 y 13.5..22 top 24.0; x -21..-15 y 4..10 top 25.8; x 12.5..30 y 4..11 top 25.0; x 42..56 y -6..3 top 24.8 | [lidar] heights, [seen] aerial footprints; cladding [inferred] |
| N face | 4 segments stepping S going E: y 51 (x -51..-21), 45.8 (-21..20.6), 38.9 (20.6..44.5), 33.4 (44.5..68) | [seen] photo + OSM |
| N glazing | sloped glazing 5.4-6 m deep along each N segment, 1.6 m at the wall to 0.4 m | [seen] aerials; height [inferred] |
| Entrance | see Entrances | |
| W red portal | full-height red frame round the W atrium end, y 29..38, top 22.0 (old 20.5 = roof 19.7 + 0.8) | [seen] photo + aerial |
| E red portal | same, y 11..20 | [seen] aerials only; E face itself [inferred] |
| S annex | 8.4 (x -20..-8.4, y -16..-3), 7.5 (x -8.4..17.7, y -16..-9), 6.6 (x -14..-4.1, y -23.4..-16), 5.7 rest; old 5.0 + 0.8 parapet = 5.8 | [lidar]; plan F01 + aerial for the outline |
| SW shed | 4.8 (old 4.5) | [lidar] + OSM; cladding [inferred] |

## Entrances

No OSM entrance node near the footprint (osm_doors.py lists none; Overpass not queried, node ids unknown).

| Entrance | Position | Look | Mark |
|---|---|---|---|
| Main (N) | glazed vestibule x 9.4..14, y 45.8..49.5 (face y 49.5), top 10.7 (LiDAR (12, 48) +11.0 - 0.3) | in a tall red frame (posts 0.6 m, lintel to 11.4); glass curtain with 3.6 and 7.2 m transoms; door pair 2 x 1.0 m in a silver storefront with transom, 0.3 m recess; no steps (ground +0.33) | position and glazed look [seen] CANA photo + Bing; door leaves, recess, hardware [inferred] |
| Walkway | glazed canopy x 10..16, y 49.6..65 at 3.4..3.8; two red arches at y 57 and 62.5, 6 m posts rising with the berm ground (0.33 + 0.27 per m beyond y 52, LiDAR +2.84 at y 60) | | [seen] photo + Bing; gabled arch tops simplified; berm itself not modelled |
| W / E red portals | glazed stair slots, not doors | | [seen] W, [inferred] E |

Camera `ent_N` (renders/ent_N.png).

## Facades (first round, from the 1990 photo; superseded by "Look as of 2026")

- N face: white precast, storeys 1-3 ribbon windows (bands 1.0-3.4, 6.0-8.2, 10.0-12.2) [seen], top storey a
  row of tall dark windows (3 m wide, 4.5 m pitch, z 14.6 to top - 1.4) [seen], parapet 0.6 m [inferred].
- W face: N part as the N face, red portal [seen]. S of the portal [inferred].
- S and E faces: same treatment [inferred]. The lab-side S face may have fewer windows.
- S annex walls ribbon windows (storey 1 only), shed grey precast [inferred].
- Ground slope [seen in City data]: the S service yard is about 4.4 m below the N berm walkway (LiDAR: S
  ground only -0.5 .. +0.1 against the entrance, so no basement exposure is modelled). No photo of the S side.
- Not modelled: chamfered parapet corners and the white piers that rise above the parapet at segment joins
  [seen], the dark glazed stair slot at the NW corner [seen], flagpoles, the N berm.
- Materials: cf_precast_cream (photo shows near-white), cf_glass_green (teal ribbons), cf_glass_dark (tall
  windows, slots), cf_mullion_silver, cf_roof_grey, cf_metal_white tinted red, cf_rooftop_mech. Roof
  colour [inferred] (membrane in the old build).
